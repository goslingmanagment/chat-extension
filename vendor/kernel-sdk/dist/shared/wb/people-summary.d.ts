import type { TeamShiftQuality } from "./builders/teamShiftSales";
import type { PeopleLogins } from "./people-logins";
import { type RuleFrom } from "./sale-credit";
import { type shiftSalesWindow, type ShiftMoney, type ShiftTotals, type TeamShiftsMoney, type WithoutShiftCredit } from "./shift-money";
import { type PaceCounts, type PeriodQuality, type ShiftNumbersRow } from "./shift-numbers";
import { type ComputedWork } from "./work";
/** How far back «who is on shift now» and «the last shift» read, days (as `teamShifts` from Workboard). */
export declare const TEAM_NOW_DAYS = 7;
/** What the people of a period are told from. */
export interface PeopleWindow {
    now: Date;
    /** The money's pages and the reader's. */
    input: {
        pages: "all" | readonly number[];
        scope: "all" | readonly number[];
    };
    window: ReturnType<typeof shiftSalesWindow>;
    /** The team's money of the window (`teamShiftMoneyOf`). */
    read: {
        response: Pick<TeamShiftsMoney, "knownSince" | "previous" | "chatters">;
        money: readonly ShiftMoney[];
        withoutShift: readonly WithoutShiftCredit[];
        rule: RuleFrom | null;
        logins: PeopleLogins;
    };
    /** Each current shift's numbers, by `workKeyOf`; null — none fresh. */
    numbers: ReadonlyMap<string, {
        row: ShiftNumbersRow | null;
    }>;
    /** Everyone's work on the reader's pages over the last TEAM_NOW_DAYS days and more. */
    recent: ReadonlyMap<number, {
        work: readonly ComputedWork[];
    }>;
}
export interface PeriodMeta {
    asOf: string;
    window: {
        from: string;
        to: string;
    };
    previous: {
        startsAt: string;
        endsAt: string;
        sameTime: boolean;
    };
    ruleFrom: string | null;
    knownSince: string | null;
}
export interface PersonNow {
    onShiftSince: string | null;
    onShiftUserId: number | null;
    lastShiftEnd: string | null;
    quietDays: number;
}
type WorkTotals = Omit<ShiftTotals, "sales">;
export interface SummaryPerson {
    personId: number | null;
    personCode: string | null;
    userIds: number[];
    now: PersonNow;
    work: WorkTotals & {
        shiftSalesNetMills: number;
        withoutShiftNetMills: number;
        overlapNetMills: number;
    } | null;
    previous: WorkTotals | null;
    /** Pace includes ongoing shifts even when there are no finished shifts to average in `value`. */
    quality: PeriodShiftQuality & PaceCounts;
}
export interface PeriodShiftQuality {
    status: TeamShiftQuality["status"];
    value: PeriodQuality & {
        replies: number;
        repliesWithinHour: number;
    } | null;
}
export interface PeopleSummary {
    meta: PeriodMeta;
    comparable: boolean;
    team: {
        replyMedianSeconds: number | null;
        unansweredAtEnd: number | null;
    };
    people: SummaryPerson[];
}
/** Pages as a key: "all", or the ids in order. Pure. */
export declare const pagesKey: (pages: "all" | readonly number[]) => string;
/** The answers' `meta`, of the window (`knownSince` — the answer's own). Pure. */
export declare function metaOf(window: PeopleWindow, knownSince: string | null): PeriodMeta;
/**
 * Who of these logins (one person's) is on shift now and when their last shift ended, from the shifts of the viewer's
 * pages of the last TEAM_NOW_DAYS days — and, when the period runs to today on all the viewer's pages, from its shifts
 * too (they reach further back). Never the extension's last use: an open tab is not work. Pure.
 */
export declare function personNowOf(window: PeopleWindow, userIds: readonly number[]): PersonNow;
/**
 * A period's numbers: the average over its finished shifts (`averageShiftQuality`, «…, в среднем за смену»). A finished
 * shift still without numbers makes it `pending`, with no value: an incomplete set is never averaged; no finished shift —
 * no value. A shift going on is not counted yet. Pure.
 */
export declare function periodQualityOf(shifts: ReadonlyArray<{
    ongoing: boolean;
    quality: TeamShiftQuality;
}>): PeriodShiftQuality;
/** The current shifts of these logins, the oldest first. Pure. */
export declare function currentShiftsOf(window: PeopleWindow, logins: ReadonlySet<number>): ShiftMoney[];
/** A shift's numbers from the window's (none is kept of one going on: they are up to now); `live` — counted now for this answer. Pure. */
export declare function storedQualityOf(window: PeopleWindow, shift: ShiftMoney, live?: ReadonlyMap<string, ShiftNumbersRow>): TeamShiftQuality;
/**
 * The team's people (`teamPeopleSummary`) from the window: everyone with a row of `teamShiftSales` or on shift now, one
 * line a person over every login of theirs (a deleted one too; a login of nobody — a line of its own). The numbers from
 * the window, with the ongoing shifts counted at read time. Pure.
 */
export declare function peopleSummaryOf(window: PeopleWindow, live?: ReadonlyMap<string, ShiftNumbersRow>): PeopleSummary;
export {};
