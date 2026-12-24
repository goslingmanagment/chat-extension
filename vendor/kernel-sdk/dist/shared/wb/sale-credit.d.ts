import type { PeopleLogins } from "./people-logins";
import { type ComputedWork } from "./work";
/** How long a chatter's bought PPV waits for its sender's next shift (owner, 2026-11-08). */
export declare const SALE_PPV_WAIT_MS: number;
/** The first Moscow day the rule of whose a sale is places sales of: an earlier one has no home (apps/runtime sale-rule.ts `SALE_RULE.since`). */
export declare const SALE_RULE_SINCE_DAY = "2026-11-02";
/** A sale as the screens count it. */
export interface CountedSale {
    transactionId: number;
    pageId: number;
    pageLabel: string;
    fanRef: string | null;
    fanName: string | null;
    /** The transaction's canonical type. */
    kind: string;
    /** What is counted of it: the whole net, or a share's part. */
    netMills: number;
    occurredAt: Date;
}
/** A sale's kind as the screens name it (contracts `CHATTER_SALE_KINDS`). */
export type ShownSaleKind = "ppv" | "tip" | "subscription" | "post";
/** A sale's kind as the screens name it, from the transaction's canonical type. Pure. */
export declare function saleKindOf(canonicalType: string): ShownSaleKind;
/** The sales' net, mills. Pure. */
export declare const netOf: (sales: readonly Pick<CountedSale, "netMills">[]) => number;
/**
 * The Moscow day a sale is reported on when no work of a person holds it (the owner gave it to someone with no shift
 * then): the report date of its instant, its Moscow day. Pure.
 */
export declare const reportDateOfSale: (at: number) => string;
/** The Moscow day a piece of work belongs to. Pure. */
export declare function dayOfWork(work: {
    startedAt: number;
    endedAt: number;
}): string;
/** Whether a sale is in this piece of work's money. Pure. */
export declare function workHoldsSale(work: Pick<ComputedWork, "salesSince" | "endedAt">, sale: {
    pageLabel: string;
    at: number;
}): boolean;
/** Whether a sale is in this piece of work's money: `workHoldsSale` on the sale's page and time. Pure. */
export declare const workHoldsShiftSale: (work: Pick<ComputedWork, "salesSince" | "endedAt">, sale: Pick<CountedSale, "pageLabel" | "occurredAt">) => boolean;
/** A sale's home, as far as whom it credits goes. */
export interface CreditedHome {
    /** shift, visit, pot, waiting, decide, nobody, before_rule, unknown (apps/runtime sale-rule.ts). */
    kind: string;
    /**
     * A shift or look-in home's shares; the person's work as the rule named it (`<userId>:<startedAt ISO>`). `day` — a
     * delivered share's own day: it is the person's money of that day, whatever work held the sale. `counted` — the date of
     * the report that counted a delivered share: it stays on the shift holding it when that shift's report is the one (its
     * report day); else it is the person's money of that day (`homeCredit`).
     */
    shares: ReadonlyArray<{
        userId: number;
        workRef: string | null;
        mills: number;
        day?: string;
        counted?: string;
    }>;
}
/** From when the screens count by the rule. */
export interface RuleFrom {
    /** The first Moscow day (YYYY-MM-DD) the screens count by the rule. */
    from: string;
}
/** How far before the switch a sale can still land on a ruled shift: the PPV's wait for its sender, and a day. */
export declare const RULED_SALES_LEAD_MS: number;
/** The first instant a sale whose home may be a ruled work can have. Pure. */
export declare const ruledSalesFrom: (rule: RuleFrom) => number;
/** Whether the rule counts a work: a shift from its report date, a look-in from its day. Pure. */
export declare function ruledWork(rule: RuleFrom | null | undefined, work: {
    kind: "shift" | "visit";
    startedAt: number;
    endedAt: number;
}): boolean;
/** Whether a sale no shift counts is the rule's to place: one of the switch's day or later. Pure. */
export declare const ruledSale: (rule: RuleFrom | null | undefined, sale: Pick<CountedSale, "occurredAt">) => boolean;
/** The pieces of work by login, for `homeCredit`. Pure. */
export declare function piecesByUser<P extends {
    userId: number;
}>(pieces: readonly P[]): Map<number, P[]>;
/**
 * Where «вне смен» shows what the rule gives no person's shift: a look-in's, the person's with no work of theirs to
 * hold it (`person`: the owner gave it to someone who had no shift then), the page's pot, a PPV waiting for its sender,
 * the owner's decision, nobody's.
 */
export declare const OUTSIDE_HOMES: readonly ["visit", "person", "pot", "waiting", "decide", "nobody"];
export type OutsideHome = (typeof OUTSIDE_HOMES)[number];
/** A person's shift or look-in a share may land on, as the screen computed it. */
export interface CreditPiece {
    userId: number;
    work: Pick<ComputedWork, "kind" | "startedAt" | "endedAt" | "salesSince">;
}
/** One share of a person's home and where it lands. */
export interface ShareCredit<P> {
    /** The login the share names. */
    userId: number;
    /** Its person (`PeopleLogins.personOf`). */
    person: string;
    /**
     * The person's work that holds it: the work the rule named, else (it named none) their shift holding the sale by any
     * of their logins. null with `elsewhere` false — no work of theirs counts it (the owner gave it to someone who had no
     * shift then, or the rule named a work the screens' cut does not count): the person's own money of `day`, «вне смен»
     * with their name. null with `elsewhere` — the rule named a work this read does not have (another window's): not
     * this read's.
     */
    piece: P | null;
    elsewhere: boolean;
    /** The sale's report day (`reportDateOfSale`): where a share with no work counts. */
    day: string;
    mills: number;
}
/** Whom and what a home credits. */
export interface HomeCredit<P> {
    /** A person's home (a shift or a look-in): each share and where it lands. */
    shares: Array<ShareCredit<P>>;
    /** What no person takes: a home that names no person, whole (its line); the rest of a «моё» below the net (nobody's). */
    outside: {
        line: OutsideHome;
        mills: number;
    } | null;
    /** The old count has the sale (an old shift counts it, the switch's first days): the rule credits nothing of it. */
    old: boolean;
}
/**
 * Whom and what a sale's home credits — the one answer every screen counts by («Смены», a person's statistics, the
 * shift review, the morning report): per share, its person, the piece of work of theirs that holds it and its mills;
 * the rest no person takes. Shares, the rest and the old count add up to the net to the mill.
 *
 * `pieces` — the read's works by login; `counts` — whether the rule counts a work (the screens' cut, `ruledWork`; a work
 * it does not count takes nothing: its share is the person's own with no work); `oldCounted` — an old shift counts the
 * sale. The morning report passes no cut: a sale waiting for the owner waits whatever a screen's old count shows. Pure.
 */
export declare function homeCredit<P extends CreditPiece>(input: {
    home: CreditedHome;
    sale: Pick<CountedSale, "pageLabel" | "occurredAt" | "netMills">;
    pieces: ReadonlyMap<number, readonly P[]>;
    logins: PeopleLogins;
    counts?: (piece: P) => boolean;
    oldCounted?: boolean;
}): HomeCredit<P>;
/**
 * The shares of a home that are their person's own money of the sale's day: no work of theirs counts them, and the sale
 * is the rule's by its day (the switch's day or later — a day before it keeps the old count). The same on every screen:
 * a person's row in «Смены», their statistics, the review of their shift that day. Pure.
 */
export declare function ownMoneyShares<P>(rule: RuleFrom | null | undefined, sale: Pick<CountedSale, "occurredAt">, credit: HomeCredit<P>): Array<ShareCredit<P>>;
/** Result of landing a share onto a person's work (shared by screens `homeCredit` and `sale_homes` `saleHomeRowOf`). */
export type LandedShare<P> = {
    kind: "shift";
    piece: P;
    elsewhere: false;
} | {
    kind: "visit";
    piece: P;
    elsewhere: false;
} | {
    kind: "holding_shift";
    piece: P;
    elsewhere: false;
} | {
    kind: "sale_day";
    piece: null;
    elsewhere: false;
} | {
    kind: "unresolved";
    piece: null;
    elsewhere: true;
};
/**
 * Where a share lands — ONE pure rule shared by screens (`homeCredit`) and computed homes (`saleHomeRowOf`):
 * - Named `workRef` (`<userId>:<startedAt>`): take the login from `workRef`, verify that login belongs to the share's
 *   person (`logins.personOf`), and find the work of that login at that start (exact start, else containing it — a
 *   look-in that joined a shift moved its start earlier). If the login does not belong to the person or the work is not
 *   found in `pieces`: `unresolved` (`elsewhere: true`, `reportDate: null` in `sale_homes`).
 * - Unnamed `workRef` (`null`, e.g. owner decision/claim naming a login with no work holding the sale): search every
 *   login of the share's person (own login first, then their other logins) for a shift holding the sale ->
 *   `holding_shift`; none -> `sale_day` (proven share without work).
 */
export declare function landShare<P extends CreditPiece>(share: {
    userId: number;
    workRef: string | null;
}, sale: Pick<CountedSale, "pageLabel" | "occurredAt">, pieces: ReadonlyMap<number, readonly P[]>, logins: PeopleLogins): LandedShare<P>;
