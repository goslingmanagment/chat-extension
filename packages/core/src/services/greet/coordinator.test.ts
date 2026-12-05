// The greeting reminders of every site, one coordinator (2026-12-06; the owner: «Hi» pressed in one tab, the same fan's
// toast still hung in the other, and «Назад» lived only in one site): a fan Hi'd, closed or greeted goes from every other
// tab and what comes of their next reminders; «Hi» handed to the tab of the fan's page by the click's own token, the
// other tabs' toasts after it; «Назад» to the tab it came from.

import { type GreetFrom, type HumanCause } from '@cg/contracts/ids';
import { TAB_EVENTS, type TabEventPayload, type TabEventType } from '@cg/contracts/tab-messages';
import { describe, expect, it } from 'vitest';

import { GREET_REMIND_UNTIL_MS } from '../../domain/newcomers/remind';
import { GREET_QUIET_AFTER_HI_MS, GREET_QUIET_SESSION_KEY, createGreetCoordinator, type GreetHostPort } from './coordinator';

const NOW = Date.UTC(2026, 11, 6, 12, 0, 0);
const PAGE = 11;
const FAN = '5005';
const CAUSE: HumanCause = { kind: 'click', actionToken: 'tok_0000000000000041' };
const FROM: GreetFrom = { tabSessionId: '00000000-0000-4000-8000-0000000000f1', pageId: 13, pageLabel: 'model-two' };
const FAN_CARD = { label: 'Ann', username: 'ann_new', avatarUrl: null, since: new Date(NOW - 4 * 60_000).toISOString() };

function setup(options: { readonly tabs?: readonly string[]; readonly focus?: boolean | (() => Promise<boolean>); readonly redeem?: boolean } = {}) {
  let now = NOW;
  let tabs = [...(options.tabs ?? ['cs-home', 'cs-vip', 'fy-1'])];
  const events: { readonly to: string | null; readonly type: TabEventType; readonly payload: unknown }[] = [];
  const focused: string[] = [];
  const redeemed: string[] = [];
  const store = new Map<string, unknown>();
  const coordinator = createGreetCoordinator({
    events: {
      emit(to, type, payload) {
        // Every event is what the tab's own schema takes.
        expect(TAB_EVENTS[type].payload.safeParse(payload).success).toBe(true);
        events.push({ to, type, payload });
      },
    },
    tabs: () => tabs,
    focus: (tabSessionId) => {
      focused.push(tabSessionId);
      return typeof options.focus === 'function' ? options.focus() : Promise.resolve(options.focus ?? true);
    },
    redeem: (tabSessionId) => {
      redeemed.push(tabSessionId);
      return options.redeem ?? true;
    },
    clock: { now: () => now },
    session: { get: (key) => Promise.resolve(store.get(key)), set: (key, value) => Promise.resolve(void store.set(key, structuredClone(value))) },
  });
  const withdrawn = (): (string | null)[] => events.filter((event) => event.type === 'greet.withdraw').map((event) => event.to);
  const starts = (): { readonly to: string | null; readonly start: TabEventPayload<'greet.start'> }[] =>
    events.filter((event) => event.type === 'greet.start').map((event) => ({ to: event.to, start: event.payload as TabEventPayload<'greet.start'> }));
  return { coordinator, events, withdrawn, starts, focused, redeemed, store, setTabs: (next: string[]) => (tabs = next), advance: (ms: number) => (now += ms) };
}

/** One site's part: the page's tab is `tab` (null — none), the click tab's page is FROM, the fan as shown. */
function port(tab: () => string | null, over: Partial<GreetHostPort> = {}): GreetHostPort {
  return {
    findPageTab: (pageId) => (pageId === PAGE || pageId === FROM.pageId ? ((id) => (id === null ? null : { tabSessionId: id, pageLabel: pageId === PAGE ? 'model-one' : FROM.pageLabel }))(tab()) : null),
    shownFan: (pageId, fanRef) => (pageId === PAGE && fanRef === FAN ? FAN_CARD : null),
    fromOf: (tabSessionId) => (tabSessionId === FROM.tabSessionId ? FROM : null),
    ...over,
  };
}

describe('withdraw: the fan’s toasts go from every other tab (2026-12-06)', () => {
  it('to every registered tab but the one it came from, out of sight ones too', () => {
    const t = setup();
    t.coordinator.withdraw({ pageId: PAGE, fanRef: FAN, exceptTab: 'cs-vip', reason: 'dismissed' });
    expect(t.withdrawn()).toEqual(['cs-home', 'fy-1']);
    expect(t.events[0]?.payload).toEqual({ pageId: PAGE, fanRef: FAN });
  });

  it('«Hi»: the fan’s next reminders keep quiet half an hour; greeted: an hour (the rest of the subscription’s); closed: not at all', () => {
    const t = setup();
    t.coordinator.withdraw({ pageId: PAGE, fanRef: FAN, reason: 'dismissed' });
    expect(t.coordinator.quietUntil(PAGE, FAN)).toBeNull();
    t.coordinator.withdraw({ pageId: PAGE, fanRef: FAN, reason: 'hi' });
    expect(t.coordinator.quietUntil(PAGE, FAN)).toBe(NOW + GREET_QUIET_AFTER_HI_MS);
    t.coordinator.withdraw({ pageId: PAGE, fanRef: FAN, reason: 'greeted' });
    expect(t.coordinator.quietUntil(PAGE, FAN)).toBe(NOW + GREET_REMIND_UNTIL_MS);
    // A later «Hi» never shortens what a greeting set.
    t.coordinator.withdraw({ pageId: PAGE, fanRef: FAN, reason: 'hi' });
    expect(t.coordinator.quietUntil(PAGE, FAN)).toBe(NOW + GREET_REMIND_UNTIL_MS);
    // Another fan, another page: not quiet.
    expect(t.coordinator.quietUntil(PAGE, '6006')).toBeNull();
    expect(t.coordinator.quietUntil(12, FAN)).toBeNull();
    t.advance(GREET_REMIND_UNTIL_MS);
    expect(t.coordinator.quietUntil(PAGE, FAN)).toBeNull();
  });

  it('the quiet is kept in storage.session for the next event page; a sign-out forgets it', async () => {
    const t = setup();
    t.coordinator.withdraw({ pageId: PAGE, fanRef: FAN, reason: 'hi' });
    await Promise.resolve();
    expect(t.store.get(GREET_QUIET_SESSION_KEY)).toEqual([[`${String(PAGE)}:${FAN}`, NOW + GREET_QUIET_AFTER_HI_MS]]);
    const next = createGreetCoordinator({ events: { emit: () => undefined }, tabs: () => [], focus: () => Promise.resolve(false), redeem: () => false, clock: { now: () => NOW + 60_000 }, session: { get: (key) => Promise.resolve(t.store.get(key)), set: () => Promise.resolve() } });
    await next.restore();
    expect(next.quietUntil(PAGE, FAN)).toBe(NOW + GREET_QUIET_AFTER_HI_MS);
    t.coordinator.forget();
    expect(t.coordinator.quietUntil(PAGE, FAN)).toBeNull();
  });
});

describe('handover: «Hi» of a reminder pressed in a tab that cannot greet the fan (2026-12-06, one request for every site)', () => {
  it('spends the click’s token, brings the page’s tab forward, hands it the click with the page’s label, the tab it came from and the fan as shown; then the other tabs’ toasts go', async () => {
    const t = setup({ tabs: ['cs-home', 'cs-vip', FROM.tabSessionId] });
    t.coordinator.register(port(() => 'cs-home'));
    expect(await t.coordinator.handover({ pageId: PAGE, fanRef: FAN, tabSessionId: FROM.tabSessionId, cause: CAUSE })).toBe(true);
    expect(t.redeemed).toEqual([FROM.tabSessionId]);
    expect(t.focused).toEqual(['cs-home']);
    expect(t.starts()).toEqual([{ to: 'cs-home', start: { pageId: PAGE, fanRef: FAN, pageLabel: 'model-one', from: FROM, fan: FAN_CARD } }]);
    // greet.start first, then the withdrawal everywhere but the tab that greets.
    expect(t.events.map((event) => `${event.type}→${String(event.to)}`)).toEqual(['greet.start→cs-home', 'greet.withdraw→cs-vip', `greet.withdraw→${FROM.tabSessionId}`]);
    expect(t.coordinator.quietUntil(PAGE, FAN)).toBe(NOW + GREET_QUIET_AFTER_HI_MS);
  });

  it('the first site whose answer is not «not mine» names the tab; without a shown fan or a known origin the click still goes over', async () => {
    const t = setup();
    t.coordinator.register({ findPageTab: () => null, shownFan: () => null, fromOf: () => null });
    t.coordinator.register(port(() => 'cs-vip', { shownFan: () => null, fromOf: () => null }));
    expect(await t.coordinator.handover({ pageId: PAGE, fanRef: FAN, tabSessionId: 'fy-1', cause: CAUSE })).toBe(true);
    expect(t.starts()).toEqual([{ to: 'cs-vip', start: { pageId: PAGE, fanRef: FAN, pageLabel: 'model-one' } }]);
  });

  it('a refused token hands nothing over and brings nothing forward', async () => {
    const t = setup({ redeem: false });
    t.coordinator.register(port(() => 'cs-home'));
    expect(await t.coordinator.handover({ pageId: PAGE, fanRef: FAN, tabSessionId: 'fy-1', cause: CAUSE })).toBe(false);
    expect(t.focused).toEqual([]);
    expect(t.events).toEqual([]);
  });

  it('no tab of the page, the tab it came from itself, or a tab the browser could not bring forward: nothing is handed over', async () => {
    const none = setup();
    none.coordinator.register(port(() => null));
    expect(await none.coordinator.handover({ pageId: PAGE, fanRef: FAN, tabSessionId: 'fy-1', cause: CAUSE })).toBe(false);
    const self = setup();
    self.coordinator.register(port(() => 'fy-1'));
    expect(await self.coordinator.handover({ pageId: PAGE, fanRef: FAN, tabSessionId: 'fy-1', cause: CAUSE })).toBe(false);
    expect(self.focused).toEqual([]);
    const stuck = setup({ focus: false });
    stuck.coordinator.register(port(() => 'cs-home'));
    expect(await stuck.coordinator.handover({ pageId: PAGE, fanRef: FAN, tabSessionId: 'fy-1', cause: CAUSE })).toBe(false);
    for (const t of [none, self, stuck]) expect(t.events).toEqual([]);
  });

  it('a sign-out, or the page no longer greeting (its «Новые» switched off), while the tab was coming forward: nothing is handed over', async () => {
    let release: (focused: boolean) => void = () => undefined;
    const held = setup({ focus: () => new Promise<boolean>((resolve) => (release = resolve)) });
    held.coordinator.register(port(() => 'cs-home'));
    const going = held.coordinator.handover({ pageId: PAGE, fanRef: FAN, tabSessionId: 'fy-1', cause: CAUSE });
    held.coordinator.forget();
    release(true);
    expect(await going).toBe(false);
    expect(held.events).toEqual([]);
    let on = true;
    const off = setup({ focus: () => Promise.resolve().then(() => ((on = false), true)) });
    off.coordinator.register(port(() => (on ? 'cs-home' : null)));
    expect(await off.coordinator.handover({ pageId: PAGE, fanRef: FAN, tabSessionId: 'fy-1', cause: CAUSE })).toBe(false);
    expect(off.focused).toEqual(['cs-home']);
    expect(off.events).toEqual([]);
  });

  it('a site whose module stopped answers no more', async () => {
    const t = setup();
    const off = t.coordinator.register(port(() => 'cs-home'));
    off();
    expect(await t.coordinator.handover({ pageId: PAGE, fanRef: FAN, tabSessionId: 'fy-1', cause: CAUSE })).toBe(false);
  });
});

describe('back: «Назад в …» of the card a handed-over «Hi» brought (2026-12-06, every site)', () => {
  it('the tab it came from, by the click’s token', async () => {
    const t = setup({ tabs: ['cs-home', FROM.tabSessionId] });
    t.coordinator.register(port(() => 'fy-2'));
    expect(await t.coordinator.back({ from: FROM, tabSessionId: 'cs-home', cause: CAUSE })).toBe(true);
    expect(t.redeemed).toEqual(['cs-home']);
    expect(t.focused).toEqual([FROM.tabSessionId]);
  });

  it('that document gone (reloaded, closed): the page’s tab; none — false', async () => {
    const t = setup({ tabs: ['cs-home', 'fy-2'] });
    t.coordinator.register(port(() => 'fy-2'));
    expect(await t.coordinator.back({ from: FROM, tabSessionId: 'cs-home', cause: CAUSE })).toBe(true);
    expect(t.focused).toEqual(['fy-2']);
    const gone = setup({ tabs: ['cs-home'] });
    gone.coordinator.register(port(() => null));
    expect(await gone.coordinator.back({ from: FROM, tabSessionId: 'cs-home', cause: CAUSE })).toBe(false);
  });

  it('a refused token brings nothing forward', async () => {
    const t = setup({ tabs: ['cs-home', FROM.tabSessionId], redeem: false });
    t.coordinator.register(port(() => 'fy-2'));
    expect(await t.coordinator.back({ from: FROM, tabSessionId: 'cs-home', cause: CAUSE })).toBe(false);
    expect(t.focused).toEqual([]);
  });
});
