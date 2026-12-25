/**
 * The owner's agent door (payouts plan 2026-11-24, §1.8, H9): what the owner's own agent does AS the owner, on the
 * owner's word, with a reason on every call. One route, `POST /api/v1/owner-agent/call` (`ownerAgentCall`), takes
 * `{ op, args }` and the reason in the `x-hub-owner-reason` header (1 to 500 characters after trimming, UTF-8 sent
 * percent-encoded as `encodeURIComponent` writes it; never a fan's name). Only an `act:owner` key reaches it, and such a
 * key reaches nothing else.
 *
 * THIS TABLE (`OWNER_AGENT_OPERATION_SCHEMAS`) is every operation the door has: each one's arguments (strict — a field
 * it does not name is a 400) and its answer. What each runs, and the operations the door never has, are the server's
 * (apps/runtime/src/services/owner-agent-door.ts, `OWNER_AGENT_OPERATIONS` and `OWNER_AGENT_NEVER`); a test holds the
 * two tables to the same names. Reads are projections of what is stored; a write goes through the owner's own service.
 */
import { z } from "zod";
import { type CustomFindingActionBody, type CustomOrderActionBody, type CustomOrderCard } from "./custom-orders";
/** The header the owner's reason travels in. */
export declare const OWNER_AGENT_REASON_HEADER = "x-hub-owner-reason";
/** The reason's length after trimming, in characters. */
export declare const OWNER_AGENT_REASON_MAX = 500;
/**
 * The door's answers to a dispute: the window's, naming people by code — never by place (the window's legacy `first`,
 * `second`, `half` are not the door's).
 */
export declare const OWNER_SALE_DISPUTE_OUTCOMES: readonly ["give", "split", "nobody", "rule", "pot", "dismiss", "return"];
/**
 * A person as the door reads them: who they are, their logins' names and states, pages, schedule, rights (to read),
 * onboarding and the owner's note. NEVER their pay terms, where they are paid, their agent keys or their proposals —
 * a field added to a person later is not here until it is named.
 */
export declare const ownerAgentPersonSchema: z.ZodObject<{
    code: z.ZodString;
    displayName: z.ZodString;
    kind: z.ZodEnum<{
        human: "human";
        agent: "agent";
        service: "service";
    }>;
    role: z.ZodEnum<{
        owner: "owner";
        team_lead: "team_lead";
        chatter: "chatter";
        content_manager: "content_manager";
        agent: "agent";
        service: "service";
        contractor: "contractor";
    }>;
    state: z.ZodEnum<{
        invited: "invited";
        set_up: "set_up";
        working: "working";
        left: "left";
    }>;
    leftOn: z.ZodNullable<z.ZodString>;
    telegram: z.ZodObject<{
        userId: z.ZodNullable<z.ZodNumber>;
        handle: z.ZodNullable<z.ZodString>;
        reportTag: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    logins: z.ZodArray<z.ZodObject<{
        userId: z.ZodNumber;
        username: z.ZodString;
        role: z.ZodEnum<{
            owner: "owner";
            team_lead: "team_lead";
            chatter: "chatter";
            content_manager: "content_manager";
        }>;
        state: z.ZodEnum<{
            deleted: "deleted";
            active: "active";
            invited: "invited";
            disabled: "disabled";
        }>;
        lastSeenAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    workingPages: z.ZodArray<z.ZodObject<{
        pageLabel: z.ZodString;
        platform: z.ZodEnum<{
            fansly: "fansly";
            onlyfans: "onlyfans";
            telegram: "telegram";
        }>;
        modelSlug: z.ZodString;
        modelName: z.ZodString;
    }, z.core.$strip>>;
    schedule: z.ZodNullable<z.ZodObject<{
        id: z.ZodNumber;
        personId: z.ZodNumber;
        pageId: z.ZodNullable<z.ZodNumber>;
        pageLabel: z.ZodNullable<z.ZodString>;
        startMinute: z.ZodNumber;
        endMinute: z.ZodNumber;
        start: z.ZodString;
        end: z.ZodString;
        weekdays: z.ZodNullable<z.ZodArray<z.ZodEnum<{
            mon: "mon";
            tue: "tue";
            wed: "wed";
            thu: "thu";
            fri: "fri";
            sat: "sat";
            sun: "sun";
        }>>>;
        validFrom: z.ZodNullable<z.ZodString>;
        validTo: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    pageSchedules: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        personId: z.ZodNumber;
        pageId: z.ZodNullable<z.ZodNumber>;
        pageLabel: z.ZodNullable<z.ZodString>;
        startMinute: z.ZodNumber;
        endMinute: z.ZodNumber;
        start: z.ZodString;
        end: z.ZodString;
        weekdays: z.ZodNullable<z.ZodArray<z.ZodEnum<{
            mon: "mon";
            tue: "tue";
            wed: "wed";
            thu: "thu";
            fri: "fri";
            sat: "sat";
            sun: "sun";
        }>>>;
        validFrom: z.ZodNullable<z.ZodString>;
        validTo: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    scheduleSlots: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        personId: z.ZodNumber;
        pageId: z.ZodNullable<z.ZodNumber>;
        pageLabel: z.ZodNullable<z.ZodString>;
        startMinute: z.ZodNumber;
        endMinute: z.ZodNumber;
        start: z.ZodString;
        end: z.ZodString;
        weekdays: z.ZodNullable<z.ZodArray<z.ZodEnum<{
            mon: "mon";
            tue: "tue";
            wed: "wed";
            thu: "thu";
            fri: "fri";
            sat: "sat";
            sun: "sun";
        }>>>;
        validFrom: z.ZodNullable<z.ZodString>;
        validTo: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    leaves: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        from: z.ZodString;
        to: z.ZodString;
    }, z.core.$strip>>>;
    rights: z.ZodArray<z.ZodObject<{
        right: z.ZodEnum<{
            customs_lead: "customs_lead";
            records_customs: "records_customs";
            submits_shift: "submits_shift";
            sees_own_pay: "sees_own_pay";
            reviews_shift_reports: "reviews_shift_reports";
        }>;
        grantedAt: z.ZodString;
    }, z.core.$strip>>;
    onboarding: z.ZodArray<z.ZodObject<{
        step: z.ZodString;
        doneAt: z.ZodNullable<z.ZodString>;
        note: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    note: z.ZodNullable<z.ZodString>;
    start: z.ZodNullable<z.ZodObject<{
        newcomer: z.ZodBoolean;
        signedUp: z.ZodBoolean;
        steps: z.ZodArray<z.ZodObject<{
            step: z.ZodEnum<{
                extension: "extension";
                pages: "pages";
                install: "install";
                activity: "activity";
                payout: "payout";
            }>;
            done: z.ZodBoolean;
            doneAt: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        done: z.ZodNumber;
        total: z.ZodNumber;
        current: z.ZodNullable<z.ZodEnum<{
            extension: "extension";
            pages: "pages";
            install: "install";
            activity: "activity";
            payout: "payout";
        }>>;
        since: z.ZodNullable<z.ZodString>;
        stuck: z.ZodBoolean;
        extension: z.ZodNullable<z.ZodObject<{
            label: z.ZodString;
            signedInAt: z.ZodString;
            active: z.ZodBoolean;
        }, z.core.$strip>>;
        pages: z.ZodArray<z.ZodObject<{
            pageLabel: z.ZodString;
            platform: z.ZodEnum<{
                fansly: "fansly";
                onlyfans: "onlyfans";
                telegram: "telegram";
            }>;
            modelName: z.ZodString;
        }, z.core.$strip>>;
        firstActivity: z.ZodNullable<z.ZodObject<{
            at: z.ZodString;
            pageLabel: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    updatedAt: z.ZodString;
}, z.core.$strip>;
/**
 * The board's steps the door takes, as the owner on the board takes them — and no other: never `payment` or `unpay` (a
 * sale on or off an order), `paid_word` (the owner's word on the payment), `cancel` (a cancelled order gives its sales
 * back), nor the agreed total (`priceMills`) or the card's «Оплата» (`price`) in an edit.
 */
export declare const OWNER_AGENT_CUSTOM_STEPS: readonly ["edit", "deadline", "fan", "card", "checked", "at_model", "partly", "shot", "revision", "refused", "given", "ungive", "retract", "close", "hold", "unhold", "issue_clear", "fan_asked_clear", "accepted_by"];
type OwnerCustomStepAction = (typeof OWNER_AGENT_CUSTOM_STEPS)[number];
/** The card without its «Оплата» line: the price as the team writes it is the owner's own, on the board. */
type OwnerCustomCard = Omit<CustomOrderCard, "price">;
/** Only the fields that change: a value sets it, `null` empties it, an absent key stays as it is (the price too). */
export type OwnerCustomCardPatch = {
    [K in keyof OwnerCustomCard]?: Exclude<OwnerCustomCard[K], undefined> | null;
};
/** A step of the door: an edit is the card's changed fields (never its price); any other is the board's own body. */
export type OwnerCustomStep = {
    action: "edit";
    card: OwnerCustomCardPatch;
} | Extract<CustomOrderActionBody, {
    action: Exclude<OwnerCustomStepAction, "edit">;
}>;
/**
 * A finding's answers the door gives: dismiss, reopen (one an agent dismissed), record or link — a finding of no sale.
 * A sale's finding (a sale, a shift report's line) recorded or linked pays the order with its sale: 409
 * `finding_pays`, nothing written — the owner does that in Workboard. Recording names no agreed total and no «Оплата».
 */
export type OwnerCustomFindingStep = (Omit<Extract<CustomFindingActionBody, {
    action: "record";
}>, "priceMills" | "card"> & {
    card: OwnerCustomCard;
}) | Extract<CustomFindingActionBody, {
    action: "link" | "dismiss" | "reopen";
}>;
export declare const OWNER_AGENT_OPERATION_SCHEMAS: {
    readonly "shiftReport.list": {
        readonly args: z.ZodObject<{
            person: z.ZodString;
            from: z.ZodString;
            to: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            person: z.ZodObject<{
                code: z.ZodString;
                displayName: z.ZodString;
            }, z.core.$strip>;
            shifts: z.ZodArray<z.ZodObject<{
                userId: z.ZodOptional<z.ZodNumber>;
                state: z.ZodEnum<{
                    open: "open";
                    submitted: "submitted";
                }>;
                endedAt: z.ZodString;
                version: z.ZodNullable<z.ZodNumber>;
                pages: z.ZodArray<z.ZodString>;
                startedAt: z.ZodString;
                ongoing: z.ZodBoolean;
                reportDate: z.ZodString;
                totalMills: z.ZodNullable<z.ZodNumber>;
                shiftId: z.ZodNumber;
                submittedAt: z.ZodNullable<z.ZodString>;
                phase: z.ZodNullable<z.ZodEnum<{
                    draft: "draft";
                    checking: "checking";
                    confirm: "confirm";
                    counted: "counted";
                    fixing: "fixing";
                }>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "shiftReport.show": {
        readonly args: z.ZodObject<{
            shiftId: z.ZodNumber;
            version: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            shift: z.ZodObject<{
                id: z.ZodNumber;
                userId: z.ZodNumber;
                personName: z.ZodString;
                ongoing: z.ZodBoolean;
                startedAt: z.ZodString;
                endedAt: z.ZodString;
                workedMinutes: z.ZodNumber;
                reportDate: z.ZodString;
                pages: z.ZodArray<z.ZodString>;
            }, z.core.$strip>;
            state: z.ZodEnum<{
                open: "open";
                submitted: "submitted";
            }>;
            phase: z.ZodNullable<z.ZodEnum<{
                draft: "draft";
                checking: "checking";
                confirm: "confirm";
                counted: "counted";
                fixing: "fixing";
            }>>;
            view: z.ZodNullable<z.ZodObject<{
                source: z.ZodEnum<{
                    draft: "draft";
                    version: "version";
                }>;
                version: z.ZodNullable<z.ZodNumber>;
                submittedAt: z.ZodNullable<z.ZodString>;
                door: z.ZodNullable<z.ZodEnum<{
                    telegram: "telegram";
                    workboard: "workboard";
                    extension: "extension";
                }>>;
                lines: z.ZodArray<z.ZodObject<{
                    transactionId: z.ZodNumber;
                    group: z.ZodEnum<{
                        mine: "mine";
                        near: "near";
                    }>;
                    pageLabel: z.ZodString;
                    platform: z.ZodString;
                    kind: z.ZodString;
                    occurredAt: z.ZodString;
                    netMills: z.ZodNumber;
                    fan: z.ZodObject<{
                        fanRef: z.ZodNullable<z.ZodString>;
                        name: z.ZodNullable<z.ZodString>;
                        username: z.ZodNullable<z.ZodString>;
                        alias: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    }, z.core.$strip>;
                    rule: z.ZodObject<{
                        home: z.ZodString;
                        reason: z.ZodString;
                        words: z.ZodString;
                        toUserId: z.ZodNullable<z.ZodNumber>;
                        toName: z.ZodNullable<z.ZodString>;
                        shareMills: z.ZodNumber;
                    }, z.core.$strip>;
                    statement: z.ZodNullable<z.ZodEnum<{
                        mine: "mine";
                        share: "share";
                        not_mine: "not_mine";
                    }>>;
                    shareWithUserId: z.ZodNullable<z.ZodNumber>;
                    shareWithName: z.ZodNullable<z.ZodString>;
                    note: z.ZodNullable<z.ZodString>;
                    amountMills: z.ZodNumber;
                    claimedMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                    added: z.ZodBoolean;
                    disputed: z.ZodBoolean;
                    alreadyIn: z.ZodNullable<z.ZodObject<{
                        shiftId: z.ZodNumber;
                        reportDate: z.ZodString;
                    }, z.core.$strip>>;
                    facts: z.ZodNullable<z.ZodObject<{
                        ppv: z.ZodNullable<z.ZodObject<{
                            senderUserId: z.ZodNullable<z.ZodNumber>;
                            senderName: z.ZodNullable<z.ZodString>;
                            sentAt: z.ZodNullable<z.ZodString>;
                            withoutAuthor: z.ZodBoolean;
                        }, z.core.$strip>>;
                        lastWriter: z.ZodNullable<z.ZodObject<{
                            at: z.ZodString;
                            within48h: z.ZodBoolean;
                            userId: z.ZodNumber;
                            name: z.ZodString;
                        }, z.core.$strip>>;
                        writers: z.ZodArray<z.ZodObject<{
                            messages: z.ZodNumber;
                            userId: z.ZodNumber;
                            name: z.ZodString;
                        }, z.core.$strip>>;
                        holders: z.ZodNullable<z.ZodArray<z.ZodObject<{
                            slotRunning: z.ZodNullable<z.ZodBoolean>;
                            userId: z.ZodNumber;
                            name: z.ZodString;
                        }, z.core.$strip>>>;
                        ownSlotRunning: z.ZodNullable<z.ZodBoolean>;
                        otherReports: z.ZodArray<z.ZodObject<{
                            shiftId: z.ZodNumber;
                            reportDate: z.ZodString;
                            userId: z.ZodNumber;
                            name: z.ZodString;
                        }, z.core.$strip>>;
                        pot: z.ZodNullable<z.ZodString>;
                        renewalOf: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
                offPlatform: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    amountMills: z.ZodNumber;
                    fromWhom: z.ZodString;
                    whatFor: z.ZodString;
                    state: z.ZodEnum<{
                        pending: "pending";
                        rejected: "rejected";
                        confirmed: "confirmed";
                    }>;
                    pageLabel: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                }, z.core.$strip>>;
                comment: z.ZodString;
                comments: z.ZodDefault<z.ZodArray<z.ZodObject<{
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                    comment: z.ZodString;
                }, z.core.$strip>>>;
                pages: z.ZodArray<z.ZodObject<{
                    pageLabel: z.ZodString;
                    platform: z.ZodString;
                    amountMills: z.ZodNumber;
                }, z.core.$strip>>;
                totalMills: z.ZodNumber;
                cut: z.ZodBoolean;
                computedAt: z.ZodString;
            }, z.core.$strip>>;
            latest: z.ZodNullable<z.ZodObject<{
                version: z.ZodNumber;
                submittedAt: z.ZodString;
                door: z.ZodEnum<{
                    telegram: "telegram";
                    workboard: "workboard";
                    extension: "extension";
                }>;
                by: z.ZodString;
                totalMills: z.ZodNumber;
                madeFor: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "shiftReport.versions": {
        readonly args: z.ZodObject<{
            shiftId: z.ZodNumber;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            shiftId: z.ZodNumber;
            state: z.ZodEnum<{
                open: "open";
                submitted: "submitted";
            }>;
            versions: z.ZodArray<z.ZodObject<{
                version: z.ZodNumber;
                submittedAt: z.ZodString;
                door: z.ZodEnum<{
                    telegram: "telegram";
                    workboard: "workboard";
                    extension: "extension";
                }>;
                by: z.ZodString;
                totalMills: z.ZodNumber;
                madeFor: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "sale.show": {
        readonly args: z.ZodObject<{
            transactionId: z.ZodNumber;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            sale: z.ZodObject<{
                transactionId: z.ZodNumber;
                pageLabel: z.ZodString;
                platform: z.ZodString;
                kind: z.ZodString;
                occurredAt: z.ZodString;
                netMills: z.ZodNumber;
                fan: z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                home: z.ZodNullable<z.ZodObject<{
                    home: z.ZodString;
                    reason: z.ZodString;
                    pot: z.ZodNullable<z.ZodString>;
                    shares: z.ZodArray<z.ZodObject<{
                        person: z.ZodNullable<z.ZodString>;
                        mills: z.ZodNumber;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            decisions: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                transactionId: z.ZodNullable<z.ZodNumber>;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                netMills: z.ZodNullable<z.ZodNumber>;
                occurredAt: z.ZodNullable<z.ZodString>;
                kind: z.ZodEnum<{
                    owner: "owner";
                    off_platform: "off_platform";
                    split: "split";
                    pot: "pot";
                    exclude: "exclude";
                }>;
                shares: z.ZodArray<z.ZodObject<{
                    person: z.ZodNullable<z.ZodString>;
                    name: z.ZodString;
                    percent: z.ZodNumber;
                }, z.core.$strip>>;
                pot: z.ZodNullable<z.ZodString>;
                saidBy: z.ZodNullable<z.ZodString>;
                saidAt: z.ZodNullable<z.ZodString>;
                sourceLink: z.ZodNullable<z.ZodString>;
                note: z.ZodNullable<z.ZodString>;
                source: z.ZodEnum<{
                    agent: "agent";
                    ledger: "ledger";
                    dispute: "dispute";
                }>;
                status: z.ZodEnum<{
                    cancelled: "cancelled";
                    applied: "applied";
                    held: "held";
                    open: "open";
                    declined: "declined";
                    superseded: "superseded";
                }>;
                statusWords: z.ZodString;
                supersededBy: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>>;
            claims: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                kind: z.ZodEnum<{
                    question: "question";
                    claim: "claim";
                    double: "double";
                    imported: "imported";
                }>;
                state: z.ZodString;
                claimant: z.ZodNullable<z.ZodString>;
                side: z.ZodNullable<z.ZodString>;
                statement: z.ZodNullable<z.ZodEnum<{
                    mine: "mine";
                    share: "share";
                }>>;
                question: z.ZodNullable<z.ZodString>;
                claimedAt: z.ZodString;
                decisionId: z.ZodNullable<z.ZodNumber>;
                closedAt: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            potOffer: z.ZodNullable<z.ZodObject<{
                person: z.ZodString;
                name: z.ZodString;
                note: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            openDispute: z.ZodBoolean;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "sale.decide": {
        readonly args: z.ZodObject<{
            transactionId: z.ZodNumber;
            kind: z.ZodEnum<{
                owner: "owner";
                split: "split";
                pot: "pot";
                exclude: "exclude";
            }>;
            shares: z.ZodDefault<z.ZodArray<z.ZodObject<{
                person: z.ZodString;
                percent: z.ZodNumber;
            }, z.core.$strict>>>;
            pot: z.ZodOptional<z.ZodString>;
            note: z.ZodString;
            supersedes: z.ZodOptional<z.ZodNumber>;
            overDispute: z.ZodDefault<z.ZodBoolean>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            decision: z.ZodObject<{
                id: z.ZodNumber;
                transactionId: z.ZodNullable<z.ZodNumber>;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                netMills: z.ZodNullable<z.ZodNumber>;
                occurredAt: z.ZodNullable<z.ZodString>;
                kind: z.ZodEnum<{
                    owner: "owner";
                    off_platform: "off_platform";
                    split: "split";
                    pot: "pot";
                    exclude: "exclude";
                }>;
                shares: z.ZodArray<z.ZodObject<{
                    person: z.ZodNullable<z.ZodString>;
                    name: z.ZodString;
                    percent: z.ZodNumber;
                }, z.core.$strip>>;
                pot: z.ZodNullable<z.ZodString>;
                saidBy: z.ZodNullable<z.ZodString>;
                saidAt: z.ZodNullable<z.ZodString>;
                sourceLink: z.ZodNullable<z.ZodString>;
                note: z.ZodNullable<z.ZodString>;
                source: z.ZodEnum<{
                    agent: "agent";
                    ledger: "ledger";
                    dispute: "dispute";
                }>;
                status: z.ZodEnum<{
                    cancelled: "cancelled";
                    applied: "applied";
                    held: "held";
                    open: "open";
                    declined: "declined";
                    superseded: "superseded";
                }>;
                statusWords: z.ZodString;
                supersededBy: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>;
            versions: z.ZodArray<z.ZodObject<{
                shiftId: z.ZodNumber;
                version: z.ZodNumber;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "sale.dispute": {
        readonly args: z.ZodObject<{
            transactionId: z.ZodOptional<z.ZodNumber>;
            claimId: z.ZodOptional<z.ZodNumber>;
            outcome: z.ZodEnum<{
                return: "return";
                give: "give";
                nobody: "nobody";
                split: "split";
                pot: "pot";
                rule: "rule";
                dismiss: "dismiss";
            }>;
            shares: z.ZodDefault<z.ZodArray<z.ZodObject<{
                person: z.ZodString;
                percent: z.ZodNumber;
            }, z.core.$strict>>>;
            pot: z.ZodOptional<z.ZodString>;
            sides: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodString]>>>;
            supersedes: z.ZodOptional<z.ZodNumber>;
            note: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            decided: z.ZodBoolean;
            versions: z.ZodArray<z.ZodObject<{
                shiftId: z.ZodNumber;
                version: z.ZodNumber;
            }, z.core.$strip>>;
            decision: z.ZodNullable<z.ZodObject<{
                id: z.ZodNumber;
                transactionId: z.ZodNullable<z.ZodNumber>;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                netMills: z.ZodNullable<z.ZodNumber>;
                occurredAt: z.ZodNullable<z.ZodString>;
                kind: z.ZodEnum<{
                    owner: "owner";
                    off_platform: "off_platform";
                    split: "split";
                    pot: "pot";
                    exclude: "exclude";
                }>;
                shares: z.ZodArray<z.ZodObject<{
                    person: z.ZodNullable<z.ZodString>;
                    name: z.ZodString;
                    percent: z.ZodNumber;
                }, z.core.$strip>>;
                pot: z.ZodNullable<z.ZodString>;
                saidBy: z.ZodNullable<z.ZodString>;
                saidAt: z.ZodNullable<z.ZodString>;
                sourceLink: z.ZodNullable<z.ZodString>;
                note: z.ZodNullable<z.ZodString>;
                source: z.ZodEnum<{
                    agent: "agent";
                    ledger: "ledger";
                    dispute: "dispute";
                }>;
                status: z.ZodEnum<{
                    cancelled: "cancelled";
                    applied: "applied";
                    held: "held";
                    open: "open";
                    declined: "declined";
                    superseded: "superseded";
                }>;
                statusWords: z.ZodString;
                supersededBy: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "sale.dispute.show": {
        readonly args: z.ZodObject<{
            transactionId: z.ZodOptional<z.ZodNumber>;
            claimId: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            sale: z.ZodNullable<z.ZodObject<{
                transactionId: z.ZodNumber;
                pageLabel: z.ZodString;
                platform: z.ZodString;
                kind: z.ZodString;
                occurredAt: z.ZodString;
                netMills: z.ZodNumber;
                fan: z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
            }, z.core.$strip>>;
            home: z.ZodNullable<z.ZodObject<{
                kind: z.ZodString;
                reason: z.ZodString;
                words: z.ZodString;
                shares: z.ZodArray<z.ZodObject<{
                    person: z.ZodString;
                    name: z.ZodString;
                    mills: z.ZodNumber;
                }, z.core.$strip>>;
            }, z.core.$strip>>;
            sides: z.ZodArray<z.ZodString>;
            parties: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                userId: z.ZodNumber;
                personId: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                shiftId: z.ZodNullable<z.ZodNumber>;
                claimedMills: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                says: z.ZodArray<z.ZodString>;
                countedMills: z.ZodNullable<z.ZodNumber>;
                person: z.ZodString;
            }, z.core.$strip>>;
            claims: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                kind: z.ZodEnum<{
                    question: "question";
                    claim: "claim";
                    double: "double";
                    imported: "imported";
                }>;
                state: z.ZodString;
                claimant: z.ZodNullable<z.ZodString>;
                side: z.ZodNullable<z.ZodString>;
                statement: z.ZodNullable<z.ZodEnum<{
                    mine: "mine";
                    share: "share";
                }>>;
                question: z.ZodNullable<z.ZodString>;
                claimedAt: z.ZodString;
                decisionId: z.ZodNullable<z.ZodNumber>;
                closedAt: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            cards: z.ZodArray<z.ZodObject<{
                words: z.ZodString;
                why: z.ZodString;
            }, z.core.$strip>>;
            facts: z.ZodNullable<z.ZodObject<{
                ppv: z.ZodNullable<z.ZodObject<{
                    senderUserId: z.ZodNullable<z.ZodNumber>;
                    senderName: z.ZodNullable<z.ZodString>;
                    sentAt: z.ZodNullable<z.ZodString>;
                    withoutAuthor: z.ZodBoolean;
                }, z.core.$strip>>;
                lastWriter: z.ZodNullable<z.ZodObject<{
                    at: z.ZodString;
                    within48h: z.ZodBoolean;
                    userId: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>>;
                writers: z.ZodArray<z.ZodObject<{
                    messages: z.ZodNumber;
                    userId: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>>;
                holders: z.ZodNullable<z.ZodArray<z.ZodObject<{
                    slotRunning: z.ZodNullable<z.ZodBoolean>;
                    userId: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>>>;
                ownSlotRunning: z.ZodNullable<z.ZodBoolean>;
                otherReports: z.ZodArray<z.ZodObject<{
                    shiftId: z.ZodNumber;
                    reportDate: z.ZodString;
                    userId: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>>;
                pot: z.ZodNullable<z.ZodString>;
                renewalOf: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            outcomes: z.ZodArray<z.ZodObject<{
                outcome: z.ZodEnum<{
                    return: "return";
                    give: "give";
                    nobody: "nobody";
                    split: "split";
                    pot: "pot";
                    rule: "rule";
                    dismiss: "dismiss";
                }>;
                label: z.ZodString;
                shares: z.ZodArray<z.ZodObject<{
                    person: z.ZodString;
                    percent: z.ZodNumber;
                }, z.core.$strip>>;
                gives: z.ZodArray<z.ZodObject<{
                    person: z.ZodString;
                    mills: z.ZodNumber;
                }, z.core.$strip>>;
            }, z.core.$strip>>;
            potOffer: z.ZodNullable<z.ZodObject<{
                person: z.ZodString;
                name: z.ZodString;
                note: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            decision: z.ZodNullable<z.ZodObject<{
                id: z.ZodNumber;
                transactionId: z.ZodNullable<z.ZodNumber>;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                netMills: z.ZodNullable<z.ZodNumber>;
                occurredAt: z.ZodNullable<z.ZodString>;
                kind: z.ZodEnum<{
                    owner: "owner";
                    off_platform: "off_platform";
                    split: "split";
                    pot: "pot";
                    exclude: "exclude";
                }>;
                shares: z.ZodArray<z.ZodObject<{
                    person: z.ZodNullable<z.ZodString>;
                    name: z.ZodString;
                    percent: z.ZodNumber;
                }, z.core.$strip>>;
                pot: z.ZodNullable<z.ZodString>;
                saidBy: z.ZodNullable<z.ZodString>;
                saidAt: z.ZodNullable<z.ZodString>;
                sourceLink: z.ZodNullable<z.ZodString>;
                note: z.ZodNullable<z.ZodString>;
                source: z.ZodEnum<{
                    agent: "agent";
                    ledger: "ledger";
                    dispute: "dispute";
                }>;
                status: z.ZodEnum<{
                    cancelled: "cancelled";
                    applied: "applied";
                    held: "held";
                    open: "open";
                    declined: "declined";
                    superseded: "superseded";
                }>;
                statusWords: z.ZodString;
                supersededBy: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>>;
            reports: z.ZodArray<z.ZodObject<{
                person: z.ZodString;
                name: z.ZodString;
                shiftId: z.ZodNumber;
                reportDate: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "sale.applied": {
        readonly args: z.ZodObject<{
            decisionId: z.ZodNumber;
            person: z.ZodString;
            reportDate: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            decision: z.ZodObject<{
                id: z.ZodNumber;
                transactionId: z.ZodNullable<z.ZodNumber>;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                netMills: z.ZodNullable<z.ZodNumber>;
                occurredAt: z.ZodNullable<z.ZodString>;
                kind: z.ZodEnum<{
                    owner: "owner";
                    off_platform: "off_platform";
                    split: "split";
                    pot: "pot";
                    exclude: "exclude";
                }>;
                shares: z.ZodArray<z.ZodObject<{
                    person: z.ZodNullable<z.ZodString>;
                    name: z.ZodString;
                    percent: z.ZodNumber;
                }, z.core.$strip>>;
                pot: z.ZodNullable<z.ZodString>;
                saidBy: z.ZodNullable<z.ZodString>;
                saidAt: z.ZodNullable<z.ZodString>;
                sourceLink: z.ZodNullable<z.ZodString>;
                note: z.ZodNullable<z.ZodString>;
                source: z.ZodEnum<{
                    agent: "agent";
                    ledger: "ledger";
                    dispute: "dispute";
                }>;
                status: z.ZodEnum<{
                    cancelled: "cancelled";
                    applied: "applied";
                    held: "held";
                    open: "open";
                    declined: "declined";
                    superseded: "superseded";
                }>;
                statusWords: z.ZodString;
                supersededBy: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>;
            versions: z.ZodArray<z.ZodObject<{
                shiftId: z.ZodNumber;
                version: z.ZodNumber;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "sale.cancel": {
        readonly args: z.ZodObject<{
            decisionId: z.ZodNumber;
            note: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            decision: z.ZodObject<{
                id: z.ZodNumber;
                transactionId: z.ZodNullable<z.ZodNumber>;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                netMills: z.ZodNullable<z.ZodNumber>;
                occurredAt: z.ZodNullable<z.ZodString>;
                kind: z.ZodEnum<{
                    owner: "owner";
                    off_platform: "off_platform";
                    split: "split";
                    pot: "pot";
                    exclude: "exclude";
                }>;
                shares: z.ZodArray<z.ZodObject<{
                    person: z.ZodNullable<z.ZodString>;
                    name: z.ZodString;
                    percent: z.ZodNumber;
                }, z.core.$strip>>;
                pot: z.ZodNullable<z.ZodString>;
                saidBy: z.ZodNullable<z.ZodString>;
                saidAt: z.ZodNullable<z.ZodString>;
                sourceLink: z.ZodNullable<z.ZodString>;
                note: z.ZodNullable<z.ZodString>;
                source: z.ZodEnum<{
                    agent: "agent";
                    ledger: "ledger";
                    dispute: "dispute";
                }>;
                status: z.ZodEnum<{
                    cancelled: "cancelled";
                    applied: "applied";
                    held: "held";
                    open: "open";
                    declined: "declined";
                    superseded: "superseded";
                }>;
                statusWords: z.ZodString;
                supersededBy: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>;
            versions: z.ZodArray<z.ZodObject<{
                shiftId: z.ZodNumber;
                version: z.ZodNumber;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "sale.close": {
        readonly args: z.ZodObject<{
            questionId: z.ZodNumber;
            note: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            question: z.ZodObject<{
                id: z.ZodNumber;
                transactionId: z.ZodNullable<z.ZodNumber>;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                    username: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                netMills: z.ZodNullable<z.ZodNumber>;
                askedOf: z.ZodEnum<{
                    owner: "owner";
                    chatters: "chatters";
                }>;
                who: z.ZodNullable<z.ZodString>;
                question: z.ZodString;
                askedAt: z.ZodString;
                sourceLink: z.ZodNullable<z.ZodString>;
                status: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                    answered: "answered";
                    decided: "decided";
                }>;
                decisionId: z.ZodNullable<z.ZodNumber>;
                answer: z.ZodNullable<z.ZodString>;
                ledgerQuestionId: z.ZodNullable<z.ZodNumber>;
                kind: z.ZodOptional<z.ZodEnum<{
                    question: "question";
                    claim: "claim";
                    double: "double";
                    imported: "imported";
                }>>;
                match: z.ZodOptional<z.ZodEnum<{
                    page: "page";
                    unlinked: "unlinked";
                    party: "party";
                    named: "named";
                }>>;
            }, z.core.$strip>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "sale.land": {
        readonly args: z.ZodObject<{
            decisionId: z.ZodNumber;
            person: z.ZodString;
            shiftId: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            landed: z.ZodBoolean;
            shiftId: z.ZodNumber;
            version: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "people.show": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            person: z.ZodObject<{
                code: z.ZodString;
                displayName: z.ZodString;
                kind: z.ZodEnum<{
                    human: "human";
                    agent: "agent";
                    service: "service";
                }>;
                role: z.ZodEnum<{
                    owner: "owner";
                    team_lead: "team_lead";
                    chatter: "chatter";
                    content_manager: "content_manager";
                    agent: "agent";
                    service: "service";
                    contractor: "contractor";
                }>;
                state: z.ZodEnum<{
                    invited: "invited";
                    set_up: "set_up";
                    working: "working";
                    left: "left";
                }>;
                leftOn: z.ZodNullable<z.ZodString>;
                telegram: z.ZodObject<{
                    userId: z.ZodNullable<z.ZodNumber>;
                    handle: z.ZodNullable<z.ZodString>;
                    reportTag: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                logins: z.ZodArray<z.ZodObject<{
                    userId: z.ZodNumber;
                    username: z.ZodString;
                    role: z.ZodEnum<{
                        owner: "owner";
                        team_lead: "team_lead";
                        chatter: "chatter";
                        content_manager: "content_manager";
                    }>;
                    state: z.ZodEnum<{
                        deleted: "deleted";
                        active: "active";
                        invited: "invited";
                        disabled: "disabled";
                    }>;
                    lastSeenAt: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                workingPages: z.ZodArray<z.ZodObject<{
                    pageLabel: z.ZodString;
                    platform: z.ZodEnum<{
                        fansly: "fansly";
                        onlyfans: "onlyfans";
                        telegram: "telegram";
                    }>;
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                }, z.core.$strip>>;
                schedule: z.ZodNullable<z.ZodObject<{
                    id: z.ZodNumber;
                    personId: z.ZodNumber;
                    pageId: z.ZodNullable<z.ZodNumber>;
                    pageLabel: z.ZodNullable<z.ZodString>;
                    startMinute: z.ZodNumber;
                    endMinute: z.ZodNumber;
                    start: z.ZodString;
                    end: z.ZodString;
                    weekdays: z.ZodNullable<z.ZodArray<z.ZodEnum<{
                        mon: "mon";
                        tue: "tue";
                        wed: "wed";
                        thu: "thu";
                        fri: "fri";
                        sat: "sat";
                        sun: "sun";
                    }>>>;
                    validFrom: z.ZodNullable<z.ZodString>;
                    validTo: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                pageSchedules: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    personId: z.ZodNumber;
                    pageId: z.ZodNullable<z.ZodNumber>;
                    pageLabel: z.ZodNullable<z.ZodString>;
                    startMinute: z.ZodNumber;
                    endMinute: z.ZodNumber;
                    start: z.ZodString;
                    end: z.ZodString;
                    weekdays: z.ZodNullable<z.ZodArray<z.ZodEnum<{
                        mon: "mon";
                        tue: "tue";
                        wed: "wed";
                        thu: "thu";
                        fri: "fri";
                        sat: "sat";
                        sun: "sun";
                    }>>>;
                    validFrom: z.ZodNullable<z.ZodString>;
                    validTo: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                scheduleSlots: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    personId: z.ZodNumber;
                    pageId: z.ZodNullable<z.ZodNumber>;
                    pageLabel: z.ZodNullable<z.ZodString>;
                    startMinute: z.ZodNumber;
                    endMinute: z.ZodNumber;
                    start: z.ZodString;
                    end: z.ZodString;
                    weekdays: z.ZodNullable<z.ZodArray<z.ZodEnum<{
                        mon: "mon";
                        tue: "tue";
                        wed: "wed";
                        thu: "thu";
                        fri: "fri";
                        sat: "sat";
                        sun: "sun";
                    }>>>;
                    validFrom: z.ZodNullable<z.ZodString>;
                    validTo: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                leaves: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    from: z.ZodString;
                    to: z.ZodString;
                }, z.core.$strip>>>;
                rights: z.ZodArray<z.ZodObject<{
                    right: z.ZodEnum<{
                        customs_lead: "customs_lead";
                        records_customs: "records_customs";
                        submits_shift: "submits_shift";
                        sees_own_pay: "sees_own_pay";
                        reviews_shift_reports: "reviews_shift_reports";
                    }>;
                    grantedAt: z.ZodString;
                }, z.core.$strip>>;
                onboarding: z.ZodArray<z.ZodObject<{
                    step: z.ZodString;
                    doneAt: z.ZodNullable<z.ZodString>;
                    note: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                note: z.ZodNullable<z.ZodString>;
                start: z.ZodNullable<z.ZodObject<{
                    newcomer: z.ZodBoolean;
                    signedUp: z.ZodBoolean;
                    steps: z.ZodArray<z.ZodObject<{
                        step: z.ZodEnum<{
                            extension: "extension";
                            pages: "pages";
                            install: "install";
                            activity: "activity";
                            payout: "payout";
                        }>;
                        done: z.ZodBoolean;
                        doneAt: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    done: z.ZodNumber;
                    total: z.ZodNumber;
                    current: z.ZodNullable<z.ZodEnum<{
                        extension: "extension";
                        pages: "pages";
                        install: "install";
                        activity: "activity";
                        payout: "payout";
                    }>>;
                    since: z.ZodNullable<z.ZodString>;
                    stuck: z.ZodBoolean;
                    extension: z.ZodNullable<z.ZodObject<{
                        label: z.ZodString;
                        signedInAt: z.ZodString;
                        active: z.ZodBoolean;
                    }, z.core.$strip>>;
                    pages: z.ZodArray<z.ZodObject<{
                        pageLabel: z.ZodString;
                        platform: z.ZodEnum<{
                            fansly: "fansly";
                            onlyfans: "onlyfans";
                            telegram: "telegram";
                        }>;
                        modelName: z.ZodString;
                    }, z.core.$strip>>;
                    firstActivity: z.ZodNullable<z.ZodObject<{
                        at: z.ZodString;
                        pageLabel: z.ZodString;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
                updatedAt: z.ZodString;
            }, z.core.$strip>;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "people.edit": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
            displayName: z.ZodOptional<z.ZodString>;
            note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            onboarding: z.ZodOptional<z.ZodArray<z.ZodObject<{
                step: z.ZodString;
                doneAt: z.ZodOptional<z.ZodNullable<z.ZodISODateTime>>;
                note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$strict>>>;
            schedule: z.ZodOptional<z.ZodObject<{
                pageLabel: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                from: z.ZodNullable<z.ZodString>;
                slot: z.ZodNullable<z.ZodObject<{
                    start: z.ZodString;
                    end: z.ZodString;
                    weekdays: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodEnum<{
                        mon: "mon";
                        tue: "tue";
                        wed: "wed";
                        thu: "thu";
                        fri: "fri";
                        sat: "sat";
                        sun: "sun";
                    }>>>>;
                }, z.core.$strip>>;
            }, z.core.$strict>>;
            leave: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
                from: z.ZodString;
                to: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                cancelId: z.ZodNumber;
            }, z.core.$strict>]>>;
            workingPageLabels: z.ZodOptional<z.ZodArray<z.ZodString>>;
            state: z.ZodOptional<z.ZodEnum<{
                invited: "invited";
                set_up: "set_up";
                working: "working";
                left: "left";
            }>>;
            leftOn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            person: z.ZodObject<{
                code: z.ZodString;
                displayName: z.ZodString;
                kind: z.ZodEnum<{
                    human: "human";
                    agent: "agent";
                    service: "service";
                }>;
                role: z.ZodEnum<{
                    owner: "owner";
                    team_lead: "team_lead";
                    chatter: "chatter";
                    content_manager: "content_manager";
                    agent: "agent";
                    service: "service";
                    contractor: "contractor";
                }>;
                state: z.ZodEnum<{
                    invited: "invited";
                    set_up: "set_up";
                    working: "working";
                    left: "left";
                }>;
                leftOn: z.ZodNullable<z.ZodString>;
                telegram: z.ZodObject<{
                    userId: z.ZodNullable<z.ZodNumber>;
                    handle: z.ZodNullable<z.ZodString>;
                    reportTag: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                logins: z.ZodArray<z.ZodObject<{
                    userId: z.ZodNumber;
                    username: z.ZodString;
                    role: z.ZodEnum<{
                        owner: "owner";
                        team_lead: "team_lead";
                        chatter: "chatter";
                        content_manager: "content_manager";
                    }>;
                    state: z.ZodEnum<{
                        deleted: "deleted";
                        active: "active";
                        invited: "invited";
                        disabled: "disabled";
                    }>;
                    lastSeenAt: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                workingPages: z.ZodArray<z.ZodObject<{
                    pageLabel: z.ZodString;
                    platform: z.ZodEnum<{
                        fansly: "fansly";
                        onlyfans: "onlyfans";
                        telegram: "telegram";
                    }>;
                    modelSlug: z.ZodString;
                    modelName: z.ZodString;
                }, z.core.$strip>>;
                schedule: z.ZodNullable<z.ZodObject<{
                    id: z.ZodNumber;
                    personId: z.ZodNumber;
                    pageId: z.ZodNullable<z.ZodNumber>;
                    pageLabel: z.ZodNullable<z.ZodString>;
                    startMinute: z.ZodNumber;
                    endMinute: z.ZodNumber;
                    start: z.ZodString;
                    end: z.ZodString;
                    weekdays: z.ZodNullable<z.ZodArray<z.ZodEnum<{
                        mon: "mon";
                        tue: "tue";
                        wed: "wed";
                        thu: "thu";
                        fri: "fri";
                        sat: "sat";
                        sun: "sun";
                    }>>>;
                    validFrom: z.ZodNullable<z.ZodString>;
                    validTo: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                pageSchedules: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    personId: z.ZodNumber;
                    pageId: z.ZodNullable<z.ZodNumber>;
                    pageLabel: z.ZodNullable<z.ZodString>;
                    startMinute: z.ZodNumber;
                    endMinute: z.ZodNumber;
                    start: z.ZodString;
                    end: z.ZodString;
                    weekdays: z.ZodNullable<z.ZodArray<z.ZodEnum<{
                        mon: "mon";
                        tue: "tue";
                        wed: "wed";
                        thu: "thu";
                        fri: "fri";
                        sat: "sat";
                        sun: "sun";
                    }>>>;
                    validFrom: z.ZodNullable<z.ZodString>;
                    validTo: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                scheduleSlots: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    personId: z.ZodNumber;
                    pageId: z.ZodNullable<z.ZodNumber>;
                    pageLabel: z.ZodNullable<z.ZodString>;
                    startMinute: z.ZodNumber;
                    endMinute: z.ZodNumber;
                    start: z.ZodString;
                    end: z.ZodString;
                    weekdays: z.ZodNullable<z.ZodArray<z.ZodEnum<{
                        mon: "mon";
                        tue: "tue";
                        wed: "wed";
                        thu: "thu";
                        fri: "fri";
                        sat: "sat";
                        sun: "sun";
                    }>>>;
                    validFrom: z.ZodNullable<z.ZodString>;
                    validTo: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                leaves: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    from: z.ZodString;
                    to: z.ZodString;
                }, z.core.$strip>>>;
                rights: z.ZodArray<z.ZodObject<{
                    right: z.ZodEnum<{
                        customs_lead: "customs_lead";
                        records_customs: "records_customs";
                        submits_shift: "submits_shift";
                        sees_own_pay: "sees_own_pay";
                        reviews_shift_reports: "reviews_shift_reports";
                    }>;
                    grantedAt: z.ZodString;
                }, z.core.$strip>>;
                onboarding: z.ZodArray<z.ZodObject<{
                    step: z.ZodString;
                    doneAt: z.ZodNullable<z.ZodString>;
                    note: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                note: z.ZodNullable<z.ZodString>;
                start: z.ZodNullable<z.ZodObject<{
                    newcomer: z.ZodBoolean;
                    signedUp: z.ZodBoolean;
                    steps: z.ZodArray<z.ZodObject<{
                        step: z.ZodEnum<{
                            extension: "extension";
                            pages: "pages";
                            install: "install";
                            activity: "activity";
                            payout: "payout";
                        }>;
                        done: z.ZodBoolean;
                        doneAt: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    done: z.ZodNumber;
                    total: z.ZodNumber;
                    current: z.ZodNullable<z.ZodEnum<{
                        extension: "extension";
                        pages: "pages";
                        install: "install";
                        activity: "activity";
                        payout: "payout";
                    }>>;
                    since: z.ZodNullable<z.ZodString>;
                    stuck: z.ZodBoolean;
                    extension: z.ZodNullable<z.ZodObject<{
                        label: z.ZodString;
                        signedInAt: z.ZodString;
                        active: z.ZodBoolean;
                    }, z.core.$strip>>;
                    pages: z.ZodArray<z.ZodObject<{
                        pageLabel: z.ZodString;
                        platform: z.ZodEnum<{
                            fansly: "fansly";
                            onlyfans: "onlyfans";
                            telegram: "telegram";
                        }>;
                        modelName: z.ZodString;
                    }, z.core.$strip>>;
                    firstActivity: z.ZodNullable<z.ZodObject<{
                        at: z.ZodString;
                        pageLabel: z.ZodString;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
                updatedAt: z.ZodString;
            }, z.core.$strip>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "custom.board": {
        readonly args: z.ZodObject<{
            pageLabel: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            viewer: z.ZodObject<{
                lead: z.ZodBoolean;
                owner: z.ZodBoolean;
                name: z.ZodNullable<z.ZodString>;
                userId: z.ZodNumber;
            }, z.core.$strip>;
            leads: z.ZodArray<z.ZodObject<{
                model: z.ZodString;
                check: z.ZodNullable<z.ZodString>;
                shoot: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            factsOn: z.ZodBoolean;
            orders: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                fan: z.ZodNullable<z.ZodObject<{
                    platform: z.ZodString;
                    fanRef: z.ZodString;
                    username: z.ZodNullable<z.ZodString>;
                    displayName: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                issue: z.ZodNullable<z.ZodObject<{
                    text: z.ZodString;
                    by: z.ZodNullable<z.ZodString>;
                    at: z.ZodString;
                }, z.core.$strip>>;
                fanAskedAt: z.ZodNullable<z.ZodString>;
                sentAt: z.ZodNullable<z.ZodString>;
                stateNote: z.ZodNullable<z.ZodString>;
                deadlineOn: z.ZodNullable<z.ZodString>;
                deadlineDefault: z.ZodBoolean;
                stateAt: z.ZodString;
                facts: z.ZodObject<{
                    paid: z.ZodObject<{
                        value: z.ZodEnum<{
                            unknown: "unknown";
                            conflict: "conflict";
                            yes: "yes";
                            part: "part";
                            no: "no";
                            wait: "wait";
                        }>;
                        note: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                    atModel: z.ZodObject<{
                        value: z.ZodEnum<{
                            unknown: "unknown";
                            conflict: "conflict";
                            yes: "yes";
                            part: "part";
                            no: "no";
                            wait: "wait";
                        }>;
                        note: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                    shot: z.ZodObject<{
                        value: z.ZodEnum<{
                            unknown: "unknown";
                            conflict: "conflict";
                            yes: "yes";
                            part: "part";
                            no: "no";
                            wait: "wait";
                        }>;
                        note: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                    given: z.ZodObject<{
                        value: z.ZodEnum<{
                            unknown: "unknown";
                            conflict: "conflict";
                            yes: "yes";
                            part: "part";
                            no: "no";
                            wait: "wait";
                        }>;
                        note: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>;
                state: z.ZodEnum<{
                    cancelled: "cancelled";
                    paid: "paid";
                    refused: "refused";
                    recorded: "recorded";
                    checked: "checked";
                    at_model: "at_model";
                    partly: "partly";
                    shot: "shot";
                    revision: "revision";
                    given: "given";
                    closed: "closed";
                }>;
                createdAt: z.ZodString;
                payments: z.ZodNumber;
                paidWord: z.ZodNullable<z.ZodObject<{
                    kind: z.ZodEnum<{
                        gift: "gift";
                        off_platform: "off_platform";
                    }>;
                    note: z.ZodNullable<z.ZodString>;
                    by: z.ZodNullable<z.ZodString>;
                    at: z.ZodString;
                }, z.core.$strip>>;
                holdReason: z.ZodNullable<z.ZodString>;
                timer: z.ZodNullable<z.ZodObject<{
                    kind: z.ZodLiteral<"forwarding">;
                    level: z.ZodEnum<{
                        amber: "amber";
                        red: "red";
                    }>;
                    since: z.ZodString;
                }, z.core.$strip>>;
                version: z.ZodNumber;
                reason: z.ZodNullable<z.ZodString>;
                pageLabel: z.ZodNullable<z.ZodString>;
                code: z.ZodString;
                origin: z.ZodEnum<{
                    agent: "agent";
                    workboard: "workboard";
                    extension: "extension";
                    import: "import";
                }>;
                updatedAt: z.ZodString;
                model: z.ZodNullable<z.ZodString>;
                platform: z.ZodNullable<z.ZodString>;
                modelSlug: z.ZodNullable<z.ZodString>;
                priceMills: z.ZodNullable<z.ZodNumber>;
                overdueDays: z.ZodNullable<z.ZodNumber>;
                leader: z.ZodNullable<z.ZodObject<{
                    name: z.ZodNullable<z.ZodString>;
                    phase: z.ZodEnum<{
                        check: "check";
                        shoot: "shoot";
                        give: "give";
                    }>;
                    product: z.ZodEnum<{
                        workboard: "workboard";
                        contentops: "contentops";
                    }>;
                }, z.core.$strip>>;
                what: z.ZodString;
                paidGrossMills: z.ZodNumber;
                paidNetMills: z.ZodNumber;
                buyer: z.ZodNullable<z.ZodString>;
                fanErased: z.ZodBoolean;
                stateWord: z.ZodString;
                stateRef: z.ZodNullable<z.ZodString>;
                givenAt: z.ZodNullable<z.ZodString>;
                givenMessageRef: z.ZodNullable<z.ZodString>;
                givenBy: z.ZodNullable<z.ZodString>;
                acceptedBy: z.ZodNullable<z.ZodString>;
                acceptedByUserId: z.ZodNullable<z.ZodNumber>;
                acceptedByName: z.ZodNullable<z.ZodString>;
                telegramRefs: z.ZodArray<z.ZodString>;
                contentopsRef: z.ZodNullable<z.ZodString>;
                dueLeftDays: z.ZodNullable<z.ZodNumber>;
                move: z.ZodNullable<z.ZodObject<{
                    who: z.ZodNullable<z.ZodString>;
                    whoKind: z.ZodEnum<{
                        owner: "owner";
                        shift: "shift";
                        none: "none";
                        fan: "fan";
                        person: "person";
                        model: "model";
                    }>;
                    userId: z.ZodNullable<z.ZodNumber>;
                    giver: z.ZodNullable<z.ZodEnum<{
                        lead: "lead";
                        taker: "taker";
                    }>>;
                    onShift: z.ZodNullable<z.ZodObject<{
                        userId: z.ZodNumber;
                        name: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    what: z.ZodString;
                }, z.core.$strip>>;
                burning: z.ZodBoolean;
                partsDone: z.ZodArray<z.ZodEnum<{
                    video: "video";
                    photos: "photos";
                }>>;
                openRevisions: z.ZodNumber;
                card: z.ZodOptional<z.ZodObject<{
                    date: z.ZodOptional<z.ZodString>;
                    name: z.ZodOptional<z.ZodString>;
                    price: z.ZodOptional<z.ZodString>;
                    duration: z.ZodOptional<z.ZodString>;
                    task: z.ZodOptional<z.ZodString>;
                    photos: z.ZodOptional<z.ZodString>;
                    clothes: z.ZodOptional<z.ZodString>;
                    face: z.ZodOptional<z.ZodString>;
                    notes: z.ZodOptional<z.ZodString>;
                    urgency: z.ZodOptional<z.ZodString>;
                    deadlineNote: z.ZodOptional<z.ZodString>;
                    attachments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    nameInVideo: z.ZodOptional<z.ZodEnum<{
                        unknown: "unknown";
                        yes: "yes";
                        no: "no";
                    }>>;
                    wantsVideo: z.ZodOptional<z.ZodBoolean>;
                    wantsPhotos: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>>;
                quickActions: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                    at_model: "at_model";
                    given: "given";
                }>>>;
                volume: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            capped: z.ZodBoolean;
            lookalikes: z.ZodArray<z.ZodObject<{
                transactionRef: z.ZodString;
                pageLabel: z.ZodString;
                fan: z.ZodNullable<z.ZodObject<{
                    platform: z.ZodString;
                    fanRef: z.ZodString;
                    username: z.ZodNullable<z.ZodString>;
                    displayName: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                kind: z.ZodEnum<{
                    tier: "tier";
                    tip_note: "tip_note";
                }>;
                detail: z.ZodNullable<z.ZodString>;
                grossMills: z.ZodNumber;
                at: z.ZodString;
            }, z.core.$strip>>;
            verified: z.ZodObject<{
                readerAt: z.ZodNullable<z.ZodString>;
                nightlyAt: z.ZodNullable<z.ZodString>;
                readerStale: z.ZodBoolean;
            }, z.core.$strip>;
            findings: z.ZodObject<{
                open: z.ZodNumber;
                amountMills: z.ZodNumber;
                fans: z.ZodArray<z.ZodString>;
                agentDismissed: z.ZodNumber;
            }, z.core.$strip>;
            changes: z.ZodObject<{
                count: z.ZodNumber;
                newest: z.ZodNullable<z.ZodObject<{
                    id: z.ZodNumber;
                    at: z.ZodString;
                    code: z.ZodString;
                    fan: z.ZodNullable<z.ZodString>;
                    event: z.ZodString;
                    door: z.ZodString;
                    actor: z.ZodNullable<z.ZodString>;
                    changes: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                    undo: z.ZodNullable<z.ZodDiscriminatedUnion<[z.ZodObject<{
                        action: z.ZodLiteral<"unpay">;
                        transactionRef: z.ZodString;
                    }, z.core.$strip>, z.ZodObject<{
                        action: z.ZodLiteral<"ungive">;
                        messageRef: z.ZodString;
                    }, z.core.$strip>, z.ZodObject<{
                        action: z.ZodLiteral<"retract">;
                        retracts: z.ZodString;
                    }, z.core.$strip>, z.ZodObject<{
                        action: z.ZodLiteral<"deadline">;
                        deadlineOn: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>], "action">>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            done: z.ZodObject<{
                given: z.ZodNumber;
                closed: z.ZodNumber;
            }, z.core.$strip>;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "custom.show": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            order: z.ZodObject<{
                id: z.ZodNumber;
                code: z.ZodString;
                pageLabel: z.ZodNullable<z.ZodString>;
                platform: z.ZodNullable<z.ZodString>;
                model: z.ZodNullable<z.ZodString>;
                modelSlug: z.ZodNullable<z.ZodString>;
                fan: z.ZodNullable<z.ZodObject<{
                    platform: z.ZodString;
                    fanRef: z.ZodString;
                    username: z.ZodNullable<z.ZodString>;
                    displayName: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                buyer: z.ZodNullable<z.ZodString>;
                fanErased: z.ZodBoolean;
                card: z.ZodObject<{
                    date: z.ZodOptional<z.ZodString>;
                    name: z.ZodOptional<z.ZodString>;
                    price: z.ZodOptional<z.ZodString>;
                    duration: z.ZodOptional<z.ZodString>;
                    task: z.ZodOptional<z.ZodString>;
                    photos: z.ZodOptional<z.ZodString>;
                    clothes: z.ZodOptional<z.ZodString>;
                    face: z.ZodOptional<z.ZodString>;
                    notes: z.ZodOptional<z.ZodString>;
                    urgency: z.ZodOptional<z.ZodString>;
                    deadlineNote: z.ZodOptional<z.ZodString>;
                    attachments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    nameInVideo: z.ZodOptional<z.ZodEnum<{
                        unknown: "unknown";
                        yes: "yes";
                        no: "no";
                    }>>;
                    wantsVideo: z.ZodOptional<z.ZodBoolean>;
                    wantsPhotos: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>;
                what: z.ZodString;
                deadlineOn: z.ZodNullable<z.ZodString>;
                state: z.ZodEnum<{
                    cancelled: "cancelled";
                    paid: "paid";
                    refused: "refused";
                    recorded: "recorded";
                    checked: "checked";
                    at_model: "at_model";
                    partly: "partly";
                    shot: "shot";
                    revision: "revision";
                    given: "given";
                    closed: "closed";
                }>;
                stateWord: z.ZodString;
                leader: z.ZodNullable<z.ZodObject<{
                    name: z.ZodNullable<z.ZodString>;
                    phase: z.ZodEnum<{
                        check: "check";
                        shoot: "shoot";
                        give: "give";
                    }>;
                    product: z.ZodEnum<{
                        workboard: "workboard";
                        contentops: "contentops";
                    }>;
                }, z.core.$strip>>;
                stateAt: z.ZodString;
                stateNote: z.ZodNullable<z.ZodString>;
                stateRef: z.ZodNullable<z.ZodString>;
                paidGrossMills: z.ZodNumber;
                paidNetMills: z.ZodNumber;
                payments: z.ZodNumber;
                givenAt: z.ZodNullable<z.ZodString>;
                givenMessageRef: z.ZodNullable<z.ZodString>;
                givenBy: z.ZodNullable<z.ZodString>;
                acceptedBy: z.ZodNullable<z.ZodString>;
                acceptedByUserId: z.ZodNullable<z.ZodNumber>;
                acceptedByName: z.ZodNullable<z.ZodString>;
                telegramRefs: z.ZodArray<z.ZodString>;
                contentopsRef: z.ZodNullable<z.ZodString>;
                origin: z.ZodEnum<{
                    agent: "agent";
                    workboard: "workboard";
                    extension: "extension";
                    import: "import";
                }>;
                overdueDays: z.ZodNullable<z.ZodNumber>;
                dueLeftDays: z.ZodNullable<z.ZodNumber>;
                deadlineDefault: z.ZodBoolean;
                facts: z.ZodObject<{
                    paid: z.ZodObject<{
                        value: z.ZodEnum<{
                            unknown: "unknown";
                            conflict: "conflict";
                            yes: "yes";
                            part: "part";
                            no: "no";
                            wait: "wait";
                        }>;
                        note: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                    atModel: z.ZodObject<{
                        value: z.ZodEnum<{
                            unknown: "unknown";
                            conflict: "conflict";
                            yes: "yes";
                            part: "part";
                            no: "no";
                            wait: "wait";
                        }>;
                        note: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                    shot: z.ZodObject<{
                        value: z.ZodEnum<{
                            unknown: "unknown";
                            conflict: "conflict";
                            yes: "yes";
                            part: "part";
                            no: "no";
                            wait: "wait";
                        }>;
                        note: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                    given: z.ZodObject<{
                        value: z.ZodEnum<{
                            unknown: "unknown";
                            conflict: "conflict";
                            yes: "yes";
                            part: "part";
                            no: "no";
                            wait: "wait";
                        }>;
                        note: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>;
                priceMills: z.ZodNullable<z.ZodNumber>;
                paidWord: z.ZodNullable<z.ZodObject<{
                    kind: z.ZodEnum<{
                        gift: "gift";
                        off_platform: "off_platform";
                    }>;
                    note: z.ZodNullable<z.ZodString>;
                    by: z.ZodNullable<z.ZodString>;
                    at: z.ZodString;
                }, z.core.$strip>>;
                holdReason: z.ZodNullable<z.ZodString>;
                issue: z.ZodNullable<z.ZodObject<{
                    text: z.ZodString;
                    by: z.ZodNullable<z.ZodString>;
                    at: z.ZodString;
                }, z.core.$strip>>;
                fanAskedAt: z.ZodNullable<z.ZodString>;
                sentAt: z.ZodNullable<z.ZodString>;
                move: z.ZodNullable<z.ZodObject<{
                    who: z.ZodNullable<z.ZodString>;
                    whoKind: z.ZodEnum<{
                        owner: "owner";
                        shift: "shift";
                        none: "none";
                        fan: "fan";
                        person: "person";
                        model: "model";
                    }>;
                    userId: z.ZodNullable<z.ZodNumber>;
                    giver: z.ZodNullable<z.ZodEnum<{
                        lead: "lead";
                        taker: "taker";
                    }>>;
                    onShift: z.ZodNullable<z.ZodObject<{
                        userId: z.ZodNumber;
                        name: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    what: z.ZodString;
                }, z.core.$strip>>;
                burning: z.ZodBoolean;
                reason: z.ZodNullable<z.ZodString>;
                timer: z.ZodNullable<z.ZodObject<{
                    kind: z.ZodLiteral<"forwarding">;
                    level: z.ZodEnum<{
                        amber: "amber";
                        red: "red";
                    }>;
                    since: z.ZodString;
                }, z.core.$strip>>;
                partsDone: z.ZodArray<z.ZodEnum<{
                    video: "video";
                    photos: "photos";
                }>>;
                openRevisions: z.ZodNumber;
                version: z.ZodNumber;
                createdAt: z.ZodString;
                updatedAt: z.ZodString;
            }, z.core.$strip>;
            cardText: z.ZodString;
            sourceText: z.ZodNullable<z.ZodString>;
            conversationRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            messages: z.ZodArray<z.ZodObject<{
                telegramRef: z.ZodNullable<z.ZodString>;
                eventRef: z.ZodNullable<z.ZodString>;
                ordinal: z.ZodNumber;
                kind: z.ZodEnum<{
                    revision: "revision";
                    delivery: "delivery";
                    repost: "repost";
                    confirmation: "confirmation";
                    note: "note";
                }>;
                part: z.ZodNullable<z.ZodEnum<{
                    video: "video";
                    photos: "photos";
                }>>;
                complete: z.ZodNullable<z.ZodBoolean>;
                at: z.ZodNullable<z.ZodString>;
                author: z.ZodNullable<z.ZodString>;
                excerpt: z.ZodNullable<z.ZodString>;
                doneAt: z.ZodNullable<z.ZodString>;
                retractedAt: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            payments: z.ZodArray<z.ZodObject<{
                transactionRef: z.ZodString;
                kind: z.ZodString;
                grossMills: z.ZodNumber;
                netMills: z.ZodNumber;
                at: z.ZodString;
                note: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            paymentSuggestions: z.ZodArray<z.ZodObject<{
                transactionRef: z.ZodString;
                kind: z.ZodString;
                grossMills: z.ZodNumber;
                netMills: z.ZodNumber;
                at: z.ZodString;
                note: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            deliverySuggestions: z.ZodArray<z.ZodObject<{
                messageRef: z.ZodString;
                at: z.ZodString;
                mediaCount: z.ZodNumber;
                priceMills: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strip>>;
            history: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                at: z.ZodString;
                event: z.ZodString;
                actor: z.ZodNullable<z.ZodString>;
                onBehalfOf: z.ZodNullable<z.ZodString>;
                door: z.ZodString;
                changes: z.ZodRecord<z.ZodString, z.ZodUnknown>;
            }, z.core.$strip>>;
            actions: z.ZodArray<z.ZodEnum<{
                payment: "payment";
                refused: "refused";
                checked: "checked";
                at_model: "at_model";
                partly: "partly";
                shot: "shot";
                revision: "revision";
                given: "given";
                edit: "edit";
                deadline: "deadline";
                fan: "fan";
                card: "card";
                unpay: "unpay";
                ungive: "ungive";
                retract: "retract";
                close: "close";
                cancel: "cancel";
                hold: "hold";
                unhold: "unhold";
                issue_clear: "issue_clear";
                paid_word: "paid_word";
                fan_asked_clear: "fan_asked_clear";
                accepted_by: "accepted_by";
            }>>;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "custom.step": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
            step: z.ZodType<OwnerCustomStep, unknown, z.core.$ZodTypeInternals<OwnerCustomStep, unknown>>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            changed: z.ZodBoolean;
            detail: z.ZodObject<{
                order: z.ZodObject<{
                    id: z.ZodNumber;
                    code: z.ZodString;
                    pageLabel: z.ZodNullable<z.ZodString>;
                    platform: z.ZodNullable<z.ZodString>;
                    model: z.ZodNullable<z.ZodString>;
                    modelSlug: z.ZodNullable<z.ZodString>;
                    fan: z.ZodNullable<z.ZodObject<{
                        platform: z.ZodString;
                        fanRef: z.ZodString;
                        username: z.ZodNullable<z.ZodString>;
                        displayName: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                    buyer: z.ZodNullable<z.ZodString>;
                    fanErased: z.ZodBoolean;
                    card: z.ZodObject<{
                        date: z.ZodOptional<z.ZodString>;
                        name: z.ZodOptional<z.ZodString>;
                        price: z.ZodOptional<z.ZodString>;
                        duration: z.ZodOptional<z.ZodString>;
                        task: z.ZodOptional<z.ZodString>;
                        photos: z.ZodOptional<z.ZodString>;
                        clothes: z.ZodOptional<z.ZodString>;
                        face: z.ZodOptional<z.ZodString>;
                        notes: z.ZodOptional<z.ZodString>;
                        urgency: z.ZodOptional<z.ZodString>;
                        deadlineNote: z.ZodOptional<z.ZodString>;
                        attachments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        nameInVideo: z.ZodOptional<z.ZodEnum<{
                            unknown: "unknown";
                            yes: "yes";
                            no: "no";
                        }>>;
                        wantsVideo: z.ZodOptional<z.ZodBoolean>;
                        wantsPhotos: z.ZodOptional<z.ZodNumber>;
                    }, z.core.$strict>;
                    what: z.ZodString;
                    deadlineOn: z.ZodNullable<z.ZodString>;
                    state: z.ZodEnum<{
                        cancelled: "cancelled";
                        paid: "paid";
                        refused: "refused";
                        recorded: "recorded";
                        checked: "checked";
                        at_model: "at_model";
                        partly: "partly";
                        shot: "shot";
                        revision: "revision";
                        given: "given";
                        closed: "closed";
                    }>;
                    stateWord: z.ZodString;
                    leader: z.ZodNullable<z.ZodObject<{
                        name: z.ZodNullable<z.ZodString>;
                        phase: z.ZodEnum<{
                            check: "check";
                            shoot: "shoot";
                            give: "give";
                        }>;
                        product: z.ZodEnum<{
                            workboard: "workboard";
                            contentops: "contentops";
                        }>;
                    }, z.core.$strip>>;
                    stateAt: z.ZodString;
                    stateNote: z.ZodNullable<z.ZodString>;
                    stateRef: z.ZodNullable<z.ZodString>;
                    paidGrossMills: z.ZodNumber;
                    paidNetMills: z.ZodNumber;
                    payments: z.ZodNumber;
                    givenAt: z.ZodNullable<z.ZodString>;
                    givenMessageRef: z.ZodNullable<z.ZodString>;
                    givenBy: z.ZodNullable<z.ZodString>;
                    acceptedBy: z.ZodNullable<z.ZodString>;
                    acceptedByUserId: z.ZodNullable<z.ZodNumber>;
                    acceptedByName: z.ZodNullable<z.ZodString>;
                    telegramRefs: z.ZodArray<z.ZodString>;
                    contentopsRef: z.ZodNullable<z.ZodString>;
                    origin: z.ZodEnum<{
                        agent: "agent";
                        workboard: "workboard";
                        extension: "extension";
                        import: "import";
                    }>;
                    overdueDays: z.ZodNullable<z.ZodNumber>;
                    dueLeftDays: z.ZodNullable<z.ZodNumber>;
                    deadlineDefault: z.ZodBoolean;
                    facts: z.ZodObject<{
                        paid: z.ZodObject<{
                            value: z.ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                yes: "yes";
                                part: "part";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: z.ZodOptional<z.ZodString>;
                        }, z.core.$strip>;
                        atModel: z.ZodObject<{
                            value: z.ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                yes: "yes";
                                part: "part";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: z.ZodOptional<z.ZodString>;
                        }, z.core.$strip>;
                        shot: z.ZodObject<{
                            value: z.ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                yes: "yes";
                                part: "part";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: z.ZodOptional<z.ZodString>;
                        }, z.core.$strip>;
                        given: z.ZodObject<{
                            value: z.ZodEnum<{
                                unknown: "unknown";
                                conflict: "conflict";
                                yes: "yes";
                                part: "part";
                                no: "no";
                                wait: "wait";
                            }>;
                            note: z.ZodOptional<z.ZodString>;
                        }, z.core.$strip>;
                    }, z.core.$strip>;
                    priceMills: z.ZodNullable<z.ZodNumber>;
                    paidWord: z.ZodNullable<z.ZodObject<{
                        kind: z.ZodEnum<{
                            gift: "gift";
                            off_platform: "off_platform";
                        }>;
                        note: z.ZodNullable<z.ZodString>;
                        by: z.ZodNullable<z.ZodString>;
                        at: z.ZodString;
                    }, z.core.$strip>>;
                    holdReason: z.ZodNullable<z.ZodString>;
                    issue: z.ZodNullable<z.ZodObject<{
                        text: z.ZodString;
                        by: z.ZodNullable<z.ZodString>;
                        at: z.ZodString;
                    }, z.core.$strip>>;
                    fanAskedAt: z.ZodNullable<z.ZodString>;
                    sentAt: z.ZodNullable<z.ZodString>;
                    move: z.ZodNullable<z.ZodObject<{
                        who: z.ZodNullable<z.ZodString>;
                        whoKind: z.ZodEnum<{
                            owner: "owner";
                            shift: "shift";
                            none: "none";
                            fan: "fan";
                            person: "person";
                            model: "model";
                        }>;
                        userId: z.ZodNullable<z.ZodNumber>;
                        giver: z.ZodNullable<z.ZodEnum<{
                            lead: "lead";
                            taker: "taker";
                        }>>;
                        onShift: z.ZodNullable<z.ZodObject<{
                            userId: z.ZodNumber;
                            name: z.ZodNullable<z.ZodString>;
                        }, z.core.$strip>>;
                        what: z.ZodString;
                    }, z.core.$strip>>;
                    burning: z.ZodBoolean;
                    reason: z.ZodNullable<z.ZodString>;
                    timer: z.ZodNullable<z.ZodObject<{
                        kind: z.ZodLiteral<"forwarding">;
                        level: z.ZodEnum<{
                            amber: "amber";
                            red: "red";
                        }>;
                        since: z.ZodString;
                    }, z.core.$strip>>;
                    partsDone: z.ZodArray<z.ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    openRevisions: z.ZodNumber;
                    version: z.ZodNumber;
                    createdAt: z.ZodString;
                    updatedAt: z.ZodString;
                }, z.core.$strip>;
                cardText: z.ZodString;
                sourceText: z.ZodNullable<z.ZodString>;
                conversationRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                messages: z.ZodArray<z.ZodObject<{
                    telegramRef: z.ZodNullable<z.ZodString>;
                    eventRef: z.ZodNullable<z.ZodString>;
                    ordinal: z.ZodNumber;
                    kind: z.ZodEnum<{
                        revision: "revision";
                        delivery: "delivery";
                        repost: "repost";
                        confirmation: "confirmation";
                        note: "note";
                    }>;
                    part: z.ZodNullable<z.ZodEnum<{
                        video: "video";
                        photos: "photos";
                    }>>;
                    complete: z.ZodNullable<z.ZodBoolean>;
                    at: z.ZodNullable<z.ZodString>;
                    author: z.ZodNullable<z.ZodString>;
                    excerpt: z.ZodNullable<z.ZodString>;
                    doneAt: z.ZodNullable<z.ZodString>;
                    retractedAt: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                payments: z.ZodArray<z.ZodObject<{
                    transactionRef: z.ZodString;
                    kind: z.ZodString;
                    grossMills: z.ZodNumber;
                    netMills: z.ZodNumber;
                    at: z.ZodString;
                    note: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                paymentSuggestions: z.ZodArray<z.ZodObject<{
                    transactionRef: z.ZodString;
                    kind: z.ZodString;
                    grossMills: z.ZodNumber;
                    netMills: z.ZodNumber;
                    at: z.ZodString;
                    note: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                deliverySuggestions: z.ZodArray<z.ZodObject<{
                    messageRef: z.ZodString;
                    at: z.ZodString;
                    mediaCount: z.ZodNumber;
                    priceMills: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strip>>;
                history: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    at: z.ZodString;
                    event: z.ZodString;
                    actor: z.ZodNullable<z.ZodString>;
                    onBehalfOf: z.ZodNullable<z.ZodString>;
                    door: z.ZodString;
                    changes: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                }, z.core.$strip>>;
                actions: z.ZodArray<z.ZodEnum<{
                    payment: "payment";
                    refused: "refused";
                    checked: "checked";
                    at_model: "at_model";
                    partly: "partly";
                    shot: "shot";
                    revision: "revision";
                    given: "given";
                    edit: "edit";
                    deadline: "deadline";
                    fan: "fan";
                    card: "card";
                    unpay: "unpay";
                    ungive: "ungive";
                    retract: "retract";
                    close: "close";
                    cancel: "cancel";
                    hold: "hold";
                    unhold: "unhold";
                    issue_clear: "issue_clear";
                    paid_word: "paid_word";
                    fan_asked_clear: "fan_asked_clear";
                    accepted_by: "accepted_by";
                }>>;
                serverNow: z.ZodString;
            }, z.core.$strip>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "customFinding.list": {
        readonly args: z.ZodObject<{}, z.core.$strict>;
        readonly result: z.ZodObject<{
            findings: z.ZodArray<z.ZodObject<{
                review: z.ZodOptional<z.ZodObject<{
                    verdict: z.ZodEnum<{
                        order: "order";
                        waiting: "waiting";
                        delivery: "delivery";
                        lead: "lead";
                        reply: "reply";
                        unclear: "unclear";
                    }>;
                    at: z.ZodString;
                    proofAt: z.ZodNullable<z.ZodString>;
                    proof: z.ZodNullable<z.ZodString>;
                    code: z.ZodNullable<z.ZodString>;
                    file: z.ZodOptional<z.ZodObject<{
                        at: z.ZodString;
                        caption: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
                id: z.ZodNumber;
                source: z.ZodEnum<{
                    sale: "sale";
                    fan_chat: "fan_chat";
                    work_chat: "work_chat";
                    model_group: "model_group";
                    shift_report: "shift_report";
                }>;
                ref: z.ZodString;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodNullable<z.ZodObject<{
                    platform: z.ZodString;
                    fanRef: z.ZodString;
                    username: z.ZodNullable<z.ZodString>;
                    displayName: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                amountMills: z.ZodNullable<z.ZodNumber>;
                quote: z.ZodNullable<z.ZodString>;
                happenedAt: z.ZodString;
                status: z.ZodEnum<{
                    recorded: "recorded";
                    open: "open";
                    linked: "linked";
                    dismissed: "dismissed";
                }>;
                orderCode: z.ZodNullable<z.ZodString>;
                dismissReason: z.ZodNullable<z.ZodEnum<{
                    not_custom: "not_custom";
                    sexting: "sexting";
                    unused: "unused";
                    duplicate: "duplicate";
                    test: "test";
                    not_asked: "not_asked";
                    delivered: "delivered";
                    not_agreed: "not_agreed";
                }>>;
                resolvedAt: z.ZodNullable<z.ZodString>;
                resolvedByAgent: z.ZodNullable<z.ZodString>;
                createdAt: z.ZodString;
            }, z.core.$strip>>;
            dismissedByAgent: z.ZodArray<z.ZodObject<{
                review: z.ZodOptional<z.ZodObject<{
                    verdict: z.ZodEnum<{
                        order: "order";
                        waiting: "waiting";
                        delivery: "delivery";
                        lead: "lead";
                        reply: "reply";
                        unclear: "unclear";
                    }>;
                    at: z.ZodString;
                    proofAt: z.ZodNullable<z.ZodString>;
                    proof: z.ZodNullable<z.ZodString>;
                    code: z.ZodNullable<z.ZodString>;
                    file: z.ZodOptional<z.ZodObject<{
                        at: z.ZodString;
                        caption: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
                id: z.ZodNumber;
                source: z.ZodEnum<{
                    sale: "sale";
                    fan_chat: "fan_chat";
                    work_chat: "work_chat";
                    model_group: "model_group";
                    shift_report: "shift_report";
                }>;
                ref: z.ZodString;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodNullable<z.ZodObject<{
                    platform: z.ZodString;
                    fanRef: z.ZodString;
                    username: z.ZodNullable<z.ZodString>;
                    displayName: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                amountMills: z.ZodNullable<z.ZodNumber>;
                quote: z.ZodNullable<z.ZodString>;
                happenedAt: z.ZodString;
                status: z.ZodEnum<{
                    recorded: "recorded";
                    open: "open";
                    linked: "linked";
                    dismissed: "dismissed";
                }>;
                orderCode: z.ZodNullable<z.ZodString>;
                dismissReason: z.ZodNullable<z.ZodEnum<{
                    not_custom: "not_custom";
                    sexting: "sexting";
                    unused: "unused";
                    duplicate: "duplicate";
                    test: "test";
                    not_asked: "not_asked";
                    delivered: "delivered";
                    not_agreed: "not_agreed";
                }>>;
                resolvedAt: z.ZodNullable<z.ZodString>;
                resolvedByAgent: z.ZodNullable<z.ZodString>;
                createdAt: z.ZodString;
            }, z.core.$strip>>;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "customFinding.answer": {
        readonly args: z.ZodObject<{
            findingId: z.ZodNumber;
            step: z.ZodType<OwnerCustomFindingStep, unknown, z.core.$ZodTypeInternals<OwnerCustomFindingStep, unknown>>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            finding: z.ZodObject<{
                review: z.ZodOptional<z.ZodObject<{
                    verdict: z.ZodEnum<{
                        order: "order";
                        waiting: "waiting";
                        delivery: "delivery";
                        lead: "lead";
                        reply: "reply";
                        unclear: "unclear";
                    }>;
                    at: z.ZodString;
                    proofAt: z.ZodNullable<z.ZodString>;
                    proof: z.ZodNullable<z.ZodString>;
                    code: z.ZodNullable<z.ZodString>;
                    file: z.ZodOptional<z.ZodObject<{
                        at: z.ZodString;
                        caption: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
                id: z.ZodNumber;
                source: z.ZodEnum<{
                    sale: "sale";
                    fan_chat: "fan_chat";
                    work_chat: "work_chat";
                    model_group: "model_group";
                    shift_report: "shift_report";
                }>;
                ref: z.ZodString;
                pageLabel: z.ZodNullable<z.ZodString>;
                fan: z.ZodNullable<z.ZodObject<{
                    platform: z.ZodString;
                    fanRef: z.ZodString;
                    username: z.ZodNullable<z.ZodString>;
                    displayName: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                amountMills: z.ZodNullable<z.ZodNumber>;
                quote: z.ZodNullable<z.ZodString>;
                happenedAt: z.ZodString;
                status: z.ZodEnum<{
                    recorded: "recorded";
                    open: "open";
                    linked: "linked";
                    dismissed: "dismissed";
                }>;
                orderCode: z.ZodNullable<z.ZodString>;
                dismissReason: z.ZodNullable<z.ZodEnum<{
                    not_custom: "not_custom";
                    sexting: "sexting";
                    unused: "unused";
                    duplicate: "duplicate";
                    test: "test";
                    not_asked: "not_asked";
                    delivered: "delivered";
                    not_agreed: "not_agreed";
                }>>;
                resolvedAt: z.ZodNullable<z.ZodString>;
                resolvedByAgent: z.ZodNullable<z.ZodString>;
                createdAt: z.ZodString;
            }, z.core.$strip>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "matter.list": {
        readonly args: z.ZodObject<{
            view: z.ZodOptional<z.ZodLiteral<"inbox">>;
            state: z.ZodDefault<z.ZodEnum<{
                closed: "closed";
                open: "open";
            }>>;
            kind: z.ZodOptional<z.ZodString>;
            pageLabel: z.ZodOptional<z.ZodString>;
            limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            matters: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                key: z.ZodString;
                kind: z.ZodString;
                source: z.ZodEnum<{
                    agent: "agent";
                    contentops: "contentops";
                    ledger: "ledger";
                    person: "person";
                    server: "server";
                }>;
                state: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                }>;
                closedHow: z.ZodNullable<z.ZodEnum<{
                    withdrawn: "withdrawn";
                    resolved: "resolved";
                    cause_gone: "cause_gone";
                }>>;
                title: z.ZodString;
                object: z.ZodNullable<z.ZodObject<{
                    type: z.ZodString;
                    id: z.ZodString;
                }, z.core.$strip>>;
                pageLabels: z.ZodArray<z.ZodString>;
                owner: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"user">;
                    userId: z.ZodNumber;
                    username: z.ZodString;
                    displayName: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>, z.ZodObject<{
                    kind: z.ZodLiteral<"role">;
                    role: z.ZodEnum<{
                        owner: "owner";
                        team_lead: "team_lead";
                        chatter: "chatter";
                    }>;
                }, z.core.$strip>], "kind">;
                watcherUserIds: z.ZodArray<z.ZodNumber>;
                mine: z.ZodBoolean;
                money: z.ZodBoolean;
                evidence: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                link: z.ZodNullable<z.ZodString>;
                openedAt: z.ZodString;
                lastSeenAt: z.ZodString;
                closedAt: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            kinds: z.ZodArray<z.ZodObject<{
                kind: z.ZodString;
                open: z.ZodNumber;
                checked: z.ZodEnum<{
                    yes: "yes";
                    no: "no";
                    not_mirrored: "not_mirrored";
                }>;
                checkedAt: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "matter.close": {
        readonly args: z.ZodObject<{
            key: z.ZodString;
            how: z.ZodEnum<{
                withdrawn: "withdrawn";
                resolved: "resolved";
                cause_gone: "cause_gone";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            matter: z.ZodObject<{
                id: z.ZodNumber;
                key: z.ZodString;
                kind: z.ZodString;
                state: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                }>;
                closedHow: z.ZodNullable<z.ZodEnum<{
                    withdrawn: "withdrawn";
                    resolved: "resolved";
                    cause_gone: "cause_gone";
                }>>;
            }, z.core.$strip>;
            transition: z.ZodEnum<{
                closed: "closed";
                unchanged: "unchanged";
            }>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "matter.comment": {
        readonly args: z.ZodObject<{
            key: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            matter: z.ZodObject<{
                id: z.ZodNumber;
                key: z.ZodString;
                kind: z.ZodString;
                state: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                }>;
                closedHow: z.ZodNullable<z.ZodEnum<{
                    withdrawn: "withdrawn";
                    resolved: "resolved";
                    cause_gone: "cause_gone";
                }>>;
            }, z.core.$strip>;
            eventId: z.ZodNumber;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "learn.list": {
        readonly args: z.ZodObject<{}, z.core.$strict>;
        readonly result: z.ZodObject<{
            pages: z.ZodArray<z.ZodObject<{
                slug: z.ZodString;
                title: z.ZodString;
                section: z.ZodEnum<{
                    system: "system";
                    content: "content";
                    traffic: "traffic";
                    team: "team";
                    learn: "learn";
                }>;
                teamLeads: z.ZodBoolean;
                validHours: z.ZodNullable<z.ZodNumber>;
                version: z.ZodNumber;
                publishedAt: z.ZodString;
                publishedBy: z.ZodNullable<z.ZodObject<{
                    agentKeyId: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>>;
                bytes: z.ZodNumber;
                staleAt: z.ZodNullable<z.ZodString>;
                stale: z.ZodBoolean;
                approved: z.ZodBoolean;
            }, z.core.$strip>>;
            canApprove: z.ZodBoolean;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "learn.show": {
        readonly args: z.ZodObject<{
            slug: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            page: z.ZodObject<{
                slug: z.ZodString;
                title: z.ZodString;
                section: z.ZodEnum<{
                    system: "system";
                    content: "content";
                    traffic: "traffic";
                    team: "team";
                    learn: "learn";
                }>;
                teamLeads: z.ZodBoolean;
                validHours: z.ZodNullable<z.ZodNumber>;
                version: z.ZodNumber;
                publishedAt: z.ZodString;
                publishedBy: z.ZodNullable<z.ZodObject<{
                    agentKeyId: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>>;
                bytes: z.ZodNumber;
                staleAt: z.ZodNullable<z.ZodString>;
                stale: z.ZodBoolean;
                approved: z.ZodBoolean;
                body: z.ZodString;
            }, z.core.$strip>;
            canApprove: z.ZodBoolean;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "learn.approve": {
        readonly args: z.ZodObject<{
            slug: z.ZodString;
            approved: z.ZodBoolean;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            page: z.ZodObject<{
                slug: z.ZodString;
                title: z.ZodString;
                section: z.ZodEnum<{
                    system: "system";
                    content: "content";
                    traffic: "traffic";
                    team: "team";
                    learn: "learn";
                }>;
                teamLeads: z.ZodBoolean;
                validHours: z.ZodNullable<z.ZodNumber>;
                version: z.ZodNumber;
                publishedAt: z.ZodString;
                publishedBy: z.ZodNullable<z.ZodObject<{
                    agentKeyId: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>>;
                bytes: z.ZodNumber;
                staleAt: z.ZodNullable<z.ZodString>;
                stale: z.ZodBoolean;
                approved: z.ZodBoolean;
            }, z.core.$strip>;
            savedAt: z.ZodString;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "swap.list": {
        readonly args: z.ZodObject<{}, z.core.$strict>;
        readonly result: z.ZodObject<{
            swaps: z.ZodArray<z.ZodObject<{
                date: z.ZodString;
                pages: z.ZodArray<z.ZodString>;
                start: z.ZodString;
                end: z.ZodString;
                absent: z.ZodObject<{
                    code: z.ZodString;
                    name: z.ZodString;
                }, z.core.$strip>;
                cover: z.ZodObject<{
                    code: z.ZodString;
                    name: z.ZodString;
                }, z.core.$strip>;
                approved: z.ZodBoolean;
                revoked: z.ZodBoolean;
                canRevoke: z.ZodBoolean;
                questionId: z.ZodNumber;
            }, z.core.$strip>>;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "swap.approve": {
        readonly args: z.ZodObject<{
            questionId: z.ZodNumber;
            text: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            question: z.ZodObject<{
                id: z.ZodNumber;
                kind: z.ZodEnum<{
                    schedule: "schedule";
                    late: "late";
                    discount_over_50: "discount_over_50";
                    free_paid: "free_paid";
                    custom_price: "custom_price";
                    whale_terms: "whale_terms";
                    swap: "swap";
                }>;
                text: z.ZodString;
                pageLabel: z.ZodString;
                fan: z.ZodNullable<z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                asker: z.ZodObject<{
                    userId: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>;
                decider: z.ZodObject<{
                    kind: z.ZodEnum<{
                        owner: "owner";
                        team_lead: "team_lead";
                    }>;
                    name: z.ZodString;
                }, z.core.$strip>;
                door: z.ZodEnum<{
                    workboard: "workboard";
                    extension: "extension";
                }>;
                askedAt: z.ZodString;
                state: z.ZodEnum<{
                    withdrawn: "withdrawn";
                    open: "open";
                    answered: "answered";
                }>;
                answer: z.ZodNullable<z.ZodEnum<{
                    yes: "yes";
                    no: "no";
                }>>;
                answerText: z.ZodNullable<z.ZodString>;
                answeredBy: z.ZodNullable<z.ZodString>;
                answeredAt: z.ZodNullable<z.ZodString>;
                seen: z.ZodBoolean;
                canAnswer: z.ZodBoolean;
                mine: z.ZodBoolean;
                swap: z.ZodNullable<z.ZodObject<{
                    date: z.ZodString;
                    pages: z.ZodArray<z.ZodString>;
                    start: z.ZodString;
                    end: z.ZodString;
                    absent: z.ZodObject<{
                        code: z.ZodString;
                        name: z.ZodString;
                    }, z.core.$strip>;
                    cover: z.ZodObject<{
                        code: z.ZodString;
                        name: z.ZodString;
                    }, z.core.$strip>;
                    approved: z.ZodBoolean;
                    revoked: z.ZodBoolean;
                    canRevoke: z.ZodBoolean;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            savedAt: z.ZodString;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "swap.revoke": {
        readonly args: z.ZodObject<{
            questionId: z.ZodNumber;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            question: z.ZodObject<{
                id: z.ZodNumber;
                kind: z.ZodEnum<{
                    schedule: "schedule";
                    late: "late";
                    discount_over_50: "discount_over_50";
                    free_paid: "free_paid";
                    custom_price: "custom_price";
                    whale_terms: "whale_terms";
                    swap: "swap";
                }>;
                text: z.ZodString;
                pageLabel: z.ZodString;
                fan: z.ZodNullable<z.ZodObject<{
                    fanRef: z.ZodNullable<z.ZodString>;
                    name: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                asker: z.ZodObject<{
                    userId: z.ZodNumber;
                    name: z.ZodString;
                }, z.core.$strip>;
                decider: z.ZodObject<{
                    kind: z.ZodEnum<{
                        owner: "owner";
                        team_lead: "team_lead";
                    }>;
                    name: z.ZodString;
                }, z.core.$strip>;
                door: z.ZodEnum<{
                    workboard: "workboard";
                    extension: "extension";
                }>;
                askedAt: z.ZodString;
                state: z.ZodEnum<{
                    withdrawn: "withdrawn";
                    open: "open";
                    answered: "answered";
                }>;
                answer: z.ZodNullable<z.ZodEnum<{
                    yes: "yes";
                    no: "no";
                }>>;
                answerText: z.ZodNullable<z.ZodString>;
                answeredBy: z.ZodNullable<z.ZodString>;
                answeredAt: z.ZodNullable<z.ZodString>;
                seen: z.ZodBoolean;
                canAnswer: z.ZodBoolean;
                mine: z.ZodBoolean;
                swap: z.ZodNullable<z.ZodObject<{
                    date: z.ZodString;
                    pages: z.ZodArray<z.ZodString>;
                    start: z.ZodString;
                    end: z.ZodString;
                    absent: z.ZodObject<{
                        code: z.ZodString;
                        name: z.ZodString;
                    }, z.core.$strip>;
                    cover: z.ZodObject<{
                        code: z.ZodString;
                        name: z.ZodString;
                    }, z.core.$strip>;
                    approved: z.ZodBoolean;
                    revoked: z.ZodBoolean;
                    canRevoke: z.ZodBoolean;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            savedAt: z.ZodString;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "decision.unlinked": {
        readonly args: z.ZodObject<{}, z.core.$strict>;
        readonly result: z.ZodObject<{
            decisions: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                ledgerDecisionId: z.ZodNullable<z.ZodNumber>;
                pageLabel: z.ZodNullable<z.ZodString>;
                words: z.ZodString;
                saidBy: z.ZodNullable<z.ZodString>;
                shares: z.ZodArray<z.ZodObject<{
                    userId: z.ZodNumber;
                    name: z.ZodString;
                    percent: z.ZodNumber;
                }, z.core.$strip>>;
                kind: z.ZodEnum<{
                    off_platform: "off_platform";
                    nobody: "nobody";
                    split: "split";
                    pot: "pot";
                }>;
                candidates: z.ZodArray<z.ZodObject<{
                    transactionId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    platform: z.ZodString;
                    kind: z.ZodString;
                    occurredAt: z.ZodString;
                    netMills: z.ZodNumber;
                    fan: z.ZodObject<{
                        fanRef: z.ZodNullable<z.ZodString>;
                        name: z.ZodNullable<z.ZodString>;
                        username: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
            }, z.core.$strip>>;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "decision.link": {
        readonly args: z.ZodObject<{
            decisionId: z.ZodNumber;
            transactionId: z.ZodNumber;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            linked: z.ZodBoolean;
            savedAt: z.ZodString;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "pot.list": {
        readonly args: z.ZodObject<{}, z.core.$strict>;
        readonly result: z.ZodObject<{
            people: z.ZodArray<z.ZodObject<{
                code: z.ZodString;
                displayName: z.ZodString;
                role: z.ZodString;
                state: z.ZodString;
            }, z.core.$strip>>;
            serverNow: z.ZodString;
            models: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                slug: z.ZodString;
                name: z.ZodString;
                pages: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    label: z.ZodString;
                    platform: z.ZodString;
                }, z.core.$strip>>;
            }, z.core.$strip>>;
            unroutedBaseMills: z.ZodNumber;
            potsFrom: z.ZodNullable<z.ZodString>;
            pots: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                code: z.ZodString;
                name: z.ZodString;
                modelId: z.ZodNumber;
                modelSlug: z.ZodString;
                modelName: z.ZodString;
                pageIds: z.ZodArray<z.ZodNumber>;
                pageLabels: z.ZodArray<z.ZodString>;
                intakeReasons: z.ZodArray<z.ZodEnum<{
                    post_tip: "post_tip";
                    campaign: "campaign";
                }>>;
                opensOn: z.ZodString;
                closesOn: z.ZodNullable<z.ZodString>;
                participantsMode: z.ZodEnum<{
                    page_workers: "page_workers";
                    listed: "listed";
                }>;
                participants: z.ZodArray<z.ZodObject<{
                    personCode: z.ZodString;
                    fromDay: z.ZodString;
                    toDay: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                formula: z.ZodObject<{
                    kind: z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>;
                    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strip>;
                autoPost: z.ZodBoolean;
                state: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                }>;
                eligibleBaseMills: z.ZodNumber;
                postedBaseMills: z.ZodNumber;
                balanceMills: z.ZodNumber;
                chargedMills: z.ZodDefault<z.ZodNumber>;
                outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                eligibleCount: z.ZodNumber;
                distributionsCount: z.ZodNumber;
                createdAt: z.ZodString;
                updatedAt: z.ZodString;
            }, z.core.$strip>>;
            unroutedCount: z.ZodNumber;
            unrouted: z.ZodArray<z.ZodObject<{
                transactionId: z.ZodNumber;
                pageId: z.ZodNumber;
                pageLabel: z.ZodString;
                modelSlug: z.ZodString;
                kind: z.ZodString;
                occurredAt: z.ZodString;
                day: z.ZodString;
                netMills: z.ZodNumber;
                remainingBaseMills: z.ZodNumber;
                reason: z.ZodString;
                pot: z.ZodNullable<z.ZodString>;
                why: z.ZodEnum<{
                    unknown_code: "unknown_code";
                    closed_or_outside: "closed_or_outside";
                    no_matching_page_pot: "no_matching_page_pot";
                    ambiguous_page_pot: "ambiguous_page_pot";
                }>;
                matchingPotCodes: z.ZodArray<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "pot.show": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            potsFrom: z.ZodNullable<z.ZodString>;
            pot: z.ZodObject<{
                id: z.ZodNumber;
                code: z.ZodString;
                name: z.ZodString;
                modelId: z.ZodNumber;
                modelSlug: z.ZodString;
                modelName: z.ZodString;
                pageIds: z.ZodArray<z.ZodNumber>;
                pageLabels: z.ZodArray<z.ZodString>;
                intakeReasons: z.ZodArray<z.ZodEnum<{
                    post_tip: "post_tip";
                    campaign: "campaign";
                }>>;
                opensOn: z.ZodString;
                closesOn: z.ZodNullable<z.ZodString>;
                participantsMode: z.ZodEnum<{
                    page_workers: "page_workers";
                    listed: "listed";
                }>;
                participants: z.ZodArray<z.ZodObject<{
                    personCode: z.ZodString;
                    fromDay: z.ZodString;
                    toDay: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                formula: z.ZodObject<{
                    kind: z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>;
                    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strip>;
                autoPost: z.ZodBoolean;
                state: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                }>;
                eligibleBaseMills: z.ZodNumber;
                postedBaseMills: z.ZodNumber;
                balanceMills: z.ZodNumber;
                chargedMills: z.ZodDefault<z.ZodNumber>;
                outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                eligibleCount: z.ZodNumber;
                distributionsCount: z.ZodNumber;
                createdAt: z.ZodString;
                updatedAt: z.ZodString;
            }, z.core.$strip>;
            activeParticipants: z.ZodArray<z.ZodString>;
            sales: z.ZodArray<z.ZodObject<{
                transactionId: z.ZodNumber;
                pageId: z.ZodNumber;
                pageLabel: z.ZodString;
                kind: z.ZodString;
                occurredAt: z.ZodString;
                day: z.ZodString;
                netMills: z.ZodNumber;
                distributedElsewhereMills: z.ZodNumber;
                distributedHereMills: z.ZodNumber;
                absorbedElsewhereMills: z.ZodDefault<z.ZodNumber>;
                absorbedHereMills: z.ZodDefault<z.ZodNumber>;
                remainingBaseMills: z.ZodNumber;
                chargebackHeld: z.ZodDefault<z.ZodBoolean>;
                reason: z.ZodString;
            }, z.core.$strip>>;
            distributions: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                potId: z.ZodNumber;
                day: z.ZodString;
                formula: z.ZodObject<{
                    kind: z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>;
                    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strip>;
                baseMills: z.ZodNumber;
                lines: z.ZodArray<z.ZodObject<{
                    personCode: z.ZodString;
                    baseMills: z.ZodNumber;
                    basis: z.ZodString;
                }, z.core.$strip>>;
                parts: z.ZodArray<z.ZodObject<{
                    transactionId: z.ZodNumber;
                    pageId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    baseMills: z.ZodNumber;
                }, z.core.$strip>>;
                postedAt: z.ZodString;
                postedByName: z.ZodNullable<z.ZodString>;
                reversedAt: z.ZodNullable<z.ZodString>;
                reversedByName: z.ZodNullable<z.ZodString>;
                reversedReason: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            charges: z.ZodDefault<z.ZodArray<z.ZodObject<{
                deductionId: z.ZodNumber;
                reversalId: z.ZodNumber;
                transactionId: z.ZodNumber;
                pageLabel: z.ZodString;
                fanName: z.ZodNullable<z.ZodString>;
                countedBaseMills: z.ZodNumber;
                baseMills: z.ZodNumber;
                absorbedMills: z.ZodNumber;
                outstandingMills: z.ZodNumber;
                state: z.ZodEnum<{
                    cancelled: "cancelled";
                    active: "active";
                }>;
                decidedAt: z.ZodString;
            }, z.core.$strip>>>;
            contentHash: z.ZodOptional<z.ZodString>;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "pot.create": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
            name: z.ZodString;
            modelSlug: z.ZodString;
            pageLabels: z.ZodArray<z.ZodString>;
            intakeReasons: z.ZodDefault<z.ZodArray<z.ZodEnum<{
                post_tip: "post_tip";
                campaign: "campaign";
            }>>>;
            opensOn: z.ZodString;
            closesOn: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            participantsMode: z.ZodEnum<{
                page_workers: "page_workers";
                listed: "listed";
            }>;
            participants: z.ZodDefault<z.ZodArray<z.ZodObject<{
                personCode: z.ZodString;
                fromDay: z.ZodString;
                toDay: z.ZodNullable<z.ZodString>;
            }, z.core.$strict>>>;
            formula: z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strict>;
            autoPost: z.ZodDefault<z.ZodBoolean>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            pot: z.ZodObject<{
                id: z.ZodNumber;
                code: z.ZodString;
                name: z.ZodString;
                modelId: z.ZodNumber;
                modelSlug: z.ZodString;
                modelName: z.ZodString;
                pageIds: z.ZodArray<z.ZodNumber>;
                pageLabels: z.ZodArray<z.ZodString>;
                intakeReasons: z.ZodArray<z.ZodEnum<{
                    post_tip: "post_tip";
                    campaign: "campaign";
                }>>;
                opensOn: z.ZodString;
                closesOn: z.ZodNullable<z.ZodString>;
                participantsMode: z.ZodEnum<{
                    page_workers: "page_workers";
                    listed: "listed";
                }>;
                participants: z.ZodArray<z.ZodObject<{
                    personCode: z.ZodString;
                    fromDay: z.ZodString;
                    toDay: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                formula: z.ZodObject<{
                    kind: z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>;
                    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strip>;
                autoPost: z.ZodBoolean;
                state: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                }>;
                eligibleBaseMills: z.ZodNumber;
                postedBaseMills: z.ZodNumber;
                balanceMills: z.ZodNumber;
                chargedMills: z.ZodDefault<z.ZodNumber>;
                outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                eligibleCount: z.ZodNumber;
                distributionsCount: z.ZodNumber;
                createdAt: z.ZodString;
                updatedAt: z.ZodString;
            }, z.core.$strip>;
            savedAt: z.ZodString;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "pot.update": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            pageLabels: z.ZodOptional<z.ZodArray<z.ZodString>>;
            intakeReasons: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                post_tip: "post_tip";
                campaign: "campaign";
            }>>>;
            opensOn: z.ZodOptional<z.ZodString>;
            closesOn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            participantsMode: z.ZodOptional<z.ZodEnum<{
                page_workers: "page_workers";
                listed: "listed";
            }>>;
            participants: z.ZodOptional<z.ZodArray<z.ZodObject<{
                personCode: z.ZodString;
                fromDay: z.ZodString;
                toDay: z.ZodNullable<z.ZodString>;
            }, z.core.$strict>>>;
            formula: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strict>>;
            autoPost: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            pot: z.ZodObject<{
                id: z.ZodNumber;
                code: z.ZodString;
                name: z.ZodString;
                modelId: z.ZodNumber;
                modelSlug: z.ZodString;
                modelName: z.ZodString;
                pageIds: z.ZodArray<z.ZodNumber>;
                pageLabels: z.ZodArray<z.ZodString>;
                intakeReasons: z.ZodArray<z.ZodEnum<{
                    post_tip: "post_tip";
                    campaign: "campaign";
                }>>;
                opensOn: z.ZodString;
                closesOn: z.ZodNullable<z.ZodString>;
                participantsMode: z.ZodEnum<{
                    page_workers: "page_workers";
                    listed: "listed";
                }>;
                participants: z.ZodArray<z.ZodObject<{
                    personCode: z.ZodString;
                    fromDay: z.ZodString;
                    toDay: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                formula: z.ZodObject<{
                    kind: z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>;
                    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strip>;
                autoPost: z.ZodBoolean;
                state: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                }>;
                eligibleBaseMills: z.ZodNumber;
                postedBaseMills: z.ZodNumber;
                balanceMills: z.ZodNumber;
                chargedMills: z.ZodDefault<z.ZodNumber>;
                outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                eligibleCount: z.ZodNumber;
                distributionsCount: z.ZodNumber;
                createdAt: z.ZodString;
                updatedAt: z.ZodString;
            }, z.core.$strip>;
            savedAt: z.ZodString;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "pot.preview": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
            day: z.ZodOptional<z.ZodString>;
            formula: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strict>>;
            parts: z.ZodOptional<z.ZodArray<z.ZodObject<{
                transactionId: z.ZodNumber;
                baseMills: z.ZodNumber;
            }, z.core.$strict>>>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            potId: z.ZodNumber;
            day: z.ZodString;
            formula: z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strip>;
            participants: z.ZodArray<z.ZodString>;
            parts: z.ZodArray<z.ZodObject<{
                transactionId: z.ZodNumber;
                pageId: z.ZodNumber;
                pageLabel: z.ZodString;
                baseMills: z.ZodNumber;
            }, z.core.$strip>>;
            baseMills: z.ZodNumber;
            lines: z.ZodArray<z.ZodObject<{
                personCode: z.ZodString;
                baseMills: z.ZodNumber;
                basis: z.ZodString;
            }, z.core.$strip>>;
            error: z.ZodNullable<z.ZodObject<{
                reason: z.ZodString;
                message: z.ZodString;
            }, z.core.$strip>>;
            serverNow: z.ZodString;
        }, z.core.$strip>;
        readonly writes: false;
    };
    readonly "pot.post": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
            day: z.ZodOptional<z.ZodString>;
            formula: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    equal: "equal";
                    weights: "weights";
                    manual: "manual";
                }>;
                params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strict>>;
            parts: z.ZodOptional<z.ZodArray<z.ZodObject<{
                transactionId: z.ZodNumber;
                baseMills: z.ZodNumber;
            }, z.core.$strict>>>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            distribution: z.ZodObject<{
                id: z.ZodNumber;
                potId: z.ZodNumber;
                day: z.ZodString;
                formula: z.ZodObject<{
                    kind: z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>;
                    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strip>;
                baseMills: z.ZodNumber;
                lines: z.ZodArray<z.ZodObject<{
                    personCode: z.ZodString;
                    baseMills: z.ZodNumber;
                    basis: z.ZodString;
                }, z.core.$strip>>;
                parts: z.ZodArray<z.ZodObject<{
                    transactionId: z.ZodNumber;
                    pageId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    baseMills: z.ZodNumber;
                }, z.core.$strip>>;
                postedAt: z.ZodString;
                postedByName: z.ZodNullable<z.ZodString>;
                reversedAt: z.ZodNullable<z.ZodString>;
                reversedByName: z.ZodNullable<z.ZodString>;
                reversedReason: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
            savedAt: z.ZodString;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "pot.reverse": {
        readonly args: z.ZodObject<{
            distributionId: z.ZodNumber;
            reason: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            distribution: z.ZodObject<{
                id: z.ZodNumber;
                potId: z.ZodNumber;
                day: z.ZodString;
                formula: z.ZodObject<{
                    kind: z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>;
                    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strip>;
                baseMills: z.ZodNumber;
                lines: z.ZodArray<z.ZodObject<{
                    personCode: z.ZodString;
                    baseMills: z.ZodNumber;
                    basis: z.ZodString;
                }, z.core.$strip>>;
                parts: z.ZodArray<z.ZodObject<{
                    transactionId: z.ZodNumber;
                    pageId: z.ZodNumber;
                    pageLabel: z.ZodString;
                    baseMills: z.ZodNumber;
                }, z.core.$strip>>;
                postedAt: z.ZodString;
                postedByName: z.ZodNullable<z.ZodString>;
                reversedAt: z.ZodNullable<z.ZodString>;
                reversedByName: z.ZodNullable<z.ZodString>;
                reversedReason: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
            savedAt: z.ZodString;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "pot.close": {
        readonly args: z.ZodObject<{
            code: z.ZodString;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            pot: z.ZodObject<{
                id: z.ZodNumber;
                code: z.ZodString;
                name: z.ZodString;
                modelId: z.ZodNumber;
                modelSlug: z.ZodString;
                modelName: z.ZodString;
                pageIds: z.ZodArray<z.ZodNumber>;
                pageLabels: z.ZodArray<z.ZodString>;
                intakeReasons: z.ZodArray<z.ZodEnum<{
                    post_tip: "post_tip";
                    campaign: "campaign";
                }>>;
                opensOn: z.ZodString;
                closesOn: z.ZodNullable<z.ZodString>;
                participantsMode: z.ZodEnum<{
                    page_workers: "page_workers";
                    listed: "listed";
                }>;
                participants: z.ZodArray<z.ZodObject<{
                    personCode: z.ZodString;
                    fromDay: z.ZodString;
                    toDay: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                formula: z.ZodObject<{
                    kind: z.ZodEnum<{
                        equal: "equal";
                        weights: "weights";
                        manual: "manual";
                    }>;
                    params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                }, z.core.$strip>;
                autoPost: z.ZodBoolean;
                state: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                }>;
                eligibleBaseMills: z.ZodNumber;
                postedBaseMills: z.ZodNumber;
                balanceMills: z.ZodNumber;
                chargedMills: z.ZodDefault<z.ZodNumber>;
                outstandingChargeMills: z.ZodDefault<z.ZodNumber>;
                eligibleCount: z.ZodNumber;
                distributionsCount: z.ZodNumber;
                createdAt: z.ZodString;
                updatedAt: z.ZodString;
            }, z.core.$strip>;
            savedAt: z.ZodString;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "chargeback.ack": {
        readonly args: z.ZodObject<{
            eventId: z.ZodNumber;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            event: z.ZodObject<{
                id: z.ZodNumber;
                state: z.ZodEnum<{
                    linked: "linked";
                    unresolved: "unresolved";
                    merged: "merged";
                    sale_not_counted: "sale_not_counted";
                    unlinked: "unlinked";
                    voided: "voided";
                }>;
                acknowledgedAt: z.ZodString;
            }, z.core.$strip>;
            matter: z.ZodObject<{
                key: z.ZodString;
                transition: z.ZodEnum<{
                    closed: "closed";
                    absent: "absent";
                    unchanged: "unchanged";
                }>;
            }, z.core.$strip>;
        }, z.core.$strip>;
        readonly writes: true;
    };
    readonly "chargeback.decide": {
        readonly args: z.ZodObject<{
            decisions: z.ZodArray<z.ZodObject<{
                reversalId: z.ZodNumber;
                mode: z.ZodEnum<{
                    deduct: "deduct";
                    agency: "agency";
                }>;
                targets: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    target: z.ZodEnum<{
                        pot: "pot";
                        person: "person";
                    }>;
                    personCode: z.ZodOptional<z.ZodString>;
                    reportDate: z.ZodOptional<z.ZodString>;
                    potCode: z.ZodOptional<z.ZodString>;
                    baseMills: z.ZodNumber;
                    expectedCountedBaseMills: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>>>;
                expectedContentHash: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        readonly result: z.ZodObject<{
            rev: z.ZodNumber;
            serverNow: z.ZodString;
            changed: z.ZodBoolean;
            deductions: z.ZodArray<z.ZodObject<{
                id: z.ZodNumber;
                reversalId: z.ZodNumber;
                transactionId: z.ZodNumber;
                target: z.ZodEnum<{
                    pot: "pot";
                    agency: "agency";
                    person: "person";
                }>;
                personCode: z.ZodNullable<z.ZodString>;
                reportDate: z.ZodNullable<z.ZodString>;
                potCode: z.ZodNullable<z.ZodString>;
                countedBaseMills: z.ZodNumber;
                baseMills: z.ZodNumber;
                state: z.ZodEnum<{
                    cancelled: "cancelled";
                    active: "active";
                }>;
                decidedAt: z.ZodString;
                updatedRev: z.ZodNumber;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        readonly writes: true;
    };
};
export type OwnerAgentOperation = keyof typeof OWNER_AGENT_OPERATION_SCHEMAS;
export declare const OWNER_AGENT_OPERATION_NAMES: OwnerAgentOperation[];
export type OwnerAgentArgs<K extends OwnerAgentOperation> = z.input<(typeof OWNER_AGENT_OPERATION_SCHEMAS)[K]["args"]>;
export type OwnerAgentResult<K extends OwnerAgentOperation> = z.infer<(typeof OWNER_AGENT_OPERATION_SCHEMAS)[K]["result"]>;
export type OwnerAgentPerson = z.infer<typeof ownerAgentPersonSchema>;
/**
 * The envelope only: `op` is any name here, so an operation off the table is the door's 403 after the reason is read
 * (never a 400 that says which names exist), and `args` is checked by the operation's own strict schema.
 */
export declare const ownerAgentCallBodySchema: z.ZodObject<{
    op: z.ZodString;
    args: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$strict>;
export declare const ownerAgentCallResponseSchema: z.ZodObject<{
    op: z.ZodString;
    result: z.ZodUnknown;
    serverNow: z.ZodString;
}, z.core.$strip>;
export declare const ownerAgentRouteSchemas: {
    readonly ownerAgentCall: {
        readonly auth: {
            readonly kind: "ownerAgentKey";
        };
        readonly tags: readonly ["owner-agent"];
        readonly summary: "The owner's agent door: one operation of its table, as the owner, with the owner's reason (x-hub-owner-reason)";
        readonly description: string;
        readonly body: z.ZodObject<{
            op: z.ZodString;
            args: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strict>;
        readonly response: {
            readonly 200: z.ZodObject<{
                op: z.ZodString;
                result: z.ZodUnknown;
                serverNow: z.ZodString;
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
            readonly 409: z.ZodObject<{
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
        };
    };
};
export {};
