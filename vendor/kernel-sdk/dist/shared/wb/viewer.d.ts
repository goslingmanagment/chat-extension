import type { WbViewer } from "./types";
/** The reader's own rights as the tab gets them: the builders there choose as the ones of Hub do. Another person's never. */
export type WbViewerWire = {
    [Field in keyof WbViewer]: WbViewer[Field] extends ReadonlySet<number> ? number[] : WbViewer[Field] extends ReadonlySet<number> | null ? number[] | null : WbViewer[Field] extends ReadonlyMap<number, ReadonlySet<number>> ? [number, number[]][] : WbViewer[Field];
};
export declare function packViewer(viewer: WbViewer): WbViewerWire;
export declare function unpackViewer(wire: WbViewerWire): WbViewer;
