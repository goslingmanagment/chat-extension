import { teamShiftOf } from "./builders/teamShifts";
import { currentShiftsOf, metaOf, periodQualityOf, personNowOf, storedQualityOf, } from "./people-summary";
import { dayOfWork, netOf, ruledWork, saleKindOf } from "./sale-credit";
import { perHour } from "./shift-money";
import { middleOfWork } from "./work";
const iso = (at) => new Date(at).toISOString();
/** What a login is on its card: a deleted one reads as switched off. Pure. */
export function cardStateOf(login) {
    const off = login.disabledAt ?? login.deletedAt;
    return { state: off !== null ? "disabled" : login.hasPassword ? "active" : "invited", disabledAt: off?.toISOString() ?? null };
}
/** Whether the login worked or had money on the window's pages (its row, a look-in, a shift now). Pure. */
export function seenInWindow(window, userId) {
    return window.read.response.chatters.some((one) => one.userId === userId)
        || window.read.visits.some((one) => one.userId === userId)
        || window.recent.has(userId);
}
/** Whom the reader sees whatever they did in the period: the owner everyone, anyone else themselves and the people of their teams. Pure. */
export function seesLogin(rows, viewer, userId) {
    return viewer.owner || viewer.userId === userId
        || rows.of("person").some(({ x }) => x.logins.some((login) => login.userId === userId && (login.state === "active" || login.state === "invited")));
}
/** Whether the window holds a look-in in the period: one the rule counts by its day, any other by its middle. Pure. */
function visitInPeriod({ window: w, read }, work) {
    if (ruledWork(read.rule, work))
        return w.dates.includes(dayOfWork(work)) && work.startedAt < w.to;
    return middleOfWork(work) >= w.from && middleOfWork(work) < w.to;
}
export const shownSaleOf = (sale) => ({
    at: sale.occurredAt.toISOString(),
    netMills: sale.netMills,
    kind: saleKindOf(sale.kind),
    pageLabel: sale.pageLabel,
    fanName: sale.fanName,
});
/** The person's first minute Hub has, by any of their logins. Pure. */
function knownSinceOf(window, userIds) {
    const firsts = userIds.flatMap((id) => {
        const at = window.read.firstActivity.get(id);
        return at === undefined ? [] : [at.getTime()];
    });
    return firsts.length === 0 ? null : iso(Math.min(...firsts));
}
/**
 * One login's card (`teamPersonShifts`) from the window: its row of `teamShiftSales`, its shifts with their sales and
 * numbers, its look-ins, its money with no shift; who of its person is on shift now. `live` — the numbers counted now
 * for it. Pure.
 */
export function personShiftsOf(window, input) {
    const { userId } = input;
    const { read } = window;
    const row = read.response.chatters.find((one) => one.userId === userId);
    const mine = currentShiftsOf(window, new Set([userId]));
    const withoutShift = read.withoutShift.filter((one) => one.userId === userId);
    const shifts = [...mine].reverse().map((one) => {
        const shown = teamShiftOf(one.userId, one.username, one.work);
        return {
            userId: one.userId,
            date: one.date,
            startedAt: shown.startedAt,
            endedAt: shown.endedAt,
            ongoing: shown.ongoing,
            workedMinutes: shown.workedMinutes,
            pauses: shown.pauses,
            pages: shown.pages.map((page) => page.pageLabel),
            salesNetMills: one.salesNetMills,
            overlapNetMills: one.overlapNetMills,
            sales: one.own.length,
            perHourMills: perHour(one.salesNetMills, one.work.workedMinutes),
            quality: storedQualityOf(window, one, input.live),
            saleList: one.own.map((sale) => ({ ...shownSaleOf(sale), overlap: one.overlapIds.has(sale.transactionId) })),
        };
    });
    const visits = read.visits
        .filter((visit) => visit.userId === userId && visitInPeriod(window, visit.work))
        .sort((a, b) => b.work.startedAt - a.work.startedAt)
        .map((visit) => {
        const own = read.outside.filter((one) => one.home === "visit" && one.visit === visit).map((one) => one.sale);
        return {
            date: dayOfWork(visit.work),
            startedAt: iso(visit.work.startedAt),
            endedAt: iso(visit.work.endedAt),
            workedMinutes: visit.work.workedMinutes,
            messages: [...visit.work.messages.values()].reduce((sum, count) => sum + count, 0),
            salesNetMills: netOf(own),
            sales: own.length,
        };
    });
    const logins = read.logins.loginsOf(userId);
    return {
        meta: metaOf(window, knownSinceOf(window, logins)),
        person: input.person,
        now: personNowOf(window, logins),
        work: {
            shifts: row?.shifts ?? 0,
            workedMinutes: row?.workedMinutes ?? 0,
            salesNetMills: row?.salesNetMills ?? 0,
            perHourMills: row?.perHourMills ?? null,
            shiftSalesNetMills: mine.reduce((sum, one) => sum + one.salesNetMills, 0),
            withoutShiftNetMills: netOf(withoutShift.map((one) => one.sale)),
            overlapNetMills: row?.overlapNetMills ?? 0,
        },
        previous: row?.previous ?? null,
        quality: periodQualityOf(shifts),
        shifts,
        visits,
        withoutShift: withoutShift.map((one) => ({ ...shownSaleOf(one.sale), date: one.day })),
    };
}
