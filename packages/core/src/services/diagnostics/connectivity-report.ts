// The named connection reports as the hub takes them (`clientConnectivityReport`, schemaVersion 1; wave E2): an outage,
// previews that break off, and the person's own check. Pure: counts, moments, codes and classes in, the report out.
//
// What the settings show under the consent («что уйдёт») is these very fields. Nothing here has an address, a signed
// query, an id of a chat, of a message or of a medium, a text of anybody, or a picture, and the schema refuses a string
// that looks like one before the report is kept.

import { type ConnectivityBrowser, type ConnectivityCheck, type ConnectivityFacts, type ConnectivityField, type ConnectivityPreviews, type ConnectivityProbeId, type ConnectivityReport, type ConnectivityVerdict } from '@cg/contracts/hub';

import { CONNECTION_STATUS, connectionVerdict, outageVerdict, type ConnectionVerdict } from '../../domain/connectivity';
import { type EndedOutage, type EndedPreviews, type ProbeTally } from './outage-tracker';

/** The extension and the browser a report is of. */
export interface ReportClient {
  readonly extensionVersion: string;
  readonly os: 'windows' | 'macos' | 'linux' | 'other';
  readonly browser: ConnectivityBrowser;
}

type Tone = ConnectivityField['tone'];
const field = (key: string, label: string, value: ConnectivityField['value'], kind = 'text', tone: Tone = 'neutral'): ConnectivityField => ({ key, label, value, kind, tone });
const count = (key: string, label: string, value: number, tone: Tone = 'neutral'): ConnectivityField => field(key, label, value, 'int', value > 0 ? tone : 'neutral');
const iso = (at: number): string => new Date(at).toISOString();

const OS_NAMES = { windows: 'Windows', macos: 'macOS', linux: 'Linux', other: 'Другая система' } as const satisfies Record<ReportClient['os'], string>;

const PROBE_NAMES = {
  hub_api: 'Сервер Hub',
  hub_site: 'Сайт Hub',
  diag_main: 'Сервер проверки',
  diag_spare: 'Запасной сервер проверки',
} as const satisfies Record<ConnectivityProbeId, string>;

const VERDICTS = {
  network_ok: 'Hub отвечает',
  hub_error: 'Сервер Hub доступен, но не работает',
  hub_blocked: 'До Hub нет пути, другие адреса отвечают',
  offline: 'Не отвечает ни один адрес',
} as const satisfies Record<ConnectionVerdict, string>;

const POOL_NAMES = { cf_classic: 'обычный Cloudflare', cf_8x: 'Cloudflare 8.x', cf_v6: 'Cloudflare IPv6', other: 'другой', unknown: 'не известен' } as const satisfies Record<ConnectivityBrowser['pool'], string>;

function firefoxCheck({ browser: firefox, os }: ReportClient): ConnectivityCheck {
  return {
    type: 'firefox.runtime',
    v: 1,
    group: 'ecosystem',
    title: 'Firefox и система',
    status: 'info',
    fields: [
      field('version', 'Версия Firefox', firefox.version),
      field('os', 'Система', OS_NAMES[os]),
      field('arch', 'Процессор', firefox.arch),
      field('trr', 'DNS через HTTPS', firefox.isTrr, 'bool'),
    ],
  };
}

/** `failed` — how many did not start; not there when nobody counted them (`PreviewsSeen`). */
function previewCheck({ pool }: ConnectivityBrowser, seen: (Pick<ConnectivityPreviews, 'ok' | 'cut'> & Partial<Pick<ConnectivityPreviews, 'failed'>>) | null): ConnectivityCheck {
  const broken = seen === null ? 0 : seen.cut + (seen.failed ?? 0);
  return {
    type: 'media.preview',
    v: 1,
    group: 'previews',
    title: 'Превью OnlyMonster',
    status: seen === null || broken + seen.ok === 0 ? 'unknown' : broken === 0 ? 'ok' : 'fail',
    fields: [
      field('pool', 'Группа адресов', pool),
      field('pool_name', 'Группа адресов словами', POOL_NAMES[pool]),
      ...(seen === null ? [] : [count('ok', 'Загрузилось целиком', seen.ok, 'good'), count('cut', 'Оборвалось на середине', seen.cut, 'bad')]),
      ...(seen?.failed === undefined ? [] : [count('failed', 'Не началось', seen.failed, 'bad')]),
    ],
  };
}

function probesCheck(probes: readonly ProbeTally[]): ConnectivityCheck {
  const answered = probes.reduce((sum, probe) => sum + probe.answered, 0);
  const tried = probes.reduce((sum, probe) => sum + probe.tried, 0);
  return {
    type: 'net.probes',
    v: 1,
    group: 'network',
    title: 'Пробные запросы без входа',
    status: tried === 0 ? 'skip' : answered === tried ? 'ok' : answered === 0 ? 'fail' : 'warn',
    fields: probes.flatMap((probe) => [
      field(probe.id, PROBE_NAMES[probe.id], `${probe.answered} из ${probe.tried}`, 'text', probe.answered === probe.tried ? 'good' : probe.answered === 0 ? 'bad' : 'warn'),
      field(`${probe.id}.ms`, `${PROBE_NAMES[probe.id]}: дольше всего`, probe.msMax, 'ms'),
    ]),
  };
}

/** `CG-NETWORK 40, CG-HUB-TIMEOUT 3`, the most frequent first. */
const tally = (counts: Readonly<Record<string, number>>): string =>
  Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .map(([name, n]) => `${name} ${n}`)
    .join(', ')
    .slice(0, 480);

function base(client: ReportClient, at: number): Pick<ConnectivityReport, 'schemaVersion' | 'app' | 'snapshots' | 'diffs' | 'truncated'> & { readonly utcOffsetMin: number } {
  return {
    schemaVersion: 1,
    app: { name: 'ChatGoose', version: client.extensionVersion, ui: 'extension', platform: client.os, os: OS_NAMES[client.os], arch: client.browser.arch ?? 'unknown' },
    snapshots: [],
    diffs: [],
    truncated: false,
    utcOffsetMin: -new Date(at).getTimezoneOffset(),
  };
}

export function outageReport(episode: EndedOutage, client: ReportClient): ConnectivityReport {
  const { utcOffsetMin, ...rest } = base(client, episode.startedAt);
  const { failures, offline } = episode;
  const total = failures.before_headers + failures.after_headers + failures.body_read;
  const probed = outageVerdict((id) => episode.probes.find((probe) => probe.id === id)?.answered ?? 0, episode.probes.length);
  // Firefox saw no network at most of the failures: the computer's own Wi-Fi or cable, and no word about the hub.
  const unplugged = offline * 2 > total;
  return {
    ...rest,
    suite: 'ext_outage',
    trigger: 'auto',
    run: { episodeId: episode.episodeId, phase: 'closed', startedAt: iso(episode.startedAt), endedAt: iso(episode.endedAt) },
    clock: { status: episode.how === 'gap' ? 'gap' : 'ok', offsetMs: null, utcOffsetMin },
    verdicts: [
      ...(unplugged ? [{ code: 'computer_offline', status: 'fail', title: 'Компьютер был без сети', detail: `Так говорил сам Firefox при ${offline} из ${total} неудачных запросов.`, checks: ['browser.online'] } satisfies ConnectivityVerdict] : []),
      {
        code: 'hub_unreachable',
        status: 'fail',
        title: 'Расширение потеряло Hub',
        detail: `Запросов без успеха: ${total}. ${episode.how === 'gap' ? 'Конец не виден: компьютер спал или браузер был закрыт.' : 'Потом связь вернулась.'}`,
        checks: ['hub.calls'],
      },
      // «No address answers» of a computer without a network is the same said twice.
      ...(probed === null || (unplugged && probed === 'offline') ? [] : [{ code: probed, status: CONNECTION_STATUS[probed], title: VERDICTS[probed], checks: ['net.probes'] } satisfies ConnectivityVerdict]),
    ],
    checks: [
      {
        type: 'hub.calls',
        v: 1,
        group: 'network',
        title: 'Запросы расширения к Hub',
        status: 'fail',
        fields: [
          count('failed', 'Всего неудачных', total, 'bad'),
          count('before_headers', 'Оборвались до ответа', failures.before_headers, 'bad'),
          count('after_headers', 'Hub ответил ошибкой', failures.after_headers, 'warn'),
          count('body_read', 'Оборвались посреди ответа', failures.body_read, 'bad'),
          field('codes', 'Коды', tally(episode.codes)),
          field('routes', 'Какие запросы', tally(episode.routes)),
        ],
      },
      probesCheck(episode.probes),
      { type: 'browser.online', v: 1, group: 'network', title: 'Firefox о подключении', status: offline === 0 ? 'ok' : 'warn', fields: [count('offline_failures', 'Неудачных, когда компьютер был без сети', offline, 'warn')] },
      firefoxCheck(client),
      previewCheck(client.browser, null),
    ],
    events: [
      { at: iso(episode.startedAt), type: 'outage.start', text: 'Первый запрос без ответа', tone: 'bad' },
      episode.how === 'gap' ? { at: iso(episode.endedAt), type: 'outage.gap', text: 'Последнее, что видно до сна', tone: 'warn' } : { at: iso(episode.endedAt), type: 'outage.end', text: 'Hub снова отвечает', tone: 'good' },
    ],
  };
}

export function previewsReport(episode: EndedPreviews, client: ReportClient): ConnectivityReport {
  const { utcOffsetMin, ...rest } = base(client, episode.startedAt);
  return {
    ...rest,
    suite: 'ext_previews',
    trigger: 'auto',
    run: { episodeId: episode.episodeId, phase: 'closed', startedAt: iso(episode.startedAt), endedAt: iso(episode.endedAt) },
    clock: { status: 'ok', offsetMs: null, utcOffsetMin },
    verdicts: [previewVerdict(episode.cut, episode.cut, episode.cut + episode.ok)],
    checks: [previewCheck(client.browser, { ok: episode.ok, cut: episode.cut }), firefoxCheck(client)],
    events: [],
  };
}

function previewVerdict(cut: number, broken: number, total: number): ConnectivityVerdict {
  return cut > 0
    ? { code: 'preview_cut', status: 'fail', title: 'Превью OnlyMonster обрываются', detail: `Не догрузились ${broken} из ${total}.`, checks: ['media.preview'] }
    : { code: 'preview_failed', status: 'fail', title: 'Превью OnlyMonster не открываются', detail: `Не открылись ${broken} из ${total}.`, checks: ['media.preview'] };
}

export function checkReport(facts: ConnectivityFacts, previews: ConnectivityPreviews | null, client: ReportClient, episodeId: string): ConnectivityReport {
  const { utcOffsetMin, ...rest } = base(client, facts.at);
  const verdict = connectionVerdict(facts.probes);
  const broken = previews === null ? 0 : previews.cut + previews.failed;
  return {
    ...rest,
    suite: 'ext_check',
    trigger: 'button',
    run: { episodeId, phase: 'manual', startedAt: iso(facts.at), endedAt: null },
    clock: { status: 'ok', offsetMs: null, utcOffsetMin },
    verdicts: [
      { code: verdict, status: CONNECTION_STATUS[verdict], title: VERDICTS[verdict], checks: ['net.probes'] },
      ...(previews === null || broken === 0 ? [] : [previewVerdict(previews.cut, broken, broken + previews.ok)]),
    ],
    checks: [
      probesCheck(facts.probes.map((probe) => ({ id: probe.id, tried: 1, answered: probe.outcome === 'ok' || probe.outcome === 'http_error' ? 1 : 0, last: probe.outcome, msMax: probe.ms }))),
      previewCheck(client.browser, previews),
      firefoxCheck(client),
      { type: 'browser.online', v: 1, group: 'network', title: 'Firefox о подключении', status: facts.online ? 'ok' : 'warn', fields: [field('online', 'Подключён к сети', facts.online, 'bool')] },
    ],
    events: [],
  };
}
