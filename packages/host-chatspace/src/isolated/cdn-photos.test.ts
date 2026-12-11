import { describe, expect, it, vi } from 'vitest';

import { chatSpaceCdnFetch, photoReader } from './cdn-photos';

const CDN = 'https://pw365.ompcdn.com/path/file.png?exp=1&sig=a%2Bb';
const MAX = 20 * 1024 * 1024;
const image = (body: BodyInit | null, headers: Record<string, string> = {}) => new Response(body, { headers: { 'content-type': 'image/png', ...headers } });

function page() {
  const request = vi.fn<(url: string, init: RequestInit) => Promise<Response>>().mockResolvedValue(image('png'));
  const close = vi.fn();
  const bitmap = vi.fn((_blob: Blob) => Promise.resolve({ width: 16, height: 8, close }));
  const canvas = {
    getContext: () => ({ fillRect: vi.fn(), drawImage: vi.fn() }),
    toDataURL: vi.fn(() => 'data:image/jpeg;base64,AAAA'),
  };
  const createElement = vi.fn(() => canvas);
  let expire: () => void = () => undefined;
  const win = {
    location: { origin: 'https://chat.onlymonster.ai' },
    document: { createElement, defaultView: { createImageBitmap: bitmap } },
    fetch: request,
    setTimeout: (callback: () => void) => { expire = callback; },
  } as unknown as Window;
  const report = vi.fn();
  const select = photoReader(win, 100);
  return { win, request, createElement, bitmap, close, report, expire: () => expire(), read: (url = CDN) => select(url, report)?.() ?? null };
}

describe('ChatSpace page-origin CDN reads', () => {
  it.each([CDN, 'https://ompcdn.com/p', 'https://a.b.ompcdn.com/p'])('reads only a credentialless GET of %s and encodes the bytes', async (url) => {
    const p = page();
    expect(await p.read(url)).toBe('AAAA');
    expect(p.request).toHaveBeenCalledExactlyOnceWith(url, {
      method: 'GET', mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal: expect.any(AbortSignal),
    });
    expect(p.createElement).toHaveBeenCalledExactlyOnceWith('canvas');
    expect(p.close).toHaveBeenCalledTimes(1);
    expect(p.report).toHaveBeenCalledExactlyOnceWith('ok');
  });

  it.each([
    'http://pw365.ompcdn.com/p', 'https://evilompcdn.com/p', 'https://ompcdn.com.example.org/p', 'https://ompcdn.com@evil.test/p',
    'https://a@ompcdn.com/p', 'https://a.ompcdn.com:444/p', 'https://a.ompcdn.com\\@example.org/p', 'data:image/jpeg;base64,AAAA',
    'blob:https://chat.onlymonster.ai.evil.test/id', 'blob:https://chat.onlymonster.ai:8080/id', 'blob:null/id',
  ])('refuses %s before either transport', async (url) => {
    const p = page();
    expect(await p.read(url)).toBeNull();
    await expect(chatSpaceCdnFetch(p.win)(url, {})).rejects.toThrow();
    expect(p.report).toHaveBeenCalledExactlyOnceWith('host_rejected');
    expect(p.request).not.toHaveBeenCalled();
    expect(p.createElement).not.toHaveBeenCalled();
  });

  it('uses the image element only for a same-origin upload', async () => {
    const p = page();
    const url = 'blob:https://chat.onlymonster.ai/id';
    const img = { onerror: () => undefined, src: '', removeAttribute: vi.fn() };
    p.createElement.mockReturnValueOnce(img as never);
    const read = p.read(url);
    expect(img.src).toBe(url);
    img.onerror();
    expect(await read).toBeNull();
    expect(p.createElement).toHaveBeenCalledExactlyOnceWith('img');
    expect(p.request).not.toHaveBeenCalled();
  });

  it('never retries a CORS failure, even for a repeated reference in the same batch', async () => {
    const p = page();
    p.request.mockRejectedValue(new TypeError('CORS'));
    expect(await Promise.all([p.read(), p.read()])).toEqual([null, null]);
    expect(p.request).toHaveBeenCalledTimes(1);
    expect(p.createElement).not.toHaveBeenCalled();
    expect(p.report.mock.calls).toEqual([['read_failed'], ['read_failed']]);
  });

  it.each([new Response('no', { status: 403 }), new Response('html'), image(null), image('')])('does not decode refused, non-image or empty data', async (response) => {
    const p = page();
    p.request.mockResolvedValue(response);
    expect(await p.read()).toBeNull();
    expect(p.bitmap).not.toHaveBeenCalled();
    expect(p.createElement).not.toHaveBeenCalled();
  });

  it('cancels a declared oversize response before reading it', async () => {
    const p = page();
    const cancel = vi.fn();
    const response = image(new ReadableStream({ cancel }), { 'content-length': String(MAX + 1) });
    const reader = vi.spyOn(response.body!, 'getReader');
    p.request.mockResolvedValue(response);
    expect(await p.read()).toBeNull();
    expect(reader).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(p.bitmap).not.toHaveBeenCalled();
  });

  it.each([false, true])('cancels the stream as it crosses 20 MiB (false Content-Length: %s)', async (lies) => {
    const p = page();
    const cancel = vi.fn();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(MAX));
        controller.enqueue(new Uint8Array(1));
        // No end of stream: waiting for blob() would hang.
      },
      cancel,
    });
    p.request.mockResolvedValue(image(stream, lies ? { 'content-length': '1' } : {}));
    expect(await p.read()).toBeNull();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(p.bitmap).not.toHaveBeenCalled();
  });

  it('accepts exactly 20 MiB', async () => {
    const p = page();
    p.request.mockResolvedValue(image(new Uint8Array(MAX), { 'content-length': String(MAX) }));
    expect(await p.read()).toBe('AAAA');
    expect(p.bitmap.mock.calls[0]?.[0].size).toBe(MAX);
  });

  it('aborts at the deadline even if the request has not resolved', async () => {
    const p = page();
    p.request.mockReturnValue(new Promise(() => undefined));
    const read = p.read();
    p.expire();
    expect(await read).toBeNull();
    expect(p.request.mock.calls[0]?.[1].signal?.aborted).toBe(true);
    expect(p.report).toHaveBeenCalledExactlyOnceWith('read_failed');
  });
});
