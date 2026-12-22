export declare const customOrderRouteSchemas: {
    readonly customOrdersBoard: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "The board «Кастомы»: open custom orders by step, the given of the last week, and sales that look like a custom with no order";
        readonly description: string;
        readonly querystring: import("zod").ZodObject<{
            pageLabel: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                viewer: import("zod").ZodObject<{
                    lead: import("zod").ZodBoolean;
                    owner: import("zod").ZodBoolean;
                    name: import("zod").ZodNullable<import("zod").ZodString>;
                    userId: import("zod").ZodNumber;
                }, import("zod/v4/core").$strip>;
                leads: import("zod").ZodArray<import("zod").ZodObject<{
                    model: import("zod").ZodString;
                    check: import("zod").ZodNullable<import("zod").ZodString>;
                    shoot: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                factsOn: import("zod").ZodBoolean;
                orders: import("zod").ZodArray<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    reason: import("zod").ZodNullable<import("zod").ZodString>;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    platform: import("zod").ZodNullable<import("zod").ZodString>;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    modelSlug: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    model: import("zod").ZodNullable<import("zod").ZodString>;
                    version: import("zod").ZodNumber;
                    createdAt: import("zod").ZodString;
                    priceMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    code: import("zod").ZodString;
                    updatedAt: import("zod").ZodString;
                    facts: import("zod").ZodObject<{
                        paid: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        atModel: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        shot: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        given: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                    }, import("zod/v4/core").$strip>;
                    sentAt: import("zod").ZodNullable<import("zod").ZodString>;
                    origin: import("zod").ZodEnum<{
                        agent: "agent";
                        extension: "extension";
                        workboard: "workboard";
                        import: "import";
                    }>;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    overdueDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    leader: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodNullable<import("zod").ZodString>;
                        phase: import("zod").ZodEnum<{
                            check: "check";
                            give: "give";
                            shoot: "shoot";
                        }>;
                        product: import("zod").ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, import("zod/v4/core").$strip>>;
                    payments: import("zod").ZodNumber;
                    what: import("zod").ZodString;
                    stateAt: import("zod").ZodString;
                    paidGrossMills: import("zod").ZodNumber;
                    paidNetMills: import("zod").ZodNumber;
                    buyer: import("zod").ZodNullable<import("zod").ZodString>;
                    fanErased: import("zod").ZodBoolean;
                    stateWord: import("zod").ZodString;
                    stateNote: import("zod").ZodNullable<import("zod").ZodString>;
                    stateRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenMessageRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedByUserId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    acceptedByName: import("zod").ZodNullable<import("zod").ZodString>;
                    telegramRefs: import("zod").ZodArray<import("zod").ZodString>;
                    contentopsRef: import("zod").ZodNullable<import("zod").ZodString>;
                    dueLeftDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    deadlineDefault: import("zod").ZodBoolean;
                    paidWord: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: import("zod").ZodNullable<import("zod").ZodString>;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    holdReason: import("zod").ZodNullable<import("zod").ZodString>;
                    issue: import("zod").ZodNullable<import("zod").ZodObject<{
                        text: import("zod").ZodString;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    fanAskedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    move: import("zod").ZodNullable<import("zod").ZodObject<{
                        who: import("zod").ZodNullable<import("zod").ZodString>;
                        whoKind: import("zod").ZodEnum<{
                            owner: "owner";
                            none: "none";
                            shift: "shift";
                            person: "person";
                            fan: "fan";
                            model: "model";
                        }>;
                        userId: import("zod").ZodNullable<import("zod").ZodNumber>;
                        giver: import("zod").ZodNullable<import("zod").ZodEnum<{
                            taker: "taker";
                            lead: "lead";
                        }>>;
                        onShift: import("zod").ZodNullable<import("zod").ZodObject<{
                            userId: import("zod").ZodNumber;
                            name: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                        what: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    burning: import("zod").ZodBoolean;
                    timer: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodLiteral<"forwarding">;
                        level: import("zod").ZodEnum<{
                            amber: "amber";
                            red: "red";
                        }>;
                        since: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    partsDone: import("zod").ZodArray<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: import("zod").ZodNumber;
                    card: import("zod").ZodOptional<import("zod").ZodObject<{
                        date: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        price: import("zod").ZodOptional<import("zod").ZodString>;
                        duration: import("zod").ZodOptional<import("zod").ZodString>;
                        task: import("zod").ZodOptional<import("zod").ZodString>;
                        photos: import("zod").ZodOptional<import("zod").ZodString>;
                        clothes: import("zod").ZodOptional<import("zod").ZodString>;
                        face: import("zod").ZodOptional<import("zod").ZodString>;
                        notes: import("zod").ZodOptional<import("zod").ZodString>;
                        urgency: import("zod").ZodOptional<import("zod").ZodString>;
                        deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                        attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                        nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                        wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strict>>;
                    volume: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                capped: import("zod").ZodBoolean;
                lookalikes: import("zod").ZodArray<import("zod").ZodObject<{
                    transactionRef: import("zod").ZodString;
                    pageLabel: import("zod").ZodString;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    kind: import("zod").ZodEnum<{
                        tier: "tier";
                        tip_note: "tip_note";
                    }>;
                    detail: import("zod").ZodNullable<import("zod").ZodString>;
                    grossMills: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                }, import("zod/v4/core").$strip>>;
                verified: import("zod").ZodObject<{
                    readerAt: import("zod").ZodNullable<import("zod").ZodString>;
                    nightlyAt: import("zod").ZodNullable<import("zod").ZodString>;
                    readerStale: import("zod").ZodBoolean;
                }, import("zod/v4/core").$strip>;
                findings: import("zod").ZodObject<{
                    open: import("zod").ZodNumber;
                    amountMills: import("zod").ZodNumber;
                    fans: import("zod").ZodArray<import("zod").ZodString>;
                    agentDismissed: import("zod").ZodNumber;
                }, import("zod/v4/core").$strip>;
                changes: import("zod").ZodObject<{
                    count: import("zod").ZodNumber;
                    newest: import("zod").ZodNullable<import("zod").ZodObject<{
                        id: import("zod").ZodNumber;
                        at: import("zod").ZodString;
                        code: import("zod").ZodString;
                        fan: import("zod").ZodNullable<import("zod").ZodString>;
                        event: import("zod").ZodString;
                        door: import("zod").ZodString;
                        actor: import("zod").ZodNullable<import("zod").ZodString>;
                        changes: import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodUnknown>;
                        undo: import("zod").ZodNullable<import("zod").ZodDiscriminatedUnion<[import("zod").ZodObject<{
                            action: import("zod").ZodLiteral<"unpay">;
                            transactionRef: import("zod").ZodString;
                        }, import("zod/v4/core").$strip>, import("zod").ZodObject<{
                            action: import("zod").ZodLiteral<"ungive">;
                            messageRef: import("zod").ZodString;
                        }, import("zod/v4/core").$strip>, import("zod").ZodObject<{
                            action: import("zod").ZodLiteral<"retract">;
                            retracts: import("zod").ZodString;
                        }, import("zod/v4/core").$strip>, import("zod").ZodObject<{
                            action: import("zod").ZodLiteral<"deadline">;
                            deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>], "action">>;
                    }, import("zod/v4/core").$strip>>;
                }, import("zod/v4/core").$strip>;
                done: import("zod").ZodObject<{
                    given: import("zod").ZodNumber;
                    closed: import("zod").ZodNumber;
                }, import("zod/v4/core").$strip>;
                serverNow: import("zod").ZodString;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly customOrdersDone: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "The board «Кастомы»: the orders given and waiting for the fan's word, and the closed of the last days";
        readonly description: string;
        readonly querystring: import("zod").ZodObject<{
            days: import("zod").ZodDefault<import("zod").ZodCoercedNumber<unknown>>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                given: import("zod").ZodArray<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    reason: import("zod").ZodNullable<import("zod").ZodString>;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    platform: import("zod").ZodNullable<import("zod").ZodString>;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    modelSlug: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    model: import("zod").ZodNullable<import("zod").ZodString>;
                    version: import("zod").ZodNumber;
                    createdAt: import("zod").ZodString;
                    priceMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    code: import("zod").ZodString;
                    updatedAt: import("zod").ZodString;
                    facts: import("zod").ZodObject<{
                        paid: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        atModel: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        shot: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        given: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                    }, import("zod/v4/core").$strip>;
                    sentAt: import("zod").ZodNullable<import("zod").ZodString>;
                    origin: import("zod").ZodEnum<{
                        agent: "agent";
                        extension: "extension";
                        workboard: "workboard";
                        import: "import";
                    }>;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    overdueDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    leader: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodNullable<import("zod").ZodString>;
                        phase: import("zod").ZodEnum<{
                            check: "check";
                            give: "give";
                            shoot: "shoot";
                        }>;
                        product: import("zod").ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, import("zod/v4/core").$strip>>;
                    payments: import("zod").ZodNumber;
                    what: import("zod").ZodString;
                    stateAt: import("zod").ZodString;
                    paidGrossMills: import("zod").ZodNumber;
                    paidNetMills: import("zod").ZodNumber;
                    buyer: import("zod").ZodNullable<import("zod").ZodString>;
                    fanErased: import("zod").ZodBoolean;
                    stateWord: import("zod").ZodString;
                    stateNote: import("zod").ZodNullable<import("zod").ZodString>;
                    stateRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenMessageRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedByUserId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    acceptedByName: import("zod").ZodNullable<import("zod").ZodString>;
                    telegramRefs: import("zod").ZodArray<import("zod").ZodString>;
                    contentopsRef: import("zod").ZodNullable<import("zod").ZodString>;
                    dueLeftDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    deadlineDefault: import("zod").ZodBoolean;
                    paidWord: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: import("zod").ZodNullable<import("zod").ZodString>;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    holdReason: import("zod").ZodNullable<import("zod").ZodString>;
                    issue: import("zod").ZodNullable<import("zod").ZodObject<{
                        text: import("zod").ZodString;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    fanAskedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    move: import("zod").ZodNullable<import("zod").ZodObject<{
                        who: import("zod").ZodNullable<import("zod").ZodString>;
                        whoKind: import("zod").ZodEnum<{
                            owner: "owner";
                            none: "none";
                            shift: "shift";
                            person: "person";
                            fan: "fan";
                            model: "model";
                        }>;
                        userId: import("zod").ZodNullable<import("zod").ZodNumber>;
                        giver: import("zod").ZodNullable<import("zod").ZodEnum<{
                            taker: "taker";
                            lead: "lead";
                        }>>;
                        onShift: import("zod").ZodNullable<import("zod").ZodObject<{
                            userId: import("zod").ZodNumber;
                            name: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                        what: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    burning: import("zod").ZodBoolean;
                    timer: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodLiteral<"forwarding">;
                        level: import("zod").ZodEnum<{
                            amber: "amber";
                            red: "red";
                        }>;
                        since: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    partsDone: import("zod").ZodArray<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: import("zod").ZodNumber;
                    card: import("zod").ZodOptional<import("zod").ZodObject<{
                        date: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        price: import("zod").ZodOptional<import("zod").ZodString>;
                        duration: import("zod").ZodOptional<import("zod").ZodString>;
                        task: import("zod").ZodOptional<import("zod").ZodString>;
                        photos: import("zod").ZodOptional<import("zod").ZodString>;
                        clothes: import("zod").ZodOptional<import("zod").ZodString>;
                        face: import("zod").ZodOptional<import("zod").ZodString>;
                        notes: import("zod").ZodOptional<import("zod").ZodString>;
                        urgency: import("zod").ZodOptional<import("zod").ZodString>;
                        deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                        attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                        nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                        wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strict>>;
                    volume: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                closed: import("zod").ZodArray<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    reason: import("zod").ZodNullable<import("zod").ZodString>;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    platform: import("zod").ZodNullable<import("zod").ZodString>;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    modelSlug: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    model: import("zod").ZodNullable<import("zod").ZodString>;
                    version: import("zod").ZodNumber;
                    createdAt: import("zod").ZodString;
                    priceMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    code: import("zod").ZodString;
                    updatedAt: import("zod").ZodString;
                    facts: import("zod").ZodObject<{
                        paid: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        atModel: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        shot: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        given: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                    }, import("zod/v4/core").$strip>;
                    sentAt: import("zod").ZodNullable<import("zod").ZodString>;
                    origin: import("zod").ZodEnum<{
                        agent: "agent";
                        extension: "extension";
                        workboard: "workboard";
                        import: "import";
                    }>;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    overdueDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    leader: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodNullable<import("zod").ZodString>;
                        phase: import("zod").ZodEnum<{
                            check: "check";
                            give: "give";
                            shoot: "shoot";
                        }>;
                        product: import("zod").ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, import("zod/v4/core").$strip>>;
                    payments: import("zod").ZodNumber;
                    what: import("zod").ZodString;
                    stateAt: import("zod").ZodString;
                    paidGrossMills: import("zod").ZodNumber;
                    paidNetMills: import("zod").ZodNumber;
                    buyer: import("zod").ZodNullable<import("zod").ZodString>;
                    fanErased: import("zod").ZodBoolean;
                    stateWord: import("zod").ZodString;
                    stateNote: import("zod").ZodNullable<import("zod").ZodString>;
                    stateRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenMessageRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedByUserId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    acceptedByName: import("zod").ZodNullable<import("zod").ZodString>;
                    telegramRefs: import("zod").ZodArray<import("zod").ZodString>;
                    contentopsRef: import("zod").ZodNullable<import("zod").ZodString>;
                    dueLeftDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    deadlineDefault: import("zod").ZodBoolean;
                    paidWord: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: import("zod").ZodNullable<import("zod").ZodString>;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    holdReason: import("zod").ZodNullable<import("zod").ZodString>;
                    issue: import("zod").ZodNullable<import("zod").ZodObject<{
                        text: import("zod").ZodString;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    fanAskedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    move: import("zod").ZodNullable<import("zod").ZodObject<{
                        who: import("zod").ZodNullable<import("zod").ZodString>;
                        whoKind: import("zod").ZodEnum<{
                            owner: "owner";
                            none: "none";
                            shift: "shift";
                            person: "person";
                            fan: "fan";
                            model: "model";
                        }>;
                        userId: import("zod").ZodNullable<import("zod").ZodNumber>;
                        giver: import("zod").ZodNullable<import("zod").ZodEnum<{
                            taker: "taker";
                            lead: "lead";
                        }>>;
                        onShift: import("zod").ZodNullable<import("zod").ZodObject<{
                            userId: import("zod").ZodNumber;
                            name: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                        what: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    burning: import("zod").ZodBoolean;
                    timer: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodLiteral<"forwarding">;
                        level: import("zod").ZodEnum<{
                            amber: "amber";
                            red: "red";
                        }>;
                        since: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    partsDone: import("zod").ZodArray<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: import("zod").ZodNumber;
                    card: import("zod").ZodOptional<import("zod").ZodObject<{
                        date: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        price: import("zod").ZodOptional<import("zod").ZodString>;
                        duration: import("zod").ZodOptional<import("zod").ZodString>;
                        task: import("zod").ZodOptional<import("zod").ZodString>;
                        photos: import("zod").ZodOptional<import("zod").ZodString>;
                        clothes: import("zod").ZodOptional<import("zod").ZodString>;
                        face: import("zod").ZodOptional<import("zod").ZodString>;
                        notes: import("zod").ZodOptional<import("zod").ZodString>;
                        urgency: import("zod").ZodOptional<import("zod").ZodString>;
                        deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                        attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                        nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                        wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strict>>;
                    volume: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                capped: import("zod").ZodBoolean;
                serverNow: import("zod").ZodString;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly customFindingsList: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "«Найдено без заказа»: the open findings of a custom with no order the viewer resolves";
        readonly description: string;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                findings: import("zod").ZodArray<import("zod").ZodObject<{
                    review: import("zod").ZodOptional<import("zod").ZodObject<{
                        verdict: import("zod").ZodEnum<{
                            order: "order";
                            waiting: "waiting";
                            reply: "reply";
                            delivery: "delivery";
                            lead: "lead";
                            unclear: "unclear";
                        }>;
                        at: import("zod").ZodString;
                        proofAt: import("zod").ZodNullable<import("zod").ZodString>;
                        proof: import("zod").ZodNullable<import("zod").ZodString>;
                        code: import("zod").ZodNullable<import("zod").ZodString>;
                        file: import("zod").ZodOptional<import("zod").ZodObject<{
                            at: import("zod").ZodString;
                            caption: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                    }, import("zod/v4/core").$strip>>;
                    id: import("zod").ZodNumber;
                    source: import("zod").ZodEnum<{
                        sale: "sale";
                        fan_chat: "fan_chat";
                        work_chat: "work_chat";
                        model_group: "model_group";
                        shift_report: "shift_report";
                    }>;
                    ref: import("zod").ZodString;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    amountMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    quote: import("zod").ZodNullable<import("zod").ZodString>;
                    happenedAt: import("zod").ZodString;
                    status: import("zod").ZodEnum<{
                        linked: "linked";
                        open: "open";
                        recorded: "recorded";
                        dismissed: "dismissed";
                    }>;
                    orderCode: import("zod").ZodNullable<import("zod").ZodString>;
                    dismissReason: import("zod").ZodNullable<import("zod").ZodEnum<{
                        duplicate: "duplicate";
                        delivered: "delivered";
                        not_custom: "not_custom";
                        sexting: "sexting";
                        unused: "unused";
                        test: "test";
                        not_asked: "not_asked";
                        not_agreed: "not_agreed";
                    }>>;
                    resolvedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    resolvedByAgent: import("zod").ZodNullable<import("zod").ZodString>;
                    createdAt: import("zod").ZodString;
                }, import("zod/v4/core").$strip>>;
                dismissedByAgent: import("zod").ZodArray<import("zod").ZodObject<{
                    review: import("zod").ZodOptional<import("zod").ZodObject<{
                        verdict: import("zod").ZodEnum<{
                            order: "order";
                            waiting: "waiting";
                            reply: "reply";
                            delivery: "delivery";
                            lead: "lead";
                            unclear: "unclear";
                        }>;
                        at: import("zod").ZodString;
                        proofAt: import("zod").ZodNullable<import("zod").ZodString>;
                        proof: import("zod").ZodNullable<import("zod").ZodString>;
                        code: import("zod").ZodNullable<import("zod").ZodString>;
                        file: import("zod").ZodOptional<import("zod").ZodObject<{
                            at: import("zod").ZodString;
                            caption: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                    }, import("zod/v4/core").$strip>>;
                    id: import("zod").ZodNumber;
                    source: import("zod").ZodEnum<{
                        sale: "sale";
                        fan_chat: "fan_chat";
                        work_chat: "work_chat";
                        model_group: "model_group";
                        shift_report: "shift_report";
                    }>;
                    ref: import("zod").ZodString;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    amountMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    quote: import("zod").ZodNullable<import("zod").ZodString>;
                    happenedAt: import("zod").ZodString;
                    status: import("zod").ZodEnum<{
                        linked: "linked";
                        open: "open";
                        recorded: "recorded";
                        dismissed: "dismissed";
                    }>;
                    orderCode: import("zod").ZodNullable<import("zod").ZodString>;
                    dismissReason: import("zod").ZodNullable<import("zod").ZodEnum<{
                        duplicate: "duplicate";
                        delivered: "delivered";
                        not_custom: "not_custom";
                        sexting: "sexting";
                        unused: "unused";
                        test: "test";
                        not_asked: "not_asked";
                        not_agreed: "not_agreed";
                    }>>;
                    resolvedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    resolvedByAgent: import("zod").ZodNullable<import("zod").ZodString>;
                    createdAt: import("zod").ZodString;
                }, import("zod/v4/core").$strip>>;
                serverNow: import("zod").ZodString;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly customOrderChanges: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["admin"];
        readonly summary: string;
        readonly description: string;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                changes: import("zod").ZodArray<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    code: import("zod").ZodString;
                    fan: import("zod").ZodNullable<import("zod").ZodString>;
                    event: import("zod").ZodString;
                    door: import("zod").ZodString;
                    actor: import("zod").ZodNullable<import("zod").ZodString>;
                    changes: import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodUnknown>;
                    undo: import("zod").ZodNullable<import("zod").ZodDiscriminatedUnion<[import("zod").ZodObject<{
                        action: import("zod").ZodLiteral<"unpay">;
                        transactionRef: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>, import("zod").ZodObject<{
                        action: import("zod").ZodLiteral<"ungive">;
                        messageRef: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>, import("zod").ZodObject<{
                        action: import("zod").ZodLiteral<"retract">;
                        retracts: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>, import("zod").ZodObject<{
                        action: import("zod").ZodLiteral<"deadline">;
                        deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>], "action">>;
                }, import("zod/v4/core").$strip>>;
                serverNow: import("zod").ZodString;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly customOrder: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "One custom order: its card, payments with «Это оплата?», delivery hints, history and what the viewer may do";
        readonly description: string;
        readonly params: import("zod").ZodObject<{
            code: import("zod").ZodString;
        }, import("zod/v4/core").$strip>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                order: import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    code: import("zod").ZodString;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    platform: import("zod").ZodNullable<import("zod").ZodString>;
                    model: import("zod").ZodNullable<import("zod").ZodString>;
                    modelSlug: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    buyer: import("zod").ZodNullable<import("zod").ZodString>;
                    fanErased: import("zod").ZodBoolean;
                    card: import("zod").ZodObject<{
                        date: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        price: import("zod").ZodOptional<import("zod").ZodString>;
                        duration: import("zod").ZodOptional<import("zod").ZodString>;
                        task: import("zod").ZodOptional<import("zod").ZodString>;
                        photos: import("zod").ZodOptional<import("zod").ZodString>;
                        clothes: import("zod").ZodOptional<import("zod").ZodString>;
                        face: import("zod").ZodOptional<import("zod").ZodString>;
                        notes: import("zod").ZodOptional<import("zod").ZodString>;
                        urgency: import("zod").ZodOptional<import("zod").ZodString>;
                        deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                        attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                        nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                        wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strict>;
                    what: import("zod").ZodString;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    stateWord: import("zod").ZodString;
                    leader: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodNullable<import("zod").ZodString>;
                        phase: import("zod").ZodEnum<{
                            check: "check";
                            give: "give";
                            shoot: "shoot";
                        }>;
                        product: import("zod").ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, import("zod/v4/core").$strip>>;
                    stateAt: import("zod").ZodString;
                    stateNote: import("zod").ZodNullable<import("zod").ZodString>;
                    stateRef: import("zod").ZodNullable<import("zod").ZodString>;
                    paidGrossMills: import("zod").ZodNumber;
                    paidNetMills: import("zod").ZodNumber;
                    payments: import("zod").ZodNumber;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenMessageRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedByUserId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    acceptedByName: import("zod").ZodNullable<import("zod").ZodString>;
                    telegramRefs: import("zod").ZodArray<import("zod").ZodString>;
                    contentopsRef: import("zod").ZodNullable<import("zod").ZodString>;
                    origin: import("zod").ZodEnum<{
                        agent: "agent";
                        extension: "extension";
                        workboard: "workboard";
                        import: "import";
                    }>;
                    overdueDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    dueLeftDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    deadlineDefault: import("zod").ZodBoolean;
                    facts: import("zod").ZodObject<{
                        paid: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        atModel: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        shot: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        given: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                    }, import("zod/v4/core").$strip>;
                    priceMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    paidWord: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: import("zod").ZodNullable<import("zod").ZodString>;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    holdReason: import("zod").ZodNullable<import("zod").ZodString>;
                    issue: import("zod").ZodNullable<import("zod").ZodObject<{
                        text: import("zod").ZodString;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    fanAskedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    sentAt: import("zod").ZodNullable<import("zod").ZodString>;
                    move: import("zod").ZodNullable<import("zod").ZodObject<{
                        who: import("zod").ZodNullable<import("zod").ZodString>;
                        whoKind: import("zod").ZodEnum<{
                            owner: "owner";
                            none: "none";
                            shift: "shift";
                            person: "person";
                            fan: "fan";
                            model: "model";
                        }>;
                        userId: import("zod").ZodNullable<import("zod").ZodNumber>;
                        giver: import("zod").ZodNullable<import("zod").ZodEnum<{
                            taker: "taker";
                            lead: "lead";
                        }>>;
                        onShift: import("zod").ZodNullable<import("zod").ZodObject<{
                            userId: import("zod").ZodNumber;
                            name: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                        what: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    burning: import("zod").ZodBoolean;
                    reason: import("zod").ZodNullable<import("zod").ZodString>;
                    timer: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodLiteral<"forwarding">;
                        level: import("zod").ZodEnum<{
                            amber: "amber";
                            red: "red";
                        }>;
                        since: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    partsDone: import("zod").ZodArray<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: import("zod").ZodNumber;
                    version: import("zod").ZodNumber;
                    createdAt: import("zod").ZodString;
                    updatedAt: import("zod").ZodString;
                }, import("zod/v4/core").$strip>;
                cardText: import("zod").ZodString;
                sourceText: import("zod").ZodNullable<import("zod").ZodString>;
                messages: import("zod").ZodArray<import("zod").ZodObject<{
                    telegramRef: import("zod").ZodNullable<import("zod").ZodString>;
                    eventRef: import("zod").ZodNullable<import("zod").ZodString>;
                    ordinal: import("zod").ZodNumber;
                    kind: import("zod").ZodEnum<{
                        note: "note";
                        revision: "revision";
                        delivery: "delivery";
                        repost: "repost";
                        confirmation: "confirmation";
                    }>;
                    part: import("zod").ZodNullable<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    complete: import("zod").ZodNullable<import("zod").ZodBoolean>;
                    at: import("zod").ZodNullable<import("zod").ZodString>;
                    author: import("zod").ZodNullable<import("zod").ZodString>;
                    excerpt: import("zod").ZodNullable<import("zod").ZodString>;
                    doneAt: import("zod").ZodNullable<import("zod").ZodString>;
                    retractedAt: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                payments: import("zod").ZodArray<import("zod").ZodObject<{
                    transactionRef: import("zod").ZodString;
                    kind: import("zod").ZodString;
                    grossMills: import("zod").ZodNumber;
                    netMills: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    note: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                paymentSuggestions: import("zod").ZodArray<import("zod").ZodObject<{
                    transactionRef: import("zod").ZodString;
                    kind: import("zod").ZodString;
                    grossMills: import("zod").ZodNumber;
                    netMills: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    note: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                deliverySuggestions: import("zod").ZodArray<import("zod").ZodObject<{
                    messageRef: import("zod").ZodString;
                    at: import("zod").ZodString;
                    mediaCount: import("zod").ZodNumber;
                    priceMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                }, import("zod/v4/core").$strip>>;
                history: import("zod").ZodArray<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    event: import("zod").ZodString;
                    actor: import("zod").ZodNullable<import("zod").ZodString>;
                    onBehalfOf: import("zod").ZodNullable<import("zod").ZodString>;
                    door: import("zod").ZodString;
                    changes: import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodUnknown>;
                }, import("zod/v4/core").$strip>>;
                actions: import("zod").ZodArray<import("zod").ZodEnum<{
                    refused: "refused";
                    fan: "fan";
                    card: "card";
                    cancel: "cancel";
                    revision: "revision";
                    hold: "hold";
                    checked: "checked";
                    at_model: "at_model";
                    partly: "partly";
                    shot: "shot";
                    given: "given";
                    edit: "edit";
                    deadline: "deadline";
                    payment: "payment";
                    unpay: "unpay";
                    ungive: "ungive";
                    retract: "retract";
                    close: "close";
                    unhold: "unhold";
                    issue_clear: "issue_clear";
                    paid_word: "paid_word";
                    fan_asked_clear: "fan_asked_clear";
                    accepted_by: "accepted_by";
                }>>;
                serverNow: import("zod").ZodString;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly customOrderAct: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["admin"];
        readonly summary: string;
        readonly description: string;
        readonly params: import("zod").ZodObject<{
            code: import("zod").ZodString;
        }, import("zod/v4/core").$strip>;
        readonly body: import("zod").ZodDiscriminatedUnion<[import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"edit">;
            card: import("zod").ZodOptional<import("zod").ZodObject<{
                date: import("zod").ZodOptional<import("zod").ZodString>;
                name: import("zod").ZodOptional<import("zod").ZodString>;
                price: import("zod").ZodOptional<import("zod").ZodString>;
                duration: import("zod").ZodOptional<import("zod").ZodString>;
                task: import("zod").ZodOptional<import("zod").ZodString>;
                photos: import("zod").ZodOptional<import("zod").ZodString>;
                clothes: import("zod").ZodOptional<import("zod").ZodString>;
                face: import("zod").ZodOptional<import("zod").ZodString>;
                notes: import("zod").ZodOptional<import("zod").ZodString>;
                urgency: import("zod").ZodOptional<import("zod").ZodString>;
                deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                    unknown: "unknown";
                    yes: "yes";
                    no: "no";
                }>>;
                wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
            }, import("zod/v4/core").$strict>>;
            priceMills: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodNumber>>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"deadline">;
            deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
            undoOf: import("zod").ZodOptional<import("zod").ZodNumber>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"fan">;
            pageLabel: import("zod").ZodString;
            fan: import("zod").ZodString;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"card">;
            telegramRef: import("zod").ZodString;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"payment">;
            transactionRef: import("zod").ZodString;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"unpay">;
            transactionRef: import("zod").ZodString;
            undoOf: import("zod").ZodOptional<import("zod").ZodNumber>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"checked">;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"at_model">;
            telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
            deadlineOn: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"partly">;
            note: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"shot">;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"revision">;
            note: import("zod").ZodOptional<import("zod").ZodString>;
            part: import("zod").ZodOptional<import("zod").ZodEnum<{
                video: "video";
                photos: "photos";
            }>>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"refused">;
            reason: import("zod").ZodString;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"given">;
            messageRef: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"ungive">;
            undoOf: import("zod").ZodOptional<import("zod").ZodNumber>;
            messageRef: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"retract">;
            retracts: import("zod").ZodString;
            reason: import("zod").ZodString;
            undoOf: import("zod").ZodOptional<import("zod").ZodNumber>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"close">;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"cancel">;
            reason: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"hold">;
            reason: import("zod").ZodString;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"unhold">;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"issue_clear">;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"paid_word">;
            word: import("zod").ZodNullable<import("zod").ZodObject<{
                kind: import("zod").ZodEnum<{
                    gift: "gift";
                    off_platform: "off_platform";
                }>;
                note: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"fan_asked_clear">;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"accepted_by">;
            acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>], "action">;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                order: import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    code: import("zod").ZodString;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    platform: import("zod").ZodNullable<import("zod").ZodString>;
                    model: import("zod").ZodNullable<import("zod").ZodString>;
                    modelSlug: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    buyer: import("zod").ZodNullable<import("zod").ZodString>;
                    fanErased: import("zod").ZodBoolean;
                    card: import("zod").ZodObject<{
                        date: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        price: import("zod").ZodOptional<import("zod").ZodString>;
                        duration: import("zod").ZodOptional<import("zod").ZodString>;
                        task: import("zod").ZodOptional<import("zod").ZodString>;
                        photos: import("zod").ZodOptional<import("zod").ZodString>;
                        clothes: import("zod").ZodOptional<import("zod").ZodString>;
                        face: import("zod").ZodOptional<import("zod").ZodString>;
                        notes: import("zod").ZodOptional<import("zod").ZodString>;
                        urgency: import("zod").ZodOptional<import("zod").ZodString>;
                        deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                        attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                        nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                        wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strict>;
                    what: import("zod").ZodString;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    stateWord: import("zod").ZodString;
                    leader: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodNullable<import("zod").ZodString>;
                        phase: import("zod").ZodEnum<{
                            check: "check";
                            give: "give";
                            shoot: "shoot";
                        }>;
                        product: import("zod").ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, import("zod/v4/core").$strip>>;
                    stateAt: import("zod").ZodString;
                    stateNote: import("zod").ZodNullable<import("zod").ZodString>;
                    stateRef: import("zod").ZodNullable<import("zod").ZodString>;
                    paidGrossMills: import("zod").ZodNumber;
                    paidNetMills: import("zod").ZodNumber;
                    payments: import("zod").ZodNumber;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenMessageRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedByUserId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    acceptedByName: import("zod").ZodNullable<import("zod").ZodString>;
                    telegramRefs: import("zod").ZodArray<import("zod").ZodString>;
                    contentopsRef: import("zod").ZodNullable<import("zod").ZodString>;
                    origin: import("zod").ZodEnum<{
                        agent: "agent";
                        extension: "extension";
                        workboard: "workboard";
                        import: "import";
                    }>;
                    overdueDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    dueLeftDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    deadlineDefault: import("zod").ZodBoolean;
                    facts: import("zod").ZodObject<{
                        paid: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        atModel: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        shot: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        given: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                    }, import("zod/v4/core").$strip>;
                    priceMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    paidWord: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: import("zod").ZodNullable<import("zod").ZodString>;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    holdReason: import("zod").ZodNullable<import("zod").ZodString>;
                    issue: import("zod").ZodNullable<import("zod").ZodObject<{
                        text: import("zod").ZodString;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    fanAskedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    sentAt: import("zod").ZodNullable<import("zod").ZodString>;
                    move: import("zod").ZodNullable<import("zod").ZodObject<{
                        who: import("zod").ZodNullable<import("zod").ZodString>;
                        whoKind: import("zod").ZodEnum<{
                            owner: "owner";
                            none: "none";
                            shift: "shift";
                            person: "person";
                            fan: "fan";
                            model: "model";
                        }>;
                        userId: import("zod").ZodNullable<import("zod").ZodNumber>;
                        giver: import("zod").ZodNullable<import("zod").ZodEnum<{
                            taker: "taker";
                            lead: "lead";
                        }>>;
                        onShift: import("zod").ZodNullable<import("zod").ZodObject<{
                            userId: import("zod").ZodNumber;
                            name: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                        what: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    burning: import("zod").ZodBoolean;
                    reason: import("zod").ZodNullable<import("zod").ZodString>;
                    timer: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodLiteral<"forwarding">;
                        level: import("zod").ZodEnum<{
                            amber: "amber";
                            red: "red";
                        }>;
                        since: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    partsDone: import("zod").ZodArray<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: import("zod").ZodNumber;
                    version: import("zod").ZodNumber;
                    createdAt: import("zod").ZodString;
                    updatedAt: import("zod").ZodString;
                }, import("zod/v4/core").$strip>;
                cardText: import("zod").ZodString;
                sourceText: import("zod").ZodNullable<import("zod").ZodString>;
                messages: import("zod").ZodArray<import("zod").ZodObject<{
                    telegramRef: import("zod").ZodNullable<import("zod").ZodString>;
                    eventRef: import("zod").ZodNullable<import("zod").ZodString>;
                    ordinal: import("zod").ZodNumber;
                    kind: import("zod").ZodEnum<{
                        note: "note";
                        revision: "revision";
                        delivery: "delivery";
                        repost: "repost";
                        confirmation: "confirmation";
                    }>;
                    part: import("zod").ZodNullable<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    complete: import("zod").ZodNullable<import("zod").ZodBoolean>;
                    at: import("zod").ZodNullable<import("zod").ZodString>;
                    author: import("zod").ZodNullable<import("zod").ZodString>;
                    excerpt: import("zod").ZodNullable<import("zod").ZodString>;
                    doneAt: import("zod").ZodNullable<import("zod").ZodString>;
                    retractedAt: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                payments: import("zod").ZodArray<import("zod").ZodObject<{
                    transactionRef: import("zod").ZodString;
                    kind: import("zod").ZodString;
                    grossMills: import("zod").ZodNumber;
                    netMills: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    note: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                paymentSuggestions: import("zod").ZodArray<import("zod").ZodObject<{
                    transactionRef: import("zod").ZodString;
                    kind: import("zod").ZodString;
                    grossMills: import("zod").ZodNumber;
                    netMills: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    note: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                deliverySuggestions: import("zod").ZodArray<import("zod").ZodObject<{
                    messageRef: import("zod").ZodString;
                    at: import("zod").ZodString;
                    mediaCount: import("zod").ZodNumber;
                    priceMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                }, import("zod/v4/core").$strip>>;
                history: import("zod").ZodArray<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    event: import("zod").ZodString;
                    actor: import("zod").ZodNullable<import("zod").ZodString>;
                    onBehalfOf: import("zod").ZodNullable<import("zod").ZodString>;
                    door: import("zod").ZodString;
                    changes: import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodUnknown>;
                }, import("zod/v4/core").$strip>>;
                actions: import("zod").ZodArray<import("zod").ZodEnum<{
                    refused: "refused";
                    fan: "fan";
                    card: "card";
                    cancel: "cancel";
                    revision: "revision";
                    hold: "hold";
                    checked: "checked";
                    at_model: "at_model";
                    partly: "partly";
                    shot: "shot";
                    given: "given";
                    edit: "edit";
                    deadline: "deadline";
                    payment: "payment";
                    unpay: "unpay";
                    ungive: "ungive";
                    retract: "retract";
                    close: "close";
                    unhold: "unhold";
                    issue_clear: "issue_clear";
                    paid_word: "paid_word";
                    fan_asked_clear: "fan_asked_clear";
                    accepted_by: "accepted_by";
                }>>;
                serverNow: import("zod").ZodString;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly customFindingAct: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Resolve a custom with no order: record it as an order, link it to one, or dismiss it with a reason";
        readonly description: string;
        readonly params: import("zod").ZodObject<{
            findingId: import("zod").ZodString;
        }, import("zod/v4/core").$strip>;
        readonly body: import("zod").ZodDiscriminatedUnion<[import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"record">;
            card: import("zod").ZodObject<{
                date: import("zod").ZodOptional<import("zod").ZodString>;
                name: import("zod").ZodOptional<import("zod").ZodString>;
                price: import("zod").ZodOptional<import("zod").ZodString>;
                duration: import("zod").ZodOptional<import("zod").ZodString>;
                task: import("zod").ZodOptional<import("zod").ZodString>;
                photos: import("zod").ZodOptional<import("zod").ZodString>;
                clothes: import("zod").ZodOptional<import("zod").ZodString>;
                face: import("zod").ZodOptional<import("zod").ZodString>;
                notes: import("zod").ZodOptional<import("zod").ZodString>;
                urgency: import("zod").ZodOptional<import("zod").ZodString>;
                deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                    unknown: "unknown";
                    yes: "yes";
                    no: "no";
                }>>;
                wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
            }, import("zod/v4/core").$strict>;
            pageLabel: import("zod").ZodOptional<import("zod").ZodString>;
            fan: import("zod").ZodOptional<import("zod").ZodString>;
            priceMills: import("zod").ZodOptional<import("zod").ZodNumber>;
            telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
            acceptedBy: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"link">;
            code: import("zod").ZodString;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"dismiss">;
            reason: import("zod").ZodEnum<{
                duplicate: "duplicate";
                delivered: "delivered";
                not_custom: "not_custom";
                sexting: "sexting";
                unused: "unused";
                test: "test";
                not_asked: "not_asked";
                not_agreed: "not_agreed";
            }>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"reopen">;
        }, import("zod/v4/core").$strict>], "action">;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                finding: import("zod").ZodObject<{
                    review: import("zod").ZodOptional<import("zod").ZodObject<{
                        verdict: import("zod").ZodEnum<{
                            order: "order";
                            waiting: "waiting";
                            reply: "reply";
                            delivery: "delivery";
                            lead: "lead";
                            unclear: "unclear";
                        }>;
                        at: import("zod").ZodString;
                        proofAt: import("zod").ZodNullable<import("zod").ZodString>;
                        proof: import("zod").ZodNullable<import("zod").ZodString>;
                        code: import("zod").ZodNullable<import("zod").ZodString>;
                        file: import("zod").ZodOptional<import("zod").ZodObject<{
                            at: import("zod").ZodString;
                            caption: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                    }, import("zod/v4/core").$strip>>;
                    id: import("zod").ZodNumber;
                    source: import("zod").ZodEnum<{
                        sale: "sale";
                        fan_chat: "fan_chat";
                        work_chat: "work_chat";
                        model_group: "model_group";
                        shift_report: "shift_report";
                    }>;
                    ref: import("zod").ZodString;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    amountMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    quote: import("zod").ZodNullable<import("zod").ZodString>;
                    happenedAt: import("zod").ZodString;
                    status: import("zod").ZodEnum<{
                        linked: "linked";
                        open: "open";
                        recorded: "recorded";
                        dismissed: "dismissed";
                    }>;
                    orderCode: import("zod").ZodNullable<import("zod").ZodString>;
                    dismissReason: import("zod").ZodNullable<import("zod").ZodEnum<{
                        duplicate: "duplicate";
                        delivered: "delivered";
                        not_custom: "not_custom";
                        sexting: "sexting";
                        unused: "unused";
                        test: "test";
                        not_asked: "not_asked";
                        not_agreed: "not_agreed";
                    }>>;
                    resolvedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    resolvedByAgent: import("zod").ZodNullable<import("zod").ZodString>;
                    createdAt: import("zod").ZodString;
                }, import("zod/v4/core").$strip>;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly customOrderTakers: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "«Принял»: who may be named a custom order's taker on a page — its chatters — and whom a record names by default";
        readonly description: string;
        readonly querystring: import("zod").ZodObject<{
            pageLabel: import("zod").ZodString;
            transactionRef: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                takers: import("zod").ZodArray<import("zod").ZodObject<{
                    login: import("zod").ZodString;
                    name: import("zod").ZodString;
                }, import("zod/v4/core").$strip>>;
                suggested: import("zod").ZodNullable<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly customOrderCreate: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "«Записать кастом» on the board: from a sale that looks like a custom, or on a page for a fan";
        readonly description: "A session, or the extension's device token: the board's own form in the extension's frame (package R5).";
        readonly body: import("zod").ZodObject<{
            transactionRef: import("zod").ZodOptional<import("zod").ZodString>;
            pageLabel: import("zod").ZodOptional<import("zod").ZodString>;
            fan: import("zod").ZodOptional<import("zod").ZodString>;
            card: import("zod").ZodObject<{
                date: import("zod").ZodOptional<import("zod").ZodString>;
                name: import("zod").ZodOptional<import("zod").ZodString>;
                price: import("zod").ZodOptional<import("zod").ZodString>;
                duration: import("zod").ZodOptional<import("zod").ZodString>;
                task: import("zod").ZodOptional<import("zod").ZodString>;
                photos: import("zod").ZodOptional<import("zod").ZodString>;
                clothes: import("zod").ZodOptional<import("zod").ZodString>;
                face: import("zod").ZodOptional<import("zod").ZodString>;
                notes: import("zod").ZodOptional<import("zod").ZodString>;
                urgency: import("zod").ZodOptional<import("zod").ZodString>;
                deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                    unknown: "unknown";
                    yes: "yes";
                    no: "no";
                }>>;
                wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
            }, import("zod/v4/core").$strict>;
            priceMills: import("zod").ZodOptional<import("zod").ZodNumber>;
            telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
            acceptedBy: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                order: import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    code: import("zod").ZodString;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    platform: import("zod").ZodNullable<import("zod").ZodString>;
                    model: import("zod").ZodNullable<import("zod").ZodString>;
                    modelSlug: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    buyer: import("zod").ZodNullable<import("zod").ZodString>;
                    fanErased: import("zod").ZodBoolean;
                    card: import("zod").ZodObject<{
                        date: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        price: import("zod").ZodOptional<import("zod").ZodString>;
                        duration: import("zod").ZodOptional<import("zod").ZodString>;
                        task: import("zod").ZodOptional<import("zod").ZodString>;
                        photos: import("zod").ZodOptional<import("zod").ZodString>;
                        clothes: import("zod").ZodOptional<import("zod").ZodString>;
                        face: import("zod").ZodOptional<import("zod").ZodString>;
                        notes: import("zod").ZodOptional<import("zod").ZodString>;
                        urgency: import("zod").ZodOptional<import("zod").ZodString>;
                        deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                        attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                        nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                        wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strict>;
                    what: import("zod").ZodString;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    stateWord: import("zod").ZodString;
                    leader: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodNullable<import("zod").ZodString>;
                        phase: import("zod").ZodEnum<{
                            check: "check";
                            give: "give";
                            shoot: "shoot";
                        }>;
                        product: import("zod").ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, import("zod/v4/core").$strip>>;
                    stateAt: import("zod").ZodString;
                    stateNote: import("zod").ZodNullable<import("zod").ZodString>;
                    stateRef: import("zod").ZodNullable<import("zod").ZodString>;
                    paidGrossMills: import("zod").ZodNumber;
                    paidNetMills: import("zod").ZodNumber;
                    payments: import("zod").ZodNumber;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenMessageRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedByUserId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    acceptedByName: import("zod").ZodNullable<import("zod").ZodString>;
                    telegramRefs: import("zod").ZodArray<import("zod").ZodString>;
                    contentopsRef: import("zod").ZodNullable<import("zod").ZodString>;
                    origin: import("zod").ZodEnum<{
                        agent: "agent";
                        extension: "extension";
                        workboard: "workboard";
                        import: "import";
                    }>;
                    overdueDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    dueLeftDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    deadlineDefault: import("zod").ZodBoolean;
                    facts: import("zod").ZodObject<{
                        paid: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        atModel: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        shot: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        given: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                    }, import("zod/v4/core").$strip>;
                    priceMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    paidWord: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: import("zod").ZodNullable<import("zod").ZodString>;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    holdReason: import("zod").ZodNullable<import("zod").ZodString>;
                    issue: import("zod").ZodNullable<import("zod").ZodObject<{
                        text: import("zod").ZodString;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    fanAskedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    sentAt: import("zod").ZodNullable<import("zod").ZodString>;
                    move: import("zod").ZodNullable<import("zod").ZodObject<{
                        who: import("zod").ZodNullable<import("zod").ZodString>;
                        whoKind: import("zod").ZodEnum<{
                            owner: "owner";
                            none: "none";
                            shift: "shift";
                            person: "person";
                            fan: "fan";
                            model: "model";
                        }>;
                        userId: import("zod").ZodNullable<import("zod").ZodNumber>;
                        giver: import("zod").ZodNullable<import("zod").ZodEnum<{
                            taker: "taker";
                            lead: "lead";
                        }>>;
                        onShift: import("zod").ZodNullable<import("zod").ZodObject<{
                            userId: import("zod").ZodNumber;
                            name: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                        what: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    burning: import("zod").ZodBoolean;
                    reason: import("zod").ZodNullable<import("zod").ZodString>;
                    timer: import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodLiteral<"forwarding">;
                        level: import("zod").ZodEnum<{
                            amber: "amber";
                            red: "red";
                        }>;
                        since: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    partsDone: import("zod").ZodArray<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: import("zod").ZodNumber;
                    version: import("zod").ZodNumber;
                    createdAt: import("zod").ZodString;
                    updatedAt: import("zod").ZodString;
                }, import("zod/v4/core").$strip>;
                cardText: import("zod").ZodString;
                sourceText: import("zod").ZodNullable<import("zod").ZodString>;
                messages: import("zod").ZodArray<import("zod").ZodObject<{
                    telegramRef: import("zod").ZodNullable<import("zod").ZodString>;
                    eventRef: import("zod").ZodNullable<import("zod").ZodString>;
                    ordinal: import("zod").ZodNumber;
                    kind: import("zod").ZodEnum<{
                        note: "note";
                        revision: "revision";
                        delivery: "delivery";
                        repost: "repost";
                        confirmation: "confirmation";
                    }>;
                    part: import("zod").ZodNullable<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    complete: import("zod").ZodNullable<import("zod").ZodBoolean>;
                    at: import("zod").ZodNullable<import("zod").ZodString>;
                    author: import("zod").ZodNullable<import("zod").ZodString>;
                    excerpt: import("zod").ZodNullable<import("zod").ZodString>;
                    doneAt: import("zod").ZodNullable<import("zod").ZodString>;
                    retractedAt: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                payments: import("zod").ZodArray<import("zod").ZodObject<{
                    transactionRef: import("zod").ZodString;
                    kind: import("zod").ZodString;
                    grossMills: import("zod").ZodNumber;
                    netMills: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    note: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                paymentSuggestions: import("zod").ZodArray<import("zod").ZodObject<{
                    transactionRef: import("zod").ZodString;
                    kind: import("zod").ZodString;
                    grossMills: import("zod").ZodNumber;
                    netMills: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    note: import("zod").ZodNullable<import("zod").ZodString>;
                }, import("zod/v4/core").$strip>>;
                deliverySuggestions: import("zod").ZodArray<import("zod").ZodObject<{
                    messageRef: import("zod").ZodString;
                    at: import("zod").ZodString;
                    mediaCount: import("zod").ZodNumber;
                    priceMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                }, import("zod/v4/core").$strip>>;
                history: import("zod").ZodArray<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    event: import("zod").ZodString;
                    actor: import("zod").ZodNullable<import("zod").ZodString>;
                    onBehalfOf: import("zod").ZodNullable<import("zod").ZodString>;
                    door: import("zod").ZodString;
                    changes: import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodUnknown>;
                }, import("zod/v4/core").$strip>>;
                actions: import("zod").ZodArray<import("zod").ZodEnum<{
                    refused: "refused";
                    fan: "fan";
                    card: "card";
                    cancel: "cancel";
                    revision: "revision";
                    hold: "hold";
                    checked: "checked";
                    at_model: "at_model";
                    partly: "partly";
                    shot: "shot";
                    given: "given";
                    edit: "edit";
                    deadline: "deadline";
                    payment: "payment";
                    unpay: "unpay";
                    ungive: "ungive";
                    retract: "retract";
                    close: "close";
                    unhold: "unhold";
                    issue_clear: "issue_clear";
                    paid_word: "paid_word";
                    fan_asked_clear: "fan_asked_clear";
                    accepted_by: "accepted_by";
                }>>;
                serverNow: import("zod").ZodString;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly customSaleDismiss: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "«Не кастом»: a sale the custom check pointed at is not a custom; its matter closes";
        readonly params: import("zod").ZodObject<{
            transactionRef: import("zod").ZodString;
        }, import("zod/v4/core").$strip>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                dismissed: import("zod").ZodBoolean;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly agentCustomStatuses: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Live custom statuses or one by code on granted pages (read:work_status, plus read:money for payment and urgency)";
        readonly querystring: import("zod").ZodObject<{
            code: import("zod").ZodOptional<import("zod").ZodString>;
            pageLabel: import("zod").ZodOptional<import("zod").ZodString>;
            limit: import("zod").ZodDefault<import("zod").ZodCoercedNumber<unknown>>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 429: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 503: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                serverNow: import("zod").ZodString;
                truncated: import("zod").ZodBoolean;
                orders: import("zod").ZodArray<import("zod").ZodObject<{
                    code: import("zod").ZodString;
                    pageLabel: import("zod").ZodString;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    deadlineDefault: import("zod").ZodBoolean;
                    atModel: import("zod").ZodOptional<import("zod").ZodEnum<{
                        unknown: "unknown";
                        conflict: "conflict";
                        part: "part";
                        yes: "yes";
                        no: "no";
                        wait: "wait";
                    }>>;
                    shot: import("zod").ZodEnum<{
                        unknown: "unknown";
                        conflict: "conflict";
                        part: "part";
                        yes: "yes";
                        no: "no";
                        wait: "wait";
                    }>;
                    given: import("zod").ZodEnum<{
                        unknown: "unknown";
                        conflict: "conflict";
                        part: "part";
                        yes: "yes";
                        no: "no";
                        wait: "wait";
                    }>;
                    paid: import("zod").ZodOptional<import("zod").ZodEnum<{
                        unknown: "unknown";
                        conflict: "conflict";
                        part: "part";
                        yes: "yes";
                        no: "no";
                        wait: "wait";
                    }>>;
                    burning: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    sentAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    hasGivingMessage: import("zod").ZodBoolean;
                }, import("zod/v4/core").$strict>>;
            }, import("zod/v4/core").$strict>;
        };
    };
    readonly agentCustomOrders: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: string;
        readonly description: "`state=live`: the open orders and the given ones not closed yet.";
        readonly querystring: import("zod").ZodObject<{
            state: import("zod").ZodDefault<import("zod").ZodEnum<{
                all: "all";
                open: "open";
                live: "live";
            }>>;
            code: import("zod").ZodOptional<import("zod").ZodString>;
            telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
            limit: import("zod").ZodDefault<import("zod").ZodCoercedNumber<unknown>>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 429: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 503: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                orders: import("zod").ZodArray<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    platform: import("zod").ZodNullable<import("zod").ZodString>;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    modelSlug: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    model: import("zod").ZodNullable<import("zod").ZodString>;
                    version: import("zod").ZodNumber;
                    createdAt: import("zod").ZodString;
                    code: import("zod").ZodString;
                    updatedAt: import("zod").ZodString;
                    origin: import("zod").ZodEnum<{
                        agent: "agent";
                        extension: "extension";
                        workboard: "workboard";
                        import: "import";
                    }>;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    overdueDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    leader: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodNullable<import("zod").ZodString>;
                        phase: import("zod").ZodEnum<{
                            check: "check";
                            give: "give";
                            shoot: "shoot";
                        }>;
                        product: import("zod").ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, import("zod/v4/core").$strip>>;
                    card: import("zod").ZodObject<{
                        date: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        price: import("zod").ZodOptional<import("zod").ZodString>;
                        duration: import("zod").ZodOptional<import("zod").ZodString>;
                        task: import("zod").ZodOptional<import("zod").ZodString>;
                        photos: import("zod").ZodOptional<import("zod").ZodString>;
                        clothes: import("zod").ZodOptional<import("zod").ZodString>;
                        face: import("zod").ZodOptional<import("zod").ZodString>;
                        notes: import("zod").ZodOptional<import("zod").ZodString>;
                        urgency: import("zod").ZodOptional<import("zod").ZodString>;
                        deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                        attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                        nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                        wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strict>;
                    payments: import("zod").ZodNumber;
                    what: import("zod").ZodString;
                    stateAt: import("zod").ZodString;
                    buyer: import("zod").ZodNullable<import("zod").ZodString>;
                    fanErased: import("zod").ZodBoolean;
                    stateWord: import("zod").ZodString;
                    stateNote: import("zod").ZodNullable<import("zod").ZodString>;
                    stateRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenMessageRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedByUserId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    acceptedByName: import("zod").ZodNullable<import("zod").ZodString>;
                    telegramRefs: import("zod").ZodArray<import("zod").ZodString>;
                    contentopsRef: import("zod").ZodNullable<import("zod").ZodString>;
                    partsDone: import("zod").ZodArray<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: import("zod").ZodNumber;
                    priceMills: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodNumber>>;
                    facts: import("zod").ZodOptional<import("zod").ZodObject<{
                        paid: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        atModel: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        shot: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        given: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                    }, import("zod/v4/core").$strip>>;
                    sentAt: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
                    dueLeftDays: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodNumber>>;
                    deadlineDefault: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    paidWord: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: import("zod").ZodNullable<import("zod").ZodString>;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                    holdReason: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
                    issue: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodObject<{
                        text: import("zod").ZodString;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                    fanAskedAt: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
                    move: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodObject<{
                        who: import("zod").ZodNullable<import("zod").ZodString>;
                        whoKind: import("zod").ZodEnum<{
                            owner: "owner";
                            none: "none";
                            shift: "shift";
                            person: "person";
                            fan: "fan";
                            model: "model";
                        }>;
                        userId: import("zod").ZodNullable<import("zod").ZodNumber>;
                        giver: import("zod").ZodNullable<import("zod").ZodEnum<{
                            taker: "taker";
                            lead: "lead";
                        }>>;
                        onShift: import("zod").ZodNullable<import("zod").ZodObject<{
                            userId: import("zod").ZodNumber;
                            name: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                        what: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                    burning: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    cardText: import("zod").ZodString;
                    sourceText: import("zod").ZodNullable<import("zod").ZodString>;
                    messages: import("zod").ZodArray<import("zod").ZodObject<{
                        telegramRef: import("zod").ZodNullable<import("zod").ZodString>;
                        eventRef: import("zod").ZodNullable<import("zod").ZodString>;
                        ordinal: import("zod").ZodNumber;
                        kind: import("zod").ZodEnum<{
                            note: "note";
                            revision: "revision";
                            delivery: "delivery";
                            repost: "repost";
                            confirmation: "confirmation";
                        }>;
                        part: import("zod").ZodNullable<import("zod").ZodEnum<{
                            video: "video";
                            photos: "photos";
                        }>>;
                        complete: import("zod").ZodNullable<import("zod").ZodBoolean>;
                        at: import("zod").ZodNullable<import("zod").ZodString>;
                        author: import("zod").ZodNullable<import("zod").ZodString>;
                        excerpt: import("zod").ZodNullable<import("zod").ZodString>;
                        doneAt: import("zod").ZodNullable<import("zod").ZodString>;
                        retractedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    unlinkedSales: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodObject<{
                        saleRef: import("zod").ZodString;
                        pageLabel: import("zod").ZodString;
                        kind: import("zod").ZodString;
                        grossMills: import("zod").ZodNumber;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                }, import("zod/v4/core").$strip>>;
                serverNow: import("zod").ZodString;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly agentCustomOrderCreate: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: string;
        readonly description: string;
        readonly body: import("zod").ZodObject<{
            sourceText: import("zod").ZodOptional<import("zod").ZodString>;
            another: import("zod").ZodOptional<import("zod").ZodBoolean>;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
            authorTelegramId: import("zod").ZodOptional<import("zod").ZodString>;
            cardKind: import("zod").ZodOptional<import("zod").ZodEnum<{
                model: "model";
                work: "work";
            }>>;
            pageLabel: import("zod").ZodOptional<import("zod").ZodString>;
            fan: import("zod").ZodOptional<import("zod").ZodString>;
            acceptedBy: import("zod").ZodOptional<import("zod").ZodString>;
            card: import("zod").ZodObject<{
                date: import("zod").ZodOptional<import("zod").ZodString>;
                name: import("zod").ZodOptional<import("zod").ZodString>;
                price: import("zod").ZodOptional<import("zod").ZodString>;
                duration: import("zod").ZodOptional<import("zod").ZodString>;
                task: import("zod").ZodOptional<import("zod").ZodString>;
                photos: import("zod").ZodOptional<import("zod").ZodString>;
                clothes: import("zod").ZodOptional<import("zod").ZodString>;
                face: import("zod").ZodOptional<import("zod").ZodString>;
                notes: import("zod").ZodOptional<import("zod").ZodString>;
                urgency: import("zod").ZodOptional<import("zod").ZodString>;
                deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                    unknown: "unknown";
                    yes: "yes";
                    no: "no";
                }>>;
                wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
            }, import("zod/v4/core").$strict>;
            deadlineOn: import("zod").ZodOptional<import("zod").ZodString>;
            priceMills: import("zod").ZodOptional<import("zod").ZodNumber>;
            holdReason: import("zod").ZodOptional<import("zod").ZodString>;
            sales: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodUnion<readonly [import("zod").ZodObject<{
                saleRef: import("zod").ZodString;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                pageLabel: import("zod").ZodString;
                transactionRef: import("zod").ZodString;
            }, import("zod/v4/core").$strict>]>>>;
            telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
            postedAt: import("zod").ZodOptional<import("zod").ZodISODateTime>;
            author: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 429: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 503: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                order: import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    platform: import("zod").ZodNullable<import("zod").ZodString>;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    modelSlug: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    model: import("zod").ZodNullable<import("zod").ZodString>;
                    version: import("zod").ZodNumber;
                    createdAt: import("zod").ZodString;
                    code: import("zod").ZodString;
                    updatedAt: import("zod").ZodString;
                    origin: import("zod").ZodEnum<{
                        agent: "agent";
                        extension: "extension";
                        workboard: "workboard";
                        import: "import";
                    }>;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    overdueDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    leader: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodNullable<import("zod").ZodString>;
                        phase: import("zod").ZodEnum<{
                            check: "check";
                            give: "give";
                            shoot: "shoot";
                        }>;
                        product: import("zod").ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, import("zod/v4/core").$strip>>;
                    card: import("zod").ZodObject<{
                        date: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        price: import("zod").ZodOptional<import("zod").ZodString>;
                        duration: import("zod").ZodOptional<import("zod").ZodString>;
                        task: import("zod").ZodOptional<import("zod").ZodString>;
                        photos: import("zod").ZodOptional<import("zod").ZodString>;
                        clothes: import("zod").ZodOptional<import("zod").ZodString>;
                        face: import("zod").ZodOptional<import("zod").ZodString>;
                        notes: import("zod").ZodOptional<import("zod").ZodString>;
                        urgency: import("zod").ZodOptional<import("zod").ZodString>;
                        deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                        attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                        nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                        wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strict>;
                    payments: import("zod").ZodNumber;
                    what: import("zod").ZodString;
                    stateAt: import("zod").ZodString;
                    buyer: import("zod").ZodNullable<import("zod").ZodString>;
                    fanErased: import("zod").ZodBoolean;
                    stateWord: import("zod").ZodString;
                    stateNote: import("zod").ZodNullable<import("zod").ZodString>;
                    stateRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenMessageRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedByUserId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    acceptedByName: import("zod").ZodNullable<import("zod").ZodString>;
                    telegramRefs: import("zod").ZodArray<import("zod").ZodString>;
                    contentopsRef: import("zod").ZodNullable<import("zod").ZodString>;
                    partsDone: import("zod").ZodArray<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: import("zod").ZodNumber;
                    priceMills: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodNumber>>;
                    facts: import("zod").ZodOptional<import("zod").ZodObject<{
                        paid: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        atModel: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        shot: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        given: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                    }, import("zod/v4/core").$strip>>;
                    sentAt: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
                    dueLeftDays: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodNumber>>;
                    deadlineDefault: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    paidWord: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: import("zod").ZodNullable<import("zod").ZodString>;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                    holdReason: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
                    issue: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodObject<{
                        text: import("zod").ZodString;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                    fanAskedAt: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
                    move: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodObject<{
                        who: import("zod").ZodNullable<import("zod").ZodString>;
                        whoKind: import("zod").ZodEnum<{
                            owner: "owner";
                            none: "none";
                            shift: "shift";
                            person: "person";
                            fan: "fan";
                            model: "model";
                        }>;
                        userId: import("zod").ZodNullable<import("zod").ZodNumber>;
                        giver: import("zod").ZodNullable<import("zod").ZodEnum<{
                            taker: "taker";
                            lead: "lead";
                        }>>;
                        onShift: import("zod").ZodNullable<import("zod").ZodObject<{
                            userId: import("zod").ZodNumber;
                            name: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                        what: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                    burning: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    cardText: import("zod").ZodString;
                    sourceText: import("zod").ZodNullable<import("zod").ZodString>;
                    messages: import("zod").ZodArray<import("zod").ZodObject<{
                        telegramRef: import("zod").ZodNullable<import("zod").ZodString>;
                        eventRef: import("zod").ZodNullable<import("zod").ZodString>;
                        ordinal: import("zod").ZodNumber;
                        kind: import("zod").ZodEnum<{
                            note: "note";
                            revision: "revision";
                            delivery: "delivery";
                            repost: "repost";
                            confirmation: "confirmation";
                        }>;
                        part: import("zod").ZodNullable<import("zod").ZodEnum<{
                            video: "video";
                            photos: "photos";
                        }>>;
                        complete: import("zod").ZodNullable<import("zod").ZodBoolean>;
                        at: import("zod").ZodNullable<import("zod").ZodString>;
                        author: import("zod").ZodNullable<import("zod").ZodString>;
                        excerpt: import("zod").ZodNullable<import("zod").ZodString>;
                        doneAt: import("zod").ZodNullable<import("zod").ZodString>;
                        retractedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    unlinkedSales: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodObject<{
                        saleRef: import("zod").ZodString;
                        pageLabel: import("zod").ZodString;
                        kind: import("zod").ZodString;
                        grossMills: import("zod").ZodNumber;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                }, import("zod/v4/core").$strip>;
                outcome: import("zod").ZodEnum<{
                    unchanged: "unchanged";
                    changed: "changed";
                    created: "created";
                }>;
                event: import("zod").ZodNullable<import("zod").ZodObject<{
                    ref: import("zod").ZodString;
                    result: import("zod").ZodEnum<{
                        stored: "stored";
                        already: "already";
                    }>;
                }, import("zod/v4/core").$strip>>;
                sales: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodObject<{
                    sale: import("zod").ZodUnion<readonly [import("zod").ZodObject<{
                        saleRef: import("zod").ZodString;
                    }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                        pageLabel: import("zod").ZodString;
                        transactionRef: import("zod").ZodString;
                    }, import("zod/v4/core").$strict>]>;
                    saleRef: import("zod").ZodNullable<import("zod").ZodString>;
                    result: import("zod").ZodEnum<{
                        refused: "refused";
                        linked: "linked";
                        already: "already";
                    }>;
                    reason: import("zod").ZodNullable<import("zod").ZodEnum<{
                        rejected: "rejected";
                        taken: "taken";
                        not_found: "not_found";
                        capability_missing: "capability_missing";
                        order_no_page: "order_no_page";
                        order_no_fan: "order_no_fan";
                        other_model: "other_model";
                        other_fan: "other_fan";
                        wrong_kind: "wrong_kind";
                        reversed: "reversed";
                        not_allowed: "not_allowed";
                    }>>;
                }, import("zod/v4/core").$strip>>>;
                taker: import("zod").ZodOptional<import("zod").ZodObject<{
                    result: import("zod").ZodEnum<{
                        set: "set";
                        unchanged: "unchanged";
                    }>;
                    source: import("zod").ZodNullable<import("zod").ZodEnum<{
                        agent: "agent";
                        manual: "manual";
                        card: "card";
                        sale: "sale";
                        backfill: "backfill";
                    }>>;
                    reason: import("zod").ZodNullable<import("zod").ZodEnum<{
                        taker_set: "taker_set";
                        person_set: "person_set";
                        taker_unknown: "taker_unknown";
                    }>>;
                }, import("zod/v4/core").$strip>>;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly agentCustomOrderUpdate: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: string;
        readonly description: string;
        readonly params: import("zod").ZodObject<{
            code: import("zod").ZodString;
        }, import("zod/v4/core").$strip>;
        readonly body: import("zod").ZodDiscriminatedUnion<[import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"edit">;
            card: import("zod").ZodType<import("./custom-orders").CustomOrderCardPatch, unknown, import("zod/v4/core").$ZodTypeInternals<import("./custom-orders").CustomOrderCardPatch, unknown>>;
            deadlineOn: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
            sourceText: import("zod").ZodOptional<import("zod").ZodString>;
            ifVersion: import("zod").ZodOptional<import("zod").ZodNumber>;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
            priceMills: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodNumber>>;
            holdReason: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"payment">;
            sale: import("zod").ZodUnion<readonly [import("zod").ZodObject<{
                saleRef: import("zod").ZodString;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                pageLabel: import("zod").ZodString;
                transactionRef: import("zod").ZodString;
            }, import("zod/v4/core").$strict>]>;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"given">;
            messageRef: import("zod").ZodString;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"fan">;
            pageLabel: import("zod").ZodString;
            fanRef: import("zod").ZodString;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"fan_asked">;
            messageRef: import("zod").ZodString;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"deadline">;
            deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
            reason: import("zod").ZodString;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"issue">;
            text: import("zod").ZodString;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"issue_clear">;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
            authorTelegramId: import("zod").ZodOptional<import("zod").ZodString>;
            cardKind: import("zod").ZodOptional<import("zod").ZodEnum<{
                model: "model";
                work: "work";
            }>>;
            action: import("zod").ZodLiteral<"at_model">;
            telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"delivery">;
            eventRef: import("zod").ZodOptional<import("zod").ZodString>;
            message: import("zod").ZodObject<{
                telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
                at: import("zod").ZodOptional<import("zod").ZodISODateTime>;
                author: import("zod").ZodOptional<import("zod").ZodString>;
                excerpt: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>;
            part: import("zod").ZodOptional<import("zod").ZodEnum<{
                video: "video";
                photos: "photos";
            }>>;
            complete: import("zod").ZodDefault<import("zod").ZodBoolean>;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"partly">;
            ref: import("zod").ZodString;
            note: import("zod").ZodOptional<import("zod").ZodString>;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"shot">;
            ref: import("zod").ZodString;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"revision">;
            eventRef: import("zod").ZodOptional<import("zod").ZodString>;
            message: import("zod").ZodObject<{
                telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
                at: import("zod").ZodOptional<import("zod").ZodISODateTime>;
                author: import("zod").ZodOptional<import("zod").ZodString>;
                excerpt: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>;
            ordinal: import("zod").ZodDefault<import("zod").ZodNumber>;
            text: import("zod").ZodString;
            part: import("zod").ZodOptional<import("zod").ZodEnum<{
                video: "video";
                photos: "photos";
            }>>;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"revision_done">;
            telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
            eventRef: import("zod").ZodOptional<import("zod").ZodString>;
            ordinal: import("zod").ZodDefault<import("zod").ZodNumber>;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"retract">;
            eventRef: import("zod").ZodString;
            retracts: import("zod").ZodString;
            reason: import("zod").ZodString;
            message: import("zod").ZodOptional<import("zod").ZodObject<{
                telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
                at: import("zod").ZodOptional<import("zod").ZodISODateTime>;
                author: import("zod").ZodOptional<import("zod").ZodString>;
                excerpt: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>>;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"refused">;
            ref: import("zod").ZodString;
            reason: import("zod").ZodString;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"cancel">;
            reason: import("zod").ZodString;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"message">;
            kind: import("zod").ZodEnum<{
                note: "note";
                repost: "repost";
                confirmation: "confirmation";
            }>;
            eventRef: import("zod").ZodOptional<import("zod").ZodString>;
            message: import("zod").ZodObject<{
                telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
                at: import("zod").ZodOptional<import("zod").ZodISODateTime>;
                author: import("zod").ZodOptional<import("zod").ZodString>;
                excerpt: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
            authorTelegramId: import("zod").ZodOptional<import("zod").ZodString>;
            cardKind: import("zod").ZodOptional<import("zod").ZodEnum<{
                model: "model";
                work: "work";
            }>>;
            action: import("zod").ZodLiteral<"card">;
            telegramRef: import("zod").ZodString;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"accepted_by">;
            acceptedBy: import("zod").ZodString;
            onBehalfOf: import("zod").ZodOptional<import("zod").ZodString>;
        }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
            action: import("zod").ZodLiteral<"board">;
            step: import("zod").ZodDiscriminatedUnion<[import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"edit">;
                card: import("zod").ZodOptional<import("zod").ZodObject<{
                    date: import("zod").ZodOptional<import("zod").ZodString>;
                    name: import("zod").ZodOptional<import("zod").ZodString>;
                    price: import("zod").ZodOptional<import("zod").ZodString>;
                    duration: import("zod").ZodOptional<import("zod").ZodString>;
                    task: import("zod").ZodOptional<import("zod").ZodString>;
                    photos: import("zod").ZodOptional<import("zod").ZodString>;
                    clothes: import("zod").ZodOptional<import("zod").ZodString>;
                    face: import("zod").ZodOptional<import("zod").ZodString>;
                    notes: import("zod").ZodOptional<import("zod").ZodString>;
                    urgency: import("zod").ZodOptional<import("zod").ZodString>;
                    deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                    attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                    nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                        unknown: "unknown";
                        yes: "yes";
                        no: "no";
                    }>>;
                    wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                }, import("zod/v4/core").$strict>>;
                priceMills: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodNumber>>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"deadline">;
                deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                undoOf: import("zod").ZodOptional<import("zod").ZodNumber>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"fan">;
                pageLabel: import("zod").ZodString;
                fan: import("zod").ZodString;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"card">;
                telegramRef: import("zod").ZodString;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"payment">;
                transactionRef: import("zod").ZodString;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"unpay">;
                transactionRef: import("zod").ZodString;
                undoOf: import("zod").ZodOptional<import("zod").ZodNumber>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"checked">;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"at_model">;
                telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
                deadlineOn: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"partly">;
                note: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"shot">;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"revision">;
                note: import("zod").ZodOptional<import("zod").ZodString>;
                part: import("zod").ZodOptional<import("zod").ZodEnum<{
                    video: "video";
                    photos: "photos";
                }>>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"refused">;
                reason: import("zod").ZodString;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"given">;
                messageRef: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"ungive">;
                undoOf: import("zod").ZodOptional<import("zod").ZodNumber>;
                messageRef: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"retract">;
                retracts: import("zod").ZodString;
                reason: import("zod").ZodString;
                undoOf: import("zod").ZodOptional<import("zod").ZodNumber>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"close">;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"cancel">;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"hold">;
                reason: import("zod").ZodString;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"unhold">;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"issue_clear">;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"paid_word">;
                word: import("zod").ZodNullable<import("zod").ZodObject<{
                    kind: import("zod").ZodEnum<{
                        gift: "gift";
                        off_platform: "off_platform";
                    }>;
                    note: import("zod").ZodOptional<import("zod").ZodString>;
                }, import("zod/v4/core").$strict>>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"fan_asked_clear">;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"accepted_by">;
                acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>], "action">;
            onBehalfOf: import("zod").ZodString;
            requestRef: import("zod").ZodString;
        }, import("zod/v4/core").$strict>], "action">;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 429: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 503: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                order: import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    platform: import("zod").ZodNullable<import("zod").ZodString>;
                    state: import("zod").ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        closed: "closed";
                        recorded: "recorded";
                        revision: "revision";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        given: "given";
                    }>;
                    modelSlug: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    model: import("zod").ZodNullable<import("zod").ZodString>;
                    version: import("zod").ZodNumber;
                    createdAt: import("zod").ZodString;
                    code: import("zod").ZodString;
                    updatedAt: import("zod").ZodString;
                    origin: import("zod").ZodEnum<{
                        agent: "agent";
                        extension: "extension";
                        workboard: "workboard";
                        import: "import";
                    }>;
                    deadlineOn: import("zod").ZodNullable<import("zod").ZodString>;
                    overdueDays: import("zod").ZodNullable<import("zod").ZodNumber>;
                    leader: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodNullable<import("zod").ZodString>;
                        phase: import("zod").ZodEnum<{
                            check: "check";
                            give: "give";
                            shoot: "shoot";
                        }>;
                        product: import("zod").ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, import("zod/v4/core").$strip>>;
                    card: import("zod").ZodObject<{
                        date: import("zod").ZodOptional<import("zod").ZodString>;
                        name: import("zod").ZodOptional<import("zod").ZodString>;
                        price: import("zod").ZodOptional<import("zod").ZodString>;
                        duration: import("zod").ZodOptional<import("zod").ZodString>;
                        task: import("zod").ZodOptional<import("zod").ZodString>;
                        photos: import("zod").ZodOptional<import("zod").ZodString>;
                        clothes: import("zod").ZodOptional<import("zod").ZodString>;
                        face: import("zod").ZodOptional<import("zod").ZodString>;
                        notes: import("zod").ZodOptional<import("zod").ZodString>;
                        urgency: import("zod").ZodOptional<import("zod").ZodString>;
                        deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                        attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                        nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                        wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                    }, import("zod/v4/core").$strict>;
                    payments: import("zod").ZodNumber;
                    what: import("zod").ZodString;
                    stateAt: import("zod").ZodString;
                    buyer: import("zod").ZodNullable<import("zod").ZodString>;
                    fanErased: import("zod").ZodBoolean;
                    stateWord: import("zod").ZodString;
                    stateNote: import("zod").ZodNullable<import("zod").ZodString>;
                    stateRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenAt: import("zod").ZodNullable<import("zod").ZodString>;
                    givenMessageRef: import("zod").ZodNullable<import("zod").ZodString>;
                    givenBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedBy: import("zod").ZodNullable<import("zod").ZodString>;
                    acceptedByUserId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    acceptedByName: import("zod").ZodNullable<import("zod").ZodString>;
                    telegramRefs: import("zod").ZodArray<import("zod").ZodString>;
                    contentopsRef: import("zod").ZodNullable<import("zod").ZodString>;
                    partsDone: import("zod").ZodArray<import("zod").ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: import("zod").ZodNumber;
                    priceMills: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodNumber>>;
                    facts: import("zod").ZodOptional<import("zod").ZodObject<{
                        paid: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        atModel: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        shot: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                        given: import("zod").ZodObject<{
                            value: import("zod").ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                part: "part";
                                yes: "yes";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: import("zod").ZodOptional<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>;
                    }, import("zod/v4/core").$strip>>;
                    sentAt: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
                    dueLeftDays: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodNumber>>;
                    deadlineDefault: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    paidWord: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodObject<{
                        kind: import("zod").ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: import("zod").ZodNullable<import("zod").ZodString>;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                    holdReason: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
                    issue: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodObject<{
                        text: import("zod").ZodString;
                        by: import("zod").ZodNullable<import("zod").ZodString>;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                    fanAskedAt: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodString>>;
                    move: import("zod").ZodOptional<import("zod").ZodNullable<import("zod").ZodObject<{
                        who: import("zod").ZodNullable<import("zod").ZodString>;
                        whoKind: import("zod").ZodEnum<{
                            owner: "owner";
                            none: "none";
                            shift: "shift";
                            person: "person";
                            fan: "fan";
                            model: "model";
                        }>;
                        userId: import("zod").ZodNullable<import("zod").ZodNumber>;
                        giver: import("zod").ZodNullable<import("zod").ZodEnum<{
                            taker: "taker";
                            lead: "lead";
                        }>>;
                        onShift: import("zod").ZodNullable<import("zod").ZodObject<{
                            userId: import("zod").ZodNumber;
                            name: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                        what: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                    burning: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    cardText: import("zod").ZodString;
                    sourceText: import("zod").ZodNullable<import("zod").ZodString>;
                    messages: import("zod").ZodArray<import("zod").ZodObject<{
                        telegramRef: import("zod").ZodNullable<import("zod").ZodString>;
                        eventRef: import("zod").ZodNullable<import("zod").ZodString>;
                        ordinal: import("zod").ZodNumber;
                        kind: import("zod").ZodEnum<{
                            note: "note";
                            revision: "revision";
                            delivery: "delivery";
                            repost: "repost";
                            confirmation: "confirmation";
                        }>;
                        part: import("zod").ZodNullable<import("zod").ZodEnum<{
                            video: "video";
                            photos: "photos";
                        }>>;
                        complete: import("zod").ZodNullable<import("zod").ZodBoolean>;
                        at: import("zod").ZodNullable<import("zod").ZodString>;
                        author: import("zod").ZodNullable<import("zod").ZodString>;
                        excerpt: import("zod").ZodNullable<import("zod").ZodString>;
                        doneAt: import("zod").ZodNullable<import("zod").ZodString>;
                        retractedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    unlinkedSales: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodObject<{
                        saleRef: import("zod").ZodString;
                        pageLabel: import("zod").ZodString;
                        kind: import("zod").ZodString;
                        grossMills: import("zod").ZodNumber;
                        at: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>>;
                }, import("zod/v4/core").$strip>;
                outcome: import("zod").ZodEnum<{
                    unchanged: "unchanged";
                    changed: "changed";
                    created: "created";
                }>;
                event: import("zod").ZodNullable<import("zod").ZodObject<{
                    ref: import("zod").ZodString;
                    result: import("zod").ZodEnum<{
                        stored: "stored";
                        already: "already";
                    }>;
                }, import("zod/v4/core").$strip>>;
                sales: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodObject<{
                    sale: import("zod").ZodUnion<readonly [import("zod").ZodObject<{
                        saleRef: import("zod").ZodString;
                    }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                        pageLabel: import("zod").ZodString;
                        transactionRef: import("zod").ZodString;
                    }, import("zod/v4/core").$strict>]>;
                    saleRef: import("zod").ZodNullable<import("zod").ZodString>;
                    result: import("zod").ZodEnum<{
                        refused: "refused";
                        linked: "linked";
                        already: "already";
                    }>;
                    reason: import("zod").ZodNullable<import("zod").ZodEnum<{
                        rejected: "rejected";
                        taken: "taken";
                        not_found: "not_found";
                        capability_missing: "capability_missing";
                        order_no_page: "order_no_page";
                        order_no_fan: "order_no_fan";
                        other_model: "other_model";
                        other_fan: "other_fan";
                        wrong_kind: "wrong_kind";
                        reversed: "reversed";
                        not_allowed: "not_allowed";
                    }>>;
                }, import("zod/v4/core").$strip>>>;
                taker: import("zod").ZodOptional<import("zod").ZodObject<{
                    result: import("zod").ZodEnum<{
                        set: "set";
                        unchanged: "unchanged";
                    }>;
                    source: import("zod").ZodNullable<import("zod").ZodEnum<{
                        agent: "agent";
                        manual: "manual";
                        card: "card";
                        sale: "sale";
                        backfill: "backfill";
                    }>>;
                    reason: import("zod").ZodNullable<import("zod").ZodEnum<{
                        taker_set: "taker_set";
                        person_set: "person_set";
                        taker_unknown: "taker_unknown";
                    }>>;
                }, import("zod/v4/core").$strip>>;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly agentCustomFindings: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: string;
        readonly description: string;
        readonly body: import("zod").ZodObject<{
            findings: import("zod").ZodArray<import("zod").ZodObject<{
                source: import("zod").ZodEnum<{
                    sale: "sale";
                    fan_chat: "fan_chat";
                    work_chat: "work_chat";
                    model_group: "model_group";
                    shift_report: "shift_report";
                }>;
                ref: import("zod").ZodString;
                pageLabel: import("zod").ZodOptional<import("zod").ZodString>;
                fanRef: import("zod").ZodOptional<import("zod").ZodString>;
                amountMills: import("zod").ZodOptional<import("zod").ZodNumber>;
                quote: import("zod").ZodOptional<import("zod").ZodString>;
                happenedAt: import("zod").ZodISODateTime;
                notCustom: import("zod").ZodOptional<import("zod").ZodLiteral<true>>;
                proofRef: import("zod").ZodOptional<import("zod").ZodString>;
                review: import("zod").ZodOptional<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    revision: import("zod").ZodString;
                    verdict: import("zod").ZodEnum<{
                        order: "order";
                        waiting: "waiting";
                        reply: "reply";
                        delivery: "delivery";
                        lead: "lead";
                        unclear: "unclear";
                    }>;
                    deliveryRef: import("zod").ZodOptional<import("zod").ZodString>;
                    code: import("zod").ZodOptional<import("zod").ZodString>;
                    resolve: import("zod").ZodOptional<import("zod").ZodLiteral<true>>;
                }, import("zod/v4/core").$strict>>;
            }, import("zod/v4/core").$strict>>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 429: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 503: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                findings: import("zod").ZodArray<import("zod").ZodObject<{
                    source: import("zod").ZodEnum<{
                        sale: "sale";
                        fan_chat: "fan_chat";
                        work_chat: "work_chat";
                        model_group: "model_group";
                        shift_report: "shift_report";
                    }>;
                    ref: import("zod").ZodString;
                    outcome: import("zod").ZodEnum<{
                        created: "created";
                        dismissed: "dismissed";
                        unverified: "unverified";
                        not_found: "not_found";
                        already: "already";
                        reviewed: "reviewed";
                    }>;
                    id: import("zod").ZodNullable<import("zod").ZodNumber>;
                }, import("zod/v4/core").$strip>>;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly agentCustomFindingAct: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: string;
        readonly description: string;
        readonly params: import("zod").ZodObject<{
            findingId: import("zod").ZodString;
        }, import("zod/v4/core").$strip>;
        readonly body: import("zod").ZodObject<{
            step: import("zod").ZodDiscriminatedUnion<[import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"record">;
                card: import("zod").ZodObject<{
                    date: import("zod").ZodOptional<import("zod").ZodString>;
                    name: import("zod").ZodOptional<import("zod").ZodString>;
                    price: import("zod").ZodOptional<import("zod").ZodString>;
                    duration: import("zod").ZodOptional<import("zod").ZodString>;
                    task: import("zod").ZodOptional<import("zod").ZodString>;
                    photos: import("zod").ZodOptional<import("zod").ZodString>;
                    clothes: import("zod").ZodOptional<import("zod").ZodString>;
                    face: import("zod").ZodOptional<import("zod").ZodString>;
                    notes: import("zod").ZodOptional<import("zod").ZodString>;
                    urgency: import("zod").ZodOptional<import("zod").ZodString>;
                    deadlineNote: import("zod").ZodOptional<import("zod").ZodString>;
                    attachments: import("zod").ZodOptional<import("zod").ZodArray<import("zod").ZodString>>;
                    nameInVideo: import("zod").ZodOptional<import("zod").ZodEnum<{
                        unknown: "unknown";
                        yes: "yes";
                        no: "no";
                    }>>;
                    wantsVideo: import("zod").ZodOptional<import("zod").ZodBoolean>;
                    wantsPhotos: import("zod").ZodOptional<import("zod").ZodNumber>;
                }, import("zod/v4/core").$strict>;
                pageLabel: import("zod").ZodOptional<import("zod").ZodString>;
                fan: import("zod").ZodOptional<import("zod").ZodString>;
                priceMills: import("zod").ZodOptional<import("zod").ZodNumber>;
                telegramRef: import("zod").ZodOptional<import("zod").ZodString>;
                acceptedBy: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"link">;
                code: import("zod").ZodString;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"dismiss">;
                reason: import("zod").ZodEnum<{
                    duplicate: "duplicate";
                    delivered: "delivered";
                    not_custom: "not_custom";
                    sexting: "sexting";
                    unused: "unused";
                    test: "test";
                    not_asked: "not_asked";
                    not_agreed: "not_agreed";
                }>;
            }, import("zod/v4/core").$strict>, import("zod").ZodObject<{
                action: import("zod").ZodLiteral<"reopen">;
            }, import("zod/v4/core").$strict>], "action">;
            onBehalfOf: import("zod").ZodString;
            requestRef: import("zod").ZodString;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 429: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 503: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                finding: import("zod").ZodObject<{
                    review: import("zod").ZodOptional<import("zod").ZodObject<{
                        verdict: import("zod").ZodEnum<{
                            order: "order";
                            waiting: "waiting";
                            reply: "reply";
                            delivery: "delivery";
                            lead: "lead";
                            unclear: "unclear";
                        }>;
                        at: import("zod").ZodString;
                        proofAt: import("zod").ZodNullable<import("zod").ZodString>;
                        proof: import("zod").ZodNullable<import("zod").ZodString>;
                        code: import("zod").ZodNullable<import("zod").ZodString>;
                        file: import("zod").ZodOptional<import("zod").ZodObject<{
                            at: import("zod").ZodString;
                            caption: import("zod").ZodNullable<import("zod").ZodString>;
                        }, import("zod/v4/core").$strip>>;
                    }, import("zod/v4/core").$strip>>;
                    id: import("zod").ZodNumber;
                    source: import("zod").ZodEnum<{
                        sale: "sale";
                        fan_chat: "fan_chat";
                        work_chat: "work_chat";
                        model_group: "model_group";
                        shift_report: "shift_report";
                    }>;
                    ref: import("zod").ZodString;
                    pageLabel: import("zod").ZodNullable<import("zod").ZodString>;
                    fan: import("zod").ZodNullable<import("zod").ZodObject<{
                        platform: import("zod").ZodString;
                        fanRef: import("zod").ZodString;
                        username: import("zod").ZodNullable<import("zod").ZodString>;
                        displayName: import("zod").ZodNullable<import("zod").ZodString>;
                    }, import("zod/v4/core").$strip>>;
                    amountMills: import("zod").ZodNullable<import("zod").ZodNumber>;
                    quote: import("zod").ZodNullable<import("zod").ZodString>;
                    happenedAt: import("zod").ZodString;
                    status: import("zod").ZodEnum<{
                        linked: "linked";
                        open: "open";
                        recorded: "recorded";
                        dismissed: "dismissed";
                    }>;
                    orderCode: import("zod").ZodNullable<import("zod").ZodString>;
                    dismissReason: import("zod").ZodNullable<import("zod").ZodEnum<{
                        duplicate: "duplicate";
                        delivered: "delivered";
                        not_custom: "not_custom";
                        sexting: "sexting";
                        unused: "unused";
                        test: "test";
                        not_asked: "not_asked";
                        not_agreed: "not_agreed";
                    }>>;
                    resolvedAt: import("zod").ZodNullable<import("zod").ZodString>;
                    resolvedByAgent: import("zod").ZodNullable<import("zod").ZodString>;
                    createdAt: import("zod").ZodString;
                }, import("zod/v4/core").$strip>;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly agentCustomEvents: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: string;
        readonly description: string;
        readonly querystring: import("zod").ZodObject<{
            after: import("zod").ZodDefault<import("zod").ZodCoercedNumber<unknown>>;
            limit: import("zod").ZodDefault<import("zod").ZodCoercedNumber<unknown>>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 429: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 503: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                events: import("zod").ZodArray<import("zod").ZodObject<{
                    id: import("zod").ZodNumber;
                    at: import("zod").ZodString;
                    object: import("zod").ZodEnum<{
                        custom_order: "custom_order";
                        custom_finding: "custom_finding";
                    }>;
                    code: import("zod").ZodNullable<import("zod").ZodString>;
                    findingId: import("zod").ZodNullable<import("zod").ZodNumber>;
                    event: import("zod").ZodString;
                    door: import("zod").ZodString;
                    actor: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodString;
                        login: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    agentKey: import("zod").ZodNullable<import("zod").ZodString>;
                    onBehalfOf: import("zod").ZodNullable<import("zod").ZodObject<{
                        name: import("zod").ZodString;
                        login: import("zod").ZodString;
                    }, import("zod/v4/core").$strip>>;
                    changes: import("zod").ZodRecord<import("zod").ZodString, import("zod").ZodUnknown>;
                }, import("zod/v4/core").$strip>>;
                next: import("zod").ZodNumber;
                serverNow: import("zod").ZodString;
            }, import("zod/v4/core").$strip>;
        };
    };
    readonly agentCustomCards: {
        readonly auth: {
            readonly kind: "agentKey";
        };
        readonly tags: readonly ["agent"];
        readonly summary: "Report the Telegram cards no order has: each becomes the lead's matter until a card is attached (needs write:customs)";
        readonly body: import("zod").ZodObject<{
            cards: import("zod").ZodArray<import("zod").ZodObject<{
                telegramRef: import("zod").ZodString;
                postedAt: import("zod").ZodOptional<import("zod").ZodString>;
                where: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strict>>;
            complete: import("zod").ZodDefault<import("zod").ZodBoolean>;
        }, import("zod/v4/core").$strict>;
        readonly response: {
            readonly 400: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 401: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 403: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 404: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 409: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 429: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 503: import("zod").ZodObject<{
                error: import("zod").ZodString;
                message: import("zod").ZodString;
                statusCode: import("zod").ZodNumber;
                reason: import("zod").ZodOptional<import("zod").ZodString>;
                statusUrl: import("zod").ZodOptional<import("zod").ZodString>;
            }, import("zod/v4/core").$strip>;
            readonly 200: import("zod").ZodObject<{
                matched: import("zod").ZodArray<import("zod").ZodObject<{
                    telegramRef: import("zod").ZodString;
                    code: import("zod").ZodString;
                }, import("zod/v4/core").$strip>>;
                opened: import("zod").ZodNumber;
                closed: import("zod").ZodNumber;
            }, import("zod/v4/core").$strip>;
        };
    };
};
