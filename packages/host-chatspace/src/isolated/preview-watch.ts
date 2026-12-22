// The previews ChatSpace itself shows, watched as they load. No request of ours and no byte read.
//
// Firefox says nothing about a picture whose body stopped half-way: no `load`, no `error` and no resource timing for
// 26–29 s, only `complete === false`. So beside the page's events (heard in the capture phase: they do not bubble) the
// pictures on screen are walked every SCAN_MS while the tab is visible, and one that stayed unloaded there for STALL_MS
// is a stall. A picture drawn as a CSS background is not seen at all: then `seen` stays 0, which says «not observed»,
// never «all is well».
//
// An address is looked at once, to tell OnlyMonster's media proxy from the rest and a picture given a new address from
// the same one; a 32-bit number of it is what stays in memory, and nothing of it leaves this file.

import type { PreviewPageOutcome } from '@cg/contracts/previews';

import { cdnUrl } from './cdn-photos';

export const SCAN_MS = 5000;
/** On screen this long and not loaded: cut. */
export const STALL_MS = 15_000;
/** Loaded, but it took this long. */
export const SLOW_MS = 5000;
/** Pictures of the proxy still waited for in one walk. */
export const WATCHED_MAX = 300;
/** Pictures of any address walked at most: a long chat with everything loaded. */
const WALKED_MAX = 3000;

interface Watched {
  /** The address's number (`addressMark`). */
  readonly mark: number;
  readonly since: number;
  /** Time on screen unloaded, over consecutive walks. */
  waited: number;
  lastWalk: number;
  ended: boolean;
}

export interface PreviewWatch {
  /** The addresses of the previews on screen now, the largest first: for «Проверить превью», which reads them again at once. */
  onScreen(max: number): string[];
  dispose(): void;
}

/** FNV-1a: one address against another of the same picture, and not a way back to it. */
function addressMark(url: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < url.length; i += 1) hash = Math.imul(hash ^ url.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

const isImage = (target: EventTarget | null): target is HTMLImageElement => (target as Partial<Element> | null)?.localName === 'img';

export function watchPreviews(win: Window, onOutcome: (outcome: PreviewPageOutcome) => void, now: () => number = () => Date.now()): PreviewWatch {
  const doc = win.document;
  const watched = new WeakMap<HTMLImageElement, Watched>();
  let walk = 0;

  const addressOf = (image: HTMLImageElement): string | null => {
    const url = image.currentSrc || image.src;
    return cdnUrl(url) ? url : null;
  };

  /** The picture as followed; a new address starts it over. */
  const follow = (image: HTMLImageElement, url: string): Watched => {
    const mark = addressMark(url);
    const known = watched.get(image);
    if (known?.mark === mark) return known;
    const fresh: Watched = { mark, since: now(), waited: 0, lastWalk: -1, ended: false };
    watched.set(image, fresh);
    onOutcome('seen');
    return fresh;
  };

  const end = (state: Watched, outcome: PreviewPageOutcome): void => {
    if (state.ended) return;
    state.ended = true;
    onOutcome(outcome);
  };

  /** How long the picture took: since it was first seen, or what the browser measured for a picture seen only as it ended. */
  const took = (state: Watched, url: string): number => {
    let measured = 0;
    try {
      measured = win.performance.getEntriesByName(url, 'resource').at(-1)?.duration ?? 0;
    } catch {
      // No timing: the time since it was seen stands.
    }
    return Math.max(now() - state.since, measured);
  };

  const settle = (image: HTMLImageElement, loaded: boolean): void => {
    const url = addressOf(image);
    if (url === null) return;
    const state = follow(image, url);
    if (state.ended) return;
    const ms = took(state, url);
    end(state, loaded ? (ms >= SLOW_MS ? 'slow' : 'ok') : ms >= STALL_MS ? 'error_late' : 'error_fast');
  };

  /** On screen, with its place in view; one that has no size yet still has a place. */
  const inView = (image: HTMLImageElement): boolean => {
    if (typeof image.checkVisibility === 'function' && !image.checkVisibility({ visibilityProperty: true })) return false;
    const box = image.getBoundingClientRect();
    return box.bottom >= 0 && box.right >= 0 && box.top <= win.innerHeight && box.left <= win.innerWidth;
  };

  /** Runs `visit` over the proxy's pictures of the page, bounded; `visit` says whether the picture counts against the bound. */
  const each = (visit: (image: HTMLImageElement, url: string) => boolean): void => {
    const images = doc.getElementsByTagName('img');
    let counted = 0;
    for (let i = 0; i < images.length && i < WALKED_MAX && counted < WATCHED_MAX; i += 1) {
      const image = images[i];
      const url = image === undefined ? null : addressOf(image);
      if (image !== undefined && url !== null && visit(image, url)) counted += 1;
    }
  };

  const scan = (): void => {
    if (doc.visibilityState !== 'visible') return;
    walk += 1;
    each((image, url) => {
      const known = watched.get(image);
      if ((known?.ended === true && known.mark === addressMark(url)) || !inView(image)) return false;
      if (image.complete) {
        settle(image, image.naturalWidth > 0);
        return false;
      }
      const state = follow(image, url);
      // Only time in view between two walks in a row counts: a picture scrolled away and back, or a tab that slept, starts over.
      state.waited = state.lastWalk === walk - 1 ? state.waited + SCAN_MS : 0;
      state.lastWalk = walk;
      if (state.waited >= STALL_MS) end(state, 'stall');
      return true;
    });
  };

  const guarded = (run: () => void): void => {
    try {
      run();
    } catch {
      // The page's own picture is never ours to break.
    }
  };
  const onLoad = (event: Event): void => {
    const image = event.target;
    if (isImage(image)) guarded(() => settle(image, true));
  };
  const onError = (event: Event): void => {
    const image = event.target;
    if (isImage(image)) guarded(() => settle(image, false));
  };
  // A hidden tab's walks do not count: the first one after it starts every wait over.
  const onVisibility = (): void => {
    walk += 1;
  };
  let timer: number | undefined;
  // A count that could not start costs the count, never the host it stands beside.
  guarded(() => {
    doc.addEventListener('load', onLoad, true);
    doc.addEventListener('error', onError, true);
    doc.addEventListener('visibilitychange', onVisibility);
    timer = win.setInterval(() => guarded(scan), SCAN_MS);
  });

  return {
    onScreen(max) {
      const found: { readonly url: string; readonly area: number }[] = [];
      guarded(() =>
        each((image, url) => {
          if (!inView(image) || found.some((other) => other.url === url)) return false;
          const box = image.getBoundingClientRect();
          found.push({ url, area: box.width * box.height });
          return true;
        }),
      );
      return found.sort((a, b) => b.area - a.area).slice(0, max).map(({ url }) => url);
    },
    dispose() {
      guarded(() => {
        win.clearInterval(timer);
        doc.removeEventListener('load', onLoad, true);
        doc.removeEventListener('error', onError, true);
        doc.removeEventListener('visibilitychange', onVisibility);
      });
    },
  };
}
