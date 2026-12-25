import { type PeopleLogins } from "./people-logins";
import type { WbRowSource } from "./rows";
import { type CountedSale, type CreditedHome, type RuleFrom } from "./sale-credit";
import type { WireRow } from "./types";
import type { WorkOfRows } from "./work";
/**
 * What the shifts' money is counted of when it is counted of the rows (team-money.ts, own-stats-rows.ts). A sale's home is
 * written in its row, so nothing is settled here by who wrote last: the days before the screens count by the rule of whose
 * a sale is are counted of the tables (apps/runtime team-shift-sales.ts).
 */
/** What the money is counted by (the row of kind `dayPage` of no day). */
export interface MoneyRule {
    rule: RuleFrom;
    knownSince: number | null;
    logins: PeopleLogins;
    /** The first minute of each login that ever worked. */
    firstActivity: ReadonlyMap<number, Date>;
    /** Whether it is known whose the login is. */
    knows(userId: number): boolean;
}
/** Null — the screens do not count by the rule. Pure. */
export declare function moneyRuleOf(rows: WbRowSource): MoneyRule | null;
/** A sale of the rows with its home. */
export interface SaleOfRows {
    sale: CountedSale;
    home: CreditedHome;
}
/** The sale of a row; one the rule has not placed yet is nobody's meanwhile. Pure. */
export declare function saleOfRow({ i, p, x }: Pick<WireRow<"sale">, "i" | "p" | "x">): SaleOfRows;
/**
 * Every sale before `to` whose home may be on a work begun since `workFrom`, oldest first: a bought PPV waits for its
 * sender's next shift. Pure.
 */
export declare function creditedSales(rows: WbRowSource, rule: RuleFrom, workFrom: number, to: number): SaleOfRows[];
/** A period asked of the rows. */
export interface PeriodAlone {
    /**
     * Compared with nothing: the period before it may be of the days before the rule, which Hub alone counts, and this one is
     * told without waiting for that. The tab's own question; no route takes it.
     */
    alone?: true | undefined;
}
/**
 * Whether the rows may tell a period: with the one before it, both are of the rule's days; alone, it begins far enough after
 * the first of them that no sale of it can be a shift's of before. Pure.
 */
export declare const periodByRule: (rule: RuleFrom, period: {
    from: number;
    previousFrom: number;
}, alone: true | undefined) => boolean;
/**
 * Whether the rows know how to count this: every piece of work (ended after `from`) is the rule's, and whose every login of
 * the works and of the shares is. Pure.
 */
export declare function countedByRule({ rule, knows }: MoneyRule, works: readonly Pick<WorkOfRows, "userId" | "work">[], sales: readonly SaleOfRows[], from?: number): boolean;
