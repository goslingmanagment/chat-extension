// The one frame of a tab (2026-12-24, contracts report-board.ts protocol 3): where Hub has `workboard-host-frame-v1`, the
// four screens of Workboard live in one iframe of `/workboard/frame/host`, made ahead of any click. `view` gives a screen
// of it that is used as a frame of its own (host-kit frame-host.ts FrameHost), so frames.ts runs both ways alike.
//
// - `openId` is this side's: the board and «Кастомы» have one for the tab, a form a new one each time. What a screen may
//   ask for is decided by the screen its `openId` was given to, never by what the frame says; a closed form's is `refused`.
// - The tab out of sight for REST_MS gives the frame up and makes it again when the person is back — unless something may
//   be lost with it: a screen open, the bar, a request on its way, a form that was closed with nothing recorded (its
//   draft lives in the frame, and the frame does not say whether there is one).
// - A frame that never answers, or answers with version 2, goes for good (`onLost`): the tab works with a frame per screen.
// - Workboard's rows only pass through here: the background holds them and their stream (core services/workboard-rows.ts).

import { WORKBOARD_FORM_SCREENS, type WorkboardFormFor, type WorkboardFrameScreen, type WorkboardRowsMessage } from '@cg/contracts/report-board';
import { randomKey, type FrameHost } from '@cg/host-kit/isolated/frame-host';

/** Out of sight this long, the tab gives its frame up. */
export const REST_MS = 10 * 60_000;

export interface HostFrameEnv {
  readonly win: Window;
  /** The iframe itself; made again after a rest. */
  readonly make: (on: { readonly onMessage: (message: unknown) => void; readonly onConnected: () => void; readonly onEscape: () => void; readonly onNoPort: () => void }) => FrameHost;
  /** A screen's message in version 2's shape: a `fetch` with an id of ours, answered with the same id. */
  readonly onMessage: (screen: WorkboardFrameScreen, message: unknown) => void;
  readonly onEscape: (screen: WorkboardFrameScreen) => void;
  /** The frame is there again after a rest. */
  readonly onBack: () => void;
  /** No such frame here: it is gone, with the screen that was open in it. */
  readonly onLost: (open: WorkboardFrameScreen | null) => void;
  readonly follow: (what: 'subscribe' | 'resync' | 'leave') => void;
  readonly log: (message: string, fields: Readonly<Record<string, unknown>>) => void;
}

export interface HostFrame {
  /** A screen of the frame; a form for its fan. */
  view(screen: WorkboardFrameScreen, who?: WorkboardFormFor): FrameHost;
  rows(message: WorkboardRowsMessage): void;
  /** The background started anew: it knows no frame that follows the rows. */
  again(): void;
  dispose(): void;
}

interface View {
  readonly screen: WorkboardFrameScreen;
  readonly openId: string;
  readonly ctx: object;
  /** A form that recorded or asked: it left no draft. */
  done: boolean;
}

export function createHostFrame(env: HostFrameEnv): HostFrame {
  const { win } = env;
  const doc = win.document;
  let frame: FrameHost | null = null;
  const views = new Map<string, View>();
  let top: View | null = null;
  /** Said to a frame that has no port yet; it goes after the screen's `ctx`. */
  let waiting: object[] = [];
  /** Requests on their way, by an id of ours: a frame that loaded itself again counts its own from the start. */
  const asked = new Map<string, string | number>();
  let serial = 0;
  let follows = false;
  let drafts = false;
  let resting: ReturnType<typeof setTimeout> | undefined;

  const post = (message: object): void => {
    if (frame?.connected() === true) frame.post(message);
  };

  const take = (raw: unknown): void => {
    if (typeof raw !== 'object' || raw === null) return;
    const message = raw as Readonly<Record<string, unknown>>;
    if (message['t'] === 'rows:subscribe' || message['t'] === 'rows:resync') {
      follows = true;
      env.follow(message['t'] === 'rows:subscribe' ? 'subscribe' : 'resync');
      return;
    }
    const { id, openId } = message;
    const view = typeof openId === 'string' ? views.get(openId) : undefined;
    if (view === undefined) {
      if (message['t'] === 'fetch' && (typeof id === 'string' || typeof id === 'number')) post({ t: 'fetch:result', id, error: 'refused' });
      return;
    }
    if (message['t'] === 'shown') {
      env.log('frame shown', { screen: view.screen, ms: typeof message['ms'] === 'number' ? Math.round(message['ms']) : null });
      return;
    }
    if (message['t'] === 'done') view.done = true;
    if (message['t'] === 'fetch' && (typeof id === 'string' || typeof id === 'number')) {
      const ours = String((serial += 1));
      asked.set(ours, id);
      env.onMessage(view.screen, { ...message, id: ours });
    } else env.onMessage(view.screen, message);
  };

  const drop = (): void => {
    frame?.dispose();
    frame = null;
    asked.clear();
    waiting = [];
    if (follows) env.follow('leave');
    follows = false;
  };

  const make = (): FrameHost => {
    if (frame !== null) return frame;
    frame = env.make({
      onMessage: take,
      onConnected() {
        // A document that begins anew: what was asked by the one before is not its to hear.
        asked.clear();
        if (top !== null) post(top.ctx);
        for (const message of waiting.splice(0)) post(message);
      },
      onEscape: () => {
        if (top !== null) env.onEscape(top.screen);
      },
      onNoPort() {
        const open = top?.screen ?? null;
        dispose();
        env.onLost(open);
      },
    });
    frame.warm();
    return frame;
  };

  const rest = (): void => {
    resting = undefined;
    if (top !== null || frame?.barShown() === true || asked.size > 0 || drafts) resting = setTimeout(rest, REST_MS);
    else drop();
  };
  const onSight = (): void => {
    clearTimeout(resting);
    resting = undefined;
    if (doc.hidden) resting = setTimeout(rest, REST_MS);
    else if (frame === null) {
      make();
      env.onBack();
    }
  };
  function dispose(): void {
    doc.removeEventListener('visibilitychange', onSight);
    clearTimeout(resting);
    views.clear();
    top = null;
    drop();
  }
  doc.addEventListener('visibilitychange', onSight);
  // A tab the person has not come to yet needs no frame.
  if (!doc.hidden) make();

  return {
    view(screen, who) {
      const openId = randomKey(win);
      const fan = who === undefined ? {} : { fan: { pageLabel: who.pageLabel, platform: who.platform, fanRef: who.fanRef, conversationRef: who.conversationRef, name: who.fanName } };
      const view: View = { screen, openId, ctx: { t: 'ctx', openId, screen, ...fan }, done: false };
      views.set(openId, view);
      const hide = (): void => {
        if (top !== view) return;
        top = null;
        waiting = [];
        post({ t: 'hide', openId });
        frame?.hide();
      };
      return {
        warm: () => undefined,
        show() {
          if (!views.has(openId)) return;
          top = view;
          post(view.ctx);
          make().show();
        },
        hide,
        shown: () => top === view,
        exists: () => frame?.connected() === true,
        connected: () => frame?.connected() === true,
        post(message) {
          if ((message as { readonly t?: unknown }).t === 'fetch:result') {
            const ours = (message as { readonly id?: unknown }).id as string;
            const id = asked.get(ours);
            if (asked.delete(ours)) post({ ...message, id });
            return;
          }
          const said = { ...message, openId };
          if (frame?.connected() === true) frame.post(said);
          else waiting.push(said);
        },
        bar: (bar) => (bar === null ? frame : make())?.bar(bar),
        barShown: () => frame?.barShown() === true,
        inset: (left) => frame?.inset(left),
        scheme: () => frame?.scheme(),
        dispose() {
          if ((WORKBOARD_FORM_SCREENS as readonly string[]).includes(screen) && !view.done) drafts = true;
          hide();
          views.delete(openId);
        },
      };
    },
    rows: post,
    again() {
      if (follows) env.follow('subscribe');
    },
    dispose,
  };
}
