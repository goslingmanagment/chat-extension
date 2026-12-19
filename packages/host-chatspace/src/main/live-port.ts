// The live port (live.ts): what the tap script answers for the bridge — the
// freshness checkpoint, the X8 send port and the flags (architecture.md
// §5.3, §6.7.5, §6.7.11) — and how the tap, the send port and the receipt
// observer are wired together. The runtime has checked each payload by hand
// against the contracts' shapes before it gets here (requests.ts).
//
// The send latch starts closed: nothing is sent until the isolated side says
// the `previewSend` flag is on, and it closes at once when the flag goes off
// (§6.7.11). `wsTap: false` is the «выключись» command of §6.8 п. 10.
// `attribution` (decision X48) starts off too: while it is on, every human send
// of the composer is followed to its receipt, not only a draft of ours. The
// flags also say who is signed in to the hub now (`signInEpoch`): a human send
// belongs to the sign-in its Send was pressed under, and one of another
// sign-in ends without an id (receipt.ts). Switched off, the tap stops the
// receipt observer with it.

import { type LiveHost, type LivePort, type Tap } from './live';
import { ERR_DISABLED } from '@cg/host-kit/main/protocol';
import { EVT_FAN_NOTES } from './protocol';
import { createReceipts, type installReceiptFetch } from './receipt';
import { type SendRequest } from './requests';
import { createSendPort } from './send-port';

export function createLivePort(win: Window & typeof globalThis, tap: Tap, host: LiveHost, switchOff: () => void, fetchTap: ReturnType<typeof installReceiptFetch>): LivePort {
  /** The local latch of the `previewSend` flag (§6.7.11). */
  let sendOn = false;
  /** The local latch of the hub's `send-attribution-v1` (decision X48): who sent each message is recorded. */
  let attributeOn = false;
  // The OnlyFans feed (hub #953) leaves MAIN through the bridge's never-coalesced events, for an OnlyFans account the
  // page has loaded: its creator names the page the background reports it for.
  tap.feed.connect({ creator: (acc) => host.account(acc)?.platformAccountId ?? null, post: host.post });
  const receipts = createReceipts(win, host, tap, fetchTap, () => attributeOn && tap.on());
  const port = createSendPort(host, tap, receipts, () => sendOn && tap.on());
  tap.connect({
    fact(fact, content) {
      // Metadata only: here the text of a message goes nowhere but to the receipt observer's comparison (the X8 fuse);
      // the OnlyFans feed takes it on its own way (feed.ts, `ofFeed` events).
      host.post('incoming', { ...fact });
      receipts.echo(fact, content);
    },
    coverage: (acc, state, reason) => host.post('coverage', { acc, state, reason }),
    changed: host.changed,
    members: host.members,
    fault: host.fault,
    // A fan's OnlyMonster notes changed: never coalesced, so another fan's word cannot hide the open fan's.
    notes: (acc, fan) => host.post(EVT_FAN_NOTES, { acc, fan }),
    // 2026-11-01: the socket's own state and ChatSpace's subscriptions, never coalesced (the always-on tab's report).
    socket: (state) => host.post('socket', { ...state, subscribed: [...state.subscribed] }),
    // «Выключись»: nothing watches the queue or the page's fetch for a send any more.
    off: receipts.dispose,
  });

  return {
    handle(t, payload) {
      if (t === 'flags') {
        sendOn = payload['previewSend'] === true;
        attributeOn = payload['attribution'] === true;
        // An older isolated side does not name the sign-in: what MAIN knows of it stays.
        const epoch = payload['signInEpoch'];
        if (epoch === null || typeof epoch === 'number') receipts.signIn(epoch);
        if (!payload['wsTap']) switchOff();
        // An older isolated side does not name the feed: it stays off, and its answer names none.
        tap.feed.latch(payload['ofFeed'] === true && tap.on());
        const feed = payload['ofFeed'] === undefined ? {} : { ofFeed: tap.feed.on() };
        return { wsTap: tap.on(), previewSend: sendOn && tap.on(), attribution: attributeOn && tap.on(), ...feed };
      }
      if (t === 'checkpoint') return tap.on() ? { ...tap.checkpoint(payload['acc'] as string, payload['fan'] as string), documentEpoch: host.epoch() } : ERR_DISABLED;
      const req = payload['req'] as SendRequest;
      return t === 'previewSendCommit' ? port.commit(req) : port.preflight(req);
    },
    sent: receipts.send,
    sync: tap.sync,
    anchor: tap.anchor,
  };
}
