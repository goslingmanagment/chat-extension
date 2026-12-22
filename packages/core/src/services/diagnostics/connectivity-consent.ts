// «Сообщать об обрывах связи и превью с моим именем» (wave E2): the second consent, over Firefox's own technical one.
// Off until the person turns it on, asked once, and kept for that person, that hub and that version of the notice: on a
// shared computer the next person answers for themselves, and a change of what is sent is asked again.

import { CONNECTIVITY_NOTICE_VERSION } from '@cg/contracts/hub';

import { WriteQueue, type KeyValuePort } from '../ports';

/** People of one browser whose answer is kept; past it the oldest answer goes, and that person is asked again. */
const ANSWERS_MAX = 20;

export interface ConsentPerson {
  readonly hubOrigin: string;
  readonly userId: number;
}

interface Answer extends ConsentPerson {
  readonly noticeVersion: number;
  readonly granted: boolean;
  readonly at: number;
}

function readAnswers(stored: unknown): Answer[] {
  if (typeof stored !== 'object' || stored === null || (stored as { v?: unknown }).v !== 1) return [];
  const { answers } = stored as { answers?: unknown };
  if (!Array.isArray(answers)) return [];
  return answers.flatMap((value: unknown) => {
    if (typeof value !== 'object' || value === null) return [];
    const { hubOrigin, userId, noticeVersion, granted, at } = value as Partial<Record<keyof Answer, unknown>>;
    return typeof hubOrigin === 'string' && typeof userId === 'number' && typeof noticeVersion === 'number' && typeof granted === 'boolean' && typeof at === 'number' ? [{ hubOrigin, userId, noticeVersion, granted, at }] : [];
  });
}

export class ConnectivityConsentStore {
  private answers: Answer[] = [];
  private readonly writes = new WriteQueue();

  constructor(
    private readonly store: KeyValuePort,
    private readonly now: () => number,
  ) {}

  /** A store that cannot be read is «not granted»: nothing named leaves on a guess. */
  async start(): Promise<void> {
    this.answers = readAnswers(await this.store.load().catch(() => null));
  }

  private of(person: ConsentPerson | null): Answer | undefined {
    return person === null ? undefined : this.answers.find((answer) => answer.hubOrigin === person.hubOrigin && answer.userId === person.userId && answer.noticeVersion === CONNECTIVITY_NOTICE_VERSION);
  }

  granted(person: ConsentPerson | null): boolean {
    return this.of(person)?.granted === true;
  }

  answered(person: ConsentPerson | null): boolean {
    return this.of(person) !== undefined;
  }

  /** Firefox's own consent is gone: every person's named one goes with it, and each is off until turned on again. */
  revokeAll(): Promise<void> {
    if (!this.answers.some((answer) => answer.granted)) return Promise.resolve();
    this.answers = this.answers.map((answer) => (answer.granted ? { ...answer, granted: false, at: this.now() } : answer));
    return this.writes.run(() => this.store.save({ v: 1, answers: this.answers }));
  }

  /** Resolves once it is on the disk; a refused write puts the old answer back and rejects. */
  set(person: ConsentPerson, granted: boolean): Promise<void> {
    const before = this.answers;
    const others = before.filter((answer) => answer.hubOrigin !== person.hubOrigin || answer.userId !== person.userId);
    const after = [...others, { hubOrigin: person.hubOrigin, userId: person.userId, noticeVersion: CONNECTIVITY_NOTICE_VERSION, granted, at: this.now() }].slice(-ANSWERS_MAX);
    // A «no» holds from this very moment, whatever the disk says.
    if (!granted) this.answers = after;
    return this.writes.run(async () => {
      await this.store.save({ v: 1, answers: after });
      this.answers = after;
    });
  }
}
