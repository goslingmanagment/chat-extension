import { describe, expect, it } from 'vitest';

import { fanWroteSince, greetingStatus, historyComplete, modelQuietSince, newcomerRow, NO_LOCAL_GREETING } from './rows';

const NO_CLAIM = { greeting: 'none', lease: 'none', heldBy: null, custody: null } as const;
const AT = '2026-10-22T02:06:26.626Z';

describe('greetingStatus', () => {
  // 2026-10-22, Mia VIP: the welcome, then the chatter's own greeting typed in ChatSpace; the row said «Не поздоровались».
  it('a send by hand since the subscription is a greeting', () => {
    expect(greetingStatus(NO_CLAIM, NO_LOCAL_GREETING, null, false, AT)).toEqual({ s: 'greeted', at: AT });
    expect(greetingStatus(NO_CLAIM, NO_LOCAL_GREETING, null, true, AT)).toEqual({ s: 'greeted', at: AT });
  });

  it('outgoing messages alone are still no greeting', () => {
    expect(greetingStatus(NO_CLAIM, NO_LOCAL_GREETING, null, false, null)).toEqual({ s: 'none' });
  });
});

describe('the current subscription (2026-12-06)', () => {
  const SUB = '2026-12-05T10:00:00.000Z';
  const thread = (over: { lastFanMessageAt?: string | null; lastModelMessageAt?: string | null; coverage?: string; backfillComplete?: boolean } = {}) => ({
    storedMessages: 3,
    lastMessageAt: null,
    lastFanMessageAt: null,
    lastModelMessageAt: null,
    coverage: 'complete',
    backfillComplete: true,
    ...over,
  });

  it('a fan wrote only when the message is of this subscription (at its moment counts)', () => {
    expect(fanWroteSince({ subscribedAt: SUB, thread: thread({ lastFanMessageAt: '2026-12-01T10:00:00.000Z' }) })).toBe(false);
    expect(fanWroteSince({ subscribedAt: SUB, thread: thread({ lastFanMessageAt: SUB }) })).toBe(true);
    expect(fanWroteSince({ subscribedAt: SUB, thread: thread({ lastFanMessageAt: '2026-12-05T11:00:00.000Z' }) })).toBe(true);
    expect(fanWroteSince({ subscribedAt: SUB, thread: null })).toBe(false);
    expect(fanWroteSince({ subscribedAt: SUB, thread: thread() })).toBe(false);
  });

  it('a time that cannot be read is taken as written: never a reminder the data cannot back', () => {
    expect(fanWroteSince({ subscribedAt: 'not a time', thread: thread({ lastFanMessageAt: '2026-12-01T10:00:00.000Z' }) })).toBe(true);
    expect(fanWroteSince({ subscribedAt: SUB, thread: thread({ lastFanMessageAt: 'garbage' }) })).toBe(true);
  });

  it('the model is quiet with nothing of its since the subscription; an unreadable time is not quiet', () => {
    expect(modelQuietSince({ subscribedAt: SUB, thread: thread() })).toBe(true);
    expect(modelQuietSince({ subscribedAt: SUB, thread: null })).toBe(true);
    expect(modelQuietSince({ subscribedAt: SUB, thread: thread({ lastModelMessageAt: '2026-12-04T10:00:00.000Z' }) })).toBe(true);
    expect(modelQuietSince({ subscribedAt: SUB, thread: thread({ lastModelMessageAt: SUB }) })).toBe(false);
    expect(modelQuietSince({ subscribedAt: SUB, thread: thread({ lastModelMessageAt: 'garbage' }) })).toBe(false);
  });

  it('the history is whole only with the hub’s complete coverage read back to its start', () => {
    expect(historyComplete({ thread: thread() })).toBe(true);
    expect(historyComplete({ thread: thread({ coverage: 'partial' }) })).toBe(false);
    expect(historyComplete({ thread: thread({ backfillComplete: false }) })).toBe(false);
    expect(historyComplete({ thread: null })).toBe(false);
  });

  it('a row keeps the hub’s coverage of the thread', () => {
    const row = newcomerRow({
      eventRef: 'evt-1',
      fanRef: '5005',
      username: null,
      displayName: null,
      kind: 'returning',
      trial: false,
      subscribedAt: SUB,
      subscribedAtSource: 'notification',
      status: { isSubscriber: true, subscriptionStatus: 'active', endsAt: null, asOf: null, source: 'webhook' },
      thread: { lastMessageAt: null, lastFanMessageAt: null, lastModelMessageAt: null, storedMessageCount: 0, coverage: 'partial', backfillComplete: false },
      claim: NO_CLAIM,
    });
    expect(row.thread).toMatchObject({ coverage: 'partial', backfillComplete: false });
  });
});
