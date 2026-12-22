import { describe, expect, it } from 'vitest';

import { PHOTO_READ_OUTCOMES, PHOTO_SIZE_STEPS, PHOTO_VARIANTS, PREVIEW_PAGE_OUTCOMES } from '@cg/contracts/previews';
import { HealthCodeSchema } from '@cg/contracts/telemetry';
import { PREVIEW_COUNTER_PREFIXES } from '@cg/contracts/telemetry';
import { photoCounter, photoCounters } from './photo-health';

describe('photo outcomes in client_health', () => {
  it('only emits a fixed counter, even in the presence of unrelated site fields', () => {
    for (const source of ['draft', 'live']) {
      for (const outcome of ['no_url', 'host_rejected', 'limit_skipped', 'read_failed', 'ok']) {
        const name = photoCounter({ source, outcome, name: 'site.value', count: 100, url: 'https://example.invalid' });
        expect(name).toBe(`photo.${source}.${outcome}`);
        expect(HealthCodeSchema.safeParse(name).success).toBe(true);
      }
    }
  });

  it('drops unrecognised values and inherited keys', () => {
    for (const value of ['constructor', '__proto__', 'toString', 'unknown', 'ok.other', 'https://example.invalid', 1, null]) {
      expect(photoCounter({ source: value, outcome: 'ok' })).toBeNull();
      expect(photoCounter({ source: 'draft', outcome: value })).toBeNull();
    }
    expect(photoCounter(undefined)).toBeNull();
  });
});

describe('previews to their last byte in client_health', () => {
  it('a read is counted by its end, its rendition and, when it was cut, by where', () => {
    const read = (detail: Record<string, string>) => photoCounters({ event: 'photo-read', detail });
    expect(read({ outcome: 'ok_eof', variant: 'preview', size: '64-256k' })).toEqual(['photo.read.ok_eof', 'photo.variant.preview.ok']);
    expect(read({ outcome: 'stall_mid_body', variant: 'preview', size: '4-16k' })).toEqual(['photo.read.stall_mid_body', 'photo.variant.preview.cut', 'photo.cut.le16k']);
    expect(read({ outcome: 'truncated_eof', variant: 'full', size: '256k-1M' })).toEqual(['photo.read.truncated_eof', 'photo.variant.full.cut', 'photo.cut.gt64k']);
    expect(read({ outcome: 'timeout', variant: 'unknown', size: '16-32k' })).toEqual(['photo.read.timeout', 'photo.variant.unknown.failed']);
    expect(photoCounters({ event: 'preview-page', detail: { outcome: 'stall' } })).toEqual(['preview.page.stall']);
  });

  it('every outcome, rendition and step has its name, each with a place of its own in a full report', () => {
    const names = [
      ...PHOTO_READ_OUTCOMES.flatMap((outcome) => PHOTO_VARIANTS.flatMap((variant) => PHOTO_SIZE_STEPS.flatMap((size) => photoCounters({ event: 'photo-read', detail: { outcome, variant, size } }) ?? []))),
      ...PREVIEW_PAGE_OUTCOMES.flatMap((outcome) => photoCounters({ event: 'preview-page', detail: { outcome } }) ?? []),
    ];
    expect(new Set(names).size).toBe(PHOTO_READ_OUTCOMES.length + PHOTO_VARIANTS.length * 3 + 4 + PREVIEW_PAGE_OUTCOMES.length);
    for (const name of names) {
      expect(HealthCodeSchema.safeParse(name).success).toBe(true);
      expect(PREVIEW_COUNTER_PREFIXES.some((prefix) => name.startsWith(prefix))).toBe(true);
    }
  });

  it('the page names nothing: an odd value counts nothing, another event is not a photo', () => {
    for (const odd of ['constructor', '__proto__', 'https://pw365.ompcdn.com/a.jpg?sig=private']) {
      expect(photoCounters({ event: 'photo-read', detail: { outcome: odd, variant: odd, size: odd } })).toEqual([]);
      expect(photoCounters({ event: 'photo-read', detail: { outcome: 'stall_mid_body', variant: odd, size: odd } })).toEqual(['photo.read.stall_mid_body']);
      expect(photoCounters({ event: 'preview-page', detail: { outcome: odd } })).toEqual([]);
    }
    expect(photoCounters({ event: 'mount' })).toBeNull();
  });
});
