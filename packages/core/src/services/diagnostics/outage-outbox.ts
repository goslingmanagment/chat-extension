// The named connection reports that wait for the hub (wave E2): written while it is out, sent when it is back. In
// storage.local, because the browser may be closed before that. At most 20 reports of 32 KiB, for at most a day, and
// each belongs to one person, one sign-in and one version of the notice: a report of another is dropped, never sent.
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

/** `drop` — the hub will never take these bytes; `later` — the hub did not answer, or not now. */
export type SendOutcome = 'sent' | 'drop' | 'later';

export interface OutageOutboxDeps {
  readonly store: KeyValuePort;
  readonly now: () => number;
  /** Who may send now: signed in, both consents given; null — nobody. */
  readonly owner: () => OutboxOwner | null;
  readonly send: (report: ConnectivityReport) => Promise<SendOutcome>;
}

const sameOwner = (a: OutboxOwner, b: OutboxOwner): boolean => a.hubOrigin === b.hubOrigin && a.userId === b.userId && a.epoch === b.epoch && a.noticeVersion === b.noticeVersion;

/** UTF-8 bytes of a text (core has no TextEncoder of its own to count on). */
export function utf8Bytes(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

function readItems(stored: unknown): OutboxItem[] {
  if (typeof stored !== 'object' || stored === null || (stored as { v?: unknown }).v !== 1) return [];
  const { items } = stored as { items?: unknown };
  if (!Array.isArray(items)) return [];
  return items.flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null) return [];
    const { owner, queuedAt, report } = item as Partial<Record<keyof OutboxItem, unknown>>;
    if (typeof owner !== 'object' || owner === null || typeof queuedAt !== 'number') return [];
    const { hubOrigin, userId, epoch, noticeVersion } = owner as Partial<Record<keyof OutboxOwner, unknown>>;
    if (typeof hubOrigin !== 'string' || typeof userId !== 'number' || typeof epoch !== 'number' || typeof noticeVersion !== 'number') return [];
    // A record another build wrote, or one a hand edited, is read by the schema again before it can go anywhere.
    const parsed = ConnectivityReportSchema.safeParse(report);
    return parsed.success ? [{ owner: { hubOrigin, userId, epoch, noticeVersion }, queuedAt, report: parsed.data }] : [];
  });
}

export class OutageOutbox {
  private items: OutboxItem[] = [];
  private readonly writes = new WriteQueue();
  private flushing: Promise<void> | null = null;
  private failures = 0;
  private nextAt = 0;

  constructor(private readonly deps: OutageOutboxDeps) {}

  async start(): Promise<void> {
    const stored = await this.deps.store.load().catch(() => null);
    this.items = [...readItems(stored), ...this.items];
    this.prune();
  }

  get size(): number {
    return this.items.length;
  }

  /** When the next try is due (epoch ms); null — nothing waits. */
  get dueAt(): number | null {
    return this.items.length === 0 ? null : this.nextAt;
  }

  /** Takes a report for the person signed in now. False — there is nobody to send it for, or it is not a report the hub takes. */
  async add(report: ConnectivityReport): Promise<boolean> {
    const owner = this.deps.owner();
    if (owner === null) return false;
    const parsed = ConnectivityReportSchema.safeParse(report);
    if (!parsed.success || utf8Bytes(JSON.stringify(parsed.data)) > CONNECTIVITY_REPORT_MAX_BYTES) return false;
    this.items = [...this.items, { owner, queuedAt: this.deps.now(), report: parsed.data }];
    this.prune();
    await this.persist();
    return true;
  }

  /** Sends what waits, the oldest first, one at a time; stops at the first the hub does not take now. `force` — the hub has just answered: no pause is kept. */
  flush(force = false): Promise<void> {
    if (force) this.nextAt = 0;
    this.flushing ??= this.run().finally(() => {
      this.flushing = null;
    });
    return this.flushing;
  }

  private async run(): Promise<void> {
    if (this.prune()) await this.persist();
    while (this.items.length > 0 && this.deps.now() >= this.nextAt) {
      const item = this.items[0] as OutboxItem;
      const owner = this.deps.owner();
      if (owner === null || !sameOwner(owner, item.owner)) return;
      const outcome = await this.deps.send(item.report).catch((): SendOutcome => 'later');
      if (outcome === 'later') {
        this.nextAt = this.deps.now() + (RETRY_MS[Math.min(this.failures, RETRY_MS.length - 1)] as number);
        this.failures += 1;
        return;
      }
      this.failures = 0;
      this.nextAt = 0;
      // Wiped meanwhile (a revoke, a sign-out): there is nothing to take off.
      this.items = this.items.filter((other) => other !== item);
      await this.persist();
    }
  }

  /** Drops what the person signed in now may not send (another person's, an older sign-in's), and what is too old. */
  async settle(): Promise<void> {
    if (this.prune()) await this.persist();
  }

  /** A revoke of the named consent, or a sign-out: nothing of it stays on the disk. */
  async clear(): Promise<void> {
    this.items = [];
    this.failures = 0;
    this.nextAt = 0;
    await this.persist();
  }

  /** Drops what is too old, over the limit, or of another person, sign-in or notice; true — something went. */
  private prune(): boolean {
    const now = this.deps.now();
    const owner = this.deps.owner();
    const kept = this.items.filter((item) => now - item.queuedAt < OUTBOX_LIMITS.ttlMs && item.queuedAt - now < OUTBOX_LIMITS.ttlMs && (owner === null || sameOwner(owner, item.owner))).slice(-OUTBOX_LIMITS.reports);
    const changed = kept.length !== this.items.length;
    this.items = kept;
    return changed;
  }

  private persist(): Promise<void> {
    return this.writes.run(() => this.deps.store.save({ v: 1, items: this.items })).catch(() => undefined);
  }
}
