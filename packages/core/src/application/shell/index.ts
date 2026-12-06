// core/application/shell — what belongs to the tab as a whole and to no
// surface of its own (architecture.md §9.5, §10.2 «тосты»): the `toasts`
// view with the background's toasts — «AI готово · {фан}», a generation of
// another chat that failed, the dossier save of a Recap — and the actions
// that act on the tab itself: «Перезагрузить вкладку» (CG-RUNTIME-RELOADED),
// «Перезагрузить панель» (CG-UI-FAILED), «Настройки» — and the ones that
// lead out of the tab into our own pages or to the clipboard: «Выгрузить
// диагностику» of a failed surface (ER-020; the file is saved by the settings
// page, a content script has nowhere to save it from), «Промпт» of a result's
// debug block (DB-007), «Скопировать код» of an error card (ER-006).
//
// The greeting reminder's toast (2026-10-24) «Ждёт приветствия · {фан}» stays
// until it is closed: its «Hi» opens the fan's chat, starts the dock's Hi
// there and puts the greeting into its field (2026-10-26; `GreetNewcomer`,
// answered by the boards), and the click closes it. The fan's next reminder
// (three, ten and fifteen minutes on, 2026-10-29) takes its place; the last
// one is red. 2026-10-29 (the owner chose «Hi прямо в напоминании»): with
// the boards' `greetHere` its «Hi» writes the greeting into the toast itself
// — «Пишу приветствие…», then the text with «Отправить» (the list's own send
// of a greeting, by that click), «Ещё вариант» and «Открыть чат» (the fan's
// chat with the text in its field, which closes the toast) — and the person
// stays in their chat; «Отправлено» closes it a moment later.
//
// 2026-11-04 (the owner: «закроем окно, он же должен продолжиться и прислать alert, что скан закончился»): the check of
// Fansly's «Новые» a closed window left running says so once, «Проверяю новых фоловеров в фоне» (it goes like any
// toast), and then how it ended — «Новые фоловеры проверены · К обработке 13 из 75», or that it stopped —, which stays
// until its × or its «Открыть» (the window on the same pass), or until the window opens some other way.
//
// 2026-10-31 (a chatter: «иногда hi в уведомлении переключает на вторую вкладку
// … есть какой то индикатор что это произойдет? … я теряюсь»): a reminder about
// a fan of another page (Fansly shows it in every tab on screen) wears that
// page's hub label on an ear on top, and its «Hi» says where it goes — «Hi в
// model-two-fansly-2», «Переключу на вкладку model-two-fansly-2». The tab that click brings forward
// shows the same card in the same corner (`arrive`): «Вы во вкладке model-two-fansly-2»,
// how its Hi goes there — «Пишу приветствие…», «Hi в поле: проверьте и
// отправьте», «Отправлено» — and «Назад в model-two-fansly», which brings the tab the
// click came from forward again. It goes with «Назад», ×, a while after the
// fan got a message from this chat, or once the person opens another chat.
//
// 2026-12-06 (the owner: «Hi» in one tab, the toast still hung in another;
// «Назад» on every site): a reminder Hi'd, closed or found greeted in another
// tab goes from this one too (`greet.withdraw`) — but never the card of a
// handed-over «Hi» nor a greeting «Hi» writes into this tab's own toast: they
// follow this tab's own work. Closing a reminder here tells the other tabs
// (`greetDismiss`). A ChatSpace «Hi» that moved this very tab to another
// account of its page brings the same card — «Вы в аккаунте model-one-vip» —
// and its «Назад в model-one» takes the tab back to that account and the chat
// it was in. The card goes only once «Назад» got there; otherwise it stays.
//
// 2026-12-06 (the owner: the shift's greeting backlog): at a shift's start or after a break the background sends one
// summary — «Ждут приветствия за 24 ч: 12», «Без исходящих: 3. model-one-vip: 7 · model-one: 5» — with «Открыть Новые
// (model-one)» for each page with fans waiting; a click on the launcher's or the chip's number with nobody waiting on
// this tab's page shows the same summary here (`summary`). It stays until it is closed or one of its buttons is pressed.
//
// A toast the UI or a controller raises by itself (a key's reason, a render
// failure) goes through ToastPort and is the overlay host's own queue; the
// two queues are drawn together by the toasts surface. The rules are the
// same for both (ER-009…ER-015): 4.5 s, errors 6.5 s, the same code and scope
// replace each other, three on screen, a toast under the pointer or the
// focus keeps its time.
//
// Ports only: no browser.*, no DOM, no timers of its own.

import { type CgCode, type SettingsRoute } from '@cg/contracts/errors';
import { CG_REGISTRY } from '@cg/contracts/errors/registry';
import { type ChatRef, type GreetFrom } from '@cg/contracts/ids';
import { type BackgroundToast, type NewcomersBacklog, type TabEventPayload } from '@cg/contracts/tab-messages';
import { type ActionButtonVM, type ActionReceipt, type GreetArrivedState, type GreetCardVM, type I18n, type Msg, type MountSurfaceKind, type ToastVM, type ToastsVM, type UiAction, type UiActionType, type ViewSelector } from '@cg/contracts/vm';

import { formatAiMoney } from '../../domain/ai-limit';
import { backlogBadge } from '../../domain/newcomers/backlog';
import { TOAST_TIMING, errorView, settingsRouteOf, toastKey, toastLifetimeMs, viewOfCode } from '../../domain/errors';
import { translatorOf } from '../../domain/i18n/live';
import { greetToastScope } from '../../domain/newcomers/greet-scope';
import { fanHandle } from '../boards/handles';
import { type GreetHereState } from '../newcomers/controller';

/** «Hi» of a greeting reminder about this fan of this page — the toast's own, or one another tab handed over (2026-10-25). */
export function greetNewcomer(pageId: number, fanRef: string): Extract<UiAction, { type: 'GreetNewcomer' }> {
  return { type: 'GreetNewcomer', targetHandle: fanHandle('newcomers', pageId, fanRef) };
}

export interface ShellClock {
  now(): number;
  setTimer(ms: number, fn: () => void): unknown;
  clearTimer(handle: unknown): void;
}

/** What the tab itself can do for an action of the shell. */
export interface ShellTab {
  /** Reloads the tab's document. */
  reload(): void;
  /** Mounts a surface again after its render failed; false — it is not on screen. */
  reloadSurface(surface: MountSurfaceKind): boolean;
  /** Opens the settings page at a section; false — it could not be opened. Absent — this tab cannot open our pages. */
  openSettings?(route: SettingsRoute): Promise<boolean>;
  /** Opens the prompt page for the opaque token of a snapshot (DB-006, DB-007); false — debug is off or it could not be opened. */
  openPrompt?(token: string): Promise<boolean>;
  /** Writes a short text of ours to the clipboard, inside the click; false — the browser refused. */
  copyText?(text: string): Promise<boolean>;
  /** 2026-10-21 «Скачать лог»: the log files of the last 24 hours, saved by the tab; false — they were not. Absent — this tab cannot. */
  downloadLog?(): Promise<boolean>;
  /**
   * 2026-10-31: «Назад в model-two-fansly» — the tab a handed-over «Hi» came from, to the front; 2026-12-06: this very tab
   * (`from` is its own), back to that account and its chat. false — it could not. Absent — none.
   */
  greetBack?(from: GreetFrom): Promise<boolean>;
  /** 2026-12-06: a reminder of the fan was closed here (`dismissed`) or found greeted (`greeted`): the other tabs hear it. */
  greetDismiss?(greet: { readonly pageId: number; readonly fanRef: string }, reason: 'dismissed' | 'greeted'): void;
}

/**
 * 2026-10-31: how the dock's «Hi» a reminder started goes in this tab (the old way into the fan's chat): `writing` — it
 * writes; `inserted` — the greeting is in the field; `greeted` — somebody greeted the fan, nothing was put in; `idle` —
 * it stopped, or it is the person's now. `name` — the fan's name as the list or the dock knows it.
 */
export interface GreetRun {
  readonly s: 'writing' | 'inserted' | 'greeted' | 'idle';
  readonly name: string | null;
}

/** 2026-10-31: a reminder's «Hi» pressed in a tab of another page and handed here (`greet.start` with `from`). */
export interface GreetArrival {
  readonly pageId: number;
  readonly fanRef: string;
  /** The hub's label of this tab's page. */
  readonly pageLabel: string;
  readonly from: GreetFrom;
  /** The fan as the reminder pressed in that tab showed them; absent — not known there (this tab's own pressed toast, if any). */
  readonly fan?: { readonly label: string | null; readonly username: string | null; readonly avatarUrl: string | null; readonly since: string | null };
  /** 2026-12-06: the «Hi» moved THIS tab to another account of its ChatSpace: «Вы в аккаунте …». */
  readonly sameTab?: boolean;
}

export interface ShellPorts {
  /** The tab ↔ background client: only its `toast` event is read. */
  readonly rpc: { onEvent(type: 'toast', listener: (payload: TabEventPayload<'toast'>) => void): () => void };
  readonly i18n: I18n;
  readonly clock: ShellClock;
  /** The id of a toast the tab makes itself (2026-10-31: the card of a handed-over «Hi» with no reminder of its own here). */
  readonly uuid?: () => string;
  readonly tab: ShellTab;
  /**
   * A chat as the navigation controller names it (`Navigate` → `kind: 'chat'`), with the toast's conversation when it is
   * not the fan (1.15.0, on Fansly); absent — toasts carry no «Открыть чат».
   */
  readonly chatHandle?: (chat: ChatRef, conversationRef?: string) => string;
  /**
   * 2026-10-29: the reminder's greeting the boards wrote for its toast, by the fan's handle (`fanHandle('newcomers', …)`);
   * absent — the toast's «Hi» opens the fan's chat, as before.
   */
  readonly greetHere?: {
    state(handle: string): GreetHereState | null;
    subscribe(listener: () => void): () => void;
  };
  /**
   * 2026-10-31: what the card of a handed-over «Hi» follows — the dock's Hi of the fan (by the fan's handle), the fan of
   * the chat on screen, and a message the page sent (`sentTo`, the fan; null — another change). Absent — no such card.
   */
  readonly arrival?: {
    run(handle: string): GreetRun | null;
    /** The chat on screen; null — none. */
    chatOnScreen(): ChatRef | null;
    /**
     * 2026-12-05: the chat is the page's fan — the fan under that page's own account. One fan of OnlyFans has one id on
     * every page of a creator, and one ChatSpace tab shows them all: the id alone is not the page's fan.
     */
    isPageFan(chat: ChatRef, pageId: number, fanRef: string): boolean;
    /** `sentTo` — the chat the page sent a message to; null — another change. */
    subscribe(listener: (sentTo: ChatRef | null) => void): () => void;
  };
  /**
   * 2026-11-04: our open windows — the toasts of a check of «Новые» go once its window is open (their «Открыть», the chip,
   * a key), and none comes while it is. Absent — they stay until closed.
   */
  readonly overlays?: { isOpen(overlay: 'newcomers'): boolean; subscribe(listener: () => void): () => void };
  /** 2026-12-06: a fan's reminder Hi'd, closed or greeted in another tab (`greet.withdraw`). Absent — none is heard. */
  readonly withdrawals?: { subscribe(listener: (greet: { readonly pageId: number; readonly fanRef: string }) => void): () => void };
}

export interface ShellController {
  readonly kinds: readonly ['toasts'];
  getSnapshot(selector: ViewSelector): ToastsVM;
  subscribe(selector: ViewSelector, listener: (view: ToastsVM) => void): () => void;
  dispatch(action: UiAction): Promise<ActionReceipt> | null;
  /** 2026-10-31: a reminder's «Hi» from a tab of another page goes on here: its card says so (before the Hi is dispatched). */
  arrive(arrival: GreetArrival): void;
  /** 2026-12-06: the card of a handed-over «Hi» of this fan is up here (it says how the Hi goes, nothing else need). */
  arrived(pageId: number, fanRef: string): boolean;
  /** 2026-12-06: the summary of the shift's greeting backlog, shown by this tab itself (the launcher's or the chip's click). */
  summary(backlog: NewcomersBacklog): void;
  /** Toasts on screen now (diagnostics, tests). */
  count(): number;
  dispose(): void;
}

interface Entry {
  readonly toast: BackgroundToast;
  /** Epoch ms; null while held. */
  expiresAt: number | null;
  /** Lifetime left when the hold began. */
  left: number;
  timer: unknown;
  /** A hold stopped its timer: letting go arms it again. A toast that stays until closed has no timer to hold. */
  held?: boolean;
  /** 2026-10-31: the card of a handed-over «Hi»; `seen` — the fan's chat was on screen, `sent` — the fan got a message from it. */
  arrived?: { readonly page: string; readonly from: GreetFrom; readonly sameTab: boolean; seen: boolean; sent: boolean };
}

/** A held toast that is let go lives at least this long: the pointer only passed over it. */
const HELD_MIN_LEFT_MS = 1000;
/** «Отправлено» in a reminder's toast stays this long, then the toast goes (2026-10-29). */
export const GREET_SENT_SHOWN_MS = 4000;
/** «Его уже поприветствовали» stays a little longer: there is something to read. */
export const GREET_GREETED_SHOWN_MS = 8000;
/** The card of a handed-over «Hi» keeps «Назад в model-two-fansly» this long after the fan got a message from this chat (2026-10-31). */
export const GREET_ARRIVED_SENT_SHOWN_MS = 15_000;

/** Reminders whose «Hi» was pressed here, remembered for the card that click may bring into this very tab (2026-12-06). */
const PRESSED_KEPT = 8;

/** «Открыть» of the toast of a check of «Новые» (2026-11-04): the window, on the same pass. */
const OPEN_NEWCOMERS: UiAction = { type: 'Navigate', to: { kind: 'surface', surface: 'newcomers', open: true } };

/** The summary of the shift's greeting backlog (2026-12-06): a newer one takes the place of the one on screen. */
export const BACKLOG_SUMMARY_SCOPE = 'newcomers.backlog.summary';
/** Its «Открыть Новые (page)» buttons at most: the pages with the most fans waiting. */
const BACKLOG_SUMMARY_BUTTONS = 3;

/** The registry's title of a shared code; a site's own code has none here. */
const titleOf = (code: string | null): Msg | null => (code !== null && Object.hasOwn(CG_REGISTRY, code) ? { key: CG_REGISTRY[code as keyof typeof CG_REGISTRY].title } : null);

const done = (type: UiActionType, outcome: Extract<ActionReceipt, { ok: true }>['outcome'] = 'done'): ActionReceipt => ({ ok: true, type, outcome });

export function createShellController(ports: ShellPorts): ShellController {
  const { clock, i18n, tab } = ports;
  let entries: Entry[] = [];
  /** The reminders whose «Hi» was pressed here, by the fan's handle, oldest first: the fan as they showed them. */
  const pressed = new Map<string, BackgroundToast>();
  let cached: ToastsVM | null = null;
  const listeners = new Set<(view: ToastsVM) => void>();

  const refused = (type: UiActionType, code: CgCode): ActionReceipt => ({ ok: false, type, code, error: viewOfCode(code, translatorOf(i18n)) });

  const button = (label: ActionButtonVM['label']['key'], action: UiAction): ActionButtonVM => ({ label: { key: label }, action, enabled: true, reason: null, hotkey: null });

  /** The greeting «Hi» wrote, as the toast shows it: the text, and why it did not go. */
  function cardOf(here: GreetHereState): GreetCardVM {
    const why = here.warn ?? titleOf(here.code);
    return { s: here.s, text: here.text, why: why === null ? null : i18n.t(why.key, why.params) };
  }

  /**
   * The buttons of a written greeting: «Отправить» (or «Отправить всё равно» over a warning), off while it cannot go by
   * a plain click; «Ещё вариант»; «Открыть чат» — the fan's chat with the text in its field, else the old «Hi».
   */
  function cardActions(target: Extract<UiAction, { type: 'GreetNewcomer' }>, here: GreetHereState): ActionButtonVM[] {
    const again = button('toast.greetAgain', { ...target, here: true, again: true });
    const open = button(here.s === 'uncertain' ? 'send.openToVerify' : 'common.openChat', here.open ?? target);
    const send: ActionButtonVM = { ...button(here.warn === undefined || here.warn === null ? 'send.button' : 'send.anyway', here.send ?? { type: 'SendNewcomerGreeting', targetHandle: target.targetHandle, textOnly: true }), enabled: here.send !== null };
    switch (here.s) {
      case 'ready':
        return [send, again, open];
      case 'failed':
        return here.send === null ? [again, open] : [send, again, open];
      case 'uncertain':
        return here.open === null ? [] : [open];
      case 'writing':
      case 'sending':
      case 'sent':
      case 'greeted':
        return [];
    }
  }

  /** The card of a handed-over «Hi»: where the person is, how the Hi goes here, «Назад в {from}». */
  function arrivedView(entry: Entry, greet: NonNullable<BackgroundToast['greet']>, arrived: NonNullable<Entry['arrived']>): ToastVM {
    const { toast } = entry;
    const run = ports.arrival?.run(fanHandle('newcomers', greet.pageId, greet.fanRef)) ?? null;
    const s: GreetArrivedState | null = arrived.sent ? 'sent' : run === null || run.s === 'idle' ? null : run.s;
    const back: ActionButtonVM = { label: { key: 'toast.greetBack', params: { page: arrived.from.pageLabel } }, action: { type: 'GreetBack', toastId: toast.toastId }, enabled: true, reason: null, hotkey: null };
    return {
      id: toast.toastId,
      kind: toast.kind,
      code: null,
      title: i18n.t(arrived.sameTab ? 'toast.greetArrivedAccount' : 'toast.greetArrived', { page: arrived.page }),
      body: null,
      actions: tab.greetBack === undefined ? [] : [back],
      copyCode: false,
      expiresAt: entry.expiresAt,
      greet: {
        name: toast.fanLabel ?? run?.name ?? i18n.t('newcomers.col.fan'),
        handle: greet.username ?? null,
        avatarUrl: greet.avatarUrl ?? null,
        since: greet.since ?? null,
        arrived: { page: arrived.page, from: arrived.from.pageLabel, s },
      },
    };
  }

  /** 2026-11-04: the check of «Новые» left running by a closed window — it goes on, it is done, it stopped. */
  function newcomersView(entry: Entry, check: NonNullable<BackgroundToast['newcomers']>): ToastVM {
    const { toast } = entry;
    const counts = { total: check.total, checked: check.checked, todo: check.todo };
    const open = button('toast.newcomersOpen', OPEN_NEWCOMERS);
    let title: string;
    let body: string;
    if (check.state === 'running') {
      title = i18n.t('toast.newcomersRunning.title');
      body = check.listed ? i18n.t('toast.newcomersRunning.body', counts) : i18n.t('toast.newcomersRunning.bodyList');
    } else if (check.state === 'done' && (check.failed > 0 || check.partial)) {
      // A fan whose check failed, or a list Fansly gave only in part: never «проверены».
      title = i18n.t('toast.newcomersPartial.title');
      body = check.failed > 0 ? i18n.t('toast.newcomersPartial.body', counts) : i18n.t('toast.newcomersPartial.bodyList', counts);
    } else if (check.state === 'done') {
      title = i18n.t('toast.newcomersDone.title');
      body = check.total === 0 ? i18n.t('toast.newcomersDone.bodyEmpty') : check.todo === 0 ? i18n.t('toast.newcomersDone.bodyNone', counts) : i18n.t('toast.newcomersDone.body', counts);
    } else {
      title = i18n.t('toast.newcomersStopped.title');
      body = check.listed ? i18n.t('toast.newcomersStopped.body', counts) : i18n.t('toast.newcomersStopped.bodyList');
    }
    return { id: toast.toastId, kind: toast.kind, code: null, title, body, actions: [open], copyCode: false, expiresAt: entry.expiresAt };
  }

  /** 2026-12-06: «Ждут приветствия за 24 ч: 12», «Без исходящих: 3. model-one-vip: 7 · model-one: 5», «Открыть Новые (model-one)». */
  function backlogView(entry: Entry, backlog: NewcomersBacklog): ToastVM {
    const { toast } = entry;
    const waiting = backlog.pages.filter((page) => page.total > 0);
    const pages = waiting.map((page) => `${page.pageLabel}: ${backlogBadge(page.total, page.complete) ?? '0'}`).join(' · ');
    const actions = waiting.slice(0, BACKLOG_SUMMARY_BUTTONS).map((page) => ({ ...button('toast.backlogOpen', { type: 'OpenNewcomersBacklog', pageId: page.pageId }), label: { key: 'toast.backlogOpen' as const, params: { page: page.pageLabel } } }));
    return {
      id: toast.toastId,
      kind: toast.kind,
      code: null,
      title: i18n.t('toast.backlogTitle', { count: backlogBadge(backlog.total, backlog.complete) ?? '0' }),
      body: i18n.t('toast.backlogBody', { quiet: backlog.quiet, pages }).trim(),
      actions,
      copyCode: false,
      expiresAt: entry.expiresAt,
    };
  }

  function viewOf(entry: Entry): ToastVM {
    const { toast } = entry;
    const error = toast.error === undefined ? null : errorView(toast.error, translatorOf(i18n));
    const code = toast.code ?? toast.error?.code ?? null;
    const fan = toast.fanLabel;
    const actions: ActionButtonVM[] = [];
    if (toast.greet !== undefined && entry.arrived !== undefined) return arrivedView(entry, toast.greet, entry.arrived);
    if (toast.greet !== undefined) {
      const target = greetNewcomer(toast.greet.pageId, toast.greet.fanRef);
      const name = fan ?? i18n.t('newcomers.col.fan');
      // 2026-10-31: a fan of another page (the toast in a tab of another page): its Hi brings that page's tab forward.
      const away = toast.greet.pageLabel ?? null;
      const here = away === null ? (ports.greetHere?.state(target.targetHandle) ?? null) : null;
      // 1.61.0 (the owner: «с авой»): the fan as a card — picture, name, «@handle · 11 мин назад»; «Позже» closes it.
      // 2026-10-29: the last of the three reminders is red; what «Hi» wrote stands in it.
      const greet = {
        name,
        handle: toast.greet.username ?? null,
        avatarUrl: toast.greet.avatarUrl ?? null,
        since: toast.greet.since ?? null,
        ...(away === null ? {} : { away }),
        // 2026-12-05: another account of this very tab (ChatSpace): its Hi moves this tab there, no tab comes forward.
        ...(away !== null && toast.greet.sameTab === true ? { sameTab: true } : {}),
        ...(toast.greet.urgent === true ? { urgent: true } : {}),
        ...(here === null ? {} : { card: cardOf(here) }),
      };
      const later = button('toast.later', { type: 'DismissToast', toastId: toast.toastId });
      const hi: ActionButtonVM =
        away !== null ? { ...button('toast.greetHiAt', target), label: { key: 'toast.greetHiAt', params: { page: away } } } : button('dock.action.hi', ports.greetHere === undefined ? target : { ...target, here: true });
      return { id: toast.toastId, kind: toast.kind, code: null, title: i18n.t('toast.greetDue', { fan: name }), body: null, actions: here === null ? [hi, later] : cardActions(target, here), copyCode: false, expiresAt: entry.expiresAt, greet };
    }
    if (toast.newcomers !== undefined) return newcomersView(entry, toast.newcomers);
    if (toast.backlog !== undefined) return backlogView(entry, toast.backlog);
    // `ai-limit-v1`: «почти закончился» / «свой лимит кончился, дальше котёл» / «кончился» with the money; it stays until closed.
    if (toast.aiLimit !== undefined) {
      const poolLeft = toast.aiLimit.poolRemainingMicroUsd ?? 0;
      const money = { spent: formatAiMoney(toast.aiLimit.todayMicroUsd), limit: formatAiMoney(toast.aiLimit.dailyLimitMicroUsd), pool: formatAiMoney(poolLeft) };
      const level = toast.aiLimit.level;
      return {
        id: toast.toastId,
        kind: toast.kind,
        code: null,
        title: i18n.t(level === 'out' ? 'toast.aiLimitOut.title' : level === 'pool' ? 'toast.aiLimitPool.title' : 'toast.aiLimitLow.title'),
        body: i18n.t(level === 'out' ? 'toast.aiLimitOut.body' : level === 'pool' ? 'toast.aiLimitPool.body' : poolLeft > 0 ? 'toast.aiLimitLow.bodyPool' : 'toast.aiLimitLow.body', money),
        actions: [button('common.close', { type: 'DismissToast', toastId: toast.toastId })],
        copyCode: false,
        expiresAt: entry.expiresAt,
      };
    }
    // §9.5: a background toast leads to its chat — by the person's click only.
    if (toast.chat !== undefined && ports.chatHandle !== undefined) actions.push(button('common.openChat', { type: 'Navigate', to: { kind: 'chat', targetHandle: ports.chatHandle(toast.chat, toast.conversationRef) } }));
    const route = code === null ? null : settingsRouteOf(code);
    if (route !== null && tab.openSettings !== undefined) actions.push(button('common.settings', { type: 'OpenSettings', route }));
    let title: string;
    let body: string | null = null;
    if (error !== null) {
      title = fan === null ? error.title : `${error.title} · ${fan}`;
      body = error.body;
    } else if (toast.feature !== undefined) title = i18n.t('toast.aiReady', { fan: fan ?? i18n.t(toast.feature === 'recap-short' ? 'dock.action.recap' : `dock.action.${toast.feature}`) });
    else title = i18n.t('result.label');
    return { id: toast.toastId, kind: toast.kind, code, title, body, actions, copyCode: toast.kind === 'error' && code !== null, expiresAt: entry.expiresAt };
  }

  const build = (): ToastsVM => (entries.length === 0 ? { view: { s: 'empty', why: { key: 'common.empty' } }, toasts: [] } : { view: { s: 'ready' }, toasts: entries.map(viewOf) });
  const snapshot = (): ToastsVM => (cached ??= build());
  const changed = (): void => {
    cached = null;
    if (listeners.size === 0) return;
    const view = snapshot();
    for (const listener of [...listeners]) listener(view);
  };

  const stop = (entry: Entry): void => {
    if (entry.timer !== null) clock.clearTimer(entry.timer);
    entry.timer = null;
  };
  const remove = (id: string): boolean => {
    const gone = entries.filter((entry) => entry.toast.toastId === id);
    if (gone.length === 0) return false;
    for (const entry of gone) stop(entry);
    entries = entries.filter((entry) => entry.toast.toastId !== id);
    changed();
    return true;
  };
  const arm = (entry: Entry, lifetime: number): void => {
    stop(entry);
    entry.expiresAt = clock.now() + lifetime;
    entry.timer = clock.setTimer(lifetime, () => {
      entry.timer = null;
      remove(entry.toast.toastId);
    });
  };

  function show(toast: BackgroundToast): void {
    // The window of «Новые» shows its check itself.
    if (toast.newcomers !== undefined && ports.overlays?.isOpen('newcomers') === true) return;
    const key = toastKey(toast.code ?? null, toast.scope);
    const same = (entry: Entry): boolean => toastKey(entry.toast.code ?? null, entry.toast.scope) === key;
    // The fan's next reminder while the card of their handed-over «Hi» is up: that card says it already.
    if (toast.greet !== undefined && entries.some((entry) => entry.arrived !== undefined && same(entry))) return;
    for (const entry of entries.filter(same)) stop(entry);
    const entry: Entry = { toast, expiresAt: null, left: 0, timer: null };
    const kept = [entry, ...entries.filter((item) => !same(item))];
    for (const extra of kept.slice(TOAST_TIMING.maxVisible)) stop(extra);
    entries = kept.slice(0, TOAST_TIMING.maxVisible);
    // A reminder, the AI limit, the end of a check of «Новые» and the backlog's summary stay until they are closed.
    const sticky = toast.greet !== undefined || toast.aiLimit !== undefined || toast.backlog !== undefined || (toast.newcomers !== undefined && toast.newcomers.state !== 'running');
    if (!sticky) arm(entry, toastLifetimeMs(toast.kind, toast.code ?? null));
    changed();
  }

  const offs = [
    ports.rpc.onEvent('toast', ({ toast }) => {
      // A full Recap linked as the dossier is the recap book's to know (`recap-book.ts`); nobody needs a toast for it
      // (the owner, 2026-10-22): only a failed save is said — here and as «Сохранить ещё раз» under the Recap.
      if (toast.scope === 'recap.profile' && toast.kind === 'success') return;
      show(toast);
    }),
    i18n.subscribe(() => changed()),
    ports.greetHere?.subscribe(() => {
      // «Отправлено» and «уже поприветствовали» say their word, then the toast goes.
      for (const entry of entries) {
        const greet = entry.toast.greet;
        if (greet === undefined || entry.timer !== null || entry.arrived !== undefined) continue;
        const s = ports.greetHere?.state(fanHandle('newcomers', greet.pageId, greet.fanRef))?.s;
        if (s === 'sent') arm(entry, GREET_SENT_SHOWN_MS);
        else if (s === 'greeted') arm(entry, GREET_GREETED_SHOWN_MS);
      }
      changed();
    }) ?? (() => undefined),
    ports.arrival?.subscribe((sentTo) => arrivals(sentTo)) ?? (() => undefined),
    ports.overlays?.subscribe(() => {
      if (ports.overlays?.isOpen('newcomers') !== true) return;
      for (const entry of entries.filter((item) => item.toast.newcomers !== undefined)) remove(entry.toast.toastId);
    }) ?? (() => undefined),
    ports.withdrawals?.subscribe(({ pageId, fanRef }) => withdraw(pageId, fanRef)) ?? (() => undefined),
  ];

  /**
   * 2026-12-06: the fan's reminder was Hi'd, closed or greeted in another tab: its passive toast goes. The card of a
   * handed-over «Hi» (either order: it came before or after) and a greeting «Hi» writes into this tab's toast stay.
   */
  function withdraw(pageId: number, fanRef: string): void {
    const handle = fanHandle('newcomers', pageId, fanRef);
    if ((ports.greetHere?.state(handle) ?? null) !== null) return;
    for (const entry of entries.filter((item) => item.arrived === undefined && item.toast.greet?.pageId === pageId && item.toast.greet.fanRef === fanRef)) remove(entry.toast.toastId);
  }

  /**
   * The cards of handed-over «Hi»s follow the fan's chat: on screen once — `seen`; another chat after that — the card goes;
   * a message the page sent to the fan — `sent`, and the card goes a while later; somebody greeted the fan — the same.
   */
  function arrivals(sentTo: ChatRef | null): void {
    const arrival = ports.arrival;
    if (arrival === undefined) return;
    const onScreen = arrival.chatOnScreen();
    for (const entry of [...entries]) {
      const greet = entry.toast.greet;
      const arrived = entry.arrived;
      if (greet === undefined || arrived === undefined) continue;
      if (onScreen !== null && arrival.isPageFan(onScreen, greet.pageId, greet.fanRef)) arrived.seen = true;
      else if (arrived.seen) {
        remove(entry.toast.toastId);
        continue;
      }
      if (sentTo !== null && arrived.seen && arrival.isPageFan(sentTo, greet.pageId, greet.fanRef)) arrived.sent = true;
      if (entry.timer !== null) continue;
      if (arrived.sent) arm(entry, GREET_ARRIVED_SENT_SHOWN_MS);
      else if (arrival.run(fanHandle('newcomers', greet.pageId, greet.fanRef))?.s === 'greeted') arm(entry, GREET_GREETED_SHOWN_MS);
    }
    changed();
  }

  function arrive(arrival: GreetArrival): void {
    const handle = fanHandle('newcomers', arrival.pageId, arrival.fanRef);
    const arrived = { page: arrival.pageLabel, from: arrival.from, sameTab: arrival.sameTab === true, seen: false, sent: false };
    // The fan's own reminder in this tab becomes the card; with none here, a card of its own.
    const own = entries.find((entry) => entry.toast.greet !== undefined && fanHandle('newcomers', entry.toast.greet.pageId, entry.toast.greet.fanRef) === handle);
    if (own !== undefined) {
      stop(own);
      own.expiresAt = null;
      own.arrived = arrived;
      entries = [own, ...entries.filter((entry) => entry !== own)];
    } else {
      // The fan as the reminder showed them: the other tab's, else the one pressed here (2026-12-06: a «Hi» that moved
      // this very tab to the fan's account).
      const shown = pressed.get(handle);
      const fan = arrival.fan ?? (shown?.greet === undefined ? undefined : { label: shown.fanLabel, username: shown.greet.username ?? null, avatarUrl: shown.greet.avatarUrl ?? null, since: shown.greet.since ?? null });
      const toast: BackgroundToast = {
        toastId: ports.uuid?.() ?? `greet-${arrival.fanRef}`,
        kind: 'info',
        scope: greetToastScope(arrival.pageId, arrival.fanRef),
        fanLabel: fan?.label ?? null,
        greet: { pageId: arrival.pageId, fanRef: arrival.fanRef, ...(fan === undefined ? {} : { username: fan.username, avatarUrl: fan.avatarUrl, ...(fan.since === null ? {} : { since: fan.since }) }) },
      };
      const entry: Entry = { toast, expiresAt: null, left: 0, timer: null, arrived };
      const kept = [entry, ...entries];
      for (const extra of kept.slice(TOAST_TIMING.maxVisible)) stop(extra);
      entries = kept.slice(0, TOAST_TIMING.maxVisible);
    }
    // 2026-12-06: called once the route is on the fan's chat (this tab's own account switch): `seen` at once, so the next
    // chat the person opens takes the card away.
    if (ports.arrival === undefined) changed();
    else arrivals(null);
  }

  return {
    kinds: ['toasts'],
    getSnapshot: () => snapshot(),
    subscribe(_selector, listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispatch(action) {
      if (action.type === 'DismissToast') {
        // A toast of the overlay host's own queue is not ours to dismiss.
        const entry = entries.find((item) => item.toast.toastId === action.toastId);
        if (entry === undefined) return null;
        // 2026-12-06: a reminder closed here («Позже», ×) goes from the other tabs too; its fan's next reminder still comes.
        const greet = entry.toast.greet;
        if (greet !== undefined && entry.arrived === undefined) tab.greetDismiss?.({ pageId: greet.pageId, fanRef: greet.fanRef }, 'dismissed');
        return Promise.resolve(done(action.type, remove(action.toastId) ? 'done' : 'noop'));
      }
      if (action.type === 'HoldToast') {
        const entry = entries.find((item) => item.toast.toastId === action.toastId);
        if (entry === undefined) return null;
        // A reminder has no time to hold.
        if (entry.toast.greet !== undefined) return Promise.resolve(done(action.type, 'noop'));
        if (action.hold && entry.expiresAt !== null) {
          entry.left = Math.max(0, entry.expiresAt - clock.now());
          stop(entry);
          entry.expiresAt = null;
          entry.held = true;
          changed();
        } else if (!action.hold && entry.held === true) {
          // 2026-11-04: only a timer the hold stopped goes on; one never started (the end of a check of «Новые», the AI
          // limit) used to be armed here, and the toast went a second after the pointer passed over it.
          entry.held = false;
          arm(entry, Math.max(HELD_MIN_LEFT_MS, entry.left));
          changed();
        }
        return Promise.resolve(done(action.type));
      }
      // «Hi» of a reminder: its toast goes; the boards open the fan's chat, start Hi there and put it into the field.
      // 2026-10-29: `here` — the greeting is written into the toast, which stays.
      if (action.type === 'GreetNewcomer') {
        if (action.here === true) return null;
        // The card of a handed-over «Hi» stays: it follows that very Hi.
        for (const entry of entries.filter((item) => item.arrived === undefined && item.toast.greet !== undefined && fanHandle('newcomers', item.toast.greet.pageId, item.toast.greet.fanRef) === action.targetHandle)) {
          // The fan as this reminder showed them: the card this click may bring into this very tab (2026-12-06).
          pressed.delete(action.targetHandle);
          pressed.set(action.targetHandle, entry.toast);
          for (const old of pressed.keys()) {
            if (pressed.size <= PRESSED_KEPT) break;
            pressed.delete(old);
          }
          remove(entry.toast.toastId);
        }
        return null;
      }
      // «Назад в model-two-fansly»: the tab the Hi came from, to the front (or this tab back to its account). The card goes
      // only once it got there (2026-12-06): a refusal keeps it and its «Назад» (the tab says why).
      if (action.type === 'GreetBack') {
        const entry = entries.find((item) => item.toast.toastId === action.toastId);
        const from = entry?.arrived?.from;
        if (entry === undefined || from === undefined || tab.greetBack === undefined) return null;
        return tab.greetBack(from).then(
          (back) => {
            if (back) remove(entry.toast.toastId);
            return done(action.type, back ? 'opened' : 'noop');
          },
          () => done(action.type, 'noop'),
        );
      }
      // «Открыть Новые (model-one)» of the backlog's summary: the summary goes; «Новые» opens the page's backlog.
      if (action.type === 'OpenNewcomersBacklog') {
        if (action.pageId !== undefined) for (const entry of entries.filter((item) => item.toast.backlog !== undefined)) remove(entry.toast.toastId);
        return null;
      }
      // «Открыть чат» of a written greeting: the boards open the fan's chat with it; its toast goes.
      if (action.type === 'OpenAndInsertPart' || action.type === 'InsertNewcomerGreeting' || action.type === 'OpenChatToVerify') {
        const key = JSON.stringify(action);
        for (const entry of entries.filter((item) => item.toast.greet !== undefined)) {
          const greet = entry.toast.greet;
          const open = greet === undefined ? null : (ports.greetHere?.state(fanHandle('newcomers', greet.pageId, greet.fanRef))?.open ?? null);
          if (open !== null && JSON.stringify(open) === key) remove(entry.toast.toastId);
        }
        return null;
      }
      if (action.type === 'ReloadTab') {
        tab.reload();
        return Promise.resolve(done(action.type));
      }
      if (action.type === 'ReloadSurface') return Promise.resolve(tab.reloadSurface(action.surface) ? done(action.type) : done(action.type, 'noop'));
      if (action.type === 'OpenSettings' && tab.openSettings !== undefined) {
        return tab.openSettings(action.route).then(
          (opened) => (opened ? done(action.type, 'opened') : refused(action.type, 'CG-RUNTIME-UNREACHABLE')),
          () => refused(action.type, 'CG-RUNTIME-UNREACHABLE'),
        );
      }
      // ER-020 «Выгрузить диагностику»: the files are saved by the settings page («Диагностика»); the tab leads there.
      if (action.type === 'ExportDiagnostics' && tab.openSettings !== undefined) {
        return tab.openSettings({ section: 'diagnostics' }).then(
          (opened) => (opened ? done(action.type, 'opened') : refused(action.type, 'CG-RUNTIME-UNREACHABLE')),
          () => refused(action.type, 'CG-RUNTIME-UNREACHABLE'),
        );
      }
      // «Скачать лог» (2026-10-21): the files are saved here, in this click's tab — the dock's button, its key.
      if (action.type === 'DownloadLog' && tab.downloadLog !== undefined) {
        return tab.downloadLog().then(
          (saved) => (saved ? done(action.type) : refused(action.type, 'CG-UNKNOWN')),
          () => refused(action.type, 'CG-RUNTIME-UNREACHABLE'),
        );
      }
      // DB-007 «Промпт»: the page of ours that shows the snapshot; the tab hands over the token and nothing else.
      if (action.type === 'Navigate' && action.to.kind === 'debug-prompt' && tab.openPrompt !== undefined) {
        return tab.openPrompt(action.to.promptHandle).then(
          (opened) => (opened ? done(action.type, 'opened') : refused(action.type, 'CG-NAV-FAILED')),
          () => refused(action.type, 'CG-NAV-FAILED'),
        );
      }
      // ER-006 «Скопировать код» of an error card: the code, what it means and what to do — nothing of a conversation.
      if (action.type === 'CopyReport' && action.scope === 'error' && action.code !== undefined && tab.copyText !== undefined) {
        const view = viewOfCode(action.code, translatorOf(i18n));
        return tab.copyText(`${view.code}: ${view.title}\n${view.body}`).then(
          (copied) => (copied ? done(action.type) : refused(action.type, 'CG-CLIPBOARD')),
          () => refused(action.type, 'CG-CLIPBOARD'),
        );
      }
      // Everything else belongs to a surface's own controller.
      return null;
    },
    arrive,
    summary(backlog) {
      if (backlog.total <= 0) return;
      show({ toastId: ports.uuid?.() ?? `backlog-${String(clock.now())}`, kind: 'info', scope: BACKLOG_SUMMARY_SCOPE, fanLabel: null, backlog });
    },
    arrived: (pageId, fanRef) => entries.some((entry) => entry.arrived !== undefined && entry.toast.greet?.pageId === pageId && entry.toast.greet.fanRef === fanRef),
    count: () => entries.length,
    dispose() {
      for (const off of offs.splice(0)) off();
      for (const entry of entries) stop(entry);
      entries = [];
      cached = null;
      listeners.clear();
    },
  };
}
