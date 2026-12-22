// The watch over the connection and the previews (wave E2): the tracker's state between two lives of the event page,
// the light probes while an outage lasts, the reports of what ended and the queue they wait in. Only while the person
// gave both consents: without them nothing is followed, nothing is kept and nothing is asked.
//
// One alarm drives it, armed only while an episode is open (a minute) or a report waits for the hub (the outbox's own
// pause). Everything of the browser and of the network comes through the ports; no port may throw into a caller: a call
// of the hub is never slower or different because it is watched.

import { type ConnectivityBrowser, type ConnectivityFacts, type ConnectivityPreviews, type ConnectivityProbeResult, type ConnectivityReport } from '@cg/contracts/hub';

import { type KeyValuePort } from '../ports';
import { NO_LOG, type ServiceLog } from '../storage/ports';
import { checkReport, outageReport, previewsReport, type ReportClient } from './connectivity-report';
import { type OutageOutbox } from './outage-outbox';
import { OUTAGE_RULES, OutageTracker, type CallSeen, type PreviewsSeen, type TrackerEvent } from './outage-tracker';

/** Told before the stored state was read: replayed after it, at most this many. */
const EARLY_MAX = 50;

export interface ConnectivityWatchDeps {
  readonly now: () => number;
  readonly uuid: () => string;
  /** storage.session: the tracker's state. */
  readonly store: KeyValuePort;
  readonly outbox: OutageOutbox;
  /** Both consents and a sign-in to send under. */
  readonly enabled: () => boolean;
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

export class ConnectivityWatch {
  private tracker: OutageTracker;
  private early: (() => void)[] | null = [];
  private probing: Promise<void> | null = null;
  private saving: Promise<void> = Promise.resolve();
  private saveQueued = false;
  /** The state on the disk: a call that changed nothing writes nothing. */
  private saved: unknown = null;
  private work: Promise<unknown> = Promise.resolve();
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
    if (!this.deps.enabled()) {
      if (stored !== null && stored !== undefined) this.save();
      this.arm();
      return;
    }
    this.tracker = new OutageTracker(this.deps.uuid, stored);
    for (const told of early) told();
    this.after(this.tracker.tick(this.deps.now()));
    this.arm();
  }

  /** A call of the hub ended (or a deadline of an operation cut it). */
  call(call: CallSeen): void {
    this.told(() => {
      this.after(this.tracker.call(call));
      // The hub answers: what waited for it goes now, whatever pause it had.
      if (call.ok && this.deps.outbox.size > 0 && this.tracker.outage === null) this.flush(true);
    });
  }

  previews(seen: PreviewsSeen): void {
    this.told(() => this.after(this.tracker.previews(seen)));
  }

  /** The alarm: a look at the open episode, a round of the probes, and the queue. */
  async alarm(): Promise<void> {
    if (!this.deps.enabled()) {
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
    if (!this.deps.enabled()) await this.forget();
    this.arm();
  }

  /** Another sign-in, or nobody: what was followed and what waits was the previous one's. */
  async sessionChanged(): Promise<void> {
    if (this.deps.enabled()) {
      this.tracker.reset();
      this.save();
      await this.deps.outbox.settle();
    } else await this.forget();
    this.arm();
  }

  private async forget(): Promise<void> {
    this.tracker.reset();
    this.save();
    await this.deps.outbox.clear();
  }

  /** «Проверить связь»: asked by the person, so it needs no consent; the answer stays in their browser until they send it. */
  async check(): Promise<ConnectivityFacts> {
    const at = this.deps.now();
    const [probes, browser] = await Promise.all([this.deps.probe(), this.deps.browser()]);
    return { at, online: this.deps.online(), probes: [...probes], browser };
  }

  /** «Отправить»: the check the person is looking at, under their named consent. `queued` — the hub did not take it now. */
  async sendCheck(facts: ConnectivityFacts, previews: ConnectivityPreviews | null): Promise<'sent' | 'queued' | 'refused'> {
    if (!this.deps.enabled()) return 'refused';
    const report = checkReport(facts, previews, { ...this.deps.client(), browser: facts.browser }, this.deps.uuid());
    if (!(await this.deps.outbox.add(report))) return 'refused';
    await this.deps.outbox.flush(true);
    this.arm();
    return this.deps.outbox.size === 0 ? 'sent' : 'queued';
  }

  /** Resolves when what was started so far (reports, saves) is done (tests, suspend). */
  async idle(): Promise<void> {
    let seen: Promise<unknown>;
    do {
      seen = this.work;
      await seen;
      await this.probing;
    } while (seen !== this.work);
    await this.saving;
  }

  private told(note: () => void): void {
    if (this.early !== null) {
      if (this.early.length < EARLY_MAX) this.early.push(note);
      return;
    }
    if (this.deps.enabled()) note();
  }

  private after(events: readonly TrackerEvent[]): void {
    for (const event of events) {
      if (event.kind === 'opened') {
        this.log({ level: 'warn', scope: 'bg.hub', msg: 'connection outage began', fields: { failures: event.episode.failures.before_headers } });
        this.run(this.probeRound());
      } else if (event.kind === 'ended') {
        const { episode } = event;
        this.log({ level: 'info', scope: 'bg.hub', msg: 'connection outage ended', fields: { how: episode.how, ms: episode.endedAt - episode.startedAt, failures: episode.failures.before_headers + episode.failures.after_headers + episode.failures.body_read } });
        this.run(this.report((client) => outageReport(episode, client)));
      } else {
        const { episode } = event;
        this.log({ level: 'warn', scope: 'bg.tabs', msg: 'previews break off', fields: { ok: episode.ok, cut: episode.cut, failed: episode.failed } });
        this.run(this.report((client) => previewsReport(episode, client)));
      }
    }
    this.save();
    if (events.length > 0) this.arm();
  }

  private async report(build: (client: ReportClient) => ConnectivityReport): Promise<void> {
    const browser = await this.deps.browser();
    // Taken back while the browser answered: nothing of it is written.
    if (!this.deps.enabled()) return;
    if (!(await this.deps.outbox.add(build({ ...this.deps.client(), browser })))) {
      this.log({ level: 'warn', scope: 'bg.hub', msg: 'connection report not kept' });
      return;
    }
    await this.deps.outbox.flush(true);
    this.arm();
  }

  private flush(force: boolean): void {
    this.run(this.deps.outbox.flush(force).then(() => this.arm()));
  }

  /** One round while an episode is open, at most once a minute. */
  private probeRound(): Promise<void> {
    if (this.probing !== null) return this.probing;
    const now = this.deps.now();
    if (!this.tracker.probeDue(now)) return Promise.resolve();
    this.tracker.probing(now);
    this.probing = (async () => {
      const results = await this.deps.probe();
      if (!this.deps.enabled()) return;
      this.after(this.tracker.probed(results, this.deps.now()));
      if (typeof this.tracker.outage?.healthAt === 'number') await this.deps.nudge();
    })()
      .catch(() => undefined)
      .finally(() => {
        this.probing = null;
      });
    return this.probing;
  }

  private arm(): void {
    if (this.tracker.outage !== null) {
      this.deps.arm(OUTAGE_RULES.probeEveryMs);
      return;
    }
    const due = this.deps.enabled() ? this.deps.outbox.dueAt : null;
    this.deps.arm(due === null ? null : Math.max(OUTAGE_RULES.probeEveryMs, due - this.deps.now()));
  }

  private run(task: Promise<unknown>): void {
    const quiet = task.catch(() => undefined);
    this.work = Promise.all([this.work, quiet]);
  }

  /** One save per turn of the event loop, in order; a failed one costs the state on the next unload. */
  private save(): void {
    if (this.saveQueued || this.tracker.snapshot() === this.saved) return;
    this.saveQueued = true;
    this.saving = this.saving.then(async () => {
      this.saveQueued = false;
      const state = this.tracker.snapshot();
      this.saved = state;
      await this.deps.store.save(state).catch(() => {
        this.saved = null;
      });
    });
  }
}
