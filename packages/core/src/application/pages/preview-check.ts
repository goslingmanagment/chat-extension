// «Проверить превью» of «Диагностика» (E1a): what the page's own probe of the two servers and the ChatSpace tab's reads
// come to, in the person's words. Pure. The probe pictures are the CDN's public ones, the tab's reads are outcomes and
// steps: nothing here knows an address or a picture.

import { type PhotoReadFact, type PhotoSizeStep } from '@cg/contracts/previews';
import { type Msg, type PreviewCheckVM } from '@cg/contracts/vm';

import { button, msg, type PagesModel } from './model';
import { type PreviewCheckResult } from './ports';

const isCut = (read: PhotoReadFact): boolean => read.outcome === 'stall_mid_body' || read.outcome === 'truncated_eof';

/** Between how many kilobytes a body stopped. */
const KB_STEPS: Readonly<Record<PhotoSizeStep, string>> = { '0': '0', '<4k': '0-4', '4-16k': '4-16', '16-32k': '16-32', '32-64k': '32-64', '64-256k': '64-256', '256k-1M': '256-1024', '>1M': '1024+' };

function tabLine(tab: PreviewCheckResult['tab']): Msg {
  if (tab === null || tab.state === 'no-answer') return msg('settings.diagnostics.previews.tabSilent');
  if (tab.state === 'no-tab') return msg('settings.diagnostics.previews.tabNone');
  if (tab.reads.length === 0) return msg('settings.diagnostics.previews.tabEmpty');
  const ok = tab.reads.filter((read) => read.outcome === 'ok_eof').length;
  const cut = tab.reads.find(isCut);
  const counts = { ok, n: tab.reads.length };
  return cut === undefined ? msg('settings.diagnostics.previews.tabReads', counts) : msg('settings.diagnostics.previews.tabCut', { ...counts, kb: KB_STEPS[cut.size] });
}

/** What was found, the worst first. «Сейчас» in the good answer matters: the CDN's addresses change by the minute. */
export function previewCheckResult(found: PreviewCheckResult): NonNullable<PreviewCheckVM['result']> {
  const { previews, site, tab } = found;
  const reads = tab?.reads ?? [];
  const verdict: Pick<NonNullable<PreviewCheckVM['result']>, 'tone' | 'title'> =
    previews.ended === 'stall' || reads.some(isCut)
      ? { tone: 'bad', title: msg('settings.diagnostics.previews.cut') }
      : previews.ended === 'error' && site.ended !== 'ok'
        ? { tone: 'warn', title: msg('settings.diagnostics.previews.offline') }
        : previews.ended === 'error'
          ? { tone: 'bad', title: msg('settings.diagnostics.previews.blocked') }
          : reads.some((read) => read.outcome !== 'ok_eof')
            ? { tone: 'warn', title: msg('settings.diagnostics.previews.partly') }
            : { tone: 'ok', title: msg('settings.diagnostics.previews.ok') };
  return {
    ...verdict,
    lines: [
      msg('settings.diagnostics.previews.server', { ok: previews.loaded, n: previews.asked }),
      msg('settings.diagnostics.previews.site', { ok: site.loaded, n: site.asked }),
      tabLine(tab),
    ],
  };
}

export function previewCheckVm(model: Pick<PagesModel, 'previewCheck'>): PreviewCheckVM | null {
  const check = model.previewCheck;
  if (check === null) return null;
  return { check: button('settings.diagnostics.previews.check', { type: 'CheckPreviews' }), running: check.running, result: check.found === null ? null : previewCheckResult(check.found) };
}
