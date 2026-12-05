// hub 0454: the hub's word that a fan's person took money back before, read open: a word this client cannot read is no
// warning, nothing of it is a sum, and a hub that does not say it changes nothing.

import { ChargebackRiskSchema, FanMarksSchema, SpenderDetailSchema } from '@cg/contracts/hub';
import { describe, expect, it } from 'vitest';

import { chargebackRiskOf } from './chargeback-risk';

const RISK = { count: 3, onThisPageCount: 1, onOtherPages: true, lastAt: '2026-11-20T09:15:00+03:00', kind: 'chargeback' };

describe('chargebackRiskOf', () => {
  it('the hub’s word as the panel and the header show it: the time in UTC', () => {
    expect(chargebackRiskOf(RISK)).toEqual({ kind: 'chargeback', count: 3, onThisPageCount: 1, onOtherPages: true, lastAt: '2026-11-20T06:15:00.000Z' });
    expect(chargebackRiskOf({ ...RISK, kind: 'refund', count: 1, onOtherPages: false, lastAt: null })).toEqual({ kind: 'refund', count: 1, onThisPageCount: 1, onOtherPages: false, lastAt: null });
  });

  it('none, absent (a hub before it), no count, a fraction or a kind not known here: no warning', () => {
    expect(chargebackRiskOf(null)).toBeNull();
    expect(chargebackRiskOf(undefined)).toBeNull();
    expect(chargebackRiskOf({ ...RISK, count: 0 })).toBeNull();
    expect(chargebackRiskOf({ ...RISK, count: 1.5 })).toBeNull();
    expect(chargebackRiskOf({ ...RISK, kind: 'dispute' })).toBeNull();
  });

  it('a count on this page never above the whole; a time that is none is null; a huge count stays a number a tab takes', () => {
    expect(chargebackRiskOf({ ...RISK, onThisPageCount: 7 })?.onThisPageCount).toBe(3);
    expect(chargebackRiskOf({ ...RISK, onThisPageCount: -1 })?.onThisPageCount).toBe(0);
    expect(chargebackRiskOf({ ...RISK, lastAt: 'yesterday' })?.lastAt).toBeNull();
    expect(chargebackRiskOf({ ...RISK, lastAt: '+275760-01-01T00:00:00Z' })?.lastAt).toBeNull();
    expect(chargebackRiskOf({ ...RISK, count: 1_000_000, onThisPageCount: 1_000_000 })).toMatchObject({ count: 9_999, onThisPageCount: 9_999 });
  });
});

describe('the hub’s answers with and without it', () => {
  it('a card and the marks of an older hub read as before; a new hub’s word is kept, open', () => {
    const field = SpenderDetailSchema.shape.chargebackRisk;
    expect(field.safeParse(undefined).success).toBe(true);
    expect(field.safeParse(null).success).toBe(true);
    const kept = field.safeParse(RISK);
    expect(kept.success && kept.data).toEqual(RISK);
    const marks = { pageLabel: 'model-two-fansly', fanRef: '920000000000000032', lists: [], blocklist: [], listsReadAt: null, blocklistReadAt: null };
    const older = FanMarksSchema.safeParse(marks);
    expect(older.success && 'chargebackRisk' in older.data).toBe(false);
    expect(FanMarksSchema.safeParse({ ...marks, chargebackRisk: { ...RISK, kind: 'something-new' } }).success).toBe(true);
    expect(ChargebackRiskSchema.safeParse({ ...RISK, count: 'two' }).success).toBe(false);
  });
});
