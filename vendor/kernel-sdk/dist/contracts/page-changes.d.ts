import { z } from "zod";
export declare const pageChangeDesiredSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"display_name">;
    displayName: z.ZodPipe<z.ZodString, z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bio">;
    about: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"tags">;
    tags: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"automated_message">;
    ruleId: z.ZodNullable<z.ZodString>;
    triggerType: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<3>, z.ZodLiteral<15>]>;
    tierId: z.ZodNullable<z.ZodString>;
    delaySeconds: z.ZodNumber;
    cooldownSeconds: z.ZodNumber;
    content: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"tier">;
    tierId: z.ZodString;
    name: z.ZodPipe<z.ZodString, z.ZodString>;
    color: z.ZodString;
    benefits: z.ZodArray<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"tier_order">;
    tierIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"wall">;
    wallId: z.ZodNullable<z.ZodString>;
    name: z.ZodPipe<z.ZodString, z.ZodString>;
    hidden: z.ZodBoolean;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"wall_order">;
    wallIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pins">;
    wallId: z.ZodString;
    postIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>], "kind">;
export type PageChangeDesired = z.infer<typeof pageChangeDesiredSchema>;
export declare const pageChangePrepareBodySchema: z.ZodObject<{
    changes: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"display_name">;
        displayName: z.ZodPipe<z.ZodString, z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"bio">;
        about: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"tags">;
        tags: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodString>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"automated_message">;
        ruleId: z.ZodNullable<z.ZodString>;
        triggerType: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<3>, z.ZodLiteral<15>]>;
        tierId: z.ZodNullable<z.ZodString>;
        delaySeconds: z.ZodNumber;
        cooldownSeconds: z.ZodNumber;
        content: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"tier">;
        tierId: z.ZodString;
        name: z.ZodPipe<z.ZodString, z.ZodString>;
        color: z.ZodString;
        benefits: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"tier_order">;
        tierIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"wall">;
        wallId: z.ZodNullable<z.ZodString>;
        name: z.ZodPipe<z.ZodString, z.ZodString>;
        hidden: z.ZodBoolean;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"wall_order">;
        wallIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pins">;
        wallId: z.ZodString;
        postIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>], "kind">>;
    title: z.ZodOptional<z.ZodString>;
    reason: z.ZodString;
    idempotencyKey: z.ZodString;
}, z.core.$strict>;
export type PageChangePrepareBody = z.infer<typeof pageChangePrepareBodySchema>;
export declare const pageChangeApproveBodySchema: z.ZodObject<{
    setSha256: z.ZodString;
    reason: z.ZodString;
    idempotencyKey: z.ZodString;
}, z.core.$strict>;
export type PageChangeApproveBody = z.infer<typeof pageChangeApproveBodySchema>;
export declare const pageChangeDiscardBodySchema: z.ZodObject<{
    reason: z.ZodString;
}, z.core.$strict>;
/** An `unknown` change resolved by what the page shows now: it went (`applied`) or it did not. */
export declare const pageChangeResolveBodySchema: z.ZodObject<{
    changeId: z.ZodNumber;
    outcome: z.ZodEnum<{
        applied: "applied";
        not_applied: "not_applied";
    }>;
    reason: z.ZodString;
}, z.core.$strict>;
export declare const pageChangeUndoBodySchema: z.ZodObject<{
    reason: z.ZodString;
    idempotencyKey: z.ZodString;
}, z.core.$strict>;
export declare const pageManageSwitchBodySchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    clearAutostop: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const PAGE_CHANGE_ACTIONS: readonly ["approve", "discard", "resolve", "undo"];
export type PageChangeAction = (typeof PAGE_CHANGE_ACTIONS)[number];
export declare const pageChangeStepWireSchema: z.ZodObject<{
    id: z.ZodNumber;
    seqNo: z.ZodNumber;
    route: z.ZodString;
    intent: z.ZodUnknown;
    state: z.ZodEnum<{
        pending: "pending";
        unknown: "unknown";
        rejected: "rejected";
        applied: "applied";
        pre_reading: "pre_reading";
        verifying: "verifying";
        stale: "stale";
        refused: "refused";
        held: "held";
        waiting: "waiting";
        sending: "sending";
        already_matched: "already_matched";
        skipped: "skipped";
    }>;
    stateReason: z.ZodNullable<z.ZodString>;
    notBefore: z.ZodNullable<z.ZodString>;
    finishedAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const pageChangeDiffLineSchema: z.ZodObject<{
    field: z.ZodString;
    before: z.ZodUnknown;
    after: z.ZodUnknown;
}, z.core.$strip>;
export declare const pageChangeWireSchema: z.ZodObject<{
    id: z.ZodNumber;
    seqNo: z.ZodNumber;
    kind: z.ZodEnum<{
        tags: "tags";
        display_name: "display_name";
        bio: "bio";
        automated_message: "automated_message";
        tier: "tier";
        tier_order: "tier_order";
        wall: "wall";
        wall_order: "wall_order";
        pins: "pins";
    }>;
    entityKey: z.ZodString;
    status: z.ZodEnum<{
        unknown: "unknown";
        draft: "draft";
        approved: "approved";
        rejected: "rejected";
        applied: "applied";
        discarded: "discarded";
        pre_reading: "pre_reading";
        waiting_think_time: "waiting_think_time";
        writing: "writing";
        verifying: "verifying";
        stale: "stale";
        refused: "refused";
        held: "held";
    }>;
    statusReason: z.ZodNullable<z.ZodString>;
    before: z.ZodUnknown;
    desired: z.ZodUnknown;
    desiredSha256: z.ZodString;
    diff: z.ZodArray<z.ZodObject<{
        field: z.ZodString;
        before: z.ZodUnknown;
        after: z.ZodUnknown;
    }, z.core.$strip>>;
    warnings: z.ZodArray<z.ZodString>;
    liveBefore: z.ZodNullable<z.ZodUnknown>;
    after: z.ZodNullable<z.ZodUnknown>;
    undoOfChangeId: z.ZodNullable<z.ZodNumber>;
    steps: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        seqNo: z.ZodNumber;
        route: z.ZodString;
        intent: z.ZodUnknown;
        state: z.ZodEnum<{
            pending: "pending";
            unknown: "unknown";
            rejected: "rejected";
            applied: "applied";
            pre_reading: "pre_reading";
            verifying: "verifying";
            stale: "stale";
            refused: "refused";
            held: "held";
            waiting: "waiting";
            sending: "sending";
            already_matched: "already_matched";
            skipped: "skipped";
        }>;
        stateReason: z.ZodNullable<z.ZodString>;
        notBefore: z.ZodNullable<z.ZodString>;
        finishedAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type PageChangeWire = z.infer<typeof pageChangeWireSchema>;
export declare const pageChangeActorSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        owner: "owner";
        agent: "agent";
    }>;
    name: z.ZodString;
}, z.core.$strip>;
export declare const pageChangeSetWireSchema: z.ZodObject<{
    id: z.ZodNumber;
    pageLabel: z.ZodString;
    title: z.ZodNullable<z.ZodString>;
    source: z.ZodEnum<{
        owner_ui: "owner_ui";
        agent_key: "agent_key";
        person_door: "person_door";
        rollback: "rollback";
    }>;
    parentChangeSetId: z.ZodNullable<z.ZodNumber>;
    status: z.ZodEnum<{
        running: "running";
        draft: "draft";
        approved: "approved";
        applied: "applied";
        stopped: "stopped";
        discarded: "discarded";
    }>;
    statusReason: z.ZodNullable<z.ZodString>;
    reason: z.ZodString;
    setSha256: z.ZodString;
    preparedBy: z.ZodObject<{
        kind: z.ZodEnum<{
            owner: "owner";
            agent: "agent";
        }>;
        name: z.ZodString;
    }, z.core.$strip>;
    approvedBy: z.ZodNullable<z.ZodObject<{
        kind: z.ZodEnum<{
            owner: "owner";
            agent: "agent";
        }>;
        name: z.ZodString;
    }, z.core.$strip>>;
    createdAt: z.ZodString;
    approvedAt: z.ZodNullable<z.ZodString>;
    finishedAt: z.ZodNullable<z.ZodString>;
    changes: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        seqNo: z.ZodNumber;
        kind: z.ZodEnum<{
            tags: "tags";
            display_name: "display_name";
            bio: "bio";
            automated_message: "automated_message";
            tier: "tier";
            tier_order: "tier_order";
            wall: "wall";
            wall_order: "wall_order";
            pins: "pins";
        }>;
        entityKey: z.ZodString;
        status: z.ZodEnum<{
            unknown: "unknown";
            draft: "draft";
            approved: "approved";
            rejected: "rejected";
            applied: "applied";
            discarded: "discarded";
            pre_reading: "pre_reading";
            waiting_think_time: "waiting_think_time";
            writing: "writing";
            verifying: "verifying";
            stale: "stale";
            refused: "refused";
            held: "held";
        }>;
        statusReason: z.ZodNullable<z.ZodString>;
        before: z.ZodUnknown;
        desired: z.ZodUnknown;
        desiredSha256: z.ZodString;
        diff: z.ZodArray<z.ZodObject<{
            field: z.ZodString;
            before: z.ZodUnknown;
            after: z.ZodUnknown;
        }, z.core.$strip>>;
        warnings: z.ZodArray<z.ZodString>;
        liveBefore: z.ZodNullable<z.ZodUnknown>;
        after: z.ZodNullable<z.ZodUnknown>;
        undoOfChangeId: z.ZodNullable<z.ZodNumber>;
        steps: z.ZodArray<z.ZodObject<{
            id: z.ZodNumber;
            seqNo: z.ZodNumber;
            route: z.ZodString;
            intent: z.ZodUnknown;
            state: z.ZodEnum<{
                pending: "pending";
                unknown: "unknown";
                rejected: "rejected";
                applied: "applied";
                pre_reading: "pre_reading";
                verifying: "verifying";
                stale: "stale";
                refused: "refused";
                held: "held";
                waiting: "waiting";
                sending: "sending";
                already_matched: "already_matched";
                skipped: "skipped";
            }>;
            stateReason: z.ZodNullable<z.ZodString>;
            notBefore: z.ZodNullable<z.ZodString>;
            finishedAt: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    allowedActions: z.ZodArray<z.ZodEnum<{
        resolve: "resolve";
        undo: "undo";
        approve: "approve";
        discard: "discard";
    }>>;
}, z.core.$strip>;
export type PageChangeSetWire = z.infer<typeof pageChangeSetWireSchema>;
export declare const pageChangeSetListSchema: z.ZodObject<{
    sets: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodString;
        title: z.ZodNullable<z.ZodString>;
        source: z.ZodEnum<{
            owner_ui: "owner_ui";
            agent_key: "agent_key";
            person_door: "person_door";
            rollback: "rollback";
        }>;
        parentChangeSetId: z.ZodNullable<z.ZodNumber>;
        status: z.ZodEnum<{
            running: "running";
            draft: "draft";
            approved: "approved";
            applied: "applied";
            stopped: "stopped";
            discarded: "discarded";
        }>;
        statusReason: z.ZodNullable<z.ZodString>;
        reason: z.ZodString;
        setSha256: z.ZodString;
        preparedBy: z.ZodObject<{
            kind: z.ZodEnum<{
                owner: "owner";
                agent: "agent";
            }>;
            name: z.ZodString;
        }, z.core.$strip>;
        approvedBy: z.ZodNullable<z.ZodObject<{
            kind: z.ZodEnum<{
                owner: "owner";
                agent: "agent";
            }>;
            name: z.ZodString;
        }, z.core.$strip>>;
        createdAt: z.ZodString;
        approvedAt: z.ZodNullable<z.ZodString>;
        finishedAt: z.ZodNullable<z.ZodString>;
        changes: z.ZodArray<z.ZodObject<{
            id: z.ZodNumber;
            seqNo: z.ZodNumber;
            kind: z.ZodEnum<{
                tags: "tags";
                display_name: "display_name";
                bio: "bio";
                automated_message: "automated_message";
                tier: "tier";
                tier_order: "tier_order";
                wall: "wall";
                wall_order: "wall_order";
                pins: "pins";
            }>;
            entityKey: z.ZodString;
            status: z.ZodEnum<{
                unknown: "unknown";
                draft: "draft";
                approved: "approved";
                rejected: "rejected";
                applied: "applied";
                discarded: "discarded";
                pre_reading: "pre_reading";
                waiting_think_time: "waiting_think_time";
                writing: "writing";
                verifying: "verifying";
                stale: "stale";
                refused: "refused";
                held: "held";
            }>;
            statusReason: z.ZodNullable<z.ZodString>;
            before: z.ZodUnknown;
            desired: z.ZodUnknown;
            desiredSha256: z.ZodString;
            diff: z.ZodArray<z.ZodObject<{
                field: z.ZodString;
                before: z.ZodUnknown;
                after: z.ZodUnknown;
            }, z.core.$strip>>;
            warnings: z.ZodArray<z.ZodString>;
            liveBefore: z.ZodNullable<z.ZodUnknown>;
            after: z.ZodNullable<z.ZodUnknown>;
            undoOfChangeId: z.ZodNullable<z.ZodNumber>;
            steps: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                seqNo: z.ZodNumber;
                route: z.ZodString;
                intent: z.ZodUnknown;
                state: z.ZodEnum<{
                    pending: "pending";
                    unknown: "unknown";
                    rejected: "rejected";
                    applied: "applied";
                    pre_reading: "pre_reading";
                    verifying: "verifying";
                    stale: "stale";
                    refused: "refused";
                    held: "held";
                    waiting: "waiting";
                    sending: "sending";
                    already_matched: "already_matched";
                    skipped: "skipped";
                }>;
                stateReason: z.ZodNullable<z.ZodString>;
                notBefore: z.ZodNullable<z.ZodString>;
                finishedAt: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        allowedActions: z.ZodArray<z.ZodEnum<{
            resolve: "resolve";
            undo: "undo";
            approve: "approve";
            discard: "discard";
        }>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/** What Hub knows of the page's face now (its last reads), what is open, and whether management may run. */
export declare const pageManageStateSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    platform: z.ZodString;
    globalEnabled: z.ZodBoolean;
    manageEnabled: z.ZodBoolean;
    manageAutostopReason: z.ZodNullable<z.ZodString>;
    writesLastDay: z.ZodNumber;
    dailyLimit: z.ZodNumber;
    browserTakesManage: z.ZodNullable<z.ZodBoolean>;
    forbiddenWords: z.ZodNumber;
    state: z.ZodObject<{
        displayName: z.ZodNullable<z.ZodString>;
        about: z.ZodNullable<z.ZodString>;
        tags: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            tag: z.ZodString;
        }, z.core.$strip>>;
        automatedMessages: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            triggerType: z.ZodNullable<z.ZodNumber>;
            tierId: z.ZodNullable<z.ZodString>;
            delaySeconds: z.ZodNullable<z.ZodNumber>;
            cooldownSeconds: z.ZodNullable<z.ZodNumber>;
            content: z.ZodNullable<z.ZodString>;
            attachments: z.ZodNumber;
        }, z.core.$strip>>;
        tiers: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodNullable<z.ZodString>;
            color: z.ZodNullable<z.ZodString>;
            pos: z.ZodNullable<z.ZodNumber>;
            benefits: z.ZodArray<z.ZodString>;
            active: z.ZodBoolean;
        }, z.core.$strip>>;
        walls: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodNullable<z.ZodString>;
            pos: z.ZodNullable<z.ZodNumber>;
            hidden: z.ZodBoolean;
            main: z.ZodBoolean;
        }, z.core.$strip>>;
        pins: z.ZodArray<z.ZodObject<{
            postId: z.ZodString;
            wallId: z.ZodString;
            pos: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    readAt: z.ZodObject<{
        profile: z.ZodNullable<z.ZodString>;
        settings: z.ZodNullable<z.ZodString>;
        tags: z.ZodNullable<z.ZodString>;
        automatedMessages: z.ZodNullable<z.ZodString>;
        tiers: z.ZodNullable<z.ZodString>;
        walls: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    open: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodString;
        title: z.ZodNullable<z.ZodString>;
        source: z.ZodEnum<{
            owner_ui: "owner_ui";
            agent_key: "agent_key";
            person_door: "person_door";
            rollback: "rollback";
        }>;
        parentChangeSetId: z.ZodNullable<z.ZodNumber>;
        status: z.ZodEnum<{
            running: "running";
            draft: "draft";
            approved: "approved";
            applied: "applied";
            stopped: "stopped";
            discarded: "discarded";
        }>;
        statusReason: z.ZodNullable<z.ZodString>;
        reason: z.ZodString;
        setSha256: z.ZodString;
        preparedBy: z.ZodObject<{
            kind: z.ZodEnum<{
                owner: "owner";
                agent: "agent";
            }>;
            name: z.ZodString;
        }, z.core.$strip>;
        approvedBy: z.ZodNullable<z.ZodObject<{
            kind: z.ZodEnum<{
                owner: "owner";
                agent: "agent";
            }>;
            name: z.ZodString;
        }, z.core.$strip>>;
        createdAt: z.ZodString;
        approvedAt: z.ZodNullable<z.ZodString>;
        finishedAt: z.ZodNullable<z.ZodString>;
        changes: z.ZodArray<z.ZodObject<{
            id: z.ZodNumber;
            seqNo: z.ZodNumber;
            kind: z.ZodEnum<{
                tags: "tags";
                display_name: "display_name";
                bio: "bio";
                automated_message: "automated_message";
                tier: "tier";
                tier_order: "tier_order";
                wall: "wall";
                wall_order: "wall_order";
                pins: "pins";
            }>;
            entityKey: z.ZodString;
            status: z.ZodEnum<{
                unknown: "unknown";
                draft: "draft";
                approved: "approved";
                rejected: "rejected";
                applied: "applied";
                discarded: "discarded";
                pre_reading: "pre_reading";
                waiting_think_time: "waiting_think_time";
                writing: "writing";
                verifying: "verifying";
                stale: "stale";
                refused: "refused";
                held: "held";
            }>;
            statusReason: z.ZodNullable<z.ZodString>;
            before: z.ZodUnknown;
            desired: z.ZodUnknown;
            desiredSha256: z.ZodString;
            diff: z.ZodArray<z.ZodObject<{
                field: z.ZodString;
                before: z.ZodUnknown;
                after: z.ZodUnknown;
            }, z.core.$strip>>;
            warnings: z.ZodArray<z.ZodString>;
            liveBefore: z.ZodNullable<z.ZodUnknown>;
            after: z.ZodNullable<z.ZodUnknown>;
            undoOfChangeId: z.ZodNullable<z.ZodNumber>;
            steps: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                seqNo: z.ZodNumber;
                route: z.ZodString;
                intent: z.ZodUnknown;
                state: z.ZodEnum<{
                    pending: "pending";
                    unknown: "unknown";
                    rejected: "rejected";
                    applied: "applied";
                    pre_reading: "pre_reading";
                    verifying: "verifying";
                    stale: "stale";
                    refused: "refused";
                    held: "held";
                    waiting: "waiting";
                    sending: "sending";
                    already_matched: "already_matched";
                    skipped: "skipped";
                }>;
                stateReason: z.ZodNullable<z.ZodString>;
                notBefore: z.ZodNullable<z.ZodString>;
                finishedAt: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        allowedActions: z.ZodArray<z.ZodEnum<{
            resolve: "resolve";
            undo: "undo";
            approve: "approve";
            discard: "discard";
        }>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type PageManageState = z.infer<typeof pageManageStateSchema>;
