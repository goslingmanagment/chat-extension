// «•••» in Fansly's chat header (2026-12-03, a chatter: «пропадают три точки справа… когда у чела статус last seen
// less than an hour ago»). Fansly's header is one `nowrap` line whose left part cannot shrink, so the sub-row
// «Last seen … | Gallery» plus our items can push its own «•••» past the chat column's clipped edge. The open fan has
// all our items (📌, «Заметки», «Регистрация», the chat's length, a warning mark, «Удалил 1») and «Last seen less than
// an hour ago»; the chat column is narrowed step by step, then the other status lines at the narrowest. Each step:
// a picture of the header and a row of `fit.json` — whether «•••» is inside the column and is what a click there hits,
// and what each of our header items shows. Both Fansly themes.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { $, browser } from '@wdio/globals';

import { callFansly } from '../../support/fansly-stand';
import { around, scenario, type See } from '../kit';

const HEADER = 'app-messages-conversation-route > .message-content-header';
/** The chat column's widths: from roomy to the narrowest a chatter's window leaves it. */
const WIDTHS = [900, 760, 680, 620, 560, 500, 440] as const;

interface Fit {
  readonly step: string;
  readonly column: number;
  /** «•••» lies inside the column and a click on its centre reaches it. */
  readonly dots: boolean;
  readonly dotsRight: number;
  readonly columnRight: number;
  /** Our header items in order: `order:fit` («full», «compact», «hidden»). */
  readonly ours: readonly string[];
}

/** The chat column narrowed to `width` (0: as the page lays it out). */
async function column(width: number): Promise<void> {
  await browser.execute((w: number) => {
    const route = document.querySelector<HTMLElement>('app-messages-conversation-route');
    if (route === null) throw new Error('no chat column');
    route.style.flex = w === 0 ? '' : '0 0 auto';
    route.style.width = w === 0 ? '' : `${String(w)}px`;
  }, width);
  // A resize is seen by an observer, then laid out in the next frame.
  await browser.pause(250);
}

async function measure(step: string): Promise<Fit> {
  return browser.execute((name: string) => {
    const route = document.querySelector('app-messages-conversation-route');
    const dots = document.querySelector('app-messages-conversation-route > .message-content-header .more-dropdown');
    if (route === null || dots === null) throw new Error('no header');
    const r = route.getBoundingClientRect();
    const d = dots.getBoundingClientRect();
    const hit = document.elementFromPoint(d.x + d.width / 2, d.y + d.height / 2);
    const ours = [...document.querySelectorAll<HTMLElement>('.content-header-sub-row [data-host="header-slot"]')].map(
      (host) => `${host.getAttribute('data-header-order') ?? '?'}:${host.hidden ? 'hidden' : (host.getAttribute('data-fit') ?? 'full')}`,
    );
    return { step: name, column: Math.round(r.width), dots: d.right <= r.right + 0.5 && hit !== null && dots.contains(hit), dotsRight: Math.round(d.right), columnRight: Math.round(r.right), ours };
  }, step);
}

async function step(s: See, fits: Fit[], name: string): Promise<void> {
  fits.push(await measure(name));
  const header = await s.rect('page', HEADER);
  await s.shot(name, { clip: around([header], [6, 10, 6, 10]) });
}

scenario(
  'fansly-header-fit',
  async (s) => {
    await s.ready();
    await callFansly('setTheme', 'dark');
    const { a, b } = s.world.fansly.chats;
    const pageLabel = s.world.pages.fansly.pageLabel;
    const now = Date.now();
    const at = (msAgo: number): string => new Date(now - msAgo).toISOString();
    await s.hub.command({ op: 'chatLength', pageLabel, fanRef: a.fan, groupId: a.group, messages: 365, firstMessageAt: at(400 * 24 * 60 * 60_000) });
    await s.hub.command({ op: 'deletedMessage', pageLabel, fanRef: a.fan, messageId: '910000000000000001', groupId: a.group, text: 'nvm', sentAt: at(2 * 24 * 60 * 60_000), deletedAt: at(2 * 24 * 60 * 60_000 - 60_000) });
    await callFansly('open', b.group);
    await s.wait(800);
    await callFansly('open', a.group);
    await callFansly('setStatus', a.group, 1, 20);
    await s.wait(1500);

    const fits: Fit[] = [];
    try {
      for (const width of WIDTHS) {
        await column(width);
        await step(s, fits, `hour-${String(width)}`);
      }
      // The other status lines at a middle width: none of them may push «•••» out either.
      await column(560);
      for (const [name, status, minutes] of [['active', 1, 0], ['minutes', 1, 12], ['today', 2, 0], ['offline', 3, 0], ['hidden', 4, 0]] as const) {
        await callFansly('setStatus', a.group, status, minutes);
        await s.wait(300);
        await step(s, fits, `${name}-560`);
      }
      // A neighbour's button at the header's end (FBuddy's fan panel in a window ≤ 1200 px, S5 §2.5): our room shrinks
      // by it, «•••» and the button both stay.
      await callFansly('setStatus', a.group, 1, 20);
      await column(620);
      await browser.execute(() => {
        const button = document.createElement('div');
        button.className = 'neighbour-header-button';
        button.style.cssText = 'flex:0 0 auto;width:28px;height:28px;margin-left:8px;border-radius:50%;background:#7c5cff';
        document.querySelector('app-messages-conversation-route > .message-content-header')?.append(button);
      });
      await s.wait(300);
      await step(s, fits, 'neighbour-620');
      await browser.execute(() => document.querySelector('.neighbour-header-button')?.remove());
      // A neighbour's node right after the contact block, in the row with the avatar: it counts too.
      await browser.execute(() => {
        const badge = document.createElement('div');
        badge.className = 'neighbour-header-button';
        badge.style.cssText = 'flex:0 0 auto;width:60px;height:20px;margin-left:8px;border-radius:10px;background:#7c5cff';
        document.querySelector('app-messages-conversation-route > .message-content-header .message-content-header-contact')?.after(badge);
      });
      await s.wait(300);
      await step(s, fits, 'neighbour-row-620');
      await browser.execute(() => document.querySelector('.neighbour-header-button')?.remove());
      // The light theme most chatters work in, at the chatter's case.
      await callFansly('setTheme', 'bright');
      await callFansly('setStatus', a.group, 1, 20);
      await column(620);
      await s.wait(400);
      await step(s, fits, 'hour-620-light');
      await column(900);
      await step(s, fits, 'hour-900-light');
      // A click on «📅» in a cramped header: the date it reveals is wider, and the item under the pointer keeps its
      // place while others give way (it never hides under the cursor).
      await callFansly('setTheme', 'dark');
      await column(620);
      await s.wait(300);
      const registration = $('[data-host="header-slot"][data-header-order="20"]');
      await registration.shadow$('.cg-reg__button').click();
      await browser.waitUntil(async () => registration.shadow$('.cg-reg__value').isExisting(), { timeout: 15_000, timeoutMsg: 'no date revealed' });
      await s.wait(400);
      await step(s, fits, 'registration-620');
    } finally {
      writeFileSync(join(s.out, 'fit.json'), `${JSON.stringify(fits, null, 2)}\n`);
    }
    await column(0);
  },
  { sites: ['fansly'] },
);
