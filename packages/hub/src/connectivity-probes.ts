// The light probes of an outage and of «Проверить связь» (ChatGoose Track 2, wave E2): four small GETs that say which
// names answer from this browser. No token, no cookies, no `x-client-version`, no body: a probe tells the server
// nothing but its own address, and tells us only whether the headers came and how long that took.
//
// Two of the names are not the hub's and the extension has no right to read their answers, so they are asked in
// `no-cors`: an opaque answer means the connection, TLS and the server's headers were there, which is what is asked.
// All four go at once under one deadline (PROBE_BUDGET_MS).

import { type ConnectivityProbeId, type ConnectivityProbeResult } from '@cg/contracts';

import { type FetchLike, type HubClock } from './ports';

export const PROBE_BUDGET_MS = 8000;

export interface ConnectivityProbeTarget {
  readonly id: ConnectivityProbeId;
  readonly url: string;
  /** The extension may read this answer (the manifest's host permission): its HTTP status counts. */
  readonly readable: boolean;
}

export const CONNECTIVITY_PROBES: readonly ConnectivityProbeTarget[] = [
  { id: 'hub_api', url: 'https://gosling-agency.ru/api/v1/health', readable: true },
  { id: 'hub_site', url: 'https://gosling-agency.ru/robots.txt', readable: true },
  { id: 'diag_main', url: 'https://diag.gosling-agency.com/cg-diag/v1/ping', readable: false },
  { id: 'diag_spare', url: 'https://diag.gosling.agency/cg-diag/v1/ping', readable: false },
];

/** Test builds: every probe goes to the stand's own hub, so a check on the stand reaches no address of ours outside. */
export function standProbes(hubOrigin: string): readonly ConnectivityProbeTarget[] {
  return CONNECTIVITY_PROBES.map((probe) => ({ id: probe.id, url: new URL('/api/v1/health', hubOrigin).href, readable: true }));
}

async function probeOne(target: ConnectivityProbeTarget, fetchImpl: FetchLike, clock: HubClock, signal: AbortSignal): Promise<ConnectivityProbeResult> {
  const started = clock.monotonic();
  const spent = (): number => Math.max(0, Math.round(clock.monotonic() - started));
  try {
    const response = await fetchImpl(target.url, {
      method: 'GET',
      mode: target.readable ? 'cors' : 'no-cors',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal,
    });
    const ms = spent();
    // The headers are the answer; the few bytes behind them are let go.
    void response.body?.cancel().catch(() => undefined);
    if (response.type === 'opaque') return { id: target.id, outcome: 'ok', status: null, ms };
    return { id: target.id, outcome: response.ok ? 'ok' : 'http_error', status: response.status, ms };
  } catch {
    return { id: target.id, outcome: signal.aborted ? 'timeout' : 'fetch_error', status: null, ms: spent() };
  }
}

/** One round of the probes; never rejects and never lasts longer than PROBE_BUDGET_MS. */
export async function runConnectivityProbes(targets: readonly ConnectivityProbeTarget[], fetchImpl: FetchLike, clock: HubClock): Promise<readonly ConnectivityProbeResult[]> {
  const deadline = new AbortController();
  const timer = clock.setTimeout(() => deadline.abort(), PROBE_BUDGET_MS);
  try {
    return await Promise.all(targets.map((target) => probeOne(target, fetchImpl, clock, deadline.signal)));
  } finally {
    clock.clearTimeout(timer);
  }
}
