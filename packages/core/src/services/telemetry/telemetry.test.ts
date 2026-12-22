import { type IngestResult } from '@cg/contracts/hub';
import { type LogRecord } from '@cg/contracts/logs';
import { type AcceptanceEvent, type ClientHealthV1 } from '@cg/contracts/telemetry';
import { describe, expect, it } from 'vitest';

import { createLogger } from '../../domain/logging';
import { HealthWindow } from '../../domain/telemetry';
import { type KeyValuePort, type Scheduler } from '../ports';
import { HEALTH_QUEUE_MAX, HealthReporter, TelemetryQueue, healthCountersOf, type HealthSupport, type TelemetryBinding, type TelemetryEvent } from './index';

const T0 = Date.UTC(2026, 9, 3, 12, 0, 0);
const HUB = 'https://hub.example.test';
const USER = 7;
const SIGNED_IN: TelemetryBinding = { hubOrigin: HUB, userId: USER, epoch: 1 };
const OP = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const GEN = '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e';
const CLIENT = { version: '0.1.0', browserMajor: 157, os: 'macos' } as const;

async function settle(): Promise<void> {
  for (let i = 0; i < 30; i += 1) await Promise.resolve();
}

function clock(start = T0) {
  let now = start;
  let timers: { at: number; fn: () => void; id: number }[] = [];
  let ids = 0;
  const scheduler: Scheduler = {
    now: () => now,
    after: (ms, fn) => {
      const id = ++ids;
      timers.push({ at: now + ms, fn, id });
      return () => {
        timers = timers.filter((t) => t.id !== id);
      };
    },
  };
  return {
    scheduler,
    get now() {
      return now;
    },
    async tick(ms: number) {
      const end = now + ms;
      for (;;) {
        const due = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
        if (due === undefined) break;
        timers = timers.filter((t) => t.id !== due.id);
        now = Math.max(now, due.at);
        due.fn();
        await settle();
      }
      now = end;
      await settle();
    },
    get timers() {
      return timers.map((t) => t.at - now);
    },
  };
}

class MemoryKv implements KeyValuePort {
  value: unknown = null;
  saves = 0;
  failSave = false;
  load(): Promise<unknown> {
    return Promise.resolve(this.value);
  }
  save(value: unknown): Promise<void> {
    if (this.failSave) return Promise.reject(new Error('quota'));
    this.saves += 1;
    this.value = JSON.parse(JSON.stringify(value)) as unknown;
    return Promise.resolve();
  }
}

/** Shaped like the facade's HubCallError: the route and the failure facts. */
class FakeHubCallError extends Error {
  override readonly name = 'HubCallError';
  readonly route = 'ingestObservations';
  readonly epoch = 1;
  constructor(readonly failure: unknown) {
    super('hub call failed');
  }
}

function hubError(status: number, retryAfterMs: number | null = null): FakeHubCallError {
  return new FakeHubCallError({ kind: 'http', status, error: null, reason: null, retryAfterMs });
}

let uuidCounter = 0;
function acceptance(n = 0): AcceptanceEvent {
  uuidCounter += 1;
  return {
    clientEventId: `00000000-0000-4000-8000-${String(uuidCounter * 1000 + n).padStart(12, '0')}`,
    kind: 'ai_acceptance',
    observedAt: new Date(T0).toISOString(),
    pageLabel: 'model-one',
    payload: { generationRef: GEN, lifecycle: 'shown', opId: OP, feature: 'reply', surface: 'dock' },
  };
}

let windowCounter = 0;
const windowUuid = (): string => `10000000-0000-4000-8000-${String((windowCounter += 1)).padStart(12, '0')}`;

function health(at = T0): ClientHealthV1 {
  return new HealthWindow(at).build(at + 1000, 'chatspace', CLIENT, { cachesKB: 1, logsKB: 1 });
}

function harness(options: { consent?: boolean | null; supported?: HealthSupport; session?: TelemetryBinding | null; kv?: MemoryKv; c?: ReturnType<typeof clock> } = {}) {
  const c = options.c ?? clock();
  const kv = options.kv ?? new MemoryKv();
  const records: LogRecord[] = [];
  const logger = createLogger({ now: () => c.now, debugEnabled: () => false, sinks: [(r) => records.push(r)] });
  const state: { consent: boolean | null; supported: HealthSupport; session: TelemetryBinding | null } = {
    consent: options.consent === undefined ? true : options.consent,
    supported: options.supported ?? true,
    session: options.session === undefined ? SIGNED_IN : options.session,
  };
  const calls: TelemetryEvent[][] = [];
  const ids: (string | null)[][] = [];
  let answer: (events: readonly TelemetryEvent[]) => Promise<IngestResult> = (events) => Promise.resolve({ accepted: events.length, duplicates: 0 });
  const queue = new TelemetryQueue({
    scheduler: c.scheduler,
    store: kv,
    logger,
    uuid: windowUuid,
    ingest: (events, eventIds) => {
      calls.push([...events]);
      ids.push([...eventIds]);
      return answer(events);
    },
    session: () => state.session,
    consent: () => state.consent,
    healthSupported: () => state.supported,
  });
  return {
    c,
    kv,
    queue,
    records,
    state,
    calls,
    ids,
    answerWith(fn: typeof answer) {
      answer = fn;
    },
    messages: () => records.map((r) => r.msg),
  };
}

describe('[TL-012] events belong to one sign-in', () => {

  it('[TL-012] an event of another user with the same epoch is never sent', async () => {
    const h = harness();
    h.kv.value = { v: 1, entries: [{ event: acceptance(), binding: { hubOrigin: HUB, userId: USER + 1, epoch: 1 }, queuedAt: T0 }] };
    await h.queue.start();
    expect(h.calls).toHaveLength(0);
    expect(h.queue.stats()).toMatchObject({ queued: 0, dropped: { 'stale-binding': 1 } });
  });

  it('[TL-012] sign-out drops the queue; nothing is queued while signed out', async () => {
    const h = harness();
    await h.queue.start();
    h.answerWith(() => Promise.reject(hubError(503)));
    h.queue.add(acceptance());
    h.state.session = null;
    h.queue.onSessionChanged();
    expect(h.queue.stats().queued).toBe(0);
    expect(h.queue.add(acceptance())).toBe('signed-out');
    h.state.session = { hubOrigin: 'https://other.example.test', userId: USER, epoch: 1 };
    expect(h.queue.add(acceptance())).toBe('queued');
  });
});

describe('§9.6 consent', () => {
  it('[TL-009] nothing is queued without technicalAndInteraction; revoking purges at once', async () => {
    const h = harness({ consent: false });
    await h.queue.start();
    expect(h.queue.add(acceptance())).toBe('no-consent');
    h.state.consent = true;
    h.queue.onConsentChanged();
    h.answerWith(() => Promise.reject(hubError(503)));
    h.queue.add(acceptance());
    h.queue.add(health());
    h.state.consent = false;
    h.queue.onConsentChanged();
    expect(h.queue.stats()).toMatchObject({ consent: false, queued: 0, dropped: { consent: 2 } });
    expect(h.records.find((r) => r.msg === 'telemetry consent revoked, queue purged')?.fields).toEqual({ purged: 2 });
    await h.c.tick(60_000);
    expect(h.calls).toHaveLength(0);
    await h.queue.saved();
    expect((h.kv.value as { entries: unknown[] }).entries).toEqual([]);
  });

  it('[TL-009] consent not read yet: nothing is purged or sent; a definite «no» purges', async () => {
    const h = harness({ consent: null });
    h.kv.value = { v: 1, entries: [{ event: acceptance(), binding: SIGNED_IN, queuedAt: T0 - 5000 }] };
    await h.queue.start();
    expect(h.queue.stats()).toMatchObject({ consent: false, queued: 1, dropped: { consent: 0 } });
    expect(h.calls).toHaveLength(0);
    expect(h.queue.add(acceptance())).toBe('no-consent');
    h.queue.onConsentChanged();
    expect(h.queue.stats().queued).toBe(1);
    h.state.consent = true;
    h.queue.onConsentChanged();
    await h.c.tick(0);
    expect(h.calls).toHaveLength(1);
    const no = harness({ consent: null });
    no.kv.value = { v: 1, entries: [{ event: acceptance(), binding: SIGNED_IN, queuedAt: T0 - 5000 }] };
    await no.queue.start();
    no.state.consent = false;
    no.queue.onConsentChanged();
    expect(no.queue.stats()).toMatchObject({ queued: 0, dropped: { consent: 1 } });
  });

  it('[TL-009] consent revoked while a batch waits for its retry: the retry never happens', async () => {
    const h = harness();
    await h.queue.start();
    h.answerWith(() => Promise.reject(hubError(503)));
    h.queue.add(acceptance());
    await h.c.tick(1000);
    h.state.consent = false;
    await h.c.tick(10_000);
    expect(h.calls).toHaveLength(1);
    expect(h.queue.stats().queued).toBe(0);
  });
});

const MINUTE = 60_000;
const SECOND = 1000;
const kinds = (calls: readonly TelemetryEvent[][]): string[] => calls.map((batch) => `${batch[0]?.kind ?? '-'}×${batch.length}`);

describe('two lanes: acceptance and health never wait for each other (TL-009, v2)', () => {
  it('a health window outlives ten minutes without the hub, with the same id in every try; acceptance keeps its five', async () => {
    const h = harness();
    await h.queue.start();
    h.answerWith(() => Promise.reject(hubError(503)));
    h.queue.add(acceptance());
    h.queue.add(health());
    await h.c.tick(10 * MINUTE);
    expect(h.queue.stats()).toMatchObject({ queued: 1, queuedHealth: 1, cyclesExhausted: 1, dropped: { exhausted: 1, expired: 0 } });
    // 1 s after it came, then after 5, 15, 60, 180 and 300 s.
    expect(h.calls.filter((batch) => batch[0]?.kind === 'client_health')).toHaveLength(6);
    h.answerWith((events) => Promise.resolve({ accepted: events.length, duplicates: 0 }));
    await h.c.tick(5 * MINUTE);
    expect(h.queue.stats()).toMatchObject({ queued: 0, sent: 1, lanes: { health: { attempt: 0, nextAt: null } } });
    const healthIds = h.ids.filter((_, index) => h.calls[index]?.[0]?.kind === 'client_health').map((batch) => batch[0]);
    expect(new Set(healthIds).size).toBe(1);
    expect(healthIds[0]).toMatch(/^10000000-/);
  });

  it('after the fifth failure the batch goes and the rest of its lane waits 16 s', async () => {
    const h = harness();
    await h.queue.start();
    h.answerWith(() => Promise.reject(hubError(503)));
    h.queue.add(acceptance());
    await h.c.tick(SECOND);
    const late = acceptance();
    h.queue.add(late);
    // 1 + 2 + 4 + 8 s: the fifth try fails and its batch is given up.
    await h.c.tick(15 * SECOND);
    expect(h.calls).toHaveLength(5);
    expect(h.queue.stats()).toMatchObject({ queued: 1, dropped: { exhausted: 1 }, lanes: { acceptance: { attempt: 0, nextAt: h.c.now + 16 * SECOND } } });
    h.answerWith((events) => Promise.resolve({ accepted: events.length, duplicates: 0 }));
    await h.c.tick(16 * SECOND - 1);
    expect(h.calls).toHaveLength(5);
    await h.c.tick(1);
    expect(h.calls[5]).toEqual([late]);
  });

  it('a new event page goes on with the same batch, its attempts and its pause', async () => {
    const c = clock();
    const kv = new MemoryKv();
    const first = harness({ c, kv });
    await first.queue.start();
    first.answerWith(() => Promise.reject(hubError(503)));
    first.queue.add(health());
    await c.tick(SECOND);
    // Came after the batch was frozen: it goes with the next one.
    first.queue.add(health(T0 + 5));
    await first.queue.saved();
    expect(kv.value).toMatchObject({ v: 2, lanes: { health: { attempt: 1, nextAt: T0 + 6 * SECOND, activeIds: [first.ids[0]?.[0]] }, acceptance: { activeIds: [], attempt: 0 } } });
    const again = harness({ c: clock(c.now), kv });
    await again.queue.start();
    expect(again.calls).toHaveLength(0);
    await again.c.tick(5 * SECOND);
    expect(again.ids[0]).toEqual(first.ids[0]);
    expect(kinds(again.calls)).toEqual(['client_health×1', 'client_health×1']);
  });

  it('no bootstrap to ask: the windows wait; a definite «no» drops them and touches nothing else', async () => {
    const h = harness({ supported: 'unknown' });
    await h.queue.start();
    expect(h.queue.add(health())).toBe('queued');
    h.queue.add(acceptance());
    await h.c.tick(10 * MINUTE);
    expect(kinds(h.calls)).toEqual(['ai_acceptance×1']);
    expect(h.queue.stats()).toMatchObject({ queuedHealth: 1, dropped: { unsupported: 0 } });
    h.state.supported = true;
    h.queue.onCapabilitiesChanged();
    await h.c.tick(0);
    expect(kinds(h.calls)).toEqual(['ai_acceptance×1', 'client_health×1']);
    h.state.supported = 'unknown';
    h.queue.add(health(T0 + 1));
    h.state.supported = false;
    h.queue.onCapabilitiesChanged();
    expect(h.queue.stats()).toMatchObject({ queuedHealth: 0, dropped: { unsupported: 1 } });
    expect(h.queue.add(health())).toBe('unsupported');
  });

  it('a bootstrap that came back cuts the health pause short, but not one the hub asked for', async () => {
    const h = harness();
    await h.queue.start();
    h.answerWith(() => Promise.reject(hubError(503)));
    h.queue.add(health());
    await h.c.tick(10 * MINUTE);
    const before = h.calls.length;
    h.queue.onCapabilitiesChanged();
    await h.c.tick(0);
    expect(h.calls).toHaveLength(before + 1);
    h.answerWith(() => Promise.reject(hubError(429, 20 * MINUTE)));
    h.queue.onCapabilitiesChanged();
    await h.c.tick(0);
    h.queue.onCapabilitiesChanged();
    await h.c.tick(19 * MINUTE);
    expect(h.calls).toHaveLength(before + 2);
  });

  it('two hours of windows of every site and build fit; more push out the oldest, never a batch on its way', async () => {
    const h = harness({ supported: 'unknown' });
    await h.queue.start();
    for (let i = 0; i < HEALTH_QUEUE_MAX; i += 1) h.queue.add(health(T0 + i));
    expect(HEALTH_QUEUE_MAX).toBe(64);
    expect(h.queue.stats()).toMatchObject({ queuedHealth: 64, dropped: { overflow: 0 } });
    h.queue.add(health(T0 + 64));
    expect(h.queue.stats()).toMatchObject({ queuedHealth: 64, dropped: { overflow: 1 } });
    h.state.supported = true;
    h.answerWith(() => Promise.reject(hubError(503)));
    h.queue.onCapabilitiesChanged();
    await h.c.tick(0);
    const active = h.ids[0] ?? [];
    for (let i = 0; i < 10; i += 1) h.queue.add(health(T0 + 100 + i));
    h.answerWith((events) => Promise.resolve({ accepted: events.length, duplicates: 0 }));
    await h.c.tick(5 * SECOND);
    expect(h.ids[1]).toEqual(active);
  });

  it('a window older than two hours is dropped, and said so', async () => {
    const h = harness();
    await h.queue.start();
    h.answerWith(() => Promise.reject(hubError(503)));
    h.queue.add(health());
    await h.c.tick(2 * 60 * MINUTE + 5 * MINUTE);
    expect(h.queue.stats()).toMatchObject({ queued: 0, dropped: { expired: 1 } });
    expect(h.records.find((record) => record.fields?.['reason'] === 'expired')?.fields).toMatchObject({ kind: 'client_health', count: 1 });
  });

  it('401 stops both lanes, 403 its own, each until another sign-in; a restart keeps the pause', async () => {
    const h = harness();
    await h.queue.start();
    h.answerWith((events) => (events[0]?.kind === 'client_health' ? Promise.reject(hubError(403)) : Promise.resolve({ accepted: 1, duplicates: 0 })));
    h.queue.add(health());
    await h.c.tick(SECOND);
    h.queue.add(acceptance());
    await h.c.tick(60 * MINUTE);
    expect(kinds(h.calls)).toEqual(['client_health×1', 'ai_acceptance×1']);
    expect(h.queue.stats()).toMatchObject({ paused: 'auth', lanes: { health: { paused: true }, acceptance: { paused: false } } });
    await h.queue.saved();
    const restarted = harness({ kv: h.kv, c: clock(h.c.now) });
    await restarted.queue.start();
    await restarted.c.tick(10 * MINUTE);
    expect(restarted.calls).toHaveLength(0);
    const out = harness();
    await out.queue.start();
    out.answerWith(() => Promise.reject(hubError(401)));
    out.queue.add(acceptance());
    out.queue.add(health());
    await out.c.tick(10 * MINUTE);
    expect(out.calls).toHaveLength(1);
    out.answerWith((events) => Promise.resolve({ accepted: events.length, duplicates: 0 }));
    out.state.session = { ...SIGNED_IN, epoch: 2 };
    out.queue.onSessionChanged();
    out.queue.add(health());
    await out.c.tick(SECOND);
    expect(out.queue.stats()).toMatchObject({ paused: null, sent: 1, dropped: { 'stale-binding': 2 } });
  });

  it('the first queue’s store is read as it was: its events, its counts, its pause; an old window keeps its derived id', async () => {
    const h = harness();
    h.kv.value = { v: 1, entries: [{ event: acceptance(), binding: SIGNED_IN, queuedAt: T0 - 5000 }, { event: health(T0 - MINUTE), binding: SIGNED_IN, queuedAt: T0 - 5000 }, { event: { kind: 'odd' }, binding: SIGNED_IN, queuedAt: 1 }], dropped: { overflow: 3 }, paused: null };
    await h.queue.start();
    await h.c.tick(0);
    expect(kinds(h.calls)).toEqual(['ai_acceptance×1', 'client_health×1']);
    expect(h.ids).toEqual([[null], [null]]);
    expect(h.queue.stats()).toMatchObject({ queued: 0, sent: 2, dropped: { overflow: 3, invalid: 1 } });
    const paused = harness();
    paused.kv.value = { v: 1, entries: [{ event: acceptance(), binding: SIGNED_IN, queuedAt: T0 }], dropped: {}, paused: SIGNED_IN };
    await paused.queue.start();
    await paused.c.tick(MINUTE);
    expect(paused.calls).toHaveLength(0);
    expect(paused.queue.stats()).toMatchObject({ queued: 1, paused: 'auth' });
  });
});

describe('client_health windows', () => {
  const reporter = (supported: HealthSupport, submit: (event: TelemetryEvent) => 'queued' | 'unsupported') => {
    const c = clock();
    const health = new HealthReporter({ scheduler: c.scheduler, submit, consent: () => true, supported: () => supported, hostOpen: () => true, client: () => CLIENT, footprint: () => ({ cachesKB: 1, logsKB: 1 }), disabled: () => [] });
    return { c, health };
  };

  it('a period that ends with no bootstrap to ask goes to the queue; a definite «no» does not', () => {
    const sent: TelemetryEvent[] = [];
    const take = (event: TelemetryEvent): 'queued' => (sent.push(event), 'queued');
    const unknown = reporter('unknown', take);
    unknown.health.count('chatspace', 'preview.page.stall');
    expect(unknown.health.tick()).toBe(true);
    expect(sent).toHaveLength(1);
    const no = reporter(false, take);
    no.health.count('chatspace', 'preview.page.stall');
    expect(no.health.tick()).toBe(false);
    expect(sent).toHaveLength(1);
  });

  it('the counters of the period under way add up over its windows', () => {
    const { health } = reporter(true, () => 'queued');
    expect(healthCountersOf(health.currentWindows())).toBeNull();
    health.count('chatspace', 'preview.page.stall', 2);
    health.count('fansly-web', 'preview.page.stall');
    health.count('fansly-web', 'p1.insert-misplaced');
    expect(healthCountersOf(health.currentWindows())).toEqual({ 'preview.page.stall': 3, 'p1.insert-misplaced': 1 });
  });

  it('a rare cut keeps its place in a report over its cap', () => {
    const window = new HealthWindow(T0);
    for (let i = 0; i < 300; i += 1) window.count(`busy.${i}`, 1000);
    window.count('preview.page.stall');
    window.count('photo.cut.le16k');
    const { counters } = window.build(T0 + 1, 'chatspace', CLIENT, { cachesKB: 0, logsKB: 0 });
    expect(Object.keys(counters)).toHaveLength(200);
    expect(counters).toMatchObject({ 'preview.page.stall': 1, 'photo.cut.le16k': 1, 'p1.insert-misplaced': 0 });
  });
});
