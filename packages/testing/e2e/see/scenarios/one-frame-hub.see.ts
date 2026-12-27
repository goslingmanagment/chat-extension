// one-frame-hub: the one frame of a tab with Workboard's own screens in it, not the stand's stub — run with
// CG_SEE_FRAME_ORIGIN and CG_SEE_BOARD_API both the demo Workboard of a Hub that has `/workboard/frame/host`
// (`pnpm dev:workboard:demo`), on either site (`--site fansly`). The frame made ahead of any click with nothing on it;
// «Отчёт», «Кастомы» and an order drawn from the demo's rows, which come by the background's one stream; a custom's form
// closed with its text in it and opened again. `report-facts.json`: what the hub was asked for, and `ms` from the
// person's click to the screen drawn (a dev server's build: the released one is faster).

import { $, browser } from '@wdio/globals';

import { HOST_FRAME_HUB } from '../../../src/fake-hub/config';
import { WORLD } from '../../../src/scenarios/hub';
import { STAND_IDS } from '../../support/stand';
import { STAND_PAGE, scenario, type See } from '../kit';
import { FRAME_LAYER, REPORT_PULSE, inFrame, launcherButton, layerShown, pointFrames, reportRow, writeFacts } from '../report';

const HOSTS = { fansly: 'div[data-host="overlay"][data-layer="launcher"]', chatspace: '[data-host="rail"]' } as const;

interface Watched {
  __cgClickAt?: number;
  __cgDrawnAt?: number;
}

/** The site's page keeps when the person last clicked, the frame when a screen last came on it, on the clock they share. */
async function watch(): Promise<void> {
  await browser.execute(() => {
    document.addEventListener('click', (event) => void ((window as unknown as Watched).__cgClickAt = performance.timeOrigin + event.timeStamp), true);
  });
  await inFrame(async (frame) => {
    await frame.execute(() => {
      const seen = window as unknown as Watched;
      let before: Element | null = null;
      const look = (): void => {
        const now = document.querySelector('.host-screen:not([hidden])');
        const drawn = now !== null && now.childElementCount > 0 && now.querySelector('[data-waiting]') === null ? now : null;
        if (drawn !== null && drawn !== before) seen.__cgDrawnAt = performance.timeOrigin + performance.now();
        before = drawn;
        requestAnimationFrame(look);
      };
      look();
      // Out of sight the frame draws nothing, so the form opened twice in a row would look the same to `look`.
      new MutationObserver(() => {
        if (document.querySelector('.host-screen:not([hidden])') === null) before = null;
      }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
    });
  });
}

const text = (): Promise<string> => inFrame(async (frame) => frame.execute(() => (document.querySelector<HTMLElement>('.host-screen:not([hidden])')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 500)));

async function open(press: () => Promise<void>): Promise<number> {
  await press();
  await browser.waitUntil(layerShown, { timeout: 30_000, interval: 50, timeoutMsg: 'no screen of Workboard' });
  const at = (): Promise<number> => inFrame(async (frame) => frame.execute(() => (window as unknown as Watched).__cgDrawnAt ?? 0));
  const clicked = await browser.execute(() => (window as unknown as Watched).__cgClickAt ?? 0);
  await browser.waitUntil(async () => (await at()) >= clicked, { timeout: 30_000, interval: 100, timeoutMsg: 'the screen was not drawn' });
  return Math.round((await at()) - clicked);
}

/** Esc in the frame: one for whatever is open over the screen, one for the screen. */
async function fold(): Promise<number> {
  for (let presses = 1; presses <= 3; presses += 1) {
    await inFrame(async (frame) => {
      await frame.keys('Escape');
    });
    const gone = await browser.waitUntil(async () => !(await layerShown()), { timeout: 1_500, interval: 100 }).catch(() => false);
    if (gone) return presses;
  }
  throw new Error('Esc did not close the screen');
}

/** «Отмена»: a form with words in it is closed by its button alone, never by Esc. */
async function cancel(): Promise<void> {
  await inFrame(async (frame) => {
    await frame.$('.host-screen:not([hidden])').$('button=Отмена').click();
  });
  await browser.waitUntil(async () => !(await layerShown()), { timeout: 5_000, interval: 100, timeoutMsg: '«Отмена» did not close the form' });
}

const field = (frame: WebdriverIO.BrowsingContext): ReturnType<typeof frame.$> => frame.$('.host-screen:not([hidden]) textarea');

const askedSince = async (s: See, mark: number): Promise<string[]> =>
  (await s.hub.journal(mark)).entries
    .filter((call) => call.path.startsWith('/workboard/') || /^\/api\/v1\/(workboard|shift-reports|custom-orders|team|auth\/me)/.test(call.path))
    .map((call) => `${call.method} ${call.path} ${String(call.status)}`);

scenario(
  'one-frame-hub',
  async (s) => {
    if ((process.env['CG_SEE_FRAME_ORIGIN'] ?? '') === '') throw new Error('one-frame-hub needs CG_SEE_FRAME_ORIGIN and CG_SEE_BOARD_API (Hub demo Workboard)');
    const host = s.site === 'fansly' ? HOSTS.fansly : HOSTS.chatspace;
    const facts: Record<string, unknown> = {};
    const ms: Record<string, number> = {};
    await s.ready();
    await pointFrames(s);
    await s.ready();
    const start = (await s.hub.journal()).next;
    await browser.refresh();
    await s.ready();
    await browser.waitUntil(async () => (await $(FRAME_LAYER).isExisting()) && (await reportRow(host)).shown, { timeout: 30_000, interval: 300, timeoutMsg: 'no frame made ahead, or no row «Отчёт»' });
    await browser.waitUntil(async () => inFrame(async (frame) => (await frame.$$('#root section, #root > *').getElements()).length > 0).catch(() => false), { timeout: 5_000, interval: 200 }).catch(() => undefined);
    await s.wait(3_000);
    await watch();
    facts['ahead'] = { shown: await layerShown(), text: await inFrame(async (frame) => frame.execute(() => document.body.innerText.trim())), asked: await askedSince(s, start) };

    const mark = (await s.hub.journal()).next;
    ms['report, first open'] = await open(async () => launcherButton(host, 'report').click());
    await s.wait(600);
    facts['report'] = await text();
    await s.shot('report');
    await fold();
    ms['customs, first open'] = await open(async () => launcherButton(host, 'customs').click());
    await s.wait(600);
    facts['customs'] = await text();
    await s.shot('customs');
    facts['screensAsked'] = await askedSince(s, mark);
    const order = await inFrame(async (frame) => {
      const [row] = await frame.$$('button.cf-hit').getElements();
      if (row === undefined) return false;
      await row.click();
      return true;
    });
    await s.wait(1_200);
    await s.shot('customs-order');
    facts['order'] = { opened: order, escapes: await fold() };
    ms['report, again'] = await open(async () => launcherButton(host, 'report').click());
    await fold();
    ms['customs, again'] = await open(async () => launcherButton(host, 'customs').click());
    await fold();

    if (s.site === 'chatspace') await s.leaveField();
    else await browser.execute(() => (document.activeElement as HTMLElement | null)?.blur?.());
    await s.keys(']');
    await s.press(/^Память/, 'panel');
    await s.see('panel', 'Записать кастом', 20_000);
    ms['custom form'] = await open(() => s.press(/^Записать кастом/, 'panel'));
    await s.wait(600);
    facts['form'] = await text();
    const written = await inFrame(async (frame) => {
      if (!(await field(frame).isExisting())) return false;
      await field(frame).setValue('Видео 3 минуты, в чёрном');
      return true;
    });
    await s.shot('form');
    await cancel();
    ms['custom form, again'] = await open(() => s.press(/^Записать кастом/, 'panel'));
    facts['draftBack'] = written ? await inFrame(async (frame) => field(frame).getValue()) : 'no field';
    await s.shot('form-again');
    await cancel();
    facts['asked'] = await askedSince(s, mark);
    facts['ms'] = ms;
    writeFacts(s, facts);
  },
  {
    sites: ['chatspace', 'fansly'],
    timeout: 240_000,
    before: async ({ hub, site }) => {
      await hub.command({ op: 'config', patch: { ...HOST_FRAME_HUB, report: { ...REPORT_PULSE } } });
      const fanRef = site === 'chatspace' ? STAND_IDS.fans.a1 : WORLD.fansly.chats.a.fan;
      const pageLabel = site === 'chatspace' ? STAND_PAGE : WORLD.pages.fansly.pageLabel;
      const platform = site === 'chatspace' ? 'onlyfans' : 'fansly';
      await hub.command({
        op: 'fanCard', pageLabel, fanRef,
        card: {
          pageLabel, fanRef, known: true,
          accounts: [{ platform, fanRef, username: null, displayName: 'Fan Alder', gone: false, linkedBy: null }],
          pages: [{ pageLabel, platform, modelName: 'Model One', fanRef, granted: true, alias: null, subscribed: true, subscribedSince: null, subscriptionEndsAt: null, spentMills: 248_000, last30Mills: {}, lastPurchaseAt: null }],
          suggestions: [], facts: [], customs: [], customPayments: [], serverNow: new Date().toISOString(),
        },
      });
    },
  },
);
