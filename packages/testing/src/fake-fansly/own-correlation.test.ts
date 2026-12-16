import type { KeyValuePort } from '@cg/core/services';
import { createNetworkSession, legacyAccount, type RequestFact } from '@cg/core/services/network-session';
import { createFanslyApi, type FanslyObservation } from '@cg/fansly-api';
import { expect, it } from 'vitest';

import { startFakeFansly } from './index';

const now = () => Date.UTC(2026, 11, 16);
const ownOrigin = 'moz-extension://test/';
const pageOrigin = 'http://localhost:3000';

it.each(['client-first', 'observer-first'])('[EXT-02] one 429 on the wire is one limit with Retry-After (%s)', async (order) => {
  const stand = await startFakeFansly({ pageOrigin });
  try {
    stand.command({ op: 'api', rules: [{ route: 'message.send', caller: 'ours', outcome: { kind: 'status', status: 429, retryAfterS: 90 } }] });
    const base = `${stand.apiOrigin}/api/v1/`;
    const storage: KeyValuePort = {
      get: async () => ({ ok: true, value: {} }),
      set: async () => ({ ok: true, value: undefined }),
      remove: async () => ({ ok: true, value: undefined }),
      keys: async () => ({ ok: true, value: [] }),
      onChanged: () => () => undefined,
    };
    const sample = { authorization: stand.token, 'fansly-client-id': 'client', 'fansly-session-id': 'session', 'fansly-client-ts': '1' };
    const session = createNetworkSession({
      storage, key: 'test', now, ownOrigin, apiRequest: (url) => url.startsWith(base), pageRequest: (fact) => fact.originUrl === pageOrigin,
      accountOf: legacyAccount, familyOf: () => null, requiredHeaders: Object.keys(sample), materialHeaders: ['authorization'],
      checkHeader: 'fansly-client-check', timestampHeader: 'fansly-client-ts',
    });
    await session.setEnabled(true);
    const page = { requestId: 'capture', tabId: 1, frameId: 0, originUrl: pageOrigin, method: 'GET', url: base + 'account/me' };
    await session.accept({ ...page, phase: 'headers', requestHeaders: Object.entries(sample).map(([name, value]) => ({ name, value })) });
    await session.accept({ ...page, phase: 'completed', statusCode: 200 });

    const observed: FanslyObservation[] = [];
    const facts: RequestFact[] = [];
    async function deliver() {
      for (const fact of facts) await session.accept(fact);
      await api.pacer.sync();
    }
    const api = createFanslyApi({
      base, session, storage, now, observe: (event) => observed.push(event),
      fetch: async (url, init) => {
        const response = await fetch(url, init);
        const browser = { url, method: init.method!, requestId: 'browser', originUrl: ownOrigin, tabId: -1, frameId: 0 };
        const requestHeaders = [...new Headers(init.headers)].map(([name, value]) => ({ name, value }));
        facts.push({ ...browser, phase: 'headers', requestHeaders }, { ...browser, phase: 'completed', statusCode: response.status });
        if (order === 'observer-first') await deliver();
        return response;
      },
    });
    const account = stand.state.world.creatorId;
    const prepared = await api.client.prepare({ purpose: 'greeting', route: 'message.send', account, body: { type: 1, groupId: '123', content: 'test' } });
    await expect(prepared.start()).rejects.toMatchObject({ kind: 'rate-limited', retryAt: now() + 90_000 });
    if (order === 'client-first') await deliver();

    expect(stand.journal.calls('ours')).toMatchObject([{ status: 429, detail: { wire: expect.stringMatching(/^[a-f0-9]{16}$/) } }]);
    expect(stand.journal.violations()).toEqual([]);
    expect(session.rateLimits()).toMatchObject([{ requestId: 'browser', clientRequestId: prepared.requestId, accountId: account }]);
    expect(api.pacer.view({ legacyId: account, canonicalId: null })).toMatchObject({ level: 1, cooldownUntil: now() + 90_000 });
    expect(observed.filter((event) => event.kind === 'limited')).toEqual([{ kind: 'limited', source: 'own', purpose: 'greeting' }]);
  } finally {
    await stand.close();
  }
});
