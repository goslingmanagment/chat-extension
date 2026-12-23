// The connection of this browser to the hub, wired (ChatGoose Track 2, wave E2):
//
// - every call of the hub that failed is counted once for the anonymous health report (`CG-HUB-*`, `CG-NETWORK`,
//   `CG-TIMEOUT`), whatever tabs wait for it; a generation is counted by the operations, never by its stream too;
// - with both consents, the watch over outages and breaking previews, its reports and the queue they wait in;
// - «Проверить связь», «Отправить отчёт» and the ticket for ChatGoose Doctor.
//
// A report goes through the hub layer to the agency's own hub alone. The probes ask other names too, with no token, no
// cookies and no word about the person; ChatGoose Doctor's link is handed to the page that opens it and never logged.

import { CONNECTIVITY_CAPABILITY, CONNECTIVITY_NOTICE_VERSION, CONNECTIVITY_REPORT_ORIGIN, hasCapability, isHubCallError, type Bootstrap, type ConnectivityConsent, type ConnectivityFacts, type ConnectivityPreviews, type ConnectivityProbeResult, type HubFacade, type HubRouteKey } from '@cg/contracts/hub';
import { type CgCode } from '@cg/contracts/errors';
import { HOST_PLATFORM, type HostKind } from '@cg/contracts/hosts';
import { PREVIEW_SERVER_ORIGIN } from '@cg/contracts/previews';
import { isNetworkCounter, type TabHealthReport } from '@cg/contracts/telemetry';
import { LOCAL_KEYS, SESSION_KEYS } from '@cg/core/domain';
import { type AiFailure, type ConsentState, type ServiceLog } from '@cg/core/services';
import { ConnectivityConsentStore, ConnectivityWatch, OutageOutbox, type CallSeen, type SendOutcome } from '@cg/core/services/diagnostics';
import { readFirefoxRuntime, readPoolOf, type AlarmsPort, type BrowserApi, type ClientOs, type KeyValueStore } from '@cg/platform';

import { IDS, keyOf } from './ports';

/** One alarm, armed only while an outage lasts or a report waits; it is answered whether tabs are open or not. */
export const CONNECTIVITY_ALARM = 'cg.connectivity';

/** Calls that say nothing of their own about the connection: the status check, and what reports it. */
const SELF_ROUTES: ReadonlySet<HubRouteKey> = new Set<HubRouteKey>(['health', 'ingestObservations', 'clientConnectivityReport', 'clientConnectivityTicket']);
/** The hub will never take these bytes: 400, 409 (the same episode in other words), 413, 422. */
const REFUSED_FOR_GOOD: ReadonlySet<number> = new Set([400, 409, 413, 422]);
const DOCTOR_ORIGINS: ReadonlySet<string> = new Set(['https://diag.gosling-agency.com', 'https://diag.gosling.agency']);

/** One ended call of the hub, as its layer tells it (`onCallEnded`). */
export interface HubCallSeen extends CallSeen {
  readonly pageLabel: string | null;
}

/** What is asked of the hub layer here. */
export type ConnectivityHub = Pick<HubFacade, 'session' | 'bootstrap' | 'connectivityReport' | 'connectivityTicket'> & { cachedBootstrap(): { readonly bootstrap: Bootstrap } | null };

export interface ConnectivityDeps {
  readonly api: BrowserApi;
  readonly local: KeyValueStore;
  readonly session: KeyValueStore;
  readonly alarms: AlarmsPort;
  readonly consent: ConsentState;
  /** null until the settings are read. */
  readonly hub: () => ConnectivityHub | null;
  /** One round of the light probes (the hub layer's). */
  readonly probe: () => Promise<readonly ConnectivityProbeResult[]>;
  readonly testBuild: boolean;
  readonly client: () => { readonly extensionVersion: string; readonly os: ClientOs };
  readonly health: { count(site: HostKind, name: string): void; countCode(site: HostKind, code: CgCode): void };
  /** The sites with a tab open now, the build's own first. */
  readonly openSites: () => readonly HostKind[];
  readonly online: () => boolean;
  readonly log: ServiceLog;
}

/**
 * What the tabs' counters say of the previews; a slow one arrived. Of our own reads only the `preview` rendition counts: a
 * full photo or a thumb is another file, and neither its break nor its success is one of a preview. A picture that
 * failed at once is not counted either way: an address whose time is up fails the same as a refused connection.
 */
export function previewsOf(counters: TabHealthReport['counters']): Pick<ConnectivityPreviews, 'ok' | 'cut'> {
  const sum = (...names: string[]): number => names.reduce((total, name) => total + (counters[name] ?? 0), 0);
  return {
    ok: sum('preview.page.ok', 'preview.page.slow', 'photo.variant.preview.ok', 'preview.own.ok'),
    cut: sum('preview.page.stall', 'preview.page.error_late', 'photo.variant.preview.cut'),
  };
}

/** The hub's link to ChatGoose Doctor as it may be opened: one of our own two pages (a test build's stand names its own); null — anything else. */
export function doctorUrlOf(link: string, testBuild: boolean): string | null {
  const url = URL.canParse(link) ? new URL(link) : null;
  return url !== null && url.protocol === 'https:' && (testBuild || (DOCTOR_ORIGINS.has(url.origin) && url.pathname.startsWith('/d/'))) ? url.href : null;
}

export function createConnectivity(deps: ConnectivityDeps) {
  const now = (): number => Date.now();
  const consents = new ConnectivityConsentStore(keyOf(deps.local, LOCAL_KEYS.connectivityConsent), now);
  let started = false;

  /** Who the reports would be of: signed in to the agency's own hub (a test build's stand is one). */
  const person = (): { readonly hubOrigin: string; readonly userId: number; readonly epoch: number } | null => {
    const signedIn = deps.hub()?.session() ?? null;
    if (signedIn === null || (!deps.testBuild && signedIn.hubOrigin !== CONNECTIVITY_REPORT_ORIGIN)) return null;
    return { hubOrigin: signedIn.hubOrigin, userId: signedIn.userId, epoch: signedIn.epoch };
  };

  const outbox = new OutageOutbox({
    store: keyOf(deps.local, LOCAL_KEYS.connectivityOutbox),
    now,
    owner: () => {
      const who = person();
      return who !== null && deps.consent.granted() && consents.granted(who) ? { ...who, noticeVersion: CONNECTIVITY_NOTICE_VERSION } : null;
    },
    async send(report): Promise<SendOutcome> {
      const instance = deps.hub();
      if (instance === null) return { kind: 'offline' };
      try {
        await instance.connectivityReport(report);
        return { kind: 'sent' };
      } catch (error) {
        const failure = isHubCallError(error) ? error.failure : null;
        deps.log({ level: 'warn', scope: 'bg.hub', msg: 'connection report not taken', fields: { status: failure?.kind === 'http' ? failure.status : null } });
        if (failure?.kind === 'http') return REFUSED_FOR_GOOD.has(failure.status) ? { kind: 'drop' } : { kind: 'later', retryAfterMs: failure.retryAfterMs };
        // Without an answer it waits for the network; a check of our own (the hub does not list the capability) is a «not now» of the hub.
        return failure?.kind === 'transport' ? { kind: 'offline' } : { kind: 'later', retryAfterMs: null };
      }
    },
  });

  let arming: Promise<unknown> = Promise.resolve();
  const watch = new ConnectivityWatch({
    now,
    uuid: () => IDS.uuid(),
    store: keyOf(deps.session, SESSION_KEYS.connectivityWatch),
    outbox,
    probe: deps.probe,
    async browser() {
      const [runtime, reached] = await Promise.all([readFirefoxRuntime(deps.api), readPoolOf(new URL(PREVIEW_SERVER_ORIGIN).hostname, deps.api)]);
      return { version: runtime.version, arch: runtime.arch, pool: reached.pool, isTrr: reached.isTrr };
    },
    client: deps.client,
    online: deps.online,
    nudge: async () => {
      await deps.hub()?.bootstrap({ force: true }).catch(() => undefined);
    },
    // One at a time, and never later than it already is: a call that fails every few seconds must not push the look away.
    arm(delayMs) {
      arming = arming.then(async () => {
        if (delayMs === null) return deps.alarms.clear(CONNECTIVITY_ALARM);
        const due = await deps.alarms.next(CONNECTIVITY_ALARM);
        if (due !== null && due > now() && due <= now() + delayMs) return true;
        return deps.alarms.set(CONNECTIVITY_ALARM, { delayMs });
      });
    },
    log: deps.log,
  });

  /** The window a failure is counted in: one, of the page's own site when its tab is open, else of the first open site. */
  function siteOf(pageLabel: string | null): HostKind | null {
    const open = deps.openSites();
    const platform = pageLabel === null ? undefined : deps.hub()?.cachedBootstrap()?.bootstrap.pages.find((page) => page.pageLabel === pageLabel)?.platform;
    return (platform === undefined ? undefined : open.find((site) => HOST_PLATFORM[site] === platform)) ?? open[0] ?? null;
  }

  async function technicalGone(): Promise<void> {
    await consents.revokeAll().catch(() => undefined);
    await watch.consentChanged();
  }

  function state(): ConnectivityConsent {
    const who = person();
    const granted = consents.granted(who);
    const bootstrap = deps.hub()?.cachedBootstrap()?.bootstrap ?? null;
    // A consent once given is always there to be taken back, whatever the hub serves today.
    return { available: who !== null && (granted || (bootstrap !== null && hasCapability(bootstrap.capabilities, CONNECTIVITY_CAPABILITY))), granted, answered: consents.answered(who), queued: outbox.size };
  }

  return {
    /** Readiness step, after the hub, the consent and the telemetry. */
    async start(): Promise<void> {
      await consents.start();
      await watch.start();
      started = true;
      if (deps.consent.status() === 'denied') await technicalGone();
    },

    /** `onCallEnded` of the hub layer. */
    callEnded(fact: HubCallSeen): void {
      if (fact.route !== null && SELF_ROUTES.has(fact.route)) return;
      watch.call({ route: fact.route, at: fact.at, ok: fact.ok, status: fact.status, stage: fact.stage, code: fact.code });
      // A generation is counted once by its operation (`aiFailed`), after its own retry.
      if (fact.ok || fact.code === null || fact.route === 'aiFeatureStream' || !isNetworkCounter(fact.code)) return;
      const site = siteOf(fact.pageLabel);
      if (site === null) return;
      deps.health.countCode(site, fact.code);
      if (fact.pageLabel === null) deps.health.count(site, 'hub.shared');
    },

    /** The operations' `failed` hook. */
    aiFailed(failure: AiFailure): void {
      deps.health.countCode(failure.host, failure.code);
      // A deadline of ours: the hub layer heard only the abort, so the watch hears of it from here.
      if (failure.deadlineStage !== undefined) watch.call({ route: 'aiFeatureStream', at: failure.at, ok: false, status: null, stage: failure.deadlineStage, code: failure.code });
    },

    /** The counters of a tab's `health.report`. */
    tabCounted({ counters, windowFrom }: Pick<TabHealthReport, 'counters' | 'windowFrom'>): void {
      const seen = previewsOf(counters);
      if (seen.ok + seen.cut > 0) watch.previews({ from: windowFrom, at: now(), ...seen });
    },

    alarm: () => watch.alarm(),

    /** Firefox's own technical consent changed. Before the start the stored answers are not read yet: the start looks at it itself. */
    technicalChanged(granted: boolean): void {
      if (!started) return;
      void (granted ? watch.consentChanged() : technicalGone()).catch(() => undefined);
    },

    sessionChanged(): void {
      void watch.sessionChanged().catch(() => undefined);
    },

    state,

    /** The person's answer; turned on only over the technical consent. Rejects when it could not be kept. */
    async answer(granted: boolean): Promise<ConnectivityConsent> {
      const who = person();
      if (who !== null && (!granted || (await deps.consent.refresh()))) {
        const kept = consents.set({ hubOrigin: who.hubOrigin, userId: who.userId }, granted).finally(() => watch.consentChanged());
        // A «no» holds from this moment: what is on its way is let go before the disk answers, and a quick «yes» after it
        // cannot bring it back.
        await Promise.all([kept, granted ? undefined : watch.consentChanged()]);
      }
      return state();
    },

    check: () => watch.check(),
    send: (facts: ConnectivityFacts, previews: ConnectivityPreviews | null) => watch.sendCheck(facts, previews),

    /** ChatGoose Doctor's page with the person's ticket; null — the hub's link is not one of its pages. */
    async doctor(): Promise<string | null> {
      const instance = deps.hub();
      if (instance === null) return null;
      return doctorUrlOf((await instance.connectivityTicket()).link, deps.testBuild);
    },

    idle: async (): Promise<void> => {
      await watch.idle();
      await arming;
    },
  };
}
