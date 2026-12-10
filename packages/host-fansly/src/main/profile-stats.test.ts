// The legacy profile statistics fix (profile-stats.ts): the Direct rows of a bucket summed in the answer of
// `/it/amoie/stats`, and the address it reads. Synthetic series only: invented buckets, invented counts.

import { describe, expect, it, vi } from 'vitest';

import { FakeXMLHttpRequest, NETWORK } from '../testing/fake-page';
import { createProfileStatsFix, foldProfileSeries, isProfileStats } from './profile-stats';
import { RESPONSE_MAX_CHARS } from './protocol';
import { apiRest, classifyAddress } from './responses';

type Row = Record<string, unknown>;
const row = (type: unknown, views: unknown, uniqueViewers: unknown, interactionTime: unknown = 0): Row => ({ type, views, uniqueViewers, interactionTime });
const bucket = (timestamp: number, stats: unknown[]): Row => ({ timestamp, stats });
const answer = (points: unknown[], datapoints: unknown[] = []): Row => ({ success: true, response: { dataset: { profileDatapoints: points, datapoints }, aggregationData: { accounts: [] } } });
const pointsOf = (body: unknown): Array<{ timestamp: number; stats: Row[] }> => (body as { response: { dataset: { profileDatapoints: Array<{ timestamp: number; stats: Row[] }> } } }).response.dataset.profileDatapoints;
const T0 = 1_790_000_000_000;
const DAY = 86_400_000;

describe('[host:fansly] foldProfileSeries: the Direct rows of a bucket summed', () => {
  it('sums 10001 and 10011 into one 10001 row at the first one’s place, in either order', () => {
    const forward = answer([bucket(T0, [row(10000, 4, 3, 40), row(10001, 7, 5, 70), row(44001, 2, 2, 20), row(10011, 3, 2, 30)])]);
    const backward = answer([bucket(T0, [row(10000, 4, 3, 40), row(10011, 3, 2, 30), row(44001, 2, 2, 20), row(10001, 7, 5, 70)])]);
    expect(foldProfileSeries(forward)).toBe(true);
    expect(foldProfileSeries(backward)).toBe(true);
    // The interaction time is the first row's: the profile's charts draw none.
    expect(pointsOf(forward)[0]?.stats).toEqual([row(10000, 4, 3, 40), row(10001, 10, 7, 70), row(44001, 2, 2, 20)]);
    expect(pointsOf(backward)[0]?.stats).toEqual([row(10000, 4, 3, 40), row(10001, 10, 7, 30), row(44001, 2, 2, 20)]);
  });

  it('sums the old 1, 10001 and 10011 together', () => {
    const body = answer([bucket(T0, [row(1, 1, 1, 5), row(10001, 2, 2, 6), row(10011, 4, 3, 7)])]);
    expect(foldProfileSeries(body)).toBe(true);
    expect(pointsOf(body)[0]?.stats).toEqual([row(10001, 7, 6, 5)]);
  });

  it('leaves a bucket with one Direct row as it came, whichever code it has', () => {
    for (const type of [1, 10001, 10011]) {
      const body = answer([bucket(T0, [row(10000, 1, 1), row(type, 5, 4, 9)])]);
      const before = structuredClone(body);
      expect(foldProfileSeries(body)).toBe(false);
      expect(body).toEqual(before);
    }
  });

  it('leaves a bucket with the same Direct code twice as it came', () => {
    const body = answer([bucket(T0, [row(10001, 5, 4), row(10001, 2, 1), row(10011, 1, 1)])]);
    const before = structuredClone(body);
    expect(foldProfileSeries(body)).toBe(false);
    expect(body).toEqual(before);
  });

  it('leaves a bucket with a count that is not a safe non-negative integer as it came; the next bucket is still summed', () => {
    const bad: unknown[] = [Number.NaN, Number.POSITIVE_INFINITY, -1, 1.5, '3', null, undefined];
    for (const value of bad) {
      for (const field of ['views', 'uniqueViewers'] as const) {
        const broken = { ...row(10011, 1, 1), [field]: value };
        if (value === undefined) delete broken[field];
        const body = answer([bucket(T0, [row(10001, 5, 4), broken]), bucket(T0 + DAY, [row(10001, 2, 2), row(10011, 1, 1)])]);
        const first = structuredClone(pointsOf(body)[0]);
        expect(foldProfileSeries(body)).toBe(true);
        expect(pointsOf(body)[0]).toEqual(first);
        expect(pointsOf(body)[1]?.stats).toEqual([row(10001, 3, 3)]);
      }
    }
  });

  it('leaves a bucket whose sum would pass the safe integers as it came', () => {
    const body = answer([bucket(T0, [row(10001, Number.MAX_SAFE_INTEGER, 1), row(10011, 1, 1)]), bucket(T0 + DAY, [row(10001, 1, Number.MAX_SAFE_INTEGER), row(10011, 1, 1)])]);
    const before = structuredClone(body);
    expect(foldProfileSeries(body)).toBe(false);
    expect(body).toEqual(before);
  });

  it('keeps the first row’s interaction time and other fields, whatever the others carry', () => {
    const counts = answer([bucket(T0, [row(10001, 1, 1, 100), row(10011, 1, 1, 23)])]);
    expect(foldProfileSeries(counts)).toBe(true);
    expect(pointsOf(counts)[0]?.stats).toEqual([row(10001, 2, 2, 100)]);
    const notCount = answer([bucket(T0, [{ ...row(10011, 1, 1, null), extra: 'a' }, row(10001, 1, 1, 'x')])]);
    expect(foldProfileSeries(notCount)).toBe(true);
    expect(pointsOf(notCount)[0]?.stats).toEqual([{ ...row(10001, 2, 2, null), extra: 'a' }]);
  });

  it('keeps every other row (other sources, unknown codes) and the media’s datapoints as they were, in their order', () => {
    const others = [row(10000, 1, 1), row(10010, 2, 2), row(44001, 3, 3), row(44011, 4, 4), row(44031, 5, 5), row(99999, 6, 6), 'not a row', null];
    const media = [{ timestamp: T0, stats: [row(10001, 9, 9), row(10011, 9, 9)] }];
    const body = answer([bucket(T0, [others[0], row(10011, 1, 1), ...others.slice(1, 4), row(10001, 2, 2), ...others.slice(4)])], media);
    expect(foldProfileSeries(body)).toBe(true);
    expect(pointsOf(body)[0]?.stats).toEqual([others[0], row(10001, 3, 3), ...others.slice(1)]);
    expect((body as { response: { dataset: { datapoints: unknown } } }).response.dataset.datapoints).toEqual(media);
  });

  it('reads any envelope without throwing and changes nothing it does not know', () => {
    const bodies: unknown[] = [
      null,
      'text',
      [],
      { success: false, response: { dataset: { profileDatapoints: [bucket(T0, [row(10001, 1, 1), row(10011, 1, 1)])] } } },
      { success: true },
      { success: true, response: null },
      { success: true, response: { dataset: null } },
      { success: true, response: { dataset: { profileDatapoints: {} } } },
      answer([null, 'x', { timestamp: T0 }, { timestamp: T0, stats: {} }]),
    ];
    for (const body of bodies) {
      const before = structuredClone(body);
      expect(foldProfileSeries(body)).toBe(false);
      expect(body).toEqual(before);
    }
  });

  it('the page’s three readers: the bar is unchanged, both lines show the bucket’s sum after the fold, a second fold changes nothing', () => {
    const asDirect = (type: unknown): unknown => (type === 1 || type === 10011 ? 10001 : type);
    // The source bar: every row's views summed by its code.
    const bar = (body: unknown): Map<unknown, number> => {
      const sums = new Map<unknown, number>();
      for (const point of pointsOf(body)) for (const r of point.stats) sums.set(asDirect(r['type']), (sums.get(asDirect(r['type'])) ?? 0) + (r[`views`] as number));
      return sums;
    };
    // A line chart: one point a row, keyed by the bucket's time, so the last one of a time wins.
    const line = (body: unknown, field: 'views' | 'uniqueViewers'): Map<number, unknown> => {
      const points = new Map<number, unknown>();
      for (const point of pointsOf(body)) for (const r of point.stats) if (asDirect(r['type']) === 10001) points.set(point.timestamp, r[field]);
      return points;
    };
    const body = answer([bucket(T0, [row(10001, 6, 5), row(10011, 4, 3), row(10000, 2, 2)]), bucket(T0 + DAY, [row(10001, 3, 3)]), bucket(T0 + 2 * DAY, [row(10011, 2, 2), row(1, 1, 1)])]);
    const barBefore = bar(body);
    expect([...line(body, 'views')]).toEqual([[T0, 4], [T0 + DAY, 3], [T0 + 2 * DAY, 1]]);
    expect(foldProfileSeries(body)).toBe(true);
    expect(bar(body)).toEqual(barBefore);
    expect([...line(body, 'views')]).toEqual([[T0, 10], [T0 + DAY, 3], [T0 + 2 * DAY, 3]]);
    expect([...line(body, 'uniqueViewers')]).toEqual([[T0, 8], [T0 + DAY, 3], [T0 + 2 * DAY, 3]]);
    const once = structuredClone(body);
    expect(foldProfileSeries(body)).toBe(false);
    expect(body).toEqual(once);
  });
});

describe('[host:fansly] isProfileStats and apiRest: exactly the API’s /it/amoie/stats', () => {
  const origins = [...NETWORK.apiOrigins, 'http://localhost'];
  it('takes the path alone or with a query, on any API origin, with the stand’s port', () => {
    expect(isProfileStats('https://apiv3.fansly.com/api/v1/it/amoie/stats', origins)).toBe(true);
    expect(isProfileStats('https://apiv3.fansly.com/api/v1/it/amoie/stats?from=1&to=2&ngsw-bypass=true', origins)).toBe(true);
    expect(isProfileStats('http://localhost:8443/api/v1/it/amoie/stats?from=1', origins)).toBe(true);
  });
  it('refuses another origin, another path and the path inside another address’s query', () => {
    for (const url of [
      'https://elsewhere.example/api/v1/it/amoie/stats',
      'https://apiv3.fansly.com.elsewhere.example/api/v1/it/amoie/stats',
      'https://apiv3.fansly.com:elsewhere.example/api/v1/it/amoie/stats',
      'https://apiv3.fansly.com/api/v1/it/amoie/statsnew',
      'https://apiv3.fansly.com/api/v1/it/moie/stats',
      'https://apiv3.fansly.com/api/v1/it/amoie/stats/extra',
      'https://apiv3.fansly.com/api/v2/it/amoie/stats',
      'https://apiv3.fansly.com/api/v1/account/me?next=/api/v1/it/amoie/stats',
      '',
    ]) {
      expect(isProfileStats(url, origins), url).toBe(false);
    }
  });
  it('apiRest is the part after `/api/v1/`, as classifyAddress reads it', () => {
    expect(apiRest('https://apiv3.fansly.com/api/v1/it/amoie/stats?x=1', origins)).toBe('it/amoie/stats?x=1');
    expect(apiRest('http://localhost:8443/api/v1/account/me', origins)).toBe('account/me');
    expect(apiRest('https://mediav2.fansly.com/api/v1/media/upload/complete', origins)).toBe('media/upload/complete');
    expect(apiRest('https://apiv3.fansly.com/api/v2/account/me', origins)).toBeNull();
    expect(apiRest('https://elsewhere.example/api/v1/account/me', origins)).toBeNull();
    // The observer's table is the same: the statistics are an API answer it does not read.
    expect(classifyAddress('https://apiv3.fansly.com/api/v1/it/amoie/stats?x=1', origins)).toEqual({ kind: 'other', groupId: null });
    expect(classifyAddress('https://apiv3.fansly.com/api/v1/account/me', origins)).toEqual({ kind: 'me', groupId: null });
    expect(classifyAddress('https://elsewhere.example/api/v1/account/me', origins)).toBeNull();
  });
});

describe('[host:fansly] createProfileStatsFix: what it does with an answer it cannot read', () => {
  const STATS_URL = 'https://apiv3.fansly.com/api/v1/it/amoie/stats?from=1';
  const make = (): { fix: ReturnType<typeof createProfileStatsFix>; parse: ReturnType<typeof vi.fn> } => {
    const parse = vi.fn((text: string): unknown => JSON.parse(text));
    const fix = createProfileStatsFix(NETWORK.apiOrigins, {
      parse,
      stringify: (value) => JSON.stringify(value),
      listenOn: (target, type, listener) => {
        target.addEventListener(type, listener);
      },
      unlistenOn: (target, type, listener) => {
        target.removeEventListener(type, listener);
      },
      guard: (_site, fn) => (...args) => {
        fn(...args);
      },
      active: () => true,
    });
    return { fix, parse };
  };
  const answered = (body: string, url = STATS_URL): XMLHttpRequest => {
    const xhr = new FakeXMLHttpRequest();
    xhr.open('GET', url);
    // The answer without its events: what `load` finds.
    Object.assign(xhr, { responseURL: url, status: 200, readyState: 4, body });
    return xhr as unknown as XMLHttpRequest;
  };

  it('an empty answer, a damaged one, one without the series and one over RESPONSE_MAX_CHARS: no throw, no own response', () => {
    const { fix, parse } = make();
    const mixed = JSON.stringify(answer([bucket(T0, [row(10001, 1, 1), row(10011, 1, 1)])]));
    const oversized = `${mixed.slice(0, -1)},"pad":"${'x'.repeat(RESPONSE_MAX_CHARS)}"}`;
    for (const body of ['', '{', 'profileDatapoints', ')]}\'\n' + mixed, JSON.stringify({ success: true, response: {} }), oversized]) {
      const xhr = answered(body);
      expect(() => fix.load(xhr)).not.toThrow();
      expect(Reflect.getOwnPropertyDescriptor(xhr, 'response')).toBeUndefined();
    }
    // The over-long answer is never parsed.
    expect(parse.mock.calls.some(([text]) => (text as string).length > RESPONSE_MAX_CHARS)).toBe(false);
    // A readable one is folded: the same instance of the fix still works.
    const xhr = answered(mixed);
    fix.load(xhr);
    expect(JSON.parse(xhr.response as string)).toEqual(answer([bucket(T0, [row(10001, 2, 2)])]));
    fix.release(xhr);
    expect(Reflect.getOwnPropertyDescriptor(xhr, 'response')).toBeUndefined();
    expect(xhr.response).toBe(mixed);
  });

  it('another address: not parsed at all', () => {
    const { fix, parse } = make();
    const mixed = JSON.stringify(answer([bucket(T0, [row(10001, 1, 1), row(10011, 1, 1)])]));
    for (const url of ['https://apiv3.fansly.com/api/v1/it/amoie/statsnew', 'https://elsewhere.example/api/v1/it/amoie/stats', 'https://apiv3.fansly.com/api/v1/account/me']) {
      const xhr = answered(mixed, url);
      fix.load(xhr);
      expect(Reflect.getOwnPropertyDescriptor(xhr, 'response')).toBeUndefined();
    }
    expect(parse).not.toHaveBeenCalled();
  });
});
