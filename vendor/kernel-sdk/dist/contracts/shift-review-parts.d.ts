import { type ShiftReviewChat, type ShiftReviewChatAsk, type ShiftReviewChatLine, type ShiftReviewTotals, type TeamShiftReviewChatResponse, type TeamShiftReviewResponse, type TeamShiftReviewSearchResponse, type TeamShiftReviewSummaryResponse } from "./routes-shift-review";
/**
 * «Разбор смены» in parts: the summary the screen opens with, one conversation, and a search for a word. All three are
 * cut from the one review (`teamShiftReview`), by Hub (services/shift-review.ts) and by the demo alike, so a number or a
 * mark is never decided a second time and no part shows what the whole would not. Pure.
 */
/** A chat of the summary: the fan, and what its messages come to; no message's words. */
export declare function shiftReviewChatLine({ messages, ...chat }: ShiftReviewChat): ShiftReviewChatLine;
/** The shift's numbers over its pulse, as «Смены» counts them. */
export declare function shiftReviewTotals(review: TeamShiftReviewResponse): ShiftReviewTotals;
export declare function shiftReviewSummary(review: TeamShiftReviewResponse): TeamShiftReviewSummaryResponse;
export type ShiftReviewChatRun = Omit<TeamShiftReviewChatResponse, "serverNow">;
/**
 * A run of a chat's messages within `bytes`, at least one of them: the latest ones, those after or before a message, or
 * around it, half of the room on each side at first. Null — the chat has no such message.
 */
export declare function shiftReviewChatRun(chat: ShiftReviewChat, ask: ShiftReviewChatAsk, bytes?: number): ShiftReviewChatRun | null;
/**
 * The words anywhere in the review: in a fan's names and ids, a page's label and the messages, whatever the case and as
 * they are typed (no pattern in them means anything).
 */
export declare function shiftReviewSearch(chats: readonly ShiftReviewChat[], words: string, side?: "fan" | "page"): Omit<TeamShiftReviewSearchResponse, "serverNow">;
