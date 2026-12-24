import { askedPages } from "../asked-pages";
import { workFromRows } from "../work";
const DAY_MS = 86_400_000;
const iso = (ms) => new Date(ms).toISOString();
/** A shift as `teamShifts` sends it. Pure. */
export function teamShiftOf(userId, username, shift) {
    return {
        userId,
        username,
        startedAt: iso(shift.startedAt),
        endedAt: iso(shift.endedAt),
        ongoing: shift.ongoing,
        workedMinutes: shift.workedMinutes,
        pauses: shift.pauses.map((pause) => ({ from: iso(pause.from), to: iso(pause.to) })),
        lastInputAt: iso(shift.lastInputAt),
        lastBeatAt: iso(shift.lastBeatAt),
        pages: [...new Set([...shift.pages.keys(), ...shift.messages.keys()])]
            .map((pageLabel) => ({ pageLabel, activeMinutes: shift.pages.get(pageLabel) ?? 0, messages: shift.messages.get(pageLabel) ?? 0 }))
            .sort((a, b) => b.messages - a.messages || b.activeMinutes - a.activeMinutes),
        authoredMessages: [...shift.messages.values()].reduce((sum, count) => sum + count, 0),
    };
}
/** The window asked, [from, to): the last 24 hours when nothing is said. Whether it may be asked is the route's to say. Pure. */
export function teamShiftsWindowOf(query, now) {
    const to = query.to === undefined ? now : new Date(query.to);
    return { from: query.from === undefined ? new Date(to.getTime() - DAY_MS) : new Date(query.from), to };
}
/** The shifts that run into the window, on the viewer's pages, the newest first. Null — no such page for this reader. */
export const teamShiftsBuilder = {
    operation: "teamShifts",
    build(rows, query, viewer, now) {
        const { from, to } = teamShiftsWindowOf(query, now);
        const pages = askedPages(rows, viewer, query.pageLabel);
        if (pages === undefined)
            return null;
        const shifts = workFromRows(rows, { from: from.getTime(), to: to.getTime(), now: now.getTime(), pages })
            .flatMap(({ userId, username, work }) => (work.kind === "shift" ? [teamShiftOf(userId, username, work)] : []))
            .sort((left, right) => right.startedAt.localeCompare(left.startedAt));
        return { from: from.toISOString(), to: to.toISOString(), shifts, serverNow: now.toISOString() };
    },
};
