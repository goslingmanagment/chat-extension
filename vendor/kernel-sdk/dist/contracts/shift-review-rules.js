import { SHIFT_REVIEW_DELETED_UNSEEN_SECONDS } from "./routes-shift-review";
/**
 * The one definition of a shift's quality numbers: «Разбор смены» counts them
 * on its screen (apps/dashboard …/review/shiftReviewView.ts) and «Смены»
 * (`teamChatterNumbers`) on the server, both from the same facts — the
 * chatter's messages, the replies and their median, the fans left without an
 * answer at the end. Pure; over the facts `teamShiftReview` sends, or the same
 * facts the server builds for «Смены» (`ShiftReviewRuleData`).
 *
 * Whose a wait is (2026-11-07): a page can be worked by two people at once, or
 * handed over within a shift. A fan's wait is the reviewed chatter's when the
 * chatter answered it or wrote last before it began. It is a colleague's when
 * the colleague wrote last before it, within the shift or in the
 * SHIFT_REVIEW_REPLY_NORM_SECONDS before it, and was still writing on that page
 * when it ended; or when a colleague answered it who was writing on that page
 * as it began. «Writing on that page» counts the colleague's messages before
 * the shift too: a fan waiting from the last shift, answered by a colleague who
 * sat on the page as this one began, is not the chatter's. Anything else on the
 * chatter's watch is theirs.
 *
 * A deleted message (owner, 2026-11-08) counts as sent once the other side
 * could see it — deleted SHIFT_REVIEW_DELETED_UNSEEN_SECONDS after it was sent
 * or later (`shiftReviewSeen`). One deleted sooner is only shown: a fan's starts
 * no wait, the chatter's answers none and is not among the shift's messages.
 */
/**
 * The reply norm is a band, not a line: the owner put it at «5-10 минут»
 * (2026-11-07); the job description says «до 10 минут». Past the upper end a
 * wait counts as long.
 */
export const SHIFT_REVIEW_REPLY_NORM_SECONDS = 10 * 60;
/** A fan quiet this long inside a wait, who then wrote again, came back. */
export const SHIFT_REVIEW_FAN_QUIET_SECONDS = 15 * 60;
/** An AI text whose words match the sent text at least this much went out as it was («ИИ без правки»). */
export const SHIFT_REVIEW_AI_UNEDITED_MIN_SHARE = 0.98;
/** A greeting to a new follower by the Hi button: an AI text, but not a reply in a conversation. */
export function shiftReviewHi(mine) {
    return mine.composedWith === "hi" || mine.aiFeature === "hi-greeting";
}
/** A text of the chatter's with words, Hi greetings left out: what «ИИ без правки» is a share of. */
export function shiftReviewTextMessage(mine) {
    return mine.origin !== null && !(mine.origin === "ai" && shiftReviewHi(mine));
}
/**
 * «ИИ без правки»: the AI's text went to the fan as it was. Not a Hi greeting,
 * not a Fix of a command («скажи…»), not changed after it was put in (the
 * extension saw no edit, and at least SHIFT_REVIEW_AI_UNEDITED_MIN_SHARE of the
 * sent words are the AI's). The review's mark of a message, the shift's share
 * on every screen and «Смены» are this one rule.
 */
export function shiftReviewAiUnedited(mine) {
    return mine.origin === "ai" && !shiftReviewHi(mine) && mine.aiFeature !== "improve-draft"
        && mine.edited !== true && (mine.aiShare ?? 1) >= SHIFT_REVIEW_AI_UNEDITED_MIN_SHARE;
}
/** Of the chatter's personal messages (seen, not mass): the texts with words and, of them, the AI's sent as they were. */
export function shiftReviewAiCounts(mines) {
    let textMessages = 0;
    let aiUnedited = 0;
    for (const mine of mines) {
        if (shiftReviewTextMessage(mine))
            textMessages += 1;
        if (shiftReviewAiUnedited(mine))
            aiUnedited += 1;
    }
    return { textMessages, aiUnedited };
}
/** The other side could see the message: not deleted, or deleted SHIFT_REVIEW_DELETED_UNSEEN_SECONDS after it was sent or later. */
export function shiftReviewSeen(message) {
    return message.deletedAt === undefined || Date.parse(message.deletedAt) - Date.parse(message.at) >= SHIFT_REVIEW_DELETED_UNSEEN_SECONDS * 1000;
}
/** The chatter's message of the shift that the fan could see, a mass one too. */
export function shiftReviewMine(message) {
    return message.mine !== null && shiftReviewSeen(message);
}
/** A page message that answers a fan: not a mass message, not an automated one, not deleted before the fan saw it. */
function answersFan(message) {
    return message.side === "page" && !message.mass && message.by !== "auto" && shiftReviewSeen(message);
}
/**
 * A PPV: a page message with a price, or one the sender's extension reported priced while Hub has no price of it yet
 * (`pricedHint`). The archive's price is `priceMills` (above 0, else null).
 */
export function shiftReviewPpv(message) {
    return message.side === "page" && (message.priceMills !== null || message.pricedHint === true);
}
/**
 * The chatter's own PPV: their message of the shift the fan could see, personal (a mailing's PPV is no one's sale),
 * and a PPV (`shiftReviewPpv`). The one rule of every personal PPV number: «Смены», «Разбор смены» (its totals, a
 * chat's «Платные»), the shift audit.
 */
export function shiftReviewMinePpv(message) {
    return shiftReviewMine(message) && !message.mass && shiftReviewPpv(message);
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
/** A fan's message the chatter could see. */
export function shiftReviewFansMessage(message) {
    return message.side === "fan" && shiftReviewSeen(message);
}
export function shiftReviewMedian(values) {
    if (values.length === 0)
        return null;
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
/** The shift's waits, each with whose it is (see the file's head). */
export function shiftReviewWaits(data) {
    const start = Date.parse(data.shift.startedAt);
    const end = Date.parse(data.shift.endedAt);
    const norm = SHIFT_REVIEW_REPLY_NORM_SECONDS * 1000;
    const chats = new Map(data.chats.map((chat) => [chat.key, chat]));
    const watchByPage = new Map();
    for (const page of data.shift.pages ?? []) {
        watchByPage.set(page.pageLabel, {
            from: page.watchFrom === undefined ? start : Date.parse(page.watchFrom),
            to: page.watchTo === undefined ? end : Date.parse(page.watchTo),
        });
    }
    const spansByPage = new Map();
    for (const span of data.colleagueSpans ?? []) {
        spansByPage.set(span.pageLabel, [
            ...(spansByPage.get(span.pageLabel) ?? []),
            { name: span.name, from: Date.parse(span.from), to: Date.parse(span.to) },
        ]);
    }
    // When each colleague wrote on each page: within the shift, and in the messages shown before it.
    const colleagueAt = new Map();
    for (const chat of data.chats) {
        for (const message of chat.messages) {
            if (message.by !== "other" || message.mass)
                continue;
            const key = `${chat.pageLabel}|${message.byName ?? ""}`;
            colleagueAt.set(key, [...(colleagueAt.get(key) ?? []), Date.parse(message.at)]);
        }
    }
    const writingOn = (page, name, at) => (colleagueAt.get(`${page}|${name ?? ""}`) ?? [])
        .some((one) => one <= at && one >= at - norm);
    const onSpan = (page, name, at) => (spansByPage.get(page) ?? [])
        .some((span) => (name === null || span.name === name) && span.from <= at && at <= span.to);
    const activeOn = (page, name, at) => writingOn(page, name, at) || onSpan(page, name, at);
    const spanHolderAt = (page, at) => (spansByPage.get(page) ?? [])
        .find((span) => span.from <= at && at <= span.to)?.name ?? null;
    return data.waits.map((wait) => {
        const since = Date.parse(wait.since);
        const rawFrom = Date.parse(wait.from);
        const rawTo = Date.parse(wait.to);
        const chat = chats.get(wait.chat);
        const page = chat?.pageLabel ?? "";
        const watch = watchByPage.get(page);
        const watchFrom = watch?.from ?? start;
        const watchTo = watch?.to ?? end;
        const countedFrom = Math.max(since, watchFrom);
        const afterWatch = wait.by !== "me" && rawFrom >= watchTo;
        const crossesWatchTo = wait.by !== "me" && rawFrom < watchTo && rawTo > watchTo;
        const shortBeforeHandover = crossesWatchTo && watchTo - countedFrom <= norm;
        const effectiveTo = crossesWatchTo && !shortBeforeHandover ? watchTo : rawTo;
        const timed = (chat?.messages ?? []).map((message) => ({ message, at: Date.parse(message.at) }));
        const before = timed.filter((one) => answersFan(one.message) && one.at < since).at(-1);
        const holder = before && before.at >= start - norm && before.message.by === "other" ? before.message.byName : undefined;
        const heldByColleague = holder !== undefined && (wait.by === "other" || activeOn(page, holder, effectiveTo)) ? holder ?? "коллега" : null;
        const answer = wait.by === "other" ? timed.find((one) => one.at === rawTo && one.message.by === "other") : undefined;
        const answeredOnTheirWatch = answer !== undefined && activeOn(page, answer.message.byName, rawFrom);
        const his = wait.by === "me"
            ? true
            : afterWatch || shortBeforeHandover
                ? false
                : answeredOnTheirWatch
                    ? false
                    : heldByColleague === null;
        const heldBy = heldByColleague ?? (afterWatch || shortBeforeHandover ? spanHolderAt(page, Math.max(rawFrom, watchTo)) ?? spanHolderAt(page, rawTo) : null);
        const fanAts = timed.filter((one) => shiftReviewFansMessage(one.message) && one.at >= since && one.at <= effectiveTo).map((one) => one.at);
        return {
            chat: wait.chat,
            since,
            from: rawFrom,
            to: effectiveTo,
            by: wait.by,
            byName: answer?.message.byName ?? null,
            heldBy,
            inherited: since < watchFrom,
            fanWrote: timed.some((one) => shiftReviewFansMessage(one.message) && one.message.inShift && one.at >= watchFrom && one.at <= effectiveTo),
            fanBack: fanBackOf(fanAts, countedFrom),
            seconds: Math.max(0, (effectiveTo - countedFrom) / 1000),
            his,
        };
    });
}
/**
 * The fan's first message from `counted` on that broke a silence of
 * SHIFT_REVIEW_FAN_QUIET_SECONDS. The first, not the longest silence's or the
 * last: a fan who came back, got nothing and wrote again an hour later waited
 * that hour, and the line must not say otherwise.
 */
function fanBackOf(fanAts, counted) {
    const index = fanAts.findIndex((one, at) => at > 0 && one >= counted && one - fanAts[at - 1] >= SHIFT_REVIEW_FAN_QUIET_SECONDS * 1000);
    return index < 0 ? null : { at: fanAts[index], quietSeconds: (fanAts[index] - fanAts[index - 1]) / 1000 };
}
/** A wait the chatter left without an answer at the end: the fan wrote in the shift, or began waiting in it. */
export function shiftReviewUnanswered(wait) {
    return wait.his && wait.by === null && (!wait.inherited || wait.fanWrote);
}
/** A fan waiting since before the shift who did not write in it, and got no answer in it. */
export function shiftReviewWaitingSilently(wait) {
    return wait.his && wait.by === null && wait.inherited && !wait.fanWrote;
}
/** Keys `<chat>|<to ms>` of waits that are silent tails from past shifts answered by the chatter (`inherited && !fanWrote && by === "me"`). */
export function silentTailAnswerKeys(waits) {
    return new Set(waits.filter((wait) => wait.inherited && !wait.fanWrote && wait.by === "me").map((wait) => `${wait.chat}|${wait.to}`));
}
/**
 * True when the chatter's reply answered a silent tail from a past shift (fan began waiting before the shift and did
 * not write in it): excluded from the shift's reply median and counted separately in `tailReplies`. Live tails (fan
 * wrote again in the shift) stay in the median, counted from the shift's start.
 */
export function shiftReviewReplyTail(message, chatKey, silentTailAnswers) {
    if (message.mine?.replyTail !== undefined)
        return message.mine.replyTail;
    return silentTailAnswers.has(`${chatKey}|${Date.parse(message.at)}`);
}
/** Number of buckets on the review timeline, including breaks and both partial minutes. */
export function shiftPulseMinutes(start, end) {
    return Math.max(1, Math.ceil(end / 60_000) - Math.floor(start / 60_000));
}
/** Journal sparkline: the review's ten-minute bins from its first wall-clock
 * minute. Store raw counts, including zeros and the last partial bucket. */
export function shiftPaceBuckets(start, end, messageTimes) {
    const values = new Array(Math.ceil(shiftPulseMinutes(start, end) / 10)).fill(0);
    const first = Math.floor(start / 60_000);
    for (const at of messageTimes) {
        const index = Math.floor((Math.floor(at / 60_000) - first) / 10);
        values[Math.min(values.length - 1, Math.max(0, index))] += 1;
    }
    return values;
}
/** The shift's numbers, as «Разбор смены» shows them and «Смены» counts them. */
export function shiftReviewCounts(data, waits) {
    const silentTailAnswers = silentTailAnswerKeys(waits);
    const replyDelays = [];
    const replies = [];
    let tailReplies = 0;
    let messages = 0;
    let massMessages = 0;
    let ppvSent = 0;
    let ppvBought = 0;
    const sentPrices = [];
    const boughtPrices = [];
    for (const chat of data.chats) {
        for (const message of chat.messages) {
            if (!shiftReviewMine(message))
                continue;
            // A mass message first: its PPV is a mailing's, in none of the chatter's PPV numbers.
            if (message.mass) {
                massMessages += 1;
                continue;
            }
            if (shiftReviewMinePpv(message)) {
                ppvSent += 1;
                if (message.priceMills !== null)
                    sentPrices.push(message.priceMills);
                if (message.bought === true) {
                    ppvBought += 1;
                    if (message.priceMills !== null)
                        boughtPrices.push(message.priceMills);
                }
            }
            messages += 1;
            if (message.mine.replySeconds === null)
                continue;
            if (shiftReviewReplyTail(message, chat.key, silentTailAnswers))
                tailReplies += 1;
            else {
                replyDelays.push(message.mine.replySeconds);
                replies.push({ at: Date.parse(message.at), seconds: message.mine.replySeconds });
            }
        }
    }
    return {
        messages,
        massMessages,
        replyDelays,
        tailReplies,
        unanswered: waits.filter(shiftReviewUnanswered).length,
        waitingSilently: waits.filter(shiftReviewWaitingSilently).length,
        ppvSent,
        ppvBought,
        sentPrices,
        boughtPrices,
        replies,
    };
}
/**
 * A shift's quality from `teamChatterNumbers`. Hub counts all three by the
 * review's rules (this file): the reply median, «без ответа к
 * концу» and «ИИ без правки» agree with the shift's «Разбор смены» to the one.
 */
export function shiftQualityOf(numbers) {
    return {
        replyMedianSeconds: numbers.replies === 0 ? null : numbers.replyMedianSeconds,
        unansweredAtEnd: numbers.waitingAtEnd,
        aiUneditedShare: numbers.textMessages === 0 ? null : numbers.aiUnedited / numbers.textMessages,
    };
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
