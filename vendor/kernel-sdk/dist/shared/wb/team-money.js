import { askedPages } from "./asked-pages";
import { countedByRule, creditedSales, moneyRuleOf, periodByRule } from "./money-rows";
import { outsideByRule, outsideMoneyByRule, shiftSalesWindow, teamShiftMoneyOf, } from "./shift-money";
import { workFromRows } from "./work";
const DAY_MS = 86_400_000;
/**
 * The team's money of the window and of the one before it, on the pages asked, by the rule the tables are counted by
 * (apps/runtime team-shift-sales.ts). Null — the rows do not know: the page is not this reader's, the days begin before the
 * rule, or a share is of somebody this reader has never met. Pure.
 */
export function teamMoneyFromRows(rows, input, viewer, now) {
    const { days, until, alone } = input;
    const window = shiftSalesWindow({ days, until, now });
    const read = { from: window.previousFrom - DAY_MS, to: Math.min(now.getTime(), window.to + DAY_MS) };
    const pages = askedPages(rows, viewer, input.pageLabel);
    const known = moneyRuleOf(rows);
    if (pages === undefined || known === null || !periodByRule(known.rule, window, alone))
        return null;
    const works = workFromRows(rows, { ...read, now: now.getTime(), pages });
    const sales = creditedSales(rows, known.rule, read.from, read.to).filter(({ sale }) => pages === null || pages.has(sale.pageId));
    if (!countedByRule(known, works, sales, alone ? window.from : undefined))
        return null;
    const pieces = (kind) => works.filter((one) => one.work.kind === kind).map(({ userId, username, work }) => ({ userId, username, work }));
    const visits = pieces("visit");
    const all = sales.map((one) => one.sale);
    const rule = {
        rule: known.rule,
        homes: new Map(sales.map(({ sale, home }) => [sale.transactionId, home])),
        sales: new Map(all.map((sale) => [sale.transactionId, sale])),
        visits,
        logins: known.logins,
    };
    // What a shift merely holds settles the old count alone.
    const { result: counted, money, withoutShift, credits } = teamShiftMoneyOf({
        days, until, now, shifts: pieces("shift").map((shift) => ({ ...shift, held: [] })), lastWriters: new Map(),
        firstActivity: known.firstActivity, knownSince: known.knownSince, rule,
    });
    const result = alone ? { ...counted, previous: null, chatters: counted.chatters.map((one) => ({ ...one, previous: null })) } : counted;
    const outside = outsideByRule({ from: window.from, to: window.to, sales: all, rule, oldWay: [], credits, heldByRuled: new Set() })
        // Nobody's is the owner's alone to see, the rest of a sale claimed below its net too.
        .filter((one) => viewer.owner || one.home !== "nobody");
    return { rule: known, window, read, result, money, withoutShift, outside, outsideMoney: outsideMoneyByRule(outside, window.dates), visits, works };
}
