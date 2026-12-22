// The page's own previews (E1a): what the events say, and the stall the browser says nothing about.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PreviewPageOutcome } from '@cg/contracts/previews';

import { SCAN_MS, STALL_MS, watchPreviews, type PreviewWatch } from './preview-watch';

const CDN = 'https://pw365.ompcdn.com/cdn/v1/of/files/1.jpg?exp=1&sig=private';

interface Shape { complete?: boolean; naturalWidth?: number; top?: number; width?: number }

/** An `<img>` whose loading the test decides; happy-dom loads nothing. */
function picture(src: string, shape: Shape = {}): { readonly element: HTMLImageElement; readonly shape: Shape } {
  const element = document.createElement('img');
  const state: Shape = { complete: false, naturalWidth: 0, top: 10, width: 100, ...shape };
  Object.defineProperties(element, {
    currentSrc: { get: () => src, configurable: true },
    complete: { get: () => state.complete },
    naturalWidth: { get: () => state.naturalWidth },
    checkVisibility: { value: () => true },
    getBoundingClientRect: { value: () => ({ top: state.top, bottom: (state.top ?? 0) + 100, left: 0, right: state.width, width: state.width, height: 100 }) },
  });
  document.body.append(element);
  return { element, shape: state };
}

let watch: PreviewWatch;
let heard: PreviewPageOutcome[];
let visibility: DocumentVisibilityState = 'visible';
const visible = (state: DocumentVisibilityState): void => {
  visibility = state;
  document.dispatchEvent(new Event('visibilitychange'));
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  visibility = 'visible';
  heard = [];
  watch = watchPreviews(window, (outcome) => heard.push(outcome));
});
afterEach(() => {
  watch.dispose();
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('previews of the page', () => {
  it('a picture still unloaded after 15 s on screen is a stall, once, whatever the browser says later', () => {
    const { element } = picture(CDN);
    vi.advanceTimersByTime(SCAN_MS + STALL_MS - 1);
    expect(heard).toEqual(['seen']);
    vi.advanceTimersByTime(1);
    expect(heard).toEqual(['seen', 'stall']);
    // Firefox gives up on it at 26–29 s.
    element.dispatchEvent(new Event('error'));
    vi.advanceTimersByTime(60_000);
    expect(heard).toEqual(['seen', 'stall']);
  });

  it('ok, slow and the two errors, by how long each took', () => {
    picture(CDN).element.dispatchEvent(new Event('load'));
    picture(`${CDN}&n=2`).element.dispatchEvent(new Event('error'));
    expect(heard).toEqual(['seen', 'ok', 'seen', 'error_fast']);
    heard.length = 0;
    const slow = picture(`${CDN}&n=3`);
    const late = picture(`${CDN}&n=4`);
    vi.advanceTimersByTime(SCAN_MS);
    // Scrolled away: no walk waits for it, its own error does come.
    late.shape.top = 5000;
    vi.advanceTimersByTime(6000);
    slow.element.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(10_000);
    late.element.dispatchEvent(new Event('error'));
    expect(heard).toEqual(['seen', 'seen', 'slow', 'error_late']);
  });

  it('counts only OnlyMonster’s proxy, and a picture that ended before anybody listened', () => {
    picture('https://cdn.example.invalid/a.jpg').element.dispatchEvent(new Event('load'));
    picture('https://evilompcdn.com/a.jpg').element.dispatchEvent(new Event('load'));
    picture(CDN, { complete: true, naturalWidth: 640 });
    vi.advanceTimersByTime(SCAN_MS);
    expect(heard).toEqual(['seen', 'ok']);
  });

  it('only time in view counts: a hidden tab and a picture scrolled away start over', () => {
    const { shape } = picture(CDN);
    vi.advanceTimersByTime(3 * SCAN_MS);
    visible('hidden');
    vi.advanceTimersByTime(60_000);
    visible('visible');
    vi.advanceTimersByTime(3 * SCAN_MS);
    shape.top = 5000;
    vi.advanceTimersByTime(60_000);
    expect(heard).toEqual(['seen']);
    shape.top = 10;
    vi.advanceTimersByTime(SCAN_MS + STALL_MS);
    expect(heard).toEqual(['seen', 'stall']);
  });

  it('a new address in the same picture is a new preview', () => {
    let src = CDN;
    const { element } = picture(CDN);
    Object.defineProperty(element, 'currentSrc', { get: () => src });
    element.dispatchEvent(new Event('load'));
    element.dispatchEvent(new Event('load'));
    src = `${CDN}&other=1`;
    element.dispatchEvent(new Event('load'));
    expect(heard).toEqual(['seen', 'ok', 'seen', 'ok']);
  });

  it('gives the check the largest on screen, each address once', () => {
    picture(`${CDN}&small=1`, { width: 20 });
    picture(`${CDN}&large=1`, { width: 300 });
    picture(`${CDN}&large=1`, { width: 300 });
    picture(`${CDN}&off=1`, { width: 900, top: 9000 });
    expect(watch.onScreen(3)).toEqual([`${CDN}&large=1`, `${CDN}&small=1`]);
  });

  it('is gone after dispose', () => {
    const { element } = picture(CDN);
    watch.dispose();
    element.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(60_000);
    expect(heard).toEqual([]);
  });
});
