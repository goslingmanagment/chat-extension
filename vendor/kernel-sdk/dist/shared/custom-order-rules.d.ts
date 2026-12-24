/**
 * Заказ кастома: the rules every side shares, pure — an order's states and steps, who may take which step from which
 * state, its overdue days, its four facts, what burns and why, what an undo takes back. Hub enforces them (apps/runtime
 * services/custom-orders), the rows of Workboard and the answers made of them follow them, and the clients read them
 * through packages/contracts, whose schemas say how an order travels.
 */
/**
 * The states. `checked` («Проверен», products plan §4.5, package C3): the team's customs lead (with a team lead — the
 * lead) checked the card and gave it to shooting; the content side (ContentOps «Съёмка») takes it from there.
 */
export declare const CUSTOM_ORDER_STATES: readonly ["recorded", "paid", "checked", "at_model", "partly", "shot", "revision", "refused", "given", "closed", "cancelled"];
export type CustomOrderState = (typeof CUSTOM_ORDER_STATES)[number];
/**
 * The board's steps. Besides the path: `ungive` takes «отдан» back (the order is «снят» again), `retract` takes a
 * delivery back (the shooting's leader), `hold` / `unhold` the order's wait on purpose, `issue_clear` the agent's
 * sentence of a disagreement, `paid_word` the owner's word on the payment, `fan_asked_clear` the fan's «where is it»
 * answered (customs facts spec §6, §7, §9, §10); `accepted_by` the order's taker named or corrected (in every state).
 */
export declare const CUSTOM_ORDER_ACTIONS: readonly ["edit", "deadline", "fan", "card", "payment", "unpay", "checked", "at_model", "partly", "shot", "revision", "refused", "given", "ungive", "retract", "close", "cancel", "hold", "unhold", "issue_clear", "paid_word", "fan_asked_clear", "accepted_by"];
export type CustomOrderAction = (typeof CUSTOM_ORDER_ACTIONS)[number];
/** The only two actions offered directly on a compact board row. */
export declare const CUSTOM_QUICK_ACTIONS: readonly ["at_model", "given"];
/**
 * A fact of an order (customs facts spec §4): `yes` — proven; `part` — partly (some money, some parts, sent and not
 * opened); `no` — not yet; `wait` — not yet, and it is the next move; `conflict` — the sources contradict it (a
 * reversed sale, a refusal); `unknown` — Hub cannot tell.
 */
export declare const CUSTOM_FACT_VALUES: readonly ["yes", "part", "no", "wait", "conflict", "unknown"];
export type CustomFactValue = (typeof CUSTOM_FACT_VALUES)[number];
export interface CustomFact {
    value: CustomFactValue;
    note?: string | undefined;
}
export interface CustomOrderFacts {
    paid: CustomFact;
    atModel: CustomFact;
    shot: CustomFact;
    given: CustomFact;
}
/** The owner's word on an order's payment: shot without payment (`gift`), or paid outside the platform (`off_platform`). */
export declare const CUSTOM_PAID_WORD_KINDS: readonly ["gift", "off_platform"];
export type CustomPaidWordKind = (typeof CUSTOM_PAID_WORD_KINDS)[number];
/** How a step of the system or an agent is taken back (`customUndoSchema` on the wire). */
export type CustomUndo = {
    action: "unpay";
    transactionRef: string;
} | {
    action: "ungive";
    messageRef: string;
} | {
    action: "retract";
    retracts: string;
} | {
    action: "deadline";
    deadlineOn: string | null;
};
/** `K-<number>`: what a person says and types, never one of ContentOps' `CUS-217`. */
export declare function customOrderCode(id: number): string;
/** The order's number from what a person typed: `K-123`, `к-123` (Cyrillic), `K123`, `#K-123`. Null — no code. */
export declare function parseCustomOrderCode(text: string): number | null;
/**
 * The board's steps, and the readers' own: a delivery message, a revision fixed, another message, a delivery taken
 * back, the fan's «where is it», a disagreement of the sources; and the server's own `settle` — the order put where
 * its kept messages say (an import stores messages without a step).
 */
export type CustomStepName = CustomOrderAction | "delivery" | "revision_done" | "message" | "retract" | "settle" | "fan_asked" | "issue";
export declare function isBoardAction(step: CustomStepName): step is CustomOrderAction;
/** The states a delivery moves the order from (to «сдан частично», «снят» or back to «правка»). */
export declare const DELIVERY_MOVES_FROM: readonly CustomOrderState[];
/** The states each step may be taken from. A step that moves the order names its new state in `STEP_TO`. */
export declare const STEP_FROM: Readonly<Record<CustomStepName, readonly CustomOrderState[]>>;
export declare const STEP_TO: Partial<Readonly<Record<CustomOrderAction, CustomOrderState>>>;
/**
 * Each state in people's words: the one table for every door that names an order's step — the board «Кастомы»
 * in Workboard and the extension's fan panel (the wire's `stepLabel`, shown as it is).
 */
export declare const CUSTOM_STATE_WORDS: Readonly<Record<CustomOrderState, string>>;
/** Who looks at an order: a person of a role, the lead (the right «ведёт кастомы»), and the pages they reach. */
export interface CustomViewer {
    userId: number;
    role: "owner" | "team_lead" | "chatter";
    /** The pages whose orders the viewer READS: the team's cut (services/teams.ts) and the login's own pages. */
    pageIds: readonly number[];
    /**
     * The pages the viewer WORKS: the login's own pages (user_page_assignments). A write of the chat's side — «оплата»,
     * «отдан», «Записать кастом» — goes by these (and the step's leader, the owner), never by the team's read cut:
     * «видит команду» of another model reads its orders and changes none. Absent — `pageIds`, as before the cut.
     */
    workPageIds?: readonly number[];
    /** «Ведёт кастомы» (the person right): the steps of an order of no known page. */
    lead: boolean;
    /**
     * The pages whose orders' steps the viewer leads, by phase (products plan §4.5; the one rule is the server's,
     * services/custom-orders/leaders.ts): `check` — «Проверен» and the card's fixes, `shoot` — the content side's steps.
     * Absent: every lead's step by `lead` and the role, as before the rule.
     */
    leads?: {
        check: readonly number[];
        shoot: readonly number[];
    };
}
/** The lead's steps belong to the lead, the owner and a team lead. */
export declare function leadsSteps(viewer: CustomViewer): boolean;
/**
 * Whether the viewer sees the order: the lead and the owner every one; a team lead the orders of their pages and
 * those of no known page; a chatter only the orders of the pages they reach.
 */
export declare function seesOrder(viewer: CustomViewer, order: {
    pageId: number | null;
}): boolean;
/** Whether the viewer resolves a custom with no order: the owner, the customs lead, whoever leads the check of its page. */
export declare function mayResolveCustomFinding(viewer: CustomViewer, finding: {
    pageId: number | null;
}): boolean;
/**
 * The side of an order's step: `check` — recorded, the card checked and given to shooting (the chat's side, Workboard);
 * `shoot` — handed to the model, delivered, revision, refusal, shot (ContentOps «Съёмка»); `give` — given to the fan
 * (the chatter, Workboard). Null — an ended order.
 */
export type CustomPhase = "check" | "shoot" | "give";
export declare function customPhaseOf(state: CustomOrderState): CustomPhase | null;
/** Where a phase is done. */
export declare function customPhaseProduct(phase: CustomPhase): "workboard" | "contentops";
/** Whether the viewer leads a phase of the order (the owner always; an order of no page: the person right, a team lead). */
export declare function leadsPhase(viewer: CustomViewer, order: {
    pageId: number | null;
}, phase: "check" | "shoot"): boolean;
/**
 * Whether the viewer works a page: the owner every page; else the login's own pages (`workPageIds`), or a page whose
 * order's step they lead. An order of no known page: the lead's steps' holders.
 */
export declare function worksOnPage(viewer: CustomViewer, pageId: number | null): boolean;
/** An order as the rights read it; a hold, an issue and the fan's ask, when given, say whether there is one to take off. */
export interface CustomRightsOrder {
    pageId: number | null;
    state: CustomOrderState;
    acceptedByUserId: number | null;
    holdReason?: string | null;
    issue?: unknown;
    fanAskedAt?: unknown;
}
/** Whether the viewer may take `step` on the order now (its state included). */
export declare function mayTakeStep(viewer: CustomViewer, order: CustomRightsOrder, step: CustomOrderAction): boolean;
/** The steps the viewer may take on the order now, in the board's order. */
export declare function stepsFor(viewer: CustomViewer, order: CustomRightsOrder): CustomOrderAction[];
/** The same rights as the detail, without opening every order to discover its buttons. */
export declare function quickStepsFor(viewer: CustomViewer, order: CustomRightsOrder): ("at_model" | "given")[];
/** Days past the deadline while the model has not delivered it whole (as ContentOps counts «просрочено»); null — not overdue. */
export declare function overdueDaysOf(order: {
    state: CustomOrderState;
    deadlineOn: string | null;
}, now: Date): number | null;
/**
 * Moscow days from today to the deadline in every state before «отдан» (0 — today, negative — past it): a shot order
 * still counts until the fan has it, where `overdueDaysOf` stops at «снят». Null — no deadline, or given or ended.
 */
export declare function dueLeftDaysOf(order: {
    state: CustomOrderState;
    deadlineOn: string | null;
}, now: Date): number | null;
/** What an order's four facts are read from: its row and the aggregate of the sales that pay it. */
export interface CustomFactsInput {
    state: CustomOrderState;
    /** The agreed total, gross; null — not named. */
    priceMills: number | null;
    /** How many sales pay the order, and their gross sum (a Fansly sale still pending counts). */
    payments: number;
    paidGrossMills: number;
    /**
     * One of those sales was taken back: OnlyFans wrote its reversal or chargeback as a row of its own. A sale merely
     * missing from a sync window is not taken back; Fansly reports no refund per sale, so on Fansly this is never true.
     */
    paymentReversed: boolean;
    /** The owner's word on the payment (a gift, paid outside the platform); null — none. */
    paidWord: {
        kind: CustomPaidWordKind;
    } | null;
    /** Every file was sent to the fan and a priced one is not bought yet (the pass's mark, `sent_at`); null — not so. */
    sentAt: Date | string | null;
}
/**
 * The four facts of an order (paid, at the model, shot, given), derived from its row and its payments at read time
 * and never stored: the server's board and the order's page read them, and so does the screen. «Given» is «yes» only
 * in the states «отдан» and «закрыт»; «paid» is «yes» only by the price reached or the owner's word.
 */
export declare function customOrderFactsOf(input: CustomFactsInput): CustomOrderFacts;
/** A paid card not at the model: the timer is amber after this long, red after that, and the owner hears of it then. */
export declare const CUSTOM_FORWARD_AMBER_HOURS = 24;
export declare const CUSTOM_FORWARD_RED_HOURS = 48;
/** Shot and nothing sent this long: it burns. */
export declare const CUSTOM_SHOT_UNSENT_HOURS = 12;
/** What an order's urgency is read from: its row, its four facts and the first sale that pays it. */
export interface CustomUrgencyInput {
    state: CustomOrderState;
    deadlineOn: string | null;
    deadlineDefault: boolean;
    stateAt: Date | string;
    stateNote: string | null;
    createdAt: Date | string;
    /** The first sale that pays it, its own time; null — none. */
    firstPaidAt: Date | string | null;
    payments: number;
    paidWord: {
        at: string;
    } | null;
    holdReason: string | null;
    issue: {
        text: string;
    } | null;
    fanAskedAt: Date | string | null;
    sentAt: Date | string | null;
    facts: CustomOrderFacts;
}
export interface CustomUrgency {
    burning: boolean;
    reason: string | null;
    timer: {
        kind: "forwarding";
        level: "amber" | "red";
        since: string;
    } | null;
}
/**
 * The forwarding timer (C3): money linked or the owner's word, the card not at the model yet (recorded, paid, checked),
 * not on hold and no payment taken back — counted from the later of the record and the first sale (or the word): amber
 * from 24 h, red from 48 h; null under 24 h and otherwise. The checks' matters read the same timer (`custom.not_at_model`, the owner's line).
 */
export declare function customForwardTimerOf(input: Omit<CustomUrgencyInput, "issue" | "fanAskedAt" | "sentAt" | "stateNote" | "deadlineOn" | "deadlineDefault" | "stateAt" | "facts"> & {
    facts: Pick<CustomOrderFacts, "paid">;
}, now: Date): CustomUrgency["timer"];
/** What makes an order burn (customs facts spec §7), each with its words. */
export type CustomBurnKind = "issue" | "fan_asked" | "paid_conflict" | "refused" | "overdue" | "shot_unsent";
export interface CustomBurn {
    kind: CustomBurnKind;
    text: string;
}
/**
 * Everything an order burns by, the first being its reason (customs facts spec §7), derived at read time — the board
 * (`customOrderUrgencyOf`) and the checks' matters read the same list, so they never disagree. An open order: an issue
 * (its sentence), the fan asked where it is, a reversed payment, the model's refusal, more than one full day past the
 * deadline, shot and nothing sent for 12 h. After delivery only a reversed payment burns. A hold stops all burns.
 */
export declare function customOrderBurnsOf(input: CustomUrgencyInput, now: Date): CustomBurn[];
/**
 * Whether an order burns and why, or what it waits for, in one line (customs facts spec §7), derived at read time:
 * the first of `customOrderBurnsOf`, else what it waits for. An order on hold never burns.
 */
export declare function customOrderUrgencyOf(input: CustomUrgencyInput, now: Date): CustomUrgency;
/**
 * The reader's routines in «Система → Состояние», as the reader reports them (`PUT /api/v1/agent/system/routines`): the
 * pass every 30 minutes and the nightly reconciliation. A pass that could not read one of its sources reports a failure,
 * not a success, so the last success is what the board calls «Сверено». The keys are the reader's and the board's both.
 */
export declare const CUSTOMS_ROUTINES: {
    readonly reader: {
        readonly key: "customs-reader";
        readonly title: "Кастомы: читатель (каждые 30 минут)";
        readonly periodSeconds: 1800;
    };
    readonly nightly: {
        readonly key: "customs-nightly";
        readonly title: "Кастомы: ночная сверка";
        readonly periodSeconds: 86400;
    };
};
/** The reader is stale: never succeeded, or its last success is older than twice its period and ten minutes. */
export declare function customsReaderStale(readerAt: Date | string | null, now: Date): boolean;
/** The doors whose steps are «изменилось само»: Hub itself, and an agent key. */
export declare const SELF_CHANGE_DOORS: readonly string[];
/**
 * How the viewer takes back one step of an order's history that the system or an agent took — the board's «Отменить»
 * in «За сутки изменилось само» and on the order's facts: a sale linked (`unpay`), «отдан» by a message (`ungive`), a
 * delivery (`retract`), a deadline moved (back to what it was). Null — not such a step, its evidence is off the order
 * already (`applied` false: the sale unlinked, the delivery taken back), the order moved on, or the step is not the
 * viewer's (`may`). The same rule on the server (the changes' list) and on the screen (the order's history).
 */
export declare function customUndoOf(step: {
    event: string;
    door: string;
    changes: Record<string, unknown>;
}, order: {
    state: CustomOrderState;
    deadlineOn: string | null;
    givenMessageRef: string | null;
}, 
/** The step's evidence is still on the order: its sale linked, its delivery not taken back; null — not asked. */
applied: boolean | null, may: (action: CustomOrderAction) => boolean): CustomUndo | null;
/** `YYYY-MM-DD` → `DD.MM.YYYY`. */
export declare function dottedDay(day: string): string;
/** The Moscow day of a moment, `YYYY-MM-DD`. */
export declare function moscowDay(at: Date): string;
