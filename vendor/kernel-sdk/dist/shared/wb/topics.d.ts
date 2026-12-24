import type { WbKindName } from "./types";
/**
 * What a screen is made of, as the reads asked of Hub on the spot know it. `sales` — the pages' sales, whose they are, what
 * is said and decided about them, their reversals; `shifts` — who works now; `sent` — messages written by the team (at most
 * once in 15 seconds); `pulse` — tasks, held chats, holds; `customs` — the customs and their findings; `report` — shift
 * reports; `matters` — what waits for the reader; `people` — the registry and the schedule.
 */
export declare const WB_TOPICS: readonly ["sales", "shifts", "sent", "pulse", "customs", "report", "matters", "people"];
export type WbTopic = (typeof WB_TOPICS)[number];
/** The topics a changed row of a kind stands for: in a tab that hears the stream, and for whoever still asks «what changed». */
export declare const WB_TOPICS_OF: Readonly<Record<WbKindName, readonly WbTopic[]>>;
/** Of a kind this build does not know yet: nothing it reads is made of it. */
export declare const topicsOfKinds: (kinds: Iterable<WbKindName>) => WbTopic[];
