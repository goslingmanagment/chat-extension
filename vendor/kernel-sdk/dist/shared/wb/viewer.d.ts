import { type WbRevoked, type WbViewer } from "./types";
/** The reader's own rights as the tab gets them: the builders there choose as the ones of Hub do. Another person's never. */
export type WbViewerWire = {
    [Field in keyof WbViewer]: WbViewer[Field] extends ReadonlySet<number> ? number[] : WbViewer[Field] extends ReadonlySet<number> | null ? number[] | null : WbViewer[Field] extends ReadonlyMap<number, ReadonlySet<number>> ? [number, number[]][] : WbViewer[Field];
};
export declare function packViewer(viewer: WbViewer): WbViewerWire;
export declare function unpackViewer(wire: WbViewerWire): WbViewer;
/**
 * What the reader no longer has; none — whatever they saw is still theirs, and only what is more is to come. `after` null —
 * Hub gives them no rows any more. Rather too much than too little: a page lost for its conversations alone is named whole.
 * What their own numbers stand beside (`teamPages`, `teamLogins`) and the pages of one model open nothing by themselves.
 */
export declare function wbLostBetween(before: WbViewer, after: WbViewer | null): WbRevoked[];
