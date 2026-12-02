// P11a, FS-REG-1/4: called by the port's route/anchor sync. No walk of the feed or the neighbour's widgets.
//
// 2026-12-03 («•••» пропадают): our items stand in ONE strip of ours at the end of Fansly's sub-row, and the strip
// gets only the room left of Fansly's «•••». Fansly's header is a `nowrap` line whose left part (`.flex-col`, no
// `min-width: 0`) is never narrower than its content: our items plus a long status line («Last seen less than an hour
// ago») pushed «•••» past the chat column's `overflow: hidden` edge. The strip's `max-width` bounds what it adds to
// that content, whatever the items are; header-fit.ts says what each item shows in it (words, short form, hidden).
// The room is measured when our items move, and on one ResizeObserver and one MutationObserver (children lists only)
// over the header, the sub-row and our items, one pass per frame; it never depends on our own widths, so a pass
// changes nothing the next one would decide differently.
import type { ShadowRootRegistry } from '@cg/host-kit/isolated/shadow-registry';

import { FANSLY_SELECTORS } from './anchors';
import { chooseFit, type FitItem, type FitMode, type HeaderFit } from './header-fit';

export type { HeaderFit } from './header-fit';

/** The attribute our item's styles read (`:host([data-fit='compact'])`): neutral, as every attribute of ours (X22). */
export const FIT_ATTRIBUTE = 'data-fit';
const SLOT_STYLE = 'display:inline-flex;flex:0 0 auto;align-items:center;min-width:0;contain:layout style';
/** A focus ring (2 px + 1 px offset) at the strip's edge is not clipped. */
const STRIP_STYLE = 'display:flex;align-items:center;flex:0 1 auto;min-width:0;overflow-x:clip;overflow-clip-margin:4px;contain:layout style';

interface Slot {
  readonly host: HTMLElement;
  readonly root: ShadowRoot;
  readonly fit: HeaderFit;
  readonly unregister: () => void;
  mode: FitMode;
}

const outerWidth = (element: Element): number => {
  const style = getComputedStyle(element);
  if (style.display === 'none' || style.position === 'absolute' || style.position === 'fixed') return 0;
  return element.getBoundingClientRect().width + (parseFloat(style.marginLeft) || 0) + (parseFloat(style.marginRight) || 0);
};

/** Siblings of a box in a row-wise flex container stand right of it; in a column, under it. */
const rowWise = (element: Element): boolean => {
  const style = getComputedStyle(element);
  return style.display.endsWith('flex') && !style.flexDirection.startsWith('column');
};

/**
 * The px our strip may take: from its left edge to the header's content edge, less whatever stands right of it on its
 * way up to the header — the page's nodes after it in the sub-row, a neighbour's node after the contact block,
 * Fansly's «•••» and a neighbour's button at the header's end (not the `.flex-1` spacer, which yields). Null — the row
 * is not in a header we know: the strip then has no limit, as before.
 */
function roomOf(strip: HTMLElement, header: Element): number | null {
  if (!header.contains(strip)) return null;
  const style = getComputedStyle(header);
  const end = header.getBoundingClientRect().right - (parseFloat(style.paddingRight) || 0) - (parseFloat(style.borderRightWidth) || 0);
  let taken = 0;
  for (let node: Element = strip; node !== header && node.parentElement !== null; node = node.parentElement) {
    if (!rowWise(node.parentElement)) continue;
    for (let next = node.nextElementSibling; next !== null; next = next.nextElementSibling) if (!next.classList.contains('flex-1')) taken += outerWidth(next);
  }
  // One px for the rounding of the boxes' fractions.
  return Math.max(0, Math.floor(end - taken - strip.getBoundingClientRect().left - 1));
}

/** An item's form, written only where it differs (the page's and a neighbour's observers see no idle churn). */
const setMode = (slot: Slot, mode: FitMode): void => {
  const host = slot.host;
  if (host.hasAttribute(FIT_ATTRIBUTE) !== (mode === 'compact')) {
    if (mode === 'compact') host.setAttribute(FIT_ATTRIBUTE, 'compact');
    else host.removeAttribute(FIT_ATTRIBUTE);
  }
  if (host.hidden !== (mode === 'hidden')) host.hidden = mode === 'hidden';
  const display = mode === 'hidden' ? 'none' : 'inline-flex';
  if (host.style.display !== display) host.style.display = display;
};

export function createHeaderSlots(doc: Document, registry: ShadowRootRegistry) {
  let row: Element | null = null;
  const listeners = new Set<() => void>();
  const slots = new Map<number, Slot>();
  const strip = doc.createElement('div');
  strip.setAttribute('data-host', 'header-strip');
  strip.style.cssText = STRIP_STYLE;
  const view = doc.defaultView;
  let frame = 0;
  const ordered = (): Slot[] => [...slots.entries()].sort(([a], [b]) => a - b).map(([, slot]) => slot);

  /**
   * What each item shows in the room there is now. Each pass measures every item with its words and in its short form
   * (one synchronous pass, nothing painted in between), so the decision never depends on the form it had before, but
   * for the item the person points at or works in: it keeps its form (a date revealed by a click stays in view).
   */
  const fit = (): void => {
    if (row === null || !row.isConnected || strip.parentElement !== row) return;
    const list = ordered();
    const header = row.closest(FANSLY_SELECTORS.header);
    const room = header === null ? null : roomOf(strip, header);
    if (room === null) {
      strip.style.removeProperty('max-width');
      for (const slot of list) if (slot.mode !== 'full') setMode(slot, (slot.mode = 'full'));
      contents?.disconnect();
      return;
    }
    // One synchronous pass, nothing painted in between: every item whole, then the short ones short.
    for (const slot of list) setMode(slot, 'full');
    const full = list.map((slot) => outerWidth(slot.host));
    for (const slot of list) if (slot.fit.compact !== undefined) setMode(slot, 'compact');
    const items: FitItem[] = list.map((slot, index) => {
      const compact = slot.fit.compact === undefined ? null : outerWidth(slot.host);
      const whole = full[index] ?? 0;
      if (slot.mode === 'hidden' || !slot.host.matches(':hover, :focus-within')) return { key: index, full: whole, compact, fit: slot.fit };
      // Kept as it is: what it takes now is its width in the form it has.
      return { key: index, full: slot.mode === 'compact' && compact !== null ? compact : whole, compact, fit: slot.fit, keep: true };
    });
    const modes = chooseFit(room, items);
    list.forEach((slot, index) => {
      if (items[index]?.keep !== true) slot.mode = modes.get(index) ?? 'full';
      setMode(slot, slot.mode);
    });
    strip.style.maxWidth = `${String(room)}px`;
    // A hidden item draws nothing, so no size of it moves when its content does (a mark gone, notes cleared): its
    // own tree is watched instead, until it shows again.
    contents?.disconnect();
    for (const slot of list) if (slot.mode === 'hidden') contents?.observe(slot.root, { childList: true, subtree: true, characterData: true });
  };
  const schedule = (): void => {
    if (frame !== 0 || view === null || typeof view.requestAnimationFrame !== 'function') return;
    frame = view.requestAnimationFrame(() => {
      frame = 0;
      fit();
    });
  };
  const View = view as unknown as { ResizeObserver?: typeof ResizeObserver; MutationObserver?: typeof MutationObserver } | null;
  const resizes = typeof View?.ResizeObserver === 'function' ? new View.ResizeObserver(schedule) : null;
  /**
   * What moves our room: the header (the window, a neighbour's panel beside the chat), each of its children (Fansly's
   * left part with whatever stands in it, «•••», a neighbour's button), the sub-row and Fansly's nodes in it (the status
   * line, its words changing every minute), and our own items (content loaded). A node added or removed there (FBuddy's
   * button in a window ≤ 1200 px, made anew on every chat; Angular's status line coming or going) may change no size
   * we watch: the children lists of the header and the sub-row too.
   */
  const watch = (): void => {
    resizes?.disconnect();
    children?.disconnect();
    if (row === null || !row.isConnected) return;
    const header = row.closest(FANSLY_SELECTORS.header);
    if (header !== null) {
      resizes?.observe(header);
      for (const child of header.children) resizes?.observe(child);
      children?.observe(header, { childList: true });
    }
    resizes?.observe(row);
    for (const child of row.children) if (child !== strip) resizes?.observe(child);
    children?.observe(row, { childList: true });
    for (const slot of slots.values()) resizes?.observe(slot.host);
  };
  const children = typeof View?.MutationObserver === 'function'
    ? new View.MutationObserver(() => {
        watch();
        schedule();
      })
    : null;
  const contents = typeof View?.MutationObserver === 'function' ? new View.MutationObserver(schedule) : null;

  /** The strip at the end of the row and our items in it, in order; a pass of `fit` in the next frame if any moved. */
  const place = (): void => {
    if (row === null || !row.isConnected || slots.size === 0) {
      strip.remove();
      return;
    }
    let moved = false;
    // Only our own order matters. A neighbour's nodes stay where it put them.
    if (strip.parentElement !== row) {
      row.append(strip);
      moved = true;
    }
    let next: Element | null = null;
    for (const slot of ordered().reverse()) {
      if (slot.host.parentElement !== strip || slot.host.nextElementSibling !== next) {
        strip.insertBefore(slot.host, next);
        moved = true;
      }
      next = slot.host;
    }
    if (moved) schedule();
  };
  return {
    sync(target: Element | null) {
      const changed = target !== row;
      row = target;
      place();
      if (changed) {
        watch();
        for (const listener of [...listeners]) listener();
      }
    },
    onChange(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    available: () => row?.isConnected === true,
    /** A slot at `order` in the strip (lower first); `fit` — how it gives way when the header is cramped. */
    mount(order: number, fit: HeaderFit) {
      if (slots.has(order)) throw new Error('header slot already occupied');
      const host = doc.createElement('div');
      host.setAttribute('data-host', 'header-slot');
      host.setAttribute('data-header-order', String(order));
      host.style.cssText = SLOT_STYLE;
      const root = host.attachShadow({ mode: 'closed' });
      const unregister = registry.register(host, root);
      const slot: Slot = { host, root, fit, unregister, mode: 'full' };
      slots.set(order, slot);
      place();
      resizes?.observe(host);
      return {
        host,
        root,
        remove() {
          resizes?.unobserve(host);
          unregister();
          slots.delete(order);
          host.remove();
          place();
          schedule();
        },
      };
    },
    dispose() {
      row = null;
      resizes?.disconnect();
      children?.disconnect();
      contents?.disconnect();
      if (frame !== 0) view?.cancelAnimationFrame(frame);
      frame = 0;
      for (const slot of slots.values()) { slot.unregister(); slot.host.remove(); }
      slots.clear();
      strip.remove();
      listeners.clear();
    },
  };
}

export type HeaderSlots = ReturnType<typeof createHeaderSlots>;
