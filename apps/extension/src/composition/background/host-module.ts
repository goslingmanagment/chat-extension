// The contract between the background core and a site's background chunk
// (docs/project-unite/architecture.md §3.3): what a chunk `bg/<site>.js`
// exports (`BackgroundHostModule` as its default export), the ports of the
// core it is started with (`BackgroundKit`) and what the core asks of the
// running module (`BackgroundHostHandle`). Types only: a chunk imports this
// file for its types and nothing else of the core composition
// (.dependency-cruiser.cjs `background-chunk-boundaries`); the core builds
// the kit (composition/background.ts) and loads the chunks (./host-modules.ts).
//
// One owner of each thing. The hub layer, the settings, telemetry, the logs,
// the action tokens, the operations and the journal of human sends are the
// core's: a chunk reaches them only through the kit and never makes a second
// owner of any. What a chunk owns is its site's own services and their
// storage keys (bg/chatspace: the X8 custody with its journal and fuse, the
// greeting leases of «Новые»).
//
// The core has already checked a message it hands a module: the sender (a
// registered tab of the site, or one of our pages), the session, the type
// for that sender and the payload by the frozen schema; the answer is checked
// by its schema again on the way out (packages/platform rpc-background).

import type { ContainerProxy } from '@cg/core/services/container-proxy';
import type { SettingsExtOwner } from '@cg/core/services';
import type { SoundBatch } from '@cg/contracts/sound';
import type { GreetCoordinator } from '@cg/core/services/greet/coordinator';
import type { SoundStreamPolicy } from '@cg/core/services/sound';
import type { NetworkSession } from '@cg/core/services/network-session';
import type { PassJournal } from '@cg/core/services/logs';
import type { HostKind } from '@cg/contracts/hosts';
import type { CgCode, CgErrorWire } from '@cg/contracts/errors';
import type { FeatureSlice } from '@cg/contracts/features/types';
import type { Bootstrap, HubFacade, HubRouteKey, NoteAttributionAction, NoteAttributionKind, ResolveHubError, SendAttributionComposedWith } from '@cg/contracts/hub';
import type { PartRef } from '@cg/contracts/ids';
import type { ChatKey } from '@cg/contracts/ids';
import type { StartOutcome, SiteOperations } from '@cg/core/services';
import type { OpView, SiteStartOp, SiteOpView, OpState } from '@cg/contracts/ops';
import type { FreshnessCheckpoint, SendFuseState, SendJournalEntry } from '@cg/contracts/send';
import type { SettingsExtPatch, SettingsExtState } from '@cg/contracts/settings-ext';
import type { TabPayloadCheck, TabRequestPayload, TabRequestType } from '@cg/contracts/tab-messages';
import type { ExtensionPage, TabSender } from '@cg/contracts/tab-protocol';
import type { AcceptanceEvent } from '@cg/contracts/telemetry';
import type { OpEnvTag, OpsEnvironment } from '@cg/core/domain/ops';
import type { LinkSource, PartPosition, SentProof } from '@cg/core/domain/telemetry';
import type { ActionTokens, Clock, IdSource, KeyValuePort, KeyValueStore, LogSink, NativeSendOutcome, ServiceLog, TabEventSink } from '@cg/core/services';

/** Who asked: a registered tab (its session) or one of our pages. Structurally the platform RPC's sender. */
export type KitSender = { readonly kind: 'tab'; readonly tabSessionId: string } | { readonly kind: 'page' };

/** A granted page of the current bootstrap, or why not (the core's own check of a sender's page). */
export type KitPageLookup =
  | { readonly ok: true; readonly page: { readonly pageId: number; readonly pageLabel: string; readonly platform: string } }
  | { readonly ok: false; readonly code: CgCode };

/** What a module answers a request with: the RPC's result shape. */
export type HostAnswer = { readonly ok: true; readonly payload: unknown } | { readonly ok: false; readonly error: CgErrorWire };

export type HostRequestType = Exclude<TabRequestType, 'tab.register'>;

/** A request of the tab protocol the core checked and routed to the module of its site. */
export type VerifiedTabMessage<T extends HostRequestType = HostRequestType> = {
  readonly [K in T]: { readonly type: K; readonly payload: TabRequestPayload<K>; readonly sender: KitSender };
}[T];

/** The hub as a site's services may use it: through the core's one facade. */
export interface HubPort {
  /**
   * The facade's custody routes, its errors as they are (the greeting leases read their wire form); «Онлайн»'s report
   * of the followers a Fansly tab saw active (`errorWire` reads its failure); the open Fansly fan's warning marks; the
   * fans' badges a Fansly tab's background read, passed on.
   */
  readonly facade: Pick<HubFacade, 'claim' | 'claimStatus' | 'onlinePresence' | 'fanBadges' | 'fanMarks' | 'otherPages' | 'deletedMessages'>;
  /**
   * A facade call as the core's services take it: the facade's own reading of a failure goes with it, and a
   * refusal of the hub layer itself (a flag off, a page not granted…) becomes a failure with its own code.
   */
  call<T>(route: HubRouteKey, run: () => Promise<T>): Promise<T>;
  /** Reads a failure `call` rejected with: the facade's reading first. */
  readonly resolve: ResolveHubError;
  /** The wire form of whatever a facade call rejected with; never a hub message text. */
  errorWire(error: unknown): CgErrorWire;
  /** Who is signed in; null — nobody. */
  session(): { readonly hubOrigin: string; readonly userId: number } | null;
  /** The bootstrap the hub layer holds; null — none yet. */
  bootstrap(): Bootstrap | null;
  /** The page of a `pageId` for a sender: granted, and for a tab one of its own bindings. */
  page(pageId: number, sender: KitSender): Promise<KitPageLookup>;
}

/** The bounded metadata store behind the kit (platform/idb.ts), with no browser dependency in a site's chunk. */
export interface JournalStore {
  latest(limit: number): Promise<readonly { readonly id: number; readonly value: unknown }[]>;
  append(records: readonly { readonly at: number; readonly group: number; readonly value: unknown }[]): Promise<{ readonly stored: number; readonly rejected: number }>;
  stats(): {
    readonly available: boolean;
    readonly records: number;
    readonly bytes: number;
    readonly groups: readonly number[];
    readonly evicted: number;
    readonly expired: number;
    readonly rejected: number;
    readonly failed: number;
  };
  prune(): Promise<void>;
  clear(): Promise<boolean>;
  close(): void;
}

/** A bounded metadata journal; IDB stays behind the kit, as browser storage does. */
export interface JournalStoreOptions {
  readonly dbName: string;
  readonly maxRecords: number;
  readonly maxBytes: number;
  readonly maxAgeMs: number;
  readonly maxGroups?: number;
  readonly maxRecordBytes?: number;
  readonly now?: () => number;
}

/** The browser's storage areas, in the two dialects the core's services speak. */
export interface StoragePort {
  /** storage.local / storage.session with results, never a throw (R07). */
  readonly local: KeyValuePort;
  readonly session: KeyValuePort;
  /** The same areas one key at a time, a failure rejects with its code (R10, R17). */
  readonly localKeys: KeyValueStore;
  readonly sessionKeys: KeyValueStore;
  readonly journal?: (options: JournalStoreOptions) => Promise<JournalStore>;
}

/** The one logger of the background, in the two dialects of the core's services. */
export interface LogPort {
  readonly sink: LogSink;
  readonly service: ServiceLog;
  readonly passJournal?: PassJournal;
}

/** Telemetry of the core (consent, the queue, the health window): a module reports, the core decides what leaves. */
export interface TelemetryPort {
  /** One lifecycle event of an operation (`ai_acceptance`), linked by its view or what a «Новые» draft kept; true — queued. */
  report(kind: AcceptanceEvent['payload']['lifecycle'], view: LinkSource | null, opId: string, position: PartPosition, proof?: SentProof): boolean;
  /** One more of a CG code in the `client_health` window. */
  countCode(code: CgCode): void;
  /**
   * One more of a named counter in the `client_health` window (2026-11-12): a machine token of the health vocabulary
   * (`HEALTH_CODE_PATTERN`; `fansly.req.own.badges`, a Fansly code), never a text or an id — as the tabs' `router.refused`.
   */
  count(name: string): void;
}

/** The registered tabs and the events to them. */
export interface TabRouterPort {
  readonly events: TabEventSink;
  /** The registered tab sessions. */
  tabs(): readonly string[];
}

/** The operations of the core's scheduler a site's send comes from. */
export interface OpsPort {
  start(tab: string, start: SiteStartOp): Promise<StartOutcome>;
  siteView(opId: string, host: HostKind): SiteOpView | null;
  siteList(tab: string, host: HostKind, chatKey?: ChatKey): { readonly ops: SiteOpView[]; readonly truncated: boolean };
  cancel(opId: string): OpState | null;
  forSend(opId: string): { readonly view: OpView; readonly checkpoint: FreshnessCheckpoint | null; readonly tag: OpEnvTag } | null;
  view(opId: string): OpView | null;
  environment(): OpsEnvironment;
}

/** This install as the hub's custody knows it. */
export interface InstallPort {
  /** This install's id (H-7 `instanceId`). */
  instanceId(): string;
  /** Who is signed in — `hubOrigin|userId`; null — nobody. What a person holds is theirs. */
  owner(): string | null;
}

/**
 * The registration of a human send (`registerNativeSend`, H-7) and its journal of debts: the core's, one owner for
 * both sites. A module that proves a human send of a part of a preview or a «Новые» card registers it here.
 */
export interface NativeSendPort {
  register(view: OpView | null, part: PartRef, platformMessageId: string): Promise<NativeSendOutcome>;
}

/**
 * 1.21.0 (decision X48): who sent each message — the core's, one owner for every site and its journal of debts. A
 * module that proves a send of the person (ChatSpace: a preview's send they clicked, by its receipt and echo) says
 * so here; the core owes it to the hub under their sign-in.
 */
export interface AttributionPort {
  /**
   * 1.30.0 (X53): `priced`, `withMedia` — what the part took along. Chat Memory week 1: `pageId` null — the page the
   * creator `hostAccountId` is bound to (Fansly's «Рассылка» knows its account, not its page); `conversationRef` —
   * the chat's group where the site has one (Fansly, required there); `composedWith`, `edited` — how the text was
   * written (the operation's button, else `unknown`).
   */
  sent(fact: {
    readonly pageId: number | null;
    readonly hostAccountId?: string;
    readonly fanRef: string;
    readonly platformMessageId: string;
    readonly priced: boolean;
    readonly withMedia: boolean;
    readonly conversationRef?: string;
    readonly composedWith?: SendAttributionComposedWith;
    readonly edited?: boolean;
  }): void;
}

/** Who wrote a Fansly note: a write of «Заметки» Fansly confirmed, for the hub's record (background/attribution.ts). */
export interface NoteAttributionPort {
  /**
   * `pageId` — the hub page the tab's request named (admitted already); `noteRef` — Fansly's note id (the name's own note
   * for `custom_name`). `origin`, `fields` — as the tab said them: the background keeps only what the hub takes.
   */
  written(fact: {
    readonly pageId: number;
    readonly fanRef: string;
    readonly noteRef: string;
    readonly noteKind: NoteAttributionKind;
    readonly action: NoteAttributionAction;
    readonly origin?: unknown;
    readonly fields?: unknown;
  }): void;
}

/**
 * Who sent a request of a site's own registry: a tab of the site, the relay frame of a tab session, or (R20 P14b1) one
 * of our pages, which the core routes to the site while it is on (platform `SiteSenderContext`).
 */
export type HostSiteSender =
  | { readonly kind: 'tab'; readonly host: HostKind; readonly tabSessionId: string; readonly tabId: number; readonly url: string }
  | { readonly kind: 'relay'; readonly host: HostKind; readonly tabSessionId: string; readonly tabId: number; readonly frameId: number; readonly url: string }
  | { readonly kind: 'page'; readonly host: HostKind; readonly page: ExtensionPage; readonly tabId: number | null; readonly url: string };

/**
 * A site's own tab registry as its module plugs it (1.15.0; R20 P13b; architecture.md §1.6, §3.3, §12; platform
 * `BackgroundRpc.site`): the core checked the sender, its tab session, its site and the envelope; the registry's sender
 * rules, schemas (both ways) and handler are the site's — its schemas never enter the core's graph. A failure of the
 * site's own travels in the answer's payload; the error of `HostAnswer` carries shared codes only.
 */
export interface HostSiteRegistry {
  /** Every type of the registry starts with it (`fansly.`); no shared type does. */
  readonly prefix: string;
  isRequestType(type: string): boolean;
  mayRequest(type: string, sender: TabSender, page: ExtensionPage | null, host: HostKind | null): boolean;
  parse(kind: 'req' | 'res' | 'evt', type: string, payload: unknown): TabPayloadCheck;
  /** Who an event of the registry goes to; null — not one of its events. */
  eventTargets(type: string): readonly TabSender[] | null;
  handle(type: string, payload: unknown, sender: HostSiteSender): HostAnswer | Promise<HostAnswer>;
  /** R20 P9c: a relay frame of the site went (its port closed, or its tab's document went): it answers nothing more. */
  relayGone?(sender: Extract<HostSiteSender, { readonly kind: 'relay' }>): void;
}

/** The core's RPC as a site's module reaches it: its own registry, plugged while the module runs (R20 P13b). */
export interface SitePort {
  /** Requests of the site's types are answered by `registry` from now on; the answer unplugs it. */
  plug(registry: HostSiteRegistry): () => void;
  /**
   * An event of the site's registry, checked by its schema, to the site's receivers, or (R20 P9c) one tab session
   * and its relay frames, as the event names; how many got it (0 — nobody: the post went nowhere).
   */
  emit(type: string, payload: unknown, target?: { readonly tabSessionId: string }): number;
}

/** `settings.ext` as its one owner in the core reads or writes it (core settings-owner `SettingsExtResult`): a failure carries the state as it stands. */
export type SettingsExtAnswer = { readonly ok: true; readonly state: SettingsExtState } | { readonly ok: false; readonly error: CgErrorWire; readonly state: SettingsExtState };

/**
 * R20 P14b1: the key `settings.ext` (architecture.md §12), whose one owner is the core's: a site's module reads it and
 * writes the fields its own pages change — never a second owner of the key.
 */
export interface SettingsExtPort extends Pick<SettingsExtOwner, 'current' | 'onChange'> {
  state(): Promise<SettingsExtAnswer>;
  patch(patch: SettingsExtPatch): Promise<SettingsExtAnswer>;
}

/** A registered tab document of the module's site: its tab and the accounts its last report named (presence). */
export interface SiteTabRegistration {
  readonly tabSessionId: string;
  readonly tabId: number;
  /** Host account ids of the site (not keys), as the tab's last `tab.presence` listed them; empty — not said yet. */
  readonly accounts: readonly string[];
  /** 2026-10-25: the tab is shown, has the focus, and when it last reported (presence); absent — no report yet. */
  readonly visible?: boolean;
  readonly focused?: boolean;
  readonly updatedAt?: number;
}

/** R20 P14b1: the module's site's tabs as the core knows them, without the `tabs` right (architecture.md §4). */
export interface SiteTabsPort {
  /** The site's tabs open in the browser, found by its granted addresses; null — the browser did not answer. */
  open(): Promise<readonly number[] | null>;
  /** The site's registered tab documents now. */
  registered(): readonly SiteTabRegistration[];
  /** The tab to the front of its window and the window forward; false — the browser refused (the tab is gone). */
  focus(tabId: number): Promise<boolean>;
}

/** The ports of the core a site's module is started with. */
export interface BackgroundKit {
  /** The one arbiter; waits for this registered tab's first account report. */
  readonly sound?: { batch(tabSessionId: string, batch: SoundBatch): Promise<void> };
  /** R20 P13b: the site's own tab registry (`fansly.*`), plugged by its module. Absent — the core serves no site registry. */
  readonly site?: SitePort;
  /** Passive session/429 state, owned and restored by the core. No site transport here. */
  readonly networkSession?: NetworkSession;
  /** R20 P14b1: the key `settings.ext`, through its owner in the core. */
  readonly settingsExt?: SettingsExtPort;
  /** R20 P14b1: the site's tabs — open by its addresses, registered, brought to the front. */
  readonly siteTabs?: SiteTabsPort;
  /**
   * R20 P14c: the site is on and its optional rights granted, now (FS-PERM-5). The module keeps running while its
   * open tabs finish what they started; nothing new starts while false. Absent — a site with no switch: always on.
   */
  readonly siteActive?: () => boolean;
  /**
   * 2026-10-28: the person allowed this optional address (`https://host`; FBuddy's, for «Онлайн»'s gems) — fails
   * closed. Absent — none is.
   */
  readonly hostGranted?: (origin: string) => Promise<boolean>;
  /**
   * 2026-11-04: the router of a model's container (core container-proxy.ts). Absent — straight, as a world without it;
   * the vault's upload of a set then never starts (`tabRoute`).
   */
  readonly containerProxy?: Pick<ContainerProxy, 'line' | 'lineNow' | 'needed' | 'tabRoute'>;
  /**
   * 2026-12-06: the greeting reminders of every site, one coordinator (core services/greet/coordinator.ts): the site's
   * part says which of its tabs greets its page's fan, which page its tab is on and what its reminder showed (`register`;
   * the returned function takes it away when the module stops); a fan its reminder found greeted goes from every tab
   * (`withdraw`), and a fan somebody pressed «Hi» for keeps quiet (`quietUntil`). «Hi» handed over between tabs and
   * «Назад» are the core's own requests (`greet.handover`, `greet.back`). Absent — the site's reminders stand alone.
   */
  readonly greet?: Pick<GreetCoordinator, 'register' | 'withdraw' | 'quietUntil'>;
  readonly hub: HubPort;
  readonly storage: StoragePort;
  readonly clock: Clock;
  readonly ids: IdSource;
  readonly log: LogPort;
  readonly telemetry: TelemetryPort;
  readonly router: TabRouterPort;
  readonly ops: OpsPort;
  readonly tokens: Pick<ActionTokens, 'redeem'>;
  readonly install: InstallPort;
  readonly nativeSends: NativeSendPort;
  readonly attributions: AttributionPort;
  readonly noteAttributions: NoteAttributionPort;
}

/** What the core tells a running module. */
export type HostModuleEvent =
  /** A new bootstrap (flags, limits, page labels). */
  | { readonly kind: 'bootstrap' }
  /** The sign-in changed: `ownerChanged` — another person or nobody; `signedOut` — nobody now. */
  | { readonly kind: 'session'; readonly ownerChanged: boolean; readonly signedOut: boolean }
  /** «Очистить локальные данные» (ST-110): what is finished goes; what holds a fan stays. Rejects — not cleared. */
  | { readonly kind: 'clear-finished' }
  /** A human send of a part the core registered (`op.reportSent`): the module's own records learn of it. */
  | { readonly kind: 'native-sent'; readonly attemptId: string; readonly view: OpView; readonly part: PartRef; readonly platformMessageId: string };

/** What a running module adds to the diagnostics (ids, states and counts, never a text). */
export interface HostModuleFacts {
  readonly sends?: { readonly open: number; readonly uncertain: number; readonly journal: readonly SendJournalEntry[] };
  readonly sendFuse?: SendFuseState;
}

export interface BackgroundHostHandle {
  readonly operations?: SiteOperations;
  /** The site supplies its effective tones and passive account aliases; the arbiter owns all decisions. */
  readonly sound?: (accountId: string, tabId?: number) => SoundStreamPolicy | null;
  /**
   * The site's slice of the feature manifest, where the core cannot carry it (R20 P7i; architecture.md §1.4): a site
   * whose slice is a file of its own — Fansly's — is not in the core's graph (`background-core-graph`), so its module
   * brings it, and the core admits the site's generations and insert tokens by it while the module runs. Absent — the
   * core holds the site's slice itself (ChatSpace's).
   */
  readonly features?: FeatureSlice;
  /** A request of the module's own types; the answer is checked by its schema on the way out. */
  onTabMessage(message: VerifiedTabMessage): Promise<HostAnswer>;
  onEvent(event: HostModuleEvent): Promise<void>;
  facts(): HostModuleFacts;
  dispose(): Promise<void>;
}

/** The default export of `bg/<site>.js`. `start` is idempotent: a second call answers the same handle. */
export interface BackgroundHostModule {
  readonly host: HostKind;
  start(kit: BackgroundKit): Promise<BackgroundHostHandle>;
}
