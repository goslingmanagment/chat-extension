/**
 * @vitest-environment-options {"settings":{"disableIframePageLoading":true,"disableJavaScriptFileLoading":true,"disableCSSFileLoading":true}}
 */
// The frame's address (handshake v2): the key, the protocol and what this build can do beyond it (`caps`), which the
// board reads to offer «Показать на сайте» on a row «Нет в Hub» (`find-null`). A host gone for good draws nothing more.

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createFrameHost, FRAME_CAPS, FRAME_PORT_SPAN_MS, FRAME_PROTOCOL, type FrameHost } from './frame-host';
import { createShadowRootRegistry, type ShadowRootRegistry } from './shadow-registry';

let made: FrameHost | null = null;

afterEach(() => {
  made?.dispose();
  made = null;
  for (const node of document.querySelectorAll('[data-host="overlay"]')) node.remove();
});

describe('the frame host: the frame address', () => {
  it('carries the key, the protocol and the capabilities, `find-null` among them', () => {
    const registry = createShadowRootRegistry();
    made = createFrameHost({
      doc: document,
      registry,
      origin: 'https://team.example.test',
      url: 'https://team.example.test/workboard/frame/report',
      tokens: '',
      scheme: () => 'light',
      onMessage: () => undefined,
      onEscape: () => undefined,
      onBarButton: () => undefined,
    });
    made.show();
    const host = registry.hosts().find((node) => node.getAttribute('data-layer') === 'frame');
    const src = (host === undefined ? null : registry.rootOf(host)?.querySelector('iframe'))?.getAttribute('src') ?? '';
    const [address, fragment] = src.split('#');
    expect(address).toBe('https://team.example.test/workboard/frame/report');
    const params = new URLSearchParams(fragment);
    expect(params.get('k')).toMatch(/^[0-9a-f]{32}$/);
    expect(params.get('v')).toBe(String(FRAME_PROTOCOL));
    expect(FRAME_PROTOCOL).toBe(2);
    expect(params.get('caps')?.split(',')).toEqual([...FRAME_CAPS]);
    expect(FRAME_CAPS).toContain('find-null');
  });
});

describe('the frame host: the port is offered again until the frame answers', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  /** A shown frame whose document hears offers as the test says; when each offer came, ms from `load`. */
  function offered(): { readonly at: number[]; readonly ports: MessagePort[]; readonly noPort: () => number; readonly connected: () => number; readonly host: FrameHost } {
    vi.useFakeTimers();
    const registry = createShadowRootRegistry();
    const onNoPort = vi.fn();
    const onConnected = vi.fn();
    const host = createFrameHost({
      doc: document,
      registry,
      origin: 'https://team.example.test',
      url: 'https://team.example.test/workboard/frame/report',
      tokens: '',
      scheme: () => 'light',
      onMessage: () => undefined,
      onConnected,
      onEscape: () => undefined,
      onNoPort,
      onBarButton: () => undefined,
    });
    made = host;
    host.show();
    const layer = registry.hosts().find((node) => node.getAttribute('data-layer') === 'frame');
    const iframe = layer === undefined ? null : registry.rootOf(layer)?.querySelector('iframe');
    if (!iframe) throw new Error('no frame made');
    const at: number[] = [];
    const ports: MessagePort[] = [];
    const loaded = Date.now();
    Object.defineProperty(iframe, 'contentWindow', {
      configurable: true,
      get: () => ({
        postMessage: (_message: unknown, _origin: string, transfer: readonly MessagePort[]) => {
          at.push(Date.now() - loaded);
          ports.push(...transfer);
        },
      }),
    });
    iframe.dispatchEvent(new Event('load'));
    return { at, ports, noPort: () => onNoPort.mock.calls.length, connected: () => onConnected.mock.calls.length, host };
  }

  it('after 25, 50, 100, 200, 500 ms and then every 500, for ten seconds as before; then it gives up once', () => {
    const { at, noPort } = offered();
    vi.advanceTimersByTime(FRAME_PORT_SPAN_MS - 1);
    expect(at.slice(0, 8)).toEqual([0, 25, 75, 175, 375, 875, 1375, 1875]);
    expect(at.at(-1)).toBe(9875);
    expect(noPort()).toBe(0);
    vi.advanceTimersByTime(10_000);
    expect(at.at(-1)).toBe(9875);
    expect(noPort()).toBe(1);
  });

  it('the first offer missed, the second answered: that one is the port and no more are made', async () => {
    const { at, ports, connected, host } = offered();
    vi.advanceTimersByTime(25);
    vi.useRealTimers();
    const taken = ports[1] as MessagePort;
    const heard: unknown[] = [];
    taken.onmessage = (event: MessageEvent) => heard.push(event.data);
    taken.postMessage({ t: 'ready', v: FRAME_PROTOCOL });
    await vi.waitFor(() => expect(connected()).toBe(1));
    host.post({ t: 'show' });
    await vi.waitFor(() => expect(heard).toEqual([{ t: 'show' }]));
    expect(at).toEqual([0, 25]);
  });
});

describe('the frame host: gone for good', () => {
  const hostOf = (registry: ShadowRootRegistry): FrameHost =>
    createFrameHost({
      doc: document,
      registry,
      origin: 'https://team.example.test',
      url: 'https://team.example.test/workboard/frame/report',
      tokens: '',
      scheme: () => 'light',
      onMessage: () => undefined,
      onEscape: () => undefined,
      onBarButton: () => undefined,
    });
  const view = { title: 'Отчёт смены', chip: null, compare: { page: 'mia-2', sale: 'Media Sale to Viggo', mark: '#…5305' }, sales: null, button: 'К отчёту' };

  it('a bar or a show asked before `dispose` and run after it leaves nothing in the page', () => {
    const registry = createShadowRootRegistry();
    const host = hostOf(registry);
    host.dispose();
    host.bar(view);
    host.show();
    expect(document.querySelector('[data-layer="frame-bar"], [data-layer="frame"]')).toBeNull();
    expect(host.barShown()).toBe(false);
  });

  it('a bar drawn before `dispose` goes with it', () => {
    const registry = createShadowRootRegistry();
    const host = hostOf(registry);
    host.bar(view);
    expect(document.querySelector('[data-layer="frame-bar"]')).not.toBeNull();
    host.dispose();
    host.bar(view);
    expect(document.querySelector('[data-layer="frame-bar"]')).toBeNull();
    expect(host.barShown()).toBe(false);
  });
});
