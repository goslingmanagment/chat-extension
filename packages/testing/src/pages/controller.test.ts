// The page controllers of core (`createPagesClient`) over the scripted
// background: what the sign-in sends and keeps (§8.2), and that no secret
// reaches a page or the report for the team lead.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_SETTINGS, DOCTOR_PAGE_URL, type OptionsVM, type SettingsSection } from '@cg/contracts';

import { connectionFacts } from './background';
import { PAGES_NOW, pagesWorld, settle, signedOutState, workingState, type PagesWorld, type PagesWorldOptions } from './world';

let world: PagesWorld | null = null;
let clock = PAGES_NOW;

async function open(options: PagesWorldOptions = {}): Promise<PagesWorld> {
  world = pagesWorld({ now: () => clock, ...options });
  world.client.start();
  await settle();
  return world;
}

const options = <S extends SettingsSection>(w: PagesWorld, section: S): Readonly<OptionsVM<S>> => w.client.getSnapshot({ of: 'options', section });

beforeEach(() => {
  clock = PAGES_NOW;
  vi.useFakeTimers({ now: PAGES_NOW });
});
afterEach(() => {
  world?.client.dispose();
  world = null;
  vi.useRealTimers();
});

describe('options: «Статус»', () => {
  it('[ST-036] the report for the team lead: versions, rows, codes and times — no secret, no fan name', async () => {
    const w = await open();
    const receipt = await w.client.dispatch({ type: 'CopyReport', scope: 'status' });
    expect(receipt.ok).toBe(true);
    const report = w.browser.record.clipboard[0] ?? '';
    expect(report).toContain('ChatGoose 0.4.3');
    expect(report).not.toMatch(/synthetic-pass|password|token/i);
  });
});

describe('options: «Диагностика»', () => {
  it('«Проверить превью» asks both servers and the chat’s tab once, and says what each came to', async () => {
    const w = await open();
    const body = () => options(w, 'diagnostics').body?.previews;
    expect(body()).toMatchObject({ running: false, result: null });
    w.browser.probes.set('https://pw365.ompcdn.com', { asked: 6, loaded: 1, ended: 'stall' });
    w.state.previews = { state: 'done', reads: [{ outcome: 'stall_mid_body', variant: 'preview', httpStatus: 200, size: '16-32k', expected: '64-256k', firstByte: '<100', idle: '3000-10000', total: '3000-10000' }] };
    const first = w.client.dispatch({ type: 'CheckPreviews' });
    expect(body()?.running).toBe(true);
    expect(await w.client.dispatch({ type: 'CheckPreviews' })).toMatchObject({ ok: true, outcome: 'noop' });
    expect(await first).toMatchObject({ ok: true });
    expect(w.background.requests('previews.check')).toEqual([{}]);
    const result = body()?.result;
    expect([result?.tone, w.i18n.text(result!.title), ...(result?.lines ?? []).map((line) => w.i18n.text(line))]).toEqual([
      'bad', 'Превью сейчас обрываются на полпути', 'Сервер превью: пробных картинок дошло 1 из 6', 'Сервер ChatSpace: пробных картинок дошло 6 из 6', 'Превью из чата: до конца 0 из 1, обрыв на 16-32 КБ',
    ]);
  });

  it('«Скачать лог» of the popup names no site: its file is of every tab', async () => {
    const w = await open({ page: 'popup' });
    expect(await w.client.dispatch({ type: 'DownloadLog' })).toMatchObject({ ok: true });
    expect(w.background.requests('diagnostics.export')).toEqual([{ format: 'txt' }, { format: 'json' }]);
  });
});

describe('«Проверить связь» and the consents (E2)', () => {
  const REPORTS = { available: true, granted: false, answered: false, queued: 0 } as const;
  const words = (w: PagesWorld, line: { readonly key: string } | null | undefined): string | null => (line === null || line === undefined ? null : w.i18n.text(line as Parameters<typeof w.i18n.text>[0]));

  it('says in words what is wrong and the one thing to do; the previews are checked beside it; nothing is offered to send without the named consent', async () => {
    const w = await open();
    const body = () => options(w, 'diagnostics').body;
    const cases = [
      { silent: [], says: ['ok', 'Связь с хабом есть', null] },
      { silent: ['hub_api'], says: ['warn', 'До хаба есть путь, но сам он сейчас не работает', 'VPN ни при чём. Подождите пару минут и проверьте ещё раз.'] },
      { silent: ['hub_api', 'hub_site'], says: ['bad', 'До хаба нет пути, а другие адреса отвечают', 'Включите VPN, а если он уже включён, переподключите его и проверьте ещё раз.'] },
      { silent: ['hub_api', 'hub_site', 'diag_main', 'diag_spare'], says: ['bad', 'Не отвечает ни один адрес', 'Проверьте интернет и VPN на этом компьютере.'] },
    ] as const;
    for (const { silent, says } of cases) {
      w.state.connection = connectionFacts(clock, silent);
      expect(await w.client.dispatch({ type: 'CheckConnection' })).toMatchObject({ ok: true });
      await settle();
      const result = body()?.connection?.result;
      expect([result?.tone, words(w, result?.title), words(w, result?.advice)]).toEqual(says);
      expect(body()?.connection?.send).toBeNull();
    }
    expect(w.background.requests('previews.check')).toHaveLength(cases.length);
    expect(await w.client.dispatch({ type: 'SendConnectionCheck' })).toMatchObject({ ok: true, outcome: 'noop' });
    expect(w.background.requests('connectivity.send')).toEqual([]);
  });

  it('a link with the code of a hub that does not answer starts the check by itself, once; another code does not', async () => {
    const w = await open({ hash: '#diagnostics:CG-HUB-UNAVAILABLE' });
    expect(w.background.requests('connectivity.check')).toHaveLength(1);
    w.browser.go('#diagnostics:CG-HUB-URL');
    await settle();
    expect(w.background.requests('connectivity.check')).toHaveLength(1);
    w.browser.go('#diagnostics:CG-NETWORK');
    await settle();
    expect(w.background.requests('connectivity.check')).toHaveLength(2);
  });

  it('«Технические замеры» is a real switch: on asks Firefox inside the click, off takes it back, and the named reports cannot stand alone', async () => {
    const state = { ...workingState(), connectivity: { ...REPORTS } };
    const w = pagesWorld({ state, now: () => clock });
    world = w;
    w.browser.consent = false;
    w.client.start();
    await settle();
    const consents = () => options(w, 'diagnostics').body?.consents;
    expect(consents()).toMatchObject({ technical: { on: false }, connectivity: { on: false, ask: false } });
    expect(words(w, consents()?.connectivity?.reason)).toBe('Сначала включите «Технические замеры»');
    expect(await w.client.dispatch({ type: 'SetConsent', consent: 'connectivity', on: true })).toMatchObject({ ok: true, outcome: 'noop' });
    expect(w.background.requests('connectivity.consent')).toEqual([]);

    const on = w.client.dispatch({ type: 'SetConsent', consent: 'technical', on: true });
    // Before anything was awaited: Firefox shows its prompt only inside the click.
    expect(w.browser.record.consentRequests).toBe(1);
    await on;
    expect(consents()).toMatchObject({ technical: { on: true }, connectivity: { on: false, reason: null, ask: true } });

    await w.client.dispatch({ type: 'SetConsent', consent: 'connectivity', on: true });
    expect(consents()).toMatchObject({ connectivity: { on: true, ask: false } });
    expect(consents()?.connectivity?.example.map((line) => w.i18n.text(line))).toContain('Кто: chatter1');

    // Turned on both: a check may be sent, with its counts of the previews.
    await w.client.dispatch({ type: 'CheckConnection' });
    await settle();
    expect(await w.client.dispatch({ type: 'SendConnectionCheck' })).toMatchObject({ ok: true });
    expect(w.background.requests('connectivity.send')).toEqual([{ facts: connectionFacts(clock), previews: { ok: 6, cut: 0, failed: 0 } }]);
    expect(words(w, options(w, 'diagnostics').body?.connection?.send?.sent)).toBe('Отчёт отправлен с вашим логином');

    await w.client.dispatch({ type: 'SetConsent', consent: 'technical', on: false });
    expect(w.browser.record.consentRevokes).toBe(1);
    expect(consents()).toMatchObject({ technical: { on: false }, connectivity: { on: false } });
    expect(options(w, 'diagnostics').body?.connection?.send).toBeNull();
  });

  it('taking the named consent back leaves «Технические замеры» on', async () => {
    const w = await open({ state: { ...workingState(), connectivity: { ...REPORTS, granted: true, answered: true, queued: 2 } } });
    expect(options(w, 'diagnostics').body?.consents).toMatchObject({ technical: { on: true }, connectivity: { on: true, queued: 2 } });
    await w.client.dispatch({ type: 'SetConsent', consent: 'connectivity', on: false });
    expect(w.background.requests('connectivity.consent')).toEqual([{ granted: false }]);
    expect(options(w, 'diagnostics').body?.consents).toMatchObject({ technical: { on: true }, connectivity: { on: false, queued: 0, ask: false } });
    expect(w.browser.record.consentRevokes).toBe(0);
  });

  it('the popup asks about the named reports once, and only when nothing is to be fixed; a hub that takes none asks nothing', async () => {
    const popup = (w: PagesWorld) => w.client.getSnapshot({ of: 'popup' });
    const w = await open({ page: 'popup', state: { ...workingState(), connectivity: { ...REPORTS } } });
    expect(popup(w).verdict?.alerts).toEqual([]);
    expect(popup(w).ask).not.toBeNull();
    await w.client.dispatch({ type: 'SetConsent', consent: 'connectivity', on: false });
    expect(w.background.requests('connectivity.consent')).toEqual([{ granted: false }]);
    expect(popup(w).ask).toBeNull();
    w.client.dispose();
    expect(popup(await open({ page: 'popup' })).ask).toBeNull();
  });

  it('ChatGoose Doctor opens with the person’s ticket, or as its plain page when the hub gives none', async () => {
    const w = await open();
    await w.client.dispatch({ type: 'OpenDoctor' });
    w.state.doctorLink = 'https://diag.example.test/d/#ticket';
    await w.client.dispatch({ type: 'OpenDoctor' });
    // No way to the hub: the plain page at once, the hub is not asked.
    w.state.connection = connectionFacts(clock, ['hub_api', 'hub_site']);
    await w.client.dispatch({ type: 'CheckConnection' });
    await w.client.dispatch({ type: 'OpenDoctor' });
    expect(w.browser.record.links).toEqual([DOCTOR_PAGE_URL, 'https://diag.example.test/d/#ticket', DOCTOR_PAGE_URL]);
    expect(w.background.requests('connectivity.doctor')).toHaveLength(2);
  });
});

describe('options: the sign-in screen and «Аккаунт» (§8.2)', () => {
  it('[ST-046] signing in asks host access inside the click, sends the password once and keeps none of it', async () => {
    const w = pagesWorld({ state: signedOutState(), now: () => clock });
    world = w;
    w.browser.granted.delete(DEFAULT_SETTINGS.hub.baseUrl);
    w.client.start();
    await settle();
    const pending = w.client.dispatch({ type: 'SignIn', login: 'chatter1', password: 'synthetic-pass' });
    // Before anything was awaited: the permission prompt is already asked for.
    expect(w.browser.record.permissionRequests).toEqual([DEFAULT_SETTINGS.hub.baseUrl]);
    expect(options(w, 'account').signIn).toMatchObject({ busy: true, login: 'chatter1' });
    expect(await pending).toMatchObject({ ok: true });
    await settle();
    expect(w.background.requests('session.signIn')).toEqual([{ login: 'chatter1', password: '[14]' }]);
    expect(options(w, 'status').view.s).toBe('ready');
    expect(JSON.stringify(options(w, 'account'))).not.toContain('synthetic-pass');
  });

  it('[ST-046] wrong credentials stay on the form as CG-LOGIN-CREDENTIALS; refused host access never sends the sign-in', async () => {
    const w = await open({ state: signedOutState() });
    expect(await w.client.dispatch({ type: 'SignIn', login: 'chatter1', password: 'wrong' })).toMatchObject({ ok: false, code: 'CG-LOGIN-CREDENTIALS' });
    expect(options(w, 'account').signIn).toMatchObject({ busy: false, login: 'chatter1', error: { code: 'CG-LOGIN-CREDENTIALS' } });

    w.browser.granted.clear();
    w.browser.grantOnRequest = false;
    await w.client.dispatch({ type: 'RequestPermission', kind: 'hub-host' });
    const calls = w.background.requests('session.signIn').length;
    expect(await w.client.dispatch({ type: 'SignIn', login: 'chatter1', password: 'synthetic-pass' })).toMatchObject({ ok: false, code: 'CG-HUB-HOST-PERMISSION' });
    expect(w.background.requests('session.signIn')).toHaveLength(calls);
  });

  it('[ST-051] signing out clears the sign-in here; a revoke the hub did not confirm is said, not hidden', async () => {
    const w = await open();
    w.state.serverRevoked = null;
    const receipt = await w.client.dispatch({ type: 'SignOut' });
    expect(receipt).toMatchObject({ ok: false, code: 'CG-HUB-UNAVAILABLE' });
    const vm = options(w, 'status');
    expect(vm.view).toMatchObject({ s: 'forbidden', error: { code: 'CG-AUTH-REQUIRED' } });
    expect(vm.view.s === 'forbidden' ? vm.view.error.detail : undefined).toBeDefined();
    expect(vm.signIn).not.toBeNull();
  });
});

describe('options: what the mockup does not draw (parity rows)', () => {
  it('[ST-047] «Это устройство»: signed in or not, and a re-sign-in in place; nothing of the device secret reaches the page', async () => {
    const w = await open();
    const body = options(w, 'account').body;
    expect(body?.user).toEqual({ login: 'chatter1', role: 'chatter', deviceSince: null });
    expect(body?.signInAgain?.action).toEqual({ type: 'OpenSettings', route: { section: 'account', code: 'CG-AUTH-REQUIRED' } });
    // The page never asks for more than the identity: the session answer has no credential in it.
    expect(JSON.stringify(w.background.calls.filter((call) => call.type === 'session.get'))).not.toMatch(/secret|credential|password/i);
    expect(Object.keys(w.state.session ?? {}).sort()).toEqual(['epoch', 'hubOrigin', 'login', 'role', 'userId']);
  });
});

describe('popup: «Мои деньги» only for a person whose money Hub shows (products package R5)', () => {
  const ownMoney = (w: PagesWorld): unknown => (w.client.getSnapshot({ of: 'popup' }) as { ownMoney?: unknown }).ownMoney;

  it('shows the line when Hub says the person sees their own money', async () => {
    const w = await open({ page: 'popup', state: { ...workingState(clock), ownMoney: true } });
    expect(ownMoney(w)).toBe(true);
    expect(w.background.requests('session.ownMoney')).toHaveLength(1);
  });

  it('hides it when Hub says no, and when Hub does not say (an older Hub)', async () => {
    const off = await open({ page: 'popup', state: { ...workingState(clock), ownMoney: false } });
    expect(ownMoney(off)).toBe(false);
    off.client.dispose();
    const silent = await open({ page: 'popup', state: { ...workingState(clock), ownMoney: null } });
    expect(ownMoney(silent)).toBe(false);
  });
});
