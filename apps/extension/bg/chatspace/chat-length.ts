// The open OnlyFans chat's length for ChatSpace's chat header (`chat.length`, contracts tab-messages.ts; 2026-11-11, the
// owner: «и с хуя ли на чатспейсе его нет? там же все то же самое нужно и по идее можно»): the badge and card Fansly has,
// from the same hub read, `clientDeletedMessages` with the fan as the conversation (on OnlyFans the chat is the fan).
// Only the chat's length is taken of its answer: the deleted messages are Fansly's mark.
//
// 2026-12-05 (hub #1562; the owner: «Регистрация» as on Fansly, read with the open chat): the same answer carries the
// fan's OnlyFans registration day on a page whose `registration` is on; the tab's header button and fan panel row take it
// from this one read, no request of their own.
//
// - Only for a tab granted the page, an OnlyFans page where ChatSpace's manifest admits `chat-length` (the hub serves
//   `deleted-messages-v1`; no owner switch, as on Fansly) or `registration` (the owner's switch, and the hub serves
//   `onlyfans-registration-v1`). The answer carries only what is admitted: `chat` null without `chat-length`, no
//   `registration` without `registration`.
// - The hub alone: nothing is asked of OnlyMonster or OnlyFans, no history is read, nothing is marked read.
// - The tab asks once per opened chat and keeps the answers itself, so nothing is kept here; a read in flight for the
//   same person, page and fan is joined.
// - On an OnlyFans page the hub's numbers are what its archive holds (`approximate`): the card says so.

import type { CgErrorWire } from '@cg/contracts/errors';
import type { FeatureSlice } from '@cg/contracts/features/types';
import type { DeletedMessages } from '@cg/contracts/hub';
import type { TabRequestPayload, TabResponsePayload } from '@cg/contracts/tab-messages';
import { boundChatLength } from '@cg/core/domain/chat-length';
import { admittedOn } from '@cg/core/domain/features';
import { flagRefusal } from '@cg/core/domain/ops';
import { boundRegistration } from '@cg/core/domain/registration';

import type { BackgroundKit, KitSender } from '../../src/composition/background/host-module';

type Request = TabRequestPayload<'chat.length'>;
type Answer = { readonly ok: true; readonly payload: TabResponsePayload<'chat.length'> } | { readonly ok: false; readonly error: CgErrorWire };

export interface ChatLengthReader {
  read(request: Request, sender: KitSender): Promise<Answer>;
  /** Forgets the reads in flight (another person signed in). */
  clear(): void;
}

const fail = (error: CgErrorWire): { readonly ok: false; readonly error: CgErrorWire } => ({ ok: false, error });

/** What the page admits of this read. */
interface Admitted {
  readonly ok: true;
  readonly pageLabel: string;
  readonly chatLength: boolean;
  readonly registration: boolean;
}

export function createChatLengthReader(kit: Pick<BackgroundKit, 'hub' | 'log'>, slice: FeatureSlice): ChatLengthReader {
  const flying = new Map<string, Promise<DeletedMessages>>();

  /** A tab granted the page: an OnlyFans page of this sign-in where the manifest admits the badge or «Регистрация». */
  async function admit(request: Request, sender: KitSender): Promise<Admitted | ReturnType<typeof fail>> {
    if (sender.kind !== 'tab') return fail({ code: 'CG-CONTEXT-CHANGED' });
    const grant = await kit.hub.page(request.pageId, sender);
    if (!grant.ok) return fail({ code: grant.code });
    const bootstrap = kit.hub.bootstrap();
    const page = bootstrap?.pages.find((entry) => entry.pageId === request.pageId);
    if (bootstrap === null || page === undefined || page.platform !== 'onlyfans') return fail({ code: 'CG-BINDING-NOT-GRANTED' });
    const length = admittedOn(slice, 'chat-length', null, bootstrap, page);
    const registration = admittedOn(slice, 'registration', null, bootstrap, page);
    if (!length.usable && !registration.usable) return fail(flagRefusal(length));
    return { ok: true, pageLabel: grant.page.pageLabel, chatLength: length.usable, registration: registration.usable };
  }

  /** One hub read per person, page and fan in flight: the badge and «Регистрация» of one chat share it. */
  function ask(key: string, pageLabel: string, fanRef: string): Promise<DeletedMessages> {
    const joined = flying.get(key);
    if (joined !== undefined) return joined;
    const next = kit.hub.facade.deletedMessages({ pageLabel, fanRef, conversationRef: fanRef }).finally(() => {
      if (flying.get(key) === next) flying.delete(key);
    });
    flying.set(key, next);
    return next;
  }

  return {
    async read(request, sender) {
      const admitted = await admit(request, sender);
      if (!admitted.ok) return admitted;
      const who = kit.hub.session();
      if (who === null) return fail({ code: 'CG-CONTEXT-CHANGED' });
      const key = [who.hubOrigin, String(who.userId), admitted.pageLabel, request.fanRef].join('|');
      try {
        const answer = await ask(key, admitted.pageLabel, request.fanRef);
        // A hub before 2026-11-08 says nothing of the chat: no badge, as for a chat it holds no message of. A hub before
        // `onlyfans-registration-v1` says nothing of the registration: the tab tells «Дата неизвестна».
        const chat = admitted.chatLength ? (boundChatLength(answer.chat) ?? null) : null;
        if (!admitted.registration) return { ok: true, payload: { chat } };
        const registration = boundRegistration(answer.registration);
        return { ok: true, payload: registration === undefined ? { chat } : { chat, registration } };
      } catch (error) {
        const wire = kit.hub.errorWire(error);
        kit.log.service({ level: 'warn', scope: 'chatspace.chat-length', msg: 'chat length not read', fields: { code: wire.code } });
        return fail(wire);
      }
    },
    clear() {
      flying.clear();
    },
  };
}
