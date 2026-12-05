// «Был чарджбэк» / «Был возврат» (hub 0454): a fan whose person took money back before. ChatSpace (our panel beside
// ChatSpace's own): the stand's open chat has two chargebacks, one on this page, and the pill stands under his name
// over his money; the second chat spent nothing on the hub and still has it; the third has none, and no pill is
// carried over to it. Fansly (`--site fansly`): the stand's second chat
// (in no list, never on the blocklist) has one refund; the chat header shows the red chip alone, its card on hover,
// and the fan panel the pill. The fake hub's `chargebackRisks`; invented fans and dates.

import { $, browser } from '@wdio/globals';

import { WORLD } from '../../../src/scenarios/hub';
import { STAND_IDS } from '../../../src/stand/dataset';
import { STAND_SPENDERS } from '../../support/world';
import { around, scenario, type Box, type See } from '../kit';

const SLOT = '[data-host="header-slot"][data-header-order="30"]';
const HEADER = '.message-content-header-contact';
const DAY_MS = 86_400_000;

/** A box of something of ours in the panel's closed root; null — none now. */
function panelBox(s: See, selector: string): Promise<Box | null> {
  return s.h.readOurs('panel', selector, (node) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    return { x, y, width, height };
  });
}

/** A box of the header marks' own root (closed: WebDriver reaches into it). */
async function marksRect(selector: string): Promise<Box | null> {
  const host = $(SLOT);
  if (!(await host.isExisting())) return null;
  const [node] = await host.shadow$$(selector).getElements();
  if (node === undefined) return null;
  return (await browser.execute((el: Element) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y, width, height };
  }, node as unknown as Element)) as Box;
}

/** The fan panel of the open chat (`]`), its whole window and its head with the money under it. */
async function panel(s: See, name: string, until: string | RegExp): Promise<void> {
  if (s.site === 'chatspace') await s.leaveField();
  else await browser.execute(() => (document.activeElement as HTMLElement | null)?.blur());
  await s.keys(']');
  await s.see('panel', until, 20_000);
  await s.wait(600);
  await s.shot(name);
  const head = await panelBox(s, '.cg-fp__head');
  const body = await panelBox(s, '.cg-fp__body');
  if (head !== null && body !== null) await s.shot(`${name}-head`, { clip: around([head, { ...body, height: Math.min(body.height, 150) }], [6, 6, 6, 6]) });
}

scenario(
  'chargeback-risk',
  async (s) => {
    await s.ready();
    if (s.site === 'chatspace') {
      // Birch has spent nothing on the hub (a sale the platform took back before it counted).
      await s.hub.command({ op: 'spenderFans', fans: STAND_SPENDERS.map((fan) => (fan.fanRef === s.ids.fans.a2 ? { ...fan, lifetimeUsd: 0, windowUsd: null } : fan)) });
      // The open chat's fan: two chargebacks, one here; ChatSpace's own panel stands beside ours.
      await panel(s, 'chatspace-panel', 'Был чарджбэк ×2');
      await s.closeAll();
      // A fan with no money: «трат нет» and the pill.
      await s.openChat(s.ids.fans.a2);
      await s.ready();
      await panel(s, 'chatspace-panel-no-money', 'Был чарджбэк');
      await s.closeAll();
      // Another chat with none: its own card, no pill carried over.
      await s.openChat(s.ids.fans.a4);
      await s.ready();
      await panel(s, 'chatspace-other-chat', 'Потратил всего');
      await s.wait(1500);
      if ((await s.text('panel')).includes('Был чарджбэк')) throw new Error('the pill stayed on another chat');
      await s.shot('chatspace-other-chat-settled');
      return;
    }
    // Fansly: the chip in the header with no other mark.
    await browser.waitUntil(async () => (await $(SLOT).isExisting()) && (await $(SLOT).shadow$('[data-fan-mark="chargeback"]').isExisting()), {
      timeout: 20_000,
      interval: 200,
      timeoutMsg: 'no chargeback mark in the header',
    });
    const header = await s.rect('page', HEADER);
    await s.shot('fansly-header', { clip: around([header, await marksRect('.cg-fm')], [10, 16, 14, 16]) });
    await $(SLOT).shadow$('[data-fan-mark="chargeback"]').moveTo();
    await browser.waitUntil(async () => $(SLOT).shadow$('[data-fan-marks-card="chargeback"]').isExisting(), { timeout: 5_000, timeoutMsg: 'no chargeback card' });
    await s.wait(300);
    await s.shot('fansly-header-card', { clip: around([header, await marksRect('.cg-fm'), await marksRect('[data-fan-marks-card]')], [10, 16, 14, 16]) });
    await browser.action('pointer').move({ x: 5, y: 5 }).perform();
    await panel(s, 'fansly-panel', 'Был возврат');
  },
  {
    sites: ['chatspace', 'fansly'],
    fanslyGroup: WORLD.fansly.chats.b.group,
    before: async ({ hub }) => {
      const now = Date.now();
      await hub.command({
        op: 'chargebackRisks',
        fans: {
          [STAND_IDS.fans.a1]: { count: 2, onThisPageCount: 1, onOtherPages: true, lastAt: new Date(now - 9 * DAY_MS).toISOString(), kind: 'chargeback' },
          [STAND_IDS.fans.a2]: { count: 1, onThisPageCount: 0, onOtherPages: true, lastAt: new Date(now - 40 * DAY_MS).toISOString(), kind: 'chargeback' },
          [WORLD.fansly.chats.b.fan]: { count: 1, onThisPageCount: 1, onOtherPages: false, lastAt: new Date(now - 23 * DAY_MS).toISOString(), kind: 'refund' },
        },
      });
    },
  },
);
