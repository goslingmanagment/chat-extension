// one-frame: the four screens of Workboard in the one frame of a tab (contracts report-board.ts protocol 3), on ChatSpace
// and Fansly (`--site fansly`), on a hub that has it (`HOST_FRAME_HUB`): the frame made ahead of any click and out of
// sight, the background's one read of the rows and one stream; «Отчёт» and «Кастомы» drawn from the rows with nothing
// asked; «Записать кастом» closed with its text in it and opened again; the custom it records in «Кастомы» by the stream;
// ChatSpace also another fan's form, with nothing of the first one's. Then the same hub without the frame: a frame per
// screen, as before. Every open is timed from the person's click to the screen drawn: `report-facts.json`, `ms`.
// The frames are the fake hub's stubs: their own weight is not Workboard's.

import { $, browser } from '@wdio/globals';

import { STAND_IDS } from '../../support/stand';
import { HOST_FRAME_HUB, PILOT_CAPABILITIES } from '../../../src/fake-hub/config';
import { WORLD } from '../../../src/scenarios/hub';
import { STAND_PAGE, scenario, type See } from '../kit';
import { FRAME_LAYER, REPORT_PULSE, escapeInFrame, frameLog, inFrame, launcherButton, layerShown, reportRow, writeFacts } from '../report';

const HOSTS = { fansly: 'div[data-host="overlay"][data-layer="launcher"]', chatspace: '[data-host="rail"]' } as const;
const { a1, a2 } = STAND_IDS.fans;

function order(pageLabel: string, id: number, description: string, priceMills: number, label: string, state: string) {
  const at = new Date(Date.now() - 5 * 3_600_000).toISOString();
  return {
    id, pageLabel, granted: true, description, priceMills, state: 'ordered', paymentMills: null, paidAt: null, deliveredMessageRef: null, deliveredAt: null,
    createdBy: 'Egor', createdAt: at, deliveryCandidates: [], code: `K-${String(id)}`, stepLabel: label, stepAt: at, orderState: state, deadlineOn: null, overdueDays: null, leader: null, mayGive: false,
  };
}

const cardOf = (pageLabel: string, fanRef: string, name: string, platform: string) => ({
  pageLabel, fanRef, known: true,
  accounts: [{ platform, fanRef, username: null, displayName: name, gone: false, linkedBy: null }],
  pages: [{ pageLabel, platform, modelName: 'Model One', fanRef, granted: true, alias: null, subscribed: true, subscribedSince: null, subscriptionEndsAt: null, spentMills: 248_000, last30Mills: {}, lastPurchaseAt: null }],
  suggestions: [], facts: [],
  customs: [order(pageLabel, 23, 'Фото в душе, 8 штук', 45_000, 'Снят', 'shot'), order(pageLabel, 21, 'Видео 5 минут, с его именем', 120_000, 'У модели', 'at_model'), order(pageLabel, 22, 'Фотосет в очках, 10 фото', 60_000, 'Записан', 'recorded')],
  customPayments: [], serverNow: new Date().toISOString(),
});

/** The site's page keeps when the person last clicked, on the clock the frames share. */
const watchClicks = (): Promise<void> =>
  browser.execute(() => {
    document.addEventListener('click', (event) => void ((window as unknown as { __cgClickAt?: number }).__cgClickAt = performance.timeOrigin + event.timeStamp), true);
  });

/** Presses, waits for the screen to be drawn; ms from the click to it. */
async function open(press: () => Promise<void>, drawn: RegExp): Promise<number> {
  await press();
  await browser.waitUntil(layerShown, { timeout: 30_000, interval: 50, timeoutMsg: 'no screen of Workboard' });
  await browser.waitUntil(async () => drawn.test(await frameLog().catch(() => 'nothing')), { timeout: 30_000, interval: 100, timeoutMsg: `the screen did not say ${String(drawn)}` });
  const at = await inFrame(async () => browser.execute(() => (window as unknown as { __stubAt?: number }).__stubAt ?? 0));
  const clicked = await browser.execute(() => (window as unknown as { __cgClickAt?: number }).__cgClickAt ?? 0);
  return Math.round(at - clicked);
}

async function fold(): Promise<void> {
  await escapeInFrame();
  await browser.waitUntil(async () => !(await layerShown()), { timeout: 10_000, interval: 100, timeoutMsg: 'Esc did not close the screen' });
}

const typed = (text: string): Promise<void> =>
  inFrame(async () => {
    await browser.execute((value: string) => {
      const field = document.querySelector<HTMLTextAreaElement>('#text');
      if (field === null) return;
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }, text);
  });
const formSays = (): Promise<{ readonly text: string; readonly known: string }> => inFrame(async () => browser.execute(() => ({ text: document.querySelector<HTMLTextAreaElement>('#text')?.value ?? '-', known: document.querySelector('#known')?.textContent ?? '-' })));
const address = async (): Promise<string> => ((await $(FRAME_LAYER).shadow$('iframe').getAttribute('src')) ?? '').replace(/^https?:\/\/[^/]+|#.*$/g, '');

/** What the hub was asked for since `mark`: Workboard's frames, its rows and what the screens read through the port. */
const askedSince = async (s: See, mark: number): Promise<string[]> =>
  (await s.hub.journal(mark)).entries
    .filter((call) => call.path.startsWith('/workboard/') || /^\/api\/v1\/(workboard|shift-reports|custom-orders|team)/.test(call.path))
    .map((call) => `${call.method} ${call.path} ${String(call.status)}`);

scenario(
  'one-frame',
  async (s) => {
    const host = s.site === 'fansly' ? HOSTS.fansly : HOSTS.chatspace;
    const facts: Record<string, unknown> = {};
    const ms: Record<string, number> = {};
    await s.ready();
    const seen = async (path: string): Promise<boolean> => (await s.hub.journal()).entries.some((call) => call.path === path);
    await browser.waitUntil(async () => (await $(FRAME_LAYER).isExisting()) && (await seen('/api/v1/workboard/stream')), { timeout: 30_000, interval: 300, timeoutMsg: 'the frame was not made ahead, or no stream of the rows' });
    await browser.waitUntil(async () => (await reportRow(host)).shown, { timeout: 30_000, interval: 300, timeoutMsg: 'no row «Отчёт»' });
    await watchClicks();
    await s.wait(700);
    facts['ahead'] = { shown: await layerShown(), address: await address(), asked: await askedSince(s, 0) };
    await s.shot('before-any-click');

    const mark = (await s.hub.journal()).next;
    ms['report, first open'] = await open(async () => launcherButton(host, 'report').click(), /^из строк/);
    await s.shot('report');
    await fold();
    ms['customs, first open'] = await open(async () => launcherButton(host, 'customs').click(), /^из строк: 3/);
    await s.shot('customs');
    await fold();
    ms['report, again'] = await open(async () => launcherButton(host, 'report').click(), /^из строк/);
    await fold();
    facts['screensAsked'] = await askedSince(s, mark);

    // The form of the fan whose chat is open: closed with its text in it, opened again, sent.
    if (s.site === 'chatspace') await s.leaveField();
    else await browser.execute(() => (document.activeElement as HTMLElement | null)?.blur?.());
    await s.keys(']');
    await s.press(/^Память/, 'panel');
    await s.see('panel', 'Записать кастом', 20_000);
    ms['custom form'] = await open(() => s.press(/^Записать кастом/, 'panel'), /^$/);
    await typed('Видео 3 минуты, в чёрном');
    await s.shot('form');
    await fold();
    ms['custom form, again'] = await open(() => s.press(/^Записать кастом/, 'panel'), /^$/);
    facts['draftBack'] = await formSays();
    if (s.site === 'chatspace') {
      await fold();
      await s.openChat(a2);
      await s.see('panel', 'Записать кастом', 20_000);
      await browser.waitUntil(async () => (await s.hub.journal()).entries.some((call) => call.path === '/api/v1/workboard/rows' && JSON.stringify(call.request).includes(a2)), { timeout: 15_000, interval: 200, timeoutMsg: 'the rows were not asked for the other fan' });
      await open(() => s.press(/^Записать кастом/, 'panel'), /^$/);
      facts['otherFan'] = await formSays();
      await s.shot('form-other-fan');
      await fold();
      await s.openChat(a1);
      await s.see('panel', 'Записать кастом', 20_000);
      await open(() => s.press(/^Записать кастом/, 'panel'), /^$/);
    }
    await inFrame(async () => browser.$('#go').click());
    await browser.waitUntil(async () => !(await layerShown()), { timeout: 20_000, interval: 200, timeoutMsg: 'the form stayed over the site' });
    const recorded = (await s.hub.journal()).next;
    await open(async () => launcherButton(host, 'customs').click(), /^из строк: 4/);
    facts['recordedByStream'] = { list: await inFrame(async () => browser.$('table').getText()), asked: await askedSince(s, recorded) };
    await s.shot('customs-recorded');
    await fold();
    facts['address'] = await address();

    // The same person on the hub of before: a frame per screen.
    await s.hub.command({ op: 'config', patch: { capabilities: [...PILOT_CAPABILITIES], workboardRows: false } });
    await s.rpc('bootstrap.get', { force: true });
    const before = (await s.hub.journal()).next;
    await browser.refresh();
    await s.ready();
    await browser.waitUntil(async () => (await reportRow(host)).shown, { timeout: 30_000, interval: 300, timeoutMsg: 'no row «Отчёт» after the reload' });
    await s.wait(3_000);
    await watchClicks();
    facts['perScreenBefore'] = { frame: await $(FRAME_LAYER).isExisting(), asked: await askedSince(s, before) };
    ms['a frame per screen: report, first open'] = await open(async () => launcherButton(host, 'report').click(), /доска загружена/);
    facts['perScreen'] = await address();
    await s.shot('per-screen-report');
    await fold();
    facts['ms'] = ms;
    writeFacts(s, facts);
  },
  {
    sites: ['chatspace', 'fansly'],
    timeout: 240_000,
    before: async ({ hub, site }) => {
      await hub.command({ op: 'config', patch: { ...HOST_FRAME_HUB, report: { ...REPORT_PULSE } } });
      if (site === 'chatspace') {
        await hub.command({ op: 'fanCard', pageLabel: STAND_PAGE, fanRef: a1, card: cardOf(STAND_PAGE, a1, 'Fan Alder', 'onlyfans') });
        await hub.command({ op: 'fanCard', pageLabel: STAND_PAGE, fanRef: a2, card: { ...cardOf(STAND_PAGE, a2, 'Fan Birch', 'onlyfans'), customs: [] } });
        return;
      }
      const fanRef = WORLD.fansly.chats.a.fan;
      const page = WORLD.pages.fansly.pageLabel;
      await hub.command({ op: 'fanCard', pageLabel: page, fanRef, card: cardOf(page, fanRef, 'Fan Fansly', 'fansly') });
    },
  },
);
