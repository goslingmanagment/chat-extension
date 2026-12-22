import type { HostDiagnostic } from './adapter';

// Only the literals of this file can become client_health names. The page never supplies a name or a count, and nothing
// of a picture is here: how a read or a picture ended, and at which step of its size.
const COUNTERS = {
  draft: {
    no_url: 'photo.draft.no_url',
    host_rejected: 'photo.draft.host_rejected',
    limit_skipped: 'photo.draft.limit_skipped',
    read_failed: 'photo.draft.read_failed',
    ok: 'photo.draft.ok',
  },
  live: {
    no_url: 'photo.live.no_url',
    host_rejected: 'photo.live.host_rejected',
    limit_skipped: 'photo.live.limit_skipped',
    read_failed: 'photo.live.read_failed',
    ok: 'photo.live.ok',
  },
} as const;

/** Every read of ours from the CDN, by how it ended. */
const READS = {
  ok_eof: 'photo.read.ok_eof',
  stall_mid_body: 'photo.read.stall_mid_body',
  truncated_eof: 'photo.read.truncated_eof',
  timeout: 'photo.read.timeout',
  http_error: 'photo.read.http_error',
  fetch_error: 'photo.read.fetch_error',
  decode_error: 'photo.read.decode_error',
  too_large: 'photo.read.too_large',
} as const;

/** The same reads by rendition: a full photo that is slow is not a preview that is cut. */
const VARIANTS = {
  preview: { ok: 'photo.variant.preview.ok', cut: 'photo.variant.preview.cut', failed: 'photo.variant.preview.failed' },
  full: { ok: 'photo.variant.full.ok', cut: 'photo.variant.full.cut', failed: 'photo.variant.full.failed' },
  thumb: { ok: 'photo.variant.thumb.ok', cut: 'photo.variant.thumb.cut', failed: 'photo.variant.thumb.failed' },
  unknown: { ok: 'photo.variant.unknown.ok', cut: 'photo.variant.unknown.cut', failed: 'photo.variant.unknown.failed' },
} as const;

/** Where a body that did not end stopped. */
const CUTS = {
  '0': 'photo.cut.le16k',
  '<4k': 'photo.cut.le16k',
  '4-16k': 'photo.cut.le16k',
  '16-32k': 'photo.cut.le32k',
  '32-64k': 'photo.cut.le64k',
  '64-256k': 'photo.cut.gt64k',
  '256k-1M': 'photo.cut.gt64k',
  '>1M': 'photo.cut.gt64k',
} as const;

/** The pictures ChatSpace shows itself (host-chatspace preview-watch.ts). */
const PAGE = {
  seen: 'preview.page.seen',
  ok: 'preview.page.ok',
  slow: 'preview.page.slow',
  stall: 'preview.page.stall',
  error_late: 'preview.page.error_late',
  error_fast: 'preview.page.error_fast',
} as const;

const own = <T extends object>(map: T, key: unknown): T[keyof T] | null => (typeof key === 'string' && Object.hasOwn(map, key) ? map[key as keyof T] : null);

export function photoCounter(detail: HostDiagnostic['detail']): string | null {
  const counters = own(COUNTERS, detail?.['source']);
  return counters === null ? null : own(counters, detail?.['outcome']);
}

/** Our own thumbnails (the media panel, «Рассылка»): their closed roots hide them from the page's watch. */
export const THUMB_COUNTERS = { ok: 'preview.own.ok', error: 'preview.own.error' } as const;

/** The health names one diagnostic of the host moves; null — it is not about photos (it goes to the log). */
export function photoCounters(diagnostic: HostDiagnostic): readonly string[] | null {
  const { event, detail } = diagnostic;
  if (event === 'ai-photo') {
    const name = photoCounter(detail);
    return name === null ? [] : [name];
  }
  if (event === 'preview-page') {
    const name = own(PAGE, detail?.['outcome']);
    return name === null ? [] : [name];
  }
  if (event !== 'photo-read') return null;
  const outcome = detail?.['outcome'];
  const read = own(READS, outcome);
  if (read === null) return [];
  const cut = outcome === 'stall_mid_body' || outcome === 'truncated_eof';
  const variant = own(VARIANTS, detail?.['variant']);
  const step = cut ? own(CUTS, detail?.['size']) : null;
  return [read, ...(variant === null ? [] : [outcome === 'ok_eof' ? variant.ok : cut ? variant.cut : variant.failed]), ...(step === null ? [] : [step])];
}
