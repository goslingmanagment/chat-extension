// The connection reports of this extension (hub `clientConnectivityReport`, `connectivity-reports-v1`; ChatGoose
// Track 2, wave E2) and the ticket for ChatGoose Doctor (`clientConnectivityTicket`).
//
// The mirror of the hub's `connectivityReportV1Schema`, narrower: only what this client writes. The hub adds the
// person (the device token) and the source (the route); the body names neither. What must never be in a report — an
// address, a signed query, a media id, a ticket, an image — has no field here, and every string is read once more by
// `connectivityTextProblem` before the report is kept or sent.

import * as z from 'zod/mini';

import { CountSchema, EpochMsSchema, IsoTimestampSchema, UuidSchema, boundedText, displayText } from '../primitives';

export const CONNECTIVITY_CAPABILITY = 'connectivity-reports-v1';
/** The one origin a report of this client goes to. The probes ask other names; no token and no report goes there. */
export const CONNECTIVITY_REPORT_ORIGIN = 'https://gosling-agency.ru';
/** ChatGoose Doctor's page: opened without a ticket when the hub gives none. */
export const DOCTOR_PAGE_URL = 'https://diag.gosling-agency.com/d/';
/** Hub caps the body at 32 KiB. */
export const CONNECTIVITY_REPORT_MAX_BYTES = 32 * 1024;

/** `ext_outage` — the hub was unreachable; `ext_previews` — OnlyMonster's previews break off; `ext_check` — the person's own check. */
export const CONNECTIVITY_SUITES = ['ext_outage', 'ext_previews', 'ext_check'] as const;
export type ConnectivitySuite = (typeof CONNECTIVITY_SUITES)[number];

/**
 * Where a request of ours broke off: before the hub's headers (the connection, DNS, TLS, a proxy), after them, or while
 * the body was read. The same three for a preview read.
 */
export const FAILURE_STAGES = ['before_headers', 'after_headers', 'body_read'] as const;
export type FailureStage = (typeof FAILURE_STAGES)[number];

/** Which addresses OnlyMonster's preview server was resolved to: the class of the pool, never an address. */
export const PREVIEW_POOL_CLASSES = ['cf_classic', 'cf_8x', 'cf_v6', 'other', 'unknown'] as const;
export type PreviewPoolClass = (typeof PREVIEW_POOL_CLASSES)[number];

/** The light probes: the hub's API and its site, and the two names of the check server. Which address each asks is packages/hub's. */
export const CONNECTIVITY_PROBE_IDS = ['hub_api', 'hub_site', 'diag_main', 'diag_spare'] as const;
export type ConnectivityProbeId = (typeof CONNECTIVITY_PROBE_IDS)[number];
/** `http_error` — the server answered, not with a 2xx; it is reached all the same. */
export const CONNECTIVITY_PROBE_OUTCOMES = ['ok', 'http_error', 'fetch_error', 'timeout'] as const;
export type ConnectivityProbeOutcome = (typeof CONNECTIVITY_PROBE_OUTCOMES)[number];

export const ConnectivityProbeResultSchema = z.strictObject({
  id: z.enum(CONNECTIVITY_PROBE_IDS),
  outcome: z.enum(CONNECTIVITY_PROBE_OUTCOMES),
  status: z.nullable(z.int().check(z.gte(100), z.lte(599))),
  ms: z.int().check(z.gte(0), z.lte(600_000)),
});
export type ConnectivityProbeResult = z.infer<typeof ConnectivityProbeResultSchema>;

/** What this browser says of itself in a report: its full version, its system, and how it reaches the previews' server. */
export const ConnectivityBrowserSchema = z.strictObject({
  version: z.nullable(boundedText(32)),
  arch: z.nullable(boundedText(24)),
  pool: z.enum(PREVIEW_POOL_CLASSES),
  /** DNS over HTTPS answered; null — not known. */
  isTrr: z.nullable(z.boolean()),
});
export type ConnectivityBrowser = z.infer<typeof ConnectivityBrowserSchema>;

/** «Проверить связь»: one round of the probes and the browser they ran in. No address and no text of a person. */
export const ConnectivityFactsSchema = z.strictObject({
  at: EpochMsSchema,
  /** What the browser itself says about the connection. */
  online: z.boolean(),
  probes: z.array(ConnectivityProbeResultSchema).check(z.maxLength(CONNECTIVITY_PROBE_IDS.length)),
  browser: ConnectivityBrowserSchema,
});
export type ConnectivityFacts = z.infer<typeof ConnectivityFactsSchema>;

/** How the previews of the same check went: counts and the class of the outcome only. */
export const ConnectivityPreviewsSchema = z.strictObject({
  ok: CountSchema,
  cut: CountSchema,
  failed: CountSchema,
});
export type ConnectivityPreviews = z.infer<typeof ConnectivityPreviewsSchema>;

/**
 * The text of the consent «Сообщать об обрывах связи и превью с моим именем» a person agreed to. A change of what is
 * sent is a new version: everyone is asked again, and nothing agreed to under the old one is sent.
 */
export const CONNECTIVITY_NOTICE_VERSION = 1;

/** The named reports as the settings show them. */
export const ConnectivityConsentSchema = z.strictObject({
  /** This hub takes such reports now (its capability); false — nothing is asked and nothing is shown. */
  available: z.boolean(),
  granted: z.boolean(),
  /** The person has answered this version of the notice, either way: the card is not shown again. */
  answered: z.boolean(),
  /** Reports waiting for the hub. */
  queued: CountSchema,
});
export type ConnectivityConsent = z.infer<typeof ConnectivityConsentSchema>;

const name = (max: number) => z.string().check(z.maxLength(max), z.regex(/^[a-z][a-z0-9_]+$/));
const checkType = z.string().check(z.maxLength(48), z.regex(/^[a-z][a-z0-9_.]+$/));
const TONES = ['neutral', 'good', 'warn', 'bad', 'muted'] as const;

/** What a report's text may never hold, whatever put it there. The hub refuses most of it (400); a media host's name alone is ours. */
const FORBIDDEN_TEXT: readonly (readonly [RegExp, string])[] = [
  // eslint-disable-next-line no-control-regex
  [/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/, 'control'],
  [/\p{Cs}/u, 'surrogate'],
  [/\bCGD-/i, 'ticket'],
  [/\bDiagTicket\b/i, 'ticket'],
  [/ompcdn/i, 'media-host'],
  [/[?&](?:sig|exp|Signature|Policy)=/i, 'signed-address'],
  [/\b[a-z][a-z0-9+.-]*:\/\//i, 'address'],
  [/\bmediaId\b/i, 'media-id'],
  [/\bdata:image\//i, 'image'],
];

/** Why a string of a report is refused, or null. */
export function connectivityTextProblem(value: string): string | null {
  return FORBIDDEN_TEXT.find(([pattern]) => pattern.test(value))?.[1] ?? null;
}

const clean = (max: number) => displayText(max).check(z.refine((value) => connectivityTextProblem(value) === null, { message: 'the text holds what a report never does' }));

const fieldValue = z.union([clean(500), z.number().check(z.gte(-1e12), z.lte(1e12)), z.boolean(), z.null()]);

export const ConnectivityFieldSchema = z.strictObject({
  key: z.string().check(z.regex(/^[a-z][a-z0-9_.]{0,63}$/)),
  label: clean(120),
  value: fieldValue,
  unit: z.optional(clean(16)),
  kind: name(24),
  tone: z.enum(TONES),
});
export type ConnectivityField = z.infer<typeof ConnectivityFieldSchema>;

export const CONNECTIVITY_CHECK_STATUSES = ['ok', 'info', 'warn', 'fail', 'skip', 'unknown'] as const;
export const ConnectivityCheckSchema = z.strictObject({
  type: checkType,
  v: z.literal(1),
  group: name(48),
  title: clean(160),
  status: z.enum(CONNECTIVITY_CHECK_STATUSES),
  summary: z.optional(clean(600)),
  startedAt: z.optional(IsoTimestampSchema),
  ms: z.optional(z.number().check(z.gte(0), z.lte(86_400_000))),
  fields: z.array(ConnectivityFieldSchema).check(z.maxLength(24)),
});
export type ConnectivityCheck = z.infer<typeof ConnectivityCheckSchema>;

export const CONNECTIVITY_VERDICT_STATUSES = ['ok', 'warn', 'fail', 'unknown'] as const;
export const ConnectivityVerdictSchema = z.strictObject({
  code: name(48),
  status: z.enum(CONNECTIVITY_VERDICT_STATUSES),
  title: clean(200),
  detail: z.optional(clean(1_200)),
  checks: z.optional(z.array(checkType).check(z.maxLength(32))),
});
export type ConnectivityVerdict = z.infer<typeof ConnectivityVerdictSchema>;

export const ConnectivityReportSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    suite: z.enum(CONNECTIVITY_SUITES),
    trigger: z.enum(['auto', 'button']),
    run: z.strictObject({
      episodeId: UuidSchema,
      phase: z.enum(['open', 'closed', 'manual']),
      startedAt: IsoTimestampSchema,
      endedAt: z.nullable(IsoTimestampSchema),
    }),
    app: z.strictObject({
      name: z.literal('ChatGoose'),
      version: clean(40).check(z.minLength(1)),
      ui: z.literal('extension'),
      platform: z.enum(['windows', 'macos', 'linux', 'other']),
      os: clean(120),
      arch: clean(24),
    }),
    clock: z.strictObject({
      status: z.enum(['ok', 'gap', 'skew', 'unknown']),
      offsetMs: z.nullable(z.number()),
      utcOffsetMin: z.nullable(z.int().check(z.gte(-840), z.lte(840))),
    }),
    verdicts: z.array(ConnectivityVerdictSchema).check(z.minLength(1), z.maxLength(12)),
    checks: z.array(ConnectivityCheckSchema).check(z.maxLength(40)),
    snapshots: z.array(z.never()).check(z.maxLength(0)),
    diffs: z.array(z.never()).check(z.maxLength(0)),
    events: z.array(z.strictObject({ at: IsoTimestampSchema, type: checkType, text: clean(300), tone: z.optional(z.enum(TONES)) })).check(z.maxLength(120)),
    truncated: z.boolean(),
  })
  .check(
    z.refine((report) => report.run.phase !== 'closed' || report.run.endedAt !== null, { message: 'a closed episode has its end' }),
    z.refine((report) => report.run.endedAt === null || Date.parse(report.run.endedAt) >= Date.parse(report.run.startedAt), { message: 'the end is before the start' }),
  );
export type ConnectivityReport = z.infer<typeof ConnectivityReportSchema>;

/** 201 the first time, 200 with the same receipt for the same bytes again. */
export const ConnectivityReceiptSchema = z.object({
  receiptId: UuidSchema,
  duplicate: z.boolean(),
  receivedAt: IsoTimestampSchema,
  reportSha256: z.string(),
});
export type ConnectivityReceipt = z.infer<typeof ConnectivityReceiptSchema>;

export const ConnectivityTicketRequestSchema = z.strictObject({});
/**
 * The page that hands ChatGoose Doctor over with the person's ticket after `#` (24 hours, the `chatter` checks). A
 * secret: opened in a tab on the person's click, never written anywhere.
 */
export const ConnectivityTicketSchema = z.object({ link: boundedText(512), expiresAt: IsoTimestampSchema });
export type ConnectivityTicket = z.infer<typeof ConnectivityTicketSchema>;

/** The numbers an episode counts; kept in the tracker's state and written into the report's fields. */
export const FailureCountsSchema = z.strictObject({ before_headers: CountSchema, after_headers: CountSchema, body_read: CountSchema });
export type FailureCounts = z.infer<typeof FailureCountsSchema>;
