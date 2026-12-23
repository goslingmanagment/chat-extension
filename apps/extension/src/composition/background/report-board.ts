// Workboard's screens in the frame over the site, the background's side (hub package R, 2026-11-15; contracts
// report-board.ts, R-protocol.md):
//
// - The pulse's `report` (the beat's answer): kept, and said to every tab when it changes — the launcher's fifth row
//   «Отчёт» and its dot. null — the person has no board: the row is not drawn. A sign-out forgets it at once.
// - `customs`: whether the person is signed in to a hub that serves «Кастомы» in the frame (the bootstrap's
//   `customs-frame-v1`): said with the pulse to every tab when it changes — the launcher's last row. A sign-out: false.
// - `frame.fetch`: one API request of a frame screen, run with the device token only when the screen's allow-list has
//   it (core domain/report-board.ts). The token never leaves the background; the frame gets the status and the text.
// - `report.warm`: «Отчёт» was clicked and its frame is being made. While Hub's switch `workboardWarmReport` is on, the
//   board's first read (`shift-reports/current`) starts now, by the same relay, and the frame's own first request of it
//   joins that one: one read a click, while the frame's page still loads. Only a click starts it (the read may finish
//   what is due on the board). It is kept in memory alone, for one taker, at most WARM_HOLD_MS, for this sign-in; a
//   write from any frame, a failure or another sign-in drops it, so no board older than that is ever handed out.
// - `report.find`: «show on the site». The sender's own tab when its route is on the sale's page; else the newest tab
//   of that page is brought forward (no `tabs` permission: `tabs.update` + `windows.update` of a tab of ours) and gets
//   the find; no such tab — the find waits for one (30 minutes at most) and goes to it when it reports that page. A
//   sign-in change while a tab comes forward ends the find: the old person's sale goes to no tab and waits for none.
// - `report.statement`: the board asks the OnlyFans statements of its pages read again: said to every tab, ChatSpace's
//   ask the hub's poll of those accounts at once (core feed-poll.ts `onSoon`).
// - `report.sightings`: rows of Fansly's wallet list the site itself loaded, to Hub, only for a person with the board;
//   each row once, at most one report a page in SIGHTINGS_GAP_MS. Nothing is requested of Fansly for it.

import { REPORT_CURRENT_PATH, type ReportFetchAnswer, type ReportPulse, type ReportSale, type SaleSightingRow, type WorkboardFrameScreen } from '@cg/contracts/report-board';
import type { HubFacade } from '@cg/contracts/hub';
import type { TabPresence } from '@cg/core/services';
import { frameRequestAllowed, reportPulseOf } from '@cg/core/domain/report-board';

/** A find kept for a tab of its page that is not open yet. */
export const FIND_WAIT_MS = 30 * 60_000;
/** At most one sighting report a page this often. */
export const SIGHTINGS_GAP_MS = 15_000;
/** The board read ahead of its frame waits for the frame's request this long, counted from the click. */
export const WARM_HOLD_MS = 5_000;
/** Rows remembered as sent (by page and platform id). */
const SIGHTINGS_KEPT = 5_000;

export interface ReportBoardDeps {
  readonly hub: () => Pick<HubFacade, 'frameRelay' | 'saleSightings'> | null;
  readonly tabs: () => readonly TabPresence[];
  /** The registered tabs of ours with their browser ids. */
  readonly ports: () => readonly { readonly tabSessionId: string; readonly tabId: number }[];
  /** A page label of a host account key (`fansly:<id>`); null — not bound to a granted page. */
  readonly pageOf: (accountKey: string | null) => string | null;
  readonly focus: (tabId: number) => Promise<boolean>;
  /** Whether the person signed in now is on a hub that serves «Кастомы» in the frame (its bootstrap says so). */
  readonly servesCustoms: () => boolean;
  /** The epoch of the sign-in now (custody's own: it moves before anyone hears of the change); null — nobody. */
  readonly signInEpoch: () => number | null;
  /** Hub's switch for reading the board while its frame loads (WARM_REPORT_FLAG); off on a hub that does not send it. */
  readonly warmsReport: () => boolean;
  readonly emit: (type: 'report.changed' | 'report.find' | 'report.statement', payload: unknown, tabSessionId?: string) => number;
  readonly now: () => number;
  readonly log: (message: string, fields: Readonly<Record<string, unknown>>) => void;
}

export interface ReportBoardBackground {
  /** The beat answered: its `report`, read loosely. */
  pulse(value: unknown): void;
  /** The bootstrap changed (or is asked of): whether its hub serves «Кастомы», said to every tab when it changes. */
  served(): void;
  /** Another person or nobody: the board is forgotten, and «Кастомы» with it. */
  sessionChanged(): void;
  /** A tab reported its route: a find waiting for its page goes to it. */
  presence(tabSessionId: string): void;
  current(): ReportPulse | null;
  /** The launcher's «Кастомы» is drawn. */
  customs(): boolean;
  fetch(request: { readonly screen: WorkboardFrameScreen; readonly method: string; readonly path: string; readonly body: string | null }): Promise<ReportFetchAnswer>;
  /** «Отчёт» was clicked and its frame is being made: whether the board's read is on its way for it. */
  warm(): boolean;
  find(sale: ReportSale, from: string): Promise<{ readonly where: 'here' | 'tab' | 'none' }>;
  statement(pages: readonly string[]): void;
  /** `accountKey`: the tab's host account key (`fansly-web:<creator id>`). */
  sightings(accountKey: string, rows: readonly SaleSightingRow[]): Promise<boolean>;
}

const same = (a: ReportPulse | null, b: ReportPulse | null): boolean =>
  a === b || (a !== null && b !== null && a.shiftId === b.shiftId && a.phase === b.phase && a.needsMe === b.needsMe);

export function createReportBoardBackground(deps: ReportBoardDeps): ReportBoardBackground {
  let report: ReportPulse | null = null;
  let customs = false;
  /** Moved on by every sign-in change: a find of the sign-in before that was still on its way goes nowhere. */
  let generation = 0;
  const waiting = new Map<string, { readonly sale: ReportSale; readonly at: number }>();
  const sent = new Set<string>();
  const lastReport = new Map<string, number>();
  /** The board read ahead of its frame; null — none. */
  let warmed: { readonly epoch: number; readonly path: string; readonly at: number; readonly answer: Promise<ReportFetchAnswer>; readonly timer: ReturnType<typeof setTimeout> } | null = null;
  const dropWarm = (): void => {
    if (warmed !== null) clearTimeout(warmed.timer);
    warmed = null;
  };
  /** The read kept for this sign-in and still fresh; what is not goes. */
  const keptWarm = (): typeof warmed => {
    if (warmed !== null && (warmed.epoch !== deps.signInEpoch() || deps.now() - warmed.at >= WARM_HOLD_MS)) dropWarm();
    return warmed;
  };

  const take = (next: ReportPulse | null, nextCustoms: boolean): void => {
    if (same(next, report) && nextCustoms === customs) return;
    report = next;
    customs = nextCustoms;
    deps.emit('report.changed', { report, customs });
  };
  const pageOfTab = (tab: TabPresence): string | null => deps.pageOf(tab.routeAccount);
  const deliver = async (tabSessionId: string, sale: ReportSale, asked: number): Promise<boolean> => {
    const port = deps.ports().find((candidate) => candidate.tabSessionId === tabSessionId);
    if (port === undefined || !(await deps.focus(port.tabId))) return false;
    // Another person signed in while the tab came forward: the sale is the old one's, never shown to them.
    if (asked !== generation) return false;
    return deps.emit('report.find', { sale }, tabSessionId) > 0;
  };

  return {
    pulse: (value) => take(reportPulseOf(value), deps.servesCustoms()),
    served: () => take(report, deps.servesCustoms()),
    sessionChanged() {
      generation += 1;
      waiting.clear();
      sent.clear();
      lastReport.clear();
      dropWarm();
      take(null, false);
    },
    current: () => report,
    customs: () => customs,
    presence(tabSessionId) {
      if (waiting.size === 0) return;
      const tab = deps.tabs().find((candidate) => candidate.tabSessionId === tabSessionId);
      const page = tab === undefined ? null : pageOfTab(tab);
      const kept = page === null ? undefined : waiting.get(page);
      if (page === null || kept === undefined) return;
      waiting.delete(page);
      if (deps.now() - kept.at > FIND_WAIT_MS) return;
      // The tab is there now: the row is found there, as asked («строка найдётся сама»).
      if (deps.emit('report.find', { sale: kept.sale }, tabSessionId) === 0) waiting.set(page, kept);
    },
    async fetch({ screen, method, path, body }) {
      if (!frameRequestAllowed(screen, method, path)) {
        deps.log('frame request refused', { screen, method });
        return { error: 'refused' };
      }
      const hub = deps.hub();
      if (hub === null) return { error: 'signed_out' };
      if (method === 'GET') {
        const kept = screen === 'report' ? keptWarm() : null;
        if (kept !== null && kept.path === path) {
          // One taker: the next read of the board is a new one.
          dropWarm();
          deps.log('report warm joined', { ms: deps.now() - kept.at });
          return kept.answer;
        }
      } else dropWarm();
      return hub.frameRelay({ method, path, body });
    },
    warm() {
      const epoch = deps.signInEpoch();
      const hub = deps.hub();
      if (epoch === null || hub === null || !deps.warmsReport()) return false;
      // A second click, or another tab's, while one is kept: that one serves.
      if (keptWarm() !== null) return true;
      const answer = hub.frameRelay({ method: 'GET', path: REPORT_CURRENT_PATH, body: null }).catch((): ReportFetchAnswer => ({ error: 'network' }));
      const mine = { epoch, path: REPORT_CURRENT_PATH, at: deps.now(), answer, timer: setTimeout(() => warmed === mine && dropWarm(), WARM_HOLD_MS) };
      warmed = mine;
      // A failure nobody joined yet is not kept: the frame asks for itself, as without it.
      void answer.then((got) => {
        if (warmed === mine && !('status' in got && got.status >= 200 && got.status < 300)) dropWarm();
      });
      return true;
    },
    async find(sale, from) {
      const asked = generation;
      const tabs = deps.tabs();
      const own = tabs.find((tab) => tab.tabSessionId === from);
      if (own !== undefined && pageOfTab(own) === sale.pageLabel) return { where: 'here' };
      // The newest tab of the page: the one the person used last.
      const candidates = tabs.filter((tab) => tab.tabSessionId !== from && pageOfTab(tab) === sale.pageLabel).sort((a, b) => b.updatedAt - a.updatedAt);
      for (const tab of candidates) {
        if (await deliver(tab.tabSessionId, sale, asked)) return { where: 'tab' };
        // Another sign-in came meanwhile: no other tab comes forward for the old one's sale, and it waits for none.
        if (asked !== generation) return { where: 'none' };
      }
      waiting.set(sale.pageLabel, { sale, at: deps.now() });
      return { where: 'none' };
    },
    statement(pages) {
      if (pages.length > 0) deps.emit('report.statement', { pages: [...pages] });
    },
    async sightings(accountKey, rows) {
      if (report === null) return false;
      const pageLabel = deps.pageOf(accountKey);
      const hub = deps.hub();
      if (pageLabel === null || hub === null) return false;
      const now = deps.now();
      if (now - (lastReport.get(pageLabel) ?? Number.NEGATIVE_INFINITY) < SIGHTINGS_GAP_MS) return false;
      const fresh = rows.filter((row) => !sent.has(`${pageLabel}:${row.platformRef}`));
      if (fresh.length === 0) return false;
      lastReport.set(pageLabel, now);
      const recorded = await hub.saleSightings({ pageLabel, rows: fresh }).catch(() => false);
      if (recorded) {
        for (const row of fresh) sent.add(`${pageLabel}:${row.platformRef}`);
        while (sent.size > SIGHTINGS_KEPT) sent.delete(sent.values().next().value as string);
      }
      return recorded;
    },
  };
}
