// «Hi» of a greeting reminder's toast, the old way (2026-10-24; 2026-10-26, the owner: «жму, он чето грузит, открывает
// всех, прогружает, потом генерирует — это неудобно и долго»): no window and no list — the fan's chat opens at once,
// the dock's own Hi writes one greeting there, and it goes into the site's field for the person's own send. Each step
// rides the click's deferred greet grant (action-gate.ts, `afterGreet`): the navigation, the generation, the insert —
// never a send. A fan of another model goes to a tab of that model (`greetElsewhere`). A fan somebody wrote to meanwhile
// (the owner: «если один нажал на hi и там месага уже есть — ошибка "кто-то уже поприветствовал его" и чат открылся»)
// gets no greeting in the field: the toast says «Кто-то уже поприветствовал …», the chat is open already. A person who
// went on to another chat meanwhile keeps the greeting in the dock of the fan's chat.
//
// 2026-12-05 (one ChatSpace tab works two pages of a model): a fan of the other page this tab's ChatSpace has loaded —
// the route moves to that page's account, and nothing is written for the fan before the boards are bound to that page.
// Its own module so the steps can be checked without the whole of the boards (controllers.ts `startBoards`).

import type { CgCode } from '@cg/contracts/errors';
import type { HostPort } from '@cg/contracts/host';
import type { ChatRef } from '@cg/contracts/ids';
import { OP_TIMEOUTS } from '@cg/contracts/limits';
import type { OpState } from '@cg/contracts/ops';
import type { ActionReceipt, I18n, TargetHandle, ToastPort, UiAction } from '@cg/contracts/vm';
import type { AppRouter } from '@cg/core/application';
import { greetToastScope, type ChatNavigator, type FanHandle, type PageContextPort } from '@cg/core/application/boards';
import type { GreetChat, GreetedChat, NewcomersController } from '@cg/core/application/newcomers';
import type { GreetRun } from '@cg/core/application/shell';

import type { GestureGate } from './action-gate';
import { chatOnScreen } from './client';

/** A greeting reminder's «Hi» (2026-10-26): the fan's chat it opened becomes the dock's within this long, or Hi is the person's. */
export const GREET_CHAT_READY_MS = 15_000;
/** …and its greeting is written within this long, or it stays in the dock for the person to put in. */
const GREET_RESULT_WAIT_MS = OP_TIMEOUTS.hi.maxMs + 15_000;

/** An old-way «Hi» as it goes: how it ends, the fan's name and chat once known. */
export interface GreetRunNow {
  s: GreetRun['s'];
  name: string | null;
  chat: ChatRef | null;
}

export interface GreetStepsDeps {
  readonly newcomers: Pick<NewcomersController, 'greetElsewhere' | 'greetChat' | 'greetedNow'>;
  readonly navigator: Pick<ChatNavigator, 'open' | 'openOnPage'>;
  readonly context: Pick<PageContextPort, 'current' | 'subscribe'>;
  readonly parseFanHandle: (handle: string) => FanHandle | null;
  readonly dock: {
    readyFor(chat: ChatRef, ms: number): Promise<TargetHandle | null>;
    fanName(chat: ChatRef): string | null;
    ended(opId: string, ms: number): Promise<Exclude<OpState, 'admitted' | 'requesting' | 'streaming'> | null>;
  };
  readonly router: Pick<AppRouter, 'dispatch'>;
  readonly gate: Pick<GestureGate, 'afterGreet'>;
  readonly host: Pick<HostPort, 'current'>;
  readonly clock: { now(): number; setTimer(ms: number, fn: () => void): number; clearTimer(handle: unknown): void };
  readonly toasts: Pick<ToastPort, 'show'>;
  readonly i18n: Pick<I18n, 't'>;
  /** «Новые»'s window closes: the person is taken to the fan's chat. */
  readonly closeList: () => void;
  /** How the run goes, for the card of a handed-over Hi. */
  readonly ran: (handle: string, run: GreetRun) => void;
  /** A refusal said by a toast of its own. */
  readonly notify: (code: CgCode, scope: string) => void;
}

export interface GreetSteps {
  /** The steps of one «Hi»; `run` says how it went as it goes. */
  steps(handle: string, run: GreetRunNow): Promise<ActionReceipt>;
  /** The boards are gone: a wait for their page ends now, unanswered. */
  dispose(): void;
}

export function createGreetSteps(deps: GreetStepsDeps): GreetSteps {
  const { newcomers, navigator, context, dock, router, gate, host, clock, toasts } = deps;
  /** Waits for the boards' page still running: each ends `false` with the boards. */
  const waits = new Set<(bound: boolean) => void>();
  let disposed = false;

  const as = (receipt: ActionReceipt): ActionReceipt => ({ ...receipt, type: 'GreetNewcomer' });
  const opened: ActionReceipt = { ok: true, type: 'GreetNewcomer', outcome: 'opened' };
  // Said by a toast of its own: the reminder's toast is gone with the click.
  const failed = (code: CgCode): ActionReceipt => {
    deps.notify(code, 'greet.open');
    return { ok: true, type: 'GreetNewcomer', outcome: 'noop' };
  };
  const noTab = (): ActionReceipt => {
    toasts.show({ kind: 'warning', code: null, scope: 'greet.handover', title: { key: 'toast.greetNoTab' }, body: { key: 'toast.greetNoTabBody' } });
    return { ok: true, type: 'GreetNewcomer', outcome: 'noop' };
  };

  /** The reminder's fan is of a page other than the one bound here. */
  function otherPage(handle: string): boolean {
    const fan = deps.parseFanHandle(handle);
    return fan !== null && fan.source === 'newcomers' && fan.pageId !== context.current().binding?.pageId;
  }

  /** The boards are bound to the page, ready, within `ms` (the route moved to its account); false — not in time, or gone. */
  function boundTo(pageId: number, ms: number): Promise<boolean> {
    const bound = (): boolean => {
      const state = context.current();
      return state.phase === 'ready' && state.binding?.pageId === pageId;
    };
    if (disposed) return Promise.resolve(false);
    if (bound()) return Promise.resolve(true);
    return new Promise((resolve) => {
      const finish = (value: boolean): void => {
        waits.delete(finish);
        clock.clearTimer(timer);
        off();
        resolve(value);
      };
      waits.add(finish);
      const timer = clock.setTimer(ms, () => finish(bound()));
      const off = context.subscribe(() => {
        if (bound()) finish(true);
      });
    });
  }

  /**
   * Somebody wrote to the reminder's fan already: the Hi stops and its sheet goes — nothing to put into the field —, the
   * chat is open with what they were sent, and the toast says why (in the place of the page's fan's reminder).
   */
  async function greetedAlready(handle: string, greeted: GreetedChat, opId: string): Promise<ActionReceipt> {
    await router.dispatch({ type: 'CancelGeneration', operationId: opId });
    await router.dispatch({ type: 'HideResult', operationId: opId });
    const fan = deps.parseFanHandle(handle);
    toasts.show({
      kind: 'warning',
      code: null,
      scope: fan === null ? `greet.${greeted.chat.platformFanId}` : greetToastScope(fan.pageId, fan.fanRef),
      // The dock's name of the fan, read now: the site draws its header a moment after the chat opens.
      title: { key: 'toast.greetedAlready', params: { fan: greeted.name ?? dock.fanName(greeted.chat) ?? deps.i18n.t('newcomers.col.fan') } },
      body: { key: 'toast.greetedAlreadyOpened' },
    });
    return opened;
  }

  /** The fan's chat: under the boards' account, or (2026-12-05) under the account of the fan's own page this tab has loaded. */
  const open = (target: GreetChat): ReturnType<ChatNavigator['open']> =>
    target.pageId === undefined ? navigator.open(target.chat, 'newcomers', ['newcomers'], target.conversationRef ?? undefined) : navigator.openOnPage(target.chat, target.pageId, 'newcomers', ['newcomers']);

  async function steps(handle: string, run: GreetRunNow): Promise<ActionReceipt> {
    const away = (await newcomers.greetElsewhere?.(handle, () => void gate.afterGreet('Navigate'))) ?? null;
    if (away !== null) return away ? opened : noTab();
    const target = (await newcomers.greetChat?.(handle)) ?? null;
    // A fan of another page this tab cannot reach (its account is not loaded here): never this page's «Новые» in its place.
    if (target === null && otherPage(handle)) return noTab();
    // No way to the fan's chat now (Fansly could not find or make it): «Новые» open, the fan is there for the person.
    if (target === null) return as(await router.dispatch({ type: 'Navigate', to: { kind: 'surface', surface: 'newcomers', open: true } } satisfies UiAction));
    run.name = target.name;
    run.chat = target.chat;
    deps.ran(handle, { s: 'writing', name: run.name });
    deps.closeList();
    gate.afterGreet('Navigate');
    const navigated = await open(target);
    if (navigated.state !== 'navigated') return failed(navigated.code);
    const until = clock.now() + GREET_CHAT_READY_MS;
    const dockHandle = await dock.readyFor(target.chat, GREET_CHAT_READY_MS);
    // The chat did not become the dock's in time (the person went on, the page is slow): the chat is open, Hi is theirs.
    if (dockHandle === null) return opened;
    // Nothing is written for the fan before the boards are the fan's page's too: whether somebody greeted them is read there.
    if (target.pageId !== undefined && !(await boundTo(target.pageId, Math.max(0, until - clock.now())))) return opened;
    run.name ??= dock.fanName(target.chat);
    gate.afterGreet('Generate');
    const started = await router.dispatch({ type: 'Generate', targetHandle: dockHandle, feature: 'hi', options: { variants: 1 } });
    // A refused start is the dock's to show (its sheet says why); a Hi already running there is the person's own.
    const opId = started.ok && started.outcome === 'started' ? started.opId : undefined;
    if (opId === undefined) return as(started);
    // Whether somebody wrote to the fan is asked while Hi writes: a «yes» stops it at once.
    const early = (newcomers.greetedNow?.(handle, target) ?? Promise.resolve(null)).catch(() => null);
    const first = await Promise.race([dock.ended(opId, GREET_RESULT_WAIT_MS), early.then((found) => found ?? new Promise<never>(() => undefined))]);
    if (first !== null && typeof first === 'object') {
      run.s = 'greeted';
      return greetedAlready(handle, first, opId);
    }
    if (first !== 'done') return as(started);
    // Asked again once it is written: the page has loaded the chat by now (Fansly), a colleague may have just written.
    const greeted = (await early) ?? (await newcomers.greetedNow?.(handle, target).catch(() => null)) ?? null;
    if (greeted !== null) {
      run.s = 'greeted';
      return greetedAlready(handle, greeted, opId);
    }
    if (!chatOnScreen(host.current().route, target.chat) || gate.afterGreet('InsertPart') !== null) return as(started);
    const inserted = await router.dispatch({ type: 'InsertPart', operationId: opId, variant: 0, part: 0 });
    // Б2 («в поле уже есть ваш текст») asks first: the greeting is not in the field until the person answers.
    if (inserted.ok && inserted.outcome === 'done') run.s = 'inserted';
    return as(inserted);
  }

  return {
    steps,
    dispose() {
      disposed = true;
      for (const finish of [...waits]) finish(false);
    },
  };
}
