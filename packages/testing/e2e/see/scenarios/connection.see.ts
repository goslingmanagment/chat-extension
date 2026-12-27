// connection: «Проверить связь» and the named reports (Track 2, wave E2): «Диагностика» with the check's verdict and
// «Отправить отчёт», the technical consent switched on by its switch, the card that asks about the named reports in the
// popup and in «Диагностика» with its example open, the switch on after «Включить»; then the hub goes away (its port
// is banned in this run's Firefox) and the popup's alert offers the check, whose press lands on the verdict.
// `connection-check.png` and `connection-reports.png` are the note's pictures (`--showcase`).

import { inChrome, setOptionalPermissionPrompts } from '../../support/background';
import { openOptions, openPopup, press, waitForOptions, waitForPopup } from '../../support/pages';
import { around, scenario, type See } from '../kit';

/** The hub's port refused by Firefox itself: every request to it ends as a request with no network does. */
async function hubGone(port: string | null): Promise<void> {
  await inChrome((driver) =>
    driver.executeScript(`const name = 'network.security.ports.banned'; if (arguments[0] === null) Services.prefs.clearUserPref(name); else Services.prefs.setStringPref(name, arguments[0]); return true;`, [port]),
  );
}

async function diagnostics(s: See, hash = 'diagnostics'): Promise<void> {
  await openOptions(hash);
  await waitForOptions((state) => state.section === 'diagnostics' && !state.loading && state.text.includes('Проверить связь'), '«Диагностика»');
  await s.wait(300);
}

async function verdict(s: See): Promise<void> {
  await s.browser.waitUntil(async () => s.browser.execute(() => !['none', 'running'].includes(document.querySelector('[data-pg-connection]')?.getAttribute('data-pg-connection') ?? 'none')), {
    timeout: 15_000,
    timeoutMsg: '«Проверить связь» gave no verdict',
  });
  await s.wait(300);
}

async function popup(s: See, name: string, afresh = false): Promise<void> {
  await openPopup();
  await waitForPopup((state) => state.view === 'ready' || state.view === 'error', 'the popup');
  if (afresh) {
    await press('Обновить статус');
    await waitForPopup((state) => state.verdict === 'attention', 'the popup that knows the hub is gone', 20_000);
  }
  await s.wait(700);
  const box = await s.rect('page', '.pg-popup');
  await s.shot(name, box === null ? {} : { clip: box });
}

/** The named rows of the section alone, as one picture. */
async function rows(s: See, file: string, anchors: readonly string[]): Promise<void> {
  const boxes = await Promise.all(anchors.map((anchor) => s.rect('page', `[data-pg-anchor="${anchor}"]`)));
  await s.shot(file, { file, clip: around(boxes, [4, 20, 0, 20]) });
}

scenario(
  'connection',
  async (s) => {
    await s.ready();
    await setOptionalPermissionPrompts(false);
    await s.toPages();
    await diagnostics(s);
    await s.shot('diagnostics');
    await press('Проверить связь');
    await verdict(s);
    await s.shot('checked');
    await press('Технические замеры');
    await waitForOptions((state) => state.text.includes('Не отправлять'), 'the question about the named reports');
    await press('Что будет в отчёте');
    await s.wait(300);
    await s.shot('ask');
    await rows(s, 'connection-reports', ['consent', 'reports']);
    await popup(s, 'popup-ask');
    await diagnostics(s);
    await waitForOptions((state) => state.text.includes('Не отправлять'), 'the question about the named reports');
    await press('Включить', '[data-pg-ask]');
    await waitForOptions((state) => state.text.includes('отчёты включены'), 'the named reports are on');
    await press('Проверить связь');
    await verdict(s);
    await s.shot('on');
    await press('Отправить отчёт');
    await waitForOptions((state) => state.text.includes('Отчёт отправлен'), 'the report is sent');
    await s.shot('sent');
    const port = new URL(s.hub.origin).port;
    await hubGone(port);
    try {
      await popup(s, 'popup-hub-gone', true);
      const before = await s.browser.getWindowHandles();
      await press('Проверить связь');
      // The popup opens «Диагностика» in a tab of its own, where the check starts by itself.
      await s.browser.waitUntil(async () => (await s.browser.getWindowHandles()).length > before.length, { timeout: 10_000, timeoutMsg: '«Проверить связь» opened no tab' });
      const tab = (await s.browser.getWindowHandles()).find((handle) => !before.includes(handle));
      if (tab === undefined) throw new Error('no new tab');
      await s.browser.switchToWindow(tab);
      await verdict(s);
      await s.shot('hub-gone');
      await rows(s, 'connection-check', ['connection', 'doctor']);
      await s.browser.closeWindow();
      await s.browser.switchToWindow(before[0] ?? '');
    } finally {
      await hubGone(null);
    }
    await s.toChat();
  },
  { sites: ['chatspace', 'fansly'] },
);
