// The extension's beat (Chat Memory week 1; hub `clientActivity`, capability `chatter-activity-v1`): the hub computes
// the person's actual shift from it — in at the first active minute, a pause after 10 idle minutes, out when the
// extension closes.
//
// - Once a minute (the background's alarm) while the person is signed in and at least one registered tab is bound to
//   a page: one report with every bound page and how long ago the person was last active on it — the most recent
//   input over that page's tabs (a key, a click, a scroll; never what). The first bound tab beats at once, so a shift
//   starts when the person opens the site, not a minute later.
// - When the last bound tab goes, and on sign-out before the token is revoked: one beat with `closed` and no pages —
//   the hub ends the shift there and drops «в разговоре» of this person. Best effort: a browser that dies says
//   nothing, and the hub reads the end of the work from its last beat.
// - A report of what is, never owed: nothing is journaled or repeated; a lost beat is just lost.
// - Its answer carries how many matters wait for the person (hub #1232): the toolbar icon's number (waiting.ts).

import { ACTIVITY_INSTANCE_PATTERN, ACTIVITY_LIMITS, isHubCallError, isHubCheckError, type ActivityBeatRequest, type ActivityBeatResult, type HubFacade } from '@cg/contracts/hub';

import { NO_LOG, type Clock, type LogSink } from './ports';

/** One registered tab as the beat reads it: the page its account is bound to (null — none) and its last input. */
export interface BeatTab {
  readonly pageLabel: string | null;
  readonly lastInputAt: number | null;
}

/** A registered tab as presence knows it: which account its route is on (null — none) and its last input. */
export interface BeatTabSeen {
  readonly tabSessionId: string;
  readonly routeAccount: string | null;
  readonly lastInputAt: number | null;
}

/**
 * The beat's tabs. On an account's route: that account's page (null — not bound) and the tab's input. Off every
 * route (ChatSpace's overview «/», on the way from one account to another): the page it was last on and the input it
 * had there — the shift neither closes nor splits for that moment, and the overview adds no page it merely lists,
 * nor input made off them. A tab that opened on the overview has no page yet. `last` holds each open tab's last
 * page between beats; closed tabs leave it.
 */
export function beatTabsOf(
  tabs: readonly BeatTabSeen[],
  pageOfAccount: (account: string | null) => string | null,
  last: Map<string, BeatTab>,
): BeatTab[] {
  const out: BeatTab[] = [];
  for (const tab of tabs) {
    if (tab.routeAccount === null) {
      out.push(last.get(tab.tabSessionId) ?? { pageLabel: null, lastInputAt: tab.lastInputAt });
      continue;
    }
    const beat: BeatTab = { pageLabel: pageOfAccount(tab.routeAccount), lastInputAt: tab.lastInputAt };
    if (beat.pageLabel === null) last.delete(tab.tabSessionId);
    else last.set(tab.tabSessionId, beat);
    out.push(beat);
  }
  const open = new Set(tabs.map((tab) => tab.tabSessionId));
  for (const id of [...last.keys()]) if (!open.has(id)) last.delete(id);
  return out;
}

/** Each bound page once; only input after this sign-in and inside the idle window can mark an active minute. Pure. */
export function beatPagesOf(tabs: readonly BeatTab[], now: number, signedInAt: number | null): ActivityBeatRequest['pages'] {
  const latest = new Map<string, number | null>();
  for (const tab of tabs) {
    if (tab.pageLabel === null) continue;
    const known = latest.get(tab.pageLabel) ?? null;
    const at = tab.lastInputAt;
    // Never move an input to fit the wire: the hub reconstructs its minute as serverNow - idleMs. A clamp at
    // either end would invent input; an old tab's timestamp is not proof that this sign-in did anything.
    const valid = signedInAt !== null && Number.isFinite(signedInAt) && at !== null && Number.isFinite(at)
      && at > signedInAt && at <= now && Math.round(now - at) < ACTIVITY_LIMITS.maxIdleMs;
    latest.set(tab.pageLabel, valid ? Math.max(known ?? at, at) : known);
  }
  return [...latest.entries()].slice(0, ACTIVITY_LIMITS.maxPages).map(([pageLabel, at]) => ({
    pageLabel,
    idleMs: at === null ? null : Math.round(now - at),
  }));
}

export interface ActivityBeatDeps {
  readonly clock: Pick<Clock, 'now'>;
  readonly hub: () => Pick<HubFacade, 'activityBeat'> | null;
  /** Signed in and the hub lists `chatter-activity-v1`. */
  readonly enabled: () => boolean;
  /** The current sign-in's local timestamp, restored with its token; null means no trustworthy input boundary. */
  readonly signedInAt: () => number | null;
  /** The install's own id; one that does not fit the hub's pattern beats nothing. */
  readonly instanceId: () => string;
  readonly tabs: () => readonly BeatTab[];
  /** The hub's answer to a beat that went: its `matters` is the toolbar icon's number (waiting.ts). */
  readonly answered?: (result: ActivityBeatResult) => void;
  readonly log?: LogSink;
}

/** Why a beat did not arrive, as one code: the facade's own reading, else the answer's status or the transport's kind. */
function failureCodeOf(error: unknown): string {
  if (isHubCheckError(error)) return error.code;
  if (!isHubCallError(error)) return 'CG-UNKNOWN';
  const { failure, resolution } = error;
  return resolution?.code ?? (failure.kind === 'http' ? `http-${failure.status}` : failure.kind === 'transport' ? failure.failure : 'CG-HUB-UNKNOWN');
}

export class ActivityBeat {
  /** A beat with pages went since the last `closed`: the install is open at the hub. */
  private open = false;
  private readonly log: LogSink;

  constructor(private readonly deps: ActivityBeatDeps) {
    this.log = deps.log ?? NO_LOG;
  }

  /** The alarm's beat: the bound pages now; none left after an open beat — `closed`. */
  async beat(): Promise<void> {
    if (!this.deps.enabled()) return;
    const pages = beatPagesOf(this.deps.tabs(), this.deps.clock.now(), this.deps.signedInAt());
    if (pages.length === 0) return this.close();
    this.open = true;
    await this.send({ pages });
  }

  /** The tabs changed: the first bound tab beats at once, the last one going closes. */
  async tabsChanged(): Promise<void> {
    const bound = this.deps.tabs().some((tab) => tab.pageLabel !== null);
    if (bound && !this.open) return this.beat();
    if (!bound && this.open) return this.close();
  }

  /** The old sign-in's open state is not the new person's; their first bound tab must open its own beat. */
  sessionChanged(): void {
    this.open = false;
  }

  /** The last bound tab went, or the person signs out (before the token is revoked): one beat with `closed`. */
  async close(): Promise<void> {
    if (!this.open) return;
    this.open = false;
    await this.send({ pages: [], closed: true });
  }

  private async send(body: Omit<ActivityBeatRequest, 'instanceId'>): Promise<void> {
    const hub = this.deps.hub();
    const instanceId = this.deps.instanceId();
    if (hub === null || !this.deps.enabled() || !ACTIVITY_INSTANCE_PATTERN.test(instanceId)) return;
    try {
      const result = await hub.activityBeat({ instanceId, ...body });
      this.deps.answered?.(result);
    } catch (error) {
      // Lost: the next minute beats again; after a lost `closed` the hub hears nothing more and reads the end itself.
      // The code is a field, not the record's own: the failed call has written (and counted) its error already.
      this.log.write({ level: 'info', scope: 'bg.activity', msg: 'beat lost', fields: { pages: body.pages.length, closed: body.closed === true, failureCode: failureCodeOf(error) } });
    }
  }
}
