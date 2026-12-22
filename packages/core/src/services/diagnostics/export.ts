// Diagnostics for the person and for support (architecture.md §9.2
// «Выгрузка»; LG-020…LG-025, ST-110, TL-011, SN-015 data): the
// `diagnostics.get` snapshot, the «Выгрузить диагностику» / «Скачать лог»
// file (JSON to parse, TXT to read, at most LOG_LIMITS.exportMaxBytes each)
// and the «Скопировать отчёт» text.
//
// The file holds versions and flags, the chosen settings (local account
// labels only as a count), hub and host contract status, counters, every log
// record of the last 24 hours across sessions, tabs and the background
// (2026-10-21, the chatter's full log), telemetry queue metadata
// (never the events), sound diagnostics and a snapshot of operations and X8
// attempts with every text turned into its length. The whole bundle is then
// redacted once more with the live secrets (LG-022): the token and its tail
// cannot survive in any corner. Too large — the oldest records go first, the
// cut is marked. Prompt snapshots never enter it.

import { isCgCode } from '@cg/contracts/errors';
import { contractHostOf } from '@cg/contracts/host';
import { type HostKind } from '@cg/contracts/ids';
import { LOG_LIMITS } from '@cg/contracts/limits';
import { isIdentifyingLogField, isRedactedLogField, type LogRecord } from '@cg/contracts/logs';
import { type SendFuseState } from '@cg/contracts/send';
import { type SettingsV1 } from '@cg/contracts/settings';
import { PHOTO_READ_OUTCOMES, PREVIEW_PAGE_OUTCOMES } from '@cg/contracts/previews';
import { HEALTH_CODE_PATTERN } from '@cg/contracts/telemetry';
import { type DiagnosticsSnapshot } from '@cg/contracts/tab-messages';

import { anchorGap, anchorsNotYet, expectedAnchors, receiptMatchOf } from '../../domain/host';
import {
  REDACTED,
  logEvent,
  sanitizeValue,
  truncateText,
  utf8Length,
  type CodeCountersSnapshot,
  type Logger,
  type LoggerStats,
  type Redactor,
} from '../../domain/logging';
import { type LogStoreStats } from '../logs';
import { type AcceptanceCounts, type HealthReporterStats, type TelemetryQueueStats } from '../telemetry';
import { feedText, localStamp, timeZoneName } from './feed';

/** Prompt snapshots held now, as counts (the snapshots themselves live in the hub layer's echo store and never enter a file). */
export interface PromptStoreStats {
  readonly count: number;
  readonly chars: number;
}

/** Everything the background knows about itself, gathered by the composition root. */
export interface DiagnosticsFacts {
  readonly now: number;
  readonly extension: DiagnosticsSnapshot['extension'];
  readonly browser: { readonly major: number | null };
  readonly os: DiagnosticsSnapshot['os'];
  /** The language in use (`ru` / `en`). */
  readonly locale: string;
  readonly session: DiagnosticsSnapshot['session'];
  readonly hub: DiagnosticsSnapshot['hub'];
  readonly tabs: DiagnosticsSnapshot['tabs'];
  readonly siteAccess?: DiagnosticsSnapshot['siteAccess'];
  readonly requestModes?: DiagnosticsSnapshot['requestModes'];
  readonly freshness?: DiagnosticsSnapshot['freshness'];
  readonly settings: SettingsV1 | null;
  /** The logger's per-code counters (LG-010). */
  readonly counters: CodeCountersSnapshot;
  /** P1, safety and other counters by their client_health names, of the quarter of an hour under way; absent — no window yet. */
  readonly healthCounters?: Readonly<Record<string, number>>;
  readonly logs: LogStoreStats;
  readonly logger?: LoggerStats;
  readonly telemetry: TelemetryQueueStats;
  readonly health?: HealthReporterStats;
  readonly acceptance?: AcceptanceCounts;
  readonly sound: DiagnosticsSnapshot['sound'];
  /** Operations: how many run, and a snapshot of their states (any text in it becomes its length). */
  readonly ops: { readonly active: number; readonly snapshot?: unknown };
  /** X8 attempts: open and uncertain counts, the journal without text. */
  readonly sends: { readonly open: number; readonly uncertain: number; readonly journal?: unknown };
  /** The X8 fuse of the browser (decision X25): machine values only. */
  readonly sendFuse?: SendFuseState;
  /** The sites' background modules and where each stands (R20 F1). */
  readonly hostModules?: DiagnosticsSnapshot['hostModules'];
  readonly debug: { readonly enabled: boolean; readonly prompts: PromptStoreStats };
  /** Sizes of our caches and logs (ST-110). */
  readonly footprint?: { readonly cachesKB: number; readonly logsKB: number };
}

const MAX_COUNT = 1_000_000_000;

function countOf(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? Math.min(MAX_COUNT, value) : null;
}

/** `counters` of the snapshot: today's errors by code, plus P1 and safety counters. */
function snapshotCounters(facts: DiagnosticsFacts): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [code, count] of Object.entries(facts.counters.today)) {
    const n = countOf(count);
    if (n !== null && HEALTH_CODE_PATTERN.test(code)) out[code] = n;
  }
  // A window counts CG codes too, for its quarter of an hour: the day's count of a code stands.
  for (const [name, count] of Object.entries(facts.healthCounters ?? {})) {
    const n = countOf(count);
    if (n !== null && HEALTH_CODE_PATTERN.test(name) && !isCgCode(name)) out[name] = n;
  }
  return out;
}

/** `diagnostics.get` (LG-020): versions, flags and states without secrets or texts. */
export function diagnosticsSnapshot(facts: DiagnosticsFacts): DiagnosticsSnapshot {
  return {
    generatedAt: new Date(facts.now).toISOString(),
    extension: { ...facts.extension },
    browser: { name: 'firefox', major: facts.browser.major },
    os: facts.os,
    session: { ...facts.session },
    hub: facts.hub,
    tabs: facts.tabs.slice(0, 32),
    ...(facts.siteAccess === undefined ? {} : { siteAccess: facts.siteAccess }),
    ...(facts.requestModes === undefined ? {} : { requestModes: facts.requestModes }),
    ...(facts.freshness === undefined ? {} : { freshness: facts.freshness }),
    counters: snapshotCounters(facts),
    logs: { records: facts.logs.records, bytes: facts.logs.bytes, dropped: facts.logs.lost },
    telemetry: { consent: facts.telemetry.consent, queued: facts.telemetry.queued, dropped: facts.telemetry.droppedTotal },
    sound: facts.sound,
    ops: { active: facts.ops.active },
    sends: { open: facts.sends.open, uncertain: facts.sends.uncertain },
    ...(facts.sendFuse === undefined ? {} : { sendFuse: facts.sendFuse }),
    ...(facts.hostModules === undefined ? {} : { hostModules: facts.hostModules.slice(0, 8) }),
    // ST-110: the sizes of our caches and logs for the options page, when the background measures them.
    ...(facts.footprint === undefined ? {} : { footprint: { cachesKB: countOf(Math.round(facts.footprint.cachesKB)) ?? 0, logsKB: countOf(Math.round(facts.footprint.logsKB)) ?? 0 } }),
  };
}

/** The chosen settings as support needs them: local account labels are the person's words — only their count. */
export function settingsForExport(settings: SettingsV1 | null): Record<string, unknown> | null {
  if (settings === null) return null;
  return {
    schemaVersion: settings.schemaVersion,
    hub: { ...settings.hub },
    ui: { ...settings.ui },
    generation: settings.generation,
    sound: { messages: settings.sound.messages, subscribers: settings.sound.subscribers, volume: settings.sound.volume, mutedAccounts: settings.sound.mutedAccounts.length },
    personas: { scope: settings.personas.scope, byPageId: settings.personas.byPageId },
    accounts: { labels: Object.keys(settings.accounts.labels).length },
    debug: { ...settings.debug },
    onboarding: settings.onboarding,
  };
}

// ── The second pass over the whole bundle (LG-022) ─────────────────────────

const BUNDLE_MAX_DEPTH = 32;

/**
 * Every string and key scrubbed with the live secrets and shapes; a
 * forbidden field name loses a string or structured value (a number or a
 * flag under such a name — a sign-in epoch — is not a secret and stays; an id
 * of a message or a medium goes whatever it is, a number too).
 * Plain JSON in, plain JSON out; never throws.
 */
export function redactBundle(value: unknown, redactor: Pick<Redactor, 'text'>): unknown {
  const seen = new WeakSet<object>();
  const walk = (current: unknown, depth: number): unknown => {
    if (typeof current === 'string') return redactor.text(current);
    if (current === null || typeof current === 'number' || typeof current === 'boolean') return typeof current === 'number' && !Number.isFinite(current) ? null : current;
    if (typeof current !== 'object') return null;
    if (seen.has(current) || depth >= BUNDLE_MAX_DEPTH) return '[depth]';
    seen.add(current);
    try {
      if (Array.isArray(current)) return (current as readonly unknown[]).map((item) => walk(item, depth + 1));
      const out: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(current as Record<string, unknown>)) {
        const safeKey = redactor.text(key);
        const scalar = item === null || typeof item === 'number' || typeof item === 'boolean';
        out[safeKey] = isIdentifyingLogField(key) || (isRedactedLogField(key) && !scalar) ? REDACTED : walk(item, depth + 1);
      }
      return out;
    } catch {
      return '[unreadable]';
    } finally {
      seen.delete(current);
    }
  };
  try {
    return walk(value, 0);
  } catch {
    return null;
  }
}

// ── The bundle ─────────────────────────────────────────────────────────────

export const EXPORT_FORMAT = 'chatgoose-diagnostics' as const;
/** Kept for the readers of the first format: the previous session's tail it carried (LG-023). */
export const PREVIOUS_TAIL_RECORDS = 200;

/** Ops and X8 snapshots: machine values only, any text becomes its length. */
const SNAPSHOT_LIMITS = { maxDepth: 8, maxArrayLength: 200, maxObjectKeys: 100, maxStringLength: 2000 } as const;

/**
 * The records of the file (2026-10-21, «Скачать лог»): every record of the last LOG_LIMITS.exportWindowMs across the
 * log's sessions — the background's and every tab's — and at least the newest LOG_LIMITS.exportMinRecords, oldest
 * first; `sessions` — the log sessions they come from.
 */
export interface ExportLogs {
  readonly records: readonly LogRecord[];
  readonly sessions: readonly number[];
}

function codeList(record: Readonly<Partial<Record<string, number>>>): { code: string; count: number }[] {
  return Object.entries(record)
    .flatMap(([code, count]) => (countOf(count) === null ? [] : [{ code, count: countOf(count) ?? 0 }]))
    .sort((a, b) => b.count - a.count || (a.code < b.code ? -1 : 1));
}

/** A site's own session as the file tells it: whether it is there, never whose it is or what its headers are called. */
export interface ExportNetworkState {
  readonly present: boolean;
  readonly ageMs: number | null;
  readonly hasAccount: boolean;
  readonly headerCount: number;
}

export type ExportTab = Omit<DiagnosticsFacts['tabs'][number], 'networkSession'> & { readonly networkState?: ExportNetworkState };

/** The tabs of the file: under its own name `networkSession` is a forbidden field, and the redaction took it whole. */
export function tabsForExport(tabs: DiagnosticsFacts['tabs']): ExportTab[] {
  return tabs.map(({ networkSession: session, ...tab }) =>
    session === undefined ? tab : { ...tab, networkState: { present: session.present, ageMs: session.ageMs, hasAccount: session.accountId !== null, headerCount: session.headerNames.length } },
  );
}

/** The JSON file's shape (before the second redaction pass, which keeps it). `v: 2` — the records of a window (2026-10-21). */
export interface ExportBundle {
  readonly kind: typeof EXPORT_FORMAT;
  readonly v: 2;
  readonly generatedAt: string;
  /** The site of the tab or the page the file was asked from; null — not named. */
  readonly site: HostKind | null;
  readonly extension: DiagnosticsFacts['extension'];
  readonly browser: { readonly name: 'firefox'; readonly major: number | null };
  readonly os: DiagnosticsFacts['os'];
  readonly locale: string;
  readonly signIn: DiagnosticsFacts['session'];
  readonly hub: DiagnosticsFacts['hub'];
  readonly tabs: readonly ExportTab[];
  /** The optional sites' access, how Fansly is asked and the freshness of the day's results; null — not known. */
  readonly siteAccess: NonNullable<DiagnosticsFacts['siteAccess']> | null;
  readonly requestModes: NonNullable<DiagnosticsFacts['requestModes']> | null;
  readonly freshness: NonNullable<DiagnosticsFacts['freshness']> | null;
  readonly settings: Record<string, unknown> | null;
  readonly counters: {
    readonly day: string;
    readonly today: readonly { readonly code: string; readonly count: number }[];
    readonly previousDay: string | null;
    readonly previous: readonly { readonly code: string; readonly count: number }[];
    readonly sinceStart: readonly { readonly code: string; readonly count: number }[];
    /** The quarter of an hour under way, by the client_health names; null — no window yet. */
    readonly health: Readonly<Record<string, number>> | null;
  };
  readonly footprint: DiagnosticsFacts['footprint'] | null;
  readonly logs: {
    readonly store: Omit<LogStoreStats, 'session'> & { readonly logSession: number | null };
    readonly logger: LoggerStats | null;
    /** The file's window: from its oldest record to its newest, the log sessions they come from. */
    readonly window: { readonly from: string | null; readonly to: string | null; readonly hours: number | null; readonly sessions: readonly number[] };
    readonly records: readonly LogRecord[];
  };
  readonly telemetry: { readonly queue: TelemetryQueueStats; readonly health: HealthReporterStats | null; readonly acceptance: AcceptanceCounts | null };
  readonly sound: DiagnosticsFacts['sound'];
  readonly ops: { readonly active: number; readonly snapshot: unknown };
  readonly sends: { readonly open: number; readonly uncertain: number; readonly journal: unknown };
  /** The X8 fuse (decision X25); null — not known. */
  readonly sendFuse: SendFuseState | null;
  /** The sites' background modules (R20 F1); null — not known. */
  readonly hostModules: DiagnosticsFacts['hostModules'] | null;
  readonly debug: DiagnosticsFacts['debug'];
  /** Records of the window the size limit cut (the oldest go first); the snapshots cut too. */
  readonly truncated: { readonly records: number; readonly snapshots: boolean };
}

function windowOf(records: readonly LogRecord[], sessions: readonly number[]): ExportBundle['logs']['window'] {
  const from = records[0]?.ts ?? null;
  const to = records.at(-1)?.ts ?? null;
  const hours = from === null || to === null ? null : Math.round(((Date.parse(to) - Date.parse(from)) / 3_600_000) * 10) / 10;
  return { from, to, hours: hours !== null && Number.isFinite(hours) ? hours : null, sessions: [...sessions] };
}

function buildBundle(facts: DiagnosticsFacts, records: readonly LogRecord[], logs: ExportLogs, redactor: Pick<Redactor, 'text'>, cut: { readonly records: number; readonly snapshots: boolean }, site: HostKind | null): ExportBundle {
  const { session: logSession, ...store } = facts.logs;
  const snapshot = (value: unknown): unknown => (value === undefined ? null : sanitizeValue(value, redactor, { limits: SNAPSHOT_LIMITS, allowlist: true }));
  return {
    kind: EXPORT_FORMAT,
    v: 2,
    generatedAt: new Date(facts.now).toISOString(),
    site,
    extension: facts.extension,
    browser: { name: 'firefox', major: facts.browser.major },
    os: facts.os,
    locale: facts.locale,
    signIn: facts.session,
    hub: facts.hub,
    tabs: tabsForExport(facts.tabs),
    siteAccess: facts.siteAccess ?? null,
    requestModes: facts.requestModes ?? null,
    freshness: facts.freshness ?? null,
    settings: settingsForExport(facts.settings),
    counters: {
      day: facts.counters.day,
      today: codeList(facts.counters.today),
      previousDay: facts.counters.previousDay,
      previous: codeList(facts.counters.previous),
      sinceStart: codeList(facts.counters.session),
      health: facts.healthCounters ?? null,
    },
    footprint: facts.footprint ?? null,
    logs: {
      store: { ...store, logSession },
      logger: facts.logger ?? null,
      window: windowOf(records, logs.sessions),
      records,
    },
    telemetry: { queue: facts.telemetry, health: facts.health ?? null, acceptance: facts.acceptance ?? null },
    sound: facts.sound,
    ops: { active: facts.ops.active, snapshot: cut.snapshots ? '[cut]' : snapshot(facts.ops.snapshot) },
    sends: { open: facts.sends.open, uncertain: facts.sends.uncertain, journal: cut.snapshots ? '[cut]' : snapshot(facts.sends.journal) },
    sendFuse: facts.sendFuse ?? null,
    hostModules: facts.hostModules ?? null,
    debug: { enabled: facts.debug.enabled, prompts: facts.debug.prompts },
    truncated: cut,
  };
}

/** `20261021-143012`, the browser's local time: the person finds the file by the hour they downloaded it. */
function stamp(now: number): string {
  const at = new Date(Number.isFinite(now) ? now : 0);
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${at.getFullYear()}${two(at.getMonth() + 1)}${two(at.getDate())}-${two(at.getHours())}${two(at.getMinutes())}${two(at.getSeconds())}`;
}

/** `chatgoose-log-chatspace-20261021-143012.txt`: the site it was asked from and the time. */
export function exportFileName(now: number, site: HostKind | null, extension: 'json' | 'txt'): string {
  return `chatgoose-log-${site ?? 'all'}-${stamp(now)}.${extension}`;
}

export interface ExportFile {
  readonly fileName: string;
  readonly mime: 'application/json' | 'text/plain';
  readonly body: string;
}

/** The newest of `items` whose sizes fit `budget` bytes together (each item costs its size and a separator). */
function newestFitting(sizes: readonly number[], budget: number): number {
  let used = 0;
  let take = 0;
  for (let i = sizes.length - 1; i >= 0; i -= 1) {
    const size = (sizes[i] ?? 0) + 1;
    if (used + size > budget) break;
    used += size;
    take += 1;
  }
  return take;
}

const RECORDS_MARK = '"__cg_records__"';

/**
 * «Скачать лог» / «Выгрузить диагностику» as JSON (LG-020…LG-023, LG-025): the facts and every record of the window,
 * redacted as a whole; one line, at most `maxBytes` — the oldest records go first, the cut is written into the file.
 */
export function exportJson(facts: DiagnosticsFacts, logs: ExportLogs, redactor: Pick<Redactor, 'text'>, maxBytes: number = LOG_LIMITS.exportMaxBytes, site: HostKind | null = null): ExportFile {
  const fileName = exportFileName(facts.now, site, 'json');
  const lines = logs.records.map((record) => JSON.stringify(redactBundle(record, redactor)));
  const sizes = lines.map(utf8Length);
  for (const snapshots of [false, true]) {
    const head = (cutRecords: number, kept: readonly LogRecord[]): string => {
      const built = buildBundle(facts, kept, logs, redactor, { records: cutRecords, snapshots }, site);
      // The records are redacted one by one above; the head is redacted whole with a mark where they go.
      return JSON.stringify(redactBundle({ ...built, logs: { ...built.logs, records: '__cg_records__' } }, redactor));
    };
    // The head with the whole window's bounds, to measure; a cut only moves `from` and the count.
    const probe = head(logs.records.length, logs.records);
    const budget = maxBytes - utf8Length(probe) - 64;
    if (budget < 0) continue;
    const take = newestFitting(sizes, budget);
    const kept = logs.records.slice(logs.records.length - take);
    const body = head(logs.records.length - take, kept).replace(RECORDS_MARK, `[${lines.slice(lines.length - take).join(',')}]`);
    if (utf8Length(body) <= maxBytes) return { fileName, mime: 'application/json', body };
  }
  const snapshot = diagnosticsSnapshot(facts);
  const minimal = JSON.stringify(redactBundle({ kind: EXPORT_FORMAT, v: 2, generatedAt: new Date(facts.now).toISOString(), snapshot: { ...snapshot, tabs: tabsForExport(snapshot.tabs) }, truncated: { all: true } }, redactor));
  return { fileName, mime: 'application/json', body: utf8Length(minimal) <= maxBytes ? minimal : '{"kind":"chatgoose-diagnostics","v":2,"truncated":{"all":true}}' };
}

// ── Short texts ────────────────────────────────────────────────────────────

function yesNo(value: boolean | null): string {
  return value === null ? 'unknown' : value ? 'yes' : 'no';
}

/** The site a tab is of: as it registered, else as its report says. */
const siteOfTab = (tab: DiagnosticsFacts['tabs'][number]): HostKind | 'unknown' => tab.site ?? (tab.host === null ? 'unknown' : contractHostOf(tab.host));

/** How many previews the open tabs saw and how they ended; null — no tab watches them. */
function previewsLine(facts: DiagnosticsFacts): string | null {
  const seen = facts.tabs.flatMap((tab) => (tab.page?.previews === undefined ? [] : [tab.page.previews]));
  if (seen.length === 0) return null;
  const page = PREVIEW_PAGE_OUTCOMES.map((outcome) => `${outcome} ${seen.reduce((sum, one) => sum + one.page[outcome], 0)}`);
  const reads = PHOTO_READ_OUTCOMES.flatMap((outcome) => {
    const count = seen.reduce((sum, one) => sum + one.reads[outcome], 0);
    return count === 0 ? [] : [`${outcome} ${count}`];
  });
  // Nothing seen is not «all is well»: ChatSpace may draw a part of them another way.
  const said = seen.every((one) => one.page.seen === 0) ? 'превью страницы не наблюдались' : page.join(', ');
  return `previews: ${said} · our reads: ${reads.length === 0 ? 'none' : reads.join(', ')}`;
}

/** The header lines of the TXT and of «Скопировать отчёт»: machine words, no secrets, no texts. */
export function summaryLines(facts: DiagnosticsFacts): string[] {
  const contractOf = (tab: DiagnosticsFacts['tabs'][number]): string => {
    const host = tab.host;
    if (host === null) return 'no-report';
    const missing = expectedAnchors(host, null)
      .filter(([, state]) => anchorGap(state))
      .map(([anchor]) => anchor);
    const later = anchorsNotYet(host);
    const head = missing.length === 0 ? `${host.build ?? '?'} ok` : `${host.build ?? '?'} missing ${missing.join(',')}`;
    // Anchors ChatSpace creates with the page's first chat: not missing, but not there either.
    const anchors = later.length === 0 ? head : `${head} notYet ${later.join(',')}`;
    // Decision X25: the receipt profile that let X8 in, and how — a reviewed build or the «any build» sentinel.
    const receipt = receiptMatchOf(host);
    return receipt === null ? anchors : `${anchors} receipt ${receipt.profile}/${receipt.kind}`;
  };
  const bySite = new Map<HostKind | 'unknown', string[]>();
  for (const tab of facts.tabs) bySite.set(siteOfTab(tab), [...(bySite.get(siteOfTab(tab)) ?? []), contractOf(tab)]);
  const previews = previewsLine(facts);
  const fuse = facts.sendFuse?.fuse ?? null;
  const resetAt = facts.sendFuse?.resetAt ?? null;
  const fuseLine =
    facts.sendFuse === undefined
      ? 'unknown'
      : `${fuse === null ? 'none' : `tripped ${fuse.reason}/${fuse.where} at ${localStamp(fuse.trippedAt)} on ${fuse.build ?? 'every build'}`}${resetAt === null ? '' : ` · last reset ${localStamp(resetAt)}`}`;
  const today = codeList(facts.counters.today).slice(0, 10).map(({ code, count }) => `${code} ×${count}`);
  const health = Object.entries(facts.healthCounters ?? {})
    .filter(([name, count]) => name.startsWith('p1.') && (countOf(count) ?? 0) > 0)
    .map(([name, count]) => `${name} ×${String(count)}`);
  return [
    `ChatGoose diagnostics ${localStamp(facts.now)} (${timeZoneName()})`,
    `version: ${facts.extension.version} (contracts ${facts.extension.contractsVersion}${facts.extension.testBuild ? ', test build' : ''})`,
    `browser: Firefox ${facts.browser.major ?? '?'} · ${facts.os} · ${facts.locale}`,
    `signed in: ${yesNo(facts.session.signedIn)}${facts.session.hubOrigin === null ? '' : ` · ${facts.session.hubOrigin}`}${facts.session.role === null ? '' : ` · ${facts.session.role}`}`,
    `hub: reachable ${yesNo(facts.hub.reachable)}${facts.hub.lastError === null ? '' : ` · last error ${facts.hub.lastError.code}`} · sdk compatible ${yesNo(facts.hub.sdk.compatible)}`,
    `tabs: ${facts.tabs.length}`,
    ...[...bySite].map(([site, contracts]) => `${site} tabs: ${contracts.length} · ${contracts.join(' | ')}`),
    ...(previews === null ? [] : [previews]),
    `errors today: ${today.length === 0 ? 'none' : today.join(', ')}`,
    `p1: ${facts.healthCounters === undefined ? 'no window yet' : health.length === 0 ? 'none' : health.join(', ')}`,
    `logs: ${facts.logs.records} records, ${Math.round(facts.logs.bytes / 1024)} KiB, lost ${facts.logs.lost}${facts.logs.available ? '' : ', store unavailable'}`,
    `telemetry: consent ${yesNo(facts.telemetry.consent)}, queued ${facts.telemetry.queued} (health ${facts.telemetry.queuedHealth}), dropped ${facts.telemetry.droppedTotal}${facts.telemetry.paused === null ? '' : ', paused until sign-in'}`,
    `sound: listening tabs ${facts.sound.listeningTabs}, last incoming ${facts.sound.lastIncomingAt === null ? 'never' : localStamp(facts.sound.lastIncomingAt)}`,
    `operations: active ${facts.ops.active} · preview sends: open ${facts.sends.open}, uncertain ${facts.sends.uncertain}`,
    `preview send fuse: ${fuseLine}`,
    `debug: ${facts.debug.enabled ? 'on' : 'off'}`,
  ];
}

/**
 * «Скачать лог» / «Выгрузить диагностику» as TXT, for a person to read: the summary, then the feed of the window by
 * time in Russian (feed.ts) — what was pressed, what was off and why, the operations, the configuration in blocks.
 * At most `maxBytes`: the oldest lines of the feed go first, a line says so.
 */
export function exportTxt(facts: DiagnosticsFacts, logs: ExportLogs, redactor: Pick<Redactor, 'text'>, maxBytes: number = LOG_LIMITS.exportMaxBytes, site: HostKind | null = null): ExportFile {
  const window = windowOf(logs.records, logs.sessions);
  const head = [
    ...summaryLines(facts),
    `site: ${site ?? 'all'}`,
    `log: ${logs.records.length} records${window.from === null ? '' : ` from ${localStamp(window.from)} to ${window.to === null ? '?' : localStamp(window.to)} (${window.hours ?? '?'} h)`}, sessions ${window.sessions.join(',') || '-'}`,
    '',
    'Журнал по времени (местное время браузера). Тексты переписки, черновиков, промптов и ответов сюда не пишутся — только длины и id.',
  ].map((line) => redactor.text(line));
  // The records as the JSON tells them: a forbidden field goes by its name, before a line is made of it.
  const feed = feedText(logs.records.map((record) => redactBundle(record, redactor) as LogRecord)).map((line) => redactor.text(line));
  const headBytes = utf8Length(head.join('\n')) + 64;
  const sizes = feed.map(utf8Length);
  const take = newestFitting(sizes, Math.max(0, maxBytes - headBytes));
  const kept = feed.slice(feed.length - take);
  const body = [...head, ...(take < feed.length ? ['', `[старые строки срезаны: ${feed.length - take}]`] : []), ...kept].join('\n');
  return { fileName: exportFileName(facts.now, site, 'txt'), mime: 'text/plain', body: utf8Length(body) <= maxBytes ? body : truncateText(body, Math.floor(maxBytes / 4)) };
}

/** «Скопировать отчёт»: the summary and the last warnings and errors, at most 4000 characters, no secrets. */
export const COPY_REPORT_MAX_CHARS = 4000;

export function copyReport(facts: DiagnosticsFacts, recent: readonly LogRecord[], redactor: Pick<Redactor, 'text'>): string {
  const problems = recent.filter((record) => record.level === 'warn' || record.level === 'error').slice(-10);
  const lines = [
    ...summaryLines(facts),
    ...(problems.length === 0 ? [] : ['', 'last problems:', ...problems.map((r) => `${localStamp(r.ts)} ${r.level} [${r.scope}]${r.code === undefined ? '' : ` ${r.code}`} ${r.msg}`)]),
  ];
  return truncateText(redactor.text(lines.join('\n')), COPY_REPORT_MAX_CHARS);
}

// ── The service ────────────────────────────────────────────────────────────

export interface DiagnosticsServiceDeps {
  /** Gathers the facts now (the composition root reads its services). */
  readonly facts: () => DiagnosticsFacts | Promise<DiagnosticsFacts>;
  readonly logs: {
    recent(limit: number): Promise<LogRecord[]>;
    /** The file's records (LogService.window). */
    window(options: { readonly windowMs: number; readonly minRecords: number; readonly maxRecords: number }): Promise<{ readonly records: readonly LogRecord[]; readonly sessions: readonly number[] }>;
  };
  readonly redactor: Pick<Redactor, 'text'>;
  readonly logger?: Logger;
}

/** `diagnostics.get`, `diagnostics.export` and «Скопировать отчёт» over the background's services. */
export class DiagnosticsService {
  constructor(private readonly deps: DiagnosticsServiceDeps) {}

  async snapshot(): Promise<DiagnosticsSnapshot> {
    return diagnosticsSnapshot(await this.deps.facts());
  }

  async exportFile(format: 'json' | 'txt', site: HostKind | null = null): Promise<ExportFile> {
    const facts = await this.deps.facts();
    const logs = await this.deps.logs.window({ windowMs: LOG_LIMITS.exportWindowMs, minRecords: LOG_LIMITS.exportMinRecords, maxRecords: LOG_LIMITS.exportMaxRecords });
    const file = format === 'json' ? exportJson(facts, logs, this.deps.redactor, LOG_LIMITS.exportMaxBytes, site) : exportTxt(facts, logs, this.deps.redactor, LOG_LIMITS.exportMaxBytes, site);
    if (this.deps.logger !== undefined) logEvent(this.deps.logger, 'diagnosticsExported', { fields: { format, site, bytes: utf8Length(file.body), records: logs.records.length } });
    return file;
  }

  async copyReport(): Promise<string> {
    const facts = await this.deps.facts();
    return copyReport(facts, await this.deps.logs.recent(100), this.deps.redactor);
  }
}
