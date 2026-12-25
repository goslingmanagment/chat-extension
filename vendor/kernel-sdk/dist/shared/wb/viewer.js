import { WB_KIND_LANES } from "./types";
const list = (ids) => [...ids].sort((left, right) => left - right);
const listOrAll = (ids) => (ids === null ? null : list(ids));
const setOrAll = (ids) => (ids === null ? null : new Set(ids));
export function packViewer(viewer) {
    return {
        ...viewer,
        ownLogins: list(viewer.ownLogins), pages: listOrAll(viewer.pages), assignedPages: listOrAll(viewer.assignedPages),
        chatPages: listOrAll(viewer.chatPages), customsPages: listOrAll(viewer.customsPages), reportUsers: list(viewer.reportUsers),
        ledPages: list(viewer.ledPages), cardLogins: list(viewer.cardLogins), sourceBindings: listOrAll(viewer.sourceBindings),
        teamPages: list(viewer.teamPages), teamLogins: list(viewer.teamLogins),
        relatedPages: [...viewer.relatedPages].map(([page, pages]) => [page, list(pages)]).sort(([left], [right]) => left - right),
    };
}
export function unpackViewer(wire) {
    return {
        ...wire,
        ownLogins: new Set(wire.ownLogins), pages: setOrAll(wire.pages), assignedPages: setOrAll(wire.assignedPages),
        chatPages: setOrAll(wire.chatPages), customsPages: setOrAll(wire.customsPages), reportUsers: new Set(wire.reportUsers),
        ledPages: new Set(wire.ledPages), cardLogins: new Set(wire.cardLogins), sourceBindings: setOrAll(wire.sourceBindings),
        teamPages: new Set(wire.teamPages), teamLogins: new Set(wire.teamLogins),
        relatedPages: new Map(wire.relatedPages.map(([page, pages]) => [page, new Set(pages)])),
    };
}
/**
 * What the reader no longer has; none — whatever they saw is still theirs, and only what is more is to come. `after` null —
 * Hub gives them no rows any more. Rather too much than too little: a page lost for its conversations alone is named whole.
 * What their own numbers stand beside (`teamPages`, `teamLogins`) and the pages of one model open nothing by themselves.
 */
export function wbLostBetween(before, after) {
    const every = [{ kinds: Object.keys(WB_KIND_LANES) }];
    if (after === null || before.userId !== after.userId || before.role !== after.role || before.personId !== after.personId)
        return every;
    if ((before.owner && !after.owner) || (before.ledPages.size > 0 && after.ledPages.size === 0) || (before.cardLogins.size > 0 && after.cardLogins.size === 0))
        return every;
    const pages = new Set();
    for (const field of ["pages", "assignedPages", "chatPages", "customsPages", "ledPages"]) {
        const lost = lostOf(before[field], after[field]);
        if (lost === null)
            return every;
        for (const page of lost)
            pages.add(page);
    }
    const bindings = lostOf(before.sourceBindings, after.sourceBindings);
    const users = new Set(["reportUsers", "ownLogins", "cardLogins"].flatMap((field) => lostOf(before[field], after[field]) ?? []));
    return [
        ...(pages.size > 0 ? [{ pages: [...pages] }] : []),
        ...(users.size > 0 ? [{ users: [...users] }] : []),
        ...(bindings === null || bindings.length > 0 ? [{ kinds: ["source", "sourceFan", "sourceSync", "sourceView"] }] : []),
    ];
}
/** Null — there was everything, and nobody can name what of it went. */
function lostOf(before, after) {
    if (after === null)
        return [];
    return before === null ? null : [...before].filter((id) => !after.has(id));
}
