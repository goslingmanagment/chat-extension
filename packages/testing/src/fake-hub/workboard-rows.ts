// Workboard's rows on the stand (hub `workboardRows`, `workboardStream`, `scope=narrow`), for the one frame of a tab
// (workboard-host.ts). Off by default (config `workboardRows`): both answer 404, as Hub does to whoever it does not serve
// from the rows. On: the stub board's sales, the stand's custom orders and a line about the fan whose chat is open, in the
// hub's own envelope — an epoch, a cursor of revisions, `more: null` — and the stream of what changes after a cursor, a
// beat every five seconds. A row's own shape (`x`) is the stub's.

import type { WorkboardRow, WorkboardRows, WorkboardRowsQuery, WorkboardStreamQuery } from '@cg/contracts/hub';

const SCHEMA = 1;
const BUILD = 'stand';
const RIGHTS = 'narrow';
const BEAT_MS = 5_000;
const HEALTH = { unverified: [], rebuilding: [], ledger: { ok: true, asOf: null } };

type Scope = Pick<WorkboardRowsQuery, 'page' | 'fan'>;

export class StandRows {
  private readonly epoch = 'stand-1';
  /** What changed, in order: a change of the n-th revision stands at n - 1. */
  private readonly changes: WorkboardRow[] = [];
  private readonly heard = new Set<() => void>();

  /** `base` — the rows as the stand's data has them now. */
  constructor(private readonly base: () => readonly Omit<WorkboardRow, 'r'>[]) {}

  get cursor(): string {
    return cursorOf(this.changes.length);
  }

  /** A row is another one, or gone (`del: 1`): every open stream hears it. The cursor it landed at. */
  change(row: Omit<WorkboardRow, 'r'>): string {
    this.changes.push({ ...row, r: this.changes.length + 2 } as WorkboardRow);
    for (const wake of this.heard) wake();
    return this.cursor;
  }

  answer(scope: Scope, now: number): WorkboardRows {
    const rows = new Map(this.base().map((row) => [`${row.k}:${row.i}`, { ...row, r: 1 } as WorkboardRow]));
    for (const change of this.changes) {
      if ('del' in change) rows.delete(`${change.k}:${change.i}`);
      else rows.set(`${change.k}:${change.i}`, change);
    }
    if (scope.page !== undefined && scope.fan !== undefined) {
      const i = `${scope.page}:${scope.fan}`;
      rows.set(`fan:${i}`, { k: 'fan', i, r: 1, x: { page: scope.page, fan: scope.fan } });
    }
    return {
      schema: SCHEMA, build: BUILD, epoch: this.epoch, cursor: this.cursor, now: new Date(now).toISOString(), viewer: null, rights: RIGHTS,
      rows: [...rows.values()], sets: [], absent: [], health: HEALTH, more: null,
    };
  }

  /** The stream from the reader's cursor, until the reader leaves or the hub closes it. */
  stream(from: WorkboardStreamQuery, now: () => number, ends: readonly AbortSignal[]): Response {
    let told = Number(from.cursor.split('w:')[1]);
    const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
    const writer = writable.getWriter();
    const encoder = new TextEncoder();
    // Written after the reader left: the stream's end is told by `closed`.
    const tell = (event: { readonly t: string }): void => void writer.write(encoder.encode(`id: ${cursorOf(told)}\nevent: ${event.t}\ndata: ${JSON.stringify(event)}\n\n`)).catch(() => undefined);
    const iso = (): string => new Date(now()).toISOString();
    const news = (): void => {
      if (told >= this.changes.length) return;
      const prev = cursorOf(told);
      const changes = this.changes.slice(told);
      told = this.changes.length;
      tell({ t: 'rows', prev, cursor: this.cursor, changes, at: iso() } as { t: string });
    };
    if (from.epoch !== this.epoch || told > this.changes.length) {
      tell({ t: 'resync', why: 'epoch' } as { t: string });
      void writer.close().catch(() => undefined);
    } else {
      const beat = setInterval(() => tell({ t: 'beat', cursor: cursorOf(told), now: iso(), dirtyMs: { chat: 0, work: 0 } } as { t: string }), BEAT_MS);
      const end = (): void => void writer.abort(new TypeError('fake hub: the stream is over')).catch(() => undefined);
      const leave = (): void => {
        clearInterval(beat);
        this.heard.delete(news);
        for (const signal of ends) signal.removeEventListener('abort', end);
      };
      for (const signal of ends) signal.addEventListener('abort', end, { once: true });
      writer.closed.then(leave, leave);
      tell({ t: 'hello', epoch: this.epoch, cursor: from.cursor, build: BUILD, schema: SCHEMA, now: iso(), health: HEALTH } as { t: string });
      news();
      this.heard.add(news);
    }
    return new Response(readable, { status: 200, headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'private, no-store' } });
  }
}

const cursorOf = (revision: number): string => `c:0.w:${String(revision)}`;
