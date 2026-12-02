// How our items in Fansly's chat header give way (2026-12-03, a chatter: «пропадают три точки справа» when the fan
// is «Last seen less than an hour ago»). Fansly's header is one `nowrap` line whose left part never gets narrower than
// its content, so a sub-row too long pushes Fansly's own «•••» past the chat column's clipped edge. Our strip gets
// only the room left of «•••» (header-slot.ts); here, what each item shows in it. The owner's order: words go first
// («Регистрация», «Удалил», «Заметки»: the icon and the number stay, the word is in the tooltip), then whole items,
// the chat's length first and the fan's warning marks last.

/** How an item gives way, lower ranks first. `compact` absent: the item has no short form. */
export interface HeaderFit {
  readonly hide: number;
  readonly compact?: number;
}

export type FitMode = 'full' | 'compact' | 'hidden';

export interface FitItem {
  readonly key: number;
  /** Its width with words, px. */
  readonly full: number;
  /** Its width in the short form, px; null — no short form. */
  readonly compact: number | null;
  readonly fit: HeaderFit;
  /** Under the pointer or holding the focus: it keeps its form (a date just revealed never hides under the cursor). */
  readonly keep?: boolean;
}

/**
 * What each item shows in `room` px: everything whole while it fits, then the short forms, then items hidden. An item
 * kept (under the pointer, focused) and an empty one (nothing drawn yet, it takes no room) never change.
 */
export function chooseFit(room: number, items: readonly FitItem[]): ReadonlyMap<number, FitMode> {
  const modes = new Map<number, FitMode>(items.map((item) => [item.key, 'full']));
  let total = items.reduce((sum, item) => sum + item.full, 0);
  const shortened = items.filter((item) => item.compact !== null && item.fit.compact !== undefined && item.keep !== true).sort((a, b) => (a.fit.compact ?? 0) - (b.fit.compact ?? 0));
  for (const item of shortened) {
    if (total <= room) return modes;
    modes.set(item.key, 'compact');
    total -= item.full - (item.compact ?? item.full);
  }
  for (const item of [...items].filter((each) => each.keep !== true && each.full > 0).sort((a, b) => a.fit.hide - b.fit.hide)) {
    if (total <= room) return modes;
    total -= modes.get(item.key) === 'compact' ? (item.compact ?? item.full) : item.full;
    modes.set(item.key, 'hidden');
  }
  return modes;
}
