import { describe, expect, it } from 'vitest';

import { HealthCodeSchema } from '@cg/contracts/telemetry';
import { photoCounter } from './photo-health';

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
