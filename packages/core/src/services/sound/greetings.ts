// The greeting reminder (2026-10-24): a fan of «Новые» nobody greeted three,
// ten and fifteen minutes after subscribing (2026-10-29; the third is red) is
// a toast «Ждёт приветствия · {фан}» with «Hi». It reads the rows the
// subscriber poll reads (once a minute) and the ones a tab reads for its own
// open window: no request of its own. Which rows are due, and which reminder,
// is the domain's (`dueGreetings`); here — once per reminder of a subscription
// event, kept in storage.session so an event page that unloads does not remind
// again. It sends nothing and starts nothing: «Hi» is the person's click.
//
// Where the toast stands (2026-12-05, an audit of one model's OnlyFans: the
// chatters work both of its pages in ONE ChatSpace tab and stay on the VIP
// page most of a shift, so a reminder about a fan of the free page waited for
// a tab on that page that never came, and went out an hour later unseen; a
// ChatSpace tab in the background while the person worked in Fansly took the
// reminder and it counted as shown): in every tab on screen that can greet the
// fan or hand the «Hi» over —
// - a ChatSpace tab whose route is on the page's account: the toast as it was;
// - a ChatSpace tab on another account that has the page's loaded (ChatSpace
//   holds every account of the person): the toast wears the page's hub label,
//   and its «Hi» moves that tab to the fan's chat under the page's account
//   (`sameTab`);
// - a tab of another site whose «Hi» hands it over (Fansly's): the toast wears
//   the label, and its «Hi» brings the page's ChatSpace tab forward and greets
//   there (`handover`, `greet.start`), as Fansly's reminder does between its tabs.
// A reminder counts as shown only once a tab on screen got it: with none on
// screen it is not sent anywhere, and the next answer (a minute on) tries again.
// And only while a ChatSpace tab with the page's account is open at all: without
// one no «Hi» could greet the fan, so no tab of another site is told of them.

import { type AudienceNewPage } from '@cg/contracts/hub';
import { type GreetFrom } from '@cg/contracts/ids';
import { hostAccountKeyOf, type HostAccountKey } from '@cg/contracts/settings';
import { type BackgroundToast } from '@cg/contracts/tab-messages';

import { greetToastScope } from '../../domain/newcomers/greet-scope';
import { GREET_REMINDED_MAX, GREET_REMIND_STEPS_MS, dueGreetings, greetRemindUrgent } from '../../domain/newcomers/remind';
import { NO_LOG, type IdSource, type KeyValueStore, type LogSink, type TabEventSink } from '../ports';
import { type PresenceService, type TabPresence } from '../presence';
import { type SubscriberPage } from './subscribers';

export const GREET_SESSION_KEY = 'greet.reminded';
/** A reminded event kept by a version before 2026-10-29 had its one reminder, the ten minutes' (the second now). */
const KEPT_BEFORE_STEPS = 2;
/** Fans whose last reminder is remembered as shown (in memory: a handed-over Hi follows its toast right away). */
const SHOWN_KEPT = 50;

/** The page a reminder is about: its hub label (and the model's name) say it in a tab of another page. */
export type GreetPage = Pick<SubscriberPage, 'pageId' | 'pageLabel' | 'title' | 'platform' | 'platformAccountId'>;

/** 2026-12-05: «Hi» of a reminder about a ChatSpace page's fan, pressed in a tab of another site. */
export interface GreetHandover {
  readonly page: GreetPage;
  readonly fanRef: string;
  /** The tab the click came from and its page: the card the Hi brings into ChatSpace says where the person was. */
  readonly from?: GreetFrom;
}

export interface GreetReminderDeps {
  readonly ids: Pick<IdSource, 'uuid'>;
  readonly presence: Pick<PresenceService, 'tabs' | 'seenAccounts'>;
  readonly events: TabEventSink;
  /** The page may remind (its «Новые» switch); the poll asks again while it does. */
  readonly enabled: () => boolean;
  /**
   * 2026-12-05: a tab of another site whose reminder's «Hi» hands the greeting over to ChatSpace (Fansly's): a person on
   * screen there sees the reminder too. Absent — no such tab.
   */
  readonly handsOver?: (tabSessionId: string) => boolean;
  /** 2026-12-05: brings the tab to the front of its window (a handed-over «Hi»); false — it could not. Absent — none. */
  readonly focus?: (tabSessionId: string) => Promise<boolean>;
  /**
   * 2026-12-05: the page's «Hi» may still go on now — signed in, the page there and its «Новые» on. Asked again once its
   * tab came forward: a sign-out or a switch turned off meanwhile hands nothing over. Absent — always.
   */
  readonly mayHandover?: (pageId: number) => boolean;
  readonly session?: KeyValueStore;
  readonly log?: LogSink;
}

export interface GreetReminder {
  /** Readiness step: the events an earlier event page already reminded of. */
  restore(): Promise<void>;
  readonly enabled: () => boolean;
  /** One answer of a page's «Новые», newest rows first. */
  handle(page: GreetPage, answer: AudienceNewPage): void;
  /**
   * 2026-12-05: «Hi» of a reminder about this page's fan pressed in a tab of another site (its click's token already
   * spent there): the page's ChatSpace tab comes to the front and gets the click (`greet.start`). false — no such tab.
   */
  handover(request: GreetHandover): Promise<boolean>;
  /** Sign-out, another person. */
  forget(): void;
}

/** How a tab on screen shows the reminder: its own page's; another account of its ChatSpace; another site's tab. */
type Reach = 'home' | 'account' | 'site';

/** One kept entry: `[eventId, reminders]`, or an event id alone as a version before 2026-10-29 kept it. */
function keptOf(value: unknown): [string, number][] {
  if (typeof value === 'string') return [[value, KEPT_BEFORE_STEPS]];
  if (!Array.isArray(value) || value.length !== 2) return [];
  const [id, step] = value as unknown[];
  return typeof id === 'string' && typeof step === 'number' && Number.isInteger(step) && step >= 1 && step <= GREET_REMIND_STEPS_MS.length ? [[id, step]] : [];
}

/** The tab the person looks at first, then the one with the focus, then the last that reported. */
const rank = (tab: TabPresence): number => (tab.visible ? 2 : 0) + (tab.focused ? 1 : 0);
const best = (tabs: readonly TabPresence[]): TabPresence | null => [...tabs].sort((a, b) => rank(b) - rank(a) || b.updatedAt - a.updatedAt)[0] ?? null;

export function createGreetReminder(deps: GreetReminderDeps): GreetReminder {
  const log = deps.log ?? NO_LOG;
  /** Event ids already reminded of, oldest first, and the reminders they had (1…3). */
  let reminded = new Map<string, number>();
  /** Grows with every `forget` (sign-out, another person): a handover begun before it delivers nothing after it. */
  let generation = 0;
  /** The fan as the last reminder showed them, by `pageId:fanRef`, oldest first: the card a handed-over Hi brings. */
  const shown = new Map<string, { readonly label: string | null; readonly username: string | null; readonly since: string }>();

  const persist = (): void => {
    void deps.session?.set(GREET_SESSION_KEY, [...reminded]).catch(() => log.write({ level: 'warn', scope: 'bg.newcomers', msg: 'greeting reminders unsaved', code: 'CG-STORAGE-WRITE' }));
  };

  /** The host accounts the page is bound to, as this browser saw them (by the page's platform account, AU-023). */
  function keysOf(page: Pick<GreetPage, 'platform' | 'platformAccountId'>): ReadonlySet<HostAccountKey> {
    if (page.platformAccountId === null) return new Set();
    return new Set(
      deps.presence
        .seenAccounts()
        .filter((seen) => seen.account.platform === page.platform && seen.account.platformAccountId === page.platformAccountId)
        .map((seen) => hostAccountKeyOf(seen.account.host, seen.account.hostAccountId)),
    );
  }

  /** The page's account is the tab's route («home»), or one its ChatSpace has loaded («account»); null — neither. */
  function reachOf(tab: TabPresence, keys: ReadonlySet<HostAccountKey>): 'home' | 'account' | null {
    if (tab.routeAccount !== null && keys.has(tab.routeAccount)) return 'home';
    return tab.accounts.some((key) => keys.has(key)) ? 'account' : null;
  }

  /** The open tabs whose «Hi» can greet the page's fan: on the page's account, or with it loaded in their ChatSpace. */
  function greetingTabs(keys: ReadonlySet<HostAccountKey>): { readonly tab: TabPresence; readonly reach: 'home' | 'account' }[] {
    return deps.presence.tabs().flatMap((tab) => {
      const reach = reachOf(tab, keys);
      return reach === null ? [] : [{ tab, reach }];
    });
  }

  /** Every tab on screen that can show the page's reminder now, and how; never a tab out of sight. */
  function targetsOf(page: GreetPage): { readonly tabSessionId: string; readonly reach: Reach }[] {
    const keys = keysOf(page);
    if (keys.size === 0) return [];
    // The accounts seen are remembered across restarts: only a tab open now can greet. Without one, another site's
    // «Hi» would have nowhere to go — the reminder waits (not spent) for a ChatSpace tab of the page.
    if (greetingTabs(keys).length === 0) return [];
    const out: { readonly tabSessionId: string; readonly reach: Reach }[] = [];
    for (const tab of deps.presence.tabs()) {
      if (!tab.visible) continue;
      const reach = reachOf(tab, keys) ?? (deps.handsOver?.(tab.tabSessionId) === true ? 'site' : null);
      if (reach !== null) out.push({ tabSessionId: tab.tabSessionId, reach });
    }
    return out;
  }

  return {
    async restore() {
      try {
        const raw = await deps.session?.get(GREET_SESSION_KEY);
        if (Array.isArray(raw)) reminded = new Map(raw.flatMap(keptOf).slice(-GREET_REMINDED_MAX));
      } catch {
        log.write({ level: 'warn', scope: 'bg.newcomers', msg: 'greeting reminders unreadable, starting empty', code: 'CG-STORAGE-READ' });
      }
    },
    enabled: deps.enabled,
    handle(page, answer) {
      if (!deps.enabled()) return;
      const due = dueGreetings(answer.items, answer.serverNow).filter(({ item, step }) => step > (reminded.get(item.eventRef) ?? 0));
      if (due.length === 0) return;
      // Nobody on screen to see it: not shown, so not spent — the next answer tries again.
      const targets = targetsOf(page);
      if (targets.length === 0) return;
      const pageLabel = page.pageLabel.trim().slice(0, 64);
      const pageName = (page.title?.trim() || pageLabel).slice(0, 256);
      const named = { ...(pageName === '' ? {} : { page: pageName }), ...(pageLabel === '' ? {} : { pageLabel }) };
      for (const { item, step } of due) {
        const handle = item.username?.trim().replace(/^@/, '') || null;
        const name = item.displayName?.trim() || handle;
        const fanLabel = name === null ? null : name.slice(0, 256);
        const username = handle === null ? null : handle.slice(0, 64);
        const greet = { pageId: page.pageId, fanRef: item.fanRef, username, since: item.subscribedAt, ...(greetRemindUrgent(step) ? { urgent: true as const } : {}) };
        const key = `${page.pageId}:${item.fanRef}`;
        shown.delete(key);
        shown.set(key, { label: fanLabel, username, since: item.subscribedAt });
        for (const old of shown.keys()) {
          if (shown.size <= SHOWN_KEPT) break;
          shown.delete(old);
        }
        for (const { tabSessionId, reach } of targets) {
          // Another page's fan wears the page's label; on another account of the same ChatSpace its Hi moves that tab there.
          const toast: BackgroundToast = {
            toastId: deps.ids.uuid(),
            kind: 'info',
            // The next reminder of the page's fan takes the place of the one still on screen (never another page's).
            scope: greetToastScope(page.pageId, item.fanRef),
            fanLabel,
            greet: reach === 'home' ? greet : { ...greet, ...named, ...(reach === 'account' ? { sameTab: true as const } : {}) },
          };
          deps.events.emit(tabSessionId, 'toast', { toast });
        }
      }
      for (const { item, step } of due) {
        reminded.delete(item.eventRef);
        reminded.set(item.eventRef, step);
      }
      reminded = new Map([...reminded].slice(-GREET_REMINDED_MAX));
      persist();
      log.write({ level: 'debug', scope: 'bg.newcomers', msg: 'greeting reminded', fields: { pageId: page.pageId, fans: due.length, tabs: targets.length, away: targets.filter((target) => target.reach !== 'home').length } });
    },
    async handover({ page, fanRef, from }) {
      const mine = generation;
      // Still the same person, the page still there with its «Новые» on: asked before and again after the tab came forward.
      const holds = (): boolean => mine === generation && deps.enabled() && (deps.mayHandover?.(page.pageId) ?? true);
      if (deps.focus === undefined || !holds()) return false;
      const keys = keysOf(page);
      if (keys.size === 0) return false;
      // The tab on the page's account first, else one whose ChatSpace has it loaded (its Hi moves the route there).
      const tabs = greetingTabs(keys);
      const tab = best(tabs.filter((entry) => entry.reach === 'home').map((entry) => entry.tab)) ?? best(tabs.map((entry) => entry.tab));
      if (tab === null || !(await deps.focus(tab.tabSessionId)) || !holds()) return false;
      // Absent after the event page restarted: the card then reads the fan from the chat it opens.
      const fan = shown.get(`${page.pageId}:${fanRef}`);
      const pageLabel = page.pageLabel.trim().slice(0, 64);
      deps.events.emit(tab.tabSessionId, 'greet.start', {
        pageId: page.pageId,
        fanRef,
        ...(pageLabel === '' ? {} : { pageLabel }),
        ...(from === undefined ? {} : { from }),
        ...(fan === undefined ? {} : { fan: { label: fan.label, username: fan.username, avatarUrl: null, since: fan.since } }),
      });
      log.write({ level: 'info', scope: 'bg.newcomers', msg: 'greeting handed over to the ChatSpace tab', fields: { pageId: page.pageId, from: from?.pageId ?? null } });
      return true;
    },
    forget() {
      generation += 1;
      reminded = new Map();
      shown.clear();
      persist();
    },
  };
}
