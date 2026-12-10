// Fansly's legacy profile statistics (`/creator/profilestats`, 2026-12-10): the page's Direct line of the «Profile
// Views» and «Unique Profile Visitors» charts. A visit by an outside landing is now its own code, `10011`, beside the
// plain Direct `10001` (and the old `1`); the page draws all three as Direct: `(1 === P || 10011 === P) && (P = 10001)`
// in its `generateProfileViewsDataset` and `generateUniqueProfileViewersDataset`. Its traffic source bar sums them per
// bucket; its two line charts push one point per row and key the points by their time, so the bucket's last Direct
// row overwrites the others and the line shows a part of the bucket.
// - The fix sums a bucket's Direct rows (`1`, `10001`, `10011`, each at most once) into one `10001` row at the first
//   one's place (its other fields, the interaction time too, the first row's), in the answer of exactly
//   `/api/v1/it/amoie/stats` (the page's one reader of it) before the page reads it. «Profile Views» are exact then, as the bar's; «Unique Profile Visitors» are an upper bound (a visitor of both
//   kinds in one bucket counts twice): the exact ones are the hub's.
// - A bucket with a Direct code twice, or a count that is not a safe non-negative integer, stays as it came; so does
//   every other row (other sources, the media's `datapoints`) and every other answer.
// - How: `load` comes to our listener first (the instance's first `load` listener: xhr-tap.ts), before Angular's
//   (`responseType = 'text'`, it reads `response` when it is defined). The instance gets its own `response`, the folded
//   text, a value property over the prototype's getter; `responseText` stays the server's (FBuddy, our observer, the
//   live journal read it). Taken off at `loadend` (index.ts `end`), or at once when the request is opened again
//   (`readystatechange` below DONE, a listener only on an instance we touched). Never the prototype, never `open` or
//   `send` (xhr-tap.ts).
// - Off on the old extension's page, after `dispose()`, and on any other request: there it costs one `includes`.
// Remove this file, `load` of xhr-tap.ts and its wiring in index.ts when Fansly's bundle (`pnpm fansly:bundle`) no
// longer has `(1 === P || 10011 === P) && (P = 10001)` in both chart builders (they sum per bucket, or `10011` is a
// series of its own: remove the same day), when the legacy route is gone, or when the page's API client leaves XHR.

import { isPlain, type Plain } from '@cg/host-kit/main/check';
import type { Guard } from '@cg/host-kit/main/guard';

import { RESPONSE_MAX_CHARS } from './protocol';
import { apiRest } from './responses';
import type { TapNatives } from './ws-tap';

const STATS = 'it/amoie/stats';
/** The address's mark: the first look at every answer of the page. */
const MARK = '/api/v1/it/amoie/stats';
/** The code the page draws every Direct row as. */
const DIRECT = 10001;
const isDirect = (type: unknown): boolean => type === 1 || type === DIRECT || type === 10011;
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** Whether the address is exactly the API's `/it/amoie/stats` (a query after it or none). */
export function isProfileStats(url: string, origins: readonly string[]): boolean {
  if (!url.includes(MARK)) return false;
  const rest = apiRest(url, origins);
  return rest === STATS || (rest !== null && rest.startsWith(`${STATS}?`));
}

/** A bucket's rows with its Direct rows summed into one at the first one's place; null — nothing to sum, or a row not trusted. */
function foldBucket(stats: readonly unknown[]): unknown[] | null {
  const out: unknown[] = [];
  const seen: unknown[] = [];
  let first = -1;
  for (const row of stats) {
    if (!isPlain(row) || !isDirect(row['type'])) {
      out.push(row);
      continue;
    }
    const views = row['views'];
    const uniqueViewers = row['uniqueViewers'];
    if (seen.includes(row['type']) || !isCount(views) || !isCount(uniqueViewers)) return null;
    seen.push(row['type']);
    if (first < 0) {
      first = out.length;
      out.push(row);
      continue;
    }
    const prev = out[first] as Plain;
    const sumViews = (prev['views'] as number) + views;
    const sumViewers = (prev['uniqueViewers'] as number) + uniqueViewers;
    if (!Number.isSafeInteger(sumViews) || !Number.isSafeInteger(sumViewers)) return null;
    // The profile's charts draw no interaction time: the first row's stays.
    out[first] = { ...prev, type: DIRECT, views: sumViews, uniqueViewers: sumViewers };
  }
  return seen.length > 1 ? out : null;
}

/** Sums the Direct rows of every bucket of the profile's series in `body` (in place); false — nothing changed. */
export function foldProfileSeries(body: unknown): boolean {
  if (!isPlain(body) || body['success'] !== true) return false;
  const response = body['response'];
  const dataset = isPlain(response) ? response['dataset'] : null;
  const points = isPlain(dataset) ? dataset['profileDatapoints'] : null;
  if (!Array.isArray(points)) return false;
  let changed = false;
  for (const point of points) {
    if (!isPlain(point) || !Array.isArray(point['stats'])) continue;
    const folded = foldBucket(point['stats']);
    if (folded === null) continue;
    point['stats'] = folded;
    changed = true;
  }
  return changed;
}

export interface StatsNatives {
  readonly parse: (text: string) => unknown;
  readonly stringify: (value: unknown) => string;
  readonly listenOn: TapNatives['listenOn'];
  /** EventTarget.prototype.removeEventListener, captured at install (not the capture phase). */
  readonly unlistenOn: (target: EventTarget, type: string, listener: (event: Event) => void) => void;
  readonly guard: Guard;
  /** MAIN observes: not stood down, not disposed, no old extension on the page. */
  readonly active: () => boolean;
}

export interface ProfileStatsFix {
  /** At the request's `load`, before the page's listeners: the folded answer as the instance's own `response`. */
  load(request: XMLHttpRequest): void;
  /** At `loadend`, or when the request is opened again: the instance's own `response` taken off, if it is still ours. */
  release(request: XMLHttpRequest): void;
}

export function createProfileStatsFix(origins: readonly string[], natives: StatsNatives): ProfileStatsFix {
  const { parse, stringify, listenOn, unlistenOn, guard, active } = natives;
  /** The folded text each touched request carries; none until the first. */
  let mine: WeakMap<XMLHttpRequest, string> | null = null;

  const release = (request: XMLHttpRequest): void => {
    if (mine === null) return;
    const ours = mine.get(request);
    if (ours === undefined) return;
    mine.delete(request);
    unlistenOn(request, 'readystatechange', reopened);
    const desc = Reflect.getOwnPropertyDescriptor(request, 'response');
    // Someone else's property since (or ours redefined): left as it is.
    if (desc !== undefined && desc.value === ours && desc.writable === false && desc.enumerable === false) Reflect.deleteProperty(request, 'response');
  };
  // A page's `load` listener may open the request again at once: `readystatechange` comes inside its `open()`.
  const reopened = guard('xhrStatsOpen', (event: Event) => {
    const request = event.target as XMLHttpRequest;
    if (request.readyState !== 4) release(request);
  });

  return {
    load(request) {
      const url = request.responseURL;
      if (!url.includes(MARK) || !active()) return;
      const status = request.status;
      const type = request.responseType;
      if (status < 200 || status > 299 || status === 204 || (type !== '' && type !== 'text') || !isProfileStats(url, origins)) return;
      if (Reflect.getOwnPropertyDescriptor(request, 'response') !== undefined) return;
      const raw = request.responseText;
      if (raw.length > RESPONSE_MAX_CHARS || !raw.includes('profileDatapoints')) return;
      let body: unknown;
      try {
        body = parse(raw);
      } catch {
        // Not JSON: the page gets it as it came.
        return;
      }
      if (!foldProfileSeries(body)) return;
      const folded = stringify(body);
      if (!Reflect.defineProperty(request, 'response', { value: folded, configurable: true })) return;
      (mine ??= new WeakMap()).set(request, folded);
      listenOn(request, 'readystatechange', reopened);
    },
    release,
  };
}
