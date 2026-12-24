// Workboard's rows for the frames over the site (2026-12-24, hub `workboardRows` + `workboardStream`, `scope=narrow`;
// contracts hub/workboard-rows.ts, report-board.ts protocol 3): one stream for the browser, held by the background for as
// long as a tab of a site is registered, and handed to every tab's frame as it comes. The frame holds no stream itself.
//
// - The order that loses nothing: the rows give a cursor, the stream goes on from it. The rows held here follow the
//   stream, so a frame made later, or one that lost its place, is given them whole with nothing asked of the hub.
// - They are kept in storage.session (the browser's memory, never the disk), at most every SAVE_GAP_MS: a background that
//   was unloaded hands them out at once and catches up with the one request of the stream. They carry whose they are:
//   for another person, or nobody, they are erased before anything is shown.
// - The open chat (its page and fan) is part of what is asked for. Another chat: the rows of the fan before are dropped
//   here and in storage, and everything is read anew for the new one once the person stays on it.
// - The hub refuses (404 — it does not serve this person from the rows; 400, 403): `rows:off`, the frame reads as before,
//   and the hub is asked again only after OFF_MS, by a background that started anew too.
// - Politeness as Workboard's own tab has it (hub apps/workboard shared/rows/feed.ts): a break is waited out, longer each
//   time; `bye` and a word to begin anew are never answered by every browser at once; a stream something on the way holds
//   back is a long poll of the same events for a while; a timer that is late slept with the machine: nobody was silent.

import { isHubCallError, isHubCheckError, WorkboardEventSchema, WorkboardRowsKeptSchema, type HubFacade, type WorkboardRow, type WorkboardRows, type WorkboardRowsKept, type WorkboardRowsScope } from '@cg/contracts/hub';
import type { WorkboardRowsMessage } from '@cg/contracts/report-board';

import { SESSION_KEYS } from '../domain/storage';
import { AbortSwitch, NO_LOG, type Clock, type LogSink, type TimerHandle } from './ports';
import type { KeyValuePort } from './storage/ports';

const SECOND = 1_000;
/** The hub speaks every five seconds: this long without a word is a break. */
export const SILENCE_MS = 10 * SECOND;
/** Its first word comes at once: a stream that never spoke is held back by something on the way. */
const FIRST_WORD_MS = 5 * SECOND;
/** The long poll's wait, short of the silence that means a break, and between the starts of two that had nothing to say. */
const WAIT_SEC = 7;
const POLL_LIMIT_MS = SILENCE_MS - 500;
const POLL_GAP_MS = 3 * SECOND;
/** A stream that did not work is tried again this rarely. */
export const POLL_FOR_MS = 10 * 60 * SECOND;
const BREAKS_WITHIN_MS = 60 * SECOND;
const PAUSES_MS = [SECOND, 2 * SECOND, 5 * SECOND, 15 * SECOND] as const;
/** So late a timer slept with the machine. */
const SLEPT_MS = 5 * SECOND;
/** The hub refused: asked again this much later. */
export const OFF_MS = 10 * 60 * SECOND;
/** The person clicks through the fans of a list: the chat they stay on is asked for. */
export const CHAT_STAYS_MS = 700;
export const SAVE_GAP_MS = 2 * SECOND;
/** A frame that asks for the rows again so soon after they were read gets the ones just read. */
const JUST_READ_MS = SECOND;
const KEY = SESSION_KEYS.workboardRows;

const sameScope = (a: WorkboardRowsScope | null, b: WorkboardRowsScope | null): boolean => a === b || (a !== null && b !== null && a.page === b.page && a.fan === b.fan);
const keyOf = (row: WorkboardRow): string => `${row.k}:${row.i}`;

/** The chat to ask the rows for, of those the tabs show: the one the person is in; while they are in none, the one asked for now. */
export function rowsScopeOf(
  tabs: readonly { readonly scope: WorkboardRowsScope | null; readonly inFront: boolean; readonly updatedAt: number }[],
  now: WorkboardRowsScope | null,
): WorkboardRowsScope | null {
  const open = tabs.filter((tab) => tab.scope !== null).sort((a, b) => b.updatedAt - a.updatedAt);
  const front = open.find((tab) => tab.inFront);
  if (front !== undefined) return front.scope;
  // No chat in front (another window, the list of chats): nothing is asked anew for that.
  return now !== null || open[0] === undefined ? now : open[0].scope;
}

export interface WorkboardRowsDeps {
  readonly clock: Clock;
  readonly random: () => number;
  /** null — nobody is signed in. */
  readonly hub: () => Pick<HubFacade, 'workboardRows' | 'workboardStream'> | null;
  /** The hub and the person of the sign-in now; null — nobody. */
  readonly owner: () => string | null;
  /** Registered tabs of the sites. */
  readonly tabs: () => number;
  /** The chat to ask for (rowsScopeOf), told the one asked for now. */
  readonly chat: (now: WorkboardRowsScope | null) => WorkboardRowsScope | null;
  readonly session: Pick<KeyValuePort, 'get' | 'set' | 'remove'>;
  readonly tell: (message: WorkboardRowsMessage, tabSessionId: string) => void;
  readonly log?: LogSink;
}

type Link = 'up' | 'catching' | 'down';

/** The rows as they are now: the hub's answer with every change since applied. */
interface Held {
  /** Without its rows: they are beside it. */
  state: WorkboardRows;
  readonly rows: Map<string, WorkboardRow>;
}

export class WorkboardRowsFeed {
  private readonly log: LogSink;
  private readonly followers = new Set<string>();
  private held: Held | null = null;
  private scope: WorkboardRowsScope | null = null;
  /** The hub's clock less this machine's. */
  private ahead = 0;
  /** The hub does not serve the rows; asked again not before `offUntil`. */
  private off = false;
  private offUntil = 0;
  private link: Link = 'catching';
  private heardAt = 0;
  private readAt = 0;
  private failures = 0;
  /** Told to begin anew so many times with no change heard since: each next time waits longer. */
  private renewals = 0;
  private breaks: number[] = [];
  private pollUntil = 0;
  /** Moves on when the loop is stopped: the one before has no say any more. */
  private round = 0;
  private running = false;
  private cut: AbortSwitch | null = null;
  private streaming = false;
  private endPause: (() => void) | null = null;
  private silence: TimerHandle | null = null;
  private moved: TimerHandle | null = null;
  private movedTo: WorkboardRowsScope | null = null;
  private saving: TimerHandle | null = null;
  private savedAt = 0;
  /** What the background before this one kept; read once. */
  private kept: Promise<void> | null = null;
  /** Moves on with every sign-in change: what was kept for the one before is nobody's. */
  private generation = 0;

  constructor(private readonly deps: WorkboardRowsDeps) {
    this.log = deps.log ?? NO_LOG;
  }

  // ── the tabs ──────────────────────────────────────────────────────────────

  /** A tab's frame wants the rows, wants them whole once more, or is gone. */
  async follow(tabSessionId: string, what: 'subscribe' | 'resync' | 'leave'): Promise<void> {
    if (what === 'leave') {
      this.followers.delete(tabSessionId);
      return;
    }
    if (this.deps.owner() === null) {
      this.deps.tell({ t: 'rows:off' }, tabSessionId);
      return;
    }
    const asked = this.generation;
    await (this.kept ??= this.restore());
    if (asked !== this.generation) return;
    this.followers.add(tabSessionId);
    // Whatever was kept or held, nothing of another chat's fan goes out.
    this.look();
    if (this.off) this.deps.tell({ t: 'rows:off' }, tabSessionId);
    else if (this.held !== null && what === 'resync' && this.deps.clock.now() - this.readAt >= JUST_READ_MS) this.renew(0);
    else if (this.held !== null) {
      this.deps.tell({ t: 'rows:snapshot', state: this.snapshot(this.held) }, tabSessionId);
      this.deps.tell({ t: 'rows:link', state: this.link, heardAt: this.heardAt }, tabSessionId);
    }
    this.start();
  }

  tabGone(tabSessionId: string): void {
    this.followers.delete(tabSessionId);
    if (this.deps.tabs() === 0) this.stop();
    else this.chatMoved();
  }

  /** A tab said what it shows. */
  chatMoved(): void {
    const next = this.deps.chat(this.scope);
    // The same chat said again (a tab's beat): it is waited for already.
    if (this.moved !== null && sameScope(next, this.movedTo)) return;
    this.clear('moved');
    if (!this.running || sameScope(next, this.scope)) return;
    this.movedTo = next;
    this.moved = this.deps.clock.setTimer(CHAT_STAYS_MS, () => {
      this.moved = null;
      this.look();
    });
  }

  /** Another person, or nobody: nothing of the one before stays, here or in storage. Their frames go with the tabs' own reset. */
  sessionChanged(): void {
    this.generation += 1;
    this.stop();
    this.followers.clear();
    this.kept = Promise.resolve();
    this.scope = null;
    this.off = false;
    this.offUntil = 0;
    this.drop();
  }

  // ── the rows held ─────────────────────────────────────────────────────────

  private tellAll(message: WorkboardRowsMessage): void {
    for (const tab of this.followers) this.deps.tell(message, tab);
  }

  private snapshot({ state, rows }: Held): WorkboardRows {
    // The hub's clock as it stands now: the frame sets its own by it.
    return { ...state, now: new Date(this.deps.clock.now() + this.ahead).toISOString(), rows: [...rows.values()], more: null };
  }

  /** Out of memory and out of storage. */
  private drop(): void {
    this.held = null;
    this.clear('saving');
    void this.deps.session.remove([KEY]);
  }

  /** The chat asked for is another one now: its fan's rows are not these. */
  private look(): void {
    const next = this.deps.chat(this.scope);
    if (sameScope(next, this.scope)) return;
    this.scope = next;
    this.renewals = 0;
    this.renew(0);
  }

  private renewIn = 0;
  /** What is held is not to be gone on from: everything is read anew, `ms` from now. */
  private renew(ms: number): void {
    this.drop();
    if (this.off) this.save();
    this.renewIn = ms;
    this.cut?.abort();
    this.endPause?.();
  }

  /** One frame of the stream: into the rows held here, then to the frames as it came. How long to stay away, when it says so. */
  private take(raw: unknown): number | null {
    const parsed = WorkboardEventSchema.safeParse(raw);
    const event = parsed.success ? parsed.data : null;
    const { held } = this;
    if (held === null && event?.t !== 'revoke' && event?.t !== 'resync') return null;
    if (held !== null) {
      switch (event?.t) {
        case 'hello':
          this.setClock(event.now);
          if (event.epoch !== held.state.epoch || event.cursor !== held.state.cursor || event.schema !== held.state.schema) {
            this.beginAnew();
            return null;
          }
          held.state = { ...held.state, health: event.health };
          break;
        case 'rows':
          if (event.prev !== held.state.cursor) {
            this.beginAnew();
            return null;
          }
          apply(held.rows, event.changes);
          held.state = { ...held.state, cursor: event.cursor };
          this.renewals = 0;
          this.save();
          break;
        case 'state':
          held.state = { ...held.state, health: event.health };
          break;
        case 'beat':
          this.setClock(event.now);
          this.renewals = 0;
          break;
        case 'upgrade':
          if (event.compatible) held.state = { ...held.state, build: event.build };
          break;
        // Read below, or a word of a later hub: the frame's to understand.
        case 'revoke':
        case 'resync':
        case 'bye':
        case undefined:
      }
    }
    if (typeof raw === 'object' && raw !== null && typeof (raw as { t?: unknown }).t === 'string') this.tellAll({ t: 'rows:event', event: raw as { t: string } });
    // Rights got narrower: what is held may have what is no longer theirs, and the hub says to begin anew right after.
    if (event?.t === 'revoke') this.drop();
    if (event?.t === 'resync' || (event?.t === 'upgrade' && !event.compatible)) this.beginAnew();
    return event?.t === 'bye' ? event.retryMs : null;
  }

  /** The hub's word to begin anew reaches every browser at one moment; one that comes again and again is waited out. */
  private beginAnew(): void {
    const { random } = this.deps;
    this.renew((this.renewals === 0 ? 0 : pauseOf(this.renewals)) + random() * SECOND);
    this.renewals += 1;
  }

  private setClock(now: string): void {
    const at = Date.parse(now);
    if (Number.isFinite(at)) this.ahead = at - this.deps.clock.now();
  }

  // ── storage.session ───────────────────────────────────────────────────────

  private save(): void {
    const { clock } = this.deps;
    this.saving ??= clock.setTimer(Math.max(0, this.savedAt + SAVE_GAP_MS - clock.now()), () => {
      this.saving = null;
      this.savedAt = clock.now();
      const owner = this.deps.owner();
      if (owner === null || (this.held === null && !this.off)) return;
      const value: WorkboardRowsKept = { v: 1, owner, scope: this.scope, ahead: this.ahead, heardAt: this.heardAt, state: this.held === null ? null : this.snapshot(this.held), offUntil: this.offUntil };
      // Too large for its budget, or no room: what was kept before is older than the stream may go on from.
      void this.deps.session.set({ [KEY]: value }).then((saved) => (saved.ok ? undefined : this.deps.session.remove([KEY])));
    });
  }

  private async restore(): Promise<void> {
    const asked = this.generation;
    const read = await this.deps.session.get([KEY]);
    if (asked !== this.generation || !read.ok || read.value[KEY] === undefined) return;
    const kept = WorkboardRowsKeptSchema.safeParse(read.value[KEY]);
    if (!kept.success || kept.data.owner !== this.deps.owner()) {
      await this.deps.session.remove([KEY]);
      return;
    }
    const { scope, ahead, heardAt, state, offUntil } = kept.data;
    this.scope = scope;
    this.ahead = ahead;
    this.offUntil = offUntil;
    this.off = offUntil > this.deps.clock.now();
    this.heardAt = heardAt;
    if (state !== null) this.held = { state: { ...state, rows: [] }, rows: new Map(state.rows.map((row) => [keyOf(row), row])) };
  }

  // ── the loop ──────────────────────────────────────────────────────────────

  private start(): void {
    if (this.running) return;
    this.running = true;
    this.link = 'catching';
    this.watchSilence();
    void this.run(++this.round);
  }

  private stop(): void {
    this.running = false;
    this.round += 1;
    this.clear('silence');
    this.clear('moved');
    this.cut?.abort();
    this.endPause?.();
  }

  private clear(timer: 'silence' | 'moved' | 'saving'): void {
    const handle = this[timer];
    if (handle !== null) this.deps.clock.clearTimer(handle);
    this[timer] = null;
  }

  private async run(mine: number): Promise<void> {
    const { clock } = this.deps;
    const live = (): boolean => mine === this.round;
    while (live()) {
      const away = this.offUntil - clock.now();
      const wait = away > 0 ? away : this.held === null ? await this.read(live) : await this.listen(live, clock.now() < this.pollUntil);
      if (wait > 0 && live()) await this.pause(wait);
    }
  }

  private pause(ms: number): Promise<void> {
    const { clock } = this.deps;
    return new Promise((resolve) => {
      const end = (): void => {
        clock.clearTimer(timer);
        this.endPause = null;
        resolve();
      };
      const timer = clock.setTimer(ms, end);
      this.endPause = end;
    });
  }

  /** Everything the person has of the narrow rows, all portions of it. The pause before what comes next. */
  private async read(live: () => boolean): Promise<number> {
    const { clock } = this.deps;
    // Told to begin anew: not every browser at one moment.
    const wait = this.renewIn;
    this.renewIn = 0;
    if (wait > 0) return wait;
    const hub = this.deps.hub();
    const cut = (this.cut = new AbortSwitch());
    const query = { scope: 'narrow', ...this.scope } as const;
    const startedAt = clock.now();
    let whole: WorkboardRows | null = null;
    const rows = new Map<string, WorkboardRow>();
    try {
      if (hub === null) return this.refused(401);
      for (let more: string | null = ''; more !== null; ) {
        const answer: WorkboardRows = await hub.workboardRows(more === '' ? query : { ...query, more }, cut);
        if (!live() || cut.aborted) return 0;
        // The hub counts anew: the portions before are of another count.
        const first: WorkboardRows = whole ?? answer;
        if (answer.epoch !== first.epoch) return pauseOf(1);
        apply(rows, answer.rows);
        // The stream goes on from the first portion's place: what changed while the rest came is told again.
        whole = whole === null ? answer : { ...first, sets: [...first.sets, ...answer.sets], absent: [...first.absent, ...answer.absent] };
        this.setClock(answer.now);
        more = answer.more;
      }
    } catch (error) {
      if (!live() || cut.aborted) return 0;
      return this.refusal(error) ?? this.nextPause(error);
    } finally {
      if (this.cut === cut) this.cut = null;
    }
    if (whole === null) return 0;
    this.held = { state: { ...whole, rows: [] }, rows };
    this.off = false;
    this.offUntil = 0;
    this.readAt = clock.now();
    this.save();
    this.log.write({ level: 'info', scope: 'bg.rows', msg: 'rows read', fields: { rows: rows.size, ms: this.readAt - startedAt, chat: this.scope !== null, followers: this.followers.size } });
    this.tellAll({ t: 'rows:snapshot', state: this.snapshot(this.held) });
    this.heard();
    return 0;
  }

  /** One connection until it ends, or one question of the long poll. The pause before the next. */
  private async listen(live: () => boolean, poll: boolean): Promise<number> {
    const { clock, random } = this.deps;
    const hub = this.deps.hub();
    if (hub === null) return this.refused(401);
    const { epoch, cursor, rights, schema, build } = (this.held as Held).state;
    const cut = (this.cut = new AbortSwitch());
    this.streaming = !poll;
    const startedAt = clock.now();
    let word = false;
    let changes = false;
    let heldBack = false;
    let bye: number | null = null;
    let failure: unknown = null;
    const limit = clock.setTimer(poll ? POLL_LIMIT_MS : FIRST_WORD_MS, () => {
      heldBack = !poll && clock.now() - startedAt - FIRST_WORD_MS <= SLEPT_MS;
      cut.abort();
    });
    try {
      await hub.workboardStream({ scope: 'narrow', ...this.scope, cursor, epoch, rights, schema, build, ...(poll ? { wait: WAIT_SEC } : {}) }, (event) => {
        if (cut.aborted || !live()) return;
        if (!poll) clock.clearTimer(limit);
        word = true;
        changes ||= (event as { t?: unknown } | null)?.t === 'rows';
        this.heard();
        bye = this.take(event) ?? bye;
      }, cut);
    } catch (error) {
      failure = error;
    }
    clock.clearTimer(limit);
    if (this.cut === cut) this.cut = null;
    this.streaming = false;
    // Stopped, or everything is to be read anew: the reading has its own pause.
    if (!live() || this.held === null) return 0;
    if (bye !== null) return (bye as number) + 200 + random() * 1_300;
    const refused = failure === null || cut.aborted ? null : this.refusal(failure);
    if (refused !== null) return refused;
    const now = clock.now();
    if (poll && failure === null && !cut.aborted) return changes ? SECOND : Math.max(0, startedAt + POLL_GAP_MS - now);
    if (!poll && word) {
      this.breaks = [...this.breaks.filter((at) => now - at < BREAKS_WITHIN_MS), now];
      if (this.breaks.length >= 2) this.pollUntil = now + POLL_FOR_MS;
    } else if (heldBack) this.pollUntil = now + POLL_FOR_MS;
    return this.nextPause(failure);
  }

  /** The hub's refusal (or the facade's own): no rows here. null — a failure to be tried again. */
  private refusal(error: unknown): number | null {
    if (isHubCheckError(error)) return this.refused(null);
    if (!isHubCallError(error) || error.failure.kind !== 'http') return null;
    return [400, 401, 403, 404].includes(error.failure.status) ? this.refused(error.failure.status) : null;
  }

  private refused(status: number | null): number {
    const was = this.off;
    this.drop();
    this.off = true;
    this.offUntil = this.deps.clock.now() + OFF_MS;
    this.save();
    if (!was) {
      this.log.write({ level: 'info', scope: 'bg.rows', msg: 'rows not served', fields: { status } });
      this.tellAll({ t: 'rows:off' });
    }
    return 0;
  }

  private nextPause(failure: unknown): number {
    this.failures += 1;
    const asked = isHubCallError(failure) && failure.failure.kind === 'http' ? (failure.failure.retryAfterMs ?? 0) : 0;
    return Math.max(asked, pauseOf(this.failures)) + this.deps.random() * SECOND;
  }

  // ── the silence ───────────────────────────────────────────────────────────

  private heard(): void {
    this.heardAt = this.deps.clock.now();
    this.failures = 0;
    this.say('up');
    this.watchSilence();
  }

  private say(link: Link): void {
    if (this.link === link) return;
    this.link = link;
    this.tellAll({ t: 'rows:link', state: link, heardAt: this.heardAt });
  }

  /** Whether the silence has lasted, whatever the connections are doing. */
  private watchSilence(): void {
    const { clock } = this.deps;
    this.clear('silence');
    const due = clock.now() + SILENCE_MS;
    this.silence = clock.setTimer(SILENCE_MS, () => {
      this.silence = null;
      if (this.off) return;
      if (clock.now() - due > SLEPT_MS) {
        // The machine slept: the connection may be dead without a word, and what is held is as old as the sleep.
        this.say('catching');
        this.watchSilence();
        this.cut?.abort();
        this.endPause?.();
        return;
      }
      this.say('down');
      if (this.streaming) this.cut?.abort();
    });
  }
}

const pauseOf = (failures: number): number => PAUSES_MS[Math.min(failures, PAUSES_MS.length) - 1] as number;

/** Newer revisions alone; what is gone goes first, so a row handed on and back within one frame stays. */
function apply(rows: Map<string, WorkboardRow>, changes: readonly WorkboardRow[]): void {
  for (const gone of [true, false]) {
    for (const change of changes) {
      if ('del' in change !== gone) continue;
      const key = keyOf(change);
      if (change.r < (rows.get(key)?.r ?? 0)) continue;
      if (gone) rows.delete(key);
      else rows.set(key, change);
    }
  }
}
