// The open chat's length in the site's chat header (contracts chat-length.ts): what the badge shows of a read's answer,
// and the client of a site whose length is a read of its own. One badge for both sites (2026-11-11, the owner of
// ChatSpace: «и с хуя ли на чатспейсе его нет? там же все то же самое нужно и по идее можно»).
//
// - Fansly's length rides on the «Удалил» read (application/hosts/fansly/deleted.ts) and takes only the view from here,
//   with the chat's own id for a start the hub cannot say.
// - ChatSpace's is a read of its own (`createOpenChatRead`): one when a chat opens (the person opened it), none while it
//   stays open; the tab keeps the last answers of this document, so a chat opened again shows its badge at once while
//   its read runs. Nothing while no chat is open, nothing while loading, nothing on a failed read. No date of its own:
//   no answer, no badge.
// - 2026-12-05 (hub #1562; the owner: «Регистрация» as on Fansly, read with the open chat): the same read answers the
//   fan's OnlyFans registration day. One read per opened chat feeds three things: the length badge, the header's
//   «Регистрация» button (revealed by a click: at once when the read has answered, on its arrival while it runs, a failed
//   read asked again) and the fan panel's row (at once, no click). The button stands whatever the chat's length: a fan
//   with no archived message still has a registration. A chat switched, another account or another sign-in forgets
//   the click; an answer of another chat never paints this one.
import type { ChatAuthorsView, ChatLength, ChatLengthClient, ChatLengthView } from '@cg/contracts/chat-length';
import type { AccountRegistration, RegistrationClient, RegistrationView } from '@cg/contracts/registration';

import { sameRegistration } from '../../domain/registration';

/** The card's breakdown of an answer: null when it has neither the fan's count nor a chatter. */
function chatAuthorsView(authors: ChatLength['authors'] | undefined): ChatAuthorsView | null {
  if (authors === null || authors === undefined || (authors.fan === null && authors.chatters.length === 0)) return null;
  return { chatters: authors.chatters.map(({ name, isMe, messages }) => ({ name, isMe, messages })), fan: authors.fan, unattributed: authors.unattributed };
}

/**
 * What the badge shows of an answer: the hub's count and first message when it has them; otherwise no count, and
 * `fallbackSince` for when the chat began (Fansly: the moment it made the chat, from its id). null — no start reads.
 */
export function chatLengthView(chat: ChatLength | null | undefined, fallbackSince: number | null): ChatLengthView | null {
  const firstAt = chat?.firstMessageAt ?? null;
  const first = firstAt === null ? Number.NaN : Date.parse(firstAt);
  const since = Number.isFinite(first) ? first : fallbackSince;
  if (since === null) return null;
  return { messages: chat?.messages ?? null, since, authors: chatAuthorsView(chat?.authors), approximate: chat?.approximate === true };
}

const sameAuthors = (a: ChatAuthorsView | null, b: ChatAuthorsView | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.fan === b.fan &&
    a.unattributed === b.unattributed &&
    a.chatters.length === b.chatters.length &&
    a.chatters.every((chatter, index) => {
      const other = b.chatters[index];
      return other !== undefined && chatter.name === other.name && chatter.isMe === other.isMe && chatter.messages === other.messages;
    }));

/** The same badge and card: a read that says nothing new draws nothing. */
export const sameChatLength = (a: ChatLengthView | null, b: ChatLengthView | null): boolean =>
  a === b || (a !== null && b !== null && a.messages === b.messages && a.since === b.since && a.approximate === b.approximate && sameAuthors(a.authors, b.authors));


/** The chat a read is for: the hub page, the site's account and the fan (on OnlyFans the chat is the fan), and what is admitted there. */
export interface OpenChatTarget {
  readonly pageId: number;
  readonly accountId: string;
  readonly fanId: string;
  /** The length badge is admitted on this chat. */
  readonly chatLength: boolean;
  /** «Регистрация» is admitted on this chat. */
  readonly registration: boolean;
}

/**
 * A read's answer: `chat` null — the hub holds no message of that chat (no badge); `registration` null — the hub cannot
 * tell the fan's day, absent — it did not say (not asked, or a hub before it). A failed read: why, by its code.
 */
export type OpenChatAnswer =
  | { readonly ok: true; readonly chat: ChatLength | null; readonly registration?: AccountRegistration | null | undefined }
  | { readonly ok: false; readonly error: { readonly code: string } };

/** What the tab keeps of a chat's answer: `registration` undefined — not asked of that read. */
interface Kept {
  readonly chat: ChatLength | null;
  readonly registration: AccountRegistration | null | undefined;
  /** The read's turn: an older answer never replaces a newer one. */
  readonly turn: number;
}

/** The chat open now. */
interface Visit {
  readonly key: string;
  readonly target: OpenChatTarget;
  /** The turn of the visit's last read; null — none runs. */
  reading: number | null;
  /** Its last read failed with nothing kept: why. */
  failed: { readonly code: string } | null;
  /** «Регистрация» was clicked in this visit. */
  revealed: boolean;
}

export interface OpenChatRead {
  /** The length badge's client (no badge while no answer, where the badge is not admitted, or the hub holds no message). */
  readonly chatLength: ChatLengthClient;
  /** The header's «Регистрация» (idle until a click). */
  readonly registration: RegistrationClient;
  /** Whether the header shows «Регистрация» now: a chat open where it is admitted. */
  registrationOn(): boolean;
  /** The open chat's registration for the fan panel, at once: null — not this fan's chat, not read yet, not admitted, or unknown. */
  registrationOf(fanId: string): AccountRegistration | null;
  /** The open chat's registration (`registrationOf`) or whether it is on changed. */
  onRegistration(listener: () => void): () => void;
  sync(): void;
  dispose(): void;
}

/** Answers the tab keeps for chats opened again; the oldest goes first. */
const KEPT = 50;
const IDLE: RegistrationView = { state: 'idle', value: null, error: null };
const LOADING: RegistrationView = { state: 'loading', value: null, error: null };
const UNKNOWN: RegistrationView = { state: 'unknown', value: null, error: null };
/**
 * Refusals that revoke access to the page, feature or sign-in: never keep showing previously cached data after one.
 * Transient errors (network, timeout, hub unavailable) keep the cached answer intact.
 */
const ACCESS_DENIAL_CODES: ReadonlySet<string> = new Set([
  'CG-AUTH-REQUIRED',
  'CG-AUTH-REVOKED',
  'CG-AUTH-EXPIRED',
  'CG-AUTH-REJECTED',
  'CG-HUB-FORBIDDEN',
  'CG-BINDING-MISSING',
  'CG-BINDING-NOT-GRANTED',
  'CG-FEATURE-DISABLED',
  'CG-SITE-OFF',
  'CG-HUB-CAPABILITY',
]);

const sameView = (a: RegistrationView, b: RegistrationView): boolean =>
  a === b ||
  (a.state === b.state &&
    a.error?.code === b.error?.code &&
    (a.value === b.value ||
      (a.value !== null && b.value !== null && a.value.kind === 'day' && b.value.kind === 'day' && sameRegistration(a.value.registration, b.value.registration))));

export function createOpenChatRead(deps: {
  /** Who is signed in where: a new one forgets every answer. */
  session(): string | null;
  /** The chat open now; null — none, or neither the badge nor «Регистрация» is admitted there. */
  target(): OpenChatTarget | null;
  read(target: OpenChatTarget): Promise<OpenChatAnswer>;
}): OpenChatRead {
  let session: string | null = null;
  let visit: Visit | null = null;
  let disposed = false;
  let turn = 0;
  const kept = new Map<string, Kept>();
  const lengthListeners = new Set<(view: ChatLengthView | null) => void>();
  const registrationListeners = new Set<(view: RegistrationView) => void>();
  const panelListeners = new Set<() => void>();
  let lengthView: ChatLengthView | null = null;
  let registrationView: RegistrationView = IDLE;
  let panel: { readonly on: boolean; readonly fanId: string | null; readonly registration: AccountRegistration | null } = { on: false, fanId: null, registration: null };

  const keep = (key: string, next: Kept): void => {
    kept.delete(key);
    kept.set(key, next);
    while (kept.size > KEPT) kept.delete(kept.keys().next().value as string);
  };

  /** The open chat's answer as the tab keeps it; undefined — none yet. */
  const answer = (): Kept | undefined => (visit === null ? undefined : kept.get(visit.key));
  /** The open chat's registration once read: undefined — not read with it yet. */
  const registrationRead = (): AccountRegistration | null | undefined => answer()?.registration;

  const computeLength = (): ChatLengthView | null => {
    const value = answer();
    return visit === null || !visit.target.chatLength || value === undefined ? null : chatLengthView(value.chat, null);
  };
  const computeRegistration = (): RegistrationView => {
    if (visit === null || !visit.target.registration || !visit.revealed) return IDLE;
    const read = registrationRead();
    if (read !== undefined) return read === null ? UNKNOWN : { state: 'shown', value: { kind: 'day', registration: read }, error: null };
    return visit.failed === null ? LOADING : { state: 'failed', value: null, error: visit.failed };
  };
  const computePanel = (): typeof panel => {
    const on = visit !== null && visit.target.registration;
    return { on, fanId: on && visit !== null ? visit.target.fanId : null, registration: on ? (registrationRead() ?? null) : null };
  };

  const emit = (): void => {
    if (disposed) return;
    const length = computeLength();
    if (!sameChatLength(length, lengthView)) {
      lengthView = length;
      for (const listener of [...lengthListeners]) listener(lengthView);
    }
    const registration = computeRegistration();
    if (!sameView(registration, registrationView)) {
      registrationView = registration;
      for (const listener of [...registrationListeners]) listener(registrationView);
    }
    const nextPanel = computePanel();
    if (nextPanel.on !== panel.on || nextPanel.fanId !== panel.fanId || !sameRegistration(nextPanel.registration, panel.registration)) {
      panel = nextPanel;
      for (const listener of [...panelListeners]) listener();
    }
  };

  const read = (of: Visit): void => {
    turn += 1;
    const mine = turn;
    const under = session;
    of.reading = mine;
    void deps.read(of.target).then(
      (result) => {
        if (disposed || session !== under) return;
        const latest = of.reading === mine;
        if (latest) of.reading = null;
        if (result.ok) {
          const prior = kept.get(of.key);
          // What this read was asked for: a registration the hub did not say, when asked, is one it cannot tell.
          const registration = of.target.registration ? (result.registration ?? null) : prior?.registration;
          if (prior === undefined || prior.turn <= mine) keep(of.key, { chat: result.chat, registration, turn: mine });
          if (latest) of.failed = null;
        } else {
          // Explicit access/feature revocation must drop any previously cached answer for this chat.
          if (ACCESS_DENIAL_CODES.has(result.error.code)) {
            const prior = kept.get(of.key);
            if (prior === undefined || prior.turn <= mine) kept.delete(of.key);
          }
          // Transient errors keep what was already read: «Регистрация» says so only with nothing kept.
          if (latest) of.failed = result.error;
        }
        emit();
      },
      () => {
        if (disposed || session !== under) return;
        const latest = of.reading === mine;
        if (latest) {
          of.reading = null;
          of.failed = { code: 'CG-HUB-UNKNOWN' };
        }
        emit();
      },
    );
  };

  return {
    chatLength: {
      view: () => lengthView,
      subscribe(listener) {
        lengthListeners.add(listener);
        return () => {
          lengthListeners.delete(listener);
        };
      },
    },
    registration: {
      view: () => registrationView,
      subscribe(listener) {
        registrationListeners.add(listener);
        return () => {
          registrationListeners.delete(listener);
        };
      },
      reveal() {
        const open = visit;
        if (disposed || open === null || !open.target.registration) return Promise.resolve();
        open.revealed = true;
        // Read already: at once. Running: on its arrival. Failed with nothing read: asked once more, now.
        if (registrationRead() === undefined && open.reading === null) {
          open.failed = null;
          read(open);
        }
        emit();
        return Promise.resolve();
      },
    },
    registrationOn: () => panel.on,
    registrationOf: (fanId) => (panel.fanId === fanId ? panel.registration : null),
    onRegistration(listener) {
      panelListeners.add(listener);
      return () => {
        panelListeners.delete(listener);
      };
    },
    sync() {
      if (disposed) return;
      const now = deps.session();
      if (now !== session) {
        session = now;
        visit = null;
        kept.clear();
      }
      const next = now === null ? null : deps.target();
      const key = next === null ? null : `${String(next.pageId)}|${next.accountId}|${next.fanId}`;
      // The same chat with the same admissions: nothing to read again.
      if (key !== null && next !== null && visit !== null && visit.key === key && visit.target.chatLength === next.chatLength && visit.target.registration === next.registration) return;
      if (key === null || next === null) {
        visit = null;
        emit();
        return;
      }
      // Another chat: a new visit, the click forgotten, one read. The same chat whose admissions changed keeps its click.
      const revealed = visit !== null && visit.key === key && visit.revealed;
      visit = { key, target: next, reading: null, failed: null, revealed };
      read(visit);
      emit();
    },
    dispose() {
      disposed = true;
      visit = null;
      kept.clear();
      lengthListeners.clear();
      registrationListeners.clear();
      panelListeners.clear();
    },
  };
}
