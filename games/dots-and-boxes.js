// Dots and Boxes on 5 by 5 boxes, so there's never a tie. A move is a line, 0 to 59:
// 0 to 29 lie flat (row by row), 30 to 59 stand up (row by row). Closing a box gives another turn.
import { el, disc, aim, spot, arrows, BASE } from './kit.js';
const N = 5, ALL = 60;
const line = i => i < 30 ? { x: i % 5, y: i / 5 | 0, up: 0 } : { x: (i - 30) % 6, y: (i - 30) / 6 | 0, up: 1 };
const sides = k => { const x = k % N, y = k / N | 0; return [y * 5 + x, y * 5 + 5 + x, 30 + y * 6 + x, 31 + y * 6 + x] };
const count = (s, t) => [...s.o].filter(c => c === String(t)).length;

const PAD = 5, C = (100 - 2 * PAD) / N, T = 2; // in percent of the board: margin, box size, line thickness
const mid = i => { const l = line(i); return [l.x + (l.up ? 0 : .5), l.y + (l.up ? .5 : 0)] };
const CSS = BASE + `
.db>*{position:absolute;pointer-events:none}.db .hit{pointer-events:auto}
.db .dot{width:3.6%;height:3.6%;margin:-1.8%;border-radius:50%;background:var(--ink);z-index:3}
.db .ln{border-radius:9px;z-index:1;background:color-mix(in oklab,var(--ink) 11%,var(--bg));transition:background-color .15s}
.db .ln::after{content:"";position:absolute;inset:0;border-radius:9px;background:var(--ink);transform:scale(0,1);transform-origin:0 50%;transition:transform var(--d) var(--e),background-color .4s}
.db .ln.up::after{transform:scale(1,0);transform-origin:50% 0}
.db .ln.on::after{transform:none}.db .ln.aim{background:var(--ac)}.db .ln.last::after{background:var(--ac)}.db .ln.last,.db .ln.aim{z-index:2}
.db .bx{padding:1.6%;transform:scale(0);transition:transform calc(var(--d)*1.1) var(--e) calc(var(--d)*.45)}.db .bx.on{transform:none}
.db .bx>i{position:absolute;inset:7%;border-radius:min(var(--r),16%);opacity:.26}.db .bx svg{position:relative;padding:12%}`;

function view(box, { play }) {
  const root = el('gm db'), pct = v => PAD + v * C;
  const boxes = Array.from({ length: 25 }, (_, k) => { const e = el('bx'); e.style.cssText = `left:${pct(k % N)}%;top:${pct(k / N | 0)}%;width:${C}%;height:${C}%`; return e });
  const lines = Array.from({ length: ALL }, (_, i) => { const l = line(i), e = el('ln' + (l.up ? ' up' : '')); e.style.cssText = l.up ? `left:${pct(l.x) - T / 2}%;top:${pct(l.y)}%;width:${T}%;height:${C}%` : `left:${pct(l.x)}%;top:${pct(l.y) - T / 2}%;width:${C}%;height:${T}%`; return e });
  const btn = lines.map((_, i) => { const [x, y] = mid(i), b = el('hit', '', 'button'); b.i = i; b.style.cssText = `left:${pct(x) - 4.5}%;top:${pct(y) - 4.5}%;width:9%;height:9%`; return b });
  const dots = Array.from({ length: 36 }, (_, k) => { const e = el('dot'); e.style.cssText = `left:${pct(k % 6)}%;top:${pct(k / 6 | 0)}%`; return e });
  root.append(...boxes, ...lines, ...dots, ...btn); box.append(el('', CSS, 'style'), root);
  let s = null, yours = false, aimed = -1;
  const show = i => { if (!yours) i = -1; if (i === aimed) return; lines[aimed]?.classList.remove('aim'); lines[aimed = i]?.classList.add('aim') };
  const go = i => { if (yours && s.l[i] === '.') { show(-1); play(i) } };
  // The nearest open line to the pointer, so nobody has to hit a thin line exactly.
  const pick = e => {
    if (!yours) return -1; const [a, b] = spot(root, e), px = (a * 100 - PAD) / C, py = (b * 100 - PAD) / C; let best = -1, far = .5;
    for (let i = 0; i < ALL; i++) if (s.l[i] === '.') {
      const l = line(i), dx = l.up ? px - l.x : Math.max(l.x - px, 0, px - l.x - 1), dy = l.up ? Math.max(l.y - py, 0, py - l.y - 1) : py - l.y;
      const [mx, my] = mid(i), d = Math.hypot(dx, dy) + Math.hypot(px - mx, py - my) * .01; if (d < far) { far = d; best = i }
    }
    return best;
  };
  aim(root, { pick, show, go });
  btn.forEach(b => { b.onclick = e => e.detail || go(b.i); b.onfocus = () => b.matches(':focus-visible') && show(s.l[b.i] === '.' ? b.i : -1) });
  arrows(root, btn, b => mid(b.i));
  return {
    show(n, { yours: y }) {
      s = n; yours = y; show(-1);
      lines.forEach((e, i) => { const on = s.l[i] !== '.', l = line(i); e.classList.toggle('on', on); e.classList.toggle('last', s.last === i); btn[i].ariaLabel = `${l.up ? 'Upright' : 'Flat'} line, row ${l.y + 1}, column ${l.x + 1}, ${on ? 'drawn' : 'open'}` });
      boxes.forEach((e, k) => { const o = s.o[k]; if (o !== '.' && e.o !== o) e.innerHTML = `<i style="background:var(--p${o})"></i>${disc(+o)}`; e.o = o; e.classList.toggle('on', o !== '.') });
    },
  };
}

export default {
  name: 'Dots and Boxes',
  seats: s => [0, 1].map(t => { const n = count(s, t); return `${n} ${n === 1 ? 'box' : 'boxes'}` }),
  start: () => ({ l: '.'.repeat(ALL), o: '.'.repeat(25), t: 0, last: -1, again: false }),
  turn: s => s.t,
  play(s, i) {
    if (!Number.isInteger(i) || s.l[i] !== '.') return null;
    const l = s.l.slice(0, i) + s.t + s.l.slice(i + 1), o = [...s.o].map((c, k) => c === '.' && sides(k).every(j => l[j] !== '.') ? String(s.t) : c).join(''), again = o !== s.o;
    return { l, o, t: again ? s.t : 1 - s.t, last: i, again };
  },
  over(s) { if (s.l.includes('.')) return null; const a = count(s, 0), b = count(s, 1); return { win: a > b ? 0 : 1, how: `${Math.max(a, b)} boxes to ${Math.min(a, b)}` } },
  hint: (s, yours) => yours && s.again ? 'Go again' : '',
  view,
};
