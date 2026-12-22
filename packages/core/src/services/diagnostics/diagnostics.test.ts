import { type PreviewDiagnostics } from '@cg/contracts/diagnostics';
import { ANCHOR_IDS, HOST_CAPABILITIES, type ChatSpaceContractReport } from '@cg/contracts/host';
import { type LogRecord } from '@cg/contracts/logs';
import { DEFAULT_SETTINGS } from '@cg/contracts/settings';
import { describe, expect, it } from 'vitest';

import { CodeCounters, createRedactor } from '../../domain/logging';
import { type TelemetryQueueStats } from '../telemetry';
import { copyReport, diagnosticsSnapshot, exportJson, exportTxt, type DiagnosticsFacts, type ExportBundle } from './index';

const T0 = Date.UTC(2026, 9, 3, 12, 0, 0);
const HUB = 'https://hub.example.test';
const TOKEN = 'agency_hub_device_Zx81kQpLm4Rt7Vw2Yb9N';
const TAIL = TOKEN.slice(-8);
const TAB = '7d0a1c2e-3f4b-4c5d-8e6f-708192a3b4c5';
const OP = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const FAN_TEXT = 'hey babe, are you there tonight';

function contract(missing: readonly (typeof ANCHOR_IDS)[number][] = []): ChatSpaceContractReport {
  return {
    build: 'index-DEVowLko',
    adapterVersion: '1.0.0',
    checkedAt: T0,
    anchors: Object.fromEntries(ANCHOR_IDS.map((id) => [id, missing.includes(id) ? 'missing' : 'ok'])),
    capabilities: Object.fromEntries(HOST_CAPABILITIES.map((c) => [c, { state: 'on' }])),
  } as ChatSpaceContractReport;
}

const telemetryStats: TelemetryQueueStats = {
  consent: true,
  queued: 3,
  queuedHealth: 1,
  inFlight: false,
  paused: null,
  attempt: 0,
  nextAttemptAt: null,
  sent: 40,
  duplicates: 1,
  dropped: { overflow: 2, rejected: 0, exhausted: 0, 'stale-binding': 1, consent: 0, unsupported: 0, invalid: 0, expired: 0 },
  lanes: { acceptance: { queued: 2, attempt: 0, nextAt: null, paused: false }, health: { queued: 1, attempt: 0, nextAt: null, paused: false } },
  droppedTotal: 3,
  cyclesExhausted: 0,
  lastFailure: { at: T0 - 1000, status: 503, kind: 'http' },
  lastSentAt: T0 - 500,
};

function facts(over: Partial<DiagnosticsFacts> = {}): DiagnosticsFacts {
  const counters = new CodeCounters(T0);
  counters.count('CG-HUB-TIMEOUT', T0, 3);
  counters.count('CG-INSERT-MISPLACED', T0);
  return {
    now: T0,
    extension: { version: '0.1.0', contractsVersion: '1.1.0', testBuild: false },
    browser: { major: 157 },
    os: 'macos',
    locale: 'ru',
    session: { signedIn: true, hubOrigin: HUB, role: 'chatter' },
    hub: {
      reachable: true,
      lastCheckedAt: new Date(T0 - 60_000).toISOString(),
      lastError: { code: 'CG-HUB-TIMEOUT', detail: `HTTP 504 • tail ${TAIL}`, httpStatus: 504 },
      flags: { previewSend: false, recap: true },
      sdk: { vendoredHash: 'a'.repeat(64), hubHash: 'b'.repeat(64), compatible: true },
    },
    tabs: [{ tabSessionId: TAB, host: contract(['fansMap']), chatKey: null }],
    settings: { ...DEFAULT_SETTINGS, accounts: { labels: { 'chatspace:1001': 'Мия основной' } }, sound: { ...DEFAULT_SETTINGS.sound, mutedAccounts: ['chatspace:1001'] } },
    counters: counters.snapshot(T0),
    healthCounters: { 'p1.insert-misplaced': 1, 'insert.prevented': 2, 'bad name!': 4 },
    logs: { available: true, session: 4, records: 1200, bytes: 300_000, sessions: 3, pending: 0, written: 1200, lost: 2, pruned: 0, failures: 0 },
    telemetry: telemetryStats,
    health: { windowFrom: T0 - 60_000, lastSentAt: null, sent: 0, skipped: 1, earlyPending: false },
    acceptance: { queued: 5, unlinked: 0, duplicate: 1, invalid: 0, refused: 0 },
    sound: { listeningTabs: 1, lastIncomingAt: new Date(T0 - 5000).toISOString(), outcomes: { played: 4, throttled: 1 } },
    ops: { active: 1, snapshot: [{ opId: OP, state: 'streaming', feature: 'reply', text: FAN_TEXT, draft: FAN_TEXT }] },
    sends: { open: 1, uncertain: 0, journal: [{ attemptId: OP, state: 'held', reason: 'CG-SEND-STALE', partText: FAN_TEXT, token: TOKEN }] },
    debug: { enabled: true, prompts: { count: 2, chars: 1234 } },
    footprint: { cachesKB: 120, logsKB: 290 },
    ...over,
  };
}

function records(n: number, extra: Partial<LogRecord> = {}): LogRecord[] {
  return Array.from({ length: n }, (_, i) => ({ ts: new Date(T0 - (n - i) * 1000).toISOString(), seq: i + 1, level: i % 7 === 0 ? 'warn' : 'info', scope: 'bg.ops', msg: 'op state', ...extra }));
}

function redactor() {
  const r = createRedactor();
  r.setToken(TOKEN);
  return r;
}

describe('[LG-022] [LG-024] the export file leaks no secret, text or telemetry event', () => {
  const logs = { records: [...records(300, { scope: 'bg.lifecycle' }), ...records(600)], sessions: [3, 4] };

  it('[LG-022] redacted as a whole: no token, no tail, no conversation text anywhere', () => {
    const r = redactor();
    for (const file of [exportJson(facts(), logs, r), exportTxt(facts(), logs, r)]) {
      expect(file.body).not.toContain(TOKEN);
      expect(file.body).not.toContain(TAIL);
      expect(file.body).not.toContain(FAN_TEXT);
    }
    const bundle = JSON.parse(exportJson(facts(), logs, r).body) as ExportBundle;
    expect((bundle.ops.snapshot as unknown[])[0]).toEqual({ opId: OP, state: 'streaming', feature: 'reply', text: `[text len=${FAN_TEXT.length}]`, draft: `[text len=${FAN_TEXT.length}]` });
    expect((bundle.sends.journal as unknown[])[0]).toMatchObject({ state: 'held', reason: 'CG-SEND-STALE', token: '[redacted]' });
    expect(bundle.hub.lastError?.detail).toBe('HTTP 504 • tail [redacted]');
  });

  it('[LG-022] a snapshot shaped as bare strings reaches the file as lengths only', () => {
    const bundle = JSON.parse(
      exportJson(facts({ ops: { active: 1, snapshot: [FAN_TEXT, { text: 'x' }] }, sends: { open: 0, uncertain: 0, journal: FAN_TEXT } }), logs, redactor()).body,
    ) as ExportBundle;
    expect(bundle.ops.snapshot).toEqual([`[text len=${FAN_TEXT.length}]`, { text: '[text len=1]' }]);
    expect(bundle.sends.journal).toBe(`[text len=${FAN_TEXT.length}]`);
  });

  it('[LG-022] the TXT is redacted as a whole: a record that names the live token loses it', () => {
    const leaky = { records: [...records(3), ...records(1, { msg: `retry with ${TOKEN}`, scope: 'bg.hub' })], sessions: [4] };
    const body = exportTxt(facts(), leaky, redactor()).body;
    expect(body).toContain('retry with [redacted]');
    expect(body).not.toContain(TOKEN);
    expect(body).not.toContain(TAIL);
  });

  it('[LG-024] telemetry: the queue’s metadata only, never an event', () => {
    const bundle = JSON.parse(exportJson(facts(), logs, redactor()).body) as ExportBundle;
    expect(bundle.telemetry.queue).toMatchObject({ queued: 3, droppedTotal: 3, lastFailure: { status: 503 } });
    expect(Object.keys(bundle.telemetry.queue)).not.toContain('entries');
    expect(bundle.telemetry.acceptance).toEqual({ queued: 5, unlinked: 0, duplicate: 1, invalid: 0, refused: 0 });
  });
});

describe('the file of the last 24 hours (2026-10-21, «Скачать лог»)', () => {
  it('over the size limit the oldest records go, the newest stay, and the cut is written into the file', () => {
    const window = { records: records(2000), sessions: [5, 6] };
    const full = exportJson(facts(), window, redactor());
    const limit = Math.floor(full.body.length * 0.6);
    const cut = JSON.parse(exportJson(facts(), window, redactor(), limit).body) as ExportBundle;
    const kept = cut.logs.records.length;
    expect(kept).toBeGreaterThan(0);
    expect(kept).toBeLessThan(2000);
    expect(cut.truncated.records).toBe(2000 - kept);
    expect(cut.logs.records.at(-1)?.seq).toBe(2000);
    expect(cut.logs.window.to).toBe(window.records.at(-1)?.ts);
    expect(cut.logs.window.sessions).toEqual([5, 6]);
    const txt = exportTxt(facts(), window, redactor(), 20_000);
    expect(txt.body.length).toBeLessThanOrEqual(20_000);
    expect(txt.body).toContain('[старые строки срезаны:');
    expect(txt.fileName).toMatch(/^chatgoose-log-all-\d{8}-\d{6}\.txt$/);
  });
});

describe('what the file says of the sites', () => {
  const session = { present: true, ageMs: 1200, accountId: '70001', headerNames: ['authorization', 'fansly-client-id'] };
  const previews: PreviewDiagnostics = {
    page: { seen: 40, ok: 31, slow: 2, stall: 7, error_late: 0, error_fast: 0 },
    reads: { ok_eof: 3, stall_mid_body: 1, truncated_eof: 0, timeout: 0, http_error: 0, fetch_error: 0, decode_error: 0, too_large: 0 },
    recent: [{ outcome: 'stall_mid_body', variant: 'preview', httpStatus: 200, size: '16-32k', expected: '64-256k', firstByte: '<100', idle: '1000-3000', total: '1000-3000' }],
  };
  const page = { observedAt: T0, companion: null, mainAvailable: true, counters: {}, previews };
  const tabs: DiagnosticsFacts['tabs'] = [
    { tabSessionId: TAB, site: 'chatspace', host: contract(), chatKey: null, page },
    { tabSessionId: OP, site: 'fansly-web', host: null, chatKey: null, networkSession: session },
    { tabSessionId: OP, site: 'fansly-web', host: null, chatKey: null },
  ];
  const freshness: NonNullable<DiagnosticsFacts['freshness']> = { since: T0, until: T0, resolutionMs: 3_600_000, persisted: true, dropped: 0, rows: [] };
  const known = facts({ tabs, siteAccess: [], requestModes: [{ host: 'fansly-web', mode: 'relay' }], freshness });
  const none = { records: [], sessions: [] };

  it('a session is told by its state, never by whose it is or what its headers are called — cut short too', () => {
    const state = { present: true, ageMs: 1200, hasAccount: true, headerCount: 2 };
    const full = JSON.parse(exportJson(known, none, redactor()).body) as ExportBundle;
    expect(full.tabs.map((tab) => tab.networkState)).toEqual([undefined, state, undefined]);
    expect(full).toMatchObject({ siteAccess: [], requestModes: [{ host: 'fansly-web', mode: 'relay' }], freshness: { persisted: true } });
    // Too small for the bundle even without its records and snapshots: the snapshot alone.
    let small: { readonly truncated?: unknown; readonly snapshot?: { readonly tabs: ExportBundle['tabs'] } } = {};
    for (let max = 1000; small.snapshot === undefined && max < 20_000; max += 200) small = JSON.parse(exportJson(known, none, redactor(), max).body) as typeof small;
    expect(small.truncated).toEqual({ all: true });
    expect(small.snapshot?.tabs[1]?.networkState).toEqual(state);
    for (const body of [full, small]) for (const secret of ['70001', 'fansly-client-id', 'networkSession']) expect(JSON.stringify(body)).not.toContain(secret);
    // The settings page keeps its own contract.
    expect(diagnosticsSnapshot(known).tabs[1]?.networkSession).toEqual(session);
  });

  it('the text counts tabs by their own sites, in the browser’s time, with what became of the previews', () => {
    const { body } = exportTxt(known, { records: records(2), sessions: [4] }, redactor());
    expect(body).toMatch(/^ChatGoose diagnostics \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC[+-]\d{2}:\d{2} \(.+\)$/m);
    expect(body).toMatch(/^── \d{4}-\d{2}-\d{2} · UTC[+-]\d{2}:\d{2} ──$/m);
    expect(body).toMatch(/^tabs: 3$/m);
    expect(body).toMatch(/^chatspace tabs: 1 · index-DEVowLko ok$/m);
    expect(body).toMatch(/^fansly-web tabs: 2 · no-report \| no-report$/m);
    expect(body).toContain('previews: seen 40, ok 31, slow 2, stall 7, error_late 0, error_fast 0 · our reads: ok_eof 3, stall_mid_body 1');
    // The JSON stays in UTC.
    expect((JSON.parse(exportJson(known, none, redactor()).body) as ExportBundle).generatedAt).toBe(new Date(T0).toISOString());
  });

  it('nothing seen of the page is not «all is well»', () => {
    const unseen = facts({ tabs: [{ ...tabs[0]!, page: { ...page, previews: { ...previews, page: { seen: 0, ok: 0, slow: 0, stall: 0, error_late: 0, error_fast: 0 } } } }] });
    expect(copyReport(unseen, [], redactor())).toContain('previews: превью страницы не наблюдались');
    expect(copyReport(facts(), [], redactor())).not.toContain('previews:');
  });

  it('the quarter of an hour’s counters stand beside the day’s, never over them', () => {
    const counted = facts({ healthCounters: { 'CG-HUB-TIMEOUT': 1, 'p1.insert-misplaced': 1, 'preview.page.stall': 7 } });
    expect(diagnosticsSnapshot(counted).counters).toEqual({ 'CG-HUB-TIMEOUT': 3, 'CG-INSERT-MISPLACED': 1, 'p1.insert-misplaced': 1, 'preview.page.stall': 7 });
    const bundle = JSON.parse(exportJson(counted, none, redactor()).body) as ExportBundle;
    expect(bundle.counters.health).toEqual({ 'CG-HUB-TIMEOUT': 1, 'p1.insert-misplaced': 1, 'preview.page.stall': 7 });
    const { healthCounters: _none, ...early } = facts();
    expect((JSON.parse(exportJson(early, none, redactor()).body) as ExportBundle).counters.health).toBeNull();
    expect(copyReport(early, [], redactor())).toContain('p1: no window yet');
  });

  it('no ticket, no address of a photo and no id of a message or a medium, a number included', () => {
    const leaky: LogRecord[] = records(1, { msg: 'read https://pw365.ompcdn.com/cdn/v1/of/files/71.jpg?exp=1&sig=private CGD-AB12-CD34-EF56', fields: { mediaId: 710071, platformMessageId: '900900', nested: { media_id: 710071 }, count: 2 } });
    const journal = [{ attemptId: OP, state: 'sentObserved', platformMessageId: 900900 }];
    const world = facts({ sends: { open: 0, uncertain: 0, journal } });
    for (const file of [exportJson(world, { records: leaky, sessions: [1] }, redactor()), exportTxt(world, { records: leaky, sessions: [1] }, redactor())]) expect(file.body).not.toMatch(/ompcdn\.com\/|sig=|exp=1|private|CGD-AB12|710071|900900/);
    expect((JSON.parse(exportJson(world, { records: leaky, sessions: [1] }, redactor()).body) as ExportBundle).logs.records[0]?.fields).toEqual({ mediaId: '[redacted]', platformMessageId: '[redacted]', nested: { media_id: '[redacted]' }, count: 2 });
  });
});
