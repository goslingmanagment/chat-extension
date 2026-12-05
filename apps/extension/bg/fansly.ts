// First Fansly background module (P9a). The core captures and persists passive
// observations even when this chunk has never loaded; a handshake restores this
// module after the first optional grant, whose late webRequest listener cannot
// wake Firefox.
//
// R20 P9b: Fansly's API (packages/fansly-api; architecture.md §8.3, §8.4) —
// the client of FS-NET-1 and the pacer, one of each per realm, over the core's
// session owner (`kit.networkSession`: the templates and the 429 facts it
// recorded, those of the page and of a neighbour too) and storage.session (the
// pacer's state survives the event page). The pacer's stored state is read as
// the module starts; a call waits for it. The services that ask Fansly (P9c–P9e,
// P10*, P11*) take `api` from here. A test build adds the e2e's probe
// (bg/fansly/api-probe.ts), which a release chunk does not carry.
//
// R20 P13b: the module plugs Fansly's own tab registry (`fansly.*`,
// contracts tab-messages-fansly.ts; architecture.md §1.6, §3.3, §12) into the
// core's RPC through the kit — its schemas are this chunk's, never the core's —
// and answers the vault's checkpoints (`fansly.vault.{resume,checkpoint,clear}`,
// core services/hosts/fansly/vault-checkpoints.ts) over storage.local: a
// checkpoint outlives a reload of the tab and the event page's sleep; one tab
// at a time holds an album's upload (its tab session, while registered). Since
// 2026-11-03 it also reads, lays out and renames the vault's album for the
// upload of a set (`fansly.vault.{album,arrange,rename}`, fansly-api vault.ts),
// for the tab's own creator only. The other
// families answer CG-RUNTIME-UNREACHABLE until their PRs (P10*, P12b*).
// Forgotten checkpoints go with the module's first start and «Очистить
// локальные данные».
//
// R20 P10b1: «Новые» — the pass Б17 and its queue (core services/hosts/fansly/
// newcomers.ts) answer `fansly.followers.{scan,read,pause,resume,prioritize,
// history,close}` over FS-NET-1's purpose `newcomers`, and tell the rows that
// change to the tabs whose window holds the pass (`fansly.followers.changed`).
// P10b2: `fansly.followers.exclude` — the person's exclusions in storage.local.
//
// R20 P11b: «Заметки» (`fansly.notes.*`, bg/fansly/notes.ts) — the fan's native notes over Fansly's own note calls
// through this realm's client and pacer, admitted by the page's switch `notes`; their view lives in `settings.ext`
// and every Fansly tab hears when it changes (`fansly.notes.viewChanged`).
//
// R20 P14b1: the settings page reaches this registry too (the core routes a
// page's `fansly.*` request here while Fansly is on): Fansly's part of
// `settings.ext` through the core's one owner of the key (`fansly.settings.*`),
// and «Аккаунты» — the captured sessions with their legacy ↔ canonical
// reconciliation, the tabs no account is known for and «к вкладке» without the
// `tabs` right (`fansly.accounts.*`, core services/hosts/fansly/accounts.ts).
//
// R20 P9c: «Fansly через вкладку» (bg/fansly/relay.ts; architecture.md §8.5):
// the API's requests leave through the transport of packages/fansly-api — the
// event page's own `fetch`, or with the person's switch on the relay frame of
// the model's tab, raised for a batch of work and 60 s after; never the direct
// route instead. The frame's own requests (`fansly.relay.*`) and its going
// (`relayGone`) come here through Fansly's registry.
//
// R20 P9d: the greeting's HTTP send with the hub's custody (core
// services/hosts/fansly/send.ts; architecture.md §8.6): its journal is
// restored as the module starts (a restart's ends and the custody reports
// they owe), the tab's socket facts of our own messages prove its receipts
// (the echo), a new bootstrap sends the reports still owed. A test build's
// probe (bg/fansly/send-probe.ts) drives it for the e2e of P9d.
//
// R20 P10c: the card of «Новые» clicks it — `fansly.followers.{proof,draft,
// send,sent}` (core services/hosts/fansly/greeting.ts): the pass's proof for
// «Сгенерировать», the card's draft, the send with its three admissions and
// the history read again before the custody, and the person's own send of
// the card's text (`registerNativeSend`). The tuple «now» of the final check
// is the pass's row and the draft's revision; every history the pass walks
// confirms the receipts it shows.
//
// 2026-10-29: «Hi» inside a greeting reminder's toast proves its one fan alone
// (`fansly.greet.solo`, the creator's page granted with «Новые» on): the
// fan's row in a pass of its own, which the card's requests above take.
//
// R20 P14c: Fansly switched off or its rights taken back while tabs still run
// our copies (FS-PERM-5; `kit.siteActive`): nothing new begins — an AI start, a
// pass of «Новые», a greeting, a read of Fansly's — and the send and the vault
// stop by their own rules (core send.ts: refused before the request; core
// vault-checkpoints.ts: no file handed over after the one in flight). What
// finishes started work still goes: the tab's echoes, the vault's
// confirmations, the relay frame's requests in flight, reads of what is kept.
//
// 1.65.0: «Онлайн» (`fansly.online.seen`, bg/fansly/online.ts): who of the creator's followers Fansly saw active within
// 15 minutes — one `followersnew?lastSeenAfter=` over FS-NET-1's purpose `online`, at most once a minute per creator,
// never queued and nothing during a cooldown — reported to the hub as their presence for the window's list.
//
// The fan's warning marks (`fansly.marks.read`, bg/fansly/fan-marks.ts): the hub's `clientFanMarks` for the chat header
// — the agency's «💩 Бомж» lists and FANSLY BLOCKLIST's posts — once per opened chat, each page's and fan's answer kept
// ten minutes, a read in flight joined.
//
// 2026-11-12, temporary chat pins (`fansly.pins.{read,change}`, core services/hosts/fansly/pins.ts): the person's own, in
// storage.local by creator, never to the hub; a pin or an unpin is told to every Fansly tab (`fansly.pins.changed`), and
// «Закрепы чатов» switched on the settings page too (`fansly.pins.switched`).
//
// «Фан удалил» (`fansly.deleted.read`, bg/fansly/deleted.ts): the hub's `clientDeletedMessages` for the chat header, the
// open fan's deleted messages with the text the hub kept, when the chat opens and after the page heard a deletion in it.
//
// R20 P7i: the module brings Fansly's slice of the feature manifest
// (docs/project-unite/architecture.md §1.4). The core's graph never has a file
// of Fansly's, so it admits a generation of a Fansly chat and an insert token
// of a Fansly tab by the slice of this running module (`features`). Cut here
// the way the site's other roots cut it (apps/extension/src/composition/
// features/fansly.ts): the common part and Fansly's own file, never
// ChatSpace's.
import { FBUDDY_ORIGIN } from '@cg/contracts/fan-badges';
import { FEATURES_COMMON } from '@cg/contracts/features/common';
import { FanslyGreetingClaimOpSchema } from '@cg/contracts/send-fansly';
import { VAULT_TAB_ROUTES, type VaultTabRoute } from '@cg/contracts/vault-fansly';
import { FANSLY_FEATURES } from '@cg/contracts/features/fansly';
import type { AbortSignalLike } from '@cg/contracts/hub';
import {
  FANSLY_TAB_TYPE_PREFIX,
  fanslyEventTargets,
  isFanslyTabEventType,
  isFanslyTabRequestType,
  mayRequestFansly,
  parseFanslyTabPayload,
  type FanslyTabRequestPayload,
  type FanslyTabResponsePayload,
} from '@cg/contracts/tab-messages-fansly';
import { createFanslyOperations } from '@cg/core/services/hosts/fansly/operations';
import { featureSlice } from '@cg/core/domain/features';
import { type LinkSource } from '@cg/core/domain/telemetry';
import { createFanslyAccounts, type FanslyAccounts } from '@cg/core/services/hosts/fansly/accounts';
import { createFanslyNewcomers, type FanslyNewcomers, type FanslyNewcomersApi } from '@cg/core/services/hosts/fansly/newcomers';
import { createFanslyGreetReminder, type FanslyGreetReminder } from '@cg/core/services/hosts/fansly/greet-remind';
import { flagUsable } from '@cg/core/domain/ops';
import { createFanslySend, type FanslySend, type FanslySendDeps, type FanslySendLive } from '@cg/core/services/hosts/fansly/send';
import { createFanslyGreeting, type FanslyGreeting } from '@cg/core/services/hosts/fansly/greeting';
import { freshForSend, verdictMark } from '@cg/core/domain/hosts/fansly/verdict';
import { createVaultCheckpoints } from '@cg/core/services/hosts/fansly/vault-checkpoints';
import { FanslyPinsStorageError, createFanslyPins } from '@cg/core/services/hosts/fansly/pins';
import { FanslyFiltersStorageError, createFanslyFiltersMemory } from '@cg/core/services/hosts/fansly/filters';
import { arrangeVaultAlbum, createFanslyApi, createFanslyClient, readVaultAlbum, renameVaultMember, traceFanslyTransport, FanslyApiError, type FanslyApi, type FanslyNetworkSession } from '@cg/fansly-api';
import { copiedBundles, createSpendersLookup } from '@cg/fansly-api/spenders';

import type { BackgroundHostHandle, BackgroundHostModule, BackgroundKit, HostAnswer, HostSiteRegistry, SettingsExtAnswer, SiteTabRegistration } from '../src/composition/background/host-module';
import { fanslyStandClient, standFanslyClient, standFbuddyBase, startFanslyApiProbe } from './fansly/api-probe';
import { fanslyObserver } from './fansly/counters';
import { createDeletedMessagesReader } from './fansly/deleted';
import { createFanMarksReader } from './fansly/fan-marks';
import { createNotesService } from './fansly/notes';
import { createFanBadges } from './fansly/badges';
import { createFbuddyTiers, releaseFbuddy } from './fansly/fbuddy';
import { createOnlineSeen } from './fansly/online';
import { createOutreachService } from './fansly/outreach';
import { readOpenChatPpv } from './fansly/ppv';
import { readPreviewState } from './fansly/read-state';
import { readRegistration } from './fansly/registration';
import { createRelayService } from './fansly/relay';
import { fanslySendProbe } from './fansly/send-probe';

const ok = (payload: unknown): HostAnswer => ({ ok: true, payload });
const unreachable = (detail: string): HostAnswer => ({ ok: false, error: { code: 'CG-RUNTIME-UNREACHABLE', detail } });
/** A read or a write of `settings.ext`: its state, or the owner's code (CG-STORAGE-READ, -WRITE, -VERSION). */
const settingsAnswer = (answer: SettingsExtAnswer): HostAnswer => (answer.ok ? ok(answer.state) : { ok: false, error: answer.error });

/**
 * What begins new work or asks Fansly, answered `CG-FAN-OFF` in the payload while Fansly is off or its rights are taken
 * back (FS-PERM-5); `fansly.ops.start`, whose answer has no such payload, is refused by the RPC itself with `CG-SITE-OFF`.
 */

const BEGINS: ReadonlySet<string> = new Set(['fansly.followers.scan', 'fansly.followers.resume', 'fansly.followers.send', 'fansly.greet.solo', 'fansly.registration.read', 'fansly.spenders.names', 'fansly.spenders.resolve', 'fansly.spenders.copied', 'fansly.spenders.outreach', 'fansly.ppv.read', 'fansly.preview.readState', 'fansly.online.seen', 'fansly.fans.badges', 'fansly.marks.read', 'fansly.otherPages.read', 'fansly.deleted.read']);

/** What the settings page asks of Fansly's module (R20 P14b1): its part of `settings.ext` and its accounts. */
async function pageRequest(kit: BackgroundKit, accounts: FanslyAccounts | null, type: string, payload: unknown): Promise<HostAnswer> {
  switch (type) {
    case 'fansly.settings.read':
      return kit.settingsExt === undefined ? unreachable('no settings.ext port') : settingsAnswer(await kit.settingsExt.state());
    case 'fansly.settings.write':
      return kit.settingsExt === undefined ? unreachable('no settings.ext port') : settingsAnswer(await kit.settingsExt.patch((payload as FanslyTabRequestPayload<'fansly.settings.write'>).patch));
    case 'fansly.accounts.read':
      return accounts === null ? unreachable('no session or tabs port') : ok(await accounts.read());
    case 'fansly.accounts.focus':
      return accounts === null ? unreachable('no session or tabs port') : ok({ focused: await accounts.focus((payload as FanslyTabRequestPayload<'fansly.accounts.focus'>).hostAccountId) });
    default:
      return unreachable(`${type}: not a page's`);
  }
}

/** sha256 of a text's UTF-8 bytes, lower-case hex: the manual group's `textFingerprint` (HF-3). */
async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The greeting send over the kit: the custody through the core's facade, the request through Fansly's API. */
function greetingSend(kit: BackgroundKit, api: FanslyApi, live: FanslySendLive, wrap: (deps: FanslySendDeps) => FanslySendDeps): FanslySend {
  // The kit's hub is read at each use.
  return createFanslySend(
    wrap({
      local: kit.storage.local,
      hub: {
        // Checked by Fansly's own strict body (a manual group the registry does not name), never sent otherwise.
        claim: (op) => kit.hub.call('clientFanClaim', () => kit.hub.facade.claim(op, FanslyGreetingClaimOpSchema)),
        claimStatus: (pageLabel, fanRef) => kit.hub.call('clientFanClaimStatus', () => kit.hub.facade.claimStatus(pageLabel, fanRef)),
        resolve: (failure, context) => kit.hub.resolve(failure, context),
        hubOrigin: () => kit.hub.session()?.hubOrigin ?? null,
        pageLabel: (pageId) => kit.hub.bootstrap()?.pages.find((page) => page.pageId === pageId)?.pageLabel ?? null,
        limits: () => kit.hub.bootstrap()?.limits ?? null,
      },
      // FS-NET-1's greeting: one `POST /message`, the body the old extension sends (fansly-client.ts:737).
      prepare: ({ account, groupId, text }) =>
        api.client.prepare({ purpose: 'greeting', route: 'message.send', account, body: { type: 1, content: text, groupId, attachments: [], likes: [], scheduledFor: 0, inReplyTo: null } }),
      // The tuple now is the pass's and the draft's (P10c, the greeting service); without them no attempt passes its checks.
      live,
      sha256,
      instanceId: () => kit.install.instanceId(),
      clock: kit.clock,
      ids: kit.ids,
      log: kit.log.service,
      countUncertain: () => kit.telemetry.countCode('CG-SEND-UNCERTAIN'),
      // FS-PERM-5: switched off or its rights taken back — no new attempt; one not yet requested is refused.
      active: () => kit.siteActive?.() !== false,
      // Chat Memory week 1: who sent the greeting — the person's own text, or Hi's (changed or not).
      onReceipted: ({ pageId, fanRef, groupId, platformMessageId, admission }) =>
        kit.attributions.sent({
          pageId,
          fanRef,
          platformMessageId,
          priced: false,
          withMedia: false,
          conversationRef: groupId,
          composedWith: admission.kind === 'own' ? 'hand' : 'hi',
          ...(admission.kind === 'own' ? {} : { edited: admission.kind === 'ai-edited' }),
        }),
    }),
  );
}

/** Fansly's slice of the feature manifest, as its tab and the extension pages hold it. */
const FANSLY_SLICE = featureSlice(FEATURES_COMMON, FANSLY_FEATURES);

/** Fansly's registry for the core's RPC: its rules and schemas, and what this module answers so far. */
export function fanslyRegistry(handle: HostSiteRegistry['handle'], relayGone?: HostSiteRegistry['relayGone']): HostSiteRegistry {
  return {
    prefix: FANSLY_TAB_TYPE_PREFIX,
    isRequestType: isFanslyTabRequestType,
    mayRequest: (type, sender, page, host) => isFanslyTabRequestType(type) && mayRequestFansly(type, sender, page, host),
    parse: parseFanslyTabPayload,
    eventTargets: (type) => (isFanslyTabEventType(type) ? fanslyEventTargets(type) : null),
    handle,
    ...(relayGone === undefined ? {} : { relayGone }),
  };
}

async function startFansly(kit: BackgroundKit): Promise<BackgroundHostHandle> {
  /** Fansly on and its rights granted now (FS-PERM-5); a kit without the switch — on. */
  const active = (): boolean => kit.siteActive?.() !== false;
  const session = kit.networkSession;
  await session?.ready.catch(() => undefined);
  let settingsReady = false;
  let disposed = false;
  let retry: ReturnType<BackgroundKit['clock']['setTimer']> | null = null;
  let reading: Promise<void> | null = null;
  const refreshSettings = (): Promise<void> => (reading ??= (async () => {
    try { settingsReady = (await kit.settingsExt?.state())?.ok === true; }
    catch { settingsReady = false; }
    if (!disposed && !settingsReady && kit.settingsExt !== undefined && retry === null) {
      retry = kit.clock.setTimer(1000, () => { retry = null; void refreshSettings(); });
    }
  })().finally(() => { reading = null; }));
  // «Fansly через вкладку», read at each route: off without the site's settings owner (its default); unknown until read
  // (a route asks the settings once more first, and refuses if they still cannot be read).
  const viaTab = (): boolean | null => (kit.settingsExt === undefined ? false : settingsReady ? kit.settingsExt.current().hosts['fansly-web'].viaTab : null);
  const relay = createRelayService(kit, viaTab, { settled: refreshSettings });
  // 2026-11-12: our requests, the 429s and whose, a chatter's action refused with CG-FAN-RATE-LIMIT — Fansly's health window.
  const observe = fanslyObserver((name) => kit.telemetry.count(name));
  // Fansly's API over the core's session owner; none without it (a kit without P9a's session asks Fansly nothing).
  const api: FanslyApi | null = session === undefined ? null : createFanslyApi({ session, storage: kit.storage.session, transport: relay.hub, now: () => kit.clock.now(), observe, warn: (reason) => kit.log.service({ level: 'warn', scope: 'fansly.pacer', msg: 'request pacing state unavailable; cooling all creators', fields: { reason } }) });
  await api?.pacer.ready;
  const unprobe = __CG_TEST_HOSTS__ && session !== undefined && api !== null ? startFanslyApiProbe(kit, session, api, relay.hub) : () => undefined;
  const spenders = api === null ? null : createSpendersLookup(__CG_TEST_HOSTS__ && session !== undefined ? fanslyStandClient(kit, session, api) : api.client, () => kit.clock.now(), kit.storage.local);
  const sendProbe = __CG_TEST_HOSTS__ && session !== undefined && api !== null ? fanslySendProbe(kit, session, api, relay.hub) : null;
  // The send's «now» is the card's (P10c): the greeting service is made just below, over this very send.
  let greeting: FanslyGreeting | null = null;
  const greetings = api === null ? null : greetingSend(kit, api, (start) => greeting?.live(start) ?? null, (deps) => (sendProbe === null ? deps : sendProbe.wrap(deps)));
  const offSendRequests = session?.onOwnRequest((fact) => { void greetings?.observeRequest(fact); });
  const unprobeSend = sendProbe !== null && greetings !== null ? sendProbe.start(greetings) : () => undefined;
  // R20 P11b: the view of «Заметки» is one for every tab (FS-NOTE-2): a change, from any panel, goes to all of them.
  let notesView = kit.settingsExt?.current().hosts['fansly-web'].notesView ?? null;
  // 2026-10-29: so is the mark of the list of chats, chosen on the settings page.
  let inboxMark = kit.settingsExt?.current().hosts['fansly-web'].inboxMark ?? null;
  // 2026-11-12: and «Закрепы чатов».
  let pinsOn = kit.settingsExt?.current().hosts['fansly-web'].pins ?? null;
  // 2026-11-13: and «Фильтры над чатами».
  let filterStrip = kit.settingsExt?.current().hosts['fansly-web'].filterStrip ?? null;
  const offSettings = kit.settingsExt?.onChange(() => {
    void refreshSettings();
    const view = kit.settingsExt?.current().hosts['fansly-web'].notesView ?? null;
    if (view !== null && view !== notesView) kit.site?.emit('fansly.notes.viewChanged', { view });
    notesView = view;
    const mark = kit.settingsExt?.current().hosts['fansly-web'].inboxMark ?? null;
    if (mark !== null && mark !== inboxMark) kit.site?.emit('fansly.inbox.markChanged', { mark });
    inboxMark = mark;
    const on = kit.settingsExt?.current().hosts['fansly-web'].pins ?? null;
    if (on !== null && on !== pinsOn) kit.site?.emit('fansly.pins.switched', { on });
    pinsOn = on;
    const strip = kit.settingsExt?.current().hosts['fansly-web'].filterStrip ?? null;
    if (strip !== null && strip !== filterStrip) kit.site?.emit('fansly.filters.stripChanged', { strip });
    filterStrip = strip;
  });
  await refreshSettings();
  // The client of a feature's call: the realm's own; a test build's, on the stand's loopback API.
  const clientNow = async () => (__CG_TEST_HOSTS__ ? (session === undefined || api === null ? null : await standFanslyClient(kit, session, api)) : (api?.client ?? null));
  const outreach = createOutreachService(kit, clientNow);
  // «Онлайн»'s gems: FBuddy's tiers in this browser's FBuddy sign-in, once the person allowed its address (a test build
  // reads the stand's copy).
  const fbuddy = createFbuddyTiers({
    granted: () => kit.hostGranted?.(FBUDDY_ORIGIN) ?? Promise.resolve(false),
    base: __CG_TEST_HOSTS__ ? () => standFbuddyBase(kit) : releaseFbuddy.base,
    now: () => kit.clock.now(),
    fetch: releaseFbuddy.fetch,
    warn: (msg, fields) => kit.log.service({ level: 'warn', scope: 'fansly.fbuddy', msg, fields }),
  });
  const online = createOnlineSeen(kit, FANSLY_SLICE, clientNow);
  const badges = createFanBadges(kit, clientNow, fbuddy);
  // «Заметки»' read of the open fan's account feeds the badges' memory: the chat header's «не виден» needs no read of its own.
  const notes = createNotesService(kit, clientNow, (creator, fanRef, response) => badges.observe(creator, fanRef, response));
  const marks = createFanMarksReader(kit, FANSLY_SLICE, (creator, fanRef) => badges.accountRead(creator, fanRef));
  const deleted = createDeletedMessagesReader(kit, FANSLY_SLICE);
  // The person's pins: whoever is signed in now owns them; nobody — nothing read or written.
  const pins = createFanslyPins({ local: kit.storage.local, now: () => kit.clock.now(), owner: () => kit.install.owner(), log: kit.log.service });
  // «Четыре группы»'s memory over the list of chats: the person's own, the same owner rule.
  const filterMemory = createFanslyFiltersMemory({ local: kit.storage.local, now: () => kit.clock.now(), owner: () => kit.install.owner(), log: kit.log.service });
  // An album's upload is held by the tab session that wrote its row last, while that session is registered (one tab at a time).
  const vault = createVaultCheckpoints({ local: kit.storage.local, now: () => kit.clock.now(), log: kit.log.service, alive: (session) => kit.router.tabs().includes(session), active });
  const accounts = kit.networkSession === undefined || kit.siteTabs === undefined ? null : createFanslyAccounts({ sessions: kit.networkSession, tabs: kit.siteTabs });
  const operations = createFanslyOperations((view) => kit.site?.emit('fansly.ops.done', { view }));
  const journal = kit.site === undefined ? null : kit.log.passJournal ?? null;
  const newcomers = kit.site === undefined ? null : startNewcomers(kit, session, api, journal, greetings);
  greeting = newcomers === null || greetings === null ? null : startGreeting(kit, newcomers, greetings);
  const reminder = newcomers === null || api === null ? null : startGreetReminder(kit, newcomers);
  void reminder?.restore();
  const handle: HostSiteRegistry['handle'] = async (type, payload, sender) => {
    // The registry's rules let a page send only the settings page's types (contracts tab-messages-fansly.ts).
    if (sender.kind === 'page') return pageRequest(kit, accounts, type, payload);
    const tab = sender.tabSessionId;
    const relayed = relay.handle(type, payload, sender);
    if (relayed !== null) return relayed;
    if (!active()) {
      if (type === 'fansly.ops.start') return { ok: false, error: { code: 'CG-SITE-OFF' } };
      if (BEGINS.has(type)) return ok({ ok: false, error: { code: 'CG-FAN-OFF' } });
    }
    if (type === 'fansly.spenders.names' || type === 'fansly.spenders.resolve' || type === 'fansly.spenders.copied' || type === 'fansly.spenders.outreach') {
      if (spenders === null) return ok({ ok: false, error: { code: 'CG-FAN-SESSION' } });
      const account = (payload as { hostAccountId: string }).hostAccountId;
      const owns = (): boolean => {
        const template = session?.forTab(sender.tabId) ?? null;
        return template !== null && (template.legacyId === account || template.canonicalId === account);
      };
      // The tab's session names another id than its creator until `/account/me` ties them (AU-032).
      if (!owns()) await (await clientNow())?.identify(account);
      if (!owns()) return ok({ ok: false, error: { code: 'CG-FAN-SESSION' } });
      // «Рассылка»: the row's «Отправить», one request of the click (bg/fansly/outreach.ts).
      if (type === 'fansly.spenders.outreach') return ok(await outreach(payload as FanslyTabRequestPayload<'fansly.spenders.outreach'>, tab));
      try {
        // «Рассылка»: which of the page's «Copied Media» are bundles (Fansly's reload files them there), once by the person's open or «Обновить».
        if (type === 'fansly.spenders.copied') {
          const request = payload as FanslyTabRequestPayload<'fansly.spenders.copied'>;
          const client = await clientNow();
          if (client === null) return ok({ ok: false, error: { code: 'CG-FAN-SESSION' } });
          return ok({ ok: true, bundleIds: await copiedBundles(client, request.hostAccountId, request.ids) });
        }
        if (type === 'fansly.spenders.names') {
          const request = payload as FanslyTabRequestPayload<'fansly.spenders.names'>;
          return ok({ ok: true, names: await spenders.names(request.hostAccountId, request.fanRefs) });
        }
        const request = payload as FanslyTabRequestPayload<'fansly.spenders.resolve'>;
        return ok({ ok: true, groupId: await spenders.resolve(request.hostAccountId, request) });
      } catch (error) {
        return ok({ ok: false, error: error instanceof FanslyApiError ? error.toWire() : { code: 'CG-FAN-REQUEST' } });
      }
    }
    // 2026-11-04 (the vault audit, item 6): the upload of a set starts only when this tab's own traffic goes through its
    // creator's page proxy (core container-proxy.ts `tabRoute`). Only the tab's own creator: another account moves no container.
    if (type === 'fansly.vault.route') {
      const account = (payload as FanslyTabRequestPayload<'fansly.vault.route'>).hostAccountId;
      if (__CG_TEST_HOSTS__) {
        // The stand's tabs are in no container and its world has no proxy: an e2e names the answer it needs (the key is
        // packages/testing/e2e/support/constants.ts `STAND_VAULT_ROUTE_KEY`; a release build has none of this).
        const stand = await kit.storage.local.get(['dev.fansly.vaultRoute']);
        const named = stand.ok ? stand.value['dev.fansly.vaultRoute'] : undefined;
        if (VAULT_TAB_ROUTES.some((route) => route === named)) return ok({ route: named as VaultTabRoute });
      }
      const owns = (): boolean => {
        const template = session?.forTab(sender.tabId) ?? null;
        return template !== null && (template.legacyId === account || template.canonicalId === account);
      };
      if (!owns()) await (await clientNow())?.identify(account);
      if (kit.containerProxy === undefined) return ok({ route: 'no-grant' });
      // A creator the tab's session does not prove: what is missing anyway, and no container moves.
      return ok({ route: await kit.containerProxy.tabRoute(sender.tabId, owns() ? account : null) });
    }
    // 2026-11-03, the upload of a set into the vault (host-fansly isolated/vault/bulk.ts): the album's rows, the set laid
    // out in its order, a member renamed to its file — only for the tab's own creator, over the client like every call.
    if (type === 'fansly.vault.album' || type === 'fansly.vault.arrange' || type === 'fansly.vault.rename') {
      const account = (payload as { hostAccountId: string }).hostAccountId;
      const owns = (): boolean => {
        const template = session?.forTab(sender.tabId) ?? null;
        return template !== null && (template.legacyId === account || template.canonicalId === account);
      };
      if (!owns()) await (await clientNow())?.identify(account);
      const client = owns() ? await clientNow() : null;
      if (client === null) return ok({ ok: false, error: { code: 'CG-FAN-SESSION' } });
      try {
        if (type === 'fansly.vault.album') {
          const request = payload as FanslyTabRequestPayload<'fansly.vault.album'>;
          return ok({ ok: true, rows: await readVaultAlbum(client, account, request.albumId) });
        }
        if (type === 'fansly.vault.arrange') {
          const request = payload as FanslyTabRequestPayload<'fansly.vault.arrange'>;
          await arrangeVaultAlbum(client, account, request.albumId, request.mediaIds);
          return ok({ ok: true });
        }
        const request = payload as FanslyTabRequestPayload<'fansly.vault.rename'>;
        return ok({ ok: true, name: await renameVaultMember(client, account, request.albumId, request.mediaId, request.name) });
      } catch (error) {
        return ok({ ok: false, error: error instanceof FanslyApiError ? error.toWire() : { code: 'CG-FAN-REQUEST' } });
      }
    }
    switch (type) {
      case 'fansly.ops.start': {
        const start = payload as FanslyTabRequestPayload<'fansly.ops.start'>;
        const page = await kit.hub.page(start.target.binding.pageId, { kind: 'tab', tabSessionId: tab });
        if (!page.ok) return { ok: false, error: { code: page.code } };
        const outcome = await kit.ops.start(tab, start);
        return outcome.kind === 'admission' ? ok(outcome.admission) : { ok: false, error: { code: outcome.code } };
      }
      case 'fansly.ops.read':
        return ok({ view: kit.ops.siteView((payload as FanslyTabRequestPayload<'fansly.ops.read'>).opId, 'fansly-web') });
      case 'fansly.ops.list':
        return ok(kit.ops.siteList(tab, 'fansly-web', (payload as FanslyTabRequestPayload<'fansly.ops.list'>).chatKey));
      case 'fansly.ops.cancel': {
        const { opId } = payload as FanslyTabRequestPayload<'fansly.ops.cancel'>;
        return ok({ state: kit.ops.siteView(opId, 'fansly-web') === null ? null : kit.ops.cancel(opId) });
      }
      case 'fansly.ppv.read':
        return ok(await readOpenChatPpv(kit, await clientNow(), payload as FanslyTabRequestPayload<'fansly.ppv.read'>, sender, viaTab() === true));
      case 'fansly.preview.readState':
        return ok(await readPreviewState(kit, await clientNow(), payload as FanslyTabRequestPayload<'fansly.preview.readState'>, sender));
      case 'fansly.online.seen':
        return ok(await online.seen(payload as FanslyTabRequestPayload<'fansly.online.seen'>, sender));
      case 'fansly.fans.badges':
        return ok(await badges.badges(payload as FanslyTabRequestPayload<'fansly.fans.badges'>, sender));
      case 'fansly.marks.read':
        return ok(await marks.read(payload as FanslyTabRequestPayload<'fansly.marks.read'>, sender));
      case 'fansly.otherPages.read':
        return ok(await marks.otherPages(payload as FanslyTabRequestPayload<'fansly.otherPages.read'>, sender));
      case 'fansly.proxy.needed':
        return ok({ needed: (await kit.containerProxy?.needed()) ?? false });
      case 'fansly.deleted.read':
        return ok(await deleted.read(payload as FanslyTabRequestPayload<'fansly.deleted.read'>, sender));
      case 'fansly.registration.read':
        return ok(await readRegistration(kit, await clientNow(), payload as FanslyTabRequestPayload<'fansly.registration.read'>, sender));
      case 'fansly.notes.read':
        return ok(await notes.read(payload as FanslyTabRequestPayload<'fansly.notes.read'>, sender));
      case 'fansly.notes.create':
        return ok(await notes.create(payload as FanslyTabRequestPayload<'fansly.notes.create'>, sender));
      case 'fansly.notes.edit':
        return ok(await notes.edit(payload as FanslyTabRequestPayload<'fansly.notes.edit'>, sender));
      case 'fansly.notes.delete':
        return ok(await notes.remove(payload as FanslyTabRequestPayload<'fansly.notes.delete'>, sender));
      case 'fansly.notes.name':
        return ok(await notes.name(payload as FanslyTabRequestPayload<'fansly.notes.name'>, sender));
      case 'fansly.notes.view':
        return kit.settingsExt === undefined ? unreachable('no settings.ext port') : ok({ view: (await kit.settingsExt.state()).state.ext.hosts['fansly-web'].notesView });
      case 'fansly.notes.setView': {
        const { view } = payload as FanslyTabRequestPayload<'fansly.notes.setView'>;
        if (kit.settingsExt === undefined) return unreachable('no settings.ext port');
        const answer = await kit.settingsExt.patch({ hosts: { 'fansly-web': { notesView: view } } });
        return ok({ view: answer.state.ext.hosts['fansly-web'].notesView });
      }
      case 'fansly.inbox.mark':
        return kit.settingsExt === undefined ? unreachable('no settings.ext port') : ok({ mark: (await kit.settingsExt.state()).state.ext.hosts['fansly-web'].inboxMark });
      case 'fansly.pins.read':
      case 'fansly.pins.change': {
        const request = payload as FanslyTabRequestPayload<'fansly.pins.read'> | FanslyTabRequestPayload<'fansly.pins.change'>;
        const creator = request.hostAccountId;
        // Only a tab of the creator changes its pins (a tab that has not said its account yet is not refused).
        if (type === 'fansly.pins.change' && !tabOnCreator(kit, tab, creator)) return { ok: false, error: { code: 'CG-CONTEXT-CHANGED' } };
        try {
          const change = type === 'fansly.pins.change' ? (request as FanslyTabRequestPayload<'fansly.pins.change'>) : null;
          // The switch first: nothing is awaited after the queue's step, so no answer lands after a newer change's event.
          const on = change !== null || kit.settingsExt === undefined ? true : (await kit.settingsExt.state()).state.ext.hosts['fansly-web'].pins;
          const answer = change === null ? await pins.read(creator) : await pins.change(creator, change.op === 'pin' ? { op: 'pin', pin: change.pin } : change.op === 'unpin' ? { op: 'unpin', groupId: change.groupId } : { op: 'touch', groupId: change.groupId, at: change.at });
          if (answer.changed) kit.site?.emit('fansly.pins.changed', { hostAccountId: creator, pins: [...answer.pins] });
          return change === null ? ok({ on, pins: answer.pins }) : ok({ pins: answer.pins });
        } catch (error) {
          return { ok: false, error: { code: error instanceof FanslyPinsStorageError ? error.code : 'CG-STORAGE-READ' } };
        }
      }
      case 'fansly.filters.read':
      case 'fansly.filters.remember': {
        if (kit.settingsExt === undefined) return unreachable('no settings.ext port');
        try {
          if (type === 'fansly.filters.read') {
            const { hostAccountId } = payload as FanslyTabRequestPayload<'fansly.filters.read'>;
            const strip = (await kit.settingsExt.state()).state.ext.hosts['fansly-web'].filterStrip;
            return ok({ strip, memo: await filterMemory.read(hostAccountId) });
          }
          const change = payload as FanslyTabRequestPayload<'fansly.filters.remember'>;
          return ok({ memo: await filterMemory.remember(change.hostAccountId, change.group, change.key) });
        } catch (error) {
          return { ok: false, error: { code: error instanceof FanslyFiltersStorageError ? error.code : 'CG-STORAGE-READ' } };
        }
      }
      case 'fansly.sound.batch': {
        const batch = payload as FanslyTabRequestPayload<'fansly.sound.batch'>;
        // Our own messages of the batch may be the echoes of greeting receipts (§8.6).
        greetings?.echo(batch.events.flatMap((event) => (event.kind === 'message' ? [event] : [])));
        // 2026-10-25: a follow starts the greeting reminder's minutes (3, 10 and 15 since 2026-10-29); a fan's message ends them.
        reminder?.heard(batch);
        await kit.sound?.batch(tab, batch);
        return ok({ recorded: kit.sound !== undefined });
      }
      case 'fansly.vault.resume':
        return ok(await vault.resume(payload as FanslyTabRequestPayload<'fansly.vault.resume'>, tab));
      case 'fansly.vault.checkpoint':
        return ok(await vault.checkpoint((payload as FanslyTabRequestPayload<'fansly.vault.checkpoint'>).checkpoint, tab));
      case 'fansly.vault.clear':
        return ok(await vault.clear(payload as FanslyTabRequestPayload<'fansly.vault.clear'>, tab));
      // R20 P8c: a deep start's depth above 3000 — the `windows` of the key alone.
      case 'fansly.settings.windows': {
        if (kit.settingsExt === undefined) return unreachable('no settings.ext port');
        const answer = await kit.settingsExt.state();
        return answer.ok ? ok(answer.state.ext.windows) : { ok: false, error: answer.error };
      }
      // 2026-10-25: «Hi» of a greeting reminder's toast pressed in a tab of another model.
      case 'fansly.greet.handover':
        return ok(await handoverGreet(kit, reminder, payload as FanslyTabRequestPayload<'fansly.greet.handover'>, tab));
      // 2026-10-31: «Назад в model-two-fansly» of the card that Hi brought into this tab.
      case 'fansly.greet.back':
        return ok(await backFromGreet(kit, (payload as FanslyTabRequestPayload<'fansly.greet.back'>).from));
      // 2026-10-29: «Hi» inside a greeting reminder's toast — its one fan proved alone, no window.
      case 'fansly.greet.solo':
        return newcomers === null ? unreachable('no newcomers') : ok(await greetSolo(kit, newcomers, reminder, payload as FanslyTabRequestPayload<'fansly.greet.solo'>, tab));
      default:
        // «Новые» (R20 P10b1, P10b2): the pass, its queue and the exclusions; P10c: the card's greeting.
        if (newcomers?.handles(type) === true) return ok(await newcomers.answer(type, payload, tab));
        if (greeting?.handles(type) === true) return ok(await greeting.answer(type, payload, tab));
        return { ok: false, error: { code: 'CG-RUNTIME-UNREACHABLE', detail: `${type}: not served yet` } };
    }
  };
  const unplug = kit.site?.plug(fanslyRegistry(handle, (sender) => relay.gone(sender))) ?? (() => undefined);
  // Runs once a background: whatever was left for more than 14 days goes.
  void vault.sweep().catch(() => 0);
  return {
    features: FANSLY_SLICE,
    operations,
    sound: (accountId) => {
      if (!settingsReady || kit.settingsExt === undefined) return null;
      const tones = kit.settingsExt.current().hosts['fansly-web'].sound;
      // Presence can switch before the passive session. Only the session owner's
      // proven canonical mapping may supply an alias; a tab alone proves nothing.
      const aliases = kit.networkSession?.aliases(accountId) ?? [];
      return { tones: { message: tones.messagesTone, subscriber: tones.subscribersTone }, aliases };
    },
    onTabMessage: () => Promise.resolve({ ok: false, error: { code: 'CG-RUNTIME-UNREACHABLE' } }),
    async onEvent(event) {
      if (event.kind === 'clear-finished') {
        await spenders?.clear();
        await Promise.all([vault.sweep(), greetings?.clearFinished()]);
      }
      if (event.kind === 'session' && event.ownerChanged) {
        await spenders?.clear();
        online.clear();
        badges.clear();
        marks.clear();
        deleted.clear();
      }
      // The custody reports still owed go once the bootstrap names their pages again.
      if (event.kind === 'bootstrap' || event.kind === 'session') greetings?.pump();
    },
    facts: () => ({}),
    dispose: async () => {
      disposed = true;
      if (retry !== null) kit.clock.clearTimer(retry);
      offSettings?.();
      offSendRequests?.();
      unplug();
      unprobe();
      greeting?.dispose();
      reminder?.dispose();
      newcomers?.dispose();
      unprobeSend();
      greetings?.dispose();
      await spenders?.flush();
      await api?.pacer.flush();
    },
  };
}

/**
 * Stops listening for `abort` once the listener's sleep or call is over (hub wire.ts `onAbort`): the pass's switches
 * (core ports.ts `AbortSwitch`) live as long as the pass. A signal without `removeEventListener` keeps it until it fires.
 */
function offAbort(signal: AbortSignalLike, listener: () => void): void {
  if ('removeEventListener' in signal && typeof signal.removeEventListener === 'function') {
    (signal.removeEventListener as (type: 'abort', listener: () => void) => void).call(signal, 'abort', listener);
  }
}

/**
 * «Новые» (R20 P10b1; core services/hosts/fansly/newcomers.ts): the pass over FS-NET-1's purpose `newcomers` — the
 * creator's own session and pacer, never another's — and its changes to the tabs whose window holds it. A test build
 * asks the stand's API the e2e names (`dev.fanslyApi.origin`, api-probe.ts) and nothing without it; a release build,
 * Fansly's.
 */
function startNewcomers(kit: BackgroundKit, session: FanslyNetworkSession | undefined, api: FanslyApi | null, journal: NonNullable<BackgroundKit['log']['passJournal']> | null, send: FanslySend | null): FanslyNewcomers {
  const client = api === null || session === undefined ? null : __CG_TEST_HOSTS__ ? fanslyStandClient(kit, session, api) : api.client;
  const port: FanslyNewcomersApi = {
    async call(call, signal, trace) {
      let asking = client;
      // No session owner: nothing can be asked; a test build without the stand's API asks nothing either.
      if (asking === null) throw new FanslyApiError(api === null || session === undefined ? 'session' : 'not-admitted', { sent: false });
      if (trace !== undefined && api !== null && session !== undefined) {
        // Observe the selected transport while keeping the stand's origin check at each call.
        const transport = traceFanslyTransport(api.client.transport, (event, fields) => trace(event, { ...fields, route: call.route }));
        asking = __CG_TEST_HOSTS__
          ? fanslyStandClient(kit, session, api, transport)
          : createFanslyClient({ session, pacer: api.pacer, now: () => kit.clock.now(), transport, observe: fanslyObserver((name) => kit.telemetry.count(name)) });
      }
      const abort = new AbortController();
      const cut = (): void => abort.abort();
      if (signal.aborted) abort.abort();
      else signal.addEventListener('abort', cut);
      try {
        const answer = await asking.call({
          // The check right before a send is the greeting's: refused at once during a cooldown, never waited out.
          purpose: call.click === true ? 'greeting' : 'newcomers',
          route: call.route,
          account: call.account,
          ...(call.path === undefined ? {} : { path: call.path }),
          ...(call.query === undefined ? {} : { query: call.query }),
          ...(call.body === undefined ? {} : { body: call.body }),
          signal: abort.signal,
        });
        return answer.response;
      } finally {
        offAbort(signal, cut);
      }
    },
    coolingUntil(account) {
      const template = session?.forAccount(account) ?? null;
      return template === null || api === null ? 0 : api.pacer.coolingUntil({ legacyId: template.legacyId, canonicalId: template.canonicalId });
    },
  };
  return createFanslyNewcomers({
    api: port,
    now: () => kit.clock.now(),
    uuid: () => kit.ids.uuid(),
    monotonicNow: () => performance.now(),
    ...(journal === null ? {} : { journal }),
    sleep: (ms, signal) =>
      new Promise<void>((resolve) => {
        if (signal.aborted) return resolve();
        const wake = (): void => {
          kit.clock.clearTimer(timer);
          resolve();
        };
        // A sleep that ran out lets go of the signal: the pass's life and a work's stop outlive thousands of them.
        const timer = kit.clock.setTimer(Math.max(0, ms), () => {
          offAbort(signal, wake);
          resolve();
        });
        signal.addEventListener('abort', wake);
      }),
    emit: (tab, change) => kit.site?.emit('fansly.followers.changed', change, { tabSessionId: tab }),
    alive: (tab) => kit.router.tabs().includes(tab),
    tabOn(tab, creator) {
      const registration = kit.siteTabs?.registered().find((entry) => entry.tabSessionId === tab);
      // A tab that has not said its account yet is not refused; one on another account is (its aliases count).
      if (registration === undefined || registration.accounts.length === 0 || registration.accounts.includes(creator)) return true;
      const aliases = kit.networkSession?.aliases(creator) ?? [];
      return registration.accounts.some((account) => aliases.includes(account));
    },
    local: kit.storage.local,
    log: kit.log.service,
    // A receipt the echo never confirmed is confirmed by a history that shows its id (§8.6).
    onHistory: (groupId, ids, complete) => send?.history(groupId, ids, complete),
    // 2026-11-04: the check a closed window left running — it goes on, then how it ended — as that tab's toast, while
    // Fansly is on and the creator's page has «Новые» on.
    told(tab, summary) {
      const bootstrap = kit.hub.bootstrap();
      if (kit.siteActive?.() === false || bootstrap === null) return;
      const ids = creatorIds(kit, summary.creator);
      const page = bootstrap.pages.find((entry) => entry.platform === 'fansly' && entry.platformAccountId !== null && ids.includes(entry.platformAccountId));
      if (page === undefined || !flagUsable(bootstrap, page.pageId, 'newcomers')) return;
      const { state, total, checked, todo, failed, partial, listed } = summary;
      const kind = state === 'running' ? 'info' : state === 'done' && failed === 0 && !partial ? 'success' : 'warning';
      kit.router.events.emit(tab, 'toast', { toast: { toastId: kit.ids.uuid(), kind, scope: 'newcomers.pass', fanLabel: null, newcomers: { state, total, checked, todo, failed, partial, listed } } });
    },
  });
}

/**
 * 2026-10-25, the greeting reminder (core services/hosts/fansly/greet-remind.ts): a new follower nobody greeted ten
 * minutes after the follow is a toast with «Hi» in a tab of the creator — the one the person looks at, else the last
 * that reported —, only while Fansly is on and the creator's page has «Новые» on (the window's own switch).
 */
function startGreetReminder(kit: BackgroundKit, newcomers: FanslyNewcomers): FanslyGreetReminder {
  const idsOf = (creator: string): readonly string[] => [creator, ...(kit.networkSession?.aliases(creator) ?? [])];
  return createFanslyGreetReminder({
    check: (creator, follows) => newcomers.remind(creator, follows),
    target(creator) {
      const bootstrap = kit.hub.bootstrap();
      if (kit.siteActive?.() === false || bootstrap === null) return null;
      const ids = idsOf(creator);
      const page = bootstrap.pages.find((entry) => entry.platform === 'fansly' && entry.platformAccountId !== null && ids.includes(entry.platformAccountId));
      if (page === undefined || !flagUsable(bootstrap, page.pageId, 'newcomers')) return null;
      const registered = kit.siteTabs?.registered() ?? [];
      const best = creatorTab(registered, ids);
      if (best === null) return null;
      // 2026-10-25: every other tab on screen too — a chatter on another model's tab sees it there.
      const elsewhere = registered
        .filter((tab) => tab.visible === true && tab.tabSessionId !== best.tabSessionId && tab.accounts.length > 0)
        .map((tab) => ({ tabSessionId: tab.tabSessionId, foreign: !tab.accounts.some((account) => ids.includes(account)) }));
      return { tabSessionId: best.tabSessionId, pageId: page.pageId, page: page.title || page.pageLabel, pageLabel: page.pageLabel, elsewhere };
    },
    sameAccount: (creator, accountId) => idsOf(creator).includes(accountId),
    toast: (tab, toast) => kit.router.events.emit(tab, 'toast', { toast }),
    session: kit.storage.sessionKeys,
    clock: kit.clock,
    uuid: () => kit.ids.uuid(),
    log: kit.log.service,
  });
}

/**
 * «Hi» of a greeting reminder's toast pressed in a tab of another model (2026-10-25): the click's own `navigate` token is
 * spent first — nothing is handed over that no click of that tab stands behind —, then a tab of the fan's model comes to
 * the front and gets the click (`greet.start`): it greets there as the toast's Hi does in its own tab. 2026-10-31 (a chatter:
 * «иногда hi в уведомлении переключает на вторую вкладку … я теряюсь»): with the page's label and the tab the click came
 * from, so the card it brings says where the person is now and leads back.
 */
async function handoverGreet(kit: BackgroundKit, reminder: FanslyGreetReminder | null, request: FanslyTabRequestPayload<'fansly.greet.handover'>, tab: string): Promise<{ readonly delivered: boolean }> {
  if (kit.siteActive?.() === false || kit.siteTabs === undefined) return { delivered: false };
  const bootstrap = kit.hub.bootstrap();
  const registered = kit.siteTabs.registered();
  // The page of the tab the click came from: the creator its last report named.
  const creator = registered.find((entry) => entry.tabSessionId === tab)?.accounts[0];
  const origin = creator === undefined ? undefined : bootstrap?.pages.find((entry) => entry.platform === 'fansly' && entry.platformAccountId !== null && creatorIds(kit, entry.platformAccountId).includes(creator));
  const from = origin === undefined ? {} : { from: { tabSessionId: tab, pageId: origin.pageId, pageLabel: origin.pageLabel } };
  const page = bootstrap?.pages.find((entry) => entry.pageId === request.pageId && entry.platform === 'fansly') ?? null;
  if (page === null) {
    // 2026-12-05 (an audit of one model's OnlyFans): a reminder about an OnlyFans page's fan stood here while the person
    // worked in Fansly; its «Hi» brings the page's ChatSpace tab forward and greets there (the core's handover).
    const other = bootstrap?.pages.some((entry) => entry.pageId === request.pageId) === true;
    if (!other || kit.greetElsewhere === undefined) return { delivered: false };
    if (!kit.tokens.redeem({ tabSessionId: tab, kind: 'navigate', surface: 'newcomers', actionToken: request.cause.actionToken })) return { delivered: false };
    const delivered = await kit.greetElsewhere({ pageId: request.pageId, fanRef: request.fanRef, ...from });
    kit.log.service({ level: 'info', scope: 'bg.fansly.greet', msg: 'greeting handed over to another site', fields: { pageId: request.pageId, from: origin?.pageId ?? null, delivered } });
    return { delivered };
  }
  if (page.platformAccountId === null) return { delivered: false };
  if (!kit.tokens.redeem({ tabSessionId: tab, kind: 'navigate', surface: 'newcomers', actionToken: request.cause.actionToken })) return { delivered: false };
  const ids = creatorIds(kit, page.platformAccountId);
  const best = creatorTab(registered, ids);
  if (best === null || best.tabSessionId === tab || !(await kit.siteTabs.focus(best.tabId))) return { delivered: false };
  // The fan as the reminder the person pressed showed them: the card that Hi brings is the same card.
  const shown = reminder?.shown(ids, request.fanRef) ?? null;
  const fan = shown === null ? {} : { fan: shown };
  kit.router.events.emit(best.tabSessionId, 'greet.start', { pageId: page.pageId, fanRef: request.fanRef, pageLabel: page.pageLabel, ...from, ...fan });
  kit.log.service({ level: 'info', scope: 'bg.fansly.greet', msg: 'greeting handed over to the model tab', fields: { pageId: page.pageId, from: origin?.pageId ?? null } });
  return { delivered: true };
}

/**
 * «Назад в model-two-fansly» of the card a handed-over «Hi» brought into a tab (2026-10-31): the tab the click came from to the front
 * again — that document, else a tab of its page (the person reloaded it) —, by the person's click; nothing is sent to it.
 */
async function backFromGreet(kit: BackgroundKit, from: FanslyTabRequestPayload<'fansly.greet.back'>['from']): Promise<{ readonly focused: boolean }> {
  if (kit.siteTabs === undefined) return { focused: false };
  const registered = kit.siteTabs.registered();
  const same = registered.find((entry) => entry.tabSessionId === from.tabSessionId);
  if (same !== undefined && (await kit.siteTabs.focus(same.tabId))) return { focused: true };
  const page = kit.hub.bootstrap()?.pages.find((entry) => entry.pageId === from.pageId && entry.platform === 'fansly') ?? null;
  const best = page === null || page.platformAccountId === null ? null : creatorTab(registered, creatorIds(kit, page.platformAccountId));
  return { focused: best !== null && (await kit.siteTabs.focus(best.tabId)) };
}

/** A creator's ids: the one the hub binds and the aliases its sessions proved. */
const creatorIds = (kit: BackgroundKit, creator: string): readonly string[] => [creator, ...(kit.networkSession?.aliases(creator) ?? [])];

/**
 * «Hi» inside a greeting reminder (2026-10-29; core services/hosts/fansly/newcomers.ts `solo`): the toast's one fan proved
 * alone — only for the creator's hub page granted to this tab (the card's greeting's page) with its «Новые» on (the
 * reminder's own switch). The follow's moment is the reminder's.
 */
async function greetSolo(kit: BackgroundKit, newcomers: FanslyNewcomers, reminder: FanslyGreetReminder | null, request: FanslyTabRequestPayload<'fansly.greet.solo'>, tab: string): Promise<FanslyTabResponsePayload<'fansly.greet.solo'>> {
  const bootstrap = kit.hub.bootstrap();
  if (bootstrap === null) return { ok: false, error: { code: 'CG-HUB-UNAVAILABLE' } };
  const ids = [request.hostAccountId, ...(kit.networkSession?.aliases(request.hostAccountId) ?? [])];
  const page = bootstrap.pages.find((entry) => entry.platform === 'fansly' && entry.platformAccountId !== null && ids.includes(entry.platformAccountId));
  if (page === undefined) return { ok: false, error: { code: 'CG-BINDING-NOT-GRANTED' } };
  if (!flagUsable(bootstrap, page.pageId, 'newcomers')) return { ok: false, error: { code: 'CG-FEATURE-DISABLED' } };
  const granted = await kit.hub.page(page.pageId, { kind: 'tab', tabSessionId: tab });
  if (!granted.ok) return { ok: false, error: { code: granted.code } };
  return newcomers.solo(request, tab, reminder?.followedAt(request.hostAccountId, request.fanRef) ?? null);
}

/** The creator's tab the person looks at, else the one they were on last; null — no tab of the creator. */
function creatorTab(registered: readonly SiteTabRegistration[], ids: readonly string[]): SiteTabRegistration | null {
  const rank = (tab: SiteTabRegistration): number => (tab.visible === true ? 2 : 0) + (tab.focused === true ? 1 : 0);
  const tabs = registered.filter((tab) => tab.accounts.some((account) => ids.includes(account)));
  return [...tabs].sort((a, b) => rank(b) - rank(a) || (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0] ?? null;
}

/** The tab is registered and on this creator's account (its aliases count); one that has not said its account yet is not refused. */
function tabOnCreator(kit: BackgroundKit, tab: string, creator: string): boolean {
  if (!kit.router.tabs().includes(tab)) return false;
  const registration = kit.siteTabs?.registered().find((entry) => entry.tabSessionId === tab);
  if (registration === undefined || registration.accounts.length === 0 || registration.accounts.includes(creator)) return true;
  const aliases = kit.networkSession?.aliases(creator) ?? [];
  return registration.accounts.some((account) => aliases.includes(account));
}

/**
 * The greeting of a «Новые» card (R20 P10c; core services/hosts/fansly/greeting.ts): over the pass and the send. The
 * creator's page is the bootstrap's Fansly page whose binding is the creator (or an alias of it), granted to the tab;
 * an unchanged AI text is checked against its operation in this background and its own verdict (FS-TAIL-8).
 */
function startGreeting(kit: BackgroundKit, newcomers: FanslyNewcomers, send: FanslySend): FanslyGreeting {
  return createFanslyGreeting({
    tokens: kit.tokens,
    newcomers,
    send,
    local: kit.storage.local,
    session: () => kit.hub.session(),
    async page(creator, tab) {
      const bootstrap = kit.hub.bootstrap();
      if (bootstrap === null) return { ok: false, code: 'CG-HUB-UNAVAILABLE' };
      const ids = [creator, ...(kit.networkSession?.aliases(creator) ?? [])];
      const page = bootstrap.pages.find((entry) => entry.platform === 'fansly' && entry.platformAccountId !== null && ids.includes(entry.platformAccountId));
      if (page === undefined) return { ok: false, code: 'CG-BINDING-NOT-GRANTED' };
      const granted = await kit.hub.page(page.pageId, { kind: 'tab', tabSessionId: tab });
      return granted.ok ? { ok: true, page: { pageId: granted.page.pageId, pageLabel: granted.page.pageLabel, flagRevision: bootstrap.configRevision } } : { ok: false, code: granted.code };
    },
    generation(opId) {
      const view = kit.ops.view(opId);
      if (view === null) return null;
      const result = view.result;
      const parts = result?.kind === 'variants' ? result.variants[0] : undefined;
      return {
        generationRef: view.generationRef ?? null,
        fanRef: view.target.fanRef,
        conversationRef: view.target.conversationRef,
        text: parts?.length === 1 ? (parts[0] ?? null) : null,
        // Its own evidence as the current one too: the background has no newer window of the pass to add (§3.5).
        fresh: freshForSend(view, view.freshnessProof?.fingerprint ?? null),
        mark: verdictMark(view, view.freshnessProof?.fingerprint ?? null)?.reason ?? null,
      };
    },
    tabOn: (tab, creator) => tabOnCreator(kit, tab, creator),
    now: () => kit.clock.now(),
    log: kit.log.service,
    // Hi's `sent` of a card, as the dock's and ChatSpace's preview's: our send by its attempt, the person's own send after
    // «Открыть и вставить» as the composer's. Linked by the operation while it lasts, then by what the draft kept of it.
    accepted: ({ opId, generationRef, pageLabel, platformMessageId, edited, attemptId }) => {
      const origin: LinkSource = kit.ops.view(opId) ?? { generationRef, feature: 'hi', surface: 'newcomers', target: { binding: { pageLabel } } };
      kit.telemetry.report('sent', origin, opId, { part: 0, variant: 0 }, attemptId === undefined ? { via: 'composer', platformMessageId, edited } : { via: 'preview', platformMessageId, attemptId, edited });
    },
  });
}

/** One module per realm (an event page's start, or a new address in one): its start is idempotent. */
export function fanslyModule(): BackgroundHostModule {
  let started: Promise<BackgroundHostHandle> | null = null;
  return { host: 'fansly-web', start: (kit) => (started ??= startFansly(kit)) };
}

export default fanslyModule();
