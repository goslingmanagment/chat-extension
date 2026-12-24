// The board «Отчёт» (hub package R, 2026-11-15; 8-docs/2026-11-13-products/parts/R-protocol.md): what the extension and
// Hub's board page in its frame say to each other, and what the extension's tab and background say of it.
//
// - Hub's Workboard draws the board at `<frame origin>/workboard/frame/report` (the hub's own name, `frameOriginOf`); the
//   extension puts that page in an iframe of its closed root over the site (host-kit isolated/frame-host.ts). No credential enters the frame: every
//   API request of the board crosses a `MessagePort` to the content script and on to the background, which runs it with
//   the device token, only for the allow-list below (core domain/report-board.ts checks it).
// - The pulse (`clientActivity`) answers `report`: null for a person without the right `submits_shift` (then the
//   launcher's fifth row is not drawn at all).

import * as z from 'zod/mini';

import { CountSchema, HubIntIdSchema, NativeIdSchema, boundedText, displayText } from './primitives';
import type { HostKind } from './hosts';
import { PageLabelSchema } from './hub/wire';

/**
 * The protocol's version (R-protocol «Handshake (version 2)», after the arena's round 3: a page script of the site could
 * answer a broadcast of the frame first). The extension makes a random key, puts it into the frame's address fragment
 * (`#k=<key>&v=2&caps=find-null`, unreadable to the site: a closed root, another origin; `caps` says what this build can
 * do beyond the protocol, host-kit frame-host.ts FRAME_CAPS) and posts the port with the key on the frame's `load`,
 * again with a fresh channel after short, then half-second waits until the frame says `ready` on the port. The frame
 * sends nothing to its parent; a window message that claims to be a frame's hello is ignored.
 */
export const REPORT_BOARD_PROTOCOL = 2;
/**
 * The one frame of a tab (2026-12-24, protocol 3): where Hub's bootstrap says `workboard-host-frame-v1`, the tab holds one
 * iframe of `/workboard/frame/host` instead of one per screen; the handshake is version 2's, the frame answers `ready` with
 * `v: 3`. The frame loads the code of the four screens and asks nothing until a screen opens.
 * - `ctx` `{ openId, screen, fan? }` opens a screen, `hide` `{ openId }` closes it: no new document. `report` and `customs`
 *   keep one `openId` for the frame's life and stay alive when hidden; a form gets a new one each time, and the frame
 *   makes it anew (what was typed for the same page and fan and never sent comes back; another fan's never).
 * - Every message of version 2 but `ready` carries the `openId` of its screen, both ways; `fetch:result` goes by `id`. The
 *   allow-list of a `fetch` is the one of the screen THIS side gave the `openId` to: an unknown one is `refused`.
 * - `shown` `{ openId, ms }` — the frame drew the screen, `ms` after `ctx`.
 * - `typed` `{ typed }`, after a screen is closed — whether something typed and not sent is left in the frame, on any screen
 *   of it: a tab out of sight does not give such a frame up.
 * - Workboard's rows (`rows:*`, WorkboardRowsMessageSchema): the background holds them and their stream; the frame asks
 *   for no stream itself.
 * A hub without the capability, or a frame that does not answer `ready` with `v: 3`: version 2, a frame per screen.
 */
export const HOST_FRAME_PROTOCOL = 3;
/** The sites Hub lets frame Workboard's screens: on Telegram no frame is made ahead and no chat moves the rows. */
export const WORKBOARD_FRAME_HOSTS: readonly HostKind[] = ['chatspace', 'fansly-web'];
/** Read as an open token of the bootstrap, as CUSTOMS_FRAME_CAPABILITY is. */
export const WORKBOARD_HOST_FRAME_CAPABILITY = 'workboard-host-frame-v1';
/** The extension's port, transferred with the key, to the frame's origin only. */
export const REPORT_FRAME_PORT = 'report-board/port';

/**
 * Workboard's screens the extension shows in its frame over the site (the coordinator, 2026-11-15: one host, one
 * handshake, one fetch relay; the background's allow-list is a table per screen), each at its own exact Hub path (Hub
 * lifts its no-framing headers for these paths only, on the team's name and the hub's root name):
 * - `report` — the board «Отчёт» (`/workboard/frame/report`);
 * - `custom` — «Записать кастом» of the fan panel (`/workboard/frame/custom?page=&fan=&name=`, package R5);
 * - `ask` — «Спросить» of the fan panel (`/workboard/frame/ask?page=&fan=&name=`, package R5);
 * - `customs` — the launcher's «Кастомы», Workboard's customs facts screen («Сроки», «Календарь», an order's panel:
 *   `/workboard/frame/customs`), for everyone signed in: it reads and steps as a narrow session, Hub decides what.
 * Another screen is added here explicitly, with its own Hub path, never by a wildcard.
 */
export const WORKBOARD_FRAME_SCREENS = ['report', 'custom', 'ask', 'customs'] as const;
export type WorkboardFrameScreen = (typeof WORKBOARD_FRAME_SCREENS)[number];
/**
 * The team origin of the production hub (R-protocol «Addresses»): Workboard lives there, the API at the hub's origin.
 * Another hub (a dev hub, the stand's fake hub) serves Workboard's pages at its own origin.
 */
export const PRODUCTION_HUB_ORIGIN = 'https://gosling-agency.ru';
export const PRODUCTION_TEAM_ORIGIN = 'https://chatgoose.gosling-agency.ru';
/**
 * Production Hub's API names, the root and `hub.` (round 2, N8): both are one Hub, whose Workboard frames answer on the
 * team's name and the root (`hub.` refuses framing since hub#1368). One table: a new name of the same Hub goes here.
 */
export const PRODUCTION_HUB_ORIGINS: readonly string[] = [PRODUCTION_HUB_ORIGIN, 'https://hub.gosling-agency.ru'];
/** Where a Workboard screen opens in a tab (`workboard.open`, the popup's links): the team's name. */
export const teamOriginOf = (hubOrigin: string): string => (PRODUCTION_HUB_ORIGINS.includes(hubOrigin) ? PRODUCTION_TEAM_ORIGIN : hubOrigin);
/**
 * Where the frames over the site load from (2026-11-17): the hub's root name, which this extension may reach (its host
 * permission). Firefox hands a request only to an extension that may reach its address, so a model's container sends
 * the frame through the page's proxy as the container router answers it (core container-proxy.ts). On the team's name
 * the router never saw it: Multi-Account Containers alone routed it, and a container whose own proxy entry was stale or
 * dead got «Unable to connect» in the frame while Fansly itself worked. Another hub: its own origin, as before.
 */
export const frameOriginOf = (hubOrigin: string): string => (PRODUCTION_HUB_ORIGINS.includes(hubOrigin) ? PRODUCTION_HUB_ORIGIN : hubOrigin);
/** Test builds only: a storage.local key that points the frames at another team origin (Hub's demo board on the stand). */
export const TEST_FRAME_ORIGIN_KEY = 'see.frameOrigin';

/** Where Workboard draws a screen for the frame (on `frameOriginOf`): `/workboard/frame/<screen>`. */
export const WORKBOARD_FRAME_PREFIX = '/workboard/frame/';
export const workboardFramePath = (screen: WorkboardFrameScreen): string => `${WORKBOARD_FRAME_PREFIX}${screen}`;
/** The one frame of a tab (protocol 3). */
export const WORKBOARD_HOST_FRAME_PATH = `${WORKBOARD_FRAME_PREFIX}host`;
/** The fan panel's windows of Workboard (package R5): opened for one fan, closed when done; no bar, never kept. */
export const WORKBOARD_FORM_SCREENS = ['custom', 'ask'] as const satisfies readonly WorkboardFrameScreen[];
export type WorkboardFormScreen = (typeof WORKBOARD_FORM_SCREENS)[number];
/**
 * The launcher's screens of Workboard: made on the first open, hidden (never unloaded) when folded, opened again by
 * their row. Only `report` has the bar below the site.
 */
export const WORKBOARD_LAUNCHER_SCREENS = ['report', 'customs'] as const satisfies readonly WorkboardFrameScreen[];
export type WorkboardLauncherScreen = (typeof WORKBOARD_LAUNCHER_SCREENS)[number];
/**
 * The bootstrap's capability by which Hub says it serves «Кастомы» in the frame (`/workboard/frame/customs` framed by the
 * sites, the board's reads open to the device token; hub #1501): the launcher's row is drawn only for a person signed in
 * to such a hub, so the extension and Hub may be released in either order. Read as an open token of the bootstrap: it
 * joins CLIENT_HUB_CAPABILITY_NAMES (hub/wire.ts) once the SDK is vendored from a hub that lists it.
 */
export const CUSTOMS_FRAME_CAPABILITY = 'customs-frame-v1';
/**
 * Hub's switch for reading the board while its frame still loads (`report.warm`; the bootstrap's top-level `flags`, true
 * alone switches it on): absent, as on an older hub, nothing is read ahead. Not a page's feature: the board is the person's.
 */
export const WARM_REPORT_FLAG = 'workboardWarmReport';
/** What the board's frame reads first (`shiftReportCurrent`): the one request `report.warm` starts ahead of it. */
export const REPORT_CURRENT_PATH = '/api/v1/shift-reports/current';
/** Who a form is for: the open chat's page and fan, as Workboard's form takes them filled in. */
export interface WorkboardFormFor {
  readonly pageLabel: string;
  readonly fanRef: string;
  /** The fan's name as the panel shows it; null — none known. */
  readonly fanName: string | null;
  /** The page's platform, as Hub names it. */
  readonly platform: string;
  /** The chat's own id where it is not the fan's (Fansly: the group); null — not known. */
  readonly conversationRef: string | null;
}
/** A form's address with its fan: `/workboard/frame/custom?page=…&fan=…&name=…`. */
export const workboardFormPath = (screen: WorkboardFormScreen, form: WorkboardFormFor): string => {
  const name = form.fanName === null ? '' : form.fanName.trim().slice(0, 120);
  const parts = [`page=${encodeURIComponent(form.pageLabel)}`, `fan=${encodeURIComponent(form.fanRef)}`, ...(name === '' ? [] : [`name=${encodeURIComponent(name)}`])];
  return `${workboardFramePath(screen)}?${parts.join('&')}`;
};
/** Workboard's card of a custom order (`/workboard/customs/K-12`), opened in a tab by the one-time link. */
export const workboardCustomPath = (code: string): string => `/workboard/customs/${encodeURIComponent(code)}`;
/** A custom order's code as Hub writes it (`K-123`). */
export const CUSTOM_ORDER_CODE = /^K-[1-9][0-9]{0,17}$/;

/** The board's phases (hub `shift_handins.phase`); `none` — no shift to report. */
export const REPORT_PHASES = ['draft', 'checking', 'confirm', 'counted', 'fixing', 'none'] as const;
export type ReportPhase = (typeof REPORT_PHASES)[number];

/** The pulse's `report`: the shift that needs the person most and whether it waits for them (the launcher's dot). */
export const ReportPulseSchema = z.object({
  shiftId: z.nullable(HubIntIdSchema),
  /** An open token: a phase this build does not know is read as `none`. */
  phase: z.string().check(z.maxLength(32)),
  needsMe: z.boolean(),
});
export type ReportPulse = z.infer<typeof ReportPulseSchema>;

/** A sale «show on the site» asks for (`find`), as the board holds it. */
export const ReportSaleSchema = z.object({
  /** Hub's id of the sale; null — a row «Нет в Hub» (the site showed it, Hub holds none): found by its platform id. */
  transactionId: z.nullable(HubIntIdSchema),
  pageLabel: PageLabelSchema,
  /** `fansly` or `onlyfans`. */
  platform: z.string().check(z.maxLength(16)),
  /**
   * Hub's ref of the sale on its platform: Fansly's transaction id (digits, the wallet row prints it), an OnlyFans sale's
   * `chatspace:<kind>:…` of ChatSpace's feed (ChatSpace's finder does not read it); null — Hub holds none.
   */
  platformRef: z.nullable(boundedText(128)),
  /** The board's kind of the sale (`media`, `subscription`, `tip`, `message`…): an open token. */
  kind: z.string().check(z.maxLength(32)),
  occurredAt: z.string().check(z.maxLength(40)),
  netMills: z.int(),
  grossMills: z.nullable(z.int()),
  fanName: z.nullable(displayText(256)),
  fanHandle: z.nullable(displayText(64)),
});
export type ReportSale = z.infer<typeof ReportSaleSchema>;

/** Methods the board's requests may carry. */
export const REPORT_FETCH_METHODS = ['GET', 'PUT', 'POST', 'DELETE'] as const;
export type ReportFetchMethod = (typeof REPORT_FETCH_METHODS)[number];
/** The longest body of a board request the background relays (a comment of a sale is ≤ 1000 characters). */
export const REPORT_FETCH_BODY_MAX = 32_768;
/** The longest answer the background hands back to the frame, in bytes (UTF-8). */
export const REPORT_FETCH_ANSWER_MAX = 2_000_000;
/**
 * The longest query of a board request: a page label may be 120 characters, 120 Cyrillic letters are 720 encoded,
 * with the other values and room to spare (core report-board `QUERY` reads it).
 */
export const REPORT_FETCH_QUERY_MAX = 2048;

export const ReportFetchRequestSchema = z.strictObject({
  /** The frame's screen: its own allow-list decides. */
  screen: z.enum(WORKBOARD_FRAME_SCREENS),
  method: z.enum(REPORT_FETCH_METHODS),
  /** The path and its query (`?` and at most REPORT_FETCH_QUERY_MAX more). */
  path: boundedText(512 + 1 + REPORT_FETCH_QUERY_MAX),
  body: z.nullable(z.string().check(z.maxLength(REPORT_FETCH_BODY_MAX))),
});
const ReportFetchRowsSchema = z.strictObject({ cursor: z.string().check(z.maxLength(64)), pending: z.boolean() });
export type ReportFetchRows = z.infer<typeof ReportFetchRowsSchema>;
export const ReportFetchAnswerSchema = z.union([
  z.strictObject({
    status: z.int().check(z.gte(100), z.lte(599)),
    body: z.string().check(z.maxLength(REPORT_FETCH_ANSWER_MAX)),
    /** The place in Workboard's rows the write reached (`x-wb-cursor`), and whether they are still being made of it. */
    rows: z.optional(ReportFetchRowsSchema),
  }),
  z.strictObject({ error: z.enum(['refused', 'network', 'signed_out']) }),
]);
export type ReportFetchAnswer = z.infer<typeof ReportFetchAnswerSchema>;

/** «Show on the site» as the background routed it: here, in another tab it brought forward, or nowhere yet. */
export const ReportFindRouteSchema = z.strictObject({
  where: z.enum(['here', 'tab', 'none']),
});

/** One row of Fansly's wallet list the site itself loaded (a sighting, R-board §5). */
export const SaleSightingRowSchema = z.strictObject({
  platformRef: NativeIdSchema,
  /** Fansly's own transaction type code as a string (`7101`, `15001`…); Hub maps it as its sync does. */
  kind: boundedText(32),
  occurredAt: z.string().check(z.maxLength(40)),
  /** What the site printed: after its fee. */
  netMills: z.int(),
  /** Not printed by Fansly's wallet: null. */
  grossMills: z.nullable(z.int()),
  fanRef: z.nullable(NativeIdSchema),
  fanName: z.nullable(displayText(256)),
});
export type SaleSightingRow = z.infer<typeof SaleSightingRowSchema>;
/** Rows one sighting report carries (the site's own page is 30 rows). */
export const SALE_SIGHTINGS_MAX = 100;

export const SaleSightingsRequestSchema = z.strictObject({
  /** The site's account the rows belong to (`fansly:<creator id>`); the background names its page. */
  hostAccountId: NativeIdSchema,
  rows: z.array(SaleSightingRowSchema).check(z.minLength(1), z.maxLength(SALE_SIGHTINGS_MAX)),
});

/** `report.statement`: the OnlyFans pages whose statement the board wants read again now. */
export const ReportStatementRequestSchema = z.strictObject({ pages: z.array(PageLabelSchema).check(z.maxLength(20)) });

/** The board's count line as the bar shows it, from the frame's last `state`. */
export const ReportStateSchema = z.object({
  shiftId: z.nullable(HubIntIdSchema),
  phase: z.string().check(z.maxLength(32)),
  chip: displayText(64),
  count: CountSchema,
  totalMills: z.int(),
  needsMe: z.boolean(),
});
export type ReportState = z.infer<typeof ReportStateSchema>;

/**
 * What the background tells a tab's frame of Workboard's rows, handed to the frame as it is:
 * - `rows:snapshot` — the hub's whole narrow answer (`more: null`), first and after every gap;
 * - `rows:event` — a frame of the hub's stream as it came;
 * - `rows:off` — no rows here (the hub does not serve this person from them, or nobody is signed in): the frame reads
 *   through `fetch` as in version 2;
 * - `rows:link` — how the background's connection stands and when the hub was last heard.
 */
export const WorkboardRowsMessageSchema = z.discriminatedUnion('t', [
  z.strictObject({ t: z.literal('rows:snapshot'), state: z.looseObject({ epoch: z.string(), cursor: z.string() }) }),
  z.strictObject({ t: z.literal('rows:event'), event: z.looseObject({ t: z.string() }) }),
  z.strictObject({ t: z.literal('rows:off') }),
  z.strictObject({ t: z.literal('rows:link'), state: z.enum(['up', 'catching', 'down']), heardAt: z.number() }),
]);
export type WorkboardRowsMessage = z.infer<typeof WorkboardRowsMessageSchema>;
