// The client (architecture.md §8.3; FS-NET-1, FS-NET-3, RB-023, ER-050,
// ER-051): admission before anything, the session's headers as they are at
// the request, the envelope, one attempt for a write and a click, the
// retries of a pass's read, the pacer told of every 429.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FANSLY_API_BASE } from './allowlist';
import type { FanslyCall, FanslySessionTemplate } from './client';
import type { FanslyFetch, FanslyHttpResponse } from './transport';
import { FanslyApiError } from './errors';
import { createFanslyApi, type FanslyNetworkSession } from './index';
import type { FanslyObservation } from './observe';
import type { RateLimitFactLike } from './pacer';

const T0 = Date.UTC(2026, 9, 15, 12, 0, 0);
const CREATOR = '300000000000000001';
const GROUP = '300000000000000777';

const TEMPLATE: FanslySessionTemplate = {
  legacyId: CREATOR,
  canonicalId: null,
  headers: { authorization: 'token-1', 'fansly-client-id': 'client-1', 'fansly-session-id': 'session-1', 'fansly-client-ts': '111', 'fansly-client-check': 'shared-sample' },
  checks: { group: 'check-group', message: 'check-message', account: 'check-account' },
  connected: true,
  observedAt: T0,
};

interface Sent {
  readonly url: string;
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body: string | undefined;
  readonly credentials: RequestCredentials | undefined;
  readonly redirect: RequestRedirect | undefined;
  readonly at: number;
}

type Reply = { status: number; body?: string; retryAfter?: string; brokenBody?: boolean; beforeResponse?: () => void } | 'network' | 'hang';

function answer(reply: Exclude<Reply, 'network' | 'hang'>): FanslyHttpResponse {
  return {
    status: reply.status,
    headers: { get: (name: string) => (name.toLowerCase() === 'retry-after' ? (reply.retryAfter ?? null) : null) },
    text: () => reply.brokenBody === true ? Promise.reject(new Error('body lost')) : Promise.resolve(reply.body ?? JSON.stringify({ success: true, response: { ok: 1 } })),
  };
}

function world() {
  let template: FanslySessionTemplate | null = { ...TEMPLATE };
  const facts: RateLimitFactLike[] = [];
  const replies: Reply[] = [];
  const sent: Sent[] = [];
  const disconnected: string[] = [];
  const session: FanslyNetworkSession = {
    ready: Promise.resolve(),
    idle: () => Promise.resolve(),
    forAccount: (id) => (template !== null && (template.legacyId === id || template.canonicalId === id) ? template : null),
    disconnect: (id, expected) => {
      if (template?.observedAt !== expected.observedAt) return Promise.resolve();
      disconnected.push(id);
      if (template !== null) template = { ...template, connected: false };
      return Promise.resolve();
    },
    rateLimits: () => facts,
    unidentified: () => (template !== null && template.connected && template.canonicalId === null ? [template] : []),
    resolveIdentity: (legacyId, canonicalId, expected) => {
      if (template?.legacyId === legacyId && template.headers['authorization'] === expected.headers['authorization']) template = { ...template, canonicalId };
      return Promise.resolve();
    },
  };
  const data = new Map<string, unknown>();
  const storage = {
    get: (keys: readonly string[]) => Promise.resolve({ ok: true as const, value: Object.fromEntries(keys.filter((key) => data.has(key)).map((key) => [key, data.get(key)])) }),
    set: (items: Readonly<Record<string, unknown>>) => {
      for (const [key, value] of Object.entries(items)) data.set(key, structuredClone(value));
      return Promise.resolve({ ok: true as const });
    },
  };
  const fetch: FanslyFetch = (url, init) => {
    sent.push({
      url,
      method: init.method ?? 'GET',
      headers: { ...(init.headers as Record<string, string>) },
      body: typeof init.body === 'string' ? init.body : undefined,
      credentials: init.credentials,
      redirect: init.redirect,
      at: Date.now(),
    });
    const reply = replies.shift() ?? { status: 200 };
    if (reply === 'network') return Promise.reject(new TypeError('NetworkError'));
    if (reply === 'hang') {
      return new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
    }
    reply.beforeResponse?.();
    return Promise.resolve(answer(reply));
  };
  const told: FanslyObservation[] = [];
  const api = createFanslyApi({ session, storage, fetch, random: () => 0, observe: (observation) => told.push(observation) });
  return {
    api,
    told,
    facts,
    replies,
    sent,
    disconnected,
    session,
    data,
    setTemplate(next: FanslySessionTemplate | null) {
      template = next;
    },
  };
}

const registration: FanslyCall = { purpose: 'registration', route: 'group.detail', account: CREATOR, path: { group: GROUP } };
const passRead: FanslyCall = { purpose: 'newcomers', route: 'message.history', account: CREATOR, query: { groupId: GROUP, limit: '25' } };
const greeting = (signal?: AbortSignal): FanslyCall => ({ purpose: 'greeting', route: 'message.send', account: CREATOR, body: { type: 1, content: 'hi', groupId: GROUP }, ...(signal === undefined ? {} : { signal }) });

/** Runs a promise to its end while the fake clock moves. */
async function settle<T>(work: Promise<T>, stepMs = 50, maxMs = 900_000): Promise<T> {
  let end: { value: T } | { error: unknown } | null = null;
  work.then(
    (value) => (end = { value }),
    (error: unknown) => (end = { error }),
  );
  for (let spent = 0; end === null && spent <= maxMs; spent += stepMs) await vi.advanceTimersByTimeAsync(stepMs);
  const done = end as { value: T } | { error: unknown } | null;
  if (done === null) throw new Error('did not settle');
  if ('error' in done) throw done.error;
  return done.value;
}

const failure = async (work: Promise<unknown>): Promise<FanslyApiError> => {
  const error = await settle(work).then(
    () => null,
    (caught: unknown) => caught,
  );
  if (!(error instanceof FanslyApiError)) throw new Error(`expected a FanslyApiError, got ${String(error)}`);
  return error;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
});
afterEach(() => {
  vi.useRealTimers();
});

describe('a request of ours', () => {
  it('[FS-NET-1] carries the session as it is now: a fresh timestamp, the route family\'s accepted check (never the shared sample), no cookie, ngsw-bypass', async () => {
    const { api, sent } = world();
    vi.setSystemTime(T0 + 1234);
    expect(await settle(api.client.call(registration))).toEqual({ response: { ok: 1 }, status: 200 });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toEqual({
      url: `${FANSLY_API_BASE}group/${GROUP}/?ngsw-bypass=true`,
      method: 'GET',
      headers: { authorization: 'token-1', 'fansly-client-id': 'client-1', 'fansly-session-id': 'session-1', 'fansly-client-ts': String(T0 + 1234), 'fansly-client-check': 'check-group' },
      body: undefined,
      credentials: 'omit',
      redirect: 'error',
      at: T0 + 1234,
    });
    // A route whose family has no accepted check yet sends none.
    await settle(api.client.call({ purpose: 'spenders', route: 'messaging.groups', account: CREATOR, query: { search: 'fan' } }));
    expect(sent[1]?.headers['fansly-client-check']).toBeUndefined();
    // A write: JSON, its family's check.
    await settle(api.client.call(greeting()));
    expect(sent[2]).toMatchObject({ method: 'POST', url: `${FANSLY_API_BASE}message?ngsw-bypass=true`, body: JSON.stringify({ type: 1, content: 'hi', groupId: GROUP }) });
    expect(sent[2]?.headers).toMatchObject({ 'content-type': 'application/json', 'fansly-client-check': 'check-message' });
  });

  it('[FS-NET-1] [RB-022] nothing outside the list leaves: no ack, no other purpose, no body on a read, no id that is not one', async () => {
    const { api, sent } = world();
    const refused = [
      { purpose: 'newcomers', route: 'message.ack', account: CREATOR },
      { purpose: 'greeting', route: 'messaging.groups', account: CREATOR },
      { ...registration, body: {} },
      { ...greeting(), body: undefined },
      { ...registration, path: { group: 'me' } },
    ] as unknown as FanslyCall[];
    for (const call of refused) expect(await failure(api.client.call(call))).toMatchObject({ kind: 'not-admitted', code: 'CG-FAN-REQUEST', sent: false });
    expect(sent).toEqual([]);
  });

  it('[FS-NET-3] [ER-050] without a confirmed session nothing is asked; a 401 or 403 marks it disconnected and is not asked again', async () => {
    const made = world();
    made.setTemplate(null);
    expect(await failure(made.api.client.call(passRead))).toMatchObject({ kind: 'session', code: 'CG-FAN-SESSION', sent: false });
    made.setTemplate({ ...TEMPLATE, connected: false });
    expect(await failure(made.api.client.call(passRead))).toMatchObject({ kind: 'session' });
    expect(made.sent).toEqual([]);
    made.setTemplate({ ...TEMPLATE });
    made.replies.push({ status: 401 });
    expect(await failure(made.api.client.call(passRead))).toMatchObject({ kind: 'expired', code: 'CG-FAN-EXPIRED', httpStatus: 401, sent: true });
    expect(made.sent).toHaveLength(1);
    expect(made.disconnected).toEqual([CREATOR]);
    expect(await failure(made.api.client.call(passRead))).toMatchObject({ kind: 'session' });
  });

  it('[ER-051] [RB-023] `success: false` with HTTP 200 is an error and is not asked again, even by a pass', async () => {
    const made = world();
    made.replies.push({ status: 200, body: JSON.stringify({ success: false, error: { code: 7 } }) });
    expect(await failure(made.api.client.call(passRead))).toMatchObject({ kind: 'refused', code: 'CG-FAN-REQUEST', httpStatus: 200, fanslyCode: '7', sent: true });
    expect(made.sent).toHaveLength(1);
    // It earns the lane nothing (E133): no penalty either.
    expect(made.api.pacer.view({ legacyId: CREATOR, canonicalId: null }).level).toBe(0);
  });
});

describe('spacing that moves while the client awaits its route', () => {
  const createGroup: FanslyCall = { purpose: 'newcomers', route: 'group.create', account: CREATOR, body: { users: [{ userId: CREATOR }] } };

  /** Start a click in the same lane after admission, before route() returns. */
  function raceRoutes({ api }: ReturnType<typeof world>, count = 1) {
    const transport = api.client.transport;
    const route = transport.route.bind(transport);
    const routes = vi.spyOn(transport, 'route');
    for (let i = 0; i < count; i++) {
      routes.mockImplementationOnce(async (request) => {
        const click = await api.pacer.enter(request, 'GET /group/:id', 'check');
        click.start();
        click.release();
        return route(request);
      });
    }
    return routes;
  }

  it.each([passRead, { ...passRead, purpose: 'greeting' } as const, createGroup])('requeues $purpose $route and sends it once', async (request) => {
    const made = world();
    const routes = raceRoutes(made);
    expect(await settle(made.api.client.call(request))).toMatchObject({ status: 200 });
    expect(routes).toHaveBeenCalledTimes(2);
    expect(made.sent).toMatchObject([{ at: T0 + 400, body: JSON.stringify(request.body) }]);
    expect(made.told).toEqual([{ kind: 'sent', purpose: request.purpose }]);
  });

  it('keeps the original body across re-entry and never repeats a POST whose answer was lost', async () => {
    const made = world();
    const toJSON = vi.fn(() => createGroup.body);
    raceRoutes(made, 2);
    made.replies.push('network');
    expect(await failure(made.api.client.call({ ...createGroup, body: { toJSON } }))).toMatchObject({ kind: 'network', sent: true });
    expect(toJSON).toHaveBeenCalledTimes(1);
    expect(made.sent).toMatchObject([{ at: T0 + 800, method: 'POST', body: JSON.stringify(createGroup.body) }]);
  });

  it('never identifies a replacement session while waiting for spacing', async () => {
    const made = world();
    const identify = vi.spyOn(made.session, 'unidentified');
    raceRoutes(made);
    // The session disappears just after its live check, as the first start loses the race.
    const cooling = made.api.pacer.coolingUntil;
    vi.spyOn(made.api.pacer, 'coolingUntil').mockImplementationOnce((creator) => {
      made.setTemplate(null);
      return cooling(creator);
    });
    expect(await failure(made.api.client.call(createGroup))).toMatchObject({ kind: 'session', sent: false });
    expect(identify).not.toHaveBeenCalled();
    expect(made.sent).toEqual([]);
  });

  it('retains the last queued read attempt and the 1, 2 and 4 second delays after three 5xx answers', async () => {
    const made = world();
    made.replies.push({ status: 502 }, { status: 503 }, { status: 500, beforeResponse: () => { raceRoutes(made); } });
    expect(await settle(made.api.client.call(passRead))).toMatchObject({ status: 200 });
    expect(made.sent.map(({ at }) => at - T0)).toEqual([0, 1000, 3000, 7400]);
  });

  it.each([passRead, createGroup])('gives up after six re-entries for $route and leaves the queue free', async (request) => {
    const made = world();
    const routes = raceRoutes(made, 7);
    expect(await failure(made.api.client.call(request))).toMatchObject({ kind: 'early', sent: false, retryAt: T0 + 2800 });
    expect(routes).toHaveBeenCalledTimes(7);
    expect(made.sent).toEqual([]);
    expect(made.told).toEqual([]);
    expect(await settle(made.api.client.call(passRead))).toMatchObject({ status: 200 });
  });

  it('refuses the POST if a real 429 arrives while it waits for the gap on re-entry', async () => {
    const made = world();
    const routes = raceRoutes(made);
    setTimeout(() => made.facts.push({ requestId: 'own-1', at: Date.now(), accountId: CREATOR, source: 'own' }), 100);
    expect(await failure(made.api.client.call(createGroup))).toMatchObject({ kind: 'cooling', sent: false, retryAt: T0 + 30_100 });
    expect(routes).toHaveBeenCalledTimes(1);
    expect(made.sent).toEqual([]);
    expect(made.told).toEqual([{ kind: 'limited', source: 'own', purpose: null }, { kind: 'refused', purpose: 'newcomers' }]);
  });

  it('returns early immediately to a poll and never repeats a public prepared start', async () => {
    const made = world();
    const enter = vi.spyOn(made.api.pacer, 'enter');
    raceRoutes(made);
    const poll: FanslyCall = { purpose: 'badges', route: 'account.byIds', account: CREATOR, query: { ids: GROUP } };
    expect(await failure(made.api.client.call(poll))).toMatchObject({ kind: 'early', sent: false, retryAt: T0 + 400 });
    expect(enter.mock.calls.map((args) => args[2])).toEqual(['poll', 'check']);
    const prepared = await settle(made.api.client.prepare(createGroup));
    await made.api.client.call(registration);
    await expect(prepared.start()).rejects.toMatchObject({ kind: 'early', sent: false });
    await expect(prepared.start()).rejects.toMatchObject({ kind: 'aborted', sent: false });
    expect(made.sent).toMatchObject([{ method: 'GET' }]);
  });
});

describe('repeats and parallelism (RB-023)', () => {
  it('[RB-023] a read of a pass is asked again after 1, 2 and 4 s on a 5xx — four attempts at most; a click\'s read and a write once', async () => {
    const made = world();
    made.replies.push({ status: 502 }, { status: 503 }, { status: 500 }, { status: 200 });
    expect(await settle(made.api.client.call(passRead))).toMatchObject({ status: 200 });
    const gaps = made.sent.slice(1).map((entry, index) => entry.at - (made.sent[index]?.at ?? 0));
    expect(gaps).toEqual([1000, 2000, 4000]);

    const five = world();
    five.replies.push({ status: 500 }, { status: 500 }, { status: 500 }, { status: 500 }, { status: 200 });
    expect(await failure(five.api.client.call(passRead))).toMatchObject({ kind: 'http', httpStatus: 500 });
    expect(five.sent).toHaveLength(4);

    const once = world();
    once.replies.push({ status: 502 }, { status: 502 });
    expect(await failure(once.api.client.call(registration))).toMatchObject({ kind: 'http', httpStatus: 502, sent: true });
    expect(await failure(once.api.client.call(greeting()))).toMatchObject({ kind: 'http', httpStatus: 502 });
    expect(once.sent).toHaveLength(2);
  });

  it('[RB-023] no answer is not asked again: a network failure, a request that hangs past 30 s; a write\'s lost answer stays the caller\'s to read', async () => {
    const made = world();
    made.replies.push('network');
    // A direct request (no relay frame) that got no answer points to «Fansly через вкладку» (audit №9, the old CG-NET-01).
    expect(await failure(made.api.client.call(passRead))).toMatchObject({ kind: 'network', code: 'CG-FAN-NETWORK', sent: true });
    made.replies.push('hang');
    const hung = failure(made.api.client.call(passRead));
    expect(await hung).toMatchObject({ kind: 'timeout', code: 'CG-FAN-NETWORK', sent: true });
    expect(Date.now() - T0).toBeGreaterThanOrEqual(30_000);
    made.replies.push('network');
    expect(await failure(made.api.client.call(greeting()))).toMatchObject({ kind: 'network', sent: true });
    expect(made.sent).toHaveLength(3);
  });

  it('[RB-023] [FS-NET-3] our own 429 seen by the core closes our next call of that creator before any request; a foreign one cools nothing', async () => {
    const made = world();
    made.facts.push({ requestId: 'neighbour-1', at: T0, accountId: CREATOR, source: 'page' });
    made.replies.push({ status: 200 });
    await expect(made.api.client.call(registration)).resolves.toMatchObject({ status: 200 });
    expect(made.sent).toHaveLength(1);
    made.facts.push({ requestId: 'own-1', at: Date.now(), accountId: CREATOR, source: 'own' });
    expect(await failure(made.api.client.call(registration))).toMatchObject({ kind: 'cooling', sent: false });
    expect(made.sent).toHaveLength(1);
  });
});

describe('a poll and the counters (2026-11-12)', () => {
  const badges: FanslyCall = { purpose: 'badges', route: 'account.byIds', account: CREATOR, query: { ids: GROUP } };

  it('[FS-NET-3] a poll before the /account* spacing is `early`: nothing sent, its moment told, no rate limit; the counters hear each request and each refused call once', async () => {
    const made = world();
    made.replies.push({ status: 200, body: JSON.stringify({ success: true, response: [] }) });
    await settle(made.api.client.call(badges));
    const early = await failure(made.api.client.call(badges));
    expect(early).toMatchObject({ kind: 'early', sent: false, retryAt: T0 + 5000 });
    expect(early.code).not.toBe('CG-FAN-RATE-LIMIT');
    expect(made.sent).toHaveLength(1);
    // A pass's read of the same family waits the spacing out in its queue and goes.
    made.replies.push({ status: 200 });
    await settle(made.api.client.call({ purpose: 'newcomers', route: 'account.byIds', account: CREATOR, query: { ids: GROUP } }));
    expect(made.sent[1]?.at).toBe(T0 + 5000);
    // Our own 429 cools the creator: a click is then refused, through `call` and through `prepare` alike.
    made.replies.push({ status: 429 });
    expect(await failure(made.api.client.call(registration))).toMatchObject({ kind: 'rate-limited', code: 'CG-FAN-RATE-LIMIT' });
    expect(await failure(made.api.client.prepare(greeting()))).toMatchObject({ kind: 'cooling', code: 'CG-FAN-RATE-LIMIT' });
    expect(made.told).toEqual([
      { kind: 'sent', purpose: 'badges' },
      { kind: 'sent', purpose: 'newcomers' },
      { kind: 'sent', purpose: 'registration' },
      { kind: 'limited', source: 'own', purpose: 'registration' },
      { kind: 'refused', purpose: 'registration' },
      { kind: 'refused', purpose: 'greeting' },
    ]);
  });
});

describe('a write the hub\'s custody guards (§8.6)', () => {
  it('[FS-NET-3] prepare does what may wait or refuse; start is synchronous up to fetch and reads the session at that moment', async () => {
    const made = world();
    const prepared = await settle(made.api.client.prepare(greeting()));
    expect(made.sent).toEqual([]);
    made.setTemplate({ ...TEMPLATE, headers: { ...TEMPLATE.headers, authorization: 'token-2' } });
    const started = prepared.start();
    // fetch ran inside start(), before any await.
    expect(made.sent).toHaveLength(1);
    expect(made.sent[0]?.headers['authorization']).toBe('token-2');
    expect(Object.keys(made.sent[0]?.headers ?? {}).filter((key) => /^x-cg-/i.test(key))).toEqual([]);
    await settle(started);
    await expect(prepared.start()).rejects.toMatchObject({ kind: 'aborted', sent: false });
    expect(made.sent).toHaveLength(1);

    // The caller gave up between the custody and the request: refused, nothing sent.
    const controller = new AbortController();
    const dropped = await settle(made.api.client.prepare(greeting(controller.signal)));
    expect(dropped.requestId).not.toBe(prepared.requestId);
    controller.abort();
    await expect(dropped.start()).rejects.toMatchObject({ kind: 'aborted', sent: false });
    expect(made.sent).toHaveLength(1);

    // The session went away between the custody and the request: refused, nothing sent.
    const gone = await settle(made.api.client.prepare(greeting()));
    made.setTemplate(null);
    await expect(gone.start()).rejects.toMatchObject({ kind: 'session', sent: false });
    expect(made.sent).toHaveLength(1);
  });

  it('[FS-NET-3] a cooldown refuses the write in prepare — before the custody — and a caller that gave up is told so without a request', async () => {
    const made = world();
    made.facts.push({ requestId: 'own-1', at: T0, accountId: CREATOR, source: 'own' });
    expect(await failure(made.api.client.prepare(greeting()))).toMatchObject({ kind: 'cooling', sent: false });
    const controller = new AbortController();
    controller.abort();
    expect(await failure(made.api.client.prepare(greeting(controller.signal)))).toMatchObject({ kind: 'aborted', sent: false });
    expect(made.sent).toEqual([]);
  });
});

describe('review regressions: dispatch and response boundaries', () => {
  it('[FS-NET-3] a prepared greeting rechecks a newly recorded own 429 synchronously before fetch', async () => {
    const made = world();
    const prepared = await made.api.client.prepare(greeting());
    made.facts.push({ requestId: 'late-own', at: T0, accountId: CREATOR, source: 'own' });
    const result = prepared.start();
    expect(made.sent).toHaveLength(0);
    await expect(result).rejects.toMatchObject({ kind: 'cooling', sent: false, retryAt: T0 + 30_000 });
  });
});

it.each([401, 403])('[ER-050] a late %s with an unreadable body expires only the captured session it used', async (status) => {
  const made = world();
  made.replies.push({ status, brokenBody: true, beforeResponse: () => made.setTemplate({ ...TEMPLATE, observedAt: T0 + 1 }) });
  expect(await failure(made.api.client.call(registration))).toMatchObject({ kind: 'expired', httpStatus: status });
  expect(made.disconnected).toEqual([]);
  await expect(made.api.client.call(registration)).resolves.toMatchObject({ status: 200 });
  made.replies.push({ status, brokenBody: true });
  expect(await failure(made.api.client.call(registration))).toMatchObject({ kind: 'expired' });
  expect(made.disconnected).toEqual([CREATOR]);
});

it('[FS-NET-3] a canonical id learned after prepare cannot hide its new cooldown at dispatch', async () => {
  const made = world();
  const prepared = await made.api.client.prepare(greeting());
  const canonicalId = '300000000000000009';
  made.setTemplate({ ...TEMPLATE, canonicalId });
  made.facts.push({ requestId: 'canonical-late', at: T0, accountId: canonicalId, source: 'own' });
  await expect(prepared.start()).rejects.toMatchObject({ kind: 'cooling', sent: false });
  expect(made.sent).toEqual([]);
});

describe('the creator of a session (AU-032)', () => {
  const LEGACY = '300000000000000099';
  const me = { status: 200, body: JSON.stringify({ success: true, response: { account: { id: CREATOR } } }) };
  const paths = (made: ReturnType<typeof world>): string[] => made.sent.map((request) => new URL(request.url).pathname);

  it('[AU-032] a token naming another id: /account/me is asked with that very session, the creator bound to it, then the call goes', async () => {
    const made = world();
    made.setTemplate({ ...TEMPLATE, legacyId: LEGACY });
    made.replies.push(me, { status: 200 });
    await settle(made.api.client.call(registration));
    expect(paths(made)).toEqual(['/api/v1/account/me', `/api/v1/group/${GROUP}/`]);
    expect(made.sent[0]?.headers['authorization']).toBe('token-1');
    expect(made.session.forAccount(CREATOR)?.legacyId).toBe(LEGACY);
    await settle(made.api.client.call(registration));
    expect(paths(made)).toHaveLength(3);
  });

  it('[AU-032] an answer naming someone else binds nothing to the creator asked for', async () => {
    const made = world();
    made.setTemplate({ ...TEMPLATE, legacyId: LEGACY });
    made.replies.push({ status: 200, body: JSON.stringify({ success: true, response: { account: { id: '300000000000000555' } } }) });
    expect(await failure(made.api.client.call(registration))).toMatchObject({ kind: 'session', sent: false });
    expect(paths(made)).toEqual(['/api/v1/account/me']);
    expect(made.session.forAccount(CREATOR)).toBeNull();
  });
});

describe('[EXT-02] internal request IDs', () => {
  it('registers the prepared UUID synchronously before dispatch and sends only the standard POST headers', async () => {
    const made = world();
    const finish = vi.fn();
    const track = vi.fn(() => {
      expect(made.sent).toHaveLength(0);
      return { finish };
    });
    made.session.trackOwnRequest = track;
    const prepared = await settle(made.api.client.prepare(greeting()));
    expect(track).not.toHaveBeenCalled();
    const now = String(Date.now());
    const started = prepared.start();
    expect(track).toHaveBeenCalledExactlyOnceWith({
      clientRequestId: prepared.requestId, method: 'POST', url: `${FANSLY_API_BASE}message?ngsw-bypass=true`,
      legacyId: CREATOR, transport: 'direct', clientTs: now,
    });
    expect(made.sent[0]?.headers).toEqual({
      authorization: 'token-1', 'fansly-client-id': 'client-1', 'fansly-session-id': 'session-1',
      'fansly-client-ts': now, 'fansly-client-check': 'check-message', 'content-type': 'application/json',
    });
    expect(JSON.stringify(made.sent)).not.toContain(prepared.requestId);
    await settle(started);
    expect(finish).toHaveBeenCalledExactlyOnceWith(true);
  });

  it.each(['throw', 'network', 'http'])('finishes once on %s and drops a synchronous refusal immediately', async (outcome) => {
    const made = world();
    const finish = vi.fn();
    made.session.trackOwnRequest = () => ({ finish });
    if (outcome === 'throw') {
      made.api.client.transport.route = async () => ({ transport: 'direct', holds: () => true, send: () => { throw new Error('not dispatched'); } });
    } else {
      made.replies.push(outcome === 'network' ? 'network' : { status: 429 });
    }
    await failure(made.api.client.call(greeting()));
    expect(finish).toHaveBeenCalledExactlyOnceWith(outcome !== 'throw');
  });
});
