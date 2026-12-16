import { describe, expect, it } from 'vitest';
import { createNetworkSession, legacyAccount, type OwnRequestObservation, type RequestFact } from './network-session';
import { createMemoryKv } from './test-support/memory-kv';

declare function btoa(value: string): string;

const PAGE = 'https://fansly.com/messages/9';
const API = 'https://apiv3.fansly.com/api/v1/message';
const OWN = 'moz-extension://our-id/';
const account = '123456789012345678';
const other = '123456789012345679';
let clientTimestamp = 100;
const headers = (id = account, token = 'fresh', check = 'message-check') => [
  { name: 'Authorization', value: btoa(`${id}:${token}`) },
  { name: 'fansly-client-id', value: 'client' }, { name: 'fansly-session-id', value: 'session' },
  { name: 'fansly-client-ts', value: String(++clientTimestamp) }, { name: 'fansly-client-check', value: check },
];
const request = (requestId: string, change: Partial<RequestFact> = {}): RequestFact => ({ phase: 'headers', requestId, url: API, tabId: 1, frameId: 0, documentUrl: PAGE, originUrl: PAGE, requestHeaders: headers(), ...change });
const complete = (fact: RequestFact, statusCode = 200): RequestFact => ({ ...fact, phase: 'completed', statusCode });
function setup(store = createMemoryKv()) {
  let now = 10_000;
  const service = createNetworkSession({ storage: store.open(), key: 'session', now: () => now,
    timestampHeader: 'fansly-client-ts', ownOrigin: OWN, pageRequest: (fact) => fact.tabId >= 0 && fact.frameId === 0 && fact.documentUrl?.startsWith('https://fansly.com/') === true && fact.originUrl?.startsWith('https://fansly.com/') === true,
    apiRequest: (url) => url.startsWith('https://apiv3.fansly.com/api/v1/'),
    requiredHeaders: ['authorization', 'fansly-client-id', 'fansly-client-ts', 'fansly-session-id'], materialHeaders: ['authorization', 'fansly-client-id', 'fansly-session-id'], checkHeader: 'fansly-client-check', accountOf: legacyAccount,
    familyOf: (url) => url.includes('/account') ? 'account' : 'message',
  });
  return { service, store, advance: (ms: number) => { now += ms; } };
}

// Firefox cannot identify an MV3 neighbour which repeats a page's headers.
// A rejected replay must not replace the template; an accepted one may.
describe('[host:fansly] [BG-007] [AU-031] FS-NET-2 passive session observation', () => {
  it('observes our lost request and its late answer under the client id, without exposing headers or accepting a neighbour', async () => {
    const { service } = setup();
    await service.setEnabled(true);
    const seen: OwnRequestObservation[] = [];
    const off = service.onOwnRequest((fact) => seen.push(fact));
    service.trackOwnRequest({ clientRequestId: 'client-id', method: 'POST', url: API, legacyId: account });
    const own = request('browser-id', { method: 'POST', originUrl: OWN, tabId: -1 });
    for (const originUrl of [PAGE, 'moz-extension://neighbour/']) {
      const spoof = { ...own, requestId: 'spoof', originUrl, documentUrl: OWN, requestHeaders: [...headers(), { name: 'x-cg-request-id', value: 'client-id' }] };
      await service.accept(spoof);
      await service.accept(complete(spoof));
    }
    await service.accept(own);
    await service.accept({ ...own, phase: 'error' });
    await service.accept(complete(own));
    expect(seen).toEqual([
      { clientRequestId: 'client-id', phase: 'headers' },
      { clientRequestId: 'client-id', phase: 'error' },
      { clientRequestId: 'client-id', phase: 'completed', statusCode: 200 },
    ]);
    off();
    await service.accept(own);
    expect(seen).toHaveLength(3);
  });
  it('relay, background, foreign/unknown origin and child frames never supply a template', async () => {
    const { service } = setup(); await service.setEnabled(true);
    for (const change of [{ originUrl: OWN }, { originUrl: 'moz-extension://foreign/' }, { documentUrl: OWN }, { tabId: -1 }, { frameId: 2 }, { documentUrl: 'https://foreign.example/' }, { documentUrl: '' }]) {
      const fact = request('bad', change); await service.accept(fact); await service.accept(complete(fact));
      expect(service.forTab(1)).toBeNull();
    }
  });
  it('an older completion cannot switch back accounts', async () => {
    const { service, store } = setup(); await service.setEnabled(true);
    await service.accept(request('old'));
    await service.accept(request('new', { requestHeaders: headers(other) }));
    await service.accept(complete(request('new'))); await service.accept(complete(request('old')));
    expect(service.forTab(1)?.legacyId).toBe(other);
    const restored = setup(store).service; await restored.setEnabled(true);
    expect(restored.forTab(1)?.legacyId).toBe(other);
    expect(restored.forAccount(account)).toBeNull();
  });
  it('a failed write keeps the session usable and the next write carries it; revoke clears credentials in memory and session', async () => {
    const { service, store } = setup(); await service.setEnabled(true);
    await service.accept(request('one')); await service.accept(complete(request('one')));
    store.failNext('set');
    const next = request('two', { requestHeaders: headers(account, 'changed') });
    await service.accept(next);
    await expect(service.accept(complete(next))).rejects.toThrow();
    expect(service.forTab(1)?.headers['authorization']).toBe(btoa(`${account}:changed`));
    await service.register(2);
    expect(store.read<{ templates: { headers: Record<string, string> }[] }>('session')?.templates[0]?.headers['authorization']).toBe(btoa(`${account}:changed`));
    await service.setEnabled(false);
    expect(store.read<{ templates: unknown[] }>('session')?.templates).toEqual([]);
  });
});

it('[host:fansly] [LG-026] [FS-PRIV-2] page snapshot keeps only header names, ownership and age across switching and revoke', async () => {
  const { service, advance } = setup();
  await service.setEnabled(true);
  const captured = request('diagnostics', { requestHeaders: [...headers(account, 'unique-token-material', 'unique-check-material').map((header) => header.name === 'Authorization' ? header : { ...header, value: `unique-${header.name}-material` }), { name: 'cookie', value: 'unique-cookie-material' }] });
  await service.accept(captured); await service.accept(complete(captured));
  await service.resolveIdentity(account, other, service.forTab(1) ?? { headers: {} });
  advance(1500);
  const snapshot = service.diagnostics(1);
  expect(snapshot).toEqual({ present: true, ageMs: 1500, accountId: other, headerNames: ['authorization', 'fansly-client-check', 'fansly-client-id', 'fansly-client-ts', 'fansly-session-id'] });
  const wire = JSON.stringify(snapshot);
  for (const header of captured.requestHeaders ?? []) if ((header.value?.length ?? 0) > 3) expect(wire).not.toContain(header.value);
  expect(wire).not.toContain('unique-');
  expect(service.diagnostics(2)).toEqual({ present: false, ageMs: null, accountId: null, headerNames: [] });
  await service.disconnect(other);
  expect(service.diagnostics(1).present).toBe(false);
  await service.setEnabled(false);
  expect(service.diagnostics(1)).toEqual({ present: false, ageMs: null, accountId: null, headerNames: [] });
});

describe('[EXT-02] passive correlation of requests from our origin', () => {
  const direct = (requestId: string, change: Partial<RequestFact> = {}) =>
    request(requestId, { method: 'POST', originUrl: `${OWN}background.html`, tabId: -1, ...change });
  const call = { legacyId: account, method: 'post', url: API };
  async function observing() {
    const context = setup();
    await context.service.setEnabled(true);
    const seen: OwnRequestObservation[] = [];
    context.service.onOwnRequest((fact) => seen.push(fact));
    return { ...context, seen };
  }

  it('ignores preflight and wrong methods, URLs and origins, then separates concurrent models and transports', async () => {
    const { service, seen } = await observing();
    service.trackOwnRequest({ ...call, clientRequestId: 'first', url: API.replace('.com/', '.com:443/') });
    service.trackOwnRequest({ ...call, clientRequestId: 'second', legacyId: other });
    service.trackOwnRequest({ ...call, clientRequestId: 'relay', transport: 'tab' });
    for (const change of [{ method: 'OPTIONS' }, { method: 'GET' }, { url: API + '?changed' }, { originUrl: 'moz-extension://other/' }]) {
      const ignored = direct('ignored', change);
      await service.accept(ignored);
      await service.accept(complete(ignored));
    }
    await service.accept(direct('b', { requestHeaders: headers(other) }));
    await service.accept(direct('relay', { tabId: 7, originUrl: OWN + 'relay.html#frame' }));
    await service.accept(direct('a'));
    expect(seen.map((event) => event.clientRequestId)).toEqual(['second', 'relay', 'first']);
  });

  it('uses the standard timestamp when available and FIFO for identical attempts, including a same-ID resend', async () => {
    const { service, seen } = await observing();
    const timed = (requestId: string, value: string) => direct(requestId, {
      requestHeaders: headers().map((h) => h.name === 'fansly-client-ts' ? { ...h, value } : h),
    });
    service.trackOwnRequest({ ...call, clientRequestId: 'one', clientTs: '11' });
    service.trackOwnRequest({ ...call, clientRequestId: 'two', clientTs: '11' });
    service.trackOwnRequest({ ...call, clientRequestId: 'three', clientTs: '12' });
    await service.accept(timed('third', '12'));
    await service.accept(timed('first', '11'));
    await service.accept({ ...timed('first', '11'), phase: 'error' });
    await service.accept(timed('first', '11'));
    await service.accept(complete(timed('first', '11')));
    await service.accept(timed('second', '11'));
    expect(seen.map((event) => event.clientRequestId)).toEqual(['three', 'one', 'one', 'one', 'one', 'two']);
  });

  it('correlates a completion without headers only when the method is known', async () => {
    const { service, seen } = await observing();
    service.trackOwnRequest({ ...call, clientRequestId: 'without-headers' });
    const fact = { phase: 'completed', statusCode: 429, url: API, tabId: -1, frameId: 0, originUrl: OWN } as const;
    await service.accept({ ...fact, requestId: 'unknown-method' });
    await service.accept({ ...fact, requestId: 'known-method', method: 'POST' });
    expect(seen).toEqual([{ clientRequestId: 'without-headers', phase: 'completed', statusCode: 429 }]);
    expect(service.rateLimits()[1]).toMatchObject({ accountId: account, clientRequestId: 'without-headers' });
  });

  it('binds an error before headers and follows a browser retry with a new ID only while the fetch is pending', async () => {
    const { service, seen } = await observing();
    const handle = service.trackOwnRequest({ ...call, clientRequestId: 'lost' });
    const error = { phase: 'error', method: 'POST', requestId: 'refused', url: API, tabId: -1, frameId: 0, documentUrl: OWN } as const;
    await service.accept(error);
    await service.accept(direct('resend'));
    await service.accept({ ...error, requestId: 'resend' });
    handle.finish(true);
    await service.accept(direct('another'));
    await service.accept(complete(direct('resend')));
    expect(seen).toEqual([
      { clientRequestId: 'lost', phase: 'error' },
      { clientRequestId: 'lost', phase: 'headers' },
      { clientRequestId: 'lost', phase: 'error' },
      { clientRequestId: 'lost', phase: 'completed', statusCode: 200 },
    ]);
  });

  it('drops unsent and invalid attempts immediately, and allows late headers for five seconds after a response', async () => {
    const { service, seen, advance } = await observing();
    service.trackOwnRequest({ ...call, clientRequestId: 'bad id' });
    service.trackOwnRequest({ ...call, clientRequestId: 'refused' }).finish(false);
    const sent = service.trackOwnRequest({ ...call, clientRequestId: 'sent' });
    sent.finish(true);
    sent.finish(false);
    service.trackOwnRequest({ ...call, clientRequestId: 'expired' }).finish(true);
    advance(4999);
    await service.accept(direct('late'));
    advance(1);
    await service.accept(direct('too-late'));
    expect(seen).toEqual([{ clientRequestId: 'sent', phase: 'headers' }]);
  });

  it('bounds pending attempts, expires them and forgets them on revoke without persisting the queue', async () => {
    const { service, store, advance, seen } = await observing();
    for (let i = 0; i <= 256; i++) service.trackOwnRequest({ ...call, clientRequestId: `call-${i}` });
    await service.register(1);
    expect(JSON.stringify(store.read('session'))).not.toContain('call-');
    await service.accept(direct('first'));
    advance(120_000);
    await service.accept(direct('expired'));
    service.trackOwnRequest({ ...call, clientRequestId: 'revoked' });
    await service.setEnabled(false);
    await service.setEnabled(true);
    await service.accept(direct('after-revoke'));
    expect(seen).toEqual([{ clientRequestId: 'call-1', phase: 'headers' }]);
  });

  it('attributes the relay 429 to its token even when the registered tab switches accounts mid-flight', async () => {
    const { service } = await observing();
    await service.register(1);
    const page = request('initial', { requestHeaders: headers(other) });
    await service.accept(page);
    await service.accept(complete(page));
    service.trackOwnRequest({ ...call, legacyId: other, clientRequestId: 'in-flight', transport: 'tab' });
    const relay = direct('relay', { tabId: 1, requestHeaders: headers(other) });
    await service.accept(relay);
    await service.accept(request('switch'));
    await service.accept(complete(request('switch')));
    expect(service.forTab(1)?.legacyId).toBe(account);
    await service.accept(complete(relay, 429));
    expect(service.rateLimits()).toMatchObject([{ source: 'own', accountId: other, clientRequestId: 'in-flight' }]);
  });
});

describe('review regression: session response identity', () => {
  it('[CE-BG-01] keeps only proven creator IDs available on wake and after 401/403 until revoked', async () => {
    const { service, store } = setup();
    await service.setEnabled(true);
    const fact = request('capture');
    await service.accept(fact);
    await service.accept(complete(fact));
    expect(service.canonicalOf(account)).toBeNull();
    await service.resolveIdentity(account, other, service.forTab(1)!);

    const restored = setup(store).service;
    await restored.ready;
    expect(restored.forAccount(account)).toBeNull();
    expect(restored.canonicalOf(account)).toBe(other);
    expect(restored.canonicalOf(other)).toBeNull();
    await restored.setEnabled(true);
    expect(restored.forAccount(account)?.connected).toBe(true);
    await restored.disconnect(other);
    expect(restored.forAccount(account)).toBeNull();
    expect(restored.canonicalOf(account)).toBe(other);
    await restored.setEnabled(false);
    expect(restored.canonicalOf(account)).toBeNull();
  });

  it('a late 401/403 cannot disconnect a recaptured session, including an identical token', async () => {
    const { service } = setup();
    await service.setEnabled(true);
    await service.accept(request('first')); await service.accept(complete(request('first')));
    const used = service.forAccount(account)!;
    await service.accept(request('recaptured'));
    // Queue the successful recapture before the old request's disconnect.
    const accepted = service.accept(complete(request('recaptured')));
    const disconnected = service.disconnect(account, used);
    await accepted; await disconnected;
    expect(service.forAccount(account)?.connected).toBe(true);
    await service.disconnect(account, service.forAccount(account)!);
    expect(service.forAccount(account)).toBeNull();
  });
});

