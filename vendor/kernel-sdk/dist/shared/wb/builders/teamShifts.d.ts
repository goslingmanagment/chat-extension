import type { WbBuilder } from "../builder";
import { type ComputedWork } from "../work";
/** A shift as `teamShifts` sends it. */
export interface WbTeamShift {
    userId: number;
    username: string;
    startedAt: string;
    endedAt: string;
    ongoing: boolean;
    workedMinutes: number;
    pauses: Array<{
        from: string;
        to: string;
    }>;
    lastInputAt: string;
    lastBeatAt: string;
    pages: Array<{
        pageLabel: string;
        activeMinutes: number;
        messages: number;
    }>;
    authoredMessages: number;
}
export interface WbTeamShiftsQuery {
    from?: string | undefined;
    to?: string | undefined;
    pageLabel?: string | undefined;
}
export interface WbTeamShifts {
    from: string;
    to: string;
    shifts: WbTeamShift[];
    serverNow: string;
}
/** A shift as `teamShifts` sends it. Pure. */
export declare function teamShiftOf(userId: number, username: string, shift: ComputedWork): WbTeamShift;
/** The window asked, [from, to): the last 24 hours when nothing is said. Whether it may be asked is the route's to say. Pure. */
export declare function teamShiftsWindowOf(query: Pick<WbTeamShiftsQuery, "from" | "to">, now: Date): {
    from: Date;
    to: Date;
};
/** The shifts that run into the window, on the viewer's pages, the newest first. Null — no such page for this reader. */
export declare const teamShiftsBuilder: WbBuilder<WbTeamShiftsQuery, WbTeamShifts | null>;
