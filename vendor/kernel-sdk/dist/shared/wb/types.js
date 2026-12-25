/**
 * Workboard's rows as both sides know them: the server that computes and sends them, the browser that keeps them. Pure
 * types and the cursor's text; the tables are in the migration 0487, what a kind is made of in
 * apps/runtime/src/workboard/kind.ts.
 */
/** Every kind of row and the lane that writes it. */
export const WB_KIND_LANES = {
    page: "work", person: "work", team: "work", work: "work", sale: "work", shift: "work", shiftQuality: "work", shiftLive: "work", dayPage: "work", report: "work", reportCard: "work",
    custom: "work", customBoard: "work", customDetail: "work", finding: "work", pot: "work", matter: "work", matterCheck: "work",
    waitingOrders: "work", question: "work", heldSend: "work",
    moneyTask: "work", ledgerPay: "work", ledgerReport: "work", ledgerQuestion: "work", guide: "work",
    sourceHealth: "chat", presence: "chat", burst: "chat", pulse: "chat", pulsePage: "chat", sourceFan: "chat", source: "chat",
    sourceSync: "chat", sourceView: "chat", sourceTexts: "chat",
};
/**
 * The kinds no tab holds from the start: a screen names the row it needs. One is opened at a time (a report is up to a hundred
 * kilobytes, an order's whole story ten), there are thousands of them (`pulse`), or other rows are made of them and no screen
 * shows them (`sourceTexts`, `burst`). Nor does a tab keep them for the next visit, so what is told of the time between two
 * visits (`rows?since=`) leaves them out. How much a tab holds of every other kind: apps/runtime/src/workboard/depths.ts.
 */
export const WB_ASKED_KINDS = ["report", "customDetail", "pulse", "sourceFan", "sourceSync", "sourceTexts", "burst"];
export function wbCursorOf(revs) {
    return `c:${revs.chat}.w:${revs.work}`;
}
/** The two revisions of a cursor; null — not one. */
export function parseWbCursor(text) {
    const match = /^c:(\d{1,15})\.w:(\d{1,15})$/.exec(text);
    return match === null ? null : { chat: Number(match[1]), work: Number(match[2]) };
}
