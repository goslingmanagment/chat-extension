// «Проверить превью» in the tab (E1a): previews read again to the end, in turn, within their time; bytes are counted and
// dropped, the browser's copy never answers.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { chatSpaceCdnFetch } from './cdn-photos';
import { checkPreviews } from './preview-check';

const url = (n: number) => `https://pw365.ompcdn.com/cdn/v1/of/files/${n}.jpg?exp=1&sig=private`;
const image = (body: BodyInit | null, extra: Record<string, string> = {}) => new Response(body, { headers: { 'content-type': 'image/jpeg', ...extra } });
const hanging = (bytes: number) => new ReadableStream<Uint8Array>({ start: (controller) => void (bytes > 0 && controller.enqueue(new Uint8Array(bytes))) });

function check(answers: readonly (() => Promise<Response>)[]) {
  let call = 0;
  const request = vi.fn<(address: string, init: RequestInit) => Promise<Response>>(() => (answers[call++] ?? (() => Promise.reject(new TypeError('none'))))());
  const win = { location: { hostname: 'chat.onlymonster.ai', port: '' }, fetch: request, setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms), clearTimeout: (id: number) => clearTimeout(id) } as unknown as Window;
  return { request, done: checkPreviews({ win, fetchPhoto: chatSpaceCdnFetch(win) }, answers.map((_, index) => url(index + 1))) };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it('reads whole, cut and refused previews in turn, past the browser’s cache and without credentials', async () => {
  const { request, done } = check([() => Promise.resolve(image(new Uint8Array(30_000), { 'content-length': '30000' })), () => Promise.resolve(image(hanging(16_384), { 'content-length': '210000' })), () => Promise.resolve(new Response('no', { status: 403 }))]);
  await vi.advanceTimersByTimeAsync(4999);
  expect(request).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  const facts = await done;
  expect(facts.map((fact) => [fact.outcome, fact.size, fact.expected, fact.httpStatus])).toEqual([['ok_eof', '16-32k', '16-32k', 200], ['stall_mid_body', '4-16k', '64-256k', 200], ['http_error', '0', null, 403]]);
  for (const [, init] of request.mock.calls) expect(init).toMatchObject({ method: 'GET', mode: 'cors', credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' });
  expect(request.mock.calls[1]?.[1].signal?.aborted).toBe(true);
  expect(JSON.stringify(facts)).not.toMatch(/ompcdn|sig|private/);
});

it('takes at most three previews and twenty seconds in all', async () => {
  const slow = () => new Promise<Response>(() => undefined);
  const { request, done } = check([slow, slow, slow, slow]);
  await vi.advanceTimersByTimeAsync(15_000);
  expect((await done).map((fact) => fact.outcome)).toEqual(['timeout', 'timeout', 'timeout']);
  expect(request).toHaveBeenCalledTimes(3);
  const trickle = check([() => Promise.resolve(image(new ReadableStream<Uint8Array>({
    start(controller) {
      setInterval(() => controller.enqueue(new Uint8Array(10)), 1000);
    },
  }))), slow]);
  await vi.advanceTimersByTimeAsync(20_001);
  expect((await trickle.done).map((fact) => fact.outcome)).toEqual(['timeout']);
});

it('a line that breaks is cut after its first bytes and an error before them', async () => {
  const breaking = (bytes: number) => new ReadableStream<Uint8Array>({
    start(controller) {
      if (bytes > 0) controller.enqueue(new Uint8Array(bytes));
      setTimeout(() => controller.error(new TypeError('NetworkError')), 1);
    },
  });
  const { done } = check([() => Promise.resolve(image(breaking(5000))), () => Promise.resolve(image(breaking(0))), () => Promise.reject(new TypeError('NetworkError'))]);
  await vi.advanceTimersByTimeAsync(10);
  expect((await done).map((fact) => fact.outcome)).toEqual(['truncated_eof', 'fetch_error', 'fetch_error']);
});
