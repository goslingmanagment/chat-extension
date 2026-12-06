// The shift's greeting backlog (2026-12-06): the fans nobody greeted between an hour and a day ago, both ends included,
// one per fan before the age, the expired and an unreadable time left out (the latter makes the count a lower bound),
// those who got nothing first.

import { type AudienceNewItem } from '@cg/contracts/hub';
import { describe, expect, it } from 'vitest';

import { GREET_BACKLOG_FROM_MS, GREET_BACKLOG_UNTIL_MS, backlogBadge, backlogCandidates, compareBacklog, computePageBacklog, countBacklog, inBacklog } from './backlog';
import { newcomerRow } from './rows';

const NOW = Date.UTC(2026, 11, 6, 12, 0, 0);
const iso = (ms: number): string => new Date(ms).toISOString();
const HOUR = 3_600_000;

type Over = Partial<Omit<AudienceNewItem, 'thread'>> & { readonly thread?: Partial<NonNullable<AudienceNewItem['thread']>> | null };

function item(fanRef: string, agoMs: number, over: Over = {}): AudienceNewItem {
  const { thread, ...rest } = over;
  return {
    eventRef: `evt-${fanRef}-${String(agoMs)}`,
    fanRef,
    username: null,
    displayName: null,
    kind: 'new',
    trial: false,
    subscribedAt: iso(NOW - agoMs),
    subscribedAtSource: 'notification',
    status: { isSubscriber: true, subscriptionStatus: 'active', endsAt: null, asOf: null, source: 'webhook' },
    // An automatic welcome went at the subscription: a message of the model, the archive whole.
    thread:
      thread === null
        ? null
        : { lastMessageAt: iso(NOW - agoMs), lastFanMessageAt: null, lastModelMessageAt: iso(NOW - agoMs), storedMessageCount: 1, coverage: 'complete', backfillComplete: true, ...thread },
    claim: { greeting: 'none', lease: 'none', heldBy: null, custody: null },
    ...rest,
  };
}

describe('computePageBacklog', () => {
  it('counts the hour to the day, both ends included, by the hub’s clock', () => {
    const items = [
      item('1', GREET_BACKLOG_FROM_MS - 1),
      item('2', GREET_BACKLOG_FROM_MS),
      item('3', 5 * HOUR),
      item('4', GREET_BACKLOG_UNTIL_MS),
      item('5', GREET_BACKLOG_UNTIL_MS + 1),
    ];
    expect(computePageBacklog(items, iso(NOW))).toEqual({ total: 3, quiet: 0, complete: true });
  });

  it('one row per fan before the age: the fan’s newest subscription decides', () => {
    // The newest event (20 min ago) is the reminder's; the older one (5 h) says nothing of the fan now.
    expect(computePageBacklog([item('7', 20 * 60_000), item('7', 5 * HOUR)], iso(NOW)).total).toBe(0);
    expect(computePageBacklog([item('7', 5 * HOUR), item('7', 30 * HOUR)], iso(NOW)).total).toBe(1);
  });

  it('leaves out the expired, the greeted, the fan who wrote since, a hand send; keeps one who wrote before', () => {
    const items = [
      item('a', 2 * HOUR, { status: { isSubscriber: false, subscriptionStatus: 'expired', endsAt: null, asOf: null, source: 'sweep' } }),
      item('b', 2 * HOUR, { claim: { greeting: 'confirmed', lease: 'none', heldBy: null, custody: null } }),
      item('c', 2 * HOUR, { thread: { lastFanMessageAt: iso(NOW - HOUR) } }),
      item('d', 2 * HOUR, { lastPersonalSendAt: iso(NOW - HOUR) }),
      item('e', 2 * HOUR, { kind: 'returning', thread: { lastFanMessageAt: iso(NOW - 40 * 86_400_000) } }),
    ];
    expect(computePageBacklog(items, iso(NOW))).toEqual({ total: 1, quiet: 0, complete: true });
  });

  it('an unreadable time is left out and makes the count a lower bound; so does an unreadable hub clock', () => {
    expect(computePageBacklog([item('1', 2 * HOUR), item('2', 2 * HOUR, { subscribedAt: 'yesterday' })], iso(NOW))).toEqual({ total: 1, quiet: 0, complete: false });
    expect(computePageBacklog([item('1', 2 * HOUR)], 'now')).toEqual({ total: 0, quiet: 0, complete: false });
  });

  it('counts as quiet only those proven to have got nothing since the subscription', () => {
    const items = [
      item('proven', 2 * HOUR, { kind: 'returning', thread: { lastMessageAt: null, lastModelMessageAt: null, storedMessageCount: 0 } }),
      item('unknown', 2 * HOUR, { thread: null }),
      item('partial', 2 * HOUR, { thread: { lastModelMessageAt: null, coverage: 'partial' } }),
      item('welcomed', 2 * HOUR),
    ];
    expect(computePageBacklog(items, iso(NOW))).toEqual({ total: 4, quiet: 1, complete: true });
  });
});

describe('countBacklog', () => {
  it('follows the clock between reads: one fan passes the hour, another the day', () => {
    const { candidates } = backlogCandidates([item('young', 58 * 60_000), item('old', GREET_BACKLOG_UNTIL_MS - 5 * 60_000)], iso(NOW));
    expect(countBacklog(candidates, NOW).total).toBe(1);
    expect(countBacklog(candidates, NOW + 3 * 60_000).total).toBe(2);
    expect(countBacklog(candidates, NOW + 10 * 60_000)).toEqual({ total: 1, quiet: 0 });
  });
});

describe('backlogBadge', () => {
  it('«7», «7+» of a lower bound, «99+», never «0»', () => {
    expect(backlogBadge(7, true)).toBe('7');
    expect(backlogBadge(7, false)).toBe('7+');
    expect(backlogBadge(150, true)).toBe('99+');
    expect(backlogBadge(0, true)).toBeNull();
    expect(backlogBadge(0, false)).toBeNull();
  });
});

describe('the window’s order and filter', () => {
  it('proven quiet first, then quiet as far as known, then those a message reached; a returning fan first; oldest first', () => {
    const rows = [
      item('welcomed-old', 9 * HOUR),
      item('unknown', 3 * HOUR, { thread: null }),
      item('proven-new', 2 * HOUR, { thread: { lastModelMessageAt: null } }),
      item('proven-returning', 2 * HOUR, { kind: 'returning', thread: { lastModelMessageAt: null } }),
      item('proven-old', 6 * HOUR, { thread: { lastModelMessageAt: null } }),
    ].map(newcomerRow);
    expect([...rows].sort(compareBacklog).map((row) => row.fanRef)).toEqual(['proven-returning', 'proven-old', 'proven-new', 'unknown', 'welcomed-old']);
  });

  it('a row is in the backlog by the same rule as the count', () => {
    expect(inBacklog(newcomerRow(item('1', 2 * HOUR)), NOW)).toBe(true);
    expect(inBacklog(newcomerRow(item('1', 30 * 60_000)), NOW)).toBe(false);
    expect(inBacklog(newcomerRow(item('1', 2 * HOUR, { claim: { greeting: 'confirmed', lease: 'none', heldBy: null, custody: null } })), NOW)).toBe(false);
  });
});
