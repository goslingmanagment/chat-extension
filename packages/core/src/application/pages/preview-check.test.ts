import { describe, expect, it } from 'vitest';

import type { PhotoReadFact } from '@cg/contracts/previews';

import { type ImageProbe, type PreviewCheckResult } from './ports';
import { previewCheckResult } from './preview-check';

const all: ImageProbe = { asked: 6, loaded: 6, ended: 'ok' };
const read = (outcome: PhotoReadFact['outcome'], size: PhotoReadFact['size'] = '64-256k'): PhotoReadFact => ({ outcome, variant: 'preview', httpStatus: 200, size, expected: null, firstByte: '<100', idle: null, total: '<100' });
const said = (over: Partial<PreviewCheckResult>) => {
  const result = previewCheckResult({ previews: all, site: all, tab: { state: 'done', reads: [read('ok_eof')] }, ...over });
  return [result.tone, result.title.key.replace('settings.diagnostics.previews.', ''), result.lines[2]?.key.replace('settings.diagnostics.previews.', ''), result.lines[2]?.params];
};

describe('«Проверить превью» in words', () => {
  it('good only when both the probe and the chat’s previews came whole', () => {
    expect(said({})).toEqual(['ok', 'ok', 'tabReads', { ok: 1, n: 1 }]);
    expect(said({ tab: { state: 'done', reads: [read('ok_eof'), read('timeout')] } })).toEqual(['warn', 'partly', 'tabReads', { ok: 1, n: 2 }]);
  });

  it('a hung probe or a cut read is a cut, with how much came', () => {
    expect(said({ previews: { asked: 6, loaded: 1, ended: 'stall' } })[1]).toBe('cut');
    expect(said({ tab: { state: 'done', reads: [read('ok_eof'), read('stall_mid_body', '16-32k')] } })).toEqual(['bad', 'cut', 'tabCut', { ok: 1, n: 2, kb: '16-32' }]);
  });

  it('tells a blocked server from no line at all, and a tab that could not be asked from previews that are fine', () => {
    const refused: ImageProbe = { asked: 6, loaded: 0, ended: 'error' };
    expect(said({ previews: refused })[1]).toBe('blocked');
    expect(said({ previews: refused, site: refused })[1]).toBe('offline');
    expect([said({ tab: { state: 'no-tab', reads: [] } })[2], said({ tab: { state: 'no-answer', reads: [] } })[2], said({ tab: null })[2], said({ tab: { state: 'done', reads: [] } })[2]]).toEqual(['tabNone', 'tabSilent', 'tabSilent', 'tabEmpty']);
  });
});
