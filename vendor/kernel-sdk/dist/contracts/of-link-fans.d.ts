import { z } from "zod";
/**
 * Whether the fan is still subscribed, by the walks' own fields:
 *   active  in the link's subscriber list at its last walk, flagged active
 *           there, and not missed by two finished walks in a row — the
 *           period his spending counts for the link is open;
 *   left    flagged expired at his last sighting, or missed twice;
 *   null    known only from the tracking link's spenders list: the
 *           subscriber list never showed him.
 */
export declare const ofLinkFanStatusSchema: z.ZodEnum<{
    active: "active";
    left: "left";
}>;
export declare const ofLinkFanSchema: z.ZodObject<{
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
}, z.core.$strip>;
export type OfLinkFan = z.infer<typeof ofLinkFanSchema>;
export declare const ofLinkFansResponseSchema: z.ZodObject<{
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
export type OfLinkFansResponse = z.infer<typeof ofLinkFansResponseSchema>;
export declare const ofLinkSourceChoiceSchema: z.ZodObject<{
    channelKey: z.ZodString;
    channelTitle: z.ZodString;
}, z.core.$strip>;
export type OfLinkSourceChoice = z.infer<typeof ofLinkSourceChoiceSchema>;
export declare const ofLinkSourceResponseSchema: z.ZodObject<{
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
export type OfLinkSourceResponse = z.infer<typeof ofLinkSourceResponseSchema>;
export declare const ofLinkSourcePutBodySchema: z.ZodObject<{
    pageId: z.ZodNumber;
    linkKind: z.ZodEnum<{
        tracking: "tracking";
        trial: "trial";
    }>;
    linkRef: z.ZodString;
    channelKey: z.ZodString;
}, z.core.$strip>;
export type OfLinkSourcePutBody = z.infer<typeof ofLinkSourcePutBodySchema>;
export declare const ofLinkSourcePutResponseSchema: z.ZodObject<{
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
