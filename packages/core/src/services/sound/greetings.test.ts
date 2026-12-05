// The greeting reminder of «Новые» (2026-10-24) and where it stands (2026-12-05, an audit of one model's OnlyFans): both
// pages are worked in one ChatSpace tab, so a reminder about a `model-one` fan reaches the tab parked on `model-one-vip`
// named by its page; a tab out of sight neither shows nor spends a reminder; a Fansly tab on screen shows it too and
// its «Hi» hands the greeting over to the page's ChatSpace tab (`pageTab`; the handover itself is the coordinator's,
// services/greet/coordinator.test.ts). 2026-12-06: a fan reminded of who is greeted, wrote or is gone has their toasts
// withdrawn (`onGreeted`), never while a colleague's greeting is only on its way; a fan kept quiet gets no reminder.

import { type AudienceNewItem, type AudienceNewPage } from '@cg/contracts/hub';
import { type HostAccount } from '@cg/contracts/ids';
import { hostAccountKeyOf } from '@cg/contracts/settings';
import { BackgroundToastSchema, TAB_EVENTS, type BackgroundToast, type TabEventPayload, type TabEventType } from '@cg/contracts/tab-messages';
import { describe, expect, it } from 'vitest';

import { type SeenAccountView, type TabPresence } from '../presence';
import { GREET_SESSION_KEY, createGreetReminder, type GreetPage } from './greetings';

const NOW = Date.UTC(2026, 11, 5, 12, 0, 0);
const iso = (ms: number): string => new Date(ms).toISOString();
const minutes = (n: number): number => n * 60_000;

const account = (hostAccountId: string, platformAccountId: string): HostAccount => ({ host: 'chatspace', hostAccountId, platform: 'onlyfans', platformAccountId, username: null, displayName: null });
const FREE_ACC = account('1001', '3003');
const VIP_ACC = account('1002', '3004');
const FANSLY_ACC: HostAccount = { host: 'fansly-web', hostAccountId: '700000000000000017', platform: 'fansly', platformAccountId: '700000000000000017', username: null, displayName: null };
const FREE: GreetPage = { pageId: 11, pageLabel: 'model-one', title: 'Model One', platform: 'onlyfans', platformAccountId: '3003' };
const VIP: GreetPage = { pageId: 12, pageLabel: 'model-one-vip', title: 'Model One', platform: 'onlyfans', platformAccountId: '3004' };
const FAN = '5005';

const keyOf = (acc: HostAccount): string => hostAccountKeyOf(acc.host, acc.hostAccountId);

/** A tab as presence knows it: its route's account, the accounts its site loaded, on screen or not. */
function tab(tabSessionId: string, route: HostAccount, loaded: readonly HostAccount[], over: Partial<TabPresence> = {}): TabPresence {
  return {
    tabSessionId,
    chat: null,
    chatKey: null,
    routeEpoch: 1,
    visible: true,
    focused: true,
    accounts: loaded.map(keyOf),
    routeAccount: keyOf(route),
    fanLabel: null,
    fanUsername: null,
    lastInputAt: null,
    routeName: 'chat',
    coverage: [],
    socket: null,
    updatedAt: NOW,
    ...over,
  } as TabPresence;
}

const seen = (acc: HostAccount): SeenAccountView => ({ account: acc, lastSeenAt: iso(NOW), openTabs: 1, routeTabs: 0 });

/** A fan nobody greeted who subscribed `ago` ms before the hub's now. */
function item(ago: number, fanRef = FAN, eventRef = `evt-${fanRef}`): AudienceNewItem {
  return {
    eventRef,
    fanRef,
    username: '@ann_new',
    displayName: 'Ann',
    kind: 'new',
    trial: false,
    subscribedAt: iso(NOW - ago),
    subscribedAtSource: 'notification',
    status: { isSubscriber: true, subscriptionStatus: 'active', endsAt: null, asOf: null, source: 'webhook' },
    thread: null,
    lastPersonalSendAt: null,
    claim: { greeting: 'none', lease: 'none', heldBy: null, custody: null },
  };
}

function answer(items: readonly AudienceNewItem[], now = NOW): AudienceNewPage {
  return {
    pageLabel: 'model-one',
    window: { hours: 48, from: iso(now - minutes(48 * 60)), to: iso(now), snapshotAt: iso(now) },
    serverNow: iso(now),
    coverage: { state: 'complete', deliveryFrontier: null, lastAudienceSweepAt: null, reasons: [] },
    unknownCount: 0,
    welcomeTemplate: null,
    items: [...items],
    nextCursor: null,
  };
}

function setup(options: { readonly handsOver?: readonly string[]; readonly quiet?: (pageId: number, fanRef: string) => number | null } = {}) {
  let tabs: TabPresence[] = [];
  const accounts = [FREE_ACC, VIP_ACC, FANSLY_ACC].map(seen);
  const events: { readonly to: string | null; readonly type: TabEventType; readonly payload: unknown }[] = [];
  const greeted: string[] = [];
  const store = new Map<string, unknown>();
  let id = 0;
  const reminder = createGreetReminder({
    ids: { uuid: () => `00000000-0000-4000-8000-${String((id += 1)).padStart(12, '0')}` },
    presence: { tabs: () => tabs, seenAccounts: () => accounts },
    events: {
      emit(to, type, payload) {
        // Every event is what the tab's own schema takes.
        expect(TAB_EVENTS[type].payload.safeParse(payload).success).toBe(true);
        events.push({ to, type, payload });
      },
    },
    enabled: () => true,
    handsOver: (tabSessionId) => options.handsOver?.includes(tabSessionId) === true,
    ...(options.quiet === undefined ? {} : { quietUntil: options.quiet }),
    onGreeted: (pageId, fanRef) => greeted.push(`${String(pageId)}:${fanRef}`),
    session: { get: (key) => Promise.resolve(store.get(key)), set: (key, value) => Promise.resolve(void store.set(key, structuredClone(value))) },
  });
  const toasts = (): { readonly to: string | null; readonly toast: BackgroundToast }[] =>
    events.filter((event) => event.type === 'toast').map((event) => ({ to: event.to, toast: (event.payload as TabEventPayload<'toast'>).toast }));
  return { reminder, events, toasts, greeted, store, setTabs: (next: TabPresence[]) => (tabs = next) };
}

const GREET = { pageId: FREE.pageId, fanRef: FAN, username: 'ann_new', since: iso(NOW - minutes(4)) };

describe('the greeting reminder of «Новые»: where it stands (2026-12-05)', () => {
  it('a ChatSpace tab parked on model-one-vip gets the model-one reminder named by its page, its Hi moving that tab (sameTab); each reminder once', () => {
    const t = setup();
    t.setTabs([tab('cs-1', VIP_ACC, [FREE_ACC, VIP_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.toasts()).toEqual([{ to: 'cs-1', toast: expect.objectContaining({ scope: `greet.${FREE.pageId}.${FAN}`, fanLabel: 'Ann', greet: { ...GREET, page: 'Model One', pageLabel: 'model-one', sameTab: true } }) as unknown }]);
    for (const { toast } of t.toasts()) expect(BackgroundToastSchema.safeParse(toast).success).toBe(true);
    // The same answer a minute on: the first reminder was shown.
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.toasts()).toHaveLength(1);
    // Ten minutes on, the second; fifteen — the third, red.
    t.reminder.handle(FREE, answer([item(minutes(10))], NOW));
    t.reminder.handle(FREE, answer([item(minutes(15))], NOW));
    expect(t.toasts().map(({ toast }) => toast.greet?.urgent ?? false)).toEqual([false, false, true]);
    expect(t.toasts().every(({ toast }) => toast.greet?.pageLabel === 'model-one' && toast.greet.sameTab === true)).toBe(true);
    // And the other way round: a model-one-vip fan reaches the same tab named by its page.
    t.setTabs([tab('cs-1', FREE_ACC, [FREE_ACC, VIP_ACC])]);
    t.reminder.handle(VIP, answer([item(minutes(4), '6006')]));
    expect(t.toasts().at(-1)?.toast.greet).toEqual({ pageId: VIP.pageId, fanRef: '6006', username: 'ann_new', since: iso(NOW - minutes(4)), page: 'Model One', pageLabel: 'model-one-vip', sameTab: true });
  });

  it('a ChatSpace tab on the page’s own account gets the reminder as before: no label, no switch', () => {
    const t = setup();
    t.setTabs([tab('cs-1', FREE_ACC, [FREE_ACC, VIP_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.toasts()).toEqual([{ to: 'cs-1', toast: expect.objectContaining({ greet: GREET }) as unknown }]);
  });

  it('a ChatSpace tab out of sight neither shows nor spends a reminder: nothing is sent, nothing kept, and the next answer shows it once a tab is on screen', async () => {
    const t = setup();
    t.setTabs([tab('cs-1', FREE_ACC, [FREE_ACC, VIP_ACC], { visible: false, focused: false })]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    t.reminder.handle(FREE, answer([item(minutes(5))]));
    expect(t.events).toEqual([]);
    await Promise.resolve();
    expect(t.store.get(GREET_SESSION_KEY)).toBeUndefined();
    // The person comes back to ChatSpace: the next answer (a minute on) shows the reminder due — and only now spends it.
    t.setTabs([tab('cs-1', FREE_ACC, [FREE_ACC, VIP_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(6))]));
    expect(t.toasts()).toEqual([{ to: 'cs-1', toast: expect.objectContaining({ greet: { ...GREET, since: iso(NOW - minutes(6)) } }) as unknown }]);
    await Promise.resolve();
    expect(t.store.get(GREET_SESSION_KEY)).toEqual([[`evt-${FAN}`, 1]]);
  });

  it('the person works in Fansly while ChatSpace is out of sight: the Fansly tab on screen shows the model-one reminder named by its page (its Hi hands over), the hidden ChatSpace tab nothing', () => {
    const t = setup({ handsOver: ['fy-1'] });
    t.setTabs([tab('cs-1', VIP_ACC, [FREE_ACC, VIP_ACC], { visible: false, focused: false }), tab('fy-1', FANSLY_ACC, [FANSLY_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.toasts()).toEqual([{ to: 'fy-1', toast: expect.objectContaining({ greet: { ...GREET, page: 'Model One', pageLabel: 'model-one' } }) as unknown }]);
    // Shown on screen: spent.
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.toasts()).toHaveLength(1);
  });

  it('a tab of another site whose Hi cannot hand over (Telegram, Fansly switched off) gets nothing, and the reminder waits', () => {
    const t = setup({ handsOver: [] });
    t.setTabs([tab('tg-1', FANSLY_ACC, [FANSLY_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.events).toEqual([]);
  });

  it('every tab on screen that can greet gets it, each in its own way; a page whose account this browser never saw reminds nowhere', () => {
    const t = setup({ handsOver: ['fy-1'] });
    t.setTabs([tab('cs-home', FREE_ACC, [FREE_ACC, VIP_ACC], { focused: false }), tab('cs-vip', VIP_ACC, [FREE_ACC, VIP_ACC]), tab('fy-1', FANSLY_ACC, [FANSLY_ACC], { focused: false })]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.toasts().map(({ to, toast }) => ({ to, label: toast.greet?.pageLabel ?? null, sameTab: toast.greet?.sameTab ?? false }))).toEqual([
      { to: 'cs-home', label: null, sameTab: false },
      { to: 'cs-vip', label: 'model-one', sameTab: true },
      { to: 'fy-1', label: 'model-one', sameTab: false },
    ]);
    // The same fan's reminder in each tab takes the place of the one before it there (one scope).
    expect(new Set(t.toasts().map(({ toast }) => toast.scope))).toEqual(new Set([`greet.${FREE.pageId}.${FAN}`]));
    const unseen: GreetPage = { pageId: 99, pageLabel: 'mia-of', platform: 'onlyfans', platformAccountId: '9999' };
    t.reminder.handle(unseen, answer([item(minutes(4), '6006')]));
    expect(t.toasts()).toHaveLength(3);
  });

  it('one fan subscribed to both pages: each page’s reminder has its own scope, so neither takes the other’s place in the tab', () => {
    const t = setup();
    t.setTabs([tab('cs-1', VIP_ACC, [FREE_ACC, VIP_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(4), FAN, 'evt-free')]));
    t.reminder.handle(VIP, answer([item(minutes(4), FAN, 'evt-vip')]));
    expect(t.toasts().map(({ toast }) => [toast.scope, toast.greet?.pageId])).toEqual([
      [`greet.${FREE.pageId}.${FAN}`, FREE.pageId],
      [`greet.${VIP.pageId}.${FAN}`, VIP.pageId],
    ]);
  });

  it('no ChatSpace tab with the page’s account is open (only remembered): a Fansly tab on screen is told nothing and nothing is spent', async () => {
    const t = setup({ handsOver: ['fy-1'] });
    // The page's account was seen before (storage.local), but the only open tab is Fansly's.
    t.setTabs([tab('fy-1', FANSLY_ACC, [FANSLY_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.events).toEqual([]);
    await Promise.resolve();
    expect(t.store.get(GREET_SESSION_KEY)).toBeUndefined();
    // A ChatSpace tab with the account opens (out of sight): now the Fansly tab on screen shows it.
    t.setTabs([tab('cs-1', VIP_ACC, [FREE_ACC, VIP_ACC], { visible: false, focused: false }), tab('fy-1', FANSLY_ACC, [FANSLY_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(5))]));
    expect(t.toasts().map(({ to }) => to)).toEqual(['fy-1']);
  });
});

describe('the tab a «Hi» handed over to ChatSpace goes to (2026-12-05), and the fan as the reminder showed them', () => {
  it('the page’s ChatSpace tab on its account first, out of sight or not; else the one that has it loaded; none — null', () => {
    const t = setup({ handsOver: ['fy-1'] });
    t.setTabs([tab('cs-vip', VIP_ACC, [FREE_ACC, VIP_ACC], { visible: false, focused: false }), tab('cs-home', FREE_ACC, [FREE_ACC, VIP_ACC], { visible: false, focused: false, updatedAt: NOW - 1 }), tab('fy-1', FANSLY_ACC, [FANSLY_ACC])]);
    expect(t.reminder.pageTab(FREE)).toBe('cs-home');
    t.setTabs([tab('cs-vip', VIP_ACC, [FREE_ACC, VIP_ACC], { visible: false, focused: false })]);
    expect(t.reminder.pageTab(FREE)).toBe('cs-vip');
    t.setTabs([tab('cs-x', VIP_ACC, [VIP_ACC])]);
    expect(t.reminder.pageTab(FREE)).toBeNull();
  });

  it('the fan as the last reminder showed them, until a sign-out', () => {
    const t = setup();
    t.setTabs([tab('cs-home', FREE_ACC, [FREE_ACC])]);
    expect(t.reminder.shown(FREE.pageId, FAN)).toBeNull();
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.reminder.shown(FREE.pageId, FAN)).toEqual({ label: 'Ann', username: 'ann_new', avatarUrl: null, since: iso(NOW - minutes(4)) });
    t.reminder.forget();
    expect(t.reminder.shown(FREE.pageId, FAN)).toBeNull();
  });
});

describe('a fan reminded of is greeted elsewhere: the toasts go from every tab (2026-12-06)', () => {
  /** The fan as the hub's list says once the reminder was shown. */
  const later = (patch: Partial<AudienceNewItem>): AudienceNewItem => ({ ...item(minutes(4)), ...patch });

  it.each([
    ['greeted by a colleague (the hub confirmed the greeting)', { claim: { greeting: 'confirmed', lease: 'none', heldBy: null, custody: null } }],
    ['greeted by hand (a personal send after the subscription)', { lastPersonalSendAt: iso(NOW - minutes(1)) }],
    ['the fan wrote', { thread: { lastMessageAt: iso(NOW - minutes(1)), lastFanMessageAt: iso(NOW - minutes(1)), lastModelMessageAt: null, storedMessageCount: 1, coverage: 'full', backfillComplete: true } }],
    ['the subscription is over', { status: { isSubscriber: false, subscriptionStatus: 'expired', endsAt: iso(NOW - minutes(1)), asOf: null, source: 'webhook' } }],
  ] as const)('%s: withdrawn once, before anything else is due', (_why, patch) => {
    const t = setup();
    t.setTabs([tab('cs-home', FREE_ACC, [FREE_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.greeted).toEqual([]);
    t.reminder.handle(FREE, answer([later(patch as Partial<AudienceNewItem>)]));
    expect(t.greeted).toEqual([`${String(FREE.pageId)}:${FAN}`]);
    // The next answer says the same: nothing withdrawn twice.
    t.reminder.handle(FREE, answer([later(patch as Partial<AudienceNewItem>)]));
    expect(t.greeted).toHaveLength(1);
  });

  it('never while a colleague’s greeting is only on its way (sending-other: it may yet fail)', () => {
    const t = setup();
    t.setTabs([tab('cs-home', FREE_ACC, [FREE_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    t.reminder.handle(FREE, answer([later({ claim: { greeting: 'none', lease: 'held', heldBy: 'someone-else', custody: 'dispatching' } })]));
    expect(t.greeted).toEqual([]);
  });

  it('a fan never reminded of here is nobody’s to withdraw', () => {
    const t = setup();
    t.setTabs([tab('cs-home', FREE_ACC, [FREE_ACC])]);
    t.reminder.handle(FREE, answer([later({ claim: { greeting: 'confirmed', lease: 'none', heldBy: null, custody: null } })]));
    expect(t.greeted).toEqual([]);
  });

  it('a fan kept quiet (somebody pressed «Hi») gets no reminder, and the step is not spent: it comes once the quiet ends', () => {
    let quiet: number | null = NOW + minutes(30);
    const t = setup({ quiet: () => quiet });
    t.setTabs([tab('cs-home', FREE_ACC, [FREE_ACC])]);
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.toasts()).toEqual([]);
    quiet = null;
    t.reminder.handle(FREE, answer([item(minutes(4))]));
    expect(t.toasts().map(({ to }) => to)).toEqual(['cs-home']);
  });
});
