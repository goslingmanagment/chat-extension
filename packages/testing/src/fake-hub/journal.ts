// The fake hub's request journal: every call, classified (our route, a
// forbidden operation, unknown), with its answer and who gave it. Tests assert
// on it — «this route was called with this request», «a forbidden route was
// never called», «no request failed the contract schema». No conversation
// text, draft, prompt, password or model output ever lands here: requests are
// redacted by default (every string outside a short list of id, enum, date and
// cursor keys becomes its length — a request the schema refused and an open
// ingest payload included), responses are not kept (only the stream's frame
// types).

import { type HubRouteKey } from '@cg/contracts';

import { type FakeHubJournalEntry, type FakeHubJournalPage, type StreamOutcome } from './types';

/**
 * Keys whose string values the journal keeps (at any depth, array items
 * included): ids, refs, enums, dates, time zones and cursors the client
 * computes. Never a key a person or a model writes text under — and a kept
 * value with whitespace or longer than KEPT_MAX_CHARS is still redacted (text
 * the client put under an id by mistake).
 */
export const JOURNAL_KEPT_STRING_KEYS: ReadonlySet<string> = new Set([
  // routing and identity
  'pageLabel', 'fanRef', 'conversationRef', 'platform', 'platformUserId', 'feature', 'username', 'client', 'mode',
  // AI requests
  'clientRequestId', 'personaKey', 'expectedPersonaDefinitionId', 'personaDefinitionId', 'replyMode', 'replyTone', 'preset', 'summaryMode',
  'capabilities', 'direction', 'platformMessageId', 'knownFanMessageIds', 'capturedAt', 'occurredAt',
  // the window check of a Fansly start (R20 P8b1): message ids and sides, never a text
  'id', 'dir', 'deletedIds',
  // Hi's start proof (R20 P8c): its source, the conversation and message ids — never a text (the avatar's address stays a length)
  'source', 'groupId', 'startWitnessId', 'automatedIds',
  // claims and custody
  'action', 'attemptId', 'instanceId', 'leaseToken', 'purpose', 'generationRef', 'evidence', 'reason',
  // voice notes (1.47.0): the source generation of a take (its script stays a length)
  'sourceGenerationRef',
  // reads
  'cursor', 'period', 'scope', 'sortBy', 'sortDir', 'retentionStatus', 'from', 'to', 'date', 'timeZone',
  // ingest envelope, acceptance and health payloads (health codes and metric names)
  'kind', 'clientEventId', 'observedAt', 'lifecycle', 'opId', 'surface', 'via', 'metric', 'missing', 'disabled',
  // who sent each message (Chat Memory week 1): how the text was written — a word of a closed list, never the text
  'composedWith',
  // «Онлайн»: when Fansly saw a follower, what wrote a message of the window, the guide's text by its id (never its text)
  'lastSeenAt', 'act', 'templateId',
  // Telegram's chat in `clientContext` (its transcript stays a length): how much of the chat it covers, a word of a closed list
  'transcriptCoverage',
  // Workboard's narrow rows: the page and the fan whose chat is open, and the count they go on from
  'page', 'fan', 'epoch',
]);
const KEPT_MAX_CHARS = 200;
const KEPT_VALUE = new RegExp(`^\\S{0,${KEPT_MAX_CHARS}}$`, 'u');
/** Key names are kept when they look like identifiers; anything else (text used as a key) is redacted too. */
const KEPT_KEY = /^[A-Za-z_$][\w$.:-]{0,63}$/;

const chars = (text: string): string => `‹${text.length} chars›`;

/** Inspect the JPEG before redacting it. Keep no image bytes or fingerprint, only the validation result. */
function isJpeg(data: string): boolean {
  try {
    const bytes = atob(data);
    if (!bytes.startsWith('\xff\xd8\xff') || !bytes.endsWith('\xff\xd9')) return false;
    const frame = bytes.search(/\xff[\xc0-\xc2]/); // Baseline, extended or progressive JPEG.
    const scan = bytes.indexOf('\xff\xda', frame + 10);
    const word = (offset: number) => bytes.charCodeAt(offset) * 256 + bytes.charCodeAt(offset + 1);
    return frame > 0 && word(frame + 5) > 0 && word(frame + 7) > 0 && scan > frame && scan + 2 + word(scan + 2) < bytes.length - 2;
  } catch {
    return false;
  }
}

/**
 * A deep copy for the journal: numbers, booleans and null stay; a string
 * stays only under a kept key and only when it looks like a token; every
 * other string becomes `‹N chars›`.
 */
export function redact(value: unknown, key: string | null = null): unknown {
  if (typeof value === 'string') return key !== null && JOURNAL_KEPT_STRING_KEYS.has(key) && KEPT_VALUE.test(value) ? value : chars(value);
  if (Array.isArray(value)) return value.map((item) => redact(item, key));
  if (typeof value === 'object' && value !== null) {
    const copy = Object.fromEntries(Object.entries(value).map(([k, v], index) => (KEPT_KEY.test(k) ? [k, redact(v, k)] : [`‹key ${index}: ${k.length} chars›`, redact(v, null)])));
    const photo = value as { mediaType?: unknown; data?: unknown };
    if (photo.mediaType === 'image/jpeg' && typeof photo.data === 'string') copy['jpeg'] = isJpeg(photo.data);
    return copy;
  }
  return value;
}

const MAX_ENTRIES = 20_000;

type Stored = Omit<FakeHubJournalEntry, 'stream'> & { readonly stream: { frames: string[]; outcome: StreamOutcome | null } | null };
export type JournalRecord = Omit<FakeHubJournalEntry, 'seq' | 'stream'> & { readonly streaming?: boolean };

export class FakeHubJournal {
  private readonly entries: Stored[] = [];
  private seq = 0;

  /** Records a call; returns its sequence number (streams fill their frames in later). */
  record(entry: JournalRecord): number {
    this.seq += 1;
    const { streaming, ...rest } = entry;
    this.entries.push({ ...rest, seq: this.seq, request: redact(rest.request), stream: streaming === true ? { frames: [], outcome: null } : null });
    if (this.entries.length > MAX_ENTRIES) this.entries.splice(0, this.entries.length - MAX_ENTRIES);
    return this.seq;
  }

  streamFrame(seq: number, type: string): void {
    this.entries.find((entry) => entry.seq === seq)?.stream?.frames.push(type);
  }

  streamEnd(seq: number, outcome: StreamOutcome): void {
    const stream = this.entries.find((entry) => entry.seq === seq)?.stream;
    if (stream !== undefined && stream !== null && stream.outcome === null) stream.outcome = outcome;
  }

  /** Entries with seq > since, oldest first (copies). */
  read(since = 0): FakeHubJournalPage {
    const entries = this.entries
      .filter((entry) => entry.seq > since)
      .map((entry) => ({ ...entry, stream: entry.stream === null ? null : { frames: [...entry.stream.frames], outcome: entry.stream.outcome } }));
    return { entries, next: this.seq };
  }

  /** The sequence number to read from later («everything after this point»). */
  mark(): number {
    return this.seq;
  }
}

// ── Readings tests use (pure, over entries from any source: in-process or the control endpoint) ──

/** Calls the client must never make (§8.1 «Никогда»), and calls to paths the hub does not know. */
export function forbiddenCalls(entries: readonly FakeHubJournalEntry[]): FakeHubJournalEntry[] {
  return entries.filter((entry) => entry.kind === 'forbidden' || entry.kind === 'unknown' || entry.kind === 'foreign-origin');
}

/** Requests the hub refused for failing the contract schema: a client bug unless the test sent them on purpose. */
export function invalidCalls(entries: readonly FakeHubJournalEntry[]): FakeHubJournalEntry[] {
  return entries.filter((entry) => entry.issues.length > 0);
}

/** Requests a scripted run met that nothing in the script matched (`unscripted: 'fail'`). */
export function unscriptedCalls(entries: readonly FakeHubJournalEntry[]): FakeHubJournalEntry[] {
  return entries.filter((entry) => entry.servedBy === 'unscripted');
}

/** Everything that should fail a test that did not ask for it: forbidden, unknown, invalid and unscripted calls. */
export function journalViolations(entries: readonly FakeHubJournalEntry[]): FakeHubJournalEntry[] {
  return entries.filter((entry) => forbiddenCalls([entry]).length > 0 || invalidCalls([entry]).length > 0 || unscriptedCalls([entry]).length > 0);
}

export function callsTo(entries: readonly FakeHubJournalEntry[], route: HubRouteKey): FakeHubJournalEntry[] {
  return entries.filter((entry) => entry.route === route);
}

/** One line per entry, for failure messages. */
export function describeCalls(entries: readonly FakeHubJournalEntry[]): string {
  return entries
    .map((entry) => `#${entry.seq} ${entry.method} ${entry.path} → ${entry.status}${entry.error === null ? '' : ` ${entry.error}`} [${entry.kind}${entry.operation === null ? '' : `:${entry.operation}`}, ${entry.servedBy}]${entry.issues.length > 0 ? ` issues: ${entry.issues.join('; ')}` : ''}`)
    .join('\n');
}
