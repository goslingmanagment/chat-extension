// A greeting reminder's «Hi» in a ChatSpace tab, the old way (tab/greet-steps.ts), for a fan of the other page this tab
// has loaded (2026-12-05): nothing is written for the fan until the boards are that page's, and a fan of a page this tab
// cannot reach is said so — never this page's «Новые» in its place.

import type { ActionReceipt, UiAction } from '@cg/contracts/vm';
import type { ChatRef } from '@cg/contracts/ids';
import type { HubBinding } from '@cg/contracts';
import type { PageContextState } from '@cg/core/application/boards';
import { describe, expect, it, vi } from 'vitest';

import { createGreetSteps, type GreetRunNow, type GreetStepsDeps } from '../src/composition/tab/greet-steps.ts';

const ONE = 11;
const VIP = 12;
const FAN = '2010';
const VIP_CHAT: ChatRef = { host: 'chatspace', hostAccountId: '1002', platformFanId: FAN };
const bindingOf = (pageId: number, hostAccountId: string): HubBinding => ({ hubOrigin: 'https://hub.test', principalId: 1, loginEpoch: 1, host: 'chatspace', hostAccountId, platform: 'onlyfans', platformAccountId: '3003', pageId, pageLabel: `page-${pageId}`, bindingRevision: 1 });

function setup(options: { readonly target?: 'vip' | 'none' } = {}) {
  let state = { phase: 'ready', binding: bindingOf(ONE, '1001') } as unknown as PageContextState;
  const listeners = new Set<(next: PageContextState) => void>();
  const timers = new Map<number, () => void>();
  let timer = 0;
  const dispatched: UiAction['type'][] = [];
  const shown: string[] = [];
  const dispatch = vi.fn((action: UiAction): Promise<ActionReceipt> => {
    dispatched.push(action.type);
    return Promise.resolve((action.type === 'Generate' ? { ok: true, type: 'Generate', outcome: 'started', opId: 'op-1' } : { ok: true, type: action.type, outcome: 'done' }) as ActionReceipt);
  });
  const deps: GreetStepsDeps = {
    newcomers: {
      greetElsewhere: () => Promise.resolve(null),
      greetChat: () => Promise.resolve(options.target === 'none' ? null : { chat: VIP_CHAT, conversationRef: null, name: null, pageId: VIP }),
      greetedNow: () => Promise.resolve(null),
    },
    navigator: {
      open: () => Promise.resolve({ state: 'failed', code: 'CG-CONTEXT-CHANGED', insert: null }),
      openOnPage: () => Promise.resolve({ state: 'navigated', insert: null } as never),
    },
    context: {
      current: () => state,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
    parseFanHandle: (handle) => {
      const [source, pageId, fanRef] = handle.split(':');
      return source === 'newcomers' && fanRef !== undefined ? { source: 'newcomers', pageId: Number(pageId), fanRef } : null;
    },
    dock: { readyFor: () => Promise.resolve('dock:chat'), fanName: () => null, ended: () => Promise.resolve('done') },
    router: { dispatch },
    gate: { afterGreet: () => null },
    host: { current: () => ({ route: { chat: VIP_CHAT } }) as never },
    clock: {
      now: () => 0,
      setTimer: (_ms, fn) => {
        timer += 1;
        timers.set(timer, fn);
        return timer;
      },
      clearTimer: (handle) => void timers.delete(handle as number),
    },
    toasts: {
      show: (request) => {
        shown.push(String((request.title as { key: string }).key));
        return 'toast-1';
      },
    },
    i18n: { t: () => 'fan' },
    closeList: () => undefined,
    ran: () => undefined,
    notify: (code) => void shown.push(code),
  };
  const steps = createGreetSteps(deps);
  const run = (): GreetRunNow => ({ s: 'idle', name: null, chat: null });
  return {
    steps,
    run,
    dispatched,
    shown,
    timers,
    /** The boards follow the route to the page. */
    bind(pageId: number, hostAccountId: string) {
      state = { phase: 'ready', binding: bindingOf(pageId, hostAccountId) } as unknown as PageContextState;
      for (const listener of [...listeners]) listener(state);
    },
  };
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
};

describe('«Hi» of a reminder about the other page this ChatSpace tab has loaded (2026-12-05)', () => {
  it('writes the greeting once the boards are the fan’s page: Generate, then the field', async () => {
    const t = setup();
    const going = t.steps.steps(`newcomers:${VIP}:${FAN}`, t.run());
    await flush();
    expect(t.dispatched).toEqual([]);
    t.bind(VIP, '1002');
    expect(await going).toMatchObject({ ok: true });
    expect(t.dispatched).toEqual(['Generate', 'InsertPart']);
    expect(t.timers.size).toBe(0);
  });

  it('the boards never follow in time: the chat is open, nothing is generated', async () => {
    const t = setup();
    const going = t.steps.steps(`newcomers:${VIP}:${FAN}`, t.run());
    await flush();
    expect(t.timers.size).toBe(1);
    for (const fire of [...t.timers.values()]) fire();
    expect(await going).toEqual({ ok: true, type: 'GreetNewcomer', outcome: 'opened' });
    expect(t.dispatched).not.toContain('Generate');
  });

  it('the boards go away while it waits: the wait ends at once, nothing is generated, no timer stays', async () => {
    const t = setup();
    const going = t.steps.steps(`newcomers:${VIP}:${FAN}`, t.run());
    await flush();
    t.steps.dispose();
    expect(await going).toEqual({ ok: true, type: 'GreetNewcomer', outcome: 'opened' });
    expect(t.timers.size).toBe(0);
    expect(t.dispatched).not.toContain('Generate');
  });

  it('a fan of a page this tab cannot reach: «Не нашли вкладку», never this page’s «Новые»', async () => {
    const t = setup({ target: 'none' });
    expect(await t.steps.steps(`newcomers:${VIP}:${FAN}`, t.run())).toEqual({ ok: true, type: 'GreetNewcomer', outcome: 'noop' });
    expect(t.shown).toEqual(['toast.greetNoTab']);
    expect(t.dispatched).toEqual([]);
  });
});
