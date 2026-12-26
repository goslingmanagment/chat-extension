// The OnlyFans feed's light reads of ChatSpace (2026-10-31, the owner: «к ChatSpace я разрешаю запросы без проблем,
// если они будут работать нормально»; hub #955). What ChatSpace's socket does not carry — the page's new subscribers
// and its sales ledger (subscription money, renewals, chargebacks) — is read the way ChatSpace's own client reads it,
// at its own pace: the first page of each list every ten minutes, and back page by page to the newest item the hub
// already holds, never further than the hub says (`maxPages`).
//
// hub 0454 (stage 2): a grant may be the ledger's deep pass (`deep`): the ledger is read from its newest row back to the
// first page that reaches a sale older than `ledgerStopBeforeAt` (or its end, or `ledgerMaxPages`), at the same pace, the
// subscribers no further than an ordinary poll; the report says the oldest sale time read and the ledger pages read, so
// the hub knows how deep a chargeback on an old sale is covered.
//
// ONE poller an OnlyMonster account for the whole team: the hub lends the page's poll to the agency's always-on
// ChatSpace tab alone (hub #1640; every other tab's question is refused), and a tab reads only while it holds it. That
// tab asks the hub at every tick, and the pace is the hub's: a poll is lent every ten minutes, or at once when a report
// just handed in waits for the page's statement. The always-on tab cannot hear of a hand-in in another browser, so it
// has to ask: a question costs the hub one row and ChatSpace nothing.
// Nothing is retried: a page ChatSpace refused or did not answer ends the poll, and this tab asks again only 10, then
// 20, 40 and at most 60 minutes later. Reads only: no chat is opened, nothing is marked read or written. What a read
// brings reaches the hub through the OnlyFans feed (MAIN feed.ts), which dedups it with every other sighting.

import { ONLYFANS_POLL_DEEP_PAGES_MAX, ONLYFANS_POLL_EVERY_MS, ONLYFANS_POLL_LISTS, ONLYFANS_POLL_MAX_PAGES, type OnlyfansPollPass, type OnlyfansPollResult } from '@cg/contracts/hub';
import type { FeedPollPort } from '@cg/contracts/host';
import type { HostAccount } from '@cg/contracts/ids';

/** How often this tab looks whether an account's poll is due. */
export const FEED_POLL_TICK_MS = 60_000;
/** Between two pages of one poll: ChatSpace's own client never asks faster. */
export const FEED_POLL_PAGE_GAP_MS = 2_000;
/** The first wait after a failed page; it doubles up to FEED_POLL_BACKOFF_MAX_MS. */
export const FEED_POLL_BACKOFF_MS = 10 * 60_000;
export const FEED_POLL_BACKOFF_MAX_MS = 60 * 60_000;
/** The tabs of the team ask the hub a little apart. */
const LEND_SPREAD_MS = 30_000;
/** The tab the hub answered asks again at its next tick (less than one, so that no tick is missed). */
const ASK_AGAIN_MS = FEED_POLL_TICK_MS / 2;

export interface ChatSpaceFeedPollDeps {
  /** ChatSpace's own lists (HostPort.feedPoll); null — the port has none. */
  readonly port: FeedPollPort | null;
  /** ChatSpace's OnlyFans accounts as the port has them: the creator's OnlyFans id names its page. */
  readonly accounts: () => readonly HostAccount[];
  /**
   * The page's poll asked of the hub (`feed.poll`); null — refused (the page's switch is off), or no answer. With
   * `passed` (hub #961), the report of the pass just made instead of an ask: the hub vouches for «Новые» by it.
   */
  readonly lend: (hostAccountId: string, creatorId: string, passed?: OnlyfansPollPass) => Promise<OnlyfansPollResult | null>;
  readonly clock: { now(): number };
  readonly random: () => number;
  readonly setTimer: (ms: number, fn: () => void) => unknown;
  readonly clearTimer: (handle: unknown) => void;
  /**
   * 2026-11-15 (hub package R): the board «Отчёт» asks these accounts' statements read again now. Each is asked of the
   * hub at once instead of at its time (a poll running goes on); whether it is this tab's to read stays the hub's word.
   */
  readonly onSoon?: (listener: (hostAccountIds: readonly string[]) => void) => () => void;
}

interface AccountPoll {
  nextAt: number;
  backoffMs: number;
  running: boolean;
}

/**
 * The poll of one account, once lent: each list back to the hub's cursor. Each list `true` when read back to it, or
 * to its end, or as far as the hub's pages go; a page ChatSpace refused ends the poll (that list and those after it
 * `false`). Null — the page does not have the account: nothing was read, nothing to report.
 *
 * A deep grant (hub 0454, `lent.deep`): the ledger goes on past `maxPages` up to `deep.ledgerMaxPages`, and stops once a
 * page reaches a sale older than `deep.ledgerStopBeforeAt`; the subscribers stay within ONLYFANS_POLL_MAX_PAGES. The
 * report then carries `deep`: the oldest sale time any ledger page held, whatever its status, and the pages read.
 * Without `deep` the poll is as it always was, and the report has no `deep` (the hub's `passed` is strict).
 */
export async function pollAccount(deps: Pick<ChatSpaceFeedPollDeps, 'setTimer'> & { readonly port: FeedPollPort }, hostAccountId: string, lent: OnlyfansPollResult): Promise<OnlyfansPollPass | null> {
  const wait = (ms: number): Promise<void> => new Promise((resolve) => void deps.setTimer(ms, resolve));
  const deep = deepOf(lent);
  const passed: { subscribers: boolean; ledger: boolean } = { subscribers: false, ledger: false };
  const depth = { oldestAt: null as string | null, pages: 0 };
  const report = (): OnlyfansPollPass => (deep === null ? { ...passed } : { ...passed, deep: { ledgerOldestAt: depth.oldestAt, ledgerPages: depth.pages } });
  let first = true;
  for (const list of ONLYFANS_POLL_LISTS) {
    const known = lent.cursors[list];
    const pages = deep === null ? Math.max(1, lent.maxPages) : list === 'ledger' ? deep.maxPages : Math.max(1, Math.min(lent.maxPages, ONLYFANS_POLL_MAX_PAGES));
    let cursor: string | null = null;
    for (let page = 0; page < pages; page += 1) {
      if (!first) await wait(FEED_POLL_PAGE_GAP_MS);
      first = false;
      const read = await deps.port.read(hostAccountId, list, cursor);
      if (!read.ok) return read.reason === 'account' ? null : report();
      if (list === 'ledger') {
        depth.pages += 1;
        if (read.oldestAt !== null && (depth.oldestAt === null || Date.parse(read.oldestAt) < Date.parse(depth.oldestAt))) depth.oldestAt = read.oldestAt;
      }
      // Back to what the hub holds: no further.
      if (known !== null && read.refs.includes(known)) break;
      // The deep pass reached a sale older than the hub asks for.
      if (deep !== null && list === 'ledger' && read.oldestAt !== null && Date.parse(read.oldestAt) < deep.stopBefore) break;
      if (!read.hasMore || read.next === null) break;
      cursor = read.next;
    }
    passed[list] = true;
  }
  return report();
}

/** A grant's deep pass, as this tab reads it; null — an ordinary poll, or a `deep` it cannot read (then it is one). Pure. */
function deepOf(lent: OnlyfansPollResult): { readonly stopBefore: number; readonly maxPages: number } | null {
  if (lent.deep === undefined) return null;
  const stopBefore = Date.parse(lent.deep.ledgerStopBeforeAt);
  const maxPages = Math.floor(lent.deep.ledgerMaxPages);
  if (!Number.isFinite(stopBefore) || !Number.isFinite(maxPages) || maxPages < 1) return null;
  return { stopBefore, maxPages: Math.min(maxPages, ONLYFANS_POLL_DEEP_PAGES_MAX) };
}

export function startChatSpaceFeedPoll(deps: ChatSpaceFeedPollDeps): () => void {
  const { port, clock } = deps;
  const polls = new Map<string, AccountPoll>();
  let stopped = false;
  let timer: unknown = null;

  async function maybePoll(account: HostAccount): Promise<void> {
    if (port === null || account.platform !== 'onlyfans' || account.platformAccountId === null) return;
    const state = polls.get(account.hostAccountId) ?? { nextAt: 0, backoffMs: 0, running: false };
    polls.set(account.hostAccountId, state);
    if (state.running || clock.now() < state.nextAt) return;
    state.running = true;
    // Whatever comes of it, not before the team's pace.
    state.nextAt = clock.now() + ONLYFANS_POLL_EVERY_MS + Math.floor(deps.random() * LEND_SPREAD_MS);
    try {
      const lent = await deps.lend(account.hostAccountId, account.platformAccountId);
      if (lent === null || stopped) return;
      state.nextAt = clock.now() + ASK_AGAIN_MS;
      if (!lent.granted) return;
      const passed = await pollAccount({ port, setTimer: deps.setTimer }, account.hostAccountId, lent);
      if (passed === null) return;
      // The hub vouches for «Новые» by it (hub #961): one report, never repeated.
      await deps.lend(account.hostAccountId, account.platformAccountId, passed);
      if (passed.subscribers && passed.ledger) {
        state.backoffMs = 0;
        return;
      }
      // ChatSpace refused or did not answer: this tab backs off; another tab may hold the next poll.
      state.backoffMs = state.backoffMs === 0 ? FEED_POLL_BACKOFF_MS : Math.min(state.backoffMs * 2, FEED_POLL_BACKOFF_MAX_MS);
      state.nextAt = clock.now() + state.backoffMs;
    } finally {
      state.running = false;
    }
  }

  const tick = (): void => {
    if (stopped) return;
    for (const account of deps.accounts()) void maybePoll(account).catch(() => undefined);
    timer = deps.setTimer(FEED_POLL_TICK_MS, tick);
  };
  timer = deps.setTimer(FEED_POLL_PAGE_GAP_MS, tick);
  const offSoon = deps.onSoon?.((hostAccountIds) => {
    for (const account of deps.accounts()) {
      if (!hostAccountIds.includes(account.hostAccountId)) continue;
      const state = polls.get(account.hostAccountId);
      if (state !== undefined && !state.running) state.nextAt = 0;
      void maybePoll(account).catch(() => undefined);
    }
  });

  return () => {
    stopped = true;
    offSoon?.();
    if (timer !== null) deps.clearTimer(timer);
  };
}
