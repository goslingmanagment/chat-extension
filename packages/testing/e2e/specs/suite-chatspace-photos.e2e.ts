// Real Firefox MV3, the page's CORS and a host the add-on cannot access on its own.
// The stand serves PNG. The fake hub checks the JPEG markers before redacting all the bytes.
import { expect } from '@wdio/globals';

import { PILOT_CAPABILITIES } from '../../src/fake-hub/config';
import { callsTo } from '../../src/fake-hub/journal';
import { useFakeHub } from '../support/fake-hub';
import { allowedE2eOrigins, useNetworkTrap } from '../support/network-trap';
import { pressOurs } from '../support/ours';
import { grantedState } from '../support/permissions';
import { dockIs, startShift } from '../support/shift';
import { callStand, STAND_IDS, standOrigin, standServer, waitForChatReady } from '../support/stand';

const account = STAND_IDS.accounts.a;
const { a1, a2, a4 } = STAND_IDS.fans;
const mediaOrigin = () => `http://media.localhost:${new URL(standOrigin()).port}`;

interface Body {
  readonly conversationRef: string;
  readonly draftMedia?: { readonly items: readonly { readonly image?: { readonly jpeg: boolean } }[] };
  readonly liveImages?: readonly { readonly platformMessageId: string; readonly jpeg: boolean }[];
}

describe('ChatSpace photos on an unprivileged cross-origin CDN', () => {
  const { trap } = useNetworkTrap(() => [...allowedE2eOrigins(), mediaOrigin()]);
  const { hub } = useFakeHub();

  before(async () => {
    await standServer.reset();
    const capabilities = [...new Set([...PILOT_CAPABILITIES, 'draft-media-v1', 'live-images-v1'])];
    await hub().command({ op: 'config', patch: { capabilities } });
    await startShift(hub(), { chat: null });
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
});
