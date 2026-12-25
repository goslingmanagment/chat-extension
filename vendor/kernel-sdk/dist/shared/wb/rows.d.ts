import type { WbKindName, WireChange, WireRow } from "./types";
/** Which rows of a kind: every condition given has to hold, none given — all of them. */
export interface WbWhere {
    keys?: readonly string[];
    pages?: readonly number[];
    users?: readonly number[];
    /** Moscow days, both ends in. */
    days?: {
        from: string;
        to: string;
    };
}
export interface WbNeed extends WbWhere {
    kind: WbKindName;
}
/** What a builder reads. The rows come in no order: whoever shows a list sorts it. */
export interface WbRowSource {
    of<K extends WbKindName>(kind: K, where?: WbWhere): readonly WireRow<K>[];
    one<K extends WbKindName>(kind: K, key: string): WireRow<K> | null;
    /** The part is here: nothing found in it means there is nothing, not that it is still to be loaded. */
    whole(kind: WbKindName, where: WbWhere): boolean;
}
/**
 * Rows in memory, with the knowledge of what is whole here: the server fills it from the database for one answer, a tab
 * keeps it for as long as it lives. A question about a part that is not here whole has no answer (`missing`), so a sum is
 * never made of the beginning of a list. After a part is loaded the stream keeps it whole: every change a reader may see is
 * sent to them, whatever they loaded.
 */
export declare class WbRowSet {
    private readonly kinds;
    private kept;
    /** Grows with every change of the kind: what was built of it before is old. */
    version(kind: WbKindName): number;
    get size(): number;
    /** A frame of the stream, or rows of an answer: an older revision than the one here changes nothing. The kinds that changed. */
    apply(changes: readonly WireChange[]): Set<WbKindName>;
    /** `rows` are everything there is of `needs` for this reader; with them may come the word of what is gone. */
    load(needs: readonly WbNeed[], rows: readonly WireChange[]): Set<WbKindName>;
    /** What `load` makes the same memory of, without these kinds: the parts that are whole, the rows, and the ones that are gone. */
    copy(without: ReadonlySet<WbKindName>): {
        sets: WbNeed[];
        rows: WireChange[];
    };
    /**
     * Down to `max` rows: the oldest days go, each of them whole, and with them the word that they are here. Of a kind the days
     * from `keepFrom` on stay («» — all of them), and so does a row of no day. The kinds that lost something.
     */
    trim(max: number, keepFrom: (kind: WbKindName) => string): Set<WbKindName>;
    /** The rows of the part; null — the part is not here whole. */
    read<K extends WbKindName>(kind: K, where?: WbWhere): readonly WireRow<K>[] | null;
    /** The smallest list the conditions name. */
    private candidates;
    private placesOf;
    private forget;
}
