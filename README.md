# M·G·G

Middle Ground Games: play two-player games in the browser with a friend. Open the page, share your
4-digit code or invite link, and pick a game. No accounts and nothing to install.

**Play:** https://0vler.github.io/MGG/

## How it works

- Plain HTML, CSS and JavaScript modules. There is no build step: what's in this repository is the site.
- GitHub Pages serves the `main` branch, so merging to `main` updates the site.
- `room.js` connects two browsers directly. The free public [PeerJS](https://peerjs.com) service introduces them.
- `play.js` handles everything games share: turns, reconnecting, resigning, draws and rematches.

## Adding a game

One file in `games/`, one line in `games.js` and one small drawing in `art.js`.
[games/README.md](games/README.md) has the details and a complete example.

## Running it locally

`python3 -m http.server`, then open http://localhost:8000.
