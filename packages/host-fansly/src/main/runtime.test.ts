// Fansly's MAIN world as a whole against a page-like window (docs/project-unite/
// architecture.md §5.1–§5.4, §6): the boot of host-kit with Fansly's runtime,
// its Proxies over the page's WebSocket and XMLHttpRequest, its listeners on
// the page's own instances, and the stream it sends — received by the shared
// isolated client over Fansly's own schemas (validate.ts), so every batch
// here passed the checks the isolated side makes. The constructors are fakes
// with the natives' shape (Node has no XMLHttpRequest; src/testing/fake-page.ts); Firefox's own natives,
// the stand and the FBuddy-like neighbour are the e2e's
// (packages/testing/e2e/specs/suite-fansly-tap.e2e.ts).

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  CREATOR,
  FAN,
  GROUP,
  SOCKET,
  API,
  FakeXMLHttpRequest,
  type FakeWebSocket as WebSocket,
  connect as connectTo,
  newMessage,
  ok,
  page,
  request,
  session,
  settle,
  type Connected,
  type PageWindow,
} from '../testing/fake-page';

const cleanups: Array<() => void> = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  vi.restoreAllMocks();
});

const connect = (win: PageWindow, options: { acking?: boolean; start?: boolean } = {}): Promise<Connected> => connectTo(win, cleanups, options);

const coverage = (c: Connected): unknown[] => c.events().filter((e) => e.t === 'fx.coverage').map((e) => e.p);

describe('[SN-017] [EX-007] [host:fansly] the Proxies over the page’s constructors (FS-WS-1)', () => {
  it('[SP-037] a passive group lookup names only a direct conversation of the requested creator and fan', async () => {
    const c = await connect(page());
    request(c.win, `${API}/account/me`).respond(200, ok({ account: { id: CREATOR } }));
    request(c.win, `${API}/messaging/groups`).respond(200, ok({ data: [], aggregationData: { groups: [{ id: GROUP, type: 1, users: [{ userId: CREATOR }, { userId: FAN }] }] } }));
    await settle();
    expect(await c.client.request('fx.groupForFan', { creatorId: CREATOR, fanId: FAN })).toEqual({ groupId: GROUP });
    expect(await c.client.request('fx.groupForFan', { creatorId: '999', fanId: FAN })).toEqual({ groupId: null });
    expect(await c.client.request('fx.groupForFan', { creatorId: CREATOR, fanId: '999' })).toEqual({ groupId: null });
    request(c.win, `${API}/group/${GROUP}/`).respond(200, ok({ id: GROUP, type: 1, users: [{ userId: CREATOR }, { userId: FAN }, { userId: '999' }] }));
    await settle();
    expect(await c.client.request('fx.groupForFan', { creatorId: CREATOR, fanId: FAN })).toEqual({ groupId: null });
  });
});

describe('[SN-020] [host:fansly] the tap’s counts and completeness (FS-WS-5)', () => {
  it('[FS-WS-5] a new socket and the end of one make every chat unknown; t:1 confirms only the newest socket', async () => {
    const c = await connect(page());
    const first = new c.win.WebSocket(SOCKET) as unknown as WebSocket;
    first.receive(session);
    first.drop();
    const second = new c.win.WebSocket(SOCKET) as unknown as WebSocket;
    // A late frame of the old socket: its message still counts, its t:1 confirms nothing.
    first.receive(session);
    first.receive(newMessage('700000000000000108'));
    await settle();
    expect(coverage(c)).toEqual([
      { groupIds: 'all', state: 'unknown', reason: 'socket' },
      { groupIds: 'all', state: 'unknown', reason: 'socket' },
      { groupIds: 'all', state: 'unknown', reason: 'socket' },
    ]);
    expect((await c.state()).socket).toEqual({ epoch: 2, confirmed: false });
    second.receive(session);
    await settle();
    expect((await c.state()).socket).toEqual({ epoch: 2, confirmed: true });
    expect(c.events().filter((e) => e.t === 'fx.incoming')).toHaveLength(1);
  });
});

describe('[host:fansly] the legacy profile statistics: Direct rows of a bucket summed at `load` (profile-stats.ts)', () => {
  const STATS = `${API}/it/amoie/stats?from=1790000000000&to=1790172800000`;
  const T0 = 1_790_000_000_000;
  const row = (type: number, views: number, uniqueViewers: number): Record<string, number> => ({ type, views, uniqueViewers, interactionTime: 0 });
  const series = (stats: Array<Record<string, number>>): string => ok({ dataset: { profileDatapoints: [{ timestamp: T0, stats }], datapoints: [] }, aggregationData: {} });
  const MIXED = series([row(10000, 2, 2), row(10001, 6, 5), row(10011, 4, 3)]);
  const FOLDED = JSON.parse(series([row(10000, 2, 2), row(10001, 10, 8)])) as unknown;
  const own = (xhr: FakeXMLHttpRequest): PropertyDescriptor | undefined => Reflect.getOwnPropertyDescriptor(xhr, 'response');

  /** The page's request as its Angular client makes it: `responseType = 'text'`, its `load` listener added after `new`. */
  const angular = (win: PageWindow, url = STATS, type: XMLHttpRequestResponseType = 'text'): { xhr: FakeXMLHttpRequest; read: () => { angular: unknown; fbuddy: string | null; ownAtLoad: boolean } | null } => {
    const xhr = new win.XMLHttpRequest() as unknown as FakeXMLHttpRequest;
    let seen: { angular: unknown; fbuddy: string | null; ownAtLoad: boolean } | null = null;
    xhr.open('GET', url);
    xhr.responseType = type;
    xhr.addEventListener('load', () => {
      const text = type === '' || type === 'text' ? xhr.responseText : null;
      seen = { angular: typeof xhr.response === 'undefined' ? text : xhr.response, fbuddy: text, ownAtLoad: own(xhr) !== undefined };
    });
    xhr.send();
    return { xhr, read: () => seen };
  };

  it('the page reads the folded answer in `response`, FBuddy the server’s in `responseText`; nothing of ours after `loadend`', async () => {
    const c = await connect(page());
    const { xhr, read } = angular(c.win);
    xhr.respond(200, MIXED);
    const seen = read();
    expect(JSON.parse(seen?.angular as string)).toEqual(FOLDED);
    expect(seen?.fbuddy).toBe(MIXED);
    expect(seen?.ownAtLoad).toBe(true);
    expect(own(xhr)).toBeUndefined();
    expect(xhr.response).toBe(MIXED);
    expect(xhr.responseText).toBe(MIXED);
  });

  it('the page opens the request again inside its `load`: our `response` is gone before `open()` returns, and so is our `readystatechange`', async () => {
    const c = await connect(page());
    const removed = vi.spyOn(EventTarget.prototype, 'removeEventListener');
    const xhr = new c.win.XMLHttpRequest() as unknown as FakeXMLHttpRequest;
    let atLoad: unknown = null;
    let afterOpen: unknown = 'not yet';
    xhr.open('GET', STATS);
    xhr.addEventListener('load', () => {
      if (afterOpen !== 'not yet') return;
      atLoad = own(xhr)?.value;
      xhr.open('GET', STATS);
      afterOpen = own(xhr);
    });
    xhr.send();
    xhr.respond(200, MIXED);
    expect(JSON.parse(atLoad as unknown as string)).toEqual(FOLDED);
    // Taken off inside `open()`, by our `readystatechange` (below DONE), which went with it.
    expect(afterOpen).toBeUndefined();
    expect(removed.mock.calls.filter(([type]) => type === 'readystatechange')).toHaveLength(1);
    removed.mockClear();
    expect(xhr.response).toBe(MIXED);
    // The reopened request is folded again on its own answer, and released at its own `loadend`.
    xhr.send();
    let again: unknown = null;
    xhr.addEventListener('load', () => {
      again = xhr.response;
    });
    xhr.respond(200, MIXED);
    expect(JSON.parse(again as unknown as string)).toEqual(FOLDED);
    expect(own(xhr)).toBeUndefined();
    expect(removed.mock.calls.filter(([type]) => type === 'readystatechange')).toHaveLength(1);
  });

  it('another address, a status other than 2xx with a body, 204, a binary or JSON type, an answer with nothing to sum: no own `response`', async () => {
    const parse = vi.spyOn(JSON, 'parse');
    const c = await connect(page());
    const cases: Array<{ url: string; status: number; type: XMLHttpRequestResponseType; body: string; parsed: boolean }> = [
      { url: `${API}/it/amoie/statsnew`, status: 200, type: 'text', body: MIXED, parsed: false },
      { url: `https://elsewhere.example/api/v1/it/amoie/stats`, status: 200, type: 'text', body: MIXED, parsed: false },
      { url: `${API}/account/wallets`, status: 200, type: 'text', body: MIXED, parsed: false },
      { url: STATS, status: 500, type: 'text', body: MIXED, parsed: false },
      { url: STATS, status: 204, type: 'text', body: MIXED, parsed: false },
      { url: STATS, status: 200, type: 'arraybuffer', body: MIXED, parsed: false },
      { url: STATS, status: 200, type: 'json', body: MIXED, parsed: false },
      { url: STATS, status: 200, type: 'text', body: series([row(10001, 6, 5), row(10000, 4, 3)]), parsed: true },
    ];
    for (const one of cases) {
      const { xhr, read } = angular(c.win, one.url, one.type);
      parse.mockClear();
      xhr.respond(one.status, one.body);
      expect(read()?.ownAtLoad, one.url).toBe(false);
      expect(own(xhr)).toBeUndefined();
      expect(parse.mock.calls.length > 0, `${one.url} ${String(one.status)} ${one.type}`).toBe(one.parsed);
    }
  });

  it('a neighbour’s own `response` is never overwritten, nor taken off when it replaced ours during `load`', async () => {
    const c = await connect(page());
    // Set before `load`: ours keeps out.
    const before = angular(c.win);
    Reflect.defineProperty(before.xhr, 'response', { value: 'theirs', configurable: true });
    before.xhr.respond(200, MIXED);
    expect(before.read()?.angular).toBe('theirs');
    expect(own(before.xhr)?.value).toBe('theirs');
    // Replaced during `load`, with another text or with ours under other attributes: left as the neighbour made it.
    for (const replace of [(folded: unknown) => ({ value: `${String(folded)} `, configurable: true }), (folded: unknown) => ({ value: folded, configurable: true, writable: true }), (folded: unknown) => ({ value: folded, configurable: true, enumerable: true })]) {
      const xhr = new c.win.XMLHttpRequest() as unknown as FakeXMLHttpRequest;
      xhr.open('GET', STATS);
      xhr.responseType = 'text';
      let made: PropertyDescriptor | null = null;
      xhr.addEventListener('load', () => {
        made = replace(own(xhr)?.value);
        Reflect.defineProperty(xhr, 'response', made);
      });
      xhr.send();
      xhr.respond(200, MIXED);
      expect(own(xhr)).toEqual({ writable: false, enumerable: false, ...(made as unknown as PropertyDescriptor) });
    }
  });

  it('the prototype’s `open`, `send` and `response` stay the page’s', async () => {
    const proto = FakeXMLHttpRequest.prototype;
    const { open, send } = proto;
    const getter = Reflect.getOwnPropertyDescriptor(proto, 'response');
    const c = await connect(page());
    const { xhr } = angular(c.win);
    xhr.respond(200, MIXED);
    expect(proto.open).toBe(open);
    expect(proto.send).toBe(send);
    expect(Reflect.getOwnPropertyDescriptor(proto, 'response')).toEqual(getter);
    expect(Reflect.ownKeys(xhr).includes('response')).toBe(false);
  });

  it('the old extension (from the start, or shown up between `loadstart` and `load`) and `dispose()`: no fold', async () => {
    const legacy = page();
    Reflect.set(legacy, Symbol.for('chatgoose.socketTap'), true);
    const old = await connect(legacy, { start: false });
    const first = angular(old.win);
    first.xhr.respond(200, MIXED);
    expect(first.read()?.ownAtLoad).toBe(false);

    const c = await connect(page());
    const late = angular(c.win);
    Reflect.set(c.win, Symbol.for('chatgoose.socketTap'), true);
    late.xhr.respond(200, MIXED);
    expect(late.read()?.ownAtLoad).toBe(false);
    expect(late.read()?.angular).toBe(MIXED);

    const d = await connect(page());
    const gone = angular(d.win);
    d.main.dispose();
    gone.xhr.respond(200, MIXED);
    expect(gone.read()?.ownAtLoad).toBe(false);
  });

  it('a fold already made is taken off at `loadend` when MAIN is disposed or stands down during the page’s `load`', async () => {
    for (const stop of [(c: Connected) => c.main.dispose(), (c: Connected) => Reflect.set(c.win, Symbol.for('chatgoose.socketTap'), true)]) {
      const c = await connect(page());
      const { xhr, read } = angular(c.win);
      xhr.addEventListener('load', () => stop(c));
      xhr.respond(200, MIXED);
      expect(read()?.ownAtLoad).toBe(true);
      expect(own(xhr)).toBeUndefined();
    }
  });
});
