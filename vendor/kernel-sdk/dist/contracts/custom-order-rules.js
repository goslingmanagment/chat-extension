import { dottedDay, moscowDay, customOrderCode } from "../shared/index";
import { customOrderCardSchema, customOrderIssueSchema, customPaidWordSchema, } from "./custom-orders";
/**
 * Заказ кастома: the rules of an order are in packages/shared/src/custom-order-rules.ts (the rows of Workboard are made
 * by them too) and come out of here for every client; here is what reads the stored documents by the contract's schemas,
 * and the card «📦 Описание заказа» as text.
 */
export { CUSTOM_FORWARD_AMBER_HOURS, CUSTOM_FORWARD_RED_HOURS, CUSTOM_SHOT_UNSENT_HOURS, CUSTOM_STATE_WORDS, CUSTOMS_ROUTINES, DELIVERY_MOVES_FROM, SELF_CHANGE_DOORS, STEP_FROM, STEP_TO, customForwardTimerOf, customOrderBurnsOf, customOrderFactsOf, customOrderUrgencyOf, customPhaseOf, customPhaseProduct, customsReaderStale, customUndoOf, dottedDay, dueLeftDaysOf, isBoardAction, leadsPhase, leadsSteps, mayTakeStep, moscowDay, overdueDaysOf, quickStepsFor, seesOrder, stepsFor, worksOnPage, } from "../shared/index";
/** The parts the card orders: a video unless it says none, and photos when it names how many. */
export function wantedParts(card) {
    const parts = [];
    if (card.wantsVideo !== false)
        parts.push("video");
    if ((card.wantsPhotos ?? 0) > 0)
        parts.push("photos");
    return parts.length === 0 ? ["photos"] : parts;
}
/** The parts the order still waits for: the card orders them and they are not ready in the current round. */
export function waitedParts(order) {
    return wantedParts(order.card).filter((part) => !order.partsDone.includes(part));
}
/** The stored owner's word on the payment, as the wire carries it; null — none, or a shape the contract does not know. */
export function paidWordOf(stored) {
    if (stored === null || typeof stored !== "object" || Array.isArray(stored))
        return null;
    const parsed = customPaidWordSchema.safeParse({ note: null, by: null, ...stored });
    return parsed.success ? parsed.data : null;
}
/** The stored issue of an order, as the wire carries it; null — none, or a shape the contract does not know. */
export function issueOf(stored) {
    if (stored === null || typeof stored !== "object" || Array.isArray(stored))
        return null;
    const parsed = customOrderIssueSchema.safeParse({ by: null, ...stored });
    return parsed.success ? parsed.data : null;
}
// ── The card ────────────────────────────────────────────────────────────────
/** The stored card, its known fields only (a field the contract no longer knows is dropped, never served). */
export function cardOf(stored) {
    const card = {};
    for (const key of Object.keys(customOrderCardSchema.shape)) {
        const value = stored[key];
        if (value !== undefined && value !== null && value !== "")
            card[key] = value;
    }
    const parsed = customOrderCardSchema.safeParse(card);
    if (parsed.success)
        return parsed.data;
    // A field past today's limits (an older import): each field alone, the bad ones out.
    const kept = {};
    for (const [key, value] of Object.entries(card)) {
        if (customOrderCardSchema.safeParse({ [key]: value }).success)
            kept[key] = value;
    }
    return customOrderCardSchema.parse(kept);
}
/** What the order is, in one line: the task's first line without its number. */
export function whatOf(card) {
    const first = (card.task ?? card.photos ?? "").split("\n").map((line) => line.trim()).find((line) => line.length > 0 && line !== "-");
    const text = (first ?? card.duration ?? "").replace(/^\d+[.)]\s*/u, "").trim();
    if (text === "")
        return "Без описания";
    const chars = [...text];
    return chars.length > 140 ? `${chars.slice(0, 139).join("").trimEnd()}…` : text;
}
/** The buyer's link as the card prints it: Fansly `…/<username>/posts`, OnlyFans `…/<username>` or `…/u<number>`. */
export function buyerLinkOf(fan) {
    if (fan.platform === "fansly")
        return fan.username ? `https://fansly.com/${fan.username}/posts` : `https://fansly.com/${fan.fanRef}`;
    return fan.username ? `https://onlyfans.com/${fan.username}` : `https://onlyfans.com/u${fan.fanRef}`;
}
const dash = (value) => (value === undefined || value.trim() === "" ? "-" : value.trim());
/**
 * «Скопировать карточку»: the card in the exact text of today's card (Gengar's skill `custom-tz`, the team's
 * template), the order's code beside the title. An empty section prints «-», as the team does.
 */
export function renderCardText(input) {
    const { card } = input;
    const photoSet = card.duration !== undefined && /фото/iu.test(card.duration) && !/мин|min/iu.test(card.duration);
    const lines = [
        `📦 Описание заказа ${customOrderCode(input.id)}`,
        `Дата: ${card.date ?? dottedDay(moscowDay(input.createdAt))}`,
        `Покупатель: ${input.fan !== null ? buyerLinkOf(input.fan) : dash(input.buyer ?? undefined)}`,
    ];
    if (card.name)
        lines.push(`Имя: ${card.name}`);
    lines.push(`Оплата: ${dash(card.price)}`, `Длительность: ${dash(card.duration)}`, "");
    lines.push(`${photoSet ? "📸" : "🎥"} Описание задания:`, dash(card.task), "");
    if (card.photos)
        lines.push("📸 Фото:", card.photos, "");
    lines.push("👗 Одежда:", dash(card.clothes), "");
    if (card.face)
        lines.push(`🙈 Лицо: ${card.face}`, "");
    lines.push("🗒 Заметки:", dash(card.notes), "");
    lines.push(`🔥Срочность: ${dash(card.urgency)}`);
    lines.push(`⏳Сроки: ${input.deadlineOn !== null ? `До ${dottedDay(input.deadlineOn)}` : dash(card.deadlineNote)}`);
    if (card.attachments && card.attachments.length > 0)
        lines.push("", ...card.attachments);
    return lines.join("\n");
}
