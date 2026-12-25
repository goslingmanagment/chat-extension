import { type MoneyRule, type PeriodAlone } from "./money-rows";
import type { WbRowSource } from "./rows";
import { shiftSalesWindow, type OutsideMoney, type OutsideSale, type PersonPiece, type ShiftMoney, type TeamShiftsMoney, type WithoutShiftCredit } from "./shift-money";
import type { WbViewer } from "./types";
import { type WorkOfRows } from "./work";
/** The team's money of a window made of the rows: the answer's part and what is behind it. */
export interface TeamMoney {
    rule: MoneyRule;
    window: ReturnType<typeof shiftSalesWindow>;
    /** What was read around the window: a shift its edge cuts is whole. */
    read: {
        from: number;
        to: number;
    };
    result: TeamShiftsMoney;
    money: ShiftMoney[];
    /** The window's money of logins with no work to hold it. */
    withoutShift: WithoutShiftCredit[];
    outside: OutsideSale[];
    outsideMoney: OutsideMoney;
    /** Everyone's look-ins of the read: a sale outside points at the one that holds it. */
    visits: PersonPiece[];
    /** Everyone's work of the read, on the pages asked. */
    works: WorkOfRows[];
}
/**
 * The team's money of the window and of the one before it, on the pages asked, by the rule the tables are counted by
 * (apps/runtime team-shift-sales.ts). Null — the rows do not know: the page is not this reader's, the days begin before the
 * rule, or a share is of somebody this reader has never met. Pure.
 */
export declare function teamMoneyFromRows(rows: WbRowSource, input: {
    days: number;
    until?: string | undefined;
    pageLabel?: string | undefined;
} & PeriodAlone, viewer: WbViewer, now: Date): TeamMoney | null;
