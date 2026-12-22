// «Проверить превью» in this tab: a few of the previews on screen are read again to the last byte, one after another
// (over one connection, as the page's own are: that is where a line that cuts by volume stops). `no-store` keeps the
// browser's copy from answering for the network; it adds no header of ours, so there is no preflight. The bytes are
// counted and dropped as they come.

import { PREVIEW_CHECK_LIMITS, type PhotoReadFact, type PhotoReadOutcome } from '@cg/contracts/previews';
import { endedShort, type PageFetch } from '@cg/host-kit/isolated/photos';

import { readFact } from './preview-facts';

interface CheckEnv {
  readonly win: Window;
  readonly fetchPhoto: PageFetch;
  readonly now?: () => number;
}

/** One address to its end: `idleMs` without a byte or `leftMs` in all ends it. */
async function readToEnd({ win, fetchPhoto, now = () => Date.now() }: CheckEnv, url: string, leftMs: number): Promise<PhotoReadFact> {
  const startedAt = now();
  const controller = new AbortController();
  let bytes = 0;
  let firstAt: number | null = null;
  let lastAt: number | null = null;
  let response: Response | null = null;
  let timer: number | undefined;
  const fact = (outcome: PhotoReadOutcome): PhotoReadFact => {
    const at = now();
    return readFact(
      {
        outcome,
        httpStatus: response?.status ?? null,
        bytes,
        expectedBytes: response === null ? null : endedShort(response, bytes).expected,
        firstByteMs: firstAt === null ? null : firstAt - startedAt,
        idleMs: lastAt === null ? null : at - lastAt,
        totalMs: at - startedAt,
      },
      'preview',
    );
  };
  /** `work`, or null once the silence or the whole time is over. */
  const within = <T>(work: Promise<T>): Promise<T | null> => {
    const wait = Math.max(0, Math.min(PREVIEW_CHECK_LIMITS.idleMs, leftMs - (now() - startedAt)));
    return Promise.race([
      work,
      new Promise<null>((resolve) => {
        timer = win.setTimeout(() => resolve(null), wait);
      }),
    ]).finally(() => win.clearTimeout(timer));
  };
  try {
    response = await within(fetchPhoto(url, { signal: controller.signal, cache: 'no-store' }));
    if (response === null) return fact('timeout');
    if (!response.ok || !(response.headers.get('content-type') ?? '').startsWith('image/')) return fact('http_error');
    const reader = response.body?.getReader();
    if (reader === undefined) return fact('truncated_eof');
    for (;;) {
      const chunk = await within(reader.read());
      if (chunk === null) return fact(lastAt !== null && now() - lastAt >= PREVIEW_CHECK_LIMITS.idleMs ? 'stall_mid_body' : 'timeout');
      if (chunk.done) return fact(bytes === 0 || endedShort(response, bytes).short ? 'truncated_eof' : 'ok_eof');
      lastAt = now();
      firstAt ??= lastAt;
      bytes += chunk.value.byteLength;
    }
  } catch {
    return fact(bytes > 0 ? 'truncated_eof' : 'fetch_error');
  } finally {
    controller.abort();
  }
}

/** The addresses read in turn within PREVIEW_CHECK_LIMITS.totalMs together; one there was no time for is left out. */
export async function checkPreviews(env: CheckEnv, urls: readonly string[]): Promise<PhotoReadFact[]> {
  const now = env.now ?? (() => Date.now());
  const startedAt = now();
  const facts: PhotoReadFact[] = [];
  for (const url of urls.slice(0, PREVIEW_CHECK_LIMITS.reads)) {
    const left = PREVIEW_CHECK_LIMITS.totalMs - (now() - startedAt);
    if (left <= 0) break;
    facts.push(await readToEnd(env, url, left));
  }
  return facts;
}
