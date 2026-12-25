import { z } from "zod";
export declare const fanSourceSchema: z.ZodObject<{
    binding: z.ZodNumber;
    title: z.ZodString;
    pageLabel: z.ZodString;
    account: z.ZodString;
}, z.core.$strip>;
export declare const fanSourceAnalysisSchema: z.ZodObject<{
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
}, z.core.$strict>;
export declare const fanSourcePreferencesSchema: z.ZodObject<{
    stars: z.ZodArray<z.ZodNumber>;
    seen: z.ZodRecord<z.ZodString, z.ZodString>;
    notes: z.ZodRecord<z.ZodString, z.ZodString>;
    lists: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        members: z.ZodArray<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const fanSourceViewSchema: z.ZodObject<{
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
export declare const fanSourceHoldSchema: z.ZodObject<{
    action: z.ZodEnum<{
        open: "open";
        later: "later";
    }>;
    mine: z.ZodBoolean;
    by: z.ZodString;
    until: z.ZodString;
}, z.core.$strip>;
export declare const fanSourceHoldBodySchema: z.ZodObject<{
    version: z.ZodString;
    revision: z.ZodNumber;
    action: z.ZodEnum<{
        open: "open";
        later: "later";
        release: "release";
    }>;
}, z.core.$strict>;
export declare const fanSourceHoldResultSchema: z.ZodObject<{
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
declare const sourceWorkSchema: z.ZodObject<{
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
export type FanSourceWork = z.infer<typeof sourceWorkSchema>;
export type FanSourceHoldBody = z.infer<typeof fanSourceHoldBodySchema>;
export type FanSourceHoldResult = z.infer<typeof fanSourceHoldResultSchema>;
export declare const fanSourceRowSchema: z.ZodObject<{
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
}, z.core.$strip>;
export declare const fanSourceMessageSchema: z.ZodObject<{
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
}, z.core.$strip>;
export declare const fanSourceBoardSchema: z.ZodObject<{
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
export declare const fanSourceHistorySchema: z.ZodObject<{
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
export type FanSource = z.infer<typeof fanSourceSchema>;
export type FanSourceAnalysis = z.infer<typeof fanSourceAnalysisSchema>;
export type FanSourceBoard = z.infer<typeof fanSourceBoardSchema>;
export type FanSourceRow = z.infer<typeof fanSourceRowSchema>;
export type FanSourceView = z.infer<typeof fanSourceViewSchema>;
export type FanSourceHistory = z.infer<typeof fanSourceHistorySchema>;
export type FanSourceMessage = z.infer<typeof fanSourceMessageSchema>;
export {};
