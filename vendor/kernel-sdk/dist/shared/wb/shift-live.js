/**
 * The live numbers of a shift going on, as they are at a moment: what waits is found from the messages (apps/runtime
 * shift-live-facts.ts), here is which of it is late by now and which fans are named. One rule for the old read and the rows.
 */
/** A PPV that stood this long before the shift's end with no word after it is «брошенный»: the shift's `abandonedPpv`. */
export const SHIFT_ABANDONED_PPV_MIN_AGE_SECONDS = 60 * 60;
/** M1: a PPV of the shift not bought and not followed up this long is «без добивки» live: the closed shift's «брошенный» rule. */
export const SHIFT_LIVE_PPV_MIN_AGE_SECONDS = SHIFT_ABANDONED_PPV_MIN_AGE_SECONDS;
/** M2: a fan who paid and got no word for longer than this waits (Hub knew of the payment this long). */
export const SHIFT_LIVE_PAID_WAIT_SECONDS = 10 * 60;
/** M3: a fan waiting for an answer longer than this is «ждёт больше 20 минут». */
export const SHIFT_LIVE_WAIT_OVER_SECONDS = 20 * 60;
/** The fans named in each block at most, the most urgent first, after the full counts. */
export const SHIFT_LIVE_ITEMS_MAX = 10;
/** Minutes required for automatic recognition without a hand-in. */
export const CHATTER_SHIFT_MIN_WORKED_MINUTES = 120;
/** Messages required for automatic recognition without a hand-in. */
export const CHATTER_SHIFT_MIN_MESSAGES = 50;
/** What a going shift still lacks to be counted (`ShiftIfClosedNow`): minutes of work, the person's messages; null — it would be a shift. Pure. */
export function shiftThresholdLeft(ifClosedNow) {
    if (ifClosedNow === null || ifClosedNow === undefined)
        return null;
    const leftMinutes = Math.max(0, CHATTER_SHIFT_MIN_WORKED_MINUTES - Math.floor(ifClosedNow.workedMinutes));
    const leftMessages = Math.max(0, CHATTER_SHIFT_MIN_MESSAGES - Math.floor(ifClosedNow.messages));
    return leftMinutes === 0 && leftMessages === 0 ? null : { leftMinutes, leftMessages };
}
/** The blocks of a shift going on at `now`. A payment waits from the first of its chat that waits by now. Pure. */
export function shiftLiveAt(facts, now) {
    const secondsSince = (moment) => Math.max(0, Math.floor((now - Date.parse(moment)) / 1000));
    const oldest = (seconds) => seconds.reduce((most, one) => Math.max(most, one), 0);
    const named = (key) => {
        const { online: _seen, ...chat } = facts.chats[key];
        return chat;
    };
    const ppv = [...byChat(facts.ppvs.filter((one) => now - Date.parse(one.at) >= SHIFT_LIVE_PPV_MIN_AGE_SECONDS * 1000))].map(([chat, ppvs]) => ({
        chat,
        ppvs: ppvs.length,
        oldestSeconds: oldest(ppvs.map((one) => secondsSince(one.at))),
        fanWrote: ppvs.some((one) => one.fanWrote),
        fanOnline: facts.chats[chat].online ?? null,
        twoInRow: ppvs.some((one) => one.twoInRow),
    })).sort((a, b) => b.oldestSeconds - a.oldestSeconds || a.chat.localeCompare(b.chat));
    const active = (one) => one.fanWrote || one.fanOnline === true;
    const paid = [...byChat(facts.paid.filter((one) => now - Date.parse(one.knownAt) > SHIFT_LIVE_PAID_WAIT_SECONDS * 1000))].map(([chat, payments]) => {
        const first = payments.reduce((earliest, one) => (one.at < earliest.at ? one : earliest));
        return { chat, kind: first.kind, waitingSeconds: secondsSince(first.at) };
    }).sort((a, b) => b.waitingSeconds - a.waitingSeconds || a.chat.localeCompare(b.chat));
    const waiting = waitsInOrder(facts.waits).map(({ chat, since, cameBack }) => ({ chat, waitingSeconds: secondsSince(since), cameBack }));
    const over = (one) => one.waitingSeconds > SHIFT_LIVE_WAIT_OVER_SECONDS;
    const items = (ofBlock) => ofBlock.slice(0, SHIFT_LIVE_ITEMS_MAX).map(({ chat, ...one }) => ({ ...named(chat), ...one }));
    return {
        ppv: {
            count: ppv.reduce((sum, one) => sum + one.ppvs, 0),
            chats: ppv.length,
            oldestSeconds: oldest(ppv.map((one) => one.oldestSeconds)),
            fanActive: ppv.filter(active).length,
            twoInRowChats: ppv.filter((one) => one.twoInRow).length,
            items: items([...ppv.filter(active), ...ppv.filter((one) => !active(one))]),
        },
        paid: { count: paid.length, oldestSeconds: oldest(paid.map((one) => one.waitingSeconds)), items: items(paid) },
        waiting: {
            over: waiting.filter(over).length,
            oldestSeconds: oldest(waiting.map((one) => one.waitingSeconds)),
            cameBack: waiting.filter((one) => one.cameBack).length,
            items: items(waiting.filter((one) => one.cameBack || over(one))),
        },
        pace: facts.pace,
        stalePages: facts.late.map(({ pageLabel, since }) => ({ pageLabel, lagMinutes: Math.floor(secondsSince(since) / 60) }))
            .sort((a, b) => b.lagMinutes - a.lagMinutes || a.pageLabel.localeCompare(b.pageLabel)),
    };
}
/** The ones who came back first, then the longest wait. */
const waitsInOrder = (waits) => [...waits].sort((a, b) => Number(b.cameBack) - Number(a.cameBack) || a.since.localeCompare(b.since) || a.chat.localeCompare(b.chat));
/** The waits a screen may come to name, whatever the moment: they all grow alike, so their order stays. Pure. */
export const nameableWaits = (waits) => waitsInOrder(waits).slice(0, SHIFT_LIVE_ITEMS_MAX);
function byChat(ones) {
    const out = new Map();
    for (const one of ones)
        out.set(one.chat, [...out.get(one.chat) ?? [], one]);
    return out;
}
