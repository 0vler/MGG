# Adding a game

1. Add `games/<id>.js` (the id is the name in lowercase with hyphens, like `tic-tac-toe`).
2. Add the id to `READY` at the top of `games.js`.
3. Give it a small line drawing in `art.js`.

That's all. Rooms, turns, sending moves, reconnecting, refreshing, resigning, draws, rematches and
colors are handled by `play.js`. A game never touches the network, and its file loads only when it's opened.

## What a game file contains

| Part | What it does |
| --- | --- |
| `name` | Shown at the top |
| `seats` | Optional labels for the two sides, such as `['White', 'Black']`, or `state => [a, b]` for a live score |
| `draw` | `true` if players can agree to a draw |
| `start(random)` | Returns the starting state: plain data (objects, arrays, numbers, text) |
| `turn(state)` | Whose turn it is: 0 or 1. The same side may go again |
| `play(state, move, seat, random)` | Returns the **new** state, or `null` if the move isn't allowed. Never change `state` itself |
| `over(state)` | `null` while playing, else `{win: 0, 1 or null, how: 'Checkmate'}` |
| `hint(state, yours)` | Optional short text shown before the turn, like `Check` |
| `status(state, seat, friend)` | Optional text that replaces the whole turn line, or `''` to keep it |
| `view(box, {seat, play})` | Draws into `box` (always square). Call `play(move)` when the player moves. Returns `{show(state, {yours, animate}), close()}`; `close` is optional |

Rules to keep:

- Moves come from the other player's browser, so `play` must refuse anything that isn't a legal move.
- For dice or shuffles use `random()`, never `Math.random()`. Both screens then get the same result.
  Both browsers know the whole state, so games with hidden cards rely on trusting your friend.
- Move things with `transform`, timed by `var(--d)` and `var(--e)`. Use `--bg --sf --ink --mu --ac --on --r`
  for color and shape, so every look fits.
- The two players' colors are `var(--p0)` and `var(--p1)`. They always differ, but can be close, so give each side its own mark too.
- `kit.js` has shared pieces: discs with marks, aim-then-release input, arrow keys and base styles.
- This format is for games with turns. Real-time games (paddle ball, racing) will need a small addition to `play.js`.

## A complete example: `games/tic-tac-toe.js`

```js
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export default {
  name: 'Tic-tac-toe', seats: ['X', 'O'],
  start: () => ({ b: '.........', t: 0 }),
  turn: s => s.t,
  play: (s, m) => Number.isInteger(m) && s.b[m] === '.' ? { b: s.b.slice(0, m) + 'XO'[s.t] + s.b.slice(m + 1), t: 1 - s.t } : null,
  over(s) {
    const l = LINES.find(([a, b, c]) => s.b[a] !== '.' && s.b[a] === s.b[b] && s.b[a] === s.b[c]);
    return l ? { win: 'XO'.indexOf(s.b[l[0]]), how: 'Three in a row' } : s.b.includes('.') ? null : { win: null, how: 'Board full' };
  },
  view(box, { play }) {
    box.innerHTML = `<div style="display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);gap:8px;height:100%">${'<button class="soft" style="font-size:3rem"></button>'.repeat(9)}</div>`;
    const cells = [...box.querySelectorAll('button')];
    cells.forEach((c, i) => c.onclick = () => play(i));
    return { show: s => cells.forEach((c, i) => { c.textContent = s.b[i] === '.' ? '' : s.b[i]; c.ariaLabel = `Square ${i + 1}, ${s.b[i] === '.' ? 'empty' : s.b[i]}` }) };
  },
};
```
