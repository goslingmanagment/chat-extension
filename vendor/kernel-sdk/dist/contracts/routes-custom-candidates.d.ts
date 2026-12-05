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
export declare const agentCustomCandidatesResponseSchema: z.ZodObject<{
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
        readonly summary: "Sales that may be a custom with no order, for the reader to read the chat around (needs write:customs, read:money, read:messages)";
        readonly description: string;
        readonly response: {
            readonly 200: z.ZodObject<{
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
