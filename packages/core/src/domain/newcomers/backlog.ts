// The greeting backlog of a shift (2026-12-06, the owner: «счётчик 1–24 ч по всем загруженным страницам ChatSpace» and
// one summary when a shift starts or the person comes back from a break): the fans of «Новые» nobody greeted who
// subscribed between an hour and a day ago. The first hour is the greeting reminder's (`remind.ts`), past a day the
// fan is the audit's. The rule is the list's own (`greetingStatus` «none»), counted by the hub's clock: a fan who wrote
// since this subscription, was greeted by hand or through us, or whose subscription is over is not waiting. One row per
// fan, the newest subscription, before the age is looked at: an older event of a fan says nothing of the fan now.
// Nothing here sends or writes: the number and the order are all it gives.

import { type AudienceNewItem } from '@cg/contracts/hub';

import { fanWroteSince, greetingStatus, historyComplete, modelQuietSince, newcomerRow, type NewcomerRow } from './rows';

/** A fan is in the backlog from this long after subscribing (inclusive): before it, the reminder's. */
export const GREET_BACKLOG_FROM_MS = 60 * 60_000;
/** …until this long after subscribing (inclusive): later, only the audit's. */
export const GREET_BACKLOG_UNTIL_MS = 24 * 60 * 60_000;
/** No input in any working tab this long: the next input starts a new shift (the summary). */
export const GREET_BACKLOG_BREAK_MS = 60 * 60_000;
/** Pages of the hub's list read per page of ours at most (100 rows each). */
export const MAX_BACKLOG_PAGES = 3;
/** The window the backlog reads: wider than its day, so a fan at the day's edge is still in the answer. */
export const GREET_BACKLOG_WINDOW_HOURS = 48;
/** A page whose last row is this much older than the day needs no next page. */
export const GREET_BACKLOG_EDGE_SLACK_MS = 10 * 60_000;
/** The badge stops counting here («99+»). */
export const GREET_BACKLOG_BADGE_MAX = 99;

/**
 * What reached the fan since the subscription: `proven` — nothing, and the hub's archive of the fan is whole (no
 * automatic welcome went either); `unknown` — nothing the hub holds, but its archive is not whole; `outgoing` — a
 * message of the model (a welcome, a mass message) is there.
 */
export type BacklogQuiet = 'proven' | 'unknown' | 'outgoing';

/** A fan nobody greeted as the backlog keeps them between reads: the count follows the clock without a new read. */
export interface BacklogCandidate {
  readonly fanRef: string;
  /** Epoch ms of the subscription (the hub's time). */
  readonly subscribedAt: number;
  readonly quiet: BacklogQuiet;
  readonly returning: boolean;
}

/** One page's backlog: how many wait, how many of them got nothing at all, and whether the number is whole. */
export interface PageBacklog {
  readonly total: number;
  /** Of `total`, those proven to have got no message since the subscription. */
  readonly quiet: number;
  /** false — the list was read in part, or a row had a time that cannot be read: «N+». */
  readonly complete: boolean;
}

export function quietOf(row: Pick<NewcomerRow, 'subscribedAt' | 'thread'>): BacklogQuiet {
  if (!modelQuietSince(row)) return 'outgoing';
  return historyComplete(row) ? 'proven' : 'unknown';
}

/** The subscription's age is inside the backlog's hours: [1 h, 24 h], both ends included. */
export function inBacklogAge(ageMs: number): boolean {
  return ageMs >= GREET_BACKLOG_FROM_MS && ageMs <= GREET_BACKLOG_UNTIL_MS;
}

/** The fan waits for a greeting: «none» by the list's own rule, today's subscription, not over. */
function waiting(row: NewcomerRow): boolean {
  return row.subscription.state !== 'expired' && greetingStatus(row.claim, undefined, null, fanWroteSince(row), row.personalSendAt).s === 'none';
}

/** A row of «Новые» counts in the backlog at `nowMs` (the hub's clock): the window's own filter, so it shows what the badge counts. */
export function inBacklog(row: NewcomerRow, nowMs: number): boolean {
  const at = Date.parse(row.subscribedAt);
  return Number.isFinite(at) && Number.isFinite(nowMs) && inBacklogAge(nowMs - at) && waiting(row);
}

/**
 * The fans of one answer (or of several pages of it, in cursor order) who wait now or will within the day, one per fan
 * (the newest subscription, the hub's order), the expired and the greeted left out. A row whose time cannot be read is
 * left out and makes the result incomplete; so does a `serverNow` that cannot be read.
 */
export function backlogCandidates(items: readonly AudienceNewItem[], serverNow: string): { readonly candidates: BacklogCandidate[]; readonly complete: boolean } {
  const now = Date.parse(serverNow);
  if (!Number.isFinite(now)) return { candidates: [], complete: false };
  const seen = new Set<string>();
  const candidates: BacklogCandidate[] = [];
  let complete = true;
  for (const item of items) {
    if (seen.has(item.fanRef)) continue;
    seen.add(item.fanRef);
    const row = newcomerRow(item);
    const at = Date.parse(row.subscribedAt);
    if (!Number.isFinite(at)) {
      complete = false;
      continue;
    }
    if (now - at > GREET_BACKLOG_UNTIL_MS || !waiting(row)) continue;
    candidates.push({ fanRef: row.fanRef, subscribedAt: at, quiet: quietOf(row), returning: row.kind === 'returning' });
  }
  return { candidates, complete };
}

/** How many of the candidates wait at `nowMs`, and how many of them got nothing at all. */
export function countBacklog(candidates: readonly BacklogCandidate[], nowMs: number): { readonly total: number; readonly quiet: number } {
  let total = 0;
  let quiet = 0;
  for (const candidate of candidates) {
    if (!inBacklogAge(nowMs - candidate.subscribedAt)) continue;
    total += 1;
    if (candidate.quiet === 'proven') quiet += 1;
  }
  return { total, quiet };
}

/** One page's backlog from an answer of «Новые» (or several pages of it) at the hub's `serverNow`. */
export function computePageBacklog(items: readonly AudienceNewItem[], serverNow: string): PageBacklog {
  const { candidates, complete } = backlogCandidates(items, serverNow);
  return { ...countBacklog(candidates, Date.parse(serverNow)), complete };
}

/** The badge's text: «7», «7+» while the number is not whole, «99+»; null — nobody waits (never «0»). */
export function backlogBadge(total: number, complete: boolean): string | null {
  if (total <= 0) return null;
  if (total > GREET_BACKLOG_BADGE_MAX) return `${String(GREET_BACKLOG_BADGE_MAX)}+`;
  return complete ? String(total) : `${String(total)}+`;
}

const QUIET_RANK: Readonly<Record<BacklogQuiet, number>> = { proven: 0, unknown: 1, outgoing: 2 };

/**
 * The backlog's order in «Новые» (the owner: those who got nothing come first): proven quiet, then quiet as far as the
 * hub knows, then those a message reached; inside each a returning fan first; then the oldest subscription first (the
 * nearest to the day's edge).
 */
export function compareBacklog(a: NewcomerRow, b: NewcomerRow): number {
  return QUIET_RANK[quietOf(a)] - QUIET_RANK[quietOf(b)] || Number(b.kind === 'returning') - Number(a.kind === 'returning') || Date.parse(a.subscribedAt) - Date.parse(b.subscribedAt);
}
