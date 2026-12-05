import { z } from "zod";
export declare const ofLinkFansRouteSchemas: {
    readonly ofLinkFansGet: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Read the fans one OnlyFans link brought, from the last walks of its fan lists, by money then newest";
        readonly querystring: z.ZodObject<{
            pageId: z.ZodCoercedNumber<unknown>;
            linkKind: z.ZodEnum<{
                tracking: "tracking";
                trial: "trial";
            }>;
            linkRef: z.ZodString;
            limit: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
            offset: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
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
            readonly 200: z.ZodObject<{
                generatedAt: z.ZodString;
                pageId: z.ZodNumber;
                linkKind: z.ZodEnum<{
                    tracking: "tracking";
                    trial: "trial";
                }>;
                linkRef: z.ZodString;
                total: z.ZodNumber;
                paying: z.ZodNullable<z.ZodNumber>;
                walkedAt: z.ZodNullable<z.ZodString>;
                limit: z.ZodNumber;
                offset: z.ZodNumber;
                fans: z.ZodArray<z.ZodObject<{
                    fanId: z.ZodNumber;
                    fanRef: z.ZodString;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                    deleted: z.ZodBoolean;
                    subscribedAt: z.ZodNullable<z.ZodString>;
                    firstSeenAt: z.ZodString;
                    status: z.ZodNullable<z.ZodEnum<{
                        active: "active";
                        left: "left";
                    }>>;
                    paidMills: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly ofLinkSourceGet: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Read whether one OnlyFans link ever had a source, which source it probably is, and every source to choose from";
        readonly querystring: z.ZodObject<{
            pageId: z.ZodCoercedNumber<unknown>;
            linkKind: z.ZodEnum<{
                tracking: "tracking";
                trial: "trial";
            }>;
            linkRef: z.ZodString;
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
            readonly 200: z.ZodObject<{
                pageId: z.ZodNumber;
                linkKind: z.ZodEnum<{
                    tracking: "tracking";
                    trial: "trial";
                }>;
                linkRef: z.ZodString;
                bound: z.ZodBoolean;
                proposedChannel: z.ZodNullable<z.ZodObject<{
                    channelKey: z.ZodString;
                    channelTitle: z.ZodString;
                }, z.core.$strip>>;
                channels: z.ZodArray<z.ZodObject<{
                    channelKey: z.ZodString;
                    channelTitle: z.ZodString;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly ofLinkSourcePut: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Give an OnlyFans link that never had a source its first one, from the link's creation (basis confirmed)";
        readonly description: string;
        readonly body: z.ZodObject<{
            pageId: z.ZodNumber;
            linkKind: z.ZodEnum<{
                tracking: "tracking";
                trial: "trial";
            }>;
            linkRef: z.ZodString;
            channelKey: z.ZodString;
        }, z.core.$strip>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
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
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                pageId: z.ZodNumber;
                linkKind: z.ZodEnum<{
                    tracking: "tracking";
                    trial: "trial";
                }>;
                linkRef: z.ZodString;
                bound: z.ZodBoolean;
                proposedChannel: z.ZodNullable<z.ZodObject<{
                    channelKey: z.ZodString;
                    channelTitle: z.ZodString;
                }, z.core.$strip>>;
                channels: z.ZodArray<z.ZodObject<{
                    channelKey: z.ZodString;
                    channelTitle: z.ZodString;
                }, z.core.$strip>>;
                validFrom: z.ZodString;
            }, z.core.$strip>;
        };
    };
};
