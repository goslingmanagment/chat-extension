// Byte budgets of the storage keys (architecture.md §9.4 «Пределы хранилищ»,
// §5.6): the composition root hands `storageBudgetOf` to the platform's
// storage wrappers, which refuse a larger value with CG-STORAGE-FULL before
// the browser is asked. `unlimitedStorage` is not requested (§3): these are
// the extension's own caps.

import { STORAGE_KEYS } from '@cg/contracts/settings';
import { STORAGE_LIMITS } from '@cg/contracts/limits';

const KiB = 1024;
const MiB = 1024 * KiB;

/** storage.session keys of the background (results of operations, the settings revision). */
export const SESSION_KEYS = {
  /** Index of the stored results: ids, owners, sizes, times. */
  resultsIndex: 'results.index',
  /** Prefix of one stored result: `result.<opId>`. */
  resultPrefix: 'result.',
  /** Revision of the settings, monotonic while the browser runs (§9.4 «с ревизией»). */
  settingsRevision: 'settings.revision',
  /** The greeting leases of «Новые» this install holds (H-7): tokens and deadlines, no text. */
  greetingLeases: 'newcomers.leases',
  /** 1.15.0: revision of `settings.ext`, its own counter. */
  settingsExtRevision: 'settings.ext.revision',
  /** E2: the open outage and the last minutes of the previews' counts (services/diagnostics/outage-tracker.ts); no address, no text. */
  connectivityWatch: 'connectivity.watch',
  /**
   * 2026-12-24: Workboard's narrow rows of the person signed in and where their stream goes on from
   * (services/workboard-rows.ts): the hub's data, so the browser's memory alone, never the disk.
   */
  workboardRows: 'workboard.rows',
} as const;

/** storage.local keys of the background that are not part of the frozen `STORAGE_KEYS`. */
export const LOCAL_KEYS = {
  /** 500 seen models, at most 16 decimal ids (30 digits) each; no session secrets. */
  soundAccounts: 'sound.accounts',
  /** Registrations of human sends the hub has not answered yet (§6.6, H-7): ids only. */
  nativeSends: 'send.native',
  /** The error counters of today and of the day before, by CG code (LG-010): codes and counts only. */
  dayCounters: 'log.counters',
  /** The X8 fuse (decision X25): when and why it tripped, on which ChatSpace build, its last reset. No text. */
  sendFuse: 'send.fuse',
  /** 1.21.0 (decision X48): who-sent facts the hub has not answered yet — ids, a time and two marks; no text. */
  sendAttributions: 'send.attribution',
  /** Who wrote each Fansly note: facts the hub has not answered yet — ids, an action, questionnaire labels; no text. */
  noteAttributions: 'note.attribution',
  /**
   * 2026-11-12: the person's temporary chat pins on Fansly (services/hosts/fansly/pins.ts): its owner and each creator's
   * pins — ids, names, moments; no text. Kept across «Очистить локальные данные» as the person's own state; another
   * person signing in starts it empty.
   */
  fanslyPins: 'fansly.pins',
  /**
   * 2026-11-13: the memory of «Четыре группы» over Fansly's chats (services/hosts/fansly/filters.ts): its owner and each
   * creator's last tier and list picked from the menus — ids or a chip's label; no text of a fan. Another person
   * signing in starts it empty.
   */
  fanslyFilters: 'fansly.filters',
  /** E2: named connection reports the hub has not taken yet, at most a day (services/diagnostics/outage-outbox.ts). Wiped by the person's «no» and at sign-out. */
  connectivityOutbox: 'connectivity.outbox',
  /** E2: who answered the notice of the named reports, and how: the hub, the person's number, the notice's version. */
  connectivityConsent: 'connectivity.consent',
} as const;

/** One stored result (an OpView: up to 64k characters of stream plus the parsed result). */
export const RESULT_MAX_BYTES = 512 * KiB;

export const STORAGE_KEY_BUDGETS: Readonly<Record<string, number>> = {
  [STORAGE_KEYS.settings]: 256 * KiB,
  /** 1.15.0: a site's few switches and a depth (`settings.ext`); room for later sites and fields. */
  [STORAGE_KEYS.settingsExt]: 16 * KiB,
  [STORAGE_KEYS.authToken]: 16 * KiB,
  [STORAGE_KEYS.authMeta]: 16 * KiB,
  [STORAGE_KEYS.cacheBootstrap]: 1 * MiB,
  [STORAGE_KEYS.cacheCatalog]: 1 * MiB,
  [STORAGE_KEYS.presence]: 256 * KiB,
  /** 500 events (TL-009): acceptance of a few hundred bytes each, and up to 64 health windows of some ten kilobytes. */
  [STORAGE_KEYS.telemetryQueue]: 2 * MiB,
  /** No text: ids, states, times; open entries are never dropped. */
  [STORAGE_KEYS.sendJournal]: 1 * MiB,
  /** «Новые» drafts: up to 400 and 1 MiB with their removal marks (§9.4). */
  [STORAGE_KEYS.newcomersDrafts]: STORAGE_LIMITS.previewDraftsTotalBytes,
  /** «Рассылки»: up to 20 outreaches a page within 2 MiB (domain/outreach/saved.ts fits them), and room for the JSON. */
  [STORAGE_KEYS.outreachSaved]: 2 * MiB + 256 * KiB,
  [STORAGE_KEYS.queuesNudges]: 16 * KiB,
  /** 500 models × 16 ids of up to 30 digits, plus canonical keys and JSON. */
  [LOCAL_KEYS.soundAccounts]: 320 * KiB,
  /** No text: at most 200 registrations of a few hundred bytes. */
  [LOCAL_KEYS.nativeSends]: 256 * KiB,
  /** Two days × the CG registry (about a hundred codes), some forty bytes a code. */
  [LOCAL_KEYS.dayCounters]: 16 * KiB,
  /** One fuse record and a counter: a few hundred bytes. */
  [LOCAL_KEYS.sendFuse]: 4 * KiB,
  /** No text: at most 1000 facts of about 250 bytes. */
  [LOCAL_KEYS.sendAttributions]: 512 * KiB,
  /** No text: at most 1000 facts of about 300 bytes; a fill names a few questionnaire labels. */
  [LOCAL_KEYS.noteAttributions]: 1 * MiB,
  /**
   * Six pins of up to ~300 bytes for every creator worked on within six hours: far above a shift (forty creators fit);
   * past it the quietest creator goes, as the last resort.
   */
  [LOCAL_KEYS.fanslyPins]: 64 * KiB,
  /** Two short keys for every creator worked on: hundreds of creators fit; past it the oldest go. */
  [LOCAL_KEYS.fanslyFilters]: 64 * KiB,
  /** 20 reports of at most 32 KiB, their owners and room for the JSON. */
  [LOCAL_KEYS.connectivityOutbox]: 768 * KiB,
  /** Twenty answers of a hundred-odd bytes. */
  [LOCAL_KEYS.connectivityConsent]: 8 * KiB,
  [SESSION_KEYS.connectivityWatch]: 64 * KiB,
  /** Larger than this they are not kept: a background that starts anew reads them again. */
  [SESSION_KEYS.workboardRows]: 1 * MiB,
  [SESSION_KEYS.resultsIndex]: 1 * MiB,
  [SESSION_KEYS.settingsRevision]: 64,
  [SESSION_KEYS.settingsExtRevision]: 64,
};

/** The budget of a key: its own, the per-result budget for `result.*`, or none. */
export function storageBudgetOf(key: string): number | undefined {
  if (key.startsWith(SESSION_KEYS.resultPrefix)) return RESULT_MAX_BYTES;
  return STORAGE_KEY_BUDGETS[key];
}
