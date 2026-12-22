// The tab's runtime — the part of the early isolated bundle that starts one
// task after document_start (architecture.md §2, §5.4, §11): the `cg-tab`
// port, the tab's registration, presence, the keepalive of the event page
// (BG-003), and the loader of the lazy chunks.
//
// It stays light on purpose (§11: the early bundle ≤ 30 KiB): the request
// registry of the tab protocol alone is 26 KiB, so before the application is
// loaded the port checks only the two answers it needs — `tab.register` (its
// own light schema) and the acknowledgement of `tab.presence`. Everything
// else waits for the lazy chunks, and those load when ChatSpace shows a
// composer — or when a key of ours waits for them (HK-024: ⌘K and ⌘⇧M work
// on the whole of ChatSpace) — and never before either (EX-011).

import { CONTRACTS_VERSION } from '@cg/contracts';
import type { HostPort, SocketStateEvent } from '@cg/contracts/host';
import type { HostKind } from '@cg/contracts/hosts';
import type { HostAccount } from '@cg/contracts/ids';
import type { LauncherBacklog } from '@cg/host-kit/isolated/launcher';
import { TabRegisterResponseSchema } from '@cg/contracts/tab-protocol';
import { createTabRpcClient, defaultBrowser, extensionUrl, extensionVersionOf, isExtensionContextAlive, readServerTab, type BrowserApi, type TabPayloadValidator } from '@cg/platform';

import type { LazyEntryName } from '../../../lazy/entries/names';
import type * as TabProtocolChunk from '../../../lazy/entries/tab-protocol';
import type { HostDiagnostic, StartedHost, TokenRedeemer } from './adapter';
import type { TabApp, TabAppEnv } from './app';
import type { DraftStore } from './controllers';
import type { TabKeys } from './keys';
import type { TabProbe } from './probe';

/** The two chunks of the site's build the early bundle loads itself; the application loads the rest (tab/app.ts). */
export const LAZY = { protocol: 'tab-protocol', app: 'tab-app' } as const satisfies Readonly<Record<string, LazyEntryName>>;

/** The site's application chunk (`tab-app` of its build): the shared application with the site's half of the adapter. */
export interface TabAppChunk {
  startTabApp(env: TabAppEnv): Promise<TabApp>;
}

/** Presence reports are coalesced: a burst of route, focus and account events is one request. */
const PRESENCE_DELAY_MS = 200;

/**
 * «Пока ChatSpace открыт, вкладка держит фон» (§7, BG-003). Firefox unloads an event page after 30 s
 * without an event delivered to it (`extensions.background.idle.timeout`): an open port does not hold it,
 * nor do the events the background sends to the tab, nor its own fetches — a message arriving from the tab
 * does. So a registered tab repeats its presence report (the real values, nothing reset) this often.
 * A third of the timeout: a background tab's timers are clamped to 1 s and, once its timer budget is
 * spent, delayed by up to 15 s more — the next report still lands inside the 30 s.
 */
export const KEEPALIVE_MS = 10_000;
/** Chat Memory week 1: the person's input that counts as activity (a key, a click, a scroll); never its content. */
const INPUT_EVENTS = ['keydown', 'pointerdown', 'wheel'] as const;
const INPUT_LISTENER = { capture: true, passive: true } as const;

export interface TabRuntimeEnv {
  readonly win: Window;
  /** The site: the tab registers as its tab. */
  readonly kind: HostKind;
  /** A chunk of the site's own lazy build by its entry name, one retry (EX-009). */
  readonly lazy: <T>(entry: LazyEntryName) => Promise<T>;
  readonly life: AbortSignal;
  readonly abort: (reason: string) => void;
  readonly host: StartedHost;
  /** The early key dispatcher and what it reads (tab/keys.ts). */
  readonly keys: TabKeys;
  readonly lateInjection: boolean;
  readonly staleHosts: number;
  readonly probe: TabProbe | null;
  readonly setNavInsertTimeoutMs: (ms: number) => void;
  /** Hands over what the host reported so far and where the rest goes. */
  readonly takeDiagnostics: (listener: (diagnostic: HostDiagnostic) => void) => HostDiagnostic[];
  /** Tests only: the browser API of the tab's context (the real `browser` otherwise). */
  readonly api?: BrowserApi;
  /** Tests only: the keepalive period (KEEPALIVE_MS otherwise). */
  readonly keepaliveMs?: number;
}

export interface TabRuntime {
  redeem: TokenRedeemer;
  /** Loads the application now, composer or not: a key of ours waits for it (HK-024). */
  wake(): void;
}

/** `STORAGE_KEYS.newcomersDrafts`, spelled out: the contracts' settings module is schemas the early bundle must not carry (§11). */
export const NEWCOMER_DRAFTS_KEY = 'newcomers.drafts';

/** What another tab wrote is read again not more often than this, however often the tab is looked at. */
export const DRAFTS_REREAD_MIN_MS = 2_000;

/**
 * The local drafts of previews and «Новые» cards (NF-012, NEW-10) as R12's
 * controller keeps them: one key of storage.local every ChatSpace tab of the
 * browser shares. The lazy chunks have no browser API, so the port is made
 * here. Never ChatSpace's own storage; never a text in a log.
 *
 * A ChatSpace tab reads and writes this one key by its name and listens to
 * NO storage change: the browser hands a `storage.onChanged` listener every
 * change of the area with its old and new values — the sign-in record with
 * the hub token among them, and the hub's cached data — into the page's own
 * process (architecture.md §14: the token is the background's alone; a
 * content script is not where it may travel). What another tab wrote is read
 * when this tab is looked at again — it comes back on screen or takes the
 * focus — which is the first moment its person can see a draft at all.
 * `tools/gates` keeps a storage listener out of the tab's bundles.
 */
export function draftStoreOf(api: BrowserApi = defaultBrowser(), win: Pick<Window, 'addEventListener' | 'removeEventListener' | 'document'> = window): DraftStore {
  const load = async (): Promise<unknown> => (await api.storage.local.get(NEWCOMER_DRAFTS_KEY))[NEWCOMER_DRAFTS_KEY];
  return {
    load,
    save: (value) => api.storage.local.set({ [NEWCOMER_DRAFTS_KEY]: value }),
    onChanged(listener) {
      const doc = win.document;
      let readAt = Number.NEGATIVE_INFINITY;
      const reread = (): void => {
        if (doc.visibilityState !== 'visible') return;
        const now = Date.now();
        if (now - readAt < DRAFTS_REREAD_MIN_MS) return;
        readAt = now;
        // A read that failed leaves what the tab holds: its next write merges with the key anyway.
        void load().then(listener, () => undefined);
      };
      doc.addEventListener('visibilitychange', reread);
      win.addEventListener('focus', reread);
      return () => {
        doc.removeEventListener('visibilitychange', reread);
        win.removeEventListener('focus', reread);
      };
    },
  };
}

/** `outreach.saved` (core's OUTREACH_STORE_KEY), spelled out for the early bundle as the drafts' key is. */
export const OUTREACH_SAVED_KEY = 'outreach.saved';

/**
 * «Рассылки» kept on this computer (2026-11-01): one key of storage.local every tab shares; the outreach controller
 * merges what it writes with what is stored. As with the drafts, no storage listener in the page's process: a tab reads
 * the key again when its window opens and before a send.
 */
export function outreachSavedOf(api: BrowserApi = defaultBrowser()): { load(): Promise<unknown>; save(value: unknown): Promise<void> } {
  return {
    load: async () => (await api.storage.local.get(OUTREACH_SAVED_KEY))[OUTREACH_SAVED_KEY],
    save: (value) => api.storage.local.set({ [OUTREACH_SAVED_KEY]: value }),
  };
}

/** `queues.nudges` (contracts STORAGE_KEYS), spelled out for the early bundle as the drafts' key is. */
export const QUEUES_NUDGES_KEY = 'queues.nudges';

/** The strip's reminder (2026-11-02): by page, the Moscow day it was seen off. One key of storage.local, read when the dock starts. */
export function queuesNudgesOf(api: BrowserApi = defaultBrowser()): { load(): Promise<unknown>; save(value: unknown): Promise<void> } {
  return {
    load: async () => (await api.storage.local.get(QUEUES_NUDGES_KEY))[QUEUES_NUDGES_KEY],
    save: (value) => api.storage.local.set({ [QUEUES_NUDGES_KEY]: value }),
  };
}

/**
 * `report.changed` / `report.state` in their light form (the early bundle carries no schemas, §11): `{ report: null }`
 * or `{ report: { needsMe: boolean, … } }`. undefined — not that form.
 */
const reportOf = (value: unknown): { readonly needsMe: boolean } | null | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;
  const report = (value as { report?: unknown }).report;
  if (report === null) return null;
  if (typeof report !== 'object' || typeof (report as { needsMe?: unknown }).needsMe !== 'boolean') return undefined;
  return { needsMe: (report as { needsMe: boolean }).needsMe };
};

/**
 * `newcomers.backlog` / `newcomers.backlog.state` in their light form (2026-12-06, «Новые»'s number on ChatSpace's
 * launcher): `{ backlog: null }` or `{ backlog: { total, quiet, complete, pages: [{ pageLabel, total, complete }] } }`.
 * undefined — not that form.
 */
const backlogOf = (value: unknown): LauncherBacklog | null | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;
  const backlog = (value as { backlog?: unknown }).backlog;
  if (backlog === null) return null;
  if (typeof backlog !== 'object' || backlog === undefined) return undefined;
  const { total, quiet, complete, pages } = backlog as { total?: unknown; quiet?: unknown; complete?: unknown; pages?: unknown };
  if (typeof total !== 'number' || typeof quiet !== 'number' || typeof complete !== 'boolean' || !Array.isArray(pages)) return undefined;
  const rows: LauncherBacklog['pages'][number][] = [];
  for (const page of pages.slice(0, 50) as unknown[]) {
    const { pageLabel, total: count, complete: whole } = (typeof page === 'object' && page !== null ? page : {}) as { pageLabel?: unknown; total?: unknown; complete?: unknown };
    if (typeof pageLabel !== 'string' || typeof count !== 'number' || typeof whole !== 'boolean') return undefined;
    rows.push({ label: pageLabel.slice(0, 64), total: count, complete: whole });
  }
  return { total, quiet, complete, pages: rows };
};

const isAck = (value: unknown): value is { recorded: boolean } =>
  typeof value === 'object' && value !== null && Object.keys(value).length === 1 && typeof (value as { recorded?: unknown }).recorded === 'boolean';

export function startTabRuntime(env: TabRuntimeEnv): TabRuntime {
  const { win, life, host, probe } = env;
  life.throwIfAborted();
  const doc = win.document;

  // ── the port ───────────────────────────────────────────────────────────────
  let registry: TabPayloadValidator | null = null;
  const validate: TabPayloadValidator = (kind, type, payload) => {
    const site = host.background?.validate(kind, type, payload);
    if (site !== undefined && site !== null) return site;
    if (registry !== null) return registry(kind, type, payload);
    // A page command may come before the registry is loaded (the tab shows no chat yet): it is kept as it came
    // and checked against its schema once the application — and the registry with it — is in (below).
    // 2026-12-05: a background toast too (a greeting reminder to a tab off the composer): it wakes the application (below).
    // 2026-12-06: and the withdrawal of a reminder, which drops a toast still waiting for the application (below).
    if (kind === 'evt' && (type === 'tab.command' || type === 'greet.start' || type === 'report.find' || type === 'report.statement' || type === 'toast' || type === 'greet.withdraw' || type === 'previews.check')) return { ok: true, payload };
    // The pulse's board for the launcher's fifth row (hub package R): its light form is checked here, as the ack's.
    if (type === 'report.changed' && kind === 'evt') return reportOf(payload) === undefined ? { ok: false } : { ok: true, payload };
    if (type === 'report.state' && kind === 'res') return reportOf(payload) === undefined ? { ok: false } : { ok: true, payload };
    // «Новые»'s number on ChatSpace's launcher (2026-12-06): its light form, as the report's.
    if ((type === 'newcomers.backlog' && kind === 'evt') || (type === 'newcomers.backlog.state' && kind === 'res')) return backlogOf(payload) === undefined ? { ok: false } : { ok: true, payload };
    if (kind !== 'res') return { ok: false };
    if (type === 'tab.register') {
      const parsed = TabRegisterResponseSchema.safeParse(payload);
      return parsed.success ? { ok: true, payload: parsed.data } : { ok: false };
    }
    return type === 'tab.presence' && isAck(payload) ? { ok: true, payload } : { ok: false };
  };
  // A TEST build on the loopback stand may hold the port down (the probe; release has none): the client under it is the real one.
  const api = probe === null ? env.api : probe.api(env.api ?? defaultBrowser());
  const rpc = createTabRpcClient({
    validate,
    register: { host: env.kind, lateInjection: env.lateInjection, contractsVersion: CONTRACTS_VERSION },
    ...(api === undefined ? {} : { api }),
    // The site is off in this browser (its switch, or its rights taken back): nothing of ours stays on the page — the
    // dock with its buttons would only answer every click with a refusal. Turned on again, the tab reloads or says so.
    onSiteOff() {
      env.abort('site-off');
      probe?.set('runtime', 'site-off');
    },
  });
  life.addEventListener('abort', () => rpc.close());
  host.background?.connect(rpc, life);
  /** How many times the background answered `tab.register`: more than one — it started again under this tab. */
  let registrations = 0;
  rpc.onState((state, tabSessionId) => {
    if (state === 'ready') registrations += 1;
    probe?.set('rpc', { state, registered: tabSessionId !== null, registrations, tabSessionId });
    // The extension was reloaded or updated under the tab: this instance is done (UP-009).
    if (state === 'reloaded' || !isExtensionContextAlive(env.api)) probe?.set('runtime', 'reloaded');
    // A new tab session: the background knows nothing of this tab yet — its chat, its focus, its accounts.
    if (state === 'ready') {
      reportPresence(true);
      askReport();
      askBacklog();
    }
  });
  // ── the launcher's fifth row «Отчёт» (hub package R): the pulse's board, asked once a session and then said; its last
  // row «Кастомы» with it: drawn only while the person is signed in to a hub that serves the screen (`customs`) ──
  const takeReport = (payload: unknown): void => {
    const report = reportOf(payload);
    if (report === undefined || life.aborted) return;
    host.launcher?.setReport(report);
    host.launcher?.setCustoms((payload as { customs?: unknown }).customs === true);
  };
  function askReport(): void {
    if (host.launcher === undefined) return;
    void (rpc.request as (type: string, payload: unknown) => Promise<{ readonly ok: boolean; readonly payload?: unknown }>)('report.state', {}).then(
      (answer) => answer.ok && takeReport(answer.payload),
      () => undefined,
    );
  }
  const offReport = (rpc.onEvent as unknown as (type: string, listener: (payload: unknown) => void) => () => void)('report.changed', takeReport);
  life.addEventListener('abort', offReport);
  // ── «Новые»'s number on ChatSpace's launcher (2026-12-06): the shift's greeting backlog, asked once a session, then said ──
  const takeBacklog = (payload: unknown): void => {
    const backlog = backlogOf(payload);
    if (backlog === undefined || life.aborted) return;
    host.launcher?.setBacklog(backlog);
  };
  function askBacklog(): void {
    if (host.launcher === undefined || env.kind !== 'chatspace') return;
    void (rpc.request as (type: string, payload: unknown) => Promise<{ readonly ok: boolean; readonly payload?: unknown }>)('newcomers.backlog.state', {}).then(
      (answer) => answer.ok && takeBacklog(answer.payload),
      () => undefined,
    );
  }
  const offBacklog = (rpc.onEvent as unknown as (type: string, listener: (payload: unknown) => void) => () => void)('newcomers.backlog', takeBacklog);
  life.addEventListener('abort', offBacklog);

  // ── presence (sound, «AI готово», the accounts this browser saw) ───────────
  let presenceTimer: ReturnType<typeof setTimeout> | null = null;
  /** The person's last key, click or scroll in this tab; null — none since it opened (Chat Memory week 1). */
  let lastInputAt: number | null = null;
  let sentAccounts = '';
  let withAccounts = true;
  let sentLabel: string | null = null;
  let sentUsername: string | null = null;
  /**
   * 2026-11-01: ChatSpace's socket coverage of each account as the tap said it (the `coverage` event) and since when;
   * the always-on tab's report to the hub reads it (core/services/server-tab.ts).
   */
  const coverage = new Map<string, { readonly covered: boolean; readonly since: number }>();
  /** 2026-11-01: ChatSpace's socket as the tap last said it (the `socket` event); null — not said yet. */
  let socketState: SocketStateEvent | null = null;
  /** The open chat's fan as the site's memory already names it; null — no chat, no name, or the port cannot say. */
  const fanLabelOf = (port: HostPort): string | null => {
    try {
      const chat = port.current().route.chat;
      const fan = chat === null ? null : port.fan(chat);
      return fan === null ? null : ((fan.displayName ?? fan.username)?.trim().slice(0, 256) || null);
    } catch {
      return null;
    }
  };
  /** The open chat's fan's @handle as the site already knows it (without «@»); null — none. */
  const fanUsernameOf = (port: HostPort): string | null => {
    try {
      const chat = port.current().route.chat;
      const handle = chat === null ? null : port.fan(chat)?.username?.trim().replace(/^@/, '').slice(0, 64);
      return handle === undefined || handle === null || handle === '' ? null : handle;
    } catch {
      return null;
    }
  };
  function reportPresence(accountsToo = false): void {
    withAccounts ||= accountsToo;
    if (presenceTimer !== null || life.aborted) return;
    presenceTimer = setTimeout(() => {
      presenceTimer = null;
      void host.host.then((port) => {
        if (rpc.state() !== 'ready' || life.aborted) return;
        const snapshot = port.current();
        const accounts: readonly HostAccount[] = snapshot.accounts.slice(0, 200);
        const accountsText = JSON.stringify(accounts);
        const include = withAccounts || accountsText !== sentAccounts;
        withAccounts = false;
        // 1.20.0 (X47): the open chat's fan as ChatSpace already names it — for the popup and «Идут сейчас».
        sentLabel = fanLabelOf(port);
        sentUsername = sentLabel === null ? null : fanUsernameOf(port);
        void rpc
          .request('tab.presence', {
            chat: snapshot.route.chat,
            ...(snapshot.route.conversationRef === undefined ? {} : { conversationRef: snapshot.route.conversationRef }),
            routeEpoch: snapshot.route.epoch,
            // The account the route is on, chat open or not: of the loaded accounts, the one the person works under.
            routeAccount: snapshot.route.account,
            visible: doc.visibilityState === 'visible',
            focused: doc.hasFocus(),
            fanLabel: sentLabel,
            fanUsername: sentUsername,
            lastInputAt,
            routeName: snapshot.route.name,
            coverage: [...coverage].slice(0, 50).map(([hostAccountId, state]) => ({ hostAccountId, ...state })),
            socket: socketState,
            ...(include ? { accounts: [...accounts] } : {}),
          })
          .then((answer) => {
            if (answer.ok && include) sentAccounts = accountsText;
          });
      });
    }, PRESENCE_DELAY_MS);
  }
  /**
   * The port was lost and the quick attempts failed (RB-010), yet the extension is the same instance: the
   * background is asked again — on every beat of the keepalive, and at once when the person comes back to the
   * tab. The client stays `lost` until it answers, so nothing flickers; an extension that was really reloaded
   * or updated answers nothing ever, and the client says `reloaded` instead (UP-009).
   */
  const reconnectIfLost = (): void => {
    if (rpc.state() === 'lost') rpc.reconnect();
  };
  const onVisibility = (): void => {
    reconnectIfLost();
    reportPresence();
  };
  doc.addEventListener('visibilitychange', onVisibility);
  win.addEventListener('focus', onVisibility);
  win.addEventListener('blur', onVisibility);
  // Chat Memory week 1: the person's last key, click or scroll in this tab — when, never what. Passive and in the
  // capture phase: the page sees every event as before. It travels with the next presence report (the keepalive).
  const onInput = (): void => {
    lastInputAt = Date.now();
  };
  for (const type of INPUT_EVENTS) win.addEventListener(type, onInput, INPUT_LISTENER);
  // BG-003: the keepalive. Only a registered tab beats; a lost port reconnects by itself (rpc-tab.ts) — at once, and
  // then on every beat for as long as it stays lost.
  const keepalive = setInterval(() => {
    if (rpc.state() === 'ready') reportPresence();
    else reconnectIfLost();
  }, env.keepaliveMs ?? KEEPALIVE_MS);
  life.addEventListener('abort', () => {
    doc.removeEventListener('visibilitychange', onVisibility);
    win.removeEventListener('focus', onVisibility);
    win.removeEventListener('blur', onVisibility);
    for (const type of INPUT_EVENTS) win.removeEventListener(type, onInput, INPUT_LISTENER);
    clearInterval(keepalive);
    if (presenceTimer !== null) clearTimeout(presenceTimer);
  });
  void host.host.then((port) => {
    if (life.aborted) return;
    const off = port.subscribe((event) => {
      if (event.type === 'socket') {
        socketState = event.socket;
        reportPresence();
      } else if (event.type === 'coverage') {
        const covered = event.coverage.state === 'ok';
        if (coverage.get(event.coverage.hostAccountId)?.covered === covered) return;
        coverage.set(event.coverage.hostAccountId, { covered, since: Date.now() });
        reportPresence();
      } else if (event.type === 'route' || event.type === 'accounts') reportPresence();
      // ChatSpace learned the open chat's fan after the route: its name goes too (once it changes).
      else if (event.type === 'chatCache' && (fanLabelOf(port) !== sentLabel || (sentLabel !== null && fanUsernameOf(port) !== sentUsername))) reportPresence();
    });
    life.addEventListener('abort', off);
    reportPresence(true);
  });

  // ── the application: lazy, on the first composer ───────────────────────────
  let app: Promise<TabApp> | null = null;
  /** The application is in: its shell hears the background's toasts itself. */
  let appIn = false;
  const ensureApp = (): Promise<TabApp> =>
    (app ??= (async () => {
      life.throwIfAborted();
      const loadStarted = performance.now();
      const [protocol, chunk, port] = await Promise.all([env.lazy<typeof TabProtocolChunk>(LAZY.protocol), env.lazy<TabAppChunk>(LAZY.app), host.host]);
      life.throwIfAborted();
      registry = protocol.parseTabPayload;
      const started = await chunk.startTabApp({
        win,
        life,
        rpc,
        host: port,
        mounts: host.mounts,
        theme: host.theme,
        keys: env.keys,
        lazy: env.lazy,
        drafts: draftStoreOf(env.api, win),
        outreachSaved: outreachSavedOf(env.api),
        queuesNudges: queuesNudgesOf(env.api),
        ownOrigin: extensionUrl('').replace(/\/$/, ''),
        extensionVersion: extensionVersionOf(env.api),
        contractsVersion: CONTRACTS_VERSION,
        lateInjection: env.lateInjection,
        staleHosts: env.staleHosts,
        setNavInsertTimeoutMs: env.setNavInsertTimeoutMs,
        takeDiagnostics: env.takeDiagnostics,
        probe,
      });
      // Retirement can win between the application's resolution and this continuation.
      if (life.aborted) {
        started.dispose();
        life.throwIfAborted();
      }
      probe?.set('app', { loadMs: performance.now() - loadStarted });
      appIn = true;
      return started;
    })());
  const wake = (): void => {
    if (life.aborted) return;
    ensureApp().catch((error: unknown) => {
      // Nothing reloads by itself (UP-016): the next composer or the next key of ours asks again.
      app = null;
      if (!life.aborted) probe?.set('appError', String(error));
    });
  };
  // A click on the popup or the options page that acts here (`tab.command`, §9.9): the application is loaded for
  // it, composer or not — Spenders, «Новые» and the cheatsheet open on the whole of ChatSpace.
  const offCommand = rpc.onEvent('tab.command', (raw) => {
    if (life.aborted) return;
    ensureApp().then(
      (ready) => {
        if (life.aborted) return;
        const checked = registry?.('evt', 'tab.command', raw) ?? { ok: false as const };
        if (checked.ok) ready.command((checked.payload as typeof raw).command);
      },
      (error: unknown) => {
        app = null;
        if (!life.aborted) probe?.set('appError', String(error));
      },
    );
  });
  life.addEventListener('abort', offCommand);
  // «Проверить превью» of the settings: the application answers it, loaded for it if need be, as for a page command.
  const offPreviews = rpc.onEvent('previews.check', (raw) => {
    if (life.aborted) return;
    ensureApp().then(
      (ready) => {
        const checked = registry?.('evt', 'previews.check', raw) ?? { ok: false as const };
        if (checked.ok && !life.aborted) ready.checkPreviews(checked.payload as typeof raw);
      },
      () => {
        app = null;
      },
    );
  });
  life.addEventListener('abort', offPreviews);
  // 2026-10-25: a greeting reminder's «Hi» pressed in a tab of another model, handed to this tab by the background.
  const startGreet = (raw: unknown): void => {
    if (life.aborted) return;
    ensureApp().then(
      (ready) => {
        if (life.aborted) return;
        const checked = registry?.('evt', 'greet.start', raw) ?? { ok: false as const };
        if (!checked.ok) return;
        ready.greet(checked.payload as Parameters<TabApp['greet']>[0]);
      },
      (error: unknown) => {
        app = null;
        if (!life.aborted) probe?.set('appError', String(error));
      },
    );
  };
  const offGreet = rpc.onEvent('greet.start', startGreet);
  life.addEventListener('abort', offGreet);
  // 2026-12-05: a background toast to a tab whose application is not in yet — a greeting reminder in a tab off the
  // composer (Fansly's feed or notifications, ChatSpace's overview): the reminder counts as shown there, so the
  // application comes for it and shows it once it is in, never dropped. 2026-12-06: unless the reminder was withdrawn
  // meanwhile (`greet.withdraw`: Hi'd, closed or greeted in another tab) — a handed-over Hi (`greet.start`) never is.
  /** Toasts heard before the application, counted; a withdrawal keeps the count it came at, by `pageId:fanRef`. */
  let early = 0;
  const withdrawn = new Map<string, number>();
  const greetKeyOf = (value: unknown): string | null => {
    if (typeof value !== 'object' || value === null) return null;
    const { pageId, fanRef } = value as { pageId?: unknown; fanRef?: unknown };
    return typeof pageId === 'number' && typeof fanRef === 'string' ? `${String(pageId)}:${fanRef}` : null;
  };
  const offWithdraw = rpc.onEvent('greet.withdraw', (raw) => {
    if (life.aborted || appIn) return;
    const key = greetKeyOf(raw);
    if (key !== null) withdrawn.set(key, early);
  });
  life.addEventListener('abort', offWithdraw);
  const offToast = rpc.onEvent('toast', (raw) => {
    if (life.aborted || appIn) return;
    const heard = (early += 1);
    ensureApp().then(
      (ready) => {
        if (life.aborted) return;
        const checked = registry?.('evt', 'toast', raw) ?? { ok: false as const };
        if (!checked.ok) return;
        const payload = checked.payload as Parameters<TabApp['toast']>[0];
        const key = payload.toast.greet === undefined ? null : greetKeyOf(payload.toast.greet);
        // Withdrawn after it came: the fan's reminder is over in this tab before it was ever drawn.
        if (key !== null && (withdrawn.get(key) ?? 0) >= heard) return;
        ready.toast(payload);
      },
      (error: unknown) => {
        app = null;
        if (!life.aborted) probe?.set('appError', String(error));
      },
    );
  });
  life.addEventListener('abort', offToast);
  // 2026-11-15 (hub package R): «show on the site» of a tab of another page, handed to this tab by the background.
  const offFind = (rpc.onEvent as unknown as (type: string, listener: (payload: unknown) => void) => () => void)('report.find', (raw) => {
    if (life.aborted) return;
    ensureApp().then(
      (ready) => {
        if (life.aborted) return;
        const checked = registry?.('evt', 'report.find', raw) ?? { ok: false as const };
        if (checked.ok) ready.reportFind(checked.payload as Parameters<TabApp['reportFind']>[0]);
      },
      (error: unknown) => {
        app = null;
        if (!life.aborted) probe?.set('appError', String(error));
      },
    );
  });
  life.addEventListener('abort', offFind);
  // The stand's own hand-over of a Hi (test builds on the stand only, probe.ts GREET_START_ATTRIBUTE).
  const offStandGreet = probe?.onGreetStart(startGreet) ?? (() => undefined);
  life.addEventListener('abort', offStandGreet);
  // The dock's place — or a place of the site's own where no composer is (R20 P13b): the application comes for it.
  const onMounts = (): void => {
    if (host.mounts.points().dock.kind !== 'none' || host.wantsApp?.current() === true) wake();
  };
  const offMounts = host.mounts.onChange(onMounts);
  life.addEventListener('abort', offMounts);
  // The host's own signal goes with the host (its route watcher is disposed with the port); `wake` checks `life`.
  host.wantsApp?.onChange(onMounts);
  onMounts();
  // The agency's always-on ChatSpace tab (its Firefox policy's `serverTab`; hub apps/chatspace-browser) sits on
  // ChatSpace's Accounts Overview, where no composer ever comes: its application — the OnlyFans feed's forwarding and the
  // page's poll with it — starts at once. A chatter's Firefox has no policy for us: nothing changes there.
  if (env.kind === 'chatspace') void readServerTab(api ?? defaultBrowser()).then((server) => server && wake());

  return {
    // A token is spent by the application that issued it; without it nothing is written.
    redeem: (request) => (app === null || life.aborted ? Promise.resolve(false) : app.then((ready) => life.aborted ? false : ready.redeem(request)).catch(() => false)),
    wake,
  };
}
