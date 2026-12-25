import type { WbWorkDoc } from "./kinds/work";
import type { WbRowSource } from "./rows";
import type { WireRow } from "./types";
/** Idle minutes that still count as work; from this one on it is a pause. */
export declare const CHATTER_SHIFT_IDLE_PAUSE_MINUTES = 10;
/** The extension silent this long after an action was closed (or the computer asleep): the idle after its last beat is no work. */
export declare const CHATTER_SHIFT_CLOSED_SILENT_MINUTES = 10;
/** The work before such a silence ends this long after the extension's last open minute (a beat comes once a minute). */
export declare const CHATTER_SHIFT_CLOSED_GRACE_MINUTES = 2;
/** What does not move with the clock. Moments are ms; the maps are by page label. */
interface WorkFacts {
    kind: "shift" | "visit";
    startedAt: number;
    /** The start of its last minute with an action, ms. */
    lastInputAt: number;
    /** The start of its last minute the extension beat in, ms: a silence since says the extension is closed or offline. */
    lastBeatAt: number;
    /** Active minutes per page. */
    pages: Map<string, number>;
    /** Messages per page. */
    messages: Map<string, number>;
    /** The pages whose sales it holds, and from when, ms. */
    salesSince: Map<string, number>;
    /**
     * A shift still going, as it would stand were it closed now: the rules of a shift that is over (its tail of pieces with
     * too few messages cut, its edges kept as at a close), its work and the person's messages. A going shift is a shift by
     * a few messages; closed it needs CHATTER_SHIFT_MIN_WORKED_MINUTES and CHATTER_SHIFT_MIN_MESSAGES (contracts
     * `shiftThresholdLeft`). The body alone, as a close judges it: the look-ins before it join only a shift that passes
     * the threshold, so they never count towards it. Absent — over, already handed in, or a visit.
     */
    ifClosedNow?: {
        workedMinutes: number;
        messages: number;
    };
}
/** A piece of work at a moment. */
export interface ComputedWork extends WorkFacts {
    endedAt: number;
    ongoing: boolean;
    workedMinutes: number;
    /** A break going on now is one too: from the end of the work before it to now. */
    pauses: Array<{
        from: number;
        to: number;
    }>;
}
/** A piece of work before the moment is known: the same until the data changes or `goesUntil` comes. */
export interface StandingWork extends WorkFacts {
    /** Null — it goes on. */
    endedAt: number | null;
    /** Of one going on, the work up to its last action. */
    workedMinutes: number;
    /** Of one going on, the breaks before its last action. */
    pauses: Array<{
        from: number;
        to: number;
    }>;
    /** Going on: with no action it is over at this moment. */
    goesUntil: number | null;
    /**
     * Going on: the first minute within the idle after its last action that the extension was open in and then not for
     * CHATTER_SHIFT_CLOSED_SILENT_MINUTES, as far as is known. Null — it beat on through that idle.
     */
    silentFrom: number | null;
}
/**
 * The idle since the last action that is work by `now`, ms: up to CHATTER_SHIFT_IDLE_PAUSE_MINUTES, but no further than the
 * extension's last open minute and a little when it then went silent for long: closed, or the computer asleep. Pure.
 */
export declare function idleWorkedBy(lastInputAt: number, silentFrom: number | null, now: number): number;
/** The piece as it is at `now`, before its `goesUntil`: one going on is worked and paused up to now. Pure. */
export declare function workAt({ endedAt, goesUntil: _until, silentFrom, ...work }: StandingWork, now: number): ComputedWork;
/** The instant in the middle of a piece of work: the Moscow day holding most of it holds this (a tie: the day it began). Pure. */
export declare function middleOfWork(work: {
    startedAt: number;
    endedAt: number;
}): number;
/** The shift's pages as «Смены» lists them: most messages first, then most active minutes. Pure. */
export declare function shiftPageLabels(shift: Pick<ComputedWork, "pages" | "messages">): string[];
/** How many of a piece's pages hold sales, and how many were written on. */
export interface WorkedPages {
    selling: number;
    written: number;
}
/**
 * What a piece of work is to a view of some of its pages (`seen` of `whole`): a shift that worked none of them is only a
 * look-in at them. Pure.
 */
export declare function kindSeenOnPages(work: {
    kind: "shift" | "visit";
    ongoing: boolean;
}, whole: WorkedPages, seen: WorkedPages): "shift" | "visit";
/** A piece of work as a view of `labels` sees it (`kindSeenOnPages`); null — nothing of it there. Pure. */
export declare function workOnPages(work: ComputedWork, labels: ReadonlySet<string>): ComputedWork | null;
/** No piece of work is longer: a question about a window looks this far before it for the ones that run into it. */
export declare const WORK_LONGEST_MS: number;
export declare const workKeyOf: (userId: number, startedAt: number) => string;
export declare function parseWorkKey(key: string): {
    userId: number;
    startedAt: number;
};
/** The piece of a row at a moment. `salesSince` as the rule gave it, an owner's too (`holdsSales`). Pure. */
export declare function workOfDoc(doc: WbWorkDoc, now: number): ComputedWork;
/** A piece of work of the rows, cut to the pages asked. */
export interface WorkOfRows {
    userId: number;
    username: string;
    personId: number | null;
    work: ComputedWork;
}
/**
 * The piece of a row at a moment, on these pages (null — on every one): cut to them first, and an owner's sales taken out
 * after, as the server's own reads do. Null — nothing of it there. Pure.
 */
export declare function workOfRow(row: Pick<WireRow<"work">, "i" | "x">, now: number, pages: ReadonlySet<number> | null): WorkOfRows | null;
/** Everyone's work that runs into [from, to), on these pages (null — on every one). By login, then by start. Pure. */
export declare function workFromRows(rows: WbRowSource, input: {
    from: number;
    to: number;
    now: number;
    pages: ReadonlySet<number> | null;
    users?: readonly number[];
}): WorkOfRows[];
export {};
