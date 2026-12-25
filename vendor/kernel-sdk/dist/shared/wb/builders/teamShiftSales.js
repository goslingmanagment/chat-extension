import { mondayOf, moscowDayOfMs } from "../../time";
import { guideKeyOf } from "../kinds/guide";
import { weeklyPaceOf } from "../rules/weekly-pace";
import { shownNumbersOf } from "../shift-numbers";
import { shiftsWithNumbers } from "../shift-quality";
import { teamMoneyFromRows } from "../team-money";
import { workKeyOf } from "../work";
import { nameOrder } from "./teamPeople";
/**
 * The team's shifts of the window with their money, and what is outside them; beside the last seven days of every page, for
 * the owner, how the week goes against each chatter's guide. Null — the rows do not know (`teamMoneyFromRows`).
 */
export const teamShiftSalesBuilder = {
    operation: "teamShiftSales",
    alone: true,
    build(rows, query, viewer, now) {
        const counted = teamMoneyFromRows(rows, query, viewer, now);
        if (counted === null)
            return null;
        const { result, window, read, outsideMoney, rule } = counted;
        // Of the period alone: of the one before it nothing but the money is told.
        const numbers = query.with !== "numbers" ? null
            : new Map(shiftsWithNumbers(rows, { from: window.from, to: read.to, now: now.getTime(), pages: viewer.pages }).map((one) => [workKeyOf(one.userId, one.work.startedAt), one.row]));
        const qualityOf = (shift) => {
            const row = numbers.get(workKeyOf(shift.userId, Date.parse(shift.startedAt)));
            return row === undefined ? { status: "pending", value: null }
                : { status: shift.ongoing ? "live" : "stored", value: shownNumbersOf(row, shift.workedMinutes) };
        };
        const ownersWeek = viewer.owner && query.days === 7 && query.pageLabel === undefined && (query.until === undefined || query.until === moscowDayOfMs(now.getTime()));
        return {
            ...result,
            ...(ownersWeek ? { weeklyPace: weeklyPaceOf(chattersOf(rows, now), result.shifts, now) } : {}),
            shifts: numbers === null ? result.shifts : result.shifts.map((shift) => ({ ...shift, quality: qualityOf(shift) })),
            outside: outsideMoney,
            ruleFrom: rule.rule.from,
            serverNow: now.toISOString(),
        };
    },
};
/** Every working chatter with their guide of this week, one with no shift, no login or no guide too. */
function chattersOf(rows, now) {
    const monday = mondayOf(moscowDayOfMs(now.getTime()));
    const guides = new Map(rows.of("guide", { days: { from: monday, to: monday } }).map((row) => [row.i, row.x]));
    return rows.of("person")
        .filter(({ x }) => x.kind === "human" && x.role === "chatter" && x.state === "working")
        .sort((left, right) => nameOrder(left.x.displayName, right.x.displayName) || Number(left.i) - Number(right.i))
        .map(({ i, x }) => ({
        code: x.code, name: x.displayName, userIds: x.logins.map((login) => login.userId).sort((a, b) => a - b), guide: guides.get(guideKeyOf(monday, Number(i))) ?? null,
    }));
}
