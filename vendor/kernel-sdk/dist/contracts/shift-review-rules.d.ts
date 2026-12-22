import { type ShiftReviewMessage, type ShiftReviewMine, type TeamShiftReviewResponse } from "./routes-shift-review";
/**
 * The one definition of a shift's quality numbers: «Разбор смены» counts them
 * on its screen (apps/dashboard …/review/shiftReviewView.ts) and «Смены»
 * (`teamChatterNumbers`) on the server, both from the same facts — the
 * chatter's messages, the replies and their median, the fans left without an
 * answer at the end. Pure; over the facts `teamShiftReview` sends, or the same
 * facts the server builds for «Смены» (`ShiftReviewRuleData`).
 *
 * Whose a wait is (2026-11-07): a page can be worked by two people at once, or
 * handed over within a shift. A fan's wait is the reviewed chatter's when the
 * chatter answered it or wrote last before it began. It is a colleague's when
 * the colleague wrote last before it, within the shift or in the
 * SHIFT_REVIEW_REPLY_NORM_SECONDS before it, and was still writing on that page
 * when it ended; or when a colleague answered it who was writing on that page
 * as it began. «Writing on that page» counts the colleague's messages before
 * the shift too: a fan waiting from the last shift, answered by a colleague who
 * sat on the page as this one began, is not the chatter's. Anything else on the
 * chatter's watch is theirs.
 *
 * A deleted message (owner, 2026-11-08) counts as sent once the other side
 * could see it — deleted SHIFT_REVIEW_DELETED_UNSEEN_SECONDS after it was sent
 * or later (`shiftReviewSeen`). One deleted sooner is only shown: a fan's starts
 * no wait, the chatter's answers none and is not among the shift's messages.
 */
/**
 * The reply norm is a band, not a line: the owner put it at «5-10 минут»
 * (2026-11-07); the job description says «до 10 минут». Past the upper end a
 * wait counts as long.
 */
export declare const SHIFT_REVIEW_REPLY_NORM_SECONDS: number;
/** A fan quiet this long inside a wait, who then wrote again, came back. */
export declare const SHIFT_REVIEW_FAN_QUIET_SECONDS: number;
/** What the rules read of a message: `teamShiftReview`'s, or the same facts the server builds for «Смены». */
export type ShiftReviewRuleMessage = Pick<ShiftReviewMessage, "at" | "side" | "by" | "byName" | "mass" | "inShift" | "deletedAt" | "priceMills" | "bought" | "hi" | "pricedHint" | "meaningful"> & {
    ref?: string;
    mine: Pick<ShiftReviewMine, "replySeconds" | "replyTail"> | null;
};
export interface ShiftReviewRuleChat {
    key: string;
    pageLabel: string;
    messages: readonly ShiftReviewRuleMessage[];
}
export interface ShiftReviewRuleData {
    shift: Pick<TeamShiftReviewResponse["shift"], "startedAt" | "endedAt"> & {
        pages?: ReadonlyArray<Pick<TeamShiftReviewResponse["shift"]["pages"][number], "pageLabel" | "watchFrom" | "watchTo">>;
    };
    chats: readonly ShiftReviewRuleChat[];
    waits: TeamShiftReviewResponse["waits"];
    colleagueSpans?: TeamShiftReviewResponse["colleagueSpans"];
}
/** An AI text whose words match the sent text at least this much went out as it was («ИИ без правки»). */
export declare const SHIFT_REVIEW_AI_UNEDITED_MIN_SHARE = 0.98;
/** Where a chatter's message came from, as `teamShiftReview` says it: what «ИИ без правки» reads. */
export type ShiftReviewOriginFacts = Pick<ShiftReviewMine, "origin" | "composedWith" | "aiFeature" | "edited" | "aiShare">;
/** A greeting to a new follower by the Hi button: an AI text, but not a reply in a conversation. */
export declare function shiftReviewHi(mine: Pick<ShiftReviewMine, "composedWith" | "aiFeature">): boolean;
/** A text of the chatter's with words, Hi greetings left out: what «ИИ без правки» is a share of. */
export declare function shiftReviewTextMessage(mine: Pick<ShiftReviewMine, "origin" | "composedWith" | "aiFeature">): boolean;
/**
 * «ИИ без правки»: the AI's text went to the fan as it was. Not a Hi greeting,
 * not a Fix of a command («скажи…»), not changed after it was put in (the
 * extension saw no edit, and at least SHIFT_REVIEW_AI_UNEDITED_MIN_SHARE of the
 * sent words are the AI's). The review's mark of a message, the shift's share
 * on every screen and «Смены» are this one rule.
 */
export declare function shiftReviewAiUnedited(mine: ShiftReviewOriginFacts): boolean;
/** Of the chatter's personal messages (seen, not mass): the texts with words and, of them, the AI's sent as they were. */
export declare function shiftReviewAiCounts(mines: Iterable<ShiftReviewOriginFacts>): {
    textMessages: number;
    aiUnedited: number;
};
/** The other side could see the message: not deleted, or deleted SHIFT_REVIEW_DELETED_UNSEEN_SECONDS after it was sent or later. */
export declare function shiftReviewSeen(message: Pick<ShiftReviewMessage, "at" | "deletedAt">): boolean;
/** The chatter's message of the shift that the fan could see, a mass one too. */
export declare function shiftReviewMine(message: Pick<ShiftReviewRuleMessage, "at" | "deletedAt" | "mine">): boolean;
/**
 * A PPV: a page message with a price, or one the sender's extension reported priced while Hub has no price of it yet
 * (`pricedHint`). The archive's price is `priceMills` (above 0, else null).
 */
export declare function shiftReviewPpv(message: Pick<ShiftReviewRuleMessage, "side" | "priceMills" | "pricedHint">): boolean;
/**
 * The chatter's own PPV: their message of the shift the fan could see, personal (a mailing's PPV is no one's sale),
 * and a PPV (`shiftReviewPpv`). The one rule of every personal PPV number: «Смены», «Разбор смены» (its totals, a
 * chat's «Платные»), the shift audit.
 */
export declare function shiftReviewMinePpv(message: Pick<ShiftReviewRuleMessage, "at" | "deletedAt" | "mine" | "mass" | "side" | "priceMills" | "pricedHint">): boolean;
/**
 * The average of prices, mills, rounded down to a whole mill in integers (never a float: money); null — none. The one
 * average of PPV prices, the server's and a screen's alike.
 */
export declare function averagePriceMills(prices: readonly number[]): number | null;
/** A fan's message the chatter could see. */
export declare function shiftReviewFansMessage(message: Pick<ShiftReviewRuleMessage, "at" | "side" | "deletedAt">): boolean;
export declare function shiftReviewMedian(values: readonly number[]): number | null;
export interface ShiftReviewWait {
    chat: string;
    /** When the fan began waiting, ms; `from` — the same, cut to the shift's start. */
    since: number;
    from: number;
    to: number;
    by: "me" | "other" | "none" | null;
    /** The colleague who ended it. */
    byName: string | null;
    /** The colleague whose wait it is: who wrote last before it, in the shift or just before it, and was still writing on the page at its end. */
    heldBy: string | null;
    /** The fan began waiting before the shift. */
    inherited: boolean;
    /** The fan wrote within the shift while waiting. */
    fanWrote: boolean;
    /**
     * The fan came back: their first message in the counted part of the wait (from the shift's start for a wait from
     * before it) that broke a silence of SHIFT_REVIEW_FAN_QUIET_SECONDS, when, and how long they had been quiet, seconds.
     */
    fanBack: {
        at: number;
        quietSeconds: number;
    } | null;
    /** How long, seconds: a wait from before the shift counts from its start (the approved definition). */
    seconds: number;
    /** The reviewed chatter's (see the file's head). */
    his: boolean;
}
/** The shift's waits, each with whose it is (see the file's head). */
export declare function shiftReviewWaits(data: ShiftReviewRuleData): ShiftReviewWait[];
/** A wait the chatter left without an answer at the end: the fan wrote in the shift, or began waiting in it. */
export declare function shiftReviewUnanswered(wait: ShiftReviewWait): boolean;
/** A fan waiting since before the shift who did not write in it, and got no answer in it. */
export declare function shiftReviewWaitingSilently(wait: ShiftReviewWait): boolean;
/** Keys `<chat>|<to ms>` of waits that are silent tails from past shifts answered by the chatter (`inherited && !fanWrote && by === "me"`). */
export declare function silentTailAnswerKeys(waits: readonly ShiftReviewWait[]): Set<string>;
/**
 * True when the chatter's reply answered a silent tail from a past shift (fan began waiting before the shift and did
 * not write in it): excluded from the shift's reply median and counted separately in `tailReplies`. Live tails (fan
 * wrote again in the shift) stay in the median, counted from the shift's start.
 */
export declare function shiftReviewReplyTail(message: Pick<ShiftReviewRuleMessage, "at" | "mine">, chatKey: string, silentTailAnswers: ReadonlySet<string>): boolean;
export interface ShiftReviewCounts {
    /** The chatter's personal messages of the shift the fans could see: «Сообщения». */
    messages: number;
    /** The chatter's mass messages of the shift. */
    massMessages: number;
    /** How long the fan had waited for each personal message that answered a live wait (silent past-shift tails excluded), seconds. */
    replyDelays: number[];
    /** Personal replies that answered a silent tail from a past shift (`inherited && !fanWrote`): excluded from `replyDelays`. */
    tailReplies: number;
    /** The chatter's fans who wrote in the shift (or began waiting in it) and got no answer before its end: «Без ответа к концу смены». */
    unanswered: number;
    /** Fans waiting since before the shift who did not write in it and got no answer in it. */
    waitingSilently: number;
    /**
     * Of the chatter's personal messages (mass ones are a mailing, not the chatter's sale: never here), the PPVs
     * (`shiftReviewPpv`), the bought ones, and the prices, mills: of every PPV whose price Hub knows, and of the bought ones.
     */
    ppvSent: number;
    ppvBought: number;
    sentPrices: number[];
    boughtPrices: number[];
    /** Each of `replyDelays` with when it was sent, ms: what a period of the shift (the last hour) reads its replies from. */
    replies: Array<{
        at: number;
        seconds: number;
    }>;
}
/** Number of buckets on the review timeline, including breaks and both partial minutes. */
export declare function shiftPulseMinutes(start: number, end: number): number;
/** Journal sparkline: the review's ten-minute bins from its first wall-clock
 * minute. Store raw counts, including zeros and the last partial bucket. */
export declare function shiftPaceBuckets(start: number, end: number, messageTimes: readonly number[]): number[];
/** The shift's numbers, as «Разбор смены» shows them and «Смены» counts them. */
export declare function shiftReviewCounts(data: Pick<ShiftReviewRuleData, "chats">, waits: readonly ShiftReviewWait[]): ShiftReviewCounts;
/**
 * A shift's quality as every screen shows it: the journal, the person's card
 * and the review itself, so one shift never shows two sets of numbers. The
 * words are Workboard's (apps/workboard/src/shared/metrics.ts).
 */
export interface ShiftQuality {
    /** «Ответ, медиана»: the median of the chatter's replies in the shift, whole seconds; null — no reply. */
    replyMedianSeconds: number | null;
    /** «Без ответа к концу»: the chatter's fans who wrote in the shift (or began waiting in it) and got no answer before its end — now, for a shift going on. */
    unansweredAtEnd: number;
    /** «ИИ без правки»: the share (0…1) of the chatter's texts that are the AI's sent as it was; null — no texts. */
    aiUneditedShare: number | null;
}
/** The fields of a shift's numbers in `teamChatterNumbers` its quality reads. */
export interface ChatterNumbersLike {
    replies: number;
    replyMedianSeconds: number | null;
    waitingAtEnd: number;
    textMessages: number;
    aiUnedited: number;
}
/**
 * A shift's quality from `teamChatterNumbers`. Hub counts all three by the
 * review's rules (this file): the reply median, «без ответа к
 * концу» and «ИИ без правки» agree with the shift's «Разбор смены» to the one.
 */
export declare function shiftQualityOf(numbers: ChatterNumbersLike): ShiftQuality;
/** A period's quality: each number the plain average over its shifts that have one («…, в среднем за смену»). */
export interface PeriodQuality {
    /** The shifts averaged. */
    shifts: number;
    replyMedianSeconds: number | null;
    /** Not rounded: «1,4 в среднем за смену». */
    unansweredAtEnd: number | null;
    aiUneditedShare: number | null;
}
export declare function averageShiftQuality(shifts: readonly ShiftQuality[]): PeriodQuality;
