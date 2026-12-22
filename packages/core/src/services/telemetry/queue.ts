// The telemetry queue of the background (architecture.md §9.6; TL-009…TL-012,
// LG-014). Events wait in storage.local (`telemetry.queue`), at most 500 —
// the oldest go and are counted — and leave in batches of up to 100, a
// second after the first one arrived, and at once on start.
//
// Two lanes, each with a batch, attempts and pause of its own, kept with the
// queue, so neither waits for the other's failures and a restarted event page
// goes on where it stopped:
// - `acceptance`: a failed batch is tried again after 1/2/4/8 s, five attempts
//   in all; after the fifth failure the batch is dropped with a log record and
//   a counter (as both predecessors did), and the rest of the lane waits 16 s;
// - `health` (`client_health`): after 5/15/60/180 s and then every 300 s, until
//   the window is two hours old. A hub away for ten minutes costs no window.
// A batch is frozen by its ids when it is first sent (and saved before that),
// so a retry carries the same events; what came meanwhile goes in the next.
// A 400 drops the batch; a 401 pauses both lanes and a 403 its own until the
// sign-in changes (the pause is stored with the queue). Every event is bound
// to the hub origin, the user and the sign-in epoch it was observed under:
// after a sign-out or a new sign-in the old ones are dropped, never sent with
// another token. A failure that comes back after the sign-in changed counts
// against nothing.
//
// Start-up order: the sign-in and the consent are read from callbacks that
// may not know yet (the event page restores them asynchronously). A null
// sign-in before the first `onSessionChanged()` means «not restored yet»:
// stored events stay. A `null` consent means «not read yet»: nothing is
// queued or sent, nothing is purged; only a definite `false` purges.
//
// Consent: nothing is queued or sent without `technicalAndInteraction`;
// revoking it stops delivery and purges the queue at once (local diagnostics
// stay). `client_health` goes only while bootstrap advertises
// `client-health-perf-v1`, in a batch of its own: without a bootstrap to ask
// (`unknown`: the start, an outage) its windows wait, and only a definite «no»
// drops them. No content of the events ever reaches a log or the diagnostics —
// counts and states only.

import { HUB_ORIGIN_PATTERN } from '@cg/contracts/primitives';
import { TELEMETRY_LIMITS } from '@cg/contracts/limits';
import { type IngestResult } from '@cg/contracts/hub';
import { AcceptanceEventSchema, ClientHealthV1Schema, type AcceptanceEvent, type ClientHealthV1 } from '@cg/contracts/telemetry';

import { logEvent, type Logger } from '../../domain/logging';
import { type KeyValuePort, type Scheduler } from '../ports';

export type TelemetryEvent = AcceptanceEvent | ClientHealthV1;

/** Who may receive an event: the hub origin, the user and the sign-in epoch it was observed under (TL-012, §6.7.4). */
export interface TelemetryBinding {
  readonly hubOrigin: string;
  /** SessionIdentity.userId. */
  readonly userId: number;
  readonly epoch: number;
}

/** Health reports kept at most: two hours of quarter-hour periods, each of up to HEALTH_WINDOWS_MAX windows (site × build); acceptance events take the rest of the 500. */
export const HEALTH_QUEUE_MAX = 64;

export const TELEMETRY_LANES = ['acceptance', 'health'] as const;
export type TelemetryLane = (typeof TELEMETRY_LANES)[number];

export const TELEMETRY_POLICY = {
  queueMax: TELEMETRY_LIMITS.queueMaxEvents,
  batchMax: TELEMETRY_LIMITS.batchMaxEvents,
  debounceMs: TELEMETRY_LIMITS.batchDebounceMs,
  /** Pauses after failed attempts 1–4; after the fifth the batch is dropped and the rest waits the last one. */
  retryDelaysMs: TELEMETRY_LIMITS.retryDelaysMs,
  attempts: TELEMETRY_LIMITS.retryDelaysMs.length,
  /** Pauses of the health lane; the last one repeats until HEALTH_TTL. */
  healthRetryDelaysMs: TELEMETRY_LIMITS.healthRetryDelaysMs,
  /** A window that could not be delivered for this long is dropped. */
  healthTtlMs: TELEMETRY_LIMITS.healthTtlMs,
  /** No pause is longer, whatever the hub asks; a stored one that is comes from a clock set back. */
  pauseMaxMs: 60 * 60_000,
  /** A batch's events in bytes at most (the hub's route takes 1 MiB): a full health window is some ten kilobytes. */
  batchMaxBytes: 512 * 1024,
  /** An overflow is logged at most this often. */
  overflowLogEveryMs: 60_000,
} as const;

export type DropReason = 'overflow' | 'rejected' | 'exhausted' | 'stale-binding' | 'consent' | 'unsupported' | 'invalid' | 'expired';

export type QueueOutcome = 'queued' | 'no-consent' | 'signed-out' | 'unsupported';

export interface TelemetryQueueStats {
  readonly consent: boolean;
  readonly queued: number;
  readonly queuedHealth: number;
  readonly inFlight: boolean;
  readonly paused: 'auth' | null;
  /** Failed attempts of the current cycle: the lane that failed more. */
  readonly attempt: number;
  readonly lanes: Readonly<Record<TelemetryLane, { readonly queued: number; readonly attempt: number; readonly nextAt: number | null; readonly paused: boolean }>>;
  readonly nextAttemptAt: number | null;
  readonly sent: number;
  readonly duplicates: number;
  readonly dropped: Readonly<Record<DropReason, number>>;
  /** All drops together (`diagnostics.get` telemetry.dropped). */
  readonly droppedTotal: number;
  /** Batches dropped after five failed attempts. */
  readonly cyclesExhausted: number;
  /** The last failure, by its facts only. */
  readonly lastFailure: { readonly at: number; readonly status: number | null; readonly kind: string } | null;
  readonly lastSentAt: number | null;
}

export interface TelemetryQueueDeps {
  readonly scheduler: Scheduler;
  /** storage.local `telemetry.queue`. */
  readonly store: KeyValuePort;
  /**
   * HubFacade.ingest. `ids` — the event's own id by its place in the batch: a health window's, given once when it was
   * queued and the same in every retry (the hub deduplicates by it); null — the facade derives one from the window (an
   * entry queued before windows had ids). `healthRefused` — windows the facade did not send.
   */
  readonly ingest: (events: readonly TelemetryEvent[], ids: readonly (string | null)[]) => Promise<IngestResult & { readonly healthRefused?: number }>;
  readonly uuid: () => string;
  readonly logger: Logger;
  /** The current sign-in, or null (signed out, or not restored yet before the first `onSessionChanged()`). */
  readonly session: () => TelemetryBinding | null;
  /** `permissions.getAll().data_collection` includes `technicalAndInteraction`; `null` while not read yet. */
  readonly consent: () => boolean | null;
  /** Bootstrap advertises `client-health-perf-v1`; `unknown` — there is no bootstrap to ask now. */
  readonly healthSupported: () => HealthSupport;
}

/** Whether the hub takes `client_health`: only a definite `false` drops what waits. */
export type HealthSupport = boolean | 'unknown';

interface Entry {
  /** What a frozen batch names it by; a health window's id on the wire too. */
  readonly id: string;
  /** A window queued before windows had ids (the v1 queue): the facade derives its id, as its earlier tries did. */
  readonly derived?: true;
  readonly event: TelemetryEvent;
  readonly binding: TelemetryBinding;
  readonly queuedAt: number;
}

interface LaneState {
  /** The batch on its way or waiting for its retry; [] — none. */
  activeIds: readonly string[];
  /** Failed attempts of that batch. */
  attempt: number;
  /** No send before this moment (epoch ms): the pause after a failure, or the rest after a dropped batch; 0 — now. */
  nextAt: number;
  /** The sign-in a 401/403 came under: the lane waits for another one, across a restart of the event page too. */
  paused: TelemetryBinding | null;
}

interface Persisted {
  readonly v: 2;
  readonly entries: readonly Entry[];
  readonly dropped: Readonly<Record<DropReason, number>>;
  readonly lanes: Readonly<Record<TelemetryLane, LaneState>>;
}

const isHealth = (event: TelemetryEvent): event is ClientHealthV1 => event.kind === 'client_health';
const laneOf = (entry: Entry): TelemetryLane => (isHealth(entry.event) ? 'health' : 'acceptance');
const freshLane = (paused: TelemetryBinding | null = null): LaneState => ({ activeIds: [], attempt: 0, nextAt: 0, paused });
const sameBinding = (a: TelemetryBinding, b: TelemetryBinding | null): boolean =>
  b !== null && a.hubOrigin === b.hubOrigin && a.userId === b.userId && a.epoch === b.epoch;

function emptyDrops(): Record<DropReason, number> {
  return { overflow: 0, rejected: 0, exhausted: 0, 'stale-binding': 0, consent: 0, unsupported: 0, invalid: 0, expired: 0 };
}

/** How a failed ingest call is treated, by the HubCallError facts only (never its message). */
export type IngestFailure =
  | { readonly kind: 'rejected'; readonly status: number }
  | { readonly kind: 'auth'; readonly status: number }
  | { readonly kind: 'transient'; readonly status: number | null; readonly transport: string | null; readonly retryAfterMs: number | null };

export function classifyIngestFailure(error: unknown): IngestFailure {
  const failure = error !== null && typeof error === 'object' ? (error as { failure?: unknown }).failure : undefined;
  if (failure !== null && typeof failure === 'object') {
    const facts = failure as { kind?: unknown; status?: unknown; failure?: unknown; retryAfterMs?: unknown };
    if (facts.kind === 'http' && typeof facts.status === 'number') {
      if (facts.status === 400) return { kind: 'rejected', status: 400 };
      if (facts.status === 401 || facts.status === 403) return { kind: 'auth', status: facts.status };
      const retryAfterMs = typeof facts.retryAfterMs === 'number' && Number.isFinite(facts.retryAfterMs) && facts.retryAfterMs >= 0 ? facts.retryAfterMs : null;
      return { kind: 'transient', status: facts.status, transport: null, retryAfterMs };
    }
    if (facts.kind === 'transport' && typeof facts.failure === 'string') return { kind: 'transient', status: null, transport: facts.failure, retryAfterMs: null };
  }
  return { kind: 'transient', status: null, transport: 'unknown', retryAfterMs: null };
}

function readBinding(value: unknown): TelemetryBinding | null {
  if (value === null || typeof value !== 'object') return null;
  const record = value as { hubOrigin?: unknown; userId?: unknown; epoch?: unknown };
  if (typeof record.hubOrigin !== 'string' || !HUB_ORIGIN_PATTERN.test(record.hubOrigin)) return null;
  if (typeof record.userId !== 'number' || !Number.isInteger(record.userId) || record.userId < 1) return null;
  if (typeof record.epoch !== 'number' || !Number.isInteger(record.epoch) || record.epoch < 0) return null;
  return { hubOrigin: record.hubOrigin, userId: record.userId, epoch: record.epoch };
}

function readEvent(value: unknown): TelemetryEvent | null {
  const acceptance = AcceptanceEventSchema.safeParse(value);
  if (acceptance.success) return acceptance.data;
  const health = ClientHealthV1Schema.safeParse(value);
  return health.success ? health.data : null;
}

const ENTRY_ID = /^[0-9a-f-]{36}$/i;

/** A stored lane; anything odd starts it anew. */
function readLane(value: unknown): LaneState {
  if (value === null || typeof value !== 'object') return freshLane();
  const raw = value as Partial<Record<keyof LaneState, unknown>>;
  const whole = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
  return {
    activeIds: Array.isArray(raw.activeIds) ? (raw.activeIds as unknown[]).filter((id): id is string => typeof id === 'string' && ENTRY_ID.test(id)).slice(0, TELEMETRY_POLICY.batchMax) : [],
    attempt: whole(raw.attempt),
    nextAt: whole(raw.nextAt),
    paused: readBinding(raw.paused),
  };
}

export class TelemetryQueue {
  private entries: Entry[] = [];
  private dropped = emptyDrops();
  private lanes: Record<TelemetryLane, LaneState> = { acceptance: freshLane(), health: freshLane() };
  private started = false;
  private starting: Promise<void> | null = null;
  /** The sign-in state is known: `onSessionChanged()` ran or `session()` named one. Before, a null sign-in is «not restored yet». */
  private sessionKnown = false;
  private flushing: Promise<void> | null = null;
  private again = false;
  /** The hub asked the health lane to wait until then (Retry-After): news of the hub does not cut that short. */
  private healthHeldUntil = 0;
  private lastLane: TelemetryLane = 'health';
  private nextAttemptAt: number | null = null;
  private cancelTimer: (() => void) | null = null;
  private sent = 0;
  private duplicates = 0;
  private cyclesExhausted = 0;
  private lastFailure: TelemetryQueueStats['lastFailure'] = null;
  private lastSentAt: number | null = null;
  private lastOverflowLog = Number.NEGATIVE_INFINITY;
  private saveQueued = false;
  private saving: Promise<void> = Promise.resolve();

  constructor(private readonly deps: TelemetryQueueDeps) {}

  /** Loads the stored queue, drops what no longer belongs to this sign-in, and sends what is due (TL-010). Runs once, however often it is called. */
  start(): Promise<void> {
    this.starting ??= this.load();
    return this.starting;
  }

  private async load(): Promise<void> {
    let stored: unknown;
    try {
      stored = await this.deps.store.load();
    } catch {
      stored = null;
    }
    const restored: Entry[] = [];
    if (stored !== null && typeof stored === 'object') {
      const record = stored as { v?: unknown; entries?: unknown; dropped?: unknown; paused?: unknown; lanes?: unknown };
      const second = record.v === 2;
      if (Array.isArray(record.entries)) {
        for (const raw of record.entries as unknown[]) {
          const item = raw !== null && typeof raw === 'object' ? (raw as Partial<Record<keyof Entry, unknown>>) : {};
          const event = readEvent(item.event);
          const binding = readBinding(item.binding);
          if (event === null || binding === null) {
            this.dropped.invalid += 1;
            continue;
          }
          const known = second && typeof item.id === 'string' && ENTRY_ID.test(item.id) ? item.id : null;
          const queuedAt = typeof item.queuedAt === 'number' && Number.isFinite(item.queuedAt) && item.queuedAt > 0 ? item.queuedAt : isHealth(event) ? Date.parse(event.window.to) : 0;
          restored.push({ id: known ?? this.idOf(event), ...(isHealth(event) && (known === null || item.derived === true) ? { derived: true } : {}), event, binding, queuedAt });
        }
      }
      if (record.dropped !== null && typeof record.dropped === 'object') {
        for (const reason of Object.keys(this.dropped) as DropReason[]) {
          const count = (record.dropped as Record<string, unknown>)[reason];
          if (typeof count === 'number' && Number.isInteger(count) && count > 0) this.dropped[reason] += count;
        }
      }
      const lanes = second && record.lanes !== null && typeof record.lanes === 'object' ? (record.lanes as Partial<Record<TelemetryLane, unknown>>) : null;
      for (const lane of TELEMETRY_LANES) {
        // The first queue kept one pause for both and no attempts: its batch is not guessed.
        const read = lanes === null ? freshLane(readBinding(record.paused)) : readLane(lanes[lane]);
        // A pause set while loading is newer than the stored one.
        this.lanes[lane] = { ...read, paused: this.lanes[lane].paused ?? read.paused };
      }
    }
    // Events queued while start() was loading are newer than the stored ones.
    this.entries = [...restored, ...this.entries];
    this.started = true;
    this.trim();
    this.discardForeign();
    this.persist();
    await this.flush();
  }

  /** An acceptance event has its id already; a health window gets one here, once. */
  private idOf(event: TelemetryEvent): string {
    return isHealth(event) ? this.deps.uuid() : event.clientEventId;
  }

  /** Queues one event under the current sign-in (consent and support checked here and again at send). */
  add(event: TelemetryEvent): QueueOutcome {
    try {
      if (this.consent() !== true) return 'no-consent';
      const binding = this.safeSession();
      if (binding === null) return 'signed-out';
      if (isHealth(event) && this.support() === false) return 'unsupported';
      this.entries.push({ id: this.idOf(event), event, binding, queuedAt: this.deps.scheduler.now() });
      this.trim();
      this.persist();
      this.schedule(TELEMETRY_POLICY.debounceMs);
      return 'queued';
    } catch {
      return 'no-consent';
    }
  }

  /** Sign-in changed (a new epoch or origin) or signed out: old bindings are dropped, a pause lifts. */
  onSessionChanged(): void {
    this.sessionKnown = true;
    const session = this.safeSession();
    this.discardForeign();
    for (const lane of TELEMETRY_LANES) {
      const state = this.lanes[lane];
      state.attempt = 0;
      state.nextAt = 0;
      if (state.paused !== null && !sameBinding(state.paused, session)) state.paused = null;
    }
    this.healthHeldUntil = 0;
    this.persist();
    if (session !== null) this.schedule(0);
  }

  /** Consent changed. Revoked: stop and purge at once (§9.6); granted: deliver what waits; still unknown: nothing. */
  onConsentChanged(): void {
    const consent = this.consent();
    if (consent === null) return;
    if (consent) {
      this.schedule(0);
      return;
    }
    const purged = this.purge();
    logEvent(this.deps.logger, 'telemetryConsentRevoked', { fields: { purged } });
  }

  /** Without consent nothing waits: the queue goes, its batches and its timers too. */
  private purge(): number {
    this.cancel();
    const purged = this.entries.length;
    this.entries = [];
    this.dropped.consent += purged;
    this.lanes = { acceptance: freshLane(this.lanes.acceptance.paused), health: freshLane(this.lanes.health.paused) };
    if (purged > 0) this.persist();
    return purged;
  }

  /**
   * Bootstrap changed: health events without support go, the rest is tried. A bootstrap that came says the hub answers
   * again: health windows waiting out a pause of ours go now, unless the hub itself asked them to wait.
   */
  onCapabilitiesChanged(): void {
    const support = this.support();
    if (support === false) this.dropHealth();
    if (support === true && this.healthHeldUntil <= this.deps.scheduler.now()) this.lanes.health.nextAt = 0;
    this.schedule(0);
  }

  /** Sends what can be sent now; resolves when the queue is idle. Never rejects. */
  flush(): Promise<void> {
    if (this.flushing !== null) {
      this.again = true;
      return this.flushing;
    }
    const run = this.drain()
      .catch(() => undefined)
      .finally(() => {
        this.flushing = null;
        if (this.again) {
          this.again = false;
          void this.flush();
        }
      });
    this.flushing = run;
    return run;
  }

  private async drain(): Promise<void> {
    if (!this.started) return;
    for (;;) {
      const consent = this.consent();
      // Not read yet: wait for onConsentChanged(), purge nothing.
      if (consent === null) return;
      if (!consent) {
        this.purge();
        return;
      }
      const session = this.safeSession();
      if (session === null) return;
      for (const lane of TELEMETRY_LANES) {
        // A pause of another sign-in is over (onSessionChanged may have run before the 401 came back).
        const state = this.lanes[lane];
        if (state.paused === null || sameBinding(state.paused, session)) continue;
        state.paused = null;
        this.persist();
      }
      this.discardForeign();
      const support = this.support();
      if (support === false) this.dropHealth();
      this.expire();
      const now = this.deps.scheduler.now();
      for (const lane of TELEMETRY_LANES) if (this.lanes[lane].nextAt - now > TELEMETRY_POLICY.pauseMaxMs) this.lanes[lane].nextAt = now;
      const waiting = TELEMETRY_LANES.filter((lane) => this.lanes[lane].paused === null && (lane !== 'health' || support === true) && this.entries.some((entry) => laneOf(entry) === lane));
      const due = waiting.filter((lane) => this.lanes[lane].nextAt <= now);
      // In turn, so that a long queue of one lane never holds the other.
      const lane = due.find((candidate) => candidate !== this.lastLane) ?? due[0];
      if (lane === undefined) {
        if (waiting.length > 0) this.schedule(Math.min(...waiting.map((candidate) => this.lanes[candidate].nextAt)) - now);
        return;
      }
      this.lastLane = lane;
      await this.send(lane, session);
    }
  }

  /** The lane's batch: the one frozen before, as far as it is still queued, else its oldest events within the bounds. */
  private batchOf(lane: TelemetryLane): readonly Entry[] {
    const state = this.lanes[lane];
    const own = this.entries.filter((entry) => laneOf(entry) === lane);
    const active = new Set(state.activeIds);
    const kept = own.filter((entry) => active.has(entry.id));
    if (kept.length > 0) return kept;
    const batch: Entry[] = [];
    let bytes = 0;
    for (const entry of own) {
      if (batch.length >= TELEMETRY_POLICY.batchMax) break;
      bytes += JSON.stringify(entry.event).length;
      if (batch.length > 0 && bytes > TELEMETRY_POLICY.batchMaxBytes) break;
      batch.push(entry);
    }
    state.activeIds = batch.map((entry) => entry.id);
    state.attempt = 0;
    return batch;
  }

  /** One attempt of one lane's batch. */
  private async send(lane: TelemetryLane, session: TelemetryBinding): Promise<void> {
    const batch = this.batchOf(lane);
    // What goes out is on disk first: an event page that dies meanwhile sends the same batch again.
    this.persist();
    await this.saved();
    // Consent or the sign-in may have gone while it was saved.
    if (this.consent() !== true || !sameBinding(session, this.safeSession())) return;
    try {
      const result = await this.deps.ingest(
        batch.map((entry) => entry.event),
        batch.map((entry) => (isHealth(entry.event) && entry.derived !== true ? entry.id : null)),
      );
      this.finish(lane, batch);
      this.sent += Math.max(0, result.accepted);
      this.duplicates += Math.max(0, result.duplicates);
      // Not sent, and never will be: the hub has not declared what they need.
      this.dropped.unsupported += Math.max(0, result.healthRefused ?? 0);
      this.lastSentAt = this.deps.scheduler.now();
      this.persist();
    } catch (error) {
      const failure = classifyIngestFailure(error);
      this.lastFailure = { at: this.deps.scheduler.now(), status: failure.status, kind: failure.kind === 'transient' ? (failure.transport ?? 'http') : failure.kind };
      // The sign-in changed while the batch was on its way: its events belong to the old one and go
      // on the next turn; the failure counts against nothing (no pause, no attempt of the new sign-in).
      // Consent taken back meanwhile purged the queue: nothing of it is left to retry.
      if (!sameBinding(session, this.safeSession()) || this.consent() === false) return;
      if (failure.kind === 'rejected') {
        this.dropBatch(lane, batch, 'rejected', failure.status);
        return;
      }
      if (failure.kind === 'auth') {
        // The token itself is refused (401): neither lane goes with it. A 403 is about what this lane sends.
        for (const other of failure.status === 401 ? TELEMETRY_LANES : [lane]) this.lanes[other].paused = session;
        this.persist();
        logEvent(this.deps.logger, 'telemetryPaused', { fields: { status: failure.status, queued: this.entries.length } });
        return;
      }
      this.retryLater(lane, batch, failure);
    }
  }

  private retryLater(lane: TelemetryLane, batch: readonly Entry[], failure: Extract<IngestFailure, { readonly kind: 'transient' }>): void {
    const state = this.lanes[lane];
    const now = this.deps.scheduler.now();
    state.attempt += 1;
    const delays = lane === 'health' ? TELEMETRY_POLICY.healthRetryDelaysMs : TELEMETRY_POLICY.retryDelaysMs;
    const pause = Math.min(TELEMETRY_POLICY.pauseMaxMs, Math.max(delays[Math.min(state.attempt, delays.length) - 1] ?? 0, failure.retryAfterMs ?? 0));
    logEvent(this.deps.logger, 'telemetryDeliveryFailed', {
      fields: { status: failure.status, failure: failure.transport, attempt: state.attempt, queued: this.entries.length },
    });
    // A new event does not cut the pause short.
    state.nextAt = now + pause;
    if (lane === 'health') this.healthHeldUntil = failure.retryAfterMs === null ? 0 : now + pause;
    else if (state.attempt >= TELEMETRY_POLICY.attempts) {
      // Five attempts: the batch goes (TL-009); the rest of the lane waits the last pause.
      this.cyclesExhausted += 1;
      this.dropBatch(lane, batch, 'exhausted', failure.status);
      // The lane starts anew with the batch gone; the pause is its own.
      this.lanes[lane].nextAt = now + pause;
    }
    this.persist();
  }

  private schedule(ms: number): void {
    if (!this.started) return;
    const at = this.deps.scheduler.now() + Math.max(0, ms);
    if (this.cancelTimer !== null && this.nextAttemptAt !== null && this.nextAttemptAt <= at) return;
    this.cancel();
    this.nextAttemptAt = at;
    this.cancelTimer = this.deps.scheduler.after(Math.max(0, ms), () => {
      this.cancelTimer = null;
      this.nextAttemptAt = null;
      void this.flush();
    });
  }

  private cancel(): void {
    if (this.cancelTimer === null) return;
    try {
      this.cancelTimer();
    } catch {
      // Already fired.
    }
    this.cancelTimer = null;
    this.nextAttemptAt = null;
  }

  /** The lane's batch is over, whatever came of it: its events go and the next batch starts from nothing. */
  private finish(lane: TelemetryLane, batch: readonly Entry[]): void {
    const gone = new Set(batch.map((entry) => entry.id));
    this.entries = this.entries.filter((entry) => !gone.has(entry.id));
    this.lanes[lane] = freshLane(this.lanes[lane].paused);
  }

  /** A batch given up (400, or five failed attempts): counted and logged by its kind, never by its content. */
  private dropBatch(lane: TelemetryLane, batch: readonly Entry[], reason: 'rejected' | 'exhausted', status: number | null): void {
    this.finish(lane, batch);
    this.dropped[reason] += batch.length;
    this.persist();
    logEvent(this.deps.logger, 'telemetryBatchDropped', { fields: { status, count: batch.length, kind: lane === 'health' ? 'client_health' : 'ai_acceptance', reason } });
  }

  /** Windows older than TELEMETRY_POLICY.healthTtlMs say nothing useful any more. */
  private expire(): void {
    const oldest = this.deps.scheduler.now() - TELEMETRY_POLICY.healthTtlMs;
    const keep = this.entries.filter((entry) => !isHealth(entry.event) || entry.queuedAt >= oldest);
    const gone = this.entries.length - keep.length;
    if (gone === 0) return;
    this.entries = keep;
    this.dropped.expired += gone;
    this.persist();
    logEvent(this.deps.logger, 'telemetryBatchDropped', { fields: { status: null, count: gone, kind: 'client_health', reason: 'expired' } });
  }

  /** Oldest out beyond 500 events, and beyond HEALTH_QUEUE_MAX health reports; a batch on its way stays whole. */
  private trim(): void {
    const active = new Set(TELEMETRY_LANES.flatMap((lane) => this.lanes[lane].activeIds));
    const drop = new Set<Entry>();
    const over = (own: readonly Entry[], max: number): void => {
      let left = own.length - max;
      for (const entry of own) {
        if (left <= 0) return;
        if (active.has(entry.id)) continue;
        drop.add(entry);
        left -= 1;
      }
    };
    over(this.entries.filter((entry) => isHealth(entry.event)), HEALTH_QUEUE_MAX);
    over(this.entries.filter((entry) => !drop.has(entry)), TELEMETRY_POLICY.queueMax);
    if (drop.size === 0) return;
    this.entries = this.entries.filter((entry) => !drop.has(entry));
    this.dropped.overflow += drop.size;
    const now = this.deps.scheduler.now();
    if (now - this.lastOverflowLog >= TELEMETRY_POLICY.overflowLogEveryMs) {
      this.lastOverflowLog = now;
      logEvent(this.deps.logger, 'telemetryQueueOverflow', { fields: { dropped: drop.size, queued: this.entries.length } });
    }
  }

  /** Events of another sign-in are never sent with this one's token (TL-012). Before the sign-in is known, nothing is judged. */
  private discardForeign(): void {
    const session = this.safeSession();
    if (session !== null) this.sessionKnown = true;
    if (!this.sessionKnown) return;
    const keep = this.entries.filter((entry) => sameBinding(entry.binding, session));
    const stale = this.entries.length - keep.length;
    if (stale === 0) return;
    this.entries = keep;
    this.dropped['stale-binding'] += stale;
  }

  private dropHealth(): void {
    const keep = this.entries.filter((entry) => !isHealth(entry.event));
    const gone = this.entries.length - keep.length;
    if (gone === 0) return;
    this.entries = keep;
    this.lanes.health = freshLane(this.lanes.health.paused);
    this.dropped.unsupported += gone;
    this.persist();
  }

  /** One save per turn of the event loop, in order; a failed save is logged and the queue goes on in memory. */
  private persist(): void {
    if (!this.started || this.saveQueued) return;
    this.saveQueued = true;
    this.saving = this.saving.then(async () => {
      this.saveQueued = false;
      const value: Persisted = {
        v: 2,
        entries: this.entries.map((entry) => ({ ...entry })),
        dropped: { ...this.dropped },
        lanes: { acceptance: { ...this.lanes.acceptance }, health: { ...this.lanes.health } },
      };
      try {
        await this.deps.store.save(value);
      } catch {
        logEvent(this.deps.logger, 'telemetryStoreFailed', { fields: { queued: value.entries.length } });
      }
    });
  }

  /** Resolves when the last save finished (tests, suspend). */
  saved(): Promise<void> {
    return this.saving;
  }

  /** A throwing reader knows nothing. */
  private support(): HealthSupport {
    try {
      return this.deps.healthSupported();
    } catch {
      return 'unknown';
    }
  }

  /** true / false, or null while not read yet; a throwing reader is a «no». */
  private consent(): boolean | null {
    try {
      const value = this.deps.consent();
      return value === null ? null : value === true;
    } catch {
      return false;
    }
  }

  private safeSession(): TelemetryBinding | null {
    try {
      return this.deps.session();
    } catch {
      return null;
    }
  }

  /** Metadata only (TL-011): counts, states, the last failure's status. */
  stats(): TelemetryQueueStats {
    const dropped = { ...this.dropped };
    const laneStats = (lane: TelemetryLane): TelemetryQueueStats['lanes'][TelemetryLane] => {
      const state = this.lanes[lane];
      return { queued: this.entries.filter((entry) => laneOf(entry) === lane).length, attempt: state.attempt, nextAt: state.nextAt === 0 ? null : state.nextAt, paused: state.paused !== null };
    };
    const lanes = { acceptance: laneStats('acceptance'), health: laneStats('health') };
    return {
      consent: this.consent() === true,
      queued: this.entries.length,
      queuedHealth: lanes.health.queued,
      inFlight: this.flushing !== null,
      paused: lanes.acceptance.paused || lanes.health.paused ? 'auth' : null,
      attempt: Math.max(lanes.acceptance.attempt, lanes.health.attempt),
      lanes,
      nextAttemptAt: this.nextAttemptAt,
      sent: this.sent,
      duplicates: this.duplicates,
      dropped,
      droppedTotal: Object.values(dropped).reduce((a, b) => a + b, 0),
      cyclesExhausted: this.cyclesExhausted,
      lastFailure: this.lastFailure,
      lastSentAt: this.lastSentAt,
    };
  }
}
