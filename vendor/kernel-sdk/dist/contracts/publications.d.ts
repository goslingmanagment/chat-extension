import { z } from "zod";
export declare const publicationKindSchema: z.ZodEnum<{
    story: "story";
    fyp_post: "fyp_post";
    subscriber_post: "subscriber_post";
    paid_post: "paid_post";
    vault_album: "vault_album";
}>;
export declare const publicationStatusSchema: z.ZodEnum<{
    unknown: "unknown";
    cancelled: "cancelled";
    scheduled: "scheduled";
    draft: "draft";
    approved: "approved";
    submitting: "submitting";
    processing: "processing";
    published: "published";
    not_published: "not_published";
    rejected: "rejected";
    missed: "missed";
    withdrawn: "withdrawn";
}>;
/**
 * A file of the page's vault (the platform's media id) or one uploaded to Hub.
 * An uploaded file's `name` is the name this draft gives it: a vault album's
 * card is named by it (Hub keeps the same bytes once, under the name they first
 * came with); absent — the file's own name in Hub.
 */
export declare const publicationMediaInputSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    source: z.ZodLiteral<"vault">;
    mediaRef: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    source: z.ZodLiteral<"file">;
    fileId: z.ZodNumber;
    name: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "source">;
/**
 * An extra attachment of a Fansly post, after the post's own (the contract
 * §12.2: one per "Upload" window, each with its own audience): `everyone`;
 * `subscribers` (of `tierRefs`, or of every tier; with `priceMills`, anyone
 * else buys it); `paid` (`priceMills`; only subscribers buy it with
 * `subscribersOnly`, of `tierRefs` or of every tier). Previews belong to one
 * with a price, `previews[i]` to `media[i]`.
 */
export declare const publicationExtraAttachmentInputSchema: z.ZodObject<{
    access: z.ZodEnum<{
        subscribers: "subscribers";
        everyone: "everyone";
        paid: "paid";
    }>;
    media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>;
    previews: z.ZodDefault<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>>;
    tierRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    priceMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    subscribersOnly: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>;
/**
 * What a draft says. Kind decides the rest: a vault album (Fansly) is its title
 * in `text` and its files in order, up to PUBLICATION_VAULT_ALBUM_MEDIA_MAX,
 * nothing else; a post has at most PUBLICATION_MEDIA_MAX; a story is one file; previews and a
 * price are a paid post's, or a Fansly subscriber post's that anyone else may
 * buy (its subscribers see it free); FYP, walls, pins, reply locks and tiers
 * exist on Fansly only, and a Fansly paid post may be for subscribers only. An empty
 * `wallRefs` on Fansly means the page's default wall, resolved when the draft
 * is saved so the approval freezes it.
 */
export declare const publicationContentSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        story: "story";
        fyp_post: "fyp_post";
        subscriber_post: "subscriber_post";
        paid_post: "paid_post";
        vault_album: "vault_album";
    }>;
    text: z.ZodDefault<z.ZodString>;
    media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>;
    previews: z.ZodDefault<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>>;
    publishAt: z.ZodISODateTime;
    expiresAt: z.ZodDefault<z.ZodNullable<z.ZodISODateTime>>;
    wallRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    tierRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    priceMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    repost: z.ZodDefault<z.ZodBoolean>;
    pinWallRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    replyLock: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        subscribers: "subscribers";
        followers: "followers";
    }>>>;
    subscribersOnly: z.ZodDefault<z.ZodBoolean>;
    extraAttachments: z.ZodDefault<z.ZodArray<z.ZodObject<{
        access: z.ZodEnum<{
            subscribers: "subscribers";
            everyone: "everyone";
            paid: "paid";
        }>;
        media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            source: z.ZodLiteral<"vault">;
            mediaRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            source: z.ZodLiteral<"file">;
            fileId: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "source">>;
        previews: z.ZodDefault<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            source: z.ZodLiteral<"vault">;
            mediaRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            source: z.ZodLiteral<"file">;
            fileId: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "source">>>;
        tierRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
        priceMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        subscribersOnly: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>>>;
    vaultAlbumRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export type PublicationContentBody = z.infer<typeof publicationContentSchema>;
export declare const publicationCreateBodySchema: z.ZodObject<{
    kind: z.ZodEnum<{
        story: "story";
        fyp_post: "fyp_post";
        subscriber_post: "subscriber_post";
        paid_post: "paid_post";
        vault_album: "vault_album";
    }>;
    text: z.ZodDefault<z.ZodString>;
    media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>;
    previews: z.ZodDefault<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>>;
    publishAt: z.ZodISODateTime;
    expiresAt: z.ZodDefault<z.ZodNullable<z.ZodISODateTime>>;
    wallRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    tierRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    priceMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    repost: z.ZodDefault<z.ZodBoolean>;
    pinWallRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    replyLock: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        subscribers: "subscribers";
        followers: "followers";
    }>>>;
    subscribersOnly: z.ZodDefault<z.ZodBoolean>;
    extraAttachments: z.ZodDefault<z.ZodArray<z.ZodObject<{
        access: z.ZodEnum<{
            subscribers: "subscribers";
            everyone: "everyone";
            paid: "paid";
        }>;
        media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            source: z.ZodLiteral<"vault">;
            mediaRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            source: z.ZodLiteral<"file">;
            fileId: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "source">>;
        previews: z.ZodDefault<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            source: z.ZodLiteral<"vault">;
            mediaRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            source: z.ZodLiteral<"file">;
            fileId: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "source">>>;
        tierRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
        priceMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        subscribersOnly: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>>>;
    vaultAlbumRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    pageLabel: z.ZodString;
}, z.core.$strict>;
export type PublicationCreateBody = z.infer<typeof publicationCreateBodySchema>;
export declare const publicationUpdateBodySchema: z.ZodObject<{
    kind: z.ZodEnum<{
        story: "story";
        fyp_post: "fyp_post";
        subscriber_post: "subscriber_post";
        paid_post: "paid_post";
        vault_album: "vault_album";
    }>;
    text: z.ZodDefault<z.ZodString>;
    media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>;
    previews: z.ZodDefault<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>>;
    publishAt: z.ZodISODateTime;
    expiresAt: z.ZodDefault<z.ZodNullable<z.ZodISODateTime>>;
    wallRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    tierRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    priceMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    repost: z.ZodDefault<z.ZodBoolean>;
    pinWallRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    replyLock: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        subscribers: "subscribers";
        followers: "followers";
    }>>>;
    subscribersOnly: z.ZodDefault<z.ZodBoolean>;
    extraAttachments: z.ZodDefault<z.ZodArray<z.ZodObject<{
        access: z.ZodEnum<{
            subscribers: "subscribers";
            everyone: "everyone";
            paid: "paid";
        }>;
        media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            source: z.ZodLiteral<"vault">;
            mediaRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            source: z.ZodLiteral<"file">;
            fileId: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "source">>;
        previews: z.ZodDefault<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            source: z.ZodLiteral<"vault">;
            mediaRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            source: z.ZodLiteral<"file">;
            fileId: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "source">>>;
        tierRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
        priceMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        subscribersOnly: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>>>;
    vaultAlbumRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    version: z.ZodNumber;
}, z.core.$strict>;
export type PublicationUpdateBody = z.infer<typeof publicationUpdateBodySchema>;
export declare const agentPublicationCreateBodySchema: z.ZodObject<{
    kind: z.ZodEnum<{
        story: "story";
        fyp_post: "fyp_post";
        subscriber_post: "subscriber_post";
        paid_post: "paid_post";
        vault_album: "vault_album";
    }>;
    text: z.ZodDefault<z.ZodString>;
    media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>;
    previews: z.ZodDefault<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"vault">;
        mediaRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"file">;
        fileId: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "source">>>;
    publishAt: z.ZodISODateTime;
    expiresAt: z.ZodDefault<z.ZodNullable<z.ZodISODateTime>>;
    wallRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    tierRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    priceMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    repost: z.ZodDefault<z.ZodBoolean>;
    pinWallRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    replyLock: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        subscribers: "subscribers";
        followers: "followers";
    }>>>;
    subscribersOnly: z.ZodDefault<z.ZodBoolean>;
    extraAttachments: z.ZodDefault<z.ZodArray<z.ZodObject<{
        access: z.ZodEnum<{
            subscribers: "subscribers";
            everyone: "everyone";
            paid: "paid";
        }>;
        media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            source: z.ZodLiteral<"vault">;
            mediaRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            source: z.ZodLiteral<"file">;
            fileId: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "source">>;
        previews: z.ZodDefault<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            source: z.ZodLiteral<"vault">;
            mediaRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            source: z.ZodLiteral<"file">;
            fileId: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "source">>>;
        tierRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
        priceMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        subscribersOnly: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>>>;
    vaultAlbumRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    idempotencyKey: z.ZodString;
}, z.core.$strict>;
export type AgentPublicationCreateBody = z.infer<typeof agentPublicationCreateBodySchema>;
export declare const publicationFindingSchema: z.ZodObject<{
    code: z.ZodEnum<{
        publish_time_past: "publish_time_past";
        publish_time_far_future: "publish_time_far_future";
        file_of_another_model: "file_of_another_model";
        file_deleted: "file_deleted";
        media_not_on_page: "media_not_on_page";
        repost_within_threshold: "repost_within_threshold";
        posted_before: "posted_before";
        price_range_not_set: "price_range_not_set";
        price_out_of_range: "price_out_of_range";
        paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
        volume_high: "volume_high";
        daily_limit_exceeded: "daily_limit_exceeded";
        wall_not_on_page: "wall_not_on_page";
        wall_default_unknown: "wall_default_unknown";
        tier_not_on_page: "tier_not_on_page";
        onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
        onlyfans_file_too_large: "onlyfans_file_too_large";
        fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
        fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
        platform_schedule_incomplete: "platform_schedule_incomplete";
        forbidden_word: "forbidden_word";
    }>;
    severity: z.ZodEnum<{
        info: "info";
        blocking: "blocking";
        warning: "warning";
    }>;
    mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
}, z.core.$strip>;
export type PublicationFinding = z.infer<typeof publicationFindingSchema>;
export declare const publicationMediaSchema: z.ZodObject<{
    role: z.ZodEnum<{
        media: "media";
        preview: "preview";
    }>;
    position: z.ZodNumber;
    source: z.ZodEnum<{
        vault: "vault";
        file: "file";
    }>;
    mediaRef: z.ZodNullable<z.ZodString>;
    fileId: z.ZodNullable<z.ZodNumber>;
    attachment: z.ZodNumber;
    name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const publicationExtraAttachmentSchema: z.ZodObject<{
    attachment: z.ZodNumber;
    access: z.ZodEnum<{
        subscribers: "subscribers";
        everyone: "everyone";
        paid: "paid";
    }>;
    tierRefs: z.ZodArray<z.ZodString>;
    priceMills: z.ZodNullable<z.ZodNumber>;
    subscribersOnly: z.ZodBoolean;
}, z.core.$strip>;
/** One file of an OnlyFans album, in the approval's order (first file first). */
export declare const publicationAlbumFileSchema: z.ZodObject<{
    name: z.ZodString;
    bytes: z.ZodNumber;
    state: z.ZodEnum<{
        pending: "pending";
        unknown: "unknown";
        failed: "failed";
        too_big: "too_big";
        reused: "reused";
        in_album: "in_album";
        uploading: "uploading";
        uploaded: "uploaded";
        not_tried: "not_tried";
    }>;
    credits: z.ZodNumber;
}, z.core.$strip>;
/** The albums' credit account (OnlyFansAPI) as it stands now. */
export declare const publicationAlbumAccountSchema: z.ZodObject<{
    dailyCredits: z.ZodNumber;
    spentToday: z.ZodNumber;
    left: z.ZodNumber;
    balance: z.ZodNullable<z.ZodNumber>;
    centsPer1000: z.ZodNumber;
}, z.core.$strip>;
/**
 * An OnlyFans vault album's run (null for anything else): its step, its files
 * by outcome and the credits — the price by the estimate (the one the
 * executor kept with the run once it started; before, the same function's
 * price of the files as they stand) and what it spent.
 */
export declare const publicationAlbumRunSchema: z.ZodObject<{
    step: z.ZodNullable<z.ZodEnum<{
        uploads: "uploads";
        done: "done";
        read: "read";
        add: "add";
        album: "album";
        contents: "contents";
    }>>;
    files: z.ZodNumber;
    done: z.ZodNumber;
    reused: z.ZodNumber;
    refused: z.ZodNumber;
    unknown: z.ZodNumber;
    notTried: z.ZodNumber;
    tooBig: z.ZodNumber;
    currentFile: z.ZodNullable<z.ZodString>;
    estimateCredits: z.ZodNumber;
    spentCredits: z.ZodNumber;
    stopReason: z.ZodNullable<z.ZodString>;
    fileList: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        bytes: z.ZodNumber;
        state: z.ZodEnum<{
            pending: "pending";
            unknown: "unknown";
            failed: "failed";
            too_big: "too_big";
            reused: "reused";
            in_album: "in_album";
            uploading: "uploading";
            uploaded: "uploaded";
            not_tried: "not_tried";
        }>;
        credits: z.ZodNumber;
    }, z.core.$strip>>;
    account: z.ZodNullable<z.ZodObject<{
        dailyCredits: z.ZodNumber;
        spentToday: z.ZodNumber;
        left: z.ZodNumber;
        balance: z.ZodNullable<z.ZodNumber>;
        centsPer1000: z.ZodNumber;
    }, z.core.$strip>>;
    linkMaxBytes: z.ZodNumber;
}, z.core.$strip>;
export type PublicationAlbumRun = z.infer<typeof publicationAlbumRunSchema>;
export declare const publicationSchema: z.ZodObject<{
    id: z.ZodNumber;
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    kind: z.ZodEnum<{
        story: "story";
        fyp_post: "fyp_post";
        subscriber_post: "subscriber_post";
        paid_post: "paid_post";
        vault_album: "vault_album";
    }>;
    status: z.ZodEnum<{
        unknown: "unknown";
        cancelled: "cancelled";
        scheduled: "scheduled";
        draft: "draft";
        approved: "approved";
        submitting: "submitting";
        processing: "processing";
        published: "published";
        not_published: "not_published";
        rejected: "rejected";
        missed: "missed";
        withdrawn: "withdrawn";
    }>;
    version: z.ZodNumber;
    text: z.ZodString;
    publishAt: z.ZodString;
    expiresAt: z.ZodNullable<z.ZodString>;
    wallRefs: z.ZodArray<z.ZodString>;
    tierRefs: z.ZodArray<z.ZodString>;
    priceMills: z.ZodNullable<z.ZodNumber>;
    repost: z.ZodBoolean;
    pinWallRefs: z.ZodArray<z.ZodString>;
    replyLock: z.ZodArray<z.ZodEnum<{
        subscribers: "subscribers";
        followers: "followers";
    }>>;
    subscribersOnly: z.ZodBoolean;
    extraAttachments: z.ZodArray<z.ZodObject<{
        attachment: z.ZodNumber;
        access: z.ZodEnum<{
            subscribers: "subscribers";
            everyone: "everyone";
            paid: "paid";
        }>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        subscribersOnly: z.ZodBoolean;
    }, z.core.$strip>>;
    media: z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            media: "media";
            preview: "preview";
        }>;
        position: z.ZodNumber;
        source: z.ZodEnum<{
            vault: "vault";
            file: "file";
        }>;
        mediaRef: z.ZodNullable<z.ZodString>;
        fileId: z.ZodNullable<z.ZodNumber>;
        attachment: z.ZodNumber;
        name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    findings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<{
            publish_time_past: "publish_time_past";
            publish_time_far_future: "publish_time_far_future";
            file_of_another_model: "file_of_another_model";
            file_deleted: "file_deleted";
            media_not_on_page: "media_not_on_page";
            repost_within_threshold: "repost_within_threshold";
            posted_before: "posted_before";
            price_range_not_set: "price_range_not_set";
            price_out_of_range: "price_out_of_range";
            paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
            volume_high: "volume_high";
            daily_limit_exceeded: "daily_limit_exceeded";
            wall_not_on_page: "wall_not_on_page";
            wall_default_unknown: "wall_default_unknown";
            tier_not_on_page: "tier_not_on_page";
            onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
            onlyfans_file_too_large: "onlyfans_file_too_large";
            fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
            fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
            platform_schedule_incomplete: "platform_schedule_incomplete";
            forbidden_word: "forbidden_word";
        }>;
        severity: z.ZodEnum<{
            info: "info";
            blocking: "blocking";
            warning: "warning";
        }>;
        mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
    }, z.core.$strip>>;
    blocked: z.ZodBoolean;
    author: z.ZodObject<{
        kind: z.ZodEnum<{
            human: "human";
            agent: "agent";
        }>;
        userId: z.ZodNullable<z.ZodNumber>;
        agentKeyId: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>;
    approvedRevisionId: z.ZodNullable<z.ZodNumber>;
    platformPostRef: z.ZodNullable<z.ZodString>;
    vaultAlbumRef: z.ZodNullable<z.ZodString>;
    statusReason: z.ZodNullable<z.ZodString>;
    previousPublicationId: z.ZodNullable<z.ZodNumber>;
    withdrawal: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        errorCode: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    deletion: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        errorCode: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        step: z.ZodNullable<z.ZodEnum<{
            uploads: "uploads";
            done: "done";
            read: "read";
            add: "add";
            album: "album";
            contents: "contents";
        }>>;
        files: z.ZodNumber;
        done: z.ZodNumber;
        reused: z.ZodNumber;
        refused: z.ZodNumber;
        unknown: z.ZodNumber;
        notTried: z.ZodNumber;
        tooBig: z.ZodNumber;
        currentFile: z.ZodNullable<z.ZodString>;
        estimateCredits: z.ZodNumber;
        spentCredits: z.ZodNumber;
        stopReason: z.ZodNullable<z.ZodString>;
        fileList: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            bytes: z.ZodNumber;
            state: z.ZodEnum<{
                pending: "pending";
                unknown: "unknown";
                failed: "failed";
                too_big: "too_big";
                reused: "reused";
                in_album: "in_album";
                uploading: "uploading";
                uploaded: "uploaded";
                not_tried: "not_tried";
            }>;
            credits: z.ZodNumber;
        }, z.core.$strip>>;
        account: z.ZodNullable<z.ZodObject<{
            dailyCredits: z.ZodNumber;
            spentToday: z.ZodNumber;
            left: z.ZodNumber;
            balance: z.ZodNullable<z.ZodNumber>;
            centsPer1000: z.ZodNumber;
        }, z.core.$strip>>;
        linkMaxBytes: z.ZodNumber;
    }, z.core.$strip>>>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    statusChangedAt: z.ZodString;
}, z.core.$strip>;
export type PublicationWire = z.infer<typeof publicationSchema>;
export declare const publicationStatusEventSchema: z.ZodObject<{
    fromStatus: z.ZodNullable<z.ZodEnum<{
        unknown: "unknown";
        cancelled: "cancelled";
        scheduled: "scheduled";
        draft: "draft";
        approved: "approved";
        submitting: "submitting";
        processing: "processing";
        published: "published";
        not_published: "not_published";
        rejected: "rejected";
        missed: "missed";
        withdrawn: "withdrawn";
    }>>;
    toStatus: z.ZodEnum<{
        unknown: "unknown";
        cancelled: "cancelled";
        scheduled: "scheduled";
        draft: "draft";
        approved: "approved";
        submitting: "submitting";
        processing: "processing";
        published: "published";
        not_published: "not_published";
        rejected: "rejected";
        missed: "missed";
        withdrawn: "withdrawn";
    }>;
    actorKind: z.ZodEnum<{
        human: "human";
        agent: "agent";
        hub: "hub";
    }>;
    actorUserId: z.ZodNullable<z.ZodNumber>;
    actorAgentKeyId: z.ZodNullable<z.ZodNumber>;
    reason: z.ZodNullable<z.ZodString>;
    at: z.ZodString;
}, z.core.$strip>;
export declare const publicationDetailSchema: z.ZodObject<{
    id: z.ZodNumber;
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    kind: z.ZodEnum<{
        story: "story";
        fyp_post: "fyp_post";
        subscriber_post: "subscriber_post";
        paid_post: "paid_post";
        vault_album: "vault_album";
    }>;
    status: z.ZodEnum<{
        unknown: "unknown";
        cancelled: "cancelled";
        scheduled: "scheduled";
        draft: "draft";
        approved: "approved";
        submitting: "submitting";
        processing: "processing";
        published: "published";
        not_published: "not_published";
        rejected: "rejected";
        missed: "missed";
        withdrawn: "withdrawn";
    }>;
    version: z.ZodNumber;
    text: z.ZodString;
    publishAt: z.ZodString;
    expiresAt: z.ZodNullable<z.ZodString>;
    wallRefs: z.ZodArray<z.ZodString>;
    tierRefs: z.ZodArray<z.ZodString>;
    priceMills: z.ZodNullable<z.ZodNumber>;
    repost: z.ZodBoolean;
    pinWallRefs: z.ZodArray<z.ZodString>;
    replyLock: z.ZodArray<z.ZodEnum<{
        subscribers: "subscribers";
        followers: "followers";
    }>>;
    subscribersOnly: z.ZodBoolean;
    extraAttachments: z.ZodArray<z.ZodObject<{
        attachment: z.ZodNumber;
        access: z.ZodEnum<{
            subscribers: "subscribers";
            everyone: "everyone";
            paid: "paid";
        }>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        subscribersOnly: z.ZodBoolean;
    }, z.core.$strip>>;
    media: z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            media: "media";
            preview: "preview";
        }>;
        position: z.ZodNumber;
        source: z.ZodEnum<{
            vault: "vault";
            file: "file";
        }>;
        mediaRef: z.ZodNullable<z.ZodString>;
        fileId: z.ZodNullable<z.ZodNumber>;
        attachment: z.ZodNumber;
        name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    findings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<{
            publish_time_past: "publish_time_past";
            publish_time_far_future: "publish_time_far_future";
            file_of_another_model: "file_of_another_model";
            file_deleted: "file_deleted";
            media_not_on_page: "media_not_on_page";
            repost_within_threshold: "repost_within_threshold";
            posted_before: "posted_before";
            price_range_not_set: "price_range_not_set";
            price_out_of_range: "price_out_of_range";
            paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
            volume_high: "volume_high";
            daily_limit_exceeded: "daily_limit_exceeded";
            wall_not_on_page: "wall_not_on_page";
            wall_default_unknown: "wall_default_unknown";
            tier_not_on_page: "tier_not_on_page";
            onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
            onlyfans_file_too_large: "onlyfans_file_too_large";
            fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
            fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
            platform_schedule_incomplete: "platform_schedule_incomplete";
            forbidden_word: "forbidden_word";
        }>;
        severity: z.ZodEnum<{
            info: "info";
            blocking: "blocking";
            warning: "warning";
        }>;
        mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
    }, z.core.$strip>>;
    blocked: z.ZodBoolean;
    author: z.ZodObject<{
        kind: z.ZodEnum<{
            human: "human";
            agent: "agent";
        }>;
        userId: z.ZodNullable<z.ZodNumber>;
        agentKeyId: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>;
    approvedRevisionId: z.ZodNullable<z.ZodNumber>;
    platformPostRef: z.ZodNullable<z.ZodString>;
    vaultAlbumRef: z.ZodNullable<z.ZodString>;
    statusReason: z.ZodNullable<z.ZodString>;
    previousPublicationId: z.ZodNullable<z.ZodNumber>;
    withdrawal: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        errorCode: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    deletion: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        errorCode: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        step: z.ZodNullable<z.ZodEnum<{
            uploads: "uploads";
            done: "done";
            read: "read";
            add: "add";
            album: "album";
            contents: "contents";
        }>>;
        files: z.ZodNumber;
        done: z.ZodNumber;
        reused: z.ZodNumber;
        refused: z.ZodNumber;
        unknown: z.ZodNumber;
        notTried: z.ZodNumber;
        tooBig: z.ZodNumber;
        currentFile: z.ZodNullable<z.ZodString>;
        estimateCredits: z.ZodNumber;
        spentCredits: z.ZodNumber;
        stopReason: z.ZodNullable<z.ZodString>;
        fileList: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            bytes: z.ZodNumber;
            state: z.ZodEnum<{
                pending: "pending";
                unknown: "unknown";
                failed: "failed";
                too_big: "too_big";
                reused: "reused";
                in_album: "in_album";
                uploading: "uploading";
                uploaded: "uploaded";
                not_tried: "not_tried";
            }>;
            credits: z.ZodNumber;
        }, z.core.$strip>>;
        account: z.ZodNullable<z.ZodObject<{
            dailyCredits: z.ZodNumber;
            spentToday: z.ZodNumber;
            left: z.ZodNumber;
            balance: z.ZodNullable<z.ZodNumber>;
            centsPer1000: z.ZodNumber;
        }, z.core.$strip>>;
        linkMaxBytes: z.ZodNumber;
    }, z.core.$strip>>>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    statusChangedAt: z.ZodString;
    events: z.ZodArray<z.ZodObject<{
        fromStatus: z.ZodNullable<z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>>;
        toStatus: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        actorKind: z.ZodEnum<{
            human: "human";
            agent: "agent";
            hub: "hub";
        }>;
        actorUserId: z.ZodNullable<z.ZodNumber>;
        actorAgentKeyId: z.ZodNullable<z.ZodNumber>;
        reason: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    revision: z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        fingerprint: z.ZodString;
        approvedByUserId: z.ZodNumber;
        approvedAt: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type PublicationDetail = z.infer<typeof publicationDetailSchema>;
/**
 * The card through the person's door (ContentOps' «Публикации», products package C2): the detail with the names of
 * who drafted, approved and moved the post — a person by the registry's display name, an agent by its key's name.
 * A login without a person in the registry has no name here: never the login itself.
 */
/**
 * Hub's words of a publication's codes, for the person's door (publication-words.ts, the one table): ContentOps shows
 * these and keeps no table of its own.
 */
export declare const publicationWordsSchema: z.ZodObject<{
    statusReason: z.ZodNullable<z.ZodString>;
    statusReasonParts: z.ZodNullable<z.ZodArray<z.ZodObject<{
        text: z.ZodString;
        names: z.ZodArray<z.ZodString>;
    }, z.core.$strip>>>;
    findings: z.ZodArray<z.ZodString>;
    command: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const personPublicationSchema: z.ZodObject<{
    id: z.ZodNumber;
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    kind: z.ZodEnum<{
        story: "story";
        fyp_post: "fyp_post";
        subscriber_post: "subscriber_post";
        paid_post: "paid_post";
        vault_album: "vault_album";
    }>;
    status: z.ZodEnum<{
        unknown: "unknown";
        cancelled: "cancelled";
        scheduled: "scheduled";
        draft: "draft";
        approved: "approved";
        submitting: "submitting";
        processing: "processing";
        published: "published";
        not_published: "not_published";
        rejected: "rejected";
        missed: "missed";
        withdrawn: "withdrawn";
    }>;
    version: z.ZodNumber;
    text: z.ZodString;
    publishAt: z.ZodString;
    expiresAt: z.ZodNullable<z.ZodString>;
    wallRefs: z.ZodArray<z.ZodString>;
    tierRefs: z.ZodArray<z.ZodString>;
    priceMills: z.ZodNullable<z.ZodNumber>;
    repost: z.ZodBoolean;
    pinWallRefs: z.ZodArray<z.ZodString>;
    replyLock: z.ZodArray<z.ZodEnum<{
        subscribers: "subscribers";
        followers: "followers";
    }>>;
    subscribersOnly: z.ZodBoolean;
    extraAttachments: z.ZodArray<z.ZodObject<{
        attachment: z.ZodNumber;
        access: z.ZodEnum<{
            subscribers: "subscribers";
            everyone: "everyone";
            paid: "paid";
        }>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        subscribersOnly: z.ZodBoolean;
    }, z.core.$strip>>;
    media: z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            media: "media";
            preview: "preview";
        }>;
        position: z.ZodNumber;
        source: z.ZodEnum<{
            vault: "vault";
            file: "file";
        }>;
        mediaRef: z.ZodNullable<z.ZodString>;
        fileId: z.ZodNullable<z.ZodNumber>;
        attachment: z.ZodNumber;
        name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    findings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<{
            publish_time_past: "publish_time_past";
            publish_time_far_future: "publish_time_far_future";
            file_of_another_model: "file_of_another_model";
            file_deleted: "file_deleted";
            media_not_on_page: "media_not_on_page";
            repost_within_threshold: "repost_within_threshold";
            posted_before: "posted_before";
            price_range_not_set: "price_range_not_set";
            price_out_of_range: "price_out_of_range";
            paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
            volume_high: "volume_high";
            daily_limit_exceeded: "daily_limit_exceeded";
            wall_not_on_page: "wall_not_on_page";
            wall_default_unknown: "wall_default_unknown";
            tier_not_on_page: "tier_not_on_page";
            onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
            onlyfans_file_too_large: "onlyfans_file_too_large";
            fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
            fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
            platform_schedule_incomplete: "platform_schedule_incomplete";
            forbidden_word: "forbidden_word";
        }>;
        severity: z.ZodEnum<{
            info: "info";
            blocking: "blocking";
            warning: "warning";
        }>;
        mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
    }, z.core.$strip>>;
    blocked: z.ZodBoolean;
    author: z.ZodObject<{
        kind: z.ZodEnum<{
            human: "human";
            agent: "agent";
        }>;
        userId: z.ZodNullable<z.ZodNumber>;
        agentKeyId: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>;
    approvedRevisionId: z.ZodNullable<z.ZodNumber>;
    platformPostRef: z.ZodNullable<z.ZodString>;
    vaultAlbumRef: z.ZodNullable<z.ZodString>;
    statusReason: z.ZodNullable<z.ZodString>;
    previousPublicationId: z.ZodNullable<z.ZodNumber>;
    withdrawal: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        errorCode: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    deletion: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        errorCode: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        step: z.ZodNullable<z.ZodEnum<{
            uploads: "uploads";
            done: "done";
            read: "read";
            add: "add";
            album: "album";
            contents: "contents";
        }>>;
        files: z.ZodNumber;
        done: z.ZodNumber;
        reused: z.ZodNumber;
        refused: z.ZodNumber;
        unknown: z.ZodNumber;
        notTried: z.ZodNumber;
        tooBig: z.ZodNumber;
        currentFile: z.ZodNullable<z.ZodString>;
        estimateCredits: z.ZodNumber;
        spentCredits: z.ZodNumber;
        stopReason: z.ZodNullable<z.ZodString>;
        fileList: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            bytes: z.ZodNumber;
            state: z.ZodEnum<{
                pending: "pending";
                unknown: "unknown";
                failed: "failed";
                too_big: "too_big";
                reused: "reused";
                in_album: "in_album";
                uploading: "uploading";
                uploaded: "uploaded";
                not_tried: "not_tried";
            }>;
            credits: z.ZodNumber;
        }, z.core.$strip>>;
        account: z.ZodNullable<z.ZodObject<{
            dailyCredits: z.ZodNumber;
            spentToday: z.ZodNumber;
            left: z.ZodNumber;
            balance: z.ZodNullable<z.ZodNumber>;
            centsPer1000: z.ZodNumber;
        }, z.core.$strip>>;
        linkMaxBytes: z.ZodNumber;
    }, z.core.$strip>>>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    statusChangedAt: z.ZodString;
    words: z.ZodObject<{
        statusReason: z.ZodNullable<z.ZodString>;
        statusReasonParts: z.ZodNullable<z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            names: z.ZodArray<z.ZodString>;
        }, z.core.$strip>>>;
        findings: z.ZodArray<z.ZodString>;
        command: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const personPublicationListResponseSchema: z.ZodObject<{
    publications: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        kind: z.ZodEnum<{
            story: "story";
            fyp_post: "fyp_post";
            subscriber_post: "subscriber_post";
            paid_post: "paid_post";
            vault_album: "vault_album";
        }>;
        status: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        version: z.ZodNumber;
        text: z.ZodString;
        publishAt: z.ZodString;
        expiresAt: z.ZodNullable<z.ZodString>;
        wallRefs: z.ZodArray<z.ZodString>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        repost: z.ZodBoolean;
        pinWallRefs: z.ZodArray<z.ZodString>;
        replyLock: z.ZodArray<z.ZodEnum<{
            subscribers: "subscribers";
            followers: "followers";
        }>>;
        subscribersOnly: z.ZodBoolean;
        extraAttachments: z.ZodArray<z.ZodObject<{
            attachment: z.ZodNumber;
            access: z.ZodEnum<{
                subscribers: "subscribers";
                everyone: "everyone";
                paid: "paid";
            }>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            subscribersOnly: z.ZodBoolean;
        }, z.core.$strip>>;
        media: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                media: "media";
                preview: "preview";
            }>;
            position: z.ZodNumber;
            source: z.ZodEnum<{
                vault: "vault";
                file: "file";
            }>;
            mediaRef: z.ZodNullable<z.ZodString>;
            fileId: z.ZodNullable<z.ZodNumber>;
            attachment: z.ZodNumber;
            name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, z.core.$strip>>;
        findings: z.ZodArray<z.ZodObject<{
            code: z.ZodEnum<{
                publish_time_past: "publish_time_past";
                publish_time_far_future: "publish_time_far_future";
                file_of_another_model: "file_of_another_model";
                file_deleted: "file_deleted";
                media_not_on_page: "media_not_on_page";
                repost_within_threshold: "repost_within_threshold";
                posted_before: "posted_before";
                price_range_not_set: "price_range_not_set";
                price_out_of_range: "price_out_of_range";
                paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                volume_high: "volume_high";
                daily_limit_exceeded: "daily_limit_exceeded";
                wall_not_on_page: "wall_not_on_page";
                wall_default_unknown: "wall_default_unknown";
                tier_not_on_page: "tier_not_on_page";
                onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                onlyfans_file_too_large: "onlyfans_file_too_large";
                fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                platform_schedule_incomplete: "platform_schedule_incomplete";
                forbidden_word: "forbidden_word";
            }>;
            severity: z.ZodEnum<{
                info: "info";
                blocking: "blocking";
                warning: "warning";
            }>;
            mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
        }, z.core.$strip>>;
        blocked: z.ZodBoolean;
        author: z.ZodObject<{
            kind: z.ZodEnum<{
                human: "human";
                agent: "agent";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            agentKeyId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
        approvedRevisionId: z.ZodNullable<z.ZodNumber>;
        platformPostRef: z.ZodNullable<z.ZodString>;
        vaultAlbumRef: z.ZodNullable<z.ZodString>;
        statusReason: z.ZodNullable<z.ZodString>;
        previousPublicationId: z.ZodNullable<z.ZodNumber>;
        withdrawal: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        deletion: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            step: z.ZodNullable<z.ZodEnum<{
                uploads: "uploads";
                done: "done";
                read: "read";
                add: "add";
                album: "album";
                contents: "contents";
            }>>;
            files: z.ZodNumber;
            done: z.ZodNumber;
            reused: z.ZodNumber;
            refused: z.ZodNumber;
            unknown: z.ZodNumber;
            notTried: z.ZodNumber;
            tooBig: z.ZodNumber;
            currentFile: z.ZodNullable<z.ZodString>;
            estimateCredits: z.ZodNumber;
            spentCredits: z.ZodNumber;
            stopReason: z.ZodNullable<z.ZodString>;
            fileList: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                bytes: z.ZodNumber;
                state: z.ZodEnum<{
                    pending: "pending";
                    unknown: "unknown";
                    failed: "failed";
                    too_big: "too_big";
                    reused: "reused";
                    in_album: "in_album";
                    uploading: "uploading";
                    uploaded: "uploaded";
                    not_tried: "not_tried";
                }>;
                credits: z.ZodNumber;
            }, z.core.$strip>>;
            account: z.ZodNullable<z.ZodObject<{
                dailyCredits: z.ZodNumber;
                spentToday: z.ZodNumber;
                left: z.ZodNumber;
                balance: z.ZodNullable<z.ZodNumber>;
                centsPer1000: z.ZodNumber;
            }, z.core.$strip>>;
            linkMaxBytes: z.ZodNumber;
        }, z.core.$strip>>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        statusChangedAt: z.ZodString;
        words: z.ZodObject<{
            statusReason: z.ZodNullable<z.ZodString>;
            statusReasonParts: z.ZodNullable<z.ZodArray<z.ZodObject<{
                text: z.ZodString;
                names: z.ZodArray<z.ZodString>;
            }, z.core.$strip>>>;
            findings: z.ZodArray<z.ZodString>;
            command: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/** A vault album's run in words: progress, files left out, why the uploads stopped, the price, the day's ceiling. */
export declare const albumRunWordsSchema: z.ZodObject<{
    landed: z.ZodString;
    current: z.ZodNullable<z.ZodString>;
    missing: z.ZodNullable<z.ZodString>;
    stop: z.ZodNullable<z.ZodString>;
    price: z.ZodString;
    ceiling: z.ZodNullable<z.ZodString>;
    files: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        size: z.ZodString;
        state: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const personPublicationDetailSchema: z.ZodObject<{
    id: z.ZodNumber;
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    kind: z.ZodEnum<{
        story: "story";
        fyp_post: "fyp_post";
        subscriber_post: "subscriber_post";
        paid_post: "paid_post";
        vault_album: "vault_album";
    }>;
    status: z.ZodEnum<{
        unknown: "unknown";
        cancelled: "cancelled";
        scheduled: "scheduled";
        draft: "draft";
        approved: "approved";
        submitting: "submitting";
        processing: "processing";
        published: "published";
        not_published: "not_published";
        rejected: "rejected";
        missed: "missed";
        withdrawn: "withdrawn";
    }>;
    version: z.ZodNumber;
    text: z.ZodString;
    publishAt: z.ZodString;
    expiresAt: z.ZodNullable<z.ZodString>;
    wallRefs: z.ZodArray<z.ZodString>;
    tierRefs: z.ZodArray<z.ZodString>;
    priceMills: z.ZodNullable<z.ZodNumber>;
    repost: z.ZodBoolean;
    pinWallRefs: z.ZodArray<z.ZodString>;
    replyLock: z.ZodArray<z.ZodEnum<{
        subscribers: "subscribers";
        followers: "followers";
    }>>;
    subscribersOnly: z.ZodBoolean;
    extraAttachments: z.ZodArray<z.ZodObject<{
        attachment: z.ZodNumber;
        access: z.ZodEnum<{
            subscribers: "subscribers";
            everyone: "everyone";
            paid: "paid";
        }>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        subscribersOnly: z.ZodBoolean;
    }, z.core.$strip>>;
    media: z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            media: "media";
            preview: "preview";
        }>;
        position: z.ZodNumber;
        source: z.ZodEnum<{
            vault: "vault";
            file: "file";
        }>;
        mediaRef: z.ZodNullable<z.ZodString>;
        fileId: z.ZodNullable<z.ZodNumber>;
        attachment: z.ZodNumber;
        name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    findings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<{
            publish_time_past: "publish_time_past";
            publish_time_far_future: "publish_time_far_future";
            file_of_another_model: "file_of_another_model";
            file_deleted: "file_deleted";
            media_not_on_page: "media_not_on_page";
            repost_within_threshold: "repost_within_threshold";
            posted_before: "posted_before";
            price_range_not_set: "price_range_not_set";
            price_out_of_range: "price_out_of_range";
            paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
            volume_high: "volume_high";
            daily_limit_exceeded: "daily_limit_exceeded";
            wall_not_on_page: "wall_not_on_page";
            wall_default_unknown: "wall_default_unknown";
            tier_not_on_page: "tier_not_on_page";
            onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
            onlyfans_file_too_large: "onlyfans_file_too_large";
            fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
            fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
            platform_schedule_incomplete: "platform_schedule_incomplete";
            forbidden_word: "forbidden_word";
        }>;
        severity: z.ZodEnum<{
            info: "info";
            blocking: "blocking";
            warning: "warning";
        }>;
        mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
        detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
    }, z.core.$strip>>;
    blocked: z.ZodBoolean;
    author: z.ZodObject<{
        kind: z.ZodEnum<{
            human: "human";
            agent: "agent";
        }>;
        userId: z.ZodNullable<z.ZodNumber>;
        agentKeyId: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>;
    approvedRevisionId: z.ZodNullable<z.ZodNumber>;
    platformPostRef: z.ZodNullable<z.ZodString>;
    vaultAlbumRef: z.ZodNullable<z.ZodString>;
    statusReason: z.ZodNullable<z.ZodString>;
    previousPublicationId: z.ZodNullable<z.ZodNumber>;
    withdrawal: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        errorCode: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    deletion: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        errorCode: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        step: z.ZodNullable<z.ZodEnum<{
            uploads: "uploads";
            done: "done";
            read: "read";
            add: "add";
            album: "album";
            contents: "contents";
        }>>;
        files: z.ZodNumber;
        done: z.ZodNumber;
        reused: z.ZodNumber;
        refused: z.ZodNumber;
        unknown: z.ZodNumber;
        notTried: z.ZodNumber;
        tooBig: z.ZodNumber;
        currentFile: z.ZodNullable<z.ZodString>;
        estimateCredits: z.ZodNumber;
        spentCredits: z.ZodNumber;
        stopReason: z.ZodNullable<z.ZodString>;
        fileList: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            bytes: z.ZodNumber;
            state: z.ZodEnum<{
                pending: "pending";
                unknown: "unknown";
                failed: "failed";
                too_big: "too_big";
                reused: "reused";
                in_album: "in_album";
                uploading: "uploading";
                uploaded: "uploaded";
                not_tried: "not_tried";
            }>;
            credits: z.ZodNumber;
        }, z.core.$strip>>;
        account: z.ZodNullable<z.ZodObject<{
            dailyCredits: z.ZodNumber;
            spentToday: z.ZodNumber;
            left: z.ZodNumber;
            balance: z.ZodNullable<z.ZodNumber>;
            centsPer1000: z.ZodNumber;
        }, z.core.$strip>>;
        linkMaxBytes: z.ZodNumber;
    }, z.core.$strip>>>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    statusChangedAt: z.ZodString;
    events: z.ZodArray<z.ZodObject<{
        fromStatus: z.ZodNullable<z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>>;
        toStatus: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        actorKind: z.ZodEnum<{
            human: "human";
            agent: "agent";
            hub: "hub";
        }>;
        actorUserId: z.ZodNullable<z.ZodNumber>;
        actorAgentKeyId: z.ZodNullable<z.ZodNumber>;
        reason: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>;
    revision: z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        fingerprint: z.ZodString;
        approvedByUserId: z.ZodNumber;
        approvedAt: z.ZodString;
    }, z.core.$strip>>;
    names: z.ZodObject<{
        users: z.ZodArray<z.ZodObject<{
            id: z.ZodNumber;
            name: z.ZodString;
        }, z.core.$strip>>;
        agentKeys: z.ZodArray<z.ZodObject<{
            id: z.ZodNumber;
            name: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    words: z.ZodObject<{
        statusReason: z.ZodNullable<z.ZodString>;
        statusReasonParts: z.ZodNullable<z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            names: z.ZodArray<z.ZodString>;
        }, z.core.$strip>>>;
        findings: z.ZodArray<z.ZodString>;
        command: z.ZodNullable<z.ZodString>;
        events: z.ZodArray<z.ZodNullable<z.ZodString>>;
        album: z.ZodNullable<z.ZodObject<{
            landed: z.ZodString;
            current: z.ZodNullable<z.ZodString>;
            missing: z.ZodNullable<z.ZodString>;
            stop: z.ZodNullable<z.ZodString>;
            price: z.ZodString;
            ceiling: z.ZodNullable<z.ZodString>;
            files: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                size: z.ZodString;
                state: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type PersonPublicationDetail = z.infer<typeof personPublicationDetailSchema>;
export declare const publicationListQuerySchema: z.ZodObject<{
    pageLabel: z.ZodOptional<z.ZodString>;
    modelSlug: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        unknown: "unknown";
        cancelled: "cancelled";
        scheduled: "scheduled";
        draft: "draft";
        approved: "approved";
        submitting: "submitting";
        processing: "processing";
        published: "published";
        not_published: "not_published";
        rejected: "rejected";
        missed: "missed";
        withdrawn: "withdrawn";
    }>>;
    from: z.ZodOptional<z.ZodISODateTime>;
    to: z.ZodOptional<z.ZodISODateTime>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const agentPublicationListQuerySchema: z.ZodObject<{
    from: z.ZodOptional<z.ZodISODateTime>;
    to: z.ZodOptional<z.ZodISODateTime>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    status: z.ZodOptional<z.ZodEnum<{
        unknown: "unknown";
        cancelled: "cancelled";
        scheduled: "scheduled";
        draft: "draft";
        approved: "approved";
        submitting: "submitting";
        processing: "processing";
        published: "published";
        not_published: "not_published";
        rejected: "rejected";
        missed: "missed";
        withdrawn: "withdrawn";
    }>>;
}, z.core.$strip>;
export declare const publicationListResponseSchema: z.ZodObject<{
    publications: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        kind: z.ZodEnum<{
            story: "story";
            fyp_post: "fyp_post";
            subscriber_post: "subscriber_post";
            paid_post: "paid_post";
            vault_album: "vault_album";
        }>;
        status: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        version: z.ZodNumber;
        text: z.ZodString;
        publishAt: z.ZodString;
        expiresAt: z.ZodNullable<z.ZodString>;
        wallRefs: z.ZodArray<z.ZodString>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        repost: z.ZodBoolean;
        pinWallRefs: z.ZodArray<z.ZodString>;
        replyLock: z.ZodArray<z.ZodEnum<{
            subscribers: "subscribers";
            followers: "followers";
        }>>;
        subscribersOnly: z.ZodBoolean;
        extraAttachments: z.ZodArray<z.ZodObject<{
            attachment: z.ZodNumber;
            access: z.ZodEnum<{
                subscribers: "subscribers";
                everyone: "everyone";
                paid: "paid";
            }>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            subscribersOnly: z.ZodBoolean;
        }, z.core.$strip>>;
        media: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                media: "media";
                preview: "preview";
            }>;
            position: z.ZodNumber;
            source: z.ZodEnum<{
                vault: "vault";
                file: "file";
            }>;
            mediaRef: z.ZodNullable<z.ZodString>;
            fileId: z.ZodNullable<z.ZodNumber>;
            attachment: z.ZodNumber;
            name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, z.core.$strip>>;
        findings: z.ZodArray<z.ZodObject<{
            code: z.ZodEnum<{
                publish_time_past: "publish_time_past";
                publish_time_far_future: "publish_time_far_future";
                file_of_another_model: "file_of_another_model";
                file_deleted: "file_deleted";
                media_not_on_page: "media_not_on_page";
                repost_within_threshold: "repost_within_threshold";
                posted_before: "posted_before";
                price_range_not_set: "price_range_not_set";
                price_out_of_range: "price_out_of_range";
                paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                volume_high: "volume_high";
                daily_limit_exceeded: "daily_limit_exceeded";
                wall_not_on_page: "wall_not_on_page";
                wall_default_unknown: "wall_default_unknown";
                tier_not_on_page: "tier_not_on_page";
                onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                onlyfans_file_too_large: "onlyfans_file_too_large";
                fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                platform_schedule_incomplete: "platform_schedule_incomplete";
                forbidden_word: "forbidden_word";
            }>;
            severity: z.ZodEnum<{
                info: "info";
                blocking: "blocking";
                warning: "warning";
            }>;
            mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
        }, z.core.$strip>>;
        blocked: z.ZodBoolean;
        author: z.ZodObject<{
            kind: z.ZodEnum<{
                human: "human";
                agent: "agent";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            agentKeyId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
        approvedRevisionId: z.ZodNullable<z.ZodNumber>;
        platformPostRef: z.ZodNullable<z.ZodString>;
        vaultAlbumRef: z.ZodNullable<z.ZodString>;
        statusReason: z.ZodNullable<z.ZodString>;
        previousPublicationId: z.ZodNullable<z.ZodNumber>;
        withdrawal: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        deletion: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            step: z.ZodNullable<z.ZodEnum<{
                uploads: "uploads";
                done: "done";
                read: "read";
                add: "add";
                album: "album";
                contents: "contents";
            }>>;
            files: z.ZodNumber;
            done: z.ZodNumber;
            reused: z.ZodNumber;
            refused: z.ZodNumber;
            unknown: z.ZodNumber;
            notTried: z.ZodNumber;
            tooBig: z.ZodNumber;
            currentFile: z.ZodNullable<z.ZodString>;
            estimateCredits: z.ZodNumber;
            spentCredits: z.ZodNumber;
            stopReason: z.ZodNullable<z.ZodString>;
            fileList: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                bytes: z.ZodNumber;
                state: z.ZodEnum<{
                    pending: "pending";
                    unknown: "unknown";
                    failed: "failed";
                    too_big: "too_big";
                    reused: "reused";
                    in_album: "in_album";
                    uploading: "uploading";
                    uploaded: "uploaded";
                    not_tried: "not_tried";
                }>;
                credits: z.ZodNumber;
            }, z.core.$strip>>;
            account: z.ZodNullable<z.ZodObject<{
                dailyCredits: z.ZodNumber;
                spentToday: z.ZodNumber;
                left: z.ZodNumber;
                balance: z.ZodNullable<z.ZodNumber>;
                centsPer1000: z.ZodNumber;
            }, z.core.$strip>>;
            linkMaxBytes: z.ZodNumber;
        }, z.core.$strip>>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        statusChangedAt: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
/**
 * The key's own publications whose `updatedAt` is at or after `since`, oldest
 * change first (owner 2026-10-29: ContentOps reads its statuses every 10
 * minutes). `updatedAt` moves with every status change, its reason, the
 * platform's post or album and every edit. Keep the greatest `updatedAt` you
 * saw and ask again from it minus an overlap; a row may come again.
 */
export declare const agentPublicationChangesQuerySchema: z.ZodObject<{
    since: z.ZodOptional<z.ZodISODateTime>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const agentPublicationChangesResponseSchema: z.ZodObject<{
    publications: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        kind: z.ZodEnum<{
            story: "story";
            fyp_post: "fyp_post";
            subscriber_post: "subscriber_post";
            paid_post: "paid_post";
            vault_album: "vault_album";
        }>;
        status: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        version: z.ZodNumber;
        text: z.ZodString;
        publishAt: z.ZodString;
        expiresAt: z.ZodNullable<z.ZodString>;
        wallRefs: z.ZodArray<z.ZodString>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        repost: z.ZodBoolean;
        pinWallRefs: z.ZodArray<z.ZodString>;
        replyLock: z.ZodArray<z.ZodEnum<{
            subscribers: "subscribers";
            followers: "followers";
        }>>;
        subscribersOnly: z.ZodBoolean;
        extraAttachments: z.ZodArray<z.ZodObject<{
            attachment: z.ZodNumber;
            access: z.ZodEnum<{
                subscribers: "subscribers";
                everyone: "everyone";
                paid: "paid";
            }>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            subscribersOnly: z.ZodBoolean;
        }, z.core.$strip>>;
        media: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                media: "media";
                preview: "preview";
            }>;
            position: z.ZodNumber;
            source: z.ZodEnum<{
                vault: "vault";
                file: "file";
            }>;
            mediaRef: z.ZodNullable<z.ZodString>;
            fileId: z.ZodNullable<z.ZodNumber>;
            attachment: z.ZodNumber;
            name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, z.core.$strip>>;
        findings: z.ZodArray<z.ZodObject<{
            code: z.ZodEnum<{
                publish_time_past: "publish_time_past";
                publish_time_far_future: "publish_time_far_future";
                file_of_another_model: "file_of_another_model";
                file_deleted: "file_deleted";
                media_not_on_page: "media_not_on_page";
                repost_within_threshold: "repost_within_threshold";
                posted_before: "posted_before";
                price_range_not_set: "price_range_not_set";
                price_out_of_range: "price_out_of_range";
                paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                volume_high: "volume_high";
                daily_limit_exceeded: "daily_limit_exceeded";
                wall_not_on_page: "wall_not_on_page";
                wall_default_unknown: "wall_default_unknown";
                tier_not_on_page: "tier_not_on_page";
                onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                onlyfans_file_too_large: "onlyfans_file_too_large";
                fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                platform_schedule_incomplete: "platform_schedule_incomplete";
                forbidden_word: "forbidden_word";
            }>;
            severity: z.ZodEnum<{
                info: "info";
                blocking: "blocking";
                warning: "warning";
            }>;
            mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
        }, z.core.$strip>>;
        blocked: z.ZodBoolean;
        author: z.ZodObject<{
            kind: z.ZodEnum<{
                human: "human";
                agent: "agent";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            agentKeyId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
        approvedRevisionId: z.ZodNullable<z.ZodNumber>;
        platformPostRef: z.ZodNullable<z.ZodString>;
        vaultAlbumRef: z.ZodNullable<z.ZodString>;
        statusReason: z.ZodNullable<z.ZodString>;
        previousPublicationId: z.ZodNullable<z.ZodNumber>;
        withdrawal: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        deletion: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            step: z.ZodNullable<z.ZodEnum<{
                uploads: "uploads";
                done: "done";
                read: "read";
                add: "add";
                album: "album";
                contents: "contents";
            }>>;
            files: z.ZodNumber;
            done: z.ZodNumber;
            reused: z.ZodNumber;
            refused: z.ZodNumber;
            unknown: z.ZodNumber;
            notTried: z.ZodNumber;
            tooBig: z.ZodNumber;
            currentFile: z.ZodNullable<z.ZodString>;
            estimateCredits: z.ZodNumber;
            spentCredits: z.ZodNumber;
            stopReason: z.ZodNullable<z.ZodString>;
            fileList: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                bytes: z.ZodNumber;
                state: z.ZodEnum<{
                    pending: "pending";
                    unknown: "unknown";
                    failed: "failed";
                    too_big: "too_big";
                    reused: "reused";
                    in_album: "in_album";
                    uploading: "uploading";
                    uploaded: "uploaded";
                    not_tried: "not_tried";
                }>;
                credits: z.ZodNumber;
            }, z.core.$strip>>;
            account: z.ZodNullable<z.ZodObject<{
                dailyCredits: z.ZodNumber;
                spentToday: z.ZodNumber;
                left: z.ZodNumber;
                balance: z.ZodNullable<z.ZodNumber>;
                centsPer1000: z.ZodNumber;
            }, z.core.$strip>>;
            linkMaxBytes: z.ZodNumber;
        }, z.core.$strip>>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        statusChangedAt: z.ZodString;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const publicationIdParamsSchema: z.ZodObject<{
    id: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export declare const publicationApproveBodySchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        version: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const publicationApproveResponseSchema: z.ZodObject<{
    results: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        outcome: z.ZodEnum<{
            approved: "approved";
            refused: "refused";
        }>;
        reason: z.ZodNullable<z.ZodString>;
        publication: z.ZodNullable<z.ZodObject<{
            id: z.ZodNumber;
            pageLabel: z.ZodString;
            platform: z.ZodEnum<{
                fansly: "fansly";
                onlyfans: "onlyfans";
                telegram: "telegram";
            }>;
            kind: z.ZodEnum<{
                story: "story";
                fyp_post: "fyp_post";
                subscriber_post: "subscriber_post";
                paid_post: "paid_post";
                vault_album: "vault_album";
            }>;
            status: z.ZodEnum<{
                unknown: "unknown";
                cancelled: "cancelled";
                scheduled: "scheduled";
                draft: "draft";
                approved: "approved";
                submitting: "submitting";
                processing: "processing";
                published: "published";
                not_published: "not_published";
                rejected: "rejected";
                missed: "missed";
                withdrawn: "withdrawn";
            }>;
            version: z.ZodNumber;
            text: z.ZodString;
            publishAt: z.ZodString;
            expiresAt: z.ZodNullable<z.ZodString>;
            wallRefs: z.ZodArray<z.ZodString>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            repost: z.ZodBoolean;
            pinWallRefs: z.ZodArray<z.ZodString>;
            replyLock: z.ZodArray<z.ZodEnum<{
                subscribers: "subscribers";
                followers: "followers";
            }>>;
            subscribersOnly: z.ZodBoolean;
            extraAttachments: z.ZodArray<z.ZodObject<{
                attachment: z.ZodNumber;
                access: z.ZodEnum<{
                    subscribers: "subscribers";
                    everyone: "everyone";
                    paid: "paid";
                }>;
                tierRefs: z.ZodArray<z.ZodString>;
                priceMills: z.ZodNullable<z.ZodNumber>;
                subscribersOnly: z.ZodBoolean;
            }, z.core.$strip>>;
            media: z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    media: "media";
                    preview: "preview";
                }>;
                position: z.ZodNumber;
                source: z.ZodEnum<{
                    vault: "vault";
                    file: "file";
                }>;
                mediaRef: z.ZodNullable<z.ZodString>;
                fileId: z.ZodNullable<z.ZodNumber>;
                attachment: z.ZodNumber;
                name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            }, z.core.$strip>>;
            findings: z.ZodArray<z.ZodObject<{
                code: z.ZodEnum<{
                    publish_time_past: "publish_time_past";
                    publish_time_far_future: "publish_time_far_future";
                    file_of_another_model: "file_of_another_model";
                    file_deleted: "file_deleted";
                    media_not_on_page: "media_not_on_page";
                    repost_within_threshold: "repost_within_threshold";
                    posted_before: "posted_before";
                    price_range_not_set: "price_range_not_set";
                    price_out_of_range: "price_out_of_range";
                    paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                    volume_high: "volume_high";
                    daily_limit_exceeded: "daily_limit_exceeded";
                    wall_not_on_page: "wall_not_on_page";
                    wall_default_unknown: "wall_default_unknown";
                    tier_not_on_page: "tier_not_on_page";
                    onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                    onlyfans_file_too_large: "onlyfans_file_too_large";
                    fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                    fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                    platform_schedule_incomplete: "platform_schedule_incomplete";
                    forbidden_word: "forbidden_word";
                }>;
                severity: z.ZodEnum<{
                    info: "info";
                    blocking: "blocking";
                    warning: "warning";
                }>;
                mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
            }, z.core.$strip>>;
            blocked: z.ZodBoolean;
            author: z.ZodObject<{
                kind: z.ZodEnum<{
                    human: "human";
                    agent: "agent";
                }>;
                userId: z.ZodNullable<z.ZodNumber>;
                agentKeyId: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>;
            approvedRevisionId: z.ZodNullable<z.ZodNumber>;
            platformPostRef: z.ZodNullable<z.ZodString>;
            vaultAlbumRef: z.ZodNullable<z.ZodString>;
            statusReason: z.ZodNullable<z.ZodString>;
            previousPublicationId: z.ZodNullable<z.ZodNumber>;
            withdrawal: z.ZodNullable<z.ZodObject<{
                state: z.ZodString;
                errorCode: z.ZodNullable<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strip>>;
            deletion: z.ZodNullable<z.ZodObject<{
                state: z.ZodString;
                errorCode: z.ZodNullable<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strip>>;
            albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                step: z.ZodNullable<z.ZodEnum<{
                    uploads: "uploads";
                    done: "done";
                    read: "read";
                    add: "add";
                    album: "album";
                    contents: "contents";
                }>>;
                files: z.ZodNumber;
                done: z.ZodNumber;
                reused: z.ZodNumber;
                refused: z.ZodNumber;
                unknown: z.ZodNumber;
                notTried: z.ZodNumber;
                tooBig: z.ZodNumber;
                currentFile: z.ZodNullable<z.ZodString>;
                estimateCredits: z.ZodNumber;
                spentCredits: z.ZodNumber;
                stopReason: z.ZodNullable<z.ZodString>;
                fileList: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    bytes: z.ZodNumber;
                    state: z.ZodEnum<{
                        pending: "pending";
                        unknown: "unknown";
                        failed: "failed";
                        too_big: "too_big";
                        reused: "reused";
                        in_album: "in_album";
                        uploading: "uploading";
                        uploaded: "uploaded";
                        not_tried: "not_tried";
                    }>;
                    credits: z.ZodNumber;
                }, z.core.$strip>>;
                account: z.ZodNullable<z.ZodObject<{
                    dailyCredits: z.ZodNumber;
                    spentToday: z.ZodNumber;
                    left: z.ZodNumber;
                    balance: z.ZodNullable<z.ZodNumber>;
                    centsPer1000: z.ZodNumber;
                }, z.core.$strip>>;
                linkMaxBytes: z.ZodNumber;
            }, z.core.$strip>>>;
            createdAt: z.ZodString;
            updatedAt: z.ZodString;
            statusChangedAt: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/** Approval through the person's door: a refusal's reason in Hub's words. */
export declare const personPublicationApproveResponseSchema: z.ZodObject<{
    results: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        outcome: z.ZodEnum<{
            approved: "approved";
            refused: "refused";
        }>;
        reason: z.ZodNullable<z.ZodString>;
        words: z.ZodNullable<z.ZodString>;
        publication: z.ZodNullable<z.ZodObject<{
            id: z.ZodNumber;
            pageLabel: z.ZodString;
            platform: z.ZodEnum<{
                fansly: "fansly";
                onlyfans: "onlyfans";
                telegram: "telegram";
            }>;
            kind: z.ZodEnum<{
                story: "story";
                fyp_post: "fyp_post";
                subscriber_post: "subscriber_post";
                paid_post: "paid_post";
                vault_album: "vault_album";
            }>;
            status: z.ZodEnum<{
                unknown: "unknown";
                cancelled: "cancelled";
                scheduled: "scheduled";
                draft: "draft";
                approved: "approved";
                submitting: "submitting";
                processing: "processing";
                published: "published";
                not_published: "not_published";
                rejected: "rejected";
                missed: "missed";
                withdrawn: "withdrawn";
            }>;
            version: z.ZodNumber;
            text: z.ZodString;
            publishAt: z.ZodString;
            expiresAt: z.ZodNullable<z.ZodString>;
            wallRefs: z.ZodArray<z.ZodString>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            repost: z.ZodBoolean;
            pinWallRefs: z.ZodArray<z.ZodString>;
            replyLock: z.ZodArray<z.ZodEnum<{
                subscribers: "subscribers";
                followers: "followers";
            }>>;
            subscribersOnly: z.ZodBoolean;
            extraAttachments: z.ZodArray<z.ZodObject<{
                attachment: z.ZodNumber;
                access: z.ZodEnum<{
                    subscribers: "subscribers";
                    everyone: "everyone";
                    paid: "paid";
                }>;
                tierRefs: z.ZodArray<z.ZodString>;
                priceMills: z.ZodNullable<z.ZodNumber>;
                subscribersOnly: z.ZodBoolean;
            }, z.core.$strip>>;
            media: z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    media: "media";
                    preview: "preview";
                }>;
                position: z.ZodNumber;
                source: z.ZodEnum<{
                    vault: "vault";
                    file: "file";
                }>;
                mediaRef: z.ZodNullable<z.ZodString>;
                fileId: z.ZodNullable<z.ZodNumber>;
                attachment: z.ZodNumber;
                name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            }, z.core.$strip>>;
            findings: z.ZodArray<z.ZodObject<{
                code: z.ZodEnum<{
                    publish_time_past: "publish_time_past";
                    publish_time_far_future: "publish_time_far_future";
                    file_of_another_model: "file_of_another_model";
                    file_deleted: "file_deleted";
                    media_not_on_page: "media_not_on_page";
                    repost_within_threshold: "repost_within_threshold";
                    posted_before: "posted_before";
                    price_range_not_set: "price_range_not_set";
                    price_out_of_range: "price_out_of_range";
                    paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                    volume_high: "volume_high";
                    daily_limit_exceeded: "daily_limit_exceeded";
                    wall_not_on_page: "wall_not_on_page";
                    wall_default_unknown: "wall_default_unknown";
                    tier_not_on_page: "tier_not_on_page";
                    onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                    onlyfans_file_too_large: "onlyfans_file_too_large";
                    fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                    fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                    platform_schedule_incomplete: "platform_schedule_incomplete";
                    forbidden_word: "forbidden_word";
                }>;
                severity: z.ZodEnum<{
                    info: "info";
                    blocking: "blocking";
                    warning: "warning";
                }>;
                mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
            }, z.core.$strip>>;
            blocked: z.ZodBoolean;
            author: z.ZodObject<{
                kind: z.ZodEnum<{
                    human: "human";
                    agent: "agent";
                }>;
                userId: z.ZodNullable<z.ZodNumber>;
                agentKeyId: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>;
            approvedRevisionId: z.ZodNullable<z.ZodNumber>;
            platformPostRef: z.ZodNullable<z.ZodString>;
            vaultAlbumRef: z.ZodNullable<z.ZodString>;
            statusReason: z.ZodNullable<z.ZodString>;
            previousPublicationId: z.ZodNullable<z.ZodNumber>;
            withdrawal: z.ZodNullable<z.ZodObject<{
                state: z.ZodString;
                errorCode: z.ZodNullable<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strip>>;
            deletion: z.ZodNullable<z.ZodObject<{
                state: z.ZodString;
                errorCode: z.ZodNullable<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strip>>;
            albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                step: z.ZodNullable<z.ZodEnum<{
                    uploads: "uploads";
                    done: "done";
                    read: "read";
                    add: "add";
                    album: "album";
                    contents: "contents";
                }>>;
                files: z.ZodNumber;
                done: z.ZodNumber;
                reused: z.ZodNumber;
                refused: z.ZodNumber;
                unknown: z.ZodNumber;
                notTried: z.ZodNumber;
                tooBig: z.ZodNumber;
                currentFile: z.ZodNullable<z.ZodString>;
                estimateCredits: z.ZodNumber;
                spentCredits: z.ZodNumber;
                stopReason: z.ZodNullable<z.ZodString>;
                fileList: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    bytes: z.ZodNumber;
                    state: z.ZodEnum<{
                        pending: "pending";
                        unknown: "unknown";
                        failed: "failed";
                        too_big: "too_big";
                        reused: "reused";
                        in_album: "in_album";
                        uploading: "uploading";
                        uploaded: "uploaded";
                        not_tried: "not_tried";
                    }>;
                    credits: z.ZodNumber;
                }, z.core.$strip>>;
                account: z.ZodNullable<z.ZodObject<{
                    dailyCredits: z.ZodNumber;
                    spentToday: z.ZodNumber;
                    left: z.ZodNumber;
                    balance: z.ZodNullable<z.ZodNumber>;
                    centsPer1000: z.ZodNumber;
                }, z.core.$strip>>;
                linkMaxBytes: z.ZodNumber;
            }, z.core.$strip>>>;
            createdAt: z.ZodString;
            updatedAt: z.ZodString;
            statusChangedAt: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/** The person's answer to "unknown" (spec §8.2). A post that went out names
 *  its id and where it is; a vault album (either platform) has no post: it
 *  goes out with neither, and becomes published. */
export declare const publicationResolveBodySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"went_out">;
    state: z.ZodOptional<z.ZodEnum<{
        scheduled: "scheduled";
        published: "published";
    }>>;
    platformPostRef: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"did_not_go_out">;
}, z.core.$strict>], "outcome">;
export declare const publicationResolveResponseSchema: z.ZodObject<{
    publication: z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        kind: z.ZodEnum<{
            story: "story";
            fyp_post: "fyp_post";
            subscriber_post: "subscriber_post";
            paid_post: "paid_post";
            vault_album: "vault_album";
        }>;
        status: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        version: z.ZodNumber;
        text: z.ZodString;
        publishAt: z.ZodString;
        expiresAt: z.ZodNullable<z.ZodString>;
        wallRefs: z.ZodArray<z.ZodString>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        repost: z.ZodBoolean;
        pinWallRefs: z.ZodArray<z.ZodString>;
        replyLock: z.ZodArray<z.ZodEnum<{
            subscribers: "subscribers";
            followers: "followers";
        }>>;
        subscribersOnly: z.ZodBoolean;
        extraAttachments: z.ZodArray<z.ZodObject<{
            attachment: z.ZodNumber;
            access: z.ZodEnum<{
                subscribers: "subscribers";
                everyone: "everyone";
                paid: "paid";
            }>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            subscribersOnly: z.ZodBoolean;
        }, z.core.$strip>>;
        media: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                media: "media";
                preview: "preview";
            }>;
            position: z.ZodNumber;
            source: z.ZodEnum<{
                vault: "vault";
                file: "file";
            }>;
            mediaRef: z.ZodNullable<z.ZodString>;
            fileId: z.ZodNullable<z.ZodNumber>;
            attachment: z.ZodNumber;
            name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, z.core.$strip>>;
        findings: z.ZodArray<z.ZodObject<{
            code: z.ZodEnum<{
                publish_time_past: "publish_time_past";
                publish_time_far_future: "publish_time_far_future";
                file_of_another_model: "file_of_another_model";
                file_deleted: "file_deleted";
                media_not_on_page: "media_not_on_page";
                repost_within_threshold: "repost_within_threshold";
                posted_before: "posted_before";
                price_range_not_set: "price_range_not_set";
                price_out_of_range: "price_out_of_range";
                paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                volume_high: "volume_high";
                daily_limit_exceeded: "daily_limit_exceeded";
                wall_not_on_page: "wall_not_on_page";
                wall_default_unknown: "wall_default_unknown";
                tier_not_on_page: "tier_not_on_page";
                onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                onlyfans_file_too_large: "onlyfans_file_too_large";
                fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                platform_schedule_incomplete: "platform_schedule_incomplete";
                forbidden_word: "forbidden_word";
            }>;
            severity: z.ZodEnum<{
                info: "info";
                blocking: "blocking";
                warning: "warning";
            }>;
            mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
        }, z.core.$strip>>;
        blocked: z.ZodBoolean;
        author: z.ZodObject<{
            kind: z.ZodEnum<{
                human: "human";
                agent: "agent";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            agentKeyId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
        approvedRevisionId: z.ZodNullable<z.ZodNumber>;
        platformPostRef: z.ZodNullable<z.ZodString>;
        vaultAlbumRef: z.ZodNullable<z.ZodString>;
        statusReason: z.ZodNullable<z.ZodString>;
        previousPublicationId: z.ZodNullable<z.ZodNumber>;
        withdrawal: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        deletion: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            step: z.ZodNullable<z.ZodEnum<{
                uploads: "uploads";
                done: "done";
                read: "read";
                add: "add";
                album: "album";
                contents: "contents";
            }>>;
            files: z.ZodNumber;
            done: z.ZodNumber;
            reused: z.ZodNumber;
            refused: z.ZodNumber;
            unknown: z.ZodNumber;
            notTried: z.ZodNumber;
            tooBig: z.ZodNumber;
            currentFile: z.ZodNullable<z.ZodString>;
            estimateCredits: z.ZodNumber;
            spentCredits: z.ZodNumber;
            stopReason: z.ZodNullable<z.ZodString>;
            fileList: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                bytes: z.ZodNumber;
                state: z.ZodEnum<{
                    pending: "pending";
                    unknown: "unknown";
                    failed: "failed";
                    too_big: "too_big";
                    reused: "reused";
                    in_album: "in_album";
                    uploading: "uploading";
                    uploaded: "uploaded";
                    not_tried: "not_tried";
                }>;
                credits: z.ZodNumber;
            }, z.core.$strip>>;
            account: z.ZodNullable<z.ZodObject<{
                dailyCredits: z.ZodNumber;
                spentToday: z.ZodNumber;
                left: z.ZodNumber;
                balance: z.ZodNullable<z.ZodNumber>;
                centsPer1000: z.ZodNumber;
            }, z.core.$strip>>;
            linkMaxBytes: z.ZodNumber;
        }, z.core.$strip>>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        statusChangedAt: z.ZodString;
    }, z.core.$strip>;
    replacement: z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        kind: z.ZodEnum<{
            story: "story";
            fyp_post: "fyp_post";
            subscriber_post: "subscriber_post";
            paid_post: "paid_post";
            vault_album: "vault_album";
        }>;
        status: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        version: z.ZodNumber;
        text: z.ZodString;
        publishAt: z.ZodString;
        expiresAt: z.ZodNullable<z.ZodString>;
        wallRefs: z.ZodArray<z.ZodString>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        repost: z.ZodBoolean;
        pinWallRefs: z.ZodArray<z.ZodString>;
        replyLock: z.ZodArray<z.ZodEnum<{
            subscribers: "subscribers";
            followers: "followers";
        }>>;
        subscribersOnly: z.ZodBoolean;
        extraAttachments: z.ZodArray<z.ZodObject<{
            attachment: z.ZodNumber;
            access: z.ZodEnum<{
                subscribers: "subscribers";
                everyone: "everyone";
                paid: "paid";
            }>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            subscribersOnly: z.ZodBoolean;
        }, z.core.$strip>>;
        media: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                media: "media";
                preview: "preview";
            }>;
            position: z.ZodNumber;
            source: z.ZodEnum<{
                vault: "vault";
                file: "file";
            }>;
            mediaRef: z.ZodNullable<z.ZodString>;
            fileId: z.ZodNullable<z.ZodNumber>;
            attachment: z.ZodNumber;
            name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, z.core.$strip>>;
        findings: z.ZodArray<z.ZodObject<{
            code: z.ZodEnum<{
                publish_time_past: "publish_time_past";
                publish_time_far_future: "publish_time_far_future";
                file_of_another_model: "file_of_another_model";
                file_deleted: "file_deleted";
                media_not_on_page: "media_not_on_page";
                repost_within_threshold: "repost_within_threshold";
                posted_before: "posted_before";
                price_range_not_set: "price_range_not_set";
                price_out_of_range: "price_out_of_range";
                paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                volume_high: "volume_high";
                daily_limit_exceeded: "daily_limit_exceeded";
                wall_not_on_page: "wall_not_on_page";
                wall_default_unknown: "wall_default_unknown";
                tier_not_on_page: "tier_not_on_page";
                onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                onlyfans_file_too_large: "onlyfans_file_too_large";
                fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                platform_schedule_incomplete: "platform_schedule_incomplete";
                forbidden_word: "forbidden_word";
            }>;
            severity: z.ZodEnum<{
                info: "info";
                blocking: "blocking";
                warning: "warning";
            }>;
            mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
        }, z.core.$strip>>;
        blocked: z.ZodBoolean;
        author: z.ZodObject<{
            kind: z.ZodEnum<{
                human: "human";
                agent: "agent";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            agentKeyId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
        approvedRevisionId: z.ZodNullable<z.ZodNumber>;
        platformPostRef: z.ZodNullable<z.ZodString>;
        vaultAlbumRef: z.ZodNullable<z.ZodString>;
        statusReason: z.ZodNullable<z.ZodString>;
        previousPublicationId: z.ZodNullable<z.ZodNumber>;
        withdrawal: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        deletion: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            step: z.ZodNullable<z.ZodEnum<{
                uploads: "uploads";
                done: "done";
                read: "read";
                add: "add";
                album: "album";
                contents: "contents";
            }>>;
            files: z.ZodNumber;
            done: z.ZodNumber;
            reused: z.ZodNumber;
            refused: z.ZodNumber;
            unknown: z.ZodNumber;
            notTried: z.ZodNumber;
            tooBig: z.ZodNumber;
            currentFile: z.ZodNullable<z.ZodString>;
            estimateCredits: z.ZodNumber;
            spentCredits: z.ZodNumber;
            stopReason: z.ZodNullable<z.ZodString>;
            fileList: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                bytes: z.ZodNumber;
                state: z.ZodEnum<{
                    pending: "pending";
                    unknown: "unknown";
                    failed: "failed";
                    too_big: "too_big";
                    reused: "reused";
                    in_album: "in_album";
                    uploading: "uploading";
                    uploaded: "uploaded";
                    not_tried: "not_tried";
                }>;
                credits: z.ZodNumber;
            }, z.core.$strip>>;
            account: z.ZodNullable<z.ZodObject<{
                dailyCredits: z.ZodNumber;
                spentToday: z.ZodNumber;
                left: z.ZodNumber;
                balance: z.ZodNullable<z.ZodNumber>;
                centsPer1000: z.ZodNumber;
            }, z.core.$strip>>;
            linkMaxBytes: z.ZodNumber;
        }, z.core.$strip>>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        statusChangedAt: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const publicationSettingsSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    enabled: z.ZodBoolean;
    autostopReason: z.ZodNullable<z.ZodString>;
    autostoppedAt: z.ZodNullable<z.ZodString>;
    paidPriceMinMills: z.ZodNullable<z.ZodNumber>;
    paidPriceMaxMills: z.ZodNullable<z.ZodNumber>;
    repostThresholdDays: z.ZodNumber;
    dailyLimit: z.ZodNullable<z.ZodNumber>;
    updatedAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const publicationSettingsListResponseSchema: z.ZodObject<{
    globalEnabled: z.ZodBoolean;
    pages: z.ZodArray<z.ZodObject<{
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        enabled: z.ZodBoolean;
        autostopReason: z.ZodNullable<z.ZodString>;
        autostoppedAt: z.ZodNullable<z.ZodString>;
        paidPriceMinMills: z.ZodNullable<z.ZodNumber>;
        paidPriceMaxMills: z.ZodNullable<z.ZodNumber>;
        repostThresholdDays: z.ZodNumber;
        dailyLimit: z.ZodNullable<z.ZodNumber>;
        updatedAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/** The settings through the person's door: why Hub stopped a page, in words. */
export declare const personPublicationSettingsListResponseSchema: z.ZodObject<{
    globalEnabled: z.ZodBoolean;
    pages: z.ZodArray<z.ZodObject<{
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        enabled: z.ZodBoolean;
        autostopReason: z.ZodNullable<z.ZodString>;
        autostoppedAt: z.ZodNullable<z.ZodString>;
        paidPriceMinMills: z.ZodNullable<z.ZodNumber>;
        paidPriceMaxMills: z.ZodNullable<z.ZodNumber>;
        repostThresholdDays: z.ZodNumber;
        dailyLimit: z.ZodNullable<z.ZodNumber>;
        updatedAt: z.ZodNullable<z.ZodString>;
        autostopReasonWords: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const publicationSettingsUpdateBodySchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    paidPriceMinMills: z.ZodNullable<z.ZodNumber>;
    paidPriceMaxMills: z.ZodNullable<z.ZodNumber>;
    repostThresholdDays: z.ZodNumber;
    dailyLimit: z.ZodNullable<z.ZodNumber>;
}, z.core.$strict>;
export declare const publicationPageParamsSchema: z.ZodObject<{
    pageLabel: z.ZodString;
}, z.core.$strip>;
export declare const publicationWithdrawResultSchema: z.ZodObject<{
    id: z.ZodNumber;
    outcome: z.ZodEnum<{
        unknown: "unknown";
        rejected: "rejected";
        withdrawn: "withdrawn";
        refused: "refused";
        accepted: "accepted";
        not_sent: "not_sent";
    }>;
    reason: z.ZodNullable<z.ZodString>;
    publication: z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        kind: z.ZodEnum<{
            story: "story";
            fyp_post: "fyp_post";
            subscriber_post: "subscriber_post";
            paid_post: "paid_post";
            vault_album: "vault_album";
        }>;
        status: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        version: z.ZodNumber;
        text: z.ZodString;
        publishAt: z.ZodString;
        expiresAt: z.ZodNullable<z.ZodString>;
        wallRefs: z.ZodArray<z.ZodString>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        repost: z.ZodBoolean;
        pinWallRefs: z.ZodArray<z.ZodString>;
        replyLock: z.ZodArray<z.ZodEnum<{
            subscribers: "subscribers";
            followers: "followers";
        }>>;
        subscribersOnly: z.ZodBoolean;
        extraAttachments: z.ZodArray<z.ZodObject<{
            attachment: z.ZodNumber;
            access: z.ZodEnum<{
                subscribers: "subscribers";
                everyone: "everyone";
                paid: "paid";
            }>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            subscribersOnly: z.ZodBoolean;
        }, z.core.$strip>>;
        media: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                media: "media";
                preview: "preview";
            }>;
            position: z.ZodNumber;
            source: z.ZodEnum<{
                vault: "vault";
                file: "file";
            }>;
            mediaRef: z.ZodNullable<z.ZodString>;
            fileId: z.ZodNullable<z.ZodNumber>;
            attachment: z.ZodNumber;
            name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, z.core.$strip>>;
        findings: z.ZodArray<z.ZodObject<{
            code: z.ZodEnum<{
                publish_time_past: "publish_time_past";
                publish_time_far_future: "publish_time_far_future";
                file_of_another_model: "file_of_another_model";
                file_deleted: "file_deleted";
                media_not_on_page: "media_not_on_page";
                repost_within_threshold: "repost_within_threshold";
                posted_before: "posted_before";
                price_range_not_set: "price_range_not_set";
                price_out_of_range: "price_out_of_range";
                paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                volume_high: "volume_high";
                daily_limit_exceeded: "daily_limit_exceeded";
                wall_not_on_page: "wall_not_on_page";
                wall_default_unknown: "wall_default_unknown";
                tier_not_on_page: "tier_not_on_page";
                onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                onlyfans_file_too_large: "onlyfans_file_too_large";
                fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                platform_schedule_incomplete: "platform_schedule_incomplete";
                forbidden_word: "forbidden_word";
            }>;
            severity: z.ZodEnum<{
                info: "info";
                blocking: "blocking";
                warning: "warning";
            }>;
            mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
        }, z.core.$strip>>;
        blocked: z.ZodBoolean;
        author: z.ZodObject<{
            kind: z.ZodEnum<{
                human: "human";
                agent: "agent";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            agentKeyId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
        approvedRevisionId: z.ZodNullable<z.ZodNumber>;
        platformPostRef: z.ZodNullable<z.ZodString>;
        vaultAlbumRef: z.ZodNullable<z.ZodString>;
        statusReason: z.ZodNullable<z.ZodString>;
        previousPublicationId: z.ZodNullable<z.ZodNumber>;
        withdrawal: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        deletion: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            step: z.ZodNullable<z.ZodEnum<{
                uploads: "uploads";
                done: "done";
                read: "read";
                add: "add";
                album: "album";
                contents: "contents";
            }>>;
            files: z.ZodNumber;
            done: z.ZodNumber;
            reused: z.ZodNumber;
            refused: z.ZodNumber;
            unknown: z.ZodNumber;
            notTried: z.ZodNumber;
            tooBig: z.ZodNumber;
            currentFile: z.ZodNullable<z.ZodString>;
            estimateCredits: z.ZodNumber;
            spentCredits: z.ZodNumber;
            stopReason: z.ZodNullable<z.ZodString>;
            fileList: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                bytes: z.ZodNumber;
                state: z.ZodEnum<{
                    pending: "pending";
                    unknown: "unknown";
                    failed: "failed";
                    too_big: "too_big";
                    reused: "reused";
                    in_album: "in_album";
                    uploading: "uploading";
                    uploaded: "uploaded";
                    not_tried: "not_tried";
                }>;
                credits: z.ZodNumber;
            }, z.core.$strip>>;
            account: z.ZodNullable<z.ZodObject<{
                dailyCredits: z.ZodNumber;
                spentToday: z.ZodNumber;
                left: z.ZodNumber;
                balance: z.ZodNullable<z.ZodNumber>;
                centsPer1000: z.ZodNumber;
            }, z.core.$strip>>;
            linkMaxBytes: z.ZodNumber;
        }, z.core.$strip>>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        statusChangedAt: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type PublicationWithdrawResult = z.infer<typeof publicationWithdrawResultSchema>;
export declare const publicationWithdrawResponseSchema: z.ZodObject<{
    results: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        outcome: z.ZodEnum<{
            unknown: "unknown";
            rejected: "rejected";
            withdrawn: "withdrawn";
            refused: "refused";
            accepted: "accepted";
            not_sent: "not_sent";
        }>;
        reason: z.ZodNullable<z.ZodString>;
        publication: z.ZodNullable<z.ZodObject<{
            id: z.ZodNumber;
            pageLabel: z.ZodString;
            platform: z.ZodEnum<{
                fansly: "fansly";
                onlyfans: "onlyfans";
                telegram: "telegram";
            }>;
            kind: z.ZodEnum<{
                story: "story";
                fyp_post: "fyp_post";
                subscriber_post: "subscriber_post";
                paid_post: "paid_post";
                vault_album: "vault_album";
            }>;
            status: z.ZodEnum<{
                unknown: "unknown";
                cancelled: "cancelled";
                scheduled: "scheduled";
                draft: "draft";
                approved: "approved";
                submitting: "submitting";
                processing: "processing";
                published: "published";
                not_published: "not_published";
                rejected: "rejected";
                missed: "missed";
                withdrawn: "withdrawn";
            }>;
            version: z.ZodNumber;
            text: z.ZodString;
            publishAt: z.ZodString;
            expiresAt: z.ZodNullable<z.ZodString>;
            wallRefs: z.ZodArray<z.ZodString>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            repost: z.ZodBoolean;
            pinWallRefs: z.ZodArray<z.ZodString>;
            replyLock: z.ZodArray<z.ZodEnum<{
                subscribers: "subscribers";
                followers: "followers";
            }>>;
            subscribersOnly: z.ZodBoolean;
            extraAttachments: z.ZodArray<z.ZodObject<{
                attachment: z.ZodNumber;
                access: z.ZodEnum<{
                    subscribers: "subscribers";
                    everyone: "everyone";
                    paid: "paid";
                }>;
                tierRefs: z.ZodArray<z.ZodString>;
                priceMills: z.ZodNullable<z.ZodNumber>;
                subscribersOnly: z.ZodBoolean;
            }, z.core.$strip>>;
            media: z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    media: "media";
                    preview: "preview";
                }>;
                position: z.ZodNumber;
                source: z.ZodEnum<{
                    vault: "vault";
                    file: "file";
                }>;
                mediaRef: z.ZodNullable<z.ZodString>;
                fileId: z.ZodNullable<z.ZodNumber>;
                attachment: z.ZodNumber;
                name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            }, z.core.$strip>>;
            findings: z.ZodArray<z.ZodObject<{
                code: z.ZodEnum<{
                    publish_time_past: "publish_time_past";
                    publish_time_far_future: "publish_time_far_future";
                    file_of_another_model: "file_of_another_model";
                    file_deleted: "file_deleted";
                    media_not_on_page: "media_not_on_page";
                    repost_within_threshold: "repost_within_threshold";
                    posted_before: "posted_before";
                    price_range_not_set: "price_range_not_set";
                    price_out_of_range: "price_out_of_range";
                    paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                    volume_high: "volume_high";
                    daily_limit_exceeded: "daily_limit_exceeded";
                    wall_not_on_page: "wall_not_on_page";
                    wall_default_unknown: "wall_default_unknown";
                    tier_not_on_page: "tier_not_on_page";
                    onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                    onlyfans_file_too_large: "onlyfans_file_too_large";
                    fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                    fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                    platform_schedule_incomplete: "platform_schedule_incomplete";
                    forbidden_word: "forbidden_word";
                }>;
                severity: z.ZodEnum<{
                    info: "info";
                    blocking: "blocking";
                    warning: "warning";
                }>;
                mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
            }, z.core.$strip>>;
            blocked: z.ZodBoolean;
            author: z.ZodObject<{
                kind: z.ZodEnum<{
                    human: "human";
                    agent: "agent";
                }>;
                userId: z.ZodNullable<z.ZodNumber>;
                agentKeyId: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>;
            approvedRevisionId: z.ZodNullable<z.ZodNumber>;
            platformPostRef: z.ZodNullable<z.ZodString>;
            vaultAlbumRef: z.ZodNullable<z.ZodString>;
            statusReason: z.ZodNullable<z.ZodString>;
            previousPublicationId: z.ZodNullable<z.ZodNumber>;
            withdrawal: z.ZodNullable<z.ZodObject<{
                state: z.ZodString;
                errorCode: z.ZodNullable<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strip>>;
            deletion: z.ZodNullable<z.ZodObject<{
                state: z.ZodString;
                errorCode: z.ZodNullable<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strip>>;
            albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                step: z.ZodNullable<z.ZodEnum<{
                    uploads: "uploads";
                    done: "done";
                    read: "read";
                    add: "add";
                    album: "album";
                    contents: "contents";
                }>>;
                files: z.ZodNumber;
                done: z.ZodNumber;
                reused: z.ZodNumber;
                refused: z.ZodNumber;
                unknown: z.ZodNumber;
                notTried: z.ZodNumber;
                tooBig: z.ZodNumber;
                currentFile: z.ZodNullable<z.ZodString>;
                estimateCredits: z.ZodNumber;
                spentCredits: z.ZodNumber;
                stopReason: z.ZodNullable<z.ZodString>;
                fileList: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    bytes: z.ZodNumber;
                    state: z.ZodEnum<{
                        pending: "pending";
                        unknown: "unknown";
                        failed: "failed";
                        too_big: "too_big";
                        reused: "reused";
                        in_album: "in_album";
                        uploading: "uploading";
                        uploaded: "uploaded";
                        not_tried: "not_tried";
                    }>;
                    credits: z.ZodNumber;
                }, z.core.$strip>>;
                account: z.ZodNullable<z.ZodObject<{
                    dailyCredits: z.ZodNumber;
                    spentToday: z.ZodNumber;
                    left: z.ZodNumber;
                    balance: z.ZodNullable<z.ZodNumber>;
                    centsPer1000: z.ZodNumber;
                }, z.core.$strip>>;
                linkMaxBytes: z.ZodNumber;
            }, z.core.$strip>>>;
            createdAt: z.ZodString;
            updatedAt: z.ZodString;
            statusChangedAt: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/** A withdrawal's or a deletion's outcome with Hub's words (the person's door). */
export declare const personPublicationWithdrawResponseSchema: z.ZodObject<{
    results: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        outcome: z.ZodEnum<{
            unknown: "unknown";
            rejected: "rejected";
            withdrawn: "withdrawn";
            refused: "refused";
            accepted: "accepted";
            not_sent: "not_sent";
        }>;
        reason: z.ZodNullable<z.ZodString>;
        publication: z.ZodNullable<z.ZodObject<{
            id: z.ZodNumber;
            pageLabel: z.ZodString;
            platform: z.ZodEnum<{
                fansly: "fansly";
                onlyfans: "onlyfans";
                telegram: "telegram";
            }>;
            kind: z.ZodEnum<{
                story: "story";
                fyp_post: "fyp_post";
                subscriber_post: "subscriber_post";
                paid_post: "paid_post";
                vault_album: "vault_album";
            }>;
            status: z.ZodEnum<{
                unknown: "unknown";
                cancelled: "cancelled";
                scheduled: "scheduled";
                draft: "draft";
                approved: "approved";
                submitting: "submitting";
                processing: "processing";
                published: "published";
                not_published: "not_published";
                rejected: "rejected";
                missed: "missed";
                withdrawn: "withdrawn";
            }>;
            version: z.ZodNumber;
            text: z.ZodString;
            publishAt: z.ZodString;
            expiresAt: z.ZodNullable<z.ZodString>;
            wallRefs: z.ZodArray<z.ZodString>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            repost: z.ZodBoolean;
            pinWallRefs: z.ZodArray<z.ZodString>;
            replyLock: z.ZodArray<z.ZodEnum<{
                subscribers: "subscribers";
                followers: "followers";
            }>>;
            subscribersOnly: z.ZodBoolean;
            extraAttachments: z.ZodArray<z.ZodObject<{
                attachment: z.ZodNumber;
                access: z.ZodEnum<{
                    subscribers: "subscribers";
                    everyone: "everyone";
                    paid: "paid";
                }>;
                tierRefs: z.ZodArray<z.ZodString>;
                priceMills: z.ZodNullable<z.ZodNumber>;
                subscribersOnly: z.ZodBoolean;
            }, z.core.$strip>>;
            media: z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    media: "media";
                    preview: "preview";
                }>;
                position: z.ZodNumber;
                source: z.ZodEnum<{
                    vault: "vault";
                    file: "file";
                }>;
                mediaRef: z.ZodNullable<z.ZodString>;
                fileId: z.ZodNullable<z.ZodNumber>;
                attachment: z.ZodNumber;
                name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            }, z.core.$strip>>;
            findings: z.ZodArray<z.ZodObject<{
                code: z.ZodEnum<{
                    publish_time_past: "publish_time_past";
                    publish_time_far_future: "publish_time_far_future";
                    file_of_another_model: "file_of_another_model";
                    file_deleted: "file_deleted";
                    media_not_on_page: "media_not_on_page";
                    repost_within_threshold: "repost_within_threshold";
                    posted_before: "posted_before";
                    price_range_not_set: "price_range_not_set";
                    price_out_of_range: "price_out_of_range";
                    paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                    volume_high: "volume_high";
                    daily_limit_exceeded: "daily_limit_exceeded";
                    wall_not_on_page: "wall_not_on_page";
                    wall_default_unknown: "wall_default_unknown";
                    tier_not_on_page: "tier_not_on_page";
                    onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                    onlyfans_file_too_large: "onlyfans_file_too_large";
                    fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                    fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                    platform_schedule_incomplete: "platform_schedule_incomplete";
                    forbidden_word: "forbidden_word";
                }>;
                severity: z.ZodEnum<{
                    info: "info";
                    blocking: "blocking";
                    warning: "warning";
                }>;
                mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
            }, z.core.$strip>>;
            blocked: z.ZodBoolean;
            author: z.ZodObject<{
                kind: z.ZodEnum<{
                    human: "human";
                    agent: "agent";
                }>;
                userId: z.ZodNullable<z.ZodNumber>;
                agentKeyId: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>;
            approvedRevisionId: z.ZodNullable<z.ZodNumber>;
            platformPostRef: z.ZodNullable<z.ZodString>;
            vaultAlbumRef: z.ZodNullable<z.ZodString>;
            statusReason: z.ZodNullable<z.ZodString>;
            previousPublicationId: z.ZodNullable<z.ZodNumber>;
            withdrawal: z.ZodNullable<z.ZodObject<{
                state: z.ZodString;
                errorCode: z.ZodNullable<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strip>>;
            deletion: z.ZodNullable<z.ZodObject<{
                state: z.ZodString;
                errorCode: z.ZodNullable<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strip>>;
            albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                step: z.ZodNullable<z.ZodEnum<{
                    uploads: "uploads";
                    done: "done";
                    read: "read";
                    add: "add";
                    album: "album";
                    contents: "contents";
                }>>;
                files: z.ZodNumber;
                done: z.ZodNumber;
                reused: z.ZodNumber;
                refused: z.ZodNumber;
                unknown: z.ZodNumber;
                notTried: z.ZodNumber;
                tooBig: z.ZodNumber;
                currentFile: z.ZodNullable<z.ZodString>;
                estimateCredits: z.ZodNumber;
                spentCredits: z.ZodNumber;
                stopReason: z.ZodNullable<z.ZodString>;
                fileList: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    bytes: z.ZodNumber;
                    state: z.ZodEnum<{
                        pending: "pending";
                        unknown: "unknown";
                        failed: "failed";
                        too_big: "too_big";
                        reused: "reused";
                        in_album: "in_album";
                        uploading: "uploading";
                        uploaded: "uploaded";
                        not_tried: "not_tried";
                    }>;
                    credits: z.ZodNumber;
                }, z.core.$strip>>;
                account: z.ZodNullable<z.ZodObject<{
                    dailyCredits: z.ZodNumber;
                    spentToday: z.ZodNumber;
                    left: z.ZodNumber;
                    balance: z.ZodNullable<z.ZodNumber>;
                    centsPer1000: z.ZodNumber;
                }, z.core.$strip>>;
                linkMaxBytes: z.ZodNumber;
            }, z.core.$strip>>>;
            createdAt: z.ZodString;
            updatedAt: z.ZodString;
            statusChangedAt: z.ZodString;
        }, z.core.$strip>>;
        words: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const publicationWithdrawPageBodySchema: z.ZodObject<{
    pageLabel: z.ZodString;
}, z.core.$strict>;
export declare const publicationQueueEntrySchema: z.ZodObject<{
    queueId: z.ZodString;
    postRef: z.ZodNullable<z.ZodString>;
    publishAt: z.ZodNullable<z.ZodString>;
    text: z.ZodString;
    mediaCount: z.ZodNullable<z.ZodNumber>;
    publicationId: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>;
export declare const publicationQueueSnapshotSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
    }>;
    readAt: z.ZodNullable<z.ZodString>;
    windowFrom: z.ZodNullable<z.ZodString>;
    windowTo: z.ZodNullable<z.ZodString>;
    complete: z.ZodBoolean;
    incompleteReasons: z.ZodArray<z.ZodString>;
    stale: z.ZodBoolean;
    postsPerDay: z.ZodRecord<z.ZodString, z.ZodNumber>;
    refreshRequestedAt: z.ZodNullable<z.ZodString>;
    lastFailure: z.ZodNullable<z.ZodString>;
    lastFailedAt: z.ZodNullable<z.ZodString>;
    entries: z.ZodArray<z.ZodObject<{
        queueId: z.ZodString;
        postRef: z.ZodNullable<z.ZodString>;
        publishAt: z.ZodNullable<z.ZodString>;
        text: z.ZodString;
        mediaCount: z.ZodNullable<z.ZodNumber>;
        publicationId: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type PublicationQueueSnapshotWire = z.infer<typeof publicationQueueSnapshotSchema>;
/** Hub's planned work and the platform's last saved queue are two different observations. */
export declare const agentPublicationStatusesQuerySchema: z.ZodObject<{
    from: z.ZodISODateTime;
    to: z.ZodISODateTime;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strict>;
export declare const agentPublicationStatusesResponseSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    serverNow: z.ZodString;
    truncated: z.ZodBoolean;
    publications: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        kind: z.ZodEnum<{
            story: "story";
            fyp_post: "fyp_post";
            subscriber_post: "subscriber_post";
            paid_post: "paid_post";
            vault_album: "vault_album";
        }>;
        status: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        publishAt: z.ZodString;
        statusChangedAt: z.ZodString;
        hasPlatformPostRef: z.ZodBoolean;
        repost: z.ZodBoolean;
    }, z.core.$strict>>;
    queue: z.ZodNullable<z.ZodObject<{
        readAt: z.ZodNullable<z.ZodString>;
        windowFrom: z.ZodNullable<z.ZodString>;
        windowTo: z.ZodNullable<z.ZodString>;
        complete: z.ZodBoolean;
        stale: z.ZodBoolean;
        lastFailedAt: z.ZodNullable<z.ZodString>;
        postsPerDay: z.ZodRecord<z.ZodString, z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const publicationQueueListResponseSchema: z.ZodObject<{
    pages: z.ZodArray<z.ZodObject<{
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
        }>;
        readAt: z.ZodNullable<z.ZodString>;
        windowFrom: z.ZodNullable<z.ZodString>;
        windowTo: z.ZodNullable<z.ZodString>;
        complete: z.ZodBoolean;
        incompleteReasons: z.ZodArray<z.ZodString>;
        stale: z.ZodBoolean;
        postsPerDay: z.ZodRecord<z.ZodString, z.ZodNumber>;
        refreshRequestedAt: z.ZodNullable<z.ZodString>;
        lastFailure: z.ZodNullable<z.ZodString>;
        lastFailedAt: z.ZodNullable<z.ZodString>;
        entries: z.ZodArray<z.ZodObject<{
            queueId: z.ZodString;
            postRef: z.ZodNullable<z.ZodString>;
            publishAt: z.ZodNullable<z.ZodString>;
            text: z.ZodString;
            mediaCount: z.ZodNullable<z.ZodNumber>;
            publicationId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const publicationQueueRefreshBodySchema: z.ZodObject<{
    pageLabel: z.ZodString;
}, z.core.$strict>;
export declare const publicationQueueRefreshResponseSchema: z.ZodObject<{
    requestedAt: z.ZodString;
}, z.core.$strip>;
/** A platform's post id as its schedule and its posts name it: digits. */
export declare const AGENT_POST_REF_PATTERN: RegExp;
export declare const agentPostParamsSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    postRef: z.ZodString;
}, z.core.$strip>;
export declare const agentPostDeleteBodySchema: z.ZodObject<{
    reason: z.ZodString;
}, z.core.$strict>;
/** The command Hub holds for the post (one per post and action, whichever route asked). */
export declare const agentPostCommandStateSchema: z.ZodObject<{
    state: z.ZodString;
    stateReason: z.ZodNullable<z.ZodString>;
    createdAt: z.ZodString;
    settledAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const agentPostCommandResponseSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
    }>;
    postRef: z.ZodString;
    action: z.ZodEnum<{
        withdraw: "withdraw";
        delete: "delete";
    }>;
    outcome: z.ZodEnum<{
        unknown: "unknown";
        deleted: "deleted";
        rejected: "rejected";
        withdrawn: "withdrawn";
        refused: "refused";
        accepted: "accepted";
        not_sent: "not_sent";
    }>;
    reason: z.ZodNullable<z.ZodString>;
    repeat: z.ZodBoolean;
    publicationId: z.ZodNullable<z.ZodNumber>;
    publication: z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        kind: z.ZodEnum<{
            story: "story";
            fyp_post: "fyp_post";
            subscriber_post: "subscriber_post";
            paid_post: "paid_post";
            vault_album: "vault_album";
        }>;
        status: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
        version: z.ZodNumber;
        text: z.ZodString;
        publishAt: z.ZodString;
        expiresAt: z.ZodNullable<z.ZodString>;
        wallRefs: z.ZodArray<z.ZodString>;
        tierRefs: z.ZodArray<z.ZodString>;
        priceMills: z.ZodNullable<z.ZodNumber>;
        repost: z.ZodBoolean;
        pinWallRefs: z.ZodArray<z.ZodString>;
        replyLock: z.ZodArray<z.ZodEnum<{
            subscribers: "subscribers";
            followers: "followers";
        }>>;
        subscribersOnly: z.ZodBoolean;
        extraAttachments: z.ZodArray<z.ZodObject<{
            attachment: z.ZodNumber;
            access: z.ZodEnum<{
                subscribers: "subscribers";
                everyone: "everyone";
                paid: "paid";
            }>;
            tierRefs: z.ZodArray<z.ZodString>;
            priceMills: z.ZodNullable<z.ZodNumber>;
            subscribersOnly: z.ZodBoolean;
        }, z.core.$strip>>;
        media: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                media: "media";
                preview: "preview";
            }>;
            position: z.ZodNumber;
            source: z.ZodEnum<{
                vault: "vault";
                file: "file";
            }>;
            mediaRef: z.ZodNullable<z.ZodString>;
            fileId: z.ZodNullable<z.ZodNumber>;
            attachment: z.ZodNumber;
            name: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        }, z.core.$strip>>;
        findings: z.ZodArray<z.ZodObject<{
            code: z.ZodEnum<{
                publish_time_past: "publish_time_past";
                publish_time_far_future: "publish_time_far_future";
                file_of_another_model: "file_of_another_model";
                file_deleted: "file_deleted";
                media_not_on_page: "media_not_on_page";
                repost_within_threshold: "repost_within_threshold";
                posted_before: "posted_before";
                price_range_not_set: "price_range_not_set";
                price_out_of_range: "price_out_of_range";
                paid_post_off_on_onlyfans: "paid_post_off_on_onlyfans";
                volume_high: "volume_high";
                daily_limit_exceeded: "daily_limit_exceeded";
                wall_not_on_page: "wall_not_on_page";
                wall_default_unknown: "wall_default_unknown";
                tier_not_on_page: "tier_not_on_page";
                onlyfans_file_upload_unsupported: "onlyfans_file_upload_unsupported";
                onlyfans_file_too_large: "onlyfans_file_too_large";
                fansly_file_upload_unsupported: "fansly_file_upload_unsupported";
                fansly_several_tiers_unsupported: "fansly_several_tiers_unsupported";
                platform_schedule_incomplete: "platform_schedule_incomplete";
                forbidden_word: "forbidden_word";
            }>;
            severity: z.ZodEnum<{
                info: "info";
                blocking: "blocking";
                warning: "warning";
            }>;
            mediaKey: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            postRef: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            publicationId: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            detail: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodNull]>>>;
        }, z.core.$strip>>;
        blocked: z.ZodBoolean;
        author: z.ZodObject<{
            kind: z.ZodEnum<{
                human: "human";
                agent: "agent";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            agentKeyId: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
        approvedRevisionId: z.ZodNullable<z.ZodNumber>;
        platformPostRef: z.ZodNullable<z.ZodString>;
        vaultAlbumRef: z.ZodNullable<z.ZodString>;
        statusReason: z.ZodNullable<z.ZodString>;
        previousPublicationId: z.ZodNullable<z.ZodNumber>;
        withdrawal: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        deletion: z.ZodNullable<z.ZodObject<{
            state: z.ZodString;
            errorCode: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>;
        albumRun: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            step: z.ZodNullable<z.ZodEnum<{
                uploads: "uploads";
                done: "done";
                read: "read";
                add: "add";
                album: "album";
                contents: "contents";
            }>>;
            files: z.ZodNumber;
            done: z.ZodNumber;
            reused: z.ZodNumber;
            refused: z.ZodNumber;
            unknown: z.ZodNumber;
            notTried: z.ZodNumber;
            tooBig: z.ZodNumber;
            currentFile: z.ZodNullable<z.ZodString>;
            estimateCredits: z.ZodNumber;
            spentCredits: z.ZodNumber;
            stopReason: z.ZodNullable<z.ZodString>;
            fileList: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                bytes: z.ZodNumber;
                state: z.ZodEnum<{
                    pending: "pending";
                    unknown: "unknown";
                    failed: "failed";
                    too_big: "too_big";
                    reused: "reused";
                    in_album: "in_album";
                    uploading: "uploading";
                    uploaded: "uploaded";
                    not_tried: "not_tried";
                }>;
                credits: z.ZodNumber;
            }, z.core.$strip>>;
            account: z.ZodNullable<z.ZodObject<{
                dailyCredits: z.ZodNumber;
                spentToday: z.ZodNumber;
                left: z.ZodNumber;
                balance: z.ZodNullable<z.ZodNumber>;
                centsPer1000: z.ZodNumber;
            }, z.core.$strip>>;
            linkMaxBytes: z.ZodNumber;
        }, z.core.$strip>>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        statusChangedAt: z.ZodString;
    }, z.core.$strip>>;
    command: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        stateReason: z.ZodNullable<z.ZodString>;
        createdAt: z.ZodString;
        settledAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    check: z.ZodNullable<z.ZodString>;
    dailyLimit: z.ZodNullable<z.ZodObject<{
        limit: z.ZodNumber;
        used: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type AgentPostCommandResponse = z.infer<typeof agentPostCommandResponseSchema>;
/** What a file is, as far as Hub knows. */
export declare const publicationMediaTypeSchema: z.ZodEnum<{
    video: "video";
    image: "image";
    audio: "audio";
}>;
export declare const agentPublicationMediaQuerySchema: z.ZodObject<{
    type: z.ZodOptional<z.ZodEnum<{
        video: "video";
        image: "image";
        audio: "audio";
    }>>;
    publishAt: z.ZodOptional<z.ZodISODateTime>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const publicationPageMediaSchema: z.ZodObject<{
    mediaRef: z.ZodString;
    type: z.ZodNullable<z.ZodEnum<{
        video: "video";
        image: "image";
        audio: "audio";
    }>>;
    mimeType: z.ZodNullable<z.ZodString>;
    width: z.ZodNullable<z.ZodNumber>;
    height: z.ZodNullable<z.ZodNumber>;
    durationMs: z.ZodNullable<z.ZodNumber>;
    byteSize: z.ZodNullable<z.ZodNumber>;
    filename: z.ZodNullable<z.ZodString>;
    createdAt: z.ZodNullable<z.ZodString>;
    lastPost: z.ZodNullable<z.ZodObject<{
        at: z.ZodString;
        postRef: z.ZodString;
    }, z.core.$strip>>;
    nearestPublication: z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        publishAt: z.ZodString;
        status: z.ZodEnum<{
            unknown: "unknown";
            cancelled: "cancelled";
            scheduled: "scheduled";
            draft: "draft";
            approved: "approved";
            submitting: "submitting";
            processing: "processing";
            published: "published";
            not_published: "not_published";
            rejected: "rejected";
            missed: "missed";
            withdrawn: "withdrawn";
        }>;
    }, z.core.$strip>>;
    platformSchedule: z.ZodNullable<z.ZodObject<{
        at: z.ZodString;
        postRef: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    repostWithinThreshold: z.ZodBoolean;
}, z.core.$strip>;
export type PublicationPageMediaWire = z.infer<typeof publicationPageMediaSchema>;
export declare const agentPublicationMediaResponseSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    publishAt: z.ZodString;
    repostThresholdDays: z.ZodNumber;
    media: z.ZodArray<z.ZodObject<{
        mediaRef: z.ZodString;
        type: z.ZodNullable<z.ZodEnum<{
            video: "video";
            image: "image";
            audio: "audio";
        }>>;
        mimeType: z.ZodNullable<z.ZodString>;
        width: z.ZodNullable<z.ZodNumber>;
        height: z.ZodNullable<z.ZodNumber>;
        durationMs: z.ZodNullable<z.ZodNumber>;
        byteSize: z.ZodNullable<z.ZodNumber>;
        filename: z.ZodNullable<z.ZodString>;
        createdAt: z.ZodNullable<z.ZodString>;
        lastPost: z.ZodNullable<z.ZodObject<{
            at: z.ZodString;
            postRef: z.ZodString;
        }, z.core.$strip>>;
        nearestPublication: z.ZodNullable<z.ZodObject<{
            id: z.ZodNumber;
            publishAt: z.ZodString;
            status: z.ZodEnum<{
                unknown: "unknown";
                cancelled: "cancelled";
                scheduled: "scheduled";
                draft: "draft";
                approved: "approved";
                submitting: "submitting";
                processing: "processing";
                published: "published";
                not_published: "not_published";
                rejected: "rejected";
                missed: "missed";
                withdrawn: "withdrawn";
            }>;
        }, z.core.$strip>>;
        platformSchedule: z.ZodNullable<z.ZodObject<{
            at: z.ZodString;
            postRef: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        repostWithinThreshold: z.ZodBoolean;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type AgentPublicationMediaResponse = z.infer<typeof agentPublicationMediaResponseSchema>;
/**
 * Where a draft of the page can go and who sees it: its Fansly walls and
 * subscription tiers as Hub last read them, by name — no prices (owner
 * 2026-10-29: a key without read:money names the audience of a post).
 * `wallRefs` and `tierRefs` of a draft name these; an empty `wallRefs` is the
 * default wall. OnlyFans has neither: both lists are empty.
 */
export declare const agentPublicationTargetsResponseSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    walls: z.ZodArray<z.ZodObject<{
        wallRef: z.ZodString;
        name: z.ZodNullable<z.ZodString>;
        defaultWall: z.ZodBoolean;
        mainWall: z.ZodBoolean;
    }, z.core.$strip>>;
    tiers: z.ZodArray<z.ZodObject<{
        tierRef: z.ZodString;
        name: z.ZodNullable<z.ZodString>;
        pos: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type AgentPublicationTargetsResponse = z.infer<typeof agentPublicationTargetsResponseSchema>;
export declare const agentVaultAlbumQuoteBodySchema: z.ZodObject<{
    title: z.ZodString;
    albumRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    files: z.ZodArray<z.ZodObject<{
        sha256: z.ZodString;
        byteSize: z.ZodNumber;
        name: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const agentVaultAlbumQuoteResponseSchema: z.ZodObject<{
    platform: z.ZodEnum<{
        fansly: "fansly";
        onlyfans: "onlyfans";
        telegram: "telegram";
    }>;
    album: z.ZodObject<{
        kind: z.ZodEnum<{
            new: "new";
            found: "found";
            similar: "similar";
        }>;
        albumRef: z.ZodNullable<z.ZodString>;
        mediaCount: z.ZodNullable<z.ZodNumber>;
        similar: z.ZodArray<z.ZodObject<{
            albumRef: z.ZodString;
            title: z.ZodString;
            mediaCount: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>>;
        knownAt: z.ZodNullable<z.ZodString>;
        walkRequested: z.ZodBoolean;
    }, z.core.$strip>;
    files: z.ZodArray<z.ZodObject<{
        position: z.ZodNumber;
        name: z.ZodString;
        byteSize: z.ZodNumber;
        credits: z.ZodNumber;
        onPage: z.ZodBoolean;
        tooBig: z.ZodBoolean;
    }, z.core.$strip>>;
    expectedOrder: z.ZodNullable<z.ZodArray<z.ZodNumber>>;
    credits: z.ZodNumber;
    usd: z.ZodNumber;
    account: z.ZodNullable<z.ZodObject<{
        dailyCredits: z.ZodNumber;
        spentToday: z.ZodNumber;
        left: z.ZodNumber;
        balance: z.ZodNullable<z.ZodNumber>;
        centsPer1000: z.ZodNumber;
    }, z.core.$strip>>;
    linkMaxBytes: z.ZodNullable<z.ZodNumber>;
    sending: z.ZodObject<{
        on: z.ZodBoolean;
        why: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type AgentVaultAlbumQuoteResponse = z.infer<typeof agentVaultAlbumQuoteResponseSchema>;
/** A Fansly vault album's title at most (Hub's bound, as a new album's). */
export declare const AGENT_VAULT_ALBUM_TITLE_MAX = 120;
export declare const agentVaultAlbumRenameBodySchema: z.ZodObject<{
    album: z.ZodOptional<z.ZodString>;
    albumRef: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
}, z.core.$strict>;
export declare const agentVaultAlbumRenameParamsSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    commandId: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export declare const agentVaultAlbumRenameResponseSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    albumRef: z.ZodNullable<z.ZodString>;
    fromTitle: z.ZodNullable<z.ZodString>;
    title: z.ZodString;
    outcome: z.ZodEnum<{
        unknown: "unknown";
        rejected: "rejected";
        refused: "refused";
        accepted: "accepted";
        not_sent: "not_sent";
        renamed: "renamed";
    }>;
    reason: z.ZodNullable<z.ZodString>;
    repeat: z.ZodBoolean;
    commandId: z.ZodNullable<z.ZodNumber>;
    command: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        stateReason: z.ZodNullable<z.ZodString>;
        createdAt: z.ZodString;
        settledAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    albums: z.ZodNullable<z.ZodArray<z.ZodObject<{
        albumRef: z.ZodString;
        title: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>>;
    check: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type AgentVaultAlbumRenameResponse = z.infer<typeof agentVaultAlbumRenameResponseSchema>;
/** Cards taken out of one album in one ask at most (Hub's bound: one request carries them all). */
export declare const AGENT_VAULT_ALBUM_REMOVE_MAX = 100;
export declare const agentVaultAlbumRemoveBodySchema: z.ZodObject<{
    album: z.ZodOptional<z.ZodString>;
    albumRef: z.ZodOptional<z.ZodString>;
    mediaRefs: z.ZodArray<z.ZodString>;
    reason: z.ZodString;
}, z.core.$strict>;
export declare const agentVaultAlbumRemoveResponseSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    albumRef: z.ZodNullable<z.ZodString>;
    albumTitle: z.ZodNullable<z.ZodString>;
    mediaRefs: z.ZodArray<z.ZodString>;
    outcome: z.ZodEnum<{
        unknown: "unknown";
        rejected: "rejected";
        refused: "refused";
        accepted: "accepted";
        not_sent: "not_sent";
        removed: "removed";
    }>;
    reason: z.ZodNullable<z.ZodString>;
    repeat: z.ZodBoolean;
    commandId: z.ZodNullable<z.ZodNumber>;
    command: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        stateReason: z.ZodNullable<z.ZodString>;
        createdAt: z.ZodString;
        settledAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    albums: z.ZodNullable<z.ZodArray<z.ZodObject<{
        albumRef: z.ZodString;
        title: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>>;
    notInAlbum: z.ZodNullable<z.ZodArray<z.ZodString>>;
    stillInAlbum: z.ZodNullable<z.ZodArray<z.ZodString>>;
    check: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type AgentVaultAlbumRemoveResponse = z.infer<typeof agentVaultAlbumRemoveResponseSchema>;
export declare const agentVaultAlbumDeleteBodySchema: z.ZodObject<{
    album: z.ZodOptional<z.ZodString>;
    albumRef: z.ZodOptional<z.ZodString>;
    reason: z.ZodString;
}, z.core.$strict>;
export declare const agentVaultAlbumDeleteResponseSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    albumRef: z.ZodNullable<z.ZodString>;
    albumTitle: z.ZodNullable<z.ZodString>;
    outcome: z.ZodEnum<{
        unknown: "unknown";
        deleted: "deleted";
        rejected: "rejected";
        refused: "refused";
        accepted: "accepted";
        not_sent: "not_sent";
    }>;
    reason: z.ZodNullable<z.ZodString>;
    repeat: z.ZodBoolean;
    commandId: z.ZodNullable<z.ZodNumber>;
    command: z.ZodNullable<z.ZodObject<{
        state: z.ZodString;
        stateReason: z.ZodNullable<z.ZodString>;
        createdAt: z.ZodString;
        settledAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    albums: z.ZodNullable<z.ZodArray<z.ZodObject<{
        albumRef: z.ZodString;
        title: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>>;
    publications: z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        status: z.ZodString;
        title: z.ZodString;
    }, z.core.$strip>>>;
    check: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type AgentVaultAlbumDeleteResponse = z.infer<typeof agentVaultAlbumDeleteResponseSchema>;
