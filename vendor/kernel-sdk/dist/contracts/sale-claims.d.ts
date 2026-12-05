/**
 * Заявки и договорённости (ecosystem plan 2026-11-12, package G): a claim — a
 * statement of a handed-in report that touches another person — as a person
 * and the owner read it, and the kinds of the matters it opens. The routes are
 * routes-sale-claims.ts; the shift report carries the claims of its lines.
 */
import { z } from "zod";
/**
 * The kinds of package G's own matters, the server their one writer: the other side's notice «X записывает себе …» (`sale.claim`),
 * the owner's dispute of a sale (`sale.dispute`), the owner's old weekly line of sales nobody claimed (`sale.nobody_week`:
 * opened no more since 2026-11-26, a chatter's «моё» on such a sale counts at once; the pass only closes it),
 * a report's «мимо площадки» waiting for the owner (`off_platform.pending`), the decisions carried over from the ledger
 * that wait to be tied to a sale (`sale.decisions.unlinked`). Kept apart from MATTER_SERVER_KINDS (as the shift report's):
 * «Состояние» closes every open matter of those that its own pass did not find. An agent key may open none of them.
 */
export declare const SALE_CLAIM_MATTER_KINDS: readonly ["sale.claim", "sale.dispute", "sale.nobody_week", "off_platform.pending", "sale.decisions.unlinked", "sale.pot_offer", "sale.delivery_declined", "sale.delivery_stuck"];
export declare function isSaleClaimMatterKind(kind: string): boolean;
export declare const SALE_CLAIM_STATES: readonly ["asked", "agreed", "owner", "decided", "withdrawn"];
export declare const SALE_CLAIM_ANSWERS: readonly ["agree", "disagree"];
export declare const SALE_DISPUTE_OUTCOMES: readonly ["first", "second", "half", "nobody"];
/** «Закрыть без решения»: only a question carried over from the ledger whose people Hub could not tell. */
/**
 * `give`, `split` — by the people named in `shares` (the window's button names its person: review round 2, N1); `rule` —
 * the questions closed, the sale as the rule has it. `first`, `second`, `half` — a client before that: read by the same
 * sides the window shows, in its order.
 */
export declare const SALE_DISPUTE_OUTCOMES_WITH_DISMISS: readonly ["first", "second", "half", "nobody", "dismiss", "pot", "return", "give", "split", "rule"];
export declare const saleClaimStateEnum: z.ZodEnum<{
    owner: "owner";
    withdrawn: "withdrawn";
    asked: "asked";
    agreed: "agreed";
    decided: "decided";
}>;
export declare const saleClaimAnswerEnum: z.ZodEnum<{
    agree: "agree";
    disagree: "disagree";
}>;
/** One claim as a person reads it on their shift report, or the owner in a dispute. */
export declare const saleClaimSchema: z.ZodObject<{
    id: z.ZodNumber;
    kind: z.ZodEnum<{
        claim: "claim";
        imported: "imported";
        double: "double";
        question: "question";
    }>;
    transactionId: z.ZodNullable<z.ZodNumber>;
    pageLabel: z.ZodNullable<z.ZodString>;
    claimant: z.ZodNullable<z.ZodObject<{
        userId: z.ZodNumber;
        name: z.ZodString;
    }, z.core.$strip>>;
    statement: z.ZodNullable<z.ZodEnum<{
        mine: "mine";
        share: "share";
    }>>;
    note: z.ZodNullable<z.ZodString>;
    claimedAt: z.ZodString;
    side: z.ZodNullable<z.ZodObject<{
        userId: z.ZodNumber;
        name: z.ZodString;
    }, z.core.$strip>>;
    sideShiftId: z.ZodNullable<z.ZodNumber>;
    state: z.ZodEnum<{
        owner: "owner";
        withdrawn: "withdrawn";
        asked: "asked";
        agreed: "agreed";
        decided: "decided";
    }>;
    answer: z.ZodNullable<z.ZodEnum<{
        agree: "agree";
        disagree: "disagree";
    }>>;
    answerNote: z.ZodNullable<z.ZodString>;
    answeredAt: z.ZodNullable<z.ZodString>;
    escalatedWhy: z.ZodNullable<z.ZodEnum<{
        paid: "paid";
        silence: "silence";
        disagree: "disagree";
        appeal: "appeal";
        imported: "imported";
        double: "double";
        question: "question";
        no_side: "no_side";
    }>>;
    arbiterUntil: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    decision: z.ZodNullable<z.ZodObject<{
        outcome: z.ZodEnum<{
            second: "second";
            nobody: "nobody";
            imported: "imported";
            first: "first";
            half: "half";
            said: "said";
        }>;
        note: z.ZodNullable<z.ZodString>;
        decidedAt: z.ZodString;
    }, z.core.$strip>>;
    answerBy: z.ZodNullable<z.ZodString>;
    question: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
/** On the shift screen: the claims of the report's lines — incoming (someone claims what is yours) and outgoing (yours). */
export declare const shiftReportClaimSchema: z.ZodObject<{
    id: z.ZodNumber;
    kind: z.ZodEnum<{
        claim: "claim";
        imported: "imported";
        double: "double";
        question: "question";
    }>;
    transactionId: z.ZodNullable<z.ZodNumber>;
    pageLabel: z.ZodNullable<z.ZodString>;
    claimant: z.ZodNullable<z.ZodObject<{
        userId: z.ZodNumber;
        name: z.ZodString;
    }, z.core.$strip>>;
    statement: z.ZodNullable<z.ZodEnum<{
        mine: "mine";
        share: "share";
    }>>;
    note: z.ZodNullable<z.ZodString>;
    claimedAt: z.ZodString;
    side: z.ZodNullable<z.ZodObject<{
        userId: z.ZodNumber;
        name: z.ZodString;
    }, z.core.$strip>>;
    sideShiftId: z.ZodNullable<z.ZodNumber>;
    state: z.ZodEnum<{
        owner: "owner";
        withdrawn: "withdrawn";
        asked: "asked";
        agreed: "agreed";
        decided: "decided";
    }>;
    answer: z.ZodNullable<z.ZodEnum<{
        agree: "agree";
        disagree: "disagree";
    }>>;
    answerNote: z.ZodNullable<z.ZodString>;
    answeredAt: z.ZodNullable<z.ZodString>;
    escalatedWhy: z.ZodNullable<z.ZodEnum<{
        paid: "paid";
        silence: "silence";
        disagree: "disagree";
        appeal: "appeal";
        imported: "imported";
        double: "double";
        question: "question";
        no_side: "no_side";
    }>>;
    arbiterUntil: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    decision: z.ZodNullable<z.ZodObject<{
        outcome: z.ZodEnum<{
            second: "second";
            nobody: "nobody";
            imported: "imported";
            first: "first";
            half: "half";
            said: "said";
        }>;
        note: z.ZodNullable<z.ZodString>;
        decidedAt: z.ZodString;
    }, z.core.$strip>>;
    answerBy: z.ZodNullable<z.ZodString>;
    question: z.ZodNullable<z.ZodString>;
    direction: z.ZodEnum<{
        other: "other";
        incoming: "incoming";
        outgoing: "outgoing";
    }>;
    canAnswer: z.ZodBoolean;
    sale: z.ZodNullable<z.ZodObject<{
        kind: z.ZodString;
        occurredAt: z.ZodString;
        netMills: z.ZodNumber;
        fan: z.ZodObject<{
            fanRef: z.ZodNullable<z.ZodString>;
            name: z.ZodNullable<z.ZodString>;
            username: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type SaleClaim = z.infer<typeof saleClaimSchema>;
export type ShiftReportClaim = z.infer<typeof shiftReportClaimSchema>;
