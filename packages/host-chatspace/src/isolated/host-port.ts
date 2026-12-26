// HostPort for ChatSpace (architecture.md §5.2, §6): the isolated-world face
// of the host. It never touches the network or the hub token (§4); it reads
// page memory only through the MAIN bridge, the DOM for mounting, and the
// page's draft key through a storage port.
//
// - One read goes past page memory (X54): `openChatMessages`, the open chat's
//   messages from ChatSpace's API, which MAIN requests with the page's own
//   session. Only for the chat on the route (another chat's history load would
//   mark it read on OnlyFans): any other is `not-open` here, before MAIN, and
//   MAIN checks its route again. Callers that ask at once share one request;
//   the newest page stays for `maxAgeMs`, and a change of the chat's cache, an
//   incoming message of it or a move to another chat drops it.
// - The media picker of a preview reads the vault past page memory too (X53,
//   `media`): folders, a folder's media, a fan's media statuses, the picks'
//   release forms — MAIN asks ChatSpace's API for the account the page has
//   loaded; no chat's history. Nothing is cached here: the picker keeps what
//   it read.
// - OnlyMonster's own notes of the open chat's fan (`fanNotes`, 2026-10-28,
//   the owner's exception to «toward OnlyMonster reads only»): read, created,
//   edited, deleted through MAIN, only for the chat on the route — any other
//   is `not-open` here, and MAIN checks its route again. A write goes once,
//   from a person's click in our UI: one that may have run is `unknown`
//   (BRIDGE_WRITE_FAILURES) and is never sent again; the caller reads the
//   notes. Nothing is cached here. The socket's word that a fan's notes changed
//   (`fanNotesChanged`, with the tap script) goes to `fanNotes.onChanged`.
// - `header` (2026-10-28): slots of ours in the conversation header's actions
//   row (header-slot.ts), looked for when the route, the composer's presence,
//   the contract or the dock's place changes; the row's state is the
//   `chatHeader` capability.
//
// - State comes from MAIN's snapshot and events (route, composer, accounts,
//   chat cache, contract), checked by the bridge client; the synchronous
//   reads (`chatWindow`, `fan`, `listCachedChats`) answer from a cache that
//   those events refresh, and load nothing (§6.9).
// - Writes need a human: `insert`, `navigate` and `attachFile` spend the
//   action token of the click or key (`token.redeem`, §14) BEFORE anything
//   reaches MAIN, and MAIN gets no token. The isolated prechecks of §6.4 п. 1
//   run first; MAIN repeats every check in one synchronous step right before
//   the write.
// - A write that may have run (timeout, lost answer, `internal`) gets the
//   fixed outcome of BRIDGE_WRITE_FAILURES and is never retried.
// - An `applied` insert is checked once more against the target chat's own
//   draft key (NEW-06): a disagreement makes it `uncertain`, never a retry.
// - 1.47.0: `attachFile` hands the voice note's MP3 to MAIN, which drops it on
//   the open chat's composer for ChatSpace's own upload (main/attach.ts). The
//   draft key says beforehand whether the composer can take it (an audio, a
//   GIF, 40 media: `busy`) and afterwards whether our file is in the draft:
//   it decides MAIN's word whenever it shows the draft.
// - The live side (§6.6–§6.8) needs the tap script in the page and the flags
//   of the bootstrap (`configure`): facts of incoming messages and coverage,
//   human sends with their receipt, the freshness checkpoint, and the X8
//   preview send. `previewSend` is non-null only while its capability is on
//   (flag, anchors, tap, a matching receipt profile); the port sends MAIN the
//   host target, the text and the ticket's deadline — never the hub binding,
//   the ticket or the action token (§14). One queue call per attempt: a
//   repeated commit gets the first answer (only a `held` one is ever
//   forgotten), a bridge failure that may have run is `uncertain` and is
//   never sent again. A receipt profile that stops matching while a send is
//   on its way makes that send `uncertain` here (§6.2): of what MAIN still
//   says about it only the late linked pair (`sentObserved`) passes.
// - The fuse of decision X25: MAIN tells, after an X8 send, that the text, the
//   number of messages or the chat of its receipt are not what we sent
//   (`previewSendFuse`). Since 2026-10-21 it switches nothing off (restrictions,
//   item 4: «забить, пока не сломается»): the diagnostics hear it and the tab
//   tells the background (`sendFuse`), which logs and counts it. Nothing is
//   ever sent or repeated because of it.

import type { ChatKey, ChatRef, DraftSnapshot, HostAccount, HostIdentity } from '@cg/contracts/ids';
import type {
  AttachIntent,
  AttachReceipt,
  AttachRefusal,
  ChatReadRead,
  ChatSpaceContractReport,
  ChatWindow,
  ComposerState,
  DraftMedia,
  FanNotesFailed,
  FanNotesPort,
  HostContractReport,
  HostEvent,
  HostFan,
  HostPort,
  HostSnapshot,
  HostTheme,
  InsertIntent,
  InsertReceipt,
  LiveImage,
  LiveImageRef,
  LiveTextTail,
  MountPoints,
  NavigateOptions,
  NavigationIntent,
  NavigationItem,
  NavigationReceipt,
  OmFanNoteInput,
  OnlinePresencePort,
  FeedPollPort,
  FeedPollRead,
  OnlineProbeRead,
  OnlineSeenRead,
  OpenChatPage,
  OpenChatRead,
  OpenChatReadOptions,
  RouteState,
  Unsubscribe,
} from '@cg/contracts/host';
import type { CgCode } from '@cg/contracts/errors';
import type { ReceiptProfile } from '@cg/contracts/hub';
import type { DispatchTicket, FreshnessCheckpoint, PreviewSendCommit, PreviewSendPort, PreviewSendPreflight, PreviewSendRequest, SendAttemptView, SendFuseState } from '@cg/contracts/send';
import { PREVIEW_SEND_CONDITION_CODES, type PreviewSendConditionCode } from '@cg/contracts/send-rules';
import { ATTACH_LIMITS, BRIDGE_LIMITS, CHAT_READ_LIMITS, DRAFT_MEDIA_LIMITS, FAN_NOTES_LIMITS, LIVE_IMAGE_LIMITS, LIVE_TEXT_LIMITS, MEDIA_LIMITS, ONLINE_SOURCE_LIMITS, OPEN_CHAT_LIMITS } from '@cg/contracts/limits';
import type { MediaFanState, MediaFoldersPage, MediaItemsPage, MediaRead, MediaRequest } from '@cg/contracts/media';
import type { MediaTags } from '@cg/contracts/send-media';
import { PREVIEW_CHECK_LIMITS, type PhotoReadFact, type PhotoVariant } from '@cg/contracts/previews';

import { BridgeCallError, type BridgeEvent, type MainBridgeClient } from './bridge-client';
import { chatSpaceCdnFetch, photoReader, type PhotoOutcome } from './cdn-photos';
import { buildContractReport, type ContractWireInput } from './contract';
import { createSiteLauncher, type SiteLauncher } from '@cg/host-kit/isolated/launcher';
import { composerMedia, drawLiveImages, type ReadTrace } from '@cg/host-kit/isolated/photos';
import { sameReport } from '@cg/host-kit/isolated/report';
import { readDraftMediaView, readStoredDraft, readStoredMedia, storedDraftAgrees, type DraftStorage, type StoredMedia } from './draft-store';
import { createHeaderSlots, type HeaderSlots } from './header-slot';
import { ADAPTER_VERSION } from './host-contract';
import type { MountManager } from './mount';
import { checkPreviews } from './preview-check';
import { createPreviewFacts, readFact } from './preview-facts';
import { watchPreviews } from './preview-watch';
import { loadedScriptUrls, matchReceiptProfile, receiptModules, type ReceiptMatch } from './receipt-profile';
import type { ThemeReader } from './theme';
import type { ValidationLoader } from './validation';
import { WRITE_FAILURES } from './wire';

export { ADAPTER_VERSION };

/** What the composition root tells the port from the bootstrap (and again whenever the flags change). */
export interface ChatSpaceLiveConfig {
  /** Flag `wsTap`: false switches the running tap off (§6.8 п. 10); the background unregisters it for later documents. */
  readonly wsTap: boolean;
  /** Flag `previewSend`: on for at least one bound page. The hub checks the page's own flag again on every dispatch. */
  readonly previewSend: boolean;
  /** Flag `previewSendMarkAiGenerated`: off — the queue call says `isAiGenerated: false` whatever the request says. */
  readonly markAiGenerated: boolean;
  /** Bootstrap `limits.previewSendReceiptProfiles`; none — X8 is off. */
  readonly receiptProfiles: readonly ReceiptProfile[];
  /**
   * 1.21.0 (decision X48): the hub records who sent each message (`send-attribution-v1`) — MAIN follows the receipt of
   * every human send of the composer, so that its `humanSend` names the message. Absent — off.
   */
  readonly attribution?: boolean;
  /**
   * 2026-11-01 (hub #953): the owner's `ofFeed` on at least one granted page, and the hub takes the OnlyFans feed —
   * MAIN passes on what the page received (`onlyfansFeed` events). Absent — off.
   */
  readonly onlyfansFeed?: boolean;
  /** What the background said of the X8 fuse (decision X25): it holds nothing any more; kept for the wiring. */
  readonly fuse?: SendFuseState | null;
  /**
   * Who is signed in to the hub now (the session's epoch; null — nobody): MAIN stamps each human send with the sign-in
   * its Send was pressed under and ends the ones of another sign-in without an id (decision X48). Absent — not told.
   */
  readonly signInEpoch?: number | null;
}

/** Spends one action token for one intent (`token.redeem`); false — not redeemed, nothing is written. */
export type TokenRedeemer = (request: { readonly kind: 'insert' | 'navigate'; readonly actionToken: string; readonly intentId: string }) => Promise<boolean>;

/** What the adapter tells the logs: events and codes, never a text of a draft, message or prompt. */
export interface HostDiagnostic {
  readonly event: string;
  readonly code?: CgCode;
  readonly detail?: Readonly<Record<string, string | number | boolean | null>>;
}

export interface ChatSpaceHostOptions {
  readonly win: Window;
  /** null — MAIN never answered the handshake: the host is not ready. */
  readonly bridge: MainBridgeClient | null;
  readonly redeem: TokenRedeemer;
  readonly mounts: MountManager;
  readonly theme: ThemeReader;
  /** Where the schemas of our own controllers' inputs come from (validation.ts). */
  readonly validation: ValidationLoader;
  /** The page's localStorage, read only (the composition root gives it; §6.1). */
  readonly drafts?: DraftStorage | null;
  readonly adapterVersion?: string;
  /**
   * Bootstrap `limits.navInsertTimeoutSec` × 1000 (§5.3); 20 s by default.
   * A function is read at each «Открыть и вставить»: the host starts at
   * document_start, before the tab has a bootstrap, and the owner may change
   * the limit while the tab is open.
   */
  readonly navInsertTimeoutMs?: number | (() => number | undefined);
  /** The rail launcher's asks (2026-11-15, ui-design §3.13); absent — a launcher of the port's own, which nobody draws. */
  readonly launcher?: SiteLauncher;
  readonly onDiagnostic?: (diagnostic: HostDiagnostic) => void;
}

/** A consumer passed an input that breaks its contract schema: a programming error, not a host refusal. */
export class HostContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HostContractError';
  }
}

export interface ChatSpaceHostPort extends HostPort {
  /** Resolves once the first snapshot from MAIN was taken (or at once without a bridge). */
  readonly ready: Promise<void>;
  /** The identity writes are checked against now; null when there is none. */
  identity(): HostIdentity | null;
  /** «Проверить» (§6.2): re-reads MAIN's snapshot — page memory and DOM only, nothing of ChatSpace's network. */
  recheck(): Promise<ChatSpaceContractReport>;
  /** The flags and the receipt profiles of the bootstrap; resolves with the report they lead to. */
  configure(config: ChatSpaceLiveConfig): Promise<ChatSpaceContractReport>;
  /** ChatSpace's report has ChatSpace's shape (contracts 1.15.0: the report is parsed by its site). */
  probe(): ChatSpaceContractReport;
  /** 1.47.0: ChatSpace's port always has it; whether the page takes a file now, `fileAttach` says. */
  attachFile(intent: AttachIntent): Promise<AttachReceipt>;
  /** 2026-10-28: OnlyMonster's notes of the open chat's fan; ChatSpace's port always has them. */
  readonly fanNotes: FanNotesPort;
  /** 2026-10-31: who ChatSpace itself says is online («Онлайн» on OnlyFans); ChatSpace's port always has it. */
  readonly onlinePresence: OnlinePresencePort;
  /** 2026-11-01 (hub #955): the OnlyFans feed's light reads of ChatSpace (the poll); ChatSpace's port always has it. */
  readonly feedPoll: FeedPollPort;
  /**
   * 2026-10-28: slots of ours in the conversation header's actions row, right before ChatSpace's search button
   * (header-slot.ts): whether the row is there, its changes, and a closed root at an order of ours.
   */
  readonly header: ChatSpaceHeader;
  /**
   * 2026-11-15: what the person asked of the launcher at the bottom of ChatSpace's account rail (ui-design §3.13, the
   * same as Fansly's corner): the application's half serves it (host-kit launcher.ts).
   */
  readonly launcher: SiteLauncher;
}

/** The conversation header's slots as the port lends them (Fansly's header slots' API). */
export type ChatSpaceHeader = Pick<HeaderSlots, 'available' | 'onChange' | 'mount'>;

const keyOf = (chat: ChatRef): ChatKey => `${chat.host}:${chat.hostAccountId}:${chat.platformFanId}`;
/** The reads of page memory the port keeps a cache of (the bridge's own request names). */
type ReadKind = 'chatWindow' | 'fan' | 'listChats' | 'listAccounts';
const sameChat = (a: ChatRef | null | undefined, b: ChatRef | null | undefined): boolean => !!a && !!b && keyOf(a) === keyOf(b);
const rejected = (code: CgCode): InsertReceipt => ({ state: 'rejected', code });
const refusedAttach = (reason: AttachRefusal): AttachReceipt => ({ state: 'refused', reason });
/** A newest page cut to `limit` messages: what one asking for fewer than were read gets. */
const firstOf = (page: OpenChatPage, limit: number): OpenChatPage =>
  page.items.length <= limit ? page : { ...page, items: page.items.slice(0, limit), hasMore: true, cursor: page.items[limit - 1]?.platformMessageId ?? null };
/** How long a cached chat list counts as fresh before a read asks MAIN again (no timer). */
/** 2026-11-01: how long one page of a poll's list may take (OnlyMonster answers it like its own reads). */
const FEED_POLL_BRIDGE_MS = 15_000;
const LIST_FRESH_MS = 1000;
/** Fans of other chats kept for decoration. */
const FAN_CACHE = 200;
/** Time MAIN gets past a deferred insert's deadline to answer with its own outcome. */
const NAV_GRACE_MS = 1000;
/** Attempts answered `held` that are kept for a repeated command; any other answer is kept for the document's life. */
const COMMIT_MEMORY = 64;
/** Sends on their way that are followed for a profile change (§6.2); the oldest goes first. */
const FLYING_MAX = 64;
/** Sites of MAIN's guarded failures logged per document (MAIN has about thirty). */
const MAX_FAULT_SITES = 64;
/** The deadline a preflight carries: it has no ticket, and MAIN's preflight does not look at it. */
const PREFLIGHT_WINDOW_MS = 60_000;

export function createChatSpaceHostPort(options: ChatSpaceHostOptions): ChatSpaceHostPort {
  const { bridge, mounts, theme, redeem, validation } = options;
  const drafts = options.drafts ?? null;
  const navTimeout = (): number => {
    const option = options.navInsertTimeoutMs;
    const value = typeof option === 'function' ? option() : option;
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : BRIDGE_LIMITS.navInsertTimeoutDefaultMs;
  };
  const diag = (diagnostic: HostDiagnostic): void => options.onDiagnostic?.(diagnostic);
  const photoReport = (source: 'draft' | 'live') => (outcome: PhotoOutcome): void => diag({ event: 'ai-photo', detail: { source, outcome } });
  /** Whether the previews arrive whole (E1a): our own reads and the page's pictures, as outcomes and counts. */
  const previewFacts = createPreviewFacts();
  const onRead = (trace: ReadTrace, variant: PhotoVariant): void => {
    const fact = readFact(trace, variant);
    previewFacts.read(fact);
    diag({ event: 'photo-read', detail: { outcome: fact.outcome, variant, size: fact.size } });
  };
  const previewWatch = watchPreviews(options.win, (outcome) => {
    previewFacts.page(outcome);
    diag({ event: 'preview-page', detail: { outcome } });
  });
  let checking: Promise<readonly PhotoReadFact[]> | null = null;
  const clock = (): number => Date.now();

  let route: RouteState = { epoch: 0, name: 'other', account: null, chat: null };
  let hostLoginEpoch: string | null = null;
  /** The open chat's composer: MAIN's last report while it is of the route's chat; null otherwise (`syncComposer`). */
  let composer: ComposerState | null = null;
  /** MAIN's last composer report, whatever chat it is of. Kept: MAIN never repeats an unchanged one. */
  let reported: ComposerState | null = null;
  let accounts: readonly HostAccount[] = [];
  let wire: ContractWireInput | null = null;
  /** §6.2 `draftKey`: unchecked counts as fine; it turns `missing` when a non-empty draft has no key. */
  let draftKey: 'ok' | 'missing' = 'ok';
  let snapshotTaken = false;
  let disposed = false;
  /** The tap script is in the page and was not switched off. */
  let tap = false;
  /** MAIN itself said whether the tap runs (`flags`): a probe that comes later does not overrule it. */
  let tapKnown = false;
  let live: ChatSpaceLiveConfig | null = null;
  /** The bootstrap profile the loaded send-path modules match, and how; null — none. */
  let receiptProfile: ReceiptMatch | null = null;
  /** The last judgement said in the diagnostics; undefined — not judged (the flag is off). */
  let lastJudged: ReceiptMatch | null | undefined;
  /** The last judgement found a profile (kept while the flag is off: a send started before goes on). */
  let matched = false;
  const adapterVersion = options.adapterVersion ?? ADAPTER_VERSION;
  const sendListeners = new Map<string, Set<(view: SendAttemptView) => void>>();
  /** Attempts whose queue call was asked for, with their first answer. */
  const commits = new Map<string, Promise<PreviewSendCommit>>();
  /** The attempts answered `held`, oldest first: only these are ever forgotten. */
  const heldCommits: string[] = [];
  /**
   * Sends on their way — the queue call was asked for and no end was heard: null — MAIN has not answered yet; false —
   * in the queue, followed; true — said `uncertain` here because the receipt profile stopped matching (§6.2).
   */
  const flying = new Map<string, boolean | null>();
  /**
   * MAIN's guarded failures (decision X22) as last logged, by site. MAIN sends a site's count at 1, 2, 4, 8…; one is
   * logged when it at least doubled the last, so a page that forges the event adds at most a few records per site.
   */
  const faults = new Map<string, number>();
  /** 2026-10-28: slots of ours in the conversation header (header-slot.ts); their row's state is the `chatHeader` capability. */
  const header = createHeaderSlots(options.win.document, mounts.registry);
  let report: ChatSpaceContractReport = compute();
  const windows = new Map<ChatKey, ChatWindow | null>();
  const fans = new Map<ChatKey, HostFan | null>();
  const lists = new Map<string, { readonly items: readonly NavigationItem[]; readonly at: number }>();
  const inFlight = new Set<string>();
  /** Reads asked for while the same read was in flight: it runs once more afterwards. */
  const dirty = new Set<string>();
  /**
   * Reads whose last ask failed, by key. Like an answer — `null` included —, a failure stands until MAIN's state may
   * have changed: a getter does not ask again for it; a route, chat-cache or contract event does (`refreshOpenChat`,
   * `chatCache`), as it does for every read it touches.
   */
  const failedReads = new Set<string>();
  /** The run of identical failures of each kind of read: the log hears its 1st, 10th, 100th… one and how it ended. */
  const failing = new Map<ReadKind, { readonly failure: string; count: number }>();
  /** X54: the open chat's newest page from ChatSpace's API, the read of it in flight, and what drops them (`staleOpen`). */
  let openPage: { readonly key: ChatKey; readonly at: number; readonly limit: number; readonly page: OpenChatPage } | null = null;
  let openRead: { readonly key: ChatKey; readonly generation: number; readonly limit: number; readonly done: Promise<OpenChatRead> } | null = null;
  let openGeneration = 0;
  /** The chat's messages may have changed: no read started before serves a later caller or the cache. */
  const staleOpen = (chat?: ChatRef): void => {
    if (chat !== undefined && !sameChat(chat, route.chat)) return;
    openGeneration += 1;
    openPage = null;
  };

  const eventListeners = new Set<(event: HostEvent) => void>();
  const contractListeners = new Set<(report: HostContractReport) => void>();
  /** 2026-10-28: who hears that a fan's OnlyMonster notes changed (`fanNotes.onChanged`). */
  const noteListeners = new Set<(chat: ChatRef) => void>();
  const emit = (event: HostEvent): void => {
    for (const listener of [...eventListeners]) listener(event);
  };

  function compute(): ChatSpaceContractReport {
    return buildContractReport({
      wire,
      dom: { composerFrame: mounts.frameAnchor(), draftKey, theme: theme.anchor() },
      accountBound: Boolean(route.account?.platformAccountId),
      chatHeader: header.state(),
      adapterVersion,
      checkedAt: clock(),
      live: { tap, previewSend: live?.previewSend === true, receipt: receiptProfile !== null, receiptMatch: receiptProfile },
    });
  }
  const recompute = (): void => {
    const next = compute();
    if (sameReport(next, report)) return;
    const before = report;
    report = next;
    if (next.build !== before.build && before.build !== null) diag({ event: 'build-changed', detail: { from: before.build, to: next.build } });
    for (const listener of [...contractListeners]) listener(report);
  };

  const capability = (name: keyof HostContractReport['capabilities']): boolean => {
    const state = report.capabilities[name].state;
    return state === 'on' || state === 'degraded';
  };

  /**
   * §6.2: which approved profile the modules this page ALREADY loaded match —
   * read from the DOM and the resource timing, nothing is requested. Only
   * while the flag is on; the modules of a chat load with the first chat.
   */
  const refreshReceipt = (): void => {
    const judged = live?.previewSend ? matchReceiptProfile(receiptModules(loadedScriptUrls(options.win), options.win.location.origin), live.receiptProfiles, adapterVersion) : undefined;
    // Said once per change: which profile matched and how (a reviewed build or the «any build» sentinel), or that none
    // does while the flag is on.
    const same = judged === lastJudged || (!!judged && !!lastJudged && judged.profile === lastJudged.profile && judged.kind === lastJudged.kind);
    if (!same && judged !== undefined) diag({ event: 'receipt-profile', ...(judged === null ? { code: 'CG-SEND-RECEIPT' as const } : {}), detail: { profile: judged?.profile ?? null, kind: judged?.kind ?? null } });
    lastJudged = judged;
    receiptProfile = judged ?? null;
    if (judged === undefined) return;
    // §6.2: the modules changed in the middle of a send — what MAIN goes on to read of it is no longer the approved
    // path: `uncertain`, the custody stays, and the next X8 is closed by the capability. Only a send known to be in
    // the queue: one whose command MAIN has not answered yet may still turn out held.
    if (matched && judged === null) {
      for (const [attemptId, state] of flying) {
        if (state !== false) continue;
        flying.set(attemptId, true);
        diag({ event: 'x8-profile-lost', code: 'CG-SEND-UNCERTAIN' });
        for (const listener of [...(sendListeners.get(attemptId) ?? [])]) listener({ attemptId, state: 'uncertain', code: 'CG-SEND-UNCERTAIN' });
      }
    }
    matched = judged !== null;
  };

  // ── identity ──

  const identity = (): HostIdentity | null => {
    const documentEpoch = bridge?.documentEpoch ?? null;
    const account = route.account;
    if (!documentEpoch || !hostLoginEpoch || !account?.platformAccountId) return null;
    const current = composer && !composer.hidden && sameChat(composer.chat, route.chat) ? composer.instanceId : null;
    return {
      host: 'chatspace',
      documentEpoch,
      hostLoginEpoch,
      hostAccountId: account.hostAccountId,
      platformAccountId: account.platformAccountId,
      chat: route.chat,
      routeEpoch: route.epoch,
      composerInstanceId: current,
    };
  };

  // ── cache refresh (reads of page memory through MAIN) ──

  /**
   * A read failed. The log hears a run of the same failure of the same kind of read once — and its 10th, 100th…
   * time with the count —, not once per ask: a page that keeps answering the same way filled the log segment in two
   * seconds (fourth live check). `requestKind` is the bridge's own name of the read, a fixed word, never a text.
   */
  const readFailed = (kind: ReadKind, failure: string): void => {
    const run = failing.get(kind);
    if (run?.failure === failure) {
      run.count += 1;
      if (Number.isInteger(Math.log10(run.count))) diag({ event: 'read-failed', detail: { requestKind: kind, failure, repeats: run.count } });
      return;
    }
    failing.set(kind, { failure, count: 1 });
    diag({ event: 'read-failed', detail: { requestKind: kind, failure } });
  };
  /** A read answered: a run of failures of its kind is over — said, with its count, when it was more than one. */
  const readAnswered = (kind: ReadKind): void => {
    const run = failing.get(kind);
    if (run === undefined) return;
    failing.delete(kind);
    if (run.count > 1) diag({ event: 'read-recovered', detail: { requestKind: kind, failure: run.failure, repeats: run.count } });
  };

  /** One read per key at a time; asked again meanwhile, it runs once more when the first is done (a change is never lost). */
  const once = (key: string, kind: ReadKind, work: () => Promise<void>): void => {
    if (!bridge || disposed) return;
    if (inFlight.has(key)) {
      dirty.add(key);
      return;
    }
    inFlight.add(key);
    void work()
      .then(
        () => {
          failedReads.delete(key);
          readAnswered(kind);
        },
        (error: unknown) => {
          failedReads.add(key);
          readFailed(kind, error instanceof BridgeCallError ? error.failure : 'error');
        },
      )
      .finally(() => {
        inFlight.delete(key);
        if (dirty.delete(key)) once(key, kind, work);
      });
  };

  const refreshWindow = (chat: ChatRef): void =>
    once(`window:${keyOf(chat)}`, 'chatWindow', async () => {
      const window = await (bridge as MainBridgeClient).request('chatWindow', { acc: chat.hostAccountId, fan: chat.platformFanId, max: BRIDGE_LIMITS.maxSnapshotMessages });
      windows.clear();
      windows.set(keyOf(chat), window);
      if (sameChat(chat, route.chat)) emit({ type: 'chatCache', chat });
    });

  const refreshFan = (chat: ChatRef, announce: boolean): void =>
    once(`fan:${keyOf(chat)}`, 'fan', async () => {
      const fan = await (bridge as MainBridgeClient).request('fan', { acc: chat.hostAccountId, fan: chat.platformFanId });
      fans.delete(keyOf(chat));
      fans.set(keyOf(chat), fan);
      if (fans.size > FAN_CACHE) fans.delete(fans.keys().next().value as ChatKey);
      if (announce && sameChat(chat, route.chat)) emit({ type: 'chatCache', chat });
    });

  const refreshList = (hostAccountId: string): void =>
    once(`list:${hostAccountId}`, 'listChats', async () => {
      const items = await (bridge as MainBridgeClient).request('listChats', { acc: hostAccountId, limit: BRIDGE_LIMITS.maxArrayLength });
      lists.set(hostAccountId, { items, at: clock() });
    });

  const refreshOpenChat = (): void => {
    const chat = route.chat;
    if (!chat) return;
    if (capability('chatWindow')) refreshWindow(chat);
    if (capability('fan')) refreshFan(chat, true);
    if (capability('chatList')) refreshList(chat.hostAccountId);
  };

  /** The cached list is kept but no longer fresh: the next listCachedChats() reads it again (lazily, not on every cache change). */
  const staleList = (hostAccountId: string): void => {
    const cached = lists.get(hostAccountId);
    if (cached) lists.set(hostAccountId, { items: cached.items, at: Number.NEGATIVE_INFINITY });
  };

  const refreshAccounts = (): void =>
    once('accounts', 'listAccounts', async () => {
      accounts = await (bridge as MainBridgeClient).request('listAccounts', {});
      emit({ type: 'accounts', accounts });
      recompute();
    });

  // ── MAIN's state ──

  const setRoute = (next: RouteState, loginEpoch: string | null): void => {
    const moved = next.epoch !== route.epoch || !sameChat(next.chat, route.chat);
    route = next;
    hostLoginEpoch = loginEpoch;
    // The composer of the chat we left is no longer the open chat's (the dock leaves it too); MAIN reports the new one
    // a frame later — or has reported it already, its route event being the one that came late (`syncComposer`).
    syncComposer();
    if (moved) emit({ type: 'route', route });
    if (moved) refreshReceipt();
    if (moved) staleOpen();
    if (moved) syncHeader();
    recompute();
    refreshOpenChat();
  };

  /**
   * Looks for the conversation header's row (header-slot.ts) — on a route change, the open chat's composer coming or
   * going, a contract change, the dock moving; never per keystroke. With the open chat's composer reported, the
   * conversation is on the page: a row not found then is `missing`.
   */
  function syncHeader(): void {
    if (!disposed) header.sync(route.name === 'chat' && composer !== null);
  }

  /**
   * The open chat's composer from MAIN's last report and the route — whichever of the two came last. MAIN's route and
   * composer events are coalesced each on its own, there and in the bridge client (§5.3), so they can come in another
   * order than MAIN's own: after quick switches the composer of the chat MAIN came back to may come before a route
   * event of a chat it has already left, and MAIN sends that composer only once (an unchanged state is not repeated).
   * Dropping the report on that late route left the dock «copy only» over a field that was there (`pnpm perf`); kept,
   * it is the open chat's again as soon as the route of its chat comes.
   */
  const syncComposer = (): void => {
    const next = reported && sameChat(reported.chat, route.chat) ? reported : null;
    if (next === composer) return;
    const came = (next === null) !== (composer === null);
    composer = next;
    mounts.update(next);
    emit({ type: 'composer', composer: next });
    if (came) syncHeader();
  };

  const setComposer = (next: ComposerState | null): void => {
    reported = next;
    syncComposer();
  };

  const snapshot = async (): Promise<void> => {
    if (!bridge) return;
    const taken = await bridge.request('snapshot', {});
    snapshotTaken = true;
    wire = taken.contract;
    accounts = taken.accounts;
    setRoute(taken.route, taken.hostLoginEpoch);
    setComposer(taken.composer);
    emit({ type: 'accounts', accounts });
    recompute();
  };

  const onBridgeEvent = (event: BridgeEvent): void => {
    if (disposed) return;
    if (!snapshotTaken && event.t !== 'contract') void snapshot().catch(() => undefined);
    switch (event.t) {
      case 'route':
        return setRoute(event.payload.route, event.payload.hostLoginEpoch);
      case 'composer':
        setComposer(event.payload.state);
        return recompute();
      case 'accounts':
        return refreshAccounts();
      case 'chatCache': {
        const chat: ChatRef = { host: 'chatspace', hostAccountId: event.payload.acc, platformFanId: event.payload.fan };
        if (!sameChat(chat, route.chat)) return;
        // Our read of the open chat is stale only when its own messages moved: the account's chat list and fans move
        // with any fan's message, and a busy account would drop every read before a click could use it.
        if (event.payload.history) staleOpen(chat);
        if (capability('chatWindow')) refreshWindow(chat);
        if (capability('fan')) refreshFan(chat, true);
        staleList(chat.hostAccountId);
        return;
      }
      case 'contract': {
        wire = event.payload;
        const before = report;
        refreshReceipt();
        // The role's permissions may have come with it: a header button of ChatSpace's shows only with its permission.
        syncHeader();
        recompute();
        // An anchor came (its data landed after the route settled): what it feeds is read now, not at the next change.
        if (report !== before) refreshOpenChat();
        return;
      }
      // 2026-10-28: OnlyMonster's socket said a fan's notes changed (the tap script's word): whoever shows them reads again.
      case 'fanNotesChanged': {
        const chat: ChatRef = { host: 'chatspace', hostAccountId: event.payload.acc, platformFanId: event.payload.fan };
        for (const listener of [...noteListeners]) {
          try {
            listener(chat);
          } catch {
            // A listener's failure is its own; the next one still hears it.
          }
        }
        return;
      }
      // 2026-11-01 (hub #953): the OnlyFans feed, records of what the page received — the one event with messages' texts.
      case 'ofFeed':
        return emit({ type: 'onlyfansFeed', feed: { hostAccountId: event.payload.acc, creatorId: event.payload.creator, records: event.payload.records } });
      // Facts of the tap and the receipt observer: never coalesced, never with a message's text.
      case 'incoming': {
        const { acc, fan, msgId, ...rest } = event.payload;
        staleOpen({ host: 'chatspace', hostAccountId: acc, platformFanId: fan });
        return emit({ type: 'incoming', fact: { host: 'chatspace', hostAccountId: acc, platformFanId: fan, platformMessageId: msgId, ...rest, source: 'ws-tap' } });
      }
      case 'coverage':
        return emit({ type: 'coverage', coverage: { hostAccountId: event.payload.acc, state: event.payload.state, reason: event.payload.reason } });
      // 2026-11-01: ChatSpace's socket state and subscriptions (the always-on tab's report reads them).
      case 'socket':
        return emit({ type: 'socket', socket: { ...event.payload, subscribed: [...event.payload.subscribed] } });
      case 'humanSend': {
        const { acc, fan, ...rest } = event.payload;
        return emit({ type: 'humanSend', fact: { chat: { host: 'chatspace', hostAccountId: acc, platformFanId: fan }, ...rest } });
      }
      case 'pageSent': {
        const { acc, fan, cargo, ...rest } = event.payload;
        return emit({ type: 'pageSent', fact: { chat: { host: 'chatspace', hostAccountId: acc, platformFanId: fan }, ...cargo, ...rest } });
      }
      case 'previewSendState': {
        const view = event.payload.view;
        const voided = flying.get(view.attemptId) === true;
        if (view.state === 'sentObserved' || view.state === 'rejected' || view.state === 'uncertain') flying.delete(view.attemptId);
        // After the `uncertain` said here (§6.2) only the late linked pair may still speak (§6.7.7).
        if (voided && view.state !== 'sentObserved') return;
        for (const listener of [...(sendListeners.get(view.attemptId) ?? [])]) listener(view);
        return;
      }
      // The fuse of decision X25: X8 stays on; the logs hear it, the tab tells the background (which counts it).
      case 'previewSendFuse': {
        const fact = event.payload;
        diag({ event: 'x8-fuse', code: 'CG-SEND-FUSE', detail: { reason: fact.reason, where: fact.where, sentChars: fact.sentChars ?? null, seenChars: fact.seenChars ?? null } });
        return emit({ type: 'sendFuse', fuse: fact });
      }
      // A failure of our own MAIN code that its guard kept from the page: only the logs hear of it.
      case 'fault': {
        const { source, count } = event.payload;
        const last = faults.get(source);
        if ((last === undefined && faults.size >= MAX_FAULT_SITES) || count < 2 * (last ?? 0.5)) return;
        faults.set(source, count);
        return diag({ event: 'main-fault', code: 'CG-UNKNOWN', detail: { source, count } });
      }
    }
  };

  const unsubscribeBridge = bridge?.onEvent(onBridgeEvent) ?? (() => undefined);
  const unsubscribeTheme = theme.onChange(() => recompute());
  const unsubscribeMounts = mounts.onChange(() => {
    // The dock moved: the conversation it stands in was rendered, header and all.
    syncHeader();
    recompute();
  });
  const unsubscribeHeader = header.onChange(() => recompute());
  /**
   * ChatSpace rendered the open chat's composer again from new nodes and MAIN did not hear of it (it reads composers on
   * store events): it still names the old composer, whose nodes are gone, and a «Вставить» made with that identity would
   * be refused. The dock stands over the new nodes and MAIN stayed silent (mount.ts `onRenewed`), so MAIN is asked to
   * look again: asked for a snapshot, it finds the new composer, binds it to the chat by the same rule as ever — and
   * says it in its composer EVENT (runtime.ts). The answer itself is not taken: MAIN's state reaches this side by one
   * way only. MAIN never repeats an event equal to its last one, and it knows nothing of what an answer told — a
   * composer taken from an answer in the middle of a chat switch («none yet») stayed for good when MAIN, back on the
   * first chat, had nothing new to say: the dock was left «copy only» over a field that was there (CI, PR #16).
   * A read only: nothing of the insert's checks changes, here or in MAIN.
   */
  const unsubscribeRenewed = mounts.onRenewed(() => {
    if (bridge && !disposed) void bridge.request('snapshot', {}).catch(() => undefined);
  });
  /**
   * MAIN came after document_start (the extension was installed or updated
   * under an open tab): ChatSpace started without us, so the person is asked
   * to reload. Sticky: a subscriber that comes later still hears it.
   */
  let reloadNeeded = false;
  const noteLateStart = async (): Promise<void> => {
    const probe = await (bridge as MainBridgeClient).probe().catch(() => null);
    // The tap script leaves its handle at document_start. `configure` may have switched it off meanwhile, and once MAIN
    // has answered `flags` its word stands: a handle that is there does not mean the runtime got its live port.
    if (probe && !tapKnown && live?.wsTap !== false) {
      tap = probe.wsTap;
      recompute();
    }
    if (!probe || probe.readyStateAtStart === 'loading' || reloadNeeded) return;
    reloadNeeded = true;
    diag({ event: 'late-start', detail: { startReadyState: probe.readyStateAtStart } });
    emit({ type: 'reloadNeeded' });
  };
  const ready = bridge
    ? snapshot()
        .catch((error: unknown) => diag({ event: 'snapshot-failed', detail: { failure: error instanceof BridgeCallError ? error.failure : 'error' } }))
        .then(noteLateStart)
    : Promise.resolve();

  // ── the draft key (NEW-06) ──

  /** Learns whether ChatSpace still keeps the draft under its key; a non-empty draft without a key degrades draftRead. */
  const noteDraftKey = (chat: ChatRef, nonEmpty: boolean): void => {
    if (!drafts || !nonEmpty) return;
    const stored = readStoredDraft(drafts, chat);
    const next = stored.state === 'present' ? 'ok' : 'missing';
    if (next === draftKey) return;
    draftKey = next;
    recompute();
  };

  const verifyAgainstKey = (receipt: InsertReceipt, target: ChatRef, text: string, mode: 'replace' | 'append'): InsertReceipt => {
    if (receipt.state !== 'applied' || !drafts) return receipt;
    const agrees = storedDraftAgrees(readStoredDraft(drafts, target), text, mode);
    noteDraftKey(target, true);
    if (agrees !== false) return receipt;
    diag({ event: 'insert-key-disagrees', code: 'CG-INSERT-UNCERTAIN' });
    return { state: 'uncertain', code: 'CG-INSERT-UNCERTAIN' };
  };

  /** A refused or failed insert call → its receipt (BRIDGE_WRITE_FAILURES for one that may have run). */
  const insertFailure = (error: unknown): InsertReceipt => {
    if (!(error instanceof BridgeCallError) || error.executed === 'maybe') return WRITE_FAILURES.insertGuarded;
    if (error.failure === 'identity-mismatch' || error.failure === 'stale-document') return rejected('CG-INSERT-CHAT-CHANGED');
    return rejected(error.failure === 'not-ready' ? 'CG-HOST-NOT-READY' : 'CG-INSERT-FAILED');
  };

  // ── a file into the composer (1.47.0, voice notes) ──

  /** An attach of ours is on its way (one at a time; MAIN keeps the same rule). */
  let attaching = false;

  /**
   * What MAIN saw of an attach, checked against the chat's own draft key. Our file there — by its name, or an audio the
   * draft did not hold (ChatSpace takes the vault's medium when the vault holds that audio already) — is `attached`,
   * whatever MAIN said of a file it handed over. MAIN's `attached` while the key shows the draft without it is
   * `unknown`, never a second attach. A key that says nothing leaves MAIN's word.
   */
  const verifyAttach = (answer: AttachReceipt, chat: ChatRef, name: string, before: StoredMedia | null, started: number): AttachReceipt => {
    if (answer.state === 'refused' || !drafts) return answer;
    const after = readStoredMedia(drafts, chat);
    if (after.state !== 'present') return answer;
    const held = new Set(before?.state === 'present' ? before.medias.map((medium) => medium.id) : []);
    if (after.medias.some((medium) => medium.type === 'audio' && (medium.name === name || (medium.name === null && !held.has(medium.id))))) {
      return answer.state === 'attached' ? answer : { state: 'attached', ms: Math.max(0, clock() - started) };
    }
    if (answer.state !== 'attached') return answer;
    diag({ event: 'attach-key-disagrees', code: 'CG-VOICE-ATTACH-UNKNOWN' });
    return { state: 'unknown' };
  };

  // ── X8: the preview send (§6.7) ──

  /** The request as MAIN gets it (contracts MainSendRequestSchema): the host target, the text, the deadline — no binding, ticket or token. */
  const toMain = (req: PreviewSendRequest, expiresAt: number) => ({
    attemptId: req.attemptId,
    acc: req.target.chat.hostAccountId,
    fan: req.target.chat.platformFanId,
    platformAccountId: req.target.binding.platformAccountId,
    part: req.part,
    previewRevision: req.previewRevision,
    plainText: req.plainText,
    isAiGenerated: live?.markAiGenerated === true && req.isAiGenerated,
    checkpoint: req.checkpoint,
    ...(req.acceptFreshness === true ? { acceptFreshness: true as const } : {}),
    expiresAt,
    // X53: the vault media the part takes along go to MAIN as they are (MainSendRequest.media).
    ...(req.media === undefined ? {} : { media: req.media }),
  });

  /** What this side can refuse before MAIN is asked: the capability (flag, anchors, tap, receipt profile) and the host of the target. */
  const sendRefusal = (req: PreviewSendRequest): PreviewSendConditionCode | null => {
    refreshReceipt();
    recompute();
    if (req.target.chat.host !== 'chatspace') return 'CG-CONTEXT-CHANGED';
    const capability = report.capabilities.previewSend;
    if (capability.state === 'on') return null;
    const code = PREVIEW_SEND_CONDITION_CODES.find((known) => known === capability.code);
    return code ?? 'CG-SEND-HOST';
  };

  const commit = async (req: PreviewSendRequest, ticket: DispatchTicket): Promise<PreviewSendCommit> => {
    const refused = sendRefusal(req);
    if (refused || !bridge) return { state: 'held', code: refused ?? 'CG-SEND-HOST' };
    // A late command is held, never a late send (§6.7.11); MAIN checks the same deadline again.
    if (clock() >= ticket.expiresAt) return { state: 'held', code: 'CG-TIMEOUT' };
    flying.set(req.attemptId, null);
    if (flying.size > FLYING_MAX) flying.delete(flying.keys().next().value as string);
    try {
      // MAIN may wait for the account's queue to finish another chat's send, up to the ticket's deadline (send-port.ts).
      const answer = await bridge.request('previewSendCommit', { req: toMain(req, ticket.expiresAt) }, Math.max(0, ticket.expiresAt - clock()) + BRIDGE_LIMITS.callTimeoutMs);
      // Only a send that is in the queue is on its way; its end may have been heard already — then it is not put back.
      if (answer.state !== 'nativeEnqueued') flying.delete(req.attemptId);
      else if (flying.has(req.attemptId)) flying.set(req.attemptId, false);
      return answer;
    } catch (error) {
      flying.delete(req.attemptId);
      if (!(error instanceof BridgeCallError) || error.executed === 'maybe') {
        diag({ event: 'x8-commit-lost', code: 'CG-SEND-UNCERTAIN', detail: { failure: error instanceof BridgeCallError ? error.failure : 'error' } });
        return WRITE_FAILURES.previewSendCommit;
      }
      return { state: 'held', code: error.failure === 'stale-document' ? 'CG-CONTEXT-CHANGED' : 'CG-SEND-HOST' };
    }
  };

  const sendPort: PreviewSendPort = {
    async preflight(req: PreviewSendRequest): Promise<PreviewSendPreflight> {
      if (!(await validation()).isPreviewSendRequest(req)) throw new HostContractError('preflight() takes a PreviewSendRequest');
      const refused = sendRefusal(req);
      if (refused || !bridge) return { ok: false, code: refused ?? 'CG-SEND-HOST' };
      try {
        return await bridge.request('previewSendPreflight', { req: toMain(req, clock() + PREFLIGHT_WINDOW_MS) });
      } catch {
        return { ok: false, code: 'CG-SEND-HOST' };
      }
    },
    async commit(req: PreviewSendRequest, ticket: DispatchTicket): Promise<PreviewSendCommit> {
      const check = await validation();
      if (!check.isPreviewSendRequest(req) || !check.isDispatchTicket(ticket) || ticket.attemptId !== req.attemptId) throw new HostContractError('commit() takes a PreviewSendRequest and the ticket of the same attempt');
      // One command per attempt, ever: a repeat gets the first answer and reaches neither MAIN nor the queue again.
      let first = commits.get(req.attemptId);
      if (!first) {
        commits.set(req.attemptId, (first = commit(req, ticket)));
        // Only «held» is ever forgotten, the oldest first (as in MAIN): an attempt that may have reached the queue stays.
        void first.then((answer) => {
          if (answer.state === 'held' && heldCommits.push(req.attemptId) > COMMIT_MEMORY) commits.delete(heldCommits.shift() as string);
        });
      }
      return first;
    },
    onState(attemptId: string, cb: (view: SendAttemptView) => void): Unsubscribe {
      const set = sendListeners.get(attemptId) ?? new Set<(view: SendAttemptView) => void>();
      sendListeners.set(attemptId, set);
      set.add(cb);
      return () => {
        set.delete(cb);
        if (set.size === 0) sendListeners.delete(attemptId);
      };
    },
  };

  /**
   * 1.30.0 (X53): one read of a preview's media picker (MediaPort). The bridge checked MAIN's answer against the union
   * of the four kinds; `kind` keeps only the one this request asks for. Never rejects.
   */
  const mediaRead = <T>(request: MediaRequest, kind: (value: object) => boolean): Promise<MediaRead<T>> => {
    if (!bridge || disposed) return Promise.resolve({ ok: false, reason: 'unavailable', status: null });
    return bridge.request('media', request, MEDIA_LIMITS.bridgeMs).then(
      (answer): MediaRead<T> =>
        !answer.ok ? { ok: false, reason: answer.failure, status: answer.status } : kind(answer.value) ? { ok: true, value: answer.value as T } : { ok: false, reason: 'invalid', status: null },
      (): MediaRead<T> => ({ ok: false, reason: 'unavailable', status: null }),
    );
  };

  // ── OnlyMonster's notes of the open chat's fan (2026-10-28) ──

  const notesFailed = (failure: FanNotesFailed['failure']): FanNotesFailed => ({ ok: false, failure, status: null });
  /** Another chat than the route's, or no MAIN: nothing is asked. */
  const notesRefusal = (chat: ChatRef): FanNotesFailed | null => (!sameChat(chat, route.chat) ? notesFailed('not-open') : !bridge || disposed ? notesFailed('unavailable') : null);
  /**
   * A notes request that got no answer. Refused by MAIN before anything ran — not done (`not-open` for another chat on
   * the route by then). Else a write may have run: `unknown` (BRIDGE_WRITE_FAILURES), never sent again; a read is
   * `unavailable`.
   */
  const notesLost = (error: unknown, write: boolean): FanNotesFailed => {
    if (error instanceof BridgeCallError && error.executed === 'no') return notesFailed(error.failure === 'identity-mismatch' || error.failure === 'stale-document' ? 'not-open' : 'unavailable');
    if (!write) return notesFailed('unavailable');
    diag({ event: 'fan-note-lost', detail: { failure: error instanceof BridgeCallError ? error.failure : 'error' } });
    return WRITE_FAILURES.createFanNote;
  };
  /** What a write may not carry: a note or an id outside the contract (FAN_NOTES_LIMITS, the patterns) — nothing is asked. */
  const notesInput = async (input: OmFanNoteInput | null, noteId: string | null): Promise<FanNotesFailed | null> => {
    try {
      const check = await validation();
      return (input === null || check.isFanNoteInput(input)) && (noteId === null || check.isFanNoteId(noteId)) ? null : notesFailed('input');
    } catch {
      return notesFailed('unavailable');
    }
  };
  /** Only the three keys of a note cross to MAIN (it refuses any other). */
  const noteWire = (input: OmFanNoteInput): OmFanNoteInput => ({ title: input.title, text: input.text, color: input.color });

  /**
   * 2026-10-31: who ChatSpace itself says is online. `seen` — its own poll's word from the page's memory (MAIN requests
   * nothing); `probe` — one `fans-online` read about the fans the hub lent the page's probe for (MAIN asks only while the
   * page is on screen). Each resolves, never rejects: a lost answer is `unavailable`, and nothing is asked again here.
   */
  const onlinePresence: OnlinePresencePort = {
    async seen(hostAccountId) {
      if (!bridge || disposed) return { ok: false, reason: 'unavailable' };
      return bridge.request('onlineSeen', { acc: hostAccountId }, ONLINE_SOURCE_LIMITS.seenBridgeMs).then(
        (answer): OnlineSeenRead => ({ ok: true, fans: answer.fans }),
        (): OnlineSeenRead => ({ ok: false, reason: 'unavailable' }),
      );
    },
    async probe(hostAccountId, fanRefs) {
      if (fanRefs.length === 0 || fanRefs.length > ONLINE_SOURCE_LIMITS.probeMax) throw new HostContractError('onlinePresence.probe: 1…probeMax fans');
      if (!bridge || disposed) return { ok: false, reason: 'unavailable', status: null };
      return bridge.request('onlineProbe', { acc: hostAccountId, fans: [...fanRefs] }, ONLINE_SOURCE_LIMITS.probeBridgeMs).then(
        (answer): OnlineProbeRead => (answer.ok ? { ok: true, online: answer.online, timedOut: answer.timedOut, at: answer.at } : { ok: false, reason: answer.failure, status: answer.status }),
        (): OnlineProbeRead => ({ ok: false, reason: 'unavailable', status: null }),
      );
    },
  };

  /**
   * 2026-11-01 (the owner's `ofPoll`, hub #955): one page of a list ChatSpace itself reads — its new-subscriber
   * notifications or its sales ledger — with the page's own session; what it brings goes to the hub through the feed.
   * Resolves, never rejects: a lost answer is `unavailable`, and nothing is asked again here.
   */
  const feedPoll: FeedPollPort = {
    async read(hostAccountId, list, cursor) {
      if (!bridge || disposed) return { ok: false, reason: 'unavailable', status: null };
      return bridge.request('feedPoll', { acc: hostAccountId, list, ...(cursor === null ? {} : { cursor }) }, FEED_POLL_BRIDGE_MS).then(
        (answer): FeedPollRead => (answer.ok ? { ok: true, refs: answer.refs, hasMore: answer.hasMore, next: answer.next, oldestAt: answer.oldestAt } : { ok: false, reason: answer.failure, status: answer.status }),
        (): FeedPollRead => ({ ok: false, reason: 'unavailable', status: null }),
      );
    },
  };

  const fanNotes: FanNotesPort = {
    async list(chat) {
      const refused = notesRefusal(chat);
      if (refused || !bridge) return refused ?? notesFailed('unavailable');
      return bridge.request('fanNotes', { acc: chat.hostAccountId, fan: chat.platformFanId }, FAN_NOTES_LIMITS.bridgeMs).catch((error: unknown) => notesLost(error, false));
    },
    async create(chat, input) {
      const refused = notesRefusal(chat) ?? (await notesInput(input, null));
      if (refused || !bridge) return refused ?? notesFailed('unavailable');
      return bridge.request('createFanNote', { acc: chat.hostAccountId, fan: chat.platformFanId, note: noteWire(input) }, FAN_NOTES_LIMITS.bridgeMs).catch((error: unknown) => notesLost(error, true));
    },
    async update(chat, noteId, input) {
      const refused = notesRefusal(chat) ?? (await notesInput(input, noteId));
      if (refused || !bridge) return refused ?? notesFailed('unavailable');
      return bridge
        .request('updateFanNote', { acc: chat.hostAccountId, fan: chat.platformFanId, noteId, note: noteWire(input) }, FAN_NOTES_LIMITS.bridgeMs)
        .catch((error: unknown) => notesLost(error, true));
    },
    async remove(chat, noteId) {
      const refused = notesRefusal(chat) ?? (await notesInput(null, noteId));
      if (refused || !bridge) return refused ?? notesFailed('unavailable');
      return bridge.request('deleteFanNote', { acc: chat.hostAccountId, fan: chat.platformFanId, noteId }, FAN_NOTES_LIMITS.bridgeMs).catch((error: unknown) => notesLost(error, true));
    },
    onChanged(listener): Unsubscribe {
      noteListeners.add(listener);
      return () => {
        noteListeners.delete(listener);
      };
    },
  };

  const port: ChatSpaceHostPort = {
    kind: 'chatspace',
    platform: 'onlyfans',
    /** X8; non-null only while the capability is on. */
    get previewSend(): PreviewSendPort | null {
      return !disposed && report.capabilities.previewSend.state === 'on' ? sendPort : null;
    },
    ready: ready.then(() => undefined),
    identity,

    probe: () => report,
    onContract(cb): Unsubscribe {
      contractListeners.add(cb);
      return () => {
        contractListeners.delete(cb);
      };
    },
    current(): HostSnapshot {
      return { kind: 'chatspace', identity: identity(), route, composer, accounts, contract: report, mounts: mounts.points(), theme: theme.current() };
    },
    subscribe(cb): Unsubscribe {
      eventListeners.add(cb);
      if (reloadNeeded) queueMicrotask(() => eventListeners.has(cb) && cb({ type: 'reloadNeeded' }));
      return () => {
        eventListeners.delete(cb);
      };
    },
    async recheck() {
      if (bridge) await snapshot().catch(() => undefined);
      mounts.refresh();
      refreshReceipt();
      recompute();
      return report;
    },
    async configure(config: ChatSpaceLiveConfig) {
      live = config;
      refreshReceipt();
      // MAIN's latch follows the flag at once (§6.7.11); `wsTap: false` switches the tap off for this document.
      tap = bridge
        ? await bridge
            .request('flags', { wsTap: config.wsTap, previewSend: config.previewSend, attribution: config.attribution === true, ofFeed: config.onlyfansFeed === true, ...(config.signInEpoch === undefined ? {} : { signInEpoch: config.signInEpoch }) })
            .then((flags) => flags.wsTap, () => false)
        : false;
      tapKnown = true;
      recompute();
      return report;
    },

    async readDraft(expected: HostIdentity): Promise<DraftSnapshot> {
      if (!bridge) throw new BridgeCallError('not-ready', 'readDraft');
      const draft = await bridge.request('readDraft', { expected });
      if (expected.chat) noteDraftKey(expected.chat, draft.plainText.trim() !== '');
      return { identity: { ...expected, composerInstanceId: draft.composerInstanceId }, revision: draft.revision, plainText: draft.plainText, provenance: draft.provenance, digest: draft.digest };
    },

    async readVisibleTail(expected: HostIdentity, max: number): Promise<LiveTextTail | null> {
      if (!bridge || report.capabilities.freshText.state !== 'on' || max < 1) return null;
      try {
        // Never more than the hub takes (60): MAIN builds less and the answer stays far below the frame limit.
        const tail = await bridge.request('readTail', { expected, max: Math.min(Math.floor(max), LIVE_TEXT_LIMITS.maxItems) });
        const messages = tail?.messages.slice(-Math.min(Math.floor(max), LIVE_TEXT_LIMITS.maxItems)) ?? [];
        return tail && messages.length > 0 ? { capturedAt: tail.capturedAt, messages } : null;
      } catch {
        return null;
      }
    },

    diagnostics() {
      return Promise.resolve({ observedAt: clock(), companion: null, mainAvailable: bridge !== null, counters: {}, previews: previewFacts.snapshot() });
    },

    /** One check at a time: a second click hears the same answer. */
    checkPreviews(): Promise<readonly PhotoReadFact[]> {
      if (disposed) return Promise.resolve([]);
      checking ??= checkPreviews({ win: options.win, fetchPhoto: chatSpaceCdnFetch(options.win) }, previewWatch.onScreen(PREVIEW_CHECK_LIMITS.reads))
        .catch((): PhotoReadFact[] => [])
        .finally(() => {
          checking = null;
        });
      return checking;
    },

    /** The photos of the open chat the page shows, drawn from OnlyMonster's media proxy (it lets the page read them). */
    async loadImages(refs: readonly LiveImageRef[], wait: { readonly waitMs: number }): Promise<readonly LiveImage[]> {
      if (disposed || refs.length === 0) return [];
      const select = photoReader(options.win, wait.waitMs, onRead);
      const report = photoReport('live');
      for (let i = LIVE_IMAGE_LIMITS.maxImages; i < refs.length; i++) report('limit_skipped');
      return drawLiveImages(refs, async (url, variant) => select(url, report, variant)?.() ?? null).catch(() => []);
    },

    /** Read only the target chat's draft key, even if the person has already changed chats. */
    async readDraftMedia(expected: HostIdentity, wait: { readonly waitMs: number }): Promise<DraftMedia | null> {
      const chat = expected.chat;
      if (disposed || !drafts || !chat) return null;
      const view = readDraftMediaView(drafts, chat);
      if (view === null) return null;
      const select = photoReader(options.win, wait.waitMs, onRead);
      const report = photoReport('draft');
      const onLimit = () => report('limit_skipped');
      const media = view.items.slice(0, DRAFT_MEDIA_LIMITS.itemsMax).map((item) => {
        // Video covers and GIFs can still have pictures, but they are not draft photos.
        return item.type === 'photo'
          ? { ...item, draw: select(item.imageUrl, report), onLimit }
          : { ...item, draw: select(item.imageUrl) };
      });
      return composerMedia(new Date(clock()).toISOString(), view.priceUsd, media).catch(() => null);
    },

    async openChatMessages(chat: ChatRef, options: OpenChatReadOptions): Promise<OpenChatRead> {
      const { limit, cursor } = options;
      if (!Number.isInteger(limit) || limit < 1 || limit > OPEN_CHAT_LIMITS.pageMax || (cursor !== undefined && !/^[1-9]\d{0,29}$/.test(cursor))) {
        throw new HostContractError('openChatMessages: limit 1…pageMax, cursor a native id');
      }
      if (!sameChat(chat, route.chat)) return { ok: false, reason: 'not-open', status: null };
      if (!bridge || disposed) return { ok: false, reason: 'unavailable', status: null };
      const key = keyOf(chat);
      const newest = cursor === undefined;
      if (newest && openPage?.key === key && openPage.limit >= limit && clock() - openPage.at < (options.maxAgeMs ?? OPEN_CHAT_LIMITS.cacheMs)) {
        return { ok: true, page: firstOf(openPage.page, limit), cached: true };
      }
      if (newest && openRead?.key === key && openRead.generation === openGeneration && openRead.limit >= limit) {
        const read = await openRead.done;
        return read.ok ? { ...read, page: firstOf(read.page, limit) } : read;
      }
      const generation = openGeneration;
      /** A settled read serves no later caller: the cache does, or a new request. */
      const settled = (read: OpenChatRead): OpenChatRead => {
        if (openRead?.done === done) openRead = null;
        return read;
      };
      const done: Promise<OpenChatRead> = bridge.request('openChatMessages', { acc: chat.hostAccountId, fan: chat.platformFanId, limit, ...(newest ? {} : { cursor }) }, OPEN_CHAT_LIMITS.bridgeMs).then(
        (answer) => {
          if (!answer.ok) return settled({ ok: false, reason: answer.failure, status: answer.status });
          // Kept only while nothing of the chat moved since the read started: a later message may be missing from it.
          if (newest && generation === openGeneration && sameChat(chat, route.chat)) openPage = { key, at: clock(), limit, page: answer.page };
          return settled({ ok: true, page: answer.page, cached: false });
        },
        (error: unknown) => settled({ ok: false, reason: error instanceof BridgeCallError && error.failure === 'identity-mismatch' ? 'not-open' : 'unavailable', status: null }),
      );
      if (newest) openRead = { key, generation, limit, done };
      return done;
    },

    /** The open chat as ChatSpace has it loaded: no request, so nothing is kept or shared here. */
    async cachedChatMessages(chat: ChatRef, limit: number): Promise<OpenChatPage | null> {
      if (!Number.isInteger(limit) || limit < 1 || limit > OPEN_CHAT_LIMITS.pageMax) throw new HostContractError('cachedChatMessages: limit 1…pageMax');
      if (!sameChat(chat, route.chat) || !bridge || disposed) return null;
      return bridge.request('cachedChatMessages', { acc: chat.hostAccountId, fan: chat.platformFanId, limit }).then(
        (page) => page,
        () => null,
      );
    },

    async chatReadState(chat: ChatRef, username: string): Promise<ChatReadRead> {
      if (username.length === 0 || username.length > CHAT_READ_LIMITS.usernameMax) throw new HostContractError('chatReadState: a username of 1…usernameMax characters');
      if (!bridge || disposed) return { ok: false, reason: 'unavailable' };
      return bridge.request('chatReadState', { acc: chat.hostAccountId, fan: chat.platformFanId, username }, CHAT_READ_LIMITS.bridgeMs).then(
        (answer): ChatReadRead => (answer.ok ? { ok: true, last: answer.last, ...(answer.raced ? { raced: true as const } : {}) } : { ok: false, reason: answer.failure }),
        (): ChatReadRead => ({ ok: false, reason: 'unavailable' }),
      );
    },

    fanNotes,
    onlinePresence,
    feedPoll,
    header: { available: header.available, onChange: header.onChange, mount: header.mount },
    launcher: options.launcher ?? createSiteLauncher(theme),

    media: {
      folders: (hostAccountId, offset) => mediaRead<MediaFoldersPage>({ of: 'folders', acc: hostAccountId, offset }, (value) => 'items' in value),
      items: (hostAccountId, folder, offset) => mediaRead<MediaItemsPage>({ of: 'items', acc: hostAccountId, folder, offset }, (value) => 'items' in value),
      fanStates: (chat, ids) => mediaRead<readonly MediaFanState[]>({ of: 'states', acc: chat.hostAccountId, fan: chat.platformFanId, ids: [...ids] }, Array.isArray),
      tags: (hostAccountId, ids) => mediaRead<MediaTags>({ of: 'tags', acc: hostAccountId, ids: [...ids] }, (value) => 'users' in value),
    },

    /** `max` does not narrow the window: it covers what ChatSpace has loaded, up to the snapshot limit (ui-contract.md п. 11). */
    chatWindow(chat: ChatRef): ChatWindow | null {
      if (!sameChat(chat, route.chat)) return null;
      const cached = windows.get(keyOf(chat));
      // Never asked, or the last ask failed and nothing of MAIN's state has moved since: asked once, not per call.
      if (cached === undefined && capability('chatWindow') && !failedReads.has(`window:${keyOf(chat)}`)) refreshWindow(chat);
      return cached ?? null;
    },

    /** A `null` MAIN answered («ChatSpace holds no such fan yet») is kept like any answer until its state moves. */
    fan(chat: ChatRef): HostFan | null {
      const cached = fans.get(keyOf(chat));
      if (cached === undefined && capability('fan') && !failedReads.has(`fan:${keyOf(chat)}`)) refreshFan(chat, false);
      return cached ?? null;
    },

    listCachedChats(hostAccountId: string, limit: number): readonly NavigationItem[] {
      const cached = lists.get(hostAccountId);
      if ((!cached || clock() - cached.at > LIST_FRESH_MS) && capability('chatList')) refreshList(hostAccountId);
      return cached ? cached.items.slice(0, Math.max(0, limit)) : [];
    },

    listCachedAccounts: () => accounts,

    async insert(intent: InsertIntent): Promise<InsertReceipt> {
      const check = await validation();
      if (!check.isInsertIntent(intent) || intent.expected.kind !== 'open') throw new HostContractError('insert() takes an open InsertIntent with its cause; a deferred one rides navigate()');
      const expected = intent.expected;
      const insertCapability = report.capabilities.insert;
      if (insertCapability.state === 'off' || insertCapability.state === 'contractBroken') return rejected(insertCapability.code ?? 'CG-HOST-COMPOSER-MISSING');
      const current = identity();
      if (!bridge || !current) return rejected('CG-HOST-NOT-READY');
      // §6.4 п. 1 on this side; MAIN repeats all of it in the one synchronous step before the write.
      if (
        !sameChat(current.chat, intent.target) ||
        current.documentEpoch !== expected.documentEpoch ||
        current.routeEpoch !== expected.routeEpoch ||
        current.composerInstanceId !== expected.composerInstanceId
      ) {
        return rejected('CG-INSERT-CHAT-CHANGED');
      }
      if (!composer?.ready) return rejected('CG-HOST-COMPOSER-MISSING');
      if (clock() > intent.expiresAt) return rejected('CG-INSERT-FAILED');
      if (!(await redeem({ kind: 'insert', actionToken: intent.cause.actionToken, intentId: intent.intentId }))) return rejected('CG-INSERT-FAILED');
      const { cause: _cause, ...insertWire } = intent;
      let receipt: InsertReceipt;
      try {
        receipt = await bridge.request('insertGuarded', { intent: insertWire });
      } catch (error) {
        receipt = insertFailure(error);
      }
      if (receipt.state === 'uncertain' && receipt.code === 'CG-INSERT-MISPLACED') diag({ event: 'insert-misplaced', code: receipt.code });
      return verifyAgainstKey(receipt, intent.target, intent.text, intent.mode);
    },

    /**
     * 1.47.0: the voice note's MP3 into the open chat's composer. Refused before the token is spent: another chat,
     * document or composer than the intent's (`identity`), the capability off (`anchor-missing`), the draft key showing
     * an audio, a GIF or 40 media — or an attach of ours still on its way (`busy`). Then the token, then MAIN, once: an
     * answer lost on the way is `unknown`, never a second drop.
     */
    async attachFile(intent: AttachIntent): Promise<AttachReceipt> {
      if (!(await validation()).isAttachIntent(intent)) throw new HostContractError('attachFile() takes an AttachIntent with its cause: an MP3 named <uuid>.mp3 of at most ATTACH_LIMITS.maxBytes');
      const { expected, file } = intent;
      const chat = expected.chat;
      const current = identity();
      if (
        !bridge ||
        !current ||
        !chat ||
        !sameChat(current.chat, chat) ||
        current.documentEpoch !== expected.documentEpoch ||
        current.routeEpoch !== expected.routeEpoch ||
        current.composerInstanceId === null ||
        current.composerInstanceId !== expected.composerInstanceId
      ) {
        return refusedAttach('identity');
      }
      if (!capability('fileAttach')) return refusedAttach('anchor-missing');
      const before = drafts ? readStoredMedia(drafts, chat) : null;
      const full = before?.state === 'present' && (before.gif || before.medias.length >= MEDIA_LIMITS.maxMedia || before.medias.some((medium) => medium.type === 'audio'));
      if (full || attaching) return refusedAttach('busy');
      attaching = true;
      try {
        if (!(await redeem({ kind: 'insert', actionToken: intent.cause.actionToken, intentId: intent.intentId }))) return refusedAttach('cause');
        const started = clock();
        let answer: AttachReceipt;
        try {
          answer = await bridge.request('attachFile', { intentId: intent.intentId, expected, file }, ATTACH_LIMITS.bridgeMs);
        } catch (error) {
          if (error instanceof BridgeCallError && error.executed === 'no') answer = refusedAttach(error.failure === 'identity-mismatch' || error.failure === 'stale-document' ? 'identity' : 'anchor-missing');
          else {
            diag({ event: 'attach-lost', code: 'CG-VOICE-ATTACH-UNKNOWN', detail: { failure: error instanceof BridgeCallError ? error.failure : 'error' } });
            answer = WRITE_FAILURES.attachFile;
          }
        }
        return verifyAttach(answer, chat, file.name, before, started);
      } finally {
        attaching = false;
      }
    },

    async focusComposer(expected: HostIdentity): Promise<boolean> {
      if (!bridge) return false;
      try {
        return (await bridge.request('focus', { expected })).focused;
      } catch {
        return false;
      }
    },

    // ChatSpace's `chat` route: the account and the fan name it, whichever tab asks (keyboard.ts).
    chatPath: (target) => Promise.resolve(`/accounts/${target.hostAccountId}/chats/${target.platformFanId}`),
    async navigate(intent: NavigationIntent, options: NavigateOptions = {}): Promise<NavigationReceipt> {
      const check = await validation();
      if (!check.isNavigationIntent(intent)) throw new HostContractError('navigate() takes a NavigationIntent with its cause');
      const then = intent.thenInsert;
      const failed = (code: CgCode): NavigationReceipt => ({ state: 'failed', code, insert: then ? rejected(code) : null });
      if (!bridge || !capability('navigate')) return failed('CG-NAV-FAILED');
      if (!(await redeem({ kind: 'navigate', actionToken: intent.cause.actionToken, intentId: intent.intentId }))) return failed('CG-NAV-FAILED');
      // The chat still opens, but its insert is refused now instead of waiting out its deadline in MAIN: copy only (the insert
      // capability is off), or the insert was canceled already (§6.5: sign-out, persona or binding change, the preview closed).
      const insertCapability = report.capabilities.insert;
      const skipped: CgCode | null =
        options.signal?.aborted === true
          ? 'CG-INSERT-CANCELED'
          : insertCapability.state === 'off' || insertCapability.state === 'contractBroken'
            ? (insertCapability.code ?? 'CG-HOST-COMPOSER-MISSING')
            : null;
      // MAIN waits for the composer until the insert's own deadline: never later than this side waits for MAIN's answer, or the
      // insert could land after the person was told it timed out.
      const navTimeoutMs = navTimeout();
      const thenInsert = then && !skipped ? { ...then, expiresAt: Math.max(then.createdAt + 1, Math.min(then.expiresAt, clock() + navTimeoutMs)) } : undefined;
      const timeoutMs = thenInsert ? Math.min(Math.max(0, thenInsert.expiresAt - clock()), navTimeoutMs) + NAV_GRACE_MS : navTimeoutMs;
      // Canceled while MAIN waits for the composer: MAIN drops the insert unless it was written already; the receipt tells which.
      const signal = thenInsert ? options.signal : undefined;
      const onAbort = (): void => {
        if (thenInsert) void bridge.request('cancelInsert', { intentId: thenInsert.intentId }).catch(() => undefined);
      };
      signal?.addEventListener('abort', onAbort, { once: true });
      let receipt: NavigationReceipt;
      try {
        receipt = await bridge.request(
          'navigate',
          { intent: { intentId: intent.intentId, acc: intent.target.hostAccountId, fan: intent.target.platformFanId, ...(thenInsert ? { thenInsert } : {}) } },
          timeoutMs,
        );
      } catch (error) {
        if (error instanceof BridgeCallError && error.executed === 'no') return failed('CG-NAV-FAILED');
        return { ...WRITE_FAILURES.navigate, insert: then ? (skipped ? rejected(skipped) : WRITE_FAILURES.navigate.insert) : null };
      } finally {
        signal?.removeEventListener('abort', onAbort);
      }
      if (then && skipped) return { ...receipt, insert: rejected(skipped) };
      if (then && receipt.insert && intent.target.platformFanId) {
        const target: ChatRef = { host: 'chatspace', hostAccountId: intent.target.hostAccountId, platformFanId: intent.target.platformFanId };
        return { ...receipt, insert: verifyAgainstKey(receipt.insert, target, then.text, then.mode) };
      }
      return receipt;
    },

    /** §6.7.5: MAIN takes it in one synchronous step; null — no tap, no bridge: the result can be inserted, never sent. */
    async checkpoint(chat: ChatRef): Promise<FreshnessCheckpoint | null> {
      if (!bridge) return null;
      try {
        return await bridge.request('checkpoint', { acc: chat.hostAccountId, fan: chat.platformFanId });
      } catch {
        return null;
      }
    },

    mounts: (): MountPoints => mounts.points(),
    onMounts: (cb): Unsubscribe => mounts.onChange(cb),
    theme: (): HostTheme => theme.current(),
    onTheme: (cb): Unsubscribe => theme.onChange(cb),

    dispose() {
      disposed = true;
      unsubscribeBridge();
      unsubscribeTheme();
      unsubscribeMounts();
      unsubscribeRenewed();
      unsubscribeHeader();
      eventListeners.clear();
      contractListeners.clear();
      sendListeners.clear();
      noteListeners.clear();
      previewWatch.dispose();
      header.dispose();
      mounts.dispose();
      theme.dispose();
    },
  };
  return port;
}
