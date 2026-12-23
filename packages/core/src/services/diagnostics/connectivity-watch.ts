// The watch over the connection and the previews (wave E2): the tracker's state between two lives of the event page,
// the light probes while an outage lasts, the reports of what ended and the queue they wait in. Only while the person
// gave both consents: without them nothing is followed, nothing is kept and nothing is asked.
//
// One alarm drives it, armed only while an episode is open (a minute) or a report waits for the hub (the outbox's own
// pause). Everything of the browser and of the network comes through the ports; no port may throw into a caller: a call
// of the hub is never slower or different because it is watched.
//
// What is followed is one person's (`ownerKeyOf`), and so is every report begun of it: a sign-out, another sign-in or a
// change of the consent starts another generation, and whatever an older one still waits for (the browser's answer, a
// round of the probes) is let go when it comes.

import { type ConnectivityBrowser, type ConnectivityFacts, type ConnectivityPreviews, type ConnectivityProbeResult, type ConnectivityReport } from '@cg/contracts/hub';

import { type KeyValuePort } from '../ports';
import { NO_LOG, type ServiceLog } from '../storage/ports';
import { checkReport, outageReport, previewsReport, type ReportClient } from './connectivity-report';
import { type OutageOutbox } from './outage-outbox';
import { OUTAGE_RULES, OutageTracker, isBlink, type CallSeen, type PreviewsSeen, type TrackerEvent } from './outage-tracker';

/** Told before the stored state was read: replayed after it, at most this many. */
const EARLY_MAX = 50;

export interface ConnectivityWatchDeps {
  readonly now: () => number;
  readonly uuid: () => string;
  /** storage.session: the tracker's state. */
  readonly store: KeyValuePort;
  /** Says also whose the reports would be now: nobody's without both consents and a sign-in. */
  readonly outbox: OutageOutbox;
  readonly probe: () => Promise<readonly ConnectivityProbeResult[]>;
  readonly browser: () => Promise<ConnectivityBrowser>;
  readonly client: () => Pick<ReportClient, 'extensionVersion' | 'os'>;
  readonly online: () => boolean;
  /** One working request of ours (the bootstrap), once the hub's health answers: the other half of an episode's end. */
  readonly nudge: () => Promise<void>;
  /** The alarm: in this many ms; null — none. */
  readonly arm: (delayMs: number | null) => void;
  readonly log?: ServiceLog;
}

/** Whose something was begun, and when: fixed before the first wait. */
interface Ticket {
  readonly owner: string;
  readonly generation: number;
}

export class ConnectivityWatch {
  private tracker: OutageTracker;
  /** Whom the tracker follows; null — nobody. */
  private owner: string | null = null;
  private generation = 0;
  private early: (() => void)[] | null = [];
  private probing: Promise<void> | null = null;
  private saving: Promise<void> = Promise.resolve();
  private saveQueued = false;
  /** The state on the disk: a call that changed nothing writes nothing. */
  private saved: unknown = null;
  /** Reports, sends and rounds on their way. */
  private readonly pending = new Set<Promise<void>>();
  private readonly log: ServiceLog;

  constructor(private readonly deps: ConnectivityWatchDeps) {
    this.tracker = new OutageTracker(deps.uuid);
    this.log = deps.log ?? NO_LOG;
  }

  /** Readiness step, after the hub and the consents: the state of the last life, then what was told meanwhile. Never rejects. */
  async start(): Promise<void> {
    const [stored] = await Promise.all([this.deps.store.load().catch(() => null), this.deps.outbox.start()]);
    const early = this.early ?? [];
    this.early = null;
    const owner = this.follow();
    if (owner === null) {
      if (stored !== null && stored !== undefined) this.save();
      this.arm();
      return;
    }
    // Another person's state is no state of this one.
    if ((stored as { owner?: unknown } | null | undefined)?.owner === owner) this.tracker = new OutageTracker(this.deps.uuid, stored);
    for (const told of early) told();
    this.after(this.tracker.tick(this.deps.now()));
    this.arm();
  }

  /** A call of the hub ended (or a deadline of an operation cut it). */
  call(call: CallSeen): void {
    const seen = call.ok ? call : { ...call, offline: !this.deps.online() };
    this.told(() => {
      this.after(this.tracker.call(seen));
      // What waits goes with the first answer after its pause and not before it: that another route of the hub answers
      // says nothing of the one that takes the reports.
      if (seen.ok && this.tracker.outage === null) this.sendDue();
    });
  }

  previews(seen: PreviewsSeen): void {
    this.told(() => this.after(this.tracker.previews(seen)));
  }

  /** The alarm: a look at the open episode, a round of the probes, and the queue. */
  async alarm(): Promise<void> {
    if (this.follow() === null) {
      this.arm();
      return;
    }
    this.after(this.tracker.seen(this.deps.now()));
    await this.probeRound();
    await this.deps.outbox.flush();
    this.arm();
  }

  /** A consent was given or taken back: without both the watch stops, and the named reports leave the disk. */
  async consentChanged(): Promise<void> {
    await this.startOver();
  }

  /** Another sign-in, or nobody: what was followed and what waits was the previous one's. */
  async sessionChanged(): Promise<void> {
    // Told before the start: those calls were the previous one's too, and the start reads the rest itself.
    if (this.early !== null) this.early = [];
    else await this.startOver();
  }

  private async startOver(): Promise<void> {
    this.renew();
    this.save();
    await (this.owner === null ? this.deps.outbox.clear() : this.deps.outbox.settle());
    this.arm();
  }

  /** «Проверить связь»: asked by the person, so it needs no consent; the answer stays in their browser until they send it. */
  async check(): Promise<ConnectivityFacts> {
    const at = this.deps.now();
    const [probes, browser] = await Promise.all([this.deps.probe(), this.deps.browser()]);
    return { at, online: this.deps.online(), probes: [...probes], browser };
  }

  /** «Отправить»: the check the person is looking at, under their named consent. `queued` — the hub did not take it now. */
  async sendCheck(facts: ConnectivityFacts, previews: ConnectivityPreviews | null): Promise<'sent' | 'queued' | 'refused'> {
    const owner = this.follow();
    if (owner === null) return 'refused';
    const { outbox } = this.deps;
    const item = await outbox.add(checkReport(facts, previews, { ...this.deps.client(), browser: facts.browser }, this.deps.uuid()), owner);
    if (item === null) return 'refused';
    outbox.release();
    await outbox.flush();
    this.arm();
    const fate = outbox.fateOf(item);
    return fate === 'dropped' ? 'refused' : fate;
  }

  /** Resolves when what was started so far (reports, saves) is done (tests, suspend). */
  async idle(): Promise<void> {
    while (this.pending.size > 0 || this.probing !== null) await Promise.all([...this.pending, this.probing]);
    await this.saving;
  }

  private told(note: () => void): void {
    if (this.early !== null) {
      if (this.early.length < EARLY_MAX) this.early.push(note);
      return;
    }
    if (this.follow() !== null) note();
  }

  /** The person followed from now on; another one, or nobody, starts with nothing of the last. */
  private follow(): string | null {
    if (this.deps.outbox.ownerKey !== this.owner) this.renew();
    return this.owner;
  }

  private renew(): void {
    this.generation += 1;
    this.owner = this.deps.outbox.ownerKey;
    this.probing = null;
    this.tracker.reset();
  }

  private begin(): Ticket | null {
    const owner = this.follow();
    return owner === null ? null : { owner, generation: this.generation };
  }

  private isCurrent(ticket: Ticket): boolean {
    return ticket.generation === this.generation && ticket.owner === this.deps.outbox.ownerKey;
  }

  private after(events: readonly TrackerEvent[]): void {
    for (const event of events) {
      if (event.kind === 'opened') {
        this.log({ level: 'warn', scope: 'bg.hub', msg: 'connection outage began', fields: { failures: event.episode.failures.before_headers } });
        this.run(this.probeRound());
      } else if (event.kind === 'ended') {
        const { episode } = event;
        const { failures } = episode;
        this.log({ level: 'info', scope: 'bg.hub', msg: 'connection outage ended', fields: { how: episode.how, ms: episode.endedAt - episode.startedAt, failures: failures.before_headers + failures.after_headers + failures.body_read, reported: !isBlink(episode) } });
        // The one moment that ends a pause early: what waited for the network goes now, once.
        this.deps.outbox.release();
        if (isBlink(episode)) this.sendDue();
        else this.run(this.report((client) => outageReport(episode, client)));
      } else {
        const { episode } = event;
        this.log({ level: 'warn', scope: 'bg.tabs', msg: 'previews break off', fields: { ok: episode.ok, cut: episode.cut } });
        this.run(this.report((client) => previewsReport(episode, client)));
      }
    }
    this.save();
    if (events.length > 0) this.arm();
  }

  private async report(build: (client: ReportClient) => ConnectivityReport): Promise<void> {
    const ticket = this.begin();
    if (ticket === null) return;
    const browser = await this.deps.browser();
    // Another person signed in, or the consent was taken back (and perhaps given anew) while the browser answered.
    if (!this.isCurrent(ticket)) return;
    if ((await this.deps.outbox.add(build({ ...this.deps.client(), browser }), ticket.owner)) === null) {
      this.log({ level: 'warn', scope: 'bg.hub', msg: 'connection report not kept' });
      return;
    }
    await this.deps.outbox.flush();
    this.arm();
  }

  /** Sends what waits, when its time has come. */
  private sendDue(): void {
    const { dueAt } = this.deps.outbox;
    if (dueAt !== null && dueAt <= this.deps.now()) this.run(this.deps.outbox.flush().then(() => this.arm()));
  }

  /** One round while an episode is open, at most once a minute. */
  private probeRound(): Promise<void> {
    if (this.probing !== null) return this.probing;
    const now = this.deps.now();
    const ticket = this.begin();
    if (ticket === null || !this.tracker.probeDue(now)) return Promise.resolve();
    this.tracker.probing(now);
    const round = (async () => {
      const results = await this.deps.probe();
      if (!this.isCurrent(ticket)) return;
      this.after(this.tracker.probed(results, this.deps.now()));
      if (typeof this.tracker.outage?.healthAt === 'number') await this.deps.nudge();
    })()
      .catch(() => undefined)
      .finally(() => {
        if (this.probing === round) this.probing = null;
      });
    this.probing = round;
    return round;
  }

  private arm(): void {
    if (this.tracker.outage !== null) {
      this.deps.arm(OUTAGE_RULES.probeEveryMs);
      return;
    }
    const due = this.deps.outbox.ownerKey === null ? null : this.deps.outbox.dueAt;
    this.deps.arm(due === null ? null : Math.max(OUTAGE_RULES.probeEveryMs, due - this.deps.now()));
  }

  private run(task: Promise<unknown>): void {
    const quiet: Promise<void> = task
      .then(
        () => undefined,
        () => undefined,
      )
      .finally(() => this.pending.delete(quiet));
    this.pending.add(quiet);
  }

  /** One save per turn of the event loop, in order; a failed one costs the state on the next unload. */
  private save(): void {
    if (this.saveQueued || this.tracker.snapshot() === this.saved) return;
    this.saveQueued = true;
    this.saving = this.saving.then(async () => {
      this.saveQueued = false;
      const state = this.tracker.snapshot();
      this.saved = state;
      await this.deps.store.save({ ...state, owner: this.owner }).catch(() => {
        this.saved = null;
      });
    });
  }
}
