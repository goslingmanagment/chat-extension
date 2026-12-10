// A Fansly-shaped page for the package's Node tests (R20 P7a, P7b): the page's
// WebSocket and XMLHttpRequest as natives look (statics, prototype, an
// instance a test makes receive frames and answers), window messaging over
// Node's MessageChannel (happy-dom sets no `source`), and the isolated side as
// Fansly's starter connects it — the shared client over Fansly's schemas, so
// every batch and answer a test sees passed the checks the isolated side
// makes. Frames and answers as Fansly sends them (fansly-web.md §4, §5). And
// the person's gestures (P7f): elements with `closest` and `matches`, and an
// event delivered the way the browser delivers its own — the window's capture,
// the target, the bubbling — with a microtask checkpoint after every listener.
// Test-only: no bundle imports this file. Firefox's own natives, the stand and
// the FBuddy-like neighbour are the e2e's (suite-fansly-tap).

import type { FanslyBatch, FanslyHealth, FanslyState } from '@cg/contracts/bridge-messages-fansly';
import { connectMainBridge, type MainBridgeClient } from '@cg/host-kit/isolated/bridge-client';

import type { FanslyBridge } from '../isolated/bridge-client';
import { loadValidation } from '../isolated/validation';
import { UNDROPPABLE_EVENTS } from '../isolated/wire';
import { installFanslyMain, type FanslyNetwork } from '../main/index';
import { MAIN_COMPOSER, MAIN_FIELD, SEND_BUTTON } from '../main/send-gesture';

export const CREATOR = '700000000000000001';
export const FAN = '700000000000000002';
export const GROUP = '700000000000000010';
export const OTHER_GROUP = '700000000000000011';
export const SOCKET = 'wss://wsv3.fansly.com?v=3';
export const API = 'https://apiv3.fansly.com/api/v1';
export const NETWORK: FanslyNetwork = { socketHosts: ['wsv3.fansly.com'], apiOrigins: ['https://apiv3.fansly.com', 'https://mediav2.fansly.com'], mediaOrigins: ['https://cdn3.fansly.com'] };

// ── The page: its socket and its XHR, as natives look ─────────────────────

/** The page's socket: a native-like constructor (statics, prototype); a test makes it receive frames. */
export class FakeWebSocket extends EventTarget {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  static made: FakeWebSocket[] = [];
  readonly url: string;
  constructor(url: string | URL, protocols?: string | string[]) {
    super();
    if (String(url) === 'wss://throws') throw new SyntaxError('the native refuses this address');
    void protocols;
    this.url = String(url);
    FakeWebSocket.made.push(this);
  }
  send(): void {
    throw new Error('MAIN never sends on the page’s socket');
  }
  receive(data: string | ArrayBuffer): void {
    this.dispatchEvent(new MessageEvent('message', { data }));
  }
  drop(): void {
    this.dispatchEvent(new Event('close'));
  }
}

/**
 * The page's XHR: `open()` moves `readyState` to 1 with a `readystatechange` inside it (as the native's, a reopened
 * request's too); `send()` fires `loadstart` within it; `respond` sets DONE (4), then fires `load`, then `loadend`
 * (after every `load` listener). `response` is the prototype's getter, the text for `''` and `'text'`, as the native's.
 */
export class FakeXMLHttpRequest extends EventTarget {
  static readonly DONE = 4;
  responseURL = '';
  status = 0;
  readyState = 0;
  responseType: XMLHttpRequestResponseType = '';
  private body = '';
  private address = '';
  open(_method: string, url: string): void {
    this.address = url;
    this.readyState = 1;
    this.dispatchEvent(new Event('readystatechange'));
  }
  send(): void {
    this.dispatchEvent(new Event('loadstart'));
  }
  get responseText(): string {
    if (this.responseType !== '' && this.responseType !== 'text') throw new Error('InvalidStateError');
    return this.body;
  }
  get response(): unknown {
    return this.responseType === '' || this.responseType === 'text' ? this.body : null;
  }
  respond(status: number, body: string): void {
    this.responseURL = this.address;
    this.status = status;
    this.body = body;
    this.readyState = 4;
    this.dispatchEvent(new Event('load'));
    this.dispatchEvent(new Event('loadend'));
  }
}

/** An element of the page as far as the gesture's watch reads it: the selectors it matches, its parent. */
export class FakeElement {
  constructor(
    readonly name: string,
    readonly parent: FakeElement | null = null,
    readonly selectors: readonly string[] = [],
  ) {}
  matches(selector: string): boolean {
    return this.selectors.includes(selector);
  }
  closest(selector: string): FakeElement | null {
    return this.matches(selector) ? this : (this.parent?.closest(selector) ?? null);
  }
}

/** A composer: the main conversation's (under the route's chain) or the mini-chat's (not under it). */
export function composer(place: 'main' | 'mini' = 'main'): { readonly input: FakeElement; readonly field: FakeElement; readonly button: FakeElement; readonly icon: FakeElement } {
  const input = new FakeElement('app-group-message-input', null, place === 'main' ? [MAIN_COMPOSER] : []);
  const field = new FakeElement('textarea', input, [MAIN_FIELD]);
  const button = new FakeElement('button', input, [SEND_BUTTON]);
  return { input, field, button, icon: new FakeElement('i', button) };
}

/** An event of the person as the page's and our listeners read it; `eventPhase` and `currentTarget` move with its delivery. */
export interface PersonEvent {
  readonly type: 'keydown' | 'click';
  readonly isTrusted: boolean;
  readonly key?: string;
  readonly shiftKey?: boolean;
  readonly isComposing?: boolean;
  /** The event's time on the page's timeline: the gesture's name in both worlds (`fx.sent.gestureAt`). */
  readonly timeStamp: number;
  readonly target: unknown;
  eventPhase: number;
  currentTarget: unknown;
}
type PageListener = (event: PersonEvent) => void;

/** Runs every microtask the listeners queued, and those they queue in turn (an `await` chain), before going on. */
export const checkpoint = async (): Promise<void> => {
  for (let i = 0; i < 64; i += 1) await Promise.resolve();
};

export type PageWindow = Window & typeof globalThis;
type Listener = (event: { source: unknown; data: unknown; ports: readonly MessagePort[] }) => void;

/** What a test does to the page itself, beside its constructors. */
export interface PageControls {
  /** Window listeners now: the page's own world, where a switch of ours would listen. */
  listening(): number;
  /** The page comes back from the back-forward cache (`persisted`), or is shown anew. */
  show(persisted: boolean): void;
  /** Capture listeners of the window for the person's gestures (`keydown`, `click`): MAIN's. */
  gestureListeners(): number;
  /**
   * An event the browser delivers itself (a person's key or click): the window's capture listeners (MAIN's), then the
   * target's own (the page's composer), then the window's bubbling ones (a page's late listener) — a microtask
   * checkpoint after every one, as after every callback the browser runs —, then NONE and no `currentTarget`.
   */
  deliver(init: Omit<PersonEvent, 'eventPhase' | 'currentTarget' | 'isTrusted' | 'timeStamp'> & { readonly isTrusted?: boolean; readonly timeStamp?: number }, page?: { readonly target?: readonly PageListener[]; readonly window?: readonly PageListener[] }): Promise<PersonEvent>;
}

/** The page's requestIdleCallback when a test holds its idle moments: it calls them back itself. */
export type IdleHook = (callback: (deadline: IdleDeadline) => void, options?: { timeout: number }) => number;

/**
 * A page-like window: its constructors, and window messaging over Node's MessageChannel; `clock` — its
 * `performance.now`; `idle` — its `requestIdleCallback` (none by default: MAIN stands a timer in for it).
 */
export function page(readyState: DocumentReadyState = 'loading', clock: () => number = () => performance.now(), idle?: IdleHook): PageWindow {
  const listeners = new Set<Listener>();
  /** `pageshow`: the back-forward cache (§5.6) — no switch of anything. */
  const shows = new Set<(event: Event) => void>();
  /** The window's capture listeners of the person's gestures (P7f). */
  const gestures = new Map<string, Array<(event: Event) => void>>();
  /** The person's events so far: each its own `timeStamp`. */
  let stamps = 0;
  FakeWebSocket.made = [];
  const win = {
    location: { origin: 'https://fansly.com', href: `https://fansly.com/messages/${GROUP}`, pathname: `/messages/${GROUP}` },
    document: Object.assign(new EventTarget(), { readyState, querySelector: () => null }),
    performance: { now: clock },
    crypto,
    URL,
    // The natives' addEventListener, as MAIN captures it: on the page's instances Node's own, on the window the fake's.
    EventTarget: {
      prototype: {
        addEventListener(this: unknown, type: string, listener: (event: Event) => void) {
          if (this !== win) return EventTarget.prototype.addEventListener.call(this as EventTarget, type, listener);
          if (type === 'pageshow') shows.add(listener);
          else if (type === 'keydown' || type === 'click') gestures.set(type, [...(gestures.get(type) ?? []), listener]);
          else listeners.add(listener as unknown as Listener);
        },
        removeEventListener(this: unknown, type: string, listener: (event: Event) => void) {
          if (this !== win) return EventTarget.prototype.removeEventListener.call(this as EventTarget, type, listener);
          gestures.set(type, (gestures.get(type) ?? []).filter((other) => other !== listener));
        },
      },
    },
    WebSocket: FakeWebSocket,
    XMLHttpRequest: FakeXMLHttpRequest,
    Element: FakeElement,
    setTimeout: (callback: () => void, ms?: number) => setTimeout(callback, ms),
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 0),
    ...(idle === undefined ? {} : { requestIdleCallback: idle }),
    listening: () => listeners.size,
    show: (persisted: boolean) => {
      for (const listener of [...shows]) listener(Object.assign(new Event('pageshow'), { persisted }));
    },
    gestureListeners: () => [...gestures.values()].reduce((sum, list) => sum + list.length, 0),
    async deliver(init: Omit<PersonEvent, 'eventPhase' | 'currentTarget' | 'isTrusted' | 'timeStamp'> & { readonly isTrusted?: boolean; readonly timeStamp?: number }, page: { readonly target?: readonly PageListener[]; readonly window?: readonly PageListener[] } = {}) {
      stamps += 1;
      const event: PersonEvent = { isTrusted: true, timeStamp: 1000 * stamps + 0.5, ...init, eventPhase: 0, currentTarget: null };
      const run = async (phase: number, current: unknown, list: readonly PageListener[]): Promise<void> => {
        for (const listener of list) {
          event.eventPhase = phase;
          event.currentTarget = current;
          listener(event);
          await checkpoint();
        }
      };
      await run(1, win, (gestures.get(event.type) ?? []) as unknown as PageListener[]);
      await run(2, event.target, page.target ?? []);
      await run(3, win, page.window ?? []);
      event.eventPhase = 0;
      event.currentTarget = null;
      return event;
    },
    dispatchEvent: (event: Event) => {
      for (const listener of [...listeners]) listener({ source: null, data: (event as CustomEvent).detail, ports: [] });
      return true;
    },
    addEventListener: (_type: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_type: string, listener: Listener) => listeners.delete(listener),
    postMessage(data: unknown, _origin: string, transfer: MessagePort[] = []) {
      const event = { source: win, data: structuredClone(data), ports: transfer };
      setTimeout(() => {
        for (const listener of [...listeners]) listener(event);
      }, 0);
    },
  };
  return win as unknown as PageWindow;
}

export const controls = (win: PageWindow): PageControls => win as unknown as PageControls;

// ── Frames and answers as Fansly sends them ───────────────────────────────

export const service = (serviceId: number, event: Record<string, unknown>): string => JSON.stringify({ t: 10000, d: JSON.stringify({ serviceId, event: JSON.stringify(event) }) });
export const session = JSON.stringify({ t: 1, d: JSON.stringify({ session: { id: '1', accountId: CREATOR, token: 'secret', deviceId: null } }) });

/** A message as the page's answers and frames carry it. */
export const message = (id: string, senderId = FAN, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id,
  type: 1,
  content: 'hello',
  groupId: GROUP,
  senderId,
  correlationId: null,
  inReplyTo: null,
  createdAt: 1_790_000_000,
  attachments: [],
  totalTipAmount: 0,
  ...over,
});
/** 5/1: a new message. */
export const newMessage = (id: string, senderId = FAN, over: Record<string, unknown> = {}): string => service(5, { type: 1, message: message(id, senderId, over) });
/** 5/10: a message deleted, as it was (its `type` decides the cascade). */
export const deletion = (id: string, over: Record<string, unknown> = {}): string => service(5, { type: 10, message: message(id, FAN, over) });
/** 4/6 a member added, 4/7 removed. */
export const member = (type: 6 | 7, groupId: string, userId: string): string => service(4, { type, groupUser: { groupId, userId } });
export const ok = (response: unknown): string => JSON.stringify({ success: true, response });

/** A group as `/group/<id>/` and the inbox's `aggregationData.groups[]` carry it. */
export const group = (id: string, users: readonly string[], over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id,
  type: 1,
  groupFlags: 0,
  createdBy: CREATOR,
  users: users.map((userId) => ({ groupId: id, userId, type: 0, permissionFlags: 0 })),
  lastMessage: null,
  dmPermissionFlags: [],
  accountDmPermissionFlags: { flags: 0, metadata: '{}' },
  ...over,
});

// ── The isolated side, as Fansly's starter connects it ────────────────────

export interface Connected {
  readonly win: PageWindow;
  readonly main: ReturnType<typeof installFanslyMain>;
  readonly client: MainBridgeClient<FanslyBridge>;
  readonly batches: FanslyBatch[];
  readonly gaps: unknown[];
  /** Acknowledge every batch as it comes (a consumer that keeps up), or none (a blocked one). */
  acking: boolean;
  events(): Array<{ t: string; p: Record<string, unknown> }>;
  state(): Promise<FanslyState>;
  health(): Promise<FanslyHealth>;
}

/** Fansly's MAIN in `win` and the isolated client connected to it; `cleanups` gets what undoes both. */
export async function connect(win: PageWindow, cleanups: Array<() => void>, options: { acking?: boolean; start?: boolean } = {}): Promise<Connected> {
  const main = installFanslyMain(win, NETWORK);
  const client = await connectMainBridge<FanslyBridge>(win, loadValidation, UNDROPPABLE_EVENTS, 1000);
  cleanups.push(() => client.close(), () => main.dispose());
  const connected: Connected = {
    win,
    main,
    client,
    batches: [],
    gaps: [],
    acking: options.acking ?? true,
    events: () => connected.batches.flatMap((batch) => batch.events as Array<{ t: string; p: Record<string, unknown> }>),
    state: (): Promise<FanslyState> => client.request('fx.state', {}),
    health: (): Promise<FanslyHealth> => client.request('fx.health', {}),
  };
  client.onEvent((event) => {
    if (event.t === 'fx.batch') {
      connected.batches.push(event.payload);
      if (connected.acking) void client.request('fx.ack', { n: event.payload.n }).catch(() => undefined);
    } else if (event.t === 'fx.gap') connected.gaps.push(event.payload);
  });
  if (options.start ?? true) await connected.state();
  return connected;
}

/** Lets the port, the timers and the client's lazy schemas run. */
export const settle = async (): Promise<void> => {
  for (let i = 0; i < 4; i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
};

/** The page makes a request: `loadstart` now; the test answers it later (`respond`). */
export function request(win: PageWindow, url: string, method = 'GET'): FakeXMLHttpRequest {
  const xhr = new win.XMLHttpRequest() as unknown as FakeXMLHttpRequest;
  xhr.open(method, url);
  xhr.send();
  return xhr;
}

/** The page's socket of its socket host, as the page makes it. */
export const openSocket = (win: PageWindow): FakeWebSocket => new win.WebSocket(SOCKET) as unknown as FakeWebSocket;
