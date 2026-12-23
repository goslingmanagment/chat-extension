// Who sent each message (decision X48; hub `clientSendAttributions`): every
// send of the person that the page's own response named is reported to the
// hub under their sign-in — a report of what happened, never a send. What
// the hub has not answered is owed and journaled; every answer is final. A
// send seen only by its receipt goes at once, and how its text was written
// follows it once.

import { SendAttributionsRequestSchema, type SendAttributionsRequest, type SendAttributionsResult } from '@cg/contracts';
import { SEND_ATTRIBUTIONS_KEY, SEND_ATTRIBUTION_BATCH_MS, SEND_ATTRIBUTION_KEEP_MS, SendAttributionReporter, type SendAttributionInput } from '@cg/core/services';
import { describe, expect, it } from 'vitest';

import { FakeClock, LogRecorder, MemoryStore, settle } from './support/clock';
import { NOW_MS, WORLD } from './support/world';

const OWNER = `${WORLD.hubOrigin}|${WORLD.user.userId}`;
const OTHER = `${WORLD.hubOrigin}|9999`;
const PAGE = WORLD.pages.one.pageLabel;

let next = 7_001_000_000;
const send = (over: Partial<SendAttributionInput> = {}): SendAttributionInput => ({
  pageLabel: PAGE,
  source: 'chatspace-extension',
  platformMessageId: String(++next),
  fanRef: '74001001',
  observedAt: new Date(NOW_MS).toISOString(),
  priced: false,
  withMedia: false,
  ...over,
});

/** A hub that answers as told: `recorded` for each fact by default, or throws what the test gives. */
class ScriptedHub {
  readonly calls: SendAttributionsRequest[] = [];
  readonly answers: (((request: SendAttributionsRequest) => SendAttributionsResult) | Error)[] = [];

  sendAttributions(request: SendAttributionsRequest): Promise<SendAttributionsResult> {
    this.calls.push(request);
    const answer = this.answers.shift();
    if (answer instanceof Error) return Promise.reject(answer);
    return Promise.resolve(answer?.(request) ?? { pageLabel: request.pageLabel, results: request.facts.map((fact) => ({ platformMessageId: fact.platformMessageId, outcome: 'recorded' })), serverNow: new Date(NOW_MS).toISOString() });
  }
}

/**
 * A hub that keeps its rows as the real one does: the first report of a message wins, and one later report of the same
 * person, fan and chat writes how the text was written where the first could not say (`refines`; an older hub does not).
 */
class KeepingHub extends ScriptedHub {
  readonly rows = new Map<string, SendAttributionsRequest['facts'][number] & { readonly by: string | null }>();
  readonly outcomes: string[] = [];
  /** Set: a call is answered only when the test lets it. */
  gate: Promise<void> | null = null;

  constructor(
    private readonly owner: { now: string | null },
    private readonly refines = true,
  ) {
    super();
  }

  override async sendAttributions(request: SendAttributionsRequest): Promise<SendAttributionsResult> {
    const by = this.owner.now;
    this.calls.push(request);
    await this.gate;
    const answer = this.answers.shift();
    if (answer instanceof Error) throw answer;
    const results = request.facts.map((fact) => ({ platformMessageId: fact.platformMessageId, outcome: this.keep(fact, by) }));
    this.outcomes.push(...results.map((result) => result.outcome));
    return { pageLabel: request.pageLabel, results, serverNow: new Date(NOW_MS).toISOString() };
  }

  private keep(fact: SendAttributionsRequest['facts'][number], by: string | null): string {
    const row = this.rows.get(fact.platformMessageId);
    if (row === undefined) {
      this.rows.set(fact.platformMessageId, { ...fact, by });
      return 'recorded';
    }
    if (row.by !== by || row.fanRef !== fact.fanRef || row.conversationRef !== fact.conversationRef) return 'conflict';
    if (!this.refines || (row.composedWith ?? 'unknown') !== 'unknown' || (fact.composedWith ?? 'unknown') === 'unknown') return 'duplicate';
    this.rows.set(fact.platformMessageId, { ...row, composedWith: fact.composedWith, edited: fact.edited });
    return 'recorded';
  }
}

const transportError = (): Error => Object.assign(new Error('offline'), { name: 'HubCallError', failure: { kind: 'transport', failure: 'network' } });

function world(owner: { now: string | null } = { now: OWNER }, shared?: { readonly store?: MemoryStore; readonly hub: ScriptedHub; readonly clock?: FakeClock }) {
  const clock = shared?.clock ?? new FakeClock(NOW_MS);
  const hub = shared?.hub ?? new ScriptedHub();
  const store = shared?.store ?? new MemoryStore();
  const log = new LogRecorder();
  const reporter = new SendAttributionReporter({ clock, hub, owner: () => owner.now, store, log });
  return { clock, hub, log, reporter, owner, store };
}
const owedIn = (store: MemoryStore): { platformMessageId: string; owner: string }[] => (store.data.get(SEND_ATTRIBUTIONS_KEY) as { owed?: { platformMessageId: string; owner: string }[] } | undefined)?.owed ?? [];

describe('the report', () => {
  it('a burst of sends is one request after a short quiet: ids, a time and two marks — the person is the token’s, and there is no text', async () => {
    const { clock, hub, reporter } = world();
    const ppv = send({ priced: true, withMedia: true });
    const text = send();
    expect(reporter.report(ppv)).toBe('queued');
    expect(reporter.report(text)).toBe('queued');
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS - 1);
    expect(hub.calls).toEqual([]);
    await clock.advance(1);
    await reporter.idle();
    expect(hub.calls).toEqual([
      {
        pageLabel: PAGE,
        source: 'chatspace-extension',
        facts: [
          { platformMessageId: ppv.platformMessageId, fanRef: ppv.fanRef, observedAt: ppv.observedAt, priced: true, withMedia: true },
          { platformMessageId: text.platformMessageId, fanRef: text.fanRef, observedAt: text.observedAt, priced: false, withMedia: false },
        ],
      },
    ]);
    expect(SendAttributionsRequestSchema.safeParse(hub.calls[0]).success).toBe(true);
    expect(JSON.stringify(hub.calls)).not.toMatch(/userId|owner|text"/);
    expect(reporter.pending).toBe(0);
  });

  it('Chat Memory week 1: a Fansly fact goes with its chat and how its text was written, through the journal; one without its chat is never taken', async () => {
    const { clock, hub, reporter, store } = world();
    const fansly = send({ source: 'fansly-extension', conversationRef: '810000000000000001', composedWith: 'reply', edited: true });
    expect(reporter.report(fansly)).toBe('queued');
    expect(reporter.report(send({ source: 'fansly-extension' }))).toBe('invalid');
    // The journal keeps the new fields: the next event page delivers them as they were taken.
    const successor = world({ now: OWNER }, { store, hub, clock });
    await settle();
    expect(await successor.reporter.restore()).toBe(1);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    await successor.reporter.idle();
    expect(hub.calls[0]?.facts).toEqual([
      { platformMessageId: fansly.platformMessageId, fanRef: fansly.fanRef, conversationRef: '810000000000000001', observedAt: fansly.observedAt, priced: false, withMedia: false, composedWith: 'reply', edited: true },
    ]);
    expect(SendAttributionsRequestSchema.safeParse(hub.calls[0]).success).toBe(true);
  });

  it('the same message of a page is one fact: reported twice, it is asked once; answered, it is never asked again', async () => {
    const { clock, hub, reporter } = world();
    const one = send();
    expect(reporter.report(one)).toBe('queued');
    expect(reporter.report(one)).toBe('known');
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(reporter.report(one)).toBe('known');
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(hub.calls.flatMap((call) => call.facts.map((fact) => fact.platformMessageId))).toEqual([one.platformMessageId]);
  });

  it('every answer of the hub is final, an outcome this build does not know too; a conflict is logged, never repeated', async () => {
    const { clock, hub, log, reporter } = world();
    hub.answers.push((request) => ({ pageLabel: request.pageLabel, results: [{ platformMessageId: request.facts[0]!.platformMessageId, outcome: 'conflict' }, { platformMessageId: request.facts[1]!.platformMessageId, outcome: 'superseded' }], serverNow: '' }));
    reporter.report(send());
    reporter.report(send());
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(hub.calls).toHaveLength(1);
    expect(reporter.pending).toBe(0);
    expect(log.entries.find((entry) => entry.msg === 'send attributions reported')).toMatchObject({ level: 'warn', fields: { facts: 2, conflict: 1, other: 1 } });
  });

  it('nobody signed in: there is nobody whose send it could be', () => {
    const { reporter, store } = world({ now: null });
    expect(reporter.report(send())).toBe('signed-out');
    expect(reporter.pending).toBe(0);
    expect(owedIn(store)).toEqual([]);
  });
});

describe('a send seen only by its receipt (Fansly `pageSent`), and how its text was written', () => {
  const CHAT = '810000000000000001';
  const receipt = (over: Partial<SendAttributionInput> = {}): SendAttributionInput => send({ source: 'fansly-extension', conversationRef: CHAT, composedWith: 'unknown', ...over });
  /** The same message's human send, heard later: its draft was our Reply, changed before the send. */
  const human = (of: SendAttributionInput, over: Partial<SendAttributionInput> = {}): SendAttributionInput => ({ ...of, observedAt: new Date(NOW_MS + 5_000).toISOString(), composedWith: 'reply', edited: true, ...over });
  const factOf = (of: SendAttributionInput, how: { composedWith: string; edited?: boolean }) => ({ platformMessageId: of.platformMessageId, fanRef: of.fanRef, conversationRef: CHAT, observedAt: of.observedAt, priced: of.priced, withMedia: of.withMedia, ...how });

  /** Two people of one browser, a hub that keeps rows, and the next instance of the event page over the same journal. */
  function kept(refines = true) {
    const owner: { now: string | null } = { now: OWNER };
    const hub = new KeepingHub(owner, refines);
    const first = world(owner, { hub });
    return {
      ...first,
      hub,
      told: () => hub.calls.map((call) => call.facts),
      /** The event page is gone with its timers and memory; the next one starts with the journal alone. */
      slept: () => world(owner, { hub, store: first.store, clock: new FakeClock(NOW_MS) }),
    };
  }

  it('goes at once under the person signed in when it was taken, whoever signs in after', async () => {
    const { clock, reporter, store, owner, told } = kept();
    const media = receipt({ withMedia: true });
    expect(reporter.report(media)).toBe('queued');
    await settle();
    expect(owedIn(store).map((owed) => [owed.platformMessageId, owed.owner])).toEqual([[media.platformMessageId, OWNER]]);
    owner.now = OTHER;
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(told()).toEqual([]);
    owner.now = OWNER;
    reporter.resume();
    await reporter.idle();
    expect(told()).toEqual([[factOf(media, { composedWith: 'unknown' })]]);
  });

  it('its human send before the batch left makes one fact of both: the receipt’s time and person, the human send’s button', async () => {
    const { clock, reporter, owner, told } = kept();
    const typed = receipt();
    reporter.report(typed);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS - 1);
    // The person signed in now is another one: the receipt's sender stays.
    owner.now = OTHER;
    expect(reporter.report(human(typed))).toBe('queued');
    owner.now = OWNER;
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(told()).toEqual([[factOf(typed, { composedWith: 'reply', edited: true })]]);
    expect(reporter.pending).toBe(0);
  });

  it('its human send after the hub answered goes as a second fact of the same message, once: the first one’s time, never its own', async () => {
    const { clock, hub, reporter, told } = kept();
    const typed = receipt();
    reporter.report(typed);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    expect(told()).toEqual([[factOf(typed, { composedWith: 'unknown' })]]);
    expect(reporter.report(human(typed))).toBe('queued');
    expect(reporter.report(human(typed))).toBe('known');
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    expect(reporter.report(human(typed))).toBe('known');
    expect(reporter.report(typed)).toBe('known');
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(told()).toEqual([[factOf(typed, { composedWith: 'unknown' })], [factOf(typed, { composedWith: 'reply', edited: true })]]);
    expect(SendAttributionsRequestSchema.safeParse(hub.calls[1]).success).toBe(true);
    expect(hub.outcomes).toEqual(['recorded', 'recorded']);
    expect(reporter.pending).toBe(0);
  });

  it('its human send while the first fact is on its way waits for that answer, through its retries too, and only then goes', async () => {
    const { clock, hub, reporter, told } = kept();
    let open = (): void => undefined;
    hub.gate = new Promise((resolve) => (open = resolve));
    hub.answers.push(transportError());
    const typed = receipt();
    reporter.report(typed);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    expect(reporter.report(human(typed))).toBe('queued');
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    // Neither beside the first one nor instead of it.
    expect(told()).toEqual([[factOf(typed, { composedWith: 'unknown' })]]);
    open();
    await clock.advance(5_000);
    await reporter.idle();
    expect(told()).toEqual([[factOf(typed, { composedWith: 'unknown' })], [factOf(typed, { composedWith: 'unknown' })], [factOf(typed, { composedWith: 'reply', edited: true })]]);
    expect(hub.outcomes).toEqual(['recorded', 'recorded']);
    expect(reporter.report(human(typed))).toBe('known');
    expect(reporter.pending).toBe(0);
  });

  it('the human send first and its receipt after is one fact; `unknown` never follows anything', async () => {
    const { clock, reporter, told } = kept();
    const typed = human(receipt());
    const lost = receipt();
    reporter.report(typed);
    expect(reporter.report({ ...typed, composedWith: 'unknown' })).toBe('known');
    reporter.report(lost);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    expect(reporter.report({ ...typed, composedWith: 'unknown' })).toBe('known');
    expect(reporter.report(human(lost, { composedWith: 'unknown', edited: true }))).toBe('known');
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(told()).toEqual([[factOf(typed, { composedWith: 'reply', edited: true }), factOf(lost, { composedWith: 'unknown' })]]);
  });

  it('a hub that does not refine yet answers `duplicate`: final, the second fact is not repeated', async () => {
    const { clock, hub, reporter } = kept(false);
    const typed = receipt();
    reporter.report(typed);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    reporter.report(human(typed));
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(hub.outcomes).toEqual(['recorded', 'duplicate']);
    expect(reporter.report(human(typed))).toBe('known');
    expect(reporter.pending).toBe(0);
  });

  it('another person signed in between the two: the second fact is the sender’s and waits for their sign-in, over the event page’s sleep too', async () => {
    const w = kept();
    const typed = receipt();
    w.reporter.report(typed);
    await w.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    w.owner.now = OTHER;
    expect(w.reporter.report(human(typed))).toBe('queued');
    await w.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await w.reporter.idle();
    expect(w.hub.calls).toHaveLength(1);
    expect(owedIn(w.store)).toMatchObject([{ platformMessageId: typed.platformMessageId, owner: OWNER, observedAt: typed.observedAt, composedWith: 'reply' }]);

    const next = w.slept();
    expect(await next.reporter.restore()).toBe(1);
    await next.reporter.idle();
    expect(w.hub.calls).toHaveLength(1);
    w.owner.now = OWNER;
    expect(next.reporter.resume()).toBe(1);
    await next.reporter.idle();
    expect(w.told()[1]).toEqual([factOf(typed, { composedWith: 'reply', edited: true })]);
    expect(w.hub.rows.get(typed.platformMessageId)).toMatchObject({ by: OWNER, observedAt: typed.observedAt, composedWith: 'reply', edited: true });
  });

  it('the event page slept after the first fact was answered: the human send still tells how, and changes neither the author nor the time', async () => {
    const w = kept();
    const typed = receipt();
    const theirs = receipt();
    w.reporter.report(typed);
    w.reporter.report(theirs);
    await w.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await w.reporter.idle();
    expect(owedIn(w.store)).toEqual([]);

    const next = w.slept();
    await next.reporter.restore();
    expect(next.reporter.report(human(typed))).toBe('queued');
    await next.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    // And with another person signed in by then: the first report stands whole.
    w.owner.now = OTHER;
    next.reporter.report(human(theirs));
    await next.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await next.reporter.idle();
    expect(w.hub.outcomes).toEqual(['recorded', 'recorded', 'recorded', 'conflict']);
    expect(w.hub.rows.get(typed.platformMessageId)).toMatchObject({ by: OWNER, observedAt: typed.observedAt, composedWith: 'reply', edited: true });
    expect(w.hub.rows.get(theirs.platformMessageId)).toMatchObject({ by: OWNER, observedAt: theirs.observedAt, composedWith: 'unknown' });
  });

  it('the event page slept with the first fact unanswered: the next one tells the message once, whole, however early its human send comes', async () => {
    const w = kept();
    w.hub.gate = new Promise(() => undefined);
    const before = receipt();
    const after = receipt();
    const wholesReceipt = receipt();
    const whole = human(wholesReceipt);
    w.reporter.report(before);
    w.reporter.report(after);
    w.reporter.report(whole);
    await w.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    expect(w.hub.calls).toHaveLength(1);
    // Heard while the first fact was on its way, and journaled there.
    w.reporter.report(human(before));
    await settle();

    w.hub.gate = null;
    const next = w.slept();
    // Before the journal is read: a human send of an owed receipt, and the receipt of an owed human send.
    next.reporter.report(human(after));
    next.reporter.report(wholesReceipt);
    await next.reporter.restore();
    await next.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await next.reporter.idle();
    expect(w.told().slice(1)).toEqual([[factOf(before, { composedWith: 'reply', edited: true }), factOf(after, { composedWith: 'reply', edited: true }), factOf(whole, { composedWith: 'reply', edited: true })]]);
    expect(next.reporter.pending).toBe(0);
  });

  it('a second fact the hub did not hear survives the event page as the first one does', async () => {
    const w = kept();
    const typed = receipt();
    w.reporter.report(typed);
    await w.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    w.hub.answers.push(transportError());
    w.reporter.report(human(typed));
    await w.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    expect(w.hub.outcomes).toEqual(['recorded']);

    const next = w.slept();
    expect(await next.reporter.restore()).toBe(1);
    await next.reporter.idle();
    expect(w.hub.rows.get(typed.platformMessageId)).toMatchObject({ observedAt: typed.observedAt, composedWith: 'reply' });
    expect(owedIn(w.store)).toEqual([]);
  });

  it('a clock that runs fast: the fact completed while the hub refused its time goes once more, corrected and whole', async () => {
    const { clock, hub, reporter } = kept();
    const ahead = 10 * 60_000;
    clock.t = NOW_MS + ahead;
    const typed = receipt({ observedAt: new Date(NOW_MS + ahead).toISOString() });
    const calls: SendAttributionsRequest[] = [];
    let open = (): void => undefined;
    const gate = new Promise<void>((resolve) => (open = resolve));
    hub.sendAttributions = async (request) => {
      calls.push(request);
      await gate;
      return { pageLabel: request.pageLabel, results: request.facts.map((fact) => ({ platformMessageId: fact.platformMessageId, outcome: Date.parse(fact.observedAt) > NOW_MS + 5 * 60_000 ? 'out_of_range' : 'recorded' })), serverNow: new Date(NOW_MS).toISOString() };
    };
    reporter.report(typed);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    reporter.report(human(typed));
    open();
    await reporter.idle();
    expect(calls).toHaveLength(2);
    const second = calls[1]?.facts[0];
    expect(second).toMatchObject({ composedWith: 'reply', edited: true });
    expect(Math.abs(Date.parse(second?.observedAt ?? '') - NOW_MS)).toBeLessThan(1_000);
    expect(reporter.pending).toBe(0);
  });

  it('a journal of the build that held receipts is read as it is: the held one goes at once, a broken one is dropped', async () => {
    const w = kept();
    const typed = receipt();
    const old = { ...typed, owner: OWNER, at: NOW_MS, holdUntil: NOW_MS + 60_000 };
    w.store.data.set(SEND_ATTRIBUTIONS_KEY, { v: 1, owed: [old, { ...old, platformMessageId: '7011', composedWith: 'guess' }] });
    expect(await w.reporter.restore()).toBe(1);
    await w.reporter.idle();
    expect(w.told()).toEqual([[factOf(typed, { composedWith: 'unknown' })]]);
    expect(owedIn(w.store)).toEqual([]);
    // And its human send completes it, as a receipt of this build.
    w.reporter.report(human(typed));
    await w.clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await w.reporter.idle();
    expect(w.hub.rows.get(typed.platformMessageId)).toMatchObject({ composedWith: 'reply' });
  });

  it('leaves an unreadable journal intact, and sends the receipt a later save recovers', async () => {
    const first = world();
    const old = receipt();
    first.reporter.report(old);
    await first.reporter.idle();
    const { store, hub } = first;
    const writes = store.writes;
    // The first instance's timers are gone with it.
    const { clock, reporter, log } = world({ now: OWNER }, { store, hub, clock: new FakeClock(NOW_MS) });
    const one = send();
    const two = send();
    store.failReads = true;
    reporter.report(one);
    await reporter.idle();
    expect(store.writes).toBe(writes);
    expect(owedIn(store).map((fact) => fact.platformMessageId)).toEqual([old.platformMessageId]);
    expect(log.entries).toMatchObject([{ level: 'warn', code: 'CG-STORAGE-READ' }]);

    store.failReads = false;
    reporter.report(two);
    await reporter.idle();
    expect(owedIn(store).map((fact) => fact.platformMessageId)).toEqual([old.platformMessageId, one.platformMessageId, two.platformMessageId]);
    expect(hub.calls).toEqual([]);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(hub.calls.flatMap((call) => call.facts.map((fact) => fact.platformMessageId)).sort()).toEqual([old.platformMessageId, one.platformMessageId, two.platformMessageId].sort());
    expect(owedIn(store)).toEqual([]);
  });
});

describe('what is owed', () => {
  it('is journaled before the hub is asked, ids only, and leaves the journal when the hub answers', async () => {
    const { clock, reporter, store } = world();
    const one = send({ priced: true });
    reporter.report(one);
    await settle();
    expect(owedIn(store)).toEqual([expect.objectContaining({ platformMessageId: one.platformMessageId, owner: OWNER, priced: true })]);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(owedIn(store)).toEqual([]);
  });

  it('belongs to the person who sent: another person’s sign-in never reports it, the sender’s next sign-in does', async () => {
    const owner = { now: OWNER as string | null };
    const { clock, hub, reporter } = world(owner);
    reporter.report(send());
    owner.now = null;
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    owner.now = OTHER;
    expect(reporter.resume()).toBe(0);
    const theirs = send();
    reporter.report(theirs);
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(hub.calls.flatMap((call) => call.facts.map((fact) => fact.platformMessageId))).toEqual([theirs.platformMessageId]);
    expect(reporter.pending).toBe(1);
    owner.now = OWNER;
    expect(reporter.resume()).toBe(1);
    await reporter.idle();
    expect(hub.calls).toHaveLength(2);
    expect(reporter.pending).toBe(0);
  });

  it('the next instance of the event page delivers what the previous one owed; too old, foreign or broken entries go', async () => {
    const first = world();
    first.hub.answers.push(transportError());
    first.reporter.report(send());
    await settle();
    const stored = owedIn(first.store);
    expect(stored).toHaveLength(1);
    first.store.data.set(SEND_ATTRIBUTIONS_KEY, {
      v: 1,
      owed: [...stored, { ...stored[0], platformMessageId: '7009', at: NOW_MS - SEND_ATTRIBUTION_KEEP_MS - 1 }, { broken: true }, { ...stored[0], platformMessageId: '7010', text: undefined, priced: 'yes' }],
    });
    const hub = new ScriptedHub();
    const second = world({ now: OWNER }, { store: first.store, hub, clock: first.clock });
    expect(await second.reporter.restore()).toBe(1);
    await second.reporter.idle();
    expect(hub.calls.flatMap((call) => call.facts.map((fact) => fact.platformMessageId))).toEqual([stored[0]!.platformMessageId]);
    expect(owedIn(first.store)).toEqual([]);
  });

  it('a send the next instance takes before it read its journal never writes over what the previous one owed', async () => {
    const first = world();
    const old = send();
    first.reporter.report(old);
    await settle();
    const owner: { now: string | null } = { now: OWNER };
    const second = world(owner, { store: first.store, hub: first.hub, clock: first.clock });
    // A tab's report reaches the next instance before its restore step ran.
    const fresh = send();
    expect(second.reporter.report(fresh)).toBe('queued');
    await settle();
    owner.now = null;
    expect(await second.reporter.restore()).toBe(2);
    await second.reporter.idle();
    expect(owedIn(first.store).map((owed) => owed.platformMessageId)).toEqual([old.platformMessageId, fresh.platformMessageId]);
    // The sender signs in again: both go, the older first.
    owner.now = OWNER;
    expect(second.reporter.resume()).toBe(1);
    await second.reporter.idle();
    expect(first.hub.calls.flatMap((call) => call.facts.map((fact) => fact.platformMessageId))).toEqual([old.platformMessageId, fresh.platformMessageId]);
  });
});
