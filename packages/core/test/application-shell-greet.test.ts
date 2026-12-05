// The tab's cards of a greeting reminder across tabs (2026-12-06; the owner: «Hi» pressed in one tab, the same fan's
// toast still hung in the other, and «Назад» lived only in Fansly). A reminder Hi'd, closed or greeted elsewhere goes
// from this tab (`greet.withdraw`), but never the card of a handed-over «Hi» — in either order of the two — nor a
// greeting «Hi» writes into this tab's own toast. Closing a reminder here tells the other tabs. A «Hi» that moved this
// very tab to another account brings the card «Вы в аккаунте …», seen at once; its «Назад» removes it only once back.

import { describe, expect, it } from 'vitest';

import { type BackgroundToast, type ChatRef, type GreetFrom } from '@cg/contracts';
import { fanHandle } from '@cg/core/application/boards';
import { createShellController, greetNewcomer, type GreetArrival, type GreetRun } from '@cg/core/application/shell';
import { type GreetHereState } from '@cg/core/application/newcomers';
import { createI18n } from '@cg/core/domain/i18n';

import { FakeClock } from './support/clock';
import { NOW_MS, uuid } from './support/world';

const i18n = createI18n({ language: 'ru', now: () => NOW_MS, timeZone: 'Europe/Moscow' });
const PAGE = 11;
const FAN = '5005';
const OTHER_FAN = '6006';
const FROM: GreetFrom = { tabSessionId: uuid(0xf1), pageId: 13, pageLabel: 'model-two-fansly' };
const fanChat: ChatRef = { host: 'chatspace', hostAccountId: '1002', platformFanId: FAN };

/** A reminder's toast about the fan, as the background sends it. */
const reminder = (n: number, fanRef = FAN, over: Partial<NonNullable<BackgroundToast['greet']>> = {}): BackgroundToast => ({
  toastId: uuid(n),
  kind: 'info',
  scope: `greet.${String(PAGE)}.${fanRef}`,
  fanLabel: 'Ann',
  greet: { pageId: PAGE, fanRef, username: 'ann_new', since: new Date(NOW_MS - 4 * 60_000).toISOString(), ...over },
});

function setup(options: { readonly back?: boolean | Error; readonly here?: (handle: string) => GreetHereState | null } = {}) {
  const clock = new FakeClock(NOW_MS);
  let emit: (payload: { readonly toast: BackgroundToast }) => void = () => undefined;
  let withdraw: (greet: { readonly pageId: number; readonly fanRef: string }) => void = () => undefined;
  let arrivalListener: (sentTo: ChatRef | null) => void = () => undefined;
  let onScreen: ChatRef | null = null;
  const dismissed: string[] = [];
  const backs: GreetFrom[] = [];
  const runs = new Map<string, GreetRun>();
  let ids = 0x500;
  const shell = createShellController({
    rpc: {
      onEvent: (_type, listener) => {
        emit = listener;
        return () => undefined;
      },
    },
    i18n,
    clock,
    uuid: () => uuid((ids += 1)),
    tab: {
      reload: () => undefined,
      reloadSurface: () => false,
      greetBack: (from) => {
        backs.push(from);
        return options.back instanceof Error ? Promise.reject(options.back) : Promise.resolve(options.back ?? true);
      },
      greetDismiss: (greet, reason) => dismissed.push(`${String(greet.pageId)}:${greet.fanRef}:${reason}`),
    },
    ...(options.here === undefined ? {} : { greetHere: { state: options.here, subscribe: () => () => undefined } }),
    arrival: {
      run: (handle) => runs.get(handle) ?? null,
      chatOnScreen: () => onScreen,
      isPageFan: (chat, pageId, fanRef) => pageId === PAGE && chat.platformFanId === fanRef,
      subscribe: (listener) => {
        arrivalListener = listener;
        return () => undefined;
      },
    },
    withdrawals: {
      subscribe: (listener) => {
        withdraw = listener;
        return () => undefined;
      },
    },
  });
  shell.subscribe({ of: 'toasts' }, () => undefined);
  const toasts = () => shell.getSnapshot({ of: 'toasts' }).toasts;
  return {
    shell,
    toasts,
    dismissed,
    backs,
    show: (toast: BackgroundToast) => emit({ toast }),
    withdraw: (fanRef = FAN) => withdraw({ pageId: PAGE, fanRef }),
    route: (chat: ChatRef | null) => {
      onScreen = chat;
      arrivalListener(null);
    },
    setScreen: (chat: ChatRef | null) => (onScreen = chat),
  };
}

const arrival = (over: Partial<GreetArrival> = {}): GreetArrival => ({ pageId: PAGE, fanRef: FAN, pageLabel: 'model-one', from: FROM, ...over });

describe('a reminder withdrawn from this tab (2026-12-06)', () => {
  it('its passive toast goes; another fan’s stays', () => {
    const t = setup();
    t.show(reminder(1));
    t.show(reminder(2, OTHER_FAN, {}));
    expect(t.toasts()).toHaveLength(2);
    t.withdraw();
    expect(t.toasts().map((toast) => toast.id)).toEqual([uuid(2)]);
  });

  it('the card of a handed-over «Hi» stays, whichever came first: the card, then the withdrawal…', () => {
    const t = setup();
    t.show(reminder(1));
    t.shell.arrive(arrival());
    t.withdraw();
    expect(t.toasts().map((toast) => toast.title)).toEqual(['Вы во вкладке model-one']);
  });

  it('…or the withdrawal, then the card (with the fan as the other tab showed them)', () => {
    const t = setup();
    t.show(reminder(1));
    t.withdraw();
    expect(t.toasts()).toEqual([]);
    t.shell.arrive(arrival({ fan: { label: 'Ann', username: 'ann_new', avatarUrl: null, since: null } }));
    expect(t.toasts().map((toast) => [toast.title, toast.greet?.name])).toEqual([['Вы во вкладке model-one', 'Ann']]);
    t.withdraw();
    expect(t.toasts()).toHaveLength(1);
  });

  it('a greeting «Hi» writes into this tab’s own toast stays: it is this tab’s work', () => {
    const handle = fanHandle('newcomers', PAGE, FAN);
    const t = setup({ here: (asked) => (asked === handle ? { s: 'writing', text: null, code: null, send: null, open: null } : null) });
    t.show(reminder(1));
    t.withdraw();
    expect(t.toasts()).toHaveLength(1);
  });
});

describe('a reminder closed here tells the other tabs (2026-12-06)', () => {
  it('«Позже» / × of a reminder: `dismissed`; the close of a card or another toast: nothing', async () => {
    const t = setup();
    t.show(reminder(1));
    await t.shell.dispatch({ type: 'DismissToast', toastId: uuid(1) });
    expect(t.dismissed).toEqual([`${String(PAGE)}:${FAN}:dismissed`]);
    t.shell.arrive(arrival());
    const card = t.toasts()[0]?.id ?? '';
    await t.shell.dispatch({ type: 'DismissToast', toastId: card });
    t.show({ toastId: uuid(3), kind: 'success', scope: 'op.ready', fanLabel: 'Ann', feature: 'reply' });
    await t.shell.dispatch({ type: 'DismissToast', toastId: uuid(3) });
    expect(t.dismissed).toHaveLength(1);
  });
});

describe('the card of a «Hi» that moved this very tab to another account (2026-12-06)', () => {
  it('says «Вы в аккаунте …» with the fan as the pressed reminder showed them, and is seen at once: the next chat takes it away', () => {
    const t = setup();
    t.show(reminder(1, FAN, { pageLabel: 'model-one', sameTab: true }));
    // The click: the reminder goes, the route moves to the fan's chat, then the card comes.
    void t.shell.dispatch(greetNewcomer(PAGE, FAN));
    expect(t.toasts()).toEqual([]);
    t.setScreen(fanChat);
    t.shell.arrive(arrival({ from: { ...FROM, tabSessionId: uuid(0xaa), pageId: 12, pageLabel: 'model-one-vip' }, sameTab: true }));
    const [card] = t.toasts();
    expect(card?.title).toBe('Вы в аккаунте model-one');
    expect(card?.greet).toMatchObject({ name: 'Ann', handle: 'ann_new', arrived: { page: 'model-one', from: 'model-one-vip' } });
    expect(card?.actions.map((action) => action.action.type)).toEqual(['GreetBack']);
    // Seen at once: the person opens another chat, the card goes.
    t.route({ ...fanChat, platformFanId: OTHER_FAN });
    expect(t.toasts()).toEqual([]);
  });

  it('«Назад» removes the card only once it got there; a refusal or a failure keeps it and its «Назад»', async () => {
    for (const back of [false, new Error('port closed')]) {
      const t = setup({ back });
      t.shell.arrive(arrival());
      const id = t.toasts()[0]?.id ?? '';
      expect(await t.shell.dispatch({ type: 'GreetBack', toastId: id })).toMatchObject({ ok: true, outcome: 'noop' });
      expect(t.backs).toEqual([FROM]);
      expect(t.toasts().map((toast) => toast.id)).toEqual([id]);
    }
    const t = setup({ back: true });
    t.shell.arrive(arrival());
    const id = t.toasts()[0]?.id ?? '';
    expect(await t.shell.dispatch({ type: 'GreetBack', toastId: id })).toMatchObject({ ok: true, outcome: 'opened' });
    expect(t.toasts()).toEqual([]);
  });
});
