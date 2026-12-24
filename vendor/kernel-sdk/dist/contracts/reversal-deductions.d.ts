/**
 * Chargeback and refund clawback decisions (0456, `reversal_deductions`):
 * - Workboard owner queue (`GET /api/v1/reversal-deductions`) and live Ledger pay preview (`POST /api/v1/reversal-deductions/quote`);
 * - Owner decision write (`POST /api/v1/reversal-deductions/decide`) — batch by fan/shift or individual/partial per target;
 * - Ledger snapshot (`GET /api/v1/agent/reversal-deductions`, `read:money`, `ETag` / 304);
 * - Shared sale reversal status badge for `SaleChain` and `ShiftReportRow`.
 *
 * Hub keeps only base in integer mills; rates and pay are computed exclusively by Ledger.
 */
import { z } from "zod";
export declare const REVERSAL_DEDUCTION_TARGETS: readonly ["person", "pot", "agency"];
export declare const REVERSAL_DEDUCTION_STATES: readonly ["active", "cancelled"];
export declare const REVERSAL_DEDUCTION_MODES: readonly ["deduct", "agency"];
/** Compact reversal status badge shown on a sale row and in SaleChain (shift sum stays intact). */
export declare const saleReversalStatusSchema: z.ZodObject<{
    reversalId: z.ZodNumber;
    kind: z.ZodEnum<{
        chargeback: "chargeback";
        refund: "refund";
    }>;
    status: z.ZodEnum<{
        pending: "pending";
        agency: "agency";
        deducted: "deducted";
    }>;
    fanName: z.ZodNullable<z.ZodString>;
    deductedBaseMills: z.ZodNumber;
}, z.core.$strip>;
export type SaleReversalStatus = z.infer<typeof saleReversalStatusSchema>;
export declare const reversalDeductionsQueueQuerySchema: z.ZodObject<{
    state: z.ZodDefault<z.ZodEnum<{
        pending: "pending";
        all: "all";
        decided: "decided";
    }>>;
    person: z.ZodOptional<z.ZodString>;
    eventId: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const reversalDeductionQuoteSchema: z.ZodObject<{
    bookedBaseMills: z.ZodNumber;
    rate: z.ZodNumber;
    tabModel: z.ZodString;
    wantMills: z.ZodNumber;
    dayPaid: z.ZodBoolean;
    paidByDocs: z.ZodArray<z.ZodNumber>;
    departed: z.ZodBoolean;
    balanceMills: z.ZodNumber;
    capMills: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>;
export type ReversalDeductionQuote = z.infer<typeof reversalDeductionQuoteSchema>;
export declare const reversalDeductionTargetItemSchema: z.ZodObject<{
    target: z.ZodEnum<{
        pot: "pot";
        person: "person";
    }>;
    personId: z.ZodNullable<z.ZodNumber>;
    personCode: z.ZodNullable<z.ZodString>;
    personName: z.ZodNullable<z.ZodString>;
    personDeparted: z.ZodBoolean;
    reportDate: z.ZodNullable<z.ZodString>;
    shiftId: z.ZodNullable<z.ZodNumber>;
    shiftComment: z.ZodNullable<z.ZodString>;
    potId: z.ZodNullable<z.ZodNumber>;
    potCode: z.ZodNullable<z.ZodString>;
    potName: z.ZodNullable<z.ZodString>;
    potState: z.ZodNullable<z.ZodEnum<{
        closed: "closed";
        open: "open";
    }>>;
    countedBaseMills: z.ZodNumber;
    departedShareMills: z.ZodNumber;
    maxBaseMills: z.ZodNumber;
    activeDeductionId: z.ZodNullable<z.ZodNumber>;
    activeBaseMills: z.ZodNullable<z.ZodNumber>;
    absorbedMills: z.ZodNumber;
    outstandingMills: z.ZodNumber;
    quote: z.ZodNullable<z.ZodObject<{
        bookedBaseMills: z.ZodNumber;
        rate: z.ZodNumber;
        tabModel: z.ZodString;
        wantMills: z.ZodNumber;
        dayPaid: z.ZodBoolean;
        paidByDocs: z.ZodArray<z.ZodNumber>;
        departed: z.ZodBoolean;
        balanceMills: z.ZodNumber;
        capMills: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type ReversalDeductionTargetItem = z.infer<typeof reversalDeductionTargetItemSchema>;
export declare const reversalDeductionEventSchema: z.ZodObject<{
    reversalId: z.ZodNumber;
    transactionId: z.ZodNumber;
    pageId: z.ZodNumber;
    pageLabel: z.ZodString;
    modelSlug: z.ZodString;
    modelName: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
    }>;
    kind: z.ZodEnum<{
        chargeback: "chargeback";
        refund: "refund";
    }>;
    saleKind: z.ZodString;
    saleOccurredAt: z.ZodString;
    saleGrossMills: z.ZodNumber;
    saleNetMills: z.ZodNumber;
    reversedAt: z.ZodNullable<z.ZodString>;
    firstSeenAt: z.ZodString;
    isHistorical: z.ZodBoolean;
    fanRef: z.ZodNullable<z.ZodString>;
    fanName: z.ZodNullable<z.ZodString>;
    fanUsername: z.ZodNullable<z.ZodString>;
    customOrderCode: z.ZodNullable<z.ZodString>;
    customOrderState: z.ZodNullable<z.ZodString>;
    pending: z.ZodBoolean;
    mode: z.ZodEnum<{
        pending: "pending";
        deduct: "deduct";
        agency: "agency";
    }>;
    decidedAt: z.ZodNullable<z.ZodString>;
    targets: z.ZodArray<z.ZodObject<{
        target: z.ZodEnum<{
            pot: "pot";
            person: "person";
        }>;
        personId: z.ZodNullable<z.ZodNumber>;
        personCode: z.ZodNullable<z.ZodString>;
        personName: z.ZodNullable<z.ZodString>;
        personDeparted: z.ZodBoolean;
        reportDate: z.ZodNullable<z.ZodString>;
        shiftId: z.ZodNullable<z.ZodNumber>;
        shiftComment: z.ZodNullable<z.ZodString>;
        potId: z.ZodNullable<z.ZodNumber>;
        potCode: z.ZodNullable<z.ZodString>;
        potName: z.ZodNullable<z.ZodString>;
        potState: z.ZodNullable<z.ZodEnum<{
            closed: "closed";
            open: "open";
        }>>;
        countedBaseMills: z.ZodNumber;
        departedShareMills: z.ZodNumber;
        maxBaseMills: z.ZodNumber;
        activeDeductionId: z.ZodNullable<z.ZodNumber>;
        activeBaseMills: z.ZodNullable<z.ZodNumber>;
        absorbedMills: z.ZodNumber;
        outstandingMills: z.ZodNumber;
        quote: z.ZodNullable<z.ZodObject<{
            bookedBaseMills: z.ZodNumber;
            rate: z.ZodNumber;
            tabModel: z.ZodString;
            wantMills: z.ZodNumber;
            dayPaid: z.ZodBoolean;
            paidByDocs: z.ZodArray<z.ZodNumber>;
            departed: z.ZodBoolean;
            balanceMills: z.ZodNumber;
            capMills: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    contentHash: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ReversalDeductionEvent = z.infer<typeof reversalDeductionEventSchema>;
export declare const reversalDeductionsQueueResponseSchema: z.ZodObject<{
    rev: z.ZodNumber;
    quoteAvailable: z.ZodBoolean;
    events: z.ZodArray<z.ZodObject<{
        reversalId: z.ZodNumber;
        transactionId: z.ZodNumber;
        pageId: z.ZodNumber;
        pageLabel: z.ZodString;
        modelSlug: z.ZodString;
        modelName: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
        }>;
        kind: z.ZodEnum<{
            chargeback: "chargeback";
            refund: "refund";
        }>;
        saleKind: z.ZodString;
        saleOccurredAt: z.ZodString;
        saleGrossMills: z.ZodNumber;
        saleNetMills: z.ZodNumber;
        reversedAt: z.ZodNullable<z.ZodString>;
        firstSeenAt: z.ZodString;
        isHistorical: z.ZodBoolean;
        fanRef: z.ZodNullable<z.ZodString>;
        fanName: z.ZodNullable<z.ZodString>;
        fanUsername: z.ZodNullable<z.ZodString>;
        customOrderCode: z.ZodNullable<z.ZodString>;
        customOrderState: z.ZodNullable<z.ZodString>;
        pending: z.ZodBoolean;
        mode: z.ZodEnum<{
            pending: "pending";
            deduct: "deduct";
            agency: "agency";
        }>;
        decidedAt: z.ZodNullable<z.ZodString>;
        targets: z.ZodArray<z.ZodObject<{
            target: z.ZodEnum<{
                pot: "pot";
                person: "person";
            }>;
            personId: z.ZodNullable<z.ZodNumber>;
            personCode: z.ZodNullable<z.ZodString>;
            personName: z.ZodNullable<z.ZodString>;
            personDeparted: z.ZodBoolean;
            reportDate: z.ZodNullable<z.ZodString>;
            shiftId: z.ZodNullable<z.ZodNumber>;
            shiftComment: z.ZodNullable<z.ZodString>;
            potId: z.ZodNullable<z.ZodNumber>;
            potCode: z.ZodNullable<z.ZodString>;
            potName: z.ZodNullable<z.ZodString>;
            potState: z.ZodNullable<z.ZodEnum<{
                closed: "closed";
                open: "open";
            }>>;
            countedBaseMills: z.ZodNumber;
            departedShareMills: z.ZodNumber;
            maxBaseMills: z.ZodNumber;
            activeDeductionId: z.ZodNullable<z.ZodNumber>;
            activeBaseMills: z.ZodNullable<z.ZodNumber>;
            absorbedMills: z.ZodNumber;
            outstandingMills: z.ZodNumber;
            quote: z.ZodNullable<z.ZodObject<{
                bookedBaseMills: z.ZodNumber;
                rate: z.ZodNumber;
                tabModel: z.ZodString;
                wantMills: z.ZodNumber;
                dayPaid: z.ZodBoolean;
                paidByDocs: z.ZodArray<z.ZodNumber>;
                departed: z.ZodBoolean;
                balanceMills: z.ZodNumber;
                capMills: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        contentHash: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    serverNow: z.ZodString;
}, z.core.$strip>;
export type ReversalDeductionsQueueResponse = z.infer<typeof reversalDeductionsQueueResponseSchema>;
export declare const reversalDeductionsQuoteBodySchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        transactionId: z.ZodNumber;
        person: z.ZodString;
        reportDate: z.ZodString;
        modelSlug: z.ZodString;
        baseMills: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ReversalDeductionsQuoteBody = z.infer<typeof reversalDeductionsQuoteBodySchema>;
export declare const reversalDeductionsQuoteResponseSchema: z.ZodObject<{
    available: z.ZodBoolean;
    items: z.ZodArray<z.ZodObject<{
        transactionId: z.ZodNumber;
        person: z.ZodString;
        reportDate: z.ZodString;
        modelSlug: z.ZodString;
        baseMills: z.ZodNumber;
        quote: z.ZodObject<{
            bookedBaseMills: z.ZodNumber;
            rate: z.ZodNumber;
            tabModel: z.ZodString;
            wantMills: z.ZodNumber;
            dayPaid: z.ZodBoolean;
            paidByDocs: z.ZodArray<z.ZodNumber>;
            departed: z.ZodBoolean;
            balanceMills: z.ZodNumber;
            capMills: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    serverNow: z.ZodString;
}, z.core.$strip>;
export type ReversalDeductionsQuoteResponse = z.infer<typeof reversalDeductionsQuoteResponseSchema>;
export declare const reversalDeductionTargetWriteSchema: z.ZodObject<{
    target: z.ZodEnum<{
        pot: "pot";
        person: "person";
    }>;
    personCode: z.ZodOptional<z.ZodString>;
    reportDate: z.ZodOptional<z.ZodString>;
    potCode: z.ZodOptional<z.ZodString>;
    baseMills: z.ZodNumber;
    expectedCountedBaseMills: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type ReversalDeductionTargetWrite = z.infer<typeof reversalDeductionTargetWriteSchema>;
export declare const reversalDeductionDecisionItemSchema: z.ZodObject<{
    reversalId: z.ZodNumber;
    mode: z.ZodEnum<{
        deduct: "deduct";
        agency: "agency";
    }>;
    targets: z.ZodOptional<z.ZodArray<z.ZodObject<{
        target: z.ZodEnum<{
            pot: "pot";
            person: "person";
        }>;
        personCode: z.ZodOptional<z.ZodString>;
        reportDate: z.ZodOptional<z.ZodString>;
        potCode: z.ZodOptional<z.ZodString>;
        baseMills: z.ZodNumber;
        expectedCountedBaseMills: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>>;
    expectedContentHash: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ReversalDeductionDecisionItem = z.infer<typeof reversalDeductionDecisionItemSchema>;
export declare const reversalDeductionsDecideBodySchema: z.ZodObject<{
    decisions: z.ZodArray<z.ZodObject<{
        reversalId: z.ZodNumber;
        mode: z.ZodEnum<{
            deduct: "deduct";
            agency: "agency";
        }>;
        targets: z.ZodOptional<z.ZodArray<z.ZodObject<{
            target: z.ZodEnum<{
                pot: "pot";
                person: "person";
            }>;
            personCode: z.ZodOptional<z.ZodString>;
            reportDate: z.ZodOptional<z.ZodString>;
            potCode: z.ZodOptional<z.ZodString>;
            baseMills: z.ZodNumber;
            expectedCountedBaseMills: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>>;
        expectedContentHash: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ReversalDeductionsDecideBody = z.infer<typeof reversalDeductionsDecideBodySchema>;
export declare const reversalDeductionSavedRowSchema: z.ZodObject<{
    id: z.ZodNumber;
    reversalId: z.ZodNumber;
    transactionId: z.ZodNumber;
    target: z.ZodEnum<{
        pot: "pot";
        agency: "agency";
        person: "person";
    }>;
    personCode: z.ZodNullable<z.ZodString>;
    reportDate: z.ZodNullable<z.ZodString>;
    potCode: z.ZodNullable<z.ZodString>;
    countedBaseMills: z.ZodNumber;
    baseMills: z.ZodNumber;
    state: z.ZodEnum<{
        cancelled: "cancelled";
        active: "active";
    }>;
    decidedAt: z.ZodString;
    updatedRev: z.ZodNumber;
}, z.core.$strip>;
export type ReversalDeductionSavedRow = z.infer<typeof reversalDeductionSavedRowSchema>;
export declare const reversalDeductionsDecideResponseSchema: z.ZodObject<{
    rev: z.ZodNumber;
    changed: z.ZodBoolean;
    deductions: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        reversalId: z.ZodNumber;
        transactionId: z.ZodNumber;
        target: z.ZodEnum<{
            pot: "pot";
            agency: "agency";
            person: "person";
        }>;
        personCode: z.ZodNullable<z.ZodString>;
        reportDate: z.ZodNullable<z.ZodString>;
        potCode: z.ZodNullable<z.ZodString>;
        countedBaseMills: z.ZodNumber;
        baseMills: z.ZodNumber;
        state: z.ZodEnum<{
            cancelled: "cancelled";
            active: "active";
        }>;
        decidedAt: z.ZodString;
        updatedRev: z.ZodNumber;
    }, z.core.$strip>>;
    ledgerSynced: z.ZodBoolean;
    serverNow: z.ZodString;
}, z.core.$strip>;
export type ReversalDeductionsDecideResponse = z.infer<typeof reversalDeductionsDecideResponseSchema>;
export declare const agentReversalDeductionItemSchema: z.ZodObject<{
    id: z.ZodNumber;
    reversalId: z.ZodNumber;
    reversalKind: z.ZodEnum<{
        chargeback: "chargeback";
        refund: "refund";
    }>;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
    }>;
    transactionId: z.ZodNumber;
    pageLabel: z.ZodString;
    modelSlug: z.ZodString;
    target: z.ZodEnum<{
        agency: "agency";
        person: "person";
    }>;
    person: z.ZodString;
    reportDate: z.ZodString;
    baseMills: z.ZodNumber;
    countedBaseMills: z.ZodNumber;
    state: z.ZodEnum<{
        cancelled: "cancelled";
        active: "active";
    }>;
    fanName: z.ZodString;
    decidedAt: z.ZodString;
}, z.core.$strip>;
export declare const agentReversalDeductionPendingSchema: z.ZodObject<{
    reversalId: z.ZodNumber;
    transactionId: z.ZodNumber;
    pageLabel: z.ZodString;
    modelSlug: z.ZodString;
    person: z.ZodString;
    reportDate: z.ZodString;
    countedBaseMills: z.ZodNumber;
    since: z.ZodString;
}, z.core.$strip>;
export declare const agentReversalDeductionsResponseSchema: z.ZodObject<{
    rev: z.ZodNumber;
    heldPages: z.ZodArray<z.ZodString>;
    deductions: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        reversalId: z.ZodNumber;
        reversalKind: z.ZodEnum<{
            chargeback: "chargeback";
            refund: "refund";
        }>;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
        }>;
        transactionId: z.ZodNumber;
        pageLabel: z.ZodString;
        modelSlug: z.ZodString;
        target: z.ZodEnum<{
            agency: "agency";
            person: "person";
        }>;
        person: z.ZodString;
        reportDate: z.ZodString;
        baseMills: z.ZodNumber;
        countedBaseMills: z.ZodNumber;
        state: z.ZodEnum<{
            cancelled: "cancelled";
            active: "active";
        }>;
        fanName: z.ZodString;
        decidedAt: z.ZodString;
    }, z.core.$strip>>;
    pending: z.ZodArray<z.ZodObject<{
        reversalId: z.ZodNumber;
        transactionId: z.ZodNumber;
        pageLabel: z.ZodString;
        modelSlug: z.ZodString;
        person: z.ZodString;
        reportDate: z.ZodString;
        countedBaseMills: z.ZodNumber;
        since: z.ZodString;
    }, z.core.$strip>>;
    serverNow: z.ZodString;
}, z.core.$strip>;
export type AgentReversalDeductionsResponse = z.infer<typeof agentReversalDeductionsResponseSchema>;
export declare const reversalDeductionRouteSchemas: {
    readonly reversalDeductionsQueue: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "In-scope chargebacks and refunds for owner clawback decisions, with current targets and optional Ledger pay quotes";
        readonly querystring: z.ZodObject<{
            state: z.ZodDefault<z.ZodEnum<{
                pending: "pending";
                all: "all";
                decided: "decided";
            }>>;
            person: z.ZodOptional<z.ZodString>;
            eventId: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
        }, z.core.$strip>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                rev: z.ZodNumber;
                quoteAvailable: z.ZodBoolean;
                events: z.ZodArray<z.ZodObject<{
                    reversalId: z.ZodNumber;
                    transactionId: z.ZodNumber;
                    pageId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                    platform: z.ZodEnum<{
                        fansly: "fansly";
                        onlyfans: "onlyfans";
                    }>;
                    kind: z.ZodEnum<{
                        chargeback: "chargeback";
                        refund: "refund";
                    }>;
                    saleKind: z.ZodString;
                    saleOccurredAt: z.ZodString;
                    saleGrossMills: z.ZodNumber;
                    saleNetMills: z.ZodNumber;
                    reversedAt: z.ZodNullable<z.ZodString>;
                    firstSeenAt: z.ZodString;
                    isHistorical: z.ZodBoolean;
                    fanRef: z.ZodNullable<z.ZodString>;
                    fanName: z.ZodNullable<z.ZodString>;
                    fanUsername: z.ZodNullable<z.ZodString>;
                    customOrderCode: z.ZodNullable<z.ZodString>;
                    customOrderState: z.ZodNullable<z.ZodString>;
                    pending: z.ZodBoolean;
                    mode: z.ZodEnum<{
                        pending: "pending";
                        deduct: "deduct";
                        agency: "agency";
                    }>;
                    decidedAt: z.ZodNullable<z.ZodString>;
                    targets: z.ZodArray<z.ZodObject<{
                        target: z.ZodEnum<{
                            pot: "pot";
                            person: "person";
                        }>;
                        personId: z.ZodNullable<z.ZodNumber>;
                        personCode: z.ZodNullable<z.ZodString>;
                        personName: z.ZodNullable<z.ZodString>;
                        personDeparted: z.ZodBoolean;
                        reportDate: z.ZodNullable<z.ZodString>;
                        shiftId: z.ZodNullable<z.ZodNumber>;
                        shiftComment: z.ZodNullable<z.ZodString>;
                        potId: z.ZodNullable<z.ZodNumber>;
                        potCode: z.ZodNullable<z.ZodString>;
                        potName: z.ZodNullable<z.ZodString>;
                        potState: z.ZodNullable<z.ZodEnum<{
                            closed: "closed";
                            open: "open";
                        }>>;
                        countedBaseMills: z.ZodNumber;
                        departedShareMills: z.ZodNumber;
                        maxBaseMills: z.ZodNumber;
                        activeDeductionId: z.ZodNullable<z.ZodNumber>;
                        activeBaseMills: z.ZodNullable<z.ZodNumber>;
                        absorbedMills: z.ZodNumber;
                        outstandingMills: z.ZodNumber;
                        quote: z.ZodNullable<z.ZodObject<{
                            bookedBaseMills: z.ZodNumber;
                            rate: z.ZodNumber;
                            tabModel: z.ZodString;
                            wantMills: z.ZodNumber;
                            dayPaid: z.ZodBoolean;
                            paidByDocs: z.ZodArray<z.ZodNumber>;
                            departed: z.ZodBoolean;
                            balanceMills: z.ZodNumber;
                            capMills: z.ZodNullable<z.ZodNumber>;
                        }, z.core.$strip>>;
                    }, z.core.$strip>>;
                    contentHash: z.ZodOptional<z.ZodString>;
                }, z.core.$strip>>;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly reversalDeductionsQuote: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Read-only Ledger pay preview for candidate chargeback deduction targets (partial or full)";
        readonly body: z.ZodObject<{
            items: z.ZodArray<z.ZodObject<{
                transactionId: z.ZodNumber;
                person: z.ZodString;
                reportDate: z.ZodString;
                modelSlug: z.ZodString;
                baseMills: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                available: z.ZodBoolean;
                items: z.ZodArray<z.ZodObject<{
                    transactionId: z.ZodNumber;
                    person: z.ZodString;
                    reportDate: z.ZodString;
                    modelSlug: z.ZodString;
                    baseMills: z.ZodNumber;
                    quote: z.ZodObject<{
                        bookedBaseMills: z.ZodNumber;
                        rate: z.ZodNumber;
                        tabModel: z.ZodString;
                        wantMills: z.ZodNumber;
                        dayPaid: z.ZodBoolean;
                        paidByDocs: z.ZodArray<z.ZodNumber>;
                        departed: z.ZodBoolean;
                        balanceMills: z.ZodNumber;
                        capMills: z.ZodNullable<z.ZodNumber>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly reversalDeductionsDecide: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Record or change owner chargeback deduction decisions (batch or per-target, deduct or agency)";
        readonly body: z.ZodObject<{
            decisions: z.ZodArray<z.ZodObject<{
                reversalId: z.ZodNumber;
                mode: z.ZodEnum<{
                    deduct: "deduct";
                    agency: "agency";
                }>;
                targets: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    target: z.ZodEnum<{
                        pot: "pot";
                        person: "person";
                    }>;
                    personCode: z.ZodOptional<z.ZodString>;
                    reportDate: z.ZodOptional<z.ZodString>;
                    potCode: z.ZodOptional<z.ZodString>;
                    baseMills: z.ZodNumber;
                    expectedCountedBaseMills: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>>>;
                expectedContentHash: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                rev: z.ZodNumber;
                changed: z.ZodBoolean;
                deductions: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    reversalId: z.ZodNumber;
                    transactionId: z.ZodNumber;
                    target: z.ZodEnum<{
                        pot: "pot";
                        agency: "agency";
                        person: "person";
                    }>;
                    personCode: z.ZodNullable<z.ZodString>;
                    reportDate: z.ZodNullable<z.ZodString>;
                    potCode: z.ZodNullable<z.ZodString>;
                    countedBaseMills: z.ZodNumber;
                    baseMills: z.ZodNumber;
                    state: z.ZodEnum<{
                        cancelled: "cancelled";
                        active: "active";
                    }>;
                    decidedAt: z.ZodString;
                    updatedRev: z.ZodNumber;
                }, z.core.$strip>>;
                ledgerSynced: z.ZodBoolean;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly agentReversalDeductions: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Full snapshot of live person/agency chargeback deduction decisions and pending targets for Ledger (needs read:money)";
        readonly description: string;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                rev: z.ZodNumber;
                heldPages: z.ZodArray<z.ZodString>;
                deductions: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    reversalId: z.ZodNumber;
                    reversalKind: z.ZodEnum<{
                        chargeback: "chargeback";
                        refund: "refund";
                    }>;
                    platform: z.ZodEnum<{
                        fansly: "fansly";
                        onlyfans: "onlyfans";
                    }>;
                    transactionId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    modelSlug: z.ZodString;
                    target: z.ZodEnum<{
                        agency: "agency";
                        person: "person";
                    }>;
                    person: z.ZodString;
                    reportDate: z.ZodString;
                    baseMills: z.ZodNumber;
                    countedBaseMills: z.ZodNumber;
                    state: z.ZodEnum<{
                        cancelled: "cancelled";
                        active: "active";
                    }>;
                    fanName: z.ZodString;
                    decidedAt: z.ZodString;
                }, z.core.$strip>>;
                pending: z.ZodArray<z.ZodObject<{
                    reversalId: z.ZodNumber;
                    transactionId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    modelSlug: z.ZodString;
                    person: z.ZodString;
                    reportDate: z.ZodString;
                    countedBaseMills: z.ZodNumber;
                    since: z.ZodString;
                }, z.core.$strip>>;
                serverNow: z.ZodString;
            }, z.core.$strip>;
            readonly 304: z.ZodNull;
        };
    };
};
