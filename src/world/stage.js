// Desenha uma partida no World3D do Phaser: monta a quadra e copia o estado da simulação a cada quadro.
import { L, PADDLE_Z, BALL_R, halfWidthAt } from '../sim/match.js';
import { POWERUPS } from '../data/powerups.js';
import { paddleSkin, ballSkin, trailSkin } from '../data/shop.js';
import { THEMES, buildProps, buildWeather } from './themes.js';
import { FLOOR_L, floorTexture, skyTexture, tile, mix } from './textures.js';
import { buildRival } from './rivals.js';

const BALL_Y = 0.42;
const DEG = Math.PI / 180;

export class Stage {
  constructor(scene, match, phase, { quality = 'high', skins, foeSkins = null }) {
    this.scene = scene;
    this.match = match;
    this.phase = phase;
    this.quality = quality;
    this.theme = THEMES[phase.id];
    this.skins = skins;
    this.foeSkins = foeSkins; // online, o rival usa a raquete que ele equipou
    this.t = 0;
    this.shake = 0;
    this.orbit = 0;           // 1 = câmera passeando (menu), 0 = câmera de jogo
    this.camX = 0;
    this.viewShift = 0;       // empurra a quadra para o lado quando há um painel na frente
    this.balls = new Map();
    this.pickups = new Map();
    this.shots = new Map();
    this.build();
    this.layout();
  }

  resolution() {
    const { width, height } = this.scene.scale;
    const short = { low: 380, high: 620 }[this.quality];
    const k = short / Math.min(width, height);
    return [Math.round(width * k), Math.round(height * k)];
  }

  build() {
    const { scene, theme: t, phase } = this;
    const w = this.w = scene.add.world3D(0, 0, ...this.resolution()).setDepth(-10);
    w.maxLights = 6;
    w.setAmbientColor(t.ambient);
    w.setDirectionalLight(...t.sunDir, t.sunColor, t.sun);
    w.setSky(skyTexture(scene, phase.id, t.sky));
    w.setEnvironment('sky-' + phase.id);
    if (this.quality === 'high') w.setShadows(44, 1024, 0.6);
    w.setGlow(1.5, 1, 0.25);
    w.addLight(0, 5, -6.5, 11, 0xfff4e6, 1.1);   // luz de palco no rival

    if (t.ground) {
      const g = w.addPlane(0, -0.8, -20, 200, 140, tile(scene, t.ground)).setTextureRepeat(50, 35).setTint(t.groundTint);
      if (t.lit === false) g.setLighting(false);
      this.ground = g;
    }
    this.anim = buildProps(w, scene, phase.id);
    if (t.weather) buildWeather(w, t.weather);
    this.buildCourt();
    this.buildZones();
    this.buildObstacles();
    this.buildPaddles();
    this.rival = buildRival(w, phase.rival.kind);
    this.rival.setPosition(0, -0.15, -10.9).setScale(1.15);
    this.rivalMood = 0;

    this.burst = w.addParticles(0, 0, 0, 'dot', { emitting: false, lifespan: { min: 250, max: 600 }, speed: { min: 2, max: 7 }, gravityY: -6, size: { start: 0.35, end: 0.05 }, tint: 0xffffff, blendMode: 'ADD', maxParticles: 160 });
    this.confetti = [0xff4a5a, 0xffd21e, 0x3ddc5a, 0x38b6ff].map(c => w.addParticles(0, 0, 0, 'shard', { emitting: false, lifespan: { min: 900, max: 1800 }, speed: { min: 5, max: 12 }, direction: { x: 0, y: 1, z: 0 }, spread: 55, gravityY: -12, size: 0.24, spin: { min: -8, max: 8 }, tint: c, alpha: { start: 1, end: 0.6 }, maxParticles: 60 }));
    this.debris = w.addParticles(0, 0, 0, 'shard', { emitting: false, lifespan: { min: 400, max: 900 }, speed: { min: 2, max: 7 }, direction: { x: 0, y: 1, z: 0 }, spread: 80, gravityY: -14, size: { start: 0.4, end: 0.15 }, spin: { min: -9, max: 9 }, tint: mix(t.wall, 0xffffff, 0.35), alpha: { start: 1, end: 0.8 }, maxParticles: 90 });
    this.powerBurst = {};
  }

  buildCourt() {
    const { w, phase, theme: t, scene } = this;
    const maxW = Math.max(...phase.shape.map(p => p[1]));
    const zs = [-FLOOR_L, ...phase.shape.slice(1, -1).map(p => p[0]), FLOOR_L];
    const v = [], uv = [], idx = [], n = [];
    zs.forEach((z, i) => {
      const hw = halfWidthAt(phase.shape, z);
      for (const s of [-1, 1]) { v.push(s * hw, 0, z); uv.push(0.5 + s * hw / maxW / 2, 0.5 + z / FLOOR_L / 2); n.push(0, 1, 0); }
      if (i) { const a = i * 2 - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    w.createGeometry('court', v, uv, idx, n);
    this.floor = w.addMesh(0, 0, 0, 'court', floorTexture(scene, phase, t.floor));
    if (t.shiny) this.floor.setReflection(t.shiny * 0.45);

    const wallTex = t.wallTile ? tile(scene, t.wallTile) : null;
    const neon = (m, c, g = 0.9) => m.setTint(c).setLighting(false).setGlow(g);
    for (const s of [-1, 1]) {
      for (let i = 1; i < zs.length; i++) {
        const z0 = zs[i - 1], z1 = zs[i], x0 = halfWidthAt(phase.shape, z0), x1 = halfWidthAt(phase.shape, z1);
        const len = Math.hypot(z1 - z0, x1 - x0), ang = Math.atan2((x1 - x0) * s, z1 - z0);
        const c = w.addContainer(s * (x0 + x1) / 2, 0, (z0 + z1) / 2);
        c.rotationY = ang;
        if (phase.wrap) {
          c.add([w.addBox(s * 0.1, -0.25, 0, 0.2, 0.5, len, null).setTint(t.wall), neon(w.addBox(s * 0.1, 0.02, 0, 0.12, 0.08, len + 0.02), t.trim, 1)]);
          const veil = w.addBox(s * 0.1, 0.8, 0, 0.05, 1.5, len, tile(scene, 'grid')).setTextureRepeat(12, 1).setTint(t.trim).setLighting(false).setAlpha(0.28).setBlendMode('ADD');
          c.add(veil);
          this.anim.push(q => veil.setTextureScroll(q * 0.4 * s, 0));
        } else {
          const wall = w.addBox(s * 0.22, -0.1, 0, 0.44, 1.4, len + 0.12, wallTex).setTint(t.wall);
          if (wallTex) wall.setTextureRepeat(len / 2, 0.7);
          if (t.shiny) wall.setReflection(t.shiny);
          c.add([wall, neon(w.addBox(s * 0.22, 0.63, 0, 0.3, 0.09, len + 0.14), t.trim)]);
        }
      }
      for (const e of [-1, 1]) { // postes nos quatro cantos
        const x = s * (halfWidthAt(phase.shape, 9 * e) + 0.22);
        w.addCylinder(x, 0.15, e * FLOOR_L, 0.42, 2, null, null, 10).setTint(mix(t.wall, 0x000000, 0.25));
        neon(w.addSphere(x, 1.35, e * FLOOR_L, 0.36, null, null, 10), e > 0 ? 0x38a0ff : 0xff3a4a, 1);
      }
    }
    for (const e of [-1, 1]) w.addBox(0, -0.42, e * (FLOOR_L + 0.1), halfWidthAt(phase.shape, 9 * e) * 2, 0.8, 0.2).setTint(mix(t.wall, 0x000000, 0.3));
  }

  disc(x, z, r, tex, tint, alpha, y = 0.04, add = true) {
    const m = this.w.addPlane(x, y, z, r * 2, r * 2, tex).setTint(tint).setLighting(false).setAlpha(alpha);
    m.setCastShadow(false);
    if (add) m.setBlendMode('ADD');
    return m;
  }

  buildZones() {
    const { w, scene } = this;
    this.zoneViews = this.match.zones.map(z => {
      if (z.type === 'belt') {
        const m = w.addPlane(z.x, 0.03, z.z, z.hw * 2, z.hd * 2, 'belt').setTextureRepeat(5, 1);
        const d = Math.sign(z.ax);
        if (d < 0) m.rotationY = Math.PI;
        for (const s of [-1, 1]) w.addBox(z.x, 0.03, z.z + s * z.hd, z.hw * 2, 0.08, 0.12).setTint(0xb0b6c0);
        this.anim.push(t => m.setTextureScroll(-t * 0.8, 0));
        return m;
      }
      if (z.type === 'gravity') {
        const m = this.disc(z.x, z.z, z.r, 'swirl', 0x8a7aff, 0.5);
        this.anim.push(t => { m.rotationY = t * 1.2; });
        return m;
      }
      if (z.type === 'portal') {
        const a = this.disc(z.x, z.z, z.r, 'swirl', z.color, 1), b = this.disc(z.x, z.z, z.r * 1.15, 'ring', z.color, 1, 0.06);
        w.addParticles(z.x, 0.1, z.z, 'dot', { frequency: 90, zone: { x: 1, y: 0, z: 1 }, lifespan: 900, speed: 1.4, spread: 5, size: { start: 0.2, end: 0.02 }, tint: z.color, blendMode: 'ADD', maxParticles: 14 });
        this.anim.push(t => { a.rotationY = -t * 3; b.setScale(1 + Math.sin(t * 4) * 0.05, 1, 1 + Math.sin(t * 4) * 0.05); });
        return a;
      }
      // gêiser
      const crack = this.disc(z.x, z.z, z.r, 'dot', 0xff5a10, 0.8);
      const rim = this.disc(z.x, z.z, z.r, 'ring', 0xffa040, 0.8, 0.06);
      const jet = w.addParticles(z.x, 0, z.z, 'dot', { emitting: false, frequency: 18, lifespan: { min: 350, max: 650 }, speed: { min: 5, max: 9 }, spread: 10, gravityY: -9, zone: { x: 0.7, y: 0, z: 0.7 }, size: { start: 1, end: 0.2 }, tint: { start: 0xffd040, end: 0xff2a00 }, blendMode: 'ADD', maxParticles: 60 });
      return { crack, rim, jet, on: false };
    });
    if (this.phase.fogBand) {
      w.addParticles(0, 1.5, 0, 'smoke', { zone: { x: 7.4, y: 0.4, z: this.phase.fogBand * 1.4 }, frequency: 55, lifespan: 2800, speed: 0.15, size: { start: 2.4, end: 3 }, spin: { min: -0.3, max: 0.3 }, tint: 0xb8d8c4, alpha: { start: 0.8, end: 0 }, maxParticles: 60 });
    }
  }

  buildObstacles() {
    const { w, scene } = this;
    const neon = (m, c, g = 1) => m.setTint(c).setLighting(false).setGlow(g);
    this.obViews = new Map();
    for (const o of this.match.obstacles) {
      const c = w.addContainer(o.x, 0, o.z);
      const W = o.hw * 2, D = o.hd * 2;
      switch (o.look) {
        case 'bumper':
          c.add([w.addCylinder(0, 0.35, 0, o.r * 0.8, 0.7, null, null, 16).setTint(0x2a2450), neon(w.addCylinder(0, 0.72, 0, o.r, 0.16, null, null, 16), 0xff48d0), w.addSphere(0, 0.8, 0, o.r * 0.62, null, null, 14).setTint(0xf0f0ff).setReflection(0.6)]);
          break;
        case 'soul':
          c.add([neon(w.addSphere(0, 0.75, 0, o.r, null, null, 12), 0xc8ffe0, 0.8).setAlpha(0.85), neon(w.addCone(0, 0.35, 0, o.r * 0.95, 0.9, null, null, 10), 0xa0f0d0, 0.5).setAlpha(0.7).setRotation(Math.PI, 0, 0),
            ...[-0.2, 0.2].map(x => w.addSphere(x, 0.85, o.r * 0.88, 0.11, null, null, 8).setTint(0x102018))]);
          break;
        case 'planet': case 'planet2': {
          const two = o.look === 'planet2';
          const p = w.addSphere(0, 0.5, 0, o.r, tile(scene, two ? 'lava' : 'water'), null, 16).setTextureRepeat(2, 1);
          c.add([p, w.addCylinder(0, 0.5, 0, o.r * 1.6, 0.05, null, null, 20).setTint(two ? 0xffc890 : 0xc0a0ff).setRotation(0.35, 0, 0.25)]);
          this.anim.push(t => { p.rotationY = t; });
          break;
        }
        case 'pillar':
          c.add([w.addCylinder(0, 0.8, 0, o.r, 1.6, tile(scene, 'stone'), null, 10).setTextureRepeat(2, 1).setTint(0xc0b0d8), neon(w.addSphere(0, 1.85, 0, 0.32, null, null, 10), 0xff4a5a)]);
          break;
        case 'gear': case 'blade': {
          const gear = o.look === 'gear';
          c.add([w.addBox(0, 0.42, 0, W, 0.45, D).setTint(gear ? 0xaab2be : 0xd8dcec).setReflection(0.45), neon(w.addBox(0, 0.67, 0, W * 0.96, 0.05, 0.12), gear ? 0xffb81e : 0xff3a4a, 0.8), w.addCylinder(0, 0.45, 0, 0.46, 0.8, null, null, gear ? 8 : 12).setTint(gear ? 0xf2b01e : 0x8a1430)]);
          break;
        }
        case 'gate': {
          const beam = neon(w.addBox(0, 0.5, 0, W, 0.5, 0.18), 0xff2a6a, 1).setAlpha(0.85);
          c.add([beam, ...[-1, 1].map(s => w.addCylinder(s * o.hw, 0.45, 0, 0.2, 0.95, null, null, 8).setTint(0x3a4a68))]);
          c.beam = beam;
          break;
        }
        case 'ice':
          c.add([w.addBox(0, 0.45, 0, W, 0.9, D).setTint(0x4aa8e0).setReflection(0.4), w.addBox(0, 0.93, 0, W * 0.98, 0.12, D * 1.05).setTint(0xa8dcf4)]);
          break;
        default: { // blocos quebráveis
          const m = w.addBox(0, 0.42, 0, W * 0.97, 0.84, D, tile(scene, o.look === 'brick' ? 'stone' : 'sandstone')).setTextureRepeat(1, 0.5).setTint(o.look === 'brick' ? 0xd0b8e0 : 0xffe0b0);
          c.add([m, neon(w.addBox(0, 0.87, 0, W * 0.6, 0.05, D * 0.35), this.theme.trim, 0.6)]);
          c.block = m;
        }
      }
      this.obViews.set(o.id, c);
    }
  }

  buildPaddles() {
    const w = this.w;
    this.padViews = this.match.paddles.map((p, i) => {
      const skin = i === 0 ? paddleSkin(this.skins.paddle) : this.foeSkins ? paddleSkin(this.foeSkins.paddle) : { color: 0xe02a3a, trim: 0xffb0a0, chrome: 0.3 };
      const c = w.addContainer(0, 0.42, p.z);
      const bar = w.addBox(0, 0, 0, 2, 0.5, 0.42).setTint(skin.color).setReflection(skin.chrome);
      const strip = w.addBox(0, 0.27, 0, 1.9, 0.06, 0.16).setTint(skin.trim).setLighting(false).setGlow(0.9);
      const caps = [-1, 1].map(s => w.addCylinder(s, 0, 0, 0.31, 0.58, null, null, 14).setTint(mix(skin.color, 0xffffff, 0.35)).setReflection(Math.min(1, skin.chrome + 0.25)));
      const mag = [-1, 1].map(s => w.addBox(s * 0.7, 0.1, -p.side * 0.32, 0.3, 0.4, 0.3).setTint(0xe0304a).setVisible(false));
      const ice = w.addBox(0, 0.05, 0, 2.3, 0.85, 0.75).setTint(0xaaf0ff).setReflection(0.4).setAlpha(0.55).setVisible(false);
      const gun = w.addCylinder(0, 0.28, -p.side * 0.25, 0.13, 0.7, null, null, 8).setRotation(Math.PI / 2, 0, 0).setTint(0xffee38).setVisible(false);
      c.add([bar, strip, ...caps, ...mag, ice, gun]);
      const aura = this.disc(0, p.z, 1, 'dot', skin.trim, 0.35);
      const shield = w.addBox(0, 0.7, p.side * 9.15, halfWidthAt(this.phase.shape, 9) * 2, 1.4, 0.08, tile(this.scene, 'grid')).setTextureRepeat(8, 1).setTint(0x38b6ff).setLighting(false).setBlendMode('ADD').setAlpha(0.7).setGlow(0.5).setVisible(false);
      return { c, bar, strip, caps, mag, ice, gun, aura, shield, trim: skin.trim, bump: 0 };
    });
  }

  // ---------- câmera ----------
  /** Acha a posição de câmera que encaixa a quadra inteira na tela, em pé ou deitada. */
  layout() {
    const { width, height } = this.scene.scale;
    this.w.resize(...this.resolution());
    this.w.setPosition(width / 2, height / 2).setDisplaySize(width, height);
    const aspect = width / height;
    const k = Math.min(1, Math.max(0, (aspect - 0.5) / 1.1));
    const pitch = (56 - 22 * k) * DEG;            // celular em pé vê mais de cima
    const fov = 46 + 6 * k;
    const top = 0.74 - 0.04 * k, bottom = -0.66 - 0.16 * k; // faixas livres para o placar e os botões
    const th = Math.tan(fov * DEG / 2);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const hw = Math.max(...this.phase.shape.map(p => p[1]));
    const pts = this.phase.shape.flatMap(([z, x]) => [[x + 0.5, Math.max(-9, Math.min(9.3, z))]]).concat([[5.5, 9.3], [hw + 0.4, 0]]);
    const project = (x, y, z, d, tz) => {
      const dy = y - sp * d, dz = z - (tz + cp * d);
      const depth = -(dy * sp + dz * cp);
      return [x / (depth * th * aspect), (dy * cp - dz * sp) / (depth * th)];
    };
    let d = 60, tz = 0;
    for (let lo = 8, hi = 70, i = 0; i < 26; i++) {
      d = (lo + hi) / 2;
      // centraliza na vertical entre as faixas
      let a = -12, b = 14;
      for (let j = 0; j < 20; j++) { tz = (a + b) / 2; const c = (project(0, 3.2, -11, d, tz)[1] + project(0, 0, 9.6, d, tz)[1]) / 2; if (c > (top + bottom) / 2) b = tz; else a = tz; }
      const fits = pts.every(([x, z]) => project(x, 0.6, z, d, tz)[0] < 0.97) && project(0, 3.2, -11, d, tz)[1] < top && project(0, 0, 9.6, d, tz)[1] > bottom;
      if (fits) hi = d; else lo = d;
    }
    this.cam = { d, tz, pitch, fov, aspect };
    this.w.camera.setPerspective(fov, 0.5, 260);
    // a névoa começa depois da quadra, por mais longe que a câmera esteja
    const f = this.theme.fog;
    if (f) this.w.setFog(f[0], Math.max(f[1], d + 11), f[2] + d);
  }

  /** Quantas unidades da quadra cabem em um pixel na linha da raquete do jogador. */
  unitsPerPixel() {
    const a = this.project(-1, 0, PADDLE_Z), ax = a.x;
    return 2 / (this.project(1, 0, PADDLE_Z).x - ax);
  }

  project(x, y, z) {
    const p = this.w.camera.project(x, y, z);
    const s = this.scene.scale;
    return { x: p.x * s.width / this.w.width, y: p.y * s.height / this.w.height };
  }

  updateCamera(dt) {
    const { d, tz, pitch } = this.cam, cam = this.w.camera;
    const o = this.orbit;
    this.camX += (this.match.paddles[0].x * 0.13 - this.camX) * Math.min(1, dt * 4);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    const s = this.shake * this.shake * 0.7, j = () => (Math.random() - 0.5) * s;
    if (o > 0) {
      const a = Math.sin(this.t * 0.16) * 0.55, wide = Math.max(1, 1.25 / Math.max(this.cam.aspect, 0.62));
      const r = 17 * wide, y = 7.5 * wide;
      cam.setPosition(Math.sin(a) * r, y, Math.cos(a) * r + 1).lookAt(-this.viewShift * Math.cos(a), this.cam.aspect < 0.8 ? -1.5 : 0.5, -3 + this.viewShift * Math.sin(a));
      return;
    }
    cam.setPosition(this.camX + j(), Math.sin(pitch) * d + j(), tz + Math.cos(pitch) * d + j());
    cam.lookAt(this.camX * 0.55, 0, tz);
  }

  // ---------- sincronização ----------
  update(dt) {
    this.t += dt;
    const m = this.match, t = this.t;
    for (const f of this.anim) f(t);
    if (this.phase.id === 'vulcao') this.ground.setTextureScroll(t * 0.02, t * 0.05);
    this.updateCamera(dt);

    m.paddles.forEach((p, i) => {
      const v = this.padViews[i], x = p.x + (p.ex || 0);
      v.bump = Math.max(0, v.bump - dt * 5);
      v.c.setPosition(x + (p.stun > 0 ? Math.sin(t * 60) * 0.06 : 0), 0.42, p.z + p.side * v.bump * 0.3);
      v.c.rotationZ = -Math.max(-0.16, Math.min(0.16, p.vx * 0.008));
      v.bar.setScale(p.hw, 1, 1); v.strip.setScale(p.hw, 1, 1); v.ice.setScale(p.hw, 1, 1);
      v.caps[0].x = -p.hw; v.caps[1].x = p.hw;
      v.mag.forEach((q, k) => { q.setVisible(!!p.fx.magnet); q.x = (k ? 1 : -1) * p.hw * 0.65; });
      v.ice.setVisible(!!p.fx.ice); v.gun.setVisible(!!p.fx.laser);
      v.shield.setVisible(p.shield); if (p.shield) v.shield.setTextureScroll(t * 0.3, 0);
      const hot = p.armed ? 0.7 + Math.sin(t * 18) * 0.3 : 0;
      v.strip.setTint(hot ? mix(0xffe040, 0xff4010, 0.5 + Math.sin(t * 18) * 0.5) : p.stun > 0 ? 0xffee38 : v.trim);
      v.aura.setPosition(x, 0.04, p.z).setSize(p.hw * 3.4, 1, 2.6).setAlpha(hot ? 0.9 : 0.3);
    });

    // rival acompanha a raquete e reage ao placar
    const rp = m.paddles[1], R = this.rival;
    this.rivalMood *= 1 - dt * 0.9;
    R.x += (rp.x * 0.85 - R.x) * Math.min(1, dt * 7);
    R.parts.body.y = Math.abs(Math.sin(t * (this.rivalMood > 0.1 ? 9 : 3.2))) * (0.08 + Math.max(0, this.rivalMood) * 0.7);
    R.parts.body.rotationZ = -rp.vx * 0.018 + (this.rivalMood < -0.1 ? Math.sin(t * 22) * 0.12 : 0);
    R.parts.body.rotationX = this.rivalMood < -0.1 ? 0.3 : 0;
    (R.parts.arms || []).forEach((a, i) => { a.rotationZ = (i ? 1 : -1) * (Math.sin(t * 3.2 + i) * 0.12 + Math.max(0, this.rivalMood) * 1.1); });
    if (R.parts.spinner) { R.parts.spinner.rotationY = t * 1.5; R.parts.spinner.rotationX = t; }

    m.zones.forEach((z, i) => {
      if (z.type !== 'geyser') return;
      const v = this.zoneViews[i];
      if (z.active !== v.on) { v.on = z.active; z.active ? v.jet.start() : v.jet.stop(); }
      v.rim.setAlpha(z.active ? 1 : z.warning ? 0.5 + Math.sin(t * 30) * 0.5 : 0.3);
      v.crack.setAlpha(z.active ? 1 : z.warning ? 0.9 : 0.35);
    });
    for (const o of m.obstacles) {
      const v = this.obViews.get(o.id);
      v.setPosition(o.x, o.look === 'soul' ? Math.sin(t * 3 + o.id) * 0.12 : 0, o.z);
      v.rotationY = o.rot;
      v.setVisible(o.alive);
      if (v.beam) { v.beam.setAlpha(o.solid ? 0.75 + Math.sin(t * 25) * 0.15 : 0.08); v.beam.setGlow(o.solid ? 1 : 0); }
      if (v.block) v.block.setTint(o.hp > 1 && o.hpLeft < o.hp ? 0xff9a6a : o.look === 'brick' ? 0xd0b8e0 : 0xffe0b0);
      if (v.pop) { v.pop = Math.max(0, v.pop - dt * 4); v.setScale(1 + v.pop * 0.25); }
    }
    this.syncBalls(dt);
    this.syncPickups();
    this.syncShots();
  }

  syncBalls(dt) {
    const { w, match: m, t } = this;
    const seen = new Set();
    for (const b of m.balls) {
      seen.add(b.id);
      // ex/ez: desvio que amacia as correções vindas da rede (zero fora do modo online)
      const bx = b.x + (b.ex || 0), bz = b.z + (b.ez || 0);
      let v = this.balls.get(b.id);
      if (!v) {
        const s = ballSkin(this.skins.ball), tr = trailSkin(this.skins.trail);
        v = { roll: w.addContainer(bx, BALL_Y, bz), mesh: w.addSphere(0, 0, 0, BALL_R, s.texture, null, 16).setReflection(s.chrome).setLighting(false).setGlow(0.3) };
        if (s.glow) v.mesh.setGlow(s.glow);
        v.roll.add(v.mesh);
        v.halo = this.disc(bx, bz, 1, 'dot', 0xffffff, 0.4);
        v.trail = w.addParticles(bx, BALL_Y, bz, 'dot', { frequency: 14, lifespan: 340, speed: 0.1, size: { start: 0.55, end: 0.05 }, tint: { start: tr.a, end: tr.b }, alpha: { start: 0.55, end: 0 }, blendMode: 'ADD', maxParticles: 40 });
        v.fire = w.addParticles(bx, BALL_Y, bz, 'dot', { emitting: false, frequency: 10, quantity: 2, lifespan: { min: 200, max: 460 }, speed: { min: 0.3, max: 1.6 }, gravityY: 3, size: { start: 1.1, end: 0.1 }, tint: { start: 0xffd040, end: 0xff1a00 }, alpha: { start: 0.8, end: 0 }, blendMode: 'ADD', maxParticles: 90 });
        v.px = bx; v.pz = bz; v.born = t;
        this.balls.set(b.id, v);
      }
      const serving = m.state === 'serve';
      const y = BALL_Y + (serving ? 0.35 + Math.sin(t * 6) * 0.12 : 0);
      v.roll.setPosition(bx, y, bz);
      const jump = Math.hypot(bx - v.px, bz - v.pz) > 2;
      if (!jump && dt > 0) { // rola no sentido do movimento
        const vx = (bx - v.px) / dt, vz = (bz - v.pz) / dt;
        if (Math.hypot(vx, vz) > 0.5) { v.roll.rotationY = Math.atan2(vx, vz); v.mesh.rotationX += Math.hypot(vx, vz) * dt / BALL_R * 0.55; }
      }
      if (serving) v.mesh.rotationY = t * 3;
      v.px = bx; v.pz = bz;
      const hot = b.fire || b.super;
      if (hot !== v.hot) { v.hot = hot; hot ? v.fire.start() : v.fire.stop(); hot ? v.trail.stop() : v.trail.start(); }
      // fantasma do rival: a bola some para o jogador, mas ainda dá para adivinhar
      const hidden = b.ghost && b.owner === -1, mine = b.ghost && b.owner === 1;
      v.mesh.setAlpha(hidden ? 0.14 + Math.max(0, Math.sin(t * 9)) * 0.3 : mine ? 0.55 : 1);
      v.trail.setVisible(!hidden);
      v.trail.setPosition(bx, y, bz); v.fire.setPosition(bx, y, bz);
      v.halo.setPosition(bx, 0.045, bz).setTint(hot ? 0xff8020 : b.owner === 1 ? 0x40b0ff : b.owner === -1 ? 0xff5060 : 0xffffff).setAlpha(hidden ? 0.08 : 0.5);
    }
    for (const [id, v] of this.balls) if (!seen.has(id)) { v.roll.destroy(); v.halo.destroy(); v.trail.destroy(); v.fire.destroy(); this.balls.delete(id); }
  }

  syncPickups() {
    const { w, match: m, t } = this;
    const seen = new Set();
    for (const p of m.pickups) {
      seen.add(p.id);
      let v = this.pickups.get(p.id);
      if (!v) {
        const color = POWERUPS[p.key].color;
        v = { box: w.addBox(p.x, 0.75, p.z, 0.95, 0.95, 0.95, 'crate-' + p.key).setGlow(0.25), ring: this.disc(p.x, p.z, 0.95, 'ring', color, 0.9), born: t };
        this.pickups.set(p.id, v);
      }
      const s = Math.min(1, (t - v.born) * 4) * (p.life < 3 && Math.sin(t * 16) > 0.5 ? 0.8 : 1);
      v.box.setScale(s); v.box.y = 0.75 + Math.sin(t * 3 + p.id) * 0.12; v.box.rotationY = Math.sin(t * 1.4 + p.id) * 0.7; v.box.rotationX = 0.35;
      v.ring.setScale(s, 1, s);
    }
    for (const [id, v] of this.pickups) if (!seen.has(id)) { v.box.destroy(); v.ring.destroy(); this.pickups.delete(id); }
  }

  syncShots() {
    const seen = new Set();
    for (const s of this.match.shots) {
      seen.add(s.id);
      let v = this.shots.get(s.id);
      if (!v) { v = this.w.addBox(s.x, 0.5, s.z, 0.12, 0.12, 1).setTint(s.side === 1 ? 0xffee38 : 0xff4a4a).setLighting(false).setGlow(1); this.shots.set(s.id, v); }
      v.setPosition(s.x, 0.5, s.z);
    }
    for (const [id, v] of this.shots) if (!seen.has(id)) { v.destroy(); this.shots.delete(id); }
  }

  // ---------- reações visuais ----------
  onEvent(type, d) {
    const b = d.ball;
    switch (type) {
      case 'hit': this.padViews[d.side === 1 ? 0 : 1].bump = 1; this.burst.explode(d.perfect ? 22 : 8, b.x, BALL_Y, b.z); break;
      case 'wall': case 'wrap': this.burst.explode(5, b.x, BALL_Y, b.z); break;
      case 'obstacle': { this.obViews.get(d.obstacle.id).pop = 1; this.burst.explode(8, b.x, BALL_Y, b.z); break; }
      case 'break': this.debris.explode(18, d.obstacle.x, 0.5, d.obstacle.z); this.shake = Math.max(this.shake, 0.45); break;
      case 'super': this.shake = 0.8; this.burst.explode(40, b.x, BALL_Y, b.z); break;
      case 'shieldHit': this.shake = 0.5; this.burst.explode(30, b.x, 0.6, b.z); break;
      case 'portal': this.burst.explode(14, d.from.x, 0.4, d.from.z); this.burst.explode(14, d.to.x, 0.4, d.to.z); break;
      case 'geyserHit': this.burst.explode(16, b.x, 0.5, b.z); break;
      case 'stun': { const p = this.match.paddles[d.side === 1 ? 0 : 1]; this.burst.explode(20, p.x, 0.6, p.z); break; }
      case 'pickup': this.burst.explode(26, d.pickup.x, 0.8, d.pickup.z); break;
      case 'goal':
        this.shake = d.super ? 1.2 : 0.85;
        this.rivalMood = d.side === 1 ? -1 : 1;
        if (d.side === 1) for (const c of this.confetti) c.explode(d.worth * 12, b.x, 0.5, -9);
        else this.debris.explode(24, b.x, 0.4, 9);
        break;
      case 'over': if (d.winner === 0) for (const c of this.confetti) { c.explode(30, -3, 1, -4); c.explode(30, 3, 1, -4); } this.rivalMood = d.winner ? 2 : -2; break;
    }
  }

  setQuality(q) {
    this.quality = q;
    if (q === 'high') this.w.setShadows(44, 1024, 0.6); else this.w.clearShadows();
    this.layout();
  }

  destroy() { this.w.destroy(); }
}
