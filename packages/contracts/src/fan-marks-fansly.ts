// The open fan's marks in Fansly's chat header (hub `clientFanMarks`): the header's own client, like «Регистрация»'s;
// no DOM or network. Two warnings and, not a warning, his money on other pages: nothing here disables or blocks anything.

import type { FanGone, FanGoneState } from './fan-account';
import type { ChargebackRiskVM } from './vm/chargeback-risk';
import type { OtherPageVM } from './vm/other-pages';

/** Where the fan is in a list of one label: on this page (`here`), and the other models' names, deduplicated. */
export interface FanMarksListGroup {
  readonly label: string;
  readonly here: boolean;
  readonly names: readonly string[];
}

/** One post of FANSLY BLOCKLIST, as the explanation shows it. */
export interface FanMarksPostView {
  readonly postedAt: number;
  readonly text: string;
  readonly author: string | null;
  /** A `https://t.me/` link (it opens only for a member of the group); null — none. */
  readonly link: string | null;
  /** The username the post names; `renamed` — not the fan's username now. */
  readonly handle: string;
  readonly renamed: boolean;
}

export interface FanMarksView {
  /** The list mark: the label the header shows (the asked page's, else the first) and every list the fan is in; null — none. */
  readonly lists: { readonly label: string; readonly groups: readonly FanMarksListGroup[] } | null;
  /** FANSLY BLOCKLIST's posts about the fan, newest first; empty — none. */
  readonly posts: readonly FanMarksPostView[];
  /** The fan's money on other pages, the biggest first; empty — none. */
  readonly otherPages: readonly OtherPageVM[];
  /** 2026-11-12: the page does not see the fan («Удалён», «Заблокировал», «Не виден»); null — it does, or nobody knows otherwise. */
  readonly gone: FanGone | null;
  /** hub 0454: «Был чарджбэк» / «Был возврат» — shown even when no other mark applies; null — nothing to warn of. */
  readonly chargebackRisk: ChargebackRiskVM | null;
}

export interface FanMarksClient {
  view(): FanMarksView;
  subscribe(listener: (view: FanMarksView) => void): () => void;
}

/** The words of the marks, by the tab's language (core domain/hosts/fansly/i18n/fan-marks.ts). */
export interface FanMarksCopy {
  /** The blocklist mark in the header. */
  readonly blocklist: string;
  /** 2026-11-12: the mark of a fan the page does not see; its card has the shared words of Spenders. */
  readonly gone: Readonly<Record<FanGoneState, string>>;
  /** «В списке «{label}» у {who}». */
  listsWhere(label: string, here: boolean, names: readonly string[]): string;
  /** The explanation's title over the posts. */
  readonly postsTitle: string;
  /** What FANSLY BLOCKLIST is, in one line. */
  readonly postsAbout: string;
  readonly open: string;
  /** Under the posts: who the link opens for. */
  readonly openNote: string;
  /** «о @old» for a post about another username of the fan. */
  aboutHandle(handle: string): string;
  /** A post's day: «12 окт.», with the year when it is not this one. */
  date(at: number, now: number): string;
}
