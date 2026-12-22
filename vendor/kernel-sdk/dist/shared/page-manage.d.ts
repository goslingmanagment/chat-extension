/** What one change of a page changes. */
export declare const PAGE_CHANGE_KINDS: readonly ["display_name", "bio", "tags", "automated_message", "tier", "tier_order", "wall", "wall_order", "pins"];
export type PageChangeKind = (typeof PAGE_CHANGE_KINDS)[number];
export declare const PAGE_CHANGE_SET_STATUSES: readonly ["draft", "approved", "running", "applied", "stopped", "discarded"];
export type PageChangeSetStatus = (typeof PAGE_CHANGE_SET_STATUSES)[number];
export declare const PAGE_CHANGE_STATUSES: readonly ["draft", "approved", "pre_reading", "waiting_think_time", "writing", "verifying", "applied", "stale", "rejected", "unknown", "refused", "held", "discarded"];
export type PageChangeStatus = (typeof PAGE_CHANGE_STATUSES)[number];
/** A change still holds its entity (one open change per page and entity). */
export declare const PAGE_CHANGE_OPEN_STATUSES: readonly PageChangeStatus[];
/** A change that is over: nothing of it will be written. */
export declare const PAGE_CHANGE_FINISHED_STATUSES: readonly PageChangeStatus[];
export declare const PAGE_CHANGE_STEP_STATES: readonly ["pending", "pre_reading", "waiting", "sending", "verifying", "applied", "already_matched", "stale", "rejected", "unknown", "refused", "held", "skipped"];
export type PageChangeStepState = (typeof PAGE_CHANGE_STEP_STATES)[number];
export declare const PAGE_CHANGE_STEP_DONE: readonly PageChangeStepState[];
export declare const PAGE_CHANGE_STEP_FINISHED: readonly PageChangeStepState[];
/** Who prepared a set (`rollback` only from a set it undoes, by the server). */
export declare const PAGE_CHANGE_SOURCES: readonly ["owner_ui", "agent_key", "person_door", "rollback"];
export type PageChangeSource = (typeof PAGE_CHANGE_SOURCES)[number];
/**
 * The pace's hard limits (plan §4.2): a setting may be stricter, never looser.
 *  - think time: from the fresh read to the write, a structure's (a tag, a pin, an order) and a text's;
 *  - between two writes of the page, and between two edits of a published post (not in v1);
 *  - a read older than `rereadAfterMs` is read again before the write (the browser's memo holds one 5 minutes);
 *  - a write the browser refused as `memo_stale` goes back to the read at most `memoRetryMax` times, then holds;
 *  - a day's writes of one page never over `dailyCeiling`, an undo's reserve on top.
 */
export declare const PAGE_MANAGE_LIMITS: {
    readonly thinkTimeStructureMs: {
        readonly min: 8000;
        readonly max: 25000;
    };
    readonly thinkTimeTextMs: {
        readonly min: 15000;
        readonly max: 60000;
    };
    readonly thinkTimeFloorMs: 8000;
    readonly betweenWritesMs: {
        readonly min: 20000;
        readonly max: 60000;
    };
    readonly betweenWritesFloorMs: 20000;
    readonly rereadAfterMs: 240000;
    readonly memoRetryMax: 3;
    readonly dailyCeiling: 200;
    readonly rollbackReserve: 2;
    readonly stepsPerChangeMax: 40;
    readonly changesPerSetMax: 12;
    /** A step's write waits out the page's own publishing writes due this soon. */
    readonly publishingQuietMs: number;
};
/** The pause after the page's last write before a step's own (20–60 s, the same for one step on every look). */
export declare function pageManageGapMs(stepId: number): number;
/** The routes a step of each kind may send. */
export declare const PAGE_CHANGE_STEP_ROUTES: Readonly<Record<PageChangeKind, readonly string[]>>;
/** A write of text a fan reads (a name, a bio, a message): the longer think time. */
export declare function pageChangeIsText(route: string): boolean;
/** A think time inside the route's band, from a 0..1 draw (the caller's randomness). */
export declare function pageChangeThinkTimeMs(route: string, draw: number): number;
