/**
 * Shift break policy (10 / 60 / 3, owner, 2026-11-25):
 *
 * - A break is at least `minAwayMinutes` (10) consecutive full empty minutes with neither a click nor an authored send
 *   (the person physically away) inside the shift's working window (`[max(shiftStart, slotStart), shiftEnd)`, so
 *   pre-slot look-in gaps joined to the shift do not masquerade as a break). The stretch from the window's start to the
 *   first active minute is lateness, not a break.
 * - The single longest break >= 10 min is classified as `rest` (norm <= 60 min; minutes past 60 are flagged in
 *   `overrunMinutes` and do NOT count as an extra `away`).
 * - All remaining breaks >= 10 min are classified chronologically: #1..#3 are `away`, #4+ are `away_excess`.
 * - While a shift is ongoing, `preliminary` is true (a longer break later in the shift may still take the `rest` slot).
 * - Pure, constant policy (no `config_settings`, no manual buttons, never subtracts rest from `replySeconds` or alters
 *   Pulse Y-scale).
 */
export declare const SHIFT_PAUSE_POLICY: {
    /** Minimum full empty minutes with neither a click nor a send to count as a break. */
    readonly minAwayMinutes: 10;
    /** Maximum normal duration of the single main rest break, minutes. */
    readonly restMaxMinutes: 60;
    /** Maximum normal count of additional away breaks besides the main rest. */
    readonly maxAwayCount: 3;
};
export type ShiftBreakKind = "rest" | "away" | "away_excess";
export interface ShiftSendBreak {
    /** Start of the first full empty minute (no click, no send), ms. */
    from: number;
    /** End of the last full empty minute (start of the next active minute or shift window end), ms. */
    to: number;
    /** Full empty minutes (`(to - from) / 60_000`). */
    minutes: number;
}
export interface ClassifiedShiftBreak extends ShiftSendBreak {
    kind: ShiftBreakKind;
    /** Minutes past `SHIFT_PAUSE_POLICY.restMaxMinutes` for `rest` (0 when within norm or non-rest). */
    overrunMinutes: number;
    /** 1-based ordinal among non-rest breaks (`1..3` for `away`, `4+` for `away_excess`); null for `rest`. */
    awayIndex: number | null;
}
export interface ShiftPauseSummary {
    breaks: ClassifiedShiftBreak[];
    /** Main rest break minutes (0 when there are no breaks >= `minAwayMinutes`). */
    restMinutes: number;
    /** Minutes by which the main rest break exceeded `restMaxMinutes` (0 when within norm). */
    restOverrunMinutes: number;
    /** Total count of non-rest breaks (`away` + `away_excess`). */
    awayCount: number;
    /** Count of non-rest breaks beyond `maxAwayCount`. */
    awayExcessCount: number;
    /** Total empty minutes across all non-rest breaks. */
    awayMinutes: number;
    /** True while the shift is still ongoing (the longest break may still change). */
    preliminary: boolean;
}
/**
 * Finds all breaks of at least `minAwayMinutes` consecutive full empty minutes with neither a click nor an authored send
 * inside `[max(shiftStart, slotStart), shiftEnd)`.
 *
 * Pre-slot look-in gaps (when a look-in before `slotStart` was joined to the shift) are excluded by starting the window
 * at `max(shiftStart, slotStart)`; the stretch before the first active minute of the window is lateness and is not a
 * break. A closed shift ends at most `CHATTER_SHIFT_IDLE_PAUSE_MINUTES` (10) after its last click, so its idle tail is
 * at most 9 full empty minutes and is never flagged. Pure.
 */
export declare function shiftSendBreaksOf(input: {
    /** Timestamps (ms) of the person's active minutes across all their pages: a click (input) or an authored send. */
    activeMinutes: readonly number[];
    shiftStart: number;
    shiftEnd: number;
    /** Earliest start (ms) of the person's schedule slot(s) overlapping this shift, when known. */
    slotStart?: number | null;
    minAwayMinutes?: number;
}): ShiftSendBreak[];
/**
 * Classifies breaks (no click, no send) under the 10 / 60 / 3 policy:
 * - The single longest break (tie broken by earliest) is `rest` (norm <= 60 min; overrun flagged without counting as an away).
 * - Remaining breaks chronologically: #1..#3 `away`, #4+ `away_excess`.
 * Pure.
 */
export declare function classifyShiftBreaks(breaks: readonly ShiftSendBreak[], options: {
    ongoing: boolean;
}): ShiftPauseSummary;
