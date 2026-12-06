// The subscriber sound's source (architecture.md §9.8, §8.5; SN-012): new
// rows of the hub's «Новые» (`client/audience-new`), polled slowly — once a
// minute — while a working ChatSpace tab lives and the subscriber sound is
// on. The first poll of a page only sets the baseline; a renewal is not in
// the list at all (the hub lists `new` and `returning`). One poll per page
// at a time, nothing retried before the next tick.
//
// §8.5 «с разбросом и паузами офлайн»: every pause is the period ±10 %, so
// browsers do not ask the hub in step; nothing is asked while the browser is
// offline; and after a round in which the hub answered nothing the pause
// doubles (up to eight periods) until it answers again.
//
// 2026-12-06 (the owner: the shift's greeting backlog, 1–24 h, on every OnlyFans page an open ChatSpace tab has loaded):
// the same round reads the backlog's pages too (`backlog`), the sound and the reminder off or not — the first page of
// the list and, while the day goes on behind its cursor, up to MAX_BACKLOG_PAGES. Only the first page goes to the sound
// and the reminder, as before.

import { type HostAccount, type Platform } from '@cg/contracts/ids';
import { AUDIENCE_KINDS, AUDIENCE_LIMITS, type AudienceNewPage } from '@cg/contracts/hub';

import { GREET_BACKLOG_EDGE_SLACK_MS, GREET_BACKLOG_UNTIL_MS, MAX_BACKLOG_PAGES } from '../../domain/newcomers/backlog';
import { NO_LOG, type Clock, type LogSink, type TimerHandle } from '../ports';
import { type SubscriberBatch } from './arbiter';

/** A hub page whose new subscribers may ring. */
export interface SubscriberPage {
  readonly pageId: number;
  readonly pageLabel: string;
  /** The model's name as the hub titles the page (2026-12-05: a reminder in a tab of another page names it); absent — unknown. */
  readonly title?: string;
  readonly platform: Platform;
  readonly platformAccountId: string | null;
}

export interface SubscriberPollerDeps {
  readonly clock: Clock;
  /** Signed-in pages with «Новые» available; empty when signed out or the feature is off. */
  readonly pages: () => readonly SubscriberPage[];
  /** One page of «Новые» from the hub facade (`audienceNew`): the newest rows, or (`cursor`) the page behind it. */
  readonly read: (page: SubscriberPage, windowHours: number, cursor?: string | null) => Promise<AudienceNewPage>;
  readonly presence: { listeningTabs(): number; accounts(): readonly HostAccount[] };
  /** `settings.sound.subscribers.on` and the owner's switch: off — no polling at all. */
  readonly enabled: () => boolean;
  readonly sink: { handleSubscribers(batch: SubscriberBatch): Promise<unknown> };
  /**
   * 2026-10-24: the greeting reminder reads the same answers (`createGreetReminder`); while it is on, the poll runs
   * with the subscriber sound off, and the sink hears nothing then.
   */
  readonly rows?: { enabled(): boolean; handle(page: SubscriberPage, answer: AudienceNewPage): void };
  /** 2026-12-06: the shift's greeting backlog reads its pages on the same round; absent — no backlog. */
  readonly backlog?: BacklogFeed;
  /** The browser has a network (`navigator.onLine`); false — nothing is asked until it is back. Omitted — always. */
  readonly online?: () => boolean;
  /** 0 ≤ x < 1, for the spread of the pause. Omitted — `Math.random`. */
  readonly random?: () => number;
  readonly log?: LogSink;
  readonly intervalMs?: number;
  readonly windowHours?: number;
}

/** The greeting backlog's side of the poll (services/sound/newcomers-backlog.ts). */
export interface BacklogFeed {
  /** Someone is signed in and an OnlyFans page is open: the round runs for it with the sound and the reminder off. */
  enabled(): boolean;
  /** The pages it counts now: OnlyFans pages with «Новые» whose account an open ChatSpace tab has loaded. */
  pages(): readonly SubscriberPage[];
  /** The pages of the list read for a page of ours, in cursor order; `whole` — read to the day's end. */
  handle(page: SubscriberPage, answers: readonly AudienceNewPage[], whole: boolean): void;
  /** The page's first read failed: what it knew stays, as a lower bound. */
  failed(page: SubscriberPage): void;
}

/**
 * The backlog's pages of one page of ours (2026-12-06): the first answer, then the next behind its cursor, up to
 * MAX_BACKLOG_PAGES, until the list ends or its last row is older than the day (with some slack). `whole` false — the
 * day may go on behind the last page read (the limit, or a next page that failed).
 */
export async function readBacklogPages(first: AudienceNewPage, next: (cursor: string) => Promise<AudienceNewPage>): Promise<{ readonly answers: AudienceNewPage[]; readonly whole: boolean }> {
  const answers = [first];
  let last = first;
  for (;;) {
    if (last.nextCursor === null || pastTheDay(last)) return { answers, whole: true };
    if (answers.length >= MAX_BACKLOG_PAGES) return { answers, whole: false };
    try {
      last = await next(last.nextCursor);
    } catch {
      return { answers, whole: false };
    }
    answers.push(last);
  }
}

/** The answer's last row subscribed before the day (and some slack) behind its window's end: nothing further back counts. */
function pastTheDay(answer: AudienceNewPage): boolean {
  const tail = answer.items.at(-1);
  if (tail === undefined) return true;
  const at = Date.parse(tail.subscribedAt);
  const to = Date.parse(answer.window.to);
  return Number.isFinite(at) && Number.isFinite(to) && at + GREET_BACKLOG_EDGE_SLACK_MS < to - GREET_BACKLOG_UNTIL_MS;
}

/** Each pause is the period ± this share of it. */
export const SUBSCRIBER_POLL_JITTER = 0.1;
/** After rounds in which the hub answered nothing the pause doubles, up to this many periods. */
export const SUBSCRIBER_POLL_BACKOFF_MAX = 8;

export interface SubscriberPoller {
  /** Starts the timer; the first poll runs at once. */
  start(): void;
  stop(): void;
  /** One round now; resolves when every page was asked. */
  tick(): Promise<void>;
  /** 2026-12-06: the backlog's pages (those named, else all) read now, the sound and the reminder left alone. */
  backlogNow(pageIds?: readonly number[]): Promise<void>;
  readonly running: boolean;
}

/** Subscription kinds that ring: a new fan and a fan who came back; a kind this build does not know stays silent. */
const RINGING_KINDS: readonly string[] = AUDIENCE_KINDS;

export function createSubscriberPoller(deps: SubscriberPollerDeps): SubscriberPoller {
  const log = deps.log ?? NO_LOG;
  const intervalMs = deps.intervalMs ?? AUDIENCE_LIMITS.pollSoundMs;
  const windowHours = deps.windowHours ?? AUDIENCE_LIMITS.defaultWindowHours;
  const random = deps.random ?? Math.random;
  let timer: TimerHandle | null = null;
  let running = false;
  /** Changes with every start() and stop(): what an earlier start left behind — a timer, a round still in flight — schedules nothing. */
  let generation = 0;
  /** Rounds in a row in which every page asked failed. */
  let failures = 0;
  let inFlight: Promise<void> | null = null;

  /** The backlog's pages of `page` behind the first answer; a failure of a next page leaves the count a lower bound. */
  const feedBacklog = async (page: SubscriberPage, first: AudienceNewPage): Promise<void> => {
    const walked = await readBacklogPages(first, (cursor) => deps.read(page, first.window.hours, cursor));
    deps.backlog?.handle(page, walked.answers, walked.whole);
  };

  const round = async (): Promise<void> => {
    // Only for a person at work, with a network, and only pages whose creator this browser has open somewhere.
    const ring = deps.enabled();
    const remind = deps.rows?.enabled() === true;
    const keep = deps.backlog?.enabled() === true;
    if ((!ring && !remind && !keep) || deps.presence.listeningTabs() === 0 || deps.online?.() === false) return;
    const accounts = deps.presence.accounts();
    const sounding = !ring && !remind ? [] : deps.pages().filter((page) => page.platformAccountId !== null && accounts.some((account) => account.platform === page.platform && account.platformAccountId === page.platformAccountId));
    const counted = keep ? (deps.backlog?.pages() ?? []) : [];
    // One read of a page serves both: its first page goes to the sound and the reminder, its pages to the backlog.
    const list = [...sounding, ...counted.filter((page) => !sounding.some((other) => other.pageId === page.pageId))];
    let asked = 0;
    let answered = 0;
    for (const page of list) {
      const forSound = sounding.includes(page);
      const forBacklog = counted.some((other) => other.pageId === page.pageId);
      asked += 1;
      let answer: AudienceNewPage;
      try {
        answer = await deps.read(page, windowHours);
        answered += 1;
      } catch {
        // The next tick asks again; a failed poll is never a reason to ring or to forget the baseline.
        log.write({ level: 'warn', scope: 'bg.sound', msg: 'subscriber poll failed', fields: { pageId: page.pageId } });
        if (forBacklog) deps.backlog?.failed(page);
        continue;
      }
      if (forBacklog) await feedBacklog(page, answer);
      if (!forSound) continue;
      try {
        if (remind) deps.rows?.handle(page, answer);
        if (!ring) continue;
        await deps.sink.handleSubscribers({
          pageKey: String(page.pageId),
          platform: page.platform,
          platformAccountId: page.platformAccountId,
          hub: true,
          serverNow: answer.serverNow,
          events: answer.items.filter((item) => RINGING_KINDS.includes(item.kind)).map((item) => ({ eventRef: item.eventRef, subscribedAt: item.subscribedAt })),
        });
      } catch {
        log.write({ level: 'warn', scope: 'bg.sound', msg: 'subscriber poll failed', fields: { pageId: page.pageId } });
      }
    }
    if (asked > 0) failures = answered === 0 ? failures + 1 : 0;
  };

  /** The backlog's pages read now (a shift starts, a fan was greeted): the sound and the reminder hear nothing of it. */
  const backlogNow = async (pageIds?: readonly number[]): Promise<void> => {
    if (deps.backlog?.enabled() !== true || deps.online?.() === false) return;
    const pages = deps.backlog.pages().filter((page) => pageIds === undefined || pageIds.includes(page.pageId));
    await Promise.all(
      pages.map(async (page) => {
        try {
          await feedBacklog(page, await deps.read(page, windowHours));
        } catch {
          deps.backlog?.failed(page);
        }
      }),
    );
  };

  const tick = (): Promise<void> => {
    inFlight ??= round().finally(() => {
      inFlight = null;
    });
    return inFlight;
  };

  /** The period, longer after silent rounds, ± the spread. */
  const pause = (): number => {
    const base = Math.min(intervalMs * 2 ** failures, intervalMs * SUBSCRIBER_POLL_BACKOFF_MAX);
    return Math.round(base * (1 + (random() * 2 - 1) * SUBSCRIBER_POLL_JITTER));
  };

  /** The one place a timer is set: only for the start that is still the current one. */
  const schedule = (mine: number): void => {
    if (mine !== generation) return;
    timer = deps.clock.setTimer(pause(), () => {
      timer = null;
      if (mine !== generation) return;
      void tick().finally(() => schedule(mine));
    });
  };

  return {
    start() {
      if (running) return;
      running = true;
      generation += 1;
      const mine = generation;
      void tick().finally(() => schedule(mine));
    },
    stop() {
      running = false;
      generation += 1;
      failures = 0;
      if (timer !== null) {
        deps.clock.clearTimer(timer);
        timer = null;
      }
    },
    tick,
    backlogNow,
    get running() {
      return running;
    },
  };
}
