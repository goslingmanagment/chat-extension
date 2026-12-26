// MAIN ↔ isolated bridge (architecture.md §5.3), the per-type half: payload
// and answer schemas of every request, payload schemas of every event, and
// the full discriminated frames. The type lists, the guard and the envelopes
// are in bridge.ts.
//
// The isolated world never sends hub data or tokens to MAIN: only the text to
// insert or send and one-time ids (§14). Hence the *Wire shapes below, which
// strip hub bindings, hub tickets and action tokens from the §5.2 intents.

import * as z from 'zod/mini';

import { BRIDGE_PROTOCOL_VERSION, BridgeRequestIdSchema, BridgeResponseSchema, MainProbeSchema, type FromMainType, type ToMainType } from './bridge';
import { ONLYFANS_FEED_MAX_RECORDS, ONLYFANS_POLL_LISTS, OnlyfansFeedRecordSchema } from './hub/onlyfans-feed';
import {
  ATTACH_REFUSALS,
  AnchorIdSchema,
  ChatReadAnswerSchema,
  ChatWindowSchema,
  ComposerStateSchema,
  FanNoteRemoveAnswerSchema,
  FanNotesAnswerSchema,
  FanNoteWriteAnswerSchema,
  HostFanSchema,
  InsertReceiptSchema,
  OmFanNoteInputSchema,
  OmNoteIdSchema,
  OnlineProbeAnswerSchema,
  FeedPollAnswerSchema,
  OnlineSeenAnswerSchema,
  OpenChatAnswerSchema,
  OpenChatPageSchema,
  InsertWireSchema,
  NavigationItemSchema,
  NavigationReceiptSchema,
  RouteStateSchema,
  SendCargoSchema,
  SentDraftSchema,
  TailSnapshotSchema,
  thenInsertFits,
} from './host';
import { DraftProvenanceSchema, HostAccountSchema, HostIdentitySchema, PartRefSchema } from './ids';
import { ATTACH_LIMITS, BRIDGE_LIMITS, CHAT_READ_LIMITS, ONLINE_SOURCE_LIMITS, OPEN_CHAT_LIMITS, SEND_LIMITS } from './limits';
import { MediaAnswerSchema, MediaRequestSchema } from './media';
import { SendMediaSchema } from './send-media';
import { CountSchema, DigestSchema, DurationMsSchema, EpochMsSchema, EpochTokenSchema, IsoTimestampSchema, NativeIdSchema, UuidSchema, boundedText, displayText } from './primitives';
import { FreshnessCheckpointSchema, PendingIdSchema, PreviewSendCommitSchema, PreviewSendPreflightSchema, SendAttemptViewSchema, SendFuseFactSchema, checkpointMatches } from './send';

const EmptySchema = z.strictObject({});
/** A guarded site of MAIN, as a machine token (it goes into the logs as is). */
export const FAULT_SITE_PATTERN = /^[A-Za-z][A-Za-z0-9]{0,31}$/;

// ── Payloads ───────────────────────────────────────────────────────────────

/** The host contract as MAIN sees it; the isolated side turns it into a HostContractReport. */
export const ContractWireSchema = z.strictObject({
  build: z.nullable(displayText(80)),
  missing: z.array(AnchorIdSchema).check(z.maxLength(32)),
  /** Present, but of an unexpected shape. */
  shape: z.array(AnchorIdSchema).check(z.maxLength(32)),
  /**
   * Not there yet, as expected before the first chat composer of the page (1.10.0): ChatSpace creates its composer
   * translator store with that composer. Absent — a MAIN before 1.10.0, which lists every absent anchor in `missing`.
   */
  notYet: z.optional(z.array(AnchorIdSchema).check(z.maxLength(32))),
  /** X8 receipt profile: module role → fingerprint of the loaded module, matched against bootstrap profiles (§6.2). */
  receiptModules: z.record(boundedText(64), boundedText(128)).check(
    z.refine((r) => Object.keys(r).length <= 32, { message: 'too many receipt modules' }),
  ),
});
export type ContractWire = z.infer<typeof ContractWireSchema>;

export const MainSnapshotSchema = z.strictObject({
  route: RouteStateSchema,
  hostLoginEpoch: z.nullable(EpochTokenSchema),
  composer: z.nullable(ComposerStateSchema),
  accounts: z.array(HostAccountSchema).check(z.maxLength(200)),
  contract: ContractWireSchema,
});
export type MainSnapshot = z.infer<typeof MainSnapshotSchema>;

/** The draft as MAIN read it; the isolated side pairs it with the identity it asked for. */
export const DraftWireSchema = z.strictObject({
  composerInstanceId: EpochTokenSchema,
  revision: CountSchema,
  plainText: displayText(BRIDGE_LIMITS.maxStringLength),
  provenance: DraftProvenanceSchema,
  digest: DigestSchema,
});
export type DraftWire = z.infer<typeof DraftWireSchema>;

/** NavigationIntent without the action token: MAIN gets no tokens (§14). */
export const NavigationWireSchema = z
  .strictObject({
    intentId: UuidSchema,
    acc: NativeIdSchema,
    fan: z.nullable(NativeIdSchema),
    thenInsert: z.optional(InsertWireSchema),
  })
  .check(
    z.refine((n) => thenInsertFits(n.thenInsert, n.acc, n.fan), {
      message: 'thenInsert goes only with a chat target, to the same account and fan, as a deferred insert',
    }),
  );
export type NavigationWire = z.infer<typeof NavigationWireSchema>;

/**
 * PreviewSendRequest as MAIN receives it: no hub binding, no hub ticket, no
 * action token — only the host target, the text, the one-time attempt id and
 * the ticket's deadline (a later call is `held`, never a late send, §6.7.11).
 */
export const MainSendRequestSchema = z
  .strictObject({
    attemptId: UuidSchema,
    acc: NativeIdSchema,
    fan: NativeIdSchema,
    /** = target.binding.platformAccountId (the page's), checked against the loaded `accounts` store (condition 5). */
    platformAccountId: NativeIdSchema,
    part: PartRefSchema,
    previewRevision: CountSchema,
    plainText: boundedText(SEND_LIMITS.previewDraftMaxChars),
    isAiGenerated: z.boolean(),
    checkpoint: FreshnessCheckpointSchema,
    /** «Отправить всё равно» (PreviewSendRequest.acceptFreshness): condition 14 is not checked. */
    acceptFreshness: z.optional(z.literal(true)),
    /** The ticket's deadline on the local clock (send-rules localDeadline). */
    expiresAt: EpochMsSchema,
    /** 1.30.0 (X53): the vault media the part takes along (PreviewSendRequest.media). */
    media: z.optional(SendMediaSchema),
  })
  .check(z.refine((r) => checkpointMatches(r.checkpoint, r.acc, r.fan), { message: 'the checkpoint belongs to acc/fan' }));
export type MainSendRequest = z.infer<typeof MainSendRequestSchema>;

/**
 * 1.47.0: the name of a file of ours as the page reads it — a random UUID and `.mp3`, as ChatSpace names the voice notes
 * it records; never one that names the extension (decision X22).
 */
export const ATTACH_FILE_NAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.mp3$/i;

/**
 * 1.47.0: AttachIntent as MAIN receives it (HostPort.attachFile): no action token (§14) — the intent's one-time id, the
 * identity of the chat, document and composer it is for, and the file. The bytes cross as an ArrayBuffer (a structured
 * clone on the port): MAIN builds the File of the drop from them in the page's own world.
 */
export const AttachWireSchema = z.strictObject({
  intentId: UuidSchema,
  expected: HostIdentitySchema,
  file: z.strictObject({
    name: z.string().check(z.regex(ATTACH_FILE_NAME_PATTERN)),
    type: z.literal('audio/mpeg'),
    bytes: z.custom<ArrayBuffer>((value) => value instanceof ArrayBuffer && value.byteLength > 0 && value.byteLength <= ATTACH_LIMITS.maxBytes),
  }),
});
export type AttachWire = z.infer<typeof AttachWireSchema>;

/**
 * What MAIN saw of it: the AttachReceipt of HostPort.attachFile but `dismissed` (ChatSpace's upload has no window the
 * person closes). `attached` — the composer put a tile in the place of its upload of our file; `not-attached` — the
 * upload went away and left nothing; `unknown` — nothing of it was seen in time. The isolated side checks each against
 * the chat's draft key.
 */
export const AttachAnswerSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('attached'), ms: DurationMsSchema }),
  z.strictObject({ state: z.literal('refused'), reason: z.enum(ATTACH_REFUSALS) }),
  z.strictObject({ state: z.literal('not-attached'), reason: z.literal('site-refused') }),
  z.strictObject({ state: z.literal('unknown') }),
]);
export type AttachAnswer = z.infer<typeof AttachAnswerSchema>;

const AccFan = { acc: NativeIdSchema, fan: NativeIdSchema };

/**
 * Requests isolated → MAIN: payload and answer schema of each `t`.
 * `write` requests are deduplicated by id in MAIN (a repeated id returns the
 * first result and does not execute again); `timeout` picks the deadline.
 */
export const TO_MAIN = {
  probe: { payload: EmptySchema, data: MainProbeSchema, write: false, timeout: 'call' },
  snapshot: { payload: EmptySchema, data: MainSnapshotSchema, write: false, timeout: 'call' },
  readDraft: { payload: z.strictObject({ expected: HostIdentitySchema }), data: DraftWireSchema, write: false, timeout: 'call' },
  readTail: {
    payload: z.strictObject({ expected: HostIdentitySchema, max: z.int().check(z.gte(1), z.lte(BRIDGE_LIMITS.maxSnapshotMessages)) }),
    data: z.nullable(TailSnapshotSchema),
    write: false,
    timeout: 'call',
  },
  chatWindow: {
    payload: z.strictObject({ ...AccFan, max: z.int().check(z.gte(1), z.lte(BRIDGE_LIMITS.maxSnapshotMessages)) }),
    data: z.nullable(ChatWindowSchema),
    write: false,
    timeout: 'call',
  },
  fan: { payload: z.strictObject(AccFan), data: z.nullable(HostFanSchema), write: false, timeout: 'call' },
  listChats: {
    payload: z.strictObject({ acc: NativeIdSchema, limit: z.int().check(z.gte(1), z.lte(BRIDGE_LIMITS.maxArrayLength)) }),
    data: z.array(NavigationItemSchema).check(z.maxLength(BRIDGE_LIMITS.maxArrayLength)),
    write: false,
    timeout: 'call',
  },
  listAccounts: { payload: EmptySchema, data: z.array(HostAccountSchema).check(z.maxLength(200)), write: false, timeout: 'call' },
  /** An `open` insert; a deferred one only rides `navigate`. */
  insertGuarded: {
    payload: z.strictObject({ intent: InsertWireSchema }).check(z.refine((p) => p.intent.expected.kind === 'open', { message: 'insertGuarded takes an open intent' })),
    data: InsertReceiptSchema,
    write: true,
    timeout: 'call',
  },
  focus: { payload: z.strictObject({ expected: HostIdentitySchema }), data: z.strictObject({ focused: z.boolean() }), write: false, timeout: 'call' },
  navigate: { payload: z.strictObject({ intent: NavigationWireSchema }), data: NavigationReceiptSchema, write: true, timeout: 'navInsert' },
  /**
   * Cancels the deferred insert (`thenInsert.intentId`) of an «Открыть и
   * вставить» (§6.5: sign-out, persona or binding change, the preview
   * closed); it may come before its navigation reached MAIN. `canceled` —
   * MAIN will not write it; false — it was already written or had ended.
   * The navigation itself is not undone; its receipt carries the outcome.
   */
  cancelInsert: { payload: z.strictObject({ intentId: UuidSchema }), data: z.strictObject({ canceled: z.boolean() }), write: false, timeout: 'call' },
  checkpoint: { payload: z.strictObject(AccFan), data: FreshnessCheckpointSchema, write: false, timeout: 'call' },
  previewSendPreflight: { payload: z.strictObject({ req: MainSendRequestSchema }), data: PreviewSendPreflightSchema, write: false, timeout: 'call' },
  previewSendCommit: { payload: z.strictObject({ req: MainSendRequestSchema }), data: PreviewSendCommitSchema, write: true, timeout: 'call' },
  /**
   * The owner's switches MAIN keeps a latch of. 1.21.0 (X48): `attribution` — the hub records who sent each message
   * (`send-attribution-v1`): MAIN follows the receipt of every human send of the composer, not only of a draft of
   * ours. Absent — off. 2026-11-01 (hub #953): `ofFeed` — the OnlyFans feed: MAIN passes on what the page received
   * (`ofFeed` events). Absent — off. `signInEpoch` — who is signed in to the hub now (the session's epoch; null —
   * nobody): a human send belongs to the sign-in its Send was pressed under, and one of another sign-in ends without an
   * id. Absent — not told (an older isolated side).
   */
  flags: {
    payload: z.strictObject({ wsTap: z.boolean(), previewSend: z.boolean(), attribution: z.optional(z.boolean()), ofFeed: z.optional(z.boolean()), signInEpoch: z.optional(z.nullable(CountSchema)) }),
    data: z.strictObject({ wsTap: z.boolean(), previewSend: z.boolean(), attribution: z.optional(z.boolean()), ofFeed: z.optional(z.boolean()) }),
    write: false,
    timeout: 'call',
  },
  /**
   * 1.22.0 (X54): the open chat's messages, newest first, from the host's own API — a request MAIN makes with the
   * page's own session, as the page makes it. MAIN refuses with `identity-mismatch` before any request unless the route
   * is that very chat now. A failed request is an answer (`ok: false`), not a bridge error. Its deadline is
   * OPEN_CHAT_LIMITS.bridgeMs.
   */
  openChatMessages: {
    payload: z.strictObject({ ...AccFan, limit: z.int().check(z.gte(1), z.lte(OPEN_CHAT_LIMITS.pageMax)), cursor: z.optional(NativeIdSchema) }),
    data: OpenChatAnswerSchema,
    write: false,
    timeout: 'network',
  },
  /**
   * The open chat's newest messages as the page itself has them loaded (ChatSpace's own cache), in the shape of
   * `openChatMessages`' page: no request. MAIN refuses with `identity-mismatch` unless the route is that very chat now;
   * null — the page holds nothing of it. What a start takes when our API read is late.
   */
  cachedChatMessages: {
    payload: z.strictObject({ ...AccFan, limit: z.int().check(z.gte(1), z.lte(OPEN_CHAT_LIMITS.pageMax)) }),
    data: z.nullable(OpenChatPageSchema),
    write: false,
    timeout: 'call',
  },
  /**
   * 1.30.0 (X53): one read of a preview's media picker from the host's own API (MediaRequest): the vault's folders, a
   * folder's media, what a fan got of them, their release forms. Never a chat's history. A failed request is an answer
   * (`ok: false`), not a bridge error. Its deadline is MEDIA_LIMITS.bridgeMs.
   */
  media: { payload: MediaRequestSchema, data: MediaAnswerSchema, write: false, timeout: 'network' },
  /**
   * Whether the fan read the chat's newest message: the host's chat list searched by the fan's username, then — only
   * when its last message is ours and nothing in the chat is unread — the history's newest message (that read marks
   * nothing new read); any chat, open or not. A failed request is an answer (`ok: false`), not a bridge error. Its
   * deadline is CHAT_READ_LIMITS.bridgeMs.
   */
  chatReadState: { payload: z.strictObject({ ...AccFan, username: z.string().check(z.minLength(1), z.maxLength(CHAT_READ_LIMITS.usernameMax)) }), data: ChatReadAnswerSchema, write: false, timeout: 'network' },
  /**
   * 1.47.0: a file of ours into the open chat's composer (AttachWire, HostPort.attachFile): MAIN drops it on the
   * composer frame root, once, in the step of its checks, and answers when the composer showed what became of it — at
   * the latest after ATTACH_LIMITS.watchMs, or watchMaxMs while the site's upload of it is on view. Its deadline is
   * ATTACH_LIMITS.bridgeMs.
   */
  attachFile: { payload: AttachWireSchema, data: AttachAnswerSchema, write: true, timeout: 'attach' },
  /**
   * 2026-10-28 (the owner's exception to X54): OnlyMonster's notes of the open chat's fan, from the host's own API with
   * the page's own session. MAIN refuses with `identity-mismatch` before any request unless the route is that very chat
   * now, and asks once more right before the request. A failed request is an answer (`ok: false`), not a bridge error.
   * The deadline of each is FAN_NOTES_LIMITS.bridgeMs.
   */
  fanNotes: { payload: z.strictObject(AccFan), data: FanNotesAnswerSchema, write: false, timeout: 'network' },
  /** A new note of the open chat's fan, on a person's click: a write, deduplicated by request id and never retried. */
  createFanNote: { payload: z.strictObject({ ...AccFan, note: OmFanNoteInputSchema }), data: FanNoteWriteAnswerSchema, write: true, timeout: 'network' },
  /** The whole note in place of note `noteId` (its title, text and colour), on a person's click. */
  updateFanNote: { payload: z.strictObject({ ...AccFan, noteId: OmNoteIdSchema, note: OmFanNoteInputSchema }), data: FanNoteWriteAnswerSchema, write: true, timeout: 'network' },
  /** Note `noteId` deleted (OnlyMonster keeps no copy), on a person's click. */
  deleteFanNote: { payload: z.strictObject({ ...AccFan, noteId: OmNoteIdSchema }), data: FanNoteRemoveAnswerSchema, write: true, timeout: 'network' },
  /**
   * 2026-10-31 (hub #952): who of the account's fans ChatSpace's own online poll found online lately, from the page's
   * memory (its chats store); no request is made. Its deadline is ONLINE_SOURCE_LIMITS.seenBridgeMs.
   */
  onlineSeen: { payload: z.strictObject({ acc: NativeIdSchema }), data: OnlineSeenAnswerSchema, write: false, timeout: 'call' },
  /**
   * 2026-10-31 (hub #952, the owner's `onlineProbe`): one `fans-online` read about these fans with the page's own
   * session, as ChatSpace's own poll asks — only while the page is on screen (asked again right before the request),
   * never a chat's history, never repeated. A failed request is an answer (`ok: false`), not a bridge error. Its
   * deadline is ONLINE_SOURCE_LIMITS.probeBridgeMs.
   */
  onlineProbe: {
    payload: z.strictObject({ acc: NativeIdSchema, fans: z.array(NativeIdSchema).check(z.minLength(1), z.maxLength(ONLINE_SOURCE_LIMITS.probeMax)) }),
    data: OnlineProbeAnswerSchema,
    write: false,
    timeout: 'network',
  },
  /**
   * 2026-11-01 (the owner's `ofPoll`, hub #955): one page of a list ChatSpace itself reads — its notifications of new
   * subscribers (`…/notifications?limit=20&type=subscribed`) or its sales ledger (`…/platforms/onlyfans/transactions`)
   * — with the page's own session, as its own client asks. A read, never repeated; what it brings goes to the hub through
   * the OnlyFans feed. A failed request is an answer (`ok: false`), not a bridge error.
   */
  feedPoll: {
    payload: z.strictObject({ acc: NativeIdSchema, list: z.enum(ONLYFANS_POLL_LISTS), cursor: z.optional(z.string().check(z.regex(/^[A-Za-z0-9_-]{1,64}$/))) }),
    data: FeedPollAnswerSchema,
    write: false,
    timeout: 'network',
  },
} as const satisfies Record<ToMainType, { readonly payload: z.ZodMiniType; readonly data: z.ZodMiniType; readonly write: boolean; readonly timeout: 'call' | 'navInsert' | 'network' | 'attach' }>;

export type ToMainPayload<T extends ToMainType> = z.infer<(typeof TO_MAIN)[T]['payload']>;
export type ToMainData<T extends ToMainType> = z.infer<(typeof TO_MAIN)[T]['data']>;
/** §5.3 `ToMain`: a request type with its payload. */
export type ToMain = { [T in ToMainType]: { readonly t: T; readonly payload: ToMainPayload<T> } }[ToMainType];

/** Events MAIN → isolated (§5.3): without any message text but the OnlyFans feed's (`ofFeed`, hub #953). */
export const FROM_MAIN = {
  route: z.strictObject({ route: RouteStateSchema, hostLoginEpoch: z.nullable(EpochTokenSchema) }),
  /** The accounts store changed; the isolated side asks `listAccounts`. */
  accounts: EmptySchema,
  composer: z.strictObject({ state: z.nullable(ComposerStateSchema) }),
  /**
   * The cache of the open chat changed. `history` — its own messages did (else only its fan or the account's chat
   * list, which moves with any fan's message): only then is our read of the open chat stale.
   */
  chatCache: z.strictObject({ ...AccFan, history: z.boolean() }),
  contract: ContractWireSchema,
  incoming: z.strictObject({
    ...AccFan,
    msgId: NativeIdSchema,
    fromFan: z.boolean(),
    automatic: z.boolean(),
    tip: z.boolean(),
    sentAt: z.nullable(IsoTimestampSchema),
    socketEpoch: CountSchema,
    fanSequence: CountSchema,
  }),
  coverage: z.strictObject({ acc: NativeIdSchema, state: z.enum(['ok', 'unknown']), reason: boundedText(64) }),
  /**
   * 2026-11-01: ChatSpace's socket as the tap sees it, with no traffic needed (the always-on tab's report): connecting,
   * open or closed and since when (this browser's clock), authenticated or not, and the accounts ChatSpace has
   * subscribed (its own `subscribedAccountIds`, of the accounts the port serves; `observable` false — not readable).
   */
  socket: z.strictObject({
    state: z.enum(['connecting', 'open', 'closed']),
    since: EpochMsSchema,
    authed: z.boolean(),
    subscribed: z.array(NativeIdSchema).check(z.maxLength(50)),
    observable: z.boolean(),
  }),
  /** A human send from the composer (§6.6): once per send, after the native chain settled (HumanSendFact). */
  humanSend: z.strictObject({
    ...AccFan,
    pendingId: PendingIdSchema,
    platformMessageId: z.nullable(NativeIdSchema),
    textDigest: DigestSchema,
    draft: SentDraftSchema,
    /** 1.21.0 (X48): a price and media, as the queue action named them; marks only. */
    cargo: z.optional(SendCargoSchema),
    /** Who was signed in to the hub when its Send was pressed, as MAIN was told (flags `signInEpoch`); absent — not told. */
    signInEpoch: z.optional(z.nullable(CountSchema)),
  }),
  /**
   * A message the page itself sent, named by the server's answer alone: said only when no `humanSend` named it in time
   * (no echo while the socket is down, a quick reply, the native Resend). Marks only, never a text (PageSentFact).
   */
  pageSent: z.strictObject({
    ...AccFan,
    platformMessageId: NativeIdSchema,
    cargo: SendCargoSchema,
    /** Who was signed in to the hub when the request left, as MAIN was told; absent — not told. */
    signInEpoch: z.optional(z.nullable(CountSchema)),
  }),
  /**
   * 2026-11-01 (hub #953): the OnlyFans feed — records of what the page received for one OnlyFans account (its socket's
   * frames, the answers of its own reads), with the account's creator. The one event that carries message text: the
   * hub's archive is fed with it, as OnlyFansAPI fed it. Never coalesced.
   */
  ofFeed: z.strictObject({
    acc: NativeIdSchema,
    creator: NativeIdSchema,
    records: z.array(OnlyfansFeedRecordSchema).check(z.minLength(1), z.maxLength(ONLYFANS_FEED_MAX_RECORDS)),
  }),
  previewSendState: z.strictObject({ view: SendAttemptViewSchema }),
  /**
   * 1.11.0 (decision X25): after an X8 send MAIN saw what trips the fuse — another text, a second message of one
   * click, another chat or account (SendFuseFact). Once per attempt; never a text.
   */
  previewSendFuse: SendFuseFactSchema,
  /**
   * A failure of our own MAIN code that a guard caught (decision X22): the site — the callback ChatSpace or the browser
   * called — and how often it failed in this document; sent when the count reaches 1, 2, 4, 8… The isolated side logs it.
   */
  fault: z.strictObject({ source: z.string().check(z.regex(FAULT_SITE_PATTERN)), count: z.int().check(z.gte(1)) }),
  /**
   * 2026-10-28: OnlyMonster's socket said the notes of this fan changed (`account_data_updated` of type `user-notes`):
   * whoever shows them reads them again. Only with the tap script, only for the accounts the page subscribed.
   */
  fanNotesChanged: z.strictObject(AccFan),
} as const satisfies Record<FromMainType, z.ZodMiniType>;

export type FromMainPayload<T extends FromMainType> = z.infer<(typeof FROM_MAIN)[T]>;
/** §5.3 `FromMain` events: an event type with its payload. */
export type FromMain = { [T in FromMainType]: { readonly t: T; readonly payload: FromMainPayload<T> } }[FromMainType];

// ── Frames ─────────────────────────────────────────────────────────────────

function requestFrame<T extends ToMainType>(t: T) {
  return z.strictObject({
    v: z.literal(BRIDGE_PROTOCOL_VERSION),
    kind: z.literal('req'),
    id: BridgeRequestIdSchema,
    t: z.literal(t),
    /** The document epoch the isolated side last saw; null before the first frame from MAIN. */
    documentEpoch: z.nullable(EpochTokenSchema),
    /** Grows per sender within a document. */
    seq: CountSchema,
    payload: TO_MAIN[t].payload,
  });
}

/** A request isolated → MAIN. MAIN checks the same shape by hand. */
export const BridgeRequestSchema = z.discriminatedUnion('t', [
  requestFrame('probe'),
  requestFrame('snapshot'),
  requestFrame('readDraft'),
  requestFrame('readTail'),
  requestFrame('chatWindow'),
  requestFrame('fan'),
  requestFrame('listChats'),
  requestFrame('listAccounts'),
  requestFrame('insertGuarded'),
  requestFrame('focus'),
  requestFrame('navigate'),
  requestFrame('cancelInsert'),
  requestFrame('checkpoint'),
  requestFrame('previewSendPreflight'),
  requestFrame('previewSendCommit'),
  requestFrame('flags'),
  requestFrame('openChatMessages'),
  requestFrame('cachedChatMessages'),
  requestFrame('media'),
  requestFrame('chatReadState'),
  requestFrame('attachFile'),
  requestFrame('fanNotes'),
  requestFrame('createFanNote'),
  requestFrame('updateFanNote'),
  requestFrame('deleteFanNote'),
  requestFrame('onlineSeen'),
  requestFrame('onlineProbe'),
  requestFrame('feedPoll'),
]);
export type BridgeRequest = z.infer<typeof BridgeRequestSchema>;

export function parseBridgeData<T extends ToMainType>(t: T, data: unknown): ToMainData<T> | null {
  const parsed = TO_MAIN[t].data.safeParse(data);
  return parsed.success ? (parsed.data as ToMainData<T>) : null;
}

function eventFrame<T extends FromMainType>(t: T) {
  return z.strictObject({
    v: z.literal(BRIDGE_PROTOCOL_VERSION),
    kind: z.literal('evt'),
    t: z.literal(t),
    documentEpoch: EpochTokenSchema,
    seq: CountSchema,
    payload: FROM_MAIN[t],
  });
}

/** An event MAIN → isolated. */
export const BridgeEventSchema = z.discriminatedUnion('t', [
  eventFrame('route'),
  eventFrame('accounts'),
  eventFrame('composer'),
  eventFrame('chatCache'),
  eventFrame('contract'),
  eventFrame('incoming'),
  eventFrame('coverage'),
  eventFrame('socket'),
  eventFrame('humanSend'),
  eventFrame('pageSent'),
  eventFrame('previewSendState'),
  eventFrame('previewSendFuse'),
  eventFrame('fault'),
  eventFrame('fanNotesChanged'),
  eventFrame('ofFeed'),
]);
export type BridgeEvent = z.infer<typeof BridgeEventSchema>;

/** Everything MAIN may send on the port, after `checkBridgeFrame`. */
export const FromMainFrameSchema = z.union([BridgeResponseSchema, BridgeEventSchema]);
export type FromMainFrame = z.infer<typeof FromMainFrameSchema>;
