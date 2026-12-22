// The photos a page already shows, as the hub takes them (`liveImages`), encoded as JPEG of at most `maxEdgePx` on the
// long edge. Two ways to read one:
// - drawn from an image the page already shows or a same-origin upload blob;
// - fetched with the page's origin and CORS in Firefox MV3, decoded from bounded bytes.
// No request of ours beyond the CDN's image the page itself loads; nothing is kept.

import { type DraftMedia, type DraftMediaType, type LiveImage, type LiveImageRef } from '@cg/contracts/host';
import { DRAFT_MEDIA_LIMITS, LIVE_IMAGE_LIMITS } from '@cg/contracts/limits';
import { type PhotoReadOutcome, type PhotoVariant } from '@cg/contracts/previews';

type Timer = (callback: () => void, ms: number) => unknown;

/** The source drawn as JPEG base64 of at most `maxEdgePx`; null — empty, or too big. A tainted canvas throws. */
function drawJpeg(doc: Document, source: CanvasImageSource, width: number, height: number): string | null {
  if (width === 0 || height === 0) return null;
  const scale = Math.min(1, LIVE_IMAGE_LIMITS.maxEdgePx / Math.max(width, height));
  const canvas = doc.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (context === null) return null;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  // A tainted canvas (an image the page may not read) throws here.
  const url64 = canvas.toDataURL('image/jpeg', LIVE_IMAGE_LIMITS.jpegQuality);
  canvas.width = 0;
  const prefix = 'data:image/jpeg;base64,';
  const data = url64.startsWith(prefix) ? url64.slice(prefix.length) : '';
  return data.length >= 4 && data.length <= LIVE_IMAGE_LIMITS.dataMaxChars ? data : null;
}

/** One photo as JPEG base64; null — it did not load in time, the proxy did not let the page read it, or it is too big. */
export async function photoAsJpeg(doc: Document, url: string, waitMs: number, setTimer: Timer): Promise<string | null> {
  const image = doc.createElement('img');
  image.crossOrigin = 'anonymous';
  image.decoding = 'async';
  const loaded = await new Promise<boolean>((resolve) => {
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    setTimer(() => resolve(false), waitMs);
    image.src = url;
  });
  try {
    return loaded ? drawJpeg(doc, image, image.naturalWidth, image.naturalHeight) : null;
  } catch {
    return null;
  } finally {
    image.onload = null;
    image.onerror = null;
    image.removeAttribute('src');
  }
}

/** A request made as the page: its origin, so a CDN that lets only the site read an image lets this. */
export type PageFetch = (url: string, init: RequestInit) => Promise<Response>;

/** Bytes of one image read as the page, at most this many (a fan's original photo is a few MB). */
const FETCH_MAX_BYTES = 20 * 1024 * 1024;

/**
 * How far one read of a photo got: numbers only, never its address, its ids or its bytes.
 * - `ok_eof` — read to the last byte and opened;
 * - `stall_mid_body` — bytes came, then nothing for STALL_IDLE_MS or longer until the deadline;
 * - `truncated_eof` — the body ended before its Content-Length, or broke after its first bytes;
 * - `timeout` — the deadline with no byte, with bytes still coming, or while the whole body was being decoded;
 * - `http_error` — refused, or an answer that is no image (`httpStatus`);
 * - `fetch_error` — nothing came back;
 * - `decode_error` — the whole body, but not a picture;
 * - `too_large` — over FETCH_MAX_BYTES.
 */
export interface ReadTrace {
  readonly outcome: PhotoReadOutcome;
  readonly httpStatus: number | null;
  /** Decoded bytes of the body that came. */
  readonly bytes: number;
  /** The body's Content-Length; null — none, or it counts compressed bytes. */
  readonly expectedBytes: number | null;
  readonly firstByteMs: number | null;
  /** Silence between the last byte and the end of the read. */
  readonly idleMs: number | null;
  readonly totalMs: number;
}

/** Bytes that came and then stopped for this long by the deadline are a cut, not a slow line. */
export const STALL_IDLE_MS = 700;

/**
 * The body's Content-Length as far as it can be held against the bytes read. A Content-Encoding the page may read makes
 * it incomparable; one CORS hides (the header is not on the safelist) could have made the body on the wire longer than
 * the picture, but only by its framing: a shortfall within that margin proves nothing.
 */
export function endedShort(response: Response, bytes: number): { readonly expected: number | null; readonly short: boolean } {
  const encoding = response.headers.get('content-encoding');
  const header = response.headers.get('content-length');
  const length = header !== null && /^\d{1,12}$/.test(header) ? Number(header) : null;
  if (length === null || (encoding !== null && encoding.trim().toLowerCase() !== 'identity')) return { expected: null, short: false };
  const margin = encoding === null && response.type === 'cors' ? 64 + Math.ceil(length / 1024) : 0;
  return { expected: length, short: bytes < length - margin };
}

/** Follows one read and says once how it ended. */
class ReadWatch {
  private readonly startedAt = Date.now();
  private firstAt: number | null = null;
  private lastAt: number | null = null;
  private response: Response | null = null;
  private bytes = 0;
  private ended = false;
  private said = false;

  constructor(private readonly onTrace: (trace: ReadTrace) => void) {}

  answered(response: Response): void {
    this.response = response;
  }

  chunk(size: number): void {
    this.lastAt = Date.now();
    this.firstAt ??= this.lastAt;
    this.bytes += size;
  }

  /** The stream said it is over. */
  eof(): void {
    this.ended = true;
  }

  deadline(): void {
    const stalled = !this.ended && this.lastAt !== null && this.bytes > 0 && Date.now() - this.lastAt >= STALL_IDLE_MS;
    this.end(stalled ? 'stall_mid_body' : 'timeout');
  }

  /** The body is over (or broke) and the picture opened or not. */
  finished(opened: boolean): void {
    const short = this.response !== null && this.ended && endedShort(this.response, this.bytes).short;
    this.end(short ? 'truncated_eof' : opened ? 'ok_eof' : 'decode_error');
  }

  /** The request or the stream threw. */
  broke(): void {
    if (this.ended) this.finished(false);
    else this.end(this.bytes > 0 ? 'truncated_eof' : 'fetch_error');
  }

  end(outcome: PhotoReadOutcome): void {
    if (this.said) return;
    this.said = true;
    const now = Date.now();
    const since = (at: number | null): number | null => (at === null ? null : Math.max(0, now - at));
    try {
      this.onTrace({
        outcome,
        httpStatus: this.response?.status ?? null,
        bytes: this.bytes,
        expectedBytes: this.response === null ? null : endedShort(this.response, this.bytes).expected,
        firstByteMs: this.firstAt === null ? null : Math.max(0, this.firstAt - this.startedAt),
        idleMs: since(this.lastAt),
        totalMs: Math.max(0, now - this.startedAt),
      });
    } catch {
      // A listener's fault never costs the photo.
    }
  }
}

/** Bound the decoded stream too: Content-Length can be missing or cover only compressed bytes. */
async function imageBlob(response: Response, watch?: ReadWatch): Promise<Blob | null> {
  const type = response.headers.get('content-type') ?? '';
  const body = response.body;
  watch?.answered(response);
  const image = response.ok && type.startsWith('image/');
  if (body === null) {
    if (image) watch?.eof();
    if (image) watch?.finished(false);
    else watch?.end('http_error');
    return null;
  }
  if (!image || Number(response.headers.get('content-length')) > FETCH_MAX_BYTES) {
    watch?.end(image ? 'too_large' : 'http_error');
    void body.cancel().catch(() => undefined);
    return null;
  }
  const reader = body.getReader();
  const chunks: BlobPart[] = [];
  let size = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) {
        watch?.eof();
        if (size > 0) return new Blob(chunks, { type });
        watch?.finished(false);
        return null;
      }
      size += chunk.value.byteLength;
      watch?.chunk(chunk.value.byteLength);
      if (size > FETCH_MAX_BYTES) {
        watch?.end('too_large');
        void reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * One photo fetched as the page and decoded from its bytes, within a single deadline including bitmap decoding.
 * `onTrace` hears once how the read ended; the answer is the same with and without it.
 */
export async function fetchedPhotoAsJpeg(
  doc: Document,
  url: string,
  waitMs: number,
  setTimer: Timer,
  fetchAsPage: PageFetch,
  onTrace?: (trace: ReadTrace) => void,
): Promise<string | null> {
  const win = doc.defaultView;
  if (win === null) return null;
  const watch = onTrace === undefined ? undefined : new ReadWatch(onTrace);
  const controller = new AbortController();
  const { signal } = controller;
  const timeout = new Promise<null>((resolve) => setTimer(() => {
    watch?.deadline();
    controller.abort();
    resolve(null);
  }, waitMs));
  const read = async (): Promise<string | null> => {
    const response = await fetchAsPage(url, { mode: 'cors', credentials: 'omit', signal });
    const blob = await imageBlob(response, watch);
    if (signal.aborted || blob === null) return null;
    const bitmap = await win.createImageBitmap(blob);
    watch?.finished(true);
    try {
      return signal.aborted ? null : drawJpeg(doc, bitmap, bitmap.width, bitmap.height);
    } finally {
      bitmap.close();
    }
  };
  return Promise.race([
    timeout,
    read().catch(() => {
      watch?.broke();
      return null;
    }),
  ]);
}

/**
 * The photos asked for, each within `waitMs`, in the order asked; those that did not come are left out. Never rejects.
 * With `fetchAsPage` each is fetched as the page first and drawn from the page's image only when that failed.
 */
export async function photosAsLiveImages(doc: Document, refs: readonly LiveImageRef[], waitMs: number, setTimer: Timer, fetchAsPage?: PageFetch): Promise<readonly LiveImage[]> {
  const one = async (url: string): Promise<string | null> => {
    if (fetchAsPage === undefined) return photoAsJpeg(doc, url, waitMs, setTimer).catch(() => null);
    const started = Date.now();
    const fetched = await fetchedPhotoAsJpeg(doc, url, waitMs, setTimer, fetchAsPage).catch(() => null);
    // The page's image within what is left of the same wait.
    const left = waitMs - (Date.now() - started);
    return fetched ?? (left > 0 ? await photoAsJpeg(doc, url, left, setTimer).catch(() => null) : null);
  };
  return drawLiveImages(refs, one);
}

/** Keep message identity and order even when only some of the requested images could be read. `one` also hears which rendition the address is of. */
export async function drawLiveImages(refs: readonly LiveImageRef[], one: (url: string, variant: PhotoVariant) => Promise<string | null>): Promise<readonly LiveImage[]> {
  const drawn = await Promise.all(
    refs.slice(0, LIVE_IMAGE_LIMITS.maxImages).map(async (ref) => {
      const data = await one(ref.url, ref.variant ?? 'unknown');
      return data === null ? null : { platformMessageId: ref.platformMessageId, mediaId: ref.mediaId, sentAt: ref.sentAt, mediaType: 'image/jpeg' as const, data };
    }),
  );
  return drawn.filter((image): image is NonNullable<typeof image> => image !== null);
}

/** An image the page already shows, drawn as JPEG once it has loaded (within `waitMs`); null — not loaded, unreadable or too big. */
export async function shownImageAsJpeg(doc: Document, image: HTMLImageElement, waitMs: number, setTimer: Timer): Promise<string | null> {
  const loaded =
    image.complete && image.naturalWidth > 0
      ? true
      : await new Promise<boolean>((resolve) => {
          image.addEventListener('load', () => resolve(true), { once: true });
          image.addEventListener('error', () => resolve(false), { once: true });
          setTimer(() => resolve(image.complete && image.naturalWidth > 0), waitMs);
        });
  try {
    return loaded ? drawJpeg(doc, image, image.naturalWidth, image.naturalHeight) : null;
  } catch {
    return null;
  }
}

/** One medium of the composer as a host reads it: its picture is drawn only when asked (`draw`), null — it shows none. */
export interface ComposerMedium {
  readonly type: DraftMediaType;
  readonly durationSec?: number | undefined;
  readonly free?: boolean | undefined;
  readonly draw: (() => Promise<string | null>) | null;
  readonly onLimit?: () => void;
}

/**
 * The composer's media as a start carries it (`HostPort.readDraftMedia`): every medium (at most
 * `DRAFT_MEDIA_LIMITS.itemsMax`), the pictures of the first `imagesMax` that show one drawn at once, each within the
 * caller's wait. null — nothing attached. Never rejects.
 */
export async function composerMedia(capturedAt: string, priceUsd: number | null | undefined, media: readonly ComposerMedium[]): Promise<DraftMedia | null> {
  const kept = media.slice(0, DRAFT_MEDIA_LIMITS.itemsMax);
  if (kept.length === 0) return null;
  let pictures = 0;
  const drawn = await Promise.all(
    kept.map(async (medium) => {
      if (medium.draw === null) return null;
      if (pictures >= DRAFT_MEDIA_LIMITS.imagesMax) {
        medium.onLimit?.();
        return null;
      }
      pictures += 1;
      return medium.draw().catch(() => null);
    }),
  );
  const price = priceUsd === undefined || priceUsd === null ? priceUsd : Math.min(Math.max(0, Math.round(priceUsd * 100) / 100), DRAFT_MEDIA_LIMITS.priceMaxUsd);
  return {
    capturedAt,
    ...(price === undefined ? {} : { priceUsd: price }),
    items: kept.map((medium, index) => {
      const data = drawn[index] ?? null;
      const duration = medium.durationSec === undefined ? undefined : Math.min(Math.max(0, Math.round(medium.durationSec)), DRAFT_MEDIA_LIMITS.durationMaxSec);
      return {
        type: medium.type,
        ...(duration === undefined || duration === 0 ? {} : { durationSec: duration }),
        ...(medium.free === true ? { free: true } : {}),
        ...(data === null ? {} : { image: { mediaType: 'image/jpeg' as const, data } }),
      };
    }),
  };
}
