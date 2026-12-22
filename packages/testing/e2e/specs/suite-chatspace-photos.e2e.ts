// Real Firefox MV3, the page's CORS and a host the add-on cannot access on its own.
// The stand serves PNG. The fake hub checks the JPEG markers before redacting all the bytes. The second part: how a body
// that does not arrive is told apart (E1a), and that nothing of a photo is in the file of «Скачать лог».
import type { PreviewDiagnostics } from '@cg/contracts/diagnostics';
import { browser, expect } from '@wdio/globals';

import { PILOT_CAPABILITIES } from '../../src/fake-hub/config';
import { callsTo } from '../../src/fake-hub/journal';
import { testBuildPage, useFakeHub } from '../support/fake-hub';
import { allowedE2eOrigins, useNetworkTrap } from '../support/network-trap';
import { pageRpc, waitForReport } from '../support/extension';
import { pressOurs } from '../support/ours';
import { grantedState } from '../support/permissions';
import { dockIs, startShift, type Shift } from '../support/shift';
import { callStand, STAND_IDS, standOrigin, standServer, waitForChatReady } from '../support/stand';

const account = STAND_IDS.accounts.a;
const { a1, a2, a4, a5, a6 } = STAND_IDS.fans;
const mediaOrigin = () => `http://media.localhost:${new URL(standOrigin()).port}`;

interface Body {
  readonly conversationRef: string;
  readonly draftMedia?: { readonly items: readonly { readonly image?: { readonly jpeg: boolean } }[] };
  readonly liveImages?: readonly { readonly platformMessageId: string; readonly jpeg: boolean }[];
}

describe('ChatSpace photos on an unprivileged cross-origin CDN', () => {
  const { trap } = useNetworkTrap(() => [...allowedE2eOrigins(), mediaOrigin()]);
  const { hub } = useFakeHub();
  let shift: Shift;

  before(async () => {
    await standServer.reset();
    const capabilities = [...new Set([...PILOT_CAPABILITIES, 'draft-media-v1', 'live-images-v1'])];
    await hub().command({ op: 'config', patch: { capabilities } });
    shift = await startShift(hub(), { chat: null });
    expect((await grantedState(standOrigin())).reaches).toBe(true);
    expect((await grantedState(`${mediaOrigin()}/photos/ok/live.png`)).reaches).toBe(false);
  });

  for (const [mode, fan] of [['ok', a1], ['cors-denied', a2], ['host-rejected', a4]] as const) {
    it(`${mode}: one Reply, draft and live JPEGs only when permitted, no second GET`, async () => {
      const cdn = mode === 'host-rejected' ? 'https://fixture.ompcdn.com.invalid' : 'https://fixture.ompcdn.com';
      const path = `/photos/${mode}/`;
      const message = await standServer.fanMessage(account, fan, 'New photo', `${cdn}${path}live.png`);
      await callStand('openChat', account, fan);
      await waitForChatReady(account, fan);
      const before = await dockIs((dock) => dock.status === 'ready' && dock.target?.endsWith(`:${fan}`) === true, 'the new chat');
      await callStand('draftPhoto', account, fan, `${cdn}${path}draft.png`);

      const at = await hub().mark();
      const since = await standServer.mark();
      await pressOurs('dock', '.cg-strip button', /^Reply/);
      const dock = await dockIs((value) => value.result?.state === 'done' && value.result.opId !== before.result?.opId, 'Reply with media', 20_000);
      const calls = callsTo((await hub().journal(at)).entries, 'aiFeatureStream');
      expect(calls).toHaveLength(1);
      const { body } = calls[0]!.request as { body: Body };
      expect(body.conversationRef).toBe(fan);
      expect(body.draftMedia?.items).toHaveLength(1);
      if (mode === 'ok') {
        expect(body.draftMedia?.items[0]?.image?.jpeg).toBe(true);
        expect(body.liveImages).toHaveLength(1);
        expect(body.liveImages?.[0]).toMatchObject({ platformMessageId: message, jpeg: true });
      } else {
        expect(body.draftMedia?.items[0]?.image).toBeUndefined();
        expect(body.liveImages).toBeUndefined();
        expect(dock.text).toContain('К запросу ИИ приложено 0 из 1 фото');
      }

      await trap().settle();
      const reads = (await standServer.journal(since)).entries.filter((entry) => entry.path?.startsWith('/photos/'));
      expect(reads.map((entry) => entry.path).sort()).toEqual(mode === 'host-rejected' ? [] : [`${path}draft.png`, `${path}live.png`]);
      for (const entry of reads) {
        expect(entry).toMatchObject({ origin: 'ours', method: 'GET', status: 200, detail: { requestOrigin: standOrigin(), referrer: false, credentials: false } });
      }
      // The trap also fails on a request to the lookalike or to the unmodified synthetic HTTPS host.
    });
  }

  it('a cut, a broken, a refused, an odd and a silent photo are told apart, and the Reply goes without them', async () => {
    const reads = async (): Promise<PreviewDiagnostics> => (await waitForReport((report) => report.previews !== undefined, 'the tab tells its reads')).previews as PreviewDiagnostics;
    const since = await reads();
    for (const [fan, modes] of [[a5, ['cut', 'broken', 'refused']], [a6, ['garbage', 'silent', 'ok']]] as const) {
      for (const mode of modes) await standServer.fanMessage(account, fan, `Photo ${mode}`, `https://fixture.ompcdn.com/photos/${mode}/live.png?exp=1&sig=private`);
      await callStand('openChat', account, fan);
      await waitForChatReady(account, fan);
      const before = await dockIs((dock) => dock.status === 'ready' && dock.target?.endsWith(`:${fan}`) === true, 'the new chat');
      const at = await hub().mark();
      await pressOurs('dock', '.cg-strip button', /^Reply/);
      await dockIs((value) => value.result?.state === 'done' && value.result.opId !== before.result?.opId, 'Reply with unreadable photos', 20_000);
      const { body } = callsTo((await hub().journal(at)).entries, 'aiFeatureStream')[0]!.request as { body: Body };
      expect(body.liveImages?.length ?? 0).toBe(fan === a6 ? 1 : 0);
    }
    const page = (await waitForReport((report) => (report.previews as PreviewDiagnostics | undefined)?.reads.timeout === since.reads.timeout + 1, 'the last read is told')).previews as PreviewDiagnostics;
    const added = Object.fromEntries(Object.entries(page.reads).map(([outcome, count]) => [outcome, count - since.reads[outcome as keyof typeof since.reads]]));
    expect(added).toEqual({ ok_eof: 1, stall_mid_body: 1, truncated_eof: 1, timeout: 1, http_error: 1, fetch_error: 0, decode_error: 1, too_large: 0 });
    expect(page.recent.find((read) => read.outcome === 'stall_mid_body')).toMatchObject({ variant: 'preview', httpStatus: 200, size: '4-16k', expected: '64-256k' });
    expect(page.recent.find((read) => read.outcome === 'http_error')).toMatchObject({ httpStatus: 403, size: '0' });

    // «Скачать лог», both files: no address of a photo, no signature, no id of a medium or a message.
    await shift.toPages();
    await browser.url(testBuildPage('options.html'));
    for (const format of ['json', 'txt'] as const) {
      const file = await pageRpc<{ readonly body: string }>('diagnostics.export', { format });
      if (!file.ok) throw new Error(`diagnostics.export: ${file.error.code}`);
      expect(file.payload.body).not.toMatch(/ompcdn\.com\/|sig=|exp=1|"(?:mediaId|platformMessageId)":(?!"\[redacted\]")/);
    }
    await shift.toStand();
  });
});
