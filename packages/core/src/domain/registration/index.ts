// «Регистрация» of a calendar day (contracts registration.ts; 2026-12-05, hub #1562, OnlyFans): the day as a tab may
// take it from the hub's answer, and the arithmetic of days by UTC both sites' words share.
//
// OnlyFans keeps an account's registration as a day, not a moment. A day is read as its UTC midnight
// (`Date.UTC(y, m - 1, d)`) and printed in UTC only: a tab west of Greenwich printing that midnight in its own zone would
// show the day before. How old the account is counts whole calendar units from that day to today's UTC day, never
// below zero (a day «from the future» by a clock a little off is «сегодня»).
import { AccountRegistrationSchema, type AccountRegistration, type UtcDay } from '@cg/contracts/registration';
import type { HubAccountRegistration } from '@cg/contracts/hub';

const DAY_MS = 86_400_000;
const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The day's UTC midnight, epoch ms; null — not a real `YYYY-MM-DD` day. */
export function utcDayMs(day: string): number | null {
  const match = DAY_PATTERN.exec(day);
  if (match === null) return null;
  const [year, month, date] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const ms = Date.UTC(year, month - 1, date);
  const back = new Date(ms);
  return back.getUTCFullYear() === year && back.getUTCMonth() === month - 1 && back.getUTCDate() === date ? ms : null;
}

/** The UTC day of a moment: `YYYY-MM-DD`. */
export function utcDayOf(ms: number): UtcDay {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (both days by UTC); negative when `to` is earlier. */
export function utcDaysBetween(from: string, to: string): number | null {
  const a = utcDayMs(from);
  const b = utcDayMs(to);
  return a === null || b === null ? null : Math.round((b - a) / DAY_MS);
}

/**
 * How old an account made on `day` is today: whole days and whole calendar months from that day to today's day, both
 * by UTC, never below zero.
 */
export function utcAge(day: string, now: number): { readonly days: number; readonly months: number } | null {
  const then = utcDayMs(day);
  if (then === null) return null;
  const today = new Date(now);
  const todayMs = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (todayMs <= then) return { days: 0, months: 0 };
  const start = new Date(then);
  const days = Math.round((todayMs - then) / DAY_MS);
  const months =
    (today.getUTCFullYear() - start.getUTCFullYear()) * 12 + today.getUTCMonth() - start.getUTCMonth() - (today.getUTCDate() < start.getUTCDate() ? 1 : 0);
  return { days, months: Math.max(0, months) };
}

/**
 * The widest corridor of an estimate the header still prints as one day («≈ 14.03.2023»), in days from `notEarlier` to
 * `notLater`. Wider: the month and year of the likeliest day («≈ март 2017»).
 */
export const REGISTRATION_DAY_CORRIDOR_MAX = 7;

/**
 * How a registration is printed: `exact` — the day OnlyFans told; `day` — an estimate narrow enough for one day (the
 * corridor at most a week; even a corridor of one day keeps «≈»: the order of account numbers is a finding, not a
 * promise); `month` — a wider estimate, its month and year; `before` — an early account below every known one: «до»;
 * `upper_bound` — no single likely day (above a stale frontier or without pace), printed as «не позже» with no fake age.
 */
export type RegistrationShape = 'exact' | 'day' | 'month' | 'before' | 'upper_bound';

export function registrationShape(registration: AccountRegistration): RegistrationShape {
  if (registration.kind === 'exact') return 'exact';
  if (registration.notEarlier === null) return 'before';
  if (registration.kind === 'upper_bound') return 'upper_bound';
  const width = utcDaysBetween(registration.notEarlier, registration.notLater);
  return width !== null && width <= REGISTRATION_DAY_CORRIDOR_MAX ? 'day' : 'month';
}

/**
 * The day the age counts from: the likeliest day for `exact` and `estimate`, or `notLater` for an early account
 * (`notEarlier === null`, giving an honest lower bound on age). null for `upper_bound` with a known lower bound
 * (a stale frontier), so the UI never prints a misleading «сегодня» for an account up to a month+ old.
 */
export function registrationAgeDay(registration: AccountRegistration): UtcDay | null {
  if (registration.kind === 'exact') return registration.on;
  if (registration.notEarlier === null) return registration.notLater;
  if (registration.kind === 'upper_bound') return null;
  return registration.on;
}

/**
 * The hub's registration as a tab may take it: real days, an estimate whose corridor holds its likeliest day, or an
 * upper bound whose lower bound does not exceed its upper bound. null — the hub cannot tell, or its answer does not
 * read (no date rather than a wrong one); undefined — the hub did not say (a hub before `onlyfans-registration-v1`, or
 * one whose page has `registration` off).
 */
export function boundRegistration(registration: HubAccountRegistration | null | undefined): AccountRegistration | null | undefined {
  if (registration === undefined || registration === null) return registration;
  const parsed = AccountRegistrationSchema.safeParse(
    registration.kind === 'exact'
      ? { kind: 'exact', on: registration.on }
      : registration.kind === 'upper_bound'
        ? { kind: 'upper_bound', notEarlier: registration.notEarlier, notLater: registration.notLater }
        : { kind: 'estimate', on: registration.on, notEarlier: registration.notEarlier, notLater: registration.notLater },
  );
  if (!parsed.success) return null;
  const value = parsed.data;
  if (value.kind === 'exact') return value;
  if (value.kind === 'upper_bound') {
    if (value.notEarlier === null) return value;
    const span = utcDaysBetween(value.notEarlier, value.notLater);
    return span === null || span < 0 ? null : value;
  }
  const below = value.notEarlier === null ? 0 : utcDaysBetween(value.notEarlier, value.on);
  const above = utcDaysBetween(value.on, value.notLater);
  return below === null || above === null || below < 0 || above < 0 ? null : value;
}

/** The same registration: a read that says nothing new draws nothing. */
export const sameRegistration = (a: AccountRegistration | null | undefined, b: AccountRegistration | null | undefined): boolean => {
  if (a === b) return true;
  if (a === null || a === undefined || b === null || b === undefined || a.kind !== b.kind) return false;
  if (a.kind === 'exact') return b.kind === 'exact' && a.on === b.on;
  if (a.kind === 'upper_bound') return b.kind === 'upper_bound' && a.notEarlier === b.notEarlier && a.notLater === b.notLater;
  return b.kind === 'estimate' && a.on === b.on && a.notEarlier === b.notEarlier && a.notLater === b.notLater;
};
