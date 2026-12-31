// Regras e física da partida, sem nada de Phaser: dá para rodar e testar no Node.
import { POWERUPS } from '../data/powerups.js';

export const L = 9;            // metade do comprimento da quadra
export const PADDLE_Z = 8.2;   // distância do centro até a raquete
export const PADDLE_HW = 1.1;  // meia-largura normal da raquete
export const BALL_R = 0.34;
export const STEP = 1 / 120;
const PADDLE_HD = 0.25;
const MAX_SPEED = 21;
const MIN_VZ = 0.34;           // fração mínima da velocidade no eixo do gol
const TAU = Math.PI * 2;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function halfWidthAt(shape, z) {
  if (z <= shape[0][0]) return shape[0][1];
  for (let i = 1; i < shape.length; i++) {
    const [z1, w1] = shape[i];
    if (z <= z1) {
      const [z0, w0] = shape[i - 1];
      return w0 + (w1 - w0) * (z - z0) / (z1 - z0);
    }
  }
  return shape[shape.length - 1][1];
}

function slopeAt(shape, z) {
  for (let i = 1; i < shape.length; i++) {
    if (z <= shape[i][0]) {
      return (shape[i][1] - shape[i - 1][1]) / (shape[i][0] - shape[i - 1][0]);
    }
  }
  return 0;
}

const newTally = () => ({
  points: 0, combo: 0, coins: 0,
  stats: { maxCombo: 0, pickups: 0, broken: 0, perfects: 0, superGoals: 0, portals: 0, hits: 0, conceded: 0, goals: 0 }
});

export class Match {
  /**
   * opts: rng, playerAI (faz o jogador jogar sozinho), endless (não termina), onEvent(tipo, dados),
   * versus (o rival é outra pessoa), mirror (cópia que só prevê o movimento: quem decide é a partida do anfitrião)
   */
  constructor(phase, opts = {}) {
    this.phase = phase;
    this.rng = opts.rng || Math.random;
    this.endless = !!opts.endless;
    this.versus = !!opts.versus;
    this.mirror = !!opts.mirror;
    this.emit = opts.onEvent || (() => {});
    this.time = 0;
    this.acc = 0;
    this.nextId = 1;
    this.state = 'serve';
    this.serveSide = 1;
    this.serveTimer = 2.4;
    this.score = [0, 0];          // [jogador, rival]
    this.tally = [newTally(), newTally()]; // pontos, combo, moedas e números de cada lado
    this.winner = null;
    this.balls = [];
    this.shots = [];
    this.pickups = [];
    this.pickupTimer = 4;
    this.spellTimer = phase.ai.spells || Infinity;
    this.paddles = [this.makePaddle(1, 1), this.makePaddle(-1, phase.ai.width || 1)];
    this.ai = [
      opts.playerAI ? { cfg: opts.playerAI, timer: 0, target: 0, err: 0, off: 0 } : null,
      this.versus ? null : { cfg: phase.ai, timer: 0, target: 0, err: 0, off: 0 }
    ];
    this.zones = (phase.zones || []).map(z => ({ ...z, active: z.type !== 'geyser' }));
    this.obstacles = phase.obstacles.map(o => ({
      ...o, id: this.nextId++, x0: o.x, z0: o.z, rot: o.rot || 0, solid: true, alive: true, hpLeft: o.hp || 0, respawn: 0
    }));
    this.moveObstacles();
    this.addServeBall();
  }

  makePaddle(side, width) {
    return {
      side, x: 0, z: PADDLE_Z * side, vx: 0, target: 0, baseHw: PADDLE_HW * width, hw: PADDLE_HW * width,
      meter: 0, armed: false, shield: false, stun: 0, fx: {}, laserTimer: 0
    };
  }

  // O jogador deste lado da tela é sempre o índice 0.
  get points() { return this.tally[0].points; }
  get combo() { return this.tally[0].combo; }
  get coins() { return this.tally[0].coins; }
  get stats() { return this.tally[0].stats; }
  /** Placar pessoal de um lado (1 ou -1). Contra a máquina, só o do jogador conta. */
  tallyOf(side) { return side === 1 ? this.tally[0] : side === -1 && this.versus ? this.tally[1] : null; }

  // ---------- comandos do jogador ----------
  setPlayerTarget(x) { this.paddles[0].target = x; }

  /** Solta a bola presa pelo ímã ou arma o SUPER. */
  action(index = 0) {
    const p = this.paddles[index];
    const held = this.balls.find(b => b.held === p);
    if (held) { this.release(held); return 'release'; }
    if (p.meter >= 1 && !p.armed && this.state !== 'over') {
      p.armed = true;
      this.emit('superReady', { side: p.side });
      return 'super';
    }
    return null;
  }

  // ---------- ciclo ----------
  update(dt) {
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.step(STEP);
    }
  }

  step(dt) {
    this.time += dt;
    this.moveObstacles(dt);
    this.updateZones();
    this.updatePaddles(dt);
    if (this.state === 'over') return;
    if (this.state === 'serve') {
      this.serveTimer -= dt;
      if (this.serveTimer <= 0 && !this.mirror) this.launch();
      return;
    }
    this.updatePickups(dt);
    this.updateShots(dt);
    this.updateSpells(dt);
    for (const b of [...this.balls]) if (b.alive) this.updateBall(b, dt);
    this.balls = this.balls.filter(b => b.alive);
    if (this.state === 'play' && !this.balls.length && !this.mirror) this.startServe();
  }

  startServe() {
    this.state = 'serve';
    this.serveTimer = 1.5;
    this.shots.length = 0;
    this.addServeBall();
  }

  makeBall(x, z) {
    const b = { id: this.nextId++, alive: true, x, z, vx: 0, vz: 0, owner: 0, fire: false, super: 0, spin: 0, wave: 0, ghost: 0, held: null, heldOff: 0, heldTime: 0, portalCd: 0, idle: 0, rally: 0 };
    this.balls.push(b);
    return b;
  }

  addServeBall() {
    // O saque sai de um ponto livre, perto do meio, do lado de quem vai receber.
    const b = this.makeBall(0, this.serveSide * 1.8);
    for (let i = 0; i < 30 && this.blocked(b.x, b.z, 0.7); i++) {
      b.x = (this.rng() - 0.5) * 5;
      b.z = this.serveSide * (1.2 + this.rng() * 3);
    }
    this.emit('serve', { ball: b });
  }

  launch() {
    this.state = 'play';
    const b = this.balls[0];
    const a = (this.rng() - 0.5) * 0.9;
    const s = this.phase.speed * 0.85;
    b.vx = Math.sin(a) * s;
    b.vz = Math.cos(a) * s * this.serveSide;
    this.newApproach(b);
    this.emit('launch', { ball: b });
  }

  moveObstacles(dt = 0) {
    for (const o of this.obstacles) {
      if (o.move) {
        const t = (this.time / o.move.period + (o.move.phase || 0)) * TAU;
        if (o.move.axis === 'x') o.x = o.x0 + Math.sin(t) * o.move.amp;
        else if (o.move.axis === 'orbit') { o.x = o.x0 + Math.cos(t) * o.move.amp; o.z = o.z0 + Math.sin(t) * o.move.amp; }
      }
      if (o.spin) o.rot += o.spin * dt;
      if (o.cycle) {
        const on = (this.time + o.cycle.offset) % o.cycle.period < o.cycle.on;
        if (on !== o.solid) { o.solid = on; this.emit('gate', { obstacle: o }); }
      }
      if (!o.alive && (o.respawn -= dt) <= 0 && !this.balls.some(b => Math.hypot(b.x - o.x, b.z - o.z) < 2)) {
        o.alive = true;
        o.hpLeft = o.hp;
        this.emit('respawn', { obstacle: o });
      }
    }
  }

  updateZones() {
    for (const z of this.zones) {
      if (z.type !== 'geyser') continue;
      const t = (this.time + z.offset) % z.period;
      z.warning = t > z.period - 0.8;
      const on = t < z.on;
      if (on !== z.active) { z.active = on; if (on) this.emit('geyser', { zone: z }); }
    }
  }

  updatePaddles(dt) {
    this.paddles.forEach((p, i) => {
      for (const k in p.fx) if ((p.fx[k] -= dt) <= 0) { delete p.fx[k]; this.emit('fxEnd', { side: p.side, key: k }); }
      const want = p.baseHw * (p.fx.big ? 1.6 : 1) * (p.fx.shrink ? 0.6 : 1);
      p.hw += (want - p.hw) * Math.min(1, dt * 10);
      p.stun = Math.max(0, p.stun - dt);

      const ai = this.ai[i];
      let max = 46;
      if (ai) { this.think(p, ai, dt); max = ai.cfg.speed * (1 + (ai.cfg.rage || 0) * this.score[1 - i]); }
      if (p.fx.ice) max = Math.min(max * 0.45, 6);
      if (p.stun > 0) max = 0;

      const lim = halfWidthAt(this.phase.shape, p.z) - p.hw;
      const target = clamp(p.target, -lim, lim);
      let v = clamp((target - p.x) / dt, -max, max);
      // Raquete de quem joga pela rede: persegue a última posição recebida sem dar trancos.
      if (p.remote) v = clamp((target - p.x) * 28, -max, max);
      else if (this.phase.slide && p.stun <= 0) v = p.vx + clamp((target - p.x) * 13 - p.vx, -max, max) * Math.min(1, dt * 5.5);
      p.x += v * dt;
      if (Math.abs(p.x) > lim) { p.x = clamp(p.x, -lim, lim); v = 0; }
      p.vx = v;

      if (p.fx.laser && !this.mirror && this.state === 'play' && (p.laserTimer -= dt) <= 0) {
        p.laserTimer = 0.9;
        this.shots.push({ id: this.nextId++, x: p.x, z: p.z - p.side * 0.5, side: p.side });
        this.emit('shot', { side: p.side, x: p.x });
      }
    });
  }

  // ---------- inteligência do rival ----------
  newApproach(b) {
    // Sorteia um novo erro de leitura a cada batida: é isso que faz o rival falhar.
    const side = Math.sign(b.vz);
    const ai = this.ai[side > 0 ? 0 : 1];
    if (!ai) return;
    const c = ai.cfg;
    const g = (this.rng() + this.rng() + this.rng()) / 1.5 - 1;
    ai.err = g * c.error * (b.ghost ? 2.4 : 1) * (b.wave ? 1.5 : 1);
    ai.off = (this.rng() < c.aim ? Math.sign(this.rng() - 0.5) * (0.45 + this.rng() * 0.4) : (this.rng() - 0.5) * 0.6);
    ai.timer = c.react;
  }

  think(p, ai, dt) {
    if ((ai.timer -= dt) > 0) return;
    ai.timer = 0.05 + ai.cfg.react * 0.3;
    let best = null, bestT = Infinity;
    for (const b of this.balls) {
      if (b.held || b.vz * p.side <= 0) continue;
      const t = (p.z - b.z) / b.vz;
      if (t > 0 && t < bestT) { best = b; bestT = t; }
    }
    if (!best) {
      p.target = p.x * 0.6;
      if (this.balls.some(b => b.held === p)) p.target = (this.rng() - 0.5) * 6;
      return;
    }
    const w = halfWidthAt(this.phase.shape, p.z) - (this.phase.wrap ? 0 : BALL_R);
    let x = best.x + best.vx * bestT;
    if (this.phase.wrap) x = ((x + w) % (2 * w) + 2 * w) % (2 * w) - w;
    else {
      x = ((x + w) % (4 * w) + 4 * w) % (4 * w);
      x = x > 2 * w ? 3 * w - x : x - w;
    }
    const far = clamp(bestT / 0.8, 0.45, 1);
    p.target = x + ai.err * far - ai.off * p.hw;
    if (p.meter >= 1 && !p.armed && ai.cfg.super && bestT < 0.6) {
      p.armed = true;
      this.emit('superReady', { side: p.side });
    }
  }

  updateSpells(dt) {
    if ((this.spellTimer -= dt) > 0) return;
    this.spellTimer = this.phase.ai.spells;
    const list = ['shrink', 'fire', 'multi', 'shield', 'curve', 'ghost'];
    const key = list[Math.floor(this.rng() * list.length)];
    this.emit('spell', { key });
    this.applyPower(key, -1);
  }

  // ---------- bola ----------
  updateBall(b, dt) {
    if (b.held) {
      const p = b.held;
      b.x = p.x + b.heldOff;
      b.z = p.z - p.side * (PADDLE_HD + BALL_R + 0.02);
      const limit = this.ai[p.side > 0 ? 0 : 1] ? 0.7 : 2.5;
      if ((b.heldTime += dt) > limit) this.release(b);
      return;
    }
    b.portalCd = Math.max(0, b.portalCd - dt);
    const dir = b.vz > 0 ? this.paddles[0] : this.paddles[1];
    let mult = 1;
    if (b.fire) mult *= 1.18;
    if (b.super) mult *= 1.55;
    if (dir.fx.slow) mult *= 0.55;

    // forças que curvam a bola
    let ax = 0, az = 0;
    if (b.wave) { b.waveT += dt; ax += Math.cos(b.waveT * 6) * 34 * b.wave; }
    if (b.spin) { ax += b.spin; b.spin *= 1 - dt * 1.6; }
    for (const z of this.zones) {
      if (z.type === 'belt') {
        if (Math.abs(b.z - z.z) < z.hd && Math.abs(b.x - z.x) < z.hw) ax += z.ax;
      } else {
        const dx = z.x - b.x, dz = z.z - b.z, d = Math.hypot(dx, dz);
        if (d > z.r || !z.active) continue;
        if (z.type === 'gravity' && d > 0.2) { const f = z.force * (1 - d / z.r) / d; ax += dx * f; az += dz * f; }
        else if (z.type === 'geyser' && !this.mirror && b.portalCd <= 0) {
          const a = Math.atan2(b.vx, b.vz) + (this.rng() < 0.5 ? -1 : 1) * (0.5 + this.rng() * 0.5);
          const s = Math.hypot(b.vx, b.vz);
          b.vx = Math.sin(a) * s; b.vz = Math.cos(a) * s; b.portalCd = 0.7;
          this.fixAngle(b);
          this.emit('geyserHit', { ball: b, zone: z });
        } else if (z.type === 'portal' && b.portalCd <= 0 && d < z.r * 0.8) {
          const out = this.zones[z.to];
          this.emit('portal', { ball: b, from: z, to: out });
          b.x = out.x; b.z = out.z; b.portalCd = 0.6;
          const t = this.tallyOf(b.owner);
          if (t) t.stats.portals++;
          if (this.ai[1]) this.ai[1].timer = Math.max(this.ai[1].timer, 0.1);
        }
      }
    }
    if (ax || az) {
      const s = Math.hypot(b.vx, b.vz);
      b.vx += ax * dt; b.vz += az * dt;
      const n = s / (Math.hypot(b.vx, b.vz) || 1);
      b.vx *= n; b.vz *= n;
      this.fixAngle(b);
    }

    b.x += b.vx * mult * dt;
    b.z += b.vz * mult * dt;

    this.hitWalls(b);
    this.hitObstacles(b);
    this.hitPaddles(b);
    this.takePickups(b);

    if ((b.idle += dt) > 14 && !this.mirror) this.recycle(b);
    if (Math.abs(b.z) > L + 0.4) {
      if (this.mirror) b.z = Math.sign(b.z) * (L + 0.41);   // espera o anfitrião confirmar o gol
      else this.goal(b);
    }
  }

  /** Impede a bola de ficar indo e voltando de lado sem nunca chegar ao gol. */
  fixAngle(b) {
    const s = Math.hypot(b.vx, b.vz) || this.phase.speed;
    if (Math.abs(b.vz) < s * MIN_VZ) {
      const sz = Math.sign(b.vz) || (b.owner ? -b.owner : 1);
      b.vz = sz * s * MIN_VZ;
      b.vx = (Math.sign(b.vx) || 1) * s * Math.sqrt(1 - MIN_VZ * MIN_VZ);
    }
  }

  recycle(b) {
    b.alive = false;
    this.emit('recycle', { ball: b });
  }

  hitWalls(b) {
    const w = halfWidthAt(this.phase.shape, b.z);
    if (this.phase.wrap) {
      if (Math.abs(b.x) > w) { this.emit('wrap', { ball: b }); b.x -= Math.sign(b.x) * 2 * w; }
      return;
    }
    const lim = w - BALL_R;
    if (Math.abs(b.x) <= lim) return;
    const s = Math.sign(b.x);
    b.x = s * lim;
    const m = slopeAt(this.phase.shape, b.z);
    const n = Math.hypot(1, m);
    this.reflect(b, -s / n, m / n, 1);
    this.emit('wall', { ball: b });
  }

  reflect(b, nx, nz, kick) {
    const d = b.vx * nx + b.vz * nz;
    if (d >= 0) return false;
    b.vx -= 2 * d * nx; b.vz -= 2 * d * nz;
    const s = Math.hypot(b.vx, b.vz);
    const k = Math.min(kick, MAX_SPEED / s);
    b.vx *= k; b.vz *= k;
    b.spin *= 0.4;
    this.fixAngle(b);
    return true;
  }

  hitObstacles(b) {
    for (const o of this.obstacles) {
      if (!o.alive || !o.solid) continue;
      let nx, nz, depth;
      if (o.type === 'circle') {
        const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) || 0.001;
        depth = o.r + BALL_R - d;
        if (depth <= 0) continue;
        nx = dx / d; nz = dz / d;
      } else {
        const c = Math.cos(o.rot), s = Math.sin(o.rot);
        const dx = b.x - o.x, dz = b.z - o.z;
        const lx = dx * c - dz * s, lz = dx * s + dz * c;
        let qx = clamp(lx, -o.hw, o.hw), qz = clamp(lz, -o.hd, o.hd);
        let ex = lx - qx, ez = lz - qz;
        const d = Math.hypot(ex, ez);
        if (d >= BALL_R) continue;
        if (d > 1e-5) { ex /= d; ez /= d; depth = BALL_R - d; }
        else { // o centro entrou no bloco: sai pelo lado mais perto
          const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz);
          if (px < pz) { ex = Math.sign(lx) || 1; ez = 0; depth = px + BALL_R; }
          else { ex = 0; ez = Math.sign(lz) || 1; depth = pz + BALL_R; }
        }
        nx = ex * c + ez * s; nz = -ex * s + ez * c;
      }
      if (o.hp && (b.fire || b.super)) { this.breakBlock(o, b); continue; }
      b.x += nx * depth; b.z += nz * depth;
      if (this.reflect(b, nx, nz, o.kick || 1)) {
        this.emit('obstacle', { ball: b, obstacle: o });
        if (o.hp && --o.hpLeft <= 0) this.breakBlock(o, b);
      }
    }
  }

  breakBlock(o, b) {
    o.alive = false;
    o.respawn = 16;
    if (this.mirror) { o.respawn = Infinity; return; }
    const t = this.tallyOf(b.owner);
    if (t) { t.stats.broken++; this.addPoints(30, o.x, o.z, b.owner); }
    this.emit('break', { obstacle: o });
    if (this.rng() < 0.3) this.spawnPickup(o.x, o.z);
  }

  hitPaddles(b) {
    for (const p of this.paddles) {
      if (b.vz * p.side <= 0) continue;
      const depth = (b.z - p.z) * p.side;   // negativo: ainda na frente da raquete
      if (depth > -(PADDLE_HD + BALL_R) && depth < PADDLE_HD + 0.15 && Math.abs(b.x - p.x) < p.hw + BALL_R * 0.85) {
        this.paddleHit(b, p);
      } else if (p.shield && depth > 0.75) {
        p.shield = false;
        b.vz = -Math.abs(b.vz) * p.side;
        b.z = p.z + p.side * 0.5;
        b.owner = p.side; b.fire = false; b.super = 0; b.idle = 0;
        this.newApproach(b);
        this.emit('shieldHit', { ball: b, side: p.side });
      }
    }
  }

  paddleHit(b, p) {
    const off = clamp((b.x - p.x) / (p.hw + BALL_R * 0.85), -1, 1);
    const mine = this.tallyOf(p.side);
    const perfect = Math.abs(off) < 0.22;
    b.z = p.z - p.side * (PADDLE_HD + BALL_R);
    b.idle = 0;
    b.rally++;
    if (b.owner !== p.side) b.fire = false;
    b.owner = p.side;
    b.super = 0; b.wave = 0; b.ghost = 0;

    const base = Math.hypot(b.vx, b.vz);
    const speed = Math.min(Math.max(base * (perfect ? 1.06 : 1.035), this.phase.speed), MAX_SPEED - 3);
    this.setShot(b, p, off, speed);

    p.meter = Math.min(1, p.meter + (perfect ? 0.16 : 0.085));
    if (mine) {
      mine.combo++;
      mine.stats.hits++;
      mine.stats.maxCombo = Math.max(mine.stats.maxCombo, mine.combo);
      if (perfect) mine.stats.perfects++;
      this.addPoints((perfect ? 25 : 10) * this.multiplier(p.side), b.x, b.z, p.side);
    }
    if (p.fx.magnet && !this.balls.some(o => o.held === p)) {
      b.held = p; b.heldOff = b.x - p.x; b.heldTime = 0;
      this.emit('catch', { ball: b, side: p.side });
    }
    this.emit('hit', { ball: b, side: p.side, perfect, combo: mine ? mine.combo : 0, super: !!b.super });
    if (!b.held) this.newApproach(b);
  }

  setShot(b, p, off, speed) {
    const a = off * 1.0;
    b.vx = Math.sin(a) * speed;
    b.vz = -p.side * Math.cos(a) * speed;
    b.spin = clamp(p.vx, -14, 14) * 0.55;
    if (p.fx.curve) { b.wave = this.rng() < 0.5 ? -1 : 1; b.waveT = 0; }
    if (p.fx.ghost) b.ghost = 1;
    if (p.armed) {
      p.armed = false; p.meter = 0;
      b.super = p.side;
      this.emit('super', { ball: b, side: p.side });
    }
  }

  release(b) {
    const p = b.held;
    const speed = Math.max(Math.hypot(b.vx, b.vz), this.phase.speed);
    b.held = null;
    // Solta no sentido em que a raquete está andando, para dar para mirar.
    this.setShot(b, p, clamp(b.heldOff / p.hw + p.vx * 0.06, -1, 1), speed);
    this.newApproach(b);
    this.emit('release', { ball: b, side: p.side });
  }

  multiplier(side = 1) { return Math.min(5, 1 + Math.floor((this.tallyOf(side)?.combo || 0) / 5)); }

  addPoints(n, x, z, side = 1) {
    this.tallyOf(side).points += n;
    this.emit('points', { n, x, z, side });
  }

  goal(b) {
    b.alive = false;
    const scorer = b.z > 0 ? 1 : 0;       // 1 = rival marcou
    const worth = b.fire && b.owner === (scorer ? -1 : 1) ? 2 : 1;
    const wasSuper = b.super === (scorer ? -1 : 1);
    this.score[scorer] += worth;
    const side = scorer ? -1 : 1;
    const won = this.tallyOf(side), lost = this.tallyOf(-side);
    if (won) {
      won.stats.goals++;
      if (wasSuper) won.stats.superGoals++;
      this.addPoints((wasSuper ? 400 : 250) * worth, b.x, b.z, side);
    }
    if (lost) {
      lost.stats.conceded += worth;
      lost.combo = 0;
    }
    this.serveSide = scorer ? 1 : -1;
    this.emit('goal', { ball: b, side: scorer ? -1 : 1, worth, super: wasSuper });
    if (!this.endless && this.score[scorer] >= this.phase.points && this.state === 'play') {
      this.state = 'over';
      this.winner = scorer;
      for (const o of this.balls) o.alive = false;
      this.balls = [];
      this.emit('over', { winner: scorer });
    }
  }

  // ---------- bônus ----------
  blocked(x, z, pad) {
    const w = halfWidthAt(this.phase.shape, z);
    if (Math.abs(x) > w - pad - 0.3) return true;
    if (this.zones.some(q => (q.type === 'portal' || q.type === 'geyser') && Math.hypot(q.x - x, q.z - z) < q.r + pad)) return true;
    return this.obstacles.some(o => {
      const reach = o.type === 'circle' ? o.r : o.spin ? o.hw : null;
      if (o.move) return o.move.axis === 'x' ? Math.abs(z - o.z0) < o.hd + pad : Math.hypot(x - o.x0, z - o.z0) < o.move.amp + o.r + pad;
      if (reach !== null) return Math.hypot(x - o.x, z - o.z) < reach + pad;
      return Math.abs(x - o.x) < o.hw + pad && Math.abs(z - o.z) < o.hd + pad;
    });
  }

  updatePickups(dt) {
    for (const p of this.pickups) if ((p.life -= dt) <= 0) this.emit('pickupGone', { pickup: p });
    this.pickups = this.pickups.filter(p => p.life > 0);
    if (this.mirror) return;
    if ((this.pickupTimer -= dt) > 0) return;
    this.pickupTimer = 4.5 + this.rng() * 3;
    if (this.pickups.length >= 3) return;
    for (let i = 0; i < 25; i++) {
      const z = (this.rng() - 0.5) * 10.5;
      const x = (this.rng() - 0.5) * 2 * (halfWidthAt(this.phase.shape, z) - 0.9);
      if (!this.blocked(x, z, 0.6) && !this.pickups.some(p => Math.hypot(p.x - x, p.z - z) < 1.8)) { this.spawnPickup(x, z); return; }
    }
  }

  spawnPickup(x, z) {
    const list = this.phase.powers;
    const p = { id: this.nextId++, key: list[Math.floor(this.rng() * list.length)], x, z, life: 13 };
    this.pickups.push(p);
    this.emit('pickupSpawn', { pickup: p });
  }

  takePickups(b) {
    if (!b.owner || this.mirror) return;
    for (const p of this.pickups) {
      if (p.life > 0 && Math.hypot(p.x - b.x, p.z - b.z) < 0.95) {
        p.life = 0;
        const t = this.tallyOf(b.owner), pad = this.paddles[b.owner === 1 ? 0 : 1];
        if (t) {
          t.stats.pickups++;
          pad.meter = Math.min(1, pad.meter + 0.12);
          this.addPoints(50 * this.multiplier(b.owner), p.x, p.z, b.owner);
        }
        this.emit('pickup', { pickup: p, side: b.owner });
        this.applyPower(p.key, b.owner, b);
      }
    }
  }

  applyPower(key, side, ball) {
    const def = POWERUPS[key];
    const me = this.paddles[side === 1 ? 0 : 1];
    const other = this.paddles[side === 1 ? 1 : 0];
    const b = ball || this.balls.find(q => q.owner === side && !q.held) || this.balls.find(q => !q.held);
    const who = def.target === 'self' ? me : other;
    if (key === 'coins') { const t = this.tallyOf(side); if (t) t.coins += 15; }
    else if (key === 'shield') me.shield = true;
    else if (key === 'fire') { if (b) { b.fire = true; b.owner = side; } }
    else if (key === 'multi') {
      if (b && this.balls.length < 6) {
        for (const da of [-0.5, 0.5]) {
          const n = this.makeBall(b.x, b.z);
          const a = Math.atan2(b.vx, b.vz) + da, s = Math.max(Math.hypot(b.vx, b.vz) * 0.9, this.phase.speed * 0.8);
          n.vx = Math.sin(a) * s; n.vz = Math.cos(a) * s; n.owner = b.owner || side;
          this.fixAngle(n);
        }
      }
    } else who.fx[key] = def.time;
    this.emit('power', { key, side, target: who.side });
  }

  updateShots(dt) {
    for (const s of this.shots) {
      s.z -= s.side * 24 * dt;
      if (this.mirror) { s.dead = Math.abs(s.z) > L + 1; continue; }
      const p = this.paddles[s.side === 1 ? 1 : 0];
      if (!s.dead && Math.abs(s.z - p.z) < 0.3 && Math.abs(s.x - p.x) < p.hw + 0.1) {
        s.dead = true;
        p.stun = 0.55;
        this.emit('stun', { side: p.side });
        if (this.tallyOf(s.side)) this.addPoints(20, s.x, s.z, s.side);
      }
      for (const o of this.obstacles) {
        if (!s.dead && o.alive && o.solid && o.hp && Math.abs(s.x - o.x) < o.hw && Math.abs(s.z - o.z) < o.hd + 0.2) {
          s.dead = true;
          if (--o.hpLeft <= 0) this.breakBlock(o, { owner: s.side });
        }
      }
      if (Math.abs(s.z) > L + 1) s.dead = true;
    }
    this.shots = this.shots.filter(s => !s.dead);
  }
}

/** Estrelas da partida: vencer, sofrer poucos gols e cumprir a missão da fase. */
export function starsFor(phase, match) {
  if (match.winner !== 0) return [false, false, false];
  return [true, match.stats.conceded <= 2, match.stats[phase.mission.stat] >= phase.mission.goal];
}
