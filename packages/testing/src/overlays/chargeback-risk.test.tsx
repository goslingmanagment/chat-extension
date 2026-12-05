// hub 0454: «Был чарджбэк» / «Был возврат» where a chatter sees the fan. The fan panel (both sites): the red pill under
// the name, beside the site's own panel and with no money too, gone with a chat that has none. Fansly's chat header:
// the red chip alone when nothing else marks the fan, its card the latest one's day and where. No sum, no page's name,
// no long dash.

import { afterEach, describe, expect, it } from 'vitest';

import type { FanMarksClient, FanMarksView } from '@cg/contracts/fan-marks-fansly';
import { type ChargebackRiskVM, type MountSurfaceKind } from '@cg/contracts/vm';
import { FAN_MARKS_TEXTS } from '@cg/core/domain/hosts/fansly/i18n';
import { FAN_PANEL_STYLES, FanPanel } from '@cg/ui/fanpanel';
import { fanMarksSurface } from '@cg/ui/hosts/fansly/fan-marks';

import { type MountedKit, ctx, flush, mountSurface, scenarioOf, text } from '../dock/harness';
import { entry, fanPanel, views } from '../scenarios/app-client';

let kit: MountedKit | null = null;
afterEach(() => {
  kit?.unmount();
  kit = null;
});

const CHARGEBACKS: ChargebackRiskVM = { kind: 'chargeback', count: 2, onThisPageCount: 1, onOtherPages: true, lastAt: '2026-11-19T22:30:00.000Z' };
const REFUND: ChargebackRiskVM = { kind: 'refund', count: 1, onThisPageCount: 0, onOtherPages: true, lastAt: null };

/** The pill's own words (its card's text is a hidden description inside it). */
const label = (node: Element | null): string => text(node).replace(text(node?.querySelector('[hidden]')), '').trim();
const hint = (node: Element | null): string => text(node?.querySelector('[hidden]'));

describe('the fan panel', () => {
  it('beside the site’s own panel and with no money known: the pill under the name, «×2», the day and where in its card', () => {
    kit = mountSurface(FanPanel, scenarioOf([entry({ of: 'fan-panel' }, fanPanel(ctx, views.ready(), { besideHostPanel: true, spent: null, chargebackRisk: CHARGEBACKS }))]), 'fan-panel', [FAN_PANEL_STYLES]);
    const pill = kit.$('.cg-fp__head [data-cg-chargeback-risk]');
    expect(pill?.getAttribute('data-cg-chargeback-risk')).toBe('chargeback');
    expect(label(pill)).toBe('Был чарджбэк ×2');
    // Moscow's day: 20.11, not the UTC 19.11.
    expect(hint(pill)).toBe('Последний: 20.11.2026 · на этой странице: 1 · есть на другой странице');
    expect(kit.$('.cg-fp__hero')).toBeNull();
    for (const words of [label(pill), hint(pill)]) expect(words).not.toMatch(/[—$]/);
  });

  it('a known zero of money: the pill and «трат нет»; one refund elsewhere: «Был возврат», no count, no day it does not know', () => {
    kit = mountSurface(FanPanel, scenarioOf([entry({ of: 'fan-panel' }, fanPanel(ctx, views.ready(), { spent: { total: 0, period30: null, byKind: [] }, chargebackRisk: REFUND }))]), 'fan-panel', [FAN_PANEL_STYLES]);
    const pill = kit.$('[data-cg-chargeback-risk]');
    expect(label(pill)).toBe('Был возврат');
    expect(hint(pill)).toBe('на этой странице: 0 · есть на другой странице');
    expect(text(kit.$('.cg-fp__none'))).toBe('трат нет');
  });

  it('another chat with none: the pill goes with the first one', async () => {
    const steps = [{ label: 'another chat', at: 10, views: [entry({ of: 'fan-panel' }, fanPanel(ctx, views.ready()))] }];
    kit = mountSurface(FanPanel, scenarioOf([entry({ of: 'fan-panel' }, fanPanel(ctx, views.ready(), { chargebackRisk: CHARGEBACKS }))], { steps }), 'fan-panel', [FAN_PANEL_STYLES]);
    expect(kit.$('[data-cg-chargeback-risk]')).not.toBeNull();
    await flush(() => kit?.client.goTo(0));
    expect(kit.$('[data-cg-chargeback-risk]')).toBeNull();
  });

  it('no pill without the hub’s word', () => {
    kit = mountSurface(FanPanel, scenarioOf([entry({ of: 'fan-panel' }, fanPanel(ctx, views.ready()))]), 'fan-panel', [FAN_PANEL_STYLES]);
    expect(kit.$('[data-cg-chargeback-risk]')).toBeNull();
  });
});

describe('[host:fansly] the chat header', () => {
  const NONE: FanMarksView = { lists: null, posts: [], otherPages: [], gone: null, chargebackRisk: null };
  const clientOf = (view: FanMarksView): FanMarksClient => ({ view: () => view, subscribe: () => () => undefined });
  const mountMarks = (view: FanMarksView): MountedKit => {
    const surface = fanMarksSurface(clientOf(view), FAN_MARKS_TEXTS);
    return mountSurface(surface.view, scenarioOf([]), 'header-slot' as MountSurfaceKind, surface.styles ?? []);
  };

  it('the red chip alone when nothing else marks the fan; a click pins its card: the day and where, no sum', async () => {
    kit = mountMarks({ ...NONE, chargebackRisk: CHARGEBACKS });
    expect(kit.$('.cg-fm')?.getAttribute('data-fan-marks')).toBe('chargeback');
    const chip = kit.$('[data-fan-mark="chargeback"]');
    expect(text(chip)).toBe('Был чарджбэк ×2');
    expect(kit.$$('[data-fan-mark]')).toHaveLength(1);
    await flush(() => chip?.click());
    const card = kit.$('[data-fan-marks-card="chargeback"]');
    expect(card?.getAttribute('aria-label')).toBe('Был чарджбэк ×2');
    expect([...(card?.querySelectorAll('p') ?? [])].map((line) => text(line))).toEqual(['Был чарджбэк ×2', 'Последний: 20.11.2026 · на этой странице: 1 · есть на другой странице']);
    expect(text(card)).not.toMatch(/[—$]/);
  });

  it('first, before the other marks; nothing at all when no mark applies', () => {
    kit = mountMarks({ ...NONE, chargebackRisk: REFUND, gone: { state: 'blocked', since: null, checkedAt: '2026-11-20T10:00:00.000Z', local: false } });
    expect(kit.$$('[data-fan-mark]').map((mark) => mark.getAttribute('data-fan-mark'))).toEqual(['chargeback', 'gone']);
    expect(text(kit.$('[data-fan-mark="chargeback"]'))).toBe('Был возврат');
    kit.unmount();
    kit = mountMarks(NONE);
    expect(kit.$('.cg-fm')).toBeNull();
  });
});
