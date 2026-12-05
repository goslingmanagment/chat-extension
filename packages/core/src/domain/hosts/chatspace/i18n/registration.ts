// The words of «Регистрация» on OnlyFans (2026-12-05, hub #1562; the owner: as on Fansly, a button in ChatSpace's chat
// header revealed by a click, and the row of the fan panel at once), a host-local catalog that comes with its chunk, as
// the chat length's does (./chat-length.ts).
//
// OnlyFans' registration is a calendar day by UTC (domain/registration): printed in UTC only, so a tab west of Greenwich
// never shows the day before. The owner's hybrid of v1:
// - the day OnlyFans told (`exact`): «14.03.2023 · 3 года»;
// - an estimate from the account's number within a week (`day`): «≈ 14.03.2023 · 3 года», the hint naming this fan's
//   own corridor («с 13.03.2023 по 15.03.2023»), «≈» even when the corridor is one day (the order of account numbers is
//   a finding, not a promise);
// - a wider estimate (`month`): «≈ март 2017 · 9 лет», the corridor in the hint;
// - an early account below every known one (`before`): «до 02.09.2016 · 10 лет».
// No mark of «новый акк» of its own (the owner). No long dash in anything a chatter reads.
import { ruPlural } from '@hub/look';

import type { AccountRegistration, RegistrationCopy, RegistrationFormat, RegistrationValue } from '@cg/contracts/registration';
import type { FanPanelVM } from '@cg/contracts/vm';

import { registrationAgeDay, registrationShape, utcAge, utcDayMs, utcDayOf } from '../../../registration';

type Lang = 'ru' | 'en';

export const CHATSPACE_REGISTRATION_TEXTS: Readonly<Record<Lang, RegistrationCopy>> = {
  ru: {
    label: 'Регистрация',
    hint: 'Показать дату регистрации на OnlyFans',
    loading: 'Регистрация…',
    failed: 'Не загрузилось',
    failedHint: 'Дату не удалось узнать. Нажмите, чтобы попробовать ещё раз',
    unknown: 'Дата неизвестна',
  },
  en: {
    label: 'Registered',
    hint: 'Show OnlyFans registration date',
    loading: 'Loading…',
    failed: 'Not loaded',
    failedHint: 'Could not get the date. Click to try again',
    unknown: 'Date unavailable',
  },
};

/** After «≈» and «до»: a no-break space, so the sign never stands alone at a line's end. */
const NBSP = ' ';

const RU_MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'] as const;

/** «14.03.2023»; en «03/14/2023»: the day by UTC. */
export function registrationDay(day: string, lang: Lang): string {
  const ms = utcDayMs(day);
  return ms === null ? day : new Date(ms).toLocaleDateString(lang, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
}

/** «март 2017»; en «March 2017»: the day's month by UTC. */
function registrationMonth(day: string, lang: Lang): string {
  const ms = utcDayMs(day);
  if (ms === null) return day;
  const date = new Date(ms);
  if (lang === 'en') return date.toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `${RU_MONTHS[date.getUTCMonth()] ?? ''} ${String(date.getUTCFullYear())}`;
}

/** How old an account made that day is, the largest whole unit: «сегодня», «12 дней», «5 месяцев», «3 года»; en «3 years». */
export function registrationAgeText(day: string, now: number, lang: Lang): string {
  const span = utcAge(day, now);
  if (span === null) return '';
  const { days, months } = span;
  const n = String;
  if (days === 0) return lang === 'ru' ? 'сегодня' : 'today';
  if (months < 1) return lang === 'ru' ? `${n(days)} ${ruPlural(days, 'день', 'дня', 'дней')}` : `${n(days)} ${days === 1 ? 'day' : 'days'}`;
  if (months < 12) return lang === 'ru' ? `${n(months)} ${ruPlural(months, 'месяц', 'месяца', 'месяцев')}` : `${n(months)} ${months === 1 ? 'month' : 'months'}`;
  const years = Math.floor(months / 12);
  return lang === 'ru' ? `${n(years)} ${ruPlural(years, 'год', 'года', 'лет')}` : `${n(years)} ${years === 1 ? 'year' : 'years'}`;
}

/** The registration as the header and the row print it: «14.03.2023», «≈ 14.03.2023», «≈ март 2017», «до 02.09.2016», «не позже 05.12.2026». */
export function registrationDateText(registration: AccountRegistration, lang: Lang): string {
  if (registration.kind === 'exact') return registrationDay(registration.on, lang);
  if (registration.notEarlier === null) return `${lang === 'ru' ? 'до' : 'before'}${NBSP}${registrationDay(registration.notLater, lang)}`;
  if (registration.kind === 'upper_bound') return `${lang === 'ru' ? 'не позже' : 'no later than'}${NBSP}${registrationDay(registration.notLater, lang)}`;
  return registrationShape(registration) === 'day'
    ? `≈${NBSP}${registrationDay(registration.on, lang)}`
    : `≈${NBSP}${registrationMonth(registration.on, lang)}`;
}

/** The hint: exact or estimated, and this fan's own corridor of an estimate or bound. */
export function registrationTitle(registration: AccountRegistration, lang: Lang): string {
  if (registration.kind === 'exact') {
    const day = registrationDay(registration.on, lang);
    return lang === 'ru' ? `Дата регистрации на OnlyFans: ${day}` : `OnlyFans registration date: ${day}`;
  }
  const notLater = registrationDay(registration.notLater, lang);
  if (registration.notEarlier === null) return lang === 'ru' ? `Ранний аккаунт OnlyFans, не позже ${notLater}` : `Early OnlyFans account, no later than ${notLater}`;
  const notEarlier = registrationDay(registration.notEarlier, lang);
  if (registration.kind === 'upper_bound') {
    const lead = lang === 'ru' ? 'По номеру аккаунта' : 'By account number';
    if (registration.notEarlier === registration.notLater) return `${lead}: ${notLater}`;
    return lang === 'ru' ? `${lead}: не раньше ${notEarlier}, не позже ${notLater}` : `${lead}: no earlier than ${notEarlier}, no later than ${notLater}`;
  }
  const lead = lang === 'ru' ? 'Примерно, по номеру аккаунта' : 'Approximate, by account number';
  if (registration.notEarlier === registration.notLater) return `${lead}: ${notLater}`;
  return lang === 'ru' ? `${lead}: с ${notEarlier} по ${notLater}` : `${lead}: ${notEarlier} to ${notLater}`;
}

/** A value of the shared header as OnlyFans prints it: its day (a moment, never sent on OnlyFans, by its UTC day). */
const dayOf = (value: RegistrationValue): AccountRegistration => (value.kind === 'day' ? value.registration : { kind: 'exact', on: utcDayOf(value.at) });

export const CHATSPACE_REGISTRATION_FORMAT: RegistrationFormat = {
  date: (value, lang) => registrationDateText(dayOf(value), lang),
  age: (value, now, lang) => {
    const day = registrationAgeDay(dayOf(value));
    return day === null ? null : registrationAgeText(day, now, lang);
  },
  title: (value, lang) => registrationTitle(dayOf(value), lang),
};

/** The fan panel's row «Регистрация»: «14.03.2023 · 3 года» (or «не позже 05.12.2026» without a fake age) with its hint. */
export function registrationRow(registration: AccountRegistration, lang: Lang, now: number): NonNullable<FanPanelVM['registration']> {
  const date = registrationDateText(registration, lang);
  const ageDay = registrationAgeDay(registration);
  const age = ageDay === null ? '' : registrationAgeText(ageDay, now, lang);
  return {
    label: CHATSPACE_REGISTRATION_TEXTS[lang].label,
    text: age === '' ? date : `${date} · ${age}`,
    title: registrationTitle(registration, lang),
    at: registration.kind === 'upper_bound' ? registration.notLater : registration.on,
    kind: registration.kind,
  };
}
