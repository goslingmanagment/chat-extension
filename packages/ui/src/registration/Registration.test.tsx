// «Регистрация» in the site's chat header, one for both sites (2026-12-05): the button before a click, the date with
// its hint after it, «Дата неизвестна», a failed read that a click asks again; Fansly's text row and ChatSpace's pill.

import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it } from 'vitest';

import type { RegistrationClient, RegistrationCopy, RegistrationFormat, RegistrationView } from '@cg/contracts/registration';
import type { MountDeps } from '@cg/contracts/vm';

import { KitProvider, createKitEnv } from '../kit';
import { registrationSurface, type RegistrationLook } from './index';

const COPY: Readonly<Record<'ru' | 'en', RegistrationCopy>> = {
  ru: { label: 'Регистрация', hint: 'Показать дату регистрации на OnlyFans', loading: 'Регистрация…', failed: 'Не загрузилось', failedHint: 'Нажмите, чтобы попробовать ещё раз', unknown: 'Дата неизвестна' },
  en: { label: 'Registered', hint: 'Show OnlyFans registration date', loading: 'Loading…', failed: 'Not loaded', failedHint: 'Click to try again', unknown: 'Date unavailable' },
};
const FORMAT: RegistrationFormat = {
  date: (value) => (value.kind === 'day' ? (value.registration.kind === 'upper_bound' ? `не позже ${value.registration.notLater}` : `≈ ${value.registration.on}`) : 'moment'),
  age: (value) => (value.kind === 'day' && value.registration.kind === 'upper_bound' && value.registration.notEarlier !== null ? null : '3 года'),
  title: (value) => (value.kind === 'day' ? `hint ${value.registration.kind === 'upper_bound' ? value.registration.notLater : value.registration.on}` : 'moment hint'),
};

function client(initial: RegistrationView) {
  let view = initial;
  const listeners = new Set<(view: RegistrationView) => void>();
  let reveals = 0;
  const port: RegistrationClient = {
    view: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reveal() {
      reveals += 1;
      return Promise.resolve();
    },
  };
  return {
    port,
    reveals: () => reveals,
    set(next: RegistrationView) {
      view = next;
      for (const listener of [...listeners]) listener(view);
    },
  };
}

const noop = (): (() => void) => () => undefined;
const DEPS = {
  i18n: { language: 'ru', subscribe: noop, t: (key: string) => (key === 'cg.hubUnavailable.title' ? 'Hub недоступен' : key) },
  scheme: { value: 'light', subscribe: noop },
  geometry: { value: { width: 1440, height: 900 }, subscribe: noop },
} as unknown as MountDeps;

let host: HTMLElement | null = null;
function draw(port: RegistrationClient, look: RegistrationLook): HTMLElement {
  host = document.createElement('div');
  document.body.append(host);
  const env = createKitEnv({ deps: DEPS, root: document, host: null });
  const View = registrationSurface(port, COPY, FORMAT, look).view;
  const into = host;
  act(() => {
    render(
      <KitProvider env={env}>
        <View />
      </KitProvider>,
      into,
    );
  });
  return into;
}

afterEach(() => {
  if (host !== null) render(null, host);
  host?.remove();
  host = null;
});

const IDLE: RegistrationView = { state: 'idle', value: null, error: null };

describe('[2026-12-05] «Регистрация» of the header', () => {
  it('is a button until a click; the click asks the client', () => {
    const c = client(IDLE);
    const root = draw(c.port, 'pill');
    const button = root.querySelector<HTMLButtonElement>('.cg-reg__button');
    expect(button?.textContent).toBe('Регистрация');
    expect(button?.title).toBe('Показать дату регистрации на OnlyFans');
    expect(root.querySelector('.cg-reg')?.classList.contains('is-pill')).toBe(true);
    // The pill stands among ChatSpace's buttons: no divider of Fansly's row.
    expect(root.querySelector('.cg-reg__divider')).toBeNull();
    button?.click();
    expect(c.reveals()).toBe(1);
  });

  it('shows the date as text with its hint once revealed', () => {
    const c = client(IDLE);
    const root = draw(c.port, 'pill');
    act(() => c.set({ state: 'shown', value: { kind: 'day', registration: { kind: 'estimate', on: '2023-03-14', notEarlier: '2023-03-13', notLater: '2023-03-15' } }, error: null }));
    expect(root.querySelector('.cg-reg__button')).toBeNull();
    const value = root.querySelector<HTMLElement>('.cg-reg__value');
    expect(value?.textContent).toBe('≈ 2023-03-14· 3 года');
    expect(value?.title).toBe('hint 2023-03-14');
    expect(value?.dataset['registrationKind']).toBe('estimate');
    expect(value?.dataset['registrationOn']).toBe('2023-03-14');
  });

  it('omits the age separator when format.age returns null (stale upper_bound)', () => {
    const c = client(IDLE);
    const root = draw(c.port, 'pill');
    act(() => c.set({ state: 'shown', value: { kind: 'day', registration: { kind: 'upper_bound', notEarlier: '2026-10-15', notLater: '2026-12-05' } }, error: null }));
    const value = root.querySelector<HTMLElement>('.cg-reg__value');
    expect(value?.textContent).toBe('не позже 2026-12-05');
    expect(root.querySelector('.cg-reg__age')).toBeNull();
    expect(value?.dataset['registrationKind']).toBe('upper_bound');
    expect(value?.dataset['registrationOn']).toBe('2026-12-05');
  });

  it('says «Дата неизвестна» as text, not a dead button', () => {
    const c = client(IDLE);
    const root = draw(c.port, 'pill');
    act(() => c.set({ state: 'unknown', value: null, error: null }));
    expect(root.querySelector('.cg-reg__button')).toBeNull();
    expect(root.querySelector('.cg-reg__value--unknown')?.textContent).toBe('Дата неизвестна');
  });

  it('tells a failed read apart and offers the click again; the pill keeps why in its hint', () => {
    const c = client(IDLE);
    const root = draw(c.port, 'pill');
    act(() => c.set({ state: 'failed', value: null, error: { code: 'CG-HUB-UNAVAILABLE' } }));
    const button = root.querySelector<HTMLButtonElement>('.cg-reg__button');
    expect(button?.textContent).toBe('Не загрузилось');
    expect(button?.title).toBe('Hub недоступен. Нажмите, чтобы попробовать ещё раз');
    expect(root.querySelector('.cg-reg__error')).toBeNull();
    button?.click();
    expect(c.reveals()).toBe(1);
  });

  it('keeps Fansly’s row: the divider, the word while loading, the error after it', () => {
    const c = client(IDLE);
    const root = draw(c.port, 'row');
    expect(root.querySelector('.cg-reg__divider')?.textContent).toBe('|');
    expect(root.querySelector('.cg-reg')?.classList.contains('is-pill')).toBe(false);
    act(() => c.set({ state: 'loading', value: null, error: null }));
    expect(root.querySelector('.cg-reg__button')?.getAttribute('aria-disabled')).toBe('true');
    expect(root.querySelector('.cg-reg__word')?.textContent).toBe('Регистрация…');
    act(() => c.set({ state: 'failed', value: null, error: { code: 'CG-HUB-UNAVAILABLE' } }));
    expect(root.querySelector('.cg-reg__error')?.textContent).toBe('· Hub недоступен');
    act(() => c.set({ state: 'shown', value: { kind: 'instant', at: Date.UTC(2023, 2, 14) }, error: null }));
    expect(root.querySelector('.cg-reg__value')?.textContent).toBe('moment· 3 года');
    expect(root.querySelector<HTMLElement>('.cg-reg__value')?.dataset['registrationKind']).toBe('instant');
  });
});
