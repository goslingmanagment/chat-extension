import type { WbNeed, WbRowSet, WbRowSource } from "./rows";
import type { WbKindName, WbViewer } from "./types";
/**
 * An answer of a screen made of rows, the same on both sides: Hub makes an old GET of it, a tab draws from it with no
 * request. Pure: the same rows, question, reader and moment — the same answer, in whatever order the rows come.
 */
export interface WbBuilder<Query, Answer> {
    /** The operation of the contract it answers. */
    operation: string;
    /** What it cannot tell beside the period before it, it may tell of the period alone: its question is a `PeriodAlone`. */
    alone?: true;
    build(rows: WbRowSource, query: Query, viewer: WbViewer, now: Date): Answer;
}
export type WbBuilt<Answer> = 
/** `kinds` — what it was read from: a change of another kind changes nothing here. */
{
    ok: true;
    value: Answer;
    kinds: ReadonlySet<WbKindName>;
}
/** Not all of it is in memory: load these parts and ask again; more may be asked for then. */
 | {
    ok: false;
    needs: readonly WbNeed[];
};
/**
 * A builder reads as if everything were here. What is not is told by the set, and the answer made without it is thrown
 * away, so a builder names nothing beforehand and cannot forget to.
 */
export declare function wbBuild<Query, Answer>(builder: WbBuilder<Query, Answer>, set: Pick<WbRowSet, "read">, query: Query, viewer: WbViewer, now: Date): WbBuilt<Answer>;
