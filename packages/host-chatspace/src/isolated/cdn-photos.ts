// Firefox MV3: a cross-origin <img> created in the isolated world may fail before a request even leaves.
// win.fetch uses the page's origin and CORS. Only a blob belonging to this page uses the image element.
import type { PhotoVariant } from '@cg/contracts/previews';
import { fetchedPhotoAsJpeg, photoAsJpeg, type PageFetch, type ReadTrace } from '@cg/host-kit/isolated/photos';

export type PhotoOutcome = 'no_url' | 'host_rejected' | 'limit_skipped' | 'read_failed' | 'ok';
type Report = (outcome: PhotoOutcome) => void;
/** How a read from the CDN ended, once per request that left: a repeated address and a local upload say nothing. */
type OnRead = (trace: ReadTrace, variant: PhotoVariant) => void;

// Same host and path boundary as MAIN's PHOTO_URL and HostPhotoUrlSchema, without loading zod at document_start.
// A stored draft may carry a longer signed address than a live reference from MAIN.
const CDN = /^https:\/\/(?:[a-z0-9-]+\.)*ompcdn\.com\/[^\s"'<>\\]+$/;

declare const __CG_TEST_HOSTS__: boolean;

/** Only the test build, on the loopback stand, substitutes the synthetic CDN's origin after validation. */
function requestUrl(win: Window, url: string): string {
  if (__CG_TEST_HOSTS__ && win.location.hostname === '127.0.0.1' && url.startsWith('https://fixture.ompcdn.com/')) {
    return url.replace('https://fixture.ompcdn.com/', `http://media.localhost:${win.location.port}/`);
  }
  return url;
}

/** Whether an address is of OnlyMonster's media proxy. */
export function cdnUrl(url: string): boolean {
  return url.length <= 4096 && CDN.test(url);
}

export function chatSpaceCdnFetch(win: Window): PageFetch {
  return (url, { signal, cache }) => {
    if (!cdnUrl(url)) return Promise.reject(new TypeError('Not a ChatSpace photo'));
    return win.fetch(requestUrl(win, url), { method: 'GET', mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal: signal ?? null, ...(cache === undefined ? {} : { cache }) });
  };
}

/** One batch per click. Bad addresses take no composer picture slot. Repeated URLs share even a failed read. */
export function photoReader(win: Window, waitMs: number, onRead?: OnRead) {
  const reads = new Map<string, Promise<string | null>>();
  const timer = (callback: () => void, ms: number) => win.setTimeout(callback, ms);
  const fetchPhoto = chatSpaceCdnFetch(win);
  return (url: string | null, report?: Report, variant: PhotoVariant = 'unknown'): (() => Promise<string | null>) | null => {
    if (!url) {
      report?.('no_url');
      return null;
    }
    const local = win.location.origin !== 'null' && url.startsWith(`blob:${win.location.origin}/`);
    if (!local && !cdnUrl(url)) {
      report?.('host_rejected');
      return null;
    }
    return async () => {
      let read = reads.get(url);
      if (read === undefined) {
        read = local
          ? photoAsJpeg(win.document, url, waitMs, timer)
          : fetchedPhotoAsJpeg(win.document, url, waitMs, timer, fetchPhoto, onRead === undefined ? undefined : (trace) => onRead(trace, variant));
        reads.set(url, read);
      }
      const data = await read.catch(() => null);
      report?.(data === null ? 'read_failed' : 'ok');
      return data;
    };
  };
}
