/**
 * The ledger's feed of computed sale homes (0441, Contract K1): every `sale_homes` row change (`upsert` or `retract`)
 * after a cursor, with the person (`personCode`) and report day (`reportDate`, `daySource`) of every share. Needs
 * `read:money` and page grants; test-realm rows are filtered before `held` so they never enter a live key's feed, held
 * list, or cursor.
 */
import { z } from "zod";
export declare const SALE_HOME_SHARE_DAY_SOURCES: readonly ["report", "shift", "visit", "holding_shift", "sale_day", "unresolved"];
export type SaleHomeShareDaySourceContract = (typeof SALE_HOME_SHARE_DAY_SOURCES)[number];
export declare const agentSaleHomesFeedQuerySchema: z.ZodObject<{
    since: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const agentSaleHomeShareSchema: z.ZodObject<{
    personCode: z.ZodNullable<z.ZodString>;
    userId: z.ZodNumber;
    shiftId: z.ZodNullable<z.ZodNumber>;
    workRef: z.ZodNullable<z.ZodString>;
    reportDate: z.ZodNullable<z.ZodString>;
    daySource: z.ZodEnum<{
        shift: "shift";
        unresolved: "unresolved";
        report: "report";
        visit: "visit";
        holding_shift: "holding_shift";
        sale_day: "sale_day";
    }>;
    percent: z.ZodNumber;
    mills: z.ZodNumber;
}, z.core.$strip>;
export declare const agentSaleHomeFeedItemSchema: z.ZodObject<{
    seq: z.ZodNumber;
    at: z.ZodString;
    op: z.ZodEnum<{
        retract: "retract";
        upsert: "upsert";
    }>;
    transactionId: z.ZodNumber;
    pageLabel: z.ZodNullable<z.ZodString>;
    occurredAt: z.ZodNullable<z.ZodString>;
    netMills: z.ZodNullable<z.ZodNumber>;
    saleKind: z.ZodNullable<z.ZodEnum<{
        subscription: "subscription";
        tip: "tip";
        post: "post";
        ppv: "ppv";
    }>>;
    home: z.ZodNullable<z.ZodString>;
    reason: z.ZodNullable<z.ZodString>;
    pot: z.ZodNullable<z.ZodString>;
    waitsUntil: z.ZodNullable<z.ZodString>;
    ruleVersion: z.ZodNullable<z.ZodString>;
    shares: z.ZodArray<z.ZodObject<{
        personCode: z.ZodNullable<z.ZodString>;
        userId: z.ZodNumber;
        shiftId: z.ZodNullable<z.ZodNumber>;
        workRef: z.ZodNullable<z.ZodString>;
        reportDate: z.ZodNullable<z.ZodString>;
        daySource: z.ZodEnum<{
            shift: "shift";
            unresolved: "unresolved";
            report: "report";
            visit: "visit";
            holding_shift: "holding_shift";
            sale_day: "sale_day";
        }>;
        percent: z.ZodNumber;
        mills: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const agentSaleHomesFeedResponseSchema: z.ZodObject<{
    homes: z.ZodArray<z.ZodObject<{
        seq: z.ZodNumber;
        at: z.ZodString;
        op: z.ZodEnum<{
            retract: "retract";
            upsert: "upsert";
        }>;
        transactionId: z.ZodNumber;
        pageLabel: z.ZodNullable<z.ZodString>;
        occurredAt: z.ZodNullable<z.ZodString>;
        netMills: z.ZodNullable<z.ZodNumber>;
        saleKind: z.ZodNullable<z.ZodEnum<{
            subscription: "subscription";
            tip: "tip";
            post: "post";
            ppv: "ppv";
        }>>;
        home: z.ZodNullable<z.ZodString>;
        reason: z.ZodNullable<z.ZodString>;
        pot: z.ZodNullable<z.ZodString>;
        waitsUntil: z.ZodNullable<z.ZodString>;
        ruleVersion: z.ZodNullable<z.ZodString>;
        shares: z.ZodArray<z.ZodObject<{
            personCode: z.ZodNullable<z.ZodString>;
            userId: z.ZodNumber;
            shiftId: z.ZodNullable<z.ZodNumber>;
            workRef: z.ZodNullable<z.ZodString>;
            reportDate: z.ZodNullable<z.ZodString>;
            daySource: z.ZodEnum<{
                shift: "shift";
                unresolved: "unresolved";
                report: "report";
                visit: "visit";
                holding_shift: "holding_shift";
                sale_day: "sale_day";
            }>;
            percent: z.ZodNumber;
            mills: z.ZodNumber;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    held: z.ZodDefault<z.ZodArray<z.ZodObject<{
        seq: z.ZodNumber;
        transactionId: z.ZodNumber;
        reason: z.ZodEnum<{
            page_outside_key: "page_outside_key";
        }>;
    }, z.core.$strip>>>;
    next: z.ZodString;
    more: z.ZodBoolean;
    serverNow: z.ZodString;
}, z.core.$strip>;
export type AgentSaleHomeShare = z.infer<typeof agentSaleHomeShareSchema>;
export type AgentSaleHomeFeedItem = z.infer<typeof agentSaleHomeFeedItemSchema>;
export type AgentSaleHomesFeedResponse = z.infer<typeof agentSaleHomesFeedResponseSchema>;
export declare const saleHomesRouteSchemas: {
    readonly agentSaleHomesFeed: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Feed of computed sale homes (`upsert`/`retract`) after a cursor, with person and report day of every share (needs read:money)";
        readonly description: string;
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
                homes: z.ZodArray<z.ZodObject<{
                    seq: z.ZodNumber;
                    at: z.ZodString;
                    op: z.ZodEnum<{
                        retract: "retract";
                        upsert: "upsert";
                    }>;
                    transactionId: z.ZodNumber;
                    pageLabel: z.ZodNullable<z.ZodString>;
                    occurredAt: z.ZodNullable<z.ZodString>;
                    netMills: z.ZodNullable<z.ZodNumber>;
                    saleKind: z.ZodNullable<z.ZodEnum<{
                        subscription: "subscription";
                        tip: "tip";
                        post: "post";
                        ppv: "ppv";
                    }>>;
                    home: z.ZodNullable<z.ZodString>;
                    reason: z.ZodNullable<z.ZodString>;
                    pot: z.ZodNullable<z.ZodString>;
                    waitsUntil: z.ZodNullable<z.ZodString>;
                    ruleVersion: z.ZodNullable<z.ZodString>;
                    shares: z.ZodArray<z.ZodObject<{
                        personCode: z.ZodNullable<z.ZodString>;
                        userId: z.ZodNumber;
                        shiftId: z.ZodNullable<z.ZodNumber>;
                        workRef: z.ZodNullable<z.ZodString>;
                        reportDate: z.ZodNullable<z.ZodString>;
                        daySource: z.ZodEnum<{
                            shift: "shift";
                            unresolved: "unresolved";
                            report: "report";
                            visit: "visit";
                            holding_shift: "holding_shift";
                            sale_day: "sale_day";
                        }>;
                        percent: z.ZodNumber;
                        mills: z.ZodNumber;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
                held: z.ZodDefault<z.ZodArray<z.ZodObject<{
                    seq: z.ZodNumber;
                    transactionId: z.ZodNumber;
                    reason: z.ZodEnum<{
                        page_outside_key: "page_outside_key";
                    }>;
                }, z.core.$strip>>>;
                next: z.ZodString;
                more: z.ZodBoolean;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        };
    };
};
