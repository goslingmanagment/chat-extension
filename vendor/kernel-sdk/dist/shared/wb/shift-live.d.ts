import type { WbShiftLiveChat, WbShiftLiveDoc, WbShiftPace } from "./kinds/shiftLive";
/**
 * The live numbers of a shift going on, as they are at a moment: what waits is found from the messages (apps/runtime
 * shift-live-facts.ts), here is which of it is late by now and which fans are named. One rule for the old read and the rows.
 */
/** A PPV that stood this long before the shift's end with no word after it is «брошенный»: the shift's `abandonedPpv`. */
export declare const SHIFT_ABANDONED_PPV_MIN_AGE_SECONDS: number;
/** M1: a PPV of the shift not bought and not followed up this long is «без добивки» live: the closed shift's «брошенный» rule. */
export declare const SHIFT_LIVE_PPV_MIN_AGE_SECONDS: number;
/** M2: a fan who paid and got no word for longer than this waits (Hub knew of the payment this long). */
export declare const SHIFT_LIVE_PAID_WAIT_SECONDS: number;
/** M3: a fan waiting for an answer longer than this is «ждёт больше 20 минут». */
export declare const SHIFT_LIVE_WAIT_OVER_SECONDS: number;
/** The fans named in each block at most, the most urgent first, after the full counts. */
export declare const SHIFT_LIVE_ITEMS_MAX = 10;
/** Minutes required for automatic recognition without a hand-in. */
export declare const CHATTER_SHIFT_MIN_WORKED_MINUTES = 120;
/** Messages required for automatic recognition without a hand-in. */
export declare const CHATTER_SHIFT_MIN_MESSAGES = 50;
/**
 * A shift still going, as it would stand were it closed now: the rules of a shift that is over (the tail of pieces with
 * too few messages cut, apps/runtime chatter-shifts.ts `workOfMinutes`), applied at this minute. A going shift is a shift
 * by a few messages. Without a hand-in it needs CHATTER_SHIFT_MIN_WORKED_MINUTES of work and CHATTER_SHIFT_MIN_MESSAGES
 * messages to count at close. Already handed in: no remaining threshold is shown.
 */
export interface ShiftIfClosedNow {
    workedMinutes: number;
    messages: number;
}
/** What a going shift still lacks to be counted (`ShiftIfClosedNow`): minutes of work, the person's messages; null — it would be a shift. Pure. */
export declare function shiftThresholdLeft(ifClosedNow: ShiftIfClosedNow | null | undefined): {
    leftMinutes: number;
    leftMessages: number;
} | null;
type NamedChat = Omit<WbShiftLiveChat, "online">;
/** What waits in a shift going on, each block's fans named: at most SHIFT_LIVE_ITEMS_MAX, the most urgent first, after the full counts. */
export interface ShiftLiveBlocks {
    /** M1: the PPVs, their chats, the chats whose fan wrote after one or is online, the chats with PPV after PPV. */
    ppv: {
        count: number;
        chats: number;
        oldestSeconds: number;
        fanActive: number;
        twoInRowChats: number;
        items: Array<NamedChat & {
            ppvs: number;
            oldestSeconds: number;
            fanWrote: boolean;
            fanOnline: true | null;
            twoInRow: boolean;
        }>;
    };
    /** M2: the fans who paid and got no word since. */
    paid: {
        count: number;
        oldestSeconds: number;
        items: Array<NamedChat & {
            kind: "ppv" | "tip";
            waitingSeconds: number;
        }>;
    };
    /** M3: the fans waiting for an answer: over SHIFT_LIVE_WAIT_OVER_SECONDS, the longest wait, the ones who came back. */
    waiting: {
        over: number;
        oldestSeconds: number;
        cameBack: number;
        items: Array<NamedChat & {
            waitingSeconds: number;
            cameBack: boolean;
        }>;
    };
    pace: WbShiftPace;
    stalePages: Array<{
        pageLabel: string;
        lagMinutes: number;
    }>;
}
/** The blocks of a shift going on at `now`. A payment waits from the first of its chat that waits by now. Pure. */
export declare function shiftLiveAt(facts: WbShiftLiveDoc, now: number): ShiftLiveBlocks;
/** The waits a screen may come to name, whatever the moment: they all grow alike, so their order stays. Pure. */
export declare const nameableWaits: (waits: WbShiftLiveDoc["waits"]) => WbShiftLiveDoc["waits"];
export {};
