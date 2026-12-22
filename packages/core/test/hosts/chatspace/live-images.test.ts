// The fan's newest photos on ChatSpace: a Reply, Fix or Coach start draws the photos of the fan's latest turn — their
// messages after the model's last personal one — and the request carries them only to a hub that lists
// `live-images-v1`.

import { describe, expect, it } from 'vitest';

import type { HostPort, OpenChatMessage, OpenChatPage } from '@cg/contracts/host';
import { liveImageRefsOf, livePpvOf, startPage } from '@cg/core/application/hosts/chatspace/ai';

const at = (minute: number): string => new Date(Date.UTC(2026, 9, 22, 6, minute)).toISOString();
const photo = (id: string) => ({ mediaId: id, url: `https://pw365.ompcdn.com/cdn/v1/of/m/${id}.jpg?exp=1&sig=2` });

function msg(id: string, direction: 'fan' | 'model', minute: number, extra: Partial<OpenChatMessage> = {}): OpenChatMessage {
  return { platformMessageId: id, direction, sentAt: at(minute), text: '', price: null, isFree: true, isOpened: null, mediaCount: 0, tip: false, automatic: false, ...extra };
}

const page = (items: OpenChatMessage[]): OpenChatPage => ({ capturedAt: at(30), items, hasMore: false, cursor: null });

describe('liveImageRefsOf', () => {
  it('takes the photos of the fan\'s latest turn, past a queued message, never what the model already answered', () => {
    const refs = liveImageRefsOf(page([
      msg('906', 'fan', 6, { text: 'like it?' }),
      msg('905', 'model', 5, { automatic: true, photos: [photo('50')] }),
      msg('904', 'fan', 4, { photos: [photo('40'), photo('41')] }),
      msg('903', 'model', 3, { text: 'hey' }),
      msg('902', 'fan', 2, { photos: [photo('20')] }),
    ]));
    expect(refs.map((ref) => [ref.platformMessageId, ref.mediaId])).toEqual([['904', '40'], ['904', '41']]);
    expect(refs[0]?.sentAt).toBe(at(4));
  });

  it('carries which rendition the address is of, for the count of reads that did not finish', () => {
    const refs = liveImageRefsOf(page([msg('901', 'fan', 1, { photos: [{ ...photo('10'), variant: 'full' }, photo('11')] })]));
    expect(refs.map((ref) => ref.variant)).toEqual(['full', 'unknown']);
  });

  it('keeps at most three, each media once', () => {
    const refs = liveImageRefsOf(page([
      msg('903', 'fan', 3, { photos: [photo('30'), photo('31')] }),
      msg('902', 'fan', 2, { photos: [photo('30'), photo('20'), photo('21')] }),
    ]));
    expect(refs.map((ref) => ref.mediaId)).toEqual(['30', '31', '20']);
  });
});

describe('startPage', () => {
  const chat = { host: 'chatspace' as const, hostAccountId: '1001', platformFanId: '2099' };
  const cached = page([msg('902', 'fan', 2, { photos: [photo('20')] }), msg('901', 'model', 1, { price: 25, isFree: false, isOpened: true, mediaCount: 1 })]);

  it('our API read late: the page as ChatSpace has it loaded, with its PPV state and photos', async () => {
    const host = { openChatMessages: () => new Promise(() => undefined), cachedChatMessages: () => Promise.resolve(cached) } as unknown as HostPort;
    const read = await startPage(host, chat, 50, 5);
    expect(read).toBe(cached);
    expect(livePpvOf(read as OpenChatPage)?.items).toEqual([{ platformMessageId: '901', priceUsd: 25, purchased: true }]);
    expect(liveImageRefsOf(read as OpenChatPage).map((ref) => ref.mediaId)).toEqual(['20']);
  });

  it('our API read in time wins; neither — none', async () => {
    const fresh = page([msg('903', 'fan', 3)]);
    const both = { openChatMessages: () => Promise.resolve({ ok: true, page: fresh, cached: false }), cachedChatMessages: () => Promise.resolve(cached) } as unknown as HostPort;
    expect(await startPage(both, chat, 50, 1000)).toBe(fresh);
    const none = { openChatMessages: () => Promise.resolve({ ok: false, reason: 'timeout', status: null }), cachedChatMessages: () => Promise.reject(new Error('gone')) } as unknown as HostPort;
    expect(await startPage(none, chat, 50, 1000)).toBeNull();
  });
});
