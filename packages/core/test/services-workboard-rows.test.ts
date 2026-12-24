// Workboard's rows in the background (services/workboard-rows.ts), on a hub the test plays. What a mistake here costs:
// a fan's or a person's rows shown to another one, a hub asked again and again by every browser at once, a frame that
// stands on old rows. So: a background unloaded and started anew, the sleep of the machine, another person, another
// chat, a hub that does not serve the rows, one that breaks, a gap.

import type { WorkboardRow, WorkboardRows, WorkboardRowsQuery, WorkboardRowsScope, WorkboardStreamQuery } from '@cg/contracts/hub';
import type { WorkboardRowsMessage } from '@cg/contracts/report-board';
import { describe, expect, it } from 'vitest';

import { CHAT_STAYS_MS, OFF_MS, POLL_FOR_MS, SAVE_GAP_MS, SILENCE_MS, WorkboardRowsFeed, rowsScopeOf } from '../src/services/workboard-rows';
import { FakeClock, settle } from './support/clock';

const NOW = Date.parse('2026-12-24T10:00:00.000Z');
const KEY = 'workboard.rows';
const FAN_A: WorkboardRowsScope = { page: 'model-one', fan: '101' };
const FAN_B: WorkboardRowsScope = { page: 'model-one', fan: '202' };

const row = (k: string, i: string, r = 1): WorkboardRow => ({ k, i, r, x: { words: `${k} ${i}` } });
const refusal = (status: number, retryAfterMs: number | null = null): Error => Object.assign(new Error(String(status)), { name: 'HubCallError', failure: { kind: 'http', status, error: null, reason: null, retryAfterMs } });

interface Stream {
  readonly query: WorkboardStreamQuery;
  readonly cut: () => boolean;
  say(event: object): Promise<void>;
  end(error?: Error): Promise<void>;
}

/** The browser: its session storage and tabs outlive a background; `start` makes the next one, and the one before does nothing more. */
function browserOf() {
  const clock = new FakeClock(NOW);
  const stored = new Map<string, unknown>();
  let lives = 0;
  const world = {
    clock,
    stored,
    owner: 'hub|1' as string | null,
    tabs: 1,
    chat: null as WorkboardRowsScope | null,
    /** The hub's rows for a scope, or why it refuses. */
    answer: (query: WorkboardRowsQuery): WorkboardRows | Error => rowsOf([row('report', '7'), ...(query.fan === undefined ? [] : [row('fan', query.fan)])]),
    reads: [] as WorkboardRowsQuery[],
    streams: [] as Stream[],
    told: [] as { readonly tab: string; readonly message: WorkboardRowsMessage }[],
    start(): WorkboardRowsFeed {
      const mine = (lives += 1);
      return new WorkboardRowsFeed({
        clock: {
          now: () => clock.now(),
          setTimer: (ms, fn) => clock.setTimer(ms, () => (mine === lives ? fn() : undefined)),
          clearTimer: (handle) => clock.clearTimer(handle),
        },
        random: () => 0,
        owner: () => world.owner,
        tabs: () => world.tabs,
        chat: () => world.chat,
        hub: () => ({
          workboardRows: async (query) => {
            world.reads.push(query);
            const answer = world.answer(query);
            if (answer instanceof Error) throw answer;
            return answer;
          },
          workboardStream: (query, onEvent, signal) =>
            new Promise((resolve, reject) => {
              signal.addEventListener('abort', () => resolve());
              world.streams.push({
                query,
                cut: () => signal.aborted,
                say: async (event) => {
                  onEvent(event);
                  await settle();
                },
                end: async (error) => {
                  if (error === undefined) resolve();
                  else reject(error);
                  await settle();
                },
              });
            }),
        }),
        session: {
          get: async (keys) => ({ ok: true, value: Object.fromEntries(keys.filter((key) => stored.has(key)).map((key) => [key, structuredClone(stored.get(key))])) }),
          set: async (items) => {
            for (const [key, value] of Object.entries(items)) stored.set(key, structuredClone(value));
            return { ok: true, value: undefined };
          },
          remove: async (keys) => {
            for (const key of keys) stored.delete(key);
            return { ok: true, value: undefined };
          },
        },
        tell: (message, tab) => void world.told.push({ tab, message: structuredClone(message) }),
      });
    },
    get stream(): Stream {
      return world.streams.at(-1) as Stream;
    },
    kinds: (): string[] => world.told.splice(0).map(({ message }) => (message.t === 'rows:event' ? message.event.t : message.t)),
    snapshots: (): WorkboardRows[] => world.told.flatMap(({ message }) => (message.t === 'rows:snapshot' ? [message.state as unknown as WorkboardRows] : [])),
  };
  return world;
}

const rowsOf = (rows: readonly WorkboardRow[], cursor = 'c:0.w:10', more: string | null = null): WorkboardRows => ({
  schema: 3, build: 'b1', epoch: 'e1', cursor, now: new Date(NOW).toISOString(), rights: 'r1', rows: [...rows], sets: [], absent: [], health: {}, more,
});
const hello = (cursor = 'c:0.w:10') => ({ t: 'hello', epoch: 'e1', cursor, build: 'b1', schema: 3, now: new Date(NOW).toISOString(), health: {} });
const change = (prev: string, cursor: string, ...changes: object[]) => ({ t: 'rows', prev, cursor, changes, at: '' });
const ids = (state: WorkboardRows | undefined): string[] => (state?.rows ?? []).map((one) => `${one.k}:${one.i}`);

describe('Workboard’s rows in the background', () => {
  it('every portion is read, then one stream for all tabs; a frame made later gets the rows as they are now, with nothing asked', async () => {
    const world = browserOf();
    world.answer = (query) => (query.more === undefined ? rowsOf([row('report', '7')], 'c:0.w:10', 'rest') : rowsOf([row('shift', '3')], 'c:0.w:12'));
    const feed = world.start();
    await feed.follow('tab-1', 'subscribe');
    await settle();
    expect(world.reads).toEqual([{ scope: 'narrow' }, { scope: 'narrow', more: 'rest' }]);
    expect(ids(world.snapshots()[0])).toEqual(['report:7', 'shift:3']);
    // From the first portion's place: what changed while the rest came is told again.
    expect(world.stream.query).toMatchObject({ scope: 'narrow', cursor: 'c:0.w:10', epoch: 'e1', rights: 'r1', schema: 3, build: 'b1' });
    await world.stream.say(hello());
    await world.stream.say(change('c:0.w:10', 'c:0.w:13', { k: 'report', i: '7', r: 13, del: 1 }, row('report', '8', 13)));
    world.told.length = 0;
    await feed.follow('tab-2', 'subscribe');
    expect(world.told.map(({ tab }) => tab)).toEqual(['tab-2', 'tab-2']);
    expect(ids(world.snapshots()[0])).toEqual(['shift:3', 'report:8']);
    expect(world.snapshots()[0]?.cursor).toBe('c:0.w:13');
    expect([world.reads.length, world.streams.length]).toEqual([2, 1]);
  });

  it('a background started anew gives out the kept rows at once and catches up with the one request of the stream', async () => {
    const world = browserOf();
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    await world.stream.say(hello());
    await world.stream.say(change('c:0.w:10', 'c:0.w:11', row('question', '5', 11)));
    await world.clock.advance(SAVE_GAP_MS);
    // Unloaded: nothing of it runs on; the browser's session storage and the tab stay.
    world.reads.length = 0;
    world.streams.length = 0;
    world.told.length = 0;
    await world.start().follow('tab-1', 'subscribe');
    expect(ids(world.snapshots()[0])).toEqual(['report:7', 'question:5']);
    await settle();
    expect(world.reads).toEqual([]);
    expect(world.streams.map(({ query }) => query.cursor)).toEqual(['c:0.w:11']);
  });

  it('kept at most once in two seconds, however many changes come', async () => {
    const world = browserOf();
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    await world.stream.say(hello());
    await world.clock.advance(1);
    const cursors = new Set<unknown>();
    for (let at = 10; at < 30; at += 1) {
      await world.stream.say(change(`c:0.w:${String(at)}`, `c:0.w:${String(at + 1)}`, row('question', String(at), at + 1)));
      await world.clock.advance(100);
      cursors.add((world.stored.get(KEY) as { state: WorkboardRows }).state.cursor);
    }
    expect(cursors.size).toBeLessThanOrEqual(2);
  });

  it('another person: everything of the one before is gone from memory and storage before a frame hears a word', async () => {
    const world = browserOf();
    const feed = world.start();
    await feed.follow('tab-1', 'subscribe');
    await world.clock.advance(SAVE_GAP_MS);
    expect(world.stored.has(KEY)).toBe(true);
    const before = world.stream;
    world.owner = null;
    feed.sessionChanged();
    await settle();
    expect(before.cut()).toBe(true);
    expect(world.stored.has(KEY)).toBe(false);
    world.told.length = 0;
    await feed.follow('tab-1', 'subscribe');
    expect(world.kinds()).toEqual(['rows:off']);
    world.owner = 'hub|2';
    feed.sessionChanged();
    world.answer = () => rowsOf([row('report', '99')]);
    await feed.follow('tab-1', 'subscribe');
    await settle();
    expect(world.snapshots().map(ids)).toEqual([['report:99']]);
  });

  it('rows kept for another person are erased by the background that finds them, and never handed out', async () => {
    const world = browserOf();
    await world.start().follow('tab-1', 'subscribe');
    await world.clock.advance(SAVE_GAP_MS);
    world.owner = 'hub|2';
    world.told.length = 0;
    world.answer = () => rowsOf([row('report', '99')]);
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    expect(world.snapshots().map(ids)).toEqual([['report:99']]);
  });

  it('another chat: the fan before is dropped here and in storage, the one the person stays on is asked for once', async () => {
    const world = browserOf();
    world.chat = FAN_A;
    const feed = world.start();
    await feed.follow('tab-1', 'subscribe');
    await world.clock.advance(SAVE_GAP_MS);
    expect(world.reads).toEqual([{ scope: 'narrow', ...FAN_A }]);
    expect(ids(world.snapshots()[0])).toContain('fan:101');
    world.told.length = 0;
    const before = world.stream;
    // Clicked through three chats: the last one alone is asked for, and a beat that says it again changes nothing.
    for (const fan of ['11', '12', '202']) {
      world.chat = { ...FAN_B, fan };
      feed.chatMoved();
      await world.clock.advance(CHAT_STAYS_MS / 2);
    }
    feed.chatMoved();
    expect(world.reads).toHaveLength(1);
    world.answer = () => new Error('not yet');
    await world.clock.advance(CHAT_STAYS_MS / 2);
    expect(before.cut()).toBe(true);
    expect(world.reads.at(-1)).toEqual({ scope: 'narrow', ...FAN_B });
    // Until its rows come, nothing of the first fan is anywhere: a frame that asks gets none of them.
    expect(world.stored.has(KEY)).toBe(false);
    await feed.follow('tab-1', 'resync');
    expect(world.snapshots()).toEqual([]);
    world.answer = (query) => rowsOf([row('fan', query.fan ?? '')]);
    await world.clock.advance(2_000);
    expect(world.snapshots().map(ids)).toEqual([['fan:202']]);
    expect(world.stream.query).toMatchObject(FAN_B);
  });

  it('kept rows of the chat before are not given out when another chat is open by now', async () => {
    const world = browserOf();
    world.chat = FAN_A;
    await world.start().follow('tab-1', 'subscribe');
    await world.clock.advance(SAVE_GAP_MS);
    world.chat = FAN_B;
    world.told.length = 0;
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    expect(world.snapshots().map(ids)).toEqual([['report:7', 'fan:202']]);
  });

  it.each([404, 400, 403])('a hub that does not serve the rows (%i): one request, `rows:off`, and nothing for ten minutes whatever happens', async (status) => {
    const world = browserOf();
    world.answer = () => refusal(status);
    let feed = world.start();
    await feed.follow('tab-1', 'subscribe');
    await settle();
    expect(world.kinds()).toEqual(['rows:off']);
    await feed.follow('tab-2', 'subscribe');
    await feed.follow('tab-2', 'resync');
    world.chat = FAN_A;
    feed.chatMoved();
    await world.clock.advance(OFF_MS / 2);
    // The background was unloaded meanwhile: the next one remembers.
    feed = world.start();
    await feed.follow('tab-1', 'subscribe');
    expect(new Set(world.kinds())).toEqual(new Set(['rows:off']));
    await world.clock.advance(OFF_MS / 2 - 1_000);
    expect([world.reads.length, world.streams.length]).toEqual([1, 0]);
    world.answer = () => rowsOf([row('report', '7')]);
    await world.clock.advance(2_000);
    expect(world.kinds()).toEqual(['rows:snapshot', 'rows:link']);
  });

  it('a hub without the one frame (the facade’s own check) is asked for nothing: `rows:off`', async () => {
    const world = browserOf();
    world.answer = () => Object.assign(new Error('capabilityMissing'), { name: 'HubCheckError' });
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    expect(world.kinds()).toEqual(['rows:off']);
  });

  it('rows refused later (a stream answered 404): `rows:off`, and what was held is gone', async () => {
    const world = browserOf();
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    await world.stream.say(hello());
    await world.stream.end();
    await world.clock.advance(1_000);
    world.told.length = 0;
    await world.stream.end(refusal(404));
    expect(world.kinds()).toEqual(['rows:off']);
    await world.clock.advance(SAVE_GAP_MS);
    expect(world.stored.get(KEY)).toMatchObject({ state: null });
  });

  it('breaks are waited out longer each time, as long as the hub asks, and `bye` by its own word', async () => {
    const world = browserOf();
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    const opened: number[] = [];
    for (const error of [refusal(503), refusal(503), refusal(503), refusal(503), refusal(429, 40_000)]) {
      const count = world.streams.length;
      await world.stream.end(error);
      const failed = world.clock.now();
      while (world.streams.length === count) await world.clock.advance(500);
      opened.push(world.clock.now() - failed);
    }
    expect(opened).toEqual([1_000, 2_000, 5_000, 15_000, 40_000]);
    await world.stream.say(hello());
    await world.stream.say({ t: 'bye', retryMs: 5_000 });
    const count = world.streams.length;
    await world.stream.end();
    await world.clock.advance(5_000);
    expect(world.streams).toHaveLength(count);
    await world.clock.advance(300);
    expect(world.streams).toHaveLength(count + 1);
    // From the place it stood at, and nothing read anew for any of it.
    expect(world.stream.query.cursor).toBe('c:0.w:10');
    expect(world.reads).toHaveLength(1);
  });

  it('a stream something on the way keeps to itself is a long poll of the same events for ten minutes', async () => {
    const world = browserOf();
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    expect(world.stream.query.wait).toBeUndefined();
    await world.clock.advance(7_000);
    expect(world.stream.query.wait).toBe(7);
    // An answer with nothing new: the next question three seconds after this one was asked (a second ago).
    const count = world.streams.length;
    await world.stream.say(hello());
    await world.stream.end();
    await world.clock.advance(1_900);
    expect(world.streams).toHaveLength(count);
    await world.clock.advance(200);
    expect(world.streams).toHaveLength(count + 1);
    world.clock.t += POLL_FOR_MS;
    await world.stream.end();
    await world.clock.advance(4_000);
    expect(world.stream.query.wait).toBeUndefined();
  });

  it('the machine slept: the dead connection is cut and one stream goes on from the same place, not taken for a silent hub', async () => {
    const world = browserOf();
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    await world.stream.say(hello());
    const slept = world.stream;
    world.told.length = 0;
    // The timers did not run while it slept: they all come late, at once.
    world.clock.t += 40 * 60_000;
    await world.clock.advance(1);
    expect(slept.cut()).toBe(true);
    expect(world.kinds()).toEqual(['rows:link']);
    await world.clock.advance(1_500);
    expect(world.streams).toHaveLength(2);
    expect(world.stream.query).toMatchObject({ cursor: 'c:0.w:10' });
    expect(world.stream.query.wait).toBeUndefined();
    expect(world.reads).toHaveLength(1);
  });

  it('a hub silent for ten seconds: the frames are told so, the stream is opened anew', async () => {
    const world = browserOf();
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    await world.stream.say(hello());
    world.told.length = 0;
    const silent = world.stream;
    await world.clock.advance(SILENCE_MS);
    expect(silent.cut()).toBe(true);
    expect(world.told.map(({ message }) => message)).toEqual([{ t: 'rows:link', state: 'down', heardAt: NOW }]);
  });

  it('a gap, another epoch or the hub’s word to begin anew: everything is read again and the frames get it whole', async () => {
    const world = browserOf();
    await world.start().follow('tab-1', 'subscribe');
    await settle();
    let reads = 1;
    for (const event of [change('c:0.w:11', 'c:0.w:12', row('question', '1', 12)), { ...hello(), epoch: 'e2' }, { t: 'resync', why: 'lost' }, { t: 'upgrade', build: 'b2', compatible: false }]) {
      world.told.length = 0;
      await world.stream.say(event);
      await world.clock.advance(1_000);
      expect(world.reads).toHaveLength((reads += 1));
      expect(world.snapshots()).toHaveLength(1);
      await world.stream.say(hello());
      await world.stream.say({ t: 'beat', cursor: 'c:0.w:10', now: new Date(world.clock.now()).toISOString() });
    }
  });

  it('rights got narrower: what is held may no longer be theirs and is dropped, storage too, before the rest is read', async () => {
    const world = browserOf();
    const feed = world.start();
    await feed.follow('tab-1', 'subscribe');
    await world.clock.advance(SAVE_GAP_MS);
    await world.stream.say(hello());
    world.told.length = 0;
    await world.stream.say({ t: 'revoke', what: 'all' });
    expect(world.stored.has(KEY)).toBe(false);
    expect(world.kinds()).toEqual(['revoke']);
    await feed.follow('tab-2', 'subscribe');
    expect(world.kinds()).toEqual([]);
  });

  it('the last tab of a site gone: the stream is cut; the next one starts it again from the same place', async () => {
    const world = browserOf();
    const feed = world.start();
    await feed.follow('tab-1', 'subscribe');
    await settle();
    world.tabs = 0;
    feed.tabGone('tab-1');
    await settle();
    expect(world.stream.cut()).toBe(true);
    await world.clock.advance(60_000);
    expect(world.streams).toHaveLength(1);
    world.tabs = 1;
    await feed.follow('tab-2', 'subscribe');
    await settle();
    expect(world.streams).toHaveLength(2);
    expect(world.reads).toHaveLength(1);
  });
});

describe('whose chat the rows are asked for (rowsScopeOf)', () => {
  const tab = (scope: WorkboardRowsScope | null, inFront: boolean, updatedAt: number) => ({ scope, inFront, updatedAt });

  it('the chat in front; none in front — the one asked for stays; none asked for — the last one said', () => {
    expect(rowsScopeOf([tab(FAN_A, false, 9), tab(FAN_B, true, 5)], FAN_A)).toEqual(FAN_B);
    expect(rowsScopeOf([tab(FAN_B, false, 9), tab(null, true, 10)], FAN_A)).toEqual(FAN_A);
    expect(rowsScopeOf([tab(FAN_A, false, 3), tab(FAN_B, false, 9)], null)).toEqual(FAN_B);
    expect(rowsScopeOf([tab(null, true, 1)], null)).toBeNull();
  });
});
