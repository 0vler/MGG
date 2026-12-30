// Rooms: a 4-digit code connects two browsers directly to each other.
//
// A static site can't introduce two browsers by itself, so a free public service (PeerJS) does the
// introduction: it knows which browser holds which code, and passes the first handshake along.
// After that, names, moves and everything else go straight between the two players.
// To use another introduction server later, fill in BROKER ({host, port, path, secure, key}).
const BROKER = globalThis.HUB_BROKER || {};
const PREFIX = 'gamehub-v1-', VERSION = 1;
const PING = 2000, QUIET = 12000, GIVE_UP = 10 * 60000, DIAL = 14000;

const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0];
const newCode = () => String(rnd() % 10000).padStart(4, '0');
const isCode = c => /^\d{4}$/.test(c);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// This tab's seat: survives a refresh, forgotten when the tab closes.
const KEY = 'hub-room';
const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null } };
const saved = load() || {};
const seat = { id: saved.id || rnd().toString(36) + rnd().toString(36), code: isCode(saved.code) ? saved.code : '', token: saved.token || rnd().toString(36) + rnd().toString(36), joined: isCode(saved.joined) ? saved.joined : '' };
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(seat)) } catch { } };

// Never trust what the other browser sends.
const clean = m => ({
  name: String(m?.name ?? '').replace(/[<>&"\p{C}]/gu, '').trim().slice(0, 14) || 'Friend',
  col: /^#[0-9a-f]{6}$/i.test(m?.col) ? m.col : '#e8e4da',
});

let lib;
const library = () => lib ??= new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = new URL('vendor/peerjs.min.js', import.meta.url);
  s.onload = () => ok(globalThis.Peer);
  s.onerror = () => { lib = null; s.remove(); no(new Error('library')) };
  document.head.append(s);
});

const WHY = {
  digits: 'A room code is 4 digits.',
  own: "That's your own code. Give it to your friend, or type theirs here.",
  none: 'No room has that code right now. Check it with your friend.',
  full: 'That room already has two players.',
  busy: 'The person with that code has joined another room.',
  old: 'One of you has an older version of the page. Refresh on both devices.',
  blocked: "Found the room, but your two networks won't connect. Try with one of you on different Wi-Fi or mobile data.",
  offline: "Can't reach the service that connects players. Check your internet and try again.",
};

class Room extends EventTarget {
  code = ''; others = []; status = 'starting'; note = ''; friendId = '';
  #me = { name: '', col: '#e8e4da' }; #peer; #conn; #heard = 0; #lostAt = 0;
  #busy = false; #opening = false; #dialing = null; #next = 0; #tries = 0; #timer;

  get id() { return seat.id }
  get isHost() { return !seat.joined }
  get together() { return this.status === 'together' }

  start(me) {
    if (this.#timer) return;
    this.#me = { ...me };
    const link = location.hash.slice(1);
    if (isCode(link) && link !== seat.code) { seat.joined = ''; this.#fromLink(link) }
    else if (seat.joined) this.#lostAt = Date.now();
    addEventListener('hashchange', () => { const c = location.hash.slice(1); if (isCode(c)) this.#fromLink(c) });
    const wake = () => { if (document.visibilityState === 'visible') { this.#next = 0; this.#tick() } };
    document.addEventListener('visibilitychange', wake);
    addEventListener('online', wake); addEventListener('pageshow', wake);
    this.#timer = setInterval(() => this.#tick(), PING);
    this.#tick(); this.#show();
  }
  setMe(me) { this.#me = { ...me }; this.#raw({ t: 'me', me: this.#me }) }
  send(data) { return this.#raw({ t: 'msg', d: data }) }

  async join(code) {
    code = String(code).trim();
    if (!isCode(code)) return { ok: false, why: WHY.digits };
    if (code === seat.code) return { ok: false, why: WHY.own };
    if (code === seat.joined && this.together) return { ok: true };
    if (this.#busy) return { ok: false, why: 'Still trying the last code. Give it a few seconds.' };
    this.#busy = true; this.note = ''; this.#set('joining');
    let r = 'offline';
    for (let i = 0; i < 24 && !this.#peer?.open; i++) { this.#tick(); await sleep(500) }
    const here = () => this.#conn?.peer === PREFIX + code; // they typed our code first, so we're already together
    if (here()) r = 'ok'; else if (this.#peer?.open) r = await this.#dial(code);
    this.#busy = false;
    for (let i = 0; i < 20 && r === 'busy' && !here(); i++) await sleep(100); // maybe busy joining us: give that a moment
    if (here()) r = 'ok';
    this.#show();
    return r === 'ok' ? { ok: true } : { ok: false, why: WHY[r] };
  }

  // Back to your own room and code.
  leave() {
    this.#raw({ t: 'bye' }); const c = this.#conn; this.#conn = null; setTimeout(() => c?.close(), 400);
    this.#forget();
  }

  /* ---------- inside ---------- */
  async #fromLink(code) {
    history.replaceState(null, '', location.pathname + location.search);
    const r = await this.join(code);
    if (!r.ok) { this.note = r.why; this.#show() }
  }
  #forget() { seat.joined = ''; save(); this.others = []; this.friendId = ''; this.#lostAt = 0; this.#show() }
  #raw(m) { if (!this.#conn?.open) return false; try { this.#conn.send(m); return true } catch { return false } }
  #set(s) { this.status = s; this.dispatchEvent(new Event('change')) }
  #show() {
    this.code = seat.joined || (this.#peer?.open || this.#peer?.disconnected ? seat.code : '');
    this.#set(this.#busy ? 'joining' : this.#conn ? 'together' : this.others.length || seat.joined ? 'lost'
      : this.#peer?.open ? 'waiting' : this.#tries > 1 ? 'offline' : 'starting');
  }

  // One heartbeat drives everything: staying listed, noticing a dropped friend, getting back together.
  #tick() {
    const now = Date.now();
    if (this.#conn) { this.#raw({ t: 'ping' }); if (now - this.#heard > QUIET) this.#drop(this.#conn) }
    if (this.#lostAt && now - this.#lostAt > GIVE_UP) this.#forget();
    if (now < this.#next) return;
    if (!this.#peer || this.#peer.destroyed) this.#open();
    else if (this.#peer.disconnected) { this.#wait(); this.#peer.reconnect() }
    else if (this.#peer.open && seat.joined && !this.#conn && !this.#dialing && !this.#busy)
      this.#dial(seat.joined).then(r => { this.#wait(); if (['full', 'busy', 'old'].includes(r)) { this.note = WHY[r]; this.#forget() } });
  }
  #wait() { this.#next = Date.now() + Math.min(10000, 1000 * 2 ** this.#tries++) }

  async #open() {
    if (this.#opening) return; this.#opening = true; this.#wait();
    try {
      const Peer = await library();
      if (!seat.code) { seat.code = newCode(); save() }
      const p = this.#peer = new Peer(PREFIX + seat.code, { debug: 0, ...BROKER, token: seat.token });
      p.on('open', () => { this.#tries = 0; this.#next = 0; this.#show(); this.#tick() });
      p.on('connection', c => this.#greet(c));
      p.on('disconnected', () => { if (p === this.#peer) this.#show() });
      p.on('error', e => {
        if (e.type === 'peer-unavailable') return this.#dialing?.('none');
        if (e.type === 'unavailable-id') { seat.code = ''; save(); this.#next = 0; p.destroy(); this.#tick() } // taken: pick another
        else if (p === this.#peer) this.#show();
      });
    } catch { this.#show() } finally { this.#opening = false }
  }

  // Someone typed our code.
  #greet(c) {
    const no = why => { c.send({ t: 'no', why }); setTimeout(() => c.close(), 1500) };
    c.on('data', m => {
      if (c === this.#conn) return this.#hear(m);
      if (m?.t !== 'hi') return;
      if (m.v !== VERSION) return no('old');
      const theirs = c.peer.slice(PREFIX.length);
      const both = this.#dialing?.code === theirs; // we each typed the other's code: the lower code is the room
      if (seat.joined || (this.#dialing && !both) || (both && seat.code > theirs)) return no('busy');
      if (this.#conn && this.friendId !== m.id && Date.now() - this.#heard < QUIET) return no('full');
      c.send({ t: 'hi', v: VERSION, me: this.#me, id: seat.id });
      const d = this.#dialing;
      this.#together(c, m); d?.('ok');
    });
  }

  // We typed someone's code.
  #dial(code) {
    return new Promise(done => {
      const c = this.#peer.connect(PREFIX + code, { serialization: 'json', reliable: true });
      if (!c) return done('offline');
      const end = r => { if (this.#dialing !== end) return; this.#dialing = null; clearTimeout(t); if (this.#conn !== c) setTimeout(() => c.close(), 100); done(r) };
      const t = setTimeout(() => end('blocked'), this.#busy ? DIAL : Math.min(DIAL, 6000 + 2000 * this.#tries)); // reconnecting: try again sooner
      end.code = code; this.#dialing = end;
      c.on('open', () => c.send({ t: 'hi', v: VERSION, me: this.#me, id: seat.id }));
      c.on('error', () => end('blocked'));
      c.on('data', m => {
        if (c === this.#conn) return this.#hear(m);
        if (this.#dialing !== end) return;
        if (m?.t === 'no') end(m.why in WHY ? m.why : 'blocked');
        if (m?.t === 'hi') { seat.joined = code; save(); this.#busy = false; this.#together(c, m); end('ok') }
      });
    });
  }

  #together(c, hi) {
    const old = this.#conn; this.#conn = c;
    if (old && old !== c) { try { old.send({ t: 'bye' }) } catch { } setTimeout(() => old.close(), 400) }
    this.friendId = String(hi.id); this.#heard = Date.now(); this.#lostAt = 0; this.#tries = 0; this.note = '';
    this.others = [clean(hi.me)];
    c.on('close', () => this.#drop(c)); c.on('error', () => this.#drop(c));
    this.#show(); this.dispatchEvent(new Event('together'));
  }
  #drop(c) {
    if (c !== this.#conn) return;
    this.#conn = null; this.#lostAt = Date.now(); this.#next = 0; this.#tries = 0;
    this.others = this.others.map(o => ({ ...o, away: true }));
    try { c.close() } catch { } this.#show(); this.#tick();
  }
  #hear(m) {
    this.#heard = Date.now();
    if (m?.t === 'me') { this.others = [clean(m.me)]; this.#show() }
    else if (m?.t === 'bye') { const c = this.#conn; this.#conn = null; c.close(); this.note = `${this.others[0]?.name} left the room.`; this.#forget() }
    else if (m?.t === 'msg') this.dispatchEvent(new CustomEvent('message', { detail: m.d }));
  }
}
export const room = new Room();
