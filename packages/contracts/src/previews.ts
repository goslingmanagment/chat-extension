// Whether OnlyMonster's previews load to their last byte (E1a): the words two worlds share. No schema here, so the
// scripts that run at document_start take it without zod. Every value is an outcome, a step of a size or a time, or a
// count: never an address, its signature, an id of a message or a medium, or a byte of a picture.

/** How one read of a photo of ours ended (host-kit photos.ts says when each). */
export const PHOTO_READ_OUTCOMES = ['ok_eof', 'stall_mid_body', 'truncated_eof', 'timeout', 'http_error', 'fetch_error', 'decode_error', 'too_large'] as const;
export type PhotoReadOutcome = (typeof PHOTO_READ_OUTCOMES)[number];

/** Which rendition of a photo was read; `unknown` — the page did not say. */
export const PHOTO_VARIANTS = ['preview', 'full', 'thumb', 'unknown'] as const;
export type PhotoVariant = (typeof PHOTO_VARIANTS)[number];

/** How much of a body came, in steps: a cut line stops at the same one again and again (16–32k over HTTP/2). */
export const PHOTO_SIZE_STEPS = ['0', '<4k', '4-16k', '16-32k', '32-64k', '64-256k', '256k-1M', '>1M'] as const;
export type PhotoSizeStep = (typeof PHOTO_SIZE_STEPS)[number];
const SIZE_BOUNDS = [4096, 16_384, 32_768, 65_536, 262_144, 1_048_576] as const;

export function photoSizeStep(bytes: number): PhotoSizeStep {
  if (!(bytes > 0)) return '0';
  const at = SIZE_BOUNDS.findIndex((bound, index) => (index === 0 ? bytes < bound : bytes <= bound));
  return PHOTO_SIZE_STEPS[at === -1 ? PHOTO_SIZE_STEPS.length - 1 : at + 1] ?? '>1M';
}

/** How long, in steps of milliseconds. */
export const PHOTO_TIME_STEPS = ['<100', '100-300', '300-1000', '1000-3000', '3000-10000', '>10000'] as const;
export type PhotoTimeStep = (typeof PHOTO_TIME_STEPS)[number];
const TIME_BOUNDS = [100, 300, 1000, 3000, 10_000] as const;

export function photoTimeStep(ms: number): PhotoTimeStep {
  const at = TIME_BOUNDS.findIndex((bound) => ms < bound);
  return PHOTO_TIME_STEPS[at === -1 ? PHOTO_TIME_STEPS.length - 1 : at] ?? '>10000';
}

/** What became of a picture of the page's own (host-chatspace preview-watch.ts); each picture has at most one end. */
export const PREVIEW_PAGE_OUTCOMES = ['seen', 'ok', 'slow', 'stall', 'error_late', 'error_fast'] as const;
export type PreviewPageOutcome = (typeof PREVIEW_PAGE_OUTCOMES)[number];

/** One read in the diagnostics file. */
export interface PhotoReadFact {
  readonly outcome: PhotoReadOutcome;
  readonly variant: PhotoVariant;
  readonly httpStatus: number | null;
  readonly size: PhotoSizeStep;
  /** null — no Content-Length to hold the size against. */
  readonly expected: PhotoSizeStep | null;
  readonly firstByte: PhotoTimeStep | null;
  readonly idle: PhotoTimeStep | null;
  readonly total: PhotoTimeStep;
}

/** Reads a tab's diagnostics keep, the newest last. */
export const PREVIEW_RECENT_MAX = 20;

/** The server OnlyMonster's previews come from; the settings' own probe asks it for a public picture. */
export const PREVIEW_SERVER_ORIGIN = 'https://pw365.ompcdn.com';

/** «Проверить превью»: how many previews on screen are read again, and the time it may take. */
export const PREVIEW_CHECK_LIMITS = { reads: 3, idleMs: 5000, totalMs: 20_000, answerMs: 25_000 } as const;
