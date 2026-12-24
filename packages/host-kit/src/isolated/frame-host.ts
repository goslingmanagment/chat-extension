// Workboard's screens over the site (hub package R, 2026-11-15; R-protocol.md; the coordinator: one host of Workboard
// «frame» screens: the board «Отчёт», and since products package R5 the fan panel's «Записать кастом» and «Спросить»).
// Plain DOM in closed roots of ours, the same on Fansly and ChatSpace:
//
// - The layer: a full-window host in <html>, above the site's own modals (FRAME_Z), holding the iframe of
//   `<frame origin>/workboard/frame/<screen>`: `allow="clipboard-write"`, no `sandbox`, `referrerpolicy="no-referrer"`.
//   The board is created once per tab, hidden (never unloaded) when collapsed, so opening again is instant; a form of
//   the fan panel is made for its fan and disposed when it closes (tab/frames.ts). Where Hub has the one frame of a tab
//   (`protocol: 3`, 2026-12-24, tab/host-frame.ts), it is made ahead of any click and stays laid out while out of sight
//   (`visibility: hidden`, `inert`): a screen is drawn at its size before it shows.
// - The handshake (version 2): a random key in the frame's address fragment, with what this build can do beyond the
//   protocol (`caps`, FRAME_CAPS); on the frame's `load` the port is posted with the key to the frame origin, again
//   with a fresh channel after 25, 50, 100, 200 and then every 500 ms until the frame says `ready` on it. Nothing secret
//   crosses: the frame asks for what it needs over the port, and the extension's background answers (the device token
//   never leaves it).
// - Keys: while the layer shows, the frame has the focus; a key that still lands on the site's page (the layer just
//   opened) stops in the capture phase of the window and never reaches the site's hotkeys; Esc collapses.
// - The bar (`.mini` of the prototype, 8-docs 2026-11-13-products report-panel-mockups/columns.html): 44 px at the
//   bottom of the site while a frame exists in the tab or a compare goes on: the screen's title and chip, the compare
//   line, the count, and «Отчёт» / «К отчёту».
// - The highlight (`.is-hl`): our own frame over a row of the site, never the site's node touched; it follows the row
//   while it scrolls and goes when the row leaves the page.
// - Where the bar and the highlight stand: in <html> over everything (ChatSpace), or, where the site names its page
//   layer (`pageLayer`, Fansly's 900), in <body> on it — a window of the site covers them as it covers its page
//   (2026-11-20: Fansly fixes its body under a window, and a host in <html> painted over the window).

import type { ShadowRootRegistry } from './shadow-registry';

/** Above every site layer we know: Fansly's modals (≤ 1000) and notices (9999), FBuddy (1 000 000), ChatSpace's dialogs. */
export const FRAME_Z = 2_147_483_000;
/** The handshake's words (contracts report-board.ts; repeated here: the host kit carries no schemas). */
export const FRAME_PORT = 'report-board/port';
export const FRAME_PROTOCOL = 2;
/**
 * What this build can do beyond the protocol, said in the frame's address as `caps` (a comma list): the protocol stays
 * 2 and an older board ignores it. `find-null`: «Показать на сайте» of a row «Нет в Hub» (no Hub id) is answered, so
 * the board offers it there (an older extension dropped that find without a word).
 */
export const FRAME_CAPS: readonly string[] = ['find-null'];
/**
 * The waits between the port's offers after the frame's `load` (R-protocol, handshake v2), the last one from then on: a
 * document that was not listening yet at `load` gets the next offer in milliseconds, not in half a second. The frame
 * takes the first offer it hears and the rest are closed, so offers close together never cross.
 */
export const FRAME_PORT_BACKOFF_MS: readonly number[] = [25, 50, 100, 200, 500];
/** The offers go on this long after the frame's `load`. */
export const FRAME_PORT_SPAN_MS = 10_000;
/** No port this long after the frame was made: the layer folds back (the offers' span and a little more). */
export const FRAME_NO_PORT_MS = FRAME_PORT_SPAN_MS + 2_000;

/** A random 128-bit key, hex. */
export function randomKey(win: Window): string {
  const bytes = new Uint8Array(16);
  win.crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The bar's view: the extension's composition makes the words. */
export interface FrameBarView {
  readonly title: string;
  /** The chip: its text and tone (`clay` asks, `good` counted, `wait` a spinner). null — no chip yet. */
  readonly chip: { readonly text: string; readonly tone: 'plain' | 'clay' | 'good' | 'wait' } | null;
  /**
   * «Сверка: <b>page</b>, sale, mark» (the sale's words with its fan, «Media Sale to Viggo»; the mark it is found by,
   * «#…5305» or the time; either may be empty); or a plain line (not found, open a tab). null — no compare.
   */
  readonly compare: { readonly page: string; readonly sale: string; readonly mark: string } | { readonly words: string } | null;
  /** «Ваши продажи: 17,» and «$477.40». null — not known yet. */
  readonly sales: { readonly label: string; readonly total: string } | null;
  /** «Отчёт», or «К отчёту» in compare mode. */
  readonly button: string;
}

export interface FrameHostEnv {
  readonly doc: Document;
  readonly registry?: ShadowRootRegistry;
  /** The frame origin (`https://gosling-agency.ru`, contracts `frameOriginOf`; the stand's own in a test build). */
  readonly origin: string;
  /** The screen's address on that origin. */
  readonly url: string;
  /** The protocol this frame is to answer with; a frame that answers with a lower one has no port here. Absent — 2. */
  readonly protocol?: number;
  /** The kit's token sheet (`THEME_CSS`). */
  readonly tokens: string;
  /** The scheme our surfaces wear now. */
  readonly scheme: () => 'light' | 'dark';
  /** A message of the frame over the port (a plain object; the composition checks it). */
  readonly onMessage: (message: unknown) => void;
  /** The port arrived at the frame (said once a frame). */
  readonly onConnected?: () => void;
  /** Esc on the site's page while the layer shows. */
  readonly onEscape: () => void;
  /**
   * The frame never answered the handshake (a page that is not the board, a refusal to be framed, no network): the
   * layer must not stay over the site with nothing to close it — Esc goes to the frame's own error page.
   */
  readonly onNoPort?: () => void;
  /** «Отчёт» / «К отчёту» on the bar. */
  readonly onBarButton: () => void;
  /**
   * The site's page layer: the bar stands in <body> on it, under the site's own windows like the page (Fansly: 900,
   * the corner card's). Absent — in <html> over everything (FRAME_Z − 1).
   */
  readonly pageLayer?: number;
}

export interface FrameHost {
  /** The frame is made and loads, out of sight. */
  warm(): void;
  /** The layer shows (the frame created the first time). */
  show(): void;
  /** The layer hides; the frame stays loaded. */
  hide(): void;
  shown(): boolean;
  /** Whether a frame exists in this tab. */
  exists(): boolean;
  /** Whether the frame has its port: what is posted now arrives now. */
  connected(): boolean;
  /** A message to the frame over its port; kept until the port is there. */
  post(message: object): void;
  bar(view: FrameBarView | null): void;
  /** Whether the bar shows now. */
  barShown(): boolean;
  /** The bar's left edge (px from the window's left): ChatSpace's bar starts right of its account rail. */
  inset(left: number): void;
  scheme(): void;
  dispose(): void;
}

// The frame's `color-scheme` is the site's: Firefox answers `prefers-color-scheme` inside an iframe with its element's
// used color-scheme (checked on Firefox 158), so Workboard's screens in the frame wear the site's theme, not the system's.
const LAYER_CSS = `
:host { all: initial; }
.layer { position: fixed; inset: 0; display: flex; background: var(--cg-surface); }
iframe { flex: 1; width: 100%; height: 100%; border: 0; display: block; background: var(--cg-surface); color-scheme: normal; }
:host([data-scheme="dark"]) iframe { color-scheme: dark; }
:host([data-scheme="light"]) iframe { color-scheme: light; }
`;

const BAR_CSS = `
:host { all: initial; }
.mini {
  position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; display: flex; align-items: center; gap: 14px; height: 44px;
  padding: 0 10px 0 16px; background: var(--cg-raised); box-shadow: 0 -1px 0 var(--cg-rule-2), 0 -12px 30px -16px rgb(0 0 0 / .45);
  font: 14px/20px var(--cg-font); color: var(--cg-ink); white-space: nowrap; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
}
:host([data-scheme="dark"]) .mini { box-shadow: 0 -1px 0 var(--cg-rule-2), 0 -12px 30px -16px rgb(0 0 0 / .9); }
.mini-t { display: flex; align-items: center; gap: 7px; font-weight: 600; color: var(--cg-ink-strong); }
.mini-t svg { width: 16px; height: 16px; flex: none; fill: none; stroke: var(--cg-clay); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.chip { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 9px; border-radius: 99px; background: var(--cg-chip); font-size: 12px; font-weight: 600; color: var(--cg-ink-2); }
.chip.is-clay { background: var(--cg-clay-bg); color: var(--cg-clay-ink); }
.chip.is-good { background: var(--cg-good-bg); color: var(--cg-good-ink); }
.spin { flex: none; width: 12px; height: 12px; box-sizing: border-box; border-radius: 50%; border: 1.5px solid var(--cg-clay-line); border-top-color: var(--cg-clay-ink); animation: sp .9s linear infinite; }
@keyframes sp { to { transform: rotate(360deg); } }
.mini-c { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--cg-ink-2); }
.mini-c b { font-weight: 600; color: var(--cg-ink-strong); }
.mini-c.is-sale { display: flex; }
.mini-c.is-sale > span { flex: none; }
.mini-c.is-sale > .mini-f { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.grow { flex: 1; }
.mini-s { flex: none; color: var(--cg-ink-muted); }
.mini-s b { font-weight: 600; color: var(--cg-ink-strong); font-variant-numeric: tabular-nums; }
button {
  all: unset; box-sizing: border-box; display: inline-flex; align-items: center; height: 28px; padding: 0 10px; border-radius: 6px; cursor: pointer;
  font: 600 13px/1 var(--cg-font); background: var(--cg-chip); box-shadow: inset 0 0 0 1px var(--cg-rule-2); color: var(--cg-ink-strong);
}
button:hover { background: var(--cg-clay-bg); box-shadow: inset 0 0 0 1px var(--cg-clay-line); color: var(--cg-clay-ink); }
button:focus-visible { outline: 2px solid var(--cg-focus); outline-offset: 1px; }
@media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
`;

/** The prototype's `report` icon, stroke by stroke. */
const ICON = ['M4 2.4h5.4l2.8 2.8v8.4H4z', 'M9.2 2.6v2.8H12', 'M6 9.7l1.4 1.4 2.6-2.9'];
function icon(doc: Document): SVGSVGElement {
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of ICON) {
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

function dress(root: ShadowRoot, doc: Document, css: string): void {
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    root.adoptedStyleSheets = [sheet];
  } catch {
    const style = doc.createElement('style');
    style.textContent = css;
    root.append(style);
  }
}

/**
 * A host of ours: a plain `div` with a closed root (hosts.ts, decision X22: neutral names only), in <html> — or in
 * <body> when it stands on the site's page layer.
 */
function hostOf(
  doc: Document,
  registry: ShadowRootRegistry | undefined,
  css: string,
  z: number,
  layer: 'frame' | 'frame-bar' | 'frame-mark',
  parent: Element = doc.documentElement,
): { host: HTMLElement; root: ShadowRoot; remove(): void } {
  const host = doc.createElement('div');
  host.setAttribute('data-host', 'overlay');
  host.setAttribute('data-layer', layer);
  host.style.setProperty('position', 'fixed');
  host.style.setProperty('z-index', String(z));
  const root = host.attachShadow({ mode: 'closed' });
  const unregister = registry?.register(host, root);
  dress(root, doc, css);
  parent.append(host);
  return {
    host,
    root,
    remove() {
      unregister?.();
      host.remove();
    },
  };
}

/**
 * Where a host that stands over the site's page goes: in <html> at `z` (over everything); on the site's page layer, in
 * <body> at that layer less `below` (the highlight a step under the bar).
 */
function placeOf(doc: Document, pageLayer: number | undefined, z: number, below = 0): { readonly z: number; readonly parent: Element } {
  return pageLayer === undefined ? { z, parent: doc.documentElement } : { z: pageLayer - below, parent: doc.body ?? doc.documentElement };
}

const KEY_EVENTS = ['keydown', 'keypress', 'keyup'] as const;

export function createFrameHost(env: FrameHostEnv): FrameHost {
  const { doc, protocol = FRAME_PROTOCOL } = env;
  const win = doc.defaultView as Window;
  let layer: ReturnType<typeof hostOf> | null = null;
  let iframe: HTMLIFrameElement | null = null;
  let port: MessagePort | null = null;
  const queue: object[] = [];
  let visible = false;
  let barHost: ReturnType<typeof hostOf> | null = null;
  let left = 0;
  /** Gone for good: a draw or a show asked before `dispose` and run after it puts nothing into the page. */
  let disposed = false;

  /**
   * The handshake (version 2): the key is ours alone — in the frame's address fragment, which no page script reads
   * (a closed root, another origin). On every `load` of the frame the port goes with the key, a fresh channel
   * after each wait of FRAME_PORT_BACKOFF_MS, until the frame answers `ready` on one of them (for FRAME_PORT_SPAN_MS at
   * most); that one is the port. Nothing the frame or the page posts to this window is listened to.
   */
  const key = randomKey(win);
  let offers: MessagePort[] = [];
  let offerTimer: ReturnType<typeof setTimeout> | undefined;
  const stopOffers = (keep: MessagePort | null): void => {
    clearTimeout(offerTimer);
    for (const offer of offers) if (offer !== keep) offer.close();
    offers = [];
  };
  let failed = false;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  const fail = (): void => {
    clearTimeout(deadline);
    if (port !== null || failed) return;
    stopOffers(null);
    failed = true;
    env.onNoPort?.();
  };
  /** `waited`: ms of the waits since the frame's `load`. */
  const offer = (tries: number, waited: number): void => {
    if (iframe === null || port !== null) return;
    if (waited >= FRAME_PORT_SPAN_MS) {
      fail();
      return;
    }
    const channel = new MessageChannel();
    const mine = channel.port1;
    offers.push(mine);
    mine.onmessage = (message: MessageEvent) => {
      const data = message.data as { t?: unknown; v?: unknown } | null;
      if (port === null) {
        if (typeof data !== 'object' || data === null || data.t !== 'ready') return;
        if (data.v !== protocol) {
          // A frame of another version will not speak this one, however long it is waited for.
          if (protocol !== FRAME_PROTOCOL) fail();
          return;
        }
        port = mine;
        clearTimeout(deadline);
        stopOffers(mine);
        for (const queued of queue.splice(0)) mine.postMessage(queued);
        env.onConnected?.();
        return;
      }
      if (port === mine) env.onMessage(data);
    };
    mine.start();
    iframe.contentWindow?.postMessage({ cg: FRAME_PORT, v: protocol, key }, env.origin, [channel.port2]);
    const step = FRAME_PORT_BACKOFF_MS[Math.min(tries, FRAME_PORT_BACKOFF_MS.length - 1)] as number;
    const wait = Math.min(step, FRAME_PORT_SPAN_MS - waited);
    offerTimer = setTimeout(() => offer(tries + 1, waited + wait), wait);
  };
  /** The frame (re)loaded: its old port is gone with its document; the handshake starts over. */
  const onLoad = (): void => {
    port?.close();
    port = null;
    failed = false;
    stopOffers(null);
    offer(0, 0);
  };

  /** While the layer shows, the site's page hears no key: Esc collapses, the rest stops here. */
  const onKey = (event: KeyboardEvent): void => {
    if (!visible) return;
    event.stopImmediatePropagation();
    if (event.type === 'keydown' && event.key === 'Escape') {
      event.preventDefault();
      env.onEscape();
    }
  };
  for (const type of KEY_EVENTS) win.addEventListener(type, onKey, true);

  const create = (): void => {
    if (layer !== null) return;
    layer = hostOf(doc, env.registry, `${env.tokens}\n${LAYER_CSS}`, FRAME_Z, 'frame');
    layer.host.style.setProperty('inset', '0');
    layer.host.setAttribute('data-scheme', env.scheme());
    box = doc.createElement('div');
    box.className = 'layer';
    box.append(frameOf());
    layer.root.append(box);
    cover(false);
  };
  /** The layer in or out of sight. The one frame of a tab stays laid out: its next screen is drawn at its size, unseen. */
  const cover = (shown: boolean): void => {
    if (layer === null) return;
    if (protocol === FRAME_PROTOCOL) {
      layer.host.style.setProperty('display', shown ? 'block' : 'none');
      return;
    }
    layer.host.style.setProperty('visibility', shown ? 'visible' : 'hidden');
    layer.host.toggleAttribute('inert', !shown);
  };
  let box: HTMLElement | null = null;
  const frameOf = (): HTMLIFrameElement => {
    const made = doc.createElement('iframe');
    made.setAttribute('allow', 'clipboard-write');
    made.setAttribute('referrerpolicy', 'no-referrer');
    made.setAttribute('title', 'Workboard');
    made.addEventListener('load', onLoad);
    made.src = `${env.url}#k=${key}&v=${String(protocol)}&caps=${FRAME_CAPS.join(',')}`;
    iframe = made;
    // A frame that never loads (no answer, a refused address) says no `load` at all: the same end, by the clock.
    clearTimeout(deadline);
    deadline = setTimeout(fail, FRAME_NO_PORT_MS);
    return made;
  };

  const bar = (view: FrameBarView | null): void => {
    if (disposed) return;
    if (view === null || visible) {
      if (barHost !== null) barHost.host.style.setProperty('display', 'none');
      if (view === null) return;
    }
    if (barHost === null) {
      const place = placeOf(doc, env.pageLayer, FRAME_Z - 1);
      barHost = hostOf(doc, env.registry, `${env.tokens}\n${BAR_CSS}`, place.z, 'frame-bar', place.parent);
    }
    barHost.host.setAttribute('data-scheme', env.scheme());
    barHost.host.style.setProperty('left', `${String(left)}px`);
    barHost.host.style.setProperty('right', '0');
    barHost.host.style.setProperty('bottom', '0');
    barHost.host.style.setProperty('height', '44px');
    barHost.host.style.setProperty('display', visible ? 'none' : 'block');
    const root = barHost.root;
    for (const child of [...root.children]) if (child.tagName !== 'STYLE') child.remove();
    const section = doc.createElement('section');
    section.className = 'mini';
    section.setAttribute('aria-label', `${view.title}, свёрнут`);
    const title = doc.createElement('span');
    title.className = 'mini-t';
    title.append(icon(doc), doc.createTextNode(view.title));
    section.append(title);
    if (view.chip !== null) {
      const chip = doc.createElement('span');
      chip.className = `chip${view.chip.tone === 'clay' ? ' is-clay' : view.chip.tone === 'good' ? ' is-good' : ''}`;
      if (view.chip.tone === 'wait') {
        const spin = doc.createElement('i');
        spin.className = 'spin';
        chip.append(spin);
      }
      chip.append(doc.createTextNode(view.chip.text));
      section.append(chip);
    }
    if (view.compare !== null) {
      const line = doc.createElement('span');
      line.className = 'mini-c';
      if ('words' in view.compare) line.textContent = view.compare.words;
      else {
        // A narrow bar cuts the sale's words with the fan («Media Sale to Vi…»): the page, the mark and the sum stay whole.
        line.className = 'mini-c is-sale';
        const head = doc.createElement('span');
        const page = doc.createElement('b');
        page.textContent = view.compare.page;
        head.append(doc.createTextNode('Сверка: '), page);
        line.append(head);
        if (view.compare.sale !== '') {
          const sale = doc.createElement('span');
          sale.className = 'mini-f';
          sale.textContent = `, ${view.compare.sale}`;
          line.append(sale);
        }
        if (view.compare.mark !== '') {
          const mark = doc.createElement('span');
          mark.textContent = `, ${view.compare.mark}`;
          line.append(mark);
        }
      }
      line.title = line.textContent ?? '';
      section.append(line);
    }
    const grow = doc.createElement('span');
    grow.className = 'grow';
    section.append(grow);
    if (view.sales !== null) {
      const sales = doc.createElement('span');
      sales.className = 'mini-s';
      const total = doc.createElement('b');
      total.textContent = view.sales.total;
      sales.append(doc.createTextNode(`${view.sales.label} `), total);
      section.append(sales);
    }
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = view.button;
    button.addEventListener('click', () => env.onBarButton());
    section.append(button);
    root.append(section);
  };

  return {
    warm() {
      if (!disposed) create();
    },
    show() {
      if (disposed) return;
      // A frame that never answered is made again: the next press is a fresh try.
      if (failed && box !== null) {
        failed = false;
        iframe?.removeEventListener('load', onLoad);
        iframe?.remove();
        box.append(frameOf());
      }
      create();
      visible = true;
      cover(true);
      if (barHost !== null) barHost.host.style.setProperty('display', 'none');
      // The board takes the keys: typing there never reaches the site.
      iframe?.focus();
    },
    hide() {
      visible = false;
      cover(false);
      if (doc.activeElement === layer?.host) (doc.activeElement as HTMLElement).blur();
    },
    shown: () => visible,
    exists: () => layer !== null,
    connected: () => port !== null,
    post(message) {
      if (port !== null) port.postMessage(message);
      else queue.push(message);
    },
    bar,
    barShown: () => !disposed && barHost !== null && barHost.host.style.display !== 'none',
    inset(px) {
      left = px;
      barHost?.host.style.setProperty('left', `${String(px)}px`);
    },
    scheme() {
      layer?.host.setAttribute('data-scheme', env.scheme());
      barHost?.host.setAttribute('data-scheme', env.scheme());
    },
    dispose() {
      disposed = true;
      stopOffers(null);
      clearTimeout(deadline);
      for (const type of KEY_EVENTS) win.removeEventListener(type, onKey, true);
      port?.close();
      layer?.remove();
      barHost?.remove();
    },
  };
}

/** The prototype's `.is-hl` over a row of the site: our own frame, the site's node untouched. */
export interface RowHighlight {
  /** Frames the row and keeps the frame on it while it scrolls; the previous one goes. */
  show(row: Element): void;
  clear(): void;
}

const HIGHLIGHT_CSS = `
:host { all: initial; }
.hl { position: fixed; box-sizing: border-box; border-radius: 8px; background: rgb(217 119 87 / .12); box-shadow: inset 0 0 0 1px var(--cg-clay-line), 0 0 0 2px rgb(217 119 87 / .25); pointer-events: none; }
`;

/** `pageLayer` — the site's page layer, as the bar's (FrameHostEnv): the frame stands in <body> a step under it. */
export function createRowHighlight(doc: Document, tokens: string, scheme: () => 'light' | 'dark', pageLayer?: number): RowHighlight {
  const win = doc.defaultView as Window;
  let host: ReturnType<typeof hostOf> | null = null;
  let box: HTMLElement | null = null;
  let row: Element | null = null;
  let frame = 0;
  const follow = (): void => {
    frame = 0;
    if (row === null || box === null || host === null) return;
    if (!row.isConnected) {
      clear();
      return;
    }
    const rect = row.getBoundingClientRect();
    box.style.left = `${String(rect.left - 4)}px`;
    box.style.top = `${String(rect.top - 2)}px`;
    box.style.width = `${String(rect.width + 8)}px`;
    box.style.height = `${String(rect.height + 4)}px`;
    frame = win.requestAnimationFrame(follow);
  };
  function clear(): void {
    if (frame !== 0) win.cancelAnimationFrame(frame);
    frame = 0;
    row = null;
    host?.remove();
    host = null;
    box = null;
  }
  return {
    show(next) {
      clear();
      row = next;
      // Under the bar and the layer, over the site.
      const place = placeOf(doc, pageLayer, FRAME_Z - 2, 1);
      host = hostOf(doc, undefined, `${tokens}\n${HIGHLIGHT_CSS}`, place.z, 'frame-mark', place.parent);
      host.host.setAttribute('data-scheme', scheme());
      host.host.style.setProperty('inset', '0');
      host.host.style.setProperty('pointer-events', 'none');
      box = doc.createElement('div');
      box.className = 'hl';
      host.root.append(box);
      follow();
    },
    clear,
  };
}
