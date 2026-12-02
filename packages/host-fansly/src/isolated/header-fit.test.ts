import { describe, expect, it } from 'vitest';

import { chooseFit, type FitItem } from './header-fit';

// The Fansly header's items in their order, with the owner's ranks (composition/tab/hosts/fansly/*.ts).
const pin: FitItem = { key: 5, full: 20, compact: null, fit: { hide: 3 } };
const notes: FitItem = { key: 10, full: 80, compact: 30, fit: { hide: 5, compact: 3 } };
const registration: FitItem = { key: 20, full: 100, compact: 25, fit: { hide: 2, compact: 1 } };
const length: FitItem = { key: 25, full: 50, compact: null, fit: { hide: 1 } };
const marks: FitItem = { key: 30, full: 90, compact: null, fit: { hide: 6 } };
const deleted: FitItem = { key: 40, full: 70, compact: 35, fit: { hide: 4, compact: 2 } };
const all = [pin, notes, registration, length, marks, deleted];
const total = all.reduce((sum, item) => sum + item.full, 0);

const shown = (room: number): Record<number, string> => Object.fromEntries(chooseFit(room, all));

describe('chooseFit', () => {
  it('keeps every word while it all fits', () => {
    expect(Object.values(shown(total)).every((mode) => mode === 'full')).toBe(true);
  });

  it('shortens «Регистрация», then «Удалил», then «Заметки»', () => {
    expect(shown(total - 1)).toMatchObject({ 20: 'compact', 40: 'full', 10: 'full' });
    expect(shown(total - 76)).toMatchObject({ 20: 'compact', 40: 'compact', 10: 'full' });
    expect(shown(total - 111)).toMatchObject({ 20: 'compact', 40: 'compact', 10: 'compact', 25: 'full' });
  });

  it('then hides the chat length first and the fan marks last', () => {
    const compacted = total - 75 - 35 - 50;
    expect(shown(compacted - 1)).toMatchObject({ 25: 'hidden', 20: 'compact', 5: 'full', 30: 'full' });
    expect(shown(compacted - 51)).toMatchObject({ 25: 'hidden', 20: 'hidden', 5: 'full' });
    expect(shown(91)).toEqual({ 5: 'hidden', 10: 'hidden', 20: 'hidden', 25: 'hidden', 30: 'full', 40: 'hidden' });
    expect(Object.values(shown(0)).every((mode) => mode === 'hidden')).toBe(true);
  });

  it('never hides or shortens the item under the pointer, nor an empty one', () => {
    const items = all.map((item) => (item.key === 20 ? { ...item, keep: true } : item.key === 25 ? { ...item, full: 0 } : item));
    const modes = Object.fromEntries(chooseFit(0, items));
    expect(modes).toMatchObject({ 20: 'full', 25: 'full', 5: 'hidden', 30: 'hidden' });
  });
});
