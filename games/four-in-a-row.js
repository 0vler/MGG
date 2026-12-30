// Four in a Row: 7 columns, 6 rows. The board is 42 characters from the top left. A move is a column, 0 to 6.
import { el, still, disc, aim, spot, arrows, BASE } from './kit.js';
const W = 7, H = 6;
const land = (b, c) => { for (let y = H - 1; y >= 0; y--) if (b[y * W + c] === '.') return y; return -1 };
function four(b) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [i, j] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const l = [0, 1, 2, 3].map(k => [x + i * k, y + j * k]);
    if (b[y * W + x] !== '.' && l.every(([u, v]) => u >= 0 && u < W && v >= 0 && v < H && b[v * W + u] === b[y * W + x])) return l.map(([u, v]) => v * W + u);
  }
  return null;
}

// The front of the board is one shape with 42 holes. Discs fall behind it.
const holes = Array.from({ length: 42 }, (_, i) => { const x = i % W * 100 + 50, y = (i / W | 0) * 100 + 50; return `M${x - 40} ${y}a40 40 0 1 0 80 0a40 40 0 1 0 -80 0z` }).join('');
const FRONT = `<svg viewBox="0 0 700 600" aria-hidden="true"><path fill-rule="evenodd" d="M36 0H664Q700 0 700 36V564Q700 600 664 600H36Q0 600 0 564V36Q0 0 36 0z${holes}"/></svg>`;
const CSS = BASE + `
.four>*{position:absolute}
.four .front{left:0;bottom:0;width:100%;height:85.7143%;fill:color-mix(in oklab,var(--ink) 21%,var(--bg));pointer-events:none;z-index:2}
.four .lane{left:0;top:0;width:14.2857%;height:100%;background:var(--ink);opacity:0;border-radius:10px;transition:opacity .18s,transform .18s ease-out;pointer-events:none}
.four .lane.on{opacity:.1}
.four .dc{left:0;top:0;width:14.2857%;height:14.2857%;pointer-events:none;z-index:1}
.four .dc>*{width:100%;height:100%;transition:opacity .4s}
.four .next{z-index:3;transition:transform .2s cubic-bezier(.2,.8,.2,1),opacity .2s}.four .next.off{opacity:0;transition:opacity 0s}
.four.done .dc>*{opacity:.3}.four.done .dc.won>*{opacity:1}
.four svg.line{inset:0;z-index:4;pointer-events:none}
.four svg.line path{fill:none;stroke:var(--ink);stroke-width:13;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .5s cubic-bezier(.3,0,.2,1)}
.four svg.line path.edge{stroke:var(--bg);stroke-width:25}.four svg.line.on path{stroke-dashoffset:0}`;

// Height of a dropped ball after time t, with two small bounces. 0 is the start, 1 is the floor.
const HOPS = [.26, .1], LONG = 1 + 2 * (.26 + .1);
function fall(t) {
  if (t < 1) return t * t; t -= 1;
  for (const h of HOPS) { if (t < 2 * h) return 1 - t * (2 * h - t); t -= 2 * h }
  return 1;
}

function view(box, { seat, play }) {
  const root = el('gm four'), lane = el('lane'), next = el('dc next off', `<div>${disc(seat)}</div>`), style = el('', CSS, 'style');
  const cols = Array.from({ length: W }, (_, c) => { const b = el('hit', '', 'button'); b.style.cssText = `left:${c / W * 100}%;top:0;width:${100 / W}%;height:100%`; b.c = c; return b });
  root.append(lane, el('front', FRONT), next, ...cols); box.append(style, root);
  let s = null, yours = false, at = 3, timer = 0; const men = new Array(42).fill(null);
  const free = c => yours && c >= 0 && c < W && land(s.b, c) >= 0;
  const hover = c => { lane.classList.toggle('on', free(c)); if (!free(c)) return; at = c; lane.style.transform = `translateX(${c * 100}%)`; next.style.transform = `translate(${c * 100}%,0)` };
  const go = c => { if (free(c)) play(c) };
  aim(root, { pick: e => { const [x, y] = spot(root, e); return y < -.2 || y > 1.2 ? -1 : Math.floor(x * W) }, show: hover, go });
  cols.forEach(b => { b.onclick = e => e.detail || go(b.c); b.onfocus = () => b.matches(':focus-visible') && hover(b.c) });
  arrows(root, cols, b => [b.c, 0]);

  function add(i, side, anim) {
    const e = el('dc', `<div>${disc(side)}</div>`), x = i % W, y = (i / W | 0) + 1; e.side = side; e.style.transform = `translate(${x * 100}%,${y * 100}%)`; root.append(e); men[i] = e;
    if (!anim || still(root)) return 0;
    // A disc of mine leaves from where it's hovering, so there's no jump between hovering and falling.
    const w = root.clientWidth / W, from = side === seat ? (next.getBoundingClientRect().x - root.getBoundingClientRect().x) / w - x : 0;
    const ms = 175 * Math.sqrt(y) * LONG, n = 60;
    e.firstChild.animate(Array.from({ length: n + 1 }, (_, k) => { const t = k / n, slide = Math.max(0, 1 - t * 4) ** 2; return { transform: `translate(${from * slide * 100}%,${(fall(t * LONG) - 1) * y * 100}%)` } }), { duration: ms });
    return ms;
  }
  return {
    show(n, { yours: y, animate }) {
      s = n; yours = y; clearTimeout(timer); let ms = 0;
      if (men.some((e, i) => e && String(e.side) !== s.b[i])) { men.forEach(e => e?.remove()); men.fill(null) }
      for (let i = 0; i < 42; i++) if (s.b[i] !== '.' && !men[i]) ms = Math.max(ms, add(i, +s.b[i], animate));
      next.classList.add('off'); lane.classList.remove('on'); root.classList.remove('done'); root.querySelector('.line')?.remove();
      cols.forEach(b => { const l = Array.from({ length: H }, (_, r) => s.b[r * W + b.c]).reverse().filter(c => c !== '.'); b.ariaLabel = `Column ${b.c + 1}, ${l.length ? 'from the bottom: ' + l.map(c => +c === seat ? 'you' : 'friend').join(', ') : 'empty'}${l.length === H ? ', full' : ''}` });
      if (yours) timer = setTimeout(() => {
        if (!free(at)) at = [3, 2, 4, 1, 5, 0, 6].find(free); next.style.transition = 'none'; next.style.transform = `translate(${at * 100}%,0)`; next.offsetWidth; next.style.transition = ''; next.classList.remove('off');
      }, ms * .6);
      const l = four(s.b);
      if (l) timer = setTimeout(() => {
        const p = i => `${i % W * 100 + 50} ${(i / W | 0) * 100 + 150}`, d = `d="M${p(l[0])}L${p(l[3])}" pathLength="1"`;
        const v = el('', `<svg class="line" viewBox="0 0 700 700" aria-hidden="true"><path class="edge" ${d}/><path ${d}/></svg>`).firstChild; root.append(v);
        l.forEach(i => men[i].classList.add('won')); root.classList.add('done'); v.getBoundingClientRect(); v.classList.add('on');
      }, ms);
    },
    close: () => clearTimeout(timer),
  };
}

export default {
  name: 'Four in a Row',
  start: () => ({ b: '.'.repeat(42), t: 0 }),
  turn: s => s.t,
  play(s, c) {
    if (!Number.isInteger(c) || c < 0 || c >= W) return null;
    const y = land(s.b, c), i = y * W + c; return y < 0 ? null : { b: s.b.slice(0, i) + s.t + s.b.slice(i + 1), t: 1 - s.t };
  },
  over(s) { const l = four(s.b); return l ? { win: +s.b[l[0]], how: 'Four in a row' } : s.b.includes('.') ? null : { win: null, how: 'Board full' } },
  view,
};
