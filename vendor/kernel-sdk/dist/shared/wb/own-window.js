import { moscowDayOfMs, moscowDayStartMs, shiftReportDay } from "../time";
import { middleOfWork } from "./work";
const DAY_MS = 86_400_000;
function addDays(day, days) {
    return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
/**
 * The window of `days` Moscow days ending on `until` (default today): a later `until` keeps today inside and lists the
 * days to come empty. The ONE window: chatter-stats.ts `statsWindow` and team-shift-sales.ts `shiftSalesWindow` (the
 * owner's «Смены», the notes beside them) cut it at `now` from here, so a chatter's week is the owner's. Pure.
 */
export function ownShiftsWindow(input) {
    const today = moscowDayOfMs(input.now);
    const latest = addDays(today, input.days - 1);
    const asked = input.until ?? today;
    const to = asked > latest ? latest : asked;
    const from = addDays(to, -(input.days - 1));
    const startsAt = moscowDayStartMs(from);
    const previousTo = addDays(from, -1);
    return {
        days: input.days,
        from,
        to,
        startsAt,
        endsAt: moscowDayStartMs(addDays(to, 1)),
        reportsFrom: addDays(from, -1),
        reportsTo: to > today ? today : to,
        previous: {
            startsAt: startsAt - input.days * DAY_MS,
            endsAt: startsAt,
            reportsFrom: addDays(from, -input.days - 1),
            reportsTo: previousTo > today ? today : previousTo,
        },
    };
}
/** The day a person's piece of work is listed on: a shift's report day, a look-in's middle. Pure. */
export function ownWorkDay(work) {
    return work.kind === "shift" ? shiftReportDay(work.startedAt, work.endedAt) : moscowDayOfMs(middleOfWork(work));
}
/** Whether a person's own window [from, to) holds a piece of work: begun before its end, on one of its days (`ownWorkDay`). Pure. */
export function ownWindowHoldsDay(work, window) {
    const day = ownWorkDay(work);
    return day >= moscowDayOfMs(window.from.getTime()) && day <= moscowDayOfMs(window.to.getTime() - 1) && work.startedAt < window.to.getTime();
}
const NUMBERS_DAYS = 7;
/**
 * The window a person asks their own shifts of: `days` whole Moscow days up to `until` (the last cut at now), or [from, to),
 * the last seven days when nothing is said. What may be asked is the route's to say. Pure.
 */
export function lastDaysOf(input, now, days = NUMBERS_DAYS) {
    const to = input.to === undefined ? now : new Date(input.to);
    return { from: input.from === undefined ? new Date(to.getTime() - days * DAY_MS) : new Date(input.from), to };
}
