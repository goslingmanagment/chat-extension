/**
 * @vitest-environment-options {"settings":{"disableIframePageLoading":true,"disableJavaScriptFileLoading":true,"disableCSSFileLoading":true}}
 */
// The frame's address (handshake v2): the key, the protocol and what this build can do beyond it (`caps`), which the
// board reads to offer «Показать на сайте» on a row «Нет в Hub» (`find-null`).

import { afterEach, describe, expect, it } from 'vitest';

import { createFrameHost, FRAME_CAPS, FRAME_PROTOCOL, type FrameHost } from './frame-host';
import { createShadowRootRegistry } from './shadow-registry';

let made: FrameHost | null = null;

afterEach(() => {
  made?.dispose();
  made = null;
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
