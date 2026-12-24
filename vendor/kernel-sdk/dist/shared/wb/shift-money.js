import { moscowDayOfMs, shiftReportDay } from "../time";
import { teamShiftOf } from "./builders/teamShifts";
import { ownShiftsWindow } from "./own-window";
import { LOGINS_ALONE } from "./people-logins";
import { dayOfWork, homeCredit, netOf, ownMoneyShares, piecesByUser, ruledSale, ruledWork, saleKindOf, workHoldsShiftSale, } from "./sale-credit";
import { middleOfWork } from "./work";
/**
 * The money of a team's shifts: «Команда → Смены», the shift review, the morning report, «Пульс» of the week. One rule for
 * Hub's own read (apps/runtime team-shift-sales.ts), for the answer made of the rows and for a tab: which sales a shift
 * counts, what is left outside every shift and on which line. Pure, whole mills; the moment is an argument.
 */
const DAY_MS = 86_400_000;
/** The index of the first sale at `at` or later, in sales sorted by time. Pure. */
function firstAtOrAfter(sales, at) {
    let low = 0;
    let high = sales.length;
    while (low < high) {
        const middle = (low + high) >>> 1;
        if (sales[middle].occurredAt.getTime() < at)
            low = middle + 1;
        else
            high = middle;
    }
    return low;
}
/** The sales a piece of work holds, from all the sales sorted by time. Pure. */
export function salesOfWork(work, sales) {
    if (work.salesSince.size === 0)
        return [];
    const held = [];
    for (let at = firstAtOrAfter(sales, Math.min(...work.salesSince.values())); at < sales.length; at += 1) {
        const sale = sales[at];
        if (sale.occurredAt.getTime() >= work.endedAt)
            break;
        if (workHoldsShiftSale(work, sale))
            held.push(sale);
    }
    return held;
}
/** Who holds each sale: the people whose shifts do. Pure. */
function holdersOf(shifts) {
    const holders = new Map();
    for (const shift of shifts) {
        for (const sale of shift.held) {
            const known = holders.get(sale.transactionId) ?? new Set();
            known.add(shift.userId);
            holders.set(sale.transactionId, known);
        }
    }
    return holders;
}
/** The sales two people's shifts hold: whose they are needs who last wrote to the fan. Pure. */
export function contestedSales(shifts) {
    const holders = holdersOf(shifts);
    const seen = new Set();
    const out = [];
    for (const shift of shifts) {
        for (const sale of shift.held) {
            if ((holders.get(sale.transactionId)?.size ?? 0) < 2 || seen.has(sale.transactionId))
                continue;
            seen.add(sale.transactionId);
            out.push(sale);
        }
    }
    return out;
}
/** The sales of [from, to) no shift holds, oldest first: `shifts` — everyone's, with what each holds. Pure. */
export function salesNoShiftHolds(input) {
    const held = new Set(input.shifts.flatMap((shift) => shift.held.map((sale) => sale.transactionId)));
    return input.sales.filter((sale) => sale.occurredAt.getTime() >= input.from && sale.occurredAt.getTime() < input.to && !held.has(sale.transactionId));
}
/** The look-ins whose pages and time hold the sale (`workHoldsSale`); it is theirs only if its person last wrote to the fan. Pure. */
export function visitsAround(visits, sale) {
    return visits.filter((visit) => workHoldsShiftSale(visit.work, sale));
}
/**
 * Where a sale no shift holds went: to a look-in whose person was the last to
 * write to the fan (as a visit's sales, `salesHeldBy`; of several, the
 * earliest), or nobody. `lastWriters` — of the sales a look-in is around. Pure.
 */
export function settleOutsideShifts(sales, visits, lastWriters) {
    return sales.map((sale) => ({
        sale,
        visit: visitsAround(visits, sale).find((visit) => lastWriters.get(sale.transactionId) === visit.userId) ?? null,
    }));
}
/** The window's money outside shifts, by Moscow day of the sale and by page, and each sale. Pure. */
export function outsideMoney(settled, dates) {
    const of = (list) => ({
        visitsNetMills: netOf(list.filter((one) => one.visit !== null).map((one) => one.sale)),
        nobodyNetMills: netOf(list.filter((one) => one.visit === null).map((one) => one.sale)),
    });
    const labels = [...new Set(settled.map((one) => one.sale.pageLabel))];
    return {
        ...of(settled),
        daily: dates.map((date) => ({ date, ...of(settled.filter((one) => moscowDayOfMs(one.sale.occurredAt.getTime()) === date)) })),
        pages: labels.map((pageLabel) => ({ pageLabel, ...of(settled.filter((one) => one.sale.pageLabel === pageLabel)) }))
            .sort((a, b) => b.visitsNetMills + b.nobodyNetMills - (a.visitsNetMills + a.nobodyNetMills) || a.pageLabel.localeCompare(b.pageLabel)),
        sales: settled.map((one) => ({
            at: one.sale.occurredAt.toISOString(),
            pageLabel: one.sale.pageLabel,
            fanName: one.sale.fanName,
            kind: saleKindOf(one.sale.kind),
            netMills: one.sale.netMills,
            visitBy: one.visit?.username ?? null,
        })),
    };
}
/** Money per worked hour; null without worked time. Pure. */
export function perHour(netMills, minutes) {
    return minutes === 0 ? null : Number((BigInt(netMills) * 60n) / BigInt(minutes));
}
const HOUR_MS = 3_600_000;
/**
 * The Moscow day a person's shift is counted on, on every screen: the day holding most of it (`dayOfWork`); the
 * person's first shift Hub has, begun within an hour of the first minute Hub heard of them (`firstActivityAt`), by its
 * start — it began before Hub heard of them, so most of what Hub saw says nothing of its day. Pure.
 */
export function dayOfShift(work, firstActivityAt) {
    return firstActivityAt !== null && firstActivityAt !== undefined && work.startedAt - firstActivityAt < HOUR_MS
        ? moscowDayOfMs(work.startedAt)
        : dayOfWork(work);
}
// ─── Whose a sale shifts hold is ─────────────────────────────────────────────
/**
 * Whose a sale of the chatter's shift is, by who else's shifts hold it and who
 * last wrote to its fan (null — nobody we know of): the chatter's, a colleague's,
 * or both of theirs. Pure.
 */
export function settleSale(userId, others, lastWriter) {
    if (others.length === 0 || lastWriter === userId)
        return "mine";
    return lastWriter !== null && others.includes(lastWriter) ? "theirs" : "both";
}
/**
 * The one of a person's own shifts that counts a sale several of them hold (two logins of the person on one page at
 * once, `oldSettlementOf` giving it to the person): the shift of the login that wrote last to the fan, else an old one
 * (the rule does not count it: `ruled` false) before a ruled one, the earliest first (then the lower login) — as «Смены»
 * and «Разбор смены» settle it by login, where the old shift of a login nobody else wrote over keeps the sale and the
 * ruled one counts nothing of it. The person's money counts a sale once. Pure.
 */
export function ownHolderOf(holders, lastWriter) {
    const sorted = [...holders].sort((a, b) => Number(a.ruled === true) - Number(b.ruled === true)
        || (a.startedAt ?? 0) - (b.startedAt ?? 0) || a.userId - b.userId);
    return sorted.find((one) => one.userId === lastWriter) ?? sorted[0];
}
/**
 * Whose a sale shifts hold is, decided once for the sale by PERSON (`personOf`; absent — each login its own person), the
 * one decision of a person's old rows and of what a ruled row does not count again. A person keeps it (`of`) when no other
 * person's shift holds it, when they wrote last to its fan by any of their logins, or when the last writer is none of
 * the holders (`both`); another person wrote last — `theirs`. Of the shifts of a person who keeps it, ONE counts it
 * (`keeperOf`, `ownHolderOf`): the login's that wrote last, else an old one before a ruled one, so two logins of one
 * person on both sides of the switch count it once, on the shift «Смены» and «Разбор смены» give it to. `oldCounts` — an
 * old shift is a keeper: the rule credits nothing of the sale (a sale an old shift counts is not counted again by a ruled
 * one). Pure.
 */
export function oldSettlementOf(holders, lastWriter, personOf = String) {
    const people = [...new Set(holders.map((one) => personOf(one.userId)))];
    const writer = lastWriter === null ? null : personOf(lastWriter);
    const of = (userId) => {
        const person = personOf(userId);
        return settleSale(person, people.filter((other) => other !== person), writer);
    };
    const keepers = new Map();
    for (const person of people) {
        const own = holders.filter((one) => personOf(one.userId) === person);
        if (of(own[0].userId) !== "theirs")
            keepers.set(person, ownHolderOf(own, lastWriter));
    }
    return {
        of,
        keeperOf: (userId) => keepers.get(personOf(userId)),
        oldCounts: [...keepers.values()].some((one) => !one.ruled),
    };
}
/**
 * Whether an old shift (one the rule does not count) counts a sale its shifts hold (`oldSettlementOf`): then a ruled
 * shift does not count it again. Pure.
 */
export function oldShiftCounts(holders, lastWriter, personOf) {
    return oldSettlementOf(holders, lastWriter, personOf).oldCounts;
}
// ─── The team's window ───────────────────────────────────────────────────────
/**
 * The window of `days` Moscow days ending on `until` (default today; at most the
 * days that keep today inside it), cut at `now` — the one window of contracts'
 * `ownShiftsWindow` — and the one before it: the same days earlier, cut at the
 * same point — this week so far against last week up to the same hour, never
 * against all of it. Pure.
 */
export function shiftSalesWindow(input) {
    const { days, now } = input;
    const window = ownShiftsWindow({ days, until: input.until, now: now.getTime() });
    const from = window.startsAt;
    const to = Math.min(now.getTime(), window.endsAt);
    return {
        from,
        to,
        previousFrom: window.previous.startsAt,
        previousTo: to - days * DAY_MS,
        /** The window goes on (cut at `now`): the one before is cut at the same point; else both are whole. */
        sameTime: to < window.endsAt,
        dates: Array.from({ length: days }, (_, offset) => moscowDayOfMs(from + offset * DAY_MS)),
    };
}
/**
 * Of the old shifts' sales, the ones they count (`oldCounts`: an old shift is its person's keeper, `oldSettlementOf`), and
 * of the rule's homes whom and what each credits (`homeCredit`, on everyone's ruled shifts and look-ins) — the sales an
 * old shift counts aside. Pure.
 */
export function ruledCredits(input) {
    const oldCounted = new Set();
    for (const shift of input.shifts) {
        if (input.ruled(shift))
            continue;
        for (const sale of shift.held)
            if (input.oldCounts(sale))
                oldCounted.add(sale.transactionId);
    }
    const pieces = piecesByUser([...input.shifts, ...input.rule.visits]);
    const shifts = new Set(input.shifts);
    const counts = (piece) => ruledWork(input.rule.rule, piece.work);
    const logins = input.rule.logins ?? LOGINS_ALONE;
    const credits = new Map();
    const credited = new Set();
    const homes = new Map();
    for (const [transactionId, home] of input.rule.homes) {
        const sale = input.rule.sales.get(transactionId);
        if (sale === undefined || oldCounted.has(transactionId))
            continue;
        const credit = homeCredit({ home, sale, pieces, logins, counts });
        homes.set(transactionId, credit);
        for (const share of credit.shares) {
            if (share.piece === null || !shifts.has(share.piece))
                continue;
            const shift = share.piece;
            credits.set(shift, [...(credits.get(shift) ?? []), { ...sale, netMills: share.mills }]);
            credited.add(transactionId);
        }
    }
    for (const list of credits.values())
        list.sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime() || a.transactionId - b.transactionId);
    return { oldCounted, credits, credited, homes };
}
/** Every share of the read the rule gives a person with no work of theirs to hold it. Pure. */
export function withoutShiftCredits(homes, rule) {
    const out = [];
    for (const [transactionId, credit] of homes) {
        const sale = rule.sales.get(transactionId);
        if (sale === undefined)
            continue;
        for (const share of ownMoneyShares(rule.rule, sale, credit))
            out.push({ userId: share.userId, day: share.day, sale: { ...sale, netMills: share.mills } });
    }
    return out.sort((a, b) => a.sale.occurredAt.getTime() - b.sale.occurredAt.getTime() || a.sale.transactionId - b.sale.transactionId);
}
/**
 * The team's money from its shifts in the window (`shiftSalesWindow`) and the one
 * before. `shifts` — everyone's shifts read since a day before the window before,
 * any order; `lastWriters` — who last wrote to the fan of each contested sale;
 * `firstActivity` — everyone's first minute Hub has; `rule` — the one rule's homes
 * from the switch's day on (absent — off: the old count throughout). Pure.
 */
export function teamShiftMoney(input) {
    return teamShiftMoneyOf(input).result;
}
/** `teamShiftMoney` and each shift's money behind it, and what the rule credits. Pure. */
export function teamShiftMoneyOf(input) {
    const window = shiftSalesWindow(input);
    const { previousFrom, previousTo, dates } = window;
    const ruleInput = input.rule;
    const ruled = (shift) => ruledWork(ruleInput?.rule, shift.work);
    // One decision per sale, by PERSON (`oldSettlementOf`, as a person's statistics decide it): two logins of one person
    // holding a sale (both on a page at once) count it once, on the shift of the login that wrote last, else the earliest
    // old one; another person wrote last — theirs; nobody of the holders — both people's (`overlap`).
    const personOf = input.personOf ?? ruleInput?.logins?.personOf ?? LOGINS_ALONE.personOf;
    const holderShifts = new Map();
    for (const shift of input.shifts) {
        for (const sale of shift.held) {
            const known = holderShifts.get(sale.transactionId);
            if (known === undefined)
                holderShifts.set(sale.transactionId, [shift]);
            else
                known.push(shift);
        }
    }
    const settlements = new Map();
    const settlementOf = (sale) => {
        let known = settlements.get(sale.transactionId);
        if (known === undefined) {
            const holders = (holderShifts.get(sale.transactionId) ?? []).map((shift) => ({ userId: shift.userId, ruled: ruled(shift), startedAt: shift.work.startedAt, shift }));
            known = oldSettlementOf(holders, input.lastWriters.get(sale.transactionId) ?? null, personOf);
            settlements.set(sale.transactionId, known);
        }
        return known;
    };
    const settled = (userId, sale) => settlementOf(sale).of(userId);
    const keeps = (shift, sale) => settlementOf(sale).keeperOf(shift.userId)?.shift === shift;
    const dayOf = (userId, work) => dayOfShift(work, input.firstActivity.get(userId)?.getTime());
    const inWindow = (work) => middleOfWork(work) >= window.from && middleOfWork(work) < window.to;
    const inPrevious = (work) => middleOfWork(work) >= previousFrom && middleOfWork(work) < previousTo;
    // By the rule: a shift of a report date of the window, begun before its end (the window before: before the same point).
    const previousDates = new Set(dates.map((date) => moscowDayOfMs(Date.parse(`${date}T00:00:00+03:00`) - input.days * DAY_MS)));
    const currentDates = new Set(dates);
    const ruledIn = (shift, days, to) => days.has(shiftReportDay(shift.work.startedAt, shift.work.endedAt)) && shift.work.startedAt < to;
    const isCurrent = (shift) => (ruled(shift) ? ruledIn(shift, currentDates, window.to) : inWindow(shift.work));
    const isPrevious = (shift) => (ruled(shift) ? ruledIn(shift, previousDates, previousTo) : inPrevious(shift.work));
    const byRule = ruleInput === undefined
        ? { oldCounted: new Set(), credits: new Map(), credited: new Set(), homes: new Map() }
        : ruledCredits({ shifts: input.shifts, ruled, oldCounts: (sale) => settlementOf(sale).oldCounts, rule: ruleInput });
    // A share no work of its person counts: the login's own money of the sale's day, in its row, never a shift's.
    const withoutShift = ruleInput === undefined ? [] : withoutShiftCredits(byRule.homes, ruleInput);
    // A share is its report day's (a night sale after midnight a report of the day before counts is that day's), and it
    // counts once it happened; the window before, while this one goes on, only what happened by the same point.
    const withoutShiftNow = withoutShift.filter((one) => currentDates.has(one.day) && one.sale.occurredAt.getTime() <= input.now.getTime());
    const withoutShiftBefore = withoutShift.filter((one) => previousDates.has(one.day)
        && one.sale.occurredAt.getTime() < (window.sameTime ? previousTo : input.now.getTime() + 1));
    const money = input.shifts
        .filter((shift) => isCurrent(shift) || isPrevious(shift))
        .sort((a, b) => a.work.startedAt - b.work.startedAt || a.userId - b.userId)
        .map((shift) => {
        if (ruled(shift)) {
            const own = byRule.credits.get(shift) ?? [];
            return {
                ...shift, current: isCurrent(shift), date: shiftReportDay(shift.work.startedAt, shift.work.endedAt), ruled: true, own, salesNetMills: netOf(own), overlapNetMills: 0,
                overlapIds: new Set(),
            };
        }
        // An old shift counts a sale when it is its person's one keeper of it (`keeperOf`).
        const own = shift.held.filter((sale) => keeps(shift, sale));
        const overlap = own.filter((sale) => settled(shift.userId, sale) === "both");
        return {
            ...shift,
            current: inWindow(shift.work),
            date: dayOf(shift.userId, shift.work),
            ruled: false,
            own,
            salesNetMills: netOf(own),
            overlapNetMills: netOf(overlap),
            overlapIds: new Set(overlap.map((sale) => sale.transactionId)),
        };
    });
    const current = money.filter((one) => one.current);
    const before = money.filter((one) => !one.current);
    const totalsOf = (list, extra = []) => {
        const workedMinutes = list.reduce((sum, one) => sum + one.work.workedMinutes, 0);
        const shiftsNetMills = list.reduce((sum, one) => sum + one.salesNetMills, 0);
        const salesNetMills = shiftsNetMills + netOf(extra.map((one) => one.sale));
        const sales = list.reduce((sum, one) => sum + one.own.length, 0) + extra.length;
        // Per hour of the shifts: the shifts' sales alone (money with no shift had no hour), as a person's statistics read it.
        return { shifts: list.length, workedMinutes, salesNetMills, sales, perHourMills: perHour(shiftsNetMills, workedMinutes) };
    };
    // The team counts a sale once, on the earliest shift that holds it; a ruled shift's share of a split is its own part.
    const teamOf = (list) => {
        const seen = new Set();
        const counted = new Set();
        const byDay = new Map();
        let salesNetMills = 0;
        for (const one of list) {
            for (const sale of one.own) {
                const key = one.ruled ? `${sale.transactionId}:${one.userId}:${one.work.startedAt}` : String(sale.transactionId);
                if (counted.has(key) || (!one.ruled && seen.has(sale.transactionId)))
                    continue;
                counted.add(key);
                seen.add(sale.transactionId);
                salesNetMills += sale.netMills;
                byDay.set(one.date, (byDay.get(one.date) ?? 0) + sale.netMills);
            }
        }
        const workedMinutes = list.reduce((sum, one) => sum + one.work.workedMinutes, 0);
        return { totals: { shifts: list.length, workedMinutes, salesNetMills, sales: seen.size, perHourMills: perHour(salesNetMills, workedMinutes) }, byDay };
    };
    const dailyOf = (list, salesOfDay) => dates.map((date) => {
        const ofDay = list.filter((one) => one.date === date);
        return { date, salesNetMills: salesOfDay(date, ofDay), shifts: ofDay.length, workedMinutes: ofDay.reduce((sum, one) => sum + one.work.workedMinutes, 0) };
    });
    const firsts = [...input.firstActivity.values()].map((at) => at.getTime());
    const knownSince = input.knownSince !== undefined ? input.knownSince : firsts.length === 0 ? null : Math.min(...firsts);
    const covered = (first) => first !== null && first !== undefined && first <= previousFrom;
    const team = teamOf(current);
    const people = new Map();
    for (const one of money)
        people.set(one.userId, one.username);
    const logins = ruleInput?.logins ?? LOGINS_ALONE;
    for (const one of [...withoutShiftNow, ...withoutShiftBefore])
        if (!people.has(one.userId))
            people.set(one.userId, logins.usernameOf(one.userId));
    const chatters = [...people].map(([userId, username]) => {
        const mine = current.filter((one) => one.userId === userId);
        const ownNow = withoutShiftNow.filter((one) => one.userId === userId);
        const ownBefore = withoutShiftBefore.filter((one) => one.userId === userId);
        return {
            userId,
            username,
            ...totalsOf(mine, ownNow),
            overlapNetMills: mine.reduce((sum, one) => sum + one.overlapNetMills, 0),
            previous: covered(input.firstActivity.get(userId)?.getTime()) ? totalsOf(before.filter((one) => one.userId === userId), ownBefore) : null,
            daily: dailyOf(mine, (date, ofDay) => ofDay.reduce((sum, one) => sum + one.salesNetMills, 0)
                + netOf(ownNow.filter((one) => one.day === date).map((one) => one.sale))),
        };
    }).sort((a, b) => b.salesNetMills - a.salesNetMills || b.workedMinutes - a.workedMinutes || a.username.localeCompare(b.username));
    const result = {
        from: new Date(window.from).toISOString(),
        to: new Date(window.to).toISOString(),
        knownSince: knownSince === null ? null : new Date(knownSince).toISOString(),
        team: { ...team.totals, daily: dailyOf(current, (date) => team.byDay.get(date) ?? 0) },
        previous: covered(knownSince) ? teamOf(before).totals : null,
        chatters,
        shifts: [...current].reverse().map((one) => ({
            ...teamShiftOf(one.userId, one.username, one.work),
            date: one.date,
            salesNetMills: one.salesNetMills,
            overlapNetMills: one.overlapNetMills,
            sales: one.own.length,
        })),
    };
    return { result, money, credits: byRule, withoutShift: withoutShiftNow };
}
/**
 * Whether the rule places a sale outside the shifts (`outsideByRule`): it has a home, and it is of the switch's day or
 * later, held by a ruled shift, or credited to one. Any other is the old way's. Pure.
 */
export function placedByRule(sale, input) {
    const id = sale.transactionId;
    return input.credits.homes.get(id) !== undefined && (ruledSale(input.rule, sale) || input.heldByRuled.has(id) || input.credits.credited.has(id));
}
/**
 * The window's sales outside the shifts' money with the rule on. One the rule places — of the switch's day or later,
 * held by a ruled shift, or credited to one — is where its home puts each part (`homeCredit`) that is no person's
 * shift: a look-in, a person with no work to hold it (by name), the pot, a PPV waiting for its sender, the owner's
 * decision, nobody (the rest of a «моё» below the net too). Any other as before: no shift holds it, a look-in's when its
 * person last wrote, else nobody's (`oldWay`, the old settling of the window's unheld sales). A sale an old shift
 * counts is never here, nor a part on a person's shift (counted on it, in its own window). Pure.
 */
export function outsideByRule(input) {
    const oldWay = new Map(input.oldWay.map((one) => [one.sale.transactionId, one]));
    const logins = input.rule.logins ?? LOGINS_ALONE;
    const out = [];
    for (const sale of input.sales) {
        const at = sale.occurredAt.getTime();
        const id = sale.transactionId;
        if (at < input.from || at >= input.to || input.credits.oldCounted.has(id))
            continue;
        const credit = input.credits.homes.get(id);
        if (credit === undefined || !placedByRule(sale, { rule: input.rule.rule, credits: input.credits, heldByRuled: input.heldByRuled })) {
            const old = oldWay.get(id);
            if (old !== undefined) {
                out.push(old.visit === null ? { sale, home: "nobody", visitBy: null } : { sale, home: "visit", visitBy: old.visit.username, visit: old.visit });
            }
            // No home for it (its page is not one the rule reads): a ruled shift that holds it counts only homes — nobody's.
            else if (credit === undefined && input.heldByRuled.has(id))
                out.push({ sale, home: "nobody", visitBy: null });
            continue;
        }
        for (const share of credit.shares) {
            const part = { ...sale, netMills: share.mills };
            if (share.piece !== null) {
                if (share.piece.work.kind === "visit")
                    out.push({ sale: part, home: "visit", visitBy: share.piece.username, visit: share.piece });
            }
            else if (!share.elsewhere) {
                out.push({ sale: part, home: "person", visitBy: logins.nameOf(share.userId) });
            }
        }
        if (credit.outside !== null)
            out.push({ sale: { ...sale, netMills: credit.outside.mills }, home: credit.outside.line, visitBy: null });
    }
    return out;
}
const RULED_LINES = ["person", "pot", "waiting", "decide"];
/** `outsideMoney` with the rule's lines beside the look-ins and nobody's: the pot, a PPV waiting, the owner's decision. Pure. */
export function outsideMoneyByRule(settled, dates) {
    const of = (list) => {
        const sumOf = (home) => netOf(list.filter((one) => one.home === home).map((one) => one.sale));
        return {
            visitsNetMills: sumOf("visit"),
            nobodyNetMills: sumOf("nobody"),
            ...Object.fromEntries(RULED_LINES.map((home) => [`${home}NetMills`, sumOf(home)])),
        };
    };
    const total = (one) => one.visitsNetMills + one.nobodyNetMills + one.personNetMills + one.potNetMills + one.waitingNetMills
        + one.decideNetMills;
    const labels = [...new Set(settled.map((one) => one.sale.pageLabel))];
    return {
        ...of(settled),
        daily: dates.map((date) => ({ date, ...of(settled.filter((one) => moscowDayOfMs(one.sale.occurredAt.getTime()) === date)) })),
        pages: labels.map((pageLabel) => ({ pageLabel, ...of(settled.filter((one) => one.sale.pageLabel === pageLabel)) }))
            .sort((a, b) => total(b) - total(a) || a.pageLabel.localeCompare(b.pageLabel)),
        sales: settled.map((one) => ({
            at: one.sale.occurredAt.toISOString(),
            pageLabel: one.sale.pageLabel,
            fanName: one.sale.fanName,
            kind: saleKindOf(one.sale.kind),
            netMills: one.sale.netMills,
            visitBy: one.visitBy,
            home: one.home,
        })),
    };
}
