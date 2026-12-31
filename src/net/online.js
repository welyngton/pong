// Salas e fila do modo online. O Supabase Realtime apresenta os jogadores (Broadcast e Presence,
// sem nenhuma tabela); depois os navegadores tentam uma conexão direta por WebRTC, mais rápida.
// Se a rede não deixar, a partida segue pelo próprio Supabase.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { PHASES } from '../data/phases.js';
import { progress } from '../core/progress.js';

const VERSION = 1;                       // muda quando o formato das mensagens muda
const LIB = '../../vendor/supabase-realtime-2.121.0.min.js';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // sem I, O, 0 e 1, que confundem
const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const DIRECT_RATE = 30, RELAY_RATE = 10; // envios por segundo; o plano grátis do Supabase aceita 100 mensagens/s no total
const GONE = 30000;                      // ms sem sinal na sala até considerar que o outro saiu

const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => LETTERS[v % LETTERS.length]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
export const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 14);
const cleanMap = n => (Number.isInteger(n) && n >= 0 && n < PHASES.length ? n : 0);
const word = s => (typeof s === 'string' ? s.slice(0, 20) : '');

let client = null;
async function connect() {
  if (client) return client;
  const { RealtimeClient } = await import(LIB);
  const url = SUPABASE_URL.replace(/\/+$/, '').replace(/^http/, 'ws') + '/realtime/v1';
  return (client ||= new RealtimeClient(url, { params: { apikey: SUPABASE_KEY }, accessToken: async () => SUPABASE_KEY }));
}

/** Um canal do Supabase já inscrito, com envio e fechamento simples. */
class Wire {
  constructor(topic, { presence, onMessage, onPresence, onStatus }) {
    this.closed = false;
    this.joined = false;
    this.start(topic, presence, onMessage, onPresence, onStatus).catch((e) => { console.error(e); if (!this.closed) onStatus(false); });
  }
  async start(topic, presence, onMessage, onPresence, onStatus) {
    const c = await connect();
    // Entrar de novo no mesmo canal antes de o anterior terminar de fechar devolveria o canal antigo, já morto.
    while (!this.closed && c.getChannels().some(q => q.topic === 'realtime:' + topic)) await new Promise(r => setTimeout(r, 50));
    if (this.closed) return;
    const ch = this.ch = c.channel(topic, { config: { broadcast: { self: false, ack: false }, ...(presence ? { presence: { key: presence } } : {}) } });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => {
      if (this.closed || !payload || typeof payload !== 'object') return;
      try { onMessage(payload); } catch (e) { console.warn('Mensagem ignorada', e); }
    });
    if (onPresence) ch.on('presence', { event: 'sync' }, () => { if (!this.closed) onPresence(ch.presenceState()); });
    ch.subscribe((status) => {
      if (this.closed) return;
      this.joined = status === 'SUBSCRIBED';
      onStatus(this.joined);
    });
  }
  // Sem canal pronto a mensagem é descartada: todas as importantes são repetidas até a resposta.
  send(payload) { if (this.joined) this.ch.send({ type: 'broadcast', event: 'm', payload }); }
  close() {
    if (this.closed) return;
    this.closed = true;
    if (this.ch) client.removeChannel(this.ch).catch(() => {});
  }
}

/** Conexão direta entre os dois navegadores. É um extra: se falhar, ninguém percebe. */
class Direct {
  constructor(signal, onMessage) { this.signal = signal; this.onMessage = onMessage; this.ice = []; }
  get open() { return this.dc?.readyState === 'open' && this.pc.connectionState === 'connected'; }
  setup() {
    this.pc = new RTCPeerConnection({ iceServers: STUN });
    this.pc.onicecandidate = (e) => { if (e.candidate) this.signal({ ice: e.candidate.toJSON() }); };
    this.pc.ondatachannel = (e) => this.use(e.channel);
  }
  use(dc) { this.dc = dc; dc.onmessage = (e) => { try { this.onMessage(JSON.parse(e.data)); } catch (err) { console.warn('Mensagem ignorada', err); } }; }
  async call() {
    this.setup();
    this.use(this.pc.createDataChannel('jogo', { ordered: false, maxRetransmits: 0 }));
    await this.pc.setLocalDescription();
    this.signal({ sdp: this.pc.localDescription.toJSON() });
  }
  async receive({ sdp, ice }) {
    if (sdp) {
      if (sdp.type === 'offer') { this.pc?.close(); this.setup(); }
      await this.pc.setRemoteDescription(sdp);
      if (sdp.type === 'offer') { await this.pc.setLocalDescription(); this.signal({ sdp: this.pc.localDescription.toJSON() }); }
      for (const c of this.ice.splice(0)) await this.pc.addIceCandidate(c);
    } else if (ice) {
      if (this.pc?.remoteDescription) await this.pc.addIceCandidate(ice); else this.ice.push(ice);
    }
  }
  send(msg) { this.dc.send(JSON.stringify(msg)); }
  close() { this.pc?.close(); this.pc = this.dc = null; }
}

class Online extends EventTarget {
  constructor() {
    super();
    this.id = random(12);
    this.reset();
  }
  get enabled() { return !!(SUPABASE_URL && SUPABASE_KEY); }
  get host() { return this.role === 'host'; }
  get name() { return progress.data.nick; }
  get link() { return `${location.origin}${location.pathname}?sala=${this.code}`; }

  reset() {
    // view: home, searching (fila), waiting (sala vazia), joining (procurando a sala), room (os dois presentes)
    Object.assign(this, { view: 'home', role: null, code: '', quick: false, peer: null, map: 0, round: 0, again: false, peerAgain: false, note: '', offline: false, since: 0, heard: 0 });
  }
  change() { this.dispatchEvent(new Event('change')); }

  // Eventos: 'change' (o estado mudou) e 'game' (mensagem da partida).
  // ---------- entrar e sair ----------
  create(map = 0, code = random(5), quick = false) {
    this.leave();
    Object.assign(this, { view: quick ? 'searching' : 'waiting', role: 'host', code, quick, map: quick ? Math.floor(Math.random() * PHASES.length) : cleanMap(map) });
    this.open();
  }
  join(code, quick = false) {
    this.leave();
    Object.assign(this, { view: quick ? 'searching' : 'joining', role: 'guest', code: quick ? code : cleanCode(code), quick });
    this.open();
  }
  open() {
    this.since = performance.now();
    this.wire = new Wire('sala-' + this.code, { onMessage: (m) => this.receive(m), onStatus: (ok) => this.status(ok) });
    this.beat = setInterval(() => this.pulse(), 1000);
    this.change();
  }
  status(ok) {
    this.offline = !ok;
    if (ok) this.pulse();
    this.change();
  }
  leave() {
    if (this.peer) this.tell({ t: 'bye' });
    clearInterval(this.beat); clearInterval(this.queueBeat);
    this.direct?.close(); this.direct = null;
    // dá tempo de a despedida sair antes de fechar o canal
    const old = this.wire, line = this.line;
    setTimeout(() => { old?.close(); line?.close(); }, 150);
    this.wire = this.line = null;
    this.reset();
  }

  // ---------- conversa na sala ----------
  /** Recados da sala vão sempre pelo Supabase; os da partida, pelo caminho mais rápido. */
  tell(m) { this.wire?.send({ f: this.id, ...m }); }
  sendGame(m) {
    if (this.direct?.open) this.direct.send(m); else this.tell(m);
  }
  rate() { return this.direct?.open ? DIRECT_RATE : RELAY_RATE; }
  get isDirect() { return !!this.direct?.open; }

  card() { return { v: VERSION, name: this.name, paddle: progress.data.equip.paddle, level: progress.data.level }; }
  readCard(id, c) { return { id, name: cleanName(c.name) || 'Rival', paddle: word(c.paddle), level: Number.isInteger(c.level) ? c.level : 1 }; }

  /** Uma vez por segundo: repete o que ainda não teve resposta e percebe quem sumiu. */
  pulse() {
    const now = performance.now();
    if (this.view === 'joining' || (this.view === 'searching' && this.role === 'guest')) this.tell({ t: 'hello', c: this.card() });
    if (this.peer) {
      this.tell({ t: 'ping', map: this.map, round: this.round, again: this.again });
      if (now - this.heard > GONE) this.lost();
    } else if (this.quick && now - this.since > 8000) this.search();   // o par sumiu no meio do caminho
    else if (this.view === 'joining' && now - this.since > 7000 && !this.note) {
      this.note = 'Ainda não achamos essa sala. Confira o código e peça para seu amigo voltar ao jogo.';
      this.change();
    }
  }

  receive(m) {
    if (typeof m.f !== 'string' || m.f === this.id) return;
    if (m.t === 'hello' && this.host) {
      if (this.peer && this.peer.id !== m.f) return this.tell({ t: 'no', to: m.f, why: 'full' });
      if (m.c?.v !== VERSION) return this.tell({ t: 'no', to: m.f, why: 'version' });
      this.tell({ t: 'welcome', to: m.f, c: this.card(), map: this.map });
      if (!this.peer) { this.meet(this.readCard(m.f, m.c)); this.direct.call().catch((e) => console.warn('Sem conexão direta', e)); }
      return;
    }
    if (m.to && m.to !== this.id) return;
    if (!this.peer && this.role === 'guest') {
      if (m.t === 'welcome' && m.c?.v === VERSION) { this.map = cleanMap(m.map); this.meet(this.readCard(m.f, m.c)); }
      else if (m.t === 'no') {
        if (this.quick) return this.search();
        this.leave();
        this.note = m.why === 'full' ? 'Essa sala já está cheia.' : 'Os dois precisam da mesma versão do jogo. Recarreguem a página.';
        this.change();
      }
      return;
    }
    if (m.f !== this.peer?.id) return;
    this.heard = performance.now();
    switch (m.t) {
      case 'bye': this.lost(); break;
      case 'rtc': this.direct?.receive(m).catch((e) => console.warn('Sem conexão direta', e)); break;
      case 'ping': this.sync(m); break;
      case 'ready': case 'i': case 's': this.game(m); break;
    }
  }
  meet(peer) {
    this.peer = peer;
    this.heard = performance.now();
    this.note = '';
    this.view = 'room';
    this.direct = new Direct((s) => this.tell({ t: 'rtc', ...s }), (m) => { this.heard = performance.now(); this.game(m); });
    this.change();
    if (this.quick && this.host) this.start();
  }
  game(m) { this.dispatchEvent(new CustomEvent('game', { detail: m })); }

  /** O anfitrião manda no mapa e na rodada; o convidado segue. Repetido a cada sinal, não se perde. */
  sync(m) {
    const wasAgain = this.peerAgain;
    this.peerAgain = m.again === true && m.round === this.round;
    if (!this.host) {
      const map = cleanMap(m.map), changed = map !== this.map;
      this.map = map;
      if (Number.isInteger(m.round) && m.round > this.round) return this.begin(m.round);
      if (changed) this.change();
    }
    if (this.peerAgain !== wasAgain) this.change();
    if (this.host && this.again && this.peerAgain) this.start();
  }
  setMap(n) { this.map = cleanMap(n); this.pulse(); this.change(); }
  start() {
    if (!this.host || !this.peer) return;
    if (this.quick && this.round) this.map = Math.floor(Math.random() * PHASES.length);
    this.begin(this.round + 1);
    this.pulse();
  }
  begin(round) {
    Object.assign(this, { round, again: false, peerAgain: false });
    this.change();
  }
  wantAgain() { this.again = true; this.pulse(); this.change(); if (this.host && this.peerAgain) this.start(); }

  lost() {
    this.direct?.close(); this.direct = null;
    const name = this.peer.name, playing = this.round > 0;
    this.peer = null;
    if (this.host && !playing && !this.quick) { this.view = 'waiting'; this.note = `${name} saiu da sala.`; this.change(); }
    else if (!playing) { this.leave(); this.note = `${name} saiu da sala.`; this.change(); }
    else { clearInterval(this.beat); this.change(); }
  }

  // ---------- partida rápida ----------
  /** Quem chegou depois convida quem espera há mais tempo; quem aceita vira o anfitrião. */
  search() {
    const since = this.view === 'searching' ? this.searchStart : performance.now();
    this.leave();
    Object.assign(this, { view: 'searching', searchStart: since });
    const at = Date.now(), skip = new Map();
    let pending = null, waiting = [];
    const line = this.line = new Wire('fila-v' + VERSION, {
      presence: this.id,
      onStatus: (ok) => { this.offline = !ok; if (ok) line.ch.track({ at }); this.change(); },
      onPresence: (state) => {
        waiting = Object.entries(state).map(([id, [p]]) => ({ id, at: Number(p?.at) || 0 })).filter(p => p.id !== this.id && (p.at < at || (p.at === at && p.id < this.id))).sort((a, b) => a.at - b.at);
        step();
      },
      onMessage: (m) => {
        if (m.to !== this.id || typeof m.f !== 'string' || typeof m.room !== 'string') return;
        if (m.t === 'invite') {
          line.send({ t: pending ? 'busy' : 'accept', f: this.id, to: m.f, room: m.room });
          if (!pending) this.create(0, m.room.slice(0, 16), true);
        } else if (pending?.id === m.f && pending.room === m.room) {
          if (m.t === 'accept') this.join(m.room.slice(0, 16), true);
          else { skip.set(m.f, performance.now() + 1500); pending = null; }
        }
      }
    });
    const step = () => {
      if (this.line !== line) return;
      const now = performance.now();
      if (pending && now - pending.at > 2500) { skip.set(pending.id, now + 8000); pending = null; }
      const next = !pending && waiting.find(p => !(skip.get(p.id) > now));
      if (next) { pending = { id: next.id, room: random(16), at: now }; line.send({ t: 'invite', f: this.id, to: next.id, room: pending.room }); }
    };
    this.queueBeat = setInterval(step, 700);
    this.change();
  }
}

export const online = new Online();
/** Código vindo de um link de convite, usado uma única vez. */
export function takeInvite() {
  const code = cleanCode(new URLSearchParams(location.search).get('sala'));
  if (code) history.replaceState(null, '', location.pathname);
  return code.length === 5 ? code : '';
}
window.addEventListener('pagehide', () => online.leave());
