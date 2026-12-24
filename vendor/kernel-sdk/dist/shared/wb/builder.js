/**
 * A builder reads as if everything were here. What is not is told by the set, and the answer made without it is thrown
 * away, so a builder names nothing beforehand and cannot forget to.
 */
export function wbBuild(builder, set, query, viewer, now) {
    const needs = [];
    const kinds = new Set();
    const read = (kind, where) => {
        kinds.add(kind);
        const found = set.read(kind, where);
        if (found === null)
            needs.push({ kind, ...where });
        return found;
    };
    const rows = {
        of(kind, where = {}) {
            return read(kind, where) ?? [];
        },
        one(kind, key) {
            return rows.of(kind, { keys: [key] })[0] ?? null;
        },
        whole(kind, where) {
            return read(kind, where) !== null;
        },
    };
    try {
        const value = builder.build(rows, query, viewer, now);
        return needs.length > 0 ? { ok: false, needs: together(needs) } : { ok: true, value, kinds };
    }
    catch (error) {
        // It stumbled over what is not here yet.
        if (needs.length > 0)
            return { ok: false, needs: together(needs) };
        throw error;
    }
}
/** The rows asked for one by one, as one question a kind. */
function together(needs) {
    const keys = new Map();
    const parts = needs.filter((need) => {
        if (need.keys === undefined)
            return true;
        const known = keys.get(need.kind) ?? new Set();
        for (const key of need.keys)
            known.add(key);
        keys.set(need.kind, known);
        return false;
    }).map(({ kind, pages, users, days }) => ({ kind, ...(pages ? { pages } : {}), ...(users ? { users } : {}), ...(days ? { days } : {}) }));
    return [...parts, ...[...keys].map(([kind, asked]) => ({ kind, keys: [...asked] }))];
}
