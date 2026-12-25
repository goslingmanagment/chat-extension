import { moscowDayOfMs } from "../time";
/**
 * A piece of a person's work as everything reads it. What a piece is, is found from the minutes and messages (apps/runtime
 * chatter-work.ts); here is what follows for a moment and for some of the pages, one rule for the server, the rows and
 * the screens.
 */
const MINUTE_MS = 60_000;
/** Idle minutes that still count as work; from this one on it is a pause. */
export const CHATTER_SHIFT_IDLE_PAUSE_MINUTES = 10;
/** The extension silent this long after an action was closed (or the computer asleep): the idle after its last beat is no work. */
export const CHATTER_SHIFT_CLOSED_SILENT_MINUTES = 10;
/** The work before such a silence ends this long after the extension's last open minute (a beat comes once a minute). */
export const CHATTER_SHIFT_CLOSED_GRACE_MINUTES = 2;
/**
 * The idle since the last action that is work by `now`, ms: up to CHATTER_SHIFT_IDLE_PAUSE_MINUTES, but no further than the
 * extension's last open minute and a little when it then went silent for long: closed, or the computer asleep. Pure.
 */
export function idleWorkedBy(lastInputAt, silentFrom, now) {
    const counted = Math.min(now - lastInputAt, CHATTER_SHIFT_IDLE_PAUSE_MINUTES * MINUTE_MS);
    return silentFrom !== null && now - silentFrom >= CHATTER_SHIFT_CLOSED_SILENT_MINUTES * MINUTE_MS
        ? Math.min(counted, silentFrom + CHATTER_SHIFT_CLOSED_GRACE_MINUTES * MINUTE_MS - lastInputAt)
        : counted;
}
/** The piece as it is at `now`, before its `goesUntil`: one going on is worked and paused up to now. Pure. */
export function workAt({ endedAt, goesUntil: _until, silentFrom, ...work }, now) {
    if (endedAt !== null)
        return { ...work, endedAt, ongoing: false };
    const idle = idleWorkedBy(work.lastInputAt, silentFrom, now);
    return {
        ...work,
        endedAt: now,
        ongoing: true,
        workedMinutes: Math.round(work.workedMinutes + idle / MINUTE_MS),
        pauses: now - work.lastInputAt > idle ? [...work.pauses, { from: work.lastInputAt + idle, to: now }] : work.pauses,
    };
}
/** The instant in the middle of a piece of work: the Moscow day holding most of it holds this (a tie: the day it began). Pure. */
export function middleOfWork(work) {
    return Math.floor((work.startedAt + work.endedAt - 1) / 2);
}
/** The shift's pages as «Смены» lists them: most messages first, then most active minutes. Pure. */
export function shiftPageLabels(shift) {
    return [...new Set([...shift.pages.keys(), ...shift.messages.keys()])]
        .sort((a, b) => (shift.messages.get(b) ?? 0) - (shift.messages.get(a) ?? 0) || (shift.pages.get(b) ?? 0) - (shift.pages.get(a) ?? 0) || a.localeCompare(b));
}
/**
 * What a piece of work is to a view of some of its pages (`seen` of `whole`): a shift that worked none of them is only a
 * look-in at them. Pure.
 */
export function kindSeenOnPages(work, whole, seen) {
    // A short shift can be handed in before any single page earns the sales threshold. Keep it in the person's
    // full view without making a page it only glanced at hold sales.
    const allMessages = whole.selling === 0 && seen.written > 0 && seen.written === whole.written;
    return work.ongoing || seen.selling > 0 || allMessages ? work.kind : "visit";
}
/** A piece of work as a view of `labels` sees it (`kindSeenOnPages`); null — nothing of it there. Pure. */
export function workOnPages(work, labels) {
    const only = (map) => new Map([...map].filter(([label]) => labels.has(label)));
    const pages = only(work.pages);
    const messages = only(work.messages);
    if (pages.size === 0 && messages.size === 0)
        return null;
    const salesSince = only(work.salesSince);
    const kind = kindSeenOnPages(work, { selling: work.salesSince.size, written: work.messages.size }, { selling: salesSince.size, written: messages.size });
    return { ...work, kind, pages, messages, salesSince };
}
/** No piece of work is longer: a question about a window looks this far before it for the ones that run into it. */
export const WORK_LONGEST_MS = 36 * 60 * MINUTE_MS;
export const workKeyOf = (userId, startedAt) => `${userId}:${startedAt}`;
export function parseWorkKey(key) {
    const [userId, startedAt] = key.split(":").map(Number);
    return { userId: userId, startedAt: startedAt };
}
const msOf = (moment) => (moment === null ? null : Date.parse(moment));
const mapOf = (pages, value) => new Map(pages.flatMap((page) => {
    const one = value(page);
    return one === null ? [] : [[page.label, one]];
}));
/** The piece of a row at a moment. `salesSince` as the rule gave it, an owner's too (`holdsSales`). Pure. */
export function workOfDoc(doc, now) {
    return workAt({
        kind: doc.kind,
        startedAt: Date.parse(doc.startedAt),
        endedAt: msOf(doc.endedAt),
        workedMinutes: doc.workedMinutes,
        pauses: doc.pauses.map((pause) => ({ from: Date.parse(pause.from), to: Date.parse(pause.to) })),
        lastInputAt: Date.parse(doc.lastInputAt),
        lastBeatAt: Date.parse(doc.lastBeatAt),
        goesUntil: null,
        silentFrom: msOf(doc.silentFrom),
        pages: mapOf(doc.pages, (page) => page.activeMinutes || null),
        messages: mapOf(doc.pages, (page) => page.messages || null),
        salesSince: mapOf(doc.pages, (page) => msOf(page.salesSince)),
        ...(doc.ifClosedNow === undefined ? {} : { ifClosedNow: doc.ifClosedNow }),
    }, now);
}
/**
 * The piece of a row at a moment, on these pages (null — on every one): cut to them first, and an owner's sales taken out
 * after, as the server's own reads do. Null — nothing of it there. Pure.
 */
export function workOfRow(row, now, pages) {
    const labels = new Set(row.x.pages.filter((page) => pages === null || pages.has(page.id)).map((page) => page.label));
    const work = workOnPages(workOfDoc(row.x, now), labels);
    return work === null ? null : {
        userId: parseWorkKey(row.i).userId, username: row.x.username, personId: row.x.personId,
        work: row.x.holdsSales ? work : { ...work, salesSince: new Map() },
    };
}
/** Everyone's work that runs into [from, to), on these pages (null — on every one). By login, then by start. Pure. */
export function workFromRows(rows, input) {
    const days = { from: moscowDayOfMs(input.from - WORK_LONGEST_MS), to: moscowDayOfMs(input.to) };
    return rows.of("work", { days, ...(input.users === undefined ? {} : { users: input.users }) }).flatMap((row) => {
        const one = workOfRow(row, input.now, input.pages);
        return one === null || one.work.startedAt >= input.to || one.work.endedAt <= input.from ? [] : [one];
    }).sort((left, right) => left.userId - right.userId || left.work.startedAt - right.work.startedAt);
}
