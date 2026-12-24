// The one frame of a tab and Workboard's rows on the wired extension (2026-12-24, contracts report-board.ts protocol 3,
// core services/workboard-rows.ts), against the fake hub that has them (`HOST_FRAME_HUB`):
// - the frame is made ahead of any click, out of sight; the background reads the rows once and holds one stream; the
//   screens are drawn from the rows, and nothing is asked of the hub for them;
// - another chat is asked for by its own fan; a background unloaded by Firefox and started again hands the kept rows out
//   and goes on by the one request of the stream;
// - the rows live in storage.session alone, and a sign-out takes them and the frame away;
// - a hub that has the frame and does not serve the rows (404): one refusal, and the screens read through the port.

import { $, browser, expect } from '@wdio/globals';

import { HOST_FRAME_HUB } from '../../src/fake-hub/config';
import { callsTo } from '../../src/fake-hub/journal';
import type { FakeHubJournalEntry } from '../../src/fake-hub/types';
import { FRAME_LAYER, REPORT_PULSE, escapeInFrame, launcherButton, layerShown, reportRow, waitFrameLog } from '../see/report';
import { suspendBackground } from '../support/background';
import { useFakeHub } from '../support/fake-hub';
import { useNetworkTrap } from '../support/network-trap';
import { startShift, type Shift } from '../support/shift';
import { callStand, foreignCalls, STAND_IDS, standServer, waitForChatReady } from '../support/stand';

const ACC = STAND_IDS.accounts.a;
const { a1, a2 } = STAND_IDS.fans;
const RAIL = '[data-host="rail"]';
/** The rows' key in storage.session (core domain/storage/keys.ts). */
const KEPT = 'workboard.rows';

/** What the screens of the frame are made of: the frames themselves, the rows, and what they would read through the port. */
const WORKBOARD = /^\/workboard\/|^\/api\/v1\/(workboard|shift-reports|custom-orders)/;
const asked = (entries: readonly FakeHubJournalEntry[]): string[] => entries.filter((entry) => WORKBOARD.test(entry.path)).map((entry) => `${entry.method} ${entry.path} ${String(entry.status)}`);
const fanOf = (entry: FakeHubJournalEntry): unknown => (entry.request as { fan?: unknown } | null)?.fan;

describe('the one frame of a tab and Workboard’s rows on the wired extension', () => {
  useNetworkTrap();
  const { hub } = useFakeHub();
  let shift: Shift;
  let standStart = 0;
  let hubStart = 0;

  const until = (found: (entries: readonly FakeHubJournalEntry[]) => boolean, since: number, timeoutMsg: string, timeout = 20_000): Promise<unknown> =>
    browser.waitUntil(async () => found((await hub().journal(since)).entries), { timeout, interval: 200, timeoutMsg });
  /** The areas of the extension's storage that hold the rows. */
  const keptIn = async (): Promise<{ readonly session: boolean; readonly local: boolean }> => {
    await shift.toPages();
    try {
      return await browser.execute(async (key: string) => {
        const { storage } = (globalThis as unknown as { browser: { storage: Record<'session' | 'local', { get(keys: null): Promise<Record<string, unknown>> }> } }).browser;
        const [session, local] = await Promise.all([storage.session.get(null), storage.local.get(null)]);
        return { session: key in session, local: JSON.stringify(local).includes('"cursor"') || key in local };
      }, KEPT);
    } finally {
      await shift.toStand();
    }
  };
  const open = async (target: 'report' | 'customs', says: RegExp): Promise<void> => {
    await launcherButton(RAIL, target).click();
    await browser.waitUntil(layerShown, { timeout: 15_000, interval: 100, timeoutMsg: `«${target}» did not open` });
    await waitFrameLog(says);
  };
  const fold = async (): Promise<void> => {
    await escapeInFrame();
    await browser.waitUntil(async () => !(await layerShown()), { timeout: 10_000, interval: 100, timeoutMsg: 'Esc did not close the screen' });
  };
  const rowShown = (): Promise<unknown> => browser.waitUntil(async () => (await reportRow(RAIL)).shown, { timeout: 30_000, interval: 300, timeoutMsg: 'no row «Отчёт»' });

  before(async () => {
    await standServer.reset();
    standStart = await standServer.mark();
    hubStart = await hub().mark();
    await hub().command({ op: 'config', patch: { ...HOST_FRAME_HUB, report: { ...REPORT_PULSE } } });
    shift = await startShift(hub(), { viewport: { width: 1280, height: 800 } });
  });

  after(async () => {
    // The site was asked for nothing by any of it.
    expect(foreignCalls((await standServer.journal(standStart)).entries)).toEqual([]);
  });

  it('before any click: one frame, out of sight, one reading of the rows for the open chat, one stream', async () => {
    await until((entries) => callsTo(entries, 'workboardStream').length > 0, hubStart, 'no stream of the rows');
    await rowShown();
    expect(await layerShown()).toBe(false);
    const { entries } = await hub().journal(hubStart);
    expect(asked(entries)).toEqual(['GET /workboard/frame/host 200', 'GET /api/v1/workboard/rows 200', 'GET /api/v1/workboard/stream 200']);
    expect(callsTo(entries, 'workboardRows').map(fanOf)).toEqual([a1]);
  });

  it('«Отчёт» and «Кастомы» are drawn from the rows: nothing is asked for them, the first time or again', async () => {
    const mark = await hub().mark();
    await open('report', /^из строк: [1-9]/);
    await fold();
    await open('customs', /^из строк/);
    await fold();
    await open('report', /^из строк: [1-9]/);
    await fold();
    expect(asked((await hub().journal(mark)).entries)).toEqual([]);
  });

  it('another chat: the rows are read for its fan and the stream goes on from them; the frame stays', async () => {
    const mark = await hub().mark();
    await callStand('openChat', ACC, a2);
    await waitForChatReady(ACC, a2);
    await until((entries) => callsTo(entries, 'workboardStream').length > 0, mark, 'no stream for the other chat');
    const { entries } = await hub().journal(mark);
    expect(asked(entries)).toEqual(['GET /api/v1/workboard/rows 200', 'GET /api/v1/workboard/stream 200']);
    expect([...callsTo(entries, 'workboardRows'), ...callsTo(entries, 'workboardStream')].map(fanOf)).toEqual([a2, a2]);
  });

  it('a background unloaded and started again: the rows are not read again, the stream goes on from the kept place', async () => {
    await browser.waitUntil(async () => (await keptIn()).session, { timeout: 10_000, interval: 300, timeoutMsg: 'the rows are not kept in storage.session' });
    const mark = await hub().mark();
    expect(await suspendBackground()).toBe('stopped');
    await until((entries) => callsTo(entries, 'workboardStream').length > 0, mark, 'the woken background did not go on with the stream', 60_000);
    expect(asked((await hub().journal(mark)).entries)).toEqual(['GET /api/v1/workboard/stream 200']);
    // The launcher shows the row once the new background has asked for the pulse.
    await rowShown();
    await open('report', /^из строк: [1-9]/);
    await fold();
    expect(await keptIn()).toEqual({ session: true, local: false });
  });

  it('a sign-out takes the frame and the rows away', async () => {
    expect((await shift.rpc('session.signOut')).ok).toBe(true);
    await browser.waitUntil(async () => !(await $(FRAME_LAYER).isExisting()), { timeout: 15_000, interval: 200, timeoutMsg: 'the frame outlived the sign-out' });
    expect(await keptIn()).toEqual({ session: false, local: false });
  });
});

describe('a hub with the frame and without the rows for this person', () => {
  useNetworkTrap();
  const { hub } = useFakeHub();

  it('one refusal, no stream; the screens read through the port as before', async () => {
    await hub().command({ op: 'config', patch: { ...HOST_FRAME_HUB, workboardRows: false, report: { ...REPORT_PULSE } } });
    const start = await hub().mark();
    await startShift(hub(), { viewport: { width: 1280, height: 800 } });
    await browser.waitUntil(async () => callsTo((await hub().journal(start)).entries, 'workboardRows').length > 0, { timeout: 20_000, interval: 200, timeoutMsg: 'the rows were not asked for' });
    await browser.waitUntil(async () => (await reportRow(RAIL)).shown, { timeout: 30_000, interval: 300, timeoutMsg: 'no row «Отчёт»' });
    await launcherButton(RAIL, 'report').click();
    await browser.waitUntil(layerShown, { timeout: 15_000, interval: 100, timeoutMsg: 'the board did not open' });
    await waitFrameLog(/через порт/);
    await callStand('openChat', ACC, a2);
    await waitForChatReady(ACC, a2);
    await browser.pause(1_500);
    const { entries } = await hub().journal(start);
    expect(callsTo(entries, 'workboardRows').map((entry) => entry.status)).toEqual([404]);
    expect(callsTo(entries, 'workboardStream')).toEqual([]);
  });
});
