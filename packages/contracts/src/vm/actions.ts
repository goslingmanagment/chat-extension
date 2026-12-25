// UI actions (architecture.md §10.2 «Действия UI»): the only way the UI asks
// for anything. The UI holds opaque handles and operation/part numbers, never
// a target, a persona, a model or a provider address; the controller fills in
// the target and the policy and re-checks ownership of every result, variant
// and part before an insert or a send. Objects are strict: an extra key is a
// rejection, so the UserOptions allowlist holds at run time too.

import * as z from 'zod/mini';

import { CgCodeSchema, SettingsRouteSchema } from '../errors';
import { FAN_BADGE_MARKS } from '../fan-badges';
import { FeatureIdSchema, RecapReaderSchema, ToneSchema } from '../features';
import { MediaFolderIdSchema } from '../send-media';
import { HubIntIdSchema, IsoTimestampSchema, NativeIdSchema, PersonaKeySchema, UuidSchema, boundedText, displayText } from '../primitives';
import { SETTINGS_RANGES, SettingsV1Schema, UI_TEXT_SIZES } from '../settings';
import type { VoiceTone } from '../voice';
import { AI_REQUEST_LIMITS, COACH_LIMITS, PART_LIMITS, SEND_LIMITS, SIGN_IN_LIMITS } from '../limits';
import { type SpendersPeriodSchema } from '../tab-messages';
import { BATCH_LISTS } from './batch';
import { OUTREACH_CONDITIONS, OUTREACH_PANES, OUTREACH_TABS } from './outreach-ids';
import { ONLINE_CHOICES, ONLINE_TABS } from './online-ids';
import { QUEUE_SKIP_REASONS } from './queues-ids';

/** The old Fansly extension's persona export may carry the old local persona texts too: a generous bound. */
export const LEGACY_PERSONAS_MAX_CHARS = 4_000_000;
import { HandleSchema, JOURNAL_KINDS, MOUNT_SURFACES, OVERLAY_SURFACES, ViewSelectorSchema } from './selectors';

const ui = SettingsV1Schema.shape.ui.shape;
const generation = SettingsV1Schema.shape.generation.shape;
const sound = SettingsV1Schema.shape.sound.shape;
const debug = SettingsV1Schema.shape.debug.shape;
const onboarding = SettingsV1Schema.shape.onboarding.shape;

/**
 * Settings the UI changes directly with SetPreference, by their path in
 * SettingsV1, each with the value schema of that setting. Maps (account
 * labels, muted accounts, persona per page) have their own actions; the
 * background owns the write and answers with a revision (ST-013…ST-015).
 * `hub.*` and `debug.*` are written only from the options page
 * (`settings.patchRestricted`); a tab's controller refuses them.
 */
export const PREFERENCE_VALUE_SCHEMAS = {
  'hub.baseUrl': SettingsV1Schema.shape.hub.shape.baseUrl,
  'ui.theme': ui.theme,
  'ui.locale': ui.locale,
  'ui.hints': ui.hints,
  'ui.resultStyle': ui.resultStyle,
  // 1.26.0 (X55): stored as optional (absent — normal), set as one of the two sizes.
  'ui.textSize': z.enum(UI_TEXT_SIZES),
  'generation.split': generation.split,
  // 1.52.0: «Учитывать Recap» per feature, stored as optional (absent — the shared `generation.recap`, then on).
  'generation.recapBy.reply': z.boolean(),
  'generation.recapBy.fix': z.boolean(),
  'generation.recapBy.ping': z.boolean(),
  'generation.recapBy.coach': z.boolean(),
  'generation.windows.quick': generation.windows.shape.quick,
  'generation.windows.ping': generation.windows.shape.ping,
  'generation.windows.improve': generation.windows.shape.improve,
  'generation.windows.deep': generation.windows.shape.deep,
  'generation.coach.historyLimit': generation.coach.shape.historyLimit,
  'generation.coach.autoRecap': generation.coach.shape.autoRecap,
  // 2026-10-27: stored as optional (absent — 300), set as a number in its range.
  'generation.coach.window': z.int().check(z.gte(SETTINGS_RANGES.coachWindow.min), z.lte(SETTINGS_RANGES.coachWindow.max)),
  'sound.messages.on': sound.messages.shape.on,
  'sound.messages.tone': sound.messages.shape.tone,
  'sound.subscribers.on': sound.subscribers.shape.on,
  'sound.subscribers.tone': sound.subscribers.shape.tone,
  'sound.volume': sound.volume,
  'debug.enabled': debug.enabled,
  'debug.renderTrace': debug.renderTrace,
  'onboarding.checklistDismissed': onboarding.checklistDismissed,
  'onboarding.keysFooter.dismissed': onboarding.keysFooter.shape.dismissed,
} as const;

export type PreferenceKey = keyof typeof PREFERENCE_VALUE_SCHEMAS;
export const PREFERENCE_KEYS = Object.keys(PREFERENCE_VALUE_SCHEMAS) as PreferenceKey[];
export const PreferenceKeySchema = z.enum(PREFERENCE_KEYS as [PreferenceKey, ...PreferenceKey[]]);
export type PreferenceValues = { readonly [K in PreferenceKey]: z.infer<(typeof PREFERENCE_VALUE_SCHEMAS)[K]> };

/**
 * The allowlist of what a person may choose for one generation (§10.2):
 * tone (Reply only, one-off, Б1), Split (Б7), the message window (clamped by
 * the controller to settings and bootstrap `deepMax`), the variant count (Hi),
 * the Coach question, preset and «приложить мой ответ». The Recap mode is the
 * feature itself (`recap` / `recap-short`). No persona, model or provider.
 */
export const UserOptionsSchema = z.strictObject({
  tone: z.optional(z.nullable(ToneSchema)),
  split: z.optional(z.boolean()),
  window: z.optional(z.int().check(z.gte(AI_REQUEST_LIMITS.messageCountMin), z.lte(AI_REQUEST_LIMITS.messageCountMax))),
  variants: z.optional(z.union([z.literal(1), z.literal(3)])),
  question: z.optional(boundedText(COACH_LIMITS.questionMaxChars)),
  preset: z.optional(z.literal('situation')),
  attachMyDraft: z.optional(z.boolean()),
});
export type UserOptions = z.infer<typeof UserOptionsSchema>;

/** Where Navigate goes. Host navigation happens only on a human click or key, through the dispatcher (§6.9). */
export const NavigationTargetSchema = z.discriminatedUnion('kind', [
  /**
   * Open a fan's chat in ChatSpace: «Открыть чат», «Перейти», a palette or quick-jump row, a toast. 1.73.0: `newTab` —
   * ⌘/Ctrl+click: in a new tab of the browser, this tab and its windows stay as they are.
   */
  z.strictObject({ kind: z.literal('chat'), targetHandle: HandleSchema, newTab: z.optional(z.literal(true)) }),
  /** J / K over the chat list the person sees. */
  z.strictObject({ kind: z.literal('chat-step'), direction: z.enum(['next', 'previous']) }),
  /** ⌘U / Ctrl+U. */
  z.strictObject({ kind: z.literal('next-unread') }),
  /** ⌘1–9: the N-th chat of the visible list. */
  z.strictObject({ kind: z.literal('chat-slot'), slot: z.int().check(z.gte(1), z.lte(9)) }),
  /** «к вкладке» of an OnlyMonster account (Б13). */
  z.strictObject({ kind: z.literal('account'), accountHandle: HandleSchema }),
  z.strictObject({ kind: z.literal('surface'), surface: z.enum(OVERLAY_SURFACES), open: z.boolean() }),
  z.strictObject({ kind: z.literal('page'), page: z.enum(['whats-new', 'changelog']) }),
  /** 1.35.0 (X61): the popup's «Открыть ChatSpace» — the build's own site in a new tab, at its address of the manifest. */
  z.strictObject({ kind: z.literal('site-home') }),
  /**
   * 2026-11-12: the popup's «Мои смены» — Workboard's «Мои смены» in a new tab, signed in by the hub's one-time link;
   * `next` (hub #1225) — another of Workboard's screens, the shift to hand in («Сдать смену»). Absent — «Мои смены».
   */
  z.strictObject({ kind: z.literal('workboard'), next: z.optional(boundedText(2048).check(z.startsWith('/workboard/'))) }),
  /** debug-prompt.html with the snapshot's opaque token (DB-007). */
  z.strictObject({ kind: z.literal('debug-prompt'), promptHandle: HandleSchema }),
  z.strictObject({ kind: z.literal('journal'), journal: z.enum(JOURNAL_KINDS) }),
]);
export type NavigationTarget = z.infer<typeof NavigationTargetSchema>;

export type SpendersPeriod = z.infer<typeof SpendersPeriodSchema>;
/** The board periods (same list as the `spenders.board` request, pinned by a test); kept local so actions do not load the tab registry. */
const SpendersPeriodChoiceSchema = z.enum(['lifetime', '30d', 'mtd', '7d', 'today'] as const satisfies readonly SpendersPeriod[]);
/**
 * Board filters (SP-008…SP-010): one pressed at a time per group, the controller decides the grouping. 1.44.0: the
 * fans silent 8–21 and more than 21 full days since their last message (§8.7 «Молчание»; the statistics' «Кому
 * написать» opens them).
 */
/**
 * 2026-11-12: «Ушедшие» of the menu «Фильтр» — the fans the page does not see (deleted, blocked, not seen): shown with
 * the rest (`gone-show`, the default), hidden, or alone. Its own group, beside the others; «Все» keeps it.
 */
export const SPENDERS_GONE_FILTERS = ['gone-show', 'gone-hide', 'gone-only'] as const;
export type SpendersGoneFilter = (typeof SPENDERS_GONE_FILTERS)[number];
export const SPENDERS_FILTERS = ['all', 'waiting', 'new', 'we-wrote', 'fan-wrote', 'history', 'no-history', 'silent-8-21', 'silent-over-21', ...SPENDERS_GONE_FILTERS] as const;
export type SpendersFilter = (typeof SPENDERS_FILTERS)[number];
/**
 * 1.44.0: a click on a column's header. `sum` — «Потратил», by the lifetime under the tiers' headers; `waiting` — «Ждёт
 * ответа», the fans who wait first, the longest waiting on top, then the rest by the lifetime; `we-wrote` — «Мы
 * писали», the longest since our last message first; `period` — the period's column. The last two are one flat list.
 */
export const SPENDERS_SORTS = ['sum', 'waiting', 'we-wrote', 'period'] as const;
export type SpendersSort = (typeof SPENDERS_SORTS)[number];

export const NEWCOMERS_TABS = ['todo', 'all'] as const;
/** Chat Memory week 3, «Очередь» of the fan panel: «Ждут», «Вернуть», «Передача». */
export const QUEUE_TABS = ['waiting', 'handoff'] as const;
export type QueueTab = (typeof QUEUE_TABS)[number];
export type NewcomersTab = (typeof NEWCOMERS_TABS)[number];
/** Greeting status filters with counters (NF-008). */
export const GREETING_FILTERS = ['any', 'none', 'sending', 'stopped', 'greeted', 'replied'] as const;
export type GreetingFilter = (typeof GREETING_FILTERS)[number];
/** «Новые» window, hours (§8.5: quick 24/48/72/168, any 1–720 within bootstrap `audienceWindowHours`). */
export const NEWCOMERS_WINDOW_HOURS = { min: 1, max: 720, quick: [1, 3, 6, 12, 24, 48, 72, 168, 336, 720], default: 48 } as const;

/**
 * 1.15.0 (R20 P10a): the status filters of a list a background pass checks (NF-006; `NewcomersVM.pass`): «Не писали»,
 * «В очереди», «Ждёт ответа», «Не проверены», «Нельзя написать», «Уже писали».
 */
export const NEWCOMER_CHECK_FILTERS = ['any', 'ready', 'pending', 'reply', 'unchecked', 'dm-closed', 'contacted'] as const;
export type NewcomerCheckFilter = (typeof NEWCOMER_CHECK_FILTERS)[number];

export const RECAP_LENGTHS = ['short', 'full'] as const;
export type RecapLength = (typeof RECAP_LENGTHS)[number];

/** Recap of the open chat: the analysis view of the dock sheet (ui-design §4.11). 1.51.0: Review is a turn of Coach's dialog. */
export const ANALYSIS_VIEWS = ['recap'] as const;
export type AnalysisView = (typeof ANALYSIS_VIEWS)[number];
/** Where an analysis view is shown: the dock sheet, the «Развернуть ↗» dialog (UI-014), or hidden (kept). */
export const ANALYSIS_MODES = ['sheet', 'expanded', 'hidden'] as const;
export type AnalysisMode = (typeof ANALYSIS_MODES)[number];

/**
 * The studio's presets and the bound of the script it edits (voice.ts `VOICE_TONES` and the script cap of its limits),
 * repeated here so the UI's actions load no schema of the voice module (the dock's first chunk); a test holds both.
 */
export const VOICE_ACTION_TONES = ['calm', 'warm', 'playful'] as const satisfies readonly VoiceTone[];
export const VOICE_ACTION_SCRIPT_MAX_CHARS = 5_000;

const part = z.int().check(z.gte(0), z.lte(PART_LIMITS.maxParts - 1));
const variant = z.optional(z.int().check(z.gte(0), z.lte(PART_LIMITS.maxVariants - 1)));
const act = <T extends string, S extends z.core.$ZodLooseShape>(type: T, shape: S) => z.strictObject({ type: z.literal(type), ...shape });

const GenerateActionSchema = act('Generate', {
  targetHandle: HandleSchema,
  feature: FeatureIdSchema,
  options: UserOptionsSchema,
}).check(
  z.refine((a) => a.options.tone === undefined || a.options.tone === null || a.feature === 'reply', {
    message: 'a tone belongs to Reply only',
  }),
  z.refine((a) => a.options.variants === undefined || a.feature === 'hi', { message: 'variants belong to Hi only' }),
  z.refine(
    (a) => (a.options.question === undefined && a.options.preset === undefined && a.options.attachMyDraft === undefined) || a.feature === 'coach',
    { message: 'question, preset and attachMyDraft belong to Coach only' },
  ),
  z.refine((a) => a.options.split !== true || (a.feature !== 'recap' && a.feature !== 'recap-short' && a.feature !== 'review'), {
    message: 'Recap and Review are not messages to the fan: no Split',
  }),
);

const SetPreferenceActionSchema = act('SetPreference', { key: PreferenceKeySchema, value: z.unknown() }).check(
  z.refine((a) => PREFERENCE_VALUE_SCHEMAS[a.key].safeParse(a.value).success, { message: 'value does not fit the preference' }),
);

export const UiActionSchema = z.discriminatedUnion('type', [
  // ── generation and results (§10.2) ──
  GenerateActionSchema,
  /** «Ещё раз»: a new generation with the original's tone, bypassing the result cache (AI-007, AI-128). */
  act('Regenerate', { operationId: UuidSchema }),
  act('CancelGeneration', { operationId: UuidSchema }),
  /** «Скрыть»: collapses, keeps the result; the same click with the same parameters opens it again. */
  act('HideResult', { operationId: UuidSchema }),
  /** «Развернуть ↗» (UI-014). */
  act('ExpandResult', { operationId: UuidSchema, expanded: z.boolean() }),
  /** The one-off tone of the next Reply in this target; «Без тона» = null (AI-005, AI-008). */
  act('SetTone', { targetHandle: HandleSchema, tone: z.nullable(ToneSchema) }),
  /**
   * Split of the dock's next Reply and Fix (2026-10-22, as the old Fansly extension): for this tab's session only, never
   * stored. A new tab starts from the settings' «Split по умолчанию» (`generation.split`, SetPreference).
   */
  act('SetSplit', { split: z.boolean() }),
  /**
   * 1.48.0: «с Recap» of the open chat — `feature` (1.52.0: each reader has its own) reads the fan's Recap (true) or
   * not: the tick in an answer's head and Coach's «Учитывать Recap». For this tab's session, as Split; it starts from
   * the settings' «Учитывать Recap» of that feature. `again` — the head's tick: the same click asks that answer again
   * («Ещё раз») with the new tick.
   */
  act('SetRecap', { feature: RecapReaderSchema, on: z.boolean(), again: z.optional(UuidSchema) }),
  act('InsertPart', { operationId: UuidSchema, variant, part }),
  /** Fix: the click is the consent for the revision Fix was made from (Б2). */
  act('ReplaceMyDraft', { operationId: UuidSchema, part }),
  /** «Вернуть мой текст», 30 s after Fix, CAS on the post-Fix revision. */
  act('RestoreMyDraft', { operationId: UuidSchema }),
  act('AnswerConfirm', { confirmationId: UuidSchema, choice: z.enum(['replace', 'append', 'cancel']) }),
  act('OpenAndInsertPart', { operationId: UuidSchema, variant, part }),
  /**
   * X8: a button click only; never a hotkey, never «send all», never the next
   * part by itself. `anyway` — «Отправить всё равно» on a freshness warning. `textOnly` — a surface that shows only the
   * text (the «Ждёт приветствия» toast): the media picked for the chat stay in its picker and do not go with it.
   */
  act('SendPart', { operationId: UuidSchema, variant, part, anyway: z.optional(z.literal(true)), textOnly: z.optional(z.literal(true)) }),
  /**
   * A preview part the person edits before sending (2026-10-20 audit, row 1): `text` — the part as it is to go (opens
   * the editor), null — back to the AI text. Local only: what «Отправить» then sends is this text.
   */
  act('EditPart', { operationId: UuidSchema, variant, part, text: z.nullable(displayText(SEND_LIMITS.previewDraftMaxChars)) }),
  /** «Отправить» of the preview's draft field: the person's own text, one message, by this click (row 1). */
  act('SendDraft', { targetHandle: HandleSchema }),
  act('OpenChatToVerify', { attemptId: UuidSchema, newTab: z.optional(z.literal(true)) }),
  /** Writes `copied` only after the clipboard write succeeded. */
  act('Copy', { artifactHandle: HandleSchema }),

  // ── previews, archive, Recap, Coach ──
  act('OpenPreview', { targetHandle: HandleSchema }),
  act('RefreshArchive', { targetHandle: HandleSchema }),
  /** Older feed pages by the server cursor when scrolling up (SP-053). */
  act('LoadOlder', { targetHandle: HandleSchema }),
  /** The local draft of a preview (Fix source, a greeting): never goes to ChatSpace by itself. */
  act('SetPreviewDraft', { targetHandle: HandleSchema, text: displayText(SEND_LIMITS.previewDraftMaxChars) }),
  /**
   * 1.30.0 (X53): the media picker of a preview — open or close it; choose a folder; read the next page of the folders
   * or of the folder's media; pick a medium behind the price or as a free preview (`free`, the picker's step: the
   * previews lead the message, each kind in the order of the clicks), drop it or turn it into the other; the price as
   * typed; drop every pick; read again what failed. None of it sends: the picks go with the next part whose «Отправить»
   * the person clicks.
   */
  act('SetMediaOpen', { targetHandle: HandleSchema, open: z.boolean() }),
  act('ChooseMediaFolder', { targetHandle: HandleSchema, folder: MediaFolderIdSchema }),
  act('LoadMoreMedia', { targetHandle: HandleSchema, what: z.enum(['folders', 'items']) }),
  act('PickMedia', { targetHandle: HandleSchema, mediaId: NativeIdSchema, free: z.boolean() }),
  act('SetMediaPrice', { targetHandle: HandleSchema, text: displayText(16) }),
  act('ClearMedia', { targetHandle: HandleSchema }),
  act('RetryMedia', { targetHandle: HandleSchema }),
  /**
   * «Коротко | Полностью», «Открыть последний»: shows a saved slot, never generates. 1.26.0 (X55): the full one opens in
   * the «Развернуть ↗» window; `panel` — asked from the fan panel's Recap tab, which shows it itself: no window over it.
   */
  act('ShowRecap', { length: z.enum(RECAP_LENGTHS), panel: z.optional(z.literal(true)) }),
  /**
   * «↻ Обновить»: a new Recap from the fresh archive, bypassing the cache. `panel` (1.26.0, X55) — asked from the fan
   * panel's Recap tab or Coach's Recap line, which show it themselves: no window over them, no sheet of the dock behind.
   */
  act('RefreshRecap', { length: z.enum(RECAP_LENGTHS), panel: z.optional(z.literal(true)) }),
  act('NewCoachDialog', {}),
  /**
   * 2026-10-27: how many of the open chat's latest messages Coach reads from the next question on — the window's
   * «300 сообщений ▾». For this tab's session and this chat only; the settings' number is where every chat starts.
   */
  act('SetCoachDepth', { targetHandle: HandleSchema, window: z.int().check(z.gte(AI_REQUEST_LIMITS.messageCountMin), z.lte(AI_REQUEST_LIMITS.messageCountMax)) }),
  /** CG-RECAP-SAVE «Сохранить ещё раз»: the idempotent dossier reference write only, never a new generation. */
  act('RetryRecapSave', { length: z.enum(RECAP_LENGTHS) }),
  /**
   * Where Recap of the open chat is shown (1.2.0): the dock sheet, the
   * «Развернуть ↗» dialog (UI-014) or hidden — kept, the same button opens it
   * again. It follows the open chat and may have no operation (a saved
   * Recap), so HideResult and ExpandResult, which name an operation, cannot
   * address it. Never generates: a Recap sheet with nothing saved shows the
   * picker («Собрать коротко / полностью»). 1.51.0: Review is no view of its
   * own any more — it is a turn of Coach's dialog.
   */
  act('ShowAnalysis', { view: z.enum(ANALYSIS_VIEWS), mode: z.enum(ANALYSIS_MODES) }),

  // ── voice notes (1.47.0) ──
  /**
   * The Voice chip (`open: true`) and the studio's «Скрыть» (`false`): the chat's studio in the dock's sheet. Opened
   * with nothing written yet and a draft in the field, it writes the script at once (free of characters).
   */
  act('ShowVoice', { targetHandle: HandleSchema, open: z.boolean() }),
  /**
   * A preset or «Переписать»: a new script in this tone (free of characters; the takes stay). `field` — from the draft
   * in the field now (an empty studio, «Новый войс»); `session` — from the draft the session's script came from.
   * `confirmed` — the person agreed to lose their own edits of the script.
   */
  act('WriteVoiceScript', { targetHandle: HandleSchema, tone: z.enum(VOICE_ACTION_TONES), from: z.enum(['field', 'session']), confirmed: z.optional(z.literal(true)) }),
  /** «Отменить» while the script is written. */
  act('CancelVoiceScript', { targetHandle: HandleSchema }),
  /** The person's text of the script, as typed (the controller keeps it and stores it a moment later). */
  act('EditVoiceScript', { targetHandle: HandleSchema, text: displayText(VOICE_ACTION_SCRIPT_MAX_CHARS) }),
  /** «Вернуть текст AI». */
  act('RevertVoiceScript', { targetHandle: HandleSchema }),
  /** «Озвучить» / «Ещё вариант»: a paid take of the script as it stands, by this click. */
  act('MakeVoiceTake', { targetHandle: HandleSchema }),
  /** The take «Прикрепить» puts into the field. */
  act('SelectVoiceTake', { targetHandle: HandleSchema, takeId: UuidSchema }),
  /** «Проверить» of a take: a free read of its state; a create with no answer is asked again by the same id. */
  act('CheckVoiceTake', { targetHandle: HandleSchema, takeId: UuidSchema }),
  /**
   * «Прикрепить»: the take's MP3 into the chat's field, the site's own way; never sent. `again` — the person confirmed
   * a second handover of a take whose first one was not seen.
   */
  act('AttachVoiceTake', { targetHandle: HandleSchema, takeId: UuidSchema, again: z.optional(z.literal(true)) }),
  /** «Скачать MP3». */
  act('DownloadVoiceTake', { targetHandle: HandleSchema, takeId: UuidSchema }),
  /** «Новый войс»: the session goes (the hub keeps its audio); `confirmed` — the person agreed to leave unattached takes. */
  act('NewVoice', { targetHandle: HandleSchema, confirmed: z.optional(z.literal(true)) }),
  /** «Убрать текст» after an attach: the draft's text leaves the chat's field (nothing is sent). */
  act('ClearVoiceDraft', { targetHandle: HandleSchema }),
  /** «Вернуть текст»: the text «Убрать текст» took goes back into the field. */
  act('RestoreVoiceDraft', { targetHandle: HandleSchema }),
  /** The studio's question goes away unanswered («Отмена»). */
  act('DismissVoiceConfirm', { targetHandle: HandleSchema }),

  // ── lists ──
  act('SetSpendersPeriod', { period: SpendersPeriodChoiceSchema }),
  act('SetSpendersFilter', { filter: z.enum(SPENDERS_FILTERS) }),
  act('SetSpendersSort', { sort: z.enum(SPENDERS_SORTS) }),
  /** «Сбросить фильтры». */
  act('ResetFilters', { list: z.enum(['spenders', 'newcomers']) }),
  /**
   * Debounced by the controller (150 ms, IME-safe, SP-019). `now` — Enter in the field: the list follows at once, so the
   * top match the same key opens is the one of what was typed (the old Fansly board's Enter).
   */
  act('Search', { list: z.enum(['spenders', 'newcomers', 'palette', 'outreach', 'online']), query: displayText(200), now: z.optional(z.literal(true)) }),
  /** A collapsed shelf «ещё N · показать», or a click on a shelf in the stats (SP-045). */
  act('RevealShelf', { shelfId: HandleSchema }),
  /** 1.38.0 (X67): a tier chip of the board («🐳 Whale 42»): the list shows that shelf alone; null — every shelf. */
  act('SetSpendersShelf', { shelfId: z.nullable(HandleSchema) }),
  act('SetStatsExpanded', { expanded: z.boolean() }),
  /** 1.44.0: the statistics column beside the list (the rail's click, ›, S); false — the rail at the window's edge. */
  act('SetStatsOpen', { open: z.boolean() }),
  act('SetNewcomersTab', { tab: z.enum(NEWCOMERS_TABS) }),
  act('SetNewcomersFilter', { filter: z.enum(GREETING_FILTERS) }),
  /** 1.15.0 (R20 P10a): a status filter of a list a background pass checks. */
  act('SetNewcomersCheckFilter', { filter: z.enum(NEWCOMER_CHECK_FILTERS) }),
  /**
   * 1.15.0 (R20 P10b1): the queue of a background pass (`NewcomersVM.pass.run`, NF-038) — «Пауза» (`false`: it stops
   * after the request in flight) or «Проверить оставшихся» (`true`: it checks the fans left).
   */
  act('SetNewcomersPassRunning', { running: z.boolean() }),
  /** 1.15.0 (R20 P10b1): «Проверить следующим» / «Проверить чат» (NF-038): this fan's chat is checked next, or now. */
  act('CheckNewcomerNext', { targetHandle: HandleSchema }),
  /**
   * 1.15.0 (R20 P10b2): «Исключить из очереди» (`true`) / «Вернуть в очередь» (`false`) of a fan nobody can write to
   * (FS-NEW-2, `NewcomerCardVM.exclude`): out of «К обработке» and back, kept in this browser.
   */
  act('ExcludeNewcomer', { targetHandle: HandleSchema, excluded: z.boolean() }),
  /**
   * 1.15.0 (R20 P10c): «Отправить» on the card of a fan a background pass checked (FS-NEW-3, NF-019): one click, one
   * attempt of the background's send with the hub's custody; the field's content goes, never repeated. `textOnly` — the
   * reminder's toast, which shows the greeting only: the media picked on the fan's card stay there (2026-10-29 review).
   */
  act('SendNewcomerGreeting', { targetHandle: HandleSchema, textOnly: z.optional(z.literal(true)) }),
  /** 1.15.0 (R20 P10c): «Открыть и вставить» of that card: the fan's chat opens with the field's text for the person's own send. */
  act('InsertNewcomerGreeting', { targetHandle: HandleSchema }),
  /**
   * 1.54.0: «Hi» of a greeting reminder's toast; 2026-10-26 — the fan's chat opens and the dock's Hi writes the greeting
   * into its field, by this one click. 1.68.0 (the owner, 2026-10-29: «Hi прямо в напоминании»): `here` — the greeting is
   * written for the fan without opening their chat and stands in the toast for its own «Отправить»; `again` — another
   * variant of the one there. Without `here` it is «Открыть чат»: the old way into the fan's chat.
   */
  act('GreetNewcomer', { targetHandle: HandleSchema, here: z.optional(z.literal(true)), again: z.optional(z.literal(true)) }),
  act('SetNewcomersWindow', { hours: z.int().check(z.gte(NEWCOMERS_WINDOW_HOURS.min), z.lte(NEWCOMERS_WINDOW_HOURS.max)) }),
  /**
   * 2026-12-06 (the owner: the shift's greeting backlog, 1–24 h): «Новые» of the page on the fans nobody greeted between
   * an hour and a day ago (24 h, «Поздороваться», «Не поздоровались»), those who got nothing at all first. `pageId` —
   * another page this ChatSpace has loaded: the tab moves to its account first (one `navigate` token of the click).
   * Absent — this tab's page when fans wait there; else the summary of every page.
   */
  act('OpenNewcomersBacklog', { pageId: z.optional(HubIntIdSchema) }),
  act('LoadMore', { list: z.enum(['spenders', 'newcomers']) }),
  /**
   * 1.32.0: ticks (`picked`) or unticks fans of a list for a batch — one row, or every row the list shows; the list keeps
   * at most `BATCH_LIMITS.picks`. Nothing starts.
   */
  act('SetBatchPick', { list: z.enum(BATCH_LISTS), targetHandles: z.array(HandleSchema).check(z.minLength(1), z.maxLength(1000)), picked: z.boolean() }),
  /**
   * 1.32.0: «Сгенерировать для N» — one generation per ticked fan, a few at a time, by this one click. Never a send: each
   * result waits on its fan's card for the person's own «Отправить».
   */
  act('GenerateBatch', { list: z.enum(BATCH_LISTS) }),
  /** 1.32.0: «Остановить» — the fans still waiting their turn are not started; those generating finish. */
  act('StopBatch', { list: z.enum(BATCH_LISTS) }),
  /** 1.32.0: «Очистить» — the rows forget the batch; the results stay on the fans' cards. */
  act('ClearBatch', { list: z.enum(BATCH_LISTS) }),
  /**
   * «Отправить всем» of «Новые» (the owner, 2026-10-27): every ready greeting of the batch goes by this one click, one
   * after another with a second between them (and no faster than the hub's minute limit), each as its row's own
   * «Отправить» would send it. Nothing indeterminate is sent again; «Остановить» (`StopBatchSend`) ends it.
   */
  act('SendBatch', { list: z.enum(['newcomers', 'queue']) }),
  /** «Остановить» of «Отправить всем»: what has not gone stays on its row for its own «Отправить». */
  act('StopBatchSend', { list: z.enum(['newcomers', 'queue']) }),
  /**
   * 1.63.0, the window of «Рассылка» (vm/outreach): one move of the person, nothing sent — `open` from Spenders (its ticked
   * fans or its tier become the audience) or ⌘K; `minimized` — the window folds into the chip in the page's corner and
   * back; the common text; a tier or a condition of «Кому» (`amount` — «Потратил больше» in dollars as typed); a fan
   * ticked or not (`tick`, or every fan of the list with `tickAll`); the list's tab; the pane on the right while no fan
   * is chosen; `fresh` — «Новая рассылка»: the
   * versions and the marks go; `refresh` — the board and what came of the sends are read again; `resume` (1.71.0) — an
   * outreach kept on this computer («Рассылки» in the head) becomes the window's again, as it was left.
   */
  act('SetOutreach', {
    open: z.optional(z.boolean()),
    minimized: z.optional(z.boolean()),
    refresh: z.optional(z.literal(true)),
    text: z.optional(z.string().check(z.maxLength(5_000))),
    tier: z.optional(z.strictObject({ id: HandleSchema, on: z.boolean() })),
    condition: z.optional(z.strictObject({ id: z.enum(OUTREACH_CONDITIONS), on: z.optional(z.boolean()), amount: z.optional(z.string().check(z.maxLength(16))) })),
    tick: z.optional(z.strictObject({ targetHandle: HandleSchema, on: z.boolean() })),
    tickAll: z.optional(z.boolean()),
    tab: z.optional(z.enum(OUTREACH_TABS)),
    pane: z.optional(z.enum(OUTREACH_PANES)),
    /** Fansly's «Из постов» sheet open or closed (the vault's sheet is the picker's own `SetMediaOpen`). */
    sheet: z.optional(z.boolean()),
    post: z.optional(z.strictObject({ contentType: z.union([z.literal(1), z.literal(2)]), contentId: z.string().check(z.regex(/^[1-9][0-9]{0,23}$/)), picked: z.boolean() })),
    fresh: z.optional(z.literal(true)),
    resume: z.optional(z.string().check(z.minLength(1), z.maxLength(64))),
  }),
  /**
   * The row's or the card's «Отправить» of one fan's version: the version, with the offer's media or the fan's own — one
   * click, one message, one attempt; `anyway` passes «Не проверить, писал ли фан новое» (ChatSpace, a version by the archive).
   */
  act('SendOutreach', { targetHandle: HandleSchema, anyway: z.optional(z.literal(true)) }),
  /**
   * 1.63.0: «Ещё раз» — another version for this fan, or «Написать для …» — a fan of the chosen tiers written for alone
   * after the versions of the rest. Nothing is sent. Several fans at once («Написать N версий», «Переписать N», «Дописать
   * N») are `GenerateBatch` of `outreach`.
   */
  act('RewriteOutreach', { targetHandle: HandleSchema }),
  /** 1.63.0: «Править» — the person's own words for this fan's version (null — back to Fix's). Nothing is sent. */
  act('EditOutreach', { targetHandle: HandleSchema, text: z.nullable(z.string().check(z.maxLength(5_000))) }),
  /** «Убрать» of the outreach's media: text alone from now on; a fan's own picks stay. Nothing is sent. */
  act('ClearOutreachMedia', {}),
  /** 1.63.0: «Вернуть общее» — this fan takes the outreach's media again instead of their own picks. Nothing is sent. */
  act('ResetOutreachMedia', { targetHandle: HandleSchema }),
  /**
   * 1.65.0, the window of «Онлайн» (vm/online): one move of the person, nothing sent — `open` (the bar's «Онлайн», ⌘K);
   * the list's tab; `minutes` — «Зашли за»; `refresh` — the hub's list read again now; `badges` — «Значки»: every tick now, none — everyone.
   */
  act('SetOnline', {
    open: z.optional(z.boolean()),
    tab: z.optional(z.enum(ONLINE_TABS)),
    minutes: z.optional(z.union([z.literal(10), z.literal(30), z.literal(120)])),
    refresh: z.optional(z.literal(true)),
    badges: z.optional(z.array(z.enum(FAN_BADGE_MARKS)).check(z.maxLength(FAN_BADGE_MARKS.length))),
  }),
  /**
   * 1.65.0: a fan of «Онлайн» chosen — a click on the row, or J / K (`keys`: the card follows once the keys stop): their
   * card opens. Nothing is written or sent: the card's «Reply», «Hi», «Ping», «Шаблон» write (2026-10-26).
   */
  act('SelectOnline', { targetHandle: HandleSchema, keys: z.optional(z.literal(true)) }),
  /**
   * 1.65.0: «Отправить →» of a fan of «Онлайн»: the text, one click, one message, one attempt; the next fan's card opens
   * (nothing is written there by itself). `anyway` passes the card's warning («Отправить всё равно»). `own` — the field
   * «Свой текст»'s «Отправить»: the person's own words become the fan's text and go by this click, unless a warning holds them.
   */
  act('SendOnline', { targetHandle: HandleSchema, anyway: z.optional(z.literal(true)), own: z.optional(z.string().check(z.minLength(1), z.maxLength(5_000))) }),
  /**
   * 1.65.0: «Ещё раз» — the AI writes the fan's text again —, «Другой шаблон» — the guide's next text. 2026-10-26: `act` —
   * the card's «Reply», «Hi», «Ping», «Шаблон» or «Fix» (the person's own words rewritten): that text is written for the
   * fan (the AI's by this click). Nothing is sent.
   */
  act('RewriteOnline', { targetHandle: HandleSchema, act: z.optional(z.enum(ONLINE_CHOICES)) }),
  /** 1.65.0: «Править» — the person's own words for the fan's text (null — back to the AI's or the guide's). Nothing is sent. */
  act('EditOnline', { targetHandle: HandleSchema, text: z.nullable(z.string().check(z.maxLength(5_000))) }),
  /** «Пропустить» for this pass, `skip: false` for «Вернуть». In «Ответили» the click belongs to that answer only. */
  act('SkipOnline', { targetHandle: HandleSchema, skip: z.boolean(), answeredAt: z.optional(IsoTimestampSchema) }),
  /** 1.65.0: «Не предлагать» for the page's whole team (the hub keeps it); `dismiss: false` — «Вернуть». Nothing is sent. */
  act('DismissOnline', { targetHandle: HandleSchema, dismiss: z.boolean() }),
  /**
   * 2026-10-29, the window of «Очереди» (vm/queues): one move of the person, nothing sent — `open` (the bar's «Очереди»,
   * ⌘K); `queue` — a queue's chip chosen (its portion is taken); `refresh` — the list read again now; `more` — «Ещё 10»
   * past the day's portion, or the next portion once one is done. A fan's card, its text and its «Отправить →» are
   * «Онлайн»'s actions with the card's `queue:` handle (`SelectOnline`, `RewriteOnline`, `EditOnline`, `SendOnline`).
   * 2026-11-02, the strip over the dock: `walk: 'start'` — «Начать» of the day's reminder (the portion of `queue` is
   * taken, its first fan's chat opens by this click); `walk: 'stop'` — the strip's × (who is not done goes back).
   */
  act('SetQueues', {
    open: z.optional(z.boolean()),
    queue: z.optional(z.int().check(z.gte(1))),
    refresh: z.optional(z.literal(true)),
    more: z.optional(z.literal(true)),
    walk: z.optional(z.enum(['start', 'stop'])),
  }),
  /** «Не сегодня» of the strip's reminder: no more of it today. Nothing is sent. */
  act('DismissQueueNudge', {}),
  /**
   * 2026-10-29: «Пропустить ▾» of a fan of «Очереди»: why — «Не подходит», «Позже» (back in three days), «Уже общаемся»,
   * «Не предлагать» (the team's mark, as «Онлайн»'s). One report to the hub, never repeated; the next fan's card opens.
   */
  act('SkipQueue', { targetHandle: HandleSchema, reason: z.enum(QUEUE_SKIP_REASONS) }),
  /** Confirm a refreshed version or pick the incoming request for this assignment. No send. */
  act('CheckQueue', { targetHandle: HandleSchema, version: z.string(), evidence: z.optional(z.string()) }),
  /** The lease is taken on Generate; renewing and releasing are explicit (§8.5). */
  act('RenewClaim', { targetHandle: HandleSchema }),
  act('ReleaseClaim', { targetHandle: HandleSchema }),
  act('SetFanPanelTab', { tab: z.enum(['fan', 'recap', 'memory', 'queue']) }),
  /** Chat Memory week 3, «Очередь» of the fan panel: «Ждут» / «Передача». */
  act('SetQueueTab', { tab: z.enum(QUEUE_TABS) }),
  /**
   * Chat Memory week 2, «Память»: «Да, это он» / «Нет» on an account Hub suggests is the same person as the open
   * chat's fan. One hub call, never repeated by itself; the card is answered as it stands.
   */
  act('DecideFanLink', { otherPlatform: boundedText(64), otherFanRef: NativeIdSchema, decision: z.enum(['same', 'different']) }),
  /** A fact of a page the person works: «Удалить», or «Исправить» with the text they wrote (≤ 500). One hub call. */
  act('ChangeFanFact', { factId: z.int().check(z.gte(1)), action: z.enum(['delete', 'correct']), text: z.optional(z.string().check(z.maxLength(500))) }),
  /**
   * «Кастомы» of «Память» (products package R5): «Записать кастом» and «Спросить» open Workboard's own form and question
   * window over the site, for the open chat's fan (`fanRef`: another chat open by then — nothing opens).
   */
  act('RecordFanCustom', { fanRef: NativeIdSchema }),
  act('AskAboutFan', { fanRef: NativeIdSchema }),
  /**
   * «Отдан» (round 2, N7): offered only for an order at «Снят», as Workboard does, and asked once first — the step has no
   * way back. `GiveFanCustom` asks; `ConfirmGiveFanCustom` is Workboard's own step (one hub call); `CancelGiveFanCustom`
   * takes the question away.
   */
  act('GiveFanCustom', { customId: z.int().check(z.gte(1)), code: z.string().check(z.regex(/^K-[1-9][0-9]{0,17}$/)) }),
  act('ConfirmGiveFanCustom', { customId: z.int().check(z.gte(1)), code: z.string().check(z.regex(/^K-[1-9][0-9]{0,17}$/)) }),
  act('CancelGiveFanCustom', { customId: z.int().check(z.gte(1)) }),
  /** The order's card in Workboard, in a new tab by the one-time link. */
  act('OpenWorkboardContact', { fanRef: NativeIdSchema }),
  act('OpenWorkboardCustom', { code: z.string().check(z.regex(/^K-[1-9][0-9]{0,17}$/)) }),

  // ── toasts ──
  act('DismissToast', { toastId: HandleSchema }),
  /** Hover or focus inside a toast holds its timer (ui-design §4.22). */
  act('HoldToast', { toastId: HandleSchema, hold: z.boolean() }),
  /**
   * 1.69.0 (a chatter, 2026-10-31): «Назад в model-two-fansly» of the card a reminder's «Hi» brought into this tab from a tab of another
   * page: that tab to the front again (`greet.back`), nothing in it touched. 1.74.0: on every site, and in this very tab
   * after a ChatSpace «Hi» moved it to another account — back to that account and its chat; one `navigate` token of the
   * click; the card goes only once it got there.
   */
  act('GreetBack', { toastId: HandleSchema }),

  // ── navigation and settings ──
  act('Navigate', { to: NavigationTargetSchema }),
  act('OpenSettings', { route: SettingsRouteSchema }),
  SetPreferenceActionSchema,
  act('SetAccountLabel', { accountHandle: HandleSchema, label: z.nullable(boundedText(60)) }),
  act('SetAccountMuted', { accountHandle: HandleSchema, muted: z.boolean() }),
  act('ChoosePersona', { pageHandle: HandleSchema, personaKey: PersonaKeySchema }),
  /**
   * 2026-10-21 (audit №9): the old Fansly extension's persona export as the person pasted or picked it (its Settings →
   * «Персоны» → «Архив локальной персоны»): each Fansly page without a persona gets the one its account had there.
   * Read on the page itself; nothing of the text is stored or sent.
   */
  act('ImportLegacyPersonas', { text: boundedText(LEGACY_PERSONAS_MAX_CHARS) }),
  /** Only from the options page; the password goes to the background and is never stored. */
  act('SignIn', { login: boundedText(SIGN_IN_LIMITS.loginMaxChars), password: boundedText(SIGN_IN_LIMITS.passwordMaxChars) }),
  act('SignOut', {}),
  /** «Проверить всё» (not more often than every 10 s) and the popup's «Обновить статус». */
  act('RecheckStatus', {}),
  /** «Повторить» of a failed read: a safe read of that view only. */
  act('ReloadView', { selector: ViewSelectorSchema }),
  /** CG-RUNTIME-RELOADED «Перезагрузить вкладку». */
  act('ReloadTab', {}),
  /** CG-UI-FAILED «Перезагрузить панель». */
  act('ReloadSurface', { surface: z.enum(MOUNT_SURFACES) }),
  /** «Скопировать отчёт» / «…для тимлида»: a short redacted text, no correspondence, no fan money. */
  act('CopyReport', { scope: z.enum(['status', 'error']), code: z.optional(CgCodeSchema) }),
  act('ExportDiagnostics', {}),
  /**
   * 2026-10-21: «Скачать лог» of the popup and of the dock — the log of the last 24 hours of every tab and of the
   * background, as a TXT to read and a JSON to parse, saved by this one click. Nothing goes to the hub.
   */
  act('DownloadLog', {}),
  /**
   * «Проверить превью» of «Диагностика» (E1a): six public pictures of the server of OnlyMonster's previews and of the
   * site's, and up to three previews of the open chat read again in its tab. Nothing is kept or sent.
   */
  act('CheckPreviews', {}),
  /** «Проверить связь» (E2): the light probes of the background and «Проверить превью» beside them. Nothing is sent. */
  act('CheckConnection', {}),
  /** «Отправить отчёт» of the check on screen; only with the named consent. */
  act('SendConnectionCheck', {}),
  /** «Глубокая проверка (ChatGoose Doctor)»: its page in a new tab, with the person's ticket when the hub gives one. */
  act('OpenDoctor', {}),
  /**
   * E2: the two consents of «Диагностика», both ways. `technical` — Firefox's own (`permissions.request` inside the
   * click, `permissions.remove`); `connectivity` — the named reports, only over the first one.
   */
  act('SetConsent', { consent: z.enum(['technical', 'connectivity']), on: z.boolean() }),
  /** The UI asks DialogPort first; `confirmed` records that it did. */
  act('ClearLocalData', { confirmed: z.literal(true) }),
  /**
   * 1.11.0 «Сбросить предохранитель» of the X8 row of «Статус» (decision X25): the fuse that turned the preview
   * send off in this browser is cleared; X8 is on again on the same ChatSpace build until it trips again.
   */
  act('ResetSendFuse', {}),
  act('TestSound', { which: z.enum(['messages', 'subscribers']) }),
  /** `permissions.request` inside the click (ST-121, §9.6 consent). */
  act('RequestPermission', { kind: z.enum(['data-collection', 'hub-host', 'chatspace-host']) }),
  /** «не сохранено · Повторить» (ST-015). */
  act('RetrySettingsWrite', {}),
  /** «Сохранить .txt» of a journal (NF-029). */
  act('SaveJournal', { journal: z.enum(JOURNAL_KINDS) }),
]);

type UiActionWire = z.infer<typeof UiActionSchema>;

/** SetPreference with its value typed by the key. */
export type SetPreferenceAction = {
  [K in PreferenceKey]: { readonly type: 'SetPreference'; readonly key: K; readonly value: PreferenceValues[K] };
}[PreferenceKey];

export type UiAction = Exclude<UiActionWire, { type: 'SetPreference' }> | SetPreferenceAction;
export type UiActionType = UiAction['type'];
export type UiActionOf<T extends UiActionType> = Extract<UiAction, { type: T }>;

export const UI_ACTION_TYPES: readonly UiActionType[] = UiActionSchema._zod.def.options.map((option) => option.shape.type._zod.def.values[0] as UiActionType);
