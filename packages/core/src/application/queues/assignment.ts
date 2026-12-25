import { type FanQueueCheck, type FanQueueItem, type FanQueueSummary } from '@cg/contracts/hub';
import { type QueueCheckVM } from '@cg/contracts/vm';

export interface Assignment {
  readonly itemId: number;
  readonly version: string;
  evidence?: string;
  phase: 'ready' | 'changed' | 'refresh' | 'checking' | 'unknown' | 'reserved' | 'rejected';
  attempt?: number;
}

/** Never silently put a renewed version under a click or an earlier confirmation. */
export function renewAssignment(item: FanQueueItem, previous: Assignment | undefined): Assignment {
  const version = item.check?.version ?? '';
  if (previous?.itemId === item.itemId && previous.version === version) {
    if (previous.phase === 'refresh') previous.phase = 'changed';
    return previous;
  }
  return { itemId: item.itemId, version, phase: previous ? 'changed' : 'ready' };
}

export function assignmentCheck(item: FanQueueItem, current: Assignment | undefined): FanQueueCheck | undefined {
  if (!current || !current.version || !item.check || current.version !== item.check.version || current.itemId !== item.itemId) return undefined;
  return { itemId: item.itemId, queueId: item.queueId, version: current.version, ...(current.evidence ? { evidence: current.evidence } : {}) };
}

export function assignmentView(item: FanQueueItem, queue: FanQueueSummary | null, current: Assignment | undefined, now: number): QueueCheckVM {
  const { check } = item;
  const condition = check?.condition === 'on_request' || check?.condition === 'on_return' ? check.condition : null;
  const selected = current?.evidence ?? null;
  const end = queue?.endsAt ? Date.parse(queue.endsAt) : Number.POSITIVE_INFINITY;
  const evidence = check?.evidence ?? [];
  const hold = (): QueueCheckVM['hold'] => {
    if (current?.phase === 'checking' || current?.phase === 'unknown' || current?.phase === 'rejected') return current.phase;
    if (!assignmentCheck(item, current) || !check || queue?.status !== 'active' || queue.revision !== check.revision || end <= now || Date.parse(item.leaseUntil) <= now) return 'refresh';
    if (check.blockedBy !== null) {
      switch (check.blockedBy) {
        case 'initiative':
        case 'stop':
        case 'pause':
        case 'waiting':
          return check.blockedBy;
        default:
          return 'instruction';
      }
    }
    if (check.condition && !condition) return 'instruction';
    if (current?.phase === 'refresh' || current?.phase === 'changed') return current.phase;
    if (condition && !evidence.length) return 'waiting';
    if (condition === 'on_request' && !evidence.some((line) => line.ref === selected && line.text.trim())) return 'pick';
    return null;
  };
  return { version: check?.version ?? '', condition, hold: hold(), selected, evidence, laterCloses: end <= now + 3 * 86_400_000 };
}
