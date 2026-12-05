// «Был чарджбэк» / «Был возврат» (hub 0454): the fan's person took money back before, a chargeback on OnlyFans, a refund
// on Fansly. One red pill with the count after it when there were more («Был чарджбэк ×2») and a card on hover: the
// latest one's day, how many on this page, whether there are others elsewhere. Never a sum, never another page's name.
// The fan panel's (both sites) and Fansly's chat header's (FanMarks) words are these. A warning: it disables nothing.

import { type JSX } from 'preact';

import { type ChargebackRiskVM, type I18n } from '@cg/contracts/vm';

import { useI18n } from '../context';
import { useTooltip } from './Tooltip';

/** The day as Workboard's badge writes it (ДД.ММ.ГГГГ, Moscow), the same in both languages. */
const DAY = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', year: 'numeric' });

/** «Был чарджбэк», «Был возврат ×3». */
export function chargebackRiskLabel(i18n: Pick<I18n, 't'>, risk: ChargebackRiskVM): string {
  const label = i18n.t(risk.kind === 'chargeback' ? 'chargebackRisk.chargeback' : 'chargebackRisk.refund');
  return risk.count > 1 ? i18n.t('chargebackRisk.times', { label, count: String(risk.count) }) : label;
}

/** «Последний: 20.11.2026 · на этой странице: 1 · есть на другой странице». */
export function chargebackRiskHint(i18n: Pick<I18n, 't'>, risk: ChargebackRiskVM): string {
  const at = risk.lastAt === null ? Number.NaN : Date.parse(risk.lastAt);
  return [
    Number.isFinite(at) ? i18n.t('chargebackRisk.last', { date: DAY.format(at) }) : null,
    i18n.t('chargebackRisk.here', { count: String(risk.onThisPageCount) }),
    risk.onOtherPages ? i18n.t('chargebackRisk.elsewhere') : null,
  ]
    .filter((part): part is string => part !== null)
    .join(' · ');
}

/** The red pill with its card on hover and focus; `class` — the place's own class. */
export function ChargebackRiskPill({ risk, class: extra }: { readonly risk: ChargebackRiskVM; readonly class?: string }): JSX.Element {
  const i18n = useI18n();
  const hint = chargebackRiskHint(i18n, risk);
  const tip = useTooltip(hint);
  return (
    <span class={`cg-cbr${extra === undefined ? '' : ` ${extra}`}`} role="note" tabIndex={0} data-cg-chargeback-risk={risk.kind} data-cg-chargeback-count={risk.count} {...tip.props}>
      <span class="cg-cbr__dot" aria-hidden="true" />
      {chargebackRiskLabel(i18n, risk)}
      {tip.description}
    </span>
  );
}

export const CHARGEBACK_RISK_CSS = `
.cg-cbr {
  display: inline-flex; align-items: center; gap: 6px; max-width: 100%; box-sizing: border-box; padding: 2px 8px;
  border-radius: var(--cg-r-pill); background: var(--cg-bad-bg); color: var(--cg-bad-ink); box-shadow: inset 0 0 0 1px var(--cg-bad-line);
  font-size: var(--cg-text-sm); line-height: 18px; font-weight: 600; white-space: nowrap; cursor: default; font-variant-numeric: tabular-nums;
}
.cg-cbr:focus-visible { outline: 2px solid var(--cg-focus); outline-offset: 1px; }
.cg-cbr__dot { width: 6px; height: 6px; flex: none; border-radius: 50%; background: currentColor; }
`;
