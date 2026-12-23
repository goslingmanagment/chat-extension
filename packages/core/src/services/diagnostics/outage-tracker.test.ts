import { type ConnectivityProbeResult } from '@cg/contracts/hub';
import { describe, expect, it } from 'vitest';

import { OUTAGE_RULES, OutageTracker, isBlink, type CallSeen, type EndedOutage, type PreviewsSeen, type TrackerEvent } from './outage-tracker';

const T0 = Date.UTC(2026, 11, 22, 14, 30, 0);
const S = 1000;
const MIN = 60 * S;

let ids = 0;
const uuid = (): string => `00000000-0000-4000-8000-${String((ids += 1)).padStart(12, '0')}`;
const fail = (at: number, over: Partial<CallSeen> = {}): CallSeen => ({ route: 'clientChatMessages' as CallSeen['route'], at, ok: false, status: null, stage: 'before_headers', code: 'CG-NETWORK', ...over });
const ok = (at: number): CallSeen => ({ route: 'clientBootstrap', at, ok: true, status: 200, stage: null, code: null });
/** A tab's minute of previews, told at `at`. */
const seen = (at: number, ok: number, cut: number, from = at - MIN): PreviewsSeen => ({ from, at, ok, cut });
const ended = (events: readonly TrackerEvent[]): readonly EndedOutage[] => events.flatMap((event) => (event.kind === 'ended' ? [event.episode] : []));
const failed = (episode: EndedOutage): number => episode.failures.before_headers + episode.failures.after_headers + episode.failures.body_read;
const probe = (outcome: ConnectivityProbeResult['outcome'], id: ConnectivityProbeResult['id'] = 'hub_api'): ConnectivityProbeResult => ({ id, outcome, status: outcome === 'ok' ? 200 : null, ms: 40 });

describe('an outage of the hub', () => {
  it('22.12: two breaks of a VPN are two episodes, and their 77 failed calls are counted once each', () => {
    const tracker = new OutageTracker(uuid);
    const events: TrackerEvent[] = [];
    // 14:30, four minutes without the hub: 48 calls, every one lost before the headers.
    for (let i = 0; i < 48; i += 1) events.push(...tracker.call(fail(T0 + i * 5 * S, { route: i % 2 === 0 ? 'clientBootstrap' : 'aiFeatureStream' })));
    events.push(...tracker.call(ok(T0 + 5 * MIN)), ...tracker.call(ok(T0 + 5 * MIN + S)));
    // A quiet hour of work, then three minutes more: 24 lost on the way, 3 cut while they were read, 2 errors behind a half-open tunnel.
    for (let i = 0; i < 60; i += 1) events.push(...tracker.call(ok(T0 + (6 + i) * MIN)));
    const later = T0 + 70 * MIN;
    for (let i = 0; i < 24; i += 1) events.push(...tracker.call(fail(later + i * 6 * S, { code: 'CG-HUB-TIMEOUT' })));
    for (let i = 0; i < 3; i += 1) events.push(...tracker.call(fail(later + 150 * S + i * S, { stage: 'body_read', code: 'CG-STREAM-TRUNCATED' })));
    for (let i = 0; i < 2; i += 1) events.push(...tracker.call(fail(later + 160 * S + i * S, { stage: 'after_headers', status: 502, code: 'CG-HUB-UNAVAILABLE' })));
    events.push(...tracker.call(ok(later + 4 * MIN)), ...tracker.call(ok(later + 4 * MIN + S)));

    const episodes = ended(events);
    expect(episodes).toHaveLength(2);
    expect(episodes.map(failed)).toEqual([48, 29]);
    expect(episodes.reduce((sum, episode) => sum + failed(episode), 0)).toBe(77);
    expect(episodes[0]).toMatchObject({ startedAt: T0, endedAt: T0 + 5 * MIN, how: 'recovered', codes: { 'CG-NETWORK': 48 } });
    expect(episodes[1]).toMatchObject({ startedAt: later, failures: { before_headers: 24, after_headers: 2, body_read: 3 } });
    expect(new Set(episodes.map((episode) => episode.episodeId)).size).toBe(2);
  });

  it('opens on two independent lost calls within a minute, and on nothing else', () => {
    const opens = (calls: readonly CallSeen[]): boolean => {
      const tracker = new OutageTracker(uuid);
      return calls.flatMap((call) => tracker.call(call)).some((event) => event.kind === 'opened');
    };
    expect(opens([fail(T0), fail(T0 + 5 * S)])).toBe(true);
    expect(opens([fail(T0), fail(T0 + 10, { route: 'clientBootstrap' })])).toBe(true);
    // One request asked twice at the same moment, one failure, two of them far apart.
    expect(opens([fail(T0), fail(T0 + 10)])).toBe(false);
    expect(opens([fail(T0)])).toBe(false);
    expect(opens([fail(T0), fail(T0 + OUTAGE_RULES.openWindowMs + 1)])).toBe(false);
    // The hub answered, whatever it said; a request that never left says nothing of the connection.
    for (const status of [401, 403, 404, 429, 500, 503]) expect(opens([fail(T0, { stage: 'after_headers', status }), fail(T0 + 5 * S, { stage: 'after_headers', status })])).toBe(false);
    expect(opens([fail(T0, { stage: 'body_read' }), fail(T0 + 5 * S, { stage: 'body_read' })])).toBe(false);
    expect(opens([fail(T0, { stage: null }), fail(T0 + 5 * S, { stage: null })])).toBe(false);
  });

  it('two lost calls with the hub answering between them are two mishaps, not an outage', () => {
    const tracker = new OutageTracker(uuid);
    const events = [...tracker.call(fail(T0, { code: 'CG-HUB-TIMEOUT' }))];
    for (let i = 1; i <= 10; i += 1) events.push(...tracker.call(ok(T0 + i * 3 * S)));
    events.push(...tracker.call(fail(T0 + 40 * S, { code: 'CG-HUB-TIMEOUT' })));
    expect(events).toEqual([]);
    expect(tracker.outage).toBeNull();
    // The second one with no answer after it is where an outage may begin.
    expect(tracker.call(fail(T0 + 45 * S)).map((event) => event.kind)).toEqual(['opened']);
    expect(tracker.outage?.startedAt).toBe(T0 + 40 * S);
  });

  it('four seconds without the Wi-Fi are a blink, twenty are an outage; the calls lost with no network are told apart', () => {
    const lasting = (ms: number): EndedOutage => {
      const tracker = new OutageTracker(uuid);
      tracker.call(fail(T0, { offline: true }));
      tracker.call(fail(T0 + S, { offline: true }));
      tracker.call(fail(T0 + 2 * S, { offline: false }));
      tracker.call(ok(T0 + ms));
      return ended(tracker.call(ok(T0 + ms + S)))[0] as EndedOutage;
    };
    expect(isBlink(lasting(4 * S))).toBe(true);
    expect(isBlink(lasting(20 * S))).toBe(false);
    expect(lasting(20 * S)).toMatchObject({ startedAt: T0, endedAt: T0 + 20 * S, offline: 2, failures: { before_headers: 3 } });
  });

  it('ends on two working answers in a row, or on a good health and one', () => {
    const open = (): OutageTracker => {
      const tracker = new OutageTracker(uuid);
      tracker.call(fail(T0));
      tracker.call(fail(T0 + 5 * S));
      return tracker;
    };
    const flapping = open();
    expect(ended(flapping.call(ok(T0 + 10 * S)))).toHaveLength(0);
    flapping.call(fail(T0 + 12 * S));
    expect(ended(flapping.call(ok(T0 + 20 * S)))).toHaveLength(0);
    expect(ended(flapping.call(ok(T0 + 25 * S)))[0]).toMatchObject({ endedAt: T0 + 20 * S, failures: { before_headers: 3 } });

    const healthy = open();
    expect(healthy.probeDue(T0 + 5 * S)).toBe(true);
    healthy.probing(T0 + 5 * S);
    expect(healthy.probeDue(T0 + 30 * S)).toBe(false);
    expect(healthy.probeDue(T0 + 66 * S)).toBe(true);
    expect(healthy.probed([probe('ok'), probe('timeout', 'diag_main')], T0 + 40 * S)).toEqual([]);
    expect(ended(healthy.call(ok(T0 + 41 * S)))[0]).toMatchObject({ endedAt: T0 + 40 * S, probes: [{ id: 'hub_api', tried: 1, answered: 1 }, { id: 'diag_main', tried: 1, answered: 0 }] });

    // A refusal is no working answer, and a good health alone ends nothing.
    const refused = open();
    refused.probed([probe('ok')], T0 + 10 * S);
    expect(refused.call(fail(T0 + 11 * S, { stage: 'after_headers', status: 403 }))).toEqual([]);
    expect(refused.outage).not.toBeNull();
  });

  it('a computer that slept ends the episode where it was last seen; what comes after is another one', () => {
    const tracker = new OutageTracker(uuid);
    tracker.call(fail(T0));
    tracker.call(fail(T0 + 5 * S));
    // Looked at every minute, it lives as long as it lasts.
    for (let i = 1; i <= 10; i += 1) expect(tracker.seen(T0 + i * MIN)).toEqual([]);
    const woke = T0 + 8 * 60 * MIN;
    const [episode] = ended(tracker.call(fail(woke)));
    expect(episode).toMatchObject({ startedAt: T0, endedAt: T0 + 10 * MIN, how: 'gap', failures: { before_headers: 2 } });
    expect(tracker.outage).toBeNull();
    expect(tracker.call(fail(woke + 5 * S)).map((event) => event.kind)).toEqual(['opened']);
  });

  it('an episode goes on in the next life of the event page, and a state that is not ours is let go', () => {
    const first = new OutageTracker(uuid);
    first.call(fail(T0));
    first.call(fail(T0 + 5 * S));
    const second = new OutageTracker(uuid, JSON.parse(JSON.stringify(first.snapshot())));
    second.call(fail(T0 + 40 * S));
    second.call(ok(T0 + 50 * S));
    expect(ended(second.call(ok(T0 + 51 * S)))[0]).toMatchObject({ episodeId: first.outage?.episodeId, startedAt: T0, failures: { before_headers: 3 } });
    for (const stored of [null, 7, { v: 1, recent: [], previews: [], previewEpisodes: [], outage: null }, { v: 2, recent: [], previews: [], previewEpisodes: [], outageEndedAt: null, outage: { episodeId: 4 } }]) expect(new OutageTracker(uuid, stored).outage).toBeNull();
  });
});

describe('previews that break off', () => {
  it('are an episode of their own while the hub answers', () => {
    const tracker = new OutageTracker(uuid);
    tracker.call(ok(T0));
    expect(tracker.previews(seen(T0, 1, 1))).toEqual([]);
    const [event] = tracker.previews(seen(T0 + MIN, 1, 2));
    expect(event).toMatchObject({ kind: 'previews', episode: { startedAt: T0, endedAt: T0 + MIN, ok: 2, cut: 3 } });
    expect(tracker.outage).toBeNull();
  });

  it('need three of them, half of what was seen, and five minutes', () => {
    const fires = (...told: readonly (readonly [number, number, number])[]): boolean => {
      const tracker = new OutageTracker(uuid);
      return told.flatMap(([at, good, cut]) => tracker.previews(seen(T0 + at, good, cut))).length > 0;
    };
    expect(fires([0, 0, 2])).toBe(false);
    expect(fires([0, 0, 3])).toBe(true);
    expect(fires([0, 4, 3])).toBe(false);
    expect(fires([0, 3, 3])).toBe(true);
    expect(fires([0, 0, 2], [OUTAGE_RULES.previewWindowMs, 0, 1])).toBe(false);
  });

  it('are silent during an outage, and at most six a day', () => {
    const tracker = new OutageTracker(uuid);
    tracker.call(fail(T0));
    tracker.call(fail(T0 + 5 * S));
    expect(tracker.previews(seen(T0 + 10 * S, 0, 9))).toEqual([]);
    tracker.call(ok(T0 + 20 * S));
    tracker.call(ok(T0 + 21 * S));
    // The tabs tell of it a minute later: what they counted during the outage, and just after it, does not come back.
    expect(tracker.previews(seen(T0 + 50 * S, 0, 9))).toEqual([]);
    expect(tracker.previews(seen(T0 + 110 * S, 0, 9))).toEqual([]);
    expect(tracker.snapshot().previews).toEqual([]);

    let fired = 0;
    for (let at = T0 + 10 * MIN; at < T0 + 20 * 60 * MIN; at += MIN) fired += tracker.previews(seen(at, 0, 3)).length;
    expect(fired).toBe(OUTAGE_RULES.previewsPerDay);
  });
});
