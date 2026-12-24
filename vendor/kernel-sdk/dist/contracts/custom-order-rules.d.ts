import { type CustomOrderCard, type CustomOrderIssue, type CustomPaidWord } from "./custom-orders";
/**
 * Заказ кастома: the rules of an order are in packages/shared/src/custom-order-rules.ts (the rows of Workboard are made
 * by them too) and come out of here for every client; here is what reads the stored documents by the contract's schemas,
 * and the card «📦 Описание заказа» as text.
 */
export { CUSTOM_FORWARD_AMBER_HOURS, CUSTOM_FORWARD_RED_HOURS, CUSTOM_SHOT_UNSENT_HOURS, CUSTOM_STATE_WORDS, CUSTOMS_ROUTINES, DELIVERY_MOVES_FROM, SELF_CHANGE_DOORS, STEP_FROM, STEP_TO, customForwardTimerOf, customOrderBurnsOf, customOrderFactsOf, customOrderUrgencyOf, customPhaseOf, customPhaseProduct, customsReaderStale, customUndoOf, dottedDay, dueLeftDaysOf, isBoardAction, leadsPhase, leadsSteps, mayTakeStep, moscowDay, overdueDaysOf, quickStepsFor, seesOrder, stepsFor, worksOnPage, type CustomBurn, type CustomBurnKind, type CustomFactsInput, type CustomPhase, type CustomRightsOrder, type CustomStepName, type CustomUrgency, type CustomUrgencyInput, type CustomViewer, } from "../shared/index";
/** The parts the card orders: a video unless it says none, and photos when it names how many. */
export declare function wantedParts(card: CustomOrderCard): Array<"video" | "photos">;
/** The parts the order still waits for: the card orders them and they are not ready in the current round. */
export declare function waitedParts(order: {
    card: CustomOrderCard;
    partsDone: ReadonlyArray<"video" | "photos">;
}): Array<"video" | "photos">;
/** The stored owner's word on the payment, as the wire carries it; null — none, or a shape the contract does not know. */
export declare function paidWordOf(stored: unknown): CustomPaidWord | null;
/** The stored issue of an order, as the wire carries it; null — none, or a shape the contract does not know. */
export declare function issueOf(stored: unknown): CustomOrderIssue | null;
/** The stored card, its known fields only (a field the contract no longer knows is dropped, never served). */
export declare function cardOf(stored: Record<string, unknown>): CustomOrderCard;
/** What the order is, in one line: the task's first line without its number. */
export declare function whatOf(card: CustomOrderCard): string;
/** The buyer's link as the card prints it: Fansly `…/<username>/posts`, OnlyFans `…/<username>` or `…/u<number>`. */
export declare function buyerLinkOf(fan: {
    platform: string;
    fanRef: string;
    username: string | null;
}): string;
/**
 * «Скопировать карточку»: the card in the exact text of today's card (Gengar's skill `custom-tz`, the team's
 * template), the order's code beside the title. An empty section prints «-», as the team does.
 */
export declare function renderCardText(input: {
    id: number;
    card: CustomOrderCard;
    deadlineOn: string | null;
    createdAt: Date;
    buyer: string | null;
    fan: {
        platform: string;
        fanRef: string;
        username: string | null;
    } | null;
}): string;
