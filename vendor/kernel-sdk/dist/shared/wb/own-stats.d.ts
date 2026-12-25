import type { PeopleLogins } from "./people-logins";
import { type CountedSale, type CreditedHome, type RuleFrom, type ShownSaleKind } from "./sale-credit";
import { type ComputedWork } from "./work";
/** The window's money of a person, by page and fan (`periodMoneyOf`). */
export interface PeriodMoney {
    /** Every sale of the shifts and every share with no shift: the pages add up to it. */
    salesNetMills: number;
    sales: number;
    /** Of it, the shifts' alone: what `perHourMills` is of. */
    shiftSalesNetMills: number;
    /** Of it, what the rule gives the person with no shift to hold it. */
    withoutShiftNetMills: number;
    /** The shifts' sales per hour of the shifts; null without worked time. */
    perHourMills: number | null;
    pages: Map<string, {
        salesNetMills: number;
        sales: number;
    }>;
    topFans: Array<{
        fanName: string | null;
        pageLabel: string;
        netMills: number;
        sales: number;
    }>;
    biggest: CountedSale | null;
}
/**
 * A person's money of the window, by page and fan: their shifts' sales and their shares with no shift (`withoutShift`),
 * one list, so the pages add up to the total. A sale on a page outside `detailPageIds` (the reader's access now; null —
 * every page) counts in the numbers and names no fan: it is never in `topFans` nor `biggest`. Pure.
 */
export declare function periodMoneyOf(input: {
    shifts: ReadonlyArray<{
        workedMinutes: number;
        sales: readonly CountedSale[];
    }>;
    withoutShift: readonly CountedSale[];
    detailPageIds: ReadonlySet<number> | null;
}): PeriodMoney;
/** Moscow days in a row with a shift: up to today (or yesterday while today has none yet), and the longest run. Pure. */
export declare function streaksOf(days: ReadonlySet<string>, today: string): {
    current: number;
    longest: number;
};
/** What a shift's sales are made of, by the cabinet's kinds: the parts add up to the shift's `salesNetMills`. Pure. */
export declare function byKindOf(sales: ReadonlyArray<Pick<CountedSale, "kind" | "netMills">>): Record<ShownSaleKind, number>;
/** The composed_with of a message as the cabinet groups it. Pure. */
export declare function composedGroupOf(value: string | null): keyof WrittenBy;
/**
 * The window of `days` Moscow days ending on `until` (default today; at most the
 * days that keep today inside it), cut at `now` — the one window of contracts'
 * `ownShiftsWindow`, as `teamShiftSales` reads it, so a chatter's week is the
 * owner's week. The window before is the `days` whole days right before it; `previousTo` — while this one goes on, what
 * happened before the same point of it counts there (as «Смены», `shiftSalesWindow`), else everything up to `now`. Pure.
 */
export declare function statsWindow(input: {
    days: number;
    now: Date;
    until?: string | undefined;
}): {
    from: Date;
    to: Date;
    previousFrom: Date;
    previousTo: number;
};
/** Day of an own shift on both the journal and its optional daily numbers. */
export declare function ownShiftDay(rule: RuleFrom | null, shift: ComputedWork, first?: Date | null): string;
/**
 * Whether a person's own window `[from, to)` holds a piece of work, as `accountShifts` lists it: one the rule counts
 * (`ruledWork`) by its report day (a shift's `shiftReportDay`, a look-in's day), one of the window's days, begun before
 * `to`; any other by its middle. The ONE choice of a person's own shifts: `computeChatterStats` (with the window before)
 * and `accountShiftNumbers`. Pure.
 */
export declare function ownWindowHolds(rule: RuleFrom | null, work: ComputedWork, window: {
    from: Date;
    to: Date;
}): boolean;
/**
 * What the rule credits one person (`homeCredit`): each of their ruled works (by any of `userIds`, their logins), the
 * shares of the sales' homes that land there, each with its share of the net; and their shares with no work to hold them
 * (`ownMoneyShares`), on the sale's day. `works` — every work of the read of each of their logins. Oldest first. Pure.
 */
export declare function ownCreditsOf<Sale extends CountedSale>(input: {
    rule: RuleFrom;
    userId: number;
    userIds: ReadonlySet<number>;
    works: ReadonlyArray<{
        userId: number;
        work: ComputedWork;
    }>;
    sales: ReadonlyArray<{
        sale: Sale;
        home: CreditedHome;
    }>;
    logins: PeopleLogins;
}): {
    credits: Map<ComputedWork, Sale[]>;
    withoutShift: Array<{
        day: string;
        sale: Sale;
    }>;
};
/**
 * The person's own shares with no work to hold them (`ownCreditsOf`), by their report day: of the window's days
 * (`firstDay`…`lastDay`) — `now`, of the days before it from `previousFirstDay` — `before`. A share of a night sale after
 * midnight that a report of the day before counts is that day's, though the sale is of the next one; a share a report of
 * a day after the window counts is that window's. `previousTo` — of the days before, only a sale before it (the window
 * going on: the same point of the one before, as «Смены»); absent — every one. Pure.
 */
export declare function ownSharesByDay<O extends {
    day: string;
    sale: {
        occurredAt: Date;
    };
}>(shares: readonly O[], days: {
    previousFirstDay: string;
    firstDay: string;
    lastDay: string;
    previousTo?: number;
}): {
    period: O[];
    now: O[];
    before: O[];
};
/** How a person's messages were written. */
export interface WrittenBy {
    hand: number;
    reply: number;
    fix: number;
    greet: number;
    other: number;
}
/** What a piece of work wrote: the messages, how many had a price, the fans (`<pageId>:<fanRef>`) and of them who paid. */
export interface WrittenInWork {
    messages: number;
    ppvSent: number;
    written: readonly string[];
    paid: readonly string[];
}
/** A piece of the person's work with the sales it counts. */
export interface OwnWork {
    /** The login that worked it. */
    userId: number;
    work: ComputedWork;
    sales: readonly CountedSale[];
}
type ByKind = Record<ShownSaleKind, number>;
interface OwnStatsSale {
    at: string;
    netMills: number;
    kind: ShownSaleKind;
    pageLabel: string;
    fanName: string | null;
}
interface OwnStatsPeriod {
    shifts: number;
    workedMinutes: number;
    salesNetMills: number;
    sales: number;
    perHourMills: number | null;
}
export interface OwnStatsShift {
    userId: number;
    date: string;
    startedAt: string;
    endedAt: string;
    ongoing: boolean;
    workedMinutes: number;
    pauses: Array<{
        from: string;
        to: string;
    }>;
    pages: string[];
    salesNetMills: number;
    byKind: ByKind;
    overlapNetMills: number;
    together: string[];
    messages: number;
    ppvSent: number;
    fansWritten: number;
    fansPaid: number;
    confirmedNetMills: number | null;
    sales: Array<OwnStatsSale & {
        overlap: boolean;
    }>;
}
export interface OwnStats {
    user: {
        userId: number;
        username: string;
    };
    days: number;
    from: string;
    to: string;
    activitySince: string | null;
    totals: OwnStatsPeriod & {
        withoutShiftNetMills: number;
        overlapNetMills: number;
        byKind: ByKind;
        confirmedNetMills: number;
        unconfirmedShifts: number;
        messages: number;
        fansWritten: number;
        fansPaid: number;
    };
    previous: OwnStatsPeriod | null;
    daily: Array<{
        date: string;
        salesNetMills: number;
        withoutShiftNetMills: number;
        byKind: ByKind;
        shifts: number;
        workedMinutes: number;
    }>;
    shifts: OwnStatsShift[];
    visits: Array<{
        date: string;
        startedAt: string;
        endedAt: string;
        workedMinutes: number;
        messages: number;
        salesNetMills: number;
        sales: number;
    }>;
    pages: Array<{
        pageLabel: string;
        platform: string;
        salesNetMills: number;
        sales: number;
        activeMinutes: number;
    }>;
    composed: WrittenBy;
    topFans: PeriodMoney["topFans"];
    records: {
        bestShift: {
            startedAt: string;
            salesNetMills: number;
        } | null;
        bestDay: {
            date: string;
            salesNetMills: number;
        } | null;
        biggestSale: OwnStatsSale | null;
        streakDays: number;
        longestStreakDays: number;
    };
    ruleFrom?: string | undefined;
    withoutShift?: Array<OwnStatsSale & {
        date: string;
    }> | undefined;
    serverNow: string;
}
export interface OwnStatsInput {
    userId: number;
    username: string;
    days: number;
    until?: string | undefined;
    now: Date;
    /** Null — off: every shift by the old count. */
    rule: RuleFrom | null;
    /** The first minute Hub has of the person. */
    activitySince: Date | null;
    /** The person's work of the window and the one before (`ownWindowHolds`), oldest first, any other is passed over. */
    works: readonly OwnWork[];
    /** What the rule gives them with no work to hold it, up to now. */
    withoutShift: ReadonlyArray<{
        day: string;
        sale: CountedSale;
    }>;
    /** The sales the old count gives another person too → who. */
    together: ReadonlyMap<number, readonly string[]>;
    /** The pages whose sales may name their fans; null — every page. */
    detailPageIds: ReadonlySet<number> | null;
    platformOf: ReadonlyMap<string, string>;
    /** Asked of the window's shifts alone. */
    wroteIn: (work: ComputedWork, userId: number) => WrittenInWork;
    /** Everything they wrote in the window's days, in a piece of work or not. */
    sent: WrittenBy;
}
/** The person's statistics, whole but the PPV and reply comparisons. Pure. */
export declare function ownStatsOf(input: OwnStatsInput): OwnStats;
export {};
