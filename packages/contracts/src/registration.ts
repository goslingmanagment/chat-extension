// «Регистрация»: when the fan made their account on the site, on every site that has it (one header item and one fan
// panel row for both sites; each site's own read and words).
//
// - Fansly (1.15.0, R20 P11a): the account's moment, from its id (a snowflake), revealed by a click in the chat header.
// - OnlyFans (2026-12-05, hub #1562, `onlyfans-registration-v1`): the owner: «Регистрация» as on Fansly, a button in
//   ChatSpace's chat header revealed by a click, and the row in the fan panel at once. OnlyFans keeps a registration as
//   a calendar day by UTC, never a moment: the day OnlyFans itself told the hub (`exact`), or the hub's estimate from the
//   account's number (`estimate`) with the corridor the account surely lies in. A day is printed by UTC, so a tab west
//   of Greenwich never shows the day before.
//
// Contracts import only zod: no logic here beyond the shapes.

import * as z from 'zod/mini';

import { BusinessDateSchema } from './hub/wire';

/** A calendar day by UTC, `YYYY-MM-DD` (a real date). */
export const UtcDaySchema = BusinessDateSchema;
export type UtcDay = z.infer<typeof UtcDaySchema>;

/**
 * The fan's OnlyFans registration as a tab takes it: `exact` — the day OnlyFans told; `estimate` — the likeliest day
 * `on`, the account surely made not earlier than `notEarlier` (null: no known account below it, an early account) and
 * not later than `notLater`; `upper_bound` — only bounds (no single likely day: below the oldest known account or above
 * a stale frontier).
 */
export const AccountRegistrationSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('exact'), on: UtcDaySchema }),
  z.strictObject({ kind: z.literal('estimate'), on: UtcDaySchema, notEarlier: z.nullable(UtcDaySchema), notLater: UtcDaySchema }),
  z.strictObject({ kind: z.literal('upper_bound'), notEarlier: z.nullable(UtcDaySchema), notLater: UtcDaySchema }),
]);
export type AccountRegistration = z.infer<typeof AccountRegistrationSchema>;

/** What a registration says, as the header and the fan panel print it: Fansly's moment, or OnlyFans' day. */
export type RegistrationValue = { readonly kind: 'instant'; readonly at: number } | { readonly kind: 'day'; readonly registration: AccountRegistration };

/**
 * The header's «Регистрация»: `idle` — the button; `loading` — clicked, its read runs; `shown` — the date; `unknown` —
 * the site cannot tell it («Дата неизвестна»); `failed` — the read failed, a click tries again.
 */
export interface RegistrationView {
  readonly state: 'idle' | 'loading' | 'shown' | 'unknown' | 'failed';
  /** Only with `shown`. */
  readonly value: RegistrationValue | null;
  /** Only with `failed`: why, by its code (the tab's error catalog names it). */
  readonly error: { readonly code: string } | null;
}

export interface RegistrationClient {
  view(): RegistrationView;
  subscribe(listener: (view: RegistrationView) => void): () => void;
  /** A click: the date at once when it is read, else when its read answers; a failed read is asked again. */
  reveal(): Promise<void>;
}

/** How a site prints a registration: its own words and formats (core domain). */
export interface RegistrationFormat {
  /** The date as the header shows it: «14.03.2023», «≈ 14.03.2023», «≈ март 2017», «до 02.09.2016», «не позже 05.12.2026». */
  date(value: RegistrationValue, locale: 'ru' | 'en'): string;
  /** How old the account is: Fansly «3 года назад», OnlyFans «3 года»; null when no single age can be shown honestly. */
  age(value: RegistrationValue, now: number, locale: 'ru' | 'en'): string | null;
  /** The date's hint: Fansly the full moment; OnlyFans whether it is exact, and the corridor of an estimate or bound. */
  title(value: RegistrationValue, locale: 'ru' | 'en'): string;
}

/** The header's words of «Регистрация» by the tab's language. */
export interface RegistrationCopy {
  /** The button: «Регистрация». */
  readonly label: string;
  /** Its hint: «Показать дату регистрации на OnlyFans». */
  readonly hint: string;
  /** While its read runs after a click. */
  readonly loading: string;
  /** The button after a failed read (a click tries again). */
  readonly failed: string;
  /** Its hint after a failed read; absent — `hint`. */
  readonly failedHint?: string;
  /** The site cannot tell the date: «Дата неизвестна». */
  readonly unknown: string;
}
