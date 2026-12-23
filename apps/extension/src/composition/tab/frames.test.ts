/**
 * @vitest-environment-options {"settings":{"disableIframePageLoading":true,"disableJavaScriptFileLoading":true,"disableCSSFileLoading":true}}
 */
// The fan panel's windows of Workboard over the site (tab/frames.ts `form`), on the real frames controller and the real
// frame host in happy-dom: whatever the clicks, one window at most, every open settles, Esc closes the one that is up.
// And the board's «show on the site» (`find`): the board hears why it stays, and nothing of the old sign-in survives a
// reset.

import type { ReportSale } from '@cg/contracts/report-board';
import type { ColorScheme, ValueSignal } from '@cg/contracts/vm';
import { NOT_FOUND_WORDS, openTabWords } from '@cg/core/domain/report-board';
import { createShadowRootRegistry, type ShadowRootRegistry } from '@cg/host-kit/isolated/shadow-registry';
import type { TabRpcClient } from '@cg/platform';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createWorkboardFrames, type WorkboardFrames, type WorkboardFramesEnv } from './frames';

const LAYER = 'div[data-host="overlay"][data-layer="frame"]';
const FOR = { pageLabel: 'test-1', fanRef: '9990000000000000004', fanName: 'Fan' } as const;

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
  made = createWorkboardFrames({ win: window, rpc, tokens: '', scheme, saleLook: null, log: () => undefined, ...more });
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
