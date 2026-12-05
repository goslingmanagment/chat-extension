// «Регистрация» on OnlyFans (2026-12-05, hub #1562): the fan's registration is a calendar day by UTC, printed in UTC
// only, so a tab west of Greenwich never shows the day before (the Fansly formatter printed a moment in the tab's own
// zone: that bug must not come back for a day). The owner's hybrid: an exact day plainly, an estimate with «≈» and this
// fan's corridor in the hint, a wide one by its month, an early account «до». One read of the open chat feeds the
// length badge, the header's button and the fan panel; a chat switched forgets the click and never takes another chat's
// answer.

import type { ChatLength } from '@cg/contracts/chat-length';
import type { AccountRegistration } from '@cg/contracts/registration';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createOpenChatRead, type OpenChatAnswer, type OpenChatTarget } from '../src/application/chat-length';
import { createRegistration } from '../src/application/hosts/fansly/registration';
import {
  CHATSPACE_REGISTRATION_FORMAT,
  CHATSPACE_REGISTRATION_TEXTS,
  registrationAgeText,
  registrationDateText,
  registrationRow,
  registrationTitle,
} from '../src/domain/hosts/chatspace/i18n/registration';
import { REGISTRATION_FORMAT, REGISTRATION_TEXTS } from '../src/domain/hosts/fansly/i18n/registration';
import { boundRegistration, registrationShape, sameRegistration, utcAge, utcDayMs } from '../src/domain/registration';

const NBSP = ' ';
/** 5 December 2026, noon by UTC. */
const NOW = Date.UTC(2026, 11, 5, 12, 0, 0);

const EXACT: AccountRegistration = { kind: 'exact', on: '2023-03-14' };
const SAME_DAY: AccountRegistration = { kind: 'estimate', on: '2023-03-14', notEarlier: '2023-03-14', notLater: '2023-03-14' };
const NARROW: AccountRegistration = { kind: 'estimate', on: '2023-03-14', notEarlier: '2023-03-13', notLater: '2023-03-15' };
const WEEK: AccountRegistration = { kind: 'estimate', on: '2023-03-14', notEarlier: '2023-03-10', notLater: '2023-03-17' };
const WIDE: AccountRegistration = { kind: 'estimate', on: '2017-03-14', notEarlier: '2017-03-02', notLater: '2017-03-25' };
const EARLY: AccountRegistration = { kind: 'upper_bound', notEarlier: null, notLater: '2016-09-02' };
const STALE_BOUND: AccountRegistration = { kind: 'upper_bound', notEarlier: '2026-10-15', notLater: '2026-12-05' };
const PINNED_BOUND: AccountRegistration = { kind: 'upper_bound', notEarlier: '2026-12-05', notLater: '2026-12-05' };

describe('[2026-12-05] an OnlyFans registration day by UTC, wherever the tab sits', () => {
  let zone: string | undefined;
  beforeEach(() => {
    zone = process.env['TZ'];
  });
  afterEach(() => {
    if (zone === undefined) delete process.env['TZ'];
    else process.env['TZ'] = zone;
  });

  it('reads a day as its UTC midnight and refuses one that is no real day', () => {
    expect(utcDayMs('2023-03-14')).toBe(Date.UTC(2023, 2, 14));
    expect(utcDayMs('2023-02-30')).toBeNull();
    expect(utcDayMs('14.03.2023')).toBeNull();
  });

  it('never prints the day before west of Greenwich, nor the day after east of it', () => {
    for (const tz of ['America/Los_Angeles', 'Pacific/Honolulu', 'America/Sao_Paulo', 'Asia/Tokyo', 'Pacific/Kiritimati', 'Europe/Moscow']) {
      process.env['TZ'] = tz;
      expect(registrationDateText(EXACT, 'ru'), tz).toBe('14.03.2023');
      expect(registrationDateText(EXACT, 'en'), tz).toBe('03/14/2023');
      expect(registrationTitle(NARROW, 'ru'), tz).toBe('Примерно, по номеру аккаунта: с 13.03.2023 по 15.03.2023');
      expect(registrationDateText(WIDE, 'ru'), tz).toBe(`≈${NBSP}март 2017`);
    }
    // What a tab in Los Angeles printed of the same midnight in its own zone: the day before. The bug held off above.
    process.env['TZ'] = 'America/Los_Angeles';
    expect(new Date(Date.UTC(2023, 2, 14)).toLocaleDateString('ru', { day: '2-digit', month: '2-digit', year: 'numeric' })).toBe('13.03.2023');
  });

  it('counts the age in whole UTC calendar units, never below zero, west of Greenwich at its evening too', () => {
    process.env['TZ'] = 'America/Los_Angeles';
    // 14 March 2026, 03:00 UTC: still 13 March in Los Angeles. By UTC the account is three years old that day.
    const birthday = Date.UTC(2026, 2, 14, 3, 0);
    expect(utcAge('2023-03-14', birthday)).toEqual({ days: 1096, months: 36 });
    expect(registrationAgeText('2023-03-14', birthday, 'ru')).toBe('3 года');
    expect(registrationAgeText('2023-03-14', birthday - 4 * 3_600_000, 'ru')).toBe('2 года');
    expect(registrationAgeText('2026-12-05', NOW, 'ru')).toBe('сегодня');
    expect(registrationAgeText('2026-12-09', NOW, 'ru')).toBe('сегодня');
    expect(utcAge('2026-12-09', NOW)).toEqual({ days: 0, months: 0 });
    expect(registrationAgeText('2026-12-02', NOW, 'ru')).toBe('3 дня');
    expect(registrationAgeText('2026-07-01', NOW, 'ru')).toBe('5 месяцев');
    expect(registrationAgeText('2016-09-02', NOW, 'ru')).toBe('10 лет');
    expect(registrationAgeText('2025-12-05', NOW, 'en')).toBe('1 year');
  });
});

describe('[2026-12-05] what the header and the fan panel print of each registration', () => {
  const shown = (registration: AccountRegistration, lang: 'ru' | 'en' = 'ru') => {
    const value = { kind: 'day', registration } as const;
    return {
      date: CHATSPACE_REGISTRATION_FORMAT.date(value, lang),
      age: CHATSPACE_REGISTRATION_FORMAT.age(value, NOW, lang),
      title: CHATSPACE_REGISTRATION_FORMAT.title(value, lang),
      shape: registrationShape(registration),
    };
  };

  it('prints the day OnlyFans told plainly', () => {
    expect(shown(EXACT)).toEqual({ date: '14.03.2023', age: '3 года', title: 'Дата регистрации на OnlyFans: 14.03.2023', shape: 'exact' });
    expect(shown(EXACT, 'en')).toEqual({ date: '03/14/2023', age: '3 years', title: 'OnlyFans registration date: 03/14/2023', shape: 'exact' });
  });

  it('keeps «≈» on an estimate of one day: the order of account numbers is a finding', () => {
    expect(shown(SAME_DAY)).toEqual({ date: `≈${NBSP}14.03.2023`, age: '3 года', title: 'Примерно, по номеру аккаунта: 14.03.2023', shape: 'day' });
  });

  it('prints an estimate within a week by its day, the hint naming this fan’s own corridor', () => {
    expect(shown(NARROW)).toEqual({ date: `≈${NBSP}14.03.2023`, age: '3 года', title: 'Примерно, по номеру аккаунта: с 13.03.2023 по 15.03.2023', shape: 'day' });
    expect(shown(WEEK).shape).toBe('day');
    expect(shown(NARROW, 'en').title).toBe('Approximate, by account number: 03/13/2023 to 03/15/2023');
  });

  it('prints a wider estimate by its month and year', () => {
    expect(shown({ ...WEEK, notLater: '2023-03-18' }).shape).toBe('month');
    expect(shown(WIDE)).toEqual({ date: `≈${NBSP}март 2017`, age: '9 лет', title: 'Примерно, по номеру аккаунта: с 02.03.2017 по 25.03.2017', shape: 'month' });
    expect(shown(WIDE, 'en').date).toBe(`≈${NBSP}March 2017`);
  });

  it('prints an early account below every known one as «до» its latest day', () => {
    expect(shown(EARLY)).toEqual({ date: `до${NBSP}02.09.2016`, age: '10 лет', title: 'Ранний аккаунт OnlyFans, не позже 02.09.2016', shape: 'before' });
    expect(shown(EARLY, 'en')).toMatchObject({ date: `before${NBSP}09/02/2016`, title: 'Early OnlyFans account, no later than 09/02/2016' });
    expect(registrationRow(EARLY, 'ru', NOW)).toEqual({
      label: 'Регистрация',
      text: `до${NBSP}02.09.2016 · 10 лет`,
      title: 'Ранний аккаунт OnlyFans, не позже 02.09.2016',
      at: '2016-09-02',
      kind: 'upper_bound',
    });
  });

  it('prints a stale-frontier upper_bound as «не позже» with no fake «сегодня» age', () => {
    expect(shown(STALE_BOUND)).toEqual({
      date: `не позже${NBSP}05.12.2026`,
      age: null,
      title: 'По номеру аккаунта: не раньше 15.10.2026, не позже 05.12.2026',
      shape: 'upper_bound',
    });
    expect(shown(STALE_BOUND, 'en')).toEqual({
      date: `no later than${NBSP}12/05/2026`,
      age: null,
      title: 'By account number: no earlier than 10/15/2026, no later than 12/05/2026',
      shape: 'upper_bound',
    });
    expect(shown(PINNED_BOUND).title).toBe('По номеру аккаунта: 05.12.2026');
    expect(registrationRow(STALE_BOUND, 'ru', NOW)).toEqual({
      label: 'Регистрация',
      text: `не позже${NBSP}05.12.2026`,
      title: 'По номеру аккаунта: не раньше 15.10.2026, не позже 05.12.2026',
      at: '2026-12-05',
      kind: 'upper_bound',
    });
  });

  it('gives the fan panel its row at once, «дата · возраст», with the hint', () => {
    expect(registrationRow(NARROW, 'ru', NOW)).toEqual({
      label: 'Регистрация',
      text: `≈${NBSP}14.03.2023 · 3 года`,
      title: 'Примерно, по номеру аккаунта: с 13.03.2023 по 15.03.2023',
      at: '2023-03-14',
      kind: 'estimate',
    });
    expect(registrationRow(EXACT, 'en', NOW)).toMatchObject({ label: 'Registered', text: '03/14/2023 · 3 years', kind: 'exact' });
  });

  it('has no long dash in anything a chatter reads', () => {
    const texts = [
      ...Object.values(CHATSPACE_REGISTRATION_TEXTS).flatMap((copy) => Object.values(copy)),
      ...[EXACT, SAME_DAY, NARROW, WIDE, EARLY, STALE_BOUND, PINNED_BOUND].flatMap((registration) =>
        (['ru', 'en'] as const).flatMap((lang) => Object.values(shown(registration, lang)).filter((v): v is string => typeof v === 'string').concat(Object.values(registrationRow(registration, lang, NOW)).map(String))),
      ),
    ];
    for (const text of texts) expect(text).not.toContain('—');
    expect(CHATSPACE_REGISTRATION_TEXTS.ru).toMatchObject({ label: 'Регистрация', hint: 'Показать дату регистрации на OnlyFans', unknown: 'Дата неизвестна' });
    expect(CHATSPACE_REGISTRATION_TEXTS.en).toMatchObject({ label: 'Registered', hint: 'Show OnlyFans registration date', unknown: 'Date unavailable' });
  });
});

describe('[2026-12-05] the hub’s registration as a tab takes it', () => {
  it('takes real days, valid estimates, and valid upper_bound variants', () => {
    expect(boundRegistration({ kind: 'exact', on: '2023-03-14' })).toEqual(EXACT);
    expect(boundRegistration(NARROW)).toEqual(NARROW);
    expect(boundRegistration(EARLY)).toEqual(EARLY);
    expect(boundRegistration(STALE_BOUND)).toEqual(STALE_BOUND);
    expect(sameRegistration(STALE_BOUND, { ...STALE_BOUND })).toBe(true);
    expect(sameRegistration(STALE_BOUND, EARLY)).toBe(false);
    // Open like every hub answer: what the tab does not know is dropped.
    expect(boundRegistration({ kind: 'exact', on: '2023-03-14', source: 'joinDate' } as never)).toEqual(EXACT);
  });

  it('shows no date rather than a wrong one', () => {
    expect(boundRegistration({ kind: 'exact', on: '2023-02-30' })).toBeNull();
    expect(boundRegistration({ kind: 'estimate', on: '2023-03-20', notEarlier: '2023-03-13', notLater: '2023-03-15' })).toBeNull();
    expect(boundRegistration({ kind: 'estimate', on: '2023-03-14', notEarlier: '2023-03-15', notLater: '2023-03-16' })).toBeNull();
    expect(boundRegistration({ kind: 'upper_bound', notEarlier: '2026-12-10', notLater: '2026-12-05' })).toBeNull();
    expect(boundRegistration({ kind: 'upper_bound', notEarlier: null, notLater: '2026-02-30' })).toBeNull();
    expect(boundRegistration(null)).toBeNull();
    expect(boundRegistration(undefined)).toBeUndefined();
  });
});

// ── one read of the open chat ────────────────────────────────────────────────

const LENGTH: ChatLength = { messages: 428, firstMessageAt: '2026-08-30T10:00:00.000Z', authors: null, approximate: true };

function world(options: { chatLength?: boolean; registration?: boolean } = {}) {
  let fan: string | null = '74001001';
  let account = '910101';
  let session: string | null = 's1';
  const calls: OpenChatTarget[] = [];
  const pending: { target: OpenChatTarget; resolve: (answer: OpenChatAnswer) => void; reject: (error: unknown) => void }[] = [];
  const open = createOpenChatRead({
    session: () => session,
    target: () => (fan === null ? null : { pageId: 3, accountId: account, fanId: fan, chatLength: options.chatLength ?? true, registration: options.registration ?? true }),
    read(target) {
      calls.push(target);
      return new Promise((resolve, reject) => pending.push({ target, resolve, reject }));
    },
  });
  const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
  return {
    open,
    calls,
    async answer(index: number, answer: OpenChatAnswer): Promise<void> {
      pending[index]?.resolve(answer);
      await flush();
    },
    async reject(index: number, error: unknown): Promise<void> {
      pending[index]?.reject(error);
      await flush();
    },
    go(next: string | null) {
      fan = next;
      open.sync();
    },
    account(next: string) {
      account = next;
      open.sync();
    },
    signIn(next: string | null) {
      session = next;
      open.sync();
    },
    flush,
  };
}

describe('[2026-12-05] one read of the open chat for the length, «Регистрация» and the fan panel', () => {
  it('asks the hub once and feeds all three from that answer', async () => {
    const w = world();
    w.open.sync();
    let panelChanges = 0;
    w.open.onRegistration(() => (panelChanges += 1));
    expect(w.calls).toHaveLength(1);
    expect(w.open.registrationOn()).toBe(true);
    expect(w.open.registration.view().state).toBe('idle');
    expect(w.open.registrationOf('74001001')).toBeNull();
    await w.answer(0, { ok: true, chat: LENGTH, registration: EXACT });
    expect(w.open.chatLength.view()?.messages).toBe(428);
    // The fan panel at once, no click; the header still a button.
    expect(w.open.registrationOf('74001001')).toEqual(EXACT);
    expect(w.open.registrationOf('74001002')).toBeNull();
    expect(panelChanges).toBe(1);
    expect(w.open.registration.view().state).toBe('idle');
    // The click shows it at once, with no read of its own.
    await w.open.registration.reveal();
    expect(w.open.registration.view()).toEqual({ state: 'shown', value: { kind: 'day', registration: EXACT }, error: null });
    w.open.sync();
    expect(w.calls).toHaveLength(1);
  });

  it('keeps «Регистрация» for a fan the hub holds no message of', async () => {
    const w = world();
    w.open.sync();
    await w.answer(0, { ok: true, chat: null, registration: NARROW });
    expect(w.open.chatLength.view()).toBeNull();
    expect(w.open.registrationOn()).toBe(true);
    await w.open.registration.reveal();
    expect(w.open.registration.view().value).toEqual({ kind: 'day', registration: NARROW });
  });

  it('reveals on the answer’s arrival when clicked while the read runs', async () => {
    const w = world();
    w.open.sync();
    await w.open.registration.reveal();
    expect(w.open.registration.view().state).toBe('loading');
    expect(w.calls).toHaveLength(1);
    await w.answer(0, { ok: true, chat: null, registration: WIDE });
    expect(w.open.registration.view()).toMatchObject({ state: 'shown', value: { kind: 'day', registration: WIDE } });
  });

  it('says «Дата неизвестна» when the hub cannot tell, and the panel shows no row', async () => {
    const w = world();
    w.open.sync();
    await w.answer(0, { ok: true, chat: LENGTH, registration: null });
    await w.open.registration.reveal();
    expect(w.open.registration.view().state).toBe('unknown');
    expect(w.open.registrationOf('74001001')).toBeNull();
    // A hub that said nothing of it (before hub #1562): the same.
    const old = world();
    old.open.sync();
    await old.answer(0, { ok: true, chat: LENGTH });
    await old.open.registration.reveal();
    expect(old.open.registration.view().state).toBe('unknown');
  });

  it('says a failed read once clicked, and a click asks once more', async () => {
    const w = world();
    w.open.sync();
    await w.answer(0, { ok: false, error: { code: 'CG-HUB-UNAVAILABLE' } });
    // Not clicked yet: still the button.
    expect(w.open.registration.view().state).toBe('idle');
    await w.open.registration.reveal();
    expect(w.calls).toHaveLength(2);
    expect(w.open.registration.view().state).toBe('loading');
    await w.answer(1, { ok: false, error: { code: 'CG-TIMEOUT' } });
    expect(w.open.registration.view()).toEqual({ state: 'failed', value: null, error: { code: 'CG-TIMEOUT' } });
    // Nothing by itself: a retry is only a click.
    await w.flush();
    expect(w.calls).toHaveLength(2);
    await w.open.registration.reveal();
    expect(w.calls).toHaveLength(3);
    await w.answer(2, { ok: true, chat: null, registration: EXACT });
    expect(w.open.registration.view().state).toBe('shown');
  });

  it('forgets the click on another chat and never paints one chat with another’s answer', async () => {
    const w = world();
    w.open.sync();
    await w.open.registration.reveal();
    w.go('74001002');
    expect(w.calls).toHaveLength(2);
    expect(w.open.registration.view().state).toBe('idle');
    // The first chat's late answer: kept for it, never shown here.
    await w.answer(0, { ok: true, chat: LENGTH, registration: EXACT });
    expect(w.open.chatLength.view()).toBeNull();
    expect(w.open.registrationOf('74001002')).toBeNull();
    expect(w.open.registrationOf('74001001')).toBeNull();
    await w.answer(1, { ok: true, chat: null, registration: EARLY });
    expect(w.open.registrationOf('74001002')).toEqual(EARLY);
    // Back to the first: its kept answer at once, the click not carried over, one read again.
    w.go('74001001');
    expect(w.open.chatLength.view()?.messages).toBe(428);
    expect(w.open.registrationOf('74001001')).toEqual(EXACT);
    expect(w.open.registration.view().state).toBe('idle');
    expect(w.calls).toHaveLength(3);
    // No chat: nothing.
    w.go(null);
    expect(w.open.registrationOn()).toBe(false);
    expect(w.open.registrationOf('74001001')).toBeNull();
  });

  it('drops what another account or sign-in asked', async () => {
    const w = world();
    w.open.sync();
    w.account('910202');
    expect(w.calls).toHaveLength(2);
    w.signIn('s2');
    expect(w.calls).toHaveLength(3);
    await w.answer(0, { ok: true, chat: LENGTH, registration: EXACT });
    await w.answer(1, { ok: true, chat: LENGTH, registration: EXACT });
    expect(w.open.registrationOf('74001001')).toBeNull();
    expect(w.open.chatLength.view()).toBeNull();
    await w.answer(2, { ok: true, chat: null, registration: WIDE });
    expect(w.open.registrationOf('74001001')).toEqual(WIDE);
  });

  it('reads for «Регистрация» alone, and shows no button where it is not admitted', async () => {
    const only = world({ chatLength: false });
    only.open.sync();
    await only.answer(0, { ok: true, chat: LENGTH, registration: EXACT });
    expect(only.open.chatLength.view()).toBeNull();
    expect(only.open.registrationOf('74001001')).toEqual(EXACT);
    const off = world({ registration: false });
    off.open.sync();
    await off.answer(0, { ok: true, chat: LENGTH });
    expect(off.open.registrationOn()).toBe(false);
    expect(off.open.registrationOf('74001001')).toBeNull();
    await off.open.registration.reveal();
    expect(off.open.registration.view().state).toBe('idle');
    expect(off.calls).toHaveLength(1);
  });

  it('clears cached data on explicit access denial, while transient errors keep the cache', async () => {
    const w = world();
    w.open.sync();
    await w.answer(0, { ok: true, chat: LENGTH, registration: EXACT });
    expect(w.open.chatLength.view()?.messages).toBe(428);
    expect(w.open.registrationOf('74001001')).toEqual(EXACT);

    // Re-open the same chat: cached answer shows immediately while re-read runs; transient failure keeps cache.
    w.go('74001002');
    w.go('74001001');
    await w.open.registration.reveal();
    expect(w.open.registration.view().state).toBe('shown');
    await w.answer(2, { ok: false, error: { code: 'CG-HUB-UNAVAILABLE' } });
    expect(w.open.chatLength.view()?.messages).toBe(428);
    expect(w.open.registrationOf('74001001')).toEqual(EXACT);
    expect(w.open.registration.view().state).toBe('shown');

    // Explicit revocation (FORBIDDEN / BINDING-NOT-GRANTED / FEATURE-DISABLED / AUTH-REVOKED) must drop cached data.
    for (const code of ['CG-HUB-FORBIDDEN', 'CG-BINDING-NOT-GRANTED', 'CG-FEATURE-DISABLED', 'CG-AUTH-REVOKED'] as const) {
      const rev = world();
      rev.open.sync();
      await rev.answer(0, { ok: true, chat: LENGTH, registration: EXACT });
      rev.go('74001002');
      rev.go('74001001');
      await rev.open.registration.reveal();
      expect(rev.open.registration.view().state).toBe('shown');
      await rev.answer(2, { ok: false, error: { code } });
      expect(rev.open.chatLength.view(), code).toBeNull();
      expect(rev.open.registrationOf('74001001'), code).toBeNull();
      expect(rev.open.registration.view(), code).toEqual({ state: 'failed', value: null, error: { code } });
    }
  });

  it('recovers from an unexpected rejected read promise instead of hanging in loading', async () => {
    const w = world();
    w.open.sync();
    await w.open.registration.reveal();
    expect(w.open.registration.view().state).toBe('loading');
    await w.reject(0, new Error('boom'));
    expect(w.open.registration.view()).toEqual({ state: 'failed', value: null, error: { code: 'CG-HUB-UNKNOWN' } });
    await w.open.registration.reveal();
    expect(w.calls).toHaveLength(2);
    await w.answer(1, { ok: true, chat: null, registration: STALE_BOUND });
    expect(w.open.registration.view()).toEqual({ state: 'shown', value: { kind: 'day', registration: STALE_BOUND }, error: null });
  });
});

describe('[FS-REG] Fansly «Регистрация» on the shared header', () => {
  it('still shows the account’s moment from its id, as before, in the tab’s zone', async () => {
    const fanId = '420000000000000000';
    const registration = createRegistration({
      session: () => 'acc|1',
      target: () => ({ accountId: '1', loginEpoch: '1', groupId: '9', fanId }),
      read: () => Promise.reject(new Error('never read: the id is known')),
      now: () => NOW,
    });
    await registration.reveal();
    const view = registration.view();
    expect(view.state).toBe('shown');
    expect(view.value?.kind).toBe('instant');
    if (view.value?.kind !== 'instant') return;
    const at = view.value.at;
    expect(REGISTRATION_FORMAT.date(view.value, 'ru')).toBe(new Date(at).toLocaleDateString('ru', { day: '2-digit', month: '2-digit', year: 'numeric' }));
    expect(REGISTRATION_FORMAT.title(view.value, 'ru')).toBe(new Date(at).toLocaleString('ru'));
    expect(REGISTRATION_TEXTS.ru.label).toBe('Регистрация');
  });
});
