// hub 0454: «Был чарджбэк» / «Был возврат», as the fan panel and Fansly's chat header warn of a fan whose person took
// money back before (a chargeback on OnlyFans, a refund on Fansly). Counts and a day only: never a sum, never another
// page's name. A warning, it disables nothing.

import { type IsoTimestamp } from '../primitives';

export interface ChargebackRiskVM {
  /** `chargeback` leads when the person has both. */
  readonly kind: 'chargeback' | 'refund';
  /** How many, on every page the hub may tell of; at least 1. */
  readonly count: number;
  /** How many of them on the page of the open chat (0..count). */
  readonly onThisPageCount: number;
  /** There are some on another page (never named). */
  readonly onOtherPages: boolean;
  /** The latest one's moment; null — not known. */
  readonly lastAt: IsoTimestamp | null;
}
