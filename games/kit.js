// Small helpers shared by the games in this folder. Not a game itself.
export const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e };

// True when nothing should move: the device asks for less motion, or the player picked "Still".
export const still = e => matchMedia('(prefers-reduced-motion:reduce)').matches || parseFloat(getComputedStyle(e).getPropertyValue('--d')) === 0;

// Every game's root gets this, plus its own rules.
export const BASE = `
.gm{position:relative;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.gm .hit{all:unset;box-sizing:border-box;position:absolute;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none}
.gm .hit:focus-visible{outline:3px solid var(--ac);outline-offset:-3px;border-radius:8px;z-index:9}
.gm svg{display:block;width:100%;height:100%;overflow:visible}
.gm .dk{fill:#14151a}.gm .ln{fill:none;stroke:#14151a}
.gm .p0{fill:var(--p0,#ff7d6b)}.gm .p1{fill:var(--p1,#56b8ff)}
@media(prefers-reduced-motion:reduce){.gm *,.gm *::before,.gm *::after{transition:none!important;animation:none!important}}`;

// A side's mark on a 100 by 100 field: a ring for the first player, a circle of dots for the second,
// so the sides stay easy to tell apart even when their colors are close.
export const mark = (side, r = 27) => side
  ? Array.from({ length: 10 }, (_, i) => `<circle class="dk" cx="${(50 + r * Math.cos(i * Math.PI / 5)).toFixed(2)}" cy="${(50 + r * Math.sin(i * Math.PI / 5)).toFixed(2)}" r="3.6"/>`).join('')
  : `<circle class="ln" cx="50" cy="50" r="${r}" stroke-width="4.5"/>`;
export const disc = (side, more = '') => `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="p${side}" cx="50" cy="50" r="42" stroke="#14151a" stroke-width="4"/>${mark(side)}${more}</svg>`;

// Point, then let go: hovering or holding shows where a move would land, releasing plays it.
// pick(event) gives a choice or -1, show(choice) previews it, go(choice) plays it.
export function aim(root, { pick, show, go }) {
  let held = null;
  root.addEventListener('pointerdown', e => { if (e.button || held !== null) return; held = e.pointerId; try { root.setPointerCapture(held) } catch { } show(pick(e)) });
  root.addEventListener('pointermove', e => { if (held === null ? e.pointerType === 'mouse' : e.pointerId === held) show(pick(e)) });
  root.addEventListener('pointerup', e => { if (e.pointerId !== held) return; held = null; const c = pick(e); if (e.pointerType !== 'mouse') show(-1); if (c >= 0) go(c) });
  root.addEventListener('pointercancel', () => { held = null; show(-1) });
  root.addEventListener('pointerleave', () => { if (held === null) show(-1) });
}
// Where a pointer is inside an element, from 0 to 1 each way.
export const spot = (root, e) => { const r = root.getBoundingClientRect(); return [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height] };

// Arrow keys go to the nearest button in that direction; at(button) is its [x, y].
export function arrows(root, buttons, at) {
  root.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !buttons.includes(e.target)) return;
    e.preventDefault(); const [x, y] = at(e.target); let best = null, far = Infinity;
    for (const b of buttons) { const [u, v] = at(b), on = (u - x) * d[0] + (v - y) * d[1], off = Math.abs((u - x) * d[1]) + Math.abs((v - y) * d[0]); if (on > .01 && off <= on + .01 && on + off * 2 < far) { far = on + off * 2; best = b } }
    best?.focus({ preventScroll: true });
  });
}
