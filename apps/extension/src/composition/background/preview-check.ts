// «Проверить превью» between the settings and a ChatSpace tab (E1a): the page asks, the background hands the ask to one
// tab as an event and waits for that tab's own answer. A check nobody waits for any more, or an answer of another tab,
// is let go. Outcomes only cross here: no address, no id, no byte.

import { PREVIEW_CHECK_LIMITS } from '@cg/contracts/previews';
import type { TabRequestPayload, TabResponsePayload } from '@cg/contracts/tab-messages';

type Answer = TabResponsePayload<'previews.check'>;
type Reads = TabRequestPayload<'previews.checked'>['reads'];

export interface PreviewCheckDeps {
  readonly uuid: () => string;
  readonly setTimer: (fn: () => void, ms: number) => unknown;
  readonly clearTimer: (handle: unknown) => void;
  /** The ChatSpace tab that answers for them all: the one in front; null — none is open. */
  readonly tab: () => string | null;
  /** Hands the check to the tab; false — its port is gone. */
  readonly send: (checkId: string, tabSessionId: string) => boolean;
}

export function createPreviewCheck(deps: PreviewCheckDeps) {
  const waiting = new Map<string, { readonly tabSessionId: string; readonly done: (answer: Answer) => void }>();
  return {
    /** `previews.check` of the settings. */
    ask(): Promise<Answer> {
      const tabSessionId = deps.tab();
      if (tabSessionId === null) return Promise.resolve({ state: 'no-tab', reads: [] });
      const checkId = deps.uuid();
      return new Promise<Answer>((resolve) => {
        const timer = deps.setTimer(() => done({ state: 'no-answer', reads: [] }), PREVIEW_CHECK_LIMITS.answerMs);
        const done = (answer: Answer): void => {
          deps.clearTimer(timer);
          if (waiting.delete(checkId)) resolve(answer);
        };
        waiting.set(checkId, { tabSessionId, done });
        if (!deps.send(checkId, tabSessionId)) done({ state: 'no-tab', reads: [] });
      });
    },
    /** `previews.checked` of a tab; false — nobody waits for it. */
    answered(checkId: string, tabSessionId: string, reads: Reads): boolean {
      const asked = waiting.get(checkId);
      if (asked?.tabSessionId !== tabSessionId) return false;
      asked.done({ state: 'done', reads });
      return true;
    },
  };
}
