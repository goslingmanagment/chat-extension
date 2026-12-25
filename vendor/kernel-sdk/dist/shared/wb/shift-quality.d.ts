import type { WbRowSource } from "./rows";
import { type PeriodQuality, type ShiftNumbersRow } from "./shift-numbers";
import { type WorkOfRows } from "./work";
/** A shift with its numbers on the pages asked. */
export interface NumberedShift extends WorkOfRows {
    row: ShiftNumbersRow;
}
/**
 * The shifts that run into [from, to), on these pages (null — on every one), each with its numbers there. One whose numbers
 * could not be counted is left out: nothing of it is better than zeros. Pure.
 */
export declare function shiftsWithNumbers(rows: WbRowSource, input: {
    from: number;
    to: number;
    now: number;
    pages: ReadonlySet<number> | null;
    users?: readonly number[];
}): NumberedShift[];
/** The team's average over its closed shifts; null — none. `personOf` — a login of nobody is a person of its own. Pure. */
export declare function teamAverageOf<Shift extends Pick<NumberedShift, "userId" | "row">>(closed: readonly Shift[], personOf: (shift: Shift) => number | null): (PeriodQuality & {
    people: number;
}) | null;
