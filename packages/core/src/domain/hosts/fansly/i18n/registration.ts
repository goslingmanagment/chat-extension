import type { RegistrationCopy, RegistrationFormat, RegistrationValue } from '@cg/contracts/registration';

import { utcDayMs } from '../../../registration';

export const REGISTRATION_TEXTS = {
  ru: { label: 'Регистрация', hint: 'Показать дату регистрации фана', failed: 'Дата недоступна', loading: 'Регистрация…', unknown: 'Дата неизвестна' },
  en: { label: 'Registered', hint: 'Show when this fan registered', failed: 'Date unavailable', loading: 'Loading…', unknown: 'Date unavailable' },
} as const satisfies Readonly<Record<'ru' | 'en', RegistrationCopy>>;

/** Whole calendar units, as the old header showed them; no 30-day months. */
export function registrationAge(ms: number, now: number, locale: string): string {
  const then = new Date(ms), today = new Date(now);
  const days = Math.max(0, Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime()) / 86_400_000));
  const months = (today.getFullYear() - then.getFullYear()) * 12 + today.getMonth() - then.getMonth() - (today.getDate() < then.getDate() ? 1 : 0);
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: days <= 1 ? 'auto' : 'always' });
  return months < 1 ? relative.format(-days, 'day') : months < 12 ? relative.format(-months, 'month') : relative.format(-Math.floor(months / 12), 'year');
}

/** Fansly's registration is the account's moment (its id): a day value never comes here, and would read as its UTC midnight. */
const momentOf = (value: RegistrationValue): number =>
  value.kind === 'instant' ? value.at : (utcDayMs(value.registration.kind === 'upper_bound' ? value.registration.notLater : value.registration.on) ?? 0);

/** The header's full date and calendar age of the account's moment, in the tab's own zone (an exact instant). */
export const REGISTRATION_FORMAT: RegistrationFormat = {
  date: (value, locale) => new Date(momentOf(value)).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }),
  title: (value, locale) => new Date(momentOf(value)).toLocaleString(locale),
  age: (value, now, locale) => registrationAge(momentOf(value), now, locale),
};
