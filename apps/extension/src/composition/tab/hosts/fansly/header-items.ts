// Our items in Fansly's chat header, in one place: where each stands (`order`, lower first) and how it gives way when
// the header is cramped (`fit`, lower ranks first; header-fit.ts). The owner's word of 2026-12-03: words go first
// («Регистрация», «Удалил», «Заметки»: the icon and the number stay), then whole items, the chat's length first and
// the fan's warning marks last, so Fansly's own «•••» is never pushed out.
import type { FanslyPort } from '@cg/host-fansly/isolated';

type HeaderFit = Parameters<FanslyPort['header']['mount']>[1];

interface HeaderItem {
  readonly order: number;
  readonly fit: HeaderFit;
}

export const HEADER_ITEMS = {
  /** 📌: the first of our marks there. */
  pin: { order: 5, fit: { hide: 3 } },
  /** «Заметки»: before «Регистрация», the owner's order of 2026-10-27. */
  notes: { order: 10, fit: { hide: 5, compact: 3 } },
  registration: { order: 20, fit: { hide: 2, compact: 1 } },
  /** The chat's length: right after «Регистрация», the fan's two dates side by side; before the warnings. */
  chatLength: { order: 25, fit: { hide: 1 } },
  /** The fan's warning marks: they give way last. */
  marks: { order: 30, fit: { hide: 6 } },
  /** «Удалил»: after the marks. */
  deleted: { order: 40, fit: { hide: 4, compact: 2 } },
} as const satisfies Readonly<Record<string, HeaderItem>>;
