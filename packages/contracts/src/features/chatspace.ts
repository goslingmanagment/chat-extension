// The feature manifest, ChatSpace (R20, docs/project-unite/architecture.md
// §1.4): what each feature needs on ChatSpace — the owner's switches of the
// page, the capabilities of ChatSpace's contract report, where it is shown and
// where its data come from — and the features only ChatSpace has: sending from
// a preview through ChatSpace's own queue (X8) and our navigation between chats.
//
// A site module: imported by its subpath only (`@cg/contracts/features/chatspace`),
// by ChatSpace's own composition roots and by the roots that serve every site
// (the background's core, the extension pages). A Fansly bundle never carries it.
//
// The hub has already weighed the platform and what it serves into the page's
// own `features[flag]`: nothing here repeats that. `clientNeeds` is only what
// this client's own transport needs on top (routes.ts, CLIENT_FLAG_REQUIREMENTS).

import { CLIENT_FLAG_REQUIREMENTS } from '../hub/routes';
import type { ClientFeatureFlag } from '../hub/wire';
import type { HostCapability } from '../host';
import type { MountSurfaceKind } from '../vm/selectors';
import type { SiteFeatures } from './common';
import type { Requirement } from './types';

/** Explicit admission: a new shared or site-only flag must be opted into ChatSpace. */
export const CHATSPACE_FEATURE_FLAGS = [
  'insertion', 'freshText', 'newcomers', 'spenders', 'stats', 'preview', 'previewSend',
  'previewSendMarkAiGenerated', 'fanPanel', 'navigation', 'wsTap', 'sound', 'coach',
  'recap', 'review', 'splitAll', 'voice', 'notes', 'notesFill', 'onlineProbe', 'ofFeed', 'ofPoll', 'registration',
] as const satisfies readonly ClientFeatureFlag[];
export type ChatSpaceFeatureFlag = (typeof CHATSPACE_FEATURE_FLAGS)[number];

type Req = Requirement<ChatSpaceFeatureFlag>;

/** 2026-10-28: the surfaces of «Заметки», as Fansly names them (features/fansly.ts `FANSLY_SURFACES_AHEAD`): our slot in
 * the chat's header and the panel. */
export const CHATSPACE_SURFACES_AHEAD = ['header-slot', 'notes'] as const;
export type ChatSpaceSurface = MountSurfaceKind | (typeof CHATSPACE_SURFACES_AHEAD)[number];

const NOTHING: Req = { flags: [], hostCapabilities: [] };
/** Putting a result into ChatSpace's composer: the owner's `insertion` and the bridge that writes there. */
const INSERT: Req = { flags: ['insertion'], hostCapabilities: ['insert'] };
/** X8: the owner's `previewSend`, ChatSpace's send queue and a receipt profile of the build. */
const PREVIEW_SEND: Req = { flags: ['previewSend'], hostCapabilities: ['previewSend', 'receipt'] };

const FEATURES = {
  // Drafts for the fan. No switch of their own on OnlyFans: the hub's master switch and the build's version decide.
  // `splitAll`: the hub splits the whole answer into parts (Reply's Split, ops/request.ts).
  reply: { base: NOTHING, actions: { generate: NOTHING, insert: INSERT }, surfaces: ['dock', 'result-expanded', 'preview'], source: 'hub', switches: ['splitAll'] },
  fix: { base: NOTHING, actions: { generate: NOTHING, insert: INSERT }, surfaces: ['dock', 'result-expanded', 'preview'], source: 'hub' },
  hi: { base: NOTHING, actions: { generate: NOTHING, insert: INSERT }, surfaces: ['dock', 'result-expanded', 'preview', 'newcomers'], source: 'hub' },
  ping: { base: NOTHING, actions: { generate: NOTHING, insert: INSERT }, surfaces: ['dock', 'result-expanded', 'preview'], source: 'hub' },
  'fresh-text': { base: { flags: ['freshText'], hostCapabilities: [], clientNeeds: CLIENT_FLAG_REQUIREMENTS.freshText }, actions: {}, surfaces: ['dock'], source: 'page' },
  // 1.51.0: a turn of Coach's dialog — its window is Review's surface.
  review: { base: { flags: ['review'], hostCapabilities: [] }, actions: { generate: NOTHING }, surfaces: ['coach'], source: 'hub' },
  recap: { base: { flags: ['recap'], hostCapabilities: [] }, actions: { generate: NOTHING }, surfaces: ['dock', 'result-expanded', 'fan-panel'], source: 'hub' },
  // 1.47.0: the page's `voice` (the hub weighs its lane: the switch, the provider, the allowlist and a voice profile);
  // the MP3 goes into ChatSpace's composer by a drop on it, its own upload (HostPort.attachFile).
  voice: { base: { flags: ['voice'], hostCapabilities: [] }, actions: { generate: NOTHING, insert: { flags: ['insertion'], hostCapabilities: ['fileAttach'] } }, surfaces: ['dock'], source: 'hub' },
  // `preview`: the hub's archive feed of the chat, which Coach reads for its history.
  coach: { base: { flags: ['coach'], hostCapabilities: [] }, actions: { generate: NOTHING, insert: INSERT }, surfaces: ['coach'], source: 'hub', switches: ['preview'] },
  // `stats`: the statistics and the «waiting» queue of the board; `preview`: the archive feed of a fan's preview.
  // 2026-10-25: «Рассылка» is the board's own window (its fans, its tiers) and its chip; each version goes by the card's send.
  spenders: { base: { flags: ['spenders'], hostCapabilities: [] }, actions: {}, surfaces: ['spenders', 'preview', 'outreach', 'outreach-chip'], source: 'hub', switches: ['stats', 'preview'] },
  // 1.65.0: «Онлайн» — who of the page is online and why to write now is the hub's (`online-v1`); since 2026-10-31
  // (hub #952, OnlyFansAPI's presence stops) the tab tells the hub whom ChatSpace itself found online, and `onlineProbe`
  // (the owner's) adds the page's probe of its spenders, lent to one tab of the team every five minutes. The card is the
  // fan's preview (the archive feed, `preview`), each text leaves from it through X8.
  online: { base: { flags: ['preview'], hostCapabilities: [], clientNeeds: ['online-v1'] }, actions: { send: PREVIEW_SEND }, surfaces: ['online', 'preview'], source: 'hub', switches: ['onlineProbe'] },
  // 2026-10-29: «Очереди» — the person's fan queues are the hub's (`fan-queues-v1`); the card is the fan's preview, each
  // text leaves from it through X8, «Отправить всем» of a template queue one by one through the same send.
  queues: { base: { flags: ['preview'], hostCapabilities: [], clientNeeds: ['fan-queues-v1'] }, actions: { send: PREVIEW_SEND }, surfaces: ['queues', 'preview'], source: 'hub' },
  // «Новые» come from the hub (`audience-new`); a greeting leaves from the card through X8.
  newcomers: { base: { flags: ['newcomers'], hostCapabilities: [] }, actions: { send: PREVIEW_SEND }, surfaces: ['newcomers', 'preview'], source: 'hub', switches: ['preview'] },
  'fan-panel': { base: { flags: ['fanPanel'], hostCapabilities: [] }, actions: {}, surfaces: ['fan-panel'], source: 'hub', switches: ['preview'] },
  // `wsTap`: ChatSpace's WebSocket tap, which hears the messages of the accounts that are not open.
  sound: { base: { flags: ['sound'], hostCapabilities: [] }, actions: {}, surfaces: [], switches: ['wsTap'] },
  // ChatSpace's socket tells a send by hand (its receipt and echo): the socket of a page may be listened to only where
  // the page's own `wsTap` is usable — the tab's tap is one for all its accounts, on while any page has it.
  'human-send': { base: { flags: ['wsTap'], hostCapabilities: ['sendObserve'] }, actions: {}, surfaces: [], source: 'page' },

  // 1.21.0 (decision X48): who sent each message, told to the hub. The send is seen as `human-send` sees it (the page's
  // own `wsTap`), and the hub must record it (`send-attribution-v1`). No switch of its own: the owner asked for it.
  'send-attribution': { base: { flags: ['wsTap'], hostCapabilities: ['sendObserve'], clientNeeds: ['send-attribution-v1'] }, actions: {}, surfaces: [], source: 'page' },
  // The window itself needs no switch; the chats it lists are ChatSpace's loaded lists and the hub's rows, opened by `navigation`.
  palette: { base: NOTHING, actions: {}, surfaces: ['palette'], source: 'page' },

  // ── only ChatSpace ──
  // `wsTap`: the passive freshness of the chat a part is sent to (CG-SEND-FRESHNESS without it); the AI mark of the send.
  'preview-send': {
    kind: 'host-action',
    base: PREVIEW_SEND,
    actions: { send: NOTHING },
    surfaces: ['preview', 'newcomers'],
    source: 'page',
    switches: ['wsTap', 'previewSendMarkAiGenerated'],
  },
  navigation: { kind: 'host-action', base: { flags: ['navigation'], hostCapabilities: ['navigate'] }, actions: {}, surfaces: ['quick-jump'], source: 'page' },
  // 2026-10-28 (the owner, asked by a chatter): «Заметки» as on Fansly, kept in OnlyMonster's own fan notes — the very
  // notes ChatSpace's side panel shows. The page's `notes`; the button in the chat's header (ChatSpace's own row); ⌘⇧K.
  // A note is written only by the chatter's click, for the fan of the chat open on the route (host-chatspace om-api.ts).
  notes: { kind: 'panel', hotkey: 'notes', base: { flags: ['notes'], hostCapabilities: ['chatHeader'] }, actions: {}, surfaces: ['header-slot', 'notes'], source: 'host-pass' },
  // «✨ Заполнить из чата»: the hub's `fan-notes-fill` (the shared driver, services/notes), in the notes panel.
  'notes-fill': { kind: 'ai', base: { flags: ['notesFill'], hostCapabilities: [] }, actions: { generate: NOTHING }, surfaces: ['notes'], source: 'hub' },
  // 2026-10-29 (hub #912, `note-attribution-read-v1`): every write of «Заметки» OnlyMonster took is told to the hub, and
  // the questionnaire says who created it and who changed it last. No owner switch.
  'note-attribution': { kind: 'service', base: { flags: [], hostCapabilities: [], clientNeeds: ['note-attribution-read-v1'] }, actions: {}, surfaces: [], source: 'page' },
  'note-authors': { kind: 'service', base: { flags: [], hostCapabilities: [], clientNeeds: ['note-attribution-read-v1'] }, actions: {}, surfaces: [], source: 'page' },
  // 2026-11-11 (the owner: «и с хуя ли на чатспейсе его нет? там же все то же самое нужно»): the open chat's length in the
  // chat's header after «Заметки», the badge and card of Fansly's. From the hub alone (`clientDeletedMessages` with the
  // fan as the conversation, `deleted-messages-v1`), once per opened chat; nothing asked of ChatSpace or OnlyFans. No
  // owner switch, as on Fansly: a hub that does not serve it shows nothing.
  'chat-length': { kind: 'panel', base: { flags: [], hostCapabilities: ['chatHeader'], clientNeeds: ['deleted-messages-v1'] }, actions: {}, surfaces: ['header-slot'], source: 'hub' },
  // 2026-12-05 (hub #1562; the owner: «Регистрация» as on Fansly): the fan's OnlyFans registration day, a button in the
  // chat's header after the length that shows it at a click, and the row of the fan panel at once. The page's
  // `registration` (the owner's switch); the hub answers it in the same read as the length (`clientDeletedMessages`,
  // `deleted-messages-v1`) once it serves `onlyfans-registration-v1`. One read per opened chat for both.
  registration: { kind: 'panel', base: { flags: ['registration'], hostCapabilities: [], clientNeeds: ['deleted-messages-v1', 'onlyfans-registration-v1'] }, actions: {}, surfaces: ['header-slot', 'fan-panel'], source: 'hub' },
  // 2026-11-01 (hub #953): the OnlyFans feed — what the page's ChatSpace already received (its socket's frames, the
  // answers of its own reads) passed on to the hub, which has no OnlyFansAPI any more. Heard by the tap (`wsTap`), the
  // owner's `ofFeed` per page; the hub must take it (`onlyfans-feed-v1`). No request of ours is ever made for it.
  'onlyfans-feed': { kind: 'service', base: { flags: ['wsTap', 'ofFeed'], hostCapabilities: [], clientNeeds: ['onlyfans-feed-v1'] }, actions: {}, surfaces: [], source: 'page' },
  // 2026-11-01 (the owner: «к ChatSpace я разрешаю запросы»; hub #955): the feed's light reads of ChatSpace — the page's
  // new subscribers and its sales ledger, ChatSpace's own requests, the first page every 10 minutes, lent by the hub to
  // one tab of the team. The page's `ofPoll` is its off switch; what is read goes through the feed.
  'onlyfans-poll': { kind: 'service', base: { flags: ['wsTap', 'ofFeed', 'ofPoll'], hostCapabilities: [], clientNeeds: ['onlyfans-feed-v1', 'onlyfans-poll-v1'] }, actions: {}, surfaces: [], source: 'page' },
} as const;

export const CHATSPACE_FEATURES: SiteFeatures<typeof FEATURES, ChatSpaceFeatureFlag, HostCapability, ChatSpaceSurface> = FEATURES;

export type ChatSpaceFeatureKey = keyof typeof CHATSPACE_FEATURES;
