// 2026-12-05 (an audit of one model's OnlyFans: both of its pages worked in one ChatSpace tab, parked on the VIP page
// most of a shift): «Hi» of a greeting reminder about a fan of the other page this tab's ChatSpace has loaded opens the fan's chat
// under THAT page's own account — found by the page's platform account among the accounts the site lists, never the
// account the tab is on, never another creator's — and only while that page's own switches allow it.

import { describe, expect, it } from 'vitest';

import { type Bootstrap, type ChatRef, type HostAccount, type HubBinding, type TabRequestType } from '@cg/contracts';
import { createChatNavigator, fanHandle, Surfaces, type PageContextPort, type PageContextState, type TabRpc } from '@cg/core/application/boards';
import { createNewcomersController } from '@cg/core/application/newcomers';
import { createI18n } from '@cg/core/domain/i18n';
import { FakeHostPort, hostAccount, memory, startSnapshot } from '@cg/testing/host';
import { BOOTSTRAP_PILOT_ON, WORLD as HUB_WORLD } from '@cg/testing/hub';

import { FakeClock, sequentialIds } from './support/clock';
import { NOW_MS, binding, session } from './support/world';

const ONE = HUB_WORLD.pages.one;
const VIP = HUB_WORLD.pages.vip;
const FAN = '2010';
/** The VIP page's account as ChatSpace lists it in the same tab (OnlyMonster's id, the creator's OnlyFans id). */
const vipAccount: HostAccount = { host: 'chatspace', hostAccountId: VIP.hostAccountId, platform: 'onlyfans', platformAccountId: VIP.platformAccountId, username: 'model_vip', displayName: 'Model VIP' };
const vipChat: ChatRef = { host: 'chatspace', hostAccountId: VIP.hostAccountId, platformFanId: FAN };

/** The bootstrap with the VIP page's `newcomers` set as the owner left it. */
function bootstrapWith(vipNewcomers: boolean): Bootstrap {
  return {
    ...BOOTSTRAP_PILOT_ON,
    pages: BOOTSTRAP_PILOT_ON.pages.map((page) => (page.pageId !== VIP.pageId ? page : { ...page, features: { ...page.features, newcomers: vipNewcomers ? { available: true } : { available: false, reason: 'flag_off' } } })),
  };
}

/** The boards of a ChatSpace tab bound to page one (the route's account), read and settled. */
function contextOf(bootstrap: Bootstrap, bound: HubBinding | null = binding): PageContextPort {
  const page = bound === null ? null : (bootstrap.pages.find((entry) => entry.pageId === bound.pageId) ?? null);
  const state: PageContextState = { phase: 'ready', blocker: null, session, bootstrap, account: hostAccount, binding: bound, page, settings: null, persona: null, epoch: 1 };
  return { current: () => state, subscribe: () => () => undefined, refresh: () => Promise.resolve(), dispose: () => undefined };
}

/** The background as the navigator asks it: a token for each click. */
const rpc: TabRpc = {
  request: ((type: TabRequestType) => Promise.resolve(type === 'token.issue' ? { ok: true, payload: { actionToken: 'tok_0000000000000051', expiresAt: NOW_MS + 10_000 } } : { ok: false, error: { code: 'CG-HUB-UNAVAILABLE' } })) as TabRpc['request'],
  onEvent: () => () => undefined,
} as unknown as TabRpc;

/** A ChatSpace tab with `accounts` loaded, on page one's account. */
const hostWith = (accounts: readonly HostAccount[]): FakeHostPort => new FakeHostPort({ start: { ...startSnapshot, accounts: [...accounts] }, memory, checkpoint: null, answers: {}, timeline: [] }, NOW_MS);

describe('«Hi» of a reminder about a fan of another account of this ChatSpace tab (2026-12-05)', () => {
  it('ChatNavigator.openOnPage moves the route to the fan’s chat under the page’s own account, by that page’s switches', async () => {
    const host = hostWith([hostAccount, vipAccount]);
    const navigator = createChatNavigator({ rpc, host, ids: sequentialIds(0x9000), context: contextOf(bootstrapWith(true)) });
    expect(await navigator.openOnPage(vipChat, VIP.pageId, 'newcomers', ['newcomers'])).toMatchObject({ state: 'navigated' });
    expect(host.calls.navigations.map((intent) => intent.target)).toEqual([{ hostAccountId: VIP.hostAccountId, platformFanId: FAN }]);
    // `open` itself still never leaves the boards' account.
    expect(await navigator.open(vipChat, 'newcomers', ['newcomers'])).toMatchObject({ state: 'failed', code: 'CG-CONTEXT-CHANGED' });
    expect(host.calls.navigations).toHaveLength(1);
  });

  it('openOnPage refuses an account that is not the page’s, a page whose «Новые» is off, and an account the site does not list', async () => {
    const both = hostWith([hostAccount, vipAccount]);
    const navigator = createChatNavigator({ rpc, host: both, ids: sequentialIds(0x9000), context: contextOf(bootstrapWith(true)) });
    // Page one's account named for the VIP page: another creator's, never opened.
    expect(await navigator.openOnPage({ ...vipChat, hostAccountId: ONE.hostAccountId }, VIP.pageId, 'newcomers', ['newcomers'])).toMatchObject({ state: 'failed', code: 'CG-CONTEXT-CHANGED' });
    const off = createChatNavigator({ rpc, host: both, ids: sequentialIds(0x9000), context: contextOf(bootstrapWith(false)) });
    expect(await off.openOnPage(vipChat, VIP.pageId, 'newcomers', ['newcomers'])).toMatchObject({ state: 'failed', code: 'CG-FEATURE-DISABLED' });
    const alone = hostWith([hostAccount]);
    const notLoaded = createChatNavigator({ rpc, host: alone, ids: sequentialIds(0x9000), context: contextOf(bootstrapWith(true)) });
    expect(await notLoaded.openOnPage(vipChat, VIP.pageId, 'newcomers', ['newcomers'])).toMatchObject({ state: 'failed', code: 'CG-CONTEXT-CHANGED' });
    expect([...both.calls.navigations, ...alone.calls.navigations]).toEqual([]);
  });

  it('openOnPage of the page bound here is `open`', async () => {
    const host = hostWith([hostAccount, vipAccount]);
    const navigator = createChatNavigator({ rpc, host, ids: sequentialIds(0x9000), context: contextOf(bootstrapWith(true)) });
    const own: ChatRef = { host: 'chatspace', hostAccountId: ONE.hostAccountId, platformFanId: FAN };
    expect(await navigator.openOnPage(own, ONE.pageId, 'newcomers', ['newcomers'])).toMatchObject({ state: 'navigated' });
    expect(host.calls.navigations.map((intent) => intent.target)).toEqual([{ hostAccountId: ONE.hostAccountId, platformFanId: FAN }]);
  });

  it('ChatSpace’s «Новые»: the reminder’s fan of the VIP page is the chat under the VIP account, with its page; of this page — as before; of an account not loaded — none', async () => {
    const clock = new FakeClock(NOW_MS);
    const i18n = createI18n({ language: 'ru', now: () => NOW_MS, timeZone: 'Europe/Moscow' });
    const make = (accounts: readonly HostAccount[]) => {
      const host = hostWith(accounts);
      const context = contextOf(bootstrapWith(true));
      const navigator = createChatNavigator({ rpc, host, ids: sequentialIds(0x9000), context });
      return createNewcomersController({ rpc, host, i18n, clock, context, surfaces: new Surfaces(), navigator, connectivity: null, random: () => 0.5 });
    };
    const both = make([hostAccount, vipAccount]);
    expect(await both.greetChat?.(fanHandle('newcomers', VIP.pageId, FAN))).toEqual({ chat: vipChat, conversationRef: null, name: null, pageId: VIP.pageId });
    expect(await both.greetChat?.(fanHandle('newcomers', ONE.pageId, FAN))).toEqual({ chat: { host: 'chatspace', hostAccountId: ONE.hostAccountId, platformFanId: FAN }, conversationRef: null, name: null });
    // Another list's handle is not a reminder's.
    expect(await both.greetChat?.(fanHandle('spenders', VIP.pageId, FAN))).toBeNull();
    both.dispose();
    const alone = make([hostAccount]);
    expect(await alone.greetChat?.(fanHandle('newcomers', VIP.pageId, FAN))).toBeNull();
    alone.dispose();
  });
});

describe('«Назад» of the card a «Hi» brought when it moved this ChatSpace tab to another account (2026-12-06)', () => {
  const cause = { kind: 'click', actionToken: 'tok_0000000000000077' } as const;
  const oneChat: ChatRef = { host: 'chatspace', hostAccountId: ONE.hostAccountId, platformFanId: FAN };

  it('back to the chat the tab was in, under that page’s own account, by the click’s token (none asked for)', async () => {
    const host = hostWith([hostAccount, vipAccount]);
    const asked: string[] = [];
    const counting = { ...rpc, request: ((type: TabRequestType, payload: unknown) => (asked.push(type), rpc.request(type as never, payload as never))) as TabRpc['request'] } as TabRpc;
    const navigator = createChatNavigator({ rpc: counting, host, ids: sequentialIds(0x9000), context: contextOf(bootstrapWith(true)) });
    expect(await navigator.backTo(ONE.pageId, oneChat, cause)).toMatchObject({ state: 'navigated' });
    expect(host.calls.navigations.map((intent) => [intent.target, intent.cause])).toEqual([[{ hostAccountId: ONE.hostAccountId, platformFanId: FAN }, cause]]);
    expect(asked).toEqual([]);
  });

  it('no chat then, or one of another account: the page’s account itself', async () => {
    const host = hostWith([hostAccount, vipAccount]);
    const navigator = createChatNavigator({ rpc, host, ids: sequentialIds(0x9000), context: contextOf(bootstrapWith(true)) });
    expect(await navigator.backTo(ONE.pageId, null, cause)).toMatchObject({ state: 'navigated' });
    expect(await navigator.backTo(ONE.pageId, vipChat, cause)).toMatchObject({ state: 'navigated' });
    expect(host.calls.navigations.map((intent) => intent.target)).toEqual([
      { hostAccountId: ONE.hostAccountId, platformFanId: null },
      { hostAccountId: ONE.hostAccountId, platformFanId: null },
    ]);
  });

  it('the chat refused: the account, with the same token (one click, one token — never a second one asked)', async () => {
    const host = new FakeHostPort({ start: { ...startSnapshot, accounts: [hostAccount, vipAccount] }, memory, checkpoint: null, answers: { navigate: [{ state: 'failed', code: 'CG-NAV-FAILED', insert: null }] }, timeline: [] }, NOW_MS);
    const navigator = createChatNavigator({ rpc, host, ids: sequentialIds(0x9000), context: contextOf(bootstrapWith(true)) });
    expect(await navigator.backTo(ONE.pageId, oneChat, cause)).toMatchObject({ state: 'navigated' });
    expect(host.calls.navigations.map((intent) => [intent.target.platformFanId, intent.cause.actionToken])).toEqual([
      [FAN, cause.actionToken],
      [null, cause.actionToken],
    ]);
  });

  it('a page whose account this tab does not list: nothing moves', async () => {
    const host = hostWith([vipAccount]);
    const navigator = createChatNavigator({ rpc, host, ids: sequentialIds(0x9000), context: contextOf(bootstrapWith(true)) });
    expect(await navigator.backTo(ONE.pageId, oneChat, cause)).toMatchObject({ state: 'failed', code: 'CG-CONTEXT-CHANGED' });
    expect(host.calls.navigations).toEqual([]);
  });
});

