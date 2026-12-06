// The greeting reminder counts only the current subscription (2026-12-06, the owner: «>= subscribedAt»): a fan who wrote
// in an earlier subscription and came back is due again, and their reminder is not withdrawn for that old message.

import { type AudienceNewItem } from '@cg/contracts/hub';
import { describe, expect, it } from 'vitest';

import { dueGreetings, greetingEnded } from './remind';

const NOW = Date.UTC(2026, 11, 6, 12, 0, 0);
const iso = (ms: number): string => new Date(ms).toISOString();

function item(agoMs: number, lastFanMessageAt: string | null): AudienceNewItem {
  return {
    eventRef: 'evt-1',
    fanRef: '5005',
    username: 'back_again',
    displayName: null,
    kind: 'returning',
    trial: false,
    subscribedAt: iso(NOW - agoMs),
    subscribedAtSource: 'notification',
    status: { isSubscriber: true, subscriptionStatus: 'active', endsAt: null, asOf: null, source: 'webhook' },
    thread: { lastMessageAt: lastFanMessageAt, lastFanMessageAt, lastModelMessageAt: null, storedMessageCount: 4, coverage: 'complete', backfillComplete: true },
    claim: { greeting: 'none', lease: 'none', heldBy: null, custody: null },
  };
}

describe('the reminder and the current subscription', () => {
  it('a returning fan who wrote only in an earlier subscription is due', () => {
    expect(dueGreetings([item(4 * 60_000, iso(NOW - 30 * 86_400_000))], iso(NOW))).toHaveLength(1);
    expect(greetingEnded(item(4 * 60_000, iso(NOW - 30 * 86_400_000)))).toBe(false);
  });

  it('a message of this subscription is a conversation: no reminder, and the shown one goes', () => {
    expect(dueGreetings([item(4 * 60_000, iso(NOW - 60_000))], iso(NOW))).toHaveLength(0);
    expect(greetingEnded(item(4 * 60_000, iso(NOW - 60_000)))).toBe(true);
  });
});
