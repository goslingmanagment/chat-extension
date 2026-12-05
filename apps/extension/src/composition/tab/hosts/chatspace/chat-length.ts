// The open chat's length on a ChatSpace tab, wired (2026-11-11, the owner: «и с хуя ли на чатспейсе его нет? там же
// все то же самое нужно и по идее можно»): the badge and card of Fansly's chat header (ui/chat-length, one for both
// sites) in ChatSpace's conversation header, right after «Заметки». Its own chunk (`lazy/chatspace/chat-length.js`),
// loaded the first time a chat is open and kept.
//
// 2026-12-05 (hub #1562; the owner: «Регистрация» as on Fansly): the same read answers the fan's OnlyFans registration
// day. «Регистрация» (ui/registration, one for both sites) stands after the length in the header, a button revealing
// the day at a click, and the fan panel shows its row at once (`fanRegistrations`, the adapter's bridge to the panel).
//
// - The badge only where ChatSpace's manifest admits `chat-length` (the header has our slot, the hub serves
//   `deleted-messages-v1`; no owner switch, as on Fansly); «Регистрация» where it admits `registration` (the page's
//   switch, `onlyfans-registration-v1`). On an OnlyFans page, in a chat of the account the tab shows.
// - One hub read when the open chat changes for both (core application/chat-length; `chat.length`, the background's
//   bg/chatspace/chat-length.ts): the person opened that chat. Nothing is asked of OnlyMonster or OnlyFans, no history
//   is read, nothing marked read. Nothing while no chat is open.
// - The badge's slot is in the header only while there is a badge: none while the read runs, after it failed, or when
//   the hub holds no message of the chat. Unlike Fansly no date of the chat's own: no answer, no badge.
// - «Регистрация»'s slot stands while a chat is open where it is admitted, whatever the badge: a fan with no archived
//   message still has a day.
// - On OnlyFans the hub's numbers are what it has seen (`approximate`): the card says so under them.
import type { AccountRegistration } from '@cg/contracts/registration';
import type { MountSurfaceKind } from '@cg/contracts/vm';
import { createOpenChatRead } from '@cg/core/application/chat-length';
import { createPageContext } from '@cg/core/application/boards';
import { admittedOn } from '@cg/core/domain/features';
import { CHATSPACE_CHAT_LENGTH_TEXTS } from '@cg/core/domain/hosts/chatspace/i18n/chat-length';
import { CHATSPACE_REGISTRATION_FORMAT, CHATSPACE_REGISTRATION_TEXTS } from '@cg/core/domain/hosts/chatspace/i18n/registration';
import type { ChatSpaceHostPort } from '@cg/host-chatspace/isolated';
import { chatLengthSurface } from '@cg/ui/chat-length';
import { mountKitSurface, type KitMount } from '@cg/ui/kit';
import { registrationSurface } from '@cg/ui/registration';

import type { SiteAppEnv } from '../../adapter';

/** The header's order of the badge: right after «Заметки» (10). */
const CHAT_LENGTH_ORDER = 20;
/** «Регистрация»: after the badge. */
const REGISTRATION_ORDER = 30;
/** Above the background's own wait for the hub. */
const CHAT_LENGTH_TIMEOUT_MS = 30_000;

/** The fan panel's side of the open chat's registration (the adapter's bridge, hosts/chatspace/app.ts). */
export interface FanRegistrationSink {
  /** The open chat's fan and its registration once read; null — none to show. */
  set(next: { readonly fanId: string; readonly registration: AccountRegistration } | null): void;
}

type Slot = ReturnType<ChatSpaceHostPort['header']['mount']>;

export function startChatSpaceChatLength(env: SiteAppEnv<ChatSpaceHostPort>, panel?: FanRegistrationSink): () => void {
  const { host, rpc } = env;
  const context = createPageContext({ rpc, host });
  const admitted = (feature: 'chat-length' | 'registration'): boolean => {
    const ctx = context.current();
    return ctx.phase === 'ready' && ctx.page?.platform === 'onlyfans' && admittedOn(env.features, feature, null, ctx.bootstrap, ctx.page, host.probe().capabilities).usable;
  };
  const open = createOpenChatRead({
    session() {
      const id = host.identity();
      return id === null ? null : `${id.hostAccountId}|${id.hostLoginEpoch}|${String(context.current().epoch)}`;
    },
    target() {
      const { route, identity } = host.current();
      const chat = route.chat;
      const ctx = context.current();
      const pageId = ctx.page?.pageId;
      // 2026-12-05: right after the route moved to another account the page here is still the old one's: nothing is read
      // for the new account's fan under it — the read comes once the page follows the route.
      // `registration` feeds the fan panel even if ChatSpace's chat header slot is not mounted yet; `chatLength` only
      // lives in the header.
      if (pageId === undefined || identity === null || route.name !== 'chat' || chat === null || chat.hostAccountId !== identity.hostAccountId || ctx.binding?.hostAccountId !== chat.hostAccountId) return null;
      const chatLength = host.header.available() && admitted('chat-length');
      const registration = admitted('registration');
      // On OnlyFans the chat is the fan.
      return chatLength || registration ? { pageId, accountId: chat.hostAccountId, fanId: chat.platformFanId, chatLength, registration } : null;
    },
    async read(target) {
      const answer = await rpc.request('chat.length', { pageId: target.pageId, fanRef: target.fanId }, { timeoutMs: CHAT_LENGTH_TIMEOUT_MS }).catch(() => null);
      if (answer === null) return { ok: false, error: { code: 'CG-TIMEOUT' } };
      if (!answer.ok) return { ok: false, error: { code: answer.error.code } };
      return answer.payload.registration === undefined ? { ok: true, chat: answer.payload.chat } : { ok: true, chat: answer.payload.chat, registration: answer.payload.registration };
    },
  });
  const slots: { length: { slot: Slot; mount: KitMount } | null; registration: { slot: Slot; mount: KitMount } | null } = { length: null, registration: null };
  const report = (): void => {
    // Test builds: what the e2e and `pnpm see` read — counts and days only.
    if (env.probe === null) return;
    const view = open.chatLength.view();
    env.probe.set('chatLength', view === null ? null : { messages: view.messages, since: new Date(view.since).toISOString(), approximate: view.approximate });
    const shown = open.registration.view();
    const value = shown.value?.kind === 'day' ? shown.value.registration : null;
    const fanId = host.current().route.chat?.platformFanId ?? null;
    const read = fanId === null ? null : open.registrationOf(fanId);
    env.probe.set(
      'registration',
      !open.registrationOn()
        ? null
        : { state: shown.state, shown: value, read, error: shown.error?.code ?? null },
    );
  };
  const mountSlot = (order: number, surface: Parameters<typeof mountKitSurface>[3]): { slot: Slot; mount: KitMount } => {
    const slot = host.header.mount(order);
    return { slot, mount: mountKitSurface('header-slot' as MountSurfaceKind, slot.root, env.deps, surface, { report: env.report }) };
  };
  const drop = (entry: { slot: Slot; mount: KitMount } | null): null => {
    entry?.mount.unmount();
    entry?.slot.remove();
    return null;
  };
  const place = (): void => {
    if (env.life.aborted) return;
    report();
    const header = host.header.available();
    const length = admitted('chat-length') && header && open.chatLength.view() !== null;
    if (length && slots.length === null) slots.length = mountSlot(CHAT_LENGTH_ORDER, chatLengthSurface(open.chatLength, CHATSPACE_CHAT_LENGTH_TEXTS, 'pill'));
    else if (!length && slots.length !== null) slots.length = drop(slots.length);
    const registration = header && open.registrationOn();
    if (registration && slots.registration === null)
      slots.registration = mountSlot(REGISTRATION_ORDER, registrationSurface(open.registration, CHATSPACE_REGISTRATION_TEXTS, CHATSPACE_REGISTRATION_FORMAT, 'pill'));
    else if (!registration && slots.registration !== null) slots.registration = drop(slots.registration);
  };
  const tellPanel = (): void => {
    if (panel === undefined) return;
    const fanId = host.current().route.chat?.platformFanId ?? null;
    const registration = fanId === null ? null : open.registrationOf(fanId);
    panel.set(fanId === null || registration === null ? null : { fanId, registration });
  };
  const sync = (): void => {
    if (env.life.aborted) return;
    open.sync();
    place();
  };
  const offs = [
    host.subscribe((event) => {
      if (event.type === 'route' || event.type === 'accounts') sync();
    }),
    host.onContract(sync),
    host.header.onChange(sync),
    context.subscribe(sync),
    open.chatLength.subscribe(place),
    open.registration.subscribe(report),
    open.onRegistration(() => {
      tellPanel();
      place();
    }),
  ];
  sync();
  tellPanel();
  return () => {
    for (const off of offs.splice(0)) off();
    open.dispose();
    context.dispose();
    slots.length = drop(slots.length);
    slots.registration = drop(slots.registration);
    panel?.set(null);
  };
}
