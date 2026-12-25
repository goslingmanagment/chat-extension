import type { WbGuideDoc } from "../kinds/guide";
/**
 * How this week goes against each chatter's guide: the owner's home. One rule for Hub's own read (apps/runtime
 * weekly-pace.ts) and for the answer made of the rows (builders/teamShiftSales.ts). Pure: it moves with the clock, the end of
 * a slot and the first minutes of one too, so it is counted at the moment it is shown and stands in no row.
 */
/** (contracts `weeklyPaceSchema`) */
export interface WeeklyPace {
    from: string;
    to: string;
    rows: WeeklyPaceRow[];
}
export interface WeeklyPaceRow {
    code: string;
    name: string;
    userIds: number[];
    salesNetMills: number;
    targetMills: number | null;
    stretchMills: number | null;
    expectedMills: number | null;
    planned: number | null;
    left: number | null;
    flexible: boolean;
    currentUntil: string | null;
    nextStart: string | null;
    neededMills: number | null;
    state: "behind" | "on_pace" | "upcoming" | "starting" | "reached" | "stretch" | "missed" | "leave" | "no_schedule" | "learning" | "pending";
}
export interface PacePerson {
    code: string;
    name: string;
    userIds: number[];
    /** As the job left it, with the windows a shift of a day not said yet may take; null — none is prepared, or it cannot be read. */
    guide: WbGuideDoc | null;
}
type SaleShift = {
    date: string;
    userId: number;
    startedAt: string;
    endedAt: string;
    salesNetMills: number;
};
/** The shifts are a seven-day journal's, never daily totals (which include money outside shifts). */
export declare function weeklyPaceOf(people: readonly PacePerson[], shifts: readonly SaleShift[], now: Date): WeeklyPace;
export {};
