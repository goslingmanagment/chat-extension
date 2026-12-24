/** The days of the week a slot runs on, as the people registry writes them (0384 `person_schedule_slots.weekdays`). */
export declare const RULE_WEEKDAYS: readonly ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export type RuleWeekday = (typeof RULE_WEEKDAYS)[number];
/** The day of the week of a Moscow day (YYYY-MM-DD). Pure. */
export declare function weekdayOfDay(day: string): RuleWeekday;
/** A schedule line as the choice of a day's lines reads it: its page (null — every page) and its validity. */
export type DatedLine = {
    pageId: number | null;
    validFrom: string | null;
    validTo: string | null;
};
/** A line of the people registry (0384 `person_schedule_slots`), as much of it as the rules read. */
export interface ScheduleLine {
    personId: number;
    /** Null — every page of the person. */
    pageId: number | null;
    startMinute: number;
    endMinute: number;
    weekdays: string[] | null;
    /** Moscow days. */
    validFrom: string | null;
    validTo: string | null;
    /** Null — a standing line; else an approved swap's line of one day (0422). */
    kind: "cover" | "off" | null;
}
/**
 * A person's schedule slot: from `startMinute` to `endMinute` of the Moscow day (minutes from 00:00; a slot whose end
 * is not after its start crosses midnight), on one page (`pageId`) or on every page (null), on the Moscow days of its
 * start that are within [validFrom, validTo] (null — open) and are one of its `weekdays` (null — every day). A slot of
 * a page valid on a day stands for the person on that page that day instead of their every-page slot: an earlier end on
 * one page (today: an evening slot that ends at 00:00 on one of its two pages). `personId` names the person as a work
 * does (`RuleWork.userId`, Hub's users.id); the provider maps its people to it.
 */
export interface RuleSlot {
    personId: number;
    pageId: number | null;
    startMinute: number;
    endMinute: number;
    /** The days of its start it runs on; null — every day. */
    weekdays: readonly RuleWeekday[] | null;
    /** YYYY-MM-DD (Moscow) or null. */
    validFrom: string | null;
    validTo: string | null;
    /**
     * A swap's one-day line (0422; absent — a standing line): `cover` runs on top of the person's own lines of that page
     * that day; `off` — none of the person's lines runs on that page that day.
     */
    day?: "cover" | "off";
}
/**
 * Which of a person's STANDING lines stand for them on a page on a Moscow day: the page's own valid that day, else the
 * every-page ones valid that day — chosen by the dates alone, the weekday is read after. The one home of the choice:
 * `slotOccurrencesOf`, the sale rule (`sale-rule.ts`), and a swap's pages (`team-questions.ts`). Pure.
 */
export declare function standingLinesOn<L extends DatedLine>(standing: readonly L[], pageId: number | null, on: string): L[];
/**
 * The registry's slots (0384 `person_schedule_slots`) as the rule reads them: a person's slot holds for every Hub login
 * of theirs (`person_logins`), so it is given once per login; a person with no login has none. Only the slots valid on
 * some day of [from − 1 day, to] (Moscow; a slot that began the day before still runs past midnight). Pure.
 */
export declare function ruleSlotsOf(input: {
    slots: readonly ScheduleLine[];
    logins: ReadonlyArray<{
        personId: number;
        userId: number;
    }>;
    from: Date;
    to: Date;
}): RuleSlot[];
/**
 * Whether a person's schedule slot on a page runs at an instant: a slot that began today or, crossing midnight, the
 * day before, among the person's standing lines of the day it began — their lines of that page valid that day if any,
 * else their every-page ones — and that runs on that day's weekday. An approved swap's one-day lines (0422) act on their
 * OWN hours only: inside an `off` line's interval the person's standing lines do not run on that page, before and after
 * it they do; a `cover` line runs inside its interval, on top. Both cross midnight as a standing slot does. Pure.
 */
export declare function slotRuns(slots: readonly RuleSlot[], input: {
    personId: number;
    pageId: number | null;
    at: number;
}): boolean;
/** One run of a schedule line: [start, end), ms, on a page (null — every page of the person). */
export interface SlotOccurrence {
    start: number;
    end: number;
    pageId: number | null;
}
/**
 * The runs of a person's lines that overlap [from, to): each line on the Moscow days of its start from the day before
 * `from` (a slot begun then runs past midnight) to the day of `to`, on its weekdays and within its validity, for as
 * long as it is (a slot whose end is not after its start crosses midnight; one ending 24:00 runs to midnight; one of no
 * length runs never). On each page and day, standing lines follow `standingLinesOn` (page-specific lines override
 * every-page lines by date before weekdays are checked, matching `sale-rule.ts`). A swap's `off` line runs nowhere: it
 * takes its own hours out of the person's standing lines of its page; a `cover` line runs as a line of its own,
 * whatever is off. `slots` name the person by login (`personId`), as the rule reads them. `pagesOfAll` — the person's
 * working pages, which a line of every page stands for: given, standing lines expand page by page with per-page
 * precedence and each page's `off`; not given, every-page lines stay `pageId: null`. In the order of the days, then of
 * the lines. Pure.
 */
export declare function slotOccurrencesOf(slots: readonly RuleSlot[], input: {
    userIds: ReadonlySet<number>;
    from: number;
    to: number;
    pagesOfAll?: readonly number[] | undefined;
}): SlotOccurrence[];
/** A stretch of a person's schedule: [start, end), ms. */
export interface ScheduleSpan {
    start: number;
    end: number;
}
/** Runs as one schedule: their union as disjoint intervals in order, the runs that overlap or touch one. Pure. */
export declare function scheduleSpansOf(runs: ReadonlyArray<{
    start: number;
    end: number;
}>): ScheduleSpan[];
