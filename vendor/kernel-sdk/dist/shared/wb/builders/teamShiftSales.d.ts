import type { WbBuilder } from "../builder";
import type { PeriodAlone } from "../money-rows";
import { type WeeklyPace } from "../rules/weekly-pace";
import type { OutsideMoney, TeamShiftsMoney, TeamShiftWithMoney } from "../shift-money";
import { type ShiftNumbersShown } from "../shift-numbers";
export interface WbTeamShiftSalesQuery extends PeriodAlone {
    days: number;
    until?: string | undefined;
    pageLabel?: string | undefined;
    with?: "numbers" | undefined;
}
/** Of the whole shift on the reader's pages, whatever page is asked. */
export interface TeamShiftQuality {
    status: "stored" | "live" | "pending";
    value: ShiftNumbersShown | null;
}
interface WbTeamShiftSales extends Omit<TeamShiftsMoney, "shifts"> {
    shifts: Array<TeamShiftWithMoney & {
        quality?: TeamShiftQuality | undefined;
    }>;
    outside: OutsideMoney;
    ruleFrom?: string | undefined;
    weeklyPace?: WeeklyPace | undefined;
    serverNow: string;
}
/**
 * The team's shifts of the window with their money, and what is outside them; beside the last seven days of every page, for
 * the owner, how the week goes against each chatter's guide. Null — the rows do not know (`teamMoneyFromRows`).
 */
export declare const teamShiftSalesBuilder: WbBuilder<WbTeamShiftSalesQuery, WbTeamShiftSales | null>;
export {};
