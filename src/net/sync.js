// Sincroniza uma partida entre dois navegadores, sem Phaser e sem rede: recebe `send` e `now`.
// O anfitrião roda a partida de verdade e manda retratos dela. O convidado roda uma cópia
// adiantada pelo tempo de ida e volta, para que a raquete dele encontre a bola no mesmo
// instante nos dois lados. Cada um se vê embaixo: a quadra do convidado é girada em 180°.
import { PADDLE_Z, BALL_R, STEP } from '../sim/match.js';

const FIELDS = ['fire', 'super', 'spin', 'wave', 'waveT', 'ghost', 'heldOff', 'heldTime', 'portalCd', 'rally'];
const ROTATED = new Set(['super', 'spin', 'wave', 'heldOff']);   // trocam de sinal ao girar a quadra
const LOCAL = new Set(['wall', 'wrap', 'obstacle']);             // o convidado prevê sozinho
const SENT = new Set(['hit', 'break', 'super', 'superReady', 'pickup', 'portal', 'geyser', 'geyserHit', 'shot', 'stun', 'shieldHit', 'launch', 'goal', 'over']);
const SILENCE = 1500;      // ms sem notícias até congelar a partida
const MAX_LEAD = 0.35;     // s
const r = n => Math.round(n * 1000) / 1000;
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);

/** Mapa em versão justa para duas pessoas: sem poderes do rival e com blocos iguais dos dois lados. */
export function versusPhase(phase) {
  const hp = Math.max(0, ...phase.obstacles.map(o => o.hp || 0));
  const obstacles = phase.obstacles.map(o => (o.hp ? { ...o, hp } : o));
  for (const o of phase.obstacles) {
    const twin = q => Math.abs(q.x + o.x) < 0.3 && Math.abs(q.z + o.z) < 0.3;
    if (o.hp && !phase.obstacles.some(twin)) obstacles.push({ ...o, hp, x: -o.x, z: -o.z });
  }
  return { ...phase, obstacles, ai: {}, boss: false };
}

/** A mesma quadra vista do outro lado. */
export function rotatePhase(phase) {
  const flip = o => ({ ...o, x: -o.x, z: -o.z, ...(o.move ? { move: { ...o.move, phase: (o.move.phase || 0) + 0.5 } } : {}), ...(o.ax ? { ax: -o.ax } : {}) });
  return { ...phase, shape: phase.shape.map(([z, w]) => [-z, w]).reverse(), obstacles: phase.obstacles.map(flip), zones: phase.zones?.map(flip) };
}

// ---------- retrato da partida ----------
export function snapshot(m) {
  return {
    T: r(m.time), st: m.state, sv: r(m.serveTimer), ss: m.serveSide, sc: m.score, w: m.winner,
    p: m.paddles.map(p => ({ x: r(p.x), v: r(p.vx), g: r(p.target), w: r(p.hw), m: r(p.meter), a: +p.armed, s: +p.shield, k: r(p.stun), f: Object.fromEntries(Object.entries(p.fx).map(([k, t]) => [k, r(t)])) })),
    b: m.balls.map(b => [b.id, r(b.x), r(b.z), r(b.vx), r(b.vz), b.owner, b.held ? b.held.side : 0, ...FIELDS.map(k => r(+b[k] || 0))]),
    o: m.obstacles.filter(o => o.hp || o.spin).map(o => [o.id, +o.alive, o.hpLeft, r(o.rot)]),
    k: m.pickups.map(p => [p.id, p.key, r(p.x), r(p.z), r(p.life)]),
    z: m.shots.map(s => [s.id, r(s.x), r(s.z), s.side]),
    y: m.tally.map(t => [t.points, t.combo, t.coins]),
    ...(m.state === 'over' ? { stats: m.tally[1].stats } : {})
  };
}

/** Copia o retrato do anfitrião para a partida do convidado, já girado. */
export function applySnapshot(m, s) {
  m.time = s.T; m.state = s.st; m.serveTimer = s.sv; m.serveSide = -s.ss;
  m.score = [s.sc[1], s.sc[0]];
  m.winner = s.w === null ? null : 1 - s.w;
  [s.p[1], s.p[0]].forEach((q, i) => {
    const p = m.paddles[i];
    if (i) { p.x = -q.x; p.vx = -q.v; p.target = -q.g; }   // a própria raquete é sempre a local
    p.hw = q.w; p.meter = q.m; p.armed = !!q.a; p.shield = !!q.s; p.stun = q.k; p.fx = { ...q.f };
  });
  const old = new Map(m.balls.map(b => [b.id, b]));
  m.balls = s.b.map(([id, x, z, vx, vz, owner, held, ...rest]) => {
    const b = old.get(id) || { id, idle: 0 };
    Object.assign(b, { alive: true, x: -x, z: -z, vx: -vx, vz: -vz, owner: -owner, held: held ? m.paddles[held === -1 ? 0 : 1] : null });
    FIELDS.forEach((k, i) => { b[k] = ROTATED.has(k) ? -rest[i] : rest[i]; });
    b.fire = !!b.fire;
    return b;
  });
  const obs = new Map(m.obstacles.map(o => [o.id, o]));
  for (const [id, alive, hpLeft, rot] of s.o) { const o = obs.get(id); if (o) { o.alive = !!alive; o.hpLeft = hpLeft; o.rot = rot; o.respawn = Infinity; } }
  m.pickups = s.k.map(([id, key, x, z, life]) => ({ id, key, x: -x, z: -z, life }));
  m.shots = s.z.map(([id, x, z, side]) => ({ id, x: -x, z: -z, side: -side }));
  [s.y[1], s.y[0]].forEach((t, i) => { [m.tally[i].points, m.tally[i].combo, m.tally[i].coins] = t; });
  if (s.stats) m.tally[0].stats = { ...s.stats };
  m.moveObstacles(0);
}

const spot = o => ({ ...(o.id ? { id: o.id } : {}), ...(o.key ? { key: o.key } : {}), x: r(o.x), z: r(o.z) });
function packEvent(d) {
  const out = {};
  for (const k in d) {
    if (d[k] && typeof d[k] === 'object') { if ('x' in d[k]) out[k] = spot(d[k]); }
    else out[k] = d[k];
  }
  return out;
}
export function rotateEvent(d) {
  const out = {};
  for (const k in d) {
    if (d[k] && typeof d[k] === 'object') out[k] = { ...d[k], x: -d[k].x, z: -d[k].z };
    else out[k] = k === 'side' ? -d[k] : k === 'winner' ? 1 - d[k] : d[k];
  }
  return out;
}

class Sync {
  constructor({ match, send, now, rate }) {
    this.match = match;
    this.send = send;
    this.now = now;
    this.rate = rate;                 // função: envios por segundo, muda conforme o caminho
    this.seq = 0; this.seen = -1;     // número do último pacote enviado e recebido
    this.nextId = 1; this.queue = []; // itens que o outro lado ainda não confirmou
    this.lastId = 0;                  // último item recebido
    this.lastSend = -Infinity;
    this.lastHeard = now();
    match.paddles[1].remote = true;
  }
  get silence() { return this.now() - this.lastHeard; }
  get waiting() { return this.silence > SILENCE && this.match.state !== 'over'; }

  /** Itens vão repetidos em todo pacote até a confirmação: perder pacotes não perde gols nem batidas. */
  push(...item) { this.queue.push([this.nextId++, ...item]); }
  fresh(items, ack) {
    this.queue = this.queue.filter(q => q[0] > ack);
    const list = items.filter(q => q[0] > this.lastId);
    if (list.length) this.lastId = list[list.length - 1][0];
    return list;
  }
  due() { return this.now() - this.lastSend >= 1000 / this.rate() - 4; }
}

export class HostSync extends Sync {
  constructor(o) { super(o); this.claims = new Map(); this.echo = null; }

  /** Eventos da partida, para o convidado mostrar os mesmos efeitos. */
  onEvent(type, d) {
    if (!SENT.has(type) || (type === 'hit' && d.side === -1)) return;
    this.push(type, packEvent(d));
  }

  receive(s) {
    if (!(s.q > this.seen)) return;
    this.seen = s.q;
    this.lastHeard = this.now();
    this.echo = [s.ts, this.now()];
    this.match.paddles[1].target = -num(s.x);
    for (const [, kind, c] of this.fresh(s.ev, s.ack)) {
      if (kind === 'act') this.match.action(1);
      else if (kind === 'hit') this.claims.set(c.id, { ...c, until: this.now() + 600 });
    }
  }

  /** Vale o que o convidado viu na raquete dele, desde que faça sentido na partida daqui. */
  settleClaims() {
    const m = this.match, p = m.paddles[1];
    for (const [id, c] of this.claims) {
      const b = m.balls.find(q => q.id === id);
      const bx = -num(c.bx), px = -num(c.px);
      if (!b || b.held || b.vz >= 0 || b.rally !== c.rally || this.now() > c.until || Math.abs(bx - b.x) > 2.5 || Math.abs(bx - px) > p.hw + BALL_R + 0.3) { this.claims.delete(id); continue; }
      if (b.z > -(PADDLE_Z - 0.6)) continue;     // a bola daqui ainda não chegou
      this.claims.delete(id);
      p.x = px; p.vx = Math.max(-46, Math.min(46, -num(c.vx)));
      b.x = bx;
      m.paddleHit(b, p);
    }
  }

  tick(dt) {
    if (!this.waiting) { this.settleClaims(); this.match.update(dt); }
    if (!this.due()) return;
    this.lastSend = this.now();
    this.send({ t: 's', q: this.seq++, ...snapshot(this.match), ev: this.queue.slice(0, 40), ack: this.lastId, e: this.echo && this.echo[0], h: this.echo && r(this.now() - this.echo[1]) });
  }
}

export class GuestSync extends Sync {
  /** emit(tipo, dados): efeitos para a tela, já no ponto de vista do convidado. */
  constructor(o) { super(o); this.emit = o.emit; this.rtt = 100; this.started = false; this.muted = false; this.hits = new Set(); }

  /** Eventos da cópia local: só os previstos aqui viram som e efeito. */
  onEvent(type, d) {
    if (type === 'hit' && d.side === 1) {
      const b = d.ball, key = b.id + ':' + b.rally;
      if (this.hits.has(key)) return;      // refeita ao aplicar um retrato
      this.hits.add(key);
      const p = this.match.paddles[0];
      this.push('hit', { id: b.id, rally: b.rally - 1, bx: r(b.x), px: r(p.x), vx: r(p.vx) });
      this.lastSend = -Infinity;           // batida não espera a próxima vez
      this.emit(type, d);
    } else if (LOCAL.has(type) && !this.muted) this.emit(type, d);
  }

  act() { this.push('act'); this.lastSend = -Infinity; }

  receive(s) {
    if (!(s.q > this.seen)) return;
    const m = this.match, now = this.now();
    this.seen = s.q;
    this.lastHeard = now;
    if (Number.isFinite(s.e)) {
      const rtt = Math.max(0, now - s.e - num(s.h));
      this.rtt += (rtt - this.rtt) * (this.started ? 0.12 : 1);
      this.started ||= true;
    }
    const before = new Map(m.balls.map(b => [b.id, [b.x + (b.ex || 0), b.z + (b.ez || 0), b.vz]]));
    const me = m.paddles[0], foe = m.paddles[1], own = [me.x, me.vx], foeX = foe.x + (foe.ex || 0);
    applySnapshot(m, s);
    this.muted = true;
    if (s.st !== 'over') for (let t = Math.min(MAX_LEAD, this.rtt / 1000); t >= STEP; t -= STEP) m.step(STEP);
    this.muted = false;
    [me.x, me.vx] = own;
    for (const b of m.balls) {
      const o = before.get(b.id);
      b.ex = o ? o[0] - b.x : 0; b.ez = o ? o[1] - b.z : 0;
      if (Math.hypot(b.ex, b.ez) > 3) b.ex = b.ez = 0;   // portal ou saque: vai direto
    }
    foe.ex = foeX - foe.x;
    for (const [, type, d] of this.fresh(s.ev, s.ack)) this.emit(type, rotateEvent(d));
    if (this.hits.size > 300) this.hits.clear();
  }

  tick(dt) {
    const m = this.match;
    if (this.silence < 500) m.update(dt);
    const k = Math.exp(-dt * 14);
    for (const b of m.balls) { b.ex = (b.ex || 0) * k; b.ez = (b.ez || 0) * k; }
    m.paddles[1].ex = (m.paddles[1].ex || 0) * k;
    if (!this.due()) return;
    this.lastSend = this.now();
    this.send({ t: 'i', q: this.seq++, ts: r(this.now()), x: r(m.paddles[0].x), ev: this.queue.slice(0, 40), ack: this.lastId });
  }
}
