// Workboard's screens over the site, the tab's side (hub package R, 2026-11-15; R-protocol.md; host-kit
// isolated/frame-host.ts draws). One host of Workboard «frame» screens (the coordinator, 2026-11-15): a screen is a path
// under `/workboard/frame/`, its allow-list a table of the background (core domain/report-board.ts).
// - `report`, the board «Отчёт»: made once, hidden (never unloaded) when collapsed, with the bar below.
// - `custom` and `ask` (products package R5), the fan panel's «Записать кастом» and «Спросить»: Workboard's own form and
//   question window for one fan (the page and the fan in the address), made fresh on each open and gone when closed; no
//   bar. `done` (recorded, asked) or a close ends it, and the fan panel hears which.
// - `customs`, the launcher's «Кастомы»: Workboard's customs facts screen, made once and hidden when folded, as the
//   board; no bar (its row is the way back). It says only its requests, `copy` and `collapse`, and hears `show` on
//   each open (it reads itself again).
// Where Hub has the one frame of a tab (`oneFrame`, 2026-12-24) all four are screens of one iframe made ahead of any click
// (tab/host-frame.ts): a screen is a view of it, used here as a frame of its own, and nothing below differs. Without it,
// or where that frame did not come, each screen is a frame of its own, made on its first open.
// Another sign-in, or none (`reset`): every screen made for the old one goes, and the origin is asked again.
// The person's click on «Отчёт» that makes its frame says so to the background at once (`report.warm`), before anything
// else: while Hub's switch is on, the board's first read starts there and the frame's own request joins it. A board
// opened by us (a sale not found), one already made, a hover or a press say nothing.
//
// What the frame says over its port, and what this does with it:
// - `fetch` — one API request; the background runs it with the device token if the screen's allow-list has it, and
//   the answer goes back as `fetch:result`.
// - `state` — the board's phase, chip and count: the bar shows them while the board is collapsed.
// - `collapse` — the layer hides (the frame stays loaded). The bar shows only on the site's own list of sales (Fansly's
//   Wallet history, ChatSpace's transactions window): elsewhere the launcher's fifth row is the way back, and nothing
//   of ours covers the message field. Esc on the site's page does the same (the board itself sends `collapse` on Esc).
// - `find` — «show on the site»: collapse; the sale's page is this tab's — the site's finder frames its row (the
//   prototype's highlight) and the bar says «Сверка: …»; another tab of that page — the background brings it forward
//   and it does the same there; none — the board stays and gets «Откройте вкладку <страница>, строка найдётся сама»
//   (`found`), and the find waits for that tab. Not found — «Строка на сайте не найдена: 22:30, $48, Viggo» in the
//   bar: never a similar row. A row «Нет в Hub» has no Hub id (`transactionId: null`): it is found by its platform id
//   all the same. The board hides itself when it asks (its own guess): where it stays, `show` comes before `found`, so
//   the words reach it at once; a sale this build cannot read is answered «Строка на сайте не найдена», never silence.
//   An answer that comes after a reset (another sign-in) is the old person's: it shows nothing.
// - `copy` — the text to the clipboard (the click in the frame activates this page too); `copy:result`.
// - `statement` — the OnlyFans statements of these pages read again (ChatSpace's tabs of them ask their poll now).
// - `done` (a form) — it recorded the custom or asked the question: the window goes, the fan panel reads the card again.

import {
  REPORT_FETCH_BODY_MAX,
  ReportSaleSchema,
  ReportStateSchema,
  HOST_FRAME_PROTOCOL,
  WORKBOARD_FORM_SCREENS,
  WORKBOARD_HOST_FRAME_PATH,
  workboardFormPath,
  workboardFramePath,
  type ReportSale,
  type ReportState,
  type WorkboardFormFor,
  type WorkboardFormScreen,
  type WorkboardFrameScreen,
  type WorkboardLauncherScreen,
  type WorkboardRowsMessage,
} from '@cg/contracts/report-board';
import type { ColorScheme, ValueSignal } from '@cg/contracts/vm';
import { NOT_FOUND_WORDS, compareWords, notFoundWords, openTabWords, salesWords, type SaleLook } from '@cg/core/domain/report-board';
import { createFrameHost, createRowHighlight, type FrameBarView, type FrameHost, type FrameHostEnv } from '@cg/host-kit/isolated/frame-host';
import type { ShadowRootRegistry } from '@cg/host-kit/isolated/shadow-registry';
import type { TabRpcClient } from '@cg/platform';

import { createHostFrame, type HostFrame } from './host-frame';

/** The board's title on the bar. */
const TITLE: Readonly<Record<WorkboardFrameScreen, string>> = { report: 'Отчёт смены', custom: 'Записать кастом', ask: 'Спросить', customs: 'Кастомы' };
const isForm = (screen: WorkboardFrameScreen): screen is WorkboardFormScreen => (WORKBOARD_FORM_SCREENS as readonly string[]).includes(screen);
/** How often the screen under the bar is looked at while a board or a compare exists. */
const SCREEN_WATCH_MS = 600;
/** The one frame is made this long after the tab is up: the site's own start goes first. */
export const WARM_MS = 2_000;

export interface WorkboardFramesEnv {
  readonly win: Window;
  readonly rpc: TabRpcClient;
  readonly registry?: ShadowRootRegistry;
  /** The kit's token sheet. */
  readonly tokens: string;
  readonly scheme: ValueSignal<ColorScheme>;
  /** The site's finder of a sale's row on this page; null — not found. Absent — the site has none. */
  readonly findRow?: (sale: ReportSale) => Promise<Element | null>;
  /** How the site's own list shows a sale (the compare line's words and mark); null — the site says nothing. */
  readonly saleLook: SaleLook | null;
  /**
   * Whether the page shows the site's own list of sales now — Fansly's Wallet history, ChatSpace's transactions window
   * (the coordinator, 2026-11-15: the bar never covers the message field, so it stands only there). Absent — never.
   */
  readonly saleScreen?: () => boolean;
  /**
   * The site's page layer (host-kit frame-host.ts `pageLayer`): the bar and the row's highlight stand in <body> on it,
   * under the site's own windows (Fansly: 900, the corner card's). Absent — in <html> over everything (ChatSpace).
   */
  readonly pageLayer?: number;
  /**
   * The frames' origin as the tab knows it already (the sign-in it holds): the first open asks the background nothing.
   * null — not known yet: the background is asked (`report.state`), as when this is absent.
   */
  readonly frameOrigin?: () => string | null;
  /** Whether Hub has the one frame of a tab, for the person signed in now. */
  readonly oneFrame: () => boolean;
  readonly log: (message: string, fields: Readonly<Record<string, unknown>>) => void;
}

export interface WorkboardFrames {
  /** The person clicked the launcher's «Отчёт» or «Кастомы»: the screen shows (made the first time). Only for a click. */
  open(screen: WorkboardLauncherScreen): void;
  /**
   * Products package R5: Workboard's form («Записать кастом») or question window («Спросить») for one fan, over the
   * site; resolves when it closes — `done`: it recorded or asked. Another form open is closed first.
   */
  form(screen: WorkboardFormScreen, form: WorkboardFormFor): Promise<{ readonly done: boolean }>;
  /** Somebody is signed in and Hub said what it has: the one frame, where it has it, is made ahead of any click. */
  ready(): void;
  /** What the background says of Workboard's rows, for the one frame. */
  rows(message: WorkboardRowsMessage): void;
  /** The background started anew and has this tab again. */
  again(): void;
  /** A find the background handed to this tab (another tab's «show on the site»). */
  find(sale: ReportSale): void;
  /**
   * Another person signed in, or nobody: the screens made for the old sign-in go (their pages hold its orders and its
   * board), an open form closes, and the next open makes them anew from the origin asked again.
   */
  reset(): void;
  /** Said when the bar comes or goes (Fansly's corner card rises over it). */
  onBar(listener: (shown: boolean) => void): () => void;
  /** The bar's left edge (ChatSpace: right of its account rail). */
  inset(left: number): void;
  dispose(): void;
}

const chipOf = (state: ReportState): FrameBarView['chip'] => {
  if (state.chip.trim() === '') return null;
  const tone = state.phase === 'checking' ? 'wait' : state.phase === 'confirm' || state.phase === 'fixing' ? 'clay' : state.phase === 'counted' ? 'good' : 'plain';
  return { text: state.chip, tone };
};

export function createWorkboardFrames(env: WorkboardFramesEnv): WorkboardFrames {
  const { win, rpc } = env;
  const doc = win.document;
  const request = (type: string, payload: unknown, options?: { readonly timeoutMs?: number }): Promise<{ readonly ok: boolean; readonly payload?: unknown }> =>
    (rpc.request as unknown as (this: TabRpcClient, type: string, payload: unknown, options?: { readonly timeoutMs?: number }) => Promise<{ readonly ok: boolean; readonly payload?: unknown }>).call(rpc, type, payload, options);
  const highlight = createRowHighlight(doc, env.tokens, () => env.scheme.value, env.pageLayer);
  /** The launcher's screens made in this tab (a form is `formNow`, never kept). */
  const hosts = new Map<WorkboardFrameScreen, FrameHost>();
  /**
   * The sign-in the screens are made for: `reset` (another person, or nobody) and `dispose` move it on. An answer asked
   * for an older one (the origin, a find, a row looked for) changes nothing: it is the old person's.
   */
  let generation = 0;
  let origin: string | null = null;
  /** The one frame of the tab; null — not made (yet), or not here. */
  let one: HostFrame | null = null;
  /** It did not come: a frame per screen until the tab is loaded again. */
  let lost = false;
  let warming: ReturnType<typeof setTimeout> | undefined;
  let state: ReportState | null = null;
  /** The compare line: a sale framed (or looked for) on the site, or a plain line; null — none. */
  let compare: FrameBarView['compare'] = null;
  let compared: ReportSale | null = null;
  let barLeft = 0;
  let barWas = false;
  const barListeners = new Set<(shown: boolean) => void>();
  /** Tells whoever listens whether a bar shows now (said on change only). */
  const sayBar = (): void => {
    const shown = [...hosts.values()].some((frame) => frame.barShown());
    if (shown === barWas) return;
    barWas = shown;
    for (const listener of [...barListeners]) listener(shown);
  };

  const barView = (screen: WorkboardFrameScreen): FrameBarView => ({
    title: TITLE[screen],
    chip: state === null ? null : chipOf(state),
    compare,
    sales: state === null ? null : salesWords(state.count, state.totalMills),
    button: compare === null ? 'Отчёт' : 'К отчёту',
  });
  const onSaleScreen = (): boolean => env.saleScreen?.() ?? false;
  /**
   * The bar (2026-11-15, decided): only on the screen where a sale's row is looked at — a compare there, or a board
   * collapsed while there. Anywhere else a collapsed board is the launcher's fifth row and nothing of ours covers the
   * page; leaving that screen takes the bar away.
   */
  const drawBar = (): void => {
    const report = hosts.get('report');
    const wanted = onSaleScreen() && (report !== undefined || compare !== null);
    if (!wanted) report?.bar(null);
    else if (report !== undefined) report.bar(barView('report'));
    else
      host('report').then(
        (made) => {
          if (onSaleScreen()) made?.bar(barView('report'));
          sayBar();
        },
        () => undefined,
      );
    sayBar();
  };
  /** The screen under the bar is watched while a board or a compare exists: leaving it ends the compare and the bar. */
  let watching: ReturnType<typeof setInterval> | undefined;
  let wasOnScreen = false;
  const watch = (): void => {
    if (watching !== undefined) return;
    watching = setInterval(() => {
      const on = onSaleScreen();
      if (on === wasOnScreen) return;
      wasOnScreen = on;
      if (!on) {
        compare = null;
        compared = null;
        highlight.clear();
      }
      drawBar();
    }, SCREEN_WATCH_MS);
  };

  const originFrom = (found: unknown): string | null => (typeof found === 'string' && /^https?:\/\/[^/]+$/.test(found) ? found : null);
  const originOf = async (): Promise<string | null> => {
    origin ??= originFrom(env.frameOrigin?.());
    if (origin !== null) return origin;
    const asked = generation;
    const answer = await request('report.state', {}).catch(() => null);
    // Asked for the sign-in before this one: its origin is not kept for this one.
    if (asked !== generation) return null;
    origin = originFrom((answer?.payload as { readonly origin?: unknown } | undefined)?.origin);
    return origin;
  };

  const collapse = (screen: WorkboardFrameScreen): void => {
    const frame = hosts.get(screen);
    if (frame === undefined) return;
    frame.hide();
    wasOnScreen = onSaleScreen();
    drawBar();
  };

  const findHere = async (sale: ReportSale): Promise<void> => {
    const asked = generation;
    watch();
    // The row is looked for on the site: «Кастомы» over it folds (it stays loaded; its row brings it back).
    hosts.get('customs')?.hide();
    compared = sale;
    compare = compareWords(sale, env.saleLook);
    drawBar();
    const row = env.findRow === undefined ? null : await env.findRow(sale).catch(() => null);
    // Another find took its place, or another person signed in meanwhile: this row is not theirs to see.
    if (compared !== sale || asked !== generation) return;
    const notFound = notFoundWords(sale);
    if (row === null) {
      highlight.clear();
      compare = { words: notFound };
    } else {
      row.scrollIntoView({ block: 'center', behavior: 'smooth' });
      highlight.show(row);
    }
    wasOnScreen = onSaleScreen();
    // The site's list did not open here (no such screen on this page): the board says it, there is no bar to say it.
    if (!wasOnScreen) {
      tell(sale, notFound);
      return;
    }
    drawBar();
    hosts.get('report')?.post({ t: 'found', transactionId: sale.transactionId, ok: row !== null, ...(row === null ? { words: notFound } : {}) });
    env.log('report row', { found: row !== null, by: sale.platformRef === null ? 'time' : 'number' });
  };
  /** The board again, with a line of ours for it (`found`, not found): where no bar may stand. */
  const tell = (sale: ReportSale, words: string): void => {
    compare = null;
    compared = null;
    highlight.clear();
    open('report');
    void host('report').then((frame) => frame?.post({ t: 'found', transactionId: sale.transactionId, ok: false, words }));
  };

  const onMessage = (screen: WorkboardFrameScreen, raw: unknown): void => {
    if (typeof raw !== 'object' || raw === null) return;
    const message = raw as Readonly<Record<string, unknown>>;
    const frame = hosts.get(screen) ?? (formNow !== null && formNow.screen === screen ? formNow.frame : undefined);
    if (frame === undefined) return;
    // A form says only these: its requests, `done`, a close.
    if (isForm(screen) && message['t'] !== 'fetch') {
      if (message['t'] === 'done' && message['screen'] === screen) endForm(true);
      else if (message['t'] === 'collapse') endForm(false);
      return;
    }
    // «Кастомы» says only its requests, `copy` («Скопировать» of an order's card) and `collapse`: the board's own
    // messages are not its.
    if (screen === 'customs' && message['t'] !== 'fetch' && message['t'] !== 'copy' && message['t'] !== 'collapse') return;
    switch (message['t']) {
      case 'fetch': {
        const id = message['id'];
        const method = message['method'];
        const path = message['path'];
        const body = message['body'] ?? null;
        if ((typeof id !== 'string' && typeof id !== 'number') || typeof method !== 'string' || typeof path !== 'string' || (body !== null && (typeof body !== 'string' || body.length > REPORT_FETCH_BODY_MAX))) {
          if (typeof id === 'string' || typeof id === 'number') frame.post({ t: 'fetch:result', id, error: 'refused' });
          return;
        }
        void request('frame.fetch', { screen, method, path, body }, { timeoutMs: 35_000 }).then(
          (answer) => frame.post({ t: 'fetch:result', id, ...(answer.ok ? (answer.payload as object) : { error: 'network' }) }),
          () => frame.post({ t: 'fetch:result', id, error: 'network' }),
        );
        return;
      }
      case 'state': {
        const parsed = ReportStateSchema.safeParse(message);
        if (!parsed.success) return;
        state = parsed.data;
        if (!frame.shown()) drawBar();
        return;
      }
      case 'collapse':
        collapse(screen);
        return;
      case 'find': {
        const parsed = ReportSaleSchema.safeParse(message['sale']);
        if (!parsed.success) {
          // A sale this build cannot read: the board, which hid itself when it asked, hears so at once.
          const id = (message['sale'] as { readonly transactionId?: unknown } | null | undefined)?.transactionId;
          frame.post({ t: 'show' });
          frame.post({ t: 'found', transactionId: typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null, ok: false, words: NOT_FOUND_WORDS });
          return;
        }
        const sale = parsed.data;
        // The answer is this frame's for this sign-in: after a reset the frame is gone and the sale is the old person's.
        const asked = generation;
        const current = (): boolean => asked === generation && hosts.get(screen) === frame;
        void request('report.find', { sale }).then(
          (answer) => {
            if (!current()) return;
            const where = (answer.payload as { readonly where?: unknown } | undefined)?.where;
            if (where === 'here' || !answer.ok) {
              collapse(screen);
              void findHere(sale);
            } else if (where === 'tab') {
              // The other tab frames it and shows the bar there; this one's board folds into the launcher.
              compare = null;
              highlight.clear();
              collapse(screen);
            } else {
              // No tab of that page here: the board stays and says so (the bar stands only on a list of sales). It hid
              // itself when it asked: `show` first, so the words reach it now, not at its next open.
              frame.post({ t: 'show' });
              frame.post({ t: 'found', transactionId: sale.transactionId, ok: false, words: openTabWords(sale.pageLabel) });
            }
          },
          () => {
            if (!current()) return;
            collapse(screen);
            void findHere(sale);
          },
        );
        return;
      }
      case 'copy': {
        const text = message['text'];
        if (typeof text !== 'string') return;
        void copy(text).then((ok) => frame.post({ t: 'copy:result', ok }));
        return;
      }
      case 'statement': {
        const pages = Array.isArray(message['pages']) ? message['pages'].filter((page): page is string => typeof page === 'string' && page !== '' && page.length <= 120).slice(0, 20) : [];
        void request('report.statement', { pages }).catch(() => undefined);
        return;
      }
      default:
        return;
    }
  };

  /** The clipboard: the click in the frame activated this page too; the old way where the browser refuses. */
  const copy = async (text: string): Promise<boolean> => {
    try {
      await win.navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = doc.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      doc.documentElement.append(area);
      area.select();
      let ok: boolean;
      try {
        ok = doc.execCommand('copy');
      } catch {
        ok = false;
      }
      area.remove();
      return ok;
    }
  };

  const frameOf = (frameOrigin: string, path: string, on: Pick<FrameHostEnv, 'protocol' | 'onMessage' | 'onConnected' | 'onEscape' | 'onNoPort' | 'onBarButton'>): FrameHost =>
    createFrameHost({
      doc,
      ...(env.registry === undefined ? {} : { registry: env.registry }),
      ...(env.pageLayer === undefined ? {} : { pageLayer: env.pageLayer }),
      origin: frameOrigin,
      url: `${frameOrigin}${path}`,
      tokens: env.tokens,
      scheme: () => env.scheme.value,
      ...on,
    });

  /** The one frame of the tab, made if it is to be; null — each screen is a frame of its own. */
  const oneOf = (frameOrigin: string): HostFrame | null => {
    // A screen that has a frame of its own already keeps it: never both ways in one tab.
    if (one !== null || lost || hosts.size > 0 || !env.oneFrame()) return one;
    const follow = (what: 'subscribe' | 'resync' | 'leave'): void => void request('rows.follow', { what }).catch(() => undefined);
    one = createHostFrame({
      win,
      make: (on) => {
        const made = frameOf(frameOrigin, WORKBOARD_HOST_FRAME_PATH, {
          protocol: HOST_FRAME_PROTOCOL,
          ...on,
          onConnected: () => {
            env.log('frame port', { screen: 'host' });
            on.onConnected();
          },
          onBarButton: () => clicked('report'),
        });
        made.inset(barLeft);
        return made;
      },
      onMessage,
      onEscape: (screen) => (isForm(screen) ? endForm(false) : collapse(screen)),
      onBack: () => drawBar(),
      onLost,
      follow,
      log: env.log,
    });
    return one;
  };
  /** The one frame did not come: what was open in it opens in a frame of its own. */
  const onLost = (screen: WorkboardFrameScreen | null): void => {
    env.log('frame no port', { screen: 'host' });
    lost = true;
    one = null;
    hosts.clear();
    if (formNow !== null && origin !== null) {
      formNow = { ...formNow, frame: formFrame(origin, formNow.screen, formNow.who) };
      showForm();
    } else if (screen !== null && !isForm(screen)) open(screen);
    drawBar();
  };

  const host = async (screen: WorkboardLauncherScreen): Promise<FrameHost | null> => {
    const made = hosts.get(screen);
    if (made !== undefined) return made;
    const asked = generation;
    const frameOrigin = await originOf();
    // No origin, or another sign-in came while it was asked: nothing is made for the old one.
    if (frameOrigin === null || asked !== generation) return null;
    const again = hosts.get(screen);
    if (again !== undefined) return again;
    const frame =
      oneOf(frameOrigin)?.view(screen) ??
      frameOf(frameOrigin, workboardFramePath(screen), {
        onMessage: (message) => onMessage(screen, message),
        onConnected: () => env.log('frame port', { screen }),
        onEscape: () => collapse(screen),
        onNoPort: () => {
          env.log('frame no port', { screen });
          collapse(screen);
        },
        onBarButton: () => clicked(screen),
      });
    frame.inset(barLeft);
    hosts.set(screen, frame);
    return frame;
  };

  /** The form over the site now, and how its open ends; null — none. */
  let formNow: { readonly screen: WorkboardFormScreen; readonly who: WorkboardFormFor; readonly frame: FrameHost; readonly end: (done: boolean) => void } | null = null;
  const formFrame = (frameOrigin: string, screen: WorkboardFormScreen, who: WorkboardFormFor): FrameHost =>
    oneOf(frameOrigin)?.view(screen, who) ??
    frameOf(frameOrigin, workboardFormPath(screen, who), {
      onMessage: (message) => onMessage(screen, message),
      onConnected: () => env.log('frame port', { screen }),
      onEscape: () => endForm(false),
      onNoPort: () => {
        env.log('frame no port', { screen });
        endForm(false);
      },
      onBarButton: () => undefined,
    });
  const showForm = (): void => {
    formNow?.frame.show();
    formNow?.frame.post({ t: 'show' });
  };
  const endForm = (done: boolean): void => {
    const now = formNow;
    if (now === null) return;
    formNow = null;
    now.frame.dispose();
    now.end(done);
    env.log('form closed', { screen: now.screen, done });
  };
  /** The latest open asked for: an open that is no longer the latest makes nothing (round 2, N9). */
  let formAsked = 0;
  /** The same for the launcher's screens: a double click, or a form asked meanwhile, leaves one thing over the site. */
  let openAsked = 0;
  const form = async (screen: WorkboardFormScreen, who: WorkboardFormFor): Promise<{ readonly done: boolean }> => {
    const asked = ++formAsked;
    // A launcher screen still waiting for its origin shows nothing over the form.
    openAsked += 1;
    endForm(false);
    const frameOrigin = await originOf();
    // Another open came while this one waited for the origin (a double click on the first use): that one is the window.
    if (asked !== formAsked) return { done: false };
    endForm(false);
    if (frameOrigin === null) {
      env.log('frame not opened', { screen, reason: 'origin' });
      return { done: false };
    }
    // The launcher's screens step aside while a form is up (they stay loaded; the launcher brings them back).
    for (const kept of hosts.values()) kept.hide();
    return new Promise((resolve) => {
      formNow = { screen, who, frame: formFrame(frameOrigin, screen, who), end: (done) => resolve({ done }) };
      showForm();
    });
  };

  const open = (screen: WorkboardLauncherScreen): void => {
    const asked = ++openAsked;
    // A form of the fan panel up over the site closes: the launcher's screen is what the person asked for now.
    endForm(false);
    void host(screen).then((frame) => {
      // Another open (a second click, the other row) or a form came while this one waited: that one stands.
      if (asked !== openAsked) return;
      if (frame === null) {
        env.log('frame not opened', { screen, reason: 'origin' });
        return;
      }
      // One launcher screen over the site at a time: the other one folds (it stays loaded).
      for (const [other, kept] of hosts) if (other !== screen) kept.hide();
      if (screen === 'customs') {
        frame.show();
        frame.post({ t: 'show' });
        return;
      }
      const sale = compared;
      compare = null;
      compared = null;
      highlight.clear();
      frame.show();
      watch();
      sayBar();
      frame.post({ t: 'show', ...(sale === null ? {} : { transactionId: sale.transactionId }) });
    });
  };

  /** The person's own click on a launcher's row or the bar: a board whose frame is yet to be made is read ahead of it. */
  const clicked = (screen: WorkboardLauncherScreen): void => {
    if (screen === 'report' && hosts.get(screen)?.exists() !== true) void request('report.warm', {}).catch(() => undefined);
    open(screen);
  };

  const offScheme = env.scheme.subscribe(() => {
    for (const frame of hosts.values()) frame.scheme();
    formNow?.frame.scheme();
  });

  /** Every frame made for the sign-in, and the one on its way. */
  const gone = (): void => {
    clearTimeout(warming);
    warming = undefined;
    for (const frame of hosts.values()) frame.dispose();
    hosts.clear();
    one?.dispose();
    one = null;
  };

  return {
    open: clicked,
    form,
    ready() {
      if (warming !== undefined || one !== null || lost || !env.oneFrame()) return;
      const asked = generation;
      warming = setTimeout(() => {
        warming = undefined;
        void originOf().then((frameOrigin) => {
          if (frameOrigin !== null && asked === generation) oneOf(frameOrigin);
        });
      }, WARM_MS);
    },
    rows(message) {
      one?.rows(message);
    },
    again() {
      one?.again();
    },
    find(sale) {
      void findHere(sale);
    },
    reset() {
      generation += 1;
      openAsked += 1;
      formAsked += 1;
      endForm(false);
      gone();
      origin = null;
      state = null;
      compare = null;
      compared = null;
      highlight.clear();
      sayBar();
    },
    onBar(listener) {
      barListeners.add(listener);
      return () => {
        barListeners.delete(listener);
      };
    },
    inset(left) {
      barLeft = left;
      for (const frame of hosts.values()) frame.inset(left);
    },
    dispose() {
      generation += 1;
      clearInterval(watching);
      offScheme();
      highlight.clear();
      endForm(false);
      gone();
    },
  };
}
