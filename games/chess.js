// Chess: full rules, then the board. A move is [from, to] or [from, to, 'q'|'r'|'b'|'n'], squares 0 (a8) to 63 (h1).
const START = 'rnbqkbnrpppppppp' + ' '.repeat(32) + 'PPPPPPPPRNBQKBNR';
const N = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const D = [[1, 1], [1, -1], [-1, -1], [-1, 1]], O = [[1, 0], [0, 1], [-1, 0], [0, -1]], A = [...D, ...O];
const white = p => p !== ' ' && p < 'a', own = (p, t) => p !== ' ' && white(p) === !t;
const at = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8 ? y * 8 + x : -1;

function attacked(b, s, by) { // is square s attacked by side `by` (0 white, 1 black)?
  const x = s % 8, y = s >> 3, is = (i, c) => i >= 0 && b[i] === (by ? c : c.toUpperCase());
  for (const dx of [-1, 1]) if (is(at(x + dx, y + (by ? -1 : 1)), 'p')) return true;
  for (const [i, j] of N) if (is(at(x + i, y + j), 'n')) return true;
  for (const [i, j] of A) {
    if (is(at(x + i, y + j), 'k')) return true;
    for (let k = 1, q; (q = at(x + i * k, y + j * k)) >= 0; k++) if (b[q] !== ' ') { if (is(q, 'q') || is(q, i && j ? 'b' : 'r')) return true; break }
  }
  return false;
}
const inCheck = (b, t) => attacked(b, b.indexOf(t ? 'k' : 'K'), 1 - t);

function apply(s, [f, to, pr]) {
  const b = [...s.b], p = b[f], k = p.toLowerCase(), t = s.t, took = b[to] !== ' ';
  b[to] = p; b[f] = ' ';
  if (k === 'p' && to === s.ep) b[to + (t ? -8 : 8)] = ' ';
  if (k === 'p' && (to < 8 || to > 55)) b[to] = t ? pr : pr.toUpperCase();
  if (k === 'k' && Math.abs(to - f) === 2) { const r = to > f ? f + 3 : f - 4; b[(f + to) / 2] = b[r]; b[r] = ' ' }
  const lost = { 60: 'KQ', 4: 'kq', 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  const c = [...s.c].filter(x => !lost[f]?.includes(x) && !lost[to]?.includes(x)).join('');
  return { b: b.join(''), t: 1 - t, c, ep: k === 'p' && Math.abs(to - f) === 16 ? (f + to) / 2 : -1, h: k === 'p' || took ? 0 : s.h + 1 };
}

export function moves(s, only = -1) { // every legal move, or just those from one square
  const { b, t } = s, out = [];
  for (let f = 0; f < 64; f++) {
    if (!own(b[f], t) || (only >= 0 && f !== only)) continue;
    const x = f % 8, y = f >> 3, k = b[f].toLowerCase();
    const go = to => { if (k === 'p' && (to < 8 || to > 55)) for (const q of 'qrbn') out.push([f, to, q]); else out.push([f, to]) };
    if (k === 'p') {
      const d = t ? 1 : -1, one = at(x, y + d);
      if (b[one] === ' ') { go(one); if (y === (t ? 1 : 6) && b[one + 8 * d] === ' ') go(one + 8 * d) }
      for (const i of [-1, 1]) { const q = at(x + i, y + d); if (q >= 0 && (own(b[q], 1 - t) || q === s.ep)) go(q) }
    } else for (const [i, j] of { n: N, b: D, r: O, q: A, k: A }[k])
      for (let n = 1, q; (q = at(x + i * n, y + j * n)) >= 0 && !own(b[q], t); n++) { go(q); if (b[q] !== ' ' || k === 'n' || k === 'k') break }
    if (k === 'k' && !inCheck(b, t)) {
      const [K, Q] = t ? 'kq' : 'KQ', clear = (...a) => a.every(i => b[f + i] === ' ');
      if (s.c.includes(K) && clear(1, 2) && !attacked(b, f + 1, 1 - t)) go(f + 2);
      if (s.c.includes(Q) && clear(-1, -2, -3) && !attacked(b, f - 1, 1 - t)) go(f - 2);
    }
  }
  return out.filter(m => !inCheck(apply(s, m).b, t));
}
// The en passant square only makes a position different when a capture there is really possible.
const key = s => s.b + s.t + s.c + (s.ep >= 0 && moves(s).some(m => m[1] === s.ep && s.b[m[0]].toLowerCase() === 'p') ? s.ep : '');
function bare(b) { // not enough pieces left for anyone to win
  const l = [...b].map((p, i) => [p.toLowerCase(), (i % 8 + (i >> 3)) % 2]).filter(([p]) => p !== ' ' && p !== 'k');
  return !l.length || (l.length === 1 && 'bn'.includes(l[0][0])) || l.every(([p, c]) => p === 'b' && c === l[0][1]);
}

/* ---------- pieces, drawn as shapes on a 100 by 100 field ---------- */
const base = '<path d="M27 88a5 5 0 0 1 0-10h46a5 5 0 0 1 0 10z"/>';
const PIECE = {
  p: '<circle cx="50" cy="37" r="13"/><path d="M43 46h14q1 20 13 33H30Q42 66 43 46z"/>' + base,
  r: '<path d="M29 20h10v7h6v-7h10v7h6v-7h10v21l-7 6 3 32H33l3-32-7-6z"/>' + base,
  n: '<path d="M33 79c-1-15 15-20 16-32-7 5-11 7-16 12-4 3-11-1-9-7 3-9 9-14 12-22l1-13 9 7c20 1 30 20 27 55z"/>' + base,
  b: '<circle cx="50" cy="16" r="5"/><path d="M50 19q19 17 15 32-2 8-8 11 2 10 10 17H33q8-7 10-17-6-3-8-11-4-15 15-32z"/>' + base,
  q: '<path d="M22 32l15 17 0-27 13 24 13-24 0 27 15-17-10 47H32z"/><circle cx="22" cy="30" r="5"/><circle cx="37" cy="20" r="5"/><circle cx="63" cy="20" r="5"/><circle cx="78" cy="30" r="5"/>' + base,
  k: '<path d="M46 10h8v8h8v8h-8v10h-8V26h-8v-8h8z"/><path d="M50 40c8-13 30-9 28 8-1 11-9 17-11 31H33c-2-14-10-20-11-31-2-17 20-21 28-8z"/>' + base,
};
const INNER = { b: 'M50 36v16M42 44h16', k: 'M50 44v26', n: 'M45 35l1 .5', r: 'M37 47h26', q: 'M35 69h30', p: '' };
const art = c => { const k = c.toLowerCase(); return `<svg viewBox="0 0 100 100" class="${white(c) ? 'w' : 'b'}" aria-hidden="true"><g class="o">${PIECE[k]}</g><g>${PIECE[k]}</g><path class="i" d="${INNER[k]}"/></svg>` };
const NAME = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
const say = i => 'abcdefgh'[i % 8] + (8 - (i >> 3)), called = c => c === ' ' ? 'empty' : `${white(c) ? 'white' : 'black'} ${NAME[c.toLowerCase()]}`;

const CSS = `
.chess{position:relative;width:100%;height:100%;border-radius:min(var(--r),10px);touch-action:none;user-select:none;-webkit-user-select:none;
 --a:color-mix(in oklab,var(--ink) 9%,var(--bg));--z:color-mix(in oklab,var(--ink) 27%,var(--bg));
 background:conic-gradient(var(--z) 25%,var(--a) 0 50%,var(--z) 0 75%,var(--a) 0) 0 0/25% 25%}
.dark .chess{--a:color-mix(in oklab,var(--ink) 50%,var(--bg));--z:color-mix(in oklab,var(--ink) 26%,var(--bg))}
.chess .sq{position:absolute;inset:0;display:grid;grid-template:repeat(8,1fr)/repeat(8,1fr)}
.chess .sq button{all:unset;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none}
.chess .sq button:focus-visible{outline:3px solid var(--ac);outline-offset:-3px;z-index:1}
.chess .sq button::before{content:"";position:absolute;inset:0;background:var(--ac);opacity:0;transition:opacity .18s}
.chess .sq .last::before{opacity:.38}.chess .sq .sel::before{opacity:.72}
.chess .sq button::after{content:"";position:absolute;inset:34%;border-radius:50%;background:var(--ac);opacity:0;transform:scale(.4);transition:opacity .15s,transform .2s;box-shadow:0 0 0 2px #17181a}
.chess .sq .can::after{opacity:1;transform:none}
.chess .sq .can.hit::after{inset:5%;background:none;box-shadow:inset 0 0 0 4px var(--ac),inset 0 0 0 6px #17181a}
.chess .pc{position:absolute;left:0;top:0;width:12.5%;height:12.5%;pointer-events:none;will-change:transform;transition:transform var(--d) var(--e)}
.chess .pc.up{z-index:3}.chess .pc.held{transition:none}
.chess .pc svg{display:block;width:100%;height:100%;overflow:visible;transition:transform .16s ease-out,opacity .16s ease-out}
.chess .pc.held svg{transform:scale(1.25)}.chess .pc.out svg{transform:scale(.4);opacity:0}
.chess .check svg{filter:drop-shadow(0 0 5px #ff2d2d) drop-shadow(0 0 3px #ff2d2d)}
.chess svg .o{stroke-width:7;stroke-linejoin:round}.chess svg .i{fill:none;stroke-width:4;stroke-linecap:round}
.chess .w{fill:#fffaf2}.chess .w .o,.chess .w .i{stroke:#17181a}
.chess .b{fill:#1d1e22}.chess .b .o,.chess .b .i{stroke:#fffaf2}.chess .b .o{stroke-width:6}
.chess .pick{position:absolute;inset:0;display:grid;place-items:center;background:color-mix(in srgb,var(--bg) 72%,transparent);z-index:5}
.chess .pick div{display:flex;gap:2%;width:92%}.chess .pick button{flex:1;aspect-ratio:1;padding:4px;background:color-mix(in oklab,var(--ink) 38%,var(--bg))}
@media(prefers-reduced-motion:reduce){.chess *,.chess *::before,.chess *::after{transition:none!important}}`;

function view(box, { seat, play }) {
  const root = document.createElement('div'), grid = document.createElement('div'); root.className = 'chess'; grid.className = 'sq';
  const style = document.createElement('style'); style.textContent = CSS;
  const flip = seat === 1, sq = i => flip ? 63 - i : i; // sq() turns a board square into a screen square, and back
  const btn = Array.from({ length: 64 }, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = sq(i); grid.append(b); return b });
  root.append(grid); box.append(style, root);
  const cell = i => btn[sq(i)], pos = i => `translate(${sq(i) % 8 * 100}%,${(sq(i) >> 3) * 100}%)`;
  let s = null, yours = false, sel = -1, legal = [], picking = null, drag = null; const men = new Map(); // square -> piece element

  const put = (i, c) => { const e = document.createElement('div'); e.className = 'pc'; e.innerHTML = art(c); e.c = c; e.style.transform = pos(i); root.append(e); men.set(i, e); return e };
  const remove = (e, slow) => { if (!slow) return e.remove(); e.classList.add('out'); setTimeout(() => e.remove(), 200) };
  // Slides every piece from where it was to where it is now: captures, castling and promotion all fall out of this.
  function arrange(b, anim) {
    const free = [], need = [];
    for (let i = 0; i < 64; i++) { const e = men.get(i), c = b[i]; if (e && e.c !== c) { free.push([i, e]); men.delete(i) } if (c !== ' ' && e?.c !== c) need.push(i) }
    const take = (i, ok) => { const k = free.findIndex(([, e]) => ok(e.c)); if (k < 0) return false; const [[, e]] = free.splice(k, 1); men.set(i, e); e.classList.add('up'); setTimeout(() => e.classList.remove('up'), 600); e.style.transform = pos(i); return e };
    const left = need.filter(i => !take(i, c => c === b[i]));
    for (const i of left) { const pawn = white(b[i]) ? 'P' : 'p', e = (i < 8 || i > 55) && take(i, c => c === pawn); if (e) { e.c = b[i]; e.innerHTML = art(b[i]) } else put(i, b[i]) }
    free.forEach(([, e]) => remove(e, anim));
  }
  function marks() {
    btn.forEach(e => {
      const i = +e.dataset.i, can = sel >= 0 && legal.some(m => m[1] === i), c = e.classList;
      c.toggle('sel', i === sel); c.toggle('can', can); c.toggle('hit', can && (s.b[i] !== ' ' || (i === s.ep && s.b[sel].toLowerCase() === 'p')));
      c.toggle('last', !!s.last?.includes(i)); e.setAttribute('aria-label', `${say(i)}, ${called(s.b[i])}${can ? ', can move here' : ''}`);
    });
    const k = inCheck(s.b, s.t) ? s.b.indexOf(s.t ? 'k' : 'K') : -1; men.forEach((e, i) => e.classList.toggle('check', i === k));
  }
  const choose = i => { sel = yours && i >= 0 && own(s.b[i], seat) ? i : -1; legal = sel < 0 ? [] : moves(s, sel); marks() };
  function go(to) {
    const l = legal.filter(m => m[1] === to); if (!l.length) return false;
    if (l.length === 1) { sel = -1; legal = []; play(l[0]); return true }
    picking = document.createElement('div'); picking.className = 'pick'; const row = document.createElement('div'); picking.append(row);
    const stop = () => { picking?.remove(); picking = null };
    for (const m of l) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = art(seat ? m[2] : m[2].toUpperCase()); b.setAttribute('aria-label', 'Promote to ' + NAME[m[2]]); b.onclick = e => { e.stopPropagation(); stop(); sel = -1; legal = []; play(m) }; row.append(b) }
    picking.onclick = () => { stop(); choose(-1) };
    root.append(picking); row.firstChild.focus({ preventScroll: true }); return true;
  }

  // Tap a piece then a square, drag a piece, or use the keyboard: all three end in choose() and go().
  const under = e => { const r = root.getBoundingClientRect(), x = Math.floor((e.clientX - r.x) / r.width * 8), y = Math.floor((e.clientY - r.y) / r.height * 8); return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : sq(y * 8 + x) };
  grid.onpointerdown = e => {
    if (!s || drag || e.button) return; const i = under(e), was = sel;
    if (sel >= 0 && go(i)) return;
    choose(i); if (sel < 0) return;
    drag = { id: e.pointerId, i, again: was === i, x: e.clientX, y: e.clientY, e: men.get(i), on: false }; try { grid.setPointerCapture(e.pointerId) } catch { }
  };
  grid.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    if (!drag.on) { drag.on = true; drag.e.classList.add('held', 'up') }
    const r = root.getBoundingClientRect(), w = r.width / 8;
    drag.e.style.transform = `translate(${e.clientX - r.x - w / 2}px,${e.clientY - r.y - w / 2}px)`;
  };
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
    if (!d.on) { if (d.again) choose(-1); return }
    d.e.classList.remove('held'); setTimeout(() => d.e.classList.remove('up'), 600);
    const to = e.type === 'pointerup' ? under(e) : -1;
    if (sel !== d.i || !go(to)) { d.e.style.transform = pos(d.i); if (sel === d.i && to !== d.i) choose(-1) }
    else if (picking) d.e.style.transform = pos(d.i);
  };
  grid.onpointerup = grid.onpointercancel = drop;
  grid.onclick = e => { if (e.detail) return; const i = +e.target.dataset.i; if (!(sel >= 0 && go(i))) choose(sel === i ? -1 : i) }; // keyboard only
  grid.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key], n = btn.indexOf(e.target) + d; if (d && btn[n]) { e.preventDefault(); btn[n].focus() } };

  return {
    show(next, { yours: y, animate }) {
      picking?.remove(); picking = null; if (drag) { drag.e.classList.remove('held'); drag.e.style.transform = pos(drag.i); drag = null }
      s = next; yours = y; sel = -1; legal = [];
      if (!animate) { men.forEach(e => e.remove()); men.clear() }
      arrange(s.b, animate); marks();
    },
  };
}

export default {
  name: 'Chess', seats: ['White', 'Black'], draw: true,
  start: () => { const s = { b: START, t: 0, c: 'KQkq', ep: -1, h: 0 }; return { ...s, seen: { [key(s)]: 1 } } },
  turn: s => s.t,
  play(s, m) {
    if (!Array.isArray(m)) return null;
    const ok = moves(s).find(q => q[0] === m[0] && q[1] === m[1] && q[2] === m[2]); if (!ok) return null;
    const n = apply(s, ok), k = key(n), seen = n.h ? { ...s.seen } : {}; seen[k] = (seen[k] || 0) + 1;
    return { ...n, seen, last: [ok[0], ok[1]] };
  },
  over(s) {
    if (!moves(s).length) return inCheck(s.b, s.t) ? { win: 1 - s.t, how: 'Checkmate' } : { win: null, how: 'Stalemate' };
    if (bare(s.b)) return { win: null, how: 'Not enough pieces to win' };
    if (s.h >= 100) return { win: null, how: '50 moves without progress' };
    if (Object.values(s.seen).some(n => n > 2)) return { win: null, how: 'Same position three times' };
    return null;
  },
  hint: s => inCheck(s.b, s.t) ? 'Check' : '',
  view,
};
