// newcomers-shift-backlog: the shift's greeting backlog (2026-12-06, the owner: «счётчик 1–24 ч по всем загруженным
// страницам ChatSpace» and one summary at a shift's start). Mia Rose's two OnlyFans pages in one ChatSpace tab parked on
// the VIP page (account b), the subscriber sound off. The free page (account a) has its fans nobody greeted in the day,
// one of them a fan back on a free trial link to whom nothing went since (no welcome either).
//
//   pnpm see newcomers-shift-backlog --showcase
//
// - `count`: the launcher's «Новые» and the dock's chip carry the number of both pages; `launcher` — the rail close.
// - `summary`: after two hours without input the person's first key starts a shift: ONE toast «Ждут приветствия за
//   24 ч: N», «Без исходящих: …», «Открыть Новые (mia-rose)»; `summary-card` — the toast alone (the note's picture).
// - `free-backlog`: its button moved the tab to account a and opened «Новые» on the free page's backlog — 24 h,
//   «Не поздоровались», the fans of the hour to the day, the returning fan with «Без исходящих» first.
// Nothing was generated or sent: no AI call to the hub, no claim, no send on the stand.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { $, browser } from '@wdio/globals';

import { WORLD } from '../../../src/scenarios/hub';
import { sendsOf } from '../../support/chat';
import { STAND_IDS, chatPath, openStand } from '../../support/stand';
import { around, scenario, type See } from '../kit';

const SLOT = '[data-host="rail"]';
const ACTIVE_KEY = 'cg:newcomers:lastActiveAt:';
const SHOWN_KEY = 'cg:newcomers:summaryShownAt:';
/** The fan back on a free trial link: no chat of theirs on the stand, nothing in the hub's archive. */
const BACK_FAN = '74009001';

/** The launcher's «Новые» number in the rail ('' — none yet). */
async function launcherCount(): Promise<string> {
  if (!(await $(SLOT).isExisting())) return '';
  const count = await $(SLOT).shadow$('[data-launcher="newcomers"] .count');
  return (await count.isExisting()) ? (await count.getText()).trim() : '';
}

/** A box around a toast card of ours. */
async function cardClip(s: See): Promise<{ readonly x: number; readonly y: number; readonly width: number; readonly height: number }> {
  const card = await s.rect('toast', '.cg-toast');
  if (card === null) throw new Error('no toast');
  return { x: Math.max(0, card.x - 14), y: Math.max(0, card.y - 14), width: card.width + 28, height: card.height + 28 };
}

scenario(
  'newcomers-shift-backlog',
  async (s) => {
    const free = WORLD.pages.one.pageLabel;
    await s.ready();
    // The tab parked on the VIP page (account b): the free page's account stays loaded in the same ChatSpace.
    await openStand(chatPath(STAND_IDS.accounts.b, STAND_IDS.fans.b1));
    await s.ready();
    await s.leaveField();
    const hub = await s.hub.mark();
    const stand = await s.stand.mark();

    // The launcher's and the dock's number: both pages' fans of the hour to the day.
    await browser.waitUntil(async () => (await launcherCount()) !== '', { timeout: 90_000, interval: 500, timeoutMsg: 'no number on the launcher' });
    const count = await launcherCount();
    const tooltip = await $(SLOT).shadow$('[data-launcher="newcomers"]').getAttribute('title');
    await s.see('dock', new RegExp(`Новые\\s*${count.replace('+', '\\+')}`), 15_000);
    await browser.action('pointer').move({ x: 700, y: 400, origin: 'viewport' }).perform();
    await s.wait(400);
    await s.shot('count');
    const rail = await s.rect('page', SLOT);
    if (rail !== null) await s.shot('launcher', { file: 'launcher', clip: around([rail], [60, 20, 20, 20]) });

    // Two hours without input in any working tab (the record the background keeps), then the person's first key.
    await s.toPages();
    await s.browser.url(s.page('popup.html'));
    const rewound = await browser.execute(
      async (activeKey: string, shownKey: string, at: number) => {
        const area = (globalThis as unknown as { browser: { storage: { local: { get(k: null): Promise<Record<string, unknown>>; set(v: Record<string, unknown>): Promise<void> }; session: { get(k: null): Promise<Record<string, unknown>>; remove(k: string[]): Promise<void> } } } }).browser.storage;
        const keys = Object.keys(await area.local.get(null)).filter((key) => key.startsWith(activeKey));
        await area.local.set(Object.fromEntries(keys.map((key) => [key, at])));
        await area.session.remove(Object.keys(await area.session.get(null)).filter((key) => key.startsWith(shownKey)));
        return keys.length;
      },
      ACTIVE_KEY,
      SHOWN_KEY,
      Date.now() - 2 * 3_600_000,
    );
    if (rewound === 0) throw new Error('the background kept no last input: the first input should have started the record');
    await s.toChat();
    await s.ready();
    await s.leaveField();
    await s.keys('Shift');
    await s.see('toast', 'Ждут приветствия за 24 ч', 30_000);
    // The keepalive repeats the same input: one summary stays one.
    await s.wait(12_000);
    const summaries = (await s.h.allOurs('toast', '.cg-toast').getElements()).length;
    await browser.action('pointer').move({ x: 700, y: 400, origin: 'viewport' }).perform();
    await s.wait(300);
    await s.shot('summary');
    await s.shot('summary-card', { file: 'summary-card', clip: await cardClip(s) });
    const summary = await s.text('toast');

    // «Открыть Новые (mia-rose)»: the tab moves to the free page's account, «Новые» opens on its backlog.
    await s.press(new RegExp(`^Открыть Новые \\(${free}\\)`), 'toast', '.cg-toast__acts button');
    await browser.waitUntil(async () => new URL(await browser.getUrl()).pathname.startsWith(`/accounts/${STAND_IDS.accounts.a}/`), { timeout: 20_000, timeoutMsg: 'the tab did not move to the free page’s account' });
    await s.see('modal', 'Ждут приветствия 1–24 ч', 30_000);
    await s.see('modal', 'Без исходящих', 15_000);
    await s.wait(600);
    await s.shot('free-backlog');
    const window = await s.text('modal');

    // Nothing was written or sent by itself.
    const calls = (await s.hub.journal(hub)).entries;
    // A generation or a claim is a write (reads of a persona, a Recap's status stay reads).
    const ai = calls.filter((entry) => entry.method !== 'GET' && ((entry.route?.startsWith('ai') ?? false) || entry.route === 'clientFanClaim'));
    const sent = sendsOf((await s.stand.journal(stand)).entries);
    writeFileSync(join(s.out, 'backlog.json'), `${JSON.stringify({ count, tooltip, summaries, summary, window, aiOrClaimCalls: ai.length, sends: sent.length }, null, 2)}\n`);
    if (summaries !== 1) throw new Error(`${String(summaries)} toasts on screen after the shift started: one summary expected`);
    if (ai.length > 0 || sent.length > 0) throw new Error(`the backlog generated or sent: ${String(ai.length)} AI/claim call(s), ${String(sent.length)} send(s)`);
    console.log(`see: launcher «${count}»; one summary; the free page's backlog open; 0 AI calls, 0 sends`);
  },
  {
    showcase: true,
    settings: { sound: { subscribers: { on: false } } },
    before: async ({ hub }) => {
      // A fan back on the free page through a free trial link three hours ago, nothing sent to them since.
      await hub.command({ op: 'audienceEvent', pageLabel: WORLD.pages.one.pageLabel, fanRef: BACK_FAN, kind: 'returning', trial: true, agoMs: 3 * 3_600_000, noOutgoing: true, username: 'noah.k', displayName: 'Noah' });
    },
  },
);
