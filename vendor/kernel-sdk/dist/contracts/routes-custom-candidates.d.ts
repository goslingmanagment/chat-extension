/**
 * Заказ кастома, the candidates of a custom with no order (customs facts spec §8): Hub never guesses a custom from the
 * stream of tips — the word «custom» is almost never in a tip's note — so it gives the agent's reader the sales worth
 * reading the chat around. The reader reads them and posts a finding, or leaves the sale. For an agent key that writes
 * the customs and reads money and messages (`write:customs` + `read:money` + `read:messages`), of the key's pages only.
 * Database only.
 */
import { z } from "zod";
/** A tip of this size or more is a candidate. */
export declare const CUSTOM_CANDIDATE_TIP_MIN_MILLS = 40000;
/** … of this many last days. */
export declare const CUSTOM_CANDIDATE_DAYS = 14;
export declare const agentCustomCandidateTipSchema: z.ZodObject<{
    saleRef: z.ZodString;
    pageLabel: z.ZodString;
    fan: z.ZodNullable<z.ZodObject<{
        platform: z.ZodString;
        fanRef: z.ZodString;
        username: z.ZodNullable<z.ZodString>;
        displayName: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    grossMills: z.ZodNumber;
    at: z.ZodString;
    note: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const agentCustomCandidateTierSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    fan: z.ZodNullable<z.ZodObject<{
        platform: z.ZodString;
        fanRef: z.ZodString;
        username: z.ZodNullable<z.ZodString>;
        displayName: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    tierRef: z.ZodString;
    tierName: z.ZodNullable<z.ZodString>;
    endsAt: z.ZodNullable<z.ZodString>;
    saleRef: z.ZodNullable<z.ZodString>;
    grossMills: z.ZodNullable<z.ZodNumber>;
    at: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
/** Read one bounded extract by a finding or candidate key supplied by this same route. */
export declare const customReaderContextSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    fanRef: z.ZodString;
    from: z.ZodString;
    open: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        source: z.ZodEnum<{
            sale: "sale";
            fan_chat: "fan_chat";
            work_chat: "work_chat";
            model_group: "model_group";
            shift_report: "shift_report";
        }>;
        ref: z.ZodString;
        happenedAt: z.ZodString;
        quote: z.ZodNullable<z.ZodString>;
        revision: z.ZodString;
        reviewed: z.ZodBoolean;
    }, z.core.$strip>>;
    threads: z.ZodArray<z.ZodObject<{
        conversation: z.ZodString;
        historyState: z.ZodString;
        contiguousOldestAt: z.ZodNullable<z.ZodString>;
        contiguousCount: z.ZodNumber;
        headConfirmedAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    chat: z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        at: z.ZodString;
        role: z.ZodEnum<{
            fan: "fan";
            model: "model";
        }>;
        text: z.ZodString;
        replyTo: z.ZodNullable<z.ZodString>;
        media: z.ZodNumber;
        priceMills: z.ZodNumber;
        tipMills: z.ZodNumber;
        n: z.ZodNumber;
    }, z.core.$strip>>;
    messageCount: z.ZodNumber;
    truncated: z.ZodBoolean;
    sales: z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        page: z.ZodString;
        at: z.ZodString;
        kind: z.ZodString;
        grossMills: z.ZodNumber;
        note: z.ZodNullable<z.ZodString>;
        tier: z.ZodNullable<z.ZodString>;
        code: z.ZodNullable<z.ZodString>;
        active: z.ZodBoolean;
        reversed: z.ZodBoolean;
    }, z.core.$strip>>;
    orders: z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        page: z.ZodString;
        state: z.ZodString;
        at: z.ZodString;
        givenAt: z.ZodNullable<z.ZodString>;
        task: z.ZodNullable<z.ZodString>;
        cards: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type CustomReaderContext = z.infer<typeof customReaderContextSchema>;
export declare const agentCustomCandidatesResponseSchema: z.ZodObject<{
    nextReview: z.ZodNullable<z.ZodString>;
    context: z.ZodNullable<z.ZodObject<{
        pageLabel: z.ZodString;
        fanRef: z.ZodString;
        from: z.ZodString;
        open: z.ZodArray<z.ZodObject<{
            id: z.ZodNumber;
            source: z.ZodEnum<{
                sale: "sale";
                fan_chat: "fan_chat";
                work_chat: "work_chat";
                model_group: "model_group";
                shift_report: "shift_report";
            }>;
            ref: z.ZodString;
            happenedAt: z.ZodString;
            quote: z.ZodNullable<z.ZodString>;
            revision: z.ZodString;
            reviewed: z.ZodBoolean;
        }, z.core.$strip>>;
        threads: z.ZodArray<z.ZodObject<{
            conversation: z.ZodString;
            historyState: z.ZodString;
            contiguousOldestAt: z.ZodNullable<z.ZodString>;
            contiguousCount: z.ZodNumber;
            headConfirmedAt: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        chat: z.ZodArray<z.ZodObject<{
            ref: z.ZodString;
            at: z.ZodString;
            role: z.ZodEnum<{
                fan: "fan";
                model: "model";
            }>;
            text: z.ZodString;
            replyTo: z.ZodNullable<z.ZodString>;
            media: z.ZodNumber;
            priceMills: z.ZodNumber;
            tipMills: z.ZodNumber;
            n: z.ZodNumber;
        }, z.core.$strip>>;
        messageCount: z.ZodNumber;
        truncated: z.ZodBoolean;
        sales: z.ZodArray<z.ZodObject<{
            ref: z.ZodString;
            page: z.ZodString;
            at: z.ZodString;
            kind: z.ZodString;
            grossMills: z.ZodNumber;
            note: z.ZodNullable<z.ZodString>;
            tier: z.ZodNullable<z.ZodString>;
            code: z.ZodNullable<z.ZodString>;
            active: z.ZodBoolean;
            reversed: z.ZodBoolean;
        }, z.core.$strip>>;
        orders: z.ZodArray<z.ZodObject<{
            code: z.ZodString;
            page: z.ZodString;
            state: z.ZodString;
            at: z.ZodString;
            givenAt: z.ZodNullable<z.ZodString>;
            task: z.ZodNullable<z.ZodString>;
            cards: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    tips: z.ZodArray<z.ZodObject<{
        saleRef: z.ZodString;
        pageLabel: z.ZodString;
        fan: z.ZodNullable<z.ZodObject<{
            platform: z.ZodString;
            fanRef: z.ZodString;
            username: z.ZodNullable<z.ZodString>;
            displayName: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        grossMills: z.ZodNumber;
        at: z.ZodString;
        note: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    tiers: z.ZodArray<z.ZodObject<{
        pageLabel: z.ZodString;
        fan: z.ZodNullable<z.ZodObject<{
            platform: z.ZodString;
            fanRef: z.ZodString;
            username: z.ZodNullable<z.ZodString>;
            displayName: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        tierRef: z.ZodString;
        tierName: z.ZodNullable<z.ZodString>;
        endsAt: z.ZodNullable<z.ZodString>;
        saleRef: z.ZodNullable<z.ZodString>;
        grossMills: z.ZodNullable<z.ZodNumber>;
        at: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    serverNow: z.ZodString;
}, z.core.$strip>;
export type AgentCustomCandidatesResponse = z.infer<typeof agentCustomCandidatesResponseSchema>;
export declare const customCandidateRouteSchemas: {
    readonly agentCustomCandidates: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly querystring: z.ZodObject<{
            context: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        readonly summary: "Sales that may be a custom with no order, for the reader to read the chat around (needs write:customs, read:money, read:messages)";
        readonly description: string;
        readonly response: {
            readonly 200: z.ZodObject<{
                nextReview: z.ZodNullable<z.ZodString>;
                context: z.ZodNullable<z.ZodObject<{
                    pageLabel: z.ZodString;
                    fanRef: z.ZodString;
                    from: z.ZodString;
                    open: z.ZodArray<z.ZodObject<{
                        id: z.ZodNumber;
                        source: z.ZodEnum<{
                            sale: "sale";
                            fan_chat: "fan_chat";
                            work_chat: "work_chat";
                            model_group: "model_group";
                            shift_report: "shift_report";
                        }>;
                        ref: z.ZodString;
                        happenedAt: z.ZodString;
                        quote: z.ZodNullable<z.ZodString>;
                        revision: z.ZodString;
                        reviewed: z.ZodBoolean;
                    }, z.core.$strip>>;
                    threads: z.ZodArray<z.ZodObject<{
                        conversation: z.ZodString;
                        historyState: z.ZodString;
                        contiguousOldestAt: z.ZodNullable<z.ZodString>;
                        contiguousCount: z.ZodNumber;
                        headConfirmedAt: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    chat: z.ZodArray<z.ZodObject<{
                        ref: z.ZodString;
                        at: z.ZodString;
                        role: z.ZodEnum<{
                            fan: "fan";
                            model: "model";
                        }>;
                        text: z.ZodString;
                        replyTo: z.ZodNullable<z.ZodString>;
                        media: z.ZodNumber;
                        priceMills: z.ZodNumber;
                        tipMills: z.ZodNumber;
                        n: z.ZodNumber;
                    }, z.core.$strip>>;
                    messageCount: z.ZodNumber;
                    truncated: z.ZodBoolean;
                    sales: z.ZodArray<z.ZodObject<{
                        ref: z.ZodString;
                        page: z.ZodString;
                        at: z.ZodString;
                        kind: z.ZodString;
                        grossMills: z.ZodNumber;
                        note: z.ZodNullable<z.ZodString>;
                        tier: z.ZodNullable<z.ZodString>;
                        code: z.ZodNullable<z.ZodString>;
                        active: z.ZodBoolean;
                        reversed: z.ZodBoolean;
                    }, z.core.$strip>>;
                    orders: z.ZodArray<z.ZodObject<{
                        code: z.ZodString;
                        page: z.ZodString;
                        state: z.ZodString;
                        at: z.ZodString;
                        givenAt: z.ZodNullable<z.ZodString>;
                        task: z.ZodNullable<z.ZodString>;
                        cards: z.ZodArray<z.ZodString>;
                        priceMills: z.ZodNullable<z.ZodNumber>;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
                tips: z.ZodArray<z.ZodObject<{
                    saleRef: z.ZodString;
                    pageLabel: z.ZodString;
                    fan: z.ZodNullable<z.ZodObject<{
                        platform: z.ZodString;
                        fanRef: z.ZodString;
                        username: z.ZodNullable<z.ZodString>;
                        displayName: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    grossMills: z.ZodNumber;
                    at: z.ZodString;
                    note: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                tiers: z.ZodArray<z.ZodObject<{
                    pageLabel: z.ZodString;
                    fan: z.ZodNullable<z.ZodObject<{
                        platform: z.ZodString;
                        fanRef: z.ZodString;
                        username: z.ZodNullable<z.ZodString>;
                        displayName: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    tierRef: z.ZodString;
                    tierName: z.ZodNullable<z.ZodString>;
                    endsAt: z.ZodNullable<z.ZodString>;
                    saleRef: z.ZodNullable<z.ZodString>;
                    grossMills: z.ZodNullable<z.ZodNumber>;
                    at: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                serverNow: z.ZodString;
            }, z.core.$strip>;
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
        };
    };
};
