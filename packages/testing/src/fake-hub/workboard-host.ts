// The one frame of a tab on the stand (contracts report-board.ts protocol 3): the fake hub serves a small stub at
// `/workboard/frame/host` that plays the frame's side of the contract — the port with the key, `ready` with version 3,
// `rows:subscribe`, a screen per `ctx` and `hide`, every message with its `openId`, `shown` — over the same data as the
// stubs of version 2 (report-board.ts, workboard-customs.ts, workboard-forms.ts). It is NOT Workboard: Hub draws that.
//
// - The board and «Кастомы» live as long as the frame; a form is made for its `openId`, and one closed without a send
//   gives its text back to the same screen, page and fan alone.
// - Rows held: a screen is drawn from them with nothing asked. `rows:off`: it asks through the port, as in version 2.
//   The line at the top says where the screen came from, and what the port said last.

/** The stub frame: plain HTML and a script, the look and the ids of version 2's stubs. */
export function hostFrameHtml(): string {
  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Workboard (стенд)</title>
<style>
:root { color-scheme: light dark; --ink:#1f1e1b; --muted:#6b675e; --line:#e4e0d6; --bg:#faf9f5; --raised:#fff; --clay:#c96442; --scrim:rgb(31 30 27 / .38); }
@media (prefers-color-scheme: dark) { :root { --ink:#e2dfd3; --muted:#a39e93; --line:#3a372f; --bg:#1b1a17; --raised:#262420; --clay:#e08566; --scrim:rgb(0 0 0 / .55); } }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; font: 13px/18px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; color: var(--ink); }
body.page { background: var(--bg); } body.form { background: var(--scrim); display: grid; place-items: center; }
.form main { width: min(460px, calc(100vw - 32px)); background: var(--raised); border: 1px solid var(--line); border-radius: 12px; }
header { display: flex; align-items: center; gap: 12px; height: 46px; padding: 0 12px 0 16px; border-bottom: 1px solid var(--line); background: var(--raised); border-radius: 12px 12px 0 0; }
header b { font-size: 15px; font-weight: 600; } .grow { flex: 1; } .stub, #log { color: var(--muted); }
#log { padding: 6px 16px; min-height: 30px; border-bottom: 1px solid var(--line); }
button { font: inherit; height: 28px; padding: 0 10px; border-radius: 7px; border: 1px solid var(--line); background: var(--raised); color: var(--ink); cursor: pointer; }
table { width: calc(100% - 32px); margin: 12px 16px; border-collapse: collapse; background: var(--raised); border: 1px solid var(--line); }
td { padding: 7px 12px; border-bottom: 1px solid var(--line); } td:last-child { text-align: right; font-variant-numeric: tabular-nums; }
.fields { display: grid; gap: 10px; padding: 14px 16px; } .fields b { font-weight: 600; }
textarea, input { font: inherit; color: var(--ink); background: var(--bg); border: 1px solid var(--line); border-radius: 8px; padding: 7px 9px; width: 100%; }
</style></head>
<body><main>
<header hidden><b id="title"></b><span class="stub">Стенд: заглушка Workboard</span><span class="grow"></span><button id="refused">Запрос мимо списка</button><button id="collapse">Свернуть</button></header>
<div id="log"></div><div id="body"></div>
</main>
<script>
(() => {
  const TITLES = { report: 'Отчёт смены', customs: 'Кастомы', custom: 'Записать кастом', ask: 'Спросить' };
  const OFF_LIST = { report: ['GET', '/api/v1/auth/devices'], customs: ['POST', '/api/v1/custom-orders/findings/1'], custom: ['GET', '/api/v1/custom-orders'], ask: ['GET', '/api/v1/custom-orders'] };
  const el = (id) => document.getElementById(id);
  const usd = (mills) => mills === null ? '' : '$' + (mills / 1000).toFixed(2);
  const views = new Map(), drafts = new Map(), waiting = new Map();
  let port = null, top = null, seq = 0, rows = null, cursor = null, link = '';
  const send = (message) => port && port.postMessage(message);
  const say = (view, message) => send({ ...message, openId: view.openId });
  const log = (line) => { el('log').textContent = line; window.__stubAt = performance.timeOrigin + performance.now(); };
  const api = (view, method, path, body) => new Promise((resolve) => { const id = 'q' + (++seq); waiting.set(id, resolve); say(view, { t: 'fetch', id, method, path, body: body === undefined ? null : JSON.stringify(body) }); });
  const of = (kind) => [...rows.values()].filter((row) => row.k === kind).map((row) => row.x);
  const table = (lines) => {
    const made = document.createElement('table');
    for (const cells of lines) { const tr = document.createElement('tr'); for (const text of cells) { const td = document.createElement('td'); td.textContent = text; tr.append(td); } made.append(tr); }
    return made;
  };
  const LISTS = {
    report: { kind: 'sale', path: '/api/v1/shift-reports/current', read: (body) => body.sales, line: (s) => [s.pageLabel, s.words, usd(s.netMills)] },
    customs: { kind: 'custom', path: '/api/v1/custom-orders', read: (body) => body.orders, line: (o) => [o.code + ' · ' + o.pageLabel, o.fan, o.task, o.step, usd(o.priceMills)] },
  };
  const draw = (view) => {
    if (view !== top) return;
    document.body.className = view.form ? 'form' : 'page';
    document.querySelector('header').hidden = false;
    el('title').textContent = TITLES[view.screen];
    el('body').replaceChildren(view.form ?? view.table ?? '');
  };
  const list = (view, items, from) => { view.table = table(items.map(LISTS[view.screen].line)); draw(view); if (view === top) log(from + ': ' + items.length + link); };
  const load = async (view) => {
    const { kind, path, read } = LISTS[view.screen];
    if (rows !== null) return list(view, of(kind), 'из строк');
    const answer = await api(view, 'GET', path);
    if (answer.error || answer.status >= 300) log(path + ': ' + (answer.error || answer.status)); else list(view, read(JSON.parse(answer.body)), 'через порт');
  };
  const formOf = (view, fan) => {
    const made = document.createElement('div'); made.className = 'fields';
    made.innerHTML = '<div>Страница <b></b></div><div>Фан <b></b></div><div id="known"></div><textarea id="text" rows="4"></textarea><button id="go">Готово</button>';
    const [page, who] = made.querySelectorAll('b');
    page.textContent = fan.pageLabel; who.textContent = (fan.name || '') + ' (' + fan.fanRef + ')';
    const text = made.querySelector('#text'), pair = view.screen + '|' + fan.pageLabel + '|' + fan.fanRef;
    text.value = drafts.get(pair) ?? '';
    text.oninput = () => drafts.set(pair, text.value);
    if (rows !== null) made.querySelector('#known').textContent = of('fan').filter((one) => one.page === fan.pageLabel).map((one) => 'строки фана ' + one.fan).join(', ');
    made.querySelector('#go').onclick = async () => {
      const custom = view.screen === 'custom';
      const answer = custom ? await api(view, 'POST', '/api/v1/custom-orders', { pageLabel: fan.pageLabel, fan: fan.fanRef, card: { task: text.value } })
        : await api(view, 'POST', '/api/v1/team/questions', { kind: 'free_paid', pageLabel: fan.pageLabel, fanRef: fan.fanRef, text: text.value, door: 'extension' });
      if (answer.error || answer.status >= 300) { log('не записалось: ' + (answer.error || answer.status)); return; }
      drafts.delete(pair);
      window.__stubWrote = answer.rows ?? null;
      say(view, custom ? { t: 'done', screen: 'custom', code: JSON.parse(answer.body).order.code } : { t: 'done', screen: 'ask' });
    };
    return made;
  };
  const open = (ctx) => {
    const from = performance.now();
    let view = views.get(ctx.openId);
    if (view === undefined) {
      view = { openId: ctx.openId, screen: ctx.screen, form: null, table: null };
      views.set(ctx.openId, view);
      if (ctx.fan) view.form = formOf(view, ctx.fan);
    }
    top = view; draw(view);
    const drawn = () => requestAnimationFrame(() => say(view, { t: 'shown', openId: view.openId, ms: performance.now() - from }));
    if (view.form !== null) { log(''); drawn(); } else void load(view).then(drawn);
  };
  const hide = (openId) => { const view = views.get(openId); if (view && view.form !== null) views.delete(openId); if (top === view) top = null; };
  const apply = (changes) => { for (const row of changes) { const key = row.k + ':' + row.i; if ('del' in row) rows.delete(key); else rows.set(key, row); } };
  const again = () => { if (top !== null && top.form === null) void load(top); };
  const take = (m) => {
    if (m.t === 'ctx') open(m);
    else if (m.t === 'hide') hide(m.openId);
    else if (m.t === 'fetch:result') { waiting.get(m.id)?.(m); waiting.delete(m.id); }
    else if (m.t === 'rows:snapshot') { rows = new Map(); cursor = m.state.cursor; apply(m.state.rows); again(); }
    else if (m.t === 'rows:off') { rows = null; again(); }
    else if (m.t === 'rows:link') { link = m.state === 'up' ? '' : ' (' + m.state + ')'; }
    else if (m.t === 'rows:event' && m.event.t === 'rows' && rows !== null) {
      if (m.event.prev !== cursor) { send({ t: 'rows:resync' }); return; }
      apply(m.event.changes); cursor = m.event.cursor; again();
    }
  };
  const key = new URLSearchParams(location.hash.slice(1)).get('k');
  window.addEventListener('message', (event) => {
    if (port !== null || event.source !== window.parent) return;
    const data = event.data;
    if (!data || data.cg !== 'report-board/port' || data.key !== key || !event.ports[0]) return;
    port = event.ports[0];
    port.onmessage = (e) => take(e.data);
    port.postMessage({ t: 'ready', v: 3 });
    send({ t: 'rows:subscribe', cursor: null, epoch: null });
  });
  el('collapse').onclick = () => top && say(top, { t: 'collapse' });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && top) say(top, { t: 'collapse' }); });
  el('refused').onclick = async () => { const view = top, [method, path] = OFF_LIST[view.screen]; const answer = await api(view, method, path); log('запрос мимо списка: ' + (answer.error || answer.status)); };
})();
</script>
</body></html>`;
}
