/**
 * A shift's numbers as everything shows them: «Смены», «Мои смены», the person's card, «Разбор смены». How they are counted
 * from the messages is apps/runtime shift-count.ts; what follows from a counted shift is here, one rule for the
 * server, the rows and the screens. Pure.
 */
const HOUR_SECONDS = 3600;
const PACE_BUCKET_MINUTES = 10;
export function shiftReviewMedian(values) {
    if (values.length === 0)
        return null;
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
/**
 * The average of prices, mills, rounded down to a whole mill in integers (never a float: money); null — none. The one
 * average of PPV prices, the server's and a screen's alike.
 */
export function averagePriceMills(prices) {
    if (prices.length === 0)
        return null;
    const total = prices.reduce((sum, price) => sum + BigInt(price), 0n);
    return Number(total / BigInt(prices.length));
}
/** Number of buckets on the review timeline, including breaks and both partial minutes. */
export function shiftPulseMinutes(start, end) {
    return Math.max(1, Math.ceil(end / 60_000) - Math.floor(start / 60_000));
}
/** Journal sparkline: the review's ten-minute bins from its first wall-clock
 * minute. Store raw counts, including zeros and the last partial bucket. */
export function shiftPaceBuckets(start, end, messageTimes) {
    const values = new Array(Math.ceil(shiftPulseMinutes(start, end) / PACE_BUCKET_MINUTES)).fill(0);
    const first = Math.floor(start / 60_000);
    for (const at of messageTimes) {
        const index = Math.floor((Math.floor(at / 60_000) - first) / PACE_BUCKET_MINUTES);
        values[Math.min(values.length - 1, Math.max(0, index))] += 1;
    }
    return values;
}
function hasPace(row) {
    return row?.paceMessages !== undefined && row.paceMinutes !== undefined;
}
/**
 * The numbers of several pages' parts of one shift together: sums, every price and reply, each fan once. A shift's
 * worked minutes are not a part's: the reader takes them from the shift. Pure.
 */
export function mergeShiftNumbersParts(parts) {
    const sum = (pick) => parts.reduce((total, part) => total + pick(part), 0);
    return {
        messages: sum((part) => part.messages),
        // Pages of one shift share the same timeline; count those minutes just once.
        ...(parts.every(hasPace) ? { paceMessages: sum((part) => part.paceMessages), paceMinutes: parts[0]?.paceMinutes ?? 0 } : {}),
        ...(parts[0]?.paceSeries && parts.every((part) => part.paceSeries?.length === parts[0].paceSeries.length)
            ? { paceSeries: parts[0].paceSeries.map((_, index) => sum((part) => part.paceSeries[index])) } : {}),
        massMessages: sum((part) => part.massMessages),
        ppvSent: sum((part) => part.ppvSent),
        ppvBought: sum((part) => part.ppvBought),
        sentPrices: parts.flatMap((part) => part.sentPrices),
        boughtPrices: parts.flatMap((part) => part.boughtPrices),
        abandonedPpv: sum((part) => part.abandonedPpv),
        writtenFans: [...new Set(parts.flatMap((part) => part.writtenFans))],
        paidFans: [...new Set(parts.flatMap((part) => part.paidFans))],
        replyDelays: parts.flatMap((part) => part.replyDelays),
        composed: {
            hand: sum((part) => part.composed.hand),
            reply: sum((part) => part.composed.reply),
            fix: sum((part) => part.composed.fix),
            other: sum((part) => part.composed.other),
        },
        waitingAtEnd: sum((part) => part.waitingAtEnd),
        textMessages: sum((part) => part.textMessages),
        aiUnedited: sum((part) => part.aiUnedited),
    };
}
/**
 * A part of a going shift as its row keeps it: what the clock alone adds to it, minutes and empty buckets, is left to the
 * reader (`goingNumbersAt`), so a minute in which nothing happened changes nothing. Pure.
 */
export function goingNumbers({ paceMinutes: _now, ...part }) {
    if (part.paceSeries === undefined)
        return part;
    let length = part.paceSeries.length;
    while (length > 0 && part.paceSeries[length - 1] === 0)
        length -= 1;
    return { ...part, paceSeries: part.paceSeries.slice(0, length) };
}
/** The part at `now`. Pure. */
export function goingNumbersAt(part, startedAt, now) {
    const paceMinutes = shiftPulseMinutes(startedAt, now);
    const series = part.paceSeries ?? [];
    const empty = Math.max(0, Math.ceil(paceMinutes / PACE_BUCKET_MINUTES) - series.length);
    return { ...part, paceMinutes, paceSeries: [...series, ...new Array(empty).fill(0)] };
}
function replyMedianSeconds(delays) {
    const middle = shiftReviewMedian(delays);
    return middle === null ? null : Math.round(middle);
}
/** The three marks alone. A team's average needs no fan sets, prices or pace totals for each colleague. */
export function qualityOfRow(row) {
    const { replyDelays, waitingAtEnd, textMessages, aiUnedited } = row;
    return shiftQualityOf({
        replies: replyDelays.length, replyMedianSeconds: replyMedianSeconds(replyDelays), waitingAtEnd, textMessages, aiUnedited,
    });
}
/** Across shifts, add elapsed minutes and sends before dividing. A partial period has no pace. */
export function shiftPaceTotals(rows) {
    let paceMessages = 0;
    let paceMinutes = 0;
    for (const row of rows) {
        if (!hasPace(row))
            return {};
        paceMessages += row.paceMessages;
        paceMinutes += row.paceMinutes;
    }
    return { paceMessages, paceMinutes };
}
/**
 * The numbers of one or more shifts together: a fan written to in several counts once; `waitingAtEnd` of several is
 * their average; the median reply is the review's, to the second. Pure.
 */
export function numbersOf(shifts) {
    const rows = shifts.map((shift) => shift.row);
    const sum = (pick) => rows.reduce((total, row) => total + pick(row), 0);
    const messages = sum((row) => row.messages);
    const ppvSent = sum((row) => row.ppvSent);
    const delays = rows.flatMap((row) => row.replyDelays);
    return {
        workedMinutes: shifts.reduce((total, shift) => total + shift.workedMinutes, 0),
        // No confirmed report any more: the fields stay, empty.
        revenueMills: null,
        revenuePerHourMills: null,
        fansWritten: new Set(rows.flatMap((row) => row.writtenFans)).size,
        fansPaid: new Set(rows.flatMap((row) => row.paidFans)).size,
        messages,
        ...shiftPaceTotals(rows),
        ...(rows.length === 1 && rows[0]?.paceSeries ? { paceSeries: rows[0].paceSeries } : {}),
        ppvSent,
        ppvBought: sum((row) => row.ppvBought),
        ppvAveragePriceMills: averagePriceMills(rows.flatMap((row) => row.boughtPrices)),
        ppvSentAveragePriceMills: averagePriceMills(rows.flatMap((row) => row.sentPrices)),
        abandonedPpv: sum((row) => row.abandonedPpv),
        // Personal PPVs of personal messages: a mailing is neither.
        ppvShare: messages === 0 ? null : ppvSent / messages,
        replies: delays.length,
        replyMedianSeconds: replyMedianSeconds(delays),
        repliesWithinHour: delays.filter((delay) => delay <= HOUR_SECONDS).length,
        waitingAtEnd: rows.length === 0 ? 0 : Math.round(sum((row) => row.waitingAtEnd) / rows.length),
        composed: {
            hand: sum((row) => row.composed.hand),
            reply: sum((row) => row.composed.reply),
            fix: sum((row) => row.composed.fix),
            other: sum((row) => row.composed.other),
        },
        textMessages: sum((row) => row.textMessages),
        aiUnedited: sum((row) => row.aiUnedited),
    };
}
/**
 * A shift's quality from `teamChatterNumbers`. Hub counts all three by the
 * review's rules (contracts shift-review-rules.ts): the reply median, «без ответа к
 * концу» and «ИИ без правки» agree with the shift's «Разбор смены» to the one.
 */
export function shiftQualityOf(numbers) {
    return {
        replyMedianSeconds: numbers.replies === 0 ? null : numbers.replyMedianSeconds,
        unansweredAtEnd: numbers.waitingAtEnd,
        aiUneditedShare: numbers.textMessages === 0 ? null : numbers.aiUnedited / numbers.textMessages,
    };
}
/** A shift's quality, pace and replies, without the full timeline. Pure. */
export function shownNumbersOf(row, workedMinutes) {
    const numbers = numbersOf([{ workedMinutes, row }]);
    const { messages, paceMessages, paceMinutes, replies, repliesWithinHour } = numbers;
    return { ...shiftQualityOf(numbers), messages, paceMessages, paceMinutes, replies, repliesWithinHour };
}
export function averageShiftQuality(shifts) {
    const mean = (values) => (values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length);
    const replies = mean(shifts.flatMap((shift) => (shift.replyMedianSeconds === null ? [] : [shift.replyMedianSeconds])));
    return {
        shifts: shifts.length,
        replyMedianSeconds: replies === null ? null : Math.round(replies),
        unansweredAtEnd: mean(shifts.map((shift) => shift.unansweredAtEnd)),
        aiUneditedShare: mean(shifts.flatMap((shift) => (shift.aiUneditedShare === null ? [] : [shift.aiUneditedShare]))),
    };
}
