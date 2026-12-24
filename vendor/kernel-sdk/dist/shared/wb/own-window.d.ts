export interface OwnShiftsWindow {
    days: number;
    /** The shown Moscow days, both included. */
    from: string;
    to: string;
    /** `[startsAt, endsAt)`, ms. */
    startsAt: number;
    endsAt: number;
    /** The report dates to read: a report is dated by the Moscow day its shift BEGAN, so a night begun the evening before is in. */
    reportsFrom: string;
    reportsTo: string;
    previous: {
        startsAt: number;
        endsAt: number;
        reportsFrom: string;
        reportsTo: string;
    };
}
/**
 * The window of `days` Moscow days ending on `until` (default today): a later `until` keeps today inside and lists the
 * days to come empty. The ONE window: chatter-stats.ts `statsWindow` and team-shift-sales.ts `shiftSalesWindow` (the
 * owner's «Смены», the notes beside them) cut it at `now` from here, so a chatter's week is the owner's. Pure.
 */
export declare function ownShiftsWindow(input: {
    days: number;
    until?: string | undefined;
    now: number;
}): OwnShiftsWindow;
/** The day a person's piece of work is listed on: a shift's report day, a look-in's middle. Pure. */
export declare function ownWorkDay(work: {
    kind: "shift" | "visit";
    startedAt: number;
    endedAt: number;
}): string;
/** Whether a person's own window [from, to) holds a piece of work: begun before its end, on one of its days (`ownWorkDay`). Pure. */
export declare function ownWindowHoldsDay(work: {
    kind: "shift" | "visit";
    startedAt: number;
    endedAt: number;
}, window: {
    from: Date;
    to: Date;
}): boolean;
/**
 * The window a person asks their own shifts of: `days` whole Moscow days up to `until` (the last cut at now), or [from, to),
 * the last seven days when nothing is said. What may be asked is the route's to say. Pure.
 */
export declare function lastDaysOf(input: {
    from?: string | undefined;
    to?: string | undefined;
}, now: Date, days?: number): {
    from: Date;
    to: Date;
};
