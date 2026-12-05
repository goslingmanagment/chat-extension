/**
 * Chargebacks and refunds as facts (0454, `payment_reversals`): what the owner's review answers, and the risk a fan's
 * past reversals put on a chat, as every screen that names a fan reads it. One event per platform report; its money
 * stays a row of `transactions` beside the sale.
 */
import { z } from "zod";
/**
 * A fan who took money back before (a chargeback on OnlyFans, a refund on Fansly), across the pages a viewer may know
 * of: how many such events, how many on this page, whether there are others elsewhere, the latest one's day and which
 * kind leads (a chargeback over a refund). Never an amount, never another page's name: the chat's warning, not the
 * money. Null on a screen — nothing known of the fan.
 */
export declare const chargebackRiskSummarySchema: z.ZodObject<{
    count: z.ZodNumber;
    onThisPageCount: z.ZodNumber;
    onOtherPages: z.ZodBoolean;
    lastAt: z.ZodNullable<z.ZodString>;
    kind: z.ZodEnum<{
        chargeback: "chargeback";
        refund: "refund";
    }>;
}, z.core.$strip>;
export type ChargebackRiskSummary = z.infer<typeof chargebackRiskSummarySchema>;
export declare const paymentReversalIdParamsSchema: z.ZodObject<{
    id: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
/** The owner looked at a chargeback or a refund («Проверено»): the event says so, its matter in «Ждут вас» is resolved. */
export declare const paymentReversalAckResponseSchema: z.ZodObject<{
    event: z.ZodObject<{
        id: z.ZodNumber;
        state: z.ZodEnum<{
            linked: "linked";
            sale_not_counted: "sale_not_counted";
            unresolved: "unresolved";
            unlinked: "unlinked";
            merged: "merged";
            voided: "voided";
        }>;
        acknowledgedAt: z.ZodString;
    }, z.core.$strip>;
    matter: z.ZodObject<{
        key: z.ZodString;
        transition: z.ZodEnum<{
            closed: "closed";
            unchanged: "unchanged";
            absent: "absent";
        }>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type PaymentReversalAckResponse = z.infer<typeof paymentReversalAckResponseSchema>;
