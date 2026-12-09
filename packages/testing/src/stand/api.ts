// Native API of the stand: the endpoints the fixture page's own client calls,
// with synthetic data. The send endpoint answers from the test script
// (200 with id, Message Guard, any status, hang, drop) and emits the outgoing
// echo on the socket before or after the HTTP response.

import type { IncomingMessage, ServerResponse } from 'node:http';

import type { CallOrigin, SendOutcome } from '../../fixture-chatspace/src/protocol';
import { STAND_VAULT, plainText, type StandChat, type StandMessage } from './dataset';
import type { ServerJournal } from './journal';
import { noteFields, rawNote } from './notes';
import type { SocketHub } from './socket-hub';
import type { StandState } from './state';
import { frameAccount, newMessageFrame, rawAccount, rawChat, rawFan, rawMessage } from './wire';

export interface ApiContext {
  readonly state: StandState;
  readonly journal: ServerJournal;
  readonly hub: SocketHub;
  /** Responses of `hang` sends, ended when the server closes. */
  readonly hanging: Set<ServerResponse>;
}

const DEFAULT_PAGE = 10;
const DEFAULT_ECHO_GAP_MS = 40;
/** A file the page uploaded that the platform keeps as a voice note. */
const AUDIO_FILE = /\.(?:mp3|ogg|wav)$/i;

const fields = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {});

/**
 * 1.47.0: the voice note a send takes along — the first audio among its `platformMetadata.mediaFiles`, the descriptors
 * of the page's uploads (the stand's upload puts the length into `extra`); undefined — none.
 */
function voiceOf(body: Record<string, unknown>, state: StandState): StandMessage['audio'] {
  const files = fields(body['platformMetadata'])['mediaFiles'];
  const file = (Array.isArray(files) ? (files as unknown[]) : []).map(fields).find((item) => typeof item['name'] === 'string' && AUDIO_FILE.test(item['name']));
  if (file === undefined) return undefined;
  const duration = fields(file['extra'])['duration'];
  return { id: state.nextMessageId(), duration: typeof duration === 'number' && duration > 0 ? duration : 0 };
}

export function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(body));
}

export async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  if (chunks.length === 0) return null;
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    return null;
  }
}

function errorCode(status: number): string {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status >= 500) return 'INTERNAL_ERROR';
  return 'BAD_REQUEST';
}

function errorBody(status: number, code = errorCode(status), message = 'Stand scripted error'): Record<string, unknown> {
  return { code, message, details: { upstream_message: `stand ${code.toLowerCase()}` } };
}

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Handles one `/api/...` request; returns the status sent (null while a `hang` send is open). */
export async function handleApi(context: ApiContext, request: IncomingMessage, response: ServerResponse, url: URL, origin: CallOrigin, replayOf?: string): Promise<number | null> {
  const { state, journal } = context;
  const method = request.method ?? 'GET';
  const path = url.pathname;
  const replay = replayOf === undefined ? {} : { replayOf };
  const log = (status: number, extra: Record<string, unknown> = {}): number => {
    journal.record({ kind: 'http', origin, method, path: `${path}${url.search}`, status, ...extra, ...(replayOf !== undefined ? { detail: { ...replay } } : {}) });
    return status;
  };

  const auth = request.headers.authorization ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice('Bearer '.length) : null;
  if (!state.isValidToken(token)) {
    sendJson(response, 401, errorBody(401, 'UNAUTHORIZED', 'No stand session'));
    return log(401);
  }

  const parts = path.split('/').filter(Boolean); // ['api', 'v0', ...]
  const route = parts.slice(1).join('/');
  const list = (name: string): string[] => url.searchParams.getAll(name);

  if (method === 'GET' && route === 'v0/accounts') {
    sendJson(response, 200, { items: state.dataset.accounts.filter((account) => !state.hiddenAccounts.has(account.id)).map(rawAccount) });
    return log(200);
  }
  // ChatSpace 0.397.1+ reads the role's codes here (≤ 0.395.0: `GET api/user/permissions`); `isOwner` comes from the session.
  if (method === 'GET' && route === 'v0/users/me/permissions') {
    sendJson(response, 200, { items: state.permissions });
    return log(200);
  }
  if (method === 'GET' && route.startsWith('v0/copilot/')) await state.mimicReleased();
  if (method === 'GET' && route === 'v0/copilot/settings') {
    sendJson(response, 200, { is_active: state.mimic.isActive });
    return log(200);
  }
  if (method === 'GET' && route === 'v0/copilot/chats') {
    const wanted = new Set(list('status'));
    const chats = Object.entries(state.mimic.chats)
      .filter(([, status]) => wanted.size === 0 || wanted.has(status))
      .map(([key, status]) => {
        const [accountId = '', fanId = ''] = key.split(':');
        return { account_id: Number(accountId), fan_id: fanId, status, escalation_type: null, escalation_reason: null, activated_at: null, updated_at: null };
      });
    sendJson(response, 200, { chats });
    return log(200);
  }
  if (method === 'GET' && route === 'stats/platforms/onlyfans/buying_power') {
    const items = list('fan_ids').flatMap((fanId) => {
      const fan = [...state.dataset.chats.values()].find((chat) => chat.fan.id === fanId)?.fan;
      return fan ? [{ id: Number(fan.id), buying_power: String(fan.buyingPower) }] : [];
    });
    sendJson(response, 200, { items });
    return log(200);
  }

  // 1.30.0 (X53): the vault of a creator by its OnlyFans id — folders, a folder's media, a fan's media statuses — as
  // ChatSpace's vault dialog and our media picker read it. None of it is a chat's history (no `history-load`).
  const vaultMatch = /^v0\/platforms\/onlyfans\/accounts\/([^/]+)\/(.+)$/.exec(route);
  if (method === 'GET' && vaultMatch) {
    const creator = state.dataset.accounts.find((candidate) => candidate.platformAccountId === vaultMatch[1]);
    const sub = vaultMatch[2] ?? '';
    const limit = Number(url.searchParams.get('limit') ?? DEFAULT_PAGE);
    const offset = Number(url.searchParams.get('offset') ?? 0);
    const medias = /^vault\/folders\/([^/]+)\/medias$/.exec(sub);
    const stats = /^fans\/([^/]+)\/medias\/stats$/.exec(sub);
    if (creator === undefined) {
      sendJson(response, 404, errorBody(404));
      return log(404);
    }
    if (sub === 'vault/folders') {
      // The real API takes at most 10 folders a page (live 2026-10-17).
      if (limit > 10) {
        sendJson(response, 400, { message: 'querystring/limit must be <= 10' });
        return log(400);
      }
      sendJson(response, 200, { items: STAND_VAULT.folders.slice(offset, offset + limit), has_more: offset + limit < STAND_VAULT.folders.length, sort: 'default', order: 'asc' });
      return log(200, { accountId: creator.id });
    }
    if (medias) {
      const folder = medias[1] ?? '';
      const all = STAND_VAULT.media.filter((item) => folder === 'all' || item.folder === folder).map(({ folder: _folder, ...item }) => item);
      // As the real API: no `has_more` here.
      sendJson(response, 200, { items: all.slice(offset, offset + limit) });
      return log(200, { accountId: creator.id });
    }
    if (stats) {
      const asked = new Set(list('media_ids'));
      sendJson(response, 200, { items: (STAND_VAULT.stats[stats[1] ?? ''] ?? []).filter((item) => asked.has(String(item['media_id']))) });
      return log(200, { accountId: creator.id, chatId: stats[1] ?? '' });
    }
    sendJson(response, 404, errorBody(404));
    return log(404);
  }

  const accountMatch = /^v0\/accounts\/([^/]+)\/(.+)$/.exec(route) ?? /^stats\/accounts\/([^/]+)\/(.+)$/.exec(route);
  const accountId = accountMatch?.[1];
  const rest = accountMatch?.[2] ?? '';
  const account = accountId === undefined ? undefined : state.account(accountId);
  if (accountId === undefined || account === undefined) {
    sendJson(response, 404, errorBody(404));
    return log(404);
  }

  if (method === 'GET' && rest === 'chats' && route.startsWith('v0/')) {
    const limit = Number(url.searchParams.get('limit') ?? DEFAULT_PAGE);
    const offset = Number(url.searchParams.get('offset') ?? 0);
    const filter = url.searchParams.get('filter');
    const listId = url.searchParams.get('list_id');
    const query = (url.searchParams.get('query') ?? '').toLowerCase();
    const oldFirst = url.searchParams.get('order') === 'old';
    const byFilter: Record<string, (chat: StandChat) => boolean> = {
      unread: (chat) => chat.unread > 0,
      pinned: (chat) => chat.fan.pinnedChat,
      who_tipped: (chat) => chat.fan.tipped,
      priority: (chat) => chat.fan.priority,
    };
    const lastAt = (chat: StandChat): string => chat.messages.at(-1)?.sentAt ?? '';
    const chats = state
      .chatsOf(accountId)
      .filter((chat) => filter === null || (byFilter[filter]?.(chat) ?? false))
      .filter((chat) => listId === null || chat.fan.lists.includes(listId))
      .filter((chat) => query === '' || chat.fan.name.toLowerCase().includes(query) || chat.fan.username.toLowerCase().includes(query))
      .sort((x, y) => (oldFirst ? lastAt(x).localeCompare(lastAt(y)) : lastAt(y).localeCompare(lastAt(x))));
    const page = chats.slice(offset, offset + limit);
    sendJson(response, 200, { items: page.map((chat) => rawChat(chat, account)), has_more: offset + limit < chats.length, next_offset: offset + page.length });
    return log(200);
  }

  const fanRoute = /^chats\/([^/]+)\/(messages|typing)$/.exec(rest);
  if (fanRoute) {
    const fanId = fanRoute[1] ?? '';
    const chat = state.chat(accountId, fanId);
    if (!chat) {
      sendJson(response, 404, errorBody(404));
      return log(404);
    }
    if (fanRoute[2] === 'typing' && method === 'POST') {
      response.writeHead(204).end();
      return log(204, { accountId, chatId: fanId });
    }
    if (method === 'GET') {
      // A load past OnlyMonster's cache asks OnlyFans live, and that takes its time (`/__stand/forced-history-delay`).
      if (url.searchParams.get('force') === 'true' && state.forcedHistoryDelayMs > 0) await delay(state.forcedHistoryDelayMs);
      // A fan message that came the same moment as this load (`/__stand/race-history`): it is in the page, unread
      // before the load, and the load marks it read like the rest.
      if (state.racingHistory.delete(`${accountId}:${fanId}`)) {
        const account = state.account(accountId);
        const message: StandMessage = { id: state.nextMessageId(), content: '<p>wait, one more thing</p>', sentAt: new Date().toISOString(), isFromFan: true };
        state.appendMessage(accountId, fanId, message);
        if (account) context.hub.deliverNewMessage(newMessageFrame(account, fanId, message), accountId);
      }
      // Loading a chat's history marks it read on the platform (live-verified on
      // ChatSpace, docs/research/onlymonster-chatspace/facts.md): the journal
      // keeps every such load so tests can prove none happened unasked.
      // Pages run newest first; `cursor` = the oldest id already loaded, `first_id` = an anchor
      // (that message and older), `filter=pinned` = pinned messages only.
      const limit = Number(url.searchParams.get('limit') ?? DEFAULT_PAGE);
      const cursor = url.searchParams.get('cursor');
      const anchor = url.searchParams.get('first_id');
      const filter = url.searchParams.get('filter');
      const source = filter === 'pinned' ? chat.messages.filter((message) => message.isPinned === true) : chat.messages;
      const indexOf = (id: string | null): number => (id === null ? -1 : source.findIndex((message) => message.id === id));
      const upTo = cursor !== null && indexOf(cursor) !== -1 ? indexOf(cursor) : anchor !== null && indexOf(anchor) !== -1 ? indexOf(anchor) + 1 : source.length;
      const start = Math.max(0, upTo - limit);
      const items = source.slice(start, upTo).reverse();
      const unreadBefore = chat.unread;
      chat.unread = 0;
      sendJson(response, 200, { items: items.map(rawMessage), platform_fan_id: fanId, has_more: start > 0 });
      journal.record({
        kind: 'history-load',
        origin,
        method,
        path: `${path}${url.search}`,
        status: 200,
        accountId,
        chatId: fanId,
        detail: { unreadBefore, ...(filter !== null ? { filter } : {}), ...(anchor !== null ? { anchor } : {}), ...replay },
      });
      return log(200, { accountId, chatId: fanId });
    }
    if (method === 'POST') return handleSend(context, request, response, { accountId, fanId, origin, path });
  }

  const blockRoute = /^platforms\/onlyfans\/users\/([^/]+)\/block$/.exec(rest);
  if (blockRoute && (method === 'POST' || method === 'DELETE')) {
    const fanId = blockRoute[1] ?? '';
    if (!state.patchFan(accountId, fanId, { isBlocked: method === 'POST' })) {
      sendJson(response, 404, errorBody(404));
      return log(404);
    }
    sendJson(response, 200, { success: true });
    return log(200, { accountId, chatId: fanId });
  }

  if (method === 'GET' && rest === 'platforms/onlyfans/fans') {
    await state.fansReleased();
    const items = list('fan_ids').flatMap((fanId) => {
      const chat = state.chat(accountId, fanId);
      return chat ? [rawFan(chat.fan)] : [];
    });
    sendJson(response, 200, { items });
    return log(200, { accountId });
  }

  // 2026-11-01 (hub #955): the new-subscriber notifications and the sales ledger, 20 a page, as OnlyMonster pages them —
  // the notifications by the last item's id (`cursor`), the ledger by its own `next_cursor`.
  if (method === 'GET' && (rest === 'notifications' || rest === 'platforms/onlyfans/transactions') && route.startsWith('v0/')) {
    const ledger = rest !== 'notifications';
    const all = (ledger ? state.ledger : state.subscribers).get(accountId) ?? [];
    const items = ledger || url.searchParams.get('type') === 'subscribed' ? all : [];
    const cursor = url.searchParams.get('cursor');
    const from = cursor === null ? 0 : items.findIndex((item) => String(item['id']) === cursor) + 1;
    const limit = Math.min(Number(url.searchParams.get('limit') ?? 20), 20);
    const page = items.slice(from, from + limit);
    const more = from + limit < items.length;
    sendJson(response, 200, ledger ? { items: page, next_cursor: more ? String(page.at(-1)?.['id'] ?? '') : null } : { items: page, has_more: more });
    return log(200, { accountId, detail: { list: ledger ? 'ledger' : 'subscribers', items: page.length } });
  }

  // The chat list's presence poll (fixture ui/fans-online.ts): which of the asked fans are online now.
  if (method === 'POST' && rest === 'platforms/onlyfans/fans-online') {
    const body = await readJson(request);
    if (state.failFansOnline) {
      sendJson(response, 503, errorBody(503));
      return log(503, { accountId });
    }
    const asked = typeof body === 'object' && body !== null && Array.isArray((body as Record<string, unknown>)['fan_ids']) ? ((body as Record<string, unknown>)['fan_ids'] as unknown[]) : [];
    const online = asked.filter((fanId) => (typeof fanId === 'number' || typeof fanId === 'string') && state.isOnline(accountId, String(fanId)));
    sendJson(response, 200, { online, timed_out: false });
    return log(200, { accountId, detail: { asked: asked.map(String), online: online.map(String) } });
  }

  // 1.30.0 (X53): the release forms of media, as ChatSpace's composer asks before it tags a message with them.
  if (method === 'POST' && rest === 'platforms/onlyfans/vault/media/release-forms') {
    if (state.failReleaseForms) {
      sendJson(response, 503, errorBody(503));
      return log(503, { accountId });
    }
    const body = await readJson(request);
    const ids = typeof body === 'object' && body !== null && Array.isArray((body as Record<string, unknown>)['media_ids']) ? ((body as Record<string, unknown>)['media_ids'] as unknown[]).map(String) : [];
    sendJson(response, 200, { items: ids.flatMap((id) => STAND_VAULT.forms[id] ?? []) });
    return log(200, { accountId, detail: { mediaIds: ids } });
  }

  if (method === 'GET' && rest === 'fans/transactions/latest') {
    const result: Record<string, string> = {};
    for (const fanId of list('fanIds')) {
      const paid = state.chat(accountId, fanId)?.fan.lastPaymentAt;
      if (paid) result[fanId] = paid;
    }
    sendJson(response, 200, result);
    return log(200, { accountId });
  }

  // 2026-10-28: OnlyMonster's notes of a fan — ChatSpace's side panel's, and ours for the open chat's fan. A write tells
  // the account's sockets (`account_data_updated` of type `user-notes`), as the live socket does.
  const notesRoute = route.startsWith('v0/') ? /^fans\/([^/]+)\/notes(?:\/([^/]+))?$/.exec(rest) : null;
  if (notesRoute) {
    const fanId = notesRoute[1] ?? '';
    const noteId = notesRoute[2];
    const notes = state.chat(accountId, fanId) === undefined ? null : state.notesOf(accountId, fanId);
    const index = noteId === undefined || notes === null ? -1 : notes.findIndex((note) => String(note.id) === noteId);
    const at = { accountId, chatId: fanId, ...(noteId === undefined ? {} : { detail: { noteId, ...replay } }) };
    const told = (): void => void context.hub.broadcast({ event: 'account_data_updated', type: 'user-notes', id: Number(fanId), account: frameAccount(account) }, accountId);
    if (notes === null || (noteId !== undefined && index < 0)) {
      sendJson(response, 404, errorBody(404));
      return log(404, at);
    }
    if (noteId === undefined && method === 'GET') {
      sendJson(response, 200, { items: notes.map((note) => rawNote(accountId, fanId, state.dataset.userId, note)) });
      return log(200, at);
    }
    if (noteId !== undefined && method === 'DELETE') {
      notes.splice(index, 1);
      response.writeHead(204).end();
      told();
      return log(204, at);
    }
    if ((noteId === undefined && method === 'POST') || (noteId !== undefined && method === 'PUT')) {
      const fields = noteFields(await readJson(request));
      if (fields === null) {
        sendJson(response, 422, errorBody(422, 'VALIDATION_ERROR', 'note is required'));
        return log(422, at);
      }
      const note = noteId === undefined ? state.addNote(accountId, fanId, fields) : Object.assign(notes[index] as (typeof notes)[number], fields, { updatedAt: new Date().toISOString() });
      const status = noteId === undefined ? 201 : 200;
      sendJson(response, status, rawNote(accountId, fanId, state.dataset.userId, note));
      told();
      return log(status, { ...at, detail: { noteId: String(note.id), ...replay } });
    }
    sendJson(response, 405, errorBody(405, 'METHOD_NOT_ALLOWED'));
    return log(405, at);
  }

  const insightsRoute = /^fans\/([^/]+)\/insights$/.exec(rest);
  if (method === 'GET' && insightsRoute) {
    const fanId = insightsRoute[1] ?? '';
    const chat = state.chat(accountId, fanId);
    const seed = Number(fanId.slice(-2)) || 1;
    sendJson(response, chat ? 200 : 404, chat ? { temperature: 1 + (seed % 4), reach: 1 + (seed % 6), focus: 1 + ((seed + 1) % 4), generated_at: '2026-09-01T00:00:00Z' } : errorBody(404));
    return log(chat ? 200 : 404, { accountId, chatId: fanId });
  }

  sendJson(response, 404, errorBody(404));
  return log(404);
}

interface SendTarget {
  readonly accountId: string;
  readonly fanId: string;
  readonly origin: CallOrigin;
  readonly path: string;
}

async function handleSend(context: ApiContext, request: IncomingMessage, response: ServerResponse, target: SendTarget): Promise<number | null> {
  const { state, journal, hub } = context;
  const { accountId, fanId, origin, path } = target;
  const raw = await readJson(request);
  const body = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const text = typeof body['text'] === 'string' ? body['text'] : '';
  const outcome: SendOutcome = state.takeOutcome(accountId, fanId);
  const account = state.account(accountId);
  journal.record({
    kind: 'send',
    origin,
    method: 'POST',
    path,
    accountId,
    chatId: fanId,
    detail: {
      outcome: outcome.kind,
      text,
      plain: plainText(text),
      isCopied: body['is_copied'] ?? null,
      isAiGenerated: body['is_ai_generated'] ?? null,
      internalTemplateId: body['internal_template_id'] ?? null,
      replyTime: body['reply_time'] ?? null,
      previousMessage: body['previous_message'] ?? null,
      platformMetadata: body['platformMetadata'] ?? null,
    },
  });
  const done = (status: number, extra: Record<string, unknown> = {}): number => {
    journal.record({ kind: 'http', origin, method: 'POST', path, status, accountId, chatId: fanId, detail: { outcome: outcome.kind, ...extra } });
    return status;
  };

  switch (outcome.kind) {
    case 'ok': {
      // What the platform stored (and echoes) may differ from what was sent and from the receipt.
      const id = outcome.id ?? state.nextMessageId();
      const audio = voiceOf(body, state);
      const message: StandMessage = { id: outcome.echoId ?? id, content: outcome.echoContent ?? text, sentAt: new Date().toISOString(), isFromFan: false, ...(audio ? { audio } : {}) };
      const responseId = outcome.responseId ?? id;
      state.appendMessage(accountId, fanId, message);
      const echo = (): void => {
        if (account) hub.deliverNewMessage(newMessageFrame(account, fanId, message), accountId);
      };
      const gap = outcome.gapMs ?? DEFAULT_ECHO_GAP_MS;
      const mode = outcome.echo ?? 'after';
      if (mode === 'before') {
        echo();
        await delay(gap);
      }
      sendJson(response, 200, { id: responseId, content: message.content, sent_at: message.sentAt, is_from_fan: false });
      if (mode === 'after') setTimeout(echo, gap);
      // The completed send names what it carried, as its `send` record does: a reader pairs an id with its text by one record.
      return done(200, { id: responseId, echoId: message.id, echo: mode, plain: plainText(text) });
    }
    case 'guard':
      sendJson(response, 422, {
        ...errorBody(422, 'MESSAGE_GUARD_VIOLATION', 'Message Guard blocked this message'),
        word_matches: outcome.words ?? ['stand-word'],
        topic_matches: outcome.topics ?? [],
      });
      return done(422);
    case 'status':
      sendJson(response, outcome.status, errorBody(outcome.status, outcome.code, outcome.message));
      return done(outcome.status);
    case 'hang':
      context.hanging.add(response);
      response.on('close', () => {
        context.hanging.delete(response);
        if (!response.writableEnded) journal.record({ kind: 'send-aborted', origin, method: 'POST', path, accountId, chatId: fanId });
      });
      return null;
    case 'drop':
      request.socket.destroy();
      return done(0, { dropped: true });
  }
}
