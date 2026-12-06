// Opening a chat from a board (architecture.md §6.5, §6.9; SP-035): only on
// the person's click, through ChatSpace's own router, with a one-time action
// token of the click. Opening a chat marks it read on OnlyFans — that is the
// person's choice, never ours.
//
// Whose switch: the BOARD's own, on the page the board shows (decision X13).
// A click on one fan in Spenders, in a preview or in «Новые» is the person
// choosing that fan; it is not our navigation. The owner's `navigation`
// switch covers what walks or jumps between chats by our keys and lists
// (J/K, ⌘U, Alt+1–9, quick jump, the palette's chats) and is never asked here:
// a pilot page with `navigation` off still opens the fan the person clicked
// in its board, and a board that is off on its page opens nothing —
// whatever `navigation` says on any other page.

import { type CgCode, type CgErrorWire } from '@cg/contracts/errors';
import { type Surface } from '@cg/contracts/features';
import { type HostPort, type NavigationIntent, type NavigationReceipt } from '@cg/contracts/host';
import { type ChatRef, type HumanCause } from '@cg/contracts/ids';
import { type TabRequestPayload, type TabResponsePayload } from '@cg/contracts/tab-messages';

import { pageAccountOf } from '../../domain/host/page-account';
import { flagRefusal, flagStateOf } from '../../domain/ops/flags';
import { pageFlagOf, type PageContextPort, type PageContextState } from './context';
import { type IdSource, type RpcResult, type TabRpc } from './ports';

export type TokenKind = 'generate' | 'insert' | 'navigate' | 'send';

/** A one-time token of a trusted click, issued by the background for one kind of write (§14). */
export async function issueCause(rpc: Pick<TabRpc, 'request'>, kind: TokenKind, surface: Surface): Promise<{ readonly ok: true; readonly cause: HumanCause } | { readonly ok: false; readonly code: CgCode }> {
  const issued = await rpc.request('token.issue', { kind, surface });
  if (!issued.ok) return { ok: false, code: issued.error.code };
  return { ok: true, cause: { kind: 'click', actionToken: issued.payload.actionToken } };
}

/** The owner switch of a board: the click on a fan there is gated by it, on the board's page. */
export type BoardSwitch = 'spenders' | 'preview' | 'newcomers';

/**
 * Why a click on a fan in a board may not open the fan's chat now, or null: every switch of `boards` must be
 * usable on the page the boards show — the page's own feature, never «on some page». `insert` — the click also
 * puts a text into the chat («Открыть и вставить»): the page's `insertion` switch too.
 */
export function boardOpenRefusal(state: PageContextState, boards: readonly BoardSwitch[], insert = false): CgErrorWire | null {
  // The port to the background is down, or the page is being read again after it came back: the switches held
  // here are from before the outage — the owner may have changed them unheard. Nothing is opened by them.
  if (state.phase === 'blocked' && state.blocker?.code === 'CG-RUNTIME-UNREACHABLE') return state.blocker;
  if (state.binding === null) return { code: 'CG-BINDING-MISSING' };
  for (const flag of insert ? ([...boards, 'insertion'] as const) : boards) {
    const switched = pageFlagOf(state, flag);
    if (!switched.usable) return flagRefusal(switched);
  }
  return null;
}

/** The two requests of `openChatTab`: the tab's rpc of the boards and of the navigation alike. */
interface OpenTabRpc {
  request<T extends 'token.issue' | 'chat.openTab'>(type: T, payload: TabRequestPayload<T>): Promise<RpcResult<TabResponsePayload<T>>>;
}

/**
 * ⌘/Ctrl+click on «Открыть чат»: the chat in a new tab of the browser, next to this one. Nothing moves in this tab: no
 * route, no window closes, so what the person was doing stays. The chat is opened by the new tab's own loading, by this
 * click's token. null — opened; else why not.
 */
export async function openChatTab(deps: { readonly rpc: OpenTabRpc; readonly host: HostPort }, surface: Surface, target: { readonly hostAccountId: string; readonly platformFanId: string; readonly conversationRef?: string }): Promise<CgCode | null> {
  try {
    const path = (await deps.host.chatPath?.(target)) ?? null;
    if (path === null) return 'CG-HOST-CHAT-NOT-FOUND';
    const issued = await deps.rpc.request('token.issue', { kind: 'navigate', surface });
    if (!issued.ok) return issued.error.code;
    const answer = await deps.rpc.request('chat.openTab', { path, surface, actionToken: issued.payload.actionToken });
    if (!answer.ok) return answer.error.code;
    return answer.payload.opened ? null : 'CG-NAV-FAILED';
  } catch {
    return 'CG-NAV-FAILED';
  }
}

export interface ChatNavigator {
  /**
   * Opens the chat of a fan the person clicked in a board. `boards` — the switches of the board the click was
   * made in; the chat must be one of the account the boards show. `conversationRef` — the fan's conversation as the
   * board knows it (on Fansly the group id of this fan, never the route of the chat on screen); absent or the fan
   * itself — the conversation is the fan, and the navigation names none.
   */
  open(chat: ChatRef, surface: Surface, boards: readonly BoardSwitch[], conversationRef?: string): Promise<NavigationReceipt>;
  /** The same click with ⌘/Ctrl held (`openChatTab`): the same checks, the chat in a new tab. null — opened; else why not. */
  openTab(chat: ChatRef, surface: Surface, boards: readonly BoardSwitch[], conversationRef?: string): Promise<CgCode | null>;
  /**
   * 2026-12-05 (an audit of one model's OnlyFans: both of its pages worked in one ChatSpace tab): the chat of a fan of
   * another page whose account this tab's site has loaded — a greeting reminder's «Hi» about a free page's fan in a tab
   * on the VIP page. The route moves to that account, so the boards (and the dock) become that page's. The switches
   * asked are that page's own, and the chat's account must be the one the page binds to (`pageAccountOf`: the hub's
   * rule of a binding over the accounts the site lists): never another creator's. The page bound here now — `open`.
   */
  openOnPage(chat: ChatRef, pageId: number, surface: Surface, boards: readonly BoardSwitch[]): Promise<NavigationReceipt>;
  /**
   * 2026-12-06: «Назад в model-one» of the card a reminder's «Hi» brought when it moved this very tab to another account
   * of its ChatSpace: the route goes back under the page's own account (`pageAccountOf`, never another creator's) — to
   * `chat`, the chat the person was in, else to the account itself. One `cause`, the click's one token, for both: the
   * account is tried only when the chat was refused before its token was spent (or there was none).
   */
  backTo(pageId: number, chat: ChatRef | null, cause: HumanCause): Promise<NavigationReceipt>;
  /**
   * 2026-12-06 (the shift's greeting backlog): «Открыть Новые (model-one)» of a page whose account this tab's site has
   * loaded, the tab on another one: the route moves to that page's own account (`pageAccountOf`, never another
   * creator's), no chat opened. The switches asked are that page's own. The page bound here now — nothing to move.
   */
  openAccount?(pageId: number, surface: Surface, boards: readonly BoardSwitch[]): Promise<NavigationReceipt>;
}

/** Why the chat may not be opened under the page's account now, or null: its switches, and the account the site lists for it. */
function pageOpenRefusal(state: PageContextState, host: HostPort, chat: ChatRef, pageId: number, boards: readonly BoardSwitch[]): CgCode | null {
  if (state.phase === 'blocked' && state.blocker?.code === 'CG-RUNTIME-UNREACHABLE') return state.blocker.code;
  if (state.session === null || state.bootstrap === null) return 'CG-BINDING-MISSING';
  const page = state.bootstrap.pages.find((entry) => entry.pageId === pageId) ?? null;
  if (page === null || page.platformAccountId === null) return 'CG-BINDING-NOT-GRANTED';
  // The one account of the site the page binds to, as the hub binds it (AU-022…AU-025): the chat must be under it.
  const account = pageAccountOf(state.bootstrap, pageId, host.current().accounts);
  if (chat.host !== host.kind || account === null || account.host !== chat.host || account.hostAccountId !== chat.hostAccountId) return 'CG-CONTEXT-CHANGED';
  for (const flag of boards) {
    const switched = flagStateOf(state.bootstrap, pageId, flag);
    if (!switched.usable) return flagRefusal(switched).code;
  }
  return null;
}

export function createChatNavigator(deps: { readonly rpc: TabRpc; readonly host: HostPort; readonly ids: IdSource; readonly context: PageContextPort }): ChatNavigator {
  /** The site's router to the chat, by the token of this click. */
  async function go(chat: ChatRef, surface: Surface, conversationRef: string | undefined): Promise<NavigationReceipt> {
    if (deps.host.current().contract.capabilities.navigate.state !== 'on') return { state: 'failed', code: 'CG-HOST-CONTRACT', insert: null };
    const issued = await issueCause(deps.rpc, 'navigate', surface);
    if (!issued.ok) return { state: 'failed', code: issued.code, insert: null };
    return navigate(issued.cause, { hostAccountId: chat.hostAccountId, platformFanId: chat.platformFanId, ...(conversationRef === undefined || conversationRef === chat.platformFanId ? {} : { conversationRef }) });
  }

  /** The site's router, by a token already issued for this click (`go` asks for it; `backTo` was handed it). */
  async function navigate(cause: HumanCause, target: NavigationIntent['target']): Promise<NavigationReceipt> {
    try {
      return await deps.host.navigate({ intentId: deps.ids.uuid(), cause, target });
    } catch {
      return { state: 'failed', code: 'CG-NAV-FAILED', insert: null };
    }
  }

  async function open(chat: ChatRef, surface: Surface, boards: readonly BoardSwitch[], conversationRef?: string): Promise<NavigationReceipt> {
    const state = deps.context.current();
    const refusal = boardOpenRefusal(state, boards);
    if (refusal !== null) return { state: 'failed', code: refusal.code, insert: null };
    // The switch that was asked is the page's of the boards' account: a chat of another account is not its to open.
    if (state.binding?.hostAccountId !== chat.hostAccountId) return { state: 'failed', code: 'CG-CONTEXT-CHANGED', insert: null };
    return go(chat, surface, conversationRef);
  }

  return {
    open,
    async openOnPage(chat, pageId, surface, boards) {
      const state = deps.context.current();
      if (state.binding?.pageId === pageId) return open(chat, surface, boards);
      const refusal = pageOpenRefusal(state, deps.host, chat, pageId, boards);
      if (refusal !== null) return { state: 'failed', code: refusal, insert: null };
      return go(chat, surface, undefined);
    },
    async backTo(pageId, chat, cause) {
      const state = deps.context.current();
      if (deps.host.current().contract.capabilities.navigate.state !== 'on') return { state: 'failed', code: 'CG-HOST-CONTRACT', insert: null };
      if (state.session === null || state.bootstrap === null) return { state: 'failed', code: 'CG-BINDING-MISSING', insert: null };
      // The one account of the site the page binds to, as the hub binds it: the person goes back under it only.
      const account = pageAccountOf(state.bootstrap, pageId, deps.host.current().accounts);
      if (account === null || account.host !== deps.host.kind) return { state: 'failed', code: 'CG-CONTEXT-CHANGED', insert: null };
      if (chat !== null && chat.host === account.host && chat.hostAccountId === account.hostAccountId) {
        const back = await navigate(cause, { hostAccountId: chat.hostAccountId, platformFanId: chat.platformFanId });
        if (back.state === 'navigated') return back;
      }
      // The same token: refused before it was spent, it opens the account; spent by the chat, the site refuses it again.
      return navigate(cause, { hostAccountId: account.hostAccountId, platformFanId: null });
    },
    async openAccount(pageId, surface, boards) {
      const state = deps.context.current();
      if (state.binding?.pageId === pageId) return { state: 'navigated', routeEpoch: deps.host.current().route.epoch, insert: null };
      if (state.session === null || state.bootstrap === null) return { state: 'failed', code: 'CG-BINDING-MISSING', insert: null };
      const account = pageAccountOf(state.bootstrap, pageId, deps.host.current().accounts);
      if (account === null || account.host !== deps.host.kind) return { state: 'failed', code: 'CG-CONTEXT-CHANGED', insert: null };
      const refusal = pageOpenRefusal(state, deps.host, { host: account.host, hostAccountId: account.hostAccountId, platformFanId: '0' }, pageId, boards);
      if (refusal !== null) return { state: 'failed', code: refusal, insert: null };
      if (deps.host.current().contract.capabilities.navigate.state !== 'on') return { state: 'failed', code: 'CG-HOST-CONTRACT', insert: null };
      const issued = await issueCause(deps.rpc, 'navigate', surface);
      if (!issued.ok) return { state: 'failed', code: issued.code, insert: null };
      return navigate(issued.cause, { hostAccountId: account.hostAccountId, platformFanId: null });
    },
    async openTab(chat, surface, boards, conversationRef) {
      const state = deps.context.current();
      const refusal = boardOpenRefusal(state, boards);
      if (refusal !== null) return refusal.code;
      if (state.binding?.hostAccountId !== chat.hostAccountId) return 'CG-CONTEXT-CHANGED';
      return openChatTab(deps, surface, { hostAccountId: chat.hostAccountId, platformFanId: chat.platformFanId, ...(conversationRef === undefined || conversationRef === chat.platformFanId ? {} : { conversationRef }) });
    },
  };
}
