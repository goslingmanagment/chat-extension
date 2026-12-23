import { REPORT_CURRENT_PATH, WARM_REPORT_FLAG, type ReportFetchAnswer, type ReportSale } from '@cg/contracts/report-board';
import type { Bootstrap } from '@cg/contracts/hub';
import { personFlag } from '@cg/core/domain/ops';
import type { TabPresence } from '@cg/core/services';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createReportBoardBackground, WARM_HOLD_MS } from './report-board';

const row = (platformRef: string) => ({ platformRef, kind: '7101', occurredAt: '2026-11-15T12:00:00.000Z', netMills: 8000, grossMills: null, fanRef: null, fanName: null });

function background() {
  const saleSightings = vi.fn(async () => true);
  let now = 1_000_000;
  const board = createReportBoardBackground({
    hub: () => ({ frameRelay: async () => ({ error: 'refused' as const }), saleSightings }),
    tabs: () => [],
    ports: () => [],
    pageOf: (key) => (key === 'fansly-web:42' ? 'test-1' : null),
    focus: async () => true,
    servesCustoms: () => false,
    signInEpoch: () => 1,
    warmsReport: () => false,
    emit: () => 0,
    now: () => now,
    log: () => undefined,
  });
  return { board, saleSightings, tick: (ms: number) => (now += ms) };
}

describe('sightings go to Hub only for a person with the board', () => {
  it('sends nothing while the pulse says report: null (or before any pulse)', async () => {
    const { board, saleSightings } = background();
    expect(await board.sightings('fansly-web:42', [row('1')])).toBe(false);
    board.pulse(null);
    expect(await board.sightings('fansly-web:42', [row('1')])).toBe(false);
    board.pulse({ shiftId: 1, phase: 'draft', needsMe: false });
    board.pulse(undefined);
    expect(await board.sightings('fansly-web:42', [row('1')])).toBe(false);
    expect(saleSightings).not.toHaveBeenCalled();
  });

  it('with the board: each row once, a page at most every 15 s, nothing for an unbound account', async () => {
    const { board, saleSightings, tick } = background();
    board.pulse({ shiftId: 1, phase: 'draft', needsMe: false });
    expect(await board.sightings('fansly-web:7', [row('1')])).toBe(false);
    expect(await board.sightings('fansly-web:42', [row('1'), row('2')])).toBe(true);
    tick(1_000);
    expect(await board.sightings('fansly-web:42', [row('3')])).toBe(false);
    tick(20_000);
    expect(await board.sightings('fansly-web:42', [row('1'), row('2')])).toBe(false);
    expect(await board.sightings('fansly-web:42', [row('2'), row('3')])).toBe(true);
    expect(saleSightings).toHaveBeenCalledTimes(2);
    expect(saleSightings.mock.calls[1]).toEqual([{ pageLabel: 'test-1', rows: [row('3')] }]);
    board.sessionChanged();
    tick(20_000);
    expect(await board.sightings('fansly-web:42', [row('4')])).toBe(false);
  });
});

describe('«show on the site» in another tab of the page', () => {
  const SALE: ReportSale = { transactionId: 77, pageLabel: 'test-1', platform: 'fansly', platformRef: '981337562090745305', kind: 'media', occurredAt: '2026-11-12T19:30:00.000Z', netMills: 48000, grossMills: null, fanName: 'Viggo', fanHandle: 'viggo_nord' };
  const tab = (tabSessionId: string, routeAccount: string): TabPresence => ({ tabSessionId, routeAccount, updatedAt: 1 }) as unknown as TabPresence;

  it.each([true, false])('another sign-in while the tab comes forward (focused: %s): the old sale goes to no tab and waits for none', async (focused) => {
    let comeForward: (ok: boolean) => void = () => undefined;
    const emit = vi.fn((_type: string, _payload: unknown, _to?: string) => 1);
    const board = createReportBoardBackground({
      hub: () => null,
      tabs: () => [tab('asker', 'fansly-web:7'), tab('page', 'fansly-web:42')],
      ports: () => [{ tabSessionId: 'page', tabId: 5 }],
      pageOf: (key) => (key === 'fansly-web:42' ? 'test-1' : null),
      focus: () =>
        new Promise<boolean>((resolve) => {
          comeForward = resolve;
        }),
      servesCustoms: () => false,
      signInEpoch: () => 1,
      warmsReport: () => false,
      emit,
      now: () => 1_000_000,
      log: () => undefined,
    });
    const routed = board.find(SALE, 'asker');
    board.sessionChanged();
    comeForward(focused);
    expect(await routed).toEqual({ where: 'none' });
    // The page's tab reports its route now: nothing of the old sign-in waits for it.
    board.presence('page');
    expect(emit.mock.calls.filter(([type]) => type === 'report.find')).toEqual([]);
  });
});

describe('the board read ahead of its frame (report.warm)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const BOARD: ReportFetchAnswer = { status: 200, body: '{"report":null}' };
  const CURRENT = { screen: 'report', method: 'GET', path: REPORT_CURRENT_PATH, body: null } as const;

  /** A background on a bootstrap with these flags; every request to Hub waits for the test's answer. */
  function warming(flags: Readonly<Record<string, boolean>> = { [WARM_REPORT_FLAG]: true }) {
    const asked: { readonly request: string; answer(value: ReportFetchAnswer): void }[] = [];
    const state = { epoch: 1 as number | null };
    const board = createReportBoardBackground({
      hub: () =>
        state.epoch === null
          ? null
          : {
              frameRelay: ({ method, path }) => new Promise<ReportFetchAnswer>((resolve) => asked.push({ request: `${method} ${path}`, answer: resolve })),
              saleSightings: async () => true,
            },
      tabs: () => [],
      ports: () => [],
      pageOf: () => null,
      focus: async () => true,
      servesCustoms: () => false,
      signInEpoch: () => state.epoch,
      warmsReport: () => personFlag({ flags } as unknown as Bootstrap, WARM_REPORT_FLAG),
      emit: () => 0,
      now: () => Date.now(),
      log: () => undefined,
    });
    return { board, asked, state, requests: () => asked.map((one) => one.request) };
  }

  it('the frame joins the read on its way: one request in all, the next read is a new one', async () => {
    const { board, asked } = warming();
    expect(board.warm()).toBe(true);
    const frame = board.fetch(CURRENT);
    expect(asked).toHaveLength(1);
    asked[0]?.answer(BOARD);
    expect(await frame).toEqual(BOARD);
    void board.fetch(CURRENT);
    expect(asked).toHaveLength(2);
  });

  it('an answer that came first is handed over once; a second click meanwhile starts nothing', async () => {
    const { board, asked, requests } = warming();
    board.warm();
    asked[0]?.answer(BOARD);
    await vi.advanceTimersByTimeAsync(300);
    expect(board.warm()).toBe(true);
    expect(await board.fetch(CURRENT)).toEqual(BOARD);
    expect(requests()).toEqual([`GET ${REPORT_CURRENT_PATH}`]);
  });

  it.each([[{}], [{ [WARM_REPORT_FLAG]: false }]])('the switch absent or off (%o): a click asks Hub nothing', async (flags) => {
    const { board, asked } = warming(flags);
    expect(board.warm()).toBe(false);
    expect(asked).toEqual([]);
    void board.fetch(CURRENT);
    expect(asked).toHaveLength(1);
  });

  it('nobody signed in: nothing is read', () => {
    const { board, asked, state } = warming();
    state.epoch = null;
    expect(board.warm()).toBe(false);
    expect(asked).toEqual([]);
  });

  it.each([
    [WARM_HOLD_MS - 1, 1],
    [WARM_HOLD_MS, 2],
  ])('asked %i ms after the click: %i requests in all', async (ms, requests) => {
    const { board, asked } = warming();
    board.warm();
    asked[0]?.answer(BOARD);
    await vi.advanceTimersByTimeAsync(ms);
    void board.fetch(CURRENT);
    expect(asked).toHaveLength(requests);
  });

  it('another sign-in never gets the old one\'s board, even before the change is said', () => {
    const { board, asked, state } = warming();
    board.warm();
    state.epoch = 2;
    void board.fetch(CURRENT);
    expect(asked).toHaveLength(2);
    board.warm();
    board.sessionChanged();
    void board.fetch(CURRENT);
    expect(asked).toHaveLength(4);
  });

  it('a write of the board drops what was read before it', () => {
    const { board, requests } = warming();
    board.warm();
    void board.fetch({ screen: 'report', method: 'PUT', path: '/api/v1/shift-reports/41/comment', body: '{}' });
    void board.fetch(CURRENT);
    expect(requests()).toEqual([`GET ${REPORT_CURRENT_PATH}`, 'PUT /api/v1/shift-reports/41/comment', `GET ${REPORT_CURRENT_PATH}`]);
  });

  it.each<ReportFetchAnswer>([{ error: 'network' }, { status: 502, body: '' }])('a failure before the frame asks is not kept: %o', async (failed) => {
    const { board, asked } = warming();
    board.warm();
    asked[0]?.answer(failed);
    await vi.advanceTimersByTimeAsync(0);
    void board.fetch(CURRENT);
    expect(asked).toHaveLength(2);
  });

  it('only that exact read joins: another shift, a query and another screen go by themselves', () => {
    const { board, asked } = warming();
    board.warm();
    void board.fetch({ ...CURRENT, path: '/api/v1/shift-reports/41' });
    void board.fetch({ ...CURRENT, path: `${REPORT_CURRENT_PATH}?x=1` });
    void board.fetch({ ...CURRENT, screen: 'customs', path: '/api/v1/custom-orders' });
    expect(asked).toHaveLength(4);
    void board.fetch(CURRENT);
    expect(asked).toHaveLength(4);
  });
});
