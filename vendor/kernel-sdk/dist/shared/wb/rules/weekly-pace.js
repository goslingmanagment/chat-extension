import { displayedDifferenceMills, millsRoundedTo, millsToNumber } from "../../money";
import { mondayOf, moscowDayOfMs, shiftReportDay } from "../../time";
const cents = (mills) => millsToNumber(millsRoundedTo(mills, "cent"));
const FIRST_MINUTES = 15 * 60_000;
const DAY_MS = 86_400_000;
/**
 * A personal forecast promises a count, never dates. Its actual eligible windows (including exclusions for leave and cover)
 * are in the same versioned snapshot as the frozen guide.
 */
function optionsByDay({ floating }, forecast) {
    if (!floating)
        return null;
    const days = new Map();
    for (const slot of floating) {
        const window = { start: Date.parse(slot.start), end: Date.parse(slot.end) };
        if (window.end <= window.start)
            return null;
        const day = shiftReportDay(window.start, window.end);
        days.set(day, [...days.get(day) ?? [], window]);
    }
    return days.size === forecast.availableDays ? days : null;
}
function availability(windows, now) {
    let total = 0, remaining = 0;
    let active = null;
    for (const w of windows) {
        total += w.end - w.start;
        remaining += Math.max(0, w.end - Math.max(now, w.start));
        if (w.start <= now && now < w.end)
            active = w;
    }
    return { fraction: total > 0 ? remaining / total : 0, active };
}
/** Spend a floating day once across split shifts/logins. An unused day off costs nothing
 * while there are enough future days. The last possible window can no longer be deferred. */
function flexibleTime(guide, shifts, now) {
    const { forecast } = guide;
    if (!forecast)
        return { count: 0, units: 0, active: null };
    const options = optionsByDay(guide, forecast);
    if (!options)
        return null;
    let spent = 0, future = 0;
    let current = null;
    let committed = false;
    for (const [day, windows] of options) {
        const attended = shifts.some((s) => s.date === day && windows.some((w) => Date.parse(s.startedAt) < w.end && Date.parse(s.endedAt) > w.start));
        const time = availability(windows, now);
        if (!time.fraction) {
            if (attended)
                spent++;
        }
        else if (attended || time.fraction < 1 || time.active) {
            if (attended)
                spent++;
            current = time;
            committed = attended;
        }
        else
            future++;
    }
    const unassigned = Math.max(0, forecast.shifts - spent);
    const later = Math.min(future, unassigned);
    const useCurrent = current && ((committed && spent <= forecast.shifts) || unassigned > future) ? current : null;
    return {
        count: later + (useCurrent ? 1 : 0),
        units: later + (useCurrent?.fraction ?? 0),
        active: useCurrent?.active ?? null,
    };
}
function timing(guide, shifts, now) {
    const flex = flexibleTime(guide, shifts, now);
    if (!flex)
        return null;
    const forecast = guide.forecast;
    const planned = guide.slots.length + (forecast?.shifts ?? 0);
    let left = flex.count, units = flex.units, active = flex.active;
    let next = Infinity;
    // Normalize the rounded slot estimates back to the exact weekly target. A short cover
    // or an early page handover should never cost as much as a full night.
    const typical = forecast?.perShiftMills ?? 0;
    let weight = typical * (forecast?.shifts ?? 0), remaining = typical * flex.units;
    for (const slot of guide.slots) {
        const start = Date.parse(slot.start), end = Date.parse(slot.end);
        const time = availability([{ start, end }], now);
        if (time.active)
            active = time.active;
        if (start > now)
            next = Math.min(next, start);
        if (time.fraction > 0)
            left++;
        units += time.fraction;
        weight += slot.estimateMills ?? 0;
        remaining += (slot.estimateMills ?? 0) * time.fraction;
    }
    const fraction = weight ? 1 - remaining / weight : planned ? 1 - units / planned : 0;
    return { planned, left, units, fraction, active, nextStart: Number.isFinite(next) ? new Date(next).toISOString() : null };
}
/** The shifts are a seven-day journal's, never daily totals (which include money outside shifts). */
export function weeklyPaceOf(people, shifts, now) {
    const from = mondayOf(moscowDayOfMs(+now)), to = new Date(Date.parse(`${from}T00:00:00Z`) + 6 * DAY_MS).toISOString().slice(0, 10);
    const week = shifts.filter((s) => s.date >= from && s.date <= to);
    const rows = people.map(({ code, name, userIds, guide }) => {
        const own = week.filter((s) => userIds.includes(s.userId));
        const salesNetMills = own.reduce((sum, s) => sum + s.salesNetMills, 0);
        const pending = {
            code, name, userIds, salesNetMills, state: "pending", targetMills: null, stretchMills: null,
            expectedMills: null, planned: null, left: null, flexible: false, currentUntil: null, nextStart: null, neededMills: null,
        };
        if (guide === null || guide.from !== from || guide.to !== to)
            return pending;
        if (guide.mode === "no_schedule")
            return {
                ...pending, state: guide.leaves?.length ? "leave" : "no_schedule", planned: 0, left: 0,
            };
        if (guide.mode !== "target" || !guide.targetMills)
            return { ...pending, state: "learning" };
        const time = timing(guide, own, +now);
        if (!time || !time.planned)
            return pending;
        const { planned, left, units, fraction, active, nextStart } = time;
        const targetMills = guide.targetMills, stretchMills = guide.stretch?.targetMills ?? null;
        const expectedMills = cents(targetMills * fraction);
        const balance = millsToNumber(displayedDifferenceMills(targetMills, salesNetMills));
        const state = stretchMills !== null && salesNetMills >= stretchMills ? "stretch"
            : balance <= 0 ? "reached"
                : !left ? "missed"
                    : active && left === planned && +now - active.start < FIRST_MINUTES ? "starting"
                        : !fraction && !salesNetMills ? "upcoming"
                            : salesNetMills >= expectedMills ? "on_pace" : "behind";
        return {
            code, name, userIds, salesNetMills, targetMills, stretchMills, expectedMills, planned, left, state,
            flexible: !!guide.forecast, currentUntil: active ? new Date(active.end).toISOString() : null, nextStart,
            neededMills: balance > 0 && units > 0 ? cents(balance / Math.max(1, units)) : null,
        };
    });
    return { from, to, rows };
}
