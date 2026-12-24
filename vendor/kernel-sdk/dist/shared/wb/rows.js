/**
 * Rows in memory, with the knowledge of what is whole here: the server fills it from the database for one answer, a tab
 * keeps it for as long as it lives. A question about a part that is not here whole has no answer (`missing`), so a sum is
 * never made of the beginning of a list. After a part is loaded the stream keeps it whole: every change a reader may see is
 * sent to them, whatever they loaded.
 */
export class WbRowSet {
    kinds = new Map();
    kept(kind) {
        let kept = this.kinds.get(kind);
        if (kept === undefined) {
            kept = { rows: new Map(), gone: new Map(), byDay: new Map(), byPage: new Map(), byUser: new Map(), whole: [], asked: new Set(), version: 0 };
            this.kinds.set(kind, kept);
        }
        return kept;
    }
    /** Grows with every change of the kind: what was built of it before is old. */
    version(kind) {
        return this.kinds.get(kind)?.version ?? 0;
    }
    get size() {
        return [...this.kinds.values()].reduce((sum, kept) => sum + kept.rows.size, 0);
    }
    /** A frame of the stream, or rows of an answer: an older revision than the one here changes nothing. The kinds that changed. */
    apply(changes) {
        const changed = new Set();
        // What is gone goes first: a row handed to another reader and back within one frame stays.
        for (const change of [...changes].sort((left, right) => Number("del" in right) - Number("del" in left))) {
            const kept = this.kept(change.k);
            const known = kept.rows.get(change.i);
            if (change.r < Math.max(known?.r ?? 0, kept.gone.get(change.i) ?? 0))
                continue;
            if ("del" in change) {
                kept.gone.set(change.i, change.r);
                if (known === undefined)
                    continue;
                this.forget(kept, known);
            }
            else {
                if (known !== undefined && known.r === change.r)
                    continue;
                if (known !== undefined)
                    this.forget(kept, known);
                kept.gone.delete(change.i);
                kept.rows.set(change.i, change);
                for (const [index, value] of this.placesOf(kept, change)) {
                    const keys = index.get(value);
                    if (keys === undefined)
                        index.set(value, new Set([change.i]));
                    else
                        keys.add(change.i);
                }
            }
            changed.add(change.k);
        }
        for (const kind of changed)
            this.kept(kind).version += 1;
        return changed;
    }
    /** `rows` are everything there is of `needs` for this reader. */
    load(needs, rows) {
        const changed = this.apply(rows);
        for (const { kind, keys, ...where } of needs) {
            const kept = this.kept(kind);
            if (keys !== undefined)
                for (const key of keys)
                    kept.asked.add(key);
            else if (!covered(kept.whole, where))
                kept.whole.push(where);
            if (!changed.has(kind))
                kept.version += 1;
            changed.add(kind);
        }
        return changed;
    }
    /** The rows a reader may no longer have. What is left stays whole: it is all there is for them. */
    drop(what) {
        if (what === "all") {
            this.kinds.clear();
            return;
        }
        for (const [kind, kept] of this.kinds) {
            if ("kinds" in what) {
                if (what.kinds.includes(kind))
                    this.kinds.delete(kind);
                continue;
            }
            const lost = [...kept.rows.values()].filter((row) => ("pages" in what
                ? row.p !== undefined && what.pages.includes(row.p)
                : row.u !== undefined && what.users.includes(row.u)));
            for (const row of lost)
                this.forget(kept, row);
            if (lost.length > 0)
                kept.version += 1;
        }
    }
    /**
     * Down to `max` rows: the oldest days go, each of them whole, and with them the word that they are here. Of a kind the days
     * from `keepFrom` on stay («» — all of them), and so does a row of no day. The kinds that lost something.
     */
    trim(max, keepFrom) {
        const lost = new Set();
        let over = this.size - max;
        if (over <= 0)
            return lost;
        const counts = new Map();
        for (const [kind, { byDay }] of this.kinds) {
            const from = keepFrom(kind);
            for (const [day, keys] of byDay)
                if (day < from)
                    counts.set(day, (counts.get(day) ?? 0) + keys.size);
        }
        let before = "";
        for (const day of [...counts.keys()].sort()) {
            if (over <= 0)
                break;
            over -= counts.get(day);
            before = nextDay(day);
        }
        for (const [kind, kept] of this.kinds) {
            const from = keepFrom(kind) < before ? keepFrom(kind) : before;
            const old = [...kept.byDay].flatMap(([day, keys]) => (day < from ? [...keys] : []));
            if (old.length === 0)
                continue;
            for (const key of old) {
                this.forget(kept, kept.rows.get(key));
                kept.asked.delete(key);
            }
            kept.whole = kept.whole.flatMap((part) => {
                if (part.days === undefined)
                    return [{ ...part, days: { from, to: LAST_DAY } }];
                return part.days.to < from ? [] : [{ ...part, days: { from: part.days.from < from ? from : part.days.from, to: part.days.to } }];
            });
            kept.version += 1;
            lost.add(kind);
        }
        return lost;
    }
    /** The rows of the part; null — the part is not here whole. */
    read(kind, where = {}) {
        const kept = this.kinds.get(kind);
        if (kept === undefined)
            return null;
        const { keys, ...part } = where;
        if (keys === undefined) {
            if (!covered(kept.whole, part))
                return null;
        }
        else if (keys.some((key) => !kept.rows.has(key) && !kept.asked.has(key) && !kept.gone.has(key)) && !covered(kept.whole, part)) {
            return null;
        }
        return this.candidates(kept, where).filter((row) => matches(row, where));
    }
    /** The smallest list the conditions name. */
    candidates(kept, where) {
        const rows = (keys) => [...keys].flatMap((key) => kept.rows.get(key) ?? []);
        if (where.keys !== undefined)
            return rows(new Set(where.keys));
        if (where.users !== undefined)
            return where.users.flatMap((user) => rows(kept.byUser.get(user) ?? []));
        if (where.days !== undefined) {
            const { from, to } = where.days;
            return [...kept.byDay].flatMap(([day, keys]) => (day >= from && day <= to ? rows(keys) : []));
        }
        if (where.pages !== undefined)
            return where.pages.flatMap((page) => rows(kept.byPage.get(page) ?? []));
        return [...kept.rows.values()];
    }
    placesOf(kept, row) {
        const places = [];
        if (row.d !== undefined)
            places.push([kept.byDay, row.d]);
        if (row.p !== undefined)
            places.push([kept.byPage, row.p]);
        if (row.u !== undefined)
            places.push([kept.byUser, row.u]);
        return places;
    }
    forget(kept, row) {
        kept.rows.delete(row.i);
        for (const [index, value] of this.placesOf(kept, row))
            index.get(value)?.delete(row.i);
    }
}
function matches(row, where) {
    return (where.pages === undefined || (row.p !== undefined && where.pages.includes(row.p)))
        && (where.users === undefined || (row.u !== undefined && where.users.includes(row.u)))
        && (where.days === undefined || (row.d !== undefined && row.d >= where.days.from && row.d <= where.days.to));
}
/** Whether what is asked lies whole inside the parts: each of one part's conditions is no narrower, and the days may be of several. */
function covered(whole, asked) {
    const among = (part, want) => part === undefined || (want !== undefined && want.every((id) => part.includes(id)));
    const wide = whole.filter((part) => among(part.pages, asked.pages) && among(part.users, asked.users));
    if (wide.some((part) => part.days === undefined))
        return true;
    if (asked.days === undefined)
        return false;
    let from = asked.days.from;
    for (const { days } of wide.sort((left, right) => (left.days.from < right.days.from ? -1 : 1))) {
        if (days.from > from)
            return false;
        if (days.to >= asked.days.to)
            return true;
        if (days.to >= from)
            from = nextDay(days.to);
    }
    return false;
}
const LAST_DAY = "9999-12-31";
const nextDay = (day) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
