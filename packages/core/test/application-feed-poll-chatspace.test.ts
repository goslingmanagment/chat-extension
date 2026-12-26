// The OnlyFans feed's light reads of ChatSpace (hub #955): a lent poll reads each list back to the newest item the hub
// holds and no further; a page ChatSpace refused ends it; a poll not lent reads nothing.

import { type OnlyfansPollResult } from '@cg/contracts/hub';
import type { FeedPollPort, FeedPollRead } from '@cg/contracts/host';
import { FEED_POLL_BACKOFF_MS, pollAccount, startChatSpaceFeedPoll } from '@cg/core/application/hosts/chatspace/feed-poll';
import { describe, expect, it } from 'vitest';

const lent = (over: Partial<OnlyfansPollResult> = {}): OnlyfansPollResult => ({
  pageLabel: 'model-one', granted: true, holder: 'tab', nextAt: '2026-11-01T00:10:00.000Z',
  cursors: { subscribers: null, ledger: null }, maxPages: 5, serverNow: '2026-11-01T00:00:00.000Z', ...over,
});

/** ChatSpace's two lists, paged as OnlyMonster pages them. */
function chatspace(pages: Record<'subscribers' | 'ledger', FeedPollRead[]>): FeedPollPort & { readonly asked: string[] } {
  const asked: string[] = [];
  const left = { subscribers: [...pages.subscribers], ledger: [...pages.ledger] };
  return {
    asked,
    read(_acc, list, cursor) {
      asked.push(`${list}:${cursor ?? '-'}`);
      return Promise.resolve(left[list].shift() ?? { ok: true, refs: [], hasMore: false, next: null, oldestAt: null });
    },
  };
}
const page = (refs: string[], next: string | null, oldestAt: string | null = null): FeedPollRead => ({ ok: true, refs, hasMore: next !== null, next, oldestAt });
const now = (ms: number, fn: () => void) => {
  fn();
  return ms;
};

describe('a lent poll', () => {
  it('reads each list back to the hub’s newest item and no further', async () => {
    const port = chatspace({ subscribers: [page(['9', '8'], '8'), page(['7', '6'], '6'), page(['5'], null)], ledger: [page(['t3', 't2'], 't2')] });
    expect(await pollAccount({ port, setTimer: now }, '910101', lent({ cursors: { subscribers: '7', ledger: 't2' } }))).toEqual({ subscribers: true, ledger: true });
    expect(port.asked).toEqual(['subscribers:-', 'subscribers:8', 'ledger:-']);
  });

  it('never reads more than the hub’s pages, the first time too', async () => {
    const port = chatspace({ subscribers: Array.from({ length: 9 }, (_, n) => page([String(100 - n)], String(100 - n))), ledger: [] });
    await pollAccount({ port, setTimer: now }, '910101', lent({ maxPages: 3 }));
    expect(port.asked.filter((ask) => ask.startsWith('subscribers'))).toHaveLength(3);
  });

  it('stops at a page ChatSpace refused: nothing is asked again', async () => {
    const port = chatspace({ subscribers: [{ ok: false, reason: 'http', status: 429 }], ledger: [page(['t1'], null)] });
    expect(await pollAccount({ port, setTimer: now }, '910101', lent())).toEqual({ subscribers: false, ledger: false });
    expect(port.asked).toEqual(['subscribers:-']);
  });
});

describe('a deep grant (hub 0454, stage 2)', () => {
  const STOP = '2026-10-20T00:00:00.000Z';
  const deep = (ledgerMaxPages: number, over: Partial<OnlyfansPollResult> = {}): OnlyfansPollResult =>
    lent({ maxPages: ledgerMaxPages, cursors: { subscribers: 'n2', ledger: null }, deep: { ledgerStopBeforeAt: STOP, ledgerMaxPages }, ...over });
  /** Ledger pages of 20 sales, each a day older than the last: page n ends at 2026-10-(31 - n). */
  const ledger = (count: number): FeedPollRead[] =>
    Array.from({ length: count }, (_, n) => page([`t${String(n)}`], `c${String(n + 1)}`, `2026-10-${String(31 - n).padStart(2, '0')}T12:00:00.000Z`));

  it('reads the ledger back to the first page older than the hub asks, and says how deep it went', async () => {
    const port = chatspace({ subscribers: [page(['n3', 'n2'], 'n2')], ledger: ledger(20) });
    expect(await pollAccount({ port, setTimer: now }, '910101', deep(25))).toEqual({
      subscribers: true,
      ledger: true,
      deep: { ledgerOldestAt: '2026-10-19T12:00:00.000Z', ledgerPages: 13 },
    });
    // 2026-10-19 is the first page older than 2026-10-20: that page is read, none after it.
    expect(port.asked.filter((ask) => ask.startsWith('ledger'))).toHaveLength(13);
    expect(port.asked.at(-1)).toBe('ledger:c12');
  });

  it('the ledger’s pages are the deep pass’s own: no more than `ledgerMaxPages`, the subscribers no more than an ordinary poll', async () => {
    const port = chatspace({ subscribers: Array.from({ length: 12 }, (_, n) => page([`n${String(100 - n)}`], `n${String(100 - n)}`)), ledger: ledger(20) });
    const passed = await pollAccount({ port, setTimer: now }, '910101', deep(8, { cursors: { subscribers: null, ledger: null } }));
    expect(port.asked.filter((ask) => ask.startsWith('subscribers'))).toHaveLength(5);
    expect(port.asked.filter((ask) => ask.startsWith('ledger'))).toHaveLength(8);
    expect(passed).toEqual({ subscribers: true, ledger: true, deep: { ledgerOldestAt: '2026-10-24T12:00:00.000Z', ledgerPages: 8 } });
  });

  it('the oldest sale of any page counts, whatever its status or place on the page; a page with none adds no time', async () => {
    const port = chatspace({
      subscribers: [],
      ledger: [page(['t1'], 'c1', '2026-10-25T00:00:00.000Z'), page(['t2'], 'c2', null), page(['t3'], 'c3', '2026-10-28T00:00:00.000Z'), page(['t4'], null, '2026-10-22T00:00:00.000Z')],
    });
    expect(await pollAccount({ port, setTimer: now }, '910101', deep(25))).toMatchObject({ ledger: true, deep: { ledgerOldestAt: '2026-10-22T00:00:00.000Z', ledgerPages: 4 } });
  });

  it('keeps the pace: two seconds between any two pages', async () => {
    const waits: number[] = [];
    const port = chatspace({ subscribers: [page(['n2'], 'n1')], ledger: ledger(3) });
    await pollAccount({ port, setTimer: (ms, fn) => now(waits.push(ms), fn) }, '910101', deep(3));
    expect(waits).toEqual([2_000, 2_000, 2_000]);
  });

  it('a ledger with no row: depth unknown (null), the pages read said', async () => {
    const port = chatspace({ subscribers: [], ledger: [page([], null, null)] });
    expect(await pollAccount({ port, setTimer: now }, '910101', deep(25))).toEqual({ subscribers: true, ledger: true, deep: { ledgerOldestAt: null, ledgerPages: 1 } });
  });

  it('a page ChatSpace refused ends the pass: the ledger not passed, the depth as far as it got', async () => {
    const port = chatspace({ subscribers: [], ledger: [...ledger(2), { ok: false, reason: 'http', status: 429 }] });
    expect(await pollAccount({ port, setTimer: now }, '910101', deep(25))).toEqual({ subscribers: true, ledger: false, deep: { ledgerOldestAt: '2026-10-30T12:00:00.000Z', ledgerPages: 2 } });
  });

  it('without `deep` the poll is as before: both lists to `maxPages`, the ledger past the stop time, no `deep` in the report', async () => {
    const port = chatspace({ subscribers: [], ledger: ledger(20) });
    const passed = await pollAccount({ port, setTimer: now }, '910101', lent({ maxPages: 15 }));
    expect(passed).toEqual({ subscribers: true, ledger: true });
    expect(port.asked.filter((ask) => ask.startsWith('ledger'))).toHaveLength(15);
  });

  it('a `deep` it cannot read is an ordinary poll', async () => {
    const port = chatspace({ subscribers: [], ledger: ledger(20) });
    const passed = await pollAccount({ port, setTimer: now }, '910101', lent({ maxPages: 5, deep: { ledgerStopBeforeAt: 'soon', ledgerMaxPages: 25 } }));
    expect(passed).toEqual({ subscribers: true, ledger: true });
    expect(port.asked.filter((ask) => ask.startsWith('ledger'))).toHaveLength(5);
  });

  it('the poller reports the deep pass to the hub once, with its depth', async () => {
    let clock = 0;
    const timers: Array<{ at: number; fn: () => void }> = [];
    const port = chatspace({ subscribers: [page(['n2'], null)], ledger: ledger(20) });
    const answers: (OnlyfansPollResult | null)[] = [deep(25)];
    const reports: unknown[] = [];
    const stop = startChatSpaceFeedPoll({
      port,
      accounts: () => [{ host: 'chatspace', hostAccountId: '910101', platform: 'onlyfans', platformAccountId: '830000101', username: null, displayName: null }],
      lend: (_acc, _creator, passed) => {
        if (passed !== undefined) reports.push(passed);
        return Promise.resolve(passed === undefined ? (answers.shift() ?? null) : null);
      },
      clock: { now: () => clock },
      random: () => 0,
      setTimer: (ms, fn) => timers.push({ at: clock + ms, fn }),
      clearTimer: () => undefined,
    });
    for (let step = 0; step < 200 && timers.length > 0; step += 1) {
      timers.sort((a, b) => a.at - b.at);
      const next = timers.shift();
      if (next === undefined || next.at > 120_000) break;
      clock = next.at;
      next.fn();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    stop();
    expect(reports).toEqual([{ subscribers: true, ledger: true, deep: { ledgerOldestAt: '2026-10-19T12:00:00.000Z', ledgerPages: 13 } }]);
  });
});

describe('the tab’s poller', () => {
  it('asks the hub every minute while it answers: nothing is read until it lends the poll, a refused page backs off', async () => {
    let clock = 0;
    const timers: Array<{ at: number; fn: () => void }> = [];
    const port = chatspace({ subscribers: [{ ok: false, reason: 'http', status: 503 }], ledger: [] });
    // The hub's ten minutes are not up; at the fourth question a report handed in waits for the statement.
    const wait = lent({ granted: false, holder: 'server' });
    const answers: (OnlyfansPollResult | null)[] = [wait, wait, wait, lent({ holder: 'server' })];
    let questions = 0;
    const reports: unknown[] = [];
    const stop = startChatSpaceFeedPoll({
      port,
      accounts: () => [{ host: 'chatspace', hostAccountId: '910101', platform: 'onlyfans', platformAccountId: '830000101', username: null, displayName: null }],
      lend: (_acc, _creator, passed) => {
        if (passed !== undefined) {
          reports.push(passed);
          return Promise.resolve(null);
        }
        questions += 1;
        return Promise.resolve(answers.shift() ?? null);
      },
      clock: { now: () => clock },
      random: () => 0,
      setTimer: (ms, fn) => timers.push({ at: clock + ms, fn }),
      clearTimer: () => undefined,
    });
    const run = async (until: number): Promise<void> => {
      while (true) {
        timers.sort((a, b) => a.at - b.at);
        const next = timers[0];
        if (next === undefined || next.at > until) break;
        timers.shift();
        clock = next.at;
        next.fn();
        await new Promise((resolve) => setImmediate(resolve));
      }
      clock = until;
    };
    await run(3 * 60_000);
    expect(questions).toBe(3);
    expect(port.asked).toEqual([]);
    await run(4 * 60_000);
    expect(port.asked).toEqual(['subscribers:-']);
    // The hub hears how the pass went: «Новые» stay partial while it fails.
    expect(reports).toEqual([{ subscribers: false, ledger: false }]);
    // Refused: no read again within the back-off.
    await run(3 * 60_000 + FEED_POLL_BACKOFF_MS);
    expect(port.asked).toEqual(['subscribers:-']);
    expect(questions).toBe(4);
    // No answer (a tab the hub refuses, or the hub is away): the next question is ten minutes later, as before.
    await run(3 * 60_000 + 2 * FEED_POLL_BACKOFF_MS);
    expect(questions).toBe(5);
    stop();
  });
});
