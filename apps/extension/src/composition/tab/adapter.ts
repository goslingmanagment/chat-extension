// The host adapter (docs/project-unite/architecture.md §1.3): what a site
// gives the tab's composition, so that the tab works on the shared HostPort
// and never names a site. A site's entry point assembles its adapter from its
// host package's starter and hands it to `composeTab(env, adapter)`; every
// bundle carries exactly one adapter — the choice is made at build time, so
// the code of another site never reaches it.
//
// The adapter comes in two halves, by when the tab needs them (§1.3):
// - `HostAdapter`, the early half, in the site's isolated content script: the
//   start of its host at document_start (the bridge to MAIN, the mount layers,
//   the theme, the HostPort), the page side of the early key dispatcher with
//   the site's client of the key scheme (`hotkeyClient`, §1.5), and where the
//   site's own lazy build lies;
// - `HostAppAdapter`, the application's half, in the site's `tab-app` chunk:
//   what only the application calls — the bootstrap's switches of the site's
//   host port (`configure`), the site's slice of the feature manifest
//   (`features`, §1.4), what the site's contract report must name
//   (`contract`, R20 F7), the site's profile for our interface (`ui`: the
//   palette, the dock's variant and sheet, the phrases, §1.5) and the site's
//   AI policy (`ai`: proof, pre-check, request fields, fingerprint, verdict,
//   R20 F10). Its code would
//   weigh on every page at document_start for nothing: ChatSpace's
//   `liveConfigOf` brings the flag rules of the bootstrap along, ≈ 2 KiB gzip,
//   against the early bundle's ≈ 0.45 KiB of headroom (§3.2).
//
// Types only. The mount layers, the shadow-root registry and the theme reader
// are the shared machinery of our closed hosts (host-kit, P5); the tab reads
// them through the structural types below, so it imports no site package.

import type { ReportSale } from '@cg/contracts/report-board';
import type { CgCode } from '@cg/contracts/errors';
import type { Tone } from '@cg/contracts/features';
import type { FeatureSlice } from '@cg/contracts/features/types';
import type { HostContractShape, HostPort, HostTheme, MountPoints } from '@cg/contracts/host';
import type { HostKind } from '@cg/contracts/hosts';
import type { GreetFrom } from '@cg/contracts/ids';
import type { Bootstrap } from '@cg/contracts/hub';
import type { AiHostPolicy } from '@cg/contracts/ops';
import type { SendFuseState } from '@cg/contracts/send';
import type { FanPanelVM, FocusPlace, I18n, HostUiProfile, MountDeps } from '@cg/contracts/vm';
import type { KeyOwnership } from '@cg/core/application/hotkeys';
import type { DecisionWatch } from '@cg/core/application/journal';
import type { OnlineSiteSource } from '@cg/core/application/online/source';
import type { DispatcherCommandId, HotkeyClient, RouteKind, SiteKeyRules } from '@cg/core/domain/hotkeys';
import type { TabPayloadValidator, TabRpcClient } from '@cg/platform';
import type { KitFailure } from '@cg/ui/kit';

import type { LazyEntryName } from '../../../lazy/entries/names';
import type { TabProbe } from './probe';

/** What the browser gives a site's isolated content script. */
export interface TabEnv {
  readonly win: Window;
}

/** Spends one action token for one write (`token.redeem`, §14); false — not spent, nothing is written. */
export type TokenRedeemer = (request: { readonly kind: 'insert' | 'navigate'; readonly actionToken: string; readonly intentId: string }) => Promise<boolean>;

/** What a site's host tells the tab's log: events, codes and counts, never a text of a draft, message or prompt. */
export interface HostDiagnostic {
  readonly event: string;
  readonly code?: CgCode;
  readonly detail?: Readonly<Record<string, string | number | boolean | null>>;
  readonly count?: number;
}

/** What the tab hands a site's host as it starts it (synchronously, at document_start). */
export interface HostStartEnv extends TabEnv {
  readonly redeem: TokenRedeemer;
  /** A chunk of the site's own lazy build by its entry name, one retry (EX-009): the bridge's schemas, for one. */
  readonly lazy: <T>(entry: LazyEntryName) => Promise<T>;
  /** Bootstrap `limits.navInsertTimeoutSec` × 1000 once a bootstrap arrived; read at each «Открыть и вставить». */
  readonly navInsertTimeoutMs: () => number | undefined;
  readonly onDiagnostic: (diagnostic: HostDiagnostic) => void;
}

/** A layer of our overlay hosts (§6.3 «Слои»): side panels, windows, toasts. */
export type OverlayLayer = 'panel' | 'modal' | 'toast';

/** One of our hosts in the page and its closed shadow root. */
export interface ClosedHost {
  readonly host: HTMLElement;
  readonly root: ShadowRoot;
}

/** Our hosts and their closed roots (§9.1): how the keys and the gate learn that an event came from our UI. */
export interface ShadowRegistry {
  /** A host the tab makes itself (Workboard's frames over the site, tab/frames.ts) joins; the answer takes it out. */
  register(host: Element, root: ShadowRoot): () => void;
  rootOf(host: Element): ShadowRoot | null;
  /** Our host the event passed through, or null. */
  hostOf(event: Event): Element | null;
  /** The element focused inside one of our roots, or null. */
  focusedInside(doc: Document): Element | null;
  hosts(): readonly Element[];
}

/** The dock host and the overlay layers, as the tab mounts into them (§6.3). */
export interface HostMounts {
  /** The one dock host; it moves between composers and keeps its root. */
  readonly dock: ClosedHost;
  /** The overlay host of a layer, created on first use. */
  overlay(layer: OverlayLayer): ClosedHost;
  points(): MountPoints;
  onChange(listener: (points: MountPoints) => void): () => void;
  /** `data-dismissible-open` on a host while any owner keeps one of our windows open there (§6.3, §9.1). */
  setDismissibleOpen(target: 'dock' | OverlayLayer, owner: string, open: boolean): void;
  /**
   * The host of the site's corner launcher, made on first use (Fansly's card, X46): what the site's own surfaces measure
   * it by. Absent — the site keeps no launcher in a host of its own (ChatSpace's sits in its rail).
   */
  launcher?(): ClosedHost;
  readonly registry: ShadowRegistry;
  dispose(): void;
}

/** The site's theme as its page shows it. */
export interface HostThemeSource {
  current(): HostTheme;
  onChange(listener: (theme: HostTheme) => void): () => void;
  dispose(): void;
}

/** The bridge to the site's MAIN world, as far as the tab's lifecycle and its e2e report need it. */
export interface HostBridge {
  probe(): Promise<unknown>;
  close(): void;
}

/** A site's host as `start` brought it up: at once the mount layers and the theme, later the bridge and the port. */
export interface StartedHost<P extends HostPort = HostPort> {
  /** Site-owned early transport over the existing tab RPC, before application chunks load. */
  readonly background?: { connect(rpc: TabRpcClient, life: AbortSignal): void; validate(...args: Parameters<TabPayloadValidator>): ReturnType<TabPayloadValidator> | null };
  /** Our hosts of a dead instance (an update, a reinstall) the start took out of the page (UP-009). */
  readonly staleHosts: number;
  /** A host may wait for coexistence checks and retire the entire tab without a reload. */
  readonly activation?: { readonly ready: Promise<boolean>; readonly stopped: AbortSignal };
  readonly mounts: HostMounts;
  readonly theme: HostThemeSource;
  /** The bridge once MAIN answered; null without MAIN. */
  readonly bridge: Promise<HostBridge | null>;
  /** The HostPort once the bridge is up (or known to be missing) and its first snapshot was taken. */
  readonly host: Promise<P>;
  /**
   * A place for a surface of the site's own where no composer is (R20 P13b: the vault's entry on Fansly's
   * `/creator/vault`): while it holds, the application is loaded as for the dock's place. Absent — the dock's alone.
   */
  readonly wantsApp?: { current(): boolean; onChange(listener: () => void): () => void };
  /**
   * The site's launcher, as far as the early runtime feeds it: the fifth row «Отчёт» from the pulse (hub package R), the
   * last row «Кастомы» while the person's hub serves it. Absent — the site has no launcher (Telegram, the e2e harness).
   */
  readonly launcher?: { setReport(report: { readonly needsMe: boolean } | null): void; setCustoms(shown: boolean): void };
}

/** The route by the address alone (§9.1): `epoch` is the path, so a kept key runs only where it was pressed. */
export interface RouteKey {
  readonly kind: RouteKind;
  readonly epoch: string;
}

/**
 * The site's own lazy build (§3.2) and what the tab loads of it. Every chunk is `<root>/<entry>.js`: the host's
 * start loads `bridge-validation` with MAIN's first frame; the early bundle loads `tab-protocol` and `tab-app` —
 * the site's application with its half of the adapter — with the first place for the dock, the first key of ours
 * or the first page command (EX-011, HK-024); the application loads the rest by name. The entries of every site's
 * build carry the same names.
 */
export interface HostLazyPlan {
  readonly root: string;
}

/** The early half of a site's adapter: in the site's isolated content script, used from document_start. */
export interface HostAdapter<P extends HostPort = HostPort> {
  readonly kind: HostKind;
  /** Brings the site's host up: the mount layers and the theme at once, the bridge to MAIN and the HostPort behind them. */
  start(env: HostStartEnv): StartedHost<P>;
  /**
   * Whose field has the focus and whether a window of the site itself is open: the early key dispatcher's port (§9.1).
   * `now` — where the focus is with no key in hand, for the dock's hand-over to the next part (decision X44).
   */
  keyProbe(doc: Document, roots: ShadowRegistry): KeyOwnership & { now(): FocusPlace };
  /** Marks the dock host while a key of ours waits for the lazy part (HK-024): the one sign of it that early. */
  keyPending(dock: Element): (waiting: boolean) => void;
  /** The route by the address — its path, and on a site whose chats are its hash (Telegram) the hash too — for a key pressed before the host reported one. */
  routeOfLocation(location: Pick<Location, 'pathname' | 'hash'>): RouteKey;
  /**
   * The site's client of the vendored key scheme (§1.5): the rows it serves run, a row of another client is a
   * reserved letter. ChatSpace — `extension`; Fansly — `fansly`, which also has Notes (⌘⇧K). The one part of the
   * site's profile the early dispatcher reads, so it is the early half's.
   */
  readonly hotkeyClient: HotkeyClient;
  /** Where the site's keys depart from the shared rules (the early dispatcher's policy, the catalog). Absent — nowhere (ChatSpace). */
  readonly keyRules?: SiteKeyRules;
  readonly lazy: HostLazyPlan;
}

/**
 * What the application gives the site's own surfaces (R20 P13b; `HostAppAdapter.start`): the port to the background,
 * the site's host port, our mount layers, the site's lazy build, and what every surface of the tab is mounted with
 * (`deps`: the site's profile, the texts, the scheme, the toasts; the side panels' geometry).
 */
export interface SiteAppEnv<P extends HostPort = HostPort> {
  readonly win: Window;
  readonly life: AbortSignal;
  readonly rpc: TabRpcClient;
  readonly host: P;
  readonly mounts: HostMounts;
  readonly lazy: <T>(entry: LazyEntryName) => Promise<T>;
  readonly deps: MountDeps;
  /** The site's slice of the feature manifest: what its own surfaces are admitted by. */
  readonly features: FeatureSlice;
  /** A surface failed to render or to load: the tab's log and client_health (facts only, never a text). */
  readonly report: (failure: KitFailure) => void;
  /** Test builds only: what the e2e reads of the tab. */
  readonly probe: TabProbe | null;
  /**
   * 2026-11-12: the tab's client whose `token.issue` goes through the tab's gate — a token only for a person's click or
   * key through a surface of ours, the one the port's write or navigation then spends (Fansly's pins open a chat by it).
   */
  readonly gated?: Pick<TabRpcClient, 'request'>;
  /**
   * R20 P11b: a command of the early dispatcher the site runs itself (Fansly's ⌘⇧K, «Заметки»): while a handler is
   * registered, the key runs it instead of the shared runner. The answer unregisters it.
   */
  readonly keys: { handle(command: DispatcherCommandId, run: () => void): () => void };
  /**
   * 2026-11-21: how far above the page's bottom edge our pins stand (tab/surfaces.ts `PIN_MOUNTS`: the folded
   * «Рассылка»), px, so they keep clear of what the site holds in that corner; null — the pin's own place.
   */
  readonly pinBottom?: (px: number | null) => void;
  /** 2026-11-15 (hub package R): Workboard's screens over the site; the launcher's «Отчёт» opens the board, «Кастомы» the customs screen. */
  readonly frames?: {
    open(screen: 'report' | 'customs'): void;
    /** Said when the board's bar comes or goes (the site moves what it covers). */
    onBar(listener: (shown: boolean) => void): () => void;
    /** The bar's left edge, px (ChatSpace: right of its account rail). */
    inset(left: number): void;
  };
  /**
   * The chatter's log (2026-10-21, tab/journal.ts): a site's own surface (Fansly's notes, its vault) writes its
   * decisions with `watch` — what is off and why, on change only — and the person's clicks on it with `action`
   * (machine fields only, never a text).
   */
  readonly journal?: {
    watch(surface: string): DecisionWatch;
    action(surface: string, action: string, fields?: Readonly<Record<string, unknown>>): void;
  };
}

/**
 * The application's half of a site's adapter: in the site's `tab-app` chunk, loaded with the application. `C` is
 * what the site's host port takes from the bootstrap (ChatSpace: `ChatSpaceLiveConfig`, its part B).
 */
export interface HostAppAdapter<P extends HostPort = HostPort, C = unknown> {
  /**
   * What the bootstrap and the browser's X8 fuse (decision X25; null — not read yet) switch in the site's host port.
   * `bootstrap` null — nobody is signed in: the owner's switches went with the sign-in.
   */
  liveConfigOf(bootstrap: Bootstrap | null, fuse: SendFuseState | null): C;
  /** Applies it to the port; the tab applies only a value that differs from the last one. */
  configure(host: P, config: C): Promise<unknown>;
  /**
   * The site's slice of the feature manifest (§1.4): which features exist on this site and what each needs —
   * the dock's chips, the cheatsheet's rows and every admission of the tab read it.
   */
  readonly features: FeatureSlice;
  /** The site's Reply tones in the menu's order (Telegram: no selling tone). Absent — every tone. */
  readonly tones?: readonly Tone[];
  /** The dock shows only on an account bound to a page granted to the person (Telegram spec §2). Absent — always, saying why it is off. */
  readonly dockOnlyWhenBound?: true;
  /** Local account metadata for the shared fan panel; absent on hosts without it. */
  readonly registrationOf?: (fanId: string, i18n: I18n, now: number) => FanPanelVM['registration'];
  /**
   * 2026-12-05: what `registrationOf` knows changed, so the fan panel reads it again (ChatSpace: the open chat's read
   * answered, hub #1562). Absent — it never changes by itself (Fansly's comes from the fan's id).
   */
  readonly registrationChanged?: (listener: () => void) => () => void;
  /**
   * 1.20.0 (decision X47): the site shows a fan panel of its own next to the chat, so the shared one shows only what
   * that one lacks (`FanPanelVM.besideHostPanel`). Absent — the whole panel.
   */
  readonly fanPanelBesideHost?: true;
  /**
   * What the site's contract report must name (R20 §7.12, F7): its expected anchors — one the report does not name is
   * `missing` in the tab's log — and the parts the owner switches on separately, which are no break while off.
   */
  readonly contract: HostContractShape;
  /**
   * The site's profile for our interface (§1.5): every surface of the tab is mounted with it — the palette and the
   * dock's variant on our hosts, the variant's sheet in our roots, the phrases that name the site. Called once, as
   * the application starts; `theme` is the site's theme as its page shows it, for a palette that follows the page.
   */
  ui(theme: HostThemeSource): HostUiProfile;
  /**
   * The site's AI policy (R20 F10; §1.6, §9.1): the proof a start gathers in the open chat, the site's pre-check,
   * its fields of the start, the fingerprint kept with the operation and the verdict on its result — the shared AI
   * controller calls them and never names a site. Asked once, as the application starts, together with the dock's
   * chunks: a site whose policy is a lazy chunk of its own build (Fansly's `ai-fansly`, §3.1) loads it here with
   * `lazy`; ChatSpace's is in its `tab-app` and answers at once. `rpc` — what a policy asks of the background (R20
   * P8c: Fansly's deep window in its `settings.ext`).
   */
  ai(lazy: <T>(entry: LazyEntryName) => Promise<T>, rpc: TabRpcClient): AiHostPolicy | Promise<AiHostPolicy>;
  /**
   * 1.65.0, «Онлайн»: the site's own word of who is online, told to the hub before its list is read — Fansly's
   * followers active lately (its background's read, at most once a minute per creator); 2026-10-31, ChatSpace's own
   * (its online poll, from the page's memory, and the page's probe where the owner's `onlineProbe` is on). Made once
   * with the application. Absent — the hub knows by itself.
   */
  readonly online?: (env: { readonly rpc: TabRpcClient; readonly host: P; readonly win: Window; readonly clock: { now(): number } }) => OnlineSiteSource;
  /**
   * 2026-10-31: «Назад в model-two-fansly» of the card a reminder's «Hi» from another page's tab brought here — the site brings that
   * tab forward again (Fansly's background); false — it is not there. Absent — the site hands no Hi between tabs.
   */
  readonly greetBack?: (rpc: TabRpcClient, from: GreetFrom) => Promise<boolean>;
  /**
   * The site's own surfaces, started once with the application (R20 P13b: Fansly's vault panel and its entry): they
   * mount into our layers, load their chunks of the site's build and stop with the answer. Absent — none (ChatSpace).
   */
  start?(env: SiteAppEnv<P>): () => void;
  /**
   * 2026-11-15 (hub package R): «show on the site» — the sale's row on this page (Fansly's Wallet history, ChatSpace's
   * transactions window), opened without a reload where the site allows it; null — not found (never a similar row).
   * Absent — the site has none (Telegram).
   */
  readonly findSale?: (win: Window, sale: ReportSale) => Promise<Element | null>;
  /** How the site's own list shows a sale (its words of each kind, the number printed or not): the bar's compare line. */
  readonly saleLook?: { readonly words: Readonly<Record<string, string>>; readonly number: boolean };
  /** Whether the page shows the site's own list of sales now: the only place the board's bar stands. Absent — nowhere. */
  readonly saleScreen?: (win: Window) => boolean;
  /**
   * 2026-11-20: the site's page layer, where the board's bar and the row's highlight stand in <body>, under the site's
   * own windows (Fansly: 900, as its corner card; it fixes its body under a window). Absent — in <html> over everything.
   */
  readonly pageLayer?: number;
}
