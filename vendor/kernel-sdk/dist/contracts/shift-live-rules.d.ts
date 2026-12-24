import type { WbShiftLiveDoc, WbShiftPace } from "../shared/index";
import { z } from "zod";
import { type ShiftReviewRuleData, type ShiftReviewRuleMessage, type ShiftReviewWait } from "./shift-review-rules";
export { SHIFT_ABANDONED_PPV_MIN_AGE_SECONDS, SHIFT_LIVE_ITEMS_MAX, SHIFT_LIVE_PAID_WAIT_SECONDS, SHIFT_LIVE_PPV_MIN_AGE_SECONDS, SHIFT_LIVE_WAIT_OVER_SECONDS, shiftThresholdLeft, type ShiftIfClosedNow, } from "../shared/index";
/** What a going shift still lacks to be counted as one were it closed now; null — nothing, it is one. */
export declare const shiftThresholdLeftSchema: z.ZodObject<{
    leftMinutes: z.ZodNumber;
    leftMessages: z.ZodNumber;
}, z.core.$strip>;
export type ShiftThresholdLeft = z.infer<typeof shiftThresholdLeftSchema>;
/** A PPV of the chatter's nobody followed up (`shiftPpvWithoutFollowUp`). */
export interface ShiftPpvWithoutFollowUp {
    /** The chat's key (`<page label>:<conversation ref>`). */
    chat: string;
    /** When it was sent, ms. */
    at: number;
    /** Its price, mills; null — a PPV whose price Hub does not know yet (`pricedHint`). */
    priceMills: number | null;
    /** How long it has stood by `until`, seconds. */
    ageSeconds: number;
    /** The fan wrote after it (by `until`) and still got no word. */
    fanWrote: boolean;
    /** Another unbought PPV of the chatter in the chat with no follow-up between the two: PPV after PPV. */
    twoInRow: boolean;
}
type FollowUpFacts = Pick<ShiftReviewRuleMessage, "ref" | "at" | "side" | "by" | "mass" | "deletedAt" | "priceMills" | "bought" | "hi" | "pricedHint" | "meaningful">;
/**
 * A page message that follows a PPV up: anyone's (the chatter's or a colleague's, an unreported author's too), free,
 * personal (not a mailing), not an automated or a Hi greeting, seen by the fan, and with a file or words
 * (`meaningful`: an «ok» or an emoji is no follow-up). Pure.
 */
export declare function shiftPpvFollowUp(message: FollowUpFacts): boolean;
/**
 * The chatter's PPVs nobody followed up: sent in [`from`, `until`), personal, not bought, standing at least
 * `minAgeSeconds` (and at most `maxAgeSeconds`) by `until`, with no follow-up (`shiftPpvFollowUp`) after them in their
 * chat by `until`. A page the chatter handed over before `until` (its `watchTo` in `data.shift.pages`, as
 * `shiftReviewWaits` reads it) is weighed by its handover instead: the chatter had only until then to follow a PPV up
 * there. The one rule of a closed shift's «Брошенные PPV» (`SHIFT_ABANDONED_PPV_MIN_AGE_SECONDS` before its end) and
 * of a going shift's PPVs waiting for a word. Oldest first. Pure.
 */
export declare function shiftPpvWithoutFollowUp(data: Pick<ShiftReviewRuleData, "chats"> & {
    shift?: {
        pages?: ShiftReviewRuleData["shift"]["pages"];
    };
}, window: {
    from: number;
    until: number;
    minAgeSeconds: number;
    maxAgeSeconds?: number;
}): ShiftPpvWithoutFollowUp[];
/** M5: the pace's recent window: the replies sent in the last hour. */
export declare const SHIFT_LIVE_PACE_WINDOW_SECONDS: number;
/** M1: a fan Hub saw online this recently is online now. */
export declare const SHIFT_LIVE_FAN_ONLINE_MINUTES = 10;
/** OnlyFans: a confirmed send the archive still lacks this long says the page's events reach Hub late. */
export declare const SHIFT_LIVE_STALE_SEND_SECONDS: number;
/** A fan's PPV purchase for M1's insurance: its time (ms), and the exact message ref bought when Hub already knows it. */
export type ShiftLivePurchase = number | {
    readonly at: number;
    readonly messageRef?: string | null;
};
/**
 * M1: the chatter's PPVs sent in [`from`, `until`) not bought and not followed up (`shiftPpvWithoutFollowUp`), however
 * young, the oldest first. A page the chatter already handed over (its `watchTo` before `until`) is the colleague's now:
 * none of its PPVs waits for this chatter, as no wait of it does (`shiftLiveWaiting`). A purchase is insurance against an
 * archive or an offer not caught up yet: a fan's message purchase in the chat (`purchases`, by chat key) takes its exact
 * message when known, else at most one preceding in-shift PPV not already accounted for (`ppvsTakenByPurchases`). Pure.
 */
export declare function shiftLivePpv(data: Parameters<typeof shiftPpvWithoutFollowUp>[0], window: {
    from: number;
    until: number;
    purchases: ReadonlyMap<string, readonly ShiftLivePurchase[]>;
}): WbShiftLiveDoc["ppvs"];
/** M2: a fan's payment of the shift (`listShiftPaidEvents`), by the chat's key. */
export interface ShiftLivePaidEvent {
    chat: string;
    kind: "ppv" | "tip";
    /** When the fan paid, ms. */
    at: number;
    /** When Hub could know it, ms (OnlyFans: the later of the platform's time and the row's). */
    knownAt: number;
}
/**
 * M2: the payments with no word to the fan since: no page message answering the fan at or after the payment's own time
 * (`answers`: by chat key, the times of the page's personal messages and of the chatter's confirmed sends the archive does
 * not hold yet, ms). Pure.
 */
export declare function shiftLivePaid(events: readonly ShiftLivePaidEvent[], answers: ReadonlyMap<string, readonly number[]>): WbShiftLiveDoc["paid"];
/**
 * M3: the chatter's fans waiting for an answer at `until` (`shiftReviewWaits`, the review's «без ответа» rule
 * `shiftReviewUnanswered`): a wait still open then, not cut by a handover of its page. One from before the shift is
 * counted from its start. Pure.
 */
export declare function shiftLiveWaiting(waits: readonly ShiftReviewWait[], until: number): WbShiftLiveDoc["waits"];
/**
 * M5 from the shift's replies (`shiftReviewCounts.replies`: each counted reply with when it was sent, ms): the median of
 * the last hour's beside the whole shift's, whole seconds. Pure.
 */
export declare function shiftLivePace(replies: ReadonlyArray<{
    at: number;
    seconds: number;
}>, now: number): WbShiftPace;
/**
 * OnlyFans' late events from the chatter's own sends (no read of its own): a page is late when a confirmed send of the
 * chatter's is still not in the archive SHIFT_LIVE_STALE_SEND_SECONDS after it, and no later send of theirs there is
 * (one send the archive never took, with the later ones in it, is that send's, not the page's). Since the first such
 * send, by page. Quiet pages are never late here: no send, no word. Pure.
 */
export declare function shiftLiveStaleBySends(sends: ReadonlyArray<{
    page: string;
    at: number;
    inArchive: boolean;
}>, now: number): Map<string, number>;
