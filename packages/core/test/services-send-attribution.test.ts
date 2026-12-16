// Who sent each message (decision X48; hub `clientSendAttributions`): every
// send of the person that the page's own response named is reported to the
// hub under their sign-in — a report of what happened, never a send. What
// the hub has not answered is owed and journaled; every answer is final.

import { SendAttributionsRequestSchema, type SendAttributionsRequest, type SendAttributionsResult } from '@cg/contracts';
import { SEND_ATTRIBUTIONS_KEY, SEND_ATTRIBUTION_BATCH_MS, SEND_ATTRIBUTION_KEEP_MS, SEND_ATTRIBUTION_RECEIPT_HOLD_MS, SendAttributionReporter, type SendAttributionInput } from '@cg/core/services';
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

const transportError = (): Error => Object.assign(new Error('offline'), { name: 'HubCallError', failure: { kind: 'transport', failure: 'network' } });

function world(owner: { now: string | null } = { now: OWNER }, shared?: { readonly store: MemoryStore; readonly hub: ScriptedHub; readonly clock: FakeClock }) {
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

describe('a send seen only by its receipt (Fansly `pageSent`)', () => {
  const receipt = (over: Partial<SendAttributionInput> = {}): SendAttributionInput => send({ source: 'fansly-extension', conversationRef: '810000000000000001', withMedia: true, composedWith: 'unknown', receipt: true, ...over });

  it('is taken at once under the person signed in now, journaled, and held for its human send before it goes', async () => {
    const { clock, hub, reporter, store, owner } = world();
    const media = receipt();
    expect(reporter.report(media)).toBe('queued');
    await settle();
    expect(owedIn(store).map((owed) => [owed.platformMessageId, owed.owner])).toEqual([[media.platformMessageId, OWNER]]);
    // Another person signs in under the hold: the send stays its sender's.
    owner.now = OTHER;
    await clock.advance(SEND_ATTRIBUTION_RECEIPT_HOLD_MS);
    await reporter.idle();
    expect(hub.calls).toEqual([]);
    owner.now = OWNER;
    reporter.resume();
    await reporter.idle();
    expect(hub.calls.map((call) => call.facts)).toEqual([[{ platformMessageId: media.platformMessageId, fanRef: media.fanRef, conversationRef: '810000000000000001', observedAt: media.observedAt, priced: false, withMedia: true, composedWith: 'unknown' }]]);
  });

  it('its human send under the hold tells how the text was written — one fact, its first time, its sender', async () => {
    const { clock, hub, reporter, owner } = world();
    const typed = receipt({ withMedia: false });
    expect(reporter.report(typed)).toBe('queued');
    await clock.advance(SEND_ATTRIBUTION_RECEIPT_HOLD_MS / 2);
    // The person signed in now is another one: the receipt's sender stays.
    owner.now = OTHER;
    const { receipt: _receipt, ...typedSend } = typed;
    expect(reporter.report({ ...typedSend, composedWith: 'hand', observedAt: new Date(NOW_MS + 30_000).toISOString() })).toBe('queued');
    owner.now = OWNER;
    await clock.advance(SEND_ATTRIBUTION_BATCH_MS);
    await reporter.idle();
    expect(hub.calls.map((call) => call.facts)).toEqual([[{ platformMessageId: typed.platformMessageId, fanRef: typed.fanRef, conversationRef: '810000000000000001', observedAt: typed.observedAt, priced: false, withMedia: false, composedWith: 'hand' }]]);
    expect(reporter.pending).toBe(0);
  });

  it('leaves an unreadable journal intact and wakes a held receipt recovered by a later save', async () => {
    const first = world();
    const held = receipt();
    first.reporter.report(held);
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
    expect(owedIn(store).map((fact) => fact.platformMessageId)).toEqual([held.platformMessageId]);
    expect(log.entries).toMatchObject([{ level: 'warn', code: 'CG-STORAGE-READ' }]);

    store.failReads = false;
    reporter.report(two);
    await reporter.idle();
    expect(owedIn(store).map((fact) => fact.platformMessageId)).toEqual([held.platformMessageId, one.platformMessageId, two.platformMessageId]);
    expect(hub.calls).toEqual([]);
    await clock.advance(SEND_ATTRIBUTION_RECEIPT_HOLD_MS - 1);
    expect(owedIn(store).map((fact) => fact.platformMessageId)).toEqual([held.platformMessageId]);
    await clock.advance(1);
    expect(hub.calls.at(-1)?.facts).toMatchObject([{ platformMessageId: held.platformMessageId }]);
    expect(owedIn(store)).toEqual([]);
  });

  it('a held receipt survives the event page: the next instance keeps its hold and its sender', async () => {
    const { clock, hub, reporter, store } = world();
    const media = receipt();
    reporter.report(media);
    const successor = world({ now: OWNER }, { store, hub, clock });
    await settle();
    expect(await successor.reporter.restore()).toBe(1);
    await clock.advance(SEND_ATTRIBUTION_RECEIPT_HOLD_MS - 1_000);
    await successor.reporter.idle();
    expect(hub.calls).toEqual([]);
    await clock.advance(1_000);
    await reporter.idle();
    await successor.reporter.idle();
    expect(hub.calls.flatMap((call) => call.facts.map((fact) => fact.platformMessageId))).toContain(media.platformMessageId);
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
