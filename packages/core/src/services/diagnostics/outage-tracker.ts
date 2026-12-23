// When the connection is out, and when the previews break off (ChatGoose Track 2, wave E2). A pure state machine: it is
// told how each call of the hub ended, what the tabs counted of the previews, what the probes found and that a minute
// passed, and it answers with episodes that began or ended. It sends nothing and asks nothing.
//
// `ext_outage` opens on two independent requests that were sent and got no headers within a minute, with no working
// answer between them. A cancel, the end of a sign-in, a refusal (401, 403, 429) or an error of the hub itself (5xx)
// never opens one: there the hub answered. It ends on two working answers in a row, or on a good health probe and one
// working answer; its end is the first of the two. One shorter than `reportMs` is a blink nobody is told of. A computer
// that slept through an episode ends it where it was last seen, and the report says so.
//
// `ext_previews` stands on its own: OnlyMonster's previews break off while the hub answers. While an outage lasts it is
// silent, and what the tabs counted then, or right after it, is let go.
//
// The state is counts, moments, codes and names of routes; it is kept in storage.session between two lives of the
// event page. An address, an id of a chat or a text has no place in it.

import { type CgCode } from '@cg/contracts/errors';
import { type ConnectivityProbeResult, type FailureCounts, type FailureStage, type HubRouteKey } from '@cg/contracts/hub';

export const OUTAGE_RULES = {
  /** This many requests without headers within `openWindowMs` open an episode… */
  openFailures: 2,
  openWindowMs: 60_000,
  /** …when they are of different routes, or this far apart: one request asked twice at once is one. */
  independentMs: 1000,
  closeSuccesses: 2,
  /** An episode shorter than this is a blink of the Wi-Fi: it ends and is reported to nobody. */
  reportMs: 15_000,
  probeEveryMs: 60_000,
  /** Nothing seen for this long while an episode is open (it is looked at every minute): the computer slept. */
  gapMs: 180_000,
  previewFailures: 3,
  previewShare: 0.5,
  previewWindowMs: 5 * 60_000,
  previewsPerDay: 6,
  /** After an episode of the previews: a break that lasts is one report, not one every five minutes. */
  previewQuietMs: 30 * 60_000,
  /** The tabs report once a minute: counts that began sooner than this after an outage are still the outage's. */
  previewAfterOutageMs: 60_000,
} as const;

const DAY_MS = 86_400_000;
const CODES_MAX = 16;
const ROUTES_MAX = 16;

/** One call of the hub as it ended (the hub layer's `HubCallFact`, or a deadline of the operations). */
export interface CallSeen {
  readonly route: HubRouteKey | null;
  readonly at: number;
  readonly ok: boolean;
  readonly status: number | null;
  readonly stage: FailureStage | null;
  readonly code: CgCode | null;
  /** Firefox itself said the computer had no network when the call failed. */
  readonly offline?: boolean;
}

/**
 * What the tabs counted of the previews from `from` to `at`. A picture that failed at once is not here: an address
 * whose time is up and a break look the same from outside.
 */
export interface PreviewsSeen {
  readonly from: number;
  readonly at: number;
  /** Loaded to the last byte. */
  readonly ok: number;
  /** Stopped half-way. */
  readonly cut: number;
}

export interface ProbeTally {
  readonly id: ConnectivityProbeResult['id'];
  readonly tried: number;
  readonly answered: number;
  readonly last: ConnectivityProbeResult['outcome'];
  readonly msMax: number;
}

export interface OutageEpisode {
  readonly episodeId: string;
  readonly startedAt: number;
  /** The last moment anything of it was seen. */
  readonly seenAt: number;
  readonly failures: FailureCounts;
  readonly codes: Readonly<Record<string, number>>;
  readonly routes: Readonly<Record<string, number>>;
  /** How many of the failures came while the computer had no network at all. */
  readonly offline: number;
  /** Working answers in a row since the last failure, and when the first of them came. */
  readonly working: number;
  readonly workingAt: number | null;
  readonly healthAt: number | null;
  readonly probedAt: number | null;
  readonly probes: readonly ProbeTally[];
}

export interface EndedOutage extends OutageEpisode {
  readonly endedAt: number;
  /** `gap` — the computer slept or the browser was closed: the end is where it was last seen. */
  readonly how: 'recovered' | 'gap';
}

/** Too short to tell anybody of. */
export const isBlink = (episode: EndedOutage): boolean => episode.endedAt - episode.startedAt < OUTAGE_RULES.reportMs;

export interface EndedPreviews {
  readonly episodeId: string;
  readonly startedAt: number;
  readonly endedAt: number;
  readonly ok: number;
  readonly cut: number;
}

export type TrackerEvent = { readonly kind: 'opened'; readonly episode: OutageEpisode } | { readonly kind: 'ended'; readonly episode: EndedOutage } | { readonly kind: 'previews'; readonly episode: EndedPreviews };

export interface TrackerState {
  readonly v: 2;
  /** Failures without headers of the last minute and since the last working answer, while no episode is open. */
  readonly recent: readonly CallSeen[];
  readonly outage: OutageEpisode | null;
  /** When the last episode ended. */
  readonly outageEndedAt: number | null;
  readonly previews: readonly PreviewsSeen[];
  /** When each episode of the previews of the last day ended. */
  readonly previewEpisodes: readonly number[];
}

const EMPTY: TrackerState = { v: 2, recent: [], outage: null, outageEndedAt: null, previews: [], previewEpisodes: [] };

/** Statuses that say «the hub is there, and refuses»: no fault of the connection. */
const REFUSED = new Set([401, 403, 429]);

/** A failure an episode counts: no headers, a cut body, or an error of the hub's own side. */
function countedFailure(call: CallSeen): FailureStage | null {
  if (call.ok || call.stage === null) return null;
  if (call.stage === 'after_headers' && call.status !== null && (REFUSED.has(call.status) || call.status < 500)) return null;
  return call.stage;
}

const bumped = (counts: Readonly<Record<string, number>>, key: string | null, max: number): Readonly<Record<string, number>> => {
  if (key === null) return counts;
  const known = counts[key];
  if (known === undefined && Object.keys(counts).length >= max) return counts;
  return { ...counts, [key]: (known ?? 0) + 1 };
};

function withFailure(episode: OutageEpisode, call: CallSeen, stage: FailureStage): OutageEpisode {
  return {
    ...episode,
    seenAt: Math.max(episode.seenAt, call.at),
    failures: { ...episode.failures, [stage]: episode.failures[stage] + 1 },
    codes: bumped(episode.codes, call.code, CODES_MAX),
    routes: bumped(episode.routes, call.route, ROUTES_MAX),
    offline: episode.offline + (call.offline === true ? 1 : 0),
    working: 0,
    workingAt: null,
    healthAt: null,
  };
}

/** Two failures that are not one request asked twice at the same moment. */
function independent(calls: readonly CallSeen[]): boolean {
  return calls.some((a, i) => calls.slice(i + 1).some((b) => a.route !== b.route || Math.abs(a.at - b.at) >= OUTAGE_RULES.independentMs));
}

export class OutageTracker {
  private state: TrackerState;

  constructor(
    private readonly uuid: () => string,
    stored?: unknown,
  ) {
    this.state = readTrackerState(stored) ?? EMPTY;
  }

  snapshot(): TrackerState {
    return this.state;
  }

  get outage(): OutageEpisode | null {
    return this.state.outage;
  }

  reset(): void {
    this.state = EMPTY;
  }

  /** Whether the light probes may go now: an episode is open and the last round was a minute ago or more. */
  probeDue(now: number): boolean {
    const probedAt = this.state.outage?.probedAt;
    return probedAt !== undefined && (probedAt === null || now - probedAt >= OUTAGE_RULES.probeEveryMs || now < probedAt);
  }

  /** A round of the probes starts: the next one is a minute away, whatever this one finds. */
  probing(now: number): void {
    if (this.state.outage !== null) this.state = { ...this.state, outage: { ...this.state.outage, probedAt: now } };
  }

  call(call: CallSeen): readonly TrackerEvent[] {
    const events = [...this.tick(call.at)];
    const { outage } = this.state;
    if (call.ok) {
      if (outage === null) {
        // The hub answers: a call lost before it and one lost after it are two mishaps, not one outage.
        if (this.state.recent.length > 0) this.state = { ...this.state, recent: [] };
        return events;
      }
      const working = outage.working + 1;
      const workingAt = outage.workingAt ?? call.at;
      this.state = { ...this.state, outage: { ...outage, seenAt: Math.max(outage.seenAt, call.at), working, workingAt } };
      return [...events, ...this.recovered()];
    }
    const stage = countedFailure(call);
    if (stage === null) return events;
    if (outage !== null) {
      this.state = { ...this.state, outage: withFailure(outage, call, stage) };
      return events;
    }
    if (stage !== 'before_headers') return events;
    const recent = [...this.state.recent.filter((seen) => call.at - seen.at <= OUTAGE_RULES.openWindowMs && seen.at <= call.at), call].slice(-20);
    if (recent.length < OUTAGE_RULES.openFailures || !independent(recent)) {
      this.state = { ...this.state, recent };
      return events;
    }
    const first = recent[0] as CallSeen;
    let opened: OutageEpisode = {
      episodeId: this.uuid(),
      startedAt: first.at,
      seenAt: call.at,
      failures: { before_headers: 0, after_headers: 0, body_read: 0 },
      codes: {},
      routes: {},
      offline: 0,
      working: 0,
      workingAt: null,
      healthAt: null,
      probedAt: null,
      probes: [],
    };
    for (const seen of recent) opened = withFailure(opened, seen, 'before_headers');
    // What the tabs counted of the previews belongs to the outage now.
    this.state = { ...this.state, recent: [], outage: opened, previews: [] };
    return [...events, { kind: 'opened', episode: opened }];
  }

  /** What a round of the probes found. A good answer of the hub's health is half of the end. */
  probed(results: readonly ConnectivityProbeResult[], at: number): readonly TrackerEvent[] {
    const events = [...this.tick(at)];
    const { outage } = this.state;
    if (outage === null) return events;
    const probes = results.reduce<readonly ProbeTally[]>((tallies, result) => {
      const known = tallies.find((tally) => tally.id === result.id);
      const answered = result.outcome === 'ok' || result.outcome === 'http_error' ? 1 : 0;
      const next: ProbeTally = { id: result.id, tried: (known?.tried ?? 0) + 1, answered: (known?.answered ?? 0) + answered, last: result.outcome, msMax: Math.max(known?.msMax ?? 0, result.ms) };
      return known === undefined ? [...tallies, next] : tallies.map((tally) => (tally.id === result.id ? next : tally));
    }, outage.probes);
    const healthy = results.some((result) => result.id === 'hub_api' && result.outcome === 'ok');
    this.state = { ...this.state, outage: { ...outage, seenAt: Math.max(outage.seenAt, at), probes, healthAt: healthy ? (outage.healthAt ?? at) : null } };
    return [...events, ...this.recovered()];
  }

  /** Counts of the previews from a tab. */
  previews(seen: PreviewsSeen): readonly TrackerEvent[] {
    const events = [...this.tick(seen.at)];
    if (this.state.outage !== null || seen.ok + seen.cut === 0 || this.ofLastOutage(seen)) return events;
    const window = [...this.state.previews.filter((past) => seen.at - past.at < OUTAGE_RULES.previewWindowMs && past.at <= seen.at), seen].slice(-60);
    const ok = window.reduce((total, past) => total + past.ok, 0);
    const cut = window.reduce((total, past) => total + past.cut, 0);
    const day = this.state.previewEpisodes.filter((at) => seen.at - at < DAY_MS && at <= seen.at);
    const quiet = day.some((at) => seen.at - at < OUTAGE_RULES.previewQuietMs) || day.length >= OUTAGE_RULES.previewsPerDay;
    if (quiet || cut < OUTAGE_RULES.previewFailures || cut / (ok + cut) < OUTAGE_RULES.previewShare) {
      this.state = { ...this.state, previews: window, previewEpisodes: day };
      return events;
    }
    this.state = { ...this.state, previews: [], previewEpisodes: [...day, seen.at] };
    const startedAt = window.find((past) => past.cut > 0)?.at ?? seen.at;
    return [...events, { kind: 'previews', episode: { episodeId: this.uuid(), startedAt, endedAt: seen.at, ok, cut } }];
  }

  /** Whether the counts began during the last outage, or too soon after it to be of anything else. */
  private ofLastOutage(seen: PreviewsSeen): boolean {
    const { outageEndedAt } = this.state;
    return outageEndedAt !== null && outageEndedAt <= seen.at && seen.from < outageEndedAt + OUTAGE_RULES.previewAfterOutageMs;
  }

  /**
   * Time went by. An open episode nobody looked at for longer than its minute allows was slept through: it ended where
   * it was last seen, and what comes next may open another.
   */
  tick(now: number): readonly TrackerEvent[] {
    const { outage } = this.state;
    if (outage === null || now - outage.seenAt <= OUTAGE_RULES.gapMs) return [];
    this.state = { ...this.state, outage: null, outageEndedAt: outage.seenAt, recent: [] };
    return [{ kind: 'ended', episode: { ...outage, endedAt: outage.seenAt, how: 'gap' } }];
  }

  /** The minute's look at an open episode: it is still there, nothing slept. */
  seen(now: number): readonly TrackerEvent[] {
    const events = this.tick(now);
    const { outage } = this.state;
    if (outage !== null) this.state = { ...this.state, outage: { ...outage, seenAt: Math.max(outage.seenAt, now) } };
    return events;
  }

  private recovered(): readonly TrackerEvent[] {
    const { outage } = this.state;
    if (outage === null || outage.workingAt === null) return [];
    if (outage.working < OUTAGE_RULES.closeSuccesses && outage.healthAt === null) return [];
    const endedAt = Math.max(outage.startedAt, outage.healthAt === null ? outage.workingAt : Math.min(outage.healthAt, outage.workingAt));
    this.state = { ...this.state, outage: null, outageEndedAt: endedAt, recent: [] };
    return [{ kind: 'ended', episode: { ...outage, endedAt, how: 'recovered' } }];
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** The state as the last life of the event page left it; null — there is none, or it is not ours to read. */
export function readTrackerState(stored: unknown): TrackerState | null {
  if (!isRecord(stored) || stored['v'] !== 2 || !Array.isArray(stored['recent']) || !Array.isArray(stored['previews']) || !Array.isArray(stored['previewEpisodes'])) return null;
  const { outage, outageEndedAt } = stored;
  if (outageEndedAt !== null && !isCount(outageEndedAt)) return null;
  if (outage !== null && !(isRecord(outage) && typeof outage['episodeId'] === 'string' && isCount(outage['startedAt']) && isCount(outage['seenAt']) && isRecord(outage['failures']) && isRecord(outage['codes']) && isRecord(outage['routes']) && isCount(outage['offline']) && Array.isArray(outage['probes']))) return null;
  return stored as unknown as TrackerState;
}
