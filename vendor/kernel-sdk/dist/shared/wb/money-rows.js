import { moscowDayOfMs } from "../time";
import { WB_MONEY_RULE_KEY } from "./kinds/dayPage";
import { peopleLoginsOf } from "./people-logins";
import { RULED_SALES_LEAD_MS, ruledSalesFrom, ruledWork, SALE_RULE_SINCE_DAY } from "./sale-credit";
/** Null — the screens do not count by the rule. Pure. */
export function moneyRuleOf(rows) {
    const doc = rows.one("dayPage", WB_MONEY_RULE_KEY)?.x;
    if (doc?.is !== "rule" || doc.ruleFrom === null)
        return null;
    const known = new Set(doc.logins.map((login) => login.userId));
    return {
        rule: { from: doc.ruleFrom },
        knownSince: doc.knownSince === null ? null : Date.parse(doc.knownSince),
        logins: peopleLoginsOf(doc.logins),
        firstActivity: new Map(doc.logins.flatMap(({ userId, firstAt }) => (firstAt === null ? [] : [[userId, new Date(firstAt)]]))),
        knows: (userId) => known.has(userId),
    };
}
/** The sale of a row; one the rule has not placed yet is nobody's meanwhile. Pure. */
export function saleOfRow({ i, p, x }) {
    return {
        sale: {
            transactionId: Number(i),
            pageId: p,
            pageLabel: x.pageLabel,
            fanRef: x.fan?.ref ?? null,
            fanName: x.fan?.displayName ?? x.fan?.username ?? null,
            kind: x.kind,
            netMills: x.netMills,
            occurredAt: new Date(x.at),
        },
        home: x.home ?? { kind: "unknown", shares: [] },
    };
}
/**
 * Every sale before `to` whose home may be on a work begun since `workFrom`, oldest first: a bought PPV waits for its
 * sender's next shift. Pure.
 */
export function creditedSales(rows, rule, workFrom, to) {
    const from = moscowDayOfMs(Math.max(ruledSalesFrom(rule), workFrom - RULED_SALES_LEAD_MS));
    return rows.of("sale", { days: { from: from < SALE_RULE_SINCE_DAY ? SALE_RULE_SINCE_DAY : from, to: moscowDayOfMs(to) } })
        .map(saleOfRow)
        .filter(({ sale }) => sale.occurredAt.getTime() < to)
        .sort((a, b) => a.sale.occurredAt.getTime() - b.sale.occurredAt.getTime() || a.sale.transactionId - b.sale.transactionId);
}
/**
 * Whether the rows may tell a period: with the one before it, both are of the rule's days; alone, it begins far enough after
 * the first of them that no sale of it can be a shift's of before. Pure.
 */
export const periodByRule = (rule, period, alone) => moscowDayOfMs(alone ? period.from - RULED_SALES_LEAD_MS : period.previousFrom) >= rule.from;
/**
 * Whether the rows know how to count this: every piece of work (ended after `from`) is the rule's, and whose every login of
 * the works and of the shares is. Pure.
 */
export function countedByRule({ rule, knows }, works, sales, from = -Infinity) {
    return works.every((one) => (one.work.endedAt <= from || ruledWork(rule, one.work)) && knows(one.userId))
        && sales.every(({ home }) => home.shares.every((share) => knows(share.userId)));
}
