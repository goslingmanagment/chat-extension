/**
 * Заказ кастома (ecosystem plan 2026-11-12, package I): one object from the
 * fan's chat to the fan's hands. It is born by Gengar's `/tz` (an agent key
 * with write:customs) or «Записать кастом» in the fan's panel (the existing
 * extension routes, served from these orders), the lead moves it on the board
 * «Кастомы» in Workboard, the reader of the models' groups writes what the model
 * did, a chatter marks «Отдали фану». Every door names the same order by its
 * code `K-<number>`, which the card text carries.
 */
import { z } from "zod";
/**
 * The states. `checked` («Проверен», products plan §4.5, package C3): the team's customs lead (with a team lead — the
 * lead) checked the card and gave it to shooting; the content side (ContentOps «Съёмка») takes it from there.
 */
export declare const CUSTOM_ORDER_STATES: readonly ["recorded", "paid", "checked", "at_model", "partly", "shot", "revision", "refused", "given", "closed", "cancelled"];
export type CustomOrderState = (typeof CUSTOM_ORDER_STATES)[number];
export declare const CUSTOM_ORDER_ORIGINS: readonly ["extension", "agent", "workboard", "import"];
/**
 * The matters the custom checks keep (apps/runtime services/custom-orders/checks.ts), Hub's server the one
 * writer of each: an agent key opens or closes none of them.
 */
export declare const CUSTOM_ORDER_CHECK_KINDS: readonly ["custom.not_at_model", "custom.checked_not_at_model", "custom.overdue", "custom.overdue_owner", "custom.shot_not_given", "custom.give_on_shift", "custom.unrecorded", "custom.card_without_order", "custom.not_at_model_owner", "custom.finding", "custom.findings_owner", "custom.paid_conflict"];
export type CustomOrderCheckKind = (typeof CUSTOM_ORDER_CHECK_KINDS)[number];
export declare function isCustomOrderCheckKind(kind: string): kind is CustomOrderCheckKind;
/** `K-<number>`: what a person says and types, never one of ContentOps' `CUS-217`. */
export declare function customOrderCode(id: number): string;
/** The order's number from what a person typed: `K-123`, `к-123` (Cyrillic), `K123`, `#K-123`. Null — no code. */
export declare function parseCustomOrderCode(text: string): number | null;
/**
 * The order's number from a code somewhere in a line of text (a card's title «📦 Описание заказа К-123»): the Latin
 * or the Cyrillic letter, as a Russian keyboard types it, with its hyphen or right before the number. Null — the
 * line holds no code. A code is always printed with the Latin letter (`customOrderCode`).
 */
export declare function findCustomOrderCode(text: string): number | null;
export declare const customOrderCodeSchema: z.ZodString;
/**
 * Any spelling of a Telegram message: `https://t.me/c/123/45/678`, `t.me/name/678`,
 * `tg:123/45/678`, `tg-123-45-678` (ContentOps' order address). Null — not a message link.
 */
export declare function parseTelegramRef(text: string): string | null;
export declare const telegramRefInputSchema: z.ZodString;
/**
 * The card «📦 Описание заказа» as the team writes it today, field by field: a
 * small document, every field optional (an empty one prints «-»).
 */
export declare const customOrderCardSchema: z.ZodObject<{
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
export type CustomOrderCard = z.infer<typeof customOrderCardSchema>;
export declare const customOrderFanSchema: z.ZodObject<{
    platform: z.ZodString;
    fanRef: z.ZodString;
    username: z.ZodNullable<z.ZodString>;
    displayName: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
/**
 * A fact of an order (customs facts spec §4): `yes` — proven; `part` — partly (some money, some parts, sent and not
 * opened); `no` — not yet; `wait` — not yet, and it is the next move; `conflict` — the sources contradict it (a
 * reversed sale, a refusal); `unknown` — Hub cannot tell.
 */
export declare const CUSTOM_FACT_VALUES: readonly ["yes", "part", "no", "wait", "conflict", "unknown"];
export type CustomFactValue = (typeof CUSTOM_FACT_VALUES)[number];
export declare const customFactSchema: z.ZodObject<{
    value: z.ZodEnum<{
        unknown: "unknown";
        conflict: "conflict";
        part: "part";
        yes: "yes";
        no: "no";
        wait: "wait";
    }>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type CustomFact = z.infer<typeof customFactSchema>;
/**
 * The four facts of an order, derived at read time from its row and its payments by one pure function
 * (custom-order-rules.ts, `customOrderFactsOf`), never stored: the fan's money arrived (`paid`), the model has the
 * card (`atModel`), the model delivered everything (`shot`), the fan received every file (`given`).
 */
export declare const customOrderFactsSchema: z.ZodObject<{
    paid: z.ZodObject<{
        value: z.ZodEnum<{
            unknown: "unknown";
            conflict: "conflict";
            part: "part";
            yes: "yes";
            no: "no";
            wait: "wait";
        }>;
        note: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    atModel: z.ZodObject<{
        value: z.ZodEnum<{
            unknown: "unknown";
            conflict: "conflict";
            part: "part";
            yes: "yes";
            no: "no";
            wait: "wait";
        }>;
        note: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    shot: z.ZodObject<{
        value: z.ZodEnum<{
            unknown: "unknown";
            conflict: "conflict";
            part: "part";
            yes: "yes";
            no: "no";
            wait: "wait";
        }>;
        note: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    given: z.ZodObject<{
        value: z.ZodEnum<{
            unknown: "unknown";
            conflict: "conflict";
            part: "part";
            yes: "yes";
            no: "no";
            wait: "wait";
        }>;
        note: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type CustomOrderFacts = z.infer<typeof customOrderFactsSchema>;
/** The owner's word on an order's payment: shot without payment (`gift`), or paid outside the platform (`off_platform`). */
export declare const CUSTOM_PAID_WORD_KINDS: readonly ["gift", "off_platform"];
export type CustomPaidWordKind = (typeof CUSTOM_PAID_WORD_KINDS)[number];
export declare const customPaidWordSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        gift: "gift";
        off_platform: "off_platform";
    }>;
    note: z.ZodNullable<z.ZodString>;
    by: z.ZodNullable<z.ZodString>;
    at: z.ZodString;
}, z.core.$strip>;
export type CustomPaidWord = z.infer<typeof customPaidWordSchema>;
/** The sources disagree about the order: one sentence (≤ 200), who wrote it and when. The order burns while it stands. */
export declare const customOrderIssueSchema: z.ZodObject<{
    text: z.ZodString;
    by: z.ZodNullable<z.ZodString>;
    at: z.ZodString;
}, z.core.$strip>;
export type CustomOrderIssue = z.infer<typeof customOrderIssueSchema>;
/**
 * Whose move an order waits for (customs facts spec §4; the one rule, services/custom-orders/leaders.ts, so the board
 * and the matters never disagree): `person` — a person by name (the content manager, the acceptor, the check's
 * leader); `shift` — whoever is on shift on the fan's page now; `model` — the model shoots; `fan` — the fan has to open
 * what was sent; `owner` — the owner decides (a hold, a refusal, a reversed payment); `none` — nobody is named.
 */
export declare const CUSTOM_MOVE_WHO_KINDS: readonly ["person", "shift", "model", "fan", "owner", "none"];
export type CustomMoveWhoKind = (typeof CUSTOM_MOVE_WHO_KINDS)[number];
/**
 * Who gives a shot order to the fan (the owner, 2026-11-22; leaders.ts `giverOf`): `taker` — the order's taker («принял»,
 * a living login working on its page) answers for it; `lead` — nobody is the taker, the check's leader names who took it.
 */
export declare const CUSTOM_GIVER_KINDS: readonly ["taker", "lead"];
export type CustomGiverKind = (typeof CUSTOM_GIVER_KINDS)[number];
export declare const customOrderMoveSchema: z.ZodObject<{
    who: z.ZodNullable<z.ZodString>;
    whoKind: z.ZodEnum<{
        owner: "owner";
        none: "none";
        shift: "shift";
        person: "person";
        fan: "fan";
        model: "model";
    }>;
    userId: z.ZodNullable<z.ZodNumber>;
    giver: z.ZodNullable<z.ZodEnum<{
        taker: "taker";
        lead: "lead";
    }>>;
    onShift: z.ZodNullable<z.ZodObject<{
        userId: z.ZodNumber;
        name: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    what: z.ZodString;
}, z.core.$strip>;
export type CustomOrderMove = z.infer<typeof customOrderMoveSchema>;
/**
 * Where an order's taker («принял») came from (`custom_order.accepted_by`): `manual` — a person chose it on the board;
 * `agent` — an agent named the login; `card` — the author of the card in the chatters' work chat, by their Telegram id;
 * `sale` — a linked sale whose one home is one chatter's whole; `backfill` — the one-off file.
 */
export declare const CUSTOM_TAKER_SOURCES: readonly ["manual", "agent", "card", "sale", "backfill"];
export type CustomTakerSource = (typeof CUSTOM_TAKER_SOURCES)[number];
/** A Telegram card of an order: `work` — posted in the chatters' work chat (its author took it); `model` — the copy in the model's group. */
export declare const CUSTOM_CARD_KINDS: readonly ["work", "model"];
/** The forwarding timer (customs facts spec C3): money linked or the owner's word, the card not at the model. */
export declare const CUSTOM_TIMER_LEVELS: readonly ["amber", "red"];
export type CustomTimerLevel = (typeof CUSTOM_TIMER_LEVELS)[number];
export declare const customOrderTimerSchema: z.ZodObject<{
    kind: z.ZodLiteral<"forwarding">;
    level: z.ZodEnum<{
        amber: "amber";
        red: "red";
    }>;
    since: z.ZodString;
}, z.core.$strip>;
export type CustomOrderTimer = z.infer<typeof customOrderTimerSchema>;
/** One order as every session door reads it. */
export declare const customOrderSchema: z.ZodObject<{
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
        closed: "closed";
        recorded: "recorded";
        revision: "revision";
        checked: "checked";
        at_model: "at_model";
        partly: "partly";
        shot: "shot";
        given: "given";
    }>;
    stateWord: z.ZodString;
    leader: z.ZodNullable<z.ZodObject<{
        name: z.ZodNullable<z.ZodString>;
        phase: z.ZodEnum<{
            check: "check";
            give: "give";
            shoot: "shoot";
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
        extension: "extension";
        workboard: "workboard";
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
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        atModel: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        shot: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        given: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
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
            none: "none";
            shift: "shift";
            person: "person";
            fan: "fan";
            model: "model";
        }>;
        userId: z.ZodNullable<z.ZodNumber>;
        giver: z.ZodNullable<z.ZodEnum<{
            taker: "taker";
            lead: "lead";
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
export type CustomOrder = z.infer<typeof customOrderSchema>;
export declare const CUSTOM_ORDER_MESSAGE_KINDS: readonly ["repost", "delivery", "revision", "confirmation", "note"];
/**
 * A significant message of the order: a Telegram message the reader of the models' groups records (known by its
 * link and ordinal), or an event of a sender with its own id of it (ContentOps' delivery, known by `eventRef`).
 */
export declare const customOrderMessageSchema: z.ZodObject<{
    telegramRef: z.ZodNullable<z.ZodString>;
    eventRef: z.ZodNullable<z.ZodString>;
    ordinal: z.ZodNumber;
    kind: z.ZodEnum<{
        note: "note";
        revision: "revision";
        delivery: "delivery";
        repost: "repost";
        confirmation: "confirmation";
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
}, z.core.$strip>;
/**
 * An event's own id, as its sender keeps it: `<sender>:<kind>:<id>` (`contentops:delivery:7d0c…`), unique per
 * order. Never a Telegram link: a link is the event's evidence (`message.telegramRef`).
 */
export declare const CUSTOM_ORDER_EVENT_REF_PATTERN: RegExp;
export declare const customOrderEventRefSchema: z.ZodString;
/** A sale that looks like a custom with no order: a tier that includes one, or a tip whose note says so. */
export declare const customLookalikeSaleSchema: z.ZodObject<{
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
}, z.core.$strip>;
/**
 * The board's steps. Besides the path: `ungive` takes «отдан» back (the order is «снят» again), `retract` takes a
 * delivery back (the shooting's leader), `hold` / `unhold` the order's wait on purpose, `issue_clear` the agent's
 * sentence of a disagreement, `paid_word` the owner's word on the payment, `fan_asked_clear` the fan's «where is it»
 * answered (customs facts spec §6, §7, §9, §10); `accepted_by` the order's taker named or corrected (in every state).
 */
export declare const CUSTOM_ORDER_ACTIONS: readonly ["edit", "deadline", "fan", "card", "payment", "unpay", "checked", "at_model", "partly", "shot", "revision", "refused", "given", "ungive", "retract", "close", "cancel", "hold", "unhold", "issue_clear", "paid_word", "fan_asked_clear", "accepted_by"];
export type CustomOrderAction = (typeof CUSTOM_ORDER_ACTIONS)[number];
export declare const customOrdersBoardQuerySchema: z.ZodObject<{
    pageLabel: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * An order on the board's lists: the order without its card document while the facts screen is on (`factsOn`: the
 * order's page has it), with the card's volume line alone; with the switch off, the card as before.
 */
export declare const customBoardOrderSchema: z.ZodObject<{
    id: z.ZodNumber;
    reason: z.ZodNullable<z.ZodString>;
    pageLabel: z.ZodNullable<z.ZodString>;
    platform: z.ZodNullable<z.ZodString>;
    state: z.ZodEnum<{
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
    modelSlug: z.ZodNullable<z.ZodString>;
    fan: z.ZodNullable<z.ZodObject<{
        platform: z.ZodString;
        fanRef: z.ZodString;
        username: z.ZodNullable<z.ZodString>;
        displayName: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    model: z.ZodNullable<z.ZodString>;
    version: z.ZodNumber;
    createdAt: z.ZodString;
    priceMills: z.ZodNullable<z.ZodNumber>;
    code: z.ZodString;
    updatedAt: z.ZodString;
    facts: z.ZodObject<{
        paid: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        atModel: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        shot: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        given: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    }, z.core.$strip>;
    sentAt: z.ZodNullable<z.ZodString>;
    origin: z.ZodEnum<{
        agent: "agent";
        extension: "extension";
        workboard: "workboard";
        import: "import";
    }>;
    deadlineOn: z.ZodNullable<z.ZodString>;
    overdueDays: z.ZodNullable<z.ZodNumber>;
    leader: z.ZodNullable<z.ZodObject<{
        name: z.ZodNullable<z.ZodString>;
        phase: z.ZodEnum<{
            check: "check";
            give: "give";
            shoot: "shoot";
        }>;
        product: z.ZodEnum<{
            workboard: "workboard";
            contentops: "contentops";
        }>;
    }, z.core.$strip>>;
    payments: z.ZodNumber;
    what: z.ZodString;
    stateAt: z.ZodString;
    paidGrossMills: z.ZodNumber;
    paidNetMills: z.ZodNumber;
    buyer: z.ZodNullable<z.ZodString>;
    fanErased: z.ZodBoolean;
    stateWord: z.ZodString;
    stateNote: z.ZodNullable<z.ZodString>;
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
    deadlineDefault: z.ZodBoolean;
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
    move: z.ZodNullable<z.ZodObject<{
        who: z.ZodNullable<z.ZodString>;
        whoKind: z.ZodEnum<{
            owner: "owner";
            none: "none";
            shift: "shift";
            person: "person";
            fan: "fan";
            model: "model";
        }>;
        userId: z.ZodNullable<z.ZodNumber>;
        giver: z.ZodNullable<z.ZodEnum<{
            taker: "taker";
            lead: "lead";
        }>>;
        onShift: z.ZodNullable<z.ZodObject<{
            userId: z.ZodNumber;
            name: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        what: z.ZodString;
    }, z.core.$strip>>;
    burning: z.ZodBoolean;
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
    volume: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type CustomBoardOrder = z.infer<typeof customBoardOrderSchema>;
/**
 * How a person takes back a step the system or an agent took (customs facts spec §10): the sale off the order, «отдан»
 * off it, the delivery taken back (with a reason the person gives), the deadline back to what it was. Sent as the
 * board's step with `undoOf` — the history event it takes back.
 */
export declare const customUndoSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
}, z.core.$strip>], "action">;
export type CustomUndo = z.infer<typeof customUndoSchema>;
/** A step of an order that came through the system's or an agent's door: «изменилось само». */
export declare const customSelfChangeSchema: z.ZodObject<{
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
}, z.core.$strip>;
export type CustomSelfChange = z.infer<typeof customSelfChangeSchema>;
/**
 * When the reader and the nightly pass last checked the sources (spec §9, «Система → Состояние»): `readerStale` — the
 * 30-minute reader is late.
 */
export declare const customVerifiedSchema: z.ZodObject<{
    readerAt: z.ZodNullable<z.ZodString>;
    nightlyAt: z.ZodNullable<z.ZodString>;
    readerStale: z.ZodBoolean;
}, z.core.$strip>;
export declare const customOrdersBoardResponseSchema: z.ZodObject<{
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
        reason: z.ZodNullable<z.ZodString>;
        pageLabel: z.ZodNullable<z.ZodString>;
        platform: z.ZodNullable<z.ZodString>;
        state: z.ZodEnum<{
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
        modelSlug: z.ZodNullable<z.ZodString>;
        fan: z.ZodNullable<z.ZodObject<{
            platform: z.ZodString;
            fanRef: z.ZodString;
            username: z.ZodNullable<z.ZodString>;
            displayName: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        model: z.ZodNullable<z.ZodString>;
        version: z.ZodNumber;
        createdAt: z.ZodString;
        priceMills: z.ZodNullable<z.ZodNumber>;
        code: z.ZodString;
        updatedAt: z.ZodString;
        facts: z.ZodObject<{
            paid: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            atModel: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            shot: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            given: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        }, z.core.$strip>;
        sentAt: z.ZodNullable<z.ZodString>;
        origin: z.ZodEnum<{
            agent: "agent";
            extension: "extension";
            workboard: "workboard";
            import: "import";
        }>;
        deadlineOn: z.ZodNullable<z.ZodString>;
        overdueDays: z.ZodNullable<z.ZodNumber>;
        leader: z.ZodNullable<z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            phase: z.ZodEnum<{
                check: "check";
                give: "give";
                shoot: "shoot";
            }>;
            product: z.ZodEnum<{
                workboard: "workboard";
                contentops: "contentops";
            }>;
        }, z.core.$strip>>;
        payments: z.ZodNumber;
        what: z.ZodString;
        stateAt: z.ZodString;
        paidGrossMills: z.ZodNumber;
        paidNetMills: z.ZodNumber;
        buyer: z.ZodNullable<z.ZodString>;
        fanErased: z.ZodBoolean;
        stateWord: z.ZodString;
        stateNote: z.ZodNullable<z.ZodString>;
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
        deadlineDefault: z.ZodBoolean;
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
        move: z.ZodNullable<z.ZodObject<{
            who: z.ZodNullable<z.ZodString>;
            whoKind: z.ZodEnum<{
                owner: "owner";
                none: "none";
                shift: "shift";
                person: "person";
                fan: "fan";
                model: "model";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            giver: z.ZodNullable<z.ZodEnum<{
                taker: "taker";
                lead: "lead";
            }>>;
            onShift: z.ZodNullable<z.ZodObject<{
                userId: z.ZodNumber;
                name: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            what: z.ZodString;
        }, z.core.$strip>>;
        burning: z.ZodBoolean;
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
/** «Отдано, ждём слово фана» and «Закрыто за месяц»: the orders given and not closed, and closed in the last `days`. */
export declare const customOrdersDoneQuerySchema: z.ZodObject<{
    days: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strict>;
export declare const customOrdersDoneResponseSchema: z.ZodObject<{
    given: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        reason: z.ZodNullable<z.ZodString>;
        pageLabel: z.ZodNullable<z.ZodString>;
        platform: z.ZodNullable<z.ZodString>;
        state: z.ZodEnum<{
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
        modelSlug: z.ZodNullable<z.ZodString>;
        fan: z.ZodNullable<z.ZodObject<{
            platform: z.ZodString;
            fanRef: z.ZodString;
            username: z.ZodNullable<z.ZodString>;
            displayName: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        model: z.ZodNullable<z.ZodString>;
        version: z.ZodNumber;
        createdAt: z.ZodString;
        priceMills: z.ZodNullable<z.ZodNumber>;
        code: z.ZodString;
        updatedAt: z.ZodString;
        facts: z.ZodObject<{
            paid: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            atModel: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            shot: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            given: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        }, z.core.$strip>;
        sentAt: z.ZodNullable<z.ZodString>;
        origin: z.ZodEnum<{
            agent: "agent";
            extension: "extension";
            workboard: "workboard";
            import: "import";
        }>;
        deadlineOn: z.ZodNullable<z.ZodString>;
        overdueDays: z.ZodNullable<z.ZodNumber>;
        leader: z.ZodNullable<z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            phase: z.ZodEnum<{
                check: "check";
                give: "give";
                shoot: "shoot";
            }>;
            product: z.ZodEnum<{
                workboard: "workboard";
                contentops: "contentops";
            }>;
        }, z.core.$strip>>;
        payments: z.ZodNumber;
        what: z.ZodString;
        stateAt: z.ZodString;
        paidGrossMills: z.ZodNumber;
        paidNetMills: z.ZodNumber;
        buyer: z.ZodNullable<z.ZodString>;
        fanErased: z.ZodBoolean;
        stateWord: z.ZodString;
        stateNote: z.ZodNullable<z.ZodString>;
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
        deadlineDefault: z.ZodBoolean;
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
        move: z.ZodNullable<z.ZodObject<{
            who: z.ZodNullable<z.ZodString>;
            whoKind: z.ZodEnum<{
                owner: "owner";
                none: "none";
                shift: "shift";
                person: "person";
                fan: "fan";
                model: "model";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            giver: z.ZodNullable<z.ZodEnum<{
                taker: "taker";
                lead: "lead";
            }>>;
            onShift: z.ZodNullable<z.ZodObject<{
                userId: z.ZodNumber;
                name: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            what: z.ZodString;
        }, z.core.$strip>>;
        burning: z.ZodBoolean;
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
        volume: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    closed: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        reason: z.ZodNullable<z.ZodString>;
        pageLabel: z.ZodNullable<z.ZodString>;
        platform: z.ZodNullable<z.ZodString>;
        state: z.ZodEnum<{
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
        modelSlug: z.ZodNullable<z.ZodString>;
        fan: z.ZodNullable<z.ZodObject<{
            platform: z.ZodString;
            fanRef: z.ZodString;
            username: z.ZodNullable<z.ZodString>;
            displayName: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        model: z.ZodNullable<z.ZodString>;
        version: z.ZodNumber;
        createdAt: z.ZodString;
        priceMills: z.ZodNullable<z.ZodNumber>;
        code: z.ZodString;
        updatedAt: z.ZodString;
        facts: z.ZodObject<{
            paid: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            atModel: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            shot: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            given: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        }, z.core.$strip>;
        sentAt: z.ZodNullable<z.ZodString>;
        origin: z.ZodEnum<{
            agent: "agent";
            extension: "extension";
            workboard: "workboard";
            import: "import";
        }>;
        deadlineOn: z.ZodNullable<z.ZodString>;
        overdueDays: z.ZodNullable<z.ZodNumber>;
        leader: z.ZodNullable<z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            phase: z.ZodEnum<{
                check: "check";
                give: "give";
                shoot: "shoot";
            }>;
            product: z.ZodEnum<{
                workboard: "workboard";
                contentops: "contentops";
            }>;
        }, z.core.$strip>>;
        payments: z.ZodNumber;
        what: z.ZodString;
        stateAt: z.ZodString;
        paidGrossMills: z.ZodNumber;
        paidNetMills: z.ZodNumber;
        buyer: z.ZodNullable<z.ZodString>;
        fanErased: z.ZodBoolean;
        stateWord: z.ZodString;
        stateNote: z.ZodNullable<z.ZodString>;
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
        deadlineDefault: z.ZodBoolean;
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
        move: z.ZodNullable<z.ZodObject<{
            who: z.ZodNullable<z.ZodString>;
            whoKind: z.ZodEnum<{
                owner: "owner";
                none: "none";
                shift: "shift";
                person: "person";
                fan: "fan";
                model: "model";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            giver: z.ZodNullable<z.ZodEnum<{
                taker: "taker";
                lead: "lead";
            }>>;
            onShift: z.ZodNullable<z.ZodObject<{
                userId: z.ZodNumber;
                name: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            what: z.ZodString;
        }, z.core.$strip>>;
        burning: z.ZodBoolean;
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
        volume: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    capped: z.ZodBoolean;
    serverNow: z.ZodString;
}, z.core.$strip>;
/** «За сутки изменилось само»: the last 24 hours' steps of the system's and the agents' doors on the viewer's orders, the newest first. */
export declare const customOrderChangesResponseSchema: z.ZodObject<{
    changes: z.ZodArray<z.ZodObject<{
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
    serverNow: z.ZodString;
}, z.core.$strip>;
export declare const customOrderParamsSchema: z.ZodObject<{
    code: z.ZodString;
}, z.core.$strip>;
export declare const customOrderPaymentSchema: z.ZodObject<{
    transactionRef: z.ZodString;
    kind: z.ZodString;
    grossMills: z.ZodNumber;
    netMills: z.ZodNumber;
    at: z.ZodString;
    note: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const customOrderHistoryItemSchema: z.ZodObject<{
    id: z.ZodNumber;
    at: z.ZodString;
    event: z.ZodString;
    actor: z.ZodNullable<z.ZodString>;
    onBehalfOf: z.ZodNullable<z.ZodString>;
    door: z.ZodString;
    changes: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strip>;
export declare const customOrderDetailResponseSchema: z.ZodObject<{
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
            closed: "closed";
            recorded: "recorded";
            revision: "revision";
            checked: "checked";
            at_model: "at_model";
            partly: "partly";
            shot: "shot";
            given: "given";
        }>;
        stateWord: z.ZodString;
        leader: z.ZodNullable<z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            phase: z.ZodEnum<{
                check: "check";
                give: "give";
                shoot: "shoot";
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
            extension: "extension";
            workboard: "workboard";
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
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            atModel: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            shot: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            given: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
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
                none: "none";
                shift: "shift";
                person: "person";
                fan: "fan";
                model: "model";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            giver: z.ZodNullable<z.ZodEnum<{
                taker: "taker";
                lead: "lead";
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
    messages: z.ZodArray<z.ZodObject<{
        telegramRef: z.ZodNullable<z.ZodString>;
        eventRef: z.ZodNullable<z.ZodString>;
        ordinal: z.ZodNumber;
        kind: z.ZodEnum<{
            note: "note";
            revision: "revision";
            delivery: "delivery";
            repost: "repost";
            confirmation: "confirmation";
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
    serverNow: z.ZodString;
}, z.core.$strip>;
export declare const customOrderActionBodySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"edit">;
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
    priceMills: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"deadline">;
    deadlineOn: z.ZodNullable<z.ZodString>;
    undoOf: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"fan">;
    pageLabel: z.ZodString;
    fan: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"card">;
    telegramRef: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"payment">;
    transactionRef: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"unpay">;
    transactionRef: z.ZodString;
    undoOf: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"checked">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"at_model">;
    telegramRef: z.ZodOptional<z.ZodString>;
    deadlineOn: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"partly">;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"shot">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"revision">;
    note: z.ZodOptional<z.ZodString>;
    part: z.ZodOptional<z.ZodEnum<{
        video: "video";
        photos: "photos";
    }>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"refused">;
    reason: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"given">;
    messageRef: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"ungive">;
    undoOf: z.ZodOptional<z.ZodNumber>;
    messageRef: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"retract">;
    retracts: z.ZodString;
    reason: z.ZodString;
    undoOf: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"close">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"cancel">;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"hold">;
    reason: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"unhold">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"issue_clear">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"paid_word">;
    word: z.ZodNullable<z.ZodObject<{
        kind: z.ZodEnum<{
            gift: "gift";
            off_platform: "off_platform";
        }>;
        note: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"fan_asked_clear">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"accepted_by">;
    acceptedBy: z.ZodNullable<z.ZodString>;
}, z.core.$strict>], "action">;
export type CustomOrderActionBody = z.infer<typeof customOrderActionBodySchema>;
/** «Записать кастом» on the board: from a sale that looks like a custom (its page and fan), or on a page for a fan. */
export declare const customOrderCreateBodySchema: z.ZodObject<{
    transactionRef: z.ZodOptional<z.ZodString>;
    pageLabel: z.ZodOptional<z.ZodString>;
    fan: z.ZodOptional<z.ZodString>;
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
    priceMills: z.ZodOptional<z.ZodNumber>;
    telegramRef: z.ZodOptional<z.ZodString>;
    acceptedBy: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** Who may be named an order's taker on a page («Принял»): `transactionRef` — the sale a record starts from. */
export declare const customOrderTakersQuerySchema: z.ZodObject<{
    pageLabel: z.ZodString;
    transactionRef: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const customOrderTakersResponseSchema: z.ZodObject<{
    takers: z.ZodArray<z.ZodObject<{
        login: z.ZodString;
        name: z.ZodString;
    }, z.core.$strip>>;
    suggested: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type CustomOrderTakersResponse = z.infer<typeof customOrderTakersResponseSchema>;
export declare const customSaleParamsSchema: z.ZodObject<{
    transactionRef: z.ZodString;
}, z.core.$strip>;
export declare const customSaleDismissResponseSchema: z.ZodObject<{
    dismissed: z.ZodBoolean;
}, z.core.$strip>;
/**
 * Where a trace of a custom with no order was found: a sale (Hub's id), the fan's chat (a message), the chatters' work
 * chat or the model's group (a Telegram message), a line of a shift report.
 */
export declare const CUSTOM_FINDING_SOURCES: readonly ["sale", "fan_chat", "work_chat", "model_group", "shift_report"];
export type CustomFindingSource = (typeof CUSTOM_FINDING_SOURCES)[number];
export declare const CUSTOM_FINDING_STATUSES: readonly ["open", "recorded", "linked", "dismissed"];
/**
 * Why a finding is no order: не кастом, выбрал секстинг, не воспользовался, дубль, тест, кастом не просил (a tier bought, no
 * custom asked for: the owner's decision of 2026-11-22, 0437).
 */
export declare const CUSTOM_FINDING_DISMISS_REASONS: readonly ["not_custom", "sexting", "unused", "duplicate", "test", "not_asked", "delivered", "not_agreed"];
export declare const customReviewVerdict: z.ZodEnum<{
    order: "order";
    waiting: "waiting";
    reply: "reply";
    delivery: "delivery";
    lead: "lead";
    unclear: "unclear";
}>;
export type CustomReviewVerdict = z.infer<typeof customReviewVerdict>;
export declare const customFindingSchema: z.ZodObject<{
    review: z.ZodOptional<z.ZodObject<{
        verdict: z.ZodEnum<{
            order: "order";
            waiting: "waiting";
            reply: "reply";
            delivery: "delivery";
            lead: "lead";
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
        linked: "linked";
        open: "open";
        recorded: "recorded";
        dismissed: "dismissed";
    }>;
    orderCode: z.ZodNullable<z.ZodString>;
    dismissReason: z.ZodNullable<z.ZodEnum<{
        duplicate: "duplicate";
        delivered: "delivered";
        not_custom: "not_custom";
        sexting: "sexting";
        unused: "unused";
        test: "test";
        not_asked: "not_asked";
        not_agreed: "not_agreed";
    }>>;
    resolvedAt: z.ZodNullable<z.ZodString>;
    resolvedByAgent: z.ZodNullable<z.ZodString>;
    createdAt: z.ZodString;
}, z.core.$strip>;
export type CustomFinding = z.infer<typeof customFindingSchema>;
export declare const customFindingParamsSchema: z.ZodObject<{
    findingId: z.ZodString;
}, z.core.$strip>;
/**
 * Open findings newest first and agent dismissals from the last two weeks, which a person may bring back (`reopen`).
 */
export declare const customFindingsListResponseSchema: z.ZodObject<{
    findings: z.ZodArray<z.ZodObject<{
        review: z.ZodOptional<z.ZodObject<{
            verdict: z.ZodEnum<{
                order: "order";
                waiting: "waiting";
                reply: "reply";
                delivery: "delivery";
                lead: "lead";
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
            linked: "linked";
            open: "open";
            recorded: "recorded";
            dismissed: "dismissed";
        }>;
        orderCode: z.ZodNullable<z.ZodString>;
        dismissReason: z.ZodNullable<z.ZodEnum<{
            duplicate: "duplicate";
            delivered: "delivered";
            not_custom: "not_custom";
            sexting: "sexting";
            unused: "unused";
            test: "test";
            not_asked: "not_asked";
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
                reply: "reply";
                delivery: "delivery";
                lead: "lead";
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
            linked: "linked";
            open: "open";
            recorded: "recorded";
            dismissed: "dismissed";
        }>;
        orderCode: z.ZodNullable<z.ZodString>;
        dismissReason: z.ZodNullable<z.ZodEnum<{
            duplicate: "duplicate";
            delivered: "delivered";
            not_custom: "not_custom";
            sexting: "sexting";
            unused: "unused";
            test: "test";
            not_asked: "not_asked";
            not_agreed: "not_agreed";
        }>>;
        resolvedAt: z.ZodNullable<z.ZodString>;
        resolvedByAgent: z.ZodNullable<z.ZodString>;
        createdAt: z.ZodString;
    }, z.core.$strip>>;
    serverNow: z.ZodString;
}, z.core.$strip>;
/**
 * A finding resolved by the check's leader of its page (the customs lead, the owner): recorded as an order (the board's
 * «Записать кастом», filled from the finding; a sale's finding brings its sale as the payment, a card's finding its card),
 * linked to an order there is (a sale's finding pays it, checked as the agent's sale is: the order's fan, its model, a
 * live sale no other order holds and the platform did not take back; a card's finding attaches its card), dismissed with
 * a reason from the list, or — dismissed by an agent — brought back (`reopen`: open again).
 */
export declare const customFindingActionBodySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"record">;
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
    pageLabel: z.ZodOptional<z.ZodString>;
    fan: z.ZodOptional<z.ZodString>;
    priceMills: z.ZodOptional<z.ZodNumber>;
    telegramRef: z.ZodOptional<z.ZodString>;
    acceptedBy: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"link">;
    code: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"dismiss">;
    reason: z.ZodEnum<{
        duplicate: "duplicate";
        delivered: "delivered";
        not_custom: "not_custom";
        sexting: "sexting";
        unused: "unused";
        test: "test";
        not_asked: "not_asked";
        not_agreed: "not_agreed";
    }>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"reopen">;
}, z.core.$strict>], "action">;
export type CustomFindingActionBody = z.infer<typeof customFindingActionBodySchema>;
export declare const customFindingActionResponseSchema: z.ZodObject<{
    finding: z.ZodObject<{
        review: z.ZodOptional<z.ZodObject<{
            verdict: z.ZodEnum<{
                order: "order";
                waiting: "waiting";
                reply: "reply";
                delivery: "delivery";
                lead: "lead";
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
            linked: "linked";
            open: "open";
            recorded: "recorded";
            dismissed: "dismissed";
        }>;
        orderCode: z.ZodNullable<z.ZodString>;
        dismissReason: z.ZodNullable<z.ZodEnum<{
            duplicate: "duplicate";
            delivered: "delivered";
            not_custom: "not_custom";
            sexting: "sexting";
            unused: "unused";
            test: "test";
            not_asked: "not_asked";
            not_agreed: "not_agreed";
        }>>;
        resolvedAt: z.ZodNullable<z.ZodString>;
        resolvedByAgent: z.ZodNullable<z.ZodString>;
        createdAt: z.ZodString;
    }, z.core.$strip>;
}, z.core.$strip>;
/** An order as an agent key reads it: no money but the card's own price line; the facts with `read:money`. */
export declare const agentCustomOrderSchema: z.ZodObject<{
    id: z.ZodNumber;
    pageLabel: z.ZodNullable<z.ZodString>;
    platform: z.ZodNullable<z.ZodString>;
    state: z.ZodEnum<{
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
    modelSlug: z.ZodNullable<z.ZodString>;
    fan: z.ZodNullable<z.ZodObject<{
        platform: z.ZodString;
        fanRef: z.ZodString;
        username: z.ZodNullable<z.ZodString>;
        displayName: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    model: z.ZodNullable<z.ZodString>;
    version: z.ZodNumber;
    createdAt: z.ZodString;
    code: z.ZodString;
    updatedAt: z.ZodString;
    origin: z.ZodEnum<{
        agent: "agent";
        extension: "extension";
        workboard: "workboard";
        import: "import";
    }>;
    deadlineOn: z.ZodNullable<z.ZodString>;
    overdueDays: z.ZodNullable<z.ZodNumber>;
    leader: z.ZodNullable<z.ZodObject<{
        name: z.ZodNullable<z.ZodString>;
        phase: z.ZodEnum<{
            check: "check";
            give: "give";
            shoot: "shoot";
        }>;
        product: z.ZodEnum<{
            workboard: "workboard";
            contentops: "contentops";
        }>;
    }, z.core.$strip>>;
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
    payments: z.ZodNumber;
    what: z.ZodString;
    stateAt: z.ZodString;
    buyer: z.ZodNullable<z.ZodString>;
    fanErased: z.ZodBoolean;
    stateWord: z.ZodString;
    stateNote: z.ZodNullable<z.ZodString>;
    stateRef: z.ZodNullable<z.ZodString>;
    givenAt: z.ZodNullable<z.ZodString>;
    givenMessageRef: z.ZodNullable<z.ZodString>;
    givenBy: z.ZodNullable<z.ZodString>;
    acceptedBy: z.ZodNullable<z.ZodString>;
    acceptedByUserId: z.ZodNullable<z.ZodNumber>;
    acceptedByName: z.ZodNullable<z.ZodString>;
    telegramRefs: z.ZodArray<z.ZodString>;
    contentopsRef: z.ZodNullable<z.ZodString>;
    partsDone: z.ZodArray<z.ZodEnum<{
        video: "video";
        photos: "photos";
    }>>;
    openRevisions: z.ZodNumber;
    priceMills: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    facts: z.ZodOptional<z.ZodObject<{
        paid: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        atModel: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        shot: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        given: z.ZodObject<{
            value: z.ZodEnum<{
                unknown: "unknown";
                conflict: "conflict";
                part: "part";
                yes: "yes";
                no: "no";
                wait: "wait";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    sentAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    dueLeftDays: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    deadlineDefault: z.ZodOptional<z.ZodBoolean>;
    paidWord: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        kind: z.ZodEnum<{
            gift: "gift";
            off_platform: "off_platform";
        }>;
        note: z.ZodNullable<z.ZodString>;
        by: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>>;
    holdReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    issue: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        text: z.ZodString;
        by: z.ZodNullable<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strip>>>;
    fanAskedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    move: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        who: z.ZodNullable<z.ZodString>;
        whoKind: z.ZodEnum<{
            owner: "owner";
            none: "none";
            shift: "shift";
            person: "person";
            fan: "fan";
            model: "model";
        }>;
        userId: z.ZodNullable<z.ZodNumber>;
        giver: z.ZodNullable<z.ZodEnum<{
            taker: "taker";
            lead: "lead";
        }>>;
        onShift: z.ZodNullable<z.ZodObject<{
            userId: z.ZodNumber;
            name: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        what: z.ZodString;
    }, z.core.$strip>>>;
    burning: z.ZodOptional<z.ZodBoolean>;
    cardText: z.ZodString;
    sourceText: z.ZodNullable<z.ZodString>;
    messages: z.ZodArray<z.ZodObject<{
        telegramRef: z.ZodNullable<z.ZodString>;
        eventRef: z.ZodNullable<z.ZodString>;
        ordinal: z.ZodNumber;
        kind: z.ZodEnum<{
            note: "note";
            revision: "revision";
            delivery: "delivery";
            repost: "repost";
            confirmation: "confirmation";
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
    unlinkedSales: z.ZodOptional<z.ZodArray<z.ZodObject<{
        saleRef: z.ZodString;
        pageLabel: z.ZodString;
        kind: z.ZodString;
        grossMills: z.ZodNumber;
        at: z.ZodString;
    }, z.core.$strip>>>;
}, z.core.$strip>;
/** A status reader has no cards, contacts, message references or edit rights. */
export declare const agentCustomStatusesQuerySchema: z.ZodObject<{
    code: z.ZodOptional<z.ZodString>;
    pageLabel: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strict>;
export declare const agentCustomStatusesResponseSchema: z.ZodObject<{
    serverNow: z.ZodString;
    truncated: z.ZodBoolean;
    orders: z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        pageLabel: z.ZodString;
        state: z.ZodEnum<{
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
        deadlineOn: z.ZodNullable<z.ZodString>;
        deadlineDefault: z.ZodBoolean;
        atModel: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            conflict: "conflict";
            part: "part";
            yes: "yes";
            no: "no";
            wait: "wait";
        }>>;
        shot: z.ZodEnum<{
            unknown: "unknown";
            conflict: "conflict";
            part: "part";
            yes: "yes";
            no: "no";
            wait: "wait";
        }>;
        given: z.ZodEnum<{
            unknown: "unknown";
            conflict: "conflict";
            part: "part";
            yes: "yes";
            no: "no";
            wait: "wait";
        }>;
        paid: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            conflict: "conflict";
            part: "part";
            yes: "yes";
            no: "no";
            wait: "wait";
        }>>;
        burning: z.ZodOptional<z.ZodBoolean>;
        sentAt: z.ZodNullable<z.ZodString>;
        givenAt: z.ZodNullable<z.ZodString>;
        hasGivingMessage: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const agentCustomOrdersQuerySchema: z.ZodObject<{
    state: z.ZodDefault<z.ZodEnum<{
        all: "all";
        open: "open";
        live: "live";
    }>>;
    code: z.ZodOptional<z.ZodString>;
    telegramRef: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strict>;
export declare const agentCustomOrdersResponseSchema: z.ZodObject<{
    orders: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodNullable<z.ZodString>;
        platform: z.ZodNullable<z.ZodString>;
        state: z.ZodEnum<{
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
        modelSlug: z.ZodNullable<z.ZodString>;
        fan: z.ZodNullable<z.ZodObject<{
            platform: z.ZodString;
            fanRef: z.ZodString;
            username: z.ZodNullable<z.ZodString>;
            displayName: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        model: z.ZodNullable<z.ZodString>;
        version: z.ZodNumber;
        createdAt: z.ZodString;
        code: z.ZodString;
        updatedAt: z.ZodString;
        origin: z.ZodEnum<{
            agent: "agent";
            extension: "extension";
            workboard: "workboard";
            import: "import";
        }>;
        deadlineOn: z.ZodNullable<z.ZodString>;
        overdueDays: z.ZodNullable<z.ZodNumber>;
        leader: z.ZodNullable<z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            phase: z.ZodEnum<{
                check: "check";
                give: "give";
                shoot: "shoot";
            }>;
            product: z.ZodEnum<{
                workboard: "workboard";
                contentops: "contentops";
            }>;
        }, z.core.$strip>>;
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
        payments: z.ZodNumber;
        what: z.ZodString;
        stateAt: z.ZodString;
        buyer: z.ZodNullable<z.ZodString>;
        fanErased: z.ZodBoolean;
        stateWord: z.ZodString;
        stateNote: z.ZodNullable<z.ZodString>;
        stateRef: z.ZodNullable<z.ZodString>;
        givenAt: z.ZodNullable<z.ZodString>;
        givenMessageRef: z.ZodNullable<z.ZodString>;
        givenBy: z.ZodNullable<z.ZodString>;
        acceptedBy: z.ZodNullable<z.ZodString>;
        acceptedByUserId: z.ZodNullable<z.ZodNumber>;
        acceptedByName: z.ZodNullable<z.ZodString>;
        telegramRefs: z.ZodArray<z.ZodString>;
        contentopsRef: z.ZodNullable<z.ZodString>;
        partsDone: z.ZodArray<z.ZodEnum<{
            video: "video";
            photos: "photos";
        }>>;
        openRevisions: z.ZodNumber;
        priceMills: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        facts: z.ZodOptional<z.ZodObject<{
            paid: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            atModel: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            shot: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            given: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        }, z.core.$strip>>;
        sentAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        dueLeftDays: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        deadlineDefault: z.ZodOptional<z.ZodBoolean>;
        paidWord: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            kind: z.ZodEnum<{
                gift: "gift";
                off_platform: "off_platform";
            }>;
            note: z.ZodNullable<z.ZodString>;
            by: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>>;
        holdReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        issue: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            text: z.ZodString;
            by: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>>;
        fanAskedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        move: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            who: z.ZodNullable<z.ZodString>;
            whoKind: z.ZodEnum<{
                owner: "owner";
                none: "none";
                shift: "shift";
                person: "person";
                fan: "fan";
                model: "model";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            giver: z.ZodNullable<z.ZodEnum<{
                taker: "taker";
                lead: "lead";
            }>>;
            onShift: z.ZodNullable<z.ZodObject<{
                userId: z.ZodNumber;
                name: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            what: z.ZodString;
        }, z.core.$strip>>>;
        burning: z.ZodOptional<z.ZodBoolean>;
        cardText: z.ZodString;
        sourceText: z.ZodNullable<z.ZodString>;
        messages: z.ZodArray<z.ZodObject<{
            telegramRef: z.ZodNullable<z.ZodString>;
            eventRef: z.ZodNullable<z.ZodString>;
            ordinal: z.ZodNumber;
            kind: z.ZodEnum<{
                note: "note";
                revision: "revision";
                delivery: "delivery";
                repost: "repost";
                confirmation: "confirmation";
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
        unlinkedSales: z.ZodOptional<z.ZodArray<z.ZodObject<{
            saleRef: z.ZodString;
            pageLabel: z.ZodString;
            kind: z.ZodString;
            grossMills: z.ZodNumber;
            at: z.ZodString;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
    serverNow: z.ZodString;
}, z.core.$strip>;
export declare const agentCustomOrderCreateBodySchema: z.ZodObject<{
    sourceText: z.ZodOptional<z.ZodString>;
    another: z.ZodOptional<z.ZodBoolean>;
    onBehalfOf: z.ZodOptional<z.ZodString>;
    authorTelegramId: z.ZodOptional<z.ZodString>;
    cardKind: z.ZodOptional<z.ZodEnum<{
        model: "model";
        work: "work";
    }>>;
    pageLabel: z.ZodOptional<z.ZodString>;
    fan: z.ZodOptional<z.ZodString>;
    acceptedBy: z.ZodOptional<z.ZodString>;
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
    deadlineOn: z.ZodOptional<z.ZodString>;
    priceMills: z.ZodOptional<z.ZodNumber>;
    holdReason: z.ZodOptional<z.ZodString>;
    sales: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        saleRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        pageLabel: z.ZodString;
        transactionRef: z.ZodString;
    }, z.core.$strict>]>>>;
    telegramRef: z.ZodOptional<z.ZodString>;
    postedAt: z.ZodOptional<z.ZodISODateTime>;
    author: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** Only the fields that changed: a value sets it, `null` empties it, an absent key stays as it is. */
export type CustomOrderCardPatch = {
    [K in keyof CustomOrderCard]?: Exclude<CustomOrderCard[K], undefined> | null;
};
export declare const agentCustomOrderUpdateBodySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"edit">;
    card: z.ZodType<CustomOrderCardPatch, unknown, z.core.$ZodTypeInternals<CustomOrderCardPatch, unknown>>;
    deadlineOn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    sourceText: z.ZodOptional<z.ZodString>;
    ifVersion: z.ZodOptional<z.ZodNumber>;
    onBehalfOf: z.ZodOptional<z.ZodString>;
    priceMills: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    holdReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"payment">;
    sale: z.ZodUnion<readonly [z.ZodObject<{
        saleRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        pageLabel: z.ZodString;
        transactionRef: z.ZodString;
    }, z.core.$strict>]>;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"given">;
    messageRef: z.ZodString;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"fan">;
    pageLabel: z.ZodString;
    fanRef: z.ZodString;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"fan_asked">;
    messageRef: z.ZodString;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"deadline">;
    deadlineOn: z.ZodNullable<z.ZodString>;
    reason: z.ZodString;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"issue">;
    text: z.ZodString;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"issue_clear">;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    onBehalfOf: z.ZodOptional<z.ZodString>;
    authorTelegramId: z.ZodOptional<z.ZodString>;
    cardKind: z.ZodOptional<z.ZodEnum<{
        model: "model";
        work: "work";
    }>>;
    action: z.ZodLiteral<"at_model">;
    telegramRef: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"delivery">;
    eventRef: z.ZodOptional<z.ZodString>;
    message: z.ZodObject<{
        telegramRef: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodISODateTime>;
        author: z.ZodOptional<z.ZodString>;
        excerpt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    part: z.ZodOptional<z.ZodEnum<{
        video: "video";
        photos: "photos";
    }>>;
    complete: z.ZodDefault<z.ZodBoolean>;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"partly">;
    ref: z.ZodString;
    note: z.ZodOptional<z.ZodString>;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"shot">;
    ref: z.ZodString;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"revision">;
    eventRef: z.ZodOptional<z.ZodString>;
    message: z.ZodObject<{
        telegramRef: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodISODateTime>;
        author: z.ZodOptional<z.ZodString>;
        excerpt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    ordinal: z.ZodDefault<z.ZodNumber>;
    text: z.ZodString;
    part: z.ZodOptional<z.ZodEnum<{
        video: "video";
        photos: "photos";
    }>>;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"revision_done">;
    telegramRef: z.ZodOptional<z.ZodString>;
    eventRef: z.ZodOptional<z.ZodString>;
    ordinal: z.ZodDefault<z.ZodNumber>;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"retract">;
    eventRef: z.ZodString;
    retracts: z.ZodString;
    reason: z.ZodString;
    message: z.ZodOptional<z.ZodObject<{
        telegramRef: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodISODateTime>;
        author: z.ZodOptional<z.ZodString>;
        excerpt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"refused">;
    ref: z.ZodString;
    reason: z.ZodString;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"cancel">;
    reason: z.ZodString;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"message">;
    kind: z.ZodEnum<{
        note: "note";
        repost: "repost";
        confirmation: "confirmation";
    }>;
    eventRef: z.ZodOptional<z.ZodString>;
    message: z.ZodObject<{
        telegramRef: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodISODateTime>;
        author: z.ZodOptional<z.ZodString>;
        excerpt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    onBehalfOf: z.ZodOptional<z.ZodString>;
    authorTelegramId: z.ZodOptional<z.ZodString>;
    cardKind: z.ZodOptional<z.ZodEnum<{
        model: "model";
        work: "work";
    }>>;
    action: z.ZodLiteral<"card">;
    telegramRef: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"accepted_by">;
    acceptedBy: z.ZodString;
    onBehalfOf: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"board">;
    step: z.ZodDiscriminatedUnion<[z.ZodObject<{
        action: z.ZodLiteral<"edit">;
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
        priceMills: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"deadline">;
        deadlineOn: z.ZodNullable<z.ZodString>;
        undoOf: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"fan">;
        pageLabel: z.ZodString;
        fan: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"card">;
        telegramRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"payment">;
        transactionRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"unpay">;
        transactionRef: z.ZodString;
        undoOf: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"checked">;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"at_model">;
        telegramRef: z.ZodOptional<z.ZodString>;
        deadlineOn: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"partly">;
        note: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"shot">;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"revision">;
        note: z.ZodOptional<z.ZodString>;
        part: z.ZodOptional<z.ZodEnum<{
            video: "video";
            photos: "photos";
        }>>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"refused">;
        reason: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"given">;
        messageRef: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"ungive">;
        undoOf: z.ZodOptional<z.ZodNumber>;
        messageRef: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"retract">;
        retracts: z.ZodString;
        reason: z.ZodString;
        undoOf: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"close">;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"cancel">;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"hold">;
        reason: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"unhold">;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"issue_clear">;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"paid_word">;
        word: z.ZodNullable<z.ZodObject<{
            kind: z.ZodEnum<{
                gift: "gift";
                off_platform: "off_platform";
            }>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"fan_asked_clear">;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"accepted_by">;
        acceptedBy: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>], "action">;
    onBehalfOf: z.ZodString;
    requestRef: z.ZodString;
}, z.core.$strict>], "action">;
/** The event a message step names, and what the hub did with it. */
export declare const agentCustomOrderEventSchema: z.ZodObject<{
    ref: z.ZodString;
    result: z.ZodEnum<{
        stored: "stored";
        already: "already";
    }>;
}, z.core.$strip>;
/**
 * Why a named sale does not pay the order (customs facts spec §5): `capability_missing` — the key lacks read:money;
 * `not_found` — no such sale on the key's pages; `order_no_page`, `order_no_fan` — the order names no page or no fan to
 * check it against; `other_model` — a page of another model; `other_fan` — another fan's; `wrong_kind` — not a tip, a
 * subscription or a message purchase, or no live sale; `taken` — another order holds it; `reversed` — the platform took
 * it back; `rejected` — a person took it off this order; `not_allowed` — the order's state takes no payment.
 */
export declare const AGENT_CUSTOM_SALE_REFUSALS: readonly ["capability_missing", "not_found", "order_no_page", "order_no_fan", "other_model", "other_fan", "wrong_kind", "taken", "reversed", "rejected", "not_allowed"];
export type AgentCustomSaleRefusal = (typeof AGENT_CUSTOM_SALE_REFUSALS)[number];
/** One named sale and what became of it. */
export declare const agentCustomSaleOutcomeSchema: z.ZodObject<{
    sale: z.ZodUnion<readonly [z.ZodObject<{
        saleRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        pageLabel: z.ZodString;
        transactionRef: z.ZodString;
    }, z.core.$strict>]>;
    saleRef: z.ZodNullable<z.ZodString>;
    result: z.ZodEnum<{
        refused: "refused";
        linked: "linked";
        already: "already";
    }>;
    reason: z.ZodNullable<z.ZodEnum<{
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
}, z.core.$strip>;
export declare const agentCustomOrderResponseSchema: z.ZodObject<{
    order: z.ZodObject<{
        id: z.ZodNumber;
        pageLabel: z.ZodNullable<z.ZodString>;
        platform: z.ZodNullable<z.ZodString>;
        state: z.ZodEnum<{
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
        modelSlug: z.ZodNullable<z.ZodString>;
        fan: z.ZodNullable<z.ZodObject<{
            platform: z.ZodString;
            fanRef: z.ZodString;
            username: z.ZodNullable<z.ZodString>;
            displayName: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>>;
        model: z.ZodNullable<z.ZodString>;
        version: z.ZodNumber;
        createdAt: z.ZodString;
        code: z.ZodString;
        updatedAt: z.ZodString;
        origin: z.ZodEnum<{
            agent: "agent";
            extension: "extension";
            workboard: "workboard";
            import: "import";
        }>;
        deadlineOn: z.ZodNullable<z.ZodString>;
        overdueDays: z.ZodNullable<z.ZodNumber>;
        leader: z.ZodNullable<z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            phase: z.ZodEnum<{
                check: "check";
                give: "give";
                shoot: "shoot";
            }>;
            product: z.ZodEnum<{
                workboard: "workboard";
                contentops: "contentops";
            }>;
        }, z.core.$strip>>;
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
        payments: z.ZodNumber;
        what: z.ZodString;
        stateAt: z.ZodString;
        buyer: z.ZodNullable<z.ZodString>;
        fanErased: z.ZodBoolean;
        stateWord: z.ZodString;
        stateNote: z.ZodNullable<z.ZodString>;
        stateRef: z.ZodNullable<z.ZodString>;
        givenAt: z.ZodNullable<z.ZodString>;
        givenMessageRef: z.ZodNullable<z.ZodString>;
        givenBy: z.ZodNullable<z.ZodString>;
        acceptedBy: z.ZodNullable<z.ZodString>;
        acceptedByUserId: z.ZodNullable<z.ZodNumber>;
        acceptedByName: z.ZodNullable<z.ZodString>;
        telegramRefs: z.ZodArray<z.ZodString>;
        contentopsRef: z.ZodNullable<z.ZodString>;
        partsDone: z.ZodArray<z.ZodEnum<{
            video: "video";
            photos: "photos";
        }>>;
        openRevisions: z.ZodNumber;
        priceMills: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        facts: z.ZodOptional<z.ZodObject<{
            paid: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            atModel: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            shot: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            given: z.ZodObject<{
                value: z.ZodEnum<{
                    unknown: "unknown";
                    conflict: "conflict";
                    part: "part";
                    yes: "yes";
                    no: "no";
                    wait: "wait";
                }>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        }, z.core.$strip>>;
        sentAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        dueLeftDays: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        deadlineDefault: z.ZodOptional<z.ZodBoolean>;
        paidWord: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            kind: z.ZodEnum<{
                gift: "gift";
                off_platform: "off_platform";
            }>;
            note: z.ZodNullable<z.ZodString>;
            by: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>>;
        holdReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        issue: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            text: z.ZodString;
            by: z.ZodNullable<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strip>>>;
        fanAskedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        move: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            who: z.ZodNullable<z.ZodString>;
            whoKind: z.ZodEnum<{
                owner: "owner";
                none: "none";
                shift: "shift";
                person: "person";
                fan: "fan";
                model: "model";
            }>;
            userId: z.ZodNullable<z.ZodNumber>;
            giver: z.ZodNullable<z.ZodEnum<{
                taker: "taker";
                lead: "lead";
            }>>;
            onShift: z.ZodNullable<z.ZodObject<{
                userId: z.ZodNumber;
                name: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>>;
            what: z.ZodString;
        }, z.core.$strip>>>;
        burning: z.ZodOptional<z.ZodBoolean>;
        cardText: z.ZodString;
        sourceText: z.ZodNullable<z.ZodString>;
        messages: z.ZodArray<z.ZodObject<{
            telegramRef: z.ZodNullable<z.ZodString>;
            eventRef: z.ZodNullable<z.ZodString>;
            ordinal: z.ZodNumber;
            kind: z.ZodEnum<{
                note: "note";
                revision: "revision";
                delivery: "delivery";
                repost: "repost";
                confirmation: "confirmation";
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
        unlinkedSales: z.ZodOptional<z.ZodArray<z.ZodObject<{
            saleRef: z.ZodString;
            pageLabel: z.ZodString;
            kind: z.ZodString;
            grossMills: z.ZodNumber;
            at: z.ZodString;
        }, z.core.$strip>>>;
    }, z.core.$strip>;
    outcome: z.ZodEnum<{
        unchanged: "unchanged";
        changed: "changed";
        created: "created";
    }>;
    event: z.ZodNullable<z.ZodObject<{
        ref: z.ZodString;
        result: z.ZodEnum<{
            stored: "stored";
            already: "already";
        }>;
    }, z.core.$strip>>;
    sales: z.ZodOptional<z.ZodArray<z.ZodObject<{
        sale: z.ZodUnion<readonly [z.ZodObject<{
            saleRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            pageLabel: z.ZodString;
            transactionRef: z.ZodString;
        }, z.core.$strict>]>;
        saleRef: z.ZodNullable<z.ZodString>;
        result: z.ZodEnum<{
            refused: "refused";
            linked: "linked";
            already: "already";
        }>;
        reason: z.ZodNullable<z.ZodEnum<{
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
    }, z.core.$strip>>>;
    taker: z.ZodOptional<z.ZodObject<{
        result: z.ZodEnum<{
            set: "set";
            unchanged: "unchanged";
        }>;
        source: z.ZodNullable<z.ZodEnum<{
            agent: "agent";
            manual: "manual";
            card: "card";
            sale: "sale";
            backfill: "backfill";
        }>>;
        reason: z.ZodNullable<z.ZodEnum<{
            taker_set: "taker_set";
            person_set: "person_set";
            taker_unknown: "taker_unknown";
        }>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/** The reader of the models' groups: the cards it found that no order has, for the lead. */
export declare const agentCustomCardsBodySchema: z.ZodObject<{
    cards: z.ZodArray<z.ZodObject<{
        telegramRef: z.ZodString;
        postedAt: z.ZodOptional<z.ZodString>;
        where: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    complete: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>;
export declare const agentCustomCardsResponseSchema: z.ZodObject<{
    matched: z.ZodArray<z.ZodObject<{
        telegramRef: z.ZodString;
        code: z.ZodString;
    }, z.core.$strip>>;
    opened: z.ZodNumber;
    closed: z.ZodNumber;
}, z.core.$strip>;
/**
 * What the reader found of a custom with no order (needs `read:money` + `read:messages`), each once by `(source, ref)`:
 * a sale (`ref` — Hub's id of the sale: its page, fan, sum and time are Hub's), a message of the fan's chat, of the
 * work chat or of the model's group, a report line. `notCustom` — a candidate the reader read and found no custom:
 * kept dismissed («не кастом»), so it is not offered again. Only a versioned review can resolve an existing finding.
 */
export declare const agentCustomFindingsBodySchema: z.ZodObject<{
    findings: z.ZodArray<z.ZodObject<{
        source: z.ZodEnum<{
            sale: "sale";
            fan_chat: "fan_chat";
            work_chat: "work_chat";
            model_group: "model_group";
            shift_report: "shift_report";
        }>;
        ref: z.ZodString;
        pageLabel: z.ZodOptional<z.ZodString>;
        fanRef: z.ZodOptional<z.ZodString>;
        amountMills: z.ZodOptional<z.ZodNumber>;
        quote: z.ZodOptional<z.ZodString>;
        happenedAt: z.ZodISODateTime;
        notCustom: z.ZodOptional<z.ZodLiteral<true>>;
        proofRef: z.ZodOptional<z.ZodString>;
        review: z.ZodOptional<z.ZodObject<{
            id: z.ZodNumber;
            revision: z.ZodString;
            verdict: z.ZodEnum<{
                order: "order";
                waiting: "waiting";
                reply: "reply";
                delivery: "delivery";
                lead: "lead";
                unclear: "unclear";
            }>;
            deliveryRef: z.ZodOptional<z.ZodString>;
            code: z.ZodOptional<z.ZodString>;
            resolve: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/**
 * A finding answered on a person's word (`customFindingAct`'s body as `step`): the person's own rights, by the board's own
 * answer — the check's leader of its page, the customs lead, the owner; `requestRef` — where they asked.
 */
export declare const agentCustomFindingActBodySchema: z.ZodObject<{
    step: z.ZodDiscriminatedUnion<[z.ZodObject<{
        action: z.ZodLiteral<"record">;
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
        pageLabel: z.ZodOptional<z.ZodString>;
        fan: z.ZodOptional<z.ZodString>;
        priceMills: z.ZodOptional<z.ZodNumber>;
        telegramRef: z.ZodOptional<z.ZodString>;
        acceptedBy: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"link">;
        code: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"dismiss">;
        reason: z.ZodEnum<{
            duplicate: "duplicate";
            delivered: "delivered";
            not_custom: "not_custom";
            sexting: "sexting";
            unused: "unused";
            test: "test";
            not_asked: "not_asked";
            not_agreed: "not_agreed";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        action: z.ZodLiteral<"reopen">;
    }, z.core.$strict>], "action">;
    onBehalfOf: z.ZodString;
    requestRef: z.ZodString;
}, z.core.$strict>;
/** What changed on the key's orders and findings, after a cursor (`after`: the last event's id read; 0 — from the start). */
export declare const agentCustomEventsQuerySchema: z.ZodObject<{
    after: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strict>;
export declare const agentCustomEventsResponseSchema: z.ZodObject<{
    events: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        at: z.ZodString;
        object: z.ZodEnum<{
            custom_order: "custom_order";
            custom_finding: "custom_finding";
        }>;
        code: z.ZodNullable<z.ZodString>;
        findingId: z.ZodNullable<z.ZodNumber>;
        event: z.ZodString;
        door: z.ZodString;
        actor: z.ZodNullable<z.ZodObject<{
            name: z.ZodString;
            login: z.ZodString;
        }, z.core.$strip>>;
        agentKey: z.ZodNullable<z.ZodString>;
        onBehalfOf: z.ZodNullable<z.ZodObject<{
            name: z.ZodString;
            login: z.ZodString;
        }, z.core.$strip>>;
        changes: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    }, z.core.$strip>>;
    next: z.ZodNumber;
    serverNow: z.ZodString;
}, z.core.$strip>;
export declare const agentCustomFindingsResponseSchema: z.ZodObject<{
    findings: z.ZodArray<z.ZodObject<{
        source: z.ZodEnum<{
            sale: "sale";
            fan_chat: "fan_chat";
            work_chat: "work_chat";
            model_group: "model_group";
            shift_report: "shift_report";
        }>;
        ref: z.ZodString;
        outcome: z.ZodEnum<{
            created: "created";
            dismissed: "dismissed";
            unverified: "unverified";
            not_found: "not_found";
            already: "already";
            reviewed: "reviewed";
        }>;
        id: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type CustomOrdersBoardResponse = z.infer<typeof customOrdersBoardResponseSchema>;
export type CustomOrdersDoneResponse = z.infer<typeof customOrdersDoneResponseSchema>;
export type CustomFindingsListResponse = z.infer<typeof customFindingsListResponseSchema>;
export type CustomOrderChangesResponse = z.infer<typeof customOrderChangesResponseSchema>;
export type CustomOrderDetailResponse = z.infer<typeof customOrderDetailResponseSchema>;
export type CustomOrderCreateBody = z.infer<typeof customOrderCreateBodySchema>;
export type CustomLookalikeSale = z.infer<typeof customLookalikeSaleSchema>;
export type CustomOrderPayment = z.infer<typeof customOrderPaymentSchema>;
export type CustomOrderMessage = z.infer<typeof customOrderMessageSchema>;
export type AgentCustomOrder = z.infer<typeof agentCustomOrderSchema>;
export type AgentCustomOrdersQuery = z.infer<typeof agentCustomOrdersQuerySchema>;
export type AgentCustomOrderCreateBody = z.infer<typeof agentCustomOrderCreateBodySchema>;
export type AgentCustomOrderUpdateBody = z.infer<typeof agentCustomOrderUpdateBodySchema>;
export type AgentCustomCardsBody = z.infer<typeof agentCustomCardsBodySchema>;
export type AgentCustomSaleOutcome = z.infer<typeof agentCustomSaleOutcomeSchema>;
export type AgentCustomFindingsBody = z.infer<typeof agentCustomFindingsBodySchema>;
export type AgentCustomFindingsResponse = z.infer<typeof agentCustomFindingsResponseSchema>;
export type AgentCustomFindingActBody = z.infer<typeof agentCustomFindingActBodySchema>;
export type AgentCustomEventsQuery = z.infer<typeof agentCustomEventsQuerySchema>;
export type AgentCustomEventsResponse = z.infer<typeof agentCustomEventsResponseSchema>;
