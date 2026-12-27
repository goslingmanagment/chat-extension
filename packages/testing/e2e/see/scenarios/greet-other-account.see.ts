// greet-other-account: the greeting reminder about a fan of the other account this ChatSpace tab has loaded (2026-12-05,
// an audit of one model's OnlyFans: its free and VIP pages worked in one tab parked on the VIP page; the free page's
// reminders never came). The stand's tab is on account a (the hub's first page, `model-one`); the hub's VIP page
// (`model-one-vip`) is bound to the stand's account b, which the same tab lists, and b's fan b1 subscribed four
// minutes ago.
//
//   pnpm see greet-other-account
//
// - `reminder`: the toast names the VIP page on its ear, «Hi в model-one-vip», «Переключу аккаунт на model-one-vip».
// - `greeting`: its Hi moved the tab to account b and b1's chat, and the greeting is in ChatSpace's own field. Nothing
//   was sent, and no read of b1 was made under the first page (the chat's length follows the page the route is on).
// - 2026-12-06 (the owner: «Hi» in one tab, the toast still hung in another; «Назад» in ChatSpace too): a second window
//   on the same account shows the same reminder (`second-reminder`) and loses it once the Hi went on in the first
//   (`second-withdrawn`); the first shows «Вы в аккаунте model-one-vip» (`arrived`, `arrived-card` for the note), and its
//   «Назад в model-one» takes the tab back to account a and the chat it was in (`back`).

import { WORLD } from '../../../src/scenarios/hub';
import { EDITOR, sendsOf } from '../../support/chat';
import { assignPersona } from '../../support/extension';
import { STAND_IDS } from '../../support/stand';
import { scenario, type See } from '../kit';

const ONE = WORLD.pages.one.pageLabel;
const VIP = WORLD.pages.vip.pageLabel;
const ACCOUNT = STAND_IDS.accounts.b;
const FAN = STAND_IDS.fans.b1;

/** A box on the page around a toast card of ours, with room for its ear. */
async function cardClip(s: See): Promise<{ readonly x: number; readonly y: number; readonly width: number; readonly height: number }> {
  const card = await s.rect('toast', '.cg-toast');
  if (card === null) throw new Error('no card');
  return { x: Math.max(0, card.x - 14), y: Math.max(0, card.y - 38), width: card.width + 28, height: card.height + 52 };
}

scenario(
  'greet-other-account',
  async (s) => {
    await s.ready();
    // The VIP page's persona, as the first page's (Hi writes in it).
    await s.toPages();
    await s.browser.url(s.page('popup.html'));
    await assignPersona(VIP);
    await s.toChat();
    await s.ready();
    await s.leaveField();
    const first = await s.browser.getWindowHandle();
    // A second window on the same account, on screen too: the reminder stands in both.
    const here = await s.browser.getUrl();
    const second = (await s.browser.createWindow('window')).handle;
    await s.browser.switchToWindow(second);
    await s.browser.url(here);
    await s.ready();
    await s.leaveField();
    // b1 subscribed four minutes ago: the next poll reminds of them in every tab on screen.
    await s.hub.command({ op: 'audienceEvent', pageLabel: VIP, fanRef: FAN, agoMs: 4 * 60_000 });
    await s.see('toast', 'Ждёт приветствия', 90_000);
    await s.shot('second-reminder');
    await s.browser.switchToWindow(first);
    await s.see('toast', 'Ждёт приветствия', 30_000);
    await s.closeAll();
    // The person is in a chat of account a when the reminder's Hi takes the tab to account b: «Назад» brings them back here.
    await s.openChat(STAND_IDS.fans.a2);
    await s.leaveField();
    const before = new URL(await s.browser.getUrl()).pathname;
    await s.see('toast', 'Ждёт приветствия', 10_000);
    await s.shot('reminder');
    // No greeting anywhere before the click: no chat is open, or its field is empty.
    const field = s.browser.$(EDITOR);
    const text = (await field.isExisting()) ? await field.getText() : '';
    if (text.trim() !== '') throw new Error(`the field held «${text}» before the click`);
    const stand = await s.stand.mark();
    const hub = await s.hub.mark();
    await s.press(new RegExp(`^Hi в ${VIP}`), 'toast', '.cg-toast__acts button');
    await s.browser.waitUntil(async () => new URL(await s.browser.getUrl()).pathname === `/accounts/${ACCOUNT}/chats/${FAN}`, { timeout: 20_000, timeoutMsg: `the tab did not move to account ${ACCOUNT}, fan ${FAN}` });
    await s.browser.waitUntil(async () => (await s.browser.$(EDITOR).getText()).trim() !== '', { timeout: 45_000, timeoutMsg: 'the greeting did not land in the chat' });
    // The card of this very tab's move: where the person is now, how the Hi goes, «Назад в model-one».
    await s.see('toast', `Вы в аккаунте ${VIP}`, 15_000);
    await s.see('toast', `Назад в ${ONE}`, 5_000);
    await s.browser.action('pointer').move({ x: 2, y: 2 }).perform();
    await s.wait(600);
    await s.shot('greeting');
    await s.shot('arrived-card', { file: 'arrived-card', clip: await cardClip(s) });
    const sent = sendsOf((await s.stand.journal(stand)).entries);
    if (sent.length > 0) throw new Error(`the stand got ${sent.length} send(s): nothing may be sent`);
    const underOldPage = (await s.hub.journal(hub)).entries.filter((entry) => entry.route === 'clientDeletedMessages' && entry.path.includes(`/pages/${ONE}/fans/${FAN}/`));
    if (underOldPage.length > 0) throw new Error(`b1 was read under ${ONE}: ${underOldPage.map((entry) => entry.path).join(', ')}`);

    // The second window: the Hi went on in the first, the reminder is gone here.
    await s.browser.switchToWindow(second);
    await s.browser.waitUntil(async () => !(await s.has('toast', '.cg-toast')), { timeout: 20_000, timeoutMsg: 'the second window kept the reminder' });
    await s.shot('second-withdrawn');

    // «Назад в model-one»: the first window goes back to account a and the chat it was in; the card goes with it.
    await s.browser.switchToWindow(first);
    await s.press(new RegExp(`^Назад в ${ONE}`), 'toast', '.cg-toast__acts button');
    await s.browser.waitUntil(async () => new URL(await s.browser.getUrl()).pathname === before, { timeout: 20_000, timeoutMsg: `«Назад» did not bring the tab back to ${before}` });
    await s.browser.waitUntil(async () => !(await s.has('toast', '.cg-toast')), { timeout: 10_000, timeoutMsg: 'the card stayed after «Назад»' });
    await s.shot('back');
    console.log(`see: back on ${before} (the chat the tab was in); the second window's reminder withdrawn`);
  },
  {
    before: async ({ hub }) => {
      await hub.command({ op: 'pageAccount', pageLabel: VIP, platformAccountId: STAND_IDS.platformAccounts.b });
    },
  },
);
