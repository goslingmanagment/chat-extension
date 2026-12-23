// The connection to the hub, wired (wave E2): a failed call is counted once whatever tabs wait for it, an outage is
// followed and reported under both consents and with no tab open, and each consent takes back exactly its own.

import { CONNECTIVITY_CAPABILITY, CONNECTIVITY_REPORT_ORIGIN, ConnectivityReportSchema, connectivityTextProblem } from '@cg/contracts';
import { LOCAL_KEYS, SESSION_KEYS } from '@cg/core/domain';
import { callsTo } from '@cg/testing/fake-hub';
import { WORLD } from '@cg/testing/hub';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CONNECTIVITY_ALARM, doctorUrlOf } from '../src/composition/background/connectivity.ts';
import { admitted, bindingOf, opsOf, signInWithPersona, startReply, workingTab } from './support/tabs.ts';
import { createWorld, settingsFor, sleep, until, type World } from './support/world.ts';

const TECHNICAL = 'technicalAndInteraction';

let w: World;
beforeEach(() => {
  for (const level of ['debug', 'info', 'warn', 'error'] as const) vi.spyOn(console, level).mockImplementation(() => undefined);
  // A release build: the reports go to the agency's own hub and to no other, so the in-process hub stands under its name.
  w = createWorld({ settings: settingsFor(CONNECTIVITY_REPORT_ORIGIN) });
  w.hub.setOrigin(CONNECTIVITY_REPORT_ORIGIN);
});
afterEach(async () => {
  w.dispose();
  await sleep(30);
  vi.restoreAllMocks();
});

/** The health counters as the event page keeps them, every window together. */
function counters(): Record<string, number> {
  const sums: Record<string, number> = {};
  const walk = (value: unknown): void => {
    if (typeof value !== 'object' || value === null) return;
    for (const [key, inner] of Object.entries(value)) {
      if (key === 'counters' && typeof inner === 'object' && inner !== null) {
        const pairs = (Array.isArray(inner) ? inner.map((entry: unknown) => (Array.isArray(entry) ? entry : [(entry as { name?: unknown }).name, (entry as { count?: unknown }).count])) : Object.entries(inner)) as [string, number][];
        for (const [name, count] of pairs) sums[name] = (sums[name] ?? 0) + count;
      } else walk(inner);
    }
  };
  for (const area of [w.fake.areas.session, w.fake.areas.local]) for (const [key, value] of area) if (key.includes('health')) walk(value);
  return sums;
}
const network = (): Record<string, number> => Object.fromEntries(Object.entries(counters()).filter(([name]) => /^CG-(HUB|NETWORK|TIMEOUT)|^hub\./.test(name)));
const outbox = (): unknown[] => (w.fake.areas.local.get(LOCAL_KEYS.connectivityOutbox) as { items: unknown[] } | undefined)?.items ?? [];
const followed = (): unknown => (w.fake.areas.session.get(SESSION_KEYS.connectivityWatch) as { outage: unknown } | undefined)?.outage ?? null;
const reports = () => callsTo(w.hub.read().entries, 'clientConnectivityReport');
const REPORTS_PATH = '/api/v1/client/connectivity-reports';
const tries = (): number => w.wire.filter((call) => call.url === REPORTS_PATH).length;

/** Moves the clock of the event page on; it goes on ticking. */
function later(ms: number): void {
  const real = Date.now.bind(Date);
  vi.spyOn(Date, 'now').mockImplementation(() => real() + ms);
}

/** The hub answers the reports' route with this, and every other one as before. */
function reportsAnswer(status: number, headers: Record<string, string> = {}): void {
  const { fetch } = w.hub;
  vi.spyOn(w.hub, 'fetch').mockImplementation((input, init) =>
    new URL(typeof input === 'string' || input instanceof URL ? input : input.url).pathname === REPORTS_PATH ? Promise.resolve(new Response(JSON.stringify({ error: 'refused', message: 'refused', statusCode: status }), { status, headers: { 'content-type': 'application/json', ...headers } })) : fetch.call(w.hub, input, init),
  );
}

async function granted(): Promise<ReturnType<World['page']>> {
  w.fake.permissions.data_collection.add(TECHNICAL);
  w.start();
  await signInWithPersona(w);
  const page = w.page();
  // As the pages do it: the hub's capabilities first.
  const known = await page.request('bootstrap.get', {});
  expect(known.ok ? known.payload.capabilities : known.error).toContain(CONNECTIVITY_CAPABILITY);
  expect(await page.request('connectivity.state', {})).toEqual({ ok: true, payload: { available: true, granted: false, answered: false, queued: 0 } });
  expect(await page.request('connectivity.consent', { granted: true })).toEqual({ ok: true, payload: { available: true, granted: true, answered: true, queued: 0 } });
  return page;
}

describe('the anonymous counters', () => {
  it('a call that failed is counted once, however many tabs and pages asked for it; the background’s own also as hub.shared', async () => {
    w.fake.permissions.data_collection.add(TECHNICAL);
    w.start();
    await signInWithPersona(w);
    const tabs = [await workingTab(w, 7), await workingTab(w, 8), await workingTab(w, 9)];
    const before = network();
    w.net.down = true;
    const answers = await Promise.all([...tabs.map((tab) => tab.client.request('bootstrap.get', { force: true })), w.page().request('bootstrap.get', { force: true })]);
    // An older bootstrap may be served meanwhile: what counts is the one call behind the four questions.
    expect(answers).toHaveLength(4);
    await until(() => (network()['CG-NETWORK'] ?? 0) > (before['CG-NETWORK'] ?? 0), 'the failure is counted');
    await sleep(300);
    expect((network()['CG-NETWORK'] ?? 0) - (before['CG-NETWORK'] ?? 0)).toBe(1);
    expect((network()['hub.shared'] ?? 0) - (before['hub.shared'] ?? 0)).toBe(1);
  });

  it('a generation that found no hub is counted once: by its operation, after its own retry, and not by its stream', async () => {
    w.fake.permissions.data_collection.add(TECHNICAL);
    w.start();
    await signInWithPersona(w);
    const tab = await workingTab(w);
    await workingTab(w, 8);
    const binding = await bindingOf(tab);
    const before = network();
    w.net.down = true;
    const opId = admitted(await startReply(tab, binding));
    await until(async () => (await opsOf(tab)).find((op) => op.opId === opId)?.state === 'failed', 'the generation failed');
    await sleep(300);
    const code = (await opsOf(tab)).find((op) => op.opId === opId)?.error?.code ?? '';
    expect((network()[code] ?? 0) - (before[code] ?? 0)).toBe(1);
    expect(network()['hub.shared'] ?? 0).toBe(before['hub.shared'] ?? 0);
  });
});

describe('the named reports', () => {
  it('an outage without any tab open: followed by its own alarm, reported once when the hub is back, with nothing but counts, codes and moments', async () => {
    const page = await granted();
    w.net.down = true;
    await Promise.all([page.request('bootstrap.get', { force: true }), page.request('catalog.get', { force: true })]);
    await until(() => followed() !== null, 'an episode is open');
    await until(() => w.fake.alarms.has(CONNECTIVITY_ALARM), 'its alarm is armed');
    expect(reports()).toHaveLength(0);
    w.net.down = false;
    later(20_000);
    // The minute of the probes is not up yet by the clock: the answers of the hub themselves end the episode.
    await page.request('bootstrap.get', { force: true });
    await page.request('catalog.get', { force: true });
    w.fake.fireAlarm(CONNECTIVITY_ALARM);
    await until(() => reports().length === 1, 'the report arrived');
    const [report] = w.wire.filter((call) => call.url === REPORTS_PATH).map((call) => JSON.parse(call.body ?? 'null') as unknown);
    const parsed = ConnectivityReportSchema.parse(report);
    expect(parsed).toMatchObject({ suite: 'ext_outage', trigger: 'auto', run: { phase: 'closed' } });
    expect(parsed).not.toHaveProperty('source');
    expect(connectivityTextProblem(JSON.stringify(report))).toBeNull();
    expect(JSON.stringify(report)).not.toContain(WORLD.user.username);
    await until(() => outbox().length === 0, 'nothing waits');
    await until(() => !w.fake.alarms.has(CONNECTIVITY_ALARM), 'the alarm is gone');
    expect(reports()).toHaveLength(1);
  });

  it('a hub that takes no reports now is asked once and left alone for as long as it says, whatever else it answers', async () => {
    const page = await granted();
    const facts = await page.request('connectivity.check', {});
    if (!facts.ok) throw new Error(facts.error.code);
    reportsAnswer(429, { 'retry-after': '1800' });
    expect(await page.request('connectivity.send', { facts: facts.payload, previews: null })).toEqual({ ok: true, payload: { result: 'queued' } });
    const asked = tries();
    expect(asked).toBeGreaterThan(0);
    for (let i = 0; i < 5; i += 1) expect(await page.request('bootstrap.get', { force: true })).toMatchObject({ ok: true });
    w.fake.fireAlarm(CONNECTIVITY_ALARM);
    await sleep(100);
    expect(tries()).toBe(asked);
    expect(outbox()).toHaveLength(1);
    expect((w.fake.areas.local.get(LOCAL_KEYS.connectivityOutbox) as { pause: { by: string; until: number } }).pause).toMatchObject({ by: 'hub' });
    expect((w.fake.areas.local.get(LOCAL_KEYS.connectivityOutbox) as { pause: { until: number } }).pause.until).toBeGreaterThan(Date.now() + 1_700_000);
  });

  it.each([400, 409, 413, 422])('a check the hub refuses for good (%i) is not «sent»', async (status) => {
    const page = await granted();
    const facts = await page.request('connectivity.check', {});
    if (!facts.ok) throw new Error(facts.error.code);
    reportsAnswer(status);
    expect(await page.request('connectivity.send', { facts: facts.payload, previews: null })).toEqual({ ok: true, payload: { result: 'refused' } });
    expect(outbox()).toEqual([]);
  });

  it('only previews that stop half-way are reported as breaking off: not full photos, and not addresses whose time is up', async () => {
    await granted();
    const tab = await workingTab(w);
    const told = async (counted: Record<string, number>) => {
      const at = Date.now();
      expect(await tab.client.request('health.report', { report: { windowFrom: at - 60_000, windowTo: at, host: null, perf: [], counters: counted, footprint: { cachesKB: 0, domNodes: 0 } } })).toMatchObject({ ok: true });
    };
    await told({ 'photo.read.truncated_eof': 3, 'photo.variant.full.cut': 3 });
    await told({ 'photo.read.stall_mid_body': 3, 'photo.variant.thumb.cut': 3 });
    await told({ 'preview.page.error_fast': 5, 'photo.read.http_error': 5, 'photo.variant.preview.failed': 5, 'preview.own.error': 5 });
    await sleep(100);
    expect(tries()).toBe(0);
    // Nor do full photos that loaded hide the previews that did not.
    await told({ 'photo.read.ok_eof': 9, 'photo.variant.full.ok': 9, 'photo.read.truncated_eof': 1, 'photo.variant.preview.cut': 1, 'preview.page.stall': 2 });
    await until(() => reports().length === 1, 'the report arrived');
    const [report] = w.wire.filter((call) => call.url === REPORTS_PATH).map((call) => ConnectivityReportSchema.parse(JSON.parse(call.body ?? 'null')));
    expect(report).toMatchObject({ suite: 'ext_previews', verdicts: [{ code: 'preview_cut', detail: 'Не догрузились 3 из 3.' }] });
  });

  it('without the named consent nothing is followed and nothing is kept', async () => {
    w.fake.permissions.data_collection.add(TECHNICAL);
    w.start();
    await signInWithPersona(w);
    const page = w.page();
    const facts = await page.request('connectivity.check', {});
    if (!facts.ok) throw new Error(facts.error.code);
    expect(facts.payload.probes.map((probe) => probe.outcome)).toEqual(['ok', 'http_error', 'fetch_error', 'fetch_error']);
    expect(await page.request('connectivity.send', { facts: facts.payload, previews: null })).toEqual({ ok: true, payload: { result: 'refused' } });
    w.net.down = true;
    await Promise.all([page.request('bootstrap.get', { force: true }), page.request('catalog.get', { force: true })]);
    await sleep(100);
    expect(w.fake.alarms.has(CONNECTIVITY_ALARM)).toBe(false);
    expect(outbox()).toEqual([]);
    expect(followed()).toBeNull();
  });

  it('taking the named consent back wipes what waits under the name, and leaves the anonymous queue; taking Firefox’s back ends both', async () => {
    const page = await granted();
    const tab = await workingTab(w);
    const opId = admitted(await startReply(tab, await bindingOf(tab)));
    await until(async () => (await opsOf(tab)).find((op) => op.opId === opId)?.state === 'done', 'a result is there');
    const queued = async (): Promise<number | null> => {
      const diagnostics = await page.request('diagnostics.get', {});
      return diagnostics.ok ? (diagnostics.payload.telemetry?.queued ?? null) : null;
    };
    const facts = await page.request('connectivity.check', {});
    if (!facts.ok) throw new Error(facts.error.code);
    w.net.down = true;
    await tab.client.request('op.reportShown', { opId });
    await until(async () => (await queued()) === 1, 'an anonymous event waits');
    expect(await page.request('connectivity.send', { facts: facts.payload, previews: { ok: 6, cut: 1, failed: 0 } })).toEqual({ ok: true, payload: { result: 'queued' } });
    expect(outbox()).toHaveLength(1);

    expect(await page.request('connectivity.consent', { granted: false })).toEqual({ ok: true, payload: { available: true, granted: false, answered: true, queued: 0 } });
    expect(outbox()).toEqual([]);
    expect(await queued()).toBe(1);

    expect(await page.request('connectivity.consent', { granted: true })).toMatchObject({ payload: { granted: true } });
    expect(await page.request('connectivity.send', { facts: facts.payload, previews: null })).toEqual({ ok: true, payload: { result: 'queued' } });
    w.fake.revokeFromBrowserUi({ data_collection: [TECHNICAL] });
    await until(() => outbox().length === 0, 'the named reports are gone');
    expect(await page.request('connectivity.state', {})).toMatchObject({ ok: true, payload: { granted: false, answered: true, queued: 0 } });
    // The named one cannot be turned on alone.
    expect(await page.request('connectivity.consent', { granted: true })).toMatchObject({ ok: true, payload: { granted: false } });
  });

  it('ChatGoose Doctor’s link: only one of its own pages is opened, and a ticket is written nowhere', async () => {
    const ticket = 'CGD-synthetic-ticket';
    expect(doctorUrlOf(`https://diag.gosling-agency.com/d/#${ticket}`, false)).toBe(`https://diag.gosling-agency.com/d/#${ticket}`);
    expect(doctorUrlOf(`https://diag.gosling.agency/d/#${ticket}`, false)).toBe(`https://diag.gosling.agency/d/#${ticket}`);
    for (const link of [`https://diag.example.test/d/#${ticket}`, `https://diag.gosling-agency.com/other#${ticket}`, `http://diag.gosling-agency.com/d/#${ticket}`, 'javascript:alert(1)', '']) expect(doctorUrlOf(link, false)).toBeNull();
    // The stand's hub names a page of its own: a release build does not open it, and nothing of it stays behind.
    const page = await granted();
    expect(await page.request('connectivity.doctor', {})).toMatchObject({ ok: false, error: { code: 'CG-HUB-UNKNOWN' } });
    expect(callsTo(w.hub.read().entries, 'clientConnectivityTicket')).toHaveLength(1);
    const file = await page.request('diagnostics.export', { format: 'json' });
    expect(JSON.stringify([file, [...w.fake.areas.local], [...w.fake.areas.session]])).not.toContain('#stand-');
  });
});
