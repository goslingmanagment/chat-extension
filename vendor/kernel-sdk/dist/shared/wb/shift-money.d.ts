import { type WbTeamShift } from "./builders/teamShifts";
import { type PeopleLogins } from "./people-logins";
import { type CountedSale, type CreditedHome, type HomeCredit, type OutsideHome, type RuleFrom, type ShownSaleKind } from "./sale-credit";
import { type ComputedWork } from "./work";
/** A period's shifts and their money. */
export interface ShiftTotals {
    shifts: number;
    workedMinutes: number;
    salesNetMills: number;
    sales: number;
    perHourMills: number | null;
}
export interface ShiftsDay {
    date: string;
    salesNetMills: number;
    shifts: number;
    workedMinutes: number;
}
export interface ChatterShiftsMoney extends ShiftTotals {
    userId: number;
    username: string;
    overlapNetMills: number;
    previous: ShiftTotals | null;
    daily: ShiftsDay[];
}
export interface TeamShiftWithMoney extends WbTeamShift {
    date: string;
    salesNetMills: number;
    overlapNetMills: number;
    sales: number;
}
export interface TeamShiftsMoney {
    from: string;
    to: string;
    knownSince: string | null;
    team: ShiftTotals & {
        daily: ShiftsDay[];
    };
    previous: ShiftTotals | null;
    chatters: ChatterShiftsMoney[];
    shifts: TeamShiftWithMoney[];
}
/** The lines of «вне смен»; the last four — with the rule alone. */
export interface OutsideLines {
    visitsNetMills: number;
    nobodyNetMills: number;
    personNetMills?: number | undefined;
    potNetMills?: number | undefined;
    waitingNetMills?: number | undefined;
    decideNetMills?: number | undefined;
}
export interface OutsideMoney extends OutsideLines {
    daily: Array<OutsideLines & {
        date: string;
    }>;
    pages: Array<OutsideLines & {
        pageLabel: string;
    }>;
    sales: Array<{
        at: string;
        pageLabel: string;
        fanName: string | null;
        kind: ShownSaleKind;
        netMills: number;
        visitBy: string | null;
        home?: OutsideHome | undefined;
    }>;
}
/** One person's piece of work, with whose it is. */
export interface PersonPiece {
    userId: number;
    username: string;
    work: ComputedWork;
}
/** `S` — the sale as its reader has it: the rule reads a `CountedSale` and hands it back whole. */
export interface HeldShift<S extends CountedSale = CountedSale> extends PersonPiece {
    /** The sales the shift holds (`workHoldsSale`), oldest first. */
    held: readonly S[];
}
/** The sales a piece of work holds, from all the sales sorted by time. Pure. */
export declare function salesOfWork<S extends CountedSale>(work: ComputedWork, sales: readonly S[]): S[];
/** The sales two people's shifts hold: whose they are needs who last wrote to the fan. Pure. */
export declare function contestedSales<S extends CountedSale>(shifts: readonly HeldShift<S>[]): S[];
/** The sales of [from, to) no shift holds, oldest first: `shifts` — everyone's, with what each holds. Pure. */
export declare function salesNoShiftHolds<S extends CountedSale>(input: {
    from: number;
    to: number;
    sales: readonly S[];
    shifts: readonly HeldShift[];
}): S[];
/** The look-ins whose pages and time hold the sale (`workHoldsSale`); it is theirs only if its person last wrote to the fan. Pure. */
export declare function visitsAround(visits: readonly PersonPiece[], sale: CountedSale): PersonPiece[];
/**
 * Where a sale no shift holds went: to a look-in whose person was the last to
 * write to the fan (as a visit's sales, `salesHeldBy`; of several, the
 * earliest), or nobody. `lastWriters` — of the sales a look-in is around. Pure.
 */
export declare function settleOutsideShifts<S extends CountedSale>(sales: readonly S[], visits: readonly PersonPiece[], lastWriters: ReadonlyMap<number, number>): Array<{
    sale: S;
    visit: PersonPiece | null;
}>;
/** The window's money outside shifts, by Moscow day of the sale and by page, and each sale. Pure. */
export declare function outsideMoney(settled: ReadonlyArray<{
    sale: CountedSale;
    visit: PersonPiece | null;
}>, dates: readonly string[]): OutsideMoney;
/** Money per worked hour; null without worked time. Pure. */
export declare function perHour(netMills: number, minutes: number): number | null;
/**
 * The Moscow day a person's shift is counted on, on every screen: the day holding most of it (`dayOfWork`); the
 * person's first shift Hub has, begun within an hour of the first minute Hub heard of them (`firstActivityAt`), by its
 * start — it began before Hub heard of them, so most of what Hub saw says nothing of its day. Pure.
 */
export declare function dayOfShift(work: {
    startedAt: number;
    endedAt: number;
}, firstActivityAt: number | null | undefined): string;
/**
 * Whose a sale of the chatter's shift is, by who else's shifts hold it and who
 * last wrote to its fan (null — nobody we know of): the chatter's, a colleague's,
 * or both of theirs. Pure.
 */
export declare function settleSale<T extends number | string>(userId: T, others: readonly T[], lastWriter: T | null): "mine" | "theirs" | "both";
/**
 * The one of a person's own shifts that counts a sale several of them hold (two logins of the person on one page at
 * once, `oldSettlementOf` giving it to the person): the shift of the login that wrote last to the fan, else an old one
 * (the rule does not count it: `ruled` false) before a ruled one, the earliest first (then the lower login) — as «Смены»
 * and «Разбор смены» settle it by login, where the old shift of a login nobody else wrote over keeps the sale and the
 * ruled one counts nothing of it. The person's money counts a sale once. Pure.
 */
export declare function ownHolderOf<W extends {
    userId: number;
    startedAt?: number;
    ruled?: boolean;
}>(holders: readonly W[], lastWriter: number | null): W | undefined;
/** A shift holding a sale (`workHoldsShiftSale`): its login, whether the rule counts it, its start. */
export interface SaleHolder {
    userId: number;
    ruled: boolean;
    startedAt?: number;
}
/**
 * Whose a sale shifts hold is, decided once for the sale by PERSON (`personOf`; absent — each login its own person), the
 * one decision of a person's old rows and of what a ruled row does not count again. A person keeps it (`of`) when no other
 * person's shift holds it, when they wrote last to its fan by any of their logins, or when the last writer is none of
 * the holders (`both`); another person wrote last — `theirs`. Of the shifts of a person who keeps it, ONE counts it
 * (`keeperOf`, `ownHolderOf`): the login's that wrote last, else an old one before a ruled one, so two logins of one
 * person on both sides of the switch count it once, on the shift «Смены» and «Разбор смены» give it to. `oldCounts` — an
 * old shift is a keeper: the rule credits nothing of the sale (a sale an old shift counts is not counted again by a ruled
 * one). Pure.
 */
export declare function oldSettlementOf<H extends SaleHolder>(holders: readonly H[], lastWriter: number | null, personOf?: (userId: number) => string): {
    of: (userId: number) => "mine" | "theirs" | "both";
    keeperOf: (userId: number) => H | undefined;
    oldCounts: boolean;
};
/**
 * Whether an old shift (one the rule does not count) counts a sale its shifts hold (`oldSettlementOf`): then a ruled
 * shift does not count it again. Pure.
 */
export declare function oldShiftCounts(holders: readonly SaleHolder[], lastWriter: number | null, personOf?: (userId: number) => string): boolean;
/**
 * The window of `days` Moscow days ending on `until` (default today; at most the
 * days that keep today inside it), cut at `now` — the one window of contracts'
 * `ownShiftsWindow` — and the one before it: the same days earlier, cut at the
 * same point — this week so far against last week up to the same hour, never
 * against all of it. Pure.
 */
export declare function shiftSalesWindow(input: {
    days: number;
    now: Date;
    until?: string | undefined;
}): {
    from: number;
    to: number;
    previousFrom: number;
    previousTo: number;
    /** The window goes on (cut at `now`): the one before is cut at the same point; else both are whole. */
    sameTime: boolean;
    dates: string[];
};
/**
 * The screens' view of the one rule for `teamShiftMoney`: from `from` on (sale-rule-screens.ts), a shift's money is
 * what `homes` credit it. `sales` — every sale a home may credit to a shift of the read, by id (read back by the PPV's
 * wait); `visits` — everyone's look-ins, for the homes that are theirs; `logins` — whose each login is (absent — each
 * login its own person).
 */
export interface RuledShiftsInput<S extends CountedSale = CountedSale> {
    rule: RuleFrom;
    homes: ReadonlyMap<number, CreditedHome>;
    sales: ReadonlyMap<number, S>;
    visits: readonly PersonPiece[];
    logins?: PeopleLogins | undefined;
}
/** A shift's money as the screen counts it. */
export interface ShiftMoney<S extends CountedSale = CountedSale> extends HeldShift<S> {
    /** In the window (else the one before). */
    current: boolean;
    date: string;
    /** Counted by the rule (`ruledWork`); else by the old count. */
    ruled: boolean;
    /** The sales it counts, each with its share of the net (the whole net but a split's). */
    own: S[];
    salesNetMills: number;
    overlapNetMills: number;
    /** Of `own`, the sales that count for another person's shift too (neither wrote last): the old count only. */
    overlapIds: ReadonlySet<number>;
}
/** What the rule credits for «Смены» (`ruledCredits`). */
export interface RuledCredits<S extends CountedSale = CountedSale> {
    /** The sales an old shift counts (`oldSettlementOf`: an old shift is its person's keeper): the rule credits nothing of them. */
    oldCounted: Set<number>;
    /** Each ruled shift's credits, each sale with its share of the net. */
    credits: Map<HeldShift<S>, S[]>;
    /** The sales a ruled shift is credited a share of. */
    credited: Set<number>;
    /** Every sale with a home but those an old shift counts: whom and what its home credits (`homeCredit`). */
    homes: Map<number, HomeCredit<PersonPiece>>;
}
/**
 * Of the old shifts' sales, the ones they count (`oldCounts`: an old shift is its person's keeper, `oldSettlementOf`), and
 * of the rule's homes whom and what each credits (`homeCredit`, on everyone's ruled shifts and look-ins) — the sales an
 * old shift counts aside. Pure.
 */
export declare function ruledCredits<S extends CountedSale>(input: {
    shifts: readonly HeldShift<S>[];
    ruled: (shift: HeldShift<S>) => boolean;
    oldCounts: (sale: S) => boolean;
    rule: RuledShiftsInput<S>;
}): RuledCredits<S>;
/** A login's money the rule gives its person with no work to hold it (`ownMoneyShares`), on the sale's day. */
export interface WithoutShiftCredit {
    userId: number;
    day: string;
    /** The sale with the share's mills as its net. */
    sale: CountedSale;
}
/** Every share of the read the rule gives a person with no work of theirs to hold it. Pure. */
export declare function withoutShiftCredits(homes: ReadonlyMap<number, HomeCredit<PersonPiece>>, rule: RuledShiftsInput): WithoutShiftCredit[];
/**
 * The team's money from its shifts in the window (`shiftSalesWindow`) and the one
 * before. `shifts` — everyone's shifts read since a day before the window before,
 * any order; `lastWriters` — who last wrote to the fan of each contested sale;
 * `firstActivity` — everyone's first minute Hub has; `rule` — the one rule's homes
 * from the switch's day on (absent — off: the old count throughout). Pure.
 */
export declare function teamShiftMoney(input: TeamShiftMoneyInput): TeamShiftsMoney;
export interface TeamShiftMoneyInput<S extends CountedSale = CountedSale> {
    days: number;
    now: Date;
    until?: string | undefined;
    shifts: readonly HeldShift<S>[];
    lastWriters: ReadonlyMap<number, number>;
    firstActivity: ReadonlyMap<number, Date>;
    rule?: RuledShiftsInput<S> | undefined;
    /**
     * Whose each login is (`PeopleLogins.personOf`): a sale two logins of one person hold (both on a page at once, before
     * the rule) is that person's once (`oldSettlementOf`). Absent — the rule's logins, else each login its own person.
     */
    personOf?: ((userId: number) => string) | undefined;
    /** The first minute of anybody's work Hub has, for a reader who has not everyone's; absent — of `firstActivity`. */
    knownSince?: number | null | undefined;
}
/** `teamShiftMoney` and each shift's money behind it, and what the rule credits. Pure. */
export declare function teamShiftMoneyOf<S extends CountedSale>(input: TeamShiftMoneyInput<S>): {
    result: TeamShiftsMoney;
    money: ShiftMoney<S>[];
    credits: RuledCredits<S>;
    /** The current window's money of logins with no work to hold it (`withoutShiftCredits`). */
    withoutShift: WithoutShiftCredit[];
};
/** A sale of the window, or its part, outside the shifts' money, with the line it is shown on. */
export interface OutsideSale {
    /** The sale; its net — the part on this line (a split's share). */
    sale: CountedSale;
    home: OutsideHome;
    /** A look-in's person; a person's with no work to hold it: their name. */
    visitBy: string | null;
    /** With `home` `visit`: the look-in that holds it. */
    visit?: PersonPiece | undefined;
}
/**
 * Whether the rule places a sale outside the shifts (`outsideByRule`): it has a home, and it is of the switch's day or
 * later, held by a ruled shift, or credited to one. Any other is the old way's. Pure.
 */
export declare function placedByRule(sale: CountedSale, input: {
    rule: RuleFrom;
    credits: Pick<RuledCredits, "credited" | "homes">;
    heldByRuled: ReadonlySet<number>;
}): boolean;
/**
 * The window's sales outside the shifts' money with the rule on. One the rule places — of the switch's day or later,
 * held by a ruled shift, or credited to one — is where its home puts each part (`homeCredit`) that is no person's
 * shift: a look-in, a person with no work to hold it (by name), the pot, a PPV waiting for its sender, the owner's
 * decision, nobody (the rest of a «моё» below the net too). Any other as before: no shift holds it, a look-in's when its
 * person last wrote, else nobody's (`oldWay`, the old settling of the window's unheld sales). A sale an old shift
 * counts is never here, nor a part on a person's shift (counted on it, in its own window). Pure.
 */
export declare function outsideByRule(input: {
    from: number;
    to: number;
    sales: readonly CountedSale[];
    rule: RuledShiftsInput;
    oldWay: ReadonlyArray<{
        sale: CountedSale;
        visit: PersonPiece | null;
    }>;
    /** What the rule credits (`ruledCredits`). */
    credits: Pick<RuledCredits, "oldCounted" | "credited" | "homes">;
    /** The sales a ruled shift holds. */
    heldByRuled: ReadonlySet<number>;
}): OutsideSale[];
/** `outsideMoney` with the rule's lines beside the look-ins and nobody's: the pot, a PPV waiting, the owner's decision. Pure. */
export declare function outsideMoneyByRule(settled: readonly OutsideSale[], dates: readonly string[]): OutsideMoney;
