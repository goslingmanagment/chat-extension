import { z } from "zod";
export declare const pageFanWorkedWithResponseSchema: z.ZodObject<{
    pageLabel: z.ZodString;
    messages: z.ZodNumber;
    authors: z.ZodArray<z.ZodObject<{
        userId: z.ZodNumber;
        username: z.ZodString;
        messages: z.ZodNumber;
        priced: z.ZodNumber;
        firstAt: z.ZodString;
        lastAt: z.ZodString;
        shifts: z.ZodNumber;
    }, z.core.$strip>>;
    shifts: z.ZodArray<z.ZodObject<{
        shiftId: z.ZodNullable<z.ZodNumber>;
        userId: z.ZodNumber;
        username: z.ZodString;
        startedAt: z.ZodString;
        endedAt: z.ZodString;
        messages: z.ZodNumber;
        priced: z.ZodNumber;
    }, z.core.$strip>>;
    shiftsTotal: z.ZodNumber;
}, z.core.$strip>;
export type PageFanWorkedWithResponse = z.infer<typeof pageFanWorkedWithResponseSchema>;
/** How many shifts the card lists. */
export declare const FAN_WORKED_WITH_SHIFTS_SHOWN = 20;
export declare const fanRouteSchemas: {
    readonly fanPulsePages: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Active pages the reader can review directly";
        readonly querystring: z.ZodObject<{
            counts: z.ZodOptional<z.ZodEnum<{
                0: "0";
                1: "1";
            }>>;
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
                pages: z.ZodArray<z.ZodObject<{
                    pageLabel: z.ZodString;
                    model: z.ZodString;
                    account: z.ZodString;
                    platform: z.ZodEnum<{
                        fansly: "fansly";
                        onlyfans: "onlyfans";
                    }>;
                    avatar: z.ZodOptional<z.ZodString>;
                    counts: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
                        other: "other";
                        all: "all";
                        shift: "shift";
                        reconnect: "reconnect";
                        risk: "risk";
                        answer: "answer";
                        return: "return";
                        personal: "personal";
                        check: "check";
                        soon: "soon";
                        whales: "whales";
                        whaleRisk: "whaleRisk";
                        afterGoal: "afterGoal";
                        cohort: "cohort";
                        reviewed: "reviewed";
                        important: "important";
                        written: "written";
                        planned: "planned";
                        upcoming: "upcoming";
                        returns: "returns";
                        guard: "guard";
                        sent: "sent";
                        tips: "tips";
                        tasks: "tasks";
                        mine: "mine";
                        pause: "pause";
                        archive: "archive";
                        access: "access";
                        channel: "channel";
                    }> & z.core.$partial, z.ZodNumber>>;
                    standing: z.ZodOptional<z.ZodObject<{
                        fans: z.ZodNumber;
                        chats: z.ZodNumber;
                        visibleChats: z.ZodNumber;
                        asOf: z.ZodString;
                        total: z.ZodNumber;
                        loaded: z.ZodNumber;
                        legacy: z.ZodNumber;
                        service: z.ZodNumber;
                        awards: z.ZodNumber;
                        zero: z.ZodNumber;
                        legacyTotal: z.ZodNumber;
                        tiers: z.ZodArray<z.ZodObject<{
                            total: z.ZodNumber;
                            unavailable: z.ZodNumber;
                        }, z.core.$strip>>;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly fanPulseList: {
        readonly auth: {
            readonly kind: "any-session";
            readonly scope: "page";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "One page’s lifetime spenders and conversation signals, without message text";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
        }, z.core.$strip>;
        readonly querystring: z.ZodObject<{
            queue: z.ZodOptional<z.ZodEnum<{
                other: "other";
                all: "all";
                shift: "shift";
                reconnect: "reconnect";
                risk: "risk";
                answer: "answer";
                return: "return";
                personal: "personal";
                check: "check";
                soon: "soon";
                whales: "whales";
                whaleRisk: "whaleRisk";
                afterGoal: "afterGoal";
                cohort: "cohort";
                reviewed: "reviewed";
                important: "important";
                written: "written";
                planned: "planned";
                upcoming: "upcoming";
                returns: "returns";
                guard: "guard";
                sent: "sent";
                tips: "tips";
                tasks: "tasks";
                mine: "mine";
                pause: "pause";
                archive: "archive";
                access: "access";
                channel: "channel";
            }>>;
            limit: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
            cursor: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        readonly response: {
            readonly 503: z.ZodObject<{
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
                fans: z.ZodOptional<z.ZodNumber>;
                chats: z.ZodOptional<z.ZodNumber>;
                visibleChats: z.ZodOptional<z.ZodNumber>;
                rows: z.ZodArray<z.ZodObject<{
                    member: z.ZodNumber;
                    ref: z.ZodString;
                    conversation: z.ZodNullable<z.ZodString>;
                    name: z.ZodString;
                    handle: z.ZodNullable<z.ZodString>;
                    rank: z.ZodNullable<z.ZodNumber>;
                    alias: z.ZodOptional<z.ZodString>;
                    avatar: z.ZodOptional<z.ZodString>;
                    grossMills: z.ZodNumber;
                    version: z.ZodString;
                    subscribed: z.ZodBoolean;
                    seenAt: z.ZodNullable<z.ZodString>;
                    hasChat: z.ZodBoolean;
                    partial: z.ZodBoolean;
                    tail: z.ZodOptional<z.ZodString>;
                    account: z.ZodEnum<{
                        unknown: "unknown";
                        blocked: "blocked";
                        unchecked: "unchecked";
                        deleted: "deleted";
                        seen: "seen";
                        legacy: "legacy";
                    }>;
                    checkedAt: z.ZodNullable<z.ZodString>;
                    historyPaused: z.ZodOptional<z.ZodBoolean>;
                    stopAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    access: z.ZodOptional<z.ZodObject<{
                        issue: z.ZodEnum<{
                            blocked: "blocked";
                            pageUnavailable: "pageUnavailable";
                            deleted: "deleted";
                            permission: "permission";
                            restricted: "restricted";
                            closed: "closed";
                            never: "never";
                            omitted: "omitted";
                            missing: "missing";
                            publicOnly: "publicOnly";
                            notFound: "notFound";
                            noChat: "noChat";
                            hidden: "hidden";
                            unavailable: "unavailable";
                        }>;
                        attemptedAt: z.ZodNullable<z.ZodString>;
                        missingSince: z.ZodNullable<z.ZodString>;
                        publicCheckedAt: z.ZodNullable<z.ZodString>;
                        signal: z.ZodNullable<z.ZodEnum<{
                            message: "message";
                            payment: "payment";
                            permission: "permission";
                            online: "online";
                        }>>;
                        signalAt: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    queue: z.ZodNullable<z.ZodObject<{
                        name: z.ZodString;
                        mine: z.ZodBoolean;
                        by: z.ZodNullable<z.ZodString>;
                        leased: z.ZodBoolean;
                        timing: z.ZodOptional<z.ZodObject<{
                            addedAt: z.ZodString;
                            notBefore: z.ZodNullable<z.ZodString>;
                            endsAt: z.ZodNullable<z.ZodString>;
                            paused: z.ZodBoolean;
                        }, z.core.$strip>>;
                    }, z.core.$strip>>;
                    lastIn: z.ZodNullable<z.ZodString>;
                    lastOut: z.ZodNullable<z.ZodString>;
                    author: z.ZodNullable<z.ZodString>;
                    lastPaid: z.ZodNullable<z.ZodString>;
                    contact: z.ZodOptional<z.ZodObject<{
                        since: z.ZodString;
                        group: z.ZodEnum<{
                            active: "active";
                            new: "new";
                            rare: "rare";
                        }>;
                        days: z.ZodNumber;
                        attempts: z.ZodNumber;
                        interval: z.ZodNumber;
                        stage: z.ZodEnum<{
                            waiting: "waiting";
                            priority: "priority";
                            watch: "watch";
                            due: "due";
                            backlog: "backlog";
                        }>;
                    }, z.core.$strip>>;
                    otherContact: z.ZodOptional<z.ZodObject<{
                        at: z.ZodString;
                        author: z.ZodNullable<z.ZodString>;
                        pageLabel: z.ZodString;
                    }, z.core.$strip>>;
                    lastTip: z.ZodNullable<z.ZodString>;
                    lastTaskAt: z.ZodNullable<z.ZodString>;
                    lastQuestion: z.ZodNullable<z.ZodString>;
                    recentReturn: z.ZodBoolean;
                    daily: z.ZodArray<z.ZodNumber>;
                    gaps: z.ZodArray<z.ZodNumber>;
                    median: z.ZodNullable<z.ZodNumber>;
                    payMedian: z.ZodNullable<z.ZodNumber>;
                    restarts: z.ZodNumber;
                    answered: z.ZodNumber;
                    attempts: z.ZodNumber;
                    personalMessages: z.ZodNumber;
                    personalQuestions: z.ZodNumber;
                    signal: z.ZodEnum<{
                        soon: "soon";
                        archive: "archive";
                        start: "start";
                        quiet: "quiet";
                        never: "never";
                        missing: "missing";
                        fade: "fade";
                        lost: "lost";
                        pay: "pay";
                        stable: "stable";
                        few: "few";
                    }>;
                    important: z.ZodBoolean;
                    reviewAt: z.ZodNullable<z.ZodString>;
                    lane: z.ZodEnum<{
                        answer: "answer";
                        return: "return";
                        personal: "personal";
                        check: "check";
                        archive: "archive";
                        hold: "hold";
                        wait: "wait";
                    }>;
                    metrics: z.ZodObject<{
                        active28: z.ZodNumber;
                        days: z.ZodNumber;
                        baseDays: z.ZodNumber;
                        earlyDays: z.ZodNumber;
                        careDays: z.ZodNumber;
                        contactDays: z.ZodNumber;
                        upper: z.ZodNullable<z.ZodNumber>;
                        regular: z.ZodBoolean;
                        starts: z.ZodArray<z.ZodNumber>;
                        declining: z.ZodBoolean;
                        usualReplyMinutes: z.ZodNullable<z.ZodNumber>;
                        pendingSince: z.ZodNullable<z.ZodString>;
                        hour: z.ZodNullable<z.ZodNumber>;
                        hourHits: z.ZodNumber;
                        startDays: z.ZodNumber;
                        returnGapHours: z.ZodNullable<z.ZodNumber>;
                        replyHours: z.ZodNullable<z.ZodNumber>;
                        payDays: z.ZodNumber;
                        payThreshold: z.ZodNullable<z.ZodNumber>;
                        payDrop: z.ZodBoolean;
                        lastPurchase: z.ZodNullable<z.ZodString>;
                        spend30Mills: z.ZodNumber;
                        prior30Mills: z.ZodNumber;
                        tip7Mills: z.ZodNumber;
                        lastTipMills: z.ZodNullable<z.ZodNumber>;
                    }, z.core.$strip>;
                    review: z.ZodNullable<z.ZodObject<{
                        disposition: z.ZodEnum<{
                            answer: "answer";
                            check: "check";
                            hold: "hold";
                            team: "team";
                            live: "live";
                            done: "done";
                            back: "back";
                        }>;
                        guarded: z.ZodBoolean;
                        caution: z.ZodNullable<z.ZodEnum<{
                            approval: "approval";
                            complaint: "complaint";
                            consent: "consent";
                            promise: "promise";
                            attachment: "attachment";
                            budget: "budget";
                            space: "space";
                            occasion: "occasion";
                            thanks: "thanks";
                        }>>;
                        at: z.ZodString;
                        changed: z.ZodBoolean;
                        expired: z.ZodBoolean;
                        scope: z.ZodEnum<{
                            space: "space";
                            money: "money";
                            occasion: "occasion";
                            normal: "normal";
                        }>;
                        checkpoint: z.ZodNullable<z.ZodObject<{
                            at: z.ZodString;
                            prior: z.ZodEnum<{
                                answer: "answer";
                                check: "check";
                                team: "team";
                                now: "now";
                                skip: "skip";
                            }>;
                            outcome: z.ZodNullable<z.ZodEnum<{
                                answer: "answer";
                                check: "check";
                                pause: "pause";
                                reader: "reader";
                                later: "later";
                                care: "care";
                            }>>;
                            first: z.ZodEnum<{
                                fan: "fan";
                                team: "team";
                                quiet: "quiet";
                                ambiguous: "ambiguous";
                            }>;
                            fan: z.ZodNullable<z.ZodString>;
                            team: z.ZodNullable<z.ZodString>;
                            author: z.ZodNullable<z.ZodString>;
                            fundraiser: z.ZodNullable<z.ZodString>;
                        }, z.core.$strip>>;
                    }, z.core.$strip>>;
                    lastByMe: z.ZodNullable<z.ZodString>;
                    nextCheck: z.ZodNullable<z.ZodString>;
                    priority: z.ZodNumber;
                    shift: z.ZodBoolean;
                    needsAttention: z.ZodBoolean;
                    reconnect: z.ZodBoolean;
                    reminder: z.ZodNullable<z.ZodObject<{
                        kind: z.ZodEnum<{
                            request: "request";
                            payday: "payday";
                            weekend: "weekend";
                        }>;
                        at: z.ZodString;
                        due: z.ZodString;
                    }, z.core.$strip>>;
                    teamDate: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                        revision: z.ZodNumber;
                        schedule: z.ZodNullable<z.ZodObject<{
                            day: z.ZodISODate;
                            purpose: z.ZodEnum<{
                                topic: "topic";
                                promise: "promise";
                                request: "request";
                            }>;
                        }, z.core.$strict>>;
                    }, z.core.$strict>>>;
                    dispatch: z.ZodEnum<{
                        pending: "pending";
                        sent: "sent";
                        none: "none";
                        post: "post";
                        record: "record";
                    }>;
                    dispatchedAt: z.ZodNullable<z.ZodString>;
                    dispatchedBy: z.ZodNullable<z.ZodString>;
                    fundraiser: z.ZodNullable<z.ZodObject<{
                        at: z.ZodString;
                        by: z.ZodNullable<z.ZodString>;
                        afterDialogue: z.ZodBoolean;
                        similarTask: z.ZodBoolean;
                    }, z.core.$strip>>;
                    supportAt: z.ZodNullable<z.ZodString>;
                    acknowledged: z.ZodBoolean;
                    acknowledgedAt: z.ZodNullable<z.ZodString>;
                    tipReplyAt: z.ZodNullable<z.ZodString>;
                    verifiedTopic: z.ZodBoolean;
                    window: z.ZodNullable<z.ZodEnum<{
                        question: "question";
                        rhythm: "rhythm";
                        promise: "promise";
                        renewal: "renewal";
                        sparse: "sparse";
                        closing: "closing";
                        comeback: "comeback";
                    }>>;
                    caution: z.ZodNullable<z.ZodEnum<{
                        approval: "approval";
                        complaint: "complaint";
                        consent: "consent";
                        promise: "promise";
                        attachment: "attachment";
                        budget: "budget";
                        space: "space";
                        occasion: "occasion";
                        thanks: "thanks";
                    }>>;
                    topic: z.ZodNullable<z.ZodEnum<{
                        work: "work";
                        pet: "pet";
                        travel: "travel";
                        plans: "plans";
                        hobby: "hobby";
                        food: "food";
                        project: "project";
                    }>>;
                    topicAt: z.ZodNullable<z.ZodString>;
                    cue: z.ZodNullable<z.ZodEnum<{
                        language: "language";
                        dogOutside: "dogOutside";
                        newPet: "newPet";
                        shortTrip: "shortTrip";
                        longDrive: "longDrive";
                        officeParty: "officeParty";
                        workload: "workload";
                        movieTitle: "movieTitle";
                        exam: "exam";
                        concert: "concert";
                        newHome: "newHome";
                        game: "game";
                        holidayPlans: "holidayPlans";
                        holidayMeal: "holidayMeal";
                    }>>;
                    reason: z.ZodEnum<{
                        tip: "tip";
                        chargeback: "chargeback";
                        unknown: "unknown";
                        complete: "complete";
                        access: "access";
                        paused: "paused";
                        inactive: "inactive";
                        queued: "queued";
                        order: "order";
                        post: "post";
                        withdrawn: "withdrawn";
                        paid: "paid";
                        stale: "stale";
                        waiting: "waiting";
                        closed: "closed";
                        hold: "hold";
                        question: "question";
                        review: "review";
                        reminder: "reminder";
                        teamDate: "teamDate";
                        dispatch: "dispatch";
                        fundraiser: "fundraiser";
                        topic: "topic";
                        history: "history";
                        boundary: "boundary";
                        elsewhere: "elsewhere";
                        repeat: "repeat";
                        rhythm: "rhythm";
                        recent: "recent";
                        low: "low";
                        early: "early";
                        approval: "approval";
                        complaint: "complaint";
                        consent: "consent";
                        promise: "promise";
                        attachment: "attachment";
                        budget: "budget";
                        space: "space";
                        reaction: "reaction";
                        confirmedTip: "confirmedTip";
                        oldTurn: "oldTurn";
                        reader: "reader";
                        noTopic: "noTopic";
                        ourOffer: "ourOffer";
                        support: "support";
                        confirmed: "confirmed";
                        renewal: "renewal";
                        sparse: "sparse";
                        later: "later";
                        returning: "returning";
                        contribution: "contribution";
                        social: "social";
                        newTurn: "newTurn";
                        budgetTopic: "budgetTopic";
                        followUp: "followUp";
                        checkIn: "checkIn";
                        fanPromise: "fanPromise";
                        afterSupport: "afterSupport";
                        missedReply: "missedReply";
                        revisit: "revisit";
                    }>;
                }, z.core.$strip>>;
                calibration: z.ZodNullable<z.ZodObject<{
                    reach: z.ZodOptional<z.ZodObject<{
                        from: z.ZodString;
                        eligible: z.ZodNumber;
                        waiting: z.ZodNumber;
                        backlog: z.ZodNumber;
                        priority: z.ZodNumber;
                        archiveChecks: z.ZodNumber;
                        total: z.ZodObject<{
                            attempts: z.ZodNumber;
                            fans: z.ZodNumber;
                            replies: z.ZodNumber;
                            returned: z.ZodNumber;
                            pending: z.ZodNumber;
                        }, z.core.$strip>;
                        team: z.ZodArray<z.ZodObject<{
                            attempts: z.ZodNumber;
                            fans: z.ZodNumber;
                            replies: z.ZodNumber;
                            returned: z.ZodNumber;
                            pending: z.ZodNumber;
                            name: z.ZodNullable<z.ZodString>;
                        }, z.core.$strip>>;
                    }, z.core.$strip>>;
                    from: z.ZodString;
                    cut: z.ZodString;
                    until: z.ZodString;
                    excluded: z.ZodNumber;
                    restarts: z.ZodOptional<z.ZodObject<{
                        sparse: z.ZodObject<{
                            attempts: z.ZodNumber;
                            replies: z.ZodNumber;
                            members: z.ZodNumber;
                        }, z.core.$strip>;
                        occasional: z.ZodObject<{
                            attempts: z.ZodNumber;
                            replies: z.ZodNumber;
                            members: z.ZodNumber;
                        }, z.core.$strip>;
                        frequent: z.ZodObject<{
                            attempts: z.ZodNumber;
                            replies: z.ZodNumber;
                            members: z.ZodNumber;
                        }, z.core.$strip>;
                    }, z.core.$strip>>;
                    windows: z.ZodArray<z.ZodObject<{
                        group: z.ZodEnum<{
                            tip: "tip";
                            all: "all";
                            active: "active";
                            paid: "paid";
                            early: "early";
                            sparse: "sparse";
                            late: "late";
                            unpaid: "unpaid";
                        }>;
                        total: z.ZodObject<{
                            attempts: z.ZodNumber;
                            replies: z.ZodNumber;
                            members: z.ZodNumber;
                        }, z.core.$strip>;
                        before: z.ZodObject<{
                            attempts: z.ZodNumber;
                            replies: z.ZodNumber;
                            members: z.ZodNumber;
                        }, z.core.$strip>;
                        after: z.ZodObject<{
                            attempts: z.ZodNumber;
                            replies: z.ZodNumber;
                            members: z.ZodNumber;
                        }, z.core.$strip>;
                    }, z.core.$strip>>;
                    weeks: z.ZodArray<z.ZodObject<{
                        observations: z.ZodNumber;
                        silent: z.ZodNumber;
                        fans: z.ZodNumber;
                        pulse: z.ZodArray<z.ZodNumber>;
                        fixed3: z.ZodArray<z.ZodNumber>;
                        fixed7: z.ZodArray<z.ZodNumber>;
                        personal: z.ZodArray<z.ZodNumber>;
                        early: z.ZodArray<z.ZodNumber>;
                    }, z.core.$strip>>;
                    paymentTests: z.ZodArray<z.ZodObject<{
                        turns: z.ZodBoolean;
                        periods: z.ZodNumber;
                        days: z.ZodNumber;
                        members: z.ZodNumber;
                        fanFirst: z.ZodNumber;
                        teamFirst: z.ZodNumber;
                        quiet: z.ZodNumber;
                        tied: z.ZodNumber;
                        paid: z.ZodNumber;
                        replied: z.ZodNumber;
                        earlier: z.ZodNumber;
                        earlierFirst: z.ZodNumber;
                        later: z.ZodNumber;
                        laterFirst: z.ZodNumber;
                    }, z.core.$strip>>;
                    sunday: z.ZodString;
                }, z.core.$strip>>;
                counts: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
                    other: "other";
                    all: "all";
                    shift: "shift";
                    reconnect: "reconnect";
                    risk: "risk";
                    answer: "answer";
                    return: "return";
                    personal: "personal";
                    check: "check";
                    soon: "soon";
                    whales: "whales";
                    whaleRisk: "whaleRisk";
                    afterGoal: "afterGoal";
                    cohort: "cohort";
                    reviewed: "reviewed";
                    important: "important";
                    written: "written";
                    planned: "planned";
                    upcoming: "upcoming";
                    returns: "returns";
                    guard: "guard";
                    sent: "sent";
                    tips: "tips";
                    tasks: "tasks";
                    mine: "mine";
                    pause: "pause";
                    archive: "archive";
                    access: "access";
                    channel: "channel";
                }> & z.core.$partial, z.ZodNumber>>;
                queue: z.ZodOptional<z.ZodEnum<{
                    other: "other";
                    all: "all";
                    shift: "shift";
                    reconnect: "reconnect";
                    risk: "risk";
                    answer: "answer";
                    return: "return";
                    personal: "personal";
                    check: "check";
                    soon: "soon";
                    whales: "whales";
                    whaleRisk: "whaleRisk";
                    afterGoal: "afterGoal";
                    cohort: "cohort";
                    reviewed: "reviewed";
                    important: "important";
                    written: "written";
                    planned: "planned";
                    upcoming: "upcoming";
                    returns: "returns";
                    guard: "guard";
                    sent: "sent";
                    tips: "tips";
                    tasks: "tasks";
                    mine: "mine";
                    pause: "pause";
                    archive: "archive";
                    access: "access";
                    channel: "channel";
                }>>;
                matched: z.ZodOptional<z.ZodNumber>;
                next: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                asOf: z.ZodString;
                total: z.ZodNumber;
                loaded: z.ZodNumber;
                legacy: z.ZodNumber;
                service: z.ZodNumber;
                awards: z.ZodNumber;
                zero: z.ZodNumber;
                legacyTotal: z.ZodNumber;
                tiers: z.ZodArray<z.ZodObject<{
                    total: z.ZodNumber;
                    unavailable: z.ZodNumber;
                }, z.core.$strip>>;
                page: z.ZodObject<{
                    pageLabel: z.ZodString;
                    model: z.ZodString;
                    account: z.ZodString;
                    platform: z.ZodEnum<{
                        fansly: "fansly";
                        onlyfans: "onlyfans";
                    }>;
                    avatar: z.ZodOptional<z.ZodString>;
                }, z.core.$strip>;
            }, z.core.$strip>;
        };
    };
    readonly fanPulsePreviews: {
        readonly auth: {
            readonly kind: "any-session";
            readonly scope: "page";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Latest archived message excerpts for selected spenders on one working page";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
        }, z.core.$strip>;
        readonly querystring: z.ZodObject<{
            members: z.ZodString;
        }, z.core.$strip>;
        readonly response: {
            readonly 503: z.ZodObject<{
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
                messages: z.ZodArray<z.ZodObject<{
                    media: z.ZodNumber;
                    text: z.ZodString;
                    at: z.ZodString;
                    kind: z.ZodEnum<{
                        tip: "tip";
                        pending: "pending";
                        deleted: "deleted";
                        mass: "mass";
                        fan: "fan";
                        fundraiser: "fundraiser";
                        us: "us";
                    }>;
                    sender: z.ZodNullable<z.ZodString>;
                    member: z.ZodNumber;
                    conversation: z.ZodString;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly fanPulseHistory: {
        readonly auth: {
            readonly kind: "any-session";
            readonly scope: "page";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "One authorized spender’s archived conversation, newest slice first";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            member: z.ZodString;
        }, z.core.$strip>;
        readonly querystring: z.ZodObject<{
            before: z.ZodOptional<z.ZodString>;
            contact: z.ZodOptional<z.ZodLiteral<"1">>;
            focus: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        readonly response: {
            readonly 503: z.ZodObject<{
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
                member: z.ZodNumber;
                before: z.ZodNullable<z.ZodString>;
                asOf: z.ZodString;
                messages: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    at: z.ZodString;
                    kind: z.ZodEnum<{
                        tip: "tip";
                        pending: "pending";
                        deleted: "deleted";
                        mass: "mass";
                        fan: "fan";
                        fundraiser: "fundraiser";
                        us: "us";
                    }>;
                    sender: z.ZodNullable<z.ZodString>;
                    text: z.ZodString;
                    media: z.ZodNumber;
                    priceMills: z.ZodNullable<z.ZodNumber>;
                    source: z.ZodOptional<z.ZodObject<{
                        ref: z.ZodString;
                        stamp: z.ZodString;
                    }, z.core.$strict>>;
                    activity: z.ZodOptional<z.ZodEnum<{
                        auto: "auto";
                        task: "task";
                    }>>;
                    ref: z.ZodOptional<z.ZodString>;
                    originalKind: z.ZodOptional<z.ZodEnum<{
                        tip: "tip";
                        mass: "mass";
                        fan: "fan";
                        fundraiser: "fundraiser";
                        us: "us";
                    }>>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly fanPulseDate: {
        readonly auth: {
            readonly kind: "any-session";
            readonly scope: "page";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Schedule or close a shared review of a spender chat. Never sends a message.";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            member: z.ZodString;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            revision: z.ZodNumber;
            schedule: z.ZodNullable<z.ZodObject<{
                day: z.ZodISODate;
                purpose: z.ZodEnum<{
                    topic: "topic";
                    promise: "promise";
                    request: "request";
                }>;
            }, z.core.$strict>>;
            conversation: z.ZodString;
        }, z.core.$strict>;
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
                revision: z.ZodNumber;
            }, z.core.$strip>;
        };
    };
    readonly fanContact: {
        readonly auth: {
            readonly kind: "any-session";
            readonly scope: "page";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Record one versioned contact decision for this reader or the team. No send.";
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            member: z.ZodString;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            conversation: z.ZodString;
            tail: z.ZodString;
            revision: z.ZodNumber;
            change: z.ZodDiscriminatedUnion<[z.ZodObject<{
                slot: z.ZodLiteral<"holder">;
                to: z.ZodUnion<readonly [z.ZodLiteral<"me">, z.ZodNumber, z.ZodNull]>;
            }, z.core.$strict>, z.ZodObject<{
                slot: z.ZodLiteral<"remind">;
                day: z.ZodNullable<z.ZodISODate>;
            }, z.core.$strict>, z.ZodObject<{
                slot: z.ZodLiteral<"seen">;
                basis: z.ZodNullable<z.ZodString>;
                elapsedMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>, z.ZodObject<{
                slot: z.ZodLiteral<"boundary">;
                rule: z.ZodNullable<z.ZodUnion<readonly [z.ZodObject<{
                    condition: z.ZodEnum<{
                        stop: "stop";
                        initiative: "initiative";
                    }>;
                    source: z.ZodObject<{
                        ref: z.ZodString;
                        stamp: z.ZodString;
                    }, z.core.$strict>;
                    memo: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    condition: z.ZodLiteral<"pause">;
                    day: z.ZodISODate;
                    memo: z.ZodString;
                }, z.core.$strict>]>>;
            }, z.core.$strict>, z.ZodObject<{
                slot: z.ZodEnum<{
                    topic: "topic";
                    promise: "promise";
                    event: "event";
                    nuance: "nuance";
                }>;
                note: z.ZodNullable<z.ZodObject<{
                    source: z.ZodObject<{
                        ref: z.ZodString;
                        stamp: z.ZodString;
                    }, z.core.$strict>;
                    memo: z.ZodNullable<z.ZodString>;
                    day: z.ZodNullable<z.ZodISODate>;
                }, z.core.$strict>>;
            }, z.core.$strict>], "slot">;
        }, z.core.$strict>;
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
                revision: z.ZodNumber;
            }, z.core.$strip>;
        };
    };
    readonly fanContactHands: {
        readonly auth: {
            readonly kind: "any-session";
            readonly scope: "page";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Team members currently able to take a conversation on this page";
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
                hands: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly fanSources: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Reviewed traffic links on pages the reader leads or works with an explicit grant";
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
                sources: z.ZodArray<z.ZodObject<{
                    binding: z.ZodNumber;
                    title: z.ZodString;
                    pageLabel: z.ZodString;
                    account: z.ZodString;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly fanSourceList: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Current membership and activity on one reviewed link, without message bodies";
        readonly params: z.ZodObject<{
            binding: z.ZodString;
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
                source: z.ZodObject<{
                    binding: z.ZodNumber;
                    title: z.ZodString;
                    pageLabel: z.ZodString;
                    account: z.ZodString;
                }, z.core.$strip>;
                chatReady: z.ZodBoolean;
                asOf: z.ZodString;
                walkedAt: z.ZodNullable<z.ZodString>;
                roster: z.ZodObject<{
                    cadenceSeconds: z.ZodNumber;
                    state: z.ZodEnum<{
                        unknown: "unknown";
                        ready: "ready";
                        waiting: "waiting";
                        late: "late";
                    }>;
                }, z.core.$strip>;
                dialogs: z.ZodObject<{
                    cadenceSeconds: z.ZodNumber;
                    state: z.ZodEnum<{
                        unknown: "unknown";
                        ready: "ready";
                        waiting: "waiting";
                        late: "late";
                    }>;
                    at: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                rows: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    number: z.ZodNumber;
                    ref: z.ZodString;
                    name: z.ZodString;
                    handle: z.ZodString;
                    started: z.ZodNullable<z.ZodString>;
                    linked: z.ZodString;
                    closed: z.ZodNullable<z.ZodString>;
                    basis: z.ZodEnum<{
                        unknown: "unknown";
                        single: "single";
                        multi: "multi";
                        prior: "prior";
                    }>;
                    online: z.ZodNullable<z.ZodString>;
                    status: z.ZodNullable<z.ZodString>;
                    incoming: z.ZodNumber;
                    outgoing: z.ZodNumber;
                    messages: z.ZodNumber;
                    before: z.ZodNumber;
                    last: z.ZodNullable<z.ZodString>;
                    side: z.ZodNullable<z.ZodEnum<{
                        fan: "fan";
                        us: "us";
                        hi: "hi";
                    }>>;
                    sender: z.ZodNullable<z.ZodString>;
                    lastIn: z.ZodNullable<z.ZodString>;
                    firstOut: z.ZodNullable<z.ZodString>;
                    firstSender: z.ZodNullable<z.ZodString>;
                    lastOut: z.ZodNullable<z.ZodString>;
                    lastSender: z.ZodNullable<z.ZodString>;
                    lastHi: z.ZodBoolean;
                    personal: z.ZodNumber;
                    today: z.ZodBoolean;
                    mineToday: z.ZodBoolean;
                    work: z.ZodObject<{
                        kind: z.ZodEnum<{
                            check: "check";
                            closed: "closed";
                            wait: "wait";
                            reply: "reply";
                            stop: "stop";
                            first: "first";
                            follow: "follow";
                        }>;
                        reason: z.ZodEnum<{
                            unknown: "unknown";
                            ended: "ended";
                            restricted: "restricted";
                            review: "review";
                            dismissed: "dismissed";
                            recent: "recent";
                            quiet: "quiet";
                            incoming: "incoming";
                            no_contact: "no_contact";
                            after_hi: "after_hi";
                            opt_out: "opt_out";
                            catching_up: "catching_up";
                            busy: "busy";
                            attempt: "attempt";
                            handoff: "handoff";
                            no_request: "no_request";
                        }>;
                        until: z.ZodNullable<z.ZodString>;
                        colleague: z.ZodNullable<z.ZodString>;
                        revision: z.ZodNumber;
                        hold: z.ZodNullable<z.ZodObject<{
                            action: z.ZodEnum<{
                                open: "open";
                                later: "later";
                            }>;
                            mine: z.ZodBoolean;
                            by: z.ZodString;
                            until: z.ZodString;
                        }, z.core.$strip>>;
                    }, z.core.$strip>;
                    firstHi: z.ZodBoolean;
                    payments: z.ZodNumber;
                    netMills: z.ZodNumber;
                    lastPaid: z.ZodNullable<z.ZodString>;
                    arrival: z.ZodArray<z.ZodString>;
                    next: z.ZodArray<z.ZodString>;
                    version: z.ZodString;
                    reviewedAt: z.ZodNullable<z.ZodString>;
                    analysis: z.ZodNullable<z.ZodObject<{
                        group: z.ZodEnum<{
                            unknown: "unknown";
                            check: "check";
                            end: "end";
                            rest: "rest";
                            lead: "lead";
                            reply: "reply";
                            quiet: "quiet";
                            first: "first";
                            tech: "tech";
                        }>;
                        rank: z.ZodNumber;
                        title: z.ZodString;
                        reason: z.ZodString;
                        action: z.ZodString;
                        evidence: z.ZodArray<z.ZodObject<{
                            ref: z.ZodString;
                            label: z.ZodString;
                        }, z.core.$strip>>;
                    }, z.core.$strict>>;
                    analysisOrigin: z.ZodEnum<{
                        review: "review";
                        automatic: "automatic";
                    }>;
                    waitingSince: z.ZodNullable<z.ZodString>;
                    archiveBehind: z.ZodBoolean;
                }, z.core.$strip>>;
                view: z.ZodObject<{
                    revision: z.ZodNumber;
                    preferences: z.ZodObject<{
                        stars: z.ZodArray<z.ZodNumber>;
                        seen: z.ZodRecord<z.ZodString, z.ZodString>;
                        notes: z.ZodRecord<z.ZodString, z.ZodString>;
                        lists: z.ZodArray<z.ZodObject<{
                            name: z.ZodString;
                            members: z.ZodArray<z.ZodNumber>;
                        }, z.core.$strict>>;
                    }, z.core.$strict>;
                }, z.core.$strict>;
            }, z.core.$strip>;
        };
    };
    readonly fanSourceHistory: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "The archived conversation of one member of a reviewed link";
        readonly params: z.ZodObject<{
            binding: z.ZodString;
            member: z.ZodString;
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
                member: z.ZodNumber;
                version: z.ZodString;
                messages: z.ZodArray<z.ZodObject<{
                    ref: z.ZodString;
                    at: z.ZodString;
                    kind: z.ZodEnum<{
                        deleted: "deleted";
                        fan: "fan";
                        service: "service";
                        us: "us";
                        hi: "hi";
                        bulk: "bulk";
                    }>;
                    sender: z.ZodNullable<z.ZodString>;
                    text: z.ZodString;
                    tipText: z.ZodString;
                    reply: z.ZodNullable<z.ZodString>;
                    tipMills: z.ZodNullable<z.ZodNumber>;
                    priceMills: z.ZodNullable<z.ZodNumber>;
                    media: z.ZodArray<z.ZodString>;
                }, z.core.$strip>>;
                payments: z.ZodArray<z.ZodObject<{
                    at: z.ZodString;
                    netMills: z.ZodNumber;
                    tip: z.ZodBoolean;
                }, z.core.$strip>>;
                periods: z.ZodArray<z.ZodObject<{
                    started: z.ZodNullable<z.ZodString>;
                    closed: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly fanSourceHold: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Take a short turn on a source chat, set it aside or return it. No platform action.";
        readonly params: z.ZodObject<{
            binding: z.ZodString;
            member: z.ZodString;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            version: z.ZodString;
            revision: z.ZodNumber;
            action: z.ZodEnum<{
                open: "open";
                later: "later";
                release: "release";
            }>;
        }, z.core.$strict>;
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
                revision: z.ZodNumber;
                hold: z.ZodNullable<z.ZodObject<{
                    action: z.ZodEnum<{
                        open: "open";
                        later: "later";
                    }>;
                    mine: z.ZodBoolean;
                    by: z.ZodString;
                    until: z.ZodString;
                }, z.core.$strip>>;
                chat: z.ZodNullable<z.ZodObject<{
                    account: z.ZodString;
                    fan: z.ZodString;
                }, z.core.$strip>>;
            }, z.core.$strip>;
        };
    };
    readonly fanSourceSaveView: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Save the reader’s own lists, notes and checked versions for one traffic link";
        readonly params: z.ZodObject<{
            binding: z.ZodString;
        }, z.core.$strip>;
        readonly body: z.ZodObject<{
            revision: z.ZodNumber;
            preferences: z.ZodObject<{
                stars: z.ZodArray<z.ZodNumber>;
                seen: z.ZodRecord<z.ZodString, z.ZodString>;
                notes: z.ZodRecord<z.ZodString, z.ZodString>;
                lists: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    members: z.ZodArray<z.ZodNumber>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
        }, z.core.$strict>;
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
                revision: z.ZodNumber;
                preferences: z.ZodObject<{
                    stars: z.ZodArray<z.ZodNumber>;
                    seen: z.ZodRecord<z.ZodString, z.ZodString>;
                    notes: z.ZodRecord<z.ZodString, z.ZodString>;
                    lists: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        members: z.ZodArray<z.ZodNumber>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
            }, z.core.$strict>;
        };
    };
    readonly pageFanWorkedWith: {
        readonly auth: {
            readonly kind: "any-session";
            readonly scope: "page";
        };
        readonly tags: readonly ["fans"];
        readonly summary: "Кто с ним работал: who wrote to a fan on a page and in which shifts";
        readonly description: string;
        readonly params: z.ZodObject<{
            pageLabel: z.ZodString;
            platformUserId: z.ZodString;
        }, z.core.$strip>;
        readonly response: {
            readonly 200: z.ZodObject<{
                pageLabel: z.ZodString;
                messages: z.ZodNumber;
                authors: z.ZodArray<z.ZodObject<{
                    userId: z.ZodNumber;
                    username: z.ZodString;
                    messages: z.ZodNumber;
                    priced: z.ZodNumber;
                    firstAt: z.ZodString;
                    lastAt: z.ZodString;
                    shifts: z.ZodNumber;
                }, z.core.$strip>>;
                shifts: z.ZodArray<z.ZodObject<{
                    shiftId: z.ZodNullable<z.ZodNumber>;
                    userId: z.ZodNumber;
                    username: z.ZodString;
                    startedAt: z.ZodString;
                    endedAt: z.ZodString;
                    messages: z.ZodNumber;
                    priced: z.ZodNumber;
                }, z.core.$strip>>;
                shiftsTotal: z.ZodNumber;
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
        };
    };
};
