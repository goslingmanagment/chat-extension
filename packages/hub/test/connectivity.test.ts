// The connection as the hub layer tells it (wave E2): every ended call once, with where it broke off; the light probes
// carry nothing of the person; and a report goes only where it may.

import { CONNECTIVITY_CAPABILITY, type ConnectivityReport } from '@cg/contracts';
import { BOOTSTRAP_PILOT_ON, HTTP_SCENARIOS, HUB_ROUTE_PATHS, NOW_MS, PAGE, WORLD } from '@cg/testing/hub';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CONNECTIVITY_PROBES, PROBE_BUDGET_MS, RequestRefused, SYSTEM_CLOCK, runConnectivityProbes, standProbes, type FetchLike } from '../src/index';
import { json, testEnv } from './support/fake-hub';
import { flush, makeHarness, signIn, type Harness } from './support/harness';
import { scenarioNamed, signInWorld } from './support/world';

const SIGN_IN = scenarioNamed(HTTP_SCENARIOS, 'sign-in-and-bootstrap-all-off');

beforeEach(() => {
  vi.useFakeTimers({ now: NOW_MS, toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the light probes', () => {
  it('four GETs without a token, cookies, a client version or a body; the names that are not the hub’s are asked blind', async () => {
    const asked: { url: string; init: RequestInit | undefined }[] = [];
    const fetchImpl: FetchLike = (url, init) => {
      asked.push({ url, init });
      return Promise.resolve(new Response('ok', { status: url.endsWith('robots.txt') ? 503 : 200 }));
    };
    const results = await runConnectivityProbes(CONNECTIVITY_PROBES, fetchImpl, SYSTEM_CLOCK);
    expect(results.map(({ id, outcome, status }) => [id, outcome, status])).toEqual([['hub_api', 'ok', 200], ['hub_site', 'http_error', 503], ['diag_main', 'ok', 200], ['diag_spare', 'ok', 200]]);
    for (const { init } of asked) {
      expect(init).toMatchObject({ method: 'GET', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
      expect(init).not.toHaveProperty('headers');
      expect(init).not.toHaveProperty('body');
    }
    expect(asked.map(({ url, init }) => [new URL(url).hostname, init?.mode])).toEqual([['gosling-agency.ru', 'cors'], ['gosling-agency.ru', 'cors'], ['diag.gosling-agency.com', 'no-cors'], ['diag.gosling.agency', 'no-cors']]);
  });

  it('a name that is silent costs the budget and no more; one that refuses is told apart from it', async () => {
    const fetchImpl: FetchLike = (url, init) =>
      url.includes('diag') ? Promise.reject(new TypeError('NetworkError')) : new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
    const round = runConnectivityProbes(CONNECTIVITY_PROBES, fetchImpl, SYSTEM_CLOCK);
    await vi.advanceTimersByTimeAsync(PROBE_BUDGET_MS);
    expect((await round).map(({ outcome, ms }) => [outcome, ms])).toEqual([['timeout', PROBE_BUDGET_MS], ['timeout', PROBE_BUDGET_MS], ['fetch_error', 0], ['fetch_error', 0]]);
  });

  it('a test build asks nobody but its own stand', () => {
    expect(new Set(standProbes('http://127.0.0.1:4100').map((probe) => new URL(probe.url).origin))).toEqual(new Set(['http://127.0.0.1:4100']));
  });
});

describe('the ended calls', () => {
  let h: Harness;
  function start(served = true, testBuild = true): Promise<unknown> {
    h = makeHarness({ paths: HUB_ROUTE_PATHS, env: testEnv({ testBuild }) });
    const capabilities = BOOTSTRAP_PILOT_ON.capabilities.filter((capability) => served || capability !== CONNECTIVITY_CAPABILITY);
    return signIn(h, signInWorld(SIGN_IN, { ...BOOTSTRAP_PILOT_ON, capabilities }, WORLD.user.username));
  }
  afterEach(() => h.facade.dispose());

  it('one fact a call, whoever waits for it: how it ended, where it broke off, and its page', async () => {
    await start();
    await flush();
    h.ended.length = 0;
    h.hub.on('clientBootstrap', () => 'network-error');
    // Two ask, one call answers both: one fact. (The bootstrap's own repeat comes 5 s later and is a call of its own.)
    await Promise.allSettled([h.facade.bootstrap({ force: true }), h.facade.bootstrap({ force: true })]);
    expect(h.ended.filter((fact) => fact.route === 'clientBootstrap')).toMatchObject([{ ok: false, stage: 'before_headers', status: null, code: 'CG-NETWORK', pageLabel: null }]);

    h.ended.length = 0;
    h.hub.on('clientFanClaimStatus', () => json(502, { error: 'bad_gateway' }));
    const refused = Promise.allSettled([h.facade.claimStatus(PAGE, WORLD.newFan)]);
    await vi.advanceTimersByTimeAsync(60_000);
    await refused;
    expect(h.ended.filter((fact) => fact.route === 'clientFanClaimStatus')).toMatchObject([{ ok: false, stage: 'after_headers', status: 502, pageLabel: PAGE }]);
  });

  it('a request the background refused to send is no request that got no answer: it has no stage', async () => {
    await start();
    await flush();
    h.ended.length = 0;
    h.hub.on('clientBootstrap', () => {
      throw new RequestRefused('refused');
    });
    await Promise.allSettled([h.facade.bootstrap({ force: true })]);
    expect(h.ended.filter((fact) => fact.route === 'clientBootstrap')).toMatchObject([{ ok: false, stage: null }]);
  });

  it('a report and a ticket go to a hub that takes them, and in a release build to the agency’s own alone', async () => {
    const report = { schemaVersion: 1 } as unknown as ConnectivityReport;
    await start(false);
    await expect(h.facade.connectivityReport(report)).rejects.toMatchObject({ reason: CONNECTIVITY_CAPABILITY });
    await expect(h.facade.connectivityTicket()).rejects.toMatchObject({ reason: CONNECTIVITY_CAPABILITY });
    h.facade.dispose();
    // The stand's address under a release build: a device token of another hub gets no report.
    await start(true, false);
    await expect(h.facade.connectivityReport(report)).rejects.toMatchObject({ reason: 'hub_origin' });
    expect(h.hub.of('clientConnectivityReport')).toEqual([]);
    expect(h.hub.of('clientConnectivityTicket')).toEqual([]);
  });
});
