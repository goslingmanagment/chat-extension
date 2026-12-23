// What a round of the light probes comes to (wave E2): one reading for the settings' «Проверить связь» and for the
// report that may be sent of it, so the two never disagree. Pure.

import { type ConnectivityProbeResult } from '@cg/contracts/hub';

/**
 * `network_ok` — the hub answers; `hub_error` — its server is reached and does not work; `hub_blocked` — no way to the
 * hub, while other names answer; `offline` — nothing answers.
 */
export const CONNECTION_VERDICTS = ['network_ok', 'hub_error', 'hub_blocked', 'offline'] as const;
export type ConnectionVerdict = (typeof CONNECTION_VERDICTS)[number];

const answered = (probe: Pick<ConnectivityProbeResult, 'outcome'> | undefined): boolean => probe?.outcome === 'ok' || probe?.outcome === 'http_error';

export function connectionVerdict(probes: readonly Pick<ConnectivityProbeResult, 'id' | 'outcome'>[]): ConnectionVerdict {
  const of = (id: ConnectivityProbeResult['id']) => probes.find((probe) => probe.id === id);
  if (of('hub_api')?.outcome === 'ok') return 'network_ok';
  if (answered(of('hub_api')) || answered(of('hub_site'))) return 'hub_error';
  return answered(of('diag_main')) || answered(of('diag_spare')) ? 'hub_blocked' : 'offline';
}

/**
 * The same reading of a whole outage: how many rounds of the probes each name answered. The hub's site is the hub here
 * too: while it answers, the computer is not offline and the way to the hub is there. null — the counts tell nothing apart
 * (both came back together, or no round was asked).
 */
export function outageVerdict(answeredBy: (id: ConnectivityProbeResult['id']) => number, rounds: number): Exclude<ConnectionVerdict, 'network_ok'> | null {
  if (rounds === 0) return null;
  const hub = Math.max(answeredBy('hub_api'), answeredBy('hub_site'));
  const others = Math.max(answeredBy('diag_main'), answeredBy('diag_spare'));
  if (hub === 0 && others === 0) return 'offline';
  if (others > hub) return 'hub_blocked';
  return answeredBy('hub_site') > answeredBy('hub_api') ? 'hub_error' : null;
}

export const CONNECTION_STATUS = { network_ok: 'ok', hub_error: 'warn', hub_blocked: 'fail', offline: 'fail' } as const satisfies Record<ConnectionVerdict, 'ok' | 'warn' | 'fail'>;
