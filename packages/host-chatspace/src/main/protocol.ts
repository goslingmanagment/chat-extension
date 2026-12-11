// ChatSpace's own literal copies of @cg/contracts constants and of the host
// contract (isolated/host-contract.ts). MAIN must not import anything but the
// shared page mechanics (@cg/host-kit: the boot and its own literals —
// versions, tags, envelope kinds, transport errors — in its main/protocol.ts),
// so the values are repeated here and pinned to their sources by
// protocol.test.ts.

/** The event that trips the X8 fuse after a send (receipt.ts; contracts FROM_MAIN.previewSendFuse, decision X25). */
export const EVT_FUSE = 'previewSendFuse';

/**
 * Requests the live port answers (live.ts): the freshness checkpoint, the X8
 * send port and the flags (§6.6–§6.8). The port comes with the tap script
 * (chatspace-ws); without it MAIN refuses them BEFORE executing anything, with
 * `disabled` (contracts BRIDGE_ERRORS_BEFORE_EXECUTION): a preview send is
 * `held`, a checkpoint null, both flags read back as off.
 */
export const LIVE_REQUESTS: readonly string[] = ['checkpoint', 'previewSendPreflight', 'previewSendCommit', 'flags'];

// ── Host contract (isolated/host-contract.ts) ───────────────────────────────────

export const APP_SELECTOR = '#app';
export const SLOT_SELECTOR = '[data-id="browser-composer-translator"]';
export const FRAME_SELECTOR = '.composer-frame';
export const EDITOR_SELECTOR = '.ProseMirror';
export const BUILD_SELECTOR = 'script[type="module"][src*="/assets/index-"]';
export const BUILD_PATTERN = /\/assets\/(index-[\w-]{1,64})\.js/;
export const ROUTE_CHAT = 'chat';
export const ROUTE_OVERVIEW = 'accounts-overview';
export const STORE_CACHE = '_pc_query';
export const STORE_CHATS = 'chats';
export const STORE_QUEUE = 'pendingMessages';
export const STORE_TRANSLATOR = 'composerTranslator';
export const STORE_TABS = 'chatTabEntries';
export const KEY_ACCOUNTS = 'accounts';
export const KEY_MESSAGES = 'chatMessages';
export const KEY_FANS = 'fansMap';
export const KEY_CHAT_LIST = 'chatList';
export const KEY_MIMIC_SETTINGS = 'mimicSettings';
export const KEY_MIMIC_CHATS = 'mimicChats';
export const KEY_PERMISSIONS = 'userPermissions';
export const KEY_BUYING_POWERS = 'onlyfansBuyingPowers';
export const KEY_INSIGHTS = 'fanInsights';
/** The accounts store: `subscribedAccountIds` — the accounts ChatSpace asked its socket to subscribe (§6.7.5). */
export const STORE_ACCOUNTS = 'accounts';
/** Path of ChatSpace's own socket URL; the tap listens on that socket only (§6.8 п. 2). */
export const WS_PATH = '/api/chat-space/ws';
export const WS_NEW_MESSAGE = 'account_new_message';
export const WS_AUTHENTICATED = 'authenticated';
/**
 * 2026-10-28: the frame of OnlyMonster's socket that says a fan's data changed, `{event, type, id, account}` — of type
 * `user-notes` for the fan's notes; `id` is the fan, `account.account_id` the OnlyMonster account (ChatSpace's own
 * listener, 0.233.0).
 */
export const WS_DATA_UPDATED = 'account_data_updated';
export const WS_USER_NOTES = 'user-notes';
/** The event that tells the isolated side a fan's notes changed (contracts FROM_MAIN.fanNotesChanged). */
export const EVT_FAN_NOTES = 'fanNotesChanged';
/**
 * 2026-11-01 (hub #953): the OnlyFans feed — the socket's frames the tap passes on besides a new message: a deletion
 * (`{account, message_id}`), a fan's purchase (`{account, fan_id, content_type, content_id, price_gross}`) and tip
 * (`{account, fan_id, tip_id, amount_gross}`), as ChatSpace's own listeners read them (0.258.1).
 */
export const WS_MESSAGE_DELETED = 'account_message_deleted';
export const WS_PPV_PURCHASED = 'account_fan_ppv_purchased';
export const WS_TIP_RECEIVED = 'account_fan_tip_received';
/** The event that carries the feed's records of one account (contracts FROM_MAIN.ofFeed). */
export const EVT_FEED = 'ofFeed';
/** contracts ONLYFANS_FEED_MAX_RECORDS, ONLYFANS_FEED_TEXT_MAX, ONLYFANS_FEED_MEDIA_MAX, ONLYFANS_FEED_MONEY_MAX. */
export const FEED_MAX_RECORDS = 200;
export const FEED_TEXT_MAX = 20_000;
export const FEED_MEDIA_MAX = 60;
export const FEED_MONEY_MAX = 100_000;
/** Bytes of records one `ofFeed` event carries: well inside the frame (FRAME_DATA_BUDGET). */
export const FEED_EVENT_BYTES = 150_000;
/** How long records gather before they leave MAIN. */
export const FEED_FLUSH_MS = 1500;
/** Records that wait for the isolated side's word, or for their account's creator. */
export const FEED_BUFFER_RECORDS = 2000;
/** An account whose creator is unknown this long is not an OnlyFans account of the page: its records go. */
export const FEED_HOLD_MS = 60_000;
/** Characters of a read's answer that are parsed; a longer one is not taken. */
export const FEED_MAX_BODY = 1_048_576;
/** The path of ChatSpace's own API under its origin; our one read of it (X54) takes the origin from the page's requests. */
export const API_PATH = '/api/v0/';
/** The request that names that origin: the page's own read of its accounts, the first it makes (X54). */
export const API_ACCOUNTS_PATH = '/api/v0/accounts';
/** The native send request, `POST api/v0/accounts/{acc}/chats/{chat}/messages` (§6.7.2): account and chat of a URL's path. */
export const SEND_PATH = /(?:^|\/)api\/v0\/accounts\/(\d+)\/chats\/(\d+)\/messages$/;
/** The role permission that takes the Send button away (§6.7.4 п. 8). */
export const PERMISSION_NO_SEND = 'of_block_message_sending';
/** The role permissions of ChatSpace's «Media uploader»: either one lets a file into the composer (attach.ts). */
export const PERMISSIONS_UPLOAD: readonly string[] = ['om_view_media_uploader', 'om_upload_media_hub'];
/** Server code of a Message Guard refusal (§6.7.4 п. 16). */
export const GUARD_CODE = 'MESSAGE_GUARD_VIOLATION';
/** Queue entry statuses and error kinds the receipt observer reads (§6.7.6). */
export const ENTRY_FAILED = 'failed';
export const ENTRY_PENDING = 'pending';
export const ENTRY_SENDING = 'sending';
export const ERROR_BLOCKED = 'blocked';
export const MIMIC_ENABLED = 'enabled';
export const PLATFORM = 'onlyfans';

/** §6.1: after DOMContentLoaded every 100 ms until 15 s, then every 2 s until 60 s, then give up (CG-HOST-NOT-READY). */
export const APP_SEARCH = { fastMs: 100, fastUntilMs: 15_000, slowMs: 2000, slowUntilMs: 60_000 } as const;
/** How long a composer without its editor yet is watched for TipTap (a narrow observer, never on body). */
export const EDITOR_WATCH_MS = 15_000;

// ── Limits (contracts BRIDGE_LIMITS, LIVE_TEXT_LIMITS, PART_LIMITS) ─────────

export const MAX_STRING = 20_000;
export const MAX_SNAPSHOT = 200;
export const MAX_ARRAY = 1000;
export const MAX_ACCOUNTS = 200;
export const LIVE_TEXT_MAX_CHARS = 5000;
/** Bytes of data MAIN puts into one answer: the frame limit (256 KiB of UTF-8 JSON) minus room for the envelope. */
export const FRAME_DATA_BUDGET = 196_608;
export const MAX_PARTS = 10;
export const MAX_VARIANTS = 3;
/** contracts SEND_LIMITS. */
export const SEND_MAX_CHARS = 5000;
export const NATIVE_TIMEOUT_MS = 30_000;
export const KNOWN_FAN_MESSAGES = 10;
/** contracts OPEN_CHAT_LIMITS, OPEN_CHAT_PRICE_MAX (X54). */
export const OPEN_CHAT_PAGE_MAX = 100;
export const OPEN_CHAT_REQUEST_MS = 10_000;
export const OPEN_CHAT_PRICE_MAX = 10_000;
/** contracts CHAT_READ_LIMITS.usernameMax. */
export const CHAT_READ_USERNAME_MAX = 100;
/** Chats one search of the list asks for: the page ChatSpace's own list asks (`limit=10`). */
export const CHAT_READ_SEARCH_LIMIT = 10;
/** Messages the guarded history read asks for: enough to see a fan message that came between the list and the history. */
export const CHAT_READ_HISTORY_LIMIT = 5;
/** contracts LIVE_IMAGE_LIMITS, HostPhotoUrlSchema: the photos named on the open chat's newest messages. */
export const LIVE_IMAGE_WINDOW = 10;
export const LIVE_IMAGE_PER_MESSAGE = 4;
export const LIVE_IMAGE_URL_MAX = 2048;
export const PHOTO_URL = /^https:\/\/(?:[a-z0-9-]+\.)*ompcdn\.com\/[^\s"'<>\\]+$/;
/** contracts MEDIA_LIMITS, MEDIA_TYPES (decision X53). */
export const MEDIA_FOLDERS_PAGE = 10;
export const MEDIA_ITEMS_PAGE = 40;
export const MEDIA_MAX = 40;
export const MEDIA_IDS = 100;
export const MEDIA_PRICE_MIN = 300;
export const MEDIA_PRICE_MAX = 20_000;
export const MEDIA_TYPES = ['photo', 'video', 'gif', 'audio'] as const;
/** contracts ATTACH_LIMITS (1.47.0): the file of an attach, and how long MAIN looks for the composer's word on it. */
export const ATTACH_MAX_BYTES = 2 * 1024 * 1024;
export const ATTACH_WATCH_MS = 60_000;
export const ATTACH_WATCH_MAX_MS = 180_000;
/** contracts FAN_NOTES_LIMITS, OM_NOTE_ID_PATTERN, OM_NOTE_COLOR_PATTERN (2026-10-28): OnlyMonster's notes of the open fan. */
export const FAN_NOTE_TITLE_MAX = 200;
export const FAN_NOTE_TEXT_MAX = 20_000;
export const FAN_NOTES_MAX = 100;
export const FAN_NOTE_ID = /^[A-Za-z0-9_-]{1,64}$/;
export const FAN_NOTE_COLOR = /^(?:#[0-9A-Fa-f]{3,8}|[A-Za-z]{1,20})$/;
/**
 * contracts ONLINE_SOURCE_LIMITS (2026-10-31): «Онлайн» on OnlyFans read from ChatSpace — the fans its own poll found
 * online (at most this many, at most this old, out of at most this many of its memory), and the page's probe: fans one
 * `fans-online` read asks about, and when MAIN gives up on its answer.
 */
export const ONLINE_SEEN_MAX = 200;
export const ONLINE_SEEN_WINDOW_MS = 7_200_000;
export const ONLINE_SEEN_SCAN_MAX = 5000;
export const ONLINE_PROBE_MAX = 400;
export const ONLINE_PROBE_REQUEST_MS = 30_000;

/** CG codes MAIN answers with (contracts CG_CODES). */
export const CG_CHAT_CHANGED = 'CG-INSERT-CHAT-CHANGED';
export const CG_INSERT_FAILED = 'CG-INSERT-FAILED';
export const CG_UNCERTAIN = 'CG-INSERT-UNCERTAIN';
export const CG_MISPLACED = 'CG-INSERT-MISPLACED';
export const CG_CANCELED = 'CG-INSERT-CANCELED';
export const CG_DRAFT_CHANGED = 'CG-DRAFT-CHANGED';
export const CG_NAV_FAILED = 'CG-NAV-FAILED';
export const CG_NAV_TIMEOUT = 'CG-NAV-TIMEOUT';
export const CG_COMPOSER_MISSING = 'CG-HOST-COMPOSER-MISSING';
export const CG_FAN_BLOCKED = 'CG-GATE-FAN-BLOCKED';
export const CG_SEND_OFF = 'CG-SEND-OFF';
export const CG_SEND_HOST = 'CG-SEND-HOST';
export const CG_SEND_RECEIPT = 'CG-SEND-RECEIPT';
export const CG_SEND_ACTIVE_CHAT = 'CG-SEND-ACTIVE-CHAT';
export const CG_SEND_PERMISSION = 'CG-SEND-PERMISSION';
export const CG_SEND_FAN = 'CG-SEND-FAN';
export const CG_SEND_MIMIC = 'CG-SEND-MIMIC';
export const CG_SEND_TRANSLATOR = 'CG-SEND-TRANSLATOR';
export const CG_SEND_STALE = 'CG-SEND-STALE';
export const CG_SEND_FRESHNESS = 'CG-SEND-FRESHNESS';
export const CG_SEND_BUSY = 'CG-SEND-BUSY';
export const CG_SEND_QUEUE = 'CG-SEND-QUEUE';
export const CG_SEND_PART = 'CG-SEND-PART';
export const CG_SEND_GUARD = 'CG-SEND-GUARD';
export const CG_SEND_REJECTED = 'CG-SEND-REJECTED';
export const CG_SEND_UNCERTAIN = 'CG-SEND-UNCERTAIN';
export const CG_TIMEOUT = 'CG-TIMEOUT';
