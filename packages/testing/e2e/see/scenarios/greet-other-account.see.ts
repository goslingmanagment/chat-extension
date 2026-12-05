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

import { WORLD } from '../../../src/scenarios/hub';
import { EDITOR, sendsOf } from '../../support/chat';
import { assignPersona } from '../../support/extension';
import { STAND_IDS } from '../../support/stand';
import { scenario } from '../kit';

const ONE = WORLD.pages.one.pageLabel;
const VIP = WORLD.pages.vip.pageLabel;
const ACCOUNT = STAND_IDS.accounts.b;
const FAN = STAND_IDS.fans.b1;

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
    await s.see('toast', 'Ждёт приветствия', 90_000);
    await s.closeAll();
    await s.shot('reminder');
    // No greeting anywhere before the click: no chat is open, or its field is empty.
    const before = s.browser.$(EDITOR);
    const field = (await before.isExisting()) ? await before.getText() : '';
    if (field.trim() !== '') throw new Error(`the field held «${field}» before the click`);
    const stand = await s.stand.mark();
    const hub = await s.hub.mark();
    await s.press(new RegExp(`^Hi в ${VIP}`), 'toast', '.cg-toast__acts button');
    await s.browser.waitUntil(async () => new URL(await s.browser.getUrl()).pathname === `/accounts/${ACCOUNT}/chats/${FAN}`, { timeout: 20_000, timeoutMsg: `the tab did not move to account ${ACCOUNT}, fan ${FAN}` });
    await s.browser.waitUntil(async () => (await s.browser.$(EDITOR).getText()).trim() !== '', { timeout: 45_000, timeoutMsg: 'the greeting did not land in the chat' });
    await s.shot('greeting');
    const sent = sendsOf((await s.stand.journal(stand)).entries);
    if (sent.length > 0) throw new Error(`the stand got ${sent.length} send(s): nothing may be sent`);
    const underOldPage = (await s.hub.journal(hub)).entries.filter((entry) => entry.route === 'clientDeletedMessages' && entry.path.includes(`/pages/${ONE}/fans/${FAN}/`));
    if (underOldPage.length > 0) throw new Error(`b1 was read under ${ONE}: ${underOldPage.map((entry) => entry.path).join(', ')}`);
  },
  {
    before: async ({ hub }) => {
      await hub.command({ op: 'pageAccount', pageLabel: VIP, platformAccountId: STAND_IDS.platformAccounts.b });
      await hub.command({ op: 'audienceEvent', pageLabel: VIP, fanRef: FAN, agoMs: 4 * 60_000 });
    },
  },
);
