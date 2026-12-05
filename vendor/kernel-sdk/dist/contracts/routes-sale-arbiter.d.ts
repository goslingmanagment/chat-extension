/**
 * Gengar's line of a sale's dispute (the sale game, PR-H3): a dispute of two chatters who hand shifts in by the board
 * waits `saleArbiterMinutes` (a live setting, 0 — off) for Gengar's decision before its decider (the owner, or the lead
 * of the sale's team) sees it. Meanwhile both sides read «спор у Генгара, ответит до ЧЧ:ММ» on their boards.
 *
 * The agent's doors, every one on the key's pages only:
 * - `agentSaleDisputes` — the disputes waiting for Gengar now (review:shift_reports);
 * - `agentSaleVerdictsUnannounced` — Gengar's decisions not announced to the team's chat yet, younger than a day,
 *   with what the one message says (review:shift_reports);
 * - `agentSaleVerdict` — Gengar's decision of a dispute, shares among its sides only, with why (review:shift_reports
 *   and write:shift_reports): it takes effect at once, like a move;
 * - `agentSaleVerdictAnnounce` — the one announcement reserved, once (review:shift_reports);
 * - `agentSaleDisputeOpen` — «Спор» on a chatter's behalf, from their own message (write:shift_reports);
 * - `agentSaleAppeal` — «Не согласен: владельцу» on Gengar's decision on a side's behalf, from their message
 *   (write:shift_reports).
 */
import { z } from "zod";
export declare const agentSaleDisputesQuerySchema: z.ZodObject<{
    due: z.ZodOptional<z.ZodEnum<{
        true: "true";
        false: "false";
    }>>;
}, z.core.$strip>;
export declare const agentSaleDisputeSchema: z.ZodObject<{
    claimIds: z.ZodArray<z.ZodNumber>;
    claimant: z.ZodObject<{
        userId: z.ZodNumber;
        personCode: z.ZodNullable<z.ZodString>;
        name: z.ZodString;
        telegramUserId: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>;
    sides: z.ZodArray<z.ZodObject<{
        userId: z.ZodNumber;
        personCode: z.ZodNullable<z.ZodString>;
        name: z.ZodString;
        telegramUserId: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>>;
    question: z.ZodString;
    shares: z.ZodArray<z.ZodObject<{
        userId: z.ZodNumber;
        personCode: z.ZodNullable<z.ZodString>;
        percent: z.ZodNumber;
    }, z.core.$strip>>;
    decisionId: z.ZodNullable<z.ZodNumber>;
    arbiterUntil: z.ZodString;
    due: z.ZodBoolean;
    transactionId: z.ZodNumber;
    pageLabel: z.ZodString;
    saleKind: z.ZodString;
    fanName: z.ZodNullable<z.ZodString>;
    netMills: z.ZodNumber;
    occurredAt: z.ZodString;
    day: z.ZodString;
}, z.core.$strip>;
export declare const agentSaleDisputesResponseSchema: z.ZodObject<{
    arbiterMinutes: z.ZodNumber;
    disputes: z.ZodArray<z.ZodObject<{
        claimIds: z.ZodArray<z.ZodNumber>;
        claimant: z.ZodObject<{
            userId: z.ZodNumber;
            personCode: z.ZodNullable<z.ZodString>;
            name: z.ZodString;
            telegramUserId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
        sides: z.ZodArray<z.ZodObject<{
            userId: z.ZodNumber;
            personCode: z.ZodNullable<z.ZodString>;
            name: z.ZodString;
            telegramUserId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>>;
        question: z.ZodString;
        shares: z.ZodArray<z.ZodObject<{
            userId: z.ZodNumber;
            personCode: z.ZodNullable<z.ZodString>;
            percent: z.ZodNumber;
        }, z.core.$strip>>;
        decisionId: z.ZodNullable<z.ZodNumber>;
        arbiterUntil: z.ZodString;
        due: z.ZodBoolean;
        transactionId: z.ZodNumber;
        pageLabel: z.ZodString;
        saleKind: z.ZodString;
        fanName: z.ZodNullable<z.ZodString>;
        netMills: z.ZodNumber;
        occurredAt: z.ZodString;
        day: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const agentSaleVerdictSchema: z.ZodObject<{
    reportDate: z.ZodString;
    decidedAt: z.ZodString;
    why: z.ZodString;
    shares: z.ZodArray<z.ZodObject<{
        userId: z.ZodNumber;
        personCode: z.ZodNullable<z.ZodString>;
        name: z.ZodString;
        telegramUserId: z.ZodNullable<z.ZodNumber>;
        percent: z.ZodNumber;
        mills: z.ZodNumber;
    }, z.core.$strip>>;
    transactionId: z.ZodNumber;
    pageLabel: z.ZodString;
    saleKind: z.ZodString;
    fanName: z.ZodNullable<z.ZodString>;
    netMills: z.ZodNumber;
    occurredAt: z.ZodString;
    day: z.ZodString;
    decisionId: z.ZodNumber;
}, z.core.$strip>;
export declare const agentSaleVerdictsResponseSchema: z.ZodObject<{
    verdicts: z.ZodArray<z.ZodObject<{
        reportDate: z.ZodString;
        decidedAt: z.ZodString;
        why: z.ZodString;
        shares: z.ZodArray<z.ZodObject<{
            userId: z.ZodNumber;
            personCode: z.ZodNullable<z.ZodString>;
            name: z.ZodString;
            telegramUserId: z.ZodNullable<z.ZodNumber>;
            percent: z.ZodNumber;
            mills: z.ZodNumber;
        }, z.core.$strip>>;
        transactionId: z.ZodNumber;
        pageLabel: z.ZodString;
        saleKind: z.ZodString;
        fanName: z.ZodNullable<z.ZodString>;
        netMills: z.ZodNumber;
        occurredAt: z.ZodString;
        day: z.ZodString;
        decisionId: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const agentSaleVerdictParamsSchema: z.ZodObject<{
    transactionId: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export declare const agentSaleVerdictBodySchema: z.ZodObject<{
    shares: z.ZodArray<z.ZodObject<{
        person: z.ZodString;
        percent: z.ZodNumber;
    }, z.core.$strip>>;
    why: z.ZodString;
    ref: z.ZodOptional<z.ZodString>;
    dryRun: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const agentSaleVerdictResponseSchema: z.ZodObject<{
    written: z.ZodBoolean;
    decisionId: z.ZodNullable<z.ZodNumber>;
    transactionId: z.ZodNumber;
    shares: z.ZodArray<z.ZodObject<{
        userId: z.ZodNumber;
        personCode: z.ZodNullable<z.ZodString>;
        name: z.ZodString;
        telegramUserId: z.ZodNullable<z.ZodNumber>;
        percent: z.ZodNumber;
        mills: z.ZodNumber;
    }, z.core.$strip>>;
    versions: z.ZodArray<z.ZodObject<{
        shiftId: z.ZodNumber;
        version: z.ZodNumber;
    }, z.core.$strip>>;
    savedAt: z.ZodString;
}, z.core.$strip>;
export declare const agentSaleVerdictAnnounceParamsSchema: z.ZodObject<{
    decisionId: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export declare const agentSaleVerdictAnnounceResponseSchema: z.ZodObject<{
    decisionId: z.ZodNumber;
    announcedAt: z.ZodString;
}, z.core.$strip>;
export declare const agentSaleDisputeOpenBodySchema: z.ZodObject<{
    telegramUserId: z.ZodNumber;
    sourceRef: z.ZodString;
    transactionId: z.ZodNumber;
    note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export declare const agentSaleAppealBodySchema: z.ZodObject<{
    telegramUserId: z.ZodNumber;
    sourceRef: z.ZodString;
    transactionId: z.ZodNumber;
    decisionId: z.ZodOptional<z.ZodNumber>;
    note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export declare const agentSaleDisputeWriteResponseSchema: z.ZodObject<{
    transactionId: z.ZodNumber;
    claimId: z.ZodNullable<z.ZodNumber>;
    arbiterUntil: z.ZodNullable<z.ZodString>;
    savedAt: z.ZodString;
}, z.core.$strip>;
export type AgentSaleDisputesResponse = z.infer<typeof agentSaleDisputesResponseSchema>;
export type AgentSaleDispute = z.infer<typeof agentSaleDisputeSchema>;
export type AgentSaleVerdictsResponse = z.infer<typeof agentSaleVerdictsResponseSchema>;
export type AgentSaleVerdict = z.infer<typeof agentSaleVerdictSchema>;
export type AgentSaleVerdictBody = z.infer<typeof agentSaleVerdictBodySchema>;
export type AgentSaleVerdictResponse = z.infer<typeof agentSaleVerdictResponseSchema>;
export type AgentSaleDisputeWriteResponse = z.infer<typeof agentSaleDisputeWriteResponseSchema>;
export declare const saleArbiterRouteSchemas: {
    readonly agentSaleDisputes: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "The disputes of sales waiting for Gengar's decision on the key's pages (needs review:shift_reports)";
        readonly description: string;
        readonly querystring: z.ZodObject<{
            due: z.ZodOptional<z.ZodEnum<{
                true: "true";
                false: "false";
            }>>;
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
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                arbiterMinutes: z.ZodNumber;
                disputes: z.ZodArray<z.ZodObject<{
                    claimIds: z.ZodArray<z.ZodNumber>;
                    claimant: z.ZodObject<{
                        userId: z.ZodNumber;
                        personCode: z.ZodNullable<z.ZodString>;
                        name: z.ZodString;
                        telegramUserId: z.ZodNullable<z.ZodNumber>;
                    }, z.core.$strip>;
                    sides: z.ZodArray<z.ZodObject<{
                        userId: z.ZodNumber;
                        personCode: z.ZodNullable<z.ZodString>;
                        name: z.ZodString;
                        telegramUserId: z.ZodNullable<z.ZodNumber>;
                    }, z.core.$strip>>;
                    question: z.ZodString;
                    shares: z.ZodArray<z.ZodObject<{
                        userId: z.ZodNumber;
                        personCode: z.ZodNullable<z.ZodString>;
                        percent: z.ZodNumber;
                    }, z.core.$strip>>;
                    decisionId: z.ZodNullable<z.ZodNumber>;
                    arbiterUntil: z.ZodString;
                    due: z.ZodBoolean;
                    transactionId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    saleKind: z.ZodString;
                    fanName: z.ZodNullable<z.ZodString>;
                    netMills: z.ZodNumber;
                    occurredAt: z.ZodString;
                    day: z.ZodString;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly agentSaleVerdictsUnannounced: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Gengar's decisions not announced to the team's chat yet, younger than a day (needs review:shift_reports)";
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
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                verdicts: z.ZodArray<z.ZodObject<{
                    reportDate: z.ZodString;
                    decidedAt: z.ZodString;
                    why: z.ZodString;
                    shares: z.ZodArray<z.ZodObject<{
                        userId: z.ZodNumber;
                        personCode: z.ZodNullable<z.ZodString>;
                        name: z.ZodString;
                        telegramUserId: z.ZodNullable<z.ZodNumber>;
                        percent: z.ZodNumber;
                        mills: z.ZodNumber;
                    }, z.core.$strip>>;
                    transactionId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    saleKind: z.ZodString;
                    fanName: z.ZodNullable<z.ZodString>;
                    netMills: z.ZodNumber;
                    occurredAt: z.ZodString;
                    day: z.ZodString;
                    decisionId: z.ZodNumber;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly agentSaleVerdict: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Gengar's decision of a dispute: shares among its sides, with why (needs review:shift_reports and write:shift_reports)";
        readonly description: string;
        readonly params: z.ZodObject<{
            transactionId: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            shares: z.ZodArray<z.ZodObject<{
                person: z.ZodString;
                percent: z.ZodNumber;
            }, z.core.$strip>>;
            why: z.ZodString;
            ref: z.ZodOptional<z.ZodString>;
            dryRun: z.ZodOptional<z.ZodBoolean>;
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
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                written: z.ZodBoolean;
                decisionId: z.ZodNullable<z.ZodNumber>;
                transactionId: z.ZodNumber;
                shares: z.ZodArray<z.ZodObject<{
                    userId: z.ZodNumber;
                    personCode: z.ZodNullable<z.ZodString>;
                    name: z.ZodString;
                    telegramUserId: z.ZodNullable<z.ZodNumber>;
                    percent: z.ZodNumber;
                    mills: z.ZodNumber;
                }, z.core.$strip>>;
                versions: z.ZodArray<z.ZodObject<{
                    shiftId: z.ZodNumber;
                    version: z.ZodNumber;
                }, z.core.$strip>>;
                savedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly agentSaleVerdictAnnounce: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Reserve the one announcement of Gengar's decision (needs review:shift_reports)";
        readonly description: "Database only. Once: again is 409 `already_announced`; a decision replaced or cancelled is 409 `superseded`.";
        readonly params: z.ZodObject<{
            decisionId: z.ZodCoercedNumber<unknown>;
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
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                decisionId: z.ZodNumber;
                announcedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly agentSaleDisputeOpen: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "«Спор» on a sale on a chatter's behalf, from their message (needs write:shift_reports)";
        readonly description: string;
        readonly body: z.ZodObject<{
            telegramUserId: z.ZodNumber;
            sourceRef: z.ZodString;
            transactionId: z.ZodNumber;
            note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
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
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                transactionId: z.ZodNumber;
                claimId: z.ZodNullable<z.ZodNumber>;
                arbiterUntil: z.ZodNullable<z.ZodString>;
                savedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly agentSaleAppeal: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "«Не согласен: владельцу» on Gengar's decision on a side's behalf, from their message (needs write:shift_reports)";
        readonly description: string;
        readonly body: z.ZodObject<{
            telegramUserId: z.ZodNumber;
            sourceRef: z.ZodString;
            transactionId: z.ZodNumber;
            decisionId: z.ZodOptional<z.ZodNumber>;
            note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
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
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                transactionId: z.ZodNumber;
                claimId: z.ZodNullable<z.ZodNumber>;
                arbiterUntil: z.ZodNullable<z.ZodString>;
                savedAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
};
