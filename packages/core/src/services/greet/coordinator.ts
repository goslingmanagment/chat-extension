// The greeting reminders of every site, one coordinator (2026-12-06; the owner: «Hi» pressed in one tab, the same fan's
// toast still hung in the other, and «Назад» lived only in one site). A reminder about a fan stands in every tab on screen
// that can greet them; here is what happens to it across those tabs, whatever site each one is:
//
// - `withdraw`: the fan's passive toast goes from every other tab (`greet.withdraw`, the background ones too). `hi` —
//   somebody pressed «Hi» for the fan (any Hi of ours: the toast's, the dock's, «Новые»'s): the fan's next reminders keep
//   quiet for half an hour, the time a Hi takes to reach the fan; `greeted` — the fan is greeted, wrote, or is gone: no
//   more reminders of this subscription; `dismissed` — the person closed it («Позже», ×): only the toast goes, the fan's
//   next reminder still comes. Never a block: a «Hi» pressed anywhere still goes on.
// - `handover`: «Hi» pressed in a tab that cannot greet the fan (another model's tab, a tab of another site): the
//   click's `navigate` token is spent first, the tab of the fan's page comes to the front and gets the
//   click (`greet.start`) with the page's label, the tab it came from and the fan as the reminder showed them — and then
//   the other tabs' toasts go.
// - `back`: «Назад в …» of the card that click brought: the tab it came from to the front again — that document, else
//   the page's tab —, by the click's own token; nothing in it touched.
//
// Which tab greets a page's fan, which page a tab is on and what the reminder showed of the fan are each site's own
// (`GreetHostPort`, registered by the site's part of the background): this file names no site.

import { type GreetFrom, type HumanCause } from '@cg/contracts/ids';

import { GREET_REMIND_UNTIL_MS } from '../../domain/newcomers/remind';
import { NO_LOG, type Clock, type KeyValueStore, type LogSink, type TabEventSink } from '../ports';

/** storage.session: the fans whose reminders keep quiet, `[pageId:fanRef, until][]`, oldest first. */
export const GREET_QUIET_SESSION_KEY = 'greet.quiet';
/** After «Hi» for a fan its next reminders keep quiet this long: a greeting written, checked and sent fits in it. */
export const GREET_QUIET_AFTER_HI_MS = 30 * 60_000;
/** Fans kept quiet at most (a busy shift's hour of Hi). */
const QUIET_KEPT = 500;

export type GreetWithdrawReason = 'hi' | 'dismissed' | 'greeted';

/** The fan as a site's last reminder showed them: the card a handed-over «Hi» brings is the same card. */
export interface GreetShownFan {
  readonly label: string | null;
  readonly username: string | null;
  readonly avatarUrl: string | null;
  readonly since: string | null;
}

/** The tab that greets a page's fan now, and the page's hub label. */
export interface GreetPageTab {
  readonly tabSessionId: string;
  readonly pageLabel: string;
}

/** One site's part: its tabs, its pages, its reminders. Every answer is «not mine» (null) for another site's page or tab. */
export interface GreetHostPort {
  /**
   * The tab that greets the page's fan now — the one the person looks at first; null — not this site's page, no tab
   * of it open, or the page may not greet now (signed out, its «Новые» off, the site switched off).
   */
  findPageTab(pageId: number): GreetPageTab | null;
  /** The fan as this site's last reminder showed them; null — none remembered (the event page restarted). */
  shownFan(pageId: number, fanRef: string): GreetShownFan | null;
  /** The page one of this site's tabs is on, as a card's «Назад в …» names it; null — not this site's tab, or no page. */
  fromOf(tabSessionId: string): GreetFrom | null;
}

export interface GreetCoordinatorDeps {
  readonly events: TabEventSink;
  /** Every registered tab, on screen or not. */
  readonly tabs: () => readonly string[];
  /** Brings the tab to the front of its window; false — it could not. */
  readonly focus: (tabSessionId: string) => Promise<boolean>;
  /** Spends the click's one-time `navigate` token of the tab it was issued to; false — refused (spent, expired, another tab's). */
  readonly redeem: (tabSessionId: string, cause: HumanCause) => boolean;
  readonly clock: Pick<Clock, 'now'>;
  readonly session?: KeyValueStore;
  readonly log?: LogSink;
  /** 2026-12-06: every withdrawal, after the tabs heard it (the greeting backlog reads the fan's page again). */
  readonly onWithdraw?: (pageId: number, fanRef: string, reason: GreetWithdrawReason) => void;
}

export interface GreetCoordinator {
  /** Readiness step: the fans an earlier event page kept quiet. */
  restore(): Promise<void>;
  /** A site's part; the returned function takes it away (its module stopped). */
  register(port: GreetHostPort): () => void;
  /** The fan's passive toasts go from every tab but `exceptTab`, and `reason` says what comes of the fan's next reminders. */
  withdraw(request: { readonly pageId: number; readonly fanRef: string; readonly exceptTab?: string; readonly reason: GreetWithdrawReason }): void;
  /** Until when (epoch ms) the fan's reminders keep quiet; null — they do not. */
  quietUntil(pageId: number, fanRef: string): number | null;
  /** «Hi» of a reminder pressed in `tabSessionId`, handed to the tab of the fan's page; false — nothing was handed over. */
  handover(request: { readonly pageId: number; readonly fanRef: string; readonly tabSessionId: string; readonly cause: HumanCause }): Promise<boolean>;
  /** «Назад в …» pressed in `tabSessionId`: the tab `from` names, to the front; false — it is not there, or the token was refused. */
  back(request: { readonly from: GreetFrom; readonly tabSessionId: string; readonly cause: HumanCause }): Promise<boolean>;
  /** Sign-out, another person: nothing kept quiet, and a handover under way delivers nothing. */
  forget(): void;
}

const keyOf = (pageId: number, fanRef: string): string => `${String(pageId)}:${fanRef}`;

function quietOf(value: unknown): [string, number][] {
  if (!Array.isArray(value) || value.length !== 2) return [];
  const [key, until] = value as unknown[];
  return typeof key === 'string' && /^\d+:\S+$/.test(key) && typeof until === 'number' && Number.isFinite(until) ? [[key, until]] : [];
}

export function createGreetCoordinator(deps: GreetCoordinatorDeps): GreetCoordinator {
  const log = deps.log ?? NO_LOG;
  const ports = new Set<GreetHostPort>();
  /** `pageId:fanRef` → until when its reminders keep quiet, oldest first. */
  let quiet = new Map<string, number>();
  /** Grows with every `forget`: a handover begun before it delivers nothing after it. */
  let generation = 0;

  const persist = (): void => {
    void deps.session?.set(GREET_QUIET_SESSION_KEY, [...quiet]).catch(() => log.write({ level: 'warn', scope: 'bg.newcomers', msg: 'quiet greeting reminders unsaved', code: 'CG-STORAGE-WRITE' }));
  };

  /** The first site's answer that is not «not mine». */
  function first<T>(ask: (port: GreetHostPort) => T | null): T | null {
    for (const port of ports) {
      const answer = ask(port);
      if (answer !== null) return answer;
    }
    return null;
  }

  function keepQuiet(key: string, until: number): void {
    const now = deps.clock.now();
    const kept = Math.max(until, quiet.get(key) ?? 0);
    quiet.delete(key);
    quiet.set(key, kept);
    quiet = new Map([...quiet].filter(([, at]) => at > now).slice(-QUIET_KEPT));
    persist();
  }

  function withdraw({ pageId, fanRef, exceptTab, reason }: Parameters<GreetCoordinator['withdraw']>[0]): void {
    const tabs = deps.tabs().filter((tab) => tab !== exceptTab);
    for (const tab of tabs) deps.events.emit(tab, 'greet.withdraw', { pageId, fanRef });
    const now = deps.clock.now();
    if (reason === 'hi') keepQuiet(keyOf(pageId, fanRef), now + GREET_QUIET_AFTER_HI_MS);
    // The reminders end an hour after the subscription: an hour of quiet is the end of this subscription's.
    else if (reason === 'greeted') keepQuiet(keyOf(pageId, fanRef), now + GREET_REMIND_UNTIL_MS);
    log.write({ level: 'debug', scope: 'bg.newcomers', msg: 'greeting reminder withdrawn', fields: { pageId, reason, tabs: tabs.length } });
    deps.onWithdraw?.(pageId, fanRef, reason);
  }

  return {
    async restore() {
      try {
        const raw = await deps.session?.get(GREET_QUIET_SESSION_KEY);
        const now = deps.clock.now();
        if (Array.isArray(raw)) quiet = new Map([...raw.flatMap(quietOf).filter(([, until]) => until > now), ...quiet].slice(-QUIET_KEPT));
      } catch {
        log.write({ level: 'warn', scope: 'bg.newcomers', msg: 'quiet greeting reminders unreadable, starting empty', code: 'CG-STORAGE-READ' });
      }
    },
    register(port) {
      ports.add(port);
      return () => {
        ports.delete(port);
      };
    },
    withdraw,
    quietUntil(pageId, fanRef) {
      const until = quiet.get(keyOf(pageId, fanRef)) ?? null;
      return until !== null && until > deps.clock.now() ? until : null;
    },
    async handover({ pageId, fanRef, tabSessionId, cause }) {
      const mine = generation;
      // Nothing is handed over that no click of that tab stands behind: the token goes first.
      if (!deps.redeem(tabSessionId, cause)) return false;
      const target = first((port) => port.findPageTab(pageId));
      if (target === null || target.tabSessionId === tabSessionId || !(await deps.focus(target.tabSessionId))) return false;
      // Still the same person, the page still greets (signed in, its «Новые» on): asked again once its tab came forward.
      if (mine !== generation || first((port) => port.findPageTab(pageId)) === null) return false;
      const from = first((port) => port.fromOf(tabSessionId));
      const fan = first((port) => port.shownFan(pageId, fanRef));
      const pageLabel = target.pageLabel.trim().slice(0, 64);
      deps.events.emit(target.tabSessionId, 'greet.start', {
        pageId,
        fanRef,
        ...(pageLabel === '' ? {} : { pageLabel }),
        ...(from === null ? {} : { from }),
        ...(fan === null ? {} : { fan }),
      });
      // The click goes on there: the fan's toasts in every other tab go (that tab's card follows its own Hi).
      withdraw({ pageId, fanRef, exceptTab: target.tabSessionId, reason: 'hi' });
      log.write({ level: 'info', scope: 'bg.newcomers', msg: 'greeting handed over', fields: { pageId, from: from?.pageId ?? null } });
      return true;
    },
    async back({ from, tabSessionId, cause }) {
      if (!deps.redeem(tabSessionId, cause)) return false;
      // The same document first; reloaded or closed — the page's tab the person looks at.
      if (from.tabSessionId !== tabSessionId && deps.tabs().includes(from.tabSessionId) && (await deps.focus(from.tabSessionId))) return true;
      const tab = first((port) => port.findPageTab(from.pageId));
      return tab !== null && tab.tabSessionId !== tabSessionId && (await deps.focus(tab.tabSessionId));
    },
    forget() {
      generation += 1;
      quiet = new Map();
      persist();
    },
  };
}
