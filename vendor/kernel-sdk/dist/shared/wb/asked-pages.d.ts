import type { WbRowSource } from "./rows";
import type { WbViewer } from "./types";
/** The pages a question about the team is of: the reader's (null — every one), or the one asked. Undefined — no such page for this reader. */
export declare function askedPages(rows: WbRowSource, viewer: WbViewer, pageLabel: string | undefined): ReadonlySet<number> | null | undefined;
