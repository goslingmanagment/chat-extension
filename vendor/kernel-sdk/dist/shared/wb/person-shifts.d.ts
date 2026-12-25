import type { TeamShiftQuality } from "./builders/teamShiftSales";
import { type PeopleWindow, type PeriodMeta, type PeriodShiftQuality, type PersonNow, type SummaryPerson } from "./people-summary";
import { type CountedSale, type ShownSaleKind } from "./sale-credit";
import { type OutsideSale, type PersonPiece } from "./shift-money";
import type { ShiftNumbersRow } from "./shift-numbers";
import type { WbRowSource } from "./rows";
import type { WbViewer } from "./types";
/**
 * A card's «Работа»: one login of a period out of the team's money of it. One rule for Hub's own read (apps/runtime
 * team-people-stats.ts) and for the answer made of the rows (builders/teamPersonShifts.ts). Pure; the moment is the window's.
 */
/** What a card is told from. */
export interface PersonWindow extends PeopleWindow {
    read: PeopleWindow["read"] & {
        /** Every look-in of the read, and the sales outside the shifts: one a look-in holds points at it (`visit`). */
        visits: readonly PersonPiece[];
        outside: readonly OutsideSale[];
        /** The first minute of each login that ever worked. */
        firstActivity: ReadonlyMap<number, Date>;
    };
}
/** A login as its card names it, its pages the ones the reader reaches. */
export interface CardLogin {
    userId: number;
    username: string;
    role: string;
    state: "active" | "invited" | "disabled";
    disabledAt: string | null;
    pages: string[];
}
export interface ShownSale {
    at: string;
    netMills: number;
    kind: ShownSaleKind;
    pageLabel: string;
    fanName: string | null;
}
export interface PersonShifts {
    meta: PeriodMeta;
    person: CardLogin;
    now: PersonNow;
    work: NonNullable<SummaryPerson["work"]>;
    previous: SummaryPerson["previous"];
    quality: PeriodShiftQuality;
    shifts: Array<{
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
        overlapNetMills: number;
        sales: number;
        perHourMills: number | null;
        quality: TeamShiftQuality;
        saleList: Array<ShownSale & {
            overlap: boolean;
        }>;
    }>;
    visits: Array<{
        date: string;
        startedAt: string;
        endedAt: string;
        workedMinutes: number;
        messages: number;
        salesNetMills: number;
        sales: number;
    }>;
    withoutShift: Array<ShownSale & {
        date: string;
    }>;
}
/** What a login is on its card: a deleted one reads as switched off. Pure. */
export declare function cardStateOf(login: {
    hasPassword: boolean;
    disabledAt: Date | null;
    deletedAt: Date | null;
}): Pick<CardLogin, "state" | "disabledAt">;
/** Whether the login worked or had money on the window's pages (its row, a look-in, a shift now). Pure. */
export declare function seenInWindow(window: PersonWindow, userId: number): boolean;
/** Whom the reader sees whatever they did in the period: the owner everyone, anyone else themselves and the people of their teams. Pure. */
export declare function seesLogin(rows: WbRowSource, viewer: WbViewer, userId: number): boolean;
export declare const shownSaleOf: (sale: CountedSale) => ShownSale;
/**
 * One login's card (`teamPersonShifts`) from the window: its row of `teamShiftSales`, its shifts with their sales and
 * numbers, its look-ins, its money with no shift; who of its person is on shift now. `live` — the numbers counted now
 * for it. Pure.
 */
export declare function personShiftsOf(window: PersonWindow, input: {
    userId: number;
    person: CardLogin;
    live?: ReadonlyMap<string, ShiftNumbersRow>;
}): PersonShifts;
