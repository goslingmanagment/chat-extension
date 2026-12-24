/**
 * @vitest-environment-options {"settings":{"disableIframePageLoading":true,"disableJavaScriptFileLoading":true,"disableCSSFileLoading":true}}
 */
// The fan panel's windows of Workboard over the site (tab/frames.ts `form`), on the real frames controller and the real
// frame host in happy-dom: whatever the clicks, one window at most, every open settles, Esc closes the one that is up.
// And the board's «show on the site» (`find`): the board hears why it stays, and nothing of the old sign-in survives a
// reset. And the one frame of a tab (tab/host-frame.ts), with each pair of versions of this side and Hub.

import type { ReportSale, WorkboardFormFor } from '@cg/contracts/report-board';
import type { ColorScheme, ValueSignal } from '@cg/contracts/vm';
import { NOT_FOUND_WORDS, openTabWords } from '@cg/core/domain/report-board';
import { createShadowRootRegistry, type ShadowRootRegistry } from '@cg/host-kit/isolated/shadow-registry';
import type { TabRpcClient } from '@cg/platform';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createWorkboardFrames, WARM_MS, type WorkboardFrames, type WorkboardFramesEnv } from './frames';
import { REST_MS } from './host-frame';

const LAYER = 'div[data-host="overlay"][data-layer="frame"]';
const FOR: WorkboardFormFor = { pageLabel: 'test-1', fanRef: '9990000000000000004', fanName: 'Fan', platform: 'fansly', conversationRef: '9990000000000000005' };

/** The background's `report.state`, answered when the test says so (the first answer about the origin is slow). */
function slowOrigin(): { readonly rpc: TabRpcClient; release(): void } {
  const waiting: (() => void)[] = [];
  const rpc = {
    request: (type: string) =>
      type === 'report.state'
        ? new Promise((resolve) => waiting.push(() => resolve({ ok: true, payload: { report: null, origin: 'https://team.example.test' } })))
        : Promise.resolve({ ok: true, payload: { recorded: true } }),
  } as unknown as TabRpcClient;
  return {
    rpc,
    release: () => {
      for (const answer of waiting.splice(0)) answer();
    },
  };
}

const scheme: ValueSignal<ColorScheme> = { value: 'light', subscribe: () => () => undefined } as unknown as ValueSignal<ColorScheme>;
const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
};
let made: WorkboardFrames | null = null;

function frames(rpc: TabRpcClient, more: Partial<WorkboardFramesEnv> = {}): WorkboardFrames {
  made = createWorkboardFrames({ win: window, rpc, tokens: '', scheme, saleLook: null, oneFrame: () => false, log: () => undefined, ...more });
  return made;
}

afterEach(() => {
  made?.dispose();
  made = null;
  for (const node of document.querySelectorAll(LAYER)) node.remove();
});

describe('Workboard windows of the fan panel (frames.form)', () => {
  it('two first clicks before the origin is known: one window, the first open settles not done, Esc closes the one up', async () => {
    const origin = slowOrigin();
    const tab = frames(origin.rpc);
    const settled: string[] = [];
    const first = tab.form('custom', FOR).then((outcome) => {
      settled.push(`first:${String(outcome.done)}`);
      return outcome;
    });
    const second = tab.form('custom', FOR).then((outcome) => {
      settled.push(`second:${String(outcome.done)}`);
      return outcome;
    });
    origin.release();
    await flush();
    expect(document.querySelectorAll(LAYER)).toHaveLength(1);
    expect(await first).toEqual({ done: false });
    expect(settled).toEqual(['first:false']);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(await second).toEqual({ done: false });
    expect(document.querySelectorAll(LAYER)).toHaveLength(0);
  });

  it('another window opened while one is up takes its place: the first settles not done, one host stays', async () => {
    const origin = slowOrigin();
    const tab = frames(origin.rpc);
    const first = tab.form('custom', FOR);
    origin.release();
    await flush();
    expect(document.querySelectorAll(LAYER)).toHaveLength(1);
    const second = tab.form('ask', FOR);
    origin.release();
    await flush();
    expect(await first).toEqual({ done: false });
    expect(document.querySelectorAll(LAYER)).toHaveLength(1);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(await second).toEqual({ done: false });
    expect(document.querySelectorAll(LAYER)).toHaveLength(0);
  });
});

/** A row «Нет в Hub»: the site showed it, Hub holds no id of it. */
const SALE: ReportSale = { transactionId: null, pageLabel: 'mia-2', platform: 'fansly', platformRef: '981337562090745305', kind: 'message_purchase', occurredAt: '2026-11-12T19:30:00.000Z', netMills: 48000, grossMills: null, fanName: 'Viggo', fanHandle: 'viggo_nord' };
const ORIGIN = { ok: true, payload: { report: null, origin: 'https://team.example.test' } };

/** An answer the test gives when it says so. */
function later(): { readonly promise: Promise<unknown>; resolve(value: unknown): void } {
  let resolve: (value: unknown) => void = () => undefined;
  const promise = new Promise<unknown>((done) => {
    resolve = done;
  });
  return { promise, resolve: (value) => resolve(value) };
}

/** The background as the tab asks it: each type's answer, and the types asked in order. */
function background(answers: Readonly<Record<string, () => Promise<unknown>>>): { readonly rpc: TabRpcClient; readonly asked: string[] } {
  const asked: string[] = [];
  const rpc = {
    request: (type: string) => {
      asked.push(type);
      return (answers[type] ?? (() => Promise.resolve({ ok: true, payload: {} })))();
    },
  } as unknown as TabRpcClient;
  return { rpc, asked };
}

/** A turn of the clock: every promise and every port message on its way has arrived. */
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20));

/** Our board's iframe (in our closed root, read through the registry); null — none made. */
function boardFrame(registry: ShadowRootRegistry): HTMLIFrameElement | null {
  const host = registry.hosts().find((node) => node.getAttribute('data-layer') === 'frame');
  return host === undefined ? null : (registry.rootOf(host)?.querySelector('iframe') ?? null);
}

/** Workboard's side of the board: it takes the port offered on `load` (handshake v2), says `ready`, and keeps what it hears. */
async function workboard(registry: ShadowRootRegistry): Promise<{ readonly heard: unknown[]; say(message: object): void }> {
  await vi.waitFor(() => expect(boardFrame(registry)).not.toBeNull());
  const iframe = boardFrame(registry);
  if (iframe === null) throw new Error('no board made');
  const offered: MessagePort[] = [];
  Object.defineProperty(iframe, 'contentWindow', {
    configurable: true,
    get: () => ({ postMessage: (_message: unknown, _origin: string, transfer: readonly MessagePort[]) => offered.push(...transfer) }),
  });
  iframe.dispatchEvent(new Event('load'));
  const port = offered[0];
  if (port === undefined) throw new Error('no port offered');
  const heard: unknown[] = [];
  port.onmessage = (event: MessageEvent) => {
    heard.push(event.data);
  };
  port.postMessage({ t: 'ready', v: 2 });
  // The open's own `show`, queued until the port was taken.
  await vi.waitFor(() => expect(heard).toEqual([{ t: 'show' }]));
  heard.length = 0;
  return { heard, say: (message) => port.postMessage(message) };
}

describe('the board asks to show a sale on the site (find)', () => {
  it('a row «Нет в Hub» with no tab of its page here: the board hears `show`, then why it stays', async () => {
    const registry = createShadowRootRegistry();
    const { rpc, asked } = background({ 'report.state': async () => ORIGIN, 'report.find': async () => ({ ok: true, payload: { where: 'none' } }) });
    frames(rpc, { registry }).open('report');
    const board = await workboard(registry);
    board.say({ t: 'find', sale: SALE });
    await vi.waitFor(() => expect(board.heard).toHaveLength(2));
    expect(board.heard).toEqual([{ t: 'show' }, { t: 'found', transactionId: null, ok: false, words: openTabWords('mia-2') }]);
    expect(asked).toEqual(['report.warm', 'report.state', 'report.find']);
  });

  it('a sale this build cannot read: the board hears at once that the row was not found, nothing is asked', async () => {
    const registry = createShadowRootRegistry();
    const { rpc, asked } = background({ 'report.state': async () => ORIGIN });
    frames(rpc, { registry }).open('report');
    const board = await workboard(registry);
    board.say({ t: 'find', sale: { transactionId: 77, pageLabel: 'mia-2' } });
    await vi.waitFor(() => expect(board.heard).toHaveLength(2));
    expect(board.heard).toEqual([{ t: 'show' }, { t: 'found', transactionId: 77, ok: false, words: NOT_FOUND_WORDS }]);
    expect(asked).toEqual(['report.warm', 'report.state']);
  });

  it('an OnlyFans sale (its ref is ChatSpace\'s feed\'s, `chatspace:…`) is asked for and looked for on the site', async () => {
    const registry = createShadowRootRegistry();
    const findRow = vi.fn(async () => null);
    const { rpc, asked } = background({ 'report.state': async () => ORIGIN, 'report.find': async () => ({ ok: true, payload: { where: 'here' } }) });
    frames(rpc, { registry, findRow, saleScreen: () => true }).open('report');
    const board = await workboard(registry);
    const sale = { ...SALE, transactionId: 78, platform: 'onlyfans', platformRef: 'chatspace:ppv:message:5512308' };
    board.say({ t: 'find', sale });
    await vi.waitFor(() => expect(findRow).toHaveBeenCalledTimes(1));
    expect(findRow).toHaveBeenCalledWith(sale);
    expect(asked).toEqual(['report.warm', 'report.state', 'report.find']);
  });

  it('the answer comes after another sign-in: the old sale is looked for nowhere, no board is made for it', async () => {
    const registry = createShadowRootRegistry();
    const answer = later();
    const findRow = vi.fn(async () => null);
    const { rpc, asked } = background({ 'report.state': async () => ORIGIN, 'report.find': () => answer.promise });
    const tab = frames(rpc, { registry, findRow, saleScreen: () => true });
    tab.open('report');
    const board = await workboard(registry);
    board.say({ t: 'find', sale: { ...SALE, transactionId: 77 } });
    await vi.waitFor(() => expect(asked).toContain('report.find'));
    tab.reset();
    answer.resolve({ ok: true, payload: { where: 'here' } });
    await settle();
    expect(findRow).not.toHaveBeenCalled();
    expect(asked).toEqual(['report.warm', 'report.state', 'report.find']);
    expect(registry.hosts()).toEqual([]);
  });

  it('an origin asked before another sign-in is not kept: the next board is made from the origin asked again', async () => {
    const registry = createShadowRootRegistry();
    const first = later();
    let asks = 0;
    const { rpc } = background({
      'report.state': () => {
        asks += 1;
        return asks === 1 ? first.promise : Promise.resolve({ ok: true, payload: { report: null, origin: 'https://next.example.test' } });
      },
    });
    const tab = frames(rpc, { registry });
    tab.open('report');
    await settle();
    tab.reset();
    first.resolve({ ok: true, payload: { report: null, origin: 'https://old.example.test' } });
    await settle();
    tab.open('report');
    await vi.waitFor(() => expect(boardFrame(registry)).not.toBeNull());
    expect(boardFrame(registry)?.getAttribute('src')).toMatch(/^https:\/\/next\.example\.test\/workboard\/frame\/report#/);
    expect(document.querySelectorAll(LAYER)).toHaveLength(1);
  });
});

describe('a click on «Отчёт» warms the board (report.warm) and opens it on the origin the tab knows', () => {
  const known = 'https://known.example.test';

  it('the click that makes the frame says so before anything else; folded and opened again it does not', async () => {
    const registry = createShadowRootRegistry();
    const { rpc, asked } = background({ 'report.state': async () => ORIGIN });
    const tab = frames(rpc, { registry });
    expect(asked).toEqual([]);
    tab.open('report');
    expect(asked[0]).toBe('report.warm');
    const board = await workboard(registry);
    board.say({ t: 'collapse' });
    await settle();
    tab.open('report');
    await settle();
    expect(asked).toEqual(['report.warm', 'report.state']);
  });

  it('«Кастомы», a form and a sale handed here by another tab warm nothing', async () => {
    const { rpc, asked } = background({ 'report.state': async () => ORIGIN });
    const tab = frames(rpc, { registry: createShadowRootRegistry(), findRow: async () => null, saleScreen: () => false });
    tab.open('customs');
    await settle();
    void tab.form('ask', FOR);
    await settle();
    tab.find(SALE);
    await settle();
    expect(document.querySelectorAll(LAYER).length).toBeGreaterThan(0);
    expect(asked).not.toContain('report.warm');
  });

  it('an origin the tab knows makes the frame without asking the background', async () => {
    const registry = createShadowRootRegistry();
    const { rpc, asked } = background({});
    frames(rpc, { registry, frameOrigin: () => known }).open('report');
    await flush();
    expect(boardFrame(registry)?.getAttribute('src')).toMatch(/^https:\/\/known\.example\.test\/workboard\/frame\/report#/);
    expect(asked).toEqual(['report.warm']);
  });

  it.each([null, 'javascript:alert(1)', 'https://known.example.test/path'])('an origin not known or not one (%s): the background is asked', async (origin) => {
    const registry = createShadowRootRegistry();
    const { rpc, asked } = background({ 'report.state': async () => ORIGIN });
    frames(rpc, { registry, frameOrigin: () => origin }).open('report');
    await settle();
    expect(boardFrame(registry)?.getAttribute('src')).toMatch(/^https:\/\/team\.example\.test\//);
    expect(asked).toEqual(['report.warm', 'report.state']);
  });

  it('after another sign-in the known origin is read again', async () => {
    const registry = createShadowRootRegistry();
    let origin = known;
    const tab = frames(background({}).rpc, { registry, frameOrigin: () => origin });
    tab.open('report');
    await flush();
    tab.reset();
    origin = 'https://next.example.test';
    tab.open('report');
    await flush();
    expect(boardFrame(registry)?.getAttribute('src')).toMatch(/^https:\/\/next\.example\.test\//);
  });
});

/** What the tab asked the background, with what it said. */
interface Asked {
  readonly type: string;
  readonly payload: Readonly<Record<string, unknown>>;
}
const isRows = (message: unknown): boolean => String((message as { readonly t?: unknown }).t).startsWith('rows:');

describe('the one frame of a tab', () => {
  const ORIGIN_HUB = 'https://team.example.test';
  let hidden = false;
  let registry = createShadowRootRegistry();
  let asked: Asked[] = [];

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    hidden = false;
    registry = createShadowRootRegistry();
    asked = [];
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  });
  afterEach(() => {
    made?.dispose();
    made = null;
    vi.useRealTimers();
    delete (document as { hidden?: boolean }).hidden;
  });

  const tabOf = (more: Partial<WorkboardFramesEnv> = {}): WorkboardFrames => {
    const rpc = {
      request: async (type: string, payload: Asked['payload']) => {
        asked.push({ type, payload });
        return { ok: true, payload: type === 'frame.fetch' ? { status: 200, body: '{}' } : { recorded: true } };
      },
    } as unknown as TabRpcClient;
    return frames(rpc, { registry, frameOrigin: () => ORIGIN_HUB, oneFrame: () => true, ...more });
  };
  /** Messages over the port and promises on their way arrive; the tab's clock stands. */
  const arrive = async (): Promise<void> => {
    for (let turn = 0; turn < 6; turn += 1) await new Promise<void>((resolve) => setImmediate(resolve));
  };
  const pass = async (ms: number): Promise<void> => {
    await vi.advanceTimersByTimeAsync(ms);
    await arrive();
  };
  const layers = (): HTMLElement[] => registry.hosts().filter((node) => node.getAttribute('data-layer') === 'frame') as HTMLElement[];
  const addresses = (): (string | undefined)[] => layers().map((layer) => registry.rootOf(layer)?.querySelector('iframe')?.getAttribute('src')?.replace(/^https:\/\/[^/]+([^#?]*).*$/, '$1'));
  const look = (): { readonly seen: boolean; readonly inert: boolean } => {
    const layer = layers()[0] as HTMLElement;
    return { seen: layer.style.visibility !== 'hidden' && layer.style.display !== 'none', inert: layer.hasAttribute('inert') };
  };

  /** The frame's document as Hub draws it: takes the port, answers with its version, keeps what it hears. */
  const answers = async (version: number) => {
    const iframe = registry.rootOf(layers().at(-1) as HTMLElement)?.querySelector('iframe') as HTMLIFrameElement;
    const offered: MessagePort[] = [];
    Object.defineProperty(iframe, 'contentWindow', { configurable: true, get: () => ({ postMessage: (_message: unknown, _origin: string, transfer: readonly MessagePort[]) => offered.push(...transfer) }) });
    iframe.dispatchEvent(new Event('load'));
    const port = offered[0] as MessagePort;
    const heard: Record<string, unknown>[] = [];
    port.onmessage = (event: MessageEvent) => void heard.push(event.data as Record<string, unknown>);
    const say = async (...messages: object[]): Promise<void> => {
      for (const message of messages) port.postMessage(message);
      await arrive();
    };
    await say({ t: 'ready', v: version });
    return { heard, say, last: (t: string) => heard.findLast((message) => message['t'] === t) };
  };

  /** The tab up, its frame made ahead of any click and answered. */
  const warm = async (more: Partial<WorkboardFramesEnv> = {}) => {
    const tab = tabOf(more);
    tab.ready();
    await pass(WARM_MS);
    return { tab, frame: await answers(3) };
  };

  it('made two seconds after the tab is up, out of sight; the four screens open in it with no other document', async () => {
    const tab = tabOf();
    tab.ready();
    await pass(WARM_MS - 1);
    expect(layers()).toEqual([]);
    await pass(1);
    expect(addresses()).toEqual(['/workboard/frame/host']);
    expect(look()).toEqual({ seen: false, inert: true });
    const frame = await answers(3);
    // Nothing of a screen before the person opens one.
    expect(frame.heard).toEqual([]);

    tab.open('report');
    await arrive();
    expect(look()).toEqual({ seen: true, inert: false });
    const report = frame.last('ctx');
    expect(frame.heard).toEqual([{ t: 'ctx', openId: expect.any(String), screen: 'report' }, { t: 'show', openId: report?.['openId'] }]);
    await frame.say({ t: 'collapse', openId: report?.['openId'] });
    expect(look()).toEqual({ seen: false, inert: true });
    expect(frame.heard.at(-1)).toEqual({ t: 'hide', openId: report?.['openId'] });

    tab.open('customs');
    await arrive();
    expect(frame.last('ctx')).toMatchObject({ screen: 'customs' });
    expect(frame.last('ctx')?.['openId']).not.toBe(report?.['openId']);
    tab.open('report');
    await arrive();
    // The board lives on under the word it was given.
    expect(frame.last('ctx')).toEqual(report);

    void tab.form('custom', FOR);
    await arrive();
    expect(frame.last('ctx')).toEqual({
      t: 'ctx', openId: expect.any(String), screen: 'custom',
      fan: { pageLabel: 'test-1', platform: 'fansly', fanRef: FOR.fanRef, conversationRef: FOR.conversationRef, name: 'Fan' },
    });
    expect(addresses()).toEqual(['/workboard/frame/host']);
  });

  it('a request is judged by the screen its word was given to; an unknown word, and a closed form, are refused', async () => {
    const { tab, frame } = await warm();
    tab.open('report');
    await arrive();
    const report = frame.last('ctx')?.['openId'];
    const closed = tab.form('ask', FOR);
    await arrive();
    const ask = frame.last('ctx')?.['openId'];
    const request = { t: 'fetch', method: 'GET', path: '/api/v1/shift-reports/current', body: null };
    // The frame's own word about the screen is nobody's: this one was given to the question window.
    await frame.say({ ...request, id: 1, openId: ask, screen: 'report' }, { ...request, id: 2, openId: report }, { ...request, id: 3, openId: 'made-up' }, { ...request, id: 4 });
    expect(asked.filter(({ type }) => type === 'frame.fetch').map(({ payload }) => payload['screen'])).toEqual(['ask', 'report']);
    const results = (): unknown[] => frame.heard.filter((message) => message['t'] === 'fetch:result').map(({ id, error, status }) => [id, error ?? status]).sort();
    expect(results()).toEqual([[1, 200], [2, 200], [3, 'refused'], [4, 'refused']]);

    await frame.say({ t: 'done', openId: ask, screen: 'ask' });
    expect(await closed).toEqual({ done: true });
    await frame.say({ ...request, id: 5, openId: ask });
    // The board folded behind it still ends what it was writing.
    await frame.say({ ...request, id: 6, openId: report });
    expect(results()).toEqual([[1, 200], [2, 200], [3, 'refused'], [4, 'refused'], [5, 'refused'], [6, 200]]);
    expect(asked.filter(({ type }) => type === 'frame.fetch')).toHaveLength(3);
  });

  it('the rows go through as they came; a background that started anew is told of the frame again, a frame gone too', async () => {
    const { tab, frame } = await warm();
    const follows = (): unknown[] => asked.filter(({ type }) => type === 'rows.follow').map(({ payload }) => payload['what']);
    tab.again();
    expect(follows()).toEqual([]);
    await frame.say({ t: 'rows:subscribe', cursor: null, epoch: null });
    const event = { t: 'rows:event', event: { t: 'beat', now: 'x' } } as const;
    tab.rows(event);
    await arrive();
    expect(frame.heard.filter(isRows)).toEqual([event]);
    await frame.say({ t: 'rows:resync' });
    tab.again();
    tab.reset();
    expect(follows()).toEqual(['subscribe', 'resync', 'subscribe', 'leave']);
    expect(layers()).toEqual([]);
  });

  it('ten minutes out of sight: the frame is given up and made again when the person is back; not while something typed is in it', async () => {
    const { tab, frame } = await warm();
    const sight = async (now: boolean): Promise<void> => {
      hidden = !now;
      document.dispatchEvent(new Event('visibilitychange'));
      await arrive();
    };
    tab.open('report');
    await arrive();
    await sight(false);
    await pass(REST_MS * 2);
    // A screen is open over the site: it stays.
    expect(layers()).toHaveLength(1);
    await frame.say({ t: 'collapse', openId: frame.last('ctx')?.['openId'] });
    await pass(REST_MS);
    expect(layers()).toEqual([]);
    await sight(true);
    expect(addresses()).toEqual(['/workboard/frame/host']);
    const next = await answers(3);
    expect(next.heard).toEqual([]);

    void tab.form('custom', FOR);
    await arrive();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await arrive();
    expect(next.last('hide')).toEqual({ t: 'hide', openId: next.last('ctx')?.['openId'] });
    await next.say({ t: 'typed', typed: true });
    await sight(false);
    await pass(REST_MS * 2);
    expect(layers()).toHaveLength(1);
    // Sent, or erased, by the next time a screen is closed.
    await next.say({ t: 'typed', typed: false });
    await pass(REST_MS);
    expect(layers()).toEqual([]);
  });

  it('a tab the person has not come to yet makes none until they do', async () => {
    hidden = true;
    tabOf().ready();
    await pass(WARM_MS * 2);
    expect(layers()).toEqual([]);
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(addresses()).toEqual(['/workboard/frame/host']);
  });

  describe('this side and Hub of different versions', () => {
    it('Hub without the capability: nothing is made ahead, each screen is a frame of its own', async () => {
      const tab = tabOf({ oneFrame: () => false });
      tab.ready();
      await pass(WARM_MS * 2);
      expect(layers()).toEqual([]);
      tab.open('report');
      await arrive();
      const board = await answers(2);
      expect(board.heard).toEqual([{ t: 'show' }]);
      void tab.form('ask', FOR);
      await arrive();
      expect(addresses()).toEqual(['/workboard/frame/report', '/workboard/frame/ask']);
    });

    it.each([
      ['answers with version 2', async (): Promise<unknown> => answers(2)],
      ['never answers', async (): Promise<unknown> => pass(12_000)],
    ])('Hub with the capability whose frame %s: what the person opened opens in a frame of its own, and no other is tried', async (_, goes) => {
      const tab = tabOf();
      tab.ready();
      await pass(WARM_MS);
      tab.open('report');
      await arrive();
      expect(addresses()).toEqual(['/workboard/frame/host']);
      await goes();
      await arrive();
      expect(addresses()).toEqual(['/workboard/frame/report']);
      const board = await answers(2);
      expect(board.heard).toEqual([{ t: 'show' }]);
      tab.ready();
      await pass(WARM_MS * 2);
      const form = tab.form('custom', FOR);
      await arrive();
      expect(addresses()).toEqual(['/workboard/frame/report', '/workboard/frame/custom']);
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(await form).toEqual({ done: false });
    });

    it('a form open while the frame turns out not to be there stays the person’s: the same open, in a frame of its own', async () => {
      const tab = tabOf();
      const form = tab.form('custom', FOR);
      await arrive();
      expect(addresses()).toEqual(['/workboard/frame/host']);
      await answers(2);
      expect(addresses()).toEqual(['/workboard/frame/custom']);
      const own = await answers(2);
      await own.say({ t: 'done', screen: 'custom', code: 'K-1' });
      expect(await form).toEqual({ done: true });
    });
  });
});
