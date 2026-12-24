const list = (ids) => [...ids].sort((left, right) => left - right);
const listOrAll = (ids) => (ids === null ? null : list(ids));
const setOrAll = (ids) => (ids === null ? null : new Set(ids));
export function packViewer(viewer) {
    return {
        ...viewer,
        ownLogins: list(viewer.ownLogins), pages: listOrAll(viewer.pages), assignedPages: listOrAll(viewer.assignedPages),
        chatPages: listOrAll(viewer.chatPages), customsPages: listOrAll(viewer.customsPages), reportUsers: list(viewer.reportUsers),
        ledPages: list(viewer.ledPages), sourceBindings: listOrAll(viewer.sourceBindings),
        teamPages: list(viewer.teamPages), teamLogins: list(viewer.teamLogins),
        relatedPages: [...viewer.relatedPages].map(([page, pages]) => [page, list(pages)]).sort(([left], [right]) => left - right),
    };
}
export function unpackViewer(wire) {
    return {
        ...wire,
        ownLogins: new Set(wire.ownLogins), pages: setOrAll(wire.pages), assignedPages: setOrAll(wire.assignedPages),
        chatPages: setOrAll(wire.chatPages), customsPages: setOrAll(wire.customsPages), reportUsers: new Set(wire.reportUsers),
        ledPages: new Set(wire.ledPages), sourceBindings: setOrAll(wire.sourceBindings),
        teamPages: new Set(wire.teamPages), teamLogins: new Set(wire.teamLogins),
        relatedPages: new Map(wire.relatedPages.map(([page, pages]) => [page, new Set(pages)])),
    };
}
