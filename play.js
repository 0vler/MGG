// Plays any game in games/ with the friend in your room. A game file only knows its own rules and drawing;
// turns, sending moves, reconnecting, resigning, draws and rematches all happen here. See games/README.md.
import { room } from './room.js';

const KEY = 'hub-match', rnd = () => crypto.getRandomValues(new Uint32Array(1))[0];
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// match = {id, game, seed, seats:[id,id], log:[moves]}. Everything else is worked out from it.
let match = null, G = null, state = null, end = null, view = null, ui = null;
let offer = '', asked = '', gone = false, leaving = false; const closed = new Set();

let my = 0; const mine = () => my;
const whoAmI = m => { const i = m.seats.indexOf(room.id); return i < 0 ? 1 - Math.max(0, m.seats.indexOf(room.friendId)) : i };
const friend = () => room.others[0]?.name || 'Your friend';
const store = () => { try { match ? sessionStorage.setItem(KEY, JSON.stringify(match)) : sessionStorage.removeItem(KEY) } catch { } };
const lawful = m => m && typeof m.id === 'string' && /^[a-z0-9-]{1,40}$/.test(m.game) && Number.isInteger(m.seed) && Array.isArray(m.seats) && m.seats.length === 2 && Array.isArray(m.log) && m.log.length < 5000;

// One step of the match. Returns [state, end], or null if the move isn't allowed.
function step(g, seed, s, m, i) {
  if (m?.$ === 'resign' && (m.p === 0 || m.p === 1)) return [s, { win: 1 - m.p, how: 'resign' }];
  if (m?.$ === 'draw' && g.draw) return [s, { win: null, how: 'Draw agreed' }];
  let n = null; try { n = g.play(s, m, g.turn(s), seeded(seed + i + 1)) } catch { }
  return n && [n, g.over(n)];
}

async function open(m, tell) {
  let g; try { g = (await import(`./games/${m.game}.js`)).default } catch { return false }
  let s = g.start(seeded(m.seed)), e = null;
  for (let i = 0; i < m.log.length; i++) { const r = e ? null : step(g, m.seed, s, m.log[i], i); if (!r) return false; [s, e] = r }
  const again = match?.id === m.id && view;
  match = m; my = whoAmI(m); G = g; state = s; end = e; offer = asked = ''; gone = leaving = false; store();
  if (tell) room.send({ t: 'sync', match });
  shell();
  if (!again) { view?.close?.(); ui.box.replaceChildren(); view = g.view(ui.box, { seat: mine(), play: move }) }
  view.show(state, { yours: !end && g.turn(state) === mine(), animate: !!again });
  draw(); return true;
}

function add(m, local) {
  const r = !end && step(G, match.seed, state, m, match.log.length); if (!r) return false;
  match.log.push(m); [state, end] = r; offer = asked = ''; leaving = false; store();
  if (local) room.send({ t: 'move', id: match.id, i: match.log.length - 1, m });
  view.show(state, { yours: !end && G.turn(state) === mine(), animate: true }); draw(); return true;
}
const move = m => !end && !gone && G.turn(state) === mine() && add(m, true);

function shut(tell) {
  if (match) { closed.add(match.id); if (tell) room.send({ t: 'quit', id: match.id }) }
  match = null; store(); view?.close?.(); view = null; ui?.d.close(); play.onclose?.();
}
const fresh = (game, first) => ({ id: rnd().toString(36) + rnd().toString(36), game, seed: rnd() >>> 1, seats: first ? [room.id, room.friendId] : [room.friendId, room.id], log: [] });

/* ---------- messages from the friend ---------- */
let queue = Promise.resolve();
room.addEventListener('message', e => queue = queue.then(() => hear(e.detail)).catch(() => { }));
async function hear(d) {
  if (d?.t === 'sync' && lawful(d.match)) {
    const m = d.match;
    if (closed.has(m.id)) return room.send({ t: 'quit', id: m.id });
    if (match?.id === m.id) {
      const a = match.log.length, b = m.log.length;
      if (a === b && same(match.log, m.log)) return;
      if (b > a || (a === b && !room.isHost)) return open({ ...match, log: m.log });
      return room.send({ t: 'sync', match });
    }
    // Two different matches at once: the room owner's wins, unless it's already over.
    if (match && !end && !gone && room.isHost) return room.send({ t: 'sync', match });
    return open(m);
  }
  if (!match || d?.id !== match.id) return;
  if (d.t === 'move') {
    const by = d.m?.$ === 'resign' ? d.m.p : d.m?.$ === 'draw' ? (asked === 'draw' ? 1 - mine() : -1) : G.turn(state);
    if (d.i !== match.log.length || by !== 1 - mine() || !add(d.m)) room.send({ t: 'sync', match });
  }
  if (d.t === 'offer' && ['draw', 'rematch'].includes(d.k)) { if (d.k === 'rematch' && asked === 'rematch') { if (room.isHost) rematch() } else offer = d.k; draw() }
  if (d.t === 'decline') { asked = asked && 'no'; draw() }
  if (d.t === 'quit') { closed.add(match.id); gone = true; draw(); try { sessionStorage.removeItem(KEY) } catch { } }
}
room.addEventListener('together', async () => {
  if (match) { if (!gone) room.send({ t: 'sync', match }); return }
  let m; try { m = JSON.parse(sessionStorage.getItem(KEY)) } catch { }
  if (lawful(m)) queue = queue.then(() => match || open(m, true));
});
room.addEventListener('change', () => match && draw());

const rematch = () => open(fresh(match.game, my === 1), true);
const ask = k => { asked = k; room.send({ t: 'offer', id: match.id, k }); draw() };

// Each side's color, the same on both screens. If both players picked the same one, the second side gets another.
function hues() {
  const a = [0, 1].map(i => i === mine() ? play.me().col : room.others[0]?.col || '#e8e4da');
  if (a[0] === a[1]) a[1] = a[0] === '#e8e4da' ? '#56b8ff' : '#e8e4da';
  return a;
}

/* ---------- the screen around every game ---------- */
function shell() {
  if (!ui) {
    const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('play.css', import.meta.url); document.head.append(css);
    const d = el('dialog'); d.id = 'play'; d.setAttribute('aria-labelledby', 'play-name');
    const top = el('header'), back = el('button', 'soft', 'Leave'), name = el('h2'), code = el('span', 'mu');
    name.id = 'play-name'; back.onclick = () => { if (end || gone || !match.log.length) shut(true); else { leaving = true; draw() } };
    top.append(back, name, code);
    const them = el('div', 'seat'), box = el('div', 'game'), me = el('div', 'seat'), say = el('p'), acts = el('div', 'acts');
    say.setAttribute('role', 'status'); const foot = el('footer'); foot.append(say, acts);
    d.append(top, them, box, me, foot); document.body.append(d);
    d.addEventListener('cancel', e => { e.preventDefault(); back.click() });
    ui = { d, name, code, them, me, box, say, acts, back };
  }
  ui.d.classList.toggle('dark', getComputedStyle(document.body).colorScheme === 'dark');
  if (!ui.d.open) ui.d.showModal();
}
function person(at, who, seat, on) {
  const f = el('span', 'face', [...(who.initial || who.name || '?')][0].toUpperCase()); f.style.background = who.col; f.style.color = '#14151a'; f.ariaHidden = 'true';
  at.replaceChildren(f, el('b', '', who.name), el('span', 'mu', (typeof G.seats === 'function' ? G.seats(state) : G.seats)?.[seat] || '')); at.classList.toggle('on', on);
}
function draw() {
  if (!match || !ui) return;
  const me = mine(), t = end || gone ? -1 : G.turn(state), away = room.status !== 'together';
  ui.name.textContent = G.name; ui.code.textContent = 'Room ' + room.code;
  const col = hues(); col.forEach((c, i) => ui.d.style.setProperty('--p' + i, c));
  person(ui.them, { name: friend(), col: col[1 - me] }, 1 - me, t === 1 - me);
  person(ui.me, { name: 'You', initial: play.me().name, col: col[me] }, me, t === me);
  let text, b = [];
  const act = (label, fn, main) => b.push([label, fn, main]);
  const send = k => () => { room.send({ t: k, id: match.id }); offer = ''; draw() };
  if (leaving) { text = 'Leave this game? It ends for both of you.'; act('Leave game', () => shut(true), 1); act('Keep playing', () => { leaving = false; draw() }) }
  else if (gone && !end) { text = `${friend()} left the game.`; act('Back to games', () => shut(), 1) }
  else if (end) {
    const w = end.win, how = end.how === 'resign' ? (w === me ? `${friend()} resigned` : 'You resigned') : end.how;
    text = `${how}. ${w == null ? "It's a draw." : w === me ? 'You win!' : `${friend()} wins.`}`;
    if (gone) text += ` ${friend()} went back to the games.`;
    else if (away) text += ` ${friend()} is disconnected.`;
    else if (offer === 'rematch') { text += ` ${friend()} wants a rematch.`; act('Rematch', rematch, 1) }
    else if (asked === 'rematch') text += ` Waiting for ${friend()}…`;
    else act('Rematch', () => ask('rematch'), 1);
    act('Back to games', () => shut(true));
  } else {
    text = t === me ? 'Your turn' : `${friend()}'s turn`; const h = G.hint?.(state, t === me); if (h) text = `${h}. ${text}`;
    text = G.status?.(state, me, friend()) || text;
    if (away) text = `${friend()} is disconnected. The game continues when they're back.`;
    else if (offer === 'draw') { text = `${friend()} offers a draw.`; act('Accept draw', () => { if (offer === 'draw') add({ $: 'draw' }, true) }, 1); act('Decline', send('decline')) }
    else {
      if (asked === 'draw') text = `Draw offered. ${text}`; if (asked === 'no') text = `Draw declined. ${text}`;
      if (G.draw && !asked && match.log.length > 1) act('Offer draw', () => ask('draw'));
      if (match.log.length > 1) act('Resign', () => { resign = true; draw() });
    }
    if (resign) { text = 'Resign this game?'; b = []; act('Resign', () => { resign = false; add({ $: 'resign', p: me }, true) }, 1); act('Keep playing', () => { resign = false; draw() }) }
  }
  if (end || gone) resign = false;
  if (ui.say.textContent !== text) ui.say.textContent = text;
  ui.acts.replaceChildren(...b.map(([label, fn, main]) => { const x = el('button', main ? 'fill' : 'soft', label); x.onclick = fn; return x }));
}
let resign = false;

export const play = {
  // Set by the main screen: who am I, and what to do when the game screen closes.
  me: () => ({ name: 'You', col: '#e8e4da' }), onclose: null,
  // Opens a game for both players. Returns false if nobody else is here yet.
  async start(game) { return room.together && !match ? open(fresh(game, rnd() % 2), true) : false },
};
