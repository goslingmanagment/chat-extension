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
export const SHIFT_PAUSE_POLICY = {
    /** Minimum full empty minutes with neither a click nor a send to count as a break. */
    minAwayMinutes: 10,
    /** Maximum normal duration of the single main rest break, minutes. */
    restMaxMinutes: 60,
    /** Maximum normal count of additional away breaks besides the main rest. */
    maxAwayCount: 3,
};
const MINUTE_MS = 60_000;
/**
 * Finds all breaks of at least `minAwayMinutes` consecutive full empty minutes with neither a click nor an authored send
 * inside `[max(shiftStart, slotStart), shiftEnd)`.
 *
 * Pre-slot look-in gaps (when a look-in before `slotStart` was joined to the shift) are excluded by starting the window
 * at `max(shiftStart, slotStart)`; the stretch before the first active minute of the window is lateness and is not a
 * break. A closed shift ends at most `CHATTER_SHIFT_IDLE_PAUSE_MINUTES` (10) after its last click, so its idle tail is
 * at most 9 full empty minutes and is never flagged. Pure.
 */
export function shiftSendBreaksOf(input) {
    const minAway = input.minAwayMinutes ?? SHIFT_PAUSE_POLICY.minAwayMinutes;
    const effectiveStart = input.slotStart != null && input.slotStart > input.shiftStart && input.slotStart < input.shiftEnd
        ? input.slotStart
        : input.shiftStart;
    const windowFrom = Math.floor(effectiveStart / MINUTE_MS) * MINUTE_MS;
    const windowTo = Math.floor(input.shiftEnd / MINUTE_MS) * MINUTE_MS;
    if (windowTo - windowFrom < minAway * MINUTE_MS)
        return [];
    const unique = new Set();
    for (const at of input.activeMinutes) {
        const minute = Math.floor(at / MINUTE_MS) * MINUTE_MS;
        if (minute >= windowFrom && minute < windowTo)
            unique.add(minute);
    }
    const active = [...unique].sort((a, b) => a - b);
    const out = [];
    // Nothing done in the window, or the stretch before the first active minute: lateness, not a break.
    if (active.length === 0)
        return out;
    // Interior gaps: full empty minutes strictly between consecutive active minutes [prev + 1m, next).
    for (let index = 1; index < active.length; index += 1) {
        const prev = active[index - 1];
        const next = active[index];
        const gapMinutes = Math.floor((next - prev) / MINUTE_MS) - 1;
        if (gapMinutes >= minAway) {
            out.push({ from: prev + MINUTE_MS, to: next, minutes: gapMinutes });
        }
    }
    // Trailing empty stretch [lastActive + 1m, windowTo).
    const trailFrom = active.at(-1) + MINUTE_MS;
    const trailMinutes = Math.floor((windowTo - trailFrom) / MINUTE_MS);
    if (trailMinutes >= minAway) {
        out.push({ from: trailFrom, to: windowTo, minutes: trailMinutes });
    }
    return out;
}
/**
 * Classifies breaks (no click, no send) under the 10 / 60 / 3 policy:
 * - The single longest break (tie broken by earliest) is `rest` (norm <= 60 min; overrun flagged without counting as an away).
 * - Remaining breaks chronologically: #1..#3 `away`, #4+ `away_excess`.
 * Pure.
 */
export function classifyShiftBreaks(breaks, options) {
    const ordered = [...breaks].sort((a, b) => a.from - b.from || a.to - b.to);
    if (ordered.length === 0) {
        return {
            breaks: [],
            restMinutes: 0,
            restOverrunMinutes: 0,
            awayCount: 0,
            awayExcessCount: 0,
            awayMinutes: 0,
            preliminary: options.ongoing,
        };
    }
    let restIndex = 0;
    for (let index = 1; index < ordered.length; index += 1) {
        if (ordered[index].minutes > ordered[restIndex].minutes)
            restIndex = index;
    }
    let awayOrdinal = 0;
    let awayMinutes = 0;
    const classified = ordered.map((one, index) => {
        if (index === restIndex) {
            return {
                ...one,
                kind: "rest",
                overrunMinutes: Math.max(0, one.minutes - SHIFT_PAUSE_POLICY.restMaxMinutes),
                awayIndex: null,
            };
        }
        awayOrdinal += 1;
        awayMinutes += one.minutes;
        return {
            ...one,
            kind: awayOrdinal <= SHIFT_PAUSE_POLICY.maxAwayCount ? "away" : "away_excess",
            overrunMinutes: 0,
            awayIndex: awayOrdinal,
        };
    });
    const rest = classified[restIndex];
    return {
        breaks: classified,
        restMinutes: rest.minutes,
        restOverrunMinutes: rest.overrunMinutes,
        awayCount: awayOrdinal,
        awayExcessCount: Math.max(0, awayOrdinal - SHIFT_PAUSE_POLICY.maxAwayCount),
        awayMinutes,
        preliminary: options.ongoing,
    };
}
