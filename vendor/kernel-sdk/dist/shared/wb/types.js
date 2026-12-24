/**
 * Workboard's rows as both sides know them: the server that computes and sends them, the browser that keeps them. Pure
 * types and the cursor's text; the tables are in the migration 0487, what a kind is made of in
 * apps/runtime/src/workboard/kind.ts.
 */
/** Every kind of row and the lane that writes it. */
export const WB_KIND_LANES = {
    page: "work", person: "work", team: "work", work: "work", sale: "work", shift: "work", shiftQuality: "work", shiftLive: "work", dayPage: "work", report: "work",
    reportNote: "work", custom: "work", customBoard: "work", customDetail: "work", finding: "work", pot: "work", matter: "work", matterCheck: "work",
    waitingOrders: "work", question: "work", heldSend: "work",
    moneyTask: "work", ledgerPay: "work", ledgerReport: "work", ledgerQuestion: "work", guide: "work",
    sourceHealth: "chat", presence: "chat", burst: "chat", pulse: "chat", pulsePage: "chat", sourceFan: "chat", source: "chat",
    sourceSync: "chat", sourceView: "chat", sourceTexts: "chat",
};
/** The live setting `workboardRows`: how far the rows have come. */
export const WORKBOARD_ROWS_MODES = ["off", "shadow", "serve:owner", "serve"];
export function wbCursorOf(revs) {
    return `c:${revs.chat}.w:${revs.work}`;
}
/** The two revisions of a cursor; null — not one. */
export function parseWbCursor(text) {
    const match = /^c:(\d{1,15})\.w:(\d{1,15})$/.exec(text);
    return match === null ? null : { chat: Number(match[1]), work: Number(match[2]) };
}
