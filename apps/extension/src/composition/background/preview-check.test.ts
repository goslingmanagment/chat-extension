import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { PREVIEW_CHECK_LIMITS } from '@cg/contracts/previews';

import { createPreviewCheck } from './preview-check';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const world = (tab: string | null, delivers = true) => {
  const sent: string[] = [];
  const check = createPreviewCheck({
    uuid: () => `check-${sent.length + 1}`,
    setTimer: (fn, ms) => setTimeout(fn, ms),
    clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
    tab: () => tab,
    send: (checkId) => (sent.push(checkId), delivers),
  });
  return { check, sent };
};

it('the asked tab’s own answer ends the check, once; another tab’s does not', async () => {
  const { check } = world('tab-1');
  const asked = check.ask();
  expect(check.answered('check-1', 'tab-2', [])).toBe(false);
  expect(check.answered('check-9', 'tab-1', [])).toBe(false);
  expect(check.answered('check-1', 'tab-1', [])).toBe(true);
  expect(await asked).toEqual({ state: 'done', reads: [] });
  expect(check.answered('check-1', 'tab-1', [])).toBe(false);
});

it('no tab, a port that is gone and a silent tab are each said', async () => {
  expect(await world(null).check.ask()).toEqual({ state: 'no-tab', reads: [] });
  expect(await world('tab-1', false).check.ask()).toEqual({ state: 'no-tab', reads: [] });
  const { check } = world('tab-1');
  const asked = check.ask();
  await vi.advanceTimersByTimeAsync(PREVIEW_CHECK_LIMITS.answerMs);
  expect(await asked).toEqual({ state: 'no-answer', reads: [] });
  expect(check.answered('check-1', 'tab-1', [])).toBe(false);
});
