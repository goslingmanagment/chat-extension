// The shift's greeting backlog in the background (2026-12-06): the poll reads up to three pages of a page's «Новые» for
// it with the sound and the reminder off, only the first page reaches them; the count goes to ChatSpace's tabs and
// follows the clock; a page no longer open goes from it; a shift starts after an hour with no input in any working
// tab, and its ONE summary goes to the ChatSpace tab on screen — never two for two tabs typed in at once, never after a
// restart, a first input ever or work in Fansly.

import { type AudienceNewItem, type AudienceNewPage } from '@cg/contracts/hub';
import { type HostKind } from '@cg/contracts/ids';
import { type BackgroundToast, type NewcomersBacklog, type TabEventPayload, type TabEventType } from '@cg/contracts/tab-messages';
import { describe, expect, it } from 'vitest';

import { type KeyValueStore, type TimerHandle } from '../ports';
import { type TabPresence } from '../presence';
import { BACKLOG_ACTIVE_KEY_PREFIX, BACKLOG_SHOWN_KEY_PREFIX, backlogScopeKey, createGreetBacklog } from './newcomers-backlog';
import { createSubscriberPoller, readBacklogPages, type SubscriberPage } from './subscribers';

const NOW = Date.UTC(2026, 11, 6, 12, 0, 0);
const HOUR = 3_600_000;
const iso = (ms: number): string => new Date(ms).toISOString();

const FREE: SubscriberPage = { pageId: 11, pageLabel: 'model-one', title: 'Model One', platform: 'onlyfans', platformAccountId: '3003' };
const VIP: SubscriberPage = { pageId: 12, pageLabel: 'model-one-vip', title: 'Model One', platform: 'onlyfans', platformAccountId: '3004' };
const SCOPE = { hubOrigin: 'https://hub.example', userId: 7 };
const KEY = backlogScopeKey(SCOPE);

function item(fanRef: string, agoMs: number, now = NOW): AudienceNewItem {
  return {
    eventRef: `evt-${fanRef}`,
    fanRef,
    username: null,
    displayName: null,
    kind: 'new',
    trial: false,
    subscribedAt: iso(now - agoMs),
    subscribedAtSource: 'notification',
    status: { isSubscriber: true, subscriptionStatus: 'active', endsAt: null, asOf: null, source: 'webhook' },
    thread: { lastMessageAt: null, lastFanMessageAt: null, lastModelMessageAt: null, storedMessageCount: 0, coverage: 'complete', backfillComplete: true },
    claim: { greeting: 'none', lease: 'none', heldBy: null, custody: null },
  };
}

function answer(items: readonly AudienceNewItem[], nextCursor: string | null = null, now = NOW, coverage = 'complete'): AudienceNewPage {
  return {
    pageLabel: 'model-one',
    window: { hours: 48, from: iso(now - 48 * HOUR), to: iso(now), snapshotAt: iso(now) },
    serverNow: iso(now),
    coverage: { state: coverage, deliveryFrontier: null, lastAudienceSweepAt: null, reasons: [] },
    unknownCount: 0,
    welcomeTemplate: null,
    items: [...items],
    nextCursor,
  };
}

/** A clock whose timers run when told; `mono` never jumps. */
function fakeClock() {
  let now = NOW;
  let mono = 1_000;
  let next = 1;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    now: () => now,
    mono: () => mono,
    setTimer(ms: number, fn: () => void): TimerHandle {
      const id = next++;
      timers.set(id, { at: mono + ms, fn });
      return id;
    },
    clearTimer(handle: TimerHandle) {
      timers.delete(handle);
    },
    advance(ms: number) {
      now += ms;
      mono += ms;
      for (const [id, timer] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
        if (timer.at > mono) continue;
        timers.delete(id);
        timer.fn();
      }
    },
  };
}

function store(initial: Record<string, unknown> = {}): KeyValueStore & { readonly data: Map<string, unknown>; writes: number } {
  const data = new Map(Object.entries(initial));
  const kv = {
    data,
    writes: 0,
    get: (key: string) => Promise.resolve(data.get(key)),
    set: (key: string, value: unknown) => {
      kv.writes += 1;
      data.set(key, value);
      return Promise.resolve();
    },
  };
  return kv;
}

function tab(tabSessionId: string, over: Partial<TabPresence> = {}): TabPresence {
  return { tabSessionId, chat: null, chatKey: null, routeEpoch: 1, visible: true, focused: false, accounts: [], routeAccount: null, fanLabel: null, fanUsername: null, lastInputAt: null, routeName: 'chat', coverage: [], socket: null, updatedAt: NOW, ...over } as TabPresence;
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
};

interface Sent {
  readonly to: string | null;
  readonly type: TabEventType;
  readonly payload: unknown;
}

function world(options: { readonly local?: Record<string, unknown>; readonly pages?: SubscriberPage[]; readonly answers?: Map<number, AudienceNewPage> } = {}) {
  const clock = fakeClock();
  const sent: Sent[] = [];
  const tabs: TabPresence[] = [];
  const hosts = new Map<string, HostKind>();
  const local = store(options.local);
  const session = store();
  let pages = options.pages ?? [FREE, VIP];
  const answers = options.answers ?? new Map<number, AudienceNewPage>();
  let refreshes = 0;
  let ids = 0;
  const backlog = createGreetBacklog({
    clock: { now: clock.now, setTimer: (ms, fn) => clock.setTimer(ms, fn), clearTimer: (handle) => clock.clearTimer(handle) },
    monotonic: clock.mono,
    ids: { uuid: () => `00000000-0000-4000-8000-${String(++ids).padStart(12, '0')}` },
    pages: () => pages,
    presence: { tabs: () => tabs },
    tabs: () => tabs.filter((entry) => hosts.get(entry.tabSessionId) === 'chatspace').map((entry) => entry.tabSessionId),
    works: (id) => hosts.get(id) === 'chatspace' || hosts.get(id) === 'fansly-web',
    events: {
      emit<T extends TabEventType>(to: string | null, type: T, payload: TabEventPayload<T>) {
        sent.push({ to, type, payload });
      },
    },
    scope: () => SCOPE,
    refresh: async (pageIds) => {
      refreshes += 1;
      for (const page of pages) {
        const found = answers.get(page.pageId);
        if (found !== undefined && (pageIds === undefined || pageIds.includes(page.pageId))) backlog.feed.handle(page, [found], true);
      }
      await Promise.resolve();
    },
    local,
    session,
  });
  return {
    backlog,
    clock,
    sent,
    local,
    session,
    refreshes: () => refreshes,
    setPages(next: SubscriberPage[]) {
      pages = next;
    },
    open(id: string, host: HostKind, over: Partial<TabPresence> = {}) {
      hosts.set(id, host);
      const at = tabs.findIndex((entry) => entry.tabSessionId === id);
      const next = tab(id, over);
      if (at < 0) tabs.push(next);
      else tabs[at] = next;
    },
    toasts: () => sent.filter((entry) => entry.type === 'toast').map((entry) => ({ to: entry.to, toast: (entry.payload as { toast: BackgroundToast }).toast })),
    counts: () => sent.filter((entry) => entry.type === 'newcomers.backlog').map((entry) => ({ to: entry.to, backlog: (entry.payload as { backlog: NewcomersBacklog | null }).backlog })),
  };
}

describe('readBacklogPages', () => {
  it('follows the cursor while the day goes on, up to three pages', async () => {
    const asked: string[] = [];
    const next = (cursor: string): Promise<AudienceNewPage> => {
      asked.push(cursor);
      return Promise.resolve(answer([item(`n${cursor}`, 3 * HOUR)], `${cursor}+`));
    };
    const walked = await readBacklogPages(answer([item('1', 2 * HOUR)], 'c'), next);
    expect(asked).toEqual(['c', 'c+']);
    expect(walked).toMatchObject({ whole: false });
    expect(walked.answers).toHaveLength(3);
  });

  it('stops at the list’s end, or once its last row is older than the day and some slack', async () => {
    expect((await readBacklogPages(answer([item('1', 2 * HOUR)], null), () => Promise.reject(new Error('asked')))).whole).toBe(true);
    const past = await readBacklogPages(answer([item('1', 2 * HOUR), item('2', 24 * HOUR + 11 * 60_000)], 'c'), () => Promise.reject(new Error('asked')));
    expect(past).toMatchObject({ whole: true });
    expect(past.answers).toHaveLength(1);
  });

  it('a next page that fails leaves the count a lower bound', async () => {
    const walked = await readBacklogPages(answer([item('1', 2 * HOUR)], 'c'), () => Promise.reject(new Error('down')));
    expect(walked).toMatchObject({ whole: false });
    expect(walked.answers).toHaveLength(1);
  });
});

describe('the poll and the backlog', () => {
  it('reads the backlog’s pages with the sound and the reminder off; only the first page reaches the reminder', async () => {
    const clock = fakeClock();
    const reads: (string | null)[] = [];
    const handled: { pageId: number; answers: number; whole: boolean }[] = [];
    const reminded: number[] = [];
    let remind = false;
    const poller = createSubscriberPoller({
      clock: { now: clock.now, setTimer: (ms, fn) => clock.setTimer(ms, fn), clearTimer: (handle) => clock.clearTimer(handle) },
      pages: () => [FREE],
      read: (_page, _hours, cursor) => {
        reads.push(cursor ?? null);
        return Promise.resolve(cursor === null || cursor === undefined ? answer([item('1', 2 * HOUR)], 'c1') : answer([item('2', 30 * HOUR)], null));
      },
      presence: { listeningTabs: () => 1, accounts: () => [{ host: 'chatspace', hostAccountId: '1001', platform: 'onlyfans', platformAccountId: '3003', username: null, displayName: null }] },
      enabled: () => false,
      sink: { handleSubscribers: () => Promise.resolve([]) },
      rows: { enabled: () => remind, handle: (_page, first) => reminded.push(first.items.length) },
      backlog: { enabled: () => true, pages: () => [FREE], handle: (page, answers, whole) => handled.push({ pageId: page.pageId, answers: answers.length, whole }), failed: () => undefined },
    });
    await poller.tick();
    expect(reads).toEqual([null, 'c1']);
    expect(handled).toEqual([{ pageId: 11, answers: 2, whole: true }]);
    expect(reminded).toEqual([]);
    remind = true;
    await poller.tick();
    expect(reminded).toEqual([1]);
  });
});

describe('the count', () => {
  it('goes to ChatSpace’s tabs by page, follows the clock, and drops a page no longer open', () => {
    const w = world();
    w.open('cs', 'chatspace');
    w.open('fs', 'fansly-web');
    w.backlog.feed.handle(FREE, [answer([item('1', 2 * HOUR), item('2', 23 * HOUR + 50 * 60_000), item('3', 10 * 60_000)])], true);
    w.backlog.feed.handle(VIP, [answer([item('4', 5 * HOUR)], null, NOW, 'partial')], true);
    expect(w.backlog.state()).toEqual({
      total: 3,
      quiet: 3,
      complete: false,
      pages: [
        { pageId: 11, pageLabel: 'model-one', total: 2, quiet: 2, complete: true },
        { pageId: 12, pageLabel: 'model-one-vip', total: 1, quiet: 1, complete: false },
      ],
    });
    expect(new Set(w.counts().map((entry) => entry.to))).toEqual(new Set(['cs']));
    // Offline: the fan near the day's edge goes, the young one comes once past the hour, no read needed.
    w.clock.advance(15 * 60_000);
    expect(w.backlog.state()?.pages.find((page) => page.pageId === 11)).toMatchObject({ total: 1 });
    w.clock.advance(60 * 60_000);
    expect(w.backlog.state()?.pages.find((page) => page.pageId === 11)).toMatchObject({ total: 2 });
    expect(w.counts().at(-1)?.backlog?.pages.find((page) => page.pageId === 11)).toMatchObject({ total: 2 });
    // The VIP account's tab closed: its page goes from the count at once.
    w.setPages([FREE]);
    w.backlog.sync();
    expect(w.counts().at(-1)?.backlog?.pages.map((page) => page.pageId)).toEqual([11]);
    w.backlog.forget();
    expect(w.counts().at(-1)?.backlog).toBeNull();
  });

  it('a failed read keeps what it knew as a lower bound', () => {
    const w = world();
    w.backlog.feed.handle(FREE, [answer([item('1', 2 * HOUR)])], true);
    w.backlog.feed.failed(FREE);
    expect(w.backlog.state()).toMatchObject({ total: 1, complete: false });
  });

  it('reads the page again shortly after a fan was greeted, once for a burst', async () => {
    const w = world({ answers: new Map([[11, answer([])]]) });
    w.backlog.soon(11);
    w.backlog.soon(11);
    w.clock.advance(1_999);
    expect(w.refreshes()).toBe(0);
    w.clock.advance(1);
    await flush();
    expect(w.refreshes()).toBe(1);
  });
});

describe('the shift summary', () => {
  const waiting = new Map([
    [11, answer([item('1', 2 * HOUR), item('2', 3 * HOUR)])],
    [12, answer([item('3', 4 * HOUR)])],
  ]);

  it('after an hour with no input: one summary in the ChatSpace tab on screen, the shift marked', async () => {
    const w = world({ local: { [BACKLOG_ACTIVE_KEY_PREFIX + KEY]: NOW - 2 * HOUR }, answers: waiting });
    w.open('cs', 'chatspace', { lastInputAt: NOW, focused: true });
    w.backlog.activity('cs');
    await flush();
    expect(w.refreshes()).toBe(1);
    const toasts = w.toasts();
    expect(toasts).toHaveLength(1);
    expect(toasts[0]?.to).toBe('cs');
    expect(toasts[0]?.toast).toMatchObject({ scope: 'newcomers.backlog.summary', backlog: { total: 3, complete: true } });
    expect(w.local.data.get(BACKLOG_ACTIVE_KEY_PREFIX + KEY)).toBe(NOW);
    expect(w.session.data.get(BACKLOG_SHOWN_KEY_PREFIX + KEY)).toBe(NOW);
  });

  it('two ChatSpace tabs typed in at once show ONE summary', async () => {
    const w = world({ local: { [BACKLOG_ACTIVE_KEY_PREFIX + KEY]: NOW - 2 * HOUR }, answers: waiting });
    w.open('a', 'chatspace', { lastInputAt: NOW });
    w.open('b', 'chatspace', { lastInputAt: NOW + 5 });
    w.backlog.activity('a');
    w.backlog.activity('b');
    await flush();
    // Their next reports (the keepalive) find the shift going.
    w.backlog.activity('a');
    w.backlog.activity('b');
    await flush();
    expect(w.toasts()).toHaveLength(1);
  });

  it('a restart two minutes on, a reload: no summary', async () => {
    const w = world({ local: { [BACKLOG_ACTIVE_KEY_PREFIX + KEY]: NOW - 2 * 60_000 }, answers: waiting });
    w.open('cs', 'chatspace', { lastInputAt: NOW });
    w.backlog.activity('cs');
    await flush();
    expect(w.toasts()).toEqual([]);
    expect(w.refreshes()).toBe(0);
  });

  it('the first input ever only starts the record', async () => {
    const w = world({ answers: waiting });
    w.open('cs', 'chatspace', { lastInputAt: NOW });
    w.backlog.activity('cs');
    await flush();
    expect(w.toasts()).toEqual([]);
    expect(w.local.data.get(BACKLOG_ACTIVE_KEY_PREFIX + KEY)).toBe(NOW);
  });

  it('work in Fansly keeps the shift going; the summary of a shift begun there waits for ChatSpace on screen', async () => {
    const w = world({ local: { [BACKLOG_ACTIVE_KEY_PREFIX + KEY]: NOW - 2 * HOUR }, answers: waiting });
    w.open('cs', 'chatspace', { visible: false, lastInputAt: null });
    w.open('fs', 'fansly-web', { lastInputAt: NOW });
    w.backlog.activity('fs');
    await flush();
    expect(w.toasts()).toEqual([]);
    // Back to ChatSpace: the summary of this shift, once.
    w.open('cs', 'chatspace', { visible: true, lastInputAt: null });
    w.backlog.activity('cs');
    w.backlog.activity('cs');
    expect(w.toasts().map((entry) => entry.to)).toEqual(['cs']);
    // Fansly input a little later is the same shift.
    w.clock.advance(5 * 60_000);
    w.open('fs', 'fansly-web', { lastInputAt: NOW + 5 * 60_000 });
    w.backlog.activity('fs');
    await flush();
    expect(w.toasts()).toHaveLength(1);
  });

  it('nobody waiting and the count whole: the shift starts quietly; not whole: nothing is said, nothing marked', async () => {
    const quiet = world({ local: { [BACKLOG_ACTIVE_KEY_PREFIX + KEY]: NOW - 2 * HOUR }, answers: new Map([[11, answer([])], [12, answer([])]]) });
    quiet.open('cs', 'chatspace', { lastInputAt: NOW });
    quiet.backlog.activity('cs');
    await flush();
    expect(quiet.toasts()).toEqual([]);
    expect(quiet.session.data.get(BACKLOG_SHOWN_KEY_PREFIX + KEY)).toBe(NOW);

    const partial = world({ local: { [BACKLOG_ACTIVE_KEY_PREFIX + KEY]: NOW - 2 * HOUR }, answers: new Map([[11, answer([], null, NOW, 'partial')]]) });
    partial.open('cs', 'chatspace', { lastInputAt: NOW });
    partial.backlog.activity('cs');
    await flush();
    expect(partial.toasts()).toEqual([]);
    expect(partial.session.data.has(BACKLOG_SHOWN_KEY_PREFIX + KEY)).toBe(false);
  });

  it('the last input is written at most once a minute', async () => {
    const w = world({ local: { [BACKLOG_ACTIVE_KEY_PREFIX + KEY]: NOW - 10 * 60_000 } });
    w.open('cs', 'chatspace', { lastInputAt: NOW });
    w.backlog.activity('cs');
    await flush();
    w.open('cs', 'chatspace', { lastInputAt: NOW + 20_000 });
    w.backlog.activity('cs');
    await flush();
    expect(w.local.writes).toBe(1);
    w.open('cs', 'chatspace', { lastInputAt: NOW + 61_000 });
    w.backlog.activity('cs');
    await flush();
    expect(w.local.writes).toBe(2);
  });

  it('a second break in the same browser session still shows a summary even if the first shift had no later write', async () => {
    const w = world({ local: { [BACKLOG_ACTIVE_KEY_PREFIX + KEY]: NOW - 2 * HOUR }, answers: waiting });
    w.open('cs', 'chatspace', { lastInputAt: NOW, focused: true });
    w.backlog.activity('cs');
    await flush();
    await flush();
    expect(w.toasts()).toHaveLength(1);
    // Away for >1 h without another throttled write (lastActiveAt === summaryShownAt === NOW), same browser session.
    w.clock.advance(65 * 60_000);
    w.open('cs', 'chatspace', { lastInputAt: NOW + 65 * 60_000, focused: true });
    w.backlog.activity('cs');
    await flush();
    await flush();
    expect(w.toasts()).toHaveLength(2);
  });
});
