/**
 * A shift's numbers as everything shows them: «Смены», «Мои смены», the person's card, «Разбор смены». How they are counted
 * from the messages is apps/runtime shift-count.ts; what follows from a counted shift is here, one rule for the
 * server, the rows and the screens. Pure.
 */
export declare function shiftReviewMedian(values: readonly number[]): number | null;
/**
 * The average of prices, mills, rounded down to a whole mill in integers (never a float: money); null — none. The one
 * average of PPV prices, the server's and a screen's alike.
 */
export declare function averagePriceMills(prices: readonly number[]): number | null;
/** Number of buckets on the review timeline, including breaks and both partial minutes. */
export declare function shiftPulseMinutes(start: number, end: number): number;
/** Journal sparkline: the review's ten-minute bins from its first wall-clock
 * minute. Store raw counts, including zeros and the last partial bucket. */
export declare function shiftPaceBuckets(start: number, end: number, messageTimes: readonly number[]): number[];
/** What a shift's numbers, or one of its pages' part of them, are made of. */
export interface ShiftNumbersRow {
    /** Personal sends except Hi, over elapsed timeline buckets including breaks. Older stored rows have neither. */
    paceMessages?: number;
    paceMinutes?: number;
    paceSeries?: number[];
    /** The chatter's personal messages of the shift the fans could see. */
    messages: number;
    /** The chatter's mass messages of the shift: in the share of how the messages were written, not in `messages` or the PPVs. */
    massMessages: number;
    /** The chatter's personal PPVs (`shiftReviewPpv`), and of them the bought ones. */
    ppvSent: number;
    ppvBought: number;
    /** The archive's price of each personal PPV sent whose price it knows, and of each bought one, mills. */
    sentPrices: number[];
    boughtPrices: number[];
    /** «Брошенные PPV»: `shiftPpvWithoutFollowUp` SHIFT_ABANDONED_PPV_MIN_AGE_SECONDS before the shift's end. */
    abandonedPpv: number;
    writtenFans: string[];
    paidFans: string[];
    /** How long the fan had waited for each of the chatter's replies (from the shift's start at most), seconds. */
    replyDelays: number[];
    /** How the chatter's messages of the shift, mass ones too, were written: the extension's word on each. */
    composed: {
        hand: number;
        reply: number;
        fix: number;
        other: number;
    };
    /** The chatter's fans who wrote in the shift (or began waiting in it) and got no answer before its end. */
    waitingAtEnd: number;
    /** Of the personal messages, the texts with words (Hi aside) and of them the AI's sent as they were: «ИИ без правки». */
    textMessages: number;
    aiUnedited: number;
}
export type PaceCounts = Pick<ShownShiftNumbers, "paceMessages" | "paceMinutes">;
interface ShiftInput {
    workedMinutes: number;
    row: ShiftNumbersRow;
}
/**
 * The numbers of several pages' parts of one shift together: sums, every price and reply, each fan once. A shift's
 * worked minutes are not a part's: the reader takes them from the shift. Pure.
 */
export declare function mergeShiftNumbersParts(parts: readonly ShiftNumbersRow[]): ShiftNumbersRow;
/**
 * A part of a going shift as its row keeps it: what the clock alone adds to it, minutes and empty buckets, is left to the
 * reader (`goingNumbersAt`), so a minute in which nothing happened changes nothing. Pure.
 */
export declare function goingNumbers({ paceMinutes: _now, ...part }: ShiftNumbersRow): ShiftNumbersRow;
/** The part at `now`. Pure. */
export declare function goingNumbersAt(part: ShiftNumbersRow, startedAt: number, now: number): ShiftNumbersRow;
/** The three marks alone. A team's average needs no fan sets, prices or pace totals for each colleague. */
export declare function qualityOfRow(row: ShiftNumbersRow): ShiftQuality;
/** The numbers as `teamChatterNumbers` and `accountShiftNumbers` send them (contracts `chatterNumbersSchema`). */
export interface ShownShiftNumbers {
    workedMinutes: number;
    /** Both always null: the confirmed reports they were of are gone. */
    revenueMills: number | null;
    revenuePerHourMills: number | null;
    fansWritten: number;
    fansPaid: number;
    messages: number;
    paceMessages?: number | undefined;
    paceMinutes?: number | undefined;
    paceSeries?: number[] | undefined;
    ppvSent: number;
    ppvBought: number;
    ppvAveragePriceMills: number | null;
    ppvSentAveragePriceMills: number | null;
    abandonedPpv: number;
    ppvShare: number | null;
    replies: number;
    replyMedianSeconds: number | null;
    repliesWithinHour: number;
    waitingAtEnd: number;
    composed: {
        hand: number;
        reply: number;
        fix: number;
        other: number;
    };
    textMessages: number;
    aiUnedited: number;
}
/** Across shifts, add elapsed minutes and sends before dividing. A partial period has no pace. */
export declare function shiftPaceTotals(rows: readonly (PaceCounts | null | undefined)[]): PaceCounts;
/**
 * The numbers of one or more shifts together: a fan written to in several counts once; `waitingAtEnd` of several is
 * their average; the median reply is the review's, to the second. Pure.
 */
export declare function numbersOf(shifts: readonly ShiftInput[]): ShownShiftNumbers;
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
 * review's rules (contracts shift-review-rules.ts): the reply median, «без ответа к
 * концу» and «ИИ без правки» agree with the shift's «Разбор смены» to the one.
 */
export declare function shiftQualityOf(numbers: ChatterNumbersLike): ShiftQuality;
/** A shift's numbers beside its money («Смены»). */
export type ShiftNumbersShown = ShiftQuality & PaceCounts & Pick<ShownShiftNumbers, "messages" | "replies" | "repliesWithinHour">;
/** A shift's quality, pace and replies, without the full timeline. Pure. */
export declare function shownNumbersOf(row: ShiftNumbersRow, workedMinutes: number): ShiftNumbersShown;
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
export {};
