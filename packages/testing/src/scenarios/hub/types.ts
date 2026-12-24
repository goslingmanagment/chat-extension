// Shapes of the fake hub's scenario scripts (architecture.md §12, R02 serves
// them). A scenario is data: what the client sends, what the hub answers in
// order, and what the client must make of it. The fake hub replays the
// answers and fails on an unexpected request; the tests of this folder check
// every request and answer against the contracts' schemas and every
// expectation against the reference reading (reference.ts).

import {
  type CgCode,
  type HubErrorBody,
  type HubErrorContext,
  type HubErrorDisposition,
  type HubFrame,
  type HubRouteKey,
  type HubStreamRequest,
} from '@cg/contracts';

/** Hub paths of every operation the client calls (the fake hub routes by these; contracts carry none). */
export const HUB_ROUTE_PATHS = {
  authIssueDeviceTokenWithPassword: '/api/v1/auth/device-tokens/password',
  authRevokeCurrentDeviceToken: '/api/v1/auth/device-tokens/current',
  // «Мои смены»: a one-time link into the team's place (hub #1213, `web-link-v1`).
  authWebLink: '/api/v1/auth/web-link',
  health: '/api/v1/health',
  me: '/api/v1/auth/me',
  clientBootstrap: '/api/v1/client/bootstrap',
  aiPersonaCatalog: '/api/v1/ai/persona-catalog',
  aiFeatureStream: '/api/v1/ai/features/:feature',
  aiRecapStatus: '/api/v1/ai/recap-status',
  pageConversationProfile: '/api/v1/pages/:pageLabel/conversations/:conversationId/profile',
  pageFanProfile: '/api/v1/pages/:pageLabel/fans/:platformUserId/profile',
  spenders: '/api/v2/spenders',
  spenderDetail: '/api/v2/spenders/:platform/:platformUserId',
  spenderBatch: '/api/v2/spenders:batch',
  pageSpenderAutoLists: '/api/v1/pages/:pageLabel/spender-autolists',
  ingestObservations: '/api/v1/ingest/observations',
  clientConversationRecaps: '/api/v1/client/pages/:pageLabel/conversations/:fanRef/recaps',
  clientFanProfileFromGeneration: '/api/v1/client/pages/:pageLabel/fans/:fanRef/profile/from-generation',
  clientConversationFeed: '/api/v1/client/pages/:pageLabel/conversations/:fanRef/feed',
  clientSpenderStats: '/api/v1/client/pages/:pageLabel/spenders/stats',
  clientSpenderAwaitingReply: '/api/v1/client/pages/:pageLabel/spenders/awaiting-reply',
  clientFanClaim: '/api/v1/client/pages/:pageLabel/fans/:fanRef/claim',
  clientFanClaimStatus: '/api/v1/client/pages/:pageLabel/fans/:fanRef/claim',
  clientAudienceNew: '/api/v1/client/pages/:pageLabel/audience-new',
  clientAiUsageDaily: '/api/v1/client/pages/:pageLabel/ai-usage',
  clientAiLimit: '/api/v1/client/ai/limit',
  clientFanslyProxies: '/api/v1/client/fansly-proxies',
  clientSendAttributions: '/api/v1/client/pages/:pageLabel/send-attributions',
  clientNoteAttributions: '/api/v1/client/pages/:pageLabel/note-attributions',
  clientFanNoteAttributions: '/api/v1/client/pages/:pageLabel/fans/:fanRef/note-attributions',
  clientMessageAuthors: '/api/v1/client/pages/:pageLabel/fans/:fanRef/message-authors',
  clientActivity: '/api/v1/client/activity',
  clientMatters: '/api/v1/client/matters',
  // The connection reports and ChatGoose Doctor's ticket (`connectivity-reports-v1`).
  clientConnectivityReport: '/api/v1/client/connectivity-reports',
  clientConnectivityTicket: '/api/v1/client/connectivity-ticket',
  // The always-on ChatSpace tab's report (hub #959).
  clientChatspaceTabState: '/api/v1/client/chatspace/tab-state',
  clientInConversation: '/api/v1/client/pages/:pageLabel/in-conversation',
  clientFanCard: '/api/v1/client/pages/:pageLabel/fans/:fanRef/card',
  clientFanLinkDecide: '/api/v1/client/pages/:pageLabel/fans/:fanRef/links',
  clientFanFactChange: '/api/v1/client/pages/:pageLabel/fans/:fanRef/facts/:factId',
  clientFanMarks: '/api/v1/client/pages/:pageLabel/fans/:fanRef/marks',
  clientDeletedMessages: '/api/v1/client/pages/:pageLabel/fans/:fanRef/deleted-messages',
  clientOtherPages: '/api/v1/client/pages/:pageLabel/other-pages',
  clientHandoff: '/api/v1/client/pages/:pageLabel/handoff',
  // «Онлайн» (hub #879): the list, a tab's presence report, the page's probe (hub #952), what a chatter did in the window.
  clientOnline: '/api/v1/client/pages/:pageLabel/online',
  clientOnlinePresence: '/api/v1/client/pages/:pageLabel/online/presence',
  // The fans' badges a Fansly tab's background read (FBuddy's tier, Fansly's blue card).
  clientFanBadges: '/api/v1/client/pages/:pageLabel/fan-badges',
  clientOnlyfansFeed: '/api/v1/client/pages/:pageLabel/onlyfans-feed',
  clientOnlyfansPoll: '/api/v1/client/pages/:pageLabel/onlyfans-feed/poll',
  clientOnlineProbe: '/api/v1/client/pages/:pageLabel/online/probe',
  clientOnlineAttempt: '/api/v1/client/pages/:pageLabel/online/attempts',
  // «Очереди» (hub fan queues): the caller's queues, a portion, a fan's outcome, the portion given back.
  clientFanQueues: '/api/v1/client/pages/:pageLabel/fan-queues',
  clientFanQueueTake: '/api/v1/client/pages/:pageLabel/fan-queues/:queueId/take',
  clientFanQueueItemDone: '/api/v1/client/pages/:pageLabel/fan-queues/items/:itemId/done',
  clientFanQueueRelease: '/api/v1/client/pages/:pageLabel/fan-queues/:queueId/release',
  // 1.72.0: «Рассылки» kept by the hub (the team's): the list, one, a save, a fan's send, the 3-day touches.
  clientOutreaches: '/api/v1/client/pages/:pageLabel/outreaches',
  clientOutreach: '/api/v1/client/pages/:pageLabel/outreaches/:outreachId',
  clientOutreachSave: '/api/v1/client/pages/:pageLabel/outreaches/:outreachId',
  clientOutreachSend: '/api/v1/client/pages/:pageLabel/outreaches/:outreachId/sends',
  clientOutreachTouches: '/api/v1/client/pages/:pageLabel/outreach-touches',
  customOrderAct: '/api/v1/custom-orders/:code',
  // 1.47.0: the voice-notes lane (`:id` is the note's integer id).
  voiceNoteCreate: '/api/v1/pages/:pageLabel/voice-notes',
  voiceNoteStatus: '/api/v1/pages/:pageLabel/voice-notes/:id',
  voiceNoteAudio: '/api/v1/pages/:pageLabel/voice-notes/:id/audio',
  // 1.49.0: the page's day allowance — a literal segment where the status route has `:id` (the router takes the literal).
  voiceNoteAllowance: '/api/v1/pages/:pageLabel/voice-notes/allowance',
  // Workboard's rows for the one frame of a tab (`workboard-host-frame-v1`), and their stream.
  workboardRows: '/api/v1/workboard/rows',
  workboardStream: '/api/v1/workboard/stream',
} as const satisfies Record<HubRouteKey, string>;

/** What the client must make of an error answer (HubErrorResolution without the clock-dependent parts). */
export interface ErrorExpectation {
  readonly cg: CgCode | null;
  readonly disposition: HubErrorDisposition;
}

/** Facts of the call that some error rules read; the route comes from the exchange. */
export type ExchangeFacts = Partial<Omit<HubErrorContext, 'route' | 'now'>>;

export interface HttpExchange {
  readonly route: HubRouteKey;
  /** The facade-level request (path params + query or body): HUB_ROUTE_SCHEMAS[route].request. */
  readonly request: unknown;
  readonly response: {
    readonly status: number;
    /** 2xx: HUB_ROUTE_SCHEMAS[route].response; otherwise the hub error body. */
    readonly body: unknown;
    readonly retryAfterSec?: number;
  };
  /** Required on an error answer. */
  readonly expect?: ErrorExpectation;
  readonly facts?: ExchangeFacts;
  readonly note?: string;
}

export interface HttpScenario {
  readonly name: string;
  readonly description: string;
  /** Answered in this order. */
  readonly exchanges: readonly HttpExchange[];
}

export type SseStep =
  | { readonly kind: 'frame'; readonly frame: HubFrame; readonly afterMs?: number }
  /** `: keep-alive` comment line. */
  | { readonly kind: 'heartbeat' }
  /** The connection closes here. */
  | { readonly kind: 'eof' };

/** One POST of the AI stream: refused before the stream (HTTP error) or a 200 SSE body. */
export type SseResponse =
  | { readonly kind: 'http-error'; readonly status: number; readonly body: HubErrorBody }
  | { readonly kind: 'stream'; readonly steps: readonly SseStep[] };

export interface SseExpectation {
  readonly outcome: 'done' | 'failed';
  /** How many POSTs the client makes (2 only after the one transparent 503 retry). */
  readonly requests: number;
  readonly cg: CgCode | null;
  readonly disposition: HubErrorDisposition | null;
  /** Deadline, ms after the scenario clock (NOW_MS); null = none. */
  readonly retryAfterMs: number | null;
  /** done: the parsed result, variants × parts (one variant unless Hi). */
  readonly result: readonly (readonly string[])[] | null;
  /** The context_v1 frame's reader and fresh-text status, when the frame came. */
  readonly context: { readonly source: string; readonly live: string } | null;
}

export interface SseScenario {
  readonly name: string;
  readonly description: string;
  readonly request: HubStreamRequest;
  /** One per POST, in order. */
  readonly responses: readonly SseResponse[];
  readonly expect: SseExpectation;
}
