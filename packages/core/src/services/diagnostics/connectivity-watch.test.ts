import { ConnectivityReportSchema, type ConnectivityBrowser, type ConnectivityProbeResult, type ConnectivityReport } from '@cg/contracts/hub';
import { routeSchemas } from '@kernel/sdk';
import { describe, expect, it, vi } from 'vitest';

import { ConnectivityConsentStore } from './connectivity-consent';
import { ConnectivityWatch } from './connectivity-watch';
import { OUTBOX_LIMITS, OutageOutbox, type OutboxOwner, type SendOutcome } from './outage-outbox';
import { OUTAGE_RULES, type CallSeen } from './outage-tracker';

const T0 = Date.UTC(2026, 11, 22, 14, 30, 0);
const S = 1000;
const MIN = 60 * S;
const HUB = 'https://gosling-agency.ru';

const SENT: SendOutcome = { kind: 'sent' };
const DROP: SendOutcome = { kind: 'drop' };
const OFFLINE: SendOutcome = { kind: 'offline' };
/** 503, or 429 with its `Retry-After`. */
const later = (retryAfterMs: number | null = null): SendOutcome => ({ kind: 'later', retryAfterMs });

const BROWSER: ConnectivityBrowser = { version: '157.0.1', arch: 'x86-64', pool: 'cf_classic', isTrr: false };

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
    hub: SENT,
    online: true,
    /** Sends tried, whatever came of them. */
    tries: 0,
    browser: async (): Promise<ConnectivityBrowser> => BROWSER,
    probe: null as (() => Promise<readonly ConnectivityProbeResult[]>) | null,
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
        state.tries += 1;
        if (state.hub.kind === 'sent') sent.push(report);
        return state.hub;
      },
    });
    const watch = new ConnectivityWatch({
      now: () => state.now,
      uuid: () => `00000000-0000-4000-8000-${String((ids += 1)).padStart(12, '0')}`,
      store: session.port,
      outbox,
      probe: () => (state.probe === null ? Promise.resolve(state.probes) : state.probe()),
      browser: () => state.browser(),
      client: () => ({ extensionVersion: '3.34.0', os: 'windows' }),
      online: () => state.online,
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
    w.state.hub = OFFLINE;
    const first = w.life();
    await first.watch.start();
    await w.outage(first.watch);
    expect(first.outbox.size).toBe(1);
    const kept = JSON.stringify((w.local.read() as { items: { report: unknown }[] }).items[0]?.report);

    w.state.now += 30 * MIN;
    w.state.hub = SENT;
    const second = w.life();
    await second.watch.start();
    expect(w.armed.at(-1)).toBeGreaterThan(0);
    await second.watch.alarm();
    expect(w.sent.map((report) => JSON.stringify(report))).toEqual([kept]);
    expect(second.outbox.size).toBe(0);
  });

  it('a report the hub will never take is dropped, one of a day ago too, and no more than twenty wait', async () => {
    const w = world();
    w.state.hub = OFFLINE;
    const { watch, outbox } = w.life();
    await watch.start();
    for (let i = 0; i < 23; i += 1) {
      await w.outage(watch);
      w.state.now += 2 * MIN;
    }
    expect(outbox.size).toBe(OUTBOX_LIMITS.reports);
    w.state.hub = DROP;
    outbox.release();
    await outbox.flush();
    expect(outbox.size).toBe(0);

    w.state.hub = OFFLINE;
    await w.outage(watch);
    expect(outbox.size).toBe(1);
    w.state.now += OUTBOX_LIMITS.ttlMs + MIN;
    w.state.hub = SENT;
    await watch.alarm();
    expect(outbox.size).toBe(0);
    expect(w.sent).toHaveLength(0);
  });

  it('a revoke stops the watch and wipes the named reports from the disk', async () => {
    const w = world();
    w.state.hub = OFFLINE;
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
    w.state.hub = OFFLINE;
    const { watch, outbox } = w.life();
    await watch.start();
    await w.outage(watch);
    w.state.owner = { hubOrigin: HUB, userId: 8, epoch: 4, noticeVersion: 1 };
    w.state.hub = SENT;
    await watch.sessionChanged();
    outbox.release();
    await outbox.flush();
    expect(w.sent).toHaveLength(0);
    expect(w.local.read()).toEqual({ v: 1, items: [] });
  });

  it('previews that break off are reported while the hub answers, and a check is sent on the click', async () => {
    const w = world();
    const { watch } = w.life();
    await watch.start();
    watch.previews({ from: w.state.now - MIN, at: w.state.now, ok: 1, cut: 4 });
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

describe('whose a report is', () => {
  const A: OutboxOwner = { hubOrigin: HUB, userId: 7, epoch: 3, noticeVersion: 1 };
  const B: OutboxOwner = { hubOrigin: HUB, userId: 8, epoch: 5, noticeVersion: 1 };
  /** An answer that comes when the test says so. */
  function held<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((done) => (resolve = done));
    return { promise, resolve };
  }
  const nothingLeft = (w: ReturnType<typeof world>, size: number) => {
    expect(size).toBe(0);
    expect(w.state.tries).toBe(0);
    expect(w.sent).toEqual([]);
    expect(w.local.read() ?? { v: 1, items: [] }).toEqual({ v: 1, items: [] });
  };

  it.each(['an outage', 'the previews'])('%s of one person never goes under the next one, who signed in while the browser answered', async (what) => {
    const w = world();
    const { watch, outbox } = w.life();
    await watch.start();
    const browser = held<ConnectivityBrowser>();
    w.state.browser = () => browser.promise;
    if (what === 'the previews') watch.previews({ from: w.state.now - MIN, at: w.state.now, ok: 0, cut: 5 });
    else {
      watch.call(w.call());
      watch.call(w.call({ route: 'aiFeatureStream' }));
      w.state.now += 30 * S;
      watch.call(w.answer());
      watch.call(w.answer());
    }
    w.state.owner = null;
    await watch.sessionChanged();
    w.state.owner = B;
    await watch.sessionChanged();
    browser.resolve(BROWSER);
    await watch.idle();
    await watch.alarm();
    nothingLeft(w, outbox.size);
  });

  it('a consent taken back and given anew at once does not bring back what was being written', async () => {
    const w = world();
    const { watch, outbox } = w.life();
    await watch.start();
    const browser = held<ConnectivityBrowser>();
    w.state.browser = () => browser.promise;
    watch.previews({ from: w.state.now - MIN, at: w.state.now, ok: 0, cut: 5 });
    w.state.consent = false;
    const revoked = watch.consentChanged();
    w.state.consent = true;
    await Promise.all([revoked, watch.consentChanged()]);
    browser.resolve(BROWSER);
    await watch.idle();
    nothingLeft(w, outbox.size);
  });

  it('a round of the probes begun under one person says nothing in the episode of the next', async () => {
    const w = world();
    const { watch } = w.life();
    await watch.start();
    const round = held<readonly ConnectivityProbeResult[]>();
    w.state.probe = () => round.promise;
    const outage = () => {
      watch.call(w.call());
      watch.call(w.call({ route: 'aiFeatureStream' }));
    };
    outage();
    w.state.owner = B;
    await watch.sessionChanged();
    w.state.probe = async () => [{ id: 'hub_api', outcome: 'timeout', status: null, ms: 8000 }];
    outage();
    round.resolve([{ id: 'hub_api', outcome: 'ok', status: 200, ms: 40 }]);
    await watch.idle();
    expect(w.nudge).not.toHaveBeenCalled();
    expect(w.session.read()).toMatchObject({ outage: { healthAt: null, probes: [{ id: 'hub_api', tried: 1, answered: 0 }] } });
  });

  it('an episode is not told under another sign-in, even before the watch hears of it or in the next life of the page', async () => {
    const w = world();
    const first = w.life();
    await first.watch.start();
    first.watch.call(w.call());
    first.watch.call(w.call({ route: 'aiFeatureStream' }));
    await first.watch.idle();
    w.state.now += 30 * S;
    w.state.owner = B;
    const second = w.life();
    await second.watch.start();
    for (const { watch, outbox } of [first, second]) {
      watch.call(w.answer());
      watch.call(w.answer());
      await watch.idle();
      nothingLeft(w, outbox.size);
    }
  });

  it('the outbox takes no report begun under another owner', async () => {
    const w = world();
    const { watch, outbox } = w.life();
    await watch.start();
    await w.outage(watch);
    const report = w.sent[0] as ConnectivityReport;
    const key = outbox.ownerKey as string;
    w.state.owner = B;
    expect(await outbox.add(report, key)).toBeNull();
    w.state.owner = { ...A, epoch: 4 };
    expect(await outbox.add(report, key)).toBeNull();
    expect(outbox.size).toBe(0);
  });
});

describe('what is told, and when', () => {
  it('a blink of the Wi-Fi is told to nobody; a computer without a network is told as such', async () => {
    const w = world();
    const { watch } = w.life();
    await watch.start();
    w.state.online = false;
    w.state.probes = [{ id: 'hub_api', outcome: 'fetch_error', status: null, ms: 1 }, { id: 'diag_main', outcome: 'fetch_error', status: null, ms: 1 }];
    const lasts = async (ms: number) => {
      w.state.online = false;
      watch.call(w.call());
      watch.call(w.call({ route: 'aiFeatureStream' }));
      await watch.idle();
      w.state.now += ms;
      w.state.online = true;
      watch.call(w.answer());
      watch.call(w.answer());
      await watch.idle();
    };
    await lasts(4 * S);
    expect(w.sent).toEqual([]);
    expect(w.session.read()).toMatchObject({ outage: null });
    w.state.now += MIN;
    await lasts(20 * S);
    expect(w.sent.map((report) => report.verdicts.map((verdict) => verdict.code))).toEqual([['computer_offline', 'hub_unreachable']]);
    expect(routeSchemas.clientConnectivityReport.body.safeParse(w.sent[0]).success).toBe(true);
  });

  it('a hub whose site answers is not «no address answers»', async () => {
    const verdicts = async (probes: ConnectivityProbeResult[]) => {
      const w = world();
      const { watch } = w.life();
      await watch.start();
      w.state.probes = probes;
      await w.outage(watch);
      return w.sent[0]?.verdicts.map((verdict) => verdict.code);
    };
    const lost = (id: ConnectivityProbeResult['id']): ConnectivityProbeResult => ({ id, outcome: 'timeout', status: null, ms: 8000 });
    const site: ConnectivityProbeResult = { id: 'hub_site', outcome: 'http_error', status: 404, ms: 70 };
    expect(await verdicts([lost('hub_api'), site, lost('diag_main'), lost('diag_spare')])).toEqual(['hub_unreachable', 'hub_error']);
    expect(await verdicts([lost('hub_api'), lost('hub_site'), lost('diag_main'), lost('diag_spare')])).toEqual(['hub_unreachable', 'offline']);
  });

  it.each([
    ['503', null, MIN],
    ['429 with its Retry-After', 40 * MIN, 40 * MIN],
  ])('%s: the working answers of the hub do not cut the pause short, nor does a new life of the page', async (_, retryAfterMs, pause) => {
    const w = world();
    w.state.hub = later(retryAfterMs);
    const first = w.life();
    await first.watch.start();
    await w.outage(first.watch);
    expect([w.state.tries, first.outbox.size]).toEqual([1, 1]);

    const second = w.life();
    await second.watch.start();
    for (const { watch } of [first, second]) {
      for (let i = 0; i < 5; i += 1) watch.call(w.answer());
      await watch.idle();
      await watch.alarm();
    }
    // Nor the person's own click, nor another outage: the hub was reached, and said when.
    expect(await second.watch.sendCheck(await second.watch.check(), null)).toBe('queued');
    expect(w.state.tries).toBe(1);
    expect(w.armed.at(-1)).toBe(pause);

    w.state.now += pause;
    w.state.hub = SENT;
    second.watch.call(w.answer());
    await second.watch.idle();
    expect([w.state.tries, second.outbox.size]).toEqual([3, 0]);
  });

  it('a refusal that goes on is asked less and less often', async () => {
    const w = world();
    w.state.hub = later();
    const { watch } = w.life();
    await watch.start();
    await w.outage(watch);
    const tried: number[] = [];
    for (let minute = 1; minute <= 60; minute += 1) {
      w.state.now += MIN;
      const before = w.state.tries;
      watch.call(w.answer());
      await watch.idle();
      if (w.state.tries > before) tried.push(minute);
    }
    expect(tried).toEqual([1, 6, 21, 51]);
  });

  it('a pause for want of a network ends once, with the outage', async () => {
    const w = world();
    w.state.hub = OFFLINE;
    const { watch, outbox } = w.life();
    await watch.start();
    expect(await watch.sendCheck(await watch.check(), null)).toBe('queued');
    for (let i = 0; i < 5; i += 1) watch.call(w.answer());
    await watch.idle();
    expect(w.state.tries).toBe(1);
    // A blink is enough to say that the way was shut and is open again.
    watch.call(w.call());
    watch.call(w.call({ route: 'aiFeatureStream' }));
    await watch.idle();
    w.state.hub = SENT;
    w.state.now += 4 * S;
    for (let i = 0; i < 5; i += 1) watch.call(w.answer());
    await watch.idle();
    expect([w.state.tries, outbox.size]).toEqual([2, 0]);
  });

  it('a check the hub refuses for good was not sent, though nothing waits any more', async () => {
    const w = world();
    w.state.hub = DROP;
    const { watch, outbox } = w.life();
    await watch.start();
    expect(await watch.sendCheck(await watch.check(), null)).toBe('refused');
    expect(outbox.size).toBe(0);
    w.state.hub = SENT;
    expect(await watch.sendCheck(await watch.check(), null)).toBe('sent');
  });

  it('a report whose day is over, or that cannot be read, leaves the disk at the start and not with the next report', async () => {
    const w = world();
    w.state.hub = OFFLINE;
    const first = w.life();
    await first.watch.start();
    await w.outage(first.watch);
    const { items } = w.local.read() as { items: { queuedAt: number }[] };
    expect(items).toHaveLength(1);
    // Its day is over before the pause is: the alarm comes for that too.
    expect(first.outbox.dueAt).toBeLessThanOrEqual((items[0]?.queuedAt ?? 0) + OUTBOX_LIMITS.ttlMs);

    w.state.now = (items[0]?.queuedAt ?? 0) + 86_400_001;
    await w.life().watch.start();
    expect(w.local.read()).toEqual({ v: 1, items: [] });

    await w.local.port.save({ v: 1, items: [{ owner: null, queuedAt: w.state.now, report: 'half a record' }] });
    await w.life().watch.start();
    expect(w.local.read()).toEqual({ v: 1, items: [] });
    expect(w.sent).toEqual([]);
  });

  it('what the tabs count right after an outage makes no second report of it', async () => {
    const w = world();
    const { watch } = w.life();
    await watch.start();
    await w.outage(watch);
    const minute = (cut: number) => watch.previews({ from: w.state.now - MIN, at: w.state.now, ok: 0, cut });
    w.state.now += 20 * S;
    minute(6);
    w.state.now += MIN;
    minute(6);
    await watch.idle();
    expect(w.sent.map((report) => report.suite)).toEqual(['ext_outage']);
    w.state.now += OUTAGE_RULES.previewAfterOutageMs;
    minute(6);
    await watch.idle();
    expect(w.sent.map((report) => report.suite)).toEqual(['ext_outage', 'ext_previews']);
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
