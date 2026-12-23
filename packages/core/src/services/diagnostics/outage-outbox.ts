// The named connection reports that wait for the hub (wave E2): written while it is out, sent when it is back. In
// storage.local, because the browser may be closed before that. At most 20 reports of 32 KiB, for at most a day, and
// each belongs to one person, one sign-in and one version of the notice: a report of another is dropped, never sent.
//
// A failed send is followed by a pause, kept on the disk with the reports: the event page is unloaded between two tries,
// and a new life of it must not start over. A pause for want of a network ends with the outage; one the hub answered
// with (its `Retry-After`, 429, 503) lasts its time, whatever else the hub answers meanwhile.
//
// A report is kept as the very object that goes out, so a repeat after a lost answer is the same bytes and the hub
// answers with the same receipt. The anonymous `client_health` queue is another store: a revoke here never touches it.

import { CONNECTIVITY_REPORT_MAX_BYTES, ConnectivityReportSchema, type ConnectivityReport } from '@cg/contracts/hub';

import { WriteQueue, type KeyValuePort } from '../ports';

export const OUTBOX_LIMITS = { reports: 20, ttlMs: 86_400_000 } as const;
/** Pauses after a failed send, the last one for good. */
const RETRY_MS = [60_000, 5 * 60_000, 15 * 60_000, 30 * 60_000] as const;

export interface OutboxOwner {
  readonly hubOrigin: string;
  readonly userId: number;
  readonly epoch: number;
  readonly noticeVersion: number;
}

export interface OutboxItem {
  readonly owner: OutboxOwner;
  readonly queuedAt: number;
  readonly report: ConnectivityReport;
}

/**
 * `drop` — the hub will never take these bytes; `offline` — it was not reached; `later` — it was, and takes no report
 * now: for `retryAfterMs` at least, when it said how long.
 */
export type SendOutcome = { readonly kind: 'sent' } | { readonly kind: 'drop' } | { readonly kind: 'offline' } | { readonly kind: 'later'; readonly retryAfterMs: number | null };

/** What became of one report: `dropped` — the hub refused it for good, or it was wiped before it could go. */
export type ReportFate = 'sent' | 'dropped' | 'queued';

interface Pause {
  readonly by: 'network' | 'hub';
  readonly until: number;
  /** Tries that failed in a row. */
  readonly failures: number;
}

export interface OutageOutboxDeps {
  readonly store: KeyValuePort;
  readonly now: () => number;
  /** Who may send now: signed in, both consents given; null — nobody. */
  readonly owner: () => OutboxOwner | null;
  readonly send: (report: ConnectivityReport) => Promise<SendOutcome>;
}

/** One person, sign-in and notice as one word: whose a report is, fixed before anything is waited for. */
export const ownerKeyOf = (owner: OutboxOwner): string => [owner.hubOrigin, owner.userId, owner.epoch, owner.noticeVersion].join('|');
const sameOwner = (a: OutboxOwner, b: OutboxOwner): boolean => ownerKeyOf(a) === ownerKeyOf(b);

/** UTF-8 bytes of a text (core has no TextEncoder of its own to count on). */
export function utf8Bytes(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

function readItem(item: unknown): OutboxItem | null {
  if (typeof item !== 'object' || item === null) return null;
  const { owner, queuedAt, report } = item as Partial<Record<keyof OutboxItem, unknown>>;
  if (typeof owner !== 'object' || owner === null || typeof queuedAt !== 'number') return null;
  const { hubOrigin, userId, epoch, noticeVersion } = owner as Partial<Record<keyof OutboxOwner, unknown>>;
  if (typeof hubOrigin !== 'string' || typeof userId !== 'number' || typeof epoch !== 'number' || typeof noticeVersion !== 'number') return null;
  // A record another build wrote, or one a hand edited, is read by the schema again before it can go anywhere.
  const parsed = ConnectivityReportSchema.safeParse(report);
  return parsed.success ? { owner: { hubOrigin, userId, epoch, noticeVersion }, queuedAt, report: parsed.data } : null;
}

function readPause(pause: unknown): Pause | null {
  if (typeof pause !== 'object' || pause === null) return null;
  const { by, until, failures } = pause as Partial<Record<keyof Pause, unknown>>;
  return (by === 'network' || by === 'hub') && Number.isFinite(until) && Number.isInteger(failures) ? { by, until: until as number, failures: failures as number } : null;
}

/** What the disk holds; `whole` — every record of it could be read. */
function readStored(stored: unknown): { readonly items: OutboxItem[]; readonly pause: Pause | null; readonly whole: boolean } {
  if (stored === null || stored === undefined) return { items: [], pause: null, whole: true };
  const { v, items, pause } = stored as { v?: unknown; items?: unknown; pause?: unknown };
  if (v !== 1 || !Array.isArray(items)) return { items: [], pause: null, whole: false };
  const read = items.map(readItem).filter((item) => item !== null);
  return { items: read, pause: readPause(pause), whole: read.length === items.length };
}

export class OutageOutbox {
  private items: OutboxItem[] = [];
  private readonly writes = new WriteQueue();
  private flushing: Promise<void> | null = null;
  /** After a failed try, until one is taken; past its time it only says how long the next one is. */
  private pause: Pause | null = null;
  private readonly fates = new WeakMap<OutboxItem, 'sent' | 'dropped'>();

  constructor(private readonly deps: OutageOutboxDeps) {}

  /** What is too old or cannot be read leaves the disk now, not with the next report. */
  async start(): Promise<void> {
    const stored = readStored(await this.deps.store.load().catch(() => null));
    this.items = [...stored.items, ...this.items];
    // A clock that was turned back must not hold the queue for longer than a report lives.
    this.pause ??= stored.pause !== null && stored.pause.until - this.deps.now() > OUTBOX_LIMITS.ttlMs ? null : stored.pause;
    if (this.prune() || !stored.whole) await this.persist();
  }

  get size(): number {
    return this.items.length;
  }

  /** Whose reports are taken now (`ownerKeyOf`); null — nobody's. */
  get ownerKey(): string | null {
    const owner = this.deps.owner();
    return owner === null ? null : ownerKeyOf(owner);
  }

  /** When there is something to do next (epoch ms): a try, or a report whose day is over; null — nothing waits. */
  get dueAt(): number | null {
    const oldest = this.items[0];
    return oldest === undefined ? null : Math.min(this.pause?.until ?? 0, oldest.queuedAt + OUTBOX_LIMITS.ttlMs);
  }

  /**
   * Takes a report of the person it was begun under (`ownerKey` as it was then). null — somebody else is signed in now, or
   * nobody, or it is not a report the hub takes.
   */
  async add(report: ConnectivityReport, ownerKey: string): Promise<OutboxItem | null> {
    const owner = this.deps.owner();
    if (owner === null || ownerKeyOf(owner) !== ownerKey) return null;
    const parsed = ConnectivityReportSchema.safeParse(report);
    if (!parsed.success || utf8Bytes(JSON.stringify(parsed.data)) > CONNECTIVITY_REPORT_MAX_BYTES) return null;
    const item: OutboxItem = { owner, queuedAt: this.deps.now(), report: parsed.data };
    this.items = [...this.items, item];
    this.prune();
    await this.persist();
    return item;
  }

  /** What became of a report `add` took. */
  fateOf(item: OutboxItem): ReportFate {
    return this.fates.get(item) ?? (this.items.includes(item) ? 'queued' : 'dropped');
  }

  /** The network is back, or the person asks: a pause for want of it is over. One the hub answered with is not. */
  release(): void {
    if (this.pause?.by === 'network') this.pause = null;
  }

  /** Sends what waits, the oldest first, one at a time, unless a pause lasts; stops at the first the hub does not take now. */
  flush(): Promise<void> {
    this.flushing ??= this.run().finally(() => {
      this.flushing = null;
    });
    return this.flushing;
  }

  private async run(): Promise<void> {
    if (this.prune()) await this.persist();
    while (this.items.length > 0 && this.deps.now() >= (this.pause?.until ?? 0)) {
      const item = this.items[0] as OutboxItem;
      const owner = this.deps.owner();
      if (owner === null || !sameOwner(owner, item.owner)) return;
      const outcome = await this.deps.send(item.report).catch((): SendOutcome => ({ kind: 'later', retryAfterMs: null }));
      if (outcome.kind === 'sent' || outcome.kind === 'drop') this.fates.set(item, outcome.kind === 'sent' ? 'sent' : 'dropped');
      // Wiped meanwhile (a revoke, a sign-out): how it ended says nothing of what waits now.
      if (!this.items.includes(item)) continue;
      if (outcome.kind === 'offline' || outcome.kind === 'later') {
        this.pause = this.pauseAfter(outcome);
        await this.persist();
        return;
      }
      this.pause = null;
      this.items = this.items.filter((other) => other !== item);
      await this.persist();
    }
  }

  private pauseAfter(outcome: Extract<SendOutcome, { kind: 'offline' | 'later' }>): Pause {
    const failures = this.pause?.failures ?? 0;
    const own = RETRY_MS[Math.min(failures, RETRY_MS.length - 1)] as number;
    const asked = outcome.kind === 'later' ? Math.min(outcome.retryAfterMs ?? 0, OUTBOX_LIMITS.ttlMs) : 0;
    return { by: outcome.kind === 'later' ? 'hub' : 'network', until: this.deps.now() + Math.max(own, asked), failures: failures + 1 };
  }

  /** Drops what the person signed in now may not send (another person's, an older sign-in's), and what is too old. */
  async settle(): Promise<void> {
    if (this.prune()) await this.persist();
  }

  /** A revoke of the named consent, or a sign-out: nothing of it stays on the disk. */
  async clear(): Promise<void> {
    this.items = [];
    this.pause = null;
    await this.persist();
  }

  /** Drops what is too old, over the limit, or of another person, sign-in or notice; true — something went. */
  private prune(): boolean {
    const now = this.deps.now();
    const owner = this.deps.owner();
    const kept = this.items.filter((item) => now - item.queuedAt < OUTBOX_LIMITS.ttlMs && item.queuedAt - now < OUTBOX_LIMITS.ttlMs && (owner === null || sameOwner(owner, item.owner))).slice(-OUTBOX_LIMITS.reports);
    const changed = kept.length !== this.items.length;
    this.items = kept;
    // A pause is of the reports it was got with.
    if (kept.length === 0) this.pause = null;
    return changed;
  }

  private persist(): Promise<void> {
    return this.writes.run(() => this.deps.store.save({ v: 1, items: this.items, ...(this.pause === null ? {} : { pause: this.pause }) })).catch(() => undefined);
  }
}
