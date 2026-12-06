// The shift's greeting backlog in the background (2026-12-06, the owner: «счётчик 1–24 ч по всем загруженным страницам
// ChatSpace» on the launcher and the dock, and one summary when a shift starts or the person comes back from a break;
// OnlyFans only, nothing sent or written by itself).
//
// - What is counted: the fans of «Новые» nobody greeted who subscribed between an hour and a day ago
//   (domain/newcomers/backlog.ts), on every OnlyFans page with «Новые» whose account an open ChatSpace tab has loaded
//   (`pages`: never an account only remembered from an earlier day). The subscriber poll reads the pages
//   (`createSubscriberPoller`'s `backlog`, up to three pages of the list a page, the sound and the reminder off or
//   not); a page that is no longer open goes from the count at once, and so does everything at a sign-out or another
//   person (`forget`). A tab's own read of its open window (any window, 1 h too) is never counted here: only the poll's
//   48 h answers are.
// - Between reads the count follows the clock (the hub's `serverNow` of the read plus the time since by a clock that
//   never jumps): a fan who passes the hour is counted, one who passes the day goes, offline too. A fan greeted, a Hi,
//   a new subscriber: the page is read again two seconds later (`soon`).
// - The tabs: every ChatSpace tab hears each change (`newcomers.backlog`) and may ask for the last one (`state`).
// - The summary: the person's input in a ChatSpace or Fansly tab on screen (`activity`, the presence report's
//   `lastInputAt`) after an hour with none in any of them starts a shift. Then the pages are read now and, if fans wait,
//   ONE toast «Ждут приветствия за 24 ч: 12» goes to the ChatSpace tab the person looks at first. The last input is kept
//   in storage.local by the sign-in (`cg:newcomers:lastActiveAt:<scope>`, written at most once a minute, compared
//   before it is written), so a restart of the browser, a reload, the event page's sleep, another account of the
//   tab or work in Fansly start nothing; the summary shown in storage.session
//   (`cg:newcomers:summaryShownAt:<scope>`), so one shift has one. One check at a time per sign-in: two tabs typed in
//   at once never show two. Nobody waiting and the count whole: the shift starts quietly; the count not whole and
//   nobody: nothing is said («0» is never written of a list read in part). With no input remembered at all (a new
//   browser) the first input only starts the record.

import { type AudienceNewPage } from '@cg/contracts/hub';
import { type BackgroundToast, type NewcomersBacklog } from '@cg/contracts/tab-messages';

import { GREET_BACKLOG_BREAK_MS, backlogCandidates, countBacklog, type BacklogCandidate } from '../../domain/newcomers/backlog';
import { NO_LOG, type Clock, type IdSource, type KeyValueStore, type LogSink, type TabEventSink, type TimerHandle } from '../ports';
import { type PresenceService, type TabPresence } from '../presence';
import { type BacklogFeed, type SubscriberPage } from './subscribers';

/** The summary's toast scope: a newer summary takes the place of the one on screen. */
export const BACKLOG_SUMMARY_SCOPE = 'newcomers.backlog.summary';
/** storage.local: the person's last input in a working tab, epoch ms, by the sign-in. */
export const BACKLOG_ACTIVE_KEY_PREFIX = 'cg:newcomers:lastActiveAt:';
/** storage.session: when the last summary was shown (or the shift started quietly), epoch ms, by the sign-in. */
export const BACKLOG_SHOWN_KEY_PREFIX = 'cg:newcomers:summaryShownAt:';
/** The last input is written at most this often. */
export const BACKLOG_ACTIVE_WRITE_MS = 60_000;
/** A page read again this long after a fan was greeted or a new one came (one read for a burst). */
export const BACKLOG_SOON_MS = 2_000;
/** The count follows the clock this often between reads. */
export const BACKLOG_AGE_TICK_MS = 60_000;
/** A summary that could not be shown yet (no ChatSpace tab on screen, the count not read) waits this long at most. */
export const BACKLOG_PENDING_MS = 15 * 60_000;
/** The read a shift's start asks for is waited for this long at most. */
export const BACKLOG_REFRESH_WAIT_MS = 15_000;

/** A sign-in's key part: a short hash of the hub and the person, never the address itself. */
export function backlogScopeKey(scope: { readonly hubOrigin: string; readonly userId: string | number }): string {
  const text = `${scope.hubOrigin}#${String(scope.userId)}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export interface GreetBacklogDeps {
  readonly clock: Pick<Clock, 'now' | 'setTimer' | 'clearTimer'>;
  /** A clock that never jumps (`performance.now()`): the count's age between reads. Omitted — `clock.now`. */
  readonly monotonic?: () => number;
  readonly ids: Pick<IdSource, 'uuid'>;
  /** The pages counted now: OnlyFans pages with «Новые» whose account an open ChatSpace tab has loaded. */
  readonly pages: () => readonly SubscriberPage[];
  readonly presence: Pick<PresenceService, 'tabs'>;
  /** ChatSpace's tabs: they hear the count, and one of them shows the summary. */
  readonly tabs: () => readonly string[];
  /** The tab is a working one: input there is the person at work (ChatSpace's and Fansly's, never Telegram's). */
  readonly works: (tabSessionId: string) => boolean;
  readonly events: TabEventSink;
  /** The sign-in the shift belongs to; null — nobody signed in. */
  readonly scope: () => { readonly hubOrigin: string; readonly userId: string | number } | null;
  /** The pages (those named, else all) read now; resolves once they answered or failed. */
  readonly refresh: (pageIds?: readonly number[]) => Promise<void>;
  readonly local?: KeyValueStore;
  readonly session?: KeyValueStore;
  readonly log?: LogSink;
}

export interface GreetBacklog {
  /** The poll's side (`createSubscriberPoller`'s `backlog`). */
  readonly feed: BacklogFeed;
  /** The count as the tabs see it; null — nothing counted. */
  state(): NewcomersBacklog | null;
  /** A tab reported its presence: its input may start a shift; a ChatSpace tab on screen may show a waiting summary. */
  activity(tabSessionId: string): void;
  /** The page is read again shortly (a fan greeted, a Hi, a new subscriber). */
  soon(pageId: number): void;
  /** Tabs, accounts or switches changed: a page no longer open goes from the count. */
  sync(): void;
  /** Sign-out, another person: nothing of the count, the shift or a waiting summary stays. */
  forget(): void;
}

interface Snapshot {
  readonly pageLabel: string;
  readonly candidates: readonly BacklogCandidate[];
  readonly complete: boolean;
  /** The hub's clock at the read, epoch ms. */
  readonly serverNow: number;
  /** `monotonic()` at the read. */
  readonly readAt: number;
}

const rank = (tab: TabPresence): number => (tab.visible ? 2 : 0) + (tab.focused ? 1 : 0);

export function createGreetBacklog(deps: GreetBacklogDeps): GreetBacklog {
  const log = deps.log ?? NO_LOG;
  const mono = deps.monotonic ?? (() => deps.clock.now());
  const snapshots = new Map<number, Snapshot>();
  let said = 'null';
  let ageTimer: TimerHandle | null = null;
  const soonTimers = new Map<number, TimerHandle>();
  /** The last input checked, by the sign-in: a report repeating it (the keepalive) checks nothing. */
  const checked = new Map<string, number>();
  /** A check of the sign-in is under way (one at a time: two tabs typed in at once never show two summaries). */
  const busy = new Set<string>();
  /**
   * A shift started and its summary waits: for the read it asked for (`ready`), the count, or a ChatSpace tab on screen.
   * Never shown from a count half read: the pages answer one by one.
   */
  let pending: { readonly key: string; readonly at: number; readonly until: number; ready: boolean } | null = null;
  /** Changes with every `forget`: what an older sign-in's check finds after it is dropped. */
  let generation = 0;

  const livePages = (): Map<number, SubscriberPage> => new Map(deps.pages().map((page) => [page.pageId, page]));

  function compute(): NewcomersBacklog | null {
    if (snapshots.size === 0) return null;
    const now = mono();
    const pages = [...snapshots.entries()].map(([pageId, snapshot]) => ({ pageId, pageLabel: snapshot.pageLabel.slice(0, 64), ...countBacklog(snapshot.candidates, snapshot.serverNow + (now - snapshot.readAt)), complete: snapshot.complete }));
    pages.sort((a, b) => b.total - a.total || a.pageLabel.localeCompare(b.pageLabel));
    return {
      total: pages.reduce((sum, page) => sum + page.total, 0),
      quiet: pages.reduce((sum, page) => sum + page.quiet, 0),
      complete: pages.every((page) => page.complete),
      pages: pages.slice(0, 50),
    };
  }

  /** The tabs hear a count that changed; a waiting summary looks again. */
  function changed(): void {
    const state = compute();
    const text = JSON.stringify(state);
    if (text !== said) {
      said = text;
      for (const tab of deps.tabs()) deps.events.emit(tab, 'newcomers.backlog', { backlog: state });
    }
    armAging();
    evaluate();
  }

  function armAging(): void {
    if (ageTimer !== null || snapshots.size === 0) return;
    ageTimer = deps.clock.setTimer(BACKLOG_AGE_TICK_MS, () => {
      ageTimer = null;
      changed();
    });
  }

  /** Pages no longer open (or no longer allowed) go from the count. */
  function prune(): boolean {
    const live = livePages();
    let dropped = false;
    for (const pageId of [...snapshots.keys()]) {
      if (live.has(pageId)) continue;
      snapshots.delete(pageId);
      dropped = true;
    }
    return dropped;
  }

  /** The ChatSpace tab the person looks at first; null — none on screen. */
  function bestTab(prefer: string | null): string | null {
    const chatspace = new Set(deps.tabs());
    const shown = deps.presence.tabs().filter((tab) => chatspace.has(tab.tabSessionId) && tab.visible);
    if (prefer !== null && shown.some((tab) => tab.tabSessionId === prefer && tab.focused)) return prefer;
    return [...shown].sort((a, b) => rank(b) - rank(a) || b.updatedAt - a.updatedAt)[0]?.tabSessionId ?? null;
  }

  async function readNumber(store: KeyValueStore | undefined, key: string): Promise<number | null> {
    try {
      const value = await store?.get(key);
      return typeof value === 'number' && Number.isFinite(value) ? value : null;
    } catch {
      return null;
    }
  }

  function write(store: KeyValueStore | undefined, key: string, value: number): Promise<void> {
    return (store?.set(key, value) ?? Promise.resolve()).catch(() => log.write({ level: 'warn', scope: 'bg.newcomers', msg: 'backlog shift mark unsaved', code: 'CG-STORAGE-WRITE' }));
  }

  /** A waiting summary: shown once fans wait and a ChatSpace tab is on screen; a whole «nobody» ends it quietly. */
  function evaluate(prefer: string | null = null): void {
    const waiting = pending;
    if (waiting === null || !waiting.ready) return;
    const scope = deps.scope();
    if (scope === null || backlogScopeKey(scope) !== waiting.key || mono() > waiting.until) {
      pending = null;
      return;
    }
    const state = compute();
    if (state === null) return;
    if (state.total === 0) {
      if (!state.complete) return;
      pending = null;
      void write(deps.session, BACKLOG_SHOWN_KEY_PREFIX + waiting.key, waiting.at);
      log.write({ level: 'debug', scope: 'bg.newcomers', msg: 'shift started, nobody waits', fields: { pages: state.pages.length } });
      return;
    }
    const tab = bestTab(prefer);
    if (tab === null) return;
    pending = null;
    const toast: BackgroundToast = { toastId: deps.ids.uuid(), kind: 'info', scope: BACKLOG_SUMMARY_SCOPE, fanLabel: null, backlog: state };
    deps.events.emit(tab, 'toast', { toast });
    void write(deps.session, BACKLOG_SHOWN_KEY_PREFIX + waiting.key, waiting.at);
    log.write({ level: 'debug', scope: 'bg.newcomers', msg: 'shift summary shown', fields: { total: state.total, quiet: state.quiet, pages: state.pages.length, complete: state.complete } });
  }

  /** The person's input at `at` in a working tab: written now and then; after a break, a shift starts. */
  async function check(key: string, at: number, tab: string, mine: number): Promise<void> {
    const previous = await readNumber(deps.local, BACKLOG_ACTIVE_KEY_PREFIX + key);
    if (mine !== generation || (previous !== null && at <= previous)) return;
    // Compared before it is written: the gap is the break.
    if (previous === null || at - previous >= BACKLOG_ACTIVE_WRITE_MS) await write(deps.local, BACKLOG_ACTIVE_KEY_PREFIX + key, at);
    if (previous === null || at - previous < GREET_BACKLOG_BREAK_MS) return;
    const shown = await readNumber(deps.session, BACKLOG_SHOWN_KEY_PREFIX + key);
    if (mine !== generation || (shown !== null && at - shown < GREET_BACKLOG_BREAK_MS)) return;
    const started = { key, at, until: mono() + BACKLOG_PENDING_MS, ready: false };
    pending = started;
    log.write({ level: 'debug', scope: 'bg.newcomers', msg: 'shift started', fields: { breakMin: Math.round((at - previous) / 60_000) } });
    const wait: { timer: TimerHandle | null } = { timer: null };
    await Promise.race([
      deps.refresh().catch(() => undefined),
      new Promise<void>((resolve) => {
        wait.timer = deps.clock.setTimer(BACKLOG_REFRESH_WAIT_MS, resolve);
      }),
    ]);
    if (wait.timer !== null) deps.clock.clearTimer(wait.timer);
    if (mine !== generation) return;
    started.ready = true;
    evaluate(tab);
  }

  const feed: BacklogFeed = {
    enabled: () => deps.scope() !== null && deps.pages().length > 0,
    pages: () => deps.pages(),
    handle(page, answers: readonly AudienceNewPage[], whole) {
      if (!livePages().has(page.pageId) || answers.length === 0) return;
      const last = answers[answers.length - 1];
      if (last === undefined) return;
      const { candidates, complete } = backlogCandidates(
        answers.flatMap((answer) => answer.items),
        last.serverNow,
      );
      const serverNow = Date.parse(last.serverNow);
      if (!Number.isFinite(serverNow)) return;
      const covered = answers.every((answer) => answer.coverage.state === 'complete');
      snapshots.set(page.pageId, { pageLabel: page.pageLabel, candidates, complete: complete && whole && covered, serverNow, readAt: mono() });
      prune();
      changed();
    },
    failed(page) {
      const snapshot = snapshots.get(page.pageId);
      if (snapshot === undefined || !snapshot.complete) return;
      // What it knew stays (it follows the clock), as a lower bound: new subscribers since are not known.
      snapshots.set(page.pageId, { ...snapshot, complete: false });
      changed();
    },
  };

  return {
    feed,
    state: () => compute(),
    activity(tabSessionId) {
      const scope = deps.scope();
      if (scope === null) return;
      if (!deps.works(tabSessionId)) return;
      const tab = deps.presence.tabs().find((entry) => entry.tabSessionId === tabSessionId);
      if (tab === undefined || !tab.visible) return;
      const key = backlogScopeKey(scope);
      const at = tab.lastInputAt;
      if (at !== null && at > (checked.get(key) ?? Number.NEGATIVE_INFINITY) && !busy.has(key)) {
        // Taken before anything is read: a second tab's report finds the check under way and waits for its next one.
        busy.add(key);
        checked.set(key, at);
        const mine = generation;
        void check(key, at, tabSessionId, mine)
          .catch(() => undefined)
          .finally(() => {
            if (mine === generation) busy.delete(key);
          });
        return;
      }
      // A summary waiting for a ChatSpace tab on screen: this one may be it.
      if (deps.tabs().includes(tabSessionId)) evaluate(tabSessionId);
    },
    soon(pageId) {
      if (soonTimers.has(pageId) || !livePages().has(pageId)) return;
      soonTimers.set(
        pageId,
        deps.clock.setTimer(BACKLOG_SOON_MS, () => {
          soonTimers.delete(pageId);
          void deps.refresh([pageId]).catch(() => undefined);
        }),
      );
    },
    sync() {
      if (prune()) changed();
    },
    forget() {
      generation += 1;
      snapshots.clear();
      checked.clear();
      busy.clear();
      pending = null;
      for (const timer of soonTimers.values()) deps.clock.clearTimer(timer);
      soonTimers.clear();
      if (ageTimer !== null) deps.clock.clearTimer(ageTimer);
      ageTimer = null;
      changed();
    },
  };
}
