/**
 * Стирание фана, the ledger's side: the ledger's job `hub-erasures` asks this feed which fans to blank in its own
 * copies. Hub erases nobody since 2026-12-23, so the list is always empty; the shape stays for the released ledger.
 */
import { z } from "zod";
export declare const agentErasuresFeedQuerySchema: z.ZodObject<{
    since: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const agentErasuresFeedItemSchema: z.ZodObject<{
    id: z.ZodNumber;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
    }>;
    fanRef: z.ZodString;
    erasedAt: z.ZodString;
}, z.core.$strip>;
export declare const agentErasuresFeedResponseSchema: z.ZodObject<{
    erasures: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
        }>;
        fanRef: z.ZodString;
        erasedAt: z.ZodString;
    }, z.core.$strip>>;
    next: z.ZodString;
    serverNow: z.ZodString;
}, z.core.$strip>;
export type AgentErasuresFeedResponse = z.infer<typeof agentErasuresFeedResponseSchema>;
export type AgentErasuresFeedItem = z.infer<typeof agentErasuresFeedItemSchema>;
export declare const erasureRouteSchemas: {
    readonly agentErasuresFeed: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "The fans Hub erased, for the ledger to blank its own copies: always empty (needs read:team and read:money)";
        readonly description: "Hub erases nobody, so `erasures` is empty and `next` is `since` (or \"0\"). Kept for the ledger's job `hub-erasures`.";
        readonly querystring: z.ZodObject<{
            since: z.ZodOptional<z.ZodString>;
            limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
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
                erasures: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    platform: z.ZodEnum<{
                        fansly: "fansly";
                        onlyfans: "onlyfans";
                    }>;
                    fanRef: z.ZodString;
                    erasedAt: z.ZodString;
                }, z.core.$strip>>;
                next: z.ZodString;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        };
    };
};
