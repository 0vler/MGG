// Checkers (American rules): jumps are required, and a piece keeps jumping while it can. Squares are 0 to 63 from the top left.
// a and b are the two sides' pieces, A and B their kings. A move is [from, to]; every jump of a chain is its own move.
import { el, still, disc, BASE } from './kit.js';
const START = Array.from({ length: 64 }, (_, i) => (i % 8 + (i >> 3)) % 2 === 0 ? ' ' : i < 24 ? 'b' : i > 39 ? 'a' : ' ').join('');
const own = (p, t) => p.toLowerCase() === 'ab'[t], king = p => p !== ' ' && p < 'a';
const at = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8 ? y * 8 + x : -1;

function moves(s) {
  const steps = [], jumps = [];
  for (let f = 0; f < 64; f++) {
    const p = s.b[f]; if (!own(p, s.t) || (s.j >= 0 && f !== s.j)) continue;
    for (const j of king(p) ? [-1, 1] : [s.t ? 1 : -1]) for (const i of [-1, 1]) {
      const x = f % 8, y = f >> 3, near = at(x + i, y + j), far = at(x + 2 * i, y + 2 * j);
      if (near >= 0 && s.b[near] === ' ') steps.push([f, near]);
      else if (far >= 0 && own(s.b[near], 1 - s.t) && s.b[far] === ' ') jumps.push([f, far]);
    }
  }
  return jumps.length || s.j >= 0 ? jumps : steps;
}
const jump = ([f, to]) => Math.abs(to - f) > 9, forced = s => { const m = moves(s); return m.length > 0 && jump(m[0]) };

const CROWN = '<path class="dk" d="M31 64L28 37l12 9 10-15 10 15 12-9-3 27z"/>';
const CSS = BASE + `
.ck{border-radius:min(var(--r),10px);--a:color-mix(in oklab,var(--ink) 6%,var(--bg));--z:color-mix(in oklab,var(--ink) 27%,var(--bg));
 background:conic-gradient(var(--z) 25%,var(--a) 0 50%,var(--z) 0 75%,var(--a) 0) 0 0/25% 25%}
.ck .hit{width:12.5%;height:12.5%}.ck .hit[tabindex="-1"]{cursor:default}
.ck .hit::before{content:"";position:absolute;inset:0;background:var(--ac);opacity:0;transition:opacity .18s}
.ck .last::before{opacity:.3}.ck .sel::before{opacity:.72}
.ck .hit::after{content:"";position:absolute;inset:34%;border-radius:50%;background:var(--ac);opacity:0;transform:scale(.4);transition:opacity .15s,transform .2s;box-shadow:0 0 0 2px #17181a}
.ck .can::after{opacity:1;transform:none}
.ck .pc{position:absolute;left:0;top:0;width:12.5%;height:12.5%;pointer-events:none;will-change:transform;transition:transform var(--d) var(--e)}
.ck .pc.up{z-index:3}.ck .pc.held{transition:none}
.ck .pc>div{transition:transform .18s ease-out,opacity .18s ease-out}.ck .pc.held>div{transform:scale(1.2)}
.ck .pc.out>div{transform:scale(.3);opacity:0;transition-delay:.12s}
.ck .pc .cr{opacity:0;transform:scale(.3);transform-origin:50px 50px;transition:transform .35s .2s cubic-bezier(.2,1.4,.4,1),opacity .2s .2s}.ck .pc.king .cr{opacity:1;transform:none}
.ck .pc::before{content:"";position:absolute;inset:1.5%;border-radius:50%;box-shadow:0 0 0 3px var(--ac);opacity:0;transition:opacity .2s}.ck .pc.must::before{opacity:1}`;

function view(box, { seat, play }) {
  const root = el('gm ck'), flip = seat === 1, sq = i => flip ? 63 - i : i; // sq() turns a board square into a screen square, and back
  const btn = Array.from({ length: 64 }, (_, k) => { const b = el('hit', '', 'button'); b.i = sq(k); b.style.cssText = `left:${k % 8 * 12.5}%;top:${(k >> 3) * 12.5}%`; if ((k % 8 + (k >> 3)) % 2 === 0) { b.tabIndex = -1; b.ariaHidden = 'true' } return b });
  root.append(...btn); box.append(el('', CSS, 'style'), root);
  const pos = i => `translate(${sq(i) % 8 * 100}%,${(sq(i) >> 3) * 100}%)`;
  let s = null, yours = false, sel = -1, all = [], drag = null; const men = new Map(); // square -> piece element

  const put = i => { const side = own(s.b[i], 1) ? 1 : 0, e = el('pc', `<div>${disc(side, `<g class="cr">${CROWN}</g>`)}</div>`); e.side = side; e.style.transform = pos(i); root.append(e); men.set(i, e) };
  // Slides each piece from where it was to where it is now, and shrinks the ones that were taken.
  function arrange(anim) {
    const free = [], need = [];
    for (let i = 0; i < 64; i++) { const e = men.get(i), side = s.b[i] === ' ' ? -1 : own(s.b[i], 1) ? 1 : 0; if (e && e.side !== side) { free.push([i, e]); men.delete(i) } if (side >= 0 && e?.side !== side) need.push([i, side]) }
    for (const [i, side] of need) {
      const k = free.findIndex(([, e]) => e.side === side); if (k < 0) { put(i); continue }
      const [[was, e]] = free.splice(k, 1), hop = jump([was, i]) && !e.dropped && !still(root); men.set(i, e); e.style.transform = pos(i);
      e.classList.add('up'); setTimeout(() => e.classList.remove('up'), 600);
      if (hop) e.firstChild.animate(Array.from({ length: 21 }, (_, k) => ({ transform: `scale(${1 + .28 * Math.sin(k / 20 * Math.PI)})` })), { duration: parseFloat(getComputedStyle(root).getPropertyValue('--d')) * .7 || 300 });
    }
    free.forEach(([, e]) => { if (!anim) return e.remove(); e.classList.add('out'); setTimeout(() => e.remove(), 340) });
    men.forEach((e, i) => { e.classList.toggle('king', king(s.b[i])); e.dropped = false });
  }
  function marks() {
    const must = yours && all.length && jump(all[0]);
    btn.forEach(b => {
      const p = s.b[b.i], can = sel >= 0 && all.some(m => m[0] === sel && m[1] === b.i), k = sq(b.i);
      b.classList.toggle('sel', b.i === sel); b.classList.toggle('can', can); b.classList.toggle('last', !!s.last?.includes(b.i));
      b.ariaLabel = `Row ${(k >> 3) + 1}, column ${k % 8 + 1}, ${p === ' ' ? 'empty' : (own(p, seat) ? 'your ' : "friend's ") + (king(p) ? 'king' : 'piece')}${can ? ', can move here' : ''}`;
    });
    men.forEach((e, i) => e.classList.toggle('must', !!must && sel < 0 && all.some(m => m[0] === i)));
  }
  const choose = i => { sel = yours && all.some(m => m[0] === i) ? i : -1; marks() };
  function go(to) { const m = all.find(m => m[0] === sel && m[1] === to); if (!m || !yours) return false; sel = -1; play(m); return true }

  // Tap a piece then a square, drag a piece, or use the keyboard: all three end in choose() and go().
  const under = e => { const r = root.getBoundingClientRect(), x = Math.floor((e.clientX - r.x) / r.width * 8), y = Math.floor((e.clientY - r.y) / r.height * 8), k = at(x, y); return k < 0 ? -1 : sq(k) };
  root.onpointerdown = e => {
    if (!s || drag || e.button) return; const i = under(e), was = sel;
    if (sel >= 0 && go(i)) return;
    choose(i); if (sel < 0) { if (s.j >= 0) choose(s.j); return }
    drag = { id: e.pointerId, i, again: was === i, x: e.clientX, y: e.clientY, e: men.get(i), on: false }; try { root.setPointerCapture(e.pointerId) } catch { }
  };
  root.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; drag.on = true; drag.e.classList.add('held', 'up') }
    const r = root.getBoundingClientRect(), w = r.width / 8; drag.e.style.transform = `translate(${e.clientX - r.x - w / 2}px,${e.clientY - r.y - w / 2}px)`;
  };
  root.onpointerup = root.onpointercancel = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
    if (!d.on) { if (d.again && s.j < 0) choose(-1); return }
    d.e.classList.remove('held'); d.e.dropped = true; setTimeout(() => d.e.classList.remove('up'), 600);
    if (e.type !== 'pointerup' || !go(under(e))) { d.e.dropped = false; d.e.style.transform = pos(d.i) }
  };
  btn.forEach(b => b.onclick = e => { if (!e.detail && !go(b.i)) choose(sel === b.i && s.j < 0 ? -1 : b.i) }); // keyboard only
  const dark = btn.filter(b => b.tabIndex >= 0);
  root.addEventListener('keydown', e => { // dark squares only touch at their corners, so step by row and by every second square
    const k = sq(e.target.i), d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [k % 8 ? -1 : 1, -1], ArrowDown: [k % 8 < 7 ? 1 : -1, 1] }[e.key]; if (!d || !dark.includes(e.target)) return;
    e.preventDefault(); btn[at(k % 8 + d[0], (k >> 3) + d[1])]?.focus({ preventScroll: true });
  });

  return {
    show(n, { yours: y, animate }) {
      if (drag) { drag.e.classList.remove('held'); drag.e.style.transform = pos(drag.i); drag = null }
      s = n; yours = y; all = moves(s); sel = -1;
      if (!animate) { men.forEach(e => e.remove()); men.clear() }
      arrange(animate); if (yours && s.j >= 0) sel = s.j; marks();
    },
  };
}

export default {
  name: 'Checkers', draw: true,
  seats: s => [0, 1].map(t => `${[...s.b].filter(p => own(p, t)).length} left`),
  start: () => ({ b: START, t: 0, j: -1, h: 0 }),
  turn: s => s.t,
  play(s, m) {
    if (!Array.isArray(m)) return null;
    const ok = moves(s).find(q => q[0] === m[0] && q[1] === m[1]); if (!ok) return null;
    const [f, to] = ok, b = [...s.b], took = jump(ok), crown = !king(b[f]) && (to >> 3) === (s.t ? 7 : 0);
    b[to] = crown ? b[f].toUpperCase() : b[f]; if (took) b[(f + to) / 2] = ' ';
    b[f] = ' ';
    const n = { b: b.join(''), t: s.t, j: to, h: took || !king(s.b[f]) ? 0 : s.h + 1, last: ok };
    return took && !crown && moves(n).length ? n : { ...n, t: 1 - s.t, j: -1 };
  },
  over(s) {
    if (!moves(s).length) return { win: 1 - s.t, how: [...s.b].some(p => own(p, s.t)) ? 'No moves left' : 'All pieces taken' };
    return s.h >= 80 ? { win: null, how: '40 moves each without progress' } : null;
  },
  hint: (s, yours) => !yours ? '' : s.j >= 0 ? 'Jump again' : forced(s) ? 'You have to jump' : '',
  view,
};
