// Redaction shared by the console, the disk and the export (architecture.md
// §9.2, LG-003, LG-008, LG-022). One pass over a value does four things:
//
// 1. forbidden field names (`isRedactedLogField`: authorization, bearer,
//    token, password, cookie, session, ticket, secret, apikey and their
//    endings, the ids of a message and of a medium) lose their value at any
//    depth;
// 2. every string that survives is scrubbed of the live secrets (the current
//    hub token and its tail, kept up to date on sign-in and sign-out), of
//    secret SHAPES (`sk-…`, hub device tokens, `Bearer …`, JWTs, a Doctor's
//    ticket, an address of OnlyMonster's media proxy), of
//    «label=value» pairs and of URL parameters;
// 3. the payload allowlist. A string passes only when both hold:
//    - its field name is known to carry machine values: an exact name
//      (`code`, `state`, `reason`, `version`…) or a camelCase / snake_case
//      ending (`opId`, `startedAt`, `insertMs`, `op_id`) — at a word
//      boundary, so `chat`, `items`, `account` or `paid` are not ids;
//    - the value looks like a machine token: ASCII, no spaces.
//    The only free text is an error's own name/message/stack/code/detail
//    inside an error container (LG-009). Anything else — `text`, `draft`,
//    `prompt`, `name`, `result`, a fan's name, a bare string without a field
//    name — becomes its length, and an object key that is not a machine
//    token becomes `[key#N]`. Texts of conversations, drafts, prompts and
//    model output never reach a log, whoever wrote the call;
// 4. the size limits of LOG_LIMITS: depth 8, 100 array items, 100 keys,
//    20 000 characters per string, with visible truncation marks.
//
// Never throws: cycles, throwing getters, proxies, bigints and symbols all
// become plain JSON. Running it twice changes nothing (idempotent), so the
// background can redact again whatever a tab or a page sent.

import { LOG_LIMITS } from '@cg/contracts/limits';
import { isRedactedLogField } from '@cg/contracts/logs';

export const REDACTED = '[redacted]';

/** Token shapes masked even when their exact value is unknown here (an upstream error string, a pasted header). */
const SECRET_SHAPES: readonly RegExp[] = [
  /\bsk-(?:ant-|or-|proj-)?[A-Za-z0-9_-]{8,}/g,
  /\bagency_hub_(?:pending_device|device|core)_[A-Za-z0-9_-]{6,}/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{6,}/gi,
  /\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}/g,
  // A one-time ticket of ChatGoose Doctor. No CG code has this form: theirs start with `CG-`.
  /\bCGD-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}\b/g,
  // A picture of a chat on OnlyMonster's media proxy, with or without its scheme: the path names the file, the query signs it.
  /(?:\bhttps?:\/\/)?\b(?:[a-z0-9-]+\.)*ompcdn\.com(?::\d+)?\/[^\s"'<>]*/gi,
];

/** The signature and the term of a signed address left without the address itself. */
const SIGNED_PARAMETERS = /([?&](?:sig|exp)=)[^&#\s"'<>]+/gi;

/** «label=value» and «label: value»: the label stays, the value goes. */
const LABELLED_SECRET =
  /(["']?\b(?:api[_-]?key|apikey|access[_-]?token|refresh[_-]?token|token|secret|password|passwd|authorization|cookie|session[_-]?id|[a-z0-9-]*client-(?:id|ts|check)|[a-z0-9-]*session-id|ticket)["']?\s*[:=]\s*["']?)(?!\[redacted\])([^\s"'&,;)\]}]{3,})/gi;

/** A URL's parameters and fragment are never logged (§9.2): `https://h/p?x` → `https://h/p?[redacted]`. */
const URL_PARAMETERS = /\b((?:https?|wss?|moz-extension):\/\/[^\s?#"'<>]*)[?#][^\s"'<>]*/gi;

/** Shorter exact secrets would mask ordinary words. */
export const MIN_SECRET_LENGTH = 8;
/** The tail of a token is a secret of its own: it is what a support screen shows (DB-027). */
export const TOKEN_TAIL_LENGTH = 8;
/** Previous tokens stay on the list for a while: records written before a sign-out still name them. */
export const SECRET_HISTORY = 8;

/** The live secrets of this context: what the redactor masks by exact value. */
export interface Redactor {
  /** Scrubs one string (secrets, shapes, labels, URL parameters); idempotent. */
  text(value: string): string;
  /** Sign-in hands the new token, sign-out `null`; the list of secrets follows (LG-003). */
  setToken(token: string | null): void;
  /** Extra exact secrets (a pending reservation, an AMO key in a tool). */
  addSecret(value: string): void;
  readonly secretCount: number;
}

export function tokenSecrets(token: string): string[] {
  const out: string[] = [];
  if (token.length >= MIN_SECRET_LENGTH) out.push(token);
  if (token.length >= 2 * TOKEN_TAIL_LENGTH) out.push(token.slice(-TOKEN_TAIL_LENGTH));
  return out;
}

/** Shape-only scrubbing, for contexts that hold no secrets (tabs, pages). */
export function scrubText(value: string, secrets: readonly string[] = []): string {
  let out = value;
  for (const secret of secrets) {
    if (secret.length >= MIN_SECRET_LENGTH && out.includes(secret)) out = out.split(secret).join(REDACTED);
  }
  for (const shape of SECRET_SHAPES) out = out.replace(shape, REDACTED);
  out = out.replace(LABELLED_SECRET, (_match, label: string) => `${label}${REDACTED}`);
  out = out.replace(SIGNED_PARAMETERS, (_match, name: string) => `${name}${REDACTED}`);
  out = out.replace(URL_PARAMETERS, (_match, base: string) => `${base}?${REDACTED}`);
  return out;
}

export function createRedactor(): Redactor {
  // Newest first; the current token's values lead.
  let secrets: string[] = [];
  const remember = (values: readonly string[]): void => {
    const merged = [...values, ...secrets.filter((value) => !values.includes(value))];
    // Longest first: a full token is replaced before its own tail.
    secrets = merged.slice(0, SECRET_HISTORY * 2);
  };
  const ordered = (): string[] => [...secrets].sort((a, b) => b.length - a.length);
  let cache: string[] = [];
  return {
    text(value) {
      try {
        return scrubText(value, cache);
      } catch {
        return REDACTED;
      }
    },
    setToken(token) {
      if (token !== null) remember(tokenSecrets(token));
      cache = ordered();
    },
    addSecret(value) {
      if (value.length >= MIN_SECRET_LENGTH) remember([value]);
      cache = ordered();
    },
    get secretCount() {
      return secrets.length;
    },
  };
}

// ── Values ─────────────────────────────────────────────────────────────────

export interface SanitizeLimits {
  readonly maxDepth: number;
  readonly maxArrayLength: number;
  readonly maxObjectKeys: number;
  readonly maxStringLength: number;
}

export const LOG_VALUE_LIMITS: SanitizeLimits = {
  maxDepth: LOG_LIMITS.maxDepth,
  maxArrayLength: LOG_LIMITS.maxArrayLength,
  maxObjectKeys: LOG_LIMITS.maxObjectKeys,
  maxStringLength: LOG_LIMITS.maxStringLength,
};

/** Exact field names whose string values are machine data (enumerations, codes, versions) and may be logged after scrubbing. */
const ALLOWED_STRING_FIELDS: ReadonlySet<string> = new Set([
  'action', 'adapter', 'anchor', 'anchors', 'browser', 'build', 'capabilities', 'capability', 'category', 'changed', 'choice', 'client', 'code', 'contract',
  'coverage', 'degraded', 'direction', 'disabled', 'disposition', 'error', 'event', 'failure', 'feature', 'features', 'file', 'filter', 'flag', 'flags', 'format',
  'host', 'input', 'journal', 'kind', 'level', 'lifecycle', 'list', 'locale', 'method', 'metric', 'mime', 'missing', 'mode', 'model', 'origin',
  'os', 'outcome', 'pagelabel', 'period', 'phase', 'preset', 'platform', 'provider', 'reason', 'role', 'route', 'scope', 'section', 'settings', 'site', 'sort', 'source', 'stage',
  'stages', 'state', 'status', 'surface', 'tab', 'theme', 'tone', 'trigger', 'type', 'unit', 'version', 'via', 'view', 'which', 'why',
]);

/**
 * 2026-10-21 (the chatter's full log): the few fields whose value is a text of OUR OWN making, never a person's —
 * `say`, a sentence of our catalog as the chatter saw it (why a button is off, a toast's title), `control`, the label
 * of one of our buttons, and the names of
 * the configuration the owner gave (`pageName`, `personaName`, `personaNames`). They are kept as one line of at most
 * LABEL_MAX_CHARS, scrubbed of secrets like any string. A conversation, a draft, a prompt or an answer never goes
 * under these names: whoever writes one must pass a catalog text or a configured name, nothing the fan or the
 * chatter typed.
 */
const LABEL_FIELDS: ReadonlySet<string> = new Set(['say', 'control', 'pagename', 'personaname', 'personanames']);
export const LABEL_MAX_CHARS = 300;

/** Whether a string under this field name is a label of ours (see LABEL_FIELDS). */
export function isLabelField(key: string | null): boolean {
  return key !== null && LABEL_FIELDS.has(normalizedKey(key));
}

/** Endings of machine-valued field names: `opId`, `chatKey`, `startedAt`, `insertMs`, `draftDigest`… */
const ALLOWED_SUFFIX_WORDS = [
  'Id', 'Ids', 'Ref', 'Refs', 'Key', 'Keys', 'At', 'Ms', 'Epoch', 'Digest', 'Hash', 'Version', 'Code', 'Codes', 'Status', 'State',
  'Kind', 'Count', 'Bytes', 'Chars', 'Length', 'Revision', 'Seq', 'Origin', 'Build', 'Reason', 'Route', 'Stage', 'Phase', 'Source',
] as const;

/**
 * The ending must start a word of the raw key: after a lowercase letter or a
 * digit in camelCase (`opId`, `insertMs`), or after `_` / `-` (`op_id`,
 * `STARTED_AT`). `chat`, `items`, `account`, `paid`, `resource` do not match.
 */
const CAMEL_SUFFIX = new RegExp(`[a-z0-9](?:${ALLOWED_SUFFIX_WORDS.join('|')})$`);
const SEPARATED_SUFFIX = new RegExp(`.[_-](?:${ALLOWED_SUFFIX_WORDS.join('|')})$`, 'i');

/** Inside a serialized error these carry the error itself, not data (LG-009). */
const ERROR_CONTAINERS: ReadonlySet<string> = new Set(['error', 'err', 'cause', 'exception', 'rejection']);
const ERROR_TEXT_FIELDS: ReadonlySet<string> = new Set(['name', 'message', 'stack', 'code', 'detail']);

/**
 * A machine token: ASCII letters, digits and URL/code punctuation, no spaces
 * (ids, codes, states, versions, ISO times, scrubbed URLs). A truncation mark
 * of this module may end it, so a second pass keeps it (idempotence).
 */
const MACHINE_TOKEN = /^[A-Za-z0-9._:/@+=,#?&%~[\]-]*(?:…\[\+\d+\])?$/;

export function isMachineToken(value: string): boolean {
  return MACHINE_TOKEN.test(value);
}

function normalizedKey(key: string): string {
  return key.toLowerCase().replace(/[-_]/g, '');
}

function isErrorText(key: string, parentKey: string | null): boolean {
  return parentKey !== null && ERROR_CONTAINERS.has(normalizedKey(parentKey)) && ERROR_TEXT_FIELDS.has(normalizedKey(key));
}

/** Whether a string under this field name is machine data (the payload allowlist, LG-003); its value must still be a machine token. */
export function isAllowedStringField(key: string, parentKey: string | null): boolean {
  if (ALLOWED_STRING_FIELDS.has(normalizedKey(key))) return true;
  if (isErrorText(key, parentKey)) return true;
  return CAMEL_SUFFIX.test(key) || SEPARATED_SUFFIX.test(key);
}

/** Whether this string may be logged as it is (after scrubbing): the whole allowlist rule of the header. */
export function isAllowedString(value: string, key: string | null, parentKey: string | null): boolean {
  if (key === null) return false;
  if (isErrorText(key, parentKey)) return true;
  return isAllowedStringField(key, parentKey) && isMachineToken(value);
}

/** The marks this module writes itself; a second pass keeps them as they are (idempotence). */
const OWN_MARK = /^\[(?:text len=\d+|\+\d+ more|depth|circular|unreadable|symbol|function|redacted|(?:map|set) size=\d+|binary bytes=\d+)\]$/;

/** What replaces a string that is not allowed: its length, never its content (a mark stays a mark). */
export function lengthMark(text: string): string {
  return OWN_MARK.test(text) ? text : `[text len=${text.length}]`;
}

/** Index ≤ `at` that does not split a surrogate pair. */
function safeCut(text: string, at: number): number {
  const last = text.charCodeAt(at - 1);
  return at > 0 && last >= 0xd800 && last <= 0xdbff ? at - 1 : at;
}

/** Cuts a string to at most `max` characters, the mark included: `…[+1234]`. */
export function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  // The mark never names more than text.length characters: reserve that much.
  const reserve = `…[+${text.length}]`.length;
  if (max <= reserve) return text.slice(0, safeCut(text, Math.max(0, max)));
  const cut = safeCut(text, max - reserve);
  return `${text.slice(0, cut)}…[+${text.length - cut}]`;
}

const PROTOTYPE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_KEY_LENGTH = 64;

export interface SanitizeOptions {
  readonly limits?: SanitizeLimits;
  /** Apply the payload allowlist (on for log fields; off for an export already made of records). */
  readonly allowlist?: boolean;
  /** Depth of the value inside its record: `fields` sits at 1, so its values start at 2. */
  readonly baseDepth?: number;
  /** Field name of the value itself, for the allowlist of a bare string or array; without one a string becomes its length. */
  readonly key?: string | null;
}

interface Walk {
  readonly redactor: Pick<Redactor, 'text'>;
  readonly limits: SanitizeLimits;
  readonly allowlist: boolean;
  readonly seen: WeakSet<object>;
}

function sanitizeString(walk: Walk, value: string, key: string | null, parentKey: string | null): string {
  if (OWN_MARK.test(value)) return value;
  if (walk.allowlist && isLabelField(key)) return truncateText(walk.redactor.text(value.replace(/\s+/g, ' ').trim()), Math.min(LABEL_MAX_CHARS, walk.limits.maxStringLength));
  if (walk.allowlist && !isAllowedString(value, key, parentKey)) return lengthMark(value);
  return truncateText(walk.redactor.text(value), walk.limits.maxStringLength);
}

function readProperty(record: object, key: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: (record as Record<string, unknown>)[key] };
  } catch {
    return { ok: false };
  }
}

function inner(walk: Walk, value: unknown, depth: number, key: string | null, parentKey: string | null): unknown {
  switch (typeof value) {
    case 'string':
      return sanitizeString(walk, value, key, parentKey);
    case 'number':
      return Number.isFinite(value) ? value : null;
    case 'boolean':
      return value;
    case 'bigint':
      return value.toString();
    case 'undefined':
      return null;
    case 'symbol':
      return '[symbol]';
    case 'function':
      return '[function]';
    case 'object':
      break;
  }
  if (value === null) return null;
  const object = value;
  if (walk.seen.has(object)) return '[circular]';
  if (depth >= walk.limits.maxDepth) return '[depth]';
  try {
    if (object instanceof Error) {
      walk.seen.add(object);
      // Its name/message/stack are the error itself, whatever field holds it.
      return inner(walk, serializeError(object), depth, 'error', parentKey);
    }
    if (object instanceof Date) {
      const time = object.getTime();
      return Number.isFinite(time) ? object.toISOString() : null;
    }
    if (object instanceof Map) return `[map size=${object.size}]`;
    if (object instanceof Set) return `[set size=${object.size}]`;
    if (ArrayBuffer.isView(object) || object instanceof ArrayBuffer) return `[binary bytes=${object.byteLength}]`;
    walk.seen.add(object);
    if (Array.isArray(object)) {
      const items: readonly unknown[] = object;
      const keep = items.length > walk.limits.maxArrayLength ? Math.max(0, walk.limits.maxArrayLength - 1) : items.length;
      const out: unknown[] = [];
      for (let i = 0; i < keep; i += 1) {
        const item = readProperty(items, String(i));
        // An array's items inherit its field name for the allowlist (`missing: ['app']`).
        out.push(item.ok ? inner(walk, item.value, depth + 1, key, parentKey) : '[unreadable]');
      }
      if (keep < items.length) out.push(`[+${items.length - keep} more]`);
      walk.seen.delete(object);
      return out;
    }
    const keys = Object.keys(object);
    const out: Record<string, unknown> = {};
    const keepKeys = keys.length > walk.limits.maxObjectKeys ? Math.max(0, walk.limits.maxObjectKeys - 1) : keys.length;
    let written = 0;
    let skipped = 0;
    for (const rawKey of keys) {
      if (written >= keepKeys) {
        skipped += 1;
        continue;
      }
      if (PROTOTYPE_KEYS.has(rawKey)) {
        skipped += 1;
        continue;
      }
      const scrubbedKey = truncateText(walk.redactor.text(rawKey), MAX_KEY_LENGTH);
      // A data key (a name, a phrase) says as much as a value: with the allowlist on, only machine keys stay.
      const safeKey = walk.allowlist && !isMachineToken(scrubbedKey) ? `[key#${written}]` : scrubbedKey;
      if (isRedactedLogField(rawKey)) {
        out[safeKey] = REDACTED;
      } else {
        const property = readProperty(object, rawKey);
        out[safeKey] = property.ok ? inner(walk, property.value, depth + 1, rawKey, key) : '[unreadable]';
      }
      written += 1;
    }
    if (skipped > 0) out['_truncatedKeys'] = skipped;
    walk.seen.delete(object);
    return out;
  } catch {
    return '[unreadable]';
  }
}

/** Redacts and bounds any value into plain JSON (see the header). Never throws. */
export function sanitizeValue(value: unknown, redactor: Pick<Redactor, 'text'>, options: SanitizeOptions = {}): unknown {
  const walk: Walk = {
    redactor,
    limits: options.limits ?? LOG_VALUE_LIMITS,
    allowlist: options.allowlist ?? true,
    seen: new WeakSet<object>(),
  };
  try {
    return inner(walk, value, options.baseDepth ?? 0, options.key ?? null, null);
  } catch {
    return '[unreadable]';
  }
}

/** Log `fields`: always an object (a bare value lands under `value`), allowlisted, at record depth 1. */
export function sanitizeFields(
  fields: unknown,
  redactor: Pick<Redactor, 'text'>,
  limits: SanitizeLimits = LOG_VALUE_LIMITS,
): Record<string, unknown> {
  const value = sanitizeValue(fields, redactor, { limits, allowlist: true, baseDepth: 1 });
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
  return { value };
}

// ── Errors (LG-009) ────────────────────────────────────────────────────────

const STACK_MAX_LINES = 24;
const STACK_MAX_CHARS = 3000;
const CAUSE_MAX_DEPTH = 3;

function stackOf(error: { stack?: unknown }): string | undefined {
  const stack = error.stack;
  if (typeof stack !== 'string' || stack.length === 0) return undefined;
  return truncateText(stack.split('\n').slice(0, STACK_MAX_LINES).join('\n'), STACK_MAX_CHARS);
}

function readField(source: object, key: string): unknown {
  const read = readProperty(source, key);
  return read.ok ? read.value : undefined;
}

/**
 * Any thrown value as `name/message/stack/code/detail/cause` (LG-009). A
 * HubCallError-shaped value keeps its route and failure facts (status, the
 * hub's machine code, transport kind) — never a token or a hub message.
 */
export function serializeError(value: unknown, depth = 0): Record<string, unknown> {
  try {
    if (value === null || typeof value !== 'object') {
      if (typeof value === 'string') return { name: 'NonError', message: value };
      return { name: 'NonError', message: `[${typeof value}]` };
    }
    const out: Record<string, unknown> = {};
    const name = readField(value, 'name');
    out['name'] = typeof name === 'string' && name.length > 0 ? name : value instanceof Error ? 'Error' : 'Object';
    const message = readField(value, 'message');
    if (typeof message === 'string') out['message'] = message;
    const stack = stackOf(value);
    if (stack !== undefined) out['stack'] = stack;
    const code = readField(value, 'code');
    if (typeof code === 'string' || typeof code === 'number') out['code'] = code;
    const detail = readField(value, 'detail');
    if (typeof detail === 'string') out['detail'] = detail;
    const route = readField(value, 'route');
    if (typeof route === 'string') out['route'] = route;
    const failure = readField(value, 'failure');
    if (failure !== null && typeof failure === 'object') {
      const facts: Record<string, unknown> = {};
      for (const fact of ['kind', 'status', 'error', 'reason', 'code', 'failure', 'retryAfterMs']) {
        const factValue = readField(failure, fact);
        if (typeof factValue === 'string' || typeof factValue === 'number') facts[fact] = factValue;
      }
      out['failure'] = facts;
    }
    const epoch = readField(value, 'epoch');
    if (typeof epoch === 'number') out['epoch'] = epoch;
    const cause = readField(value, 'cause');
    if (cause !== undefined && cause !== value) {
      out['cause'] = depth + 1 >= CAUSE_MAX_DEPTH ? { name: 'Cause', message: '[depth]' } : serializeError(cause, depth + 1);
    }
    return out;
  } catch {
    return { name: 'Unreadable' };
  }
}
