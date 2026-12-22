// «Проверить связь», «Отправить отчёт», ChatGoose Doctor and the two consents of «Диагностика» (wave E2), and the one
// question about the named reports the popup asks. Pure: the background's facts in, the person's words out.

import { type CgCode } from '@cg/contracts/errors';
import { type ConnectivityFacts, type ConnectivityProbeId, type ConnectivityProbeResult } from '@cg/contracts/hub';
import { type ConnectionCheckVM, type ConsentsVM, type Msg } from '@cg/contracts/vm';

import { connectionVerdict, type ConnectionVerdict } from '../../domain/connectivity';
import { button, msg, valueOf, type PagesModel } from './model';

/** The codes of a hub that does not answer: their cards offer «Проверить связь», and a link with one starts the check. */
const CONNECTION_CODES: ReadonlySet<CgCode> = new Set<CgCode>(['CG-HUB-UNAVAILABLE', 'CG-HUB-TIMEOUT', 'CG-HUB-UNKNOWN', 'CG-NETWORK', 'CG-TIMEOUT']);
export const isConnectionCode = (code: CgCode): boolean => CONNECTION_CODES.has(code);

type Result = NonNullable<ConnectionCheckVM['result']>;

const VERDICTS: Readonly<Record<ConnectionVerdict, Pick<Result, 'tone' | 'title' | 'advice'>>> = {
  network_ok: { tone: 'ok', title: msg('settings.diagnostics.connection.ok'), advice: null },
  hub_error: { tone: 'warn', title: msg('settings.diagnostics.connection.hubError'), advice: msg('settings.diagnostics.connection.adviceHubError') },
  hub_blocked: { tone: 'bad', title: msg('settings.diagnostics.connection.hubBlocked'), advice: msg('settings.diagnostics.connection.adviceHubBlocked') },
  offline: { tone: 'bad', title: msg('settings.diagnostics.connection.offline'), advice: msg('settings.diagnostics.connection.adviceOffline') },
};

const reached = (probe: ConnectivityProbeResult | undefined): probe is ConnectivityProbeResult => probe?.outcome === 'ok' || probe?.outcome === 'http_error';

/** The names behind one word: the better answer of the two (the hub's API before its site, the check server before its spare). */
function answerOf(facts: ConnectivityFacts, ids: readonly ConnectivityProbeId[]): ConnectivityProbeResult | undefined {
  const probes = ids.map((id) => facts.probes.find((probe) => probe.id === id));
  return probes.find((probe) => probe?.outcome === 'ok') ?? probes.find(reached);
}

function hubLine(facts: ConnectivityFacts): Msg {
  const api = facts.probes.find((probe) => probe.id === 'hub_api');
  if (api?.outcome === 'ok') return msg('settings.diagnostics.connection.lineHub', { ms: api.ms });
  const answer = reached(api) ? api : answerOf(facts, ['hub_site']);
  if (answer === undefined) return msg('settings.diagnostics.connection.lineHubNone');
  return answer.outcome === 'http_error' ? msg('settings.diagnostics.connection.lineHubError', { status: answer.status ?? 0 }) : msg('settings.diagnostics.connection.lineHub', { ms: answer.ms });
}

export function connectionResult(facts: ConnectivityFacts): Result {
  const other = answerOf(facts, ['diag_main', 'diag_spare']);
  return {
    ...VERDICTS[connectionVerdict(facts.probes)],
    lines: [hubLine(facts), other === undefined ? msg('settings.diagnostics.connection.lineOtherNone') : msg('settings.diagnostics.connection.lineOther', { ms: other.ms })],
  };
}

/** The named reports may be sent now: this hub takes them, and both consents are given. */
export const reportsOn = (model: Pick<PagesModel, 'consent' | 'connectivity'>): boolean => model.consent === true && model.connectivity?.available === true && model.connectivity.granted;

export function connectionCheckVm(model: PagesModel): ConnectionCheckVM {
  const { running, facts, sending, sent } = model.connectionCheck;
  // The previews are half of that report: it goes once they are counted.
  const sendable = !running && facts !== null && model.previewCheck?.running !== true && reportsOn(model);
  return {
    check: button('settings.diagnostics.connection.check', { type: 'CheckConnection' }),
    running,
    result: running || facts === null ? null : connectionResult(facts),
    send: sendable
      ? { button: button('settings.diagnostics.connection.send', { type: 'SendConnectionCheck' }), busy: sending, sent: sent === null ? null : msg(`settings.diagnostics.connection.${sent}`) }
      : null,
    doctor: button('settings.diagnostics.doctor.open', { type: 'OpenDoctor' }),
  };
}

/** What a report holds, by an example: the fields of `connectivity-report.ts`, one for one. */
export function reportExample(model: Pick<PagesModel, 'env' | 'session'>): readonly Msg[] {
  return [
    msg('settings.diagnostics.reports.ex.who', { login: valueOf(model.session)?.login ?? '' }),
    msg('settings.diagnostics.reports.ex.when'),
    msg('settings.diagnostics.reports.ex.calls'),
    msg('settings.diagnostics.reports.ex.probes'),
    msg('settings.diagnostics.reports.ex.computer', { version: model.env.version }),
    msg('settings.diagnostics.reports.ex.previews'),
    msg('settings.diagnostics.reports.ex.address'),
    msg('settings.diagnostics.reports.ex.never'),
  ];
}

/** Asked once, of a person who gave the technical consent and has not answered this version of the notice. */
export const asksReports = (model: Pick<PagesModel, 'consent' | 'connectivity' | 'session'>): boolean =>
  valueOf(model.session) !== null && model.consent === true && model.connectivity?.available === true && !model.connectivity.answered;

export function consentsVm(model: PagesModel): ConsentsVM {
  const named = model.connectivity;
  return {
    technical: model.consent === null ? null : { on: model.consent, reason: null },
    connectivity:
      named === null || !named.available || valueOf(model.session) === null
        ? null
        : { on: reportsOn(model), reason: model.consent === true ? null : msg('settings.diagnostics.reports.needTechnical'), ask: asksReports(model), queued: named.queued, example: reportExample(model) },
  };
}
