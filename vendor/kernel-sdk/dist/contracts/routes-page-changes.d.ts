import { z } from "zod";
export declare const pageChangeRouteSchemas: {
    readonly adminPageManageState: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "A page's face as Hub last read it, its management switches and its open changes";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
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
        };
    };
    readonly adminPageManageSwitch: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Turn a page's management on or off; clear its management stop";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            enabled: z.ZodBoolean;
            clearAutostop: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly adminPageChangeList: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "A page's change sets, newest first";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
        }, z.core.$strip>;
        readonly querystring: z.ZodObject<{
            status: z.ZodDefault<z.ZodEnum<{
                all: "all";
                open: "open";
            }>>;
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
            readonly 200: z.ZodObject<{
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
        };
    };
    readonly adminPageChangePrepare: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Prepare a change of a page's face: compiled against Hub's last reads, checked, nothing sent";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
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
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly adminPageChangeShow: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "One change set with its diff, steps and actions";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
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
        };
    };
    readonly adminPageChangeApprove: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Approve a change set as shown (its sha256); the page's actor carries it out step by step";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            setSha256: z.ZodString;
            reason: z.ZodString;
            idempotencyKey: z.ZodString;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly adminPageChangeDiscard: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Discard a change set not yet written (a step on its way finishes; the rest is not sent)";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            reason: z.ZodString;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly adminPageChangeResolve: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Resolve an unknown change by what the page shows: it went, or it did not";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            changeId: z.ZodNumber;
            outcome: z.ZodEnum<{
                applied: "applied";
                not_applied: "not_applied";
            }>;
            reason: z.ZodString;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly adminPageChangeUndo: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Prepare the undo of an applied set: a new draft set back to what was before";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            reason: z.ZodString;
            idempotencyKey: z.ZodString;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly agentPageManageState: {
        readonly auth: {
            readonly kind: "agentKey";
            readonly scope: "page";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "A granted page's face as Hub last read it and its open changes (needs write:page_changes)";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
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
        };
    };
    readonly agentPageChangeList: {
        readonly auth: {
            readonly kind: "agentKey";
            readonly scope: "page";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "A granted page's change sets (needs write:page_changes)";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
        }, z.core.$strip>;
        readonly querystring: z.ZodObject<{
            status: z.ZodDefault<z.ZodEnum<{
                all: "all";
                open: "open";
            }>>;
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
            readonly 200: z.ZodObject<{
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
        };
    };
    readonly agentPageChangePrepare: {
        readonly auth: {
            readonly kind: "agentKey";
            readonly scope: "page";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Prepare a change of a granted page's face (needs write:page_changes; the page's management on)";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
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
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly agentPageChangeShow: {
        readonly auth: {
            readonly kind: "agentKey";
            readonly scope: "page";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "One change set of a granted page (needs write:page_changes)";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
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
        };
    };
    readonly agentPageChangeApprove: {
        readonly auth: {
            readonly kind: "agentKey";
            readonly scope: "page";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Approve a change set as shown, on the owner's word in the chat for what fans read (needs approve:page_changes)";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            setSha256: z.ZodString;
            reason: z.ZodString;
            idempotencyKey: z.ZodString;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly agentPageChangeDiscard: {
        readonly auth: {
            readonly kind: "agentKey";
            readonly scope: "page";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Discard a change set not yet written (needs write:page_changes)";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            reason: z.ZodString;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly agentPageChangeResolve: {
        readonly auth: {
            readonly kind: "agentKey";
            readonly scope: "page";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Resolve an unknown change by what the page shows (needs approve:page_changes)";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            changeId: z.ZodNumber;
            outcome: z.ZodEnum<{
                applied: "applied";
                not_applied: "not_applied";
            }>;
            reason: z.ZodString;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
    readonly agentPageChangeUndo: {
        readonly auth: {
            readonly kind: "agentKey";
            readonly scope: "page";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Prepare the undo of an applied set (needs approve:page_changes)";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            reason: z.ZodString;
            idempotencyKey: z.ZodString;
        }, z.core.$strict>;
        readonly response: {
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 422: z.ZodObject<{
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
        };
    };
};
