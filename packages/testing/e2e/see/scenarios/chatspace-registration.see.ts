// «Регистрация» on OnlyFans (2026-12-05, hub #1562; the owner: as on Fansly, a button in ChatSpace's chat header revealed
// by a click, and the row of the fan panel at once): after the chat's length in ChatSpace's conversation header, from
// the same read of the open chat. The stand's fans by the fake hub (data.ts standRegistration): the first chat the day
// OnlyFans told («14.03.2023 · 3 года»), then its row in the fan panel with no click; a fresh fan the hub holds no
// message of (no length badge, the button still there) estimated within a day either side («≈ …»); an older account
// estimated by its month («≈ март 2017»); an early one «до 02.09.2016»; one the hub cannot tell («Дата неизвестна»).
// Then back to the first: the click forgotten, the date again at once. ChatSpace's light theme, then the dark one.
// `registration.json` — what the tab reported of each (its probe).

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { $, browser } from '@wdio/globals';

import { STAND_IDS } from '../../../src/stand/dataset';
import { PAGE } from '../../../src/scenarios/hub';
import { callStand } from '../../support/stand';
import { around, scenario, type Box, type See } from '../kit';

const HEADER = '[data-stand-conversation-header]';
const ACTIONS = `${HEADER} .conversation-header__actions`;
const NOTES = '[data-host="header-slot"][data-header-order="10"]';
const LENGTH = '[data-host="header-slot"][data-header-order="20"]';
const SLOT = '[data-host="header-slot"][data-header-order="30"]';
/** a3 is blocked on the stand: a8 has the same kind of registration (its id's last digit). */
const { a1, a2, a8, a4, a5 } = STAND_IDS.fans;

const box = (node: Element): Box => {
  const { x, y, width, height } = node.getBoundingClientRect();
  return { x, y, width, height };
};

/** What «Регистрация» shows now: its state (`data-registration`), or null — no slot. */
async function state(): Promise<string | null> {
  const host = $(SLOT);
  if (!(await host.isExisting())) return null;
  const [node] = await host.shadow$$('.cg-reg').getElements();
  return node === undefined ? null : ((await browser.execute((el: Element) => el.getAttribute('data-registration'), node as unknown as Element)) as string | null);
}

async function waitState(value: string): Promise<void> {
  await browser.waitUntil(async () => (await state()) === value, { timeout: 30_000, interval: 200, timeoutMsg: `«Регистрация» is not «${value}»: ${String(await state())}` });
}

/** A box inside the slot's own root (closed: WebDriver reaches into it). */
async function rectIn(slot: string, selector: string): Promise<Box | null> {
  const host = $(slot);
  if (!(await host.isExisting())) return null;
  const [node] = await host.shadow$$(selector).getElements();
  return node === undefined ? null : ((await browser.execute(box, node as unknown as Element)) as Box);
}

/** The header's right part: ChatSpace's own buttons, «Заметки», the length and «Регистрация». */
async function shoot(s: See, name: string): Promise<void> {
  const boxes = [await s.rect('page', ACTIONS), await s.rect('page', NOTES), await rectIn(LENGTH, '.cg-cl'), await rectIn(SLOT, '.cg-reg')];
  await s.shot(name, { clip: around(boxes, [12, 16, 14, 16]) });
}

/** What the shown value says: its text and its hint. */
async function shown(): Promise<{ text: string; title: string | null } | null> {
  const [node] = await $(SLOT).shadow$$('.cg-reg__value').getElements();
  if (node === undefined) return null;
  return (await browser.execute((el: Element) => ({ text: el.textContent ?? '', title: el.getAttribute('title') }), node as unknown as Element)) as { text: string; title: string | null };
}

async function reveal(): Promise<void> {
  await $(SLOT).shadow$('.cg-reg__button').click();
}

const facts: Record<string, unknown>[] = [];
async function note(s: See, fan: string): Promise<void> {
  const report = (await s.report()) as unknown as Record<string, unknown> | null;
  const value = await shown();
  facts.push({ fan, probe: report?.['registration'] ?? null, shown: value });
  console.log(`cg-see registration ${fan}: ${JSON.stringify(value)}`);
}

scenario(
  'chatspace-registration',
  async (s) => {
    await s.ready();
    await callStand('setTheme', 'light');
    // The first chat: the length badge and «Регистрация» after it, a button until a click.
    await waitState('idle');
    await browser.waitUntil(async () => $(LENGTH).isExisting(), { timeout: 30_000, timeoutMsg: 'no length badge' });
    await s.wait(400);
    await s.shot('header', { clip: around([await s.rect('page', HEADER)], 8) });
    await shoot(s, 'button');
    await reveal();
    await waitState('shown');
    await s.wait(300);
    await shoot(s, 'exact');
    // The note's picture: the whole header with the date shown.
    await s.shot('header-shown', { file: 'note-header', clip: around([await s.rect('page', HEADER)], 8) });
    await note(s, a1);

    // The fan panel shows the row at once: no click there.
    await s.leaveField();
    await s.keys(']');
    await s.see('panel', 'Регистрация');
    await s.wait(400);
    await s.shot('fan-panel');
    // The note's second picture: the panel's head down to its «Регистрация» row.
    await s.shot('fan-panel-row', { file: 'note-fan-panel', clip: around([await s.rect('panel', '.cg-fp__head'), await s.rect('panel', '.cg-fp__kv--flush')], [4, 8, 12, 0]) });
    await s.closeAll();

    // A fresh fan the hub holds no message of: no length badge, «Регистрация» still there, estimated.
    await s.openChat(a2);
    await waitState('idle');
    await s.wait(1_500);
    console.log(`cg-see fresh fan length badge: ${String(await $(LENGTH).isExisting())}`);
    await shoot(s, 'fresh-button');
    await reveal();
    await waitState('shown');
    await s.wait(300);
    await shoot(s, 'fresh-estimate');
    await note(s, a2);

    // An older account estimated within weeks: its month.
    await s.openChat(a8);
    await waitState('idle');
    await reveal();
    await waitState('shown');
    await s.wait(300);
    await shoot(s, 'month-estimate');
    await note(s, a8);

    // An early account below every known one.
    await s.openChat(a4);
    await waitState('idle');
    await reveal();
    await waitState('shown');
    await s.wait(300);
    await shoot(s, 'early');
    await note(s, a4);

    // One the hub cannot tell.
    await s.openChat(a5);
    await waitState('idle');
    await reveal();
    await waitState('unknown');
    await s.wait(300);
    await shoot(s, 'unknown');
    facts.push({ fan: a5, probe: ((await s.report()) as unknown as Record<string, unknown> | null)?.['registration'] ?? null });

    // Back to the first: the click forgotten; a click shows the date at once (the tab kept the answer).
    await s.openChat(a1);
    await waitState('idle');
    await callStand('setTheme', 'dark');
    await reveal();
    await waitState('shown');
    await s.wait(400);
    await shoot(s, 'exact-dark');
    writeFileSync(join(s.out, 'registration.json'), `${JSON.stringify(facts, null, 2)}\n`);
  },
  {
    sites: ['chatspace'],
    viewport: { width: 1440, height: 1000 },
    before: async ({ hub }) => {
      await hub.command({ op: 'config', patch: { pageFlags: { [PAGE]: { notes: true } } } });
      const DAY = 24 * 60 * 60_000;
      await hub.command({ op: 'chatLength', pageLabel: PAGE, fanRef: a1, messages: 428, firstMessageAt: new Date(Date.now() - 97 * DAY).toISOString(), approximate: true });
    },
  },
);
