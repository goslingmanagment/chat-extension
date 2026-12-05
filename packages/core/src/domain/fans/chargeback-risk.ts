// «Был чарджбэк» / «Был возврат» (hub 0454): the hub's word that a fan's person took money back before, as the fan
// panel (both sites) and Fansly's chat header show it. The hub reads it open (contracts hub/wire.ts): here a count that
// is no positive integer, or a kind this client does not know, is no warning, and nothing of it is a sum or a page's
// name. Pure.

import { CHARGEBACK_RISK_COUNT_MAX, type ChargebackRisk } from '@cg/contracts/hub';
import { type ChargebackRiskVM } from '@cg/contracts/vm';

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/** The warning of the hub's word; null — nothing to warn of (none, absent, or not one this client can read). */
export function chargebackRiskOf(risk: ChargebackRisk | null | undefined): ChargebackRiskVM | null {
  if (risk === null || risk === undefined || (risk.kind !== 'chargeback' && risk.kind !== 'refund')) return null;
  if (!isCount(risk.count) || risk.count < 1) return null;
  const count = Math.min(risk.count, CHARGEBACK_RISK_COUNT_MAX);
  const here = isCount(risk.onThisPageCount) ? Math.min(risk.onThisPageCount, count) : 0;
  return { kind: risk.kind, count, onThisPageCount: here, onOtherPages: risk.onOtherPages === true, lastAt: isoOf(risk.lastAt) };
}

/** ISO 8601 UTC of a moment with a four-digit year; null — none, or not one. */
function isoOf(value: string | null): string | null {
  const at = value === null ? Number.NaN : Date.parse(value);
  if (!Number.isFinite(at)) return null;
  const iso = new Date(at).toISOString();
  return /^\d{4}-/.test(iso) ? iso : null;
}
