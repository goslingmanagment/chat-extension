// What this tab knows of OnlyMonster's previews: the reads of ours by how they ended, and the page's own pictures
// (preview-watch.ts). Outcomes, steps and counts only: a read arrives here already without its address, its ids and
// its bytes, and leaves for the health window (a fixed name) and the diagnostics file.

import type { PreviewDiagnostics } from '@cg/contracts/diagnostics';
import { PHOTO_READ_OUTCOMES, PREVIEW_PAGE_OUTCOMES, PREVIEW_RECENT_MAX, photoSizeStep, photoTimeStep, type PhotoReadFact, type PhotoReadOutcome, type PhotoVariant, type PreviewPageOutcome } from '@cg/contracts/previews';
import type { ReadTrace } from '@cg/host-kit/isolated/photos';

const zeros = <K extends string>(keys: readonly K[]): Record<K, number> => Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;

/** A read as it may be kept: its exact numbers become steps here and are gone. */
export function readFact(trace: ReadTrace, variant: PhotoVariant): PhotoReadFact {
  return {
    outcome: trace.outcome,
    variant,
    httpStatus: trace.httpStatus,
    size: photoSizeStep(trace.bytes),
    expected: trace.expectedBytes === null ? null : photoSizeStep(trace.expectedBytes),
    firstByte: trace.firstByteMs === null ? null : photoTimeStep(trace.firstByteMs),
    idle: trace.idleMs === null ? null : photoTimeStep(trace.idleMs),
    total: photoTimeStep(trace.totalMs),
  };
}

export interface PreviewFacts {
  read(fact: PhotoReadFact): void;
  page(outcome: PreviewPageOutcome): void;
  snapshot(): PreviewDiagnostics;
}

export function createPreviewFacts(): PreviewFacts {
  const page = zeros<PreviewPageOutcome>(PREVIEW_PAGE_OUTCOMES);
  const reads = zeros<PhotoReadOutcome>(PHOTO_READ_OUTCOMES);
  const recent: PhotoReadFact[] = [];
  return {
    read(fact) {
      reads[fact.outcome] += 1;
      recent.push(fact);
      if (recent.length > PREVIEW_RECENT_MAX) recent.shift();
    },
    page(outcome) {
      page[outcome] += 1;
    },
    snapshot: () => ({ page: { ...page }, reads: { ...reads }, recent: [...recent] }),
  };
}
