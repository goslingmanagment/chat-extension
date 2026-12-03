import { describe, expect, it } from 'vitest';

import { frameRequestAllowed, reportPulseOf } from './index';

describe('frameRequestAllowed: what a Workboard frame may ask of Hub with the device token', () => {
  it('lets everything under the board\'s prefix through, and the claim answer, and me', () => {
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports')).toBe(true);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/current')).toBe(true);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports?limit=20&cursor=abc')).toBe(true);
    expect(frameRequestAllowed('report', 'PUT', '/api/v1/shift-reports/42/lines/981337562090745305')).toBe(true);
    // A new operation of the board passes without a release of the extension: the token's profile is the boundary.
    expect(frameRequestAllowed('report', 'POST', '/api/v1/shift-reports/42/some-new-step')).toBe(true);
    expect(frameRequestAllowed('report', 'DELETE', '/api/v1/shift-reports/42/asks/7')).toBe(true);
    expect(frameRequestAllowed('report', 'POST', '/api/v1/sale-claims/7/answer')).toBe(true);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/auth/me')).toBe(true);
  });

  it('refuses the rest, a path that hides a step out, another host, a method of none', () => {
    expect(frameRequestAllowed('report', 'POST', '/api/v1/auth/me')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/auth/devices')).toBe(false);
    expect(frameRequestAllowed('report', 'POST', '/api/v1/auth/password')).toBe(false);
    expect(frameRequestAllowed('report', 'POST', '/api/v1/client/sale-sightings')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reportsx')).toBe(false);
    expect(frameRequestAllowed('report', 'POST', '/api/v1/sale-claims/abc/answer')).toBe(false);
    expect(frameRequestAllowed('report', 'POST', '/api/v1/sale-claims/7/decide')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/../auth/devices')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/./current')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/%2e%2e/auth/devices')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports//current')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', 'https://evil.example/api/v1/shift-reports/current')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '//evil.example/api/v1/shift-reports/current')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/current?x=1#y')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/current?a=1?b')).toBe(false);
    expect(frameRequestAllowed('report', 'PATCH', '/api/v1/shift-reports/current')).toBe(false);
    expect(frameRequestAllowed('nope' as 'report', 'GET', '/api/v1/shift-reports/current')).toBe(false);
  });

  it('passes a query as the SDK writes it (URLSearchParams): a space is `+`, `*` stays; never `#`, a space, a quote', () => {
    // «Mia Free» without a model slug: «Скопировать пост» of its model was refused (403) before.
    expect(frameRequestAllowed('report', 'POST', '/api/v1/shift-reports/41/post-copied?model=Mia+Free')).toBe(true);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/takers?pageLabel=Lora*VIP+2')).toBe(true);
    // Whatever a value holds, the SDK's query passes: every other character comes percent-encoded. This is
    // `new URLSearchParams({ pageLabel: ' !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~ Миа', transactionRef }).toString()`.
    const anything = 'pageLabel=+%21%22%23%24%25%26%27%28%29*%2B%2C-.%2F%3A%3B%3C%3D%3E%3F%40%5B%5C%5D%5E_%60%7B%7C%7D%7E+%D0%9C%D0%B8%D0%B0&transactionRef=981337562090745305';
    expect(frameRequestAllowed('customs', 'GET', `/api/v1/custom-orders/takers?${anything}`)).toBe(true);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/current?model=Mia Free')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/current?model="Mia"')).toBe(false);
    expect(frameRequestAllowed('report', 'GET', '/api/v1/shift-reports/current?model=Mia\'s')).toBe(false);
    // A page label of 120 Cyrillic letters (Hub's longest) is 720 characters encoded: it passes; past 2048 nothing does.
    expect(frameRequestAllowed('customs', 'GET', `/api/v1/custom-orders/takers?pageLabel=${'%D0%9C'.repeat(120)}&transactionRef=981337562090745305`)).toBe(true);
    expect(frameRequestAllowed('report', 'GET', `/api/v1/shift-reports/current?model=${'a'.repeat(2042)}`)).toBe(true);
    expect(frameRequestAllowed('report', 'GET', `/api/v1/shift-reports/current?model=${'a'.repeat(2043)}`)).toBe(false);
  });

  it('lets the fan panel\'s windows record one order or ask one question, and nothing of the board', () => {
    expect(frameRequestAllowed('custom', 'POST', '/api/v1/custom-orders')).toBe(true);
    // «Принял» of the form: the page's chatters, by the page («Mia Free»: `Mia+Free`).
    expect(frameRequestAllowed('custom', 'GET', '/api/v1/custom-orders/takers?pageLabel=Mia+Free')).toBe(true);
    expect(frameRequestAllowed('custom', 'GET', '/api/v1/auth/me')).toBe(true);
    expect(frameRequestAllowed('ask', 'POST', '/api/v1/team/questions')).toBe(true);
    expect(frameRequestAllowed('ask', 'GET', '/api/v1/auth/me')).toBe(true);
    // A step of an order, the board's list, another person's question: not these windows' matter.
    expect(frameRequestAllowed('custom', 'POST', '/api/v1/custom-orders/K-12')).toBe(false);
    expect(frameRequestAllowed('custom', 'GET', '/api/v1/custom-orders')).toBe(false);
    expect(frameRequestAllowed('custom', 'GET', '/api/v1/shift-reports/current')).toBe(false);
    expect(frameRequestAllowed('ask', 'GET', '/api/v1/team/questions')).toBe(false);
    expect(frameRequestAllowed('ask', 'POST', '/api/v1/team/questions/7/answer')).toBe(false);
    expect(frameRequestAllowed('ask', 'POST', '/api/v1/custom-orders')).toBe(false);
    expect(frameRequestAllowed('report', 'POST', '/api/v1/custom-orders')).toBe(false);
  });

  it('lets «Кастомы» read the board and its blocks, read and step an order by its code, and nothing else', () => {
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders')).toBe(true);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders?pageLabel=test-1')).toBe(true);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/done?days=30')).toBe(true);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/findings')).toBe(true);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/changes')).toBe(true);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/K-12')).toBe(true);
    expect(frameRequestAllowed('customs', 'POST', '/api/v1/custom-orders/K-12')).toBe(true);
    // «Принял» under an order's «Исправить» and on a finding: the page's chatters.
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/takers?pageLabel=test-1&transactionRef=981337562090745305')).toBe(true);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/auth/me')).toBe(true);
    // A finding's resolution (the password's), «Не кастом», a new order, the page list, the board's steps by another
    // name: not this screen's.
    expect(frameRequestAllowed('customs', 'POST', '/api/v1/custom-orders/findings/7')).toBe(false);
    expect(frameRequestAllowed('customs', 'POST', '/api/v1/custom-orders/sales/981337/dismiss')).toBe(false);
    expect(frameRequestAllowed('customs', 'POST', '/api/v1/custom-orders')).toBe(false);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/pages')).toBe(false);
    expect(frameRequestAllowed('customs', 'POST', '/api/v1/custom-orders/done')).toBe(false);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/12')).toBe(false);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/K-0')).toBe(false);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/k-12')).toBe(false);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/custom-orders/K-12/history')).toBe(false);
    expect(frameRequestAllowed('customs', 'DELETE', '/api/v1/custom-orders/K-12')).toBe(false);
    expect(frameRequestAllowed('customs', 'POST', '/api/v1/custom-orders/takers')).toBe(false);
    expect(frameRequestAllowed('customs', 'GET', '/api/v1/shift-reports/current')).toBe(false);
    // The forms keep their own: no order's step from «Записать кастом».
    expect(frameRequestAllowed('custom', 'GET', '/api/v1/custom-orders/K-12')).toBe(false);
  });
});

describe('reportPulseOf: the pulse read loosely', () => {
  it('is null without the right, for an older hub and for a wrong shape', () => {
    expect(reportPulseOf(undefined)).toBeNull();
    expect(reportPulseOf(null)).toBeNull();
    expect(reportPulseOf({ shiftId: 'x', phase: 'draft', needsMe: false })).toBeNull();
    expect(reportPulseOf({ shiftId: 12, phase: 'confirm', needsMe: true, extra: 1 })).toEqual({ shiftId: 12, phase: 'confirm', needsMe: true });
  });
});
