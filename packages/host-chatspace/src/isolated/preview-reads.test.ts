// How a read of a photo ended (E1a): the eight outcomes of ReadTrace through ChatSpace's reader, one per request, and
// that the reader's own answer did not change. The clock is fake: a stall is the silence before the deadline.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ReadTrace } from '@cg/host-kit/isolated/photos';

import { photoReader } from './cdn-photos';
import { readFact } from './preview-facts';

const CDN = 'https://pw365.ompcdn.com/cdn/v1/of/files/77001122.jpg?exp=1&sig=private';
const WAIT_MS = 2000;
const KB = 1024;

const headers = (extra: Record<string, string> = {}) => ({ 'content-type': 'image/jpeg', ...extra });
/** A CORS answer: the page may not see its Content-Encoding. */
const cors = (response: Response): Response => Object.defineProperty(response, 'type', { value: 'cors' });

/** A body that sends its parts at their moments and then does what `then` says. */
function body(parts: readonly { readonly at: number; readonly bytes: number }[], then: 'end' | 'break' | 'hang'): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const part of parts) setTimeout(() => controller.enqueue(new Uint8Array(part.bytes)), part.at);
      const last = (parts.at(-1)?.at ?? 0) + 1;
      if (then === 'end') setTimeout(() => controller.close(), last);
      if (then === 'break') setTimeout(() => controller.error(new TypeError('NetworkError')), last);
    },
  });
}

function reader(answer: () => Promise<Response>, options: { readonly opens?: boolean } = {}) {
  const request = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(answer);
  const traces: { trace: ReadTrace; variant: string }[] = [];
  const canvas = { getContext: () => ({ fillRect: vi.fn(), drawImage: vi.fn() }), toDataURL: () => 'data:image/jpeg;base64,AAAA' };
  const win = {
    location: { origin: 'https://chat.onlymonster.ai' },
    document: { createElement: () => canvas, defaultView: { createImageBitmap: () => (options.opens === false ? Promise.reject(new Error('not a picture')) : Promise.resolve({ width: 4, height: 4, close: () => undefined })) } },
    fetch: request,
    setTimeout: (callback: () => void, ms: number) => setTimeout(callback, ms),
  } as unknown as Window;
  const select = photoReader(win, WAIT_MS, (trace, variant) => traces.push({ trace, variant }));
  return { request, traces, read: (variant?: 'preview' | 'full') => (variant === undefined ? select(CDN) : select(CDN, undefined, variant))?.() ?? null };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('the outcome of a read', () => {
  const cases: readonly (readonly [string, () => Promise<Response>, { readonly opens?: boolean }, Partial<ReadTrace>, string | null])[] = [
    ['ok_eof: whole and opened', () => Promise.resolve(new Response(body([{ at: 10, bytes: 40 * KB }], 'end'), { headers: headers({ 'content-length': String(40 * KB) }) })), {}, { outcome: 'ok_eof', bytes: 40 * KB, expectedBytes: 40 * KB, httpStatus: 200 }, 'AAAA'],
    ['stall_mid_body: 16 KiB, then silence to the deadline', () => Promise.resolve(new Response(body([{ at: 50, bytes: 16 * KB }], 'hang'), { headers: headers({ 'content-length': String(210 * KB) }) })), {}, { outcome: 'stall_mid_body', bytes: 16 * KB, expectedBytes: 210 * KB, firstByteMs: 50, idleMs: 1950, totalMs: 2000 }, null],
    ['timeout: bytes still coming at the deadline', () => Promise.resolve(new Response(body([{ at: 500, bytes: KB }, { at: 1900, bytes: KB }], 'hang'), { headers: headers() })), {}, { outcome: 'timeout', bytes: 2 * KB, idleMs: 100 }, null],
    ['timeout: no answer at all', () => new Promise(() => undefined), {}, { outcome: 'timeout', bytes: 0, httpStatus: null, firstByteMs: null, idleMs: null }, null],
    ['truncated_eof: the stream broke after its first bytes', () => Promise.resolve(new Response(body([{ at: 10, bytes: 20 * KB }], 'break'), { headers: headers() })), {}, { outcome: 'truncated_eof', bytes: 20 * KB }, null],
    ['truncated_eof: a clean end before Content-Length, though it opened', () => Promise.resolve(new Response(body([{ at: 10, bytes: 20 * KB }], 'end'), { headers: headers({ 'content-length': String(60 * KB) }) })), {}, { outcome: 'truncated_eof', expectedBytes: 60 * KB }, 'AAAA'],
    ['http_error: refused', () => Promise.resolve(new Response('no', { status: 403, headers: { 'content-type': 'text/plain' } })), {}, { outcome: 'http_error', httpStatus: 403, bytes: 0 }, null],
    ['http_error: no picture', () => Promise.resolve(new Response('<html>', { headers: { 'content-type': 'text/html' } })), {}, { outcome: 'http_error', httpStatus: 200 }, null],
    ['fetch_error: nothing came back', () => Promise.reject(new TypeError('NetworkError')), {}, { outcome: 'fetch_error', httpStatus: null, bytes: 0 }, null],
    ['decode_error: whole, but no picture', () => Promise.resolve(new Response(body([{ at: 10, bytes: KB }], 'end'), { headers: headers() })), { opens: false }, { outcome: 'decode_error', bytes: KB }, null],
    ['too_large: said so', () => Promise.resolve(new Response(body([], 'hang'), { headers: headers({ 'content-length': String(21 * KB * KB) }) })), {}, { outcome: 'too_large', bytes: 0 }, null],
  ];

  it.each(cases)('%s', async (_name, answer, options, expected, data) => {
    const r = reader(answer, options);
    const read = r.read('preview');
    await vi.advanceTimersByTimeAsync(WAIT_MS + 1000);
    expect(await read).toBe(data);
    expect(r.traces).toHaveLength(1);
    expect(r.traces[0]).toMatchObject({ variant: 'preview', trace: expected });
  });

  it('holds Content-Length against the body only where the two can be compared', async () => {
    const compressed = reader(() => Promise.resolve(new Response(body([{ at: 1, bytes: 10 * KB }], 'end'), { headers: headers({ 'content-length': String(12 * KB), 'content-encoding': 'gzip' }) })));
    // CORS hides the encoding: a shortfall no larger than its framing proves nothing, a real one does.
    const framed = reader(() => Promise.resolve(cors(new Response(body([{ at: 1, bytes: 100 * KB }], 'end'), { headers: headers({ 'content-length': String(100 * KB + 40) }) }))));
    const cut = reader(() => Promise.resolve(cors(new Response(body([{ at: 1, bytes: 60 * KB }], 'end'), { headers: headers({ 'content-length': String(100 * KB) }) }))));
    const reads = [compressed, framed, cut].map((one) => one.read());
    await vi.advanceTimersByTimeAsync(100);
    await Promise.all(reads);
    expect([compressed, framed, cut].map((one) => [one.traces[0]?.trace.outcome, one.traces[0]?.trace.expectedBytes])).toEqual([['ok_eof', null], ['ok_eof', 100 * KB + 40], ['truncated_eof', 100 * KB]]);
  });

  it('one trace per request: a repeated address, a local upload and a refused host say nothing', async () => {
    const r = reader(() => Promise.resolve(new Response('png', { headers: headers() })));
    await Promise.all([r.read('full'), r.read('preview')]);
    expect(r.request).toHaveBeenCalledTimes(1);
    expect(r.traces.map(({ variant }) => variant)).toEqual(['full']);
  });

  it('neither the trace nor what is kept of it names the photo', async () => {
    const r = reader(() => Promise.resolve(new Response(body([{ at: 50, bytes: 17_000 }], 'hang'), { headers: headers({ 'content-length': '210000' }) })));
    const read = r.read('preview');
    await vi.advanceTimersByTimeAsync(WAIT_MS);
    await read;
    const trace = r.traces[0]!.trace;
    const fact = readFact(trace, 'preview');
    expect(fact).toEqual({ outcome: 'stall_mid_body', variant: 'preview', httpStatus: 200, size: '16-32k', expected: '64-256k', firstByte: '<100', idle: '1000-3000', total: '1000-3000' });
    for (const secret of ['ompcdn', 'sig', 'private', 'exp=', '77001122']) expect(JSON.stringify([trace, fact])).not.toContain(secret);
  });
});
