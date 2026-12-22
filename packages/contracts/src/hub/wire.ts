// Hub wire building blocks (architecture.md §8, hub-pr-plan.md §4.0–4.1,
// critic item 14). Rules of the hub's client routes, mirrored here:
// - request bodies and queries are strict (we build them; an extra key is our bug);
// - response objects are NOT strict: the hub may add optional keys, which we drop;
// - growing vocabularies (flags, features, capabilities, reasons, sources,
//   coverage, kinds, platform, role) are open tokens: the known values are the
//   constants below, an unknown value means "off" or "unknown", never a failed parse;
// - closed enums only for claim/custody automaton states and operation outcomes.
// Schemas of operations the vendored SDK already has mirror the SDK exactly
// (it validates them first; a looser mirror would accept what it rejects).
// No hub URL paths live in contracts: they are SDK markers, and a content
// script that bundled one would fail the sdk-custody gate. The background's
// hub package and the fake hub own the paths.

import * as z from 'zod/mini';

import { type HostKind } from '../ids';
import { IsoTimestampSchema, NativeIdSchema, boundedText, type NativeId } from '../primitives';

/**
 * A fan on one other page of the asked page's platform, any model (hub `otherPages`, on «Онлайн», «Новые» and the fan's
 * marks), where he paid or wrote himself within 90 days: the sum (0: nothing), when he last wrote and whether he subscribes
 * or follows, the biggest money first. Absent or empty: none.
 */
export const OtherPageSchema = z.object({
  pageLabel: z.string(),
  grossMills: z.number(),
  lastFanMessageAt: z.nullable(IsoTimestampSchema),
  relation: z.nullable(z.enum(['subscriber', 'follower'])),
});
export type OtherPage = z.infer<typeof OtherPageSchema>;

/**
 * What the asked page knows of a fan's account (hub `clientFanAccountStateSchema`, `fan-account-state-v1`), on the
 * Spenders items and the fan marks: `state` — `seen` (its latest answer returned him), `deleted` (the account is gone),
 * `blocked` (the account exists but the page does not see him: he blocked the page; on OnlyFans, in the page's block
 * list), `unchecked` (the page does not see him, why is not known yet). Read open: an unknown state is `unchecked`
 * (`fanAccountOf`). `since` — when the page stopped seeing him, null when unknown; `checkedAt` — the page's latest
 * answer. null — the page never answered about him.
 */
export const FanAccountStateSchema = z.object({
  state: z.string(),
  since: z.nullable(IsoTimestampSchema),
  checkedAt: IsoTimestampSchema,
});
export type FanAccountState = z.infer<typeof FanAccountStateSchema>;

/**
 * hub 0454 (`chargebackRiskSummarySchema`): the person behind a fan took money back before — a chargeback on OnlyFans, a
 * refund on Fansly — on the Spenders card and the fan's marks: how many such events, how many on the asked page,
 * whether there are others on other pages, the latest one's moment and which kind leads (a chargeback over a refund).
 * Never an amount, never another page's name. Null — nothing to warn of; absent — a hub before it. Read open, so the
 * card around it never fails for it: a count that is no positive integer, or a kind not known here, is no warning
 * (core domain/fans/chargeback-risk.ts).
 */
/** More than any person's events: a tab carries a count up to it (a larger one is shown as it). */
export const CHARGEBACK_RISK_COUNT_MAX = 9_999;

export const ChargebackRiskSchema = z.object({
  count: z.number(),
  onThisPageCount: z.number(),
  onOtherPages: z.boolean(),
  lastAt: z.nullable(z.string()),
  kind: z.string(),
});
export type ChargebackRisk = z.infer<typeof ChargebackRiskSchema>;

/** Hub local business date `YYYY-MM-DD` (hub `businessDate`): a real calendar date. */
export const BUSINESS_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isCalendarDate(value: string): boolean {
  const match = BUSINESS_DATE_PATTERN.exec(value);
  if (match === null) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export const BusinessDateSchema = z.string().check(z.refine(isCalendarDate, { message: 'not a YYYY-MM-DD calendar date' }));

/** Hub page label (`pageLabelSchema`, 1–120); the hub's page key in paths and queries. */
export const PageLabelSchema = boundedText(120);

/** Path params of a page route. */
export const PageParamsSchema = z.strictObject({ pageLabel: PageLabelSchema });
/** Path params of a page + fan route; fanRef is the OF fan id (= chat id). */
export const PageFanParamsSchema = z.strictObject({ pageLabel: PageLabelSchema, fanRef: NativeIdSchema });

/** Opaque signed cursor of the hub's client lists (feed, awaiting reply, audience-new). */
export const HubCursorSchema = boundedText(2048);

/** The hub's error body (`errorResponseSchema`): exactly code, message, status, plus the documented `reason`/`statusUrl`. */
export const HubErrorBodySchema = z.object({
  error: z.string(),
  message: z.string(),
  statusCode: z.int(),
  /** Machine reason, only where the hub's error canon names one (token_revoked, client_feature_disabled reasons…). */
  reason: z.optional(z.string()),
  statusUrl: z.optional(z.string()),
});
export type HubErrorBody = z.infer<typeof HubErrorBodySchema>;

// ── Known values of the open vocabularies (hub-pr-plan.md §4.1) ────────────

/**
 * Owner kill switches (`chatExtensionFeatures`); on the wire an open record. Where each one exists is the hub's
 * (R20 HF-2): a page of a platform without it reads `platform_unsupported`, whatever the page rows say.
 * HF-15: the global master switch is checked first; off, every feature on every platform reads `disabled`.
 *
 * 1.15.0 (R20 P4b3; docs/project-unite/architecture.md §11.1): Fansly's own six, in the SDK's order — `drafts`
 * (Reply, Fix, Hi and Ping on a Fansly page, HF-12), `voice` (the voice script and the voice-note routes, HF-4б;
 * the bootstrap offers it only where the hub's voice lane serves the page — else `lane_off`), `notesFill`
 * («Заполнить из чата», `fan-notes-fill`), `notes`, `vault`, `registration` (the extension's own panels; the hub
 * has no action behind them). They exist on Fansly only, as `previewSend`, `previewSendMarkAiGenerated`,
 * `navigation`, `wsTap` and `stats` exist on OnlyFans only. A Fansly page is switched on by its own row alone,
 * never by `"*"`: the top-level `flags` say nothing about it.
 *
 * 2026-10-31 (hub #952): `onlineProbe`, OnlyFans only — «Онлайн»'s one bounded probe of who of the page's known
 * spenders is online (`clientOnlineProbe`, one `fans-online` read of ChatSpace's own size every five minutes a page);
 * the owner's off switch for it.
 *
 * 2026-11-01 (hub #953): `ofFeed`, OnlyFans only — the OnlyFans feed from ChatSpace (`clientOnlyfansFeed`): what the
 * page's ChatSpace already received, passed on to the hub; the owner's off switch for it. `ofPoll`, OnlyFans only —
 * the feed's light reads of ChatSpace (`clientOnlyfansPoll`, hub #955): the new subscribers and the sales ledger,
 * ChatSpace's own requests at its own pace, lent to one tab of the team; the owner's off switch for them.
 */
export const CLIENT_FEATURE_FLAG_NAMES = [
  'insertion',
  'freshText',
  'newcomers',
  'spenders',
  'stats',
  'preview',
  'previewSend',
  'previewSendMarkAiGenerated',
  'fanPanel',
  'navigation',
  'wsTap',
  'sound',
  'coach',
  'recap',
  'review',
  'splitAll',
  'drafts',
  'voice',
  'notesFill',
  'notes',
  'vault',
  'registration',
  'onlineProbe',
  'ofFeed',
  'ofPoll',
] as const;
export type ClientFeatureFlag = (typeof CLIENT_FEATURE_FLAG_NAMES)[number];

/** Capabilities the hub declares in bootstrap (critic: + live-text-v1, recap-profile-v1, awaiting-reply-v1, ai-usage-v1). */
export const CLIENT_HUB_CAPABILITY_NAMES = [
  'context-v1',
  'live-text-v1',
  'split-all-v1',
  'shared-recaps-v1',
  'recap-profile-v1',
  'archive-feed-v1',
  'spenders-stats-v1',
  'awaiting-reply-v1',
  'audience-new-v1',
  'preview-send-custody-v1',
  'client-health-perf-v1',
  'ai-usage-v1',
  /**
   * 1.15.0 (R20 F6b, hub HF-10): the recaps read, the dossier save from a generation and the archive feed take
   * `conversationRef` — the conversation apart from the fan. The query strings and bodies are strict: a hub without
   * it answers the field 400, so the hub layer sends it only to a hub that lists this capability (`docs/protocols/
   * hub.md` п. 18).
   */
  'conversation-recaps-v1',
  /** 1.15.0 (R20 HF-8в): the hub answers the body's window check in the context frame. */
  'coverage-check-v1',
  /**
   * 1.15.0 (R20 P4b3; hub HF-3): a greeting with no AI generation behind it — the claim body's manual group
   * `{kind: 'manual', textFingerprint}` and `limits.greetingSendPerMinute`. The hub needs it to offer `newcomers` on
   * a Fansly page (its own table, in the page's feature); a hub without it refuses the manual group (400).
   */
  'manual-greeting-v1',
  /**
   * 1.15.0 (R20 P4b3; hub HF-4б): the voice-note routes (`voiceNoteCreate`, `voiceNoteStatus`, `voiceNoteAudio`) take
   * the narrow token behind the page's `voice`, and the create body takes `fanRef` apart from the chat (HF-4а).
   */
  'voice-notes-v1',
  /** 1.15.0 (R20 HF-5): Fansly Hi accepts the start proof, personal count and avatar at the top level. */
  'hi-start-proof-v1',
  /**
   * 1.21.0 (decision X48): the hub records who sent each outgoing message (`clientSendAttributions`). While the
   * bootstrap lists it the background reports every send the person made in the site's own composer whose message id
   * the page's own response named, and ChatSpace's MAIN follows the receipt of every such send, not only of a draft of
   * ours. A hub without it is never asked and MAIN follows only drafts of ours, as before.
   */
  'send-attribution-v1',
  /**
   * 2026-11-03: who sent each outgoing message of a fan's chat, read back from that record (`clientMessageAuthors`):
   * the login beside the time under the model's messages on Fansly. A hub without it is never asked.
   */
  'message-authors-v1',
  /**
   * 1.27.0 (decision X54): the AI stream takes `livePpvContext`, the PPV state of the open OnlyFans chat the tab read
   * from OnlyMonster's API. The body is strict: a hub without it answers the field 400, so a draft start reads the
   * state and sends it only to a hub that lists this capability.
   */
  'live-ppv-v1',
  /**
   * 1.29.0 (decision X52): the AI stream takes `liveTextContext` on `chat-review` and `coach-chat` too
   * (`LIVE_TEXT_HUB_NEEDS`); a hub without it refuses the field there (400 `live_text_not_allowed`).
   */
  'live-text-review-coach-v1',
  /**
   * 1.31.0 (decision X52): Recap, full and short, takes `liveTextContext` too, and such a recap stays the fan's shared
   * recap and a dossier's proof; a hub without it refuses the field there (400 `live_text_not_allowed`).
   */
  'live-text-recap-v1',
  /** The voice script and questionnaire fill accept the open chat's latest text. */
  'live-text-fansly-tools-v1',
  /**
   * The AI stream takes `livePpvContext` on a Fansly page too: each paid attachment of the open chat with the fan's
   * purchase as Fansly answers at the click. A hub without it refuses the field there (400), so a Fansly start reads
   * the state and sends it only to a hub that lists this capability.
   */
  'live-ppv-fansly-v1',
  /**
   * The AI stream takes `liveImages`, the fan's newest photos of the open chat as JPEG; listed while the owner's
   * `aiLiveImagesEnabled` is on. A hub without it refuses the field (400), so a start draws the photos only for a hub
   * that lists it.
   */
  'live-images-v1',
  /**
   * The AI stream takes `draftMedia`, the media the person attached to the message being written in the open chat
   * (its pictures as JPEG); listed while the owner's `aiDraftMediaEnabled` is on. A hub without it refuses the field
   * (400), so a start reads the composer's media only for a hub that lists it.
   */
  'draft-media-v1',
  /**
   * 1.48.0: the AI stream takes `recap: 'off'` — the generation reads neither the fan's dossier nor Coach's Recaps, and
   * its meta frame says none went in. A hub without it refuses the field (400), so «с Recap» shows only for a hub that
   * lists it.
   */
  'recap-off-v1',
  /**
   * «Рассылка»: Fix takes `draftPurpose: 'outreach'` — the model's mass message rewritten for one fan. A hub without it
   * refuses the field (400), so «Подстроить под фана» shows only for a hub that lists it.
   */
  'outreach-fix-v1',
  /**
   * Chat Memory week 1: the extension's beat (`clientActivity`) — the pages it has open and how long ago the person
   * was active on each, once a minute, and once more `closed` when the last tab goes or the person signs out. A hub
   * without it is never beaten to.
   */
  'chatter-activity-v1',
  /**
   * Chat Memory week 1: «в разговоре» (`clientInConversation`) — whoever wrote to a fan of the page in the last 15
   * minutes. A hub without it is never asked, and no mark or warning shows.
   */
  'in-conversation-v1',
  /**
   * Chat Memory week 2: the fan's card across pages (`clientFanCard`), «тот же человек» decided by a chatter
   * (`clientFanLinkDecide`), a fact deleted or corrected (`clientFanFactChange`). A hub without it shows no «Память».
   */
  'fan-card-v1',
  /** Chat Memory week 3: «Вернуть» of «Очередь» — a few fans to win back and the owner's approaches, picked in one tap. */
  'win-back-v1',
  /** Chat Memory week 3: «Передача» of «Очередь» — whom the team wrote to, who waits, open promises. */
  'handoff-v1',
  /** Chat Memory week 4: customs in the fan's card (`customs`, `customPayments`), their record and changes, and in the handoff. */
  'fan-customs-v1',
  /**
   * 2026-10-26: Hi on Fansly takes `fanAccount` — the fan's names and «about» as the page or the pass read his account
   * — beside `hi-fan-account-v1` in the request header. A hub without it refuses the field (400), so it goes only to a
   * hub that lists it.
   */
  'hi-fan-account-v1',
  /** «Онлайн»: the page's fans seen online with why to write now (`clientOnline`), Fansly presence reports, the window's rows. */
  'online-v1',
  /**
   * 2026-10-29: «Очереди» — a person's fan queues of a page (`clientFanQueues`), a portion of up to 10 fans
   * (`clientFanQueueTake`), each fan's outcome (`clientFanQueueItemDone`), the portion given back (`clientFanQueueRelease`).
   * A hub without it is never asked, and no «Очереди» shows.
   */
  'fan-queues-v1',
  /**
   * 2026-11-01: «Рассылки» kept by the hub and shared by the page's team (`clientOutreaches`, `clientOutreach`,
   * `clientOutreachSave`, `clientOutreachSend`, `clientOutreachTouches`). A hub without it is never asked: the window keeps
   * its outreaches on this computer, as in 3.15.0.
   */
  'outreach-store-v1',
  /**
   * Who wrote each Fansly note (`clientNoteAttributions`): every write of our notes panel Fansly confirmed — ids, the
   * action, where in the panel, the questionnaire labels; never a text. A hub without it is never told.
   */
  'note-attribution-v1',
  /**
   * 2026-10-29 (hub #912): who created each of a fan's notes and who changed it last (`clientFanNoteAttributions`), and
   * ChatSpace's OnlyMonster notes reported too (`chatspace-extension` on OnlyFans pages). A hub without it is never
   * asked, and the questionnaire shows its date alone.
   */
  'note-attribution-read-v1',
  /**
   * 2026-10-27: Coach reads as deep as the chatter chose (up to `limits.deepMax`, not the ordinary 1500), its answer may
   * end with a ```more note that older messages would change its advice, and a feed's first page dates the depths it
   * is asked (`depthMarks` → `depth`). Said in the AI request header too; a hub without it gets neither.
   */
  'coach-depth-v1',
  /**
   * The fan's warning marks (`clientFanMarks`): the agency's Fansly lists labelled like «💩 Бомж» on any of its pages
   * and the posts of FANSLY BLOCKLIST about the fan's username. A hub without it is never asked, and no mark shows.
   */
  'fan-marks-v1',
  /**
   * 2026-11-03: the fan's deleted messages of a page, with the text the hub kept (`clientDeletedMessages`): «Фан удалил»
   * in the Fansly chat header. A hub without it is never asked, and no mark shows.
   */
  'deleted-messages-v1',
  /**
   * 2026-11-04: the proxies of the caller's Fansly pages, with their logins (`clientFanslyProxies`): the extension routes
   * what Multi-Account Containers leaves on the chatter's own line. A hub without it is never asked.
   */
  'fansly-proxies-v1',
  'other-pages-v1',
  /**
   * Telegram as the third site (docs/specs/2026-10-27-telegram-site.md §5.7): pages of platform `telegram`, whose Reply,
   * Fix and Coach take the open chat in `clientContext` and the fan in `fanRef`. The extension offers Telegram only
   * against a hub that lists it.
   */
  'telegram-ai-v1',
  /**
   * 2026-10-30 (hub #930): Reply, Fix, Hi and Ping on OnlyFans take `fanCustomName`, the chatter's own name for the fan
   * as ChatSpace shows it, beside `fan-custom-name-v1` in the request header. A hub without it refuses the field (400),
   * so it goes only to a hub that lists it.
   */
  'fan-custom-name-v1',
  /** The person's own daily AI limit: `clientAiLimit`, `quota.personal` in the meta frame, the 429 reason. */
  'ai-limit-v1',
  /**
   * 2026-11-01 (hub #953): the hub takes the OnlyFans feed from ChatSpace (`clientOnlyfansFeed`): messages, deletions,
   * purchases, tips, fans, chats and the sales ledger the page already received. A hub without it is never asked.
   */
  'onlyfans-feed-v1',
  /** 2026-11-01 (hub #955): the page's poll of ChatSpace lent to one tab (`clientOnlyfansPoll`); the feed takes `subscriber`. */
  'onlyfans-poll-v1',
  /** 2026-11-01: the always-on ChatSpace tab's report (`clientChatspaceTabState`); only that tab sends it. */
  'chatspace-tab-state-v1',
  /** 2026-11-01: the report takes `socket` (the socket's own state) and each account's `subscribed`. */
  'chatspace-tab-state-v2',
  /**
   * 2026-11-12: the fans' badges a Fansly tab's background read for the boards — FBuddy's tier, Fansly's blue card —
   * passed on to the hub (`clientFanBadges`). A hub without it is never told.
   */
  'fan-badges-v1',
  /**
   * 2026-11-12: a fan's account on the page (`accountState` on the Spenders items and the fan marks: seen, deleted,
   * blocked, unchecked) and the tab's word whether Fansly returned it (`accountSeen` of `clientFanBadges`). A hub
   * without it sends neither and is never told: its badges body is strict.
   */
  'fan-account-state-v1',
  /**
   * 2026-11-12 (hub #1213): a one-time link into the team's place without a password (`authWebLink`): the popup's
   * «Мои смены». A hub without it is never asked; the popup opens Workboard's plain address instead.
   */
  'web-link-v1',
  /**
   * 2026-12-05 (hub #1562): «Регистрация» on OnlyFans. `clientDeletedMessages` with `conversationRef` on an OnlyFans page
   * whose `registration` is on also answers `registration`: the fan's OnlyFans registration day, the one OnlyFans told
   * the hub (`exact`) or estimated from the account's number (`estimate`). A hub without it says nothing of it.
   */
  'onlyfans-registration-v1',
  /**
   * 2026-12-23: the connection reports under the person's name and the ticket for ChatGoose Doctor
   * (`clientConnectivityReport`, `clientConnectivityTicket`). The hub lists it only while the owner's switch is on, in
   * production only on gosling-agency.ru; without it nothing is sent and Doctor's page opens without a ticket.
   */
  'connectivity-reports-v1',
] as const;
export type ClientHubCapability = (typeof CLIENT_HUB_CAPABILITY_NAMES)[number];

/**
 * Why a page feature is unavailable (`features.*.reason`, `client_feature_disabled.reason`); critic item 6 adds
 * `client_outdated`. 1.15.0 (R20 P4b3; hub HF-4б): `lane_off` — the bootstrap's alone, checked after everything
 * else: the feature runs on a lane of the hub with switches of its own (`voice`: the voice-notes lane — its live
 * switch, its synthesis provider, its page allowlist, the page's voice profile), and that lane does not serve the
 * page now. A call is answered by the lane's own admission and codes (`voice_disabled`…), never by this reason.
 */
export const CLIENT_FEATURE_UNAVAILABLE_REASONS = [
  'disabled',
  'flag_off',
  'platform_unsupported',
  'binding_missing',
  'hub_not_ready',
  'not_granted',
  'client_outdated',
  'lane_off',
] as const;
export type ClientFeatureUnavailableReason = (typeof CLIENT_FEATURE_UNAVAILABLE_REASONS)[number];

/**
 * Capabilities that travel only in the AI request header `x-kernel-ai-capabilities` (comma list), in the SDK's order.
 * 1.15.0 (R20 HF-8в): `coverage-check-v1` — a request with `coverageCheck` says it (with `context-v1`: the answer rides
 * in the context frame); only a request built from a proof does, so ChatSpace never says it.
 * `hi-start-proof-v1` (HF-5) admits the three Hi fields on Fansly; ChatSpace never says it either.
 * `hi-fan-account-v1` (2026-10-26) admits Hi's `fanAccount` on Fansly, to a hub that lists it among its capabilities.
 * `coach-depth-v1` (2026-10-27): a Coach question reads past 1500 and may get a ```more note, from a hub that lists it.
 * `fan-custom-name-v1` (2026-10-30) admits OnlyFans' `fanCustomName`, to a hub that lists it among its capabilities.
 */
export const AI_STREAM_CAPABILITIES = ['debug-input-v1', 'context-v1', 'split-all-v1', 'coverage-check-v1', 'hi-start-proof-v1', 'hi-fan-account-v1', 'coach-depth-v1', 'fan-custom-name-v1'] as const;
export const AiStreamCapabilitySchema = z.enum(AI_STREAM_CAPABILITIES);
export type AiStreamCapability = z.infer<typeof AiStreamCapabilitySchema>;

/** An unknown flag name, or a known one missing from the record, is off. */
export function isFlagOn(flags: Readonly<Record<string, boolean>>, flag: ClientFeatureFlag): boolean {
  return Object.prototype.hasOwnProperty.call(flags, flag) && flags[flag] === true;
}

export function hasCapability(capabilities: readonly string[], capability: ClientHubCapability | AiStreamCapability): boolean {
  return capabilities.includes(capability);
}

/** Narrows an open token against a known list; unknown → null (the caller treats it as off/unknown). */
export function narrowToken<const T extends string>(known: readonly T[], token: string): T | null {
  return (known as readonly string[]).includes(token) ? (token as T) : null;
}

// ── Host account → page binding keys (bootstrap `bindingsByHost`) ──────────

/** Namespace of each host's accounts in `bindingsByHost` keys; `fansly` is confirmed by R20. */
export const HOST_BINDING_NAMESPACES = { chatspace: 'onlymonster', 'fansly-web': 'fansly', 'telegram-web': 'telegram' } as const satisfies Record<HostKind, string>;

/** `onlymonster:<accountId>` — the owner's explicit binding key for a host account (§8.3, critic item 3). */
export function hostBindingKey(host: HostKind, hostAccountId: NativeId): string {
  return `${HOST_BINDING_NAMESPACES[host]}:${hostAccountId}`;
}
