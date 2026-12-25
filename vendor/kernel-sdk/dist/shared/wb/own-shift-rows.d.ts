import type { OwnShiftsWindow } from "./own-window";
/**
 * Which report is which shift's (products package W): the ONE pairing of a person's own shifts with their reports —
 * Hub's shift (its sales by the rule), the ledger's report (the post in «Отчётность», the agent's draft) and the report
 * handed in in Hub — for Hub's own read (apps/runtime own-shift-rows.ts, `accountShifts`), for the journal made of the
 * rows and for a tab; no screen pairs them again. Pure.
 */
/** Hub's shift, as far as the pairing looks at it. */
interface PairedShift {
    userId?: number | undefined;
    startedAt: string;
    endedAt: string;
    ongoing: boolean;
    workedMinutes: number;
    salesNetMills: number;
}
/** The ledger's report (contracts `AccountShiftReport`). */
interface PairedReport {
    source: string;
    id: number | null;
    reportDate: string;
    windowFrom: string | null;
    windowTo: string | null;
    status: string;
    totalMills: number;
    draftTotalMills: number | null;
    pages: ReadonlyArray<{
        postState: string;
    }>;
}
/** Hub's report row of a shift (contracts `ShiftReportsListResponse`). */
interface PairedHandin {
    userId?: number | undefined;
    startedAt: string;
    endedAt: string;
    reportDate: string;
    state: string;
    totalMills: number | null;
    draftTotalMills: number | null;
}
interface PairedHandins<Handin> {
    enabled: boolean;
    enabledSince: string | null;
    shifts: readonly Handin[];
}
export interface OwnShiftPair<Shift, Report, Handin> {
    key: string;
    shift: Shift | null;
    report: Report | null;
    workedMinutes: number | null;
    ruleMills: number | null;
    totalMills: number | null;
    draftMills: number | null;
    hubMills: number | null;
    /** What each says is written beside contracts `OWN_SHIFT_ROW_STATES`. */
    state: "posted" | "draft" | "missing" | "ongoing" | "unknown" | "other" | "due" | "handed";
    hub: Handin | null;
    preliminary: boolean;
}
/**
 * The window before, cut at the same point while this one goes on — and at the start of the shift going on, if there
 * is one: its report comes only when it ends, so the same shift of the window before is left out too. Pure.
 */
export declare function comparisonOf(window: Pick<OwnShiftsWindow, "days" | "previous">, now: number, ongoingStartedAt: string | null): {
    startsAt: number;
    endsAt: number;
    sameTime: boolean;
};
/** The key of a shift's row (`OwnShiftRow.key`): its login and its start; its start alone from an older server. Pure. */
export declare function shiftRowKey(shift: Pick<PairedShift, "startedAt" | "userId">): string;
/**
 * Which report is which shift's. The ledger dates a report by the day its shift BEGAN, while a night's own day is the
 * one holding most of it (`dayOfWork`), so the day alone puts a night's report on the night before. Hence:
 *
 * 1. a report goes to the shift its window ran at the same time with the longest (a tie: the shift with more worked
 *    time) — every pair once, the longest overlaps first;
 * 2. a report that overlaps no free shift (the agent's window is the schedule, the work was at another hour) or has
 *    no window at all (a post written without the agent): the ended shift of the report's date — the one that began
 *    on it, as the ledger dates a report, else the one whose day it is; of several the one with the most worked time;
 * 3. a report that still has no shift is a row of its own, when its window belongs to this one (`reportInWindow`) —
 *    reports of the neighbouring windows, read for their nights, are dropped.
 *
 * `reports` null: they did not come — every shift is a row, states `unknown` (a shift going on stays `ongoing`).
 * `postsRead` false: the drafts came, the posts did not — a shift without a draft may still have a post, so it is
 * `unknown`, never `missing`. Hub's own report (the switch on) is the shift's report: handed in, its total; not yet,
 * the draft's total «предварительно». Newest first, a shift going on first. Pure.
 */
export declare function pairShiftsWithReports<Shift extends PairedShift, Report extends PairedReport, Handin extends PairedHandin>(input: {
    shifts: readonly Shift[];
    reports: readonly Report[] | null;
    postsRead?: boolean;
    window: Pick<OwnShiftsWindow, "startsAt" | "endsAt">;
    hub?: PairedHandins<Handin> | null;
}): OwnShiftPair<Shift, Report, Handin>[];
/**
 * The sum of the report totals of the window before, to compare with, counted as the window's own rows count them
 * («По отчётам»): a shift handed in on the board (`hub`, the person's switch on, a shift begun after it) counts the
 * total handed in, its post in the ledger is not counted again, and one not handed in counts nothing yet; every other
 * report in the ledger counts its total. A board shift is in the window by the middle of its work, as Hub's shift is.
 * Null — nothing to compare with: the reports did not come, or none of that window is known (the reports began later:
 * unknown, never a zero). Pure.
 */
export declare function previousReportedMills(reports: readonly PairedReport[] | null, previous: {
    startsAt: number;
    endsAt: number;
}, hub?: PairedHandins<PairedHandin> | null): number | null;
/** A person's shifts of a window, each with its report, and what the reports of the window before came to. Pure. */
export declare function ownJournalOf<Stats extends {
    shifts: readonly PairedShift[];
}, Report extends PairedReport, Handin extends PairedHandin>(input: {
    stats: Stats;
    window: OwnShiftsWindow;
    now: Date;
    /** The ledger's; null — they did not come: the shifts are listed alone. */
    reports: {
        reports: readonly Report[];
        postsRead: boolean;
    } | null;
    /** Those handed in in Hub; null — not known. */
    hub: PairedHandins<Handin> | null;
    /** Of the window before; null — not all of them came, and a sum of some compares nothing honest. */
    before: {
        reports: readonly PairedReport[];
        hub: PairedHandins<PairedHandin> | null;
    } | null;
}): {
    stats: Stats;
    window: {
        from: string;
        to: string;
        startsAt: string;
        endsAt: string;
    };
    reportsRead: boolean;
    postsRead: boolean;
    rows: OwnShiftPair<Stats["shifts"][number], Report, Handin>[];
    previous: {
        startsAt: string;
        endsAt: string;
        sameTime: boolean;
        reportedMills: number | null;
    };
    serverNow: string;
};
export {};
