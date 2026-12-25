import type { Platform } from "./types";
export declare const MOSCOW_TIME_ZONE = "Europe/Moscow";
export declare const UTC_TIME_ZONE = "UTC";
export declare const PERIOD_OPTIONS: readonly ["today", "7d", "30d", "all", "custom"];
export declare const SPENDER_PERIOD_OPTIONS: readonly ["today", "7d", "30d", "90d", "180d", "mtd", "custom", "lifetime"];
export declare const SPENDER_SERIES_GRANULARITIES: readonly ["day", "week", "month", "auto"];
interface DateParts {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
}
export type Period = (typeof PERIOD_OPTIONS)[number];
export type SpenderPeriod = (typeof SPENDER_PERIOD_OPTIONS)[number];
export type SpenderSeriesGranularity = (typeof SPENDER_SERIES_GRANULARITIES)[number];
export interface PeriodBounds {
    from: Date | null;
    to: Date | null;
}
export interface BusinessDateRange {
    from: string | null;
    toExclusive: string | null;
}
export declare function isPeriod(value: string): value is Period;
export declare function parsePeriod(value: string): Period;
export declare function zonedDateTimeToUtc(parts: Pick<DateParts, "year" | "month" | "day"> & Partial<Pick<DateParts, "hour" | "minute" | "second">>, timeZone: string): Date;
export declare function startOfBusinessDay(date: Date, timeZone?: string): Date;
export declare function addUtcDays(date: Date, days: number): Date;
export declare function toBusinessDate(date: Date, timeZone?: string): string;
/** Moscow keeps UTC+3 all year: no clock change since 2014-10-26, and Hub holds no data older than that. */
export declare const MOSCOW_UTC_OFFSET_MS: number;
/**
 * The agency's day of an instant (epoch ms): the Moscow `YYYY-MM-DD`, without a formatter. The one home of this
 * arithmetic: look's `moscowDayOf`, the shifts' `moscowDayOf` (chatter-shifts.ts) and the rules call it. An invalid
 * instant throws `RangeError`, as the Intl form does.
 */
export declare function moscowDayOfMs(at: number): string;
/** The instant a Moscow day `YYYY-MM-DD` starts at, epoch ms, without a formatter. */
export declare function moscowDayStartMs(day: string): number;
/**
 * The Moscow day a shift is reported on and paid by — the ledger's `ReportDate` (internal/payroll/source.go), the one
 * day every system puts a shift's report on: the day it starts, except that a shift starting within two hours before
 * midnight that mostly lies in the next day belongs to the next day (a night entered at 23:54 is the morning's).
 */
export declare function shiftReportDay(startedAt: string | number | Date, endedAt: string | number | Date): string;
export declare function isValidBusinessDateString(value: string): boolean;
export declare function parseBusinessDate(value: string): Pick<DateParts, "day" | "month" | "year">;
/** The agency's day: Moscow midnight to midnight, the same day the shifts and the
 *  payout sheet use. Every money-by-day number in Hub (the revenue and spender
 *  rollups, their periods, the Telegram report) is cut on it. Platforms' own
 *  per-day statistics (Fansly's creator stats) stay in the platform's UTC days. */
export declare const BUSINESS_TIME_ZONE = "Europe/Moscow";
export declare function resolveBusinessTimeZone(_platform: Platform): string;
export declare function businessDateToUtcStart(value: string, timeZone?: string): Date;
export declare function resolvePeriodBounds(period: Period, now?: Date, custom?: {
    from: string;
    to: string;
}, timeZone?: string): PeriodBounds;
export declare function resolveRevenuePeriodBoundsForPlatform(platform: Platform, period: Period, now?: Date, custom?: {
    from: string;
    to: string;
}): PeriodBounds;
export declare function resolveComparisonPeriodBounds(period: Period, now?: Date, custom?: {
    from: string;
    to: string;
}, timeZone?: string): PeriodBounds | null;
export declare function resolveRevenueComparisonPeriodBoundsForPlatform(platform: Platform, period: Period, now?: Date, custom?: {
    from: string;
    to: string;
}): PeriodBounds | null;
export declare function resolveBusinessDateRange(period: Period, now?: Date, custom?: {
    from: string;
    to: string;
}, timeZone?: string): BusinessDateRange;
export declare function resolveBusinessDateRangeForPlatform(platform: Platform, period: Period, now?: Date, custom?: {
    from: string;
    to: string;
}): BusinessDateRange;
export declare function resolveRevenueBusinessDateRangeForPlatform(platform: Platform, period: Period, now?: Date, custom?: {
    from: string;
    to: string;
}): BusinessDateRange;
export declare function resolveSpenderComparisonPeriodBoundsForPlatform(platform: Platform, period: SpenderPeriod, now?: Date, custom?: {
    from: string;
    to: string;
}): PeriodBounds | null;
export declare function resolveSpenderBusinessDateRangeForPlatform(platform: Platform, period: SpenderPeriod, now?: Date, custom?: {
    from: string;
    to: string;
}): {
    timeZone: string;
    fromBusinessDate: string | null;
    toBusinessDateInclusive: string | null;
    bounds: PeriodBounds;
};
/** The Monday of the week a business date belongs to. */
export declare function mondayOf(value: string): string;
export declare function diffBusinessDays(fromBusinessDate: string, toBusinessDateInclusive: string): number;
export declare function resolveAutoSpenderSeriesGranularity(fromBusinessDate: string, toBusinessDateInclusive: string): Exclude<SpenderSeriesGranularity, "auto">;
export declare function nextBusinessDate(value: string): string;
export declare function previousBusinessDate(value: string): string;
export {};
