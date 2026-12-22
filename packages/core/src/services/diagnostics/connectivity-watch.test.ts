import { ConnectivityReportSchema, type ConnectivityProbeResult, type ConnectivityReport } from '@cg/contracts/hub';
import { routeSchemas } from '@kernel/sdk';
import { describe, expect, it, vi } from 'vitest';

import { ConnectivityConsentStore } from './connectivity-consent';
import { ConnectivityWatch } from './connectivity-watch';
import { OUTBOX_LIMITS, OutageOutbox, type OutboxOwner, type SendOutcome } from './outage-outbox';
import { type CallSeen } from './outage-tracker';

const T0 = Date.UTC(2026, 11, 22, 14, 30, 0);
const S = 1000;
const MIN = 60 * S;
const HUB = 'https://gosling-agency.ru';

/** A key of the browser's storage as the services see it: what is written is what a new life of the page reads. */
function disk() {
  let value: unknown;
  return { port: { load: async () => (value === undefined ? undefined : JSON.parse(JSON.stringify(value))), save: async (next: unknown) => void (value = JSON.parse(JSON.stringify(next))) }, read: () => value as never };
}

function world() {
  const state = {
    now: T0,
    consent: true,
    owner: { hubOrigin: HUB, userId: 7, epoch: 3, noticeVersion: 1 } as OutboxOwner | null,
    hub: 'sent' as SendOutcome,
    probes: [{ id: 'hub_api', outcome: 'timeout', status: null, ms: 8000 }, { id: 'diag_main', outcome: 'ok', status: null, ms: 90 }] as ConnectivityProbeResult[],
  };
  const session = disk();
  const local = disk();
  const sent: ConnectivityReport[] = [];
  const armed: (number | null)[] = [];
  let ids = 0;
  const nudge = vi.fn(async () => undefined);
  const life = () => {
    const outbox = new OutageOutbox({
      store: local.port,
      now: () => state.now,
      owner: () => (state.consent ? state.owner : null),
      send: async (report) => {
        if (state.hub === 'sent') sent.push(report);
        return state.hub;
      },
    });
    const watch = new ConnectivityWatch({
      now: () => state.now,
      uuid: () => `00000000-0000-4000-8000-${String((ids += 1)).padStart(12, '0')}`,
      store: session.port,
      outbox,
      enabled: () => state.consent && state.owner !== null,
      probe: async () => state.probes,
      browser: async () => ({ version: '157.0.1', arch: 'x86-64', pool: 'cf_classic', isTrr: false }),
      client: () => ({ extensionVersion: '3.34.0', os: 'windows' }),
      online: () => true,
      nudge,
      arm: (delay) => armed.push(delay),
    });
    return { watch, outbox };
  };
  const call = (over: Partial<CallSeen> = {}): CallSeen => ({ route: 'clientBootstrap', at: state.now, ok: false, status: null, stage: 'before_headers', code: 'CG-NETWORK', ...over });
  const answer = (): CallSeen => call({ ok: true, status: 200, stage: null, code: null });
  /** An outage of a minute, its calls told to the watch. */
  const outage = async (watch: ConnectivityWatch) => {
    watch.call(call());
    state.now += 5 * S;
    watch.call(call());
    await watch.idle();
    state.now += 55 * S;
    watch.call(answer());
    state.now += S;
    watch.call(answer());
    await watch.idle();
  };
  return { state, session, local, sent, armed, nudge, life, call, answer, outage };
}

/** What no report may hold, whatever the state it was built from. */
const LEAKS = /CGD-|ompcdn|[?&](?:sig|exp)=|mediaId|data:image|:\/\//i;

describe('the watch over the connection', () => {
  it('reports an outage once it is over, as the hub takes it, and nothing private is in it', async () => {
    const w = world();
    const { watch } = w.life();
    await watch.start();
    await w.outage(watch);

    expect(w.sent).toHaveLength(1);
    const report = w.sent[0] as ConnectivityReport;
    expect(report).toMatchObject({ schemaVersion: 1, suite: 'ext_outage', trigger: 'auto', run: { phase: 'closed' }, app: { name: 'ChatGoose', version: '3.34.0', platform: 'windows', arch: 'x86-64' } });
    expect(report.verdicts.map((verdict) => verdict.code)).toEqual(['hub_unreachable', 'hub_blocked']);
    expect(report.checks.map((check) => check.type)).toEqual(expect.arrayContaining(['firefox.runtime', 'media.preview', 'hub.calls', 'net.probes']));
    expect(report).not.toHaveProperty('source');
    // The hub's own strict schema of the vendored SDK, not only our mirror of it.
    expect(routeSchemas.clientConnectivityReport.body.safeParse(report).success).toBe(true);
    expect(JSON.stringify(report)).not.toMatch(LEAKS);
    expect(w.armed.at(-1)).toBeNull();
  });

  it('asks the hub for one working answer once its health is good', async () => {
    const w = world();
    const { watch } = w.life();
    await watch.start();
    watch.call(w.call());
    w.state.now += 5 * S;
    watch.call(w.call());
    await watch.idle();
    expect(w.nudge).not.toHaveBeenCalled();
    expect(w.armed.at(-1)).toBe(MIN);
    w.state.probes = [{ id: 'hub_api', outcome: 'ok', status: 200, ms: 60 }];
    w.state.now += MIN;
    await watch.alarm();
    expect(w.nudge).toHaveBeenCalledTimes(1);
  });

  it('keeps the report while the hub is out, over a closed browser, and sends the same bytes later', async () => {
    const w = world();
    w.state.hub = 'later';
    const first = w.life();
    await first.watch.start();
    await w.outage(first.watch);
    expect(first.outbox.size).toBe(1);
    const kept = JSON.stringify((w.local.read() as { items: { report: unknown }[] }).items[0]?.report);

    w.state.now += 30 * MIN;
    w.state.hub = 'sent';
    const second = w.life();
    await second.watch.start();
    expect(w.armed.at(-1)).toBeGreaterThan(0);
    await second.watch.alarm();
    expect(w.sent.map((report) => JSON.stringify(report))).toEqual([kept]);
    expect(second.outbox.size).toBe(0);
  });

  it('a report the hub will never take is dropped, one of a day ago too, and no more than twenty wait', async () => {
    const w = world();
    w.state.hub = 'later';
    const { watch, outbox } = w.life();
    await watch.start();
    for (let i = 0; i < 23; i += 1) {
      await w.outage(watch);
      w.state.now += 2 * MIN;
    }
    expect(outbox.size).toBe(OUTBOX_LIMITS.reports);
    w.state.hub = 'drop';
    await outbox.flush(true);
    expect(outbox.size).toBe(0);

    w.state.hub = 'later';
    await w.outage(watch);
    expect(outbox.size).toBe(1);
    w.state.now += OUTBOX_LIMITS.ttlMs + MIN;
    w.state.hub = 'sent';
    await watch.alarm();
    expect(outbox.size).toBe(0);
    expect(w.sent).toHaveLength(0);
  });

  it('a revoke stops the watch and wipes the named reports from the disk', async () => {
    const w = world();
    w.state.hub = 'later';
    const { watch, outbox } = w.life();
    await watch.start();
    await w.outage(watch);
    watch.call(w.call());
    w.state.now += 5 * S;
    watch.call(w.call());
    expect(outbox.size).toBe(1);

    w.state.consent = false;
    await watch.consentChanged();
    await watch.idle();
    expect(w.local.read()).toEqual({ v: 1, items: [] });
    expect(w.session.read()).toMatchObject({ outage: null, recent: [], previews: [] });
    expect(w.armed.at(-1)).toBeNull();
    // And nothing is followed while it is off.
    await w.outage(watch);
    expect(w.session.read()).toMatchObject({ outage: null, recent: [] });
    expect(await watch.sendCheck(await watch.check(), null)).toBe('refused');
    expect(w.sent).toHaveLength(0);
  });

  it('what waits is never sent under another sign-in', async () => {
    const w = world();
    w.state.hub = 'later';
    const { watch, outbox } = w.life();
    await watch.start();
    await w.outage(watch);
    w.state.owner = { hubOrigin: HUB, userId: 8, epoch: 4, noticeVersion: 1 };
    w.state.hub = 'sent';
    await watch.sessionChanged();
    await outbox.flush(true);
    expect(w.sent).toHaveLength(0);
    expect(w.local.read()).toEqual({ v: 1, items: [] });
  });

  it('previews that break off are reported while the hub answers, and a check is sent on the click', async () => {
    const w = world();
    const { watch } = w.life();
    await watch.start();
    watch.previews({ at: w.state.now, ok: 1, cut: 4, failed: 0 });
    await watch.idle();
    w.state.probes = [{ id: 'hub_api', outcome: 'ok', status: 200, ms: 60 }];
    expect(await watch.sendCheck(await watch.check(), { ok: 0, cut: 2, failed: 0 })).toBe('sent');
    expect(w.sent.map((report) => [report.suite, report.trigger, report.run.phase, report.verdicts.map((verdict) => verdict.code).join()])).toEqual([
      ['ext_previews', 'auto', 'closed', 'preview_cut'],
      ['ext_check', 'button', 'manual', 'network_ok,preview_cut'],
    ]);
    for (const report of w.sent) {
      expect(routeSchemas.clientConnectivityReport.body.safeParse(report).success).toBe(true);
      expect(JSON.stringify(report)).not.toMatch(LEAKS);
    }
  });

  it('a text that looks like an address, a ticket or a medium never makes a report', async () => {
    const w = world();
    const { watch } = w.life();
    await watch.start();
    await w.outage(watch);
    const report = w.sent[0] as ConnectivityReport;
    for (const text of ['https://pw365.ompcdn.com/a.jpg?sig=1', 'CGD-ABCD-1234', 'x?sig=private', 'mediaId 9', 'data:image/png;base64,AA']) {
      expect(ConnectivityReportSchema.safeParse({ ...report, verdicts: [{ ...report.verdicts[0], detail: text }] }).success).toBe(false);
    }
  });
});

describe('the named consent', () => {
  it('is one person\'s on one hub, asked once, and off until they turn it on', async () => {
    const store = disk();
    const mine = { hubOrigin: HUB, userId: 7 };
    const consent = new ConnectivityConsentStore(store.port, () => T0);
    await consent.start();
    expect([consent.granted(mine), consent.answered(mine)]).toEqual([false, false]);
    await consent.set(mine, true);
    expect([consent.granted({ hubOrigin: HUB, userId: 8 }), consent.granted({ hubOrigin: 'https://other.example', userId: 7 }), consent.granted(null)]).toEqual([false, false, false]);

    const next = new ConnectivityConsentStore(store.port, () => T0);
    await next.start();
    expect(next.granted(mine)).toBe(true);
    await next.set(mine, false);
    expect([next.granted(mine), next.answered(mine)]).toEqual([false, true]);

    // Another version of the notice: asked again.
    const stored = store.read() as { answers: { noticeVersion: number; granted: boolean }[] };
    const older = new ConnectivityConsentStore({ load: async () => ({ v: 1, answers: stored.answers.map((answer) => ({ ...answer, granted: true, noticeVersion: 0 })) }), save: async () => undefined }, () => T0);
    await older.start();
    expect([older.granted(mine), older.answered(mine)]).toEqual([false, false]);
  });
});
