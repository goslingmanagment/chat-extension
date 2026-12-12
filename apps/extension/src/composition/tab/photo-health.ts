import type { HostDiagnostic } from './adapter';

// Only these ten literals can become client_health names. The page never supplies a name or count.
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

export function photoCounter(detail: HostDiagnostic['detail']): string | null {
  const source = detail?.['source'];
  const outcome = detail?.['outcome'];
  if (source !== 'draft' && source !== 'live') return null;
  const counters = COUNTERS[source];
  return typeof outcome === 'string' && Object.hasOwn(counters, outcome) ? counters[outcome as keyof typeof counters] : null;
}
