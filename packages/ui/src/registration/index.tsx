// «Регистрация» in the site's own chat header, one for both sites (contracts registration.ts), each mounting it with its
// own client, words and format.
//
// - Fansly (R20 P11a, FS-REG-1), `row`: after «Last seen … | Gallery», in that row's size and colour (12 px, Fansly's
//   `--dark-blue-1` — our muted ink on its profile), so the row keeps its 14 px height; only the hover and the focus
//   ring are ours.
// - ChatSpace (2026-12-05, hub #1562; the owner: «Регистрация» as on Fansly), `pill`: a pill among its header's own
//   buttons after the chat's length, their look (ui/chat-length).
//
// One click reveals the date; the shown date is text, not a dead button, with its hint (Fansly: the full moment;
// OnlyFans: exact or estimated, and this fan's corridor). The site cannot tell it: «Дата неизвестна». A read that failed:
// the button says so, and a click tries again.
// The kit's root is an inline-size container (kit/base.ts), which would leave the slot 0 px wide with the date spilling
// past it: here it is no container, so the slot is as wide as its words and the item before it never lies over it.
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { cgTitleKey } from '@cg/contracts/i18n/keys';
import type { RegistrationClient, RegistrationCopy, RegistrationFormat, RegistrationValue } from '@cg/contracts/registration';
import { useI18n, useNowFn, type SurfaceDefinition } from '../kit';

/** How the item stands in the site's header: Fansly's text row after a divider, or ChatSpace's pill. */
export type RegistrationLook = 'row' | 'pill';

function CalendarIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 1.75v2M11 1.75v2M2.75 6.5h10.5M4 3h8a1.25 1.25 0 0 1 1.25 1.25v8A1.25 1.25 0 0 1 12 13.5H4a1.25 1.25 0 0 1-1.25-1.25v-8A1.25 1.25 0 0 1 4 3Z" />
    </svg>
  );
}

/** What a test reads of a shown value: Fansly's moment, or OnlyFans' day (`notLater` for `upper_bound`) and kind. */
const kindOf = (value: RegistrationValue): string => (value.kind === 'instant' ? 'instant' : value.registration.kind);
const onOf = (value: RegistrationValue): string =>
  value.kind === 'instant'
    ? new Date(value.at).toISOString()
    : value.registration.kind === 'upper_bound'
      ? value.registration.notLater
      : value.registration.on;

export function registrationSurface(client: RegistrationClient, texts: Readonly<Record<'ru' | 'en', RegistrationCopy>>, format: RegistrationFormat, look: RegistrationLook = 'row'): SurfaceDefinition {
  function Registration(): JSX.Element {
    const i18n = useI18n();
    const now = useNowFn();
    const copy = texts[i18n.language];
    const [view, setView] = useState(() => client.view());
    useEffect(() => {
      setView(client.view());
      return client.subscribe(setView);
    }, []);
    const value = view.state === 'shown' ? view.value : null;
    const age = value === null ? null : format.age(value, now(), i18n.language);
    const loading = view.state === 'loading';
    const failed = view.state === 'failed';
    const errorTitle = view.error === null ? null : i18n.t(cgTitleKey(view.error.code));
    const pill = look === 'pill';
    // The pill keeps to its one line: why a read failed goes into the button's hint, not beside it.
    const buttonHint = failed ? (pill && errorTitle !== null ? `${errorTitle}. ${copy.failedHint ?? copy.hint}` : (copy.failedHint ?? copy.hint)) : copy.hint;
    return (
      // Polite: the date (or why there is none) replaces the button, and a reader hears it.
      <span class={pill ? 'cg-reg is-pill' : 'cg-reg'} data-registration={view.state} aria-live="polite">
        {pill ? null : <span aria-hidden="true" class="cg-reg__divider">|</span>}
        {value !== null ? (
          <span class="cg-reg__value" title={format.title(value, i18n.language)} data-registration-kind={kindOf(value)} data-registration-on={onOf(value)}>
            <CalendarIcon />
            <span class="cg-reg__date">{format.date(value, i18n.language)}</span>
            {age === null || age === '' ? null : <span class="cg-reg__age">· {age}</span>}
          </span>
        ) : view.state === 'unknown' ? (
          <span class="cg-reg__value cg-reg__value--unknown">
            <CalendarIcon />
            <span>{copy.unknown}</span>
          </span>
        ) : (
          <button type="button" class="cg-reg__button" aria-disabled={loading ? 'true' : undefined} title={buttonHint} onClick={() => void client.reveal()}>
            <CalendarIcon />
            <span class="cg-reg__word">{loading ? copy.loading : failed ? copy.failed : copy.label}</span>
          </button>
        )}
        {pill || errorTitle === null ? null : <span class="cg-reg__error">· {errorTitle}</span>}
      </span>
    );
  }
  return {
    view: Registration,
    styles: [
      {
        id: 'cg-registration',
        css: `
    :host { display: inline-flex; }
    .cg-root[data-cg-surface='header-slot'] { container-type: normal; }
    .cg-reg { display: inline-flex; align-items: center; gap: 4px; color: var(--cg-ink-muted); font-size: 12px; line-height: 14px; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .cg-reg__divider { margin: 0 2px; }
    .cg-reg__value { display: inline-flex; align-items: center; gap: 4px; }
    .cg-reg__button { all: unset; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; border-radius: 6px; }
    .cg-reg__button[aria-disabled='true'] { cursor: progress; }
    .cg-reg__button:not([aria-disabled='true']):hover { color: var(--cg-accent); }
    .cg-reg__button:focus-visible { outline: 2px solid var(--cg-focus); outline-offset: 1px; }
    /* A cramped header (Fansly's header-slot.ts): the icon and the date stay; the word and the age only for a reader. */
    :host([data-fit='compact']) .cg-reg__word, :host([data-fit='compact']) .cg-reg__age { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .cg-reg svg { width: 13px; height: 13px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
    /* ChatSpace: a pill among its header's buttons, as the chat's length beside it. */
    .cg-reg.is-pill { font-size: 13px; line-height: 16px; }
    .cg-reg.is-pill .cg-reg__button, .cg-reg.is-pill .cg-reg__value { height: 28px; padding: 0 10px; gap: 6px; box-sizing: border-box; border-radius: var(--cg-r-pill); box-shadow: inset 0 0 0 1px var(--cg-rule-2); color: var(--cg-ink-strong); font-weight: 500; }
    .cg-reg.is-pill .cg-reg__button:not([aria-disabled='true']):hover { color: var(--cg-accent); box-shadow: inset 0 0 0 1px currentColor; }
    .cg-reg.is-pill[data-registration='failed'] .cg-reg__button { color: var(--cg-ink-2); }
    .cg-reg.is-pill .cg-reg__value { cursor: default; }
    .cg-reg.is-pill .cg-reg__age { color: var(--cg-ink-muted); font-weight: 400; }
    .cg-reg.is-pill .cg-reg__value--unknown { color: var(--cg-ink-muted); font-weight: 400; }
    .cg-reg.is-pill svg { width: 14px; height: 14px; }
  `,
      },
    ],
  };
}
