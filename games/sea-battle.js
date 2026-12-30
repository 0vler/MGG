// Sea Battle: hide five ships on 8 by 8, then take turns shooting. A hit gives another shot.
// The first move of each side is its fleet, [[square, turned], ...] in the order of SIZES. After that a move is a square, 0 to 63.
import { el, aim, spot, arrows, still, BASE } from './kit.js';
const N = 8, SIZES = [4, 3, 3, 2, 2];
const cells = (k, [i, turned]) => { const x = i % N, y = i / N | 0; return (turned ? y : x) + SIZES[k] > N ? null : Array.from({ length: SIZES[k] }, (_, n) => i + n * (turned ? N : 1)) };
const squares = f => f.map((p, k) => cells(k, p));
const clear = f => { const c = squares(f); return c.every(Boolean) && new Set(c.flat()).size === c.flat().length };
const sunk = (s, side) => s.f[side] ? squares(s.f[side]).map(c => c.every(i => s.s[side].includes(i))) : SIZES.map(() => false);
const left = (s, side) => sunk(s, side).filter(x => !x).length;

const ship = (n, side) => { const L = n * 100; return `<svg viewBox="0 0 ${L} 100" aria-hidden="true"><path class="p${side}" stroke="#14151a" stroke-width="5" stroke-linejoin="round" d="M12 50Q12 20 42 20H${L - 78}Q${L - 32} 22 ${L - 8} 50Q${L - 32} 78 ${L - 78} 80H42Q12 80 12 50z"/>${Array.from({ length: n - 1 }, (_, i) => `<circle class="${i ? 'ln' : 'dk'}" stroke-width="6" cx="${50 + i * 100}" cy="50" r="${i ? 12 : 9}"/>`).join('')}</svg>` };
const HIT = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="27" fill="#fffaf2" stroke="#14151a" stroke-width="5"/><path d="M39 39L61 61M61 39L39 61" stroke="#d3261b" stroke-width="9" stroke-linecap="round"/></svg>';
const MISS = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="miss" cx="50" cy="50" r="10"/></svg>';
const CSS = BASE + `
.sea .top{position:absolute;left:6.5%;width:87%;top:0;height:11.5%;display:flex;gap:8px}
.sea .top button{all:unset;box-sizing:border-box;flex:1 1 0;min-width:0;height:100%;padding:0 10px;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:min(var(--r),12px);background:var(--sf);font-size:clamp(11px,3.4vw,14px);font-weight:600;line-height:1.1;cursor:pointer;touch-action:manipulation;transition:background-color .25s,color .25s,opacity .25s}
.sea .top button:focus-visible{outline:3px solid var(--ac);outline-offset:2px}
.sea .top .go{background:var(--ac);color:var(--on)}.sea .top .go:disabled{background:var(--sf);color:var(--mu);cursor:default}
.sea .top [aria-pressed=true]{background:var(--ink);color:var(--bg)}.sea .top[hidden]{display:none}
.sea .pips{display:flex;gap:3px;align-items:center}.sea .pips i{height:7px;border-radius:4px;background:currentColor;transition:opacity .4s .3s}.sea .pips i.x{opacity:.22}
.sea .vp{position:absolute;left:6.5%;width:87%;top:13%;height:87%;overflow:hidden;overflow:clip;border-radius:min(var(--r),14px)}
.sea .track{position:absolute;inset:0;transition:transform calc(var(--d)*1.15) var(--e)}.sea .track.own{transform:translateX(-104%)}
.sea .pg{position:absolute;inset:0;transition:visibility 0s}.sea .pg.b{left:104%;width:100%}
.sea .pg .hit{width:12.5%;height:12.5%}
.sea .pg .hit::before{content:"";position:absolute;inset:4%;border-radius:min(var(--r),18%);background:color-mix(in oklab,#4b93dc 26%,color-mix(in oklab,var(--ink) 7%,var(--bg)));transition:background-color .15s}
.sea .pg .hit.row::before{background:color-mix(in oklab,#4b93dc 40%,color-mix(in oklab,var(--ink) 14%,var(--bg)))}
.sea .pg .hit.aim::before{background:var(--ac)}
.sea .b .hit{cursor:default}
.sea .sh{position:absolute;left:0;top:0;height:12.5%;pointer-events:none;transition:transform var(--d) var(--e),opacity .35s}
.sea .sh>div{height:100%;transition:transform .16s ease-out}
.sea .setup .sh{pointer-events:auto;cursor:grab;touch-action:none}.sea .sh.held{transition:none;z-index:4}.sea .sh.held>div{transform:scale(1.08)}
.sea .a .sh{opacity:0}.sea .a .sh.seen{opacity:1}.sea .a .sh.late{opacity:.45}.sea .b .sh.x{opacity:.5}
.sea .mk{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:2}.sea .mk .miss{fill:var(--ink);opacity:.75}
.sea .mk.new svg{animation:sea-in .45s cubic-bezier(.2,1.5,.4,1) backwards}
.sea .mk.new::before,.sea .mk.new::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid var(--ink);opacity:0;animation:sea-out .8s ease-out}.sea .mk.new::after{animation-delay:.15s}
.sea .mk.boom::before,.sea .mk.boom::after{border-color:var(--ac);border-width:4px}
@keyframes sea-in{from{transform:scale(0)}}@keyframes sea-out{from{transform:scale(.2);opacity:.9}to{transform:scale(2.1);opacity:0}}`;

function view(box, { seat, play }) {
  const foe = 1 - seat, root = el('gm sea'), vp = el('vp'), track = el('track own'), A = el('pg a'), B = el('pg b');
  const setup = el('top'), mix = el('', 'Shuffle', 'button'), ok = el('go', 'Ready', 'button'), tabs = el('top');
  setup.append(mix, ok); tabs.hidden = true;
  const tab = ['Theirs', 'Yours'].map((t, p) => { const b = el('', `<span>${t}</span><span class="pips" aria-hidden="true">${SIZES.map(n => `<i style="width:${n * 4}px"></i>`).join('')}</span>`, 'button'); b.onclick = () => { clearTimeout(timer); turn(p) }; tabs.append(b); return b });
  const grid = pg => { const l = Array.from({ length: 64 }, (_, i) => { const b = el('hit', '', 'button'); b.i = i; b.style.cssText = `left:${i % N * 12.5}%;top:${(i >> 3) * 12.5}%`; return b }); pg.append(...l); arrows(pg, l, b => [b.i % N, b.i >> 3]); return l };
  const sea = grid(A), home = grid(B); home.forEach(b => b.tabIndex = -1);
  track.append(A, B); vp.append(track); root.append(setup, tabs, vp); box.append(el('', CSS, 'style'), root);

  let s = null, yours = false, page = 1, timer = 0, aimed = -1, ready = false, fleet = null, drag = null;
  const drawn = [new Set(), new Set()]; // shots already on screen, per page
  const turn = p => { page = p; track.classList.toggle('own', p === 1); A.inert = p === 1; B.inert = p === 0; tab.forEach((b, i) => b.ariaPressed = String(i === p)); if (p) show(-1) };

  /* ---------- ships ---------- */
  const place = (e, [i, turned]) => e.style.transform = `translate(${i % N * 100 / e.n}%,${(i >> 3) * 100}%) rotate(${turned ? 90 : 0}deg)`;
  const make = (pg, side) => SIZES.map((n, k) => { const e = el('sh', `<div>${ship(n, side)}</div>`); e.n = n; e.k = k; e.style.width = n * 12.5 + '%'; e.style.transformOrigin = `${50 / n}% 50%`; pg.append(e); return e });
  const theirs = make(A, foe), mine = make(B, seat);
  function shuffle() { const f = []; SIZES.forEach((n, k) => { let p; do p = [Math.random() * 64 | 0, Math.random() * 2 | 0]; while (!cells(k, p) || !clearSoFar([...f, p])); f.push(p) }); return f }
  const clearSoFar = f => { const c = f.flatMap((p, k) => cells(k, p)); return new Set(c).size === c.length };
  // The free spot closest to where a ship was let go, so it can never land on another ship or off the board.
  function nearest(k, x, y, turned) {
    let best = null, far = Infinity;
    for (let i = 0; i < 64; i++) { const d = Math.hypot(i % N - x, (i >> 3) - y); if (d < far && clear(fleet.map((p, j) => j === k ? [i, turned] : p))) { far = d; best = [i, turned] } }
    return best;
  }
  const settle = () => mine.forEach((e, k) => { place(e, fleet[k]); e.classList.remove('held') });
  const label = () => { const at = new Set(squares(fleet).flat()); home.forEach((b, i) => b.ariaLabel = `Row ${(i >> 3) + 1}, column ${i % N + 1}, ${at.has(i) ? 'your ship' : 'water'}${s?.s[seat].includes(i) ? ', shot' : ''}`) };
  B.onpointerdown = e => {
    const h = e.target.closest('.sh'); if (!h || drag || ready || s.f[seat] || e.button) return; const [x, y] = spot(B, e), [i, turned] = fleet[h.k];
    drag = { id: e.pointerId, h, turned, x, y, ox: i % N / N, oy: (i >> 3) / N, on: false }; try { B.setPointerCapture(e.pointerId) } catch { }
  };
  B.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return; const [x, y] = spot(B, e), { h, turned } = drag; drag.nx = drag.ox + x - drag.x; drag.ny = drag.oy + y - drag.y;
    if (!drag.on) { if (Math.hypot(x - drag.x, y - drag.y) < .02) return; drag.on = true; h.classList.add('held') }
    h.style.transform = `translate(${drag.nx * N * 100 / h.n}%,${drag.ny * N * 100}%) rotate(${turned ? 90 : 0}deg)`;
  };
  B.onpointerup = B.onpointercancel = e => {
    if (!drag || e.pointerId !== drag.id) return; const { h, turned, on, nx, ny } = drag, [i] = fleet[h.k]; drag = null; let to = null;
    if (e.type === 'pointerup') to = on ? nearest(h.k, nx * N, ny * N, turned) : nearest(h.k, i % N, i >> 3, turned ? 0 : 1); // a tap turns the ship
    if (to) fleet[h.k] = to; settle(); label();
  };
  mix.onclick = () => { if (!ready) { fleet = shuffle(); settle(); label() } };
  ok.onclick = () => { ready = true; mix.disabled = ok.disabled = true; mix.style.opacity = .4; ok.textContent = 'Ready'; send() };
  // Both players place ships at the same time. Whoever is second in line sends their fleet once the first has arrived.
  const send = () => { if (ready && yours && !s.f[seat]) play(fleet); else if (ready && !s.f[seat]) ok.textContent = 'Waiting' };

  /* ---------- shooting ---------- */
  const open = i => yours && s.f[0] && s.f[1] && i >= 0 && !s.s[foe].includes(i);
  const show = i => { if (i >= 0 && !open(i)) i = -1; if (i === aimed) return; aimed = i; sea.forEach((b, j) => { b.classList.toggle('aim', j === i); b.classList.toggle('row', i >= 0 && j !== i && (j % N === i % N || j >> 3 === i >> 3)) }) };
  const go = i => { if (page === 0 && open(i)) { show(-1); play(i) } };
  aim(A, { pick: e => { const [x, y] = spot(A, e); return x < 0 || x >= 1 || y < 0 || y >= 1 ? -1 : Math.floor(y * N) * N + Math.floor(x * N) }, show, go });
  sea.forEach(b => { b.onclick = e => e.detail || go(b.i); b.onfocus = () => b.matches(':focus-visible') && show(b.i) });
  function shots(pg, side, p, anim) {
    const at = s.f[side] ? new Set(squares(s.f[side]).flat()) : new Set(); let fresh = false;
    for (const i of s.s[side]) if (!drawn[p].has(i)) { drawn[p].add(i); fresh = true; const hit = at.has(i), m = el('mk' + (anim ? ' new' : '') + (hit ? ' boom' : ''), hit ? HIT : MISS); m.style.cssText = `left:${i % N * 12.5}%;top:${(i >> 3) * 12.5}%`; pg.append(m) }
    return fresh;
  }

  return {
    show(n, { yours: y, animate }) {
      s = n; yours = y; clearTimeout(timer); show(-1);
      if (s.f[seat]) { fleet = s.f[seat].map(p => [...p]); drag = null } else if (!fleet) fleet = shuffle();
      if (!drag) settle(); label();
      const placed = !!s.f[seat], both = placed && !!s.f[foe], over = both && [0, 1].some(k => !left(s, k));
      B.classList.toggle('setup', !placed); setup.hidden = placed; tabs.hidden = !placed;
      if (!placed) { turn(1); return void setTimeout(send) }
      const mineNew = shots(A, foe, 0, animate), theirNew = shots(B, seat, 1, animate), gone = [sunk(s, foe), sunk(s, seat)];
      if (both) theirs.forEach((e, k) => { place(e, s.f[foe][k]); e.classList.toggle('seen', gone[0][k]); e.classList.toggle('late', over && !gone[0][k]) });
      // The friend's ships stay off the page until they're sunk or the game ends.
      theirs.forEach((e, k) => e.style.display = gone[0][k] || over ? '' : 'none');
      mine.forEach((e, k) => e.classList.toggle('x', gone[1][k]));
      tab.forEach((b, p) => { [...b.querySelectorAll('i')].forEach((e, k) => e.classList.toggle('x', gone[p][k])); b.ariaLabel = `${p ? 'Your' : 'Their'} sea, ${gone[p].filter(x => !x).length} ships left` });
      sea.forEach((b, i) => b.ariaLabel = `Row ${(i >> 3) + 1}, column ${i % N + 1}, ${!s.s[foe].includes(i) ? 'not shot yet' : s.f[foe] && squares(s.f[foe]).flat().includes(i) ? 'hit' : 'miss'}`);
      // Watch the shot land first, then slide over to the sea that's next.
      const next = !both ? 1 : over || yours ? 0 : 1;
      if (!animate) return turn(next);
      if (mineNew || theirNew) { turn(theirNew ? 1 : 0); timer = setTimeout(() => turn(next), still(root) ? 700 : over ? 1600 : 1000) }
      else turn(next);
    },
    close: () => clearTimeout(timer),
  };
}

export default {
  name: 'Sea Battle',
  seats: s => [0, 1].map(k => s.f[k] ? `${left(s, k)} ${left(s, k) === 1 ? 'ship' : 'ships'}` : ''),
  start: () => ({ f: [null, null], s: [[], []], t: 0, last: '' }),
  turn: s => s.t,
  play(s, m) {
    const t = s.t, foe = 1 - t;
    if (!s.f[t]) {
      if (!Array.isArray(m) || m.length !== SIZES.length || !m.every(p => Array.isArray(p) && p.length === 2 && Number.isInteger(p[0]) && p[0] >= 0 && p[0] < 64 && (p[1] === 0 || p[1] === 1)) || !clear(m)) return null;
      return { ...s, f: s.f.map((f, k) => k === t ? m.map(p => [...p]) : f), t: foe };
    }
    if (!Number.isInteger(m) || m < 0 || m > 63 || s.s[foe].includes(m)) return null;
    const n = { ...s, s: s.s.map((l, k) => k === foe ? [...l, m] : l) }, hit = squares(s.f[foe]).flat().includes(m);
    return { ...n, t: hit ? t : foe, last: !hit ? '' : left(n, foe) < left(s, foe) ? 'Ship sunk' : 'Hit' };
  },
  over(s) { const k = [0, 1].findIndex(k => s.f[k] && !left(s, k)); return k < 0 ? null : { win: 1 - k, how: 'Fleet sunk' } },
  hint: (s, yours) => s.last ? yours ? `${s.last}, shoot again` : s.last : '',
  status: (s, me, friend) => !s.f[me] ? 'Place your ships: drag to move, tap to turn' : !s.f[1 - me] ? `${friend} is placing ships` : '',
  view,
};
