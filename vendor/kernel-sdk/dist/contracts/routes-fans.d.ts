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
                    counts: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
                        other: "other";
                        all: "all";
                        pause: "pause";
                        shift: "shift";
                        check: "check";
                        mine: "mine";
                        answer: "answer";
                        archive: "archive";
                        sent: "sent";
                        tips: "tips";
                        personal: "personal";
                        upcoming: "upcoming";
                        cohort: "cohort";
                        reviewed: "reviewed";
                        return: "return";
                        written: "written";
                        risk: "risk";
                        soon: "soon";
                        whales: "whales";
                        whaleRisk: "whaleRisk";
                        afterGoal: "afterGoal";
                        important: "important";
                        returns: "returns";
                        guard: "guard";
                        tasks: "tasks";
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
                pause: "pause";
                shift: "shift";
                check: "check";
                mine: "mine";
                answer: "answer";
                archive: "archive";
                sent: "sent";
                tips: "tips";
                personal: "personal";
                upcoming: "upcoming";
                cohort: "cohort";
                reviewed: "reviewed";
                return: "return";
                written: "written";
                risk: "risk";
                soon: "soon";
                whales: "whales";
                whaleRisk: "whaleRisk";
                afterGoal: "afterGoal";
                important: "important";
                returns: "returns";
                guard: "guard";
                tasks: "tasks";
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
                    grossMills: z.ZodNumber;
                    version: z.ZodString;
                    subscribed: z.ZodBoolean;
                    seenAt: z.ZodNullable<z.ZodString>;
                    hasChat: z.ZodBoolean;
                    partial: z.ZodBoolean;
                    account: z.ZodEnum<{
                        unknown: "unknown";
                        blocked: "blocked";
                        unchecked: "unchecked";
                        seen: "seen";
                        deleted: "deleted";
                        legacy: "legacy";
                    }>;
                    checkedAt: z.ZodNullable<z.ZodString>;
                    queue: z.ZodNullable<z.ZodObject<{
                        name: z.ZodString;
                        mine: z.ZodBoolean;
                        by: z.ZodNullable<z.ZodString>;
                        leased: z.ZodBoolean;
                    }, z.core.$strip>>;
                    lastIn: z.ZodNullable<z.ZodString>;
                    lastOut: z.ZodNullable<z.ZodString>;
                    author: z.ZodNullable<z.ZodString>;
                    lastPaid: z.ZodNullable<z.ZodString>;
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
                        start: "start";
                        never: "never";
                        archive: "archive";
                        missing: "missing";
                        quiet: "quiet";
                        pay: "pay";
                        soon: "soon";
                        fade: "fade";
                        lost: "lost";
                        stable: "stable";
                        few: "few";
                    }>;
                    important: z.ZodBoolean;
                    reviewAt: z.ZodNullable<z.ZodString>;
                    lane: z.ZodEnum<{
                        check: "check";
                        answer: "answer";
                        archive: "archive";
                        personal: "personal";
                        hold: "hold";
                        wait: "wait";
                        return: "return";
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
                            check: "check";
                            answer: "answer";
                            team: "team";
                            live: "live";
                            done: "done";
                            hold: "hold";
                            back: "back";
                        }>;
                        guarded: z.ZodBoolean;
                        caution: z.ZodNullable<z.ZodEnum<{
                            promise: "promise";
                            budget: "budget";
                            attachment: "attachment";
                            space: "space";
                            consent: "consent";
                            approval: "approval";
                            complaint: "complaint";
                            occasion: "occasion";
                            thanks: "thanks";
                        }>>;
                        at: z.ZodString;
                        changed: z.ZodBoolean;
                        expired: z.ZodBoolean;
                        scope: z.ZodEnum<{
                            money: "money";
                            space: "space";
                            occasion: "occasion";
                            normal: "normal";
                        }>;
                        checkpoint: z.ZodNullable<z.ZodObject<{
                            at: z.ZodString;
                            prior: z.ZodEnum<{
                                check: "check";
                                answer: "answer";
                                team: "team";
                                now: "now";
                                skip: "skip";
                            }>;
                            outcome: z.ZodNullable<z.ZodEnum<{
                                pause: "pause";
                                check: "check";
                                answer: "answer";
                                later: "later";
                                care: "care";
                                reader: "reader";
                            }>>;
                            first: z.ZodEnum<{
                                fan: "fan";
                                quiet: "quiet";
                                team: "team";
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
                    dispatch: z.ZodEnum<{
                        pending: "pending";
                        none: "none";
                        post: "post";
                        record: "record";
                        sent: "sent";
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
                        promise: "promise";
                        closing: "closing";
                        question: "question";
                        sparse: "sparse";
                        rhythm: "rhythm";
                        renewal: "renewal";
                        comeback: "comeback";
                    }>>;
                    caution: z.ZodNullable<z.ZodEnum<{
                        promise: "promise";
                        budget: "budget";
                        attachment: "attachment";
                        space: "space";
                        consent: "consent";
                        approval: "approval";
                        complaint: "complaint";
                        occasion: "occasion";
                        thanks: "thanks";
                    }>>;
                    topic: z.ZodNullable<z.ZodEnum<{
                        work: "work";
                        travel: "travel";
                        plans: "plans";
                        hobby: "hobby";
                        pet: "pet";
                        food: "food";
                        project: "project";
                    }>>;
                    topicAt: z.ZodNullable<z.ZodString>;
                    cue: z.ZodNullable<z.ZodEnum<{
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
                    }>>;
                    reason: z.ZodEnum<{
                        tip: "tip";
                        chargeback: "chargeback";
                        unknown: "unknown";
                        complete: "complete";
                        inactive: "inactive";
                        queued: "queued";
                        paused: "paused";
                        order: "order";
                        post: "post";
                        withdrawn: "withdrawn";
                        paid: "paid";
                        stale: "stale";
                        waiting: "waiting";
                        promise: "promise";
                        closed: "closed";
                        review: "review";
                        dispatch: "dispatch";
                        confirmed: "confirmed";
                        returning: "returning";
                        history: "history";
                        repeat: "repeat";
                        recent: "recent";
                        later: "later";
                        budget: "budget";
                        boundary: "boundary";
                        hold: "hold";
                        access: "access";
                        attachment: "attachment";
                        question: "question";
                        low: "low";
                        space: "space";
                        consent: "consent";
                        approval: "approval";
                        complaint: "complaint";
                        fundraiser: "fundraiser";
                        reader: "reader";
                        early: "early";
                        sparse: "sparse";
                        rhythm: "rhythm";
                        renewal: "renewal";
                        topic: "topic";
                        elsewhere: "elsewhere";
                        reaction: "reaction";
                        confirmedTip: "confirmedTip";
                        oldTurn: "oldTurn";
                        noTopic: "noTopic";
                        ourOffer: "ourOffer";
                        support: "support";
                        contribution: "contribution";
                        social: "social";
                        newTurn: "newTurn";
                        budgetTopic: "budgetTopic";
                        followUp: "followUp";
                        checkIn: "checkIn";
                        fanPromise: "fanPromise";
                    }>;
                }, z.core.$strip>>;
                calibration: z.ZodNullable<z.ZodObject<{
                    from: z.ZodString;
                    cut: z.ZodString;
                    until: z.ZodString;
                    excluded: z.ZodNumber;
                    windows: z.ZodArray<z.ZodObject<{
                        group: z.ZodEnum<{
                            tip: "tip";
                            all: "all";
                            active: "active";
                            paid: "paid";
                            late: "late";
                            early: "early";
                            unpaid: "unpaid";
                            sparse: "sparse";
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
                    pause: "pause";
                    shift: "shift";
                    check: "check";
                    mine: "mine";
                    answer: "answer";
                    archive: "archive";
                    sent: "sent";
                    tips: "tips";
                    personal: "personal";
                    upcoming: "upcoming";
                    cohort: "cohort";
                    reviewed: "reviewed";
                    return: "return";
                    written: "written";
                    risk: "risk";
                    soon: "soon";
                    whales: "whales";
                    whaleRisk: "whaleRisk";
                    afterGoal: "afterGoal";
                    important: "important";
                    returns: "returns";
                    guard: "guard";
                    tasks: "tasks";
                }> & z.core.$partial, z.ZodNumber>>;
                queue: z.ZodOptional<z.ZodEnum<{
                    other: "other";
                    all: "all";
                    pause: "pause";
                    shift: "shift";
                    check: "check";
                    mine: "mine";
                    answer: "answer";
                    archive: "archive";
                    sent: "sent";
                    tips: "tips";
                    personal: "personal";
                    upcoming: "upcoming";
                    cohort: "cohort";
                    reviewed: "reviewed";
                    return: "return";
                    written: "written";
                    risk: "risk";
                    soon: "soon";
                    whales: "whales";
                    whaleRisk: "whaleRisk";
                    afterGoal: "afterGoal";
                    important: "important";
                    returns: "returns";
                    guard: "guard";
                    tasks: "tasks";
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
                }, z.core.$strip>;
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
                        mass: "mass";
                        fan: "fan";
                        deleted: "deleted";
                        fundraiser: "fundraiser";
                        us: "us";
                    }>;
                    sender: z.ZodNullable<z.ZodString>;
                    text: z.ZodString;
                    media: z.ZodNumber;
                    priceMills: z.ZodNullable<z.ZodNumber>;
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
                        prior: "prior";
                        single: "single";
                        multi: "multi";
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
                        hi: "hi";
                        us: "us";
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
                            reply: "reply";
                            follow: "follow";
                            stop: "stop";
                            wait: "wait";
                            first: "first";
                        }>;
                        reason: z.ZodEnum<{
                            unknown: "unknown";
                            restricted: "restricted";
                            incoming: "incoming";
                            review: "review";
                            recent: "recent";
                            quiet: "quiet";
                            dismissed: "dismissed";
                            attempt: "attempt";
                            busy: "busy";
                            ended: "ended";
                            no_contact: "no_contact";
                            after_hi: "after_hi";
                            opt_out: "opt_out";
                            catching_up: "catching_up";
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
                            end: "end";
                            rest: "rest";
                            check: "check";
                            reply: "reply";
                            quiet: "quiet";
                            lead: "lead";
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
                        fan: "fan";
                        deleted: "deleted";
                        hi: "hi";
                        service: "service";
                        us: "us";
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
                release: "release";
                later: "later";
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
