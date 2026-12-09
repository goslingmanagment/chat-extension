// The receipt observer (architecture.md §6.6, §6.7.6): the second passive
// observer of MAIN, never a second write and never a request of our own.
//
// ChatSpace's queue returns a local id, not the result of the send, and its
// own echo matching compares plain text. The only exact link is the server's
// message id in the response of the native POST. To read it:
// - Only for the one synchronous stack of a queue call — ours (the X8 send),
//   or a human's composer send whose draft descends from our insert, or any
//   human composer send while the hub records who sent each message
//   (`attribution`, decision X48) — `fetch` of the page is replaced by an
//   observer. ChatSpace's HTTP client takes `globalThis.fetch` when it creates
//   the request, synchronously inside that call; right after the call
//   returned or threw the previous value is put back, if the global is still
//   ours — and for a human send once more at the end of the stack, should the
//   queue's action ever stop being synchronous.
// - A human send queued behind another (its entry still PENDING after the
//   call, or its account's queue already sending or holding a message that
//   waits: then no observer goes in on its own stack) has its request made
//   later, on the stack where the queue turns that entry SENDING. While such
//   sends wait, the queue's state is watched; at that turn the observer goes
//   in for that one stack, as above (never over another observer of ours),
//   and the first request that takes it puts the page's fetch back at once:
//   another account's queue turning on the same tick finds the page's own
//   function. Only a request that took it can give the receipt. An entry that
//   fails, goes away or is not SENDING before QUEUED_MS ran out (one timer
//   for the nearest deadline ends it even when the queue is silent), and one
//   pushed out by MAX_QUEUED newer ones, is a fact without a receipt.
// - The page's `fetch` has one owner here: observers of ours stand in its
//   place as a stack, each with what it found there, and leave it from the
//   innermost: one that ended never comes back into the page's place because
//   an inner one ended after it, and a function someone else put there stays.
// - A human send belongs to the person signed in to the hub when its Send was
//   pressed (the isolated side tells the session's epoch with the flags). When
//   another sign-in comes («Войти заново» in the same browser), every human
//   send still waiting for its turn, its response or its echo ends at once
//   without an id, and each fact carries the epoch it was pressed under: a
//   late echo never names a message for the next person (decision X48).
// - The observer passes EVERY call through to the previous function with the
//   same `this` and arguments and returns its result as is. It never calls
//   fetch on its own, never delays, repeats or changes a request or a
//   response, never touches headers or cookies. For the exact
//   `POST api/v0/accounts/{acc}/chats/{chat}/messages` of this send it keeps
//   one clone of the request (taken before its body is read) and one of the
//   response. The copies are read whole and judged only up to MAX_BODY
//   characters (a longer one is not ours to judge); a failure to read them
//   only costs our certainty.
// - Outcome: a 2xx with a message id is the receipt (`nativeAccepted`). A 401
//   is not an outcome (the native client refreshes its token and re-runs the
//   request outside the observer). `rejected` is only a proven final refusal:
//   an intercepted 4xx other than 401 after which the queue's entry is FAILED,
//   or Message Guard at the end of the chain (FAILED `blocked`). 5xx, network
//   failures, the native 30 s timeout, an entry that vanished (cancel, reset,
//   sign-out), a second or foreign POST through the observer, a text that is
//   not the one queued — `uncertain`, and nothing is ever sent again.
// - The echo is linked by id only: while a send is followed, the outgoing
//   ids seen for its chat are kept with it (an echo may come before the
//   response; other chats cannot push them out). The linked pair — the
//   receipt AND the outgoing echo with the same id, account and fan — is
//   what says `sentObserved` for X8 and what a human send's fact with a
//   message id means (§6.6 п. 4, TL-004): that fact goes out when the pair
//   is whole, and at once, without an id, when the chain ended without a
//   receipt. A receipt waits for its echo without a deadline of its own (the
//   background has one for a silent attempt, §6.7.8). While the kept copies
//   are being read nothing is said: an entry taken away at that moment does
//   not turn a receipt into «uncertain».
// - The client takes fetch for its request with `fetch.bind(globalThis)`
//   (§6.7.6 п. 2; the receipt profile pins that module). The observer hears
//   that `bind` on itself: a queue call whose request did not take it is not
//   the profile's send path — `uncertain` at once, and no more X8 in this
//   document. An entry that goes away before its request reached fetch
//   (Cancel, a reset, a sign-out while the client waits for its token) is
//   only `uncertain`.
// - A page whose `fetch` cannot be replaced (none, or a property that takes
//   no assignment) has no observable send path: X8 is refused there before
//   anything is queued (CG-SEND-RECEIPT, the preflight says so too).
// - The queue's state is watched (`$subscribe`, only while a send is
//   followed or waits for its turn, and never after the tap is switched off)
//   for the end of the native chain:
//   FAILED, or the entry gone — `cancel`, a reset, a sign-out, or a success
//   whose receipt was not seen. None of the queue's actions is ever called
//   from here (§6.10).
// - What ChatSpace calls — the observer in place of fetch, the queue's
//   `after`/`onError` and `$subscribe` — keeps every failure of ours inside
//   (guard.ts; counted by the bridge). The previous fetch is called outside
//   any of it: what it throws or returns — a rejection too — is ChatSpace's
//   and reaches ChatSpace unchanged, the very same value.
// - The fuse (decision X25). Every ChatSpace build may now pass the receipt
//   gate, so after an X8 send this observer checks the evidence it already
//   holds and tells the isolated side (`previewSendFuse`, once per attempt)
//   when it is not what we sent:
//   - `text` — the request ChatSpace put on the wire, the message its
//     response carries, or the outgoing echo of the receipt's id shows another
//     text than the part we queued (compared as ChatSpace shows a text,
//     shown.ts: a rewrite of the same text is no trip);
//   - `count` — a second POST through the observer, or, from the queue call
//     until shortly after the receipt, a second outgoing echo in that chat
//     with our text (send-port.ts adds: a second queue entry);
//   - `target` — a POST through the observer to another chat or account, or
//     the echo of our receipt's id in another chat or account.
//   The outcome of the attempt is what it is (a linked pair stays
//   `sentObserved`); since 2026-10-21 the fuse turns nothing off — the word
//   is logged and counted (restrictions, item 4). It never sends, never
//   retries, never changes a request. The echo's text is read here only for
//   such a comparison and is kept nowhere.

import { idOf, isPlain, type Plain } from '@cg/host-kit/main/check';
import { type Fact, type LiveHost, type QueueListener, type Tap } from './live';
import { CG_SEND_GUARD, CG_SEND_REJECTED, CG_SEND_UNCERTAIN, ENTRY_FAILED, ENTRY_PENDING, ENTRY_SENDING, ERROR_BLOCKED, EVT_FUSE, GUARD_CODE, SEND_PATH } from './protocol';
import { isRef, type SendObserver } from './send-port';
import { sameShown, shownForms } from './shown';

/**
 * Characters of a kept copy that are parsed; a longer one is not ours to judge. Decision X53: 1 MiB — the answer to a
 * send with forty media may carry their signed addresses, ~1.3 KB each, several per medium.
 */
const MAX_BODY = 1_048_576;
/** Receipts whose echo has not come; the oldest goes first. */
const MAX_AWAITING = 32;
/** Outgoing ids kept with one followed send (its chat's, from the queue call to the receipt). */
const MAX_EARLY = 64;
/** X8 sends whose chat is watched for a second message with their text (the fuse's `count`); the oldest goes first. */
const MAX_WATCHED = 32;
/** How long after its receipt a send's chat is still watched for a second outgoing echo with its text. */
export const ECHO_TAIL_MS = 10_000;
/** Receipts of X8 sends whose id is watched in other chats (the fuse's `target`); the oldest goes first. */
const MAX_RECEIPTS = 64;
/** Human sends waiting in a queue behind another for their turn; the oldest goes first. */
const MAX_QUEUED = 32;
/** How long a human send is waited for in the queue before its turn. */
const QUEUED_MS = 120_000;

/** Message Guard topics as the contract takes them: at most 16, 64 characters each. */
const topics = (value: unknown): string[] => (Array.isArray(value) ? (value as unknown[]) : []).slice(0, 16).map((item) => String(item).slice(0, 64));

/** Account and chat of a call that is the native send request (a Request, or a URL with its options); null for any other call. */
const sendTarget = (input: unknown, init: unknown): RegExpExecArray | null => {
  const request = input as { url?: unknown; method?: unknown } | undefined;
  const method = (init as { method?: unknown } | undefined)?.method ?? request?.method;
  return /^post$/i.test(String(method)) ? SEND_PATH.exec(String(request?.url ?? input).split(/[?#]/)[0] as string) : null;
};

/** The fuse's word about one X8 send (decision X25): reason and where it was seen; `seenChars` — the length of another text. */
type Trip = (reason: 'text' | 'count' | 'target', where: 'request' | 'response' | 'echo' | 'queue', seenChars?: number) => void;

/** The length of a text as shown (shown.ts), for the logs: never the text. */
const charsOf = (text: unknown): number => shownForms(text)?.[0]?.length ?? 0;

/**
 * What a composer send carried besides its text, as its queue call names it (decision X48; contracts SendCargoSchema):
 * a price above zero — a PPV — and media, paid or free. Marks only: never the price, the media or the text.
 */
export const cargoOf = (args: Plain): { readonly priced: boolean; readonly media: boolean } => {
  const meta: Plain = isPlain(args['platformMetadata']) ? args['platformMetadata'] : {};
  return {
    // No price, a free one or none that reads as a number: not a PPV.
    priced: Number(meta['price']) > 0,
    media: [meta['mediaFiles'], meta['previews'], (args['composerContent'] as Plain | undefined)?.['media']].some((list) => Array.isArray(list) && list.length > 0),
  };
};

/** Who was signed in to the hub when a human send's Send was pressed: the session's epoch; null — nobody; undefined — not told. */
type SignIn = number | null | undefined;

/** A send whose native chain has not ended. */
interface Followed {
  readonly chat: string;
  /** Our part as ChatSpace would show it (X8 only; null — a human send, or not told). */
  readonly forms: readonly string[] | null;
  /** Outgoing ids seen for its chat since its queue call. */
  readonly seen: string[];
  /** Of those, the ones whose text is another than ours (X8 only), with its length. */
  readonly others: Map<string, number>;
  /** «The queue changed». */
  readonly decide: () => void;
  /** A human send's sign-in; X8's is never asked. */
  readonly epoch: SignIn;
  /** A human send ends without an id (another sign-in, the tap switched off); null — an X8 send, which has its own end. */
  readonly drop: (() => void) | null;
}

/** A receipt whose outgoing echo has not come. */
interface Awaited {
  /** The echo came: the pair is whole. */
  readonly paired: (content: unknown) => void;
  /** A human send's sign-in; X8's is never asked. */
  readonly epoch: SignIn;
  /** A human send's: it ends without an id; null — X8. */
  readonly drop: (() => void) | null;
}

/** A human send waiting in its account's queue behind another: its request is made at its turn. */
interface Queued {
  readonly acc: string;
  /** Its follow: the observer for its turn, and the entry to follow from there. */
  readonly followed: { capture(releaseOnTake?: boolean): () => void; bind(entryId: string): boolean; drop(entryId: string): void; readonly epoch: SignIn };
  /** Until when (local clock) its turn is waited for. */
  readonly until: number;
}

/** An X8 send's chat, watched for a second outgoing message with its text. */
interface Watched {
  readonly chat: string;
  readonly forms: readonly string[];
  readonly ids: Set<string>;
  /** Until when (local clock); Infinity — its chain has not ended. */
  until: number;
  readonly trip: Trip;
}

/** One observer of ours in the page's place, with what it found there. */
interface Lease {
  readonly observer: unknown;
  readonly previous: unknown;
  done: boolean;
}

export interface Receipts extends SendObserver {
  /** The queue's send action (§6.6): a human send of the open chat's composer is followed from here. */
  readonly send: QueueListener;
  /** An outgoing or incoming message frame of the tap (the echo of a receipt, the fuse). */
  readonly echo: (fact: Fact, content?: unknown) => void;
  /**
   * Who is signed in to the hub now, as the isolated side said with the flags (the session's epoch; null — nobody). Another
   * one than before: every human send of the one before ends at once without an id (decision X48).
   */
  readonly signIn: (epoch: number | null) => void;
  /** The tap is switched off (§6.8 п. 10): the queue is not watched any more, nothing new is followed, a human send waiting ends without an id. */
  readonly dispose: () => void;
}

export function createReceipts(
  win: Window & typeof globalThis,
  host: LiveHost,
  { guard, fail }: Pick<Tap, 'guard' | 'fail'>,
  /** The hub records who sent each message (decision X48): every human send of the composer is followed, not only ours. */
  attributes: () => boolean = () => false,
): Receipts {
  const open = new Set<Followed>();
  /** «The queue changed» for each send followed; one that fails leaves the others theirs. */
  const decideOne = guard('decide', (each: Followed) => each.decide());
  /** `acc:fan:id` of a receipt → what its outgoing echo completes (with that echo's text). */
  const awaiting = new Map<string, Awaited>();
  /** X8 sends whose chat is watched for a second message with their text. */
  const watched: Watched[] = [];
  /** The id of an X8 receipt → its chat and its fuse: the echo of that id must come in that chat. */
  const receipts = new Map<string, { readonly chat: string; readonly trip: Trip }>();
  /** Human sends waiting for their turn in a queue, by their entry's id. */
  const queuedOpen = new Map<string, Queued>();
  /** Our observers: one in the page's place is never wrapped by another. */
  const observers = new WeakSet<object>();
  /** Observers of ours in the page's place, the innermost last. */
  const leases: Lease[] = [];
  let broken = false;
  let stop: unknown = null;
  /** The person signed in now, as the isolated side said; undefined — not told (an older isolated side): nothing is stamped. */
  let signInEpoch: SignIn;
  /** The tap is switched off. */
  let disposed = false;
  /** The one timer for the nearest deadline among the sends waiting for their turn. */
  let timer: ReturnType<typeof win.setTimeout> | null = null;

  /** The page's fetch cannot be put aside for one stack: none, or its own property takes no assignment (not writable, a getter alone). */
  const fixed = (): boolean => {
    const own = Object.getOwnPropertyDescriptor(win, 'fetch');
    return typeof win.fetch !== 'function' || !(!own || own.writable || own.set);
  };
  // eslint-disable-next-line @typescript-eslint/unbound-method -- only compared, never called
  const oursInPlace = (): boolean => observers.has(win.fetch);

  /**
   * Puts `observer` in the page's place (an assignment that throws leases nothing). The returned function ends the lease;
   * the page's place is given back from the innermost lease out, each one only while the global is still its own
   * observer: an outer one that ended is never put back by an inner one ending after it, and a function someone else put
   * there stays.
   */
  const lease = (observer: typeof win.fetch, previous: unknown): (() => void) => {
    win.fetch = observer;
    const held: Lease = { observer, previous, done: false };
    leases.push(held);
    return () => {
      held.done = true;
      for (let top = leases.at(-1); top?.done; top = leases.at(-1)) {
        if (win.fetch === top.observer) win.fetch = top.previous as typeof win.fetch;
        leases.pop();
      }
    };
  };

  const clearTimer = (): void => {
    if (timer === null) return;
    win.clearTimeout(timer);
    timer = null;
  };
  /** The waiting sends whose time ran out end without an id, even when the queue says nothing; the timer moves to the next deadline. */
  const expire = guard('queuedExpire', () => {
    timer = null;
    const now = Date.now();
    for (const [entryId, queued] of [...queuedOpen]) {
      if (now < queued.until) continue;
      queuedOpen.delete(entryId);
      queued.followed.bind(entryId);
    }
    schedule();
    unwatch();
  });
  /** One timer, for the nearest deadline among the sends waiting for their turn; none while nothing waits. */
  function schedule(): void {
    clearTimer();
    if (disposed || queuedOpen.size === 0) return;
    let next = Number.POSITIVE_INFINITY;
    for (const queued of queuedOpen.values()) next = Math.min(next, queued.until);
    timer = win.setTimeout(expire, Math.max(0, next - Date.now()));
  }
  const unqueue = (entryId: string): void => {
    queuedOpen.delete(entryId);
    if (queuedOpen.size === 0) clearTimer();
  };

  /**
   * A waiting send's entry at a change of the queue. The queue makes its request on the stack that turns the entry
   * SENDING: the observer goes in right there, for that stack alone, and leaves the page's place as soon as a request
   * took it. Failed, gone or past its time (whatever the queue says now): no receipt.
   */
  const turn = guard('queued', (queued: Queued, entryId: string) => {
    const status = Date.now() >= queued.until ? null : host.entries(queued.acc).find((item) => item['id'] === entryId)?.['status'];
    if (status === ENTRY_PENDING) return;
    unqueue(entryId);
    let release: (() => void) | null = null;
    try {
      if (status === ENTRY_SENDING && !disposed && !fixed() && !oursInPlace()) release = queued.followed.capture(true);
    } catch {
      // The page's fetch took no assignment: nothing of this send can be seen.
      fail('queued');
    }
    if (!release) return void queued.followed.bind(entryId);
    const end = release;
    // Should no request take it on this stack (a build that requests a tick later), it leaves the page's place here.
    queueMicrotask(
      guard('release', () => {
        try {
          end();
        } catch {
          fail('release');
        }
        if (disposed || queued.followed.epoch !== signInEpoch) return void queued.followed.drop(entryId);
        queued.followed.bind(entryId);
      }),
    );
  });
  /** The queue's state is watched while a send is followed or waits; inside ChatSpace's own state change a failure of ours stays here. */
  const watchQueue = (): void => {
    if (disposed) return;
    stop ??=
      host.queue()?.$subscribe?.(
        guard('queueState', () => {
          open.forEach(decideOne);
          queuedOpen.forEach(turn);
        }),
        { detached: true, flush: 'sync' },
      ) ?? null;
  };
  function unwatch(): void {
    if (open.size > 0 || queuedOpen.size > 0 || typeof stop !== 'function') return;
    (stop as () => void)();
    stop = null;
  }
  /** Every human send that `gone` says is not to be followed any more ends at once without an id (X8 sends are not touched). */
  const endHuman = (gone: (epoch: SignIn) => boolean): void => {
    for (const [entryId, queued] of [...queuedOpen]) {
      if (!gone(queued.followed.epoch)) continue;
      queuedOpen.delete(entryId);
      queued.followed.drop(entryId);
    }
    for (const each of [...open]) if (each.drop && gone(each.epoch)) each.drop();
    for (const [tag, waiting] of [...awaiting]) {
      if (!waiting.drop || !gone(waiting.epoch)) continue;
      awaiting.delete(tag);
      waiting.drop();
    }
    schedule();
    unwatch();
  };

  /**
   * Follows one send: `attempt` — the X8 attempt (its states go out as
   * `previewSendState`), or null with `fact` — a human send (one `humanSend`
   * fact). `text` — what its request must carry.
   */
  const follow = (acc: string, fan: string, text: unknown, attempt: string | null, fact: Plain | null) => {
    let pendingId: string | null = null;
    /** Our part as ChatSpace would show it (X8 only): what the fuse compares. */
    const forms = attempt ? shownForms(text) : null;
    /** Who pressed a human send's Send: its fact is that person's, and goes with their epoch. */
    const epoch = signInEpoch;
    let tripped = false;
    /** The fuse, once per attempt (decision X25); a human send is not ours to judge. */
    const trip: Trip = (reason, where, seenChars) => {
      if (!attempt || tripped) return;
      tripped = true;
      const lengths = reason === 'text' ? { sentChars: forms?.[0]?.length ?? 0, seenChars: seenChars ?? 0 } : {};
      host.post(EVT_FUSE, { attemptId: attempt, reason, where, ...lengths });
    };
    /** The send's chat is watched for a second message with our text (`count`), from the queue call on. */
    const watch: Watched | null = attempt && forms ? { chat: `${acc}:${fan}`, forms, ids: new Set(), until: Number.POSITIVE_INFINITY, trip } : null;
    if (watch) {
      watched.push(watch);
      if (watched.length > MAX_WATCHED) watched.shift();
    }
    /** The echo of the receipt's id shows our text, or the fuse trips. */
    const checkEcho = (content: unknown): void => {
      if (sameShown(forms, content) === false) trip('text', 'echo', charsOf(content));
    };
    /** The client took the observer for its request (`.bind`, the profile's capture), or called it. */
    let taken = false;
    /** POSTs to the send path that went through the observer. */
    let calls = 0;
    /** Status of the intercepted response; 0 — none (yet). */
    let status = 0;
    /** The server's message id from that response. */
    let id: string | null = null;
    /** The server's error code and Message Guard topics of an intercepted refusal. */
    let code = '';
    let guardTopics: string[] | null = null;
    /** The kept copies are being read. */
    let reading = false;
    /** A second POST, another chat's, or a text that is not the one queued: nothing can be claimed. */
    let odd = false;
    /** The native chain ended: an outcome was said, the queue is no longer watched for it. */
    let done = false;
    /** A human send's one fact was said. */
    let told = false;

    const say = (state: string, extra: Plain): void => host.post('previewSendState', { view: { attemptId: attempt, state, ...extra } });
    /** A human send's one fact: with the epoch its Send was pressed under, once that is known. */
    const human = (platformMessageId: string | null): void => {
      if (told) return;
      told = true;
      host.post('humanSend', { ...fact, pendingId, platformMessageId, ...(epoch === undefined ? {} : { signInEpoch: epoch }) });
    };
    /** The chain ended: with a receipt the chat is watched a little longer (a second echo may follow the first), else no more. */
    const close = (receipt = false): void => {
      done = true;
      if (watch) watch.until = receipt ? Date.now() + ECHO_TAIL_MS : 0;
      open.delete(self);
      unwatch();
    };
    /** A human send ends without an id: whatever its chain still brings (a response, an echo) names nothing. */
    const drop = (): void => {
      close();
      human(null);
    };

    /** The receipt of exactly this send; with its outgoing echo it is the linked pair (§6.6 п. 4, §6.7.6 п. 6). */
    const accept = (receipt: string): void => {
      close(true);
      const view = { platformMessageId: receipt };
      const paired = attempt
        ? (content: unknown): void => {
            checkEcho(content);
            say('sentObserved', view);
          }
        : (): void => human(receipt);
      if (attempt) {
        say('nativeAccepted', view);
        // Its id must come back in this chat and no other (the fuse's `target`).
        receipts.set(receipt, { chat: self.chat, trip });
        if (receipts.size > MAX_RECEIPTS) receipts.delete(receipts.keys().next().value as string);
      }
      if (self.seen.includes(receipt)) {
        // The echo came first: whether its text is ours was told when it came.
        const other = self.others.get(receipt);
        if (other !== undefined) trip('text', 'echo', other);
        return attempt ? say('sentObserved', view) : human(receipt);
      }
      awaiting.set(`${self.chat}:${receipt}`, { paired, epoch, drop: attempt ? null : () => human(null) });
      if (awaiting.size > MAX_AWAITING) awaiting.delete(awaiting.keys().next().value as string);
    };

    /**
     * One outcome per send, and only once the queue gave its entry (a send that was never bound says nothing): after an
     * outcome nothing of it is said again — the queue is no longer watched for it, and a read that ends later is late.
     */
    const decide = (): void => {
      if (done || reading || !pendingId) return;
      if (id && !odd) return accept(id);
      const entry = host.entries(acc).find((item) => item['id'] === pendingId);
      const failed = entry?.['status'] === ENTRY_FAILED;
      if (entry && !failed && !odd) return;
      // The chain ended without a receipt: a proven refusal, or nothing that can be claimed.
      close();
      if (!attempt) return human(null);
      const error = failed && isPlain(entry['error']) ? entry['error'] : {};
      const blocked = error['kind'] === ERROR_BLOCKED;
      const refused = status >= 400 && status < 500 && status !== 401;
      const upstream = status ? `HTTP ${status} ${code}`.trim() : 'no receipt';
      if (failed && !odd && (refused || blocked)) {
        say('rejected', {
          code: blocked || guardTopics ? CG_SEND_GUARD : CG_SEND_REJECTED,
          ...(refused ? { httpStatus: status } : {}),
          detail: { ...(blocked || guardTopics ? { guardTopics: guardTopics ?? topics(isPlain(error['guard']) ? error['guard']['topics'] : null) } : {}), upstream },
        });
      } else say('uncertain', { code: CG_SEND_UNCERTAIN, detail: { upstream } });
    };

    /** Reads the kept copies of the one request of this send; the page's own objects are never read. */
    const read = async (copy: Request, answer: Promise<Response>): Promise<void> => {
      reading = true;
      // The response's copy is taken the moment it arrives, before the page reads its own; no answer — no receipt.
      const reply = answer
        .then((response) => {
          status = response.status;
          // A 401 is not an outcome and a 5xx proves nothing: their bodies are left alone.
          return status === 401 || status >= 500 ? '' : response.clone().text();
        })
        .catch(() => '');
      try {
        const sent = await copy.text();
        const body = sent.length > MAX_BODY ? null : (JSON.parse(sent) as Plain);
        odd ||= body === null || body['text'] !== text;
        // The fuse: what went on the wire shows another text than the part we queued.
        if (body !== null && sameShown(forms, body['text']) === false) trip('text', 'request', charsOf(body['text']));
      } catch {
        odd = true;
      }
      try {
        const raw = await reply;
        const json: unknown = raw.length <= MAX_BODY ? JSON.parse(raw) : null;
        if (isPlain(json)) {
          if (status >= 200 && status < 300) {
            id = idOf(json['id']);
            // The fuse: the message the response carries shows another text (a response without one says nothing).
            if (sameShown(forms, json['content']) === false) trip('text', 'response', charsOf(json['content']));
          } else {
            code = typeof json['code'] === 'string' ? json['code'].slice(0, 64) : '';
            if (code === GUARD_CODE) guardTopics = topics(json['topic_matches']);
          }
        }
      } catch {
        // Not an answer we can read: no receipt.
      }
      reading = false;
      decide();
    };

    const self: Followed = { chat: `${acc}:${fan}`, forms, seen: [], others: new Map(), decide, epoch, drop: attempt ? null : drop };
    return {
      trip,
      epoch,
      /**
       * Puts the observer in place of the page's fetch; the returned function ends its lease (lease above). `releaseOnTake`
       * (a queued send's turn): the first request that takes it puts the page's fetch back at once, before anything else
       * on that tick can take it.
       */
      capture(releaseOnTake = false): () => void {
        // eslint-disable-next-line @typescript-eslint/unbound-method -- the page's function, only ever called with its caller's own `this`
        const previous = win.fetch;
        let end: (() => void) | null = null;
        const taking = guard('release', () => {
          taken = true;
          if (releaseOnTake) end?.();
        });
        const observer = function (this: unknown, ...args: unknown[]): unknown {
          let copy: Request | undefined;
          let hit = false;
          taking();
          try {
            const target = done ? null : sendTarget(args[0], args[1]);
            if (target) {
              hit = true;
              calls += 1;
              // ChatSpace's client hands fetch a Request; its copy is taken before the previous function reads the body.
              if (calls === 1 && target[1] === acc && target[2] === fan) copy = (args[0] as Request).clone();
              // The fuse: one click, one POST, to the chat we named.
              else if (target[1] !== acc || target[2] !== fan) trip('target', 'request');
              else trip('count', 'request');
            }
          } catch {
            // No copy: nothing can be claimed.
            fail('observe');
          }
          // ChatSpace's own call: what the previous fetch throws, or the promise it returns, is ChatSpace's, as it is.
          const result: unknown = Reflect.apply(previous, this, args);
          if (hit) {
            odd ||= !copy;
            try {
              if (copy) read(copy, result as Promise<Response>).catch(() => fail('read'));
              else decide();
            } catch {
              odd = true;
              fail('observe');
            }
          }
          return result;
        };
        // The client's capture (§6.7.6 п. 2) is heard on our own function only; what it gets is what `bind` gives.
        // eslint-disable-next-line @typescript-eslint/unbound-method -- applied to the observer right below
        const bind = observer.bind;
        (observer as { bind: unknown }).bind = (...args: [unknown, ...unknown[]]): unknown => {
          taking();
          return bind.apply(observer, args);
        };
        // Known as ours before it goes in: an assignment that throws leaves nothing of ours in the page's place.
        observers.add(observer);
        end = lease(observer as typeof win.fetch, previous);
        return end;
      },
      /**
       * The queue gave its entry: its chain is followed in the queue's own state until it ends. False — its request
       * did not take the observer, nothing of it can be seen: for X8 that is not the profile's send path (no more X8);
       * for a human send, a fact without a receipt.
       */
      bind: (entryId: string): boolean => {
        pendingId = entryId;
        if (!taken) {
          close();
          if (attempt) broken = true;
          else human(null);
          return false;
        }
        open.add(self);
        watchQueue();
        decide();
        return true;
      },
      /** A human send ends without an id before or after its entry was bound (another sign-in, the tap switched off). */
      drop: (entryId: string): void => {
        pendingId ??= entryId;
        drop();
      },
      /** The client took the observer (or called it): its request was made while the observer was in place. */
      taken: (): boolean => taken,
    };
  };

  /** The account's queue is sending, or holds a message that waits: a send queued now is requested at its turn, not on its own stack. */
  const queueTaken = (acc: string): boolean => {
    const processing = host.queue()?.['processingByAccountId'];
    return (isPlain(processing) && !!processing[acc]) || host.entries(acc).some((item) => item['status'] === ENTRY_PENDING);
  };

  return {
    broken: () => broken || fixed(),
    open(attemptId, acc, fan, html) {
      const followed = follow(acc, fan, html, attemptId, null);
      return { release: followed.capture(), bind: followed.bind, trip: followed.trip };
    },
    /**
     * §6.6: a send that is not ours. Only the open chat's composer counts: it passes its content along, and its draft
     * is known. Our own queue call comes through here too and is never the open chat's (§6.7.4 п. 6): it has no draft.
     */
    send(input, after, onError) {
      const args = isPlain(input) ? input : {};
      const acc = idOf(args['accountId']);
      const fan = idOf(args['chatId']);
      // Another send in a chat whose last X8 send is in its tail (the fuse's `count`): the messages from here on may be
      // that send's — ours or the person's — and are not counted against the one before.
      const now = Date.now();
      for (const each of watched) if (each.chat === `${acc ?? ''}:${fan ?? ''}` && Number.isFinite(each.until) && each.until > now) each.until = 0;
      const queue = host.queue();
      // The draft is read here, before the send clears the field.
      const from = acc && fan && queue && !disposed && isPlain(args['composerContent']) ? host.draft(acc, fan) : null;
      if (!acc || !fan || !queue || !from) return;
      const followed = follow(acc, fan, args['text'], null, { acc, fan, textDigest: from.digest, draft: from.draft, cargo: cargoOf(args) });
      // Followed only when there is something to attribute: a draft from our insert, or any draft while the hub records
      // who sent each message (X48). Another draft: its fact goes out without a receipt — attribution unknown.
      const want = !!(from.draft.insertIntentId || attributes()) && !fixed();
      // On a free queue the request is created on this stack, and the observer goes in for it. On a queue that is sending
      // or holds a message that waits nothing here calls fetch for this send: it waits for its turn, observed there. Never
      // over another observer of ours.
      let release: (() => void) | null = null;
      try {
        if (want && !queueTaken(acc) && !oursInPlace()) release = followed.capture();
      } catch {
        // The page's fetch took no assignment: the send is followed from its turn, if it waits for one.
        fail('send');
      }
      const restore = guard('release', () => release?.());
      // The observer never outlives this synchronous stack, even if the queue's action stopped being synchronous.
      if (release) queueMicrotask(restore);
      // Both run inside ChatSpace's own action: the page's fetch goes back first, and nothing of ours may throw into it.
      after(
        guard('after', (entry: unknown) => {
          restore();
          // No entry — the queue refused: nothing was sent. A failure here loses the send's fact; the send went on.
          if (!isPlain(entry) || !isRef(entry['id'])) return;
          const entryId = entry['id'];
          // Sign-in changed or the tap switched off before Pinia settled `after`: end without an id.
          if (disposed || followed.epoch !== signInEpoch) return void followed.drop(entryId);
          // Its request was not made here and the queue's own entry still waits: it is followed from its turn on.
          if (!want || followed.taken() || !host.entries(acc).some((item) => item['id'] === entryId && item['status'] === ENTRY_PENDING)) return void followed.bind(entryId);
          queuedOpen.set(entryId, { acc, followed, until: Date.now() + QUEUED_MS });
          if (queuedOpen.size > MAX_QUEUED) {
            const [oldest, out] = queuedOpen.entries().next().value as [string, Queued];
            queuedOpen.delete(oldest);
            out.followed.bind(oldest);
          }
          watchQueue();
          schedule();
        }),
      );
      onError(restore);
    },
    echo(fact, content) {
      if (fact.fromFan) return;
      const chat = `${fact.acc}:${fact.fan}`;
      for (const each of open) {
        if (each.chat !== chat || each.seen.length >= MAX_EARLY) continue;
        each.seen.push(fact.msgId);
        // An X8 send keeps only whether this echo shows its text — should it turn out to be its receipt's.
        if (each.forms !== null && sameShown(each.forms, content) === false) each.others.set(fact.msgId, charsOf(content));
      }
      // The fuse (decision X25), X8 sends only: the echo of a receipt's id in another chat or account (`target`)…
      const receipt = receipts.get(fact.msgId);
      if (receipt && receipt.chat !== chat) receipt.trip('target', 'echo');
      // …and a second outgoing message with the same text in a watched chat (`count`). A redelivery is the same id.
      const now = Date.now();
      for (let i = watched.length - 1; i >= 0; i -= 1) if ((watched[i] as Watched).until < now) watched.splice(i, 1);
      for (const each of watched) {
        if (each.chat !== chat || sameShown(each.forms, content) !== true) continue;
        each.ids.add(fact.msgId);
        if (each.ids.size > 1) each.trip('count', 'echo');
      }
      const tag = `${chat}:${fact.msgId}`;
      const paired = awaiting.get(tag);
      if (paired && awaiting.delete(tag)) paired.paired(content);
    },
    signIn(epoch) {
      if (disposed || epoch === signInEpoch) return;
      signInEpoch = epoch;
      // A human send pressed under another sign-in — or before any was told — is never said under this one.
      endHuman((pressed) => pressed !== epoch);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      // Nothing watches the queue any more: a human send that waits for its turn, its response or its echo ends now.
      endHuman(() => true);
      clearTimer();
      unwatch();
    },
  };
}
