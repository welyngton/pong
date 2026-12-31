// Durante a partida: controles, placar, avisos, apresentação, pausa e resultado.
import { UIScene, text, panel, button, iconButton, star, bar, coinTexture } from './ui.js';
import { PHASES } from '../data/phases.js';
import { POWERUPS } from '../data/powerups.js';
import { xpToNext } from '../data/rewards.js';
import { progress } from '../core/progress.js';
import { audio } from '../core/audio.js';

export class HudScene extends UIScene {
  constructor(key = 'Hud') { super(key); }

  draw(data) {
    this.index = data.index;
    this.phase = PHASES[this.index];
    this.state = 'intro';
    this.report = null;
    this.foeName = this.phase.rival.name;
    this.openMatch(data);
    this.match = this.world.match;
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D');
    this.dragId = null;
    this.bindInput();
    const onSim = (t, d) => this.onSim(t, d);
    const onBlur = () => { if (this.state === 'play') this.interrupted(); };
    this.world.events.on('sim', onSim);
    this.game.events.on('blur', onBlur);
    this.game.events.on('hidden', onBlur);
    this.events.once('shutdown', () => { this.world.events.off('sim', onSim); this.game.events.off('blur', onBlur); this.game.events.off('hidden', onBlur); });
    this.hud = this.add.container(0, 0);
    this.over = this.add.container(0, 0).setDepth(50);
    this.buildHud();
    this.intro();
  }

  openMatch() { this.world.play(this.index); }

  // Ao girar o celular a partida continua: só a interface é refeita.
  resized() {
    this.W = this.scale.width; this.H = this.scale.height; this.wide = this.W > this.H * 1.15;
    this.buildHud();
    if (this.state === 'play') this.interrupted();
    else if (this.state === 'intro') this.intro();
    else if (this.state === 'pause') this.pause();
    else if (this.report) this.results(true);
  }

  /** Girou a tela ou trocou de janela no meio da partida. */
  interrupted() { this.pause(); }

  /** Junta em um container tudo que fn criar. */
  into(box, fn) {
    const before = new Set(this.children.list);
    fn();
    box.add(this.children.list.filter(o => !before.has(o)));
  }

  // ---------- controles ----------
  bindInput() {
    this.input.on('pointerdown', (p, over) => {
      if (over.length || this.state !== 'play') return;
      this.dragId = p.id; this.lastX = p.x;
      if (!p.wasTouch) { this.mouseTo(p); this.act(); }
      else if (this.time.now - (this.lastTap || 0) < 280) this.act();
      this.lastTap = this.time.now;
    });
    this.input.on('pointermove', (p) => {
      if (this.state !== 'play') return;
      if (!p.wasTouch) { this.mouseTo(p); return; }
      if (p.id !== this.dragId) return;
      const pad = this.match.paddles[0], k = this.world.stage.unitsPerPixel();
      this.aim((pad.target ?? 0) + (p.x - this.lastX) * k * 1.25);
      this.lastX = p.x;
    });
    this.input.on('pointerup', (p) => { if (p.id === this.dragId) this.dragId = null; });
    this.input.keyboard.on('keydown-SPACE', () => {
      if (this.state === 'play') this.act();
      else if (this.state === 'intro') this.begin();
      else if (this.state === 'pause') this.resume();
    });
    this.input.keyboard.on('keydown-ENTER', () => { if (this.state === 'intro') this.begin(); });
    for (const k of ['ESC', 'P']) this.input.keyboard.on('keydown-' + k, () => { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.resume(); });
  }
  mouseTo(p) {
    const s = this.world.stage, mid = s.project(0, 0, 8.2).x;
    this.aim((p.x - mid) * s.unitsPerPixel());
  }
  aim(x) { this.match.setPlayerTarget(Math.max(-5, Math.min(5, x))); }
  act() {
    const r = this.match.action();
    if (r) audio.fx(r === 'super' ? 'ready' : 'hit', 5);
  }

  update(time, delta) {
    if (this.state !== 'play') return;
    const dt = Math.min(delta, 50) / 1000, dir = (this.keys.RIGHT.isDown || this.keys.D.isDown) - (this.keys.LEFT.isDown || this.keys.A.isDown);
    if (dir) this.aim(this.match.paddles[0].x + dir * Math.max(0.6, 17 * dt * 3));
    else if (this.lastDir) this.aim(this.match.paddles[0].x);
    this.lastDir = dir;
    this.refresh(time);
  }

  // ---------- placar ----------
  buildHud() {
    this.hud.removeAll(true);
    const { W, H, wide } = this, h = {};
    this.h = h;
    this.fxIcons = {};
    this.into(this.hud, () => {
      const cx = W / 2 - (wide ? 0 : 50), pw = wide ? 620 : 700;
      panel(this, cx, 70, pw, 112);
      text(this, cx - pw / 2 + 30, 52, 'VOCÊ', 30, '#7fd0ff', { ox: 0 });
      text(this, cx + pw / 2 - 30, 52, this.foeName, 30, '#ff9a90', { ox: 1, max: pw / 2 - 130 });
      h.me = text(this, cx - 58, 70, '0', 78, '#ffffff');
      h.foe = text(this, cx + 58, 70, '0', 78, '#ffffff');
      text(this, cx, 66, ':', 50);
      h.pips = this.add.graphics();
      h.pipAt = [cx - pw / 2 + 34, cx + pw / 2 - 34];
      iconButton(this, W - 68, 70, 96, 'pause', () => { if (this.state === 'play') this.pause(); }, 'gray');
      h.points = text(this, wide ? 36 : W / 2, wide ? 52 : 162, '0', 38, '#ffe070', { ox: wide ? 0 : 0.5 });
      h.combo = text(this, wide ? 36 : W / 2, wide ? 104 : 212, '', 34, '#ffffff', { ox: wide ? 0 : 0.5 });

      // botão do SUPER, com medidor em volta
      const sx = W - (wide ? 130 : 120), sy = H - (wide ? 130 : 130), r = 84;
      h.sx = sx; h.sy = sy; h.r = r;
      h.disc = this.add.circle(sx, sy, r, 0x0a1a48, 0.8).setStrokeStyle(5, 0xffffff, 0.5).setInteractive({ useHandCursor: true });
      h.disc.on('pointerdown', () => { if (this.state === 'play') this.act(); });
      h.meter = this.add.graphics();
      h.superText = text(this, sx, sy, 'SUPER', 34);
    });
    this.shown = {};
    this.refresh(0);
  }

  refresh(time) {
    const m = this.match, h = this.h, s = this.shown, me = m.paddles[0];
    const score = m.score.join();
    if (score !== s.score) {
      s.score = score;
      h.me.setText(m.score[0]); h.foe.setText(m.score[1]);
      h.pips.clear();
      for (let i = 0; i < this.phase.points; i++) {
        h.pips.fillStyle(i < m.score[0] ? 0x40b0ff : 0x050c24, 1).fillCircle(h.pipAt[0] + 6 + i * 24, 96, 8);
        h.pips.fillStyle(i < m.score[1] ? 0xff4a5a : 0x050c24, 1).fillCircle(h.pipAt[1] - 6 - i * 24, 96, 8);
      }
    }
    if (m.points !== s.points) { s.points = m.points; h.points.setText(m.points.toLocaleString('pt-BR')); }
    if (m.combo !== s.combo) {
      s.combo = m.combo;
      h.combo.setText(m.combo > 1 ? `COMBO ${m.combo}${m.multiplier() > 1 ? '  x' + m.multiplier() : ''}` : '');
      h.combo.setColor(['#ffffff', '#ffffff', '#9bf53c', '#ffd21e', '#ff9a2e', '#ff5ac8'][m.multiplier()]);
      if (m.combo > 1) this.tweens.add({ targets: h.combo, scale: { from: 1.25, to: 1 }, duration: 160 });
    }
    const held = m.balls.some(b => b.held === me), full = me.meter >= 1;
    h.meter.clear();
    if (me.meter > 0) h.meter.lineStyle(14, me.armed ? 0xff5a1e : full ? 0xffd21e : 0x40b0ff, 1).beginPath().arc(h.sx, h.sy, h.r - 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(0.999, me.meter)).strokePath();
    const label = held ? 'SOLTAR' : me.armed ? 'ARMADO!' : 'SUPER';
    if (label !== s.label) { s.label = label; h.superText.setText(label).setFontSize(label.length > 5 ? 28 : 34); }
    const live = held || full || me.armed;
    h.superText.setAlpha(live ? 1 : 0.45).setScale(live ? 1 + Math.sin(time / 90) * 0.07 : 1);
    h.disc.setFillStyle(live ? (me.armed ? 0xa02810 : 0xb87800) : 0x0a1a48, 0.85);
    this.effects();
  }

  /** Bônus ativos: os seus à esquerda, os do rival à direita. */
  effects() {
    const now = [];
    this.match.paddles.forEach((p, i) => {
      for (const k in p.fx) now.push([i, k, p.fx[k] / POWERUPS[k].time]);
      if (p.shield) now.push([i, 'shield', 1]);
    });
    const count = [0, 0], keep = new Set();
    for (const [i, k, left] of now) {
      const id = i + k; keep.add(id);
      let v = this.fxIcons[id];
      if (!v) {
        v = this.fxIcons[id] = { img: this.add.image(0, 0, 'icon-' + k), ring: this.add.graphics() };
        this.hud.add([v.img, v.ring]);
      }
      const y = (this.wide ? 210 : 300) + count[i]++ * 84, x = i ? this.W - 54 : 54;
      v.img.setPosition(x, y).setDisplaySize(62, 62).setAlpha(left < 0.25 && Math.floor(this.time.now / 130) % 2 ? 0.4 : 1);
      v.ring.clear().lineStyle(6, i ? 0xff5060 : 0x50c0ff, 1).beginPath().arc(x, y, 37, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(0.999, left)).strokePath();
    }
    for (const id in this.fxIcons) if (!keep.has(id)) { this.fxIcons[id].img.destroy(); this.fxIcons[id].ring.destroy(); delete this.fxIcons[id]; }
  }

  // ---------- avisos ----------
  pop(str, x, z, color = '#ffffff', size = 34) {
    const p = this.world.stage.project(x, 1, z);
    const t = text(this, Math.max(90, Math.min(this.W - 90, p.x)), p.y, str, size, color);
    this.tweens.add({ targets: t, y: p.y - 80, alpha: { from: 1, to: 0 }, duration: 850, ease: 'Quad.out', onComplete: () => t.destroy() });
  }
  banner(str, color, size = 84, hold = 650, sub) {
    this.lastBanner?.destroy();
    const y = this.H * (this.wide ? 0.36 : 0.34), c = this.lastBanner = this.add.container(this.W / 2, y);
    c.add(text(this, 0, 0, str, size, color, { max: this.W - 60, thick: 14, font: 'Audiowide' }));
    if (sub) c.add(text(this, 0, size * 0.85, sub, 32, '#ffffff', { max: this.W - 60 }));
    c.setScale(0.2);
    this.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, scale: 1.3, delay: 260 + hold, duration: 260, onComplete: () => c.destroy() });
  }

  onSim(type, d) {
    const b = d.ball;
    switch (type) {
      case 'hit':
        if (d.side === 1) {
          audio.fx(d.perfect ? 'perfect' : 'hit', d.combo);
          navigator.vibrate?.(d.perfect ? 18 : 8);
          if (d.perfect) this.pop('PERFEITO!', b.x, b.z, '#9bf53c', 38);
          if (d.combo && d.combo % 10 === 0) this.banner(`COMBO ${d.combo}!`, '#ffd21e', 64, 350);
        } else audio.fx('rival');
        break;
      case 'wall': case 'wrap': audio.fx('wall'); break;
      case 'obstacle': audio.fx({ gear: 'metal', blade: 'metal', gate: 'zap', ice: 'metal' }[d.obstacle.look] || 'bump'); break;
      case 'break': audio.fx('break'); break;
      case 'super': audio.fx('super'); navigator.vibrate?.(40); this.banner(d.side === 1 ? 'SUPER!' : 'SUPER DO RIVAL!', d.side === 1 ? '#ffd21e' : '#ff6a5a', d.side === 1 ? 96 : 60, 250); break;
      case 'superReady': if (d.side === -1) this.pop('!', this.match.paddles[1].x, -8, '#ff6a5a', 70); break;
      case 'pickup': {
        const p = POWERUPS[d.pickup.key], good = d.side === 1;
        audio.fx(good ? (d.pickup.key === 'coins' ? 'coin' : 'pickup') : 'bad');
        this.pop(good ? p.name : `RIVAL: ${p.name}`, d.pickup.x, d.pickup.z, good ? '#ffe070' : '#ff8a80', 36);
        break;
      }
      case 'spell': this.banner('FEITIÇO DO REI!', '#d88aff', 56, 500, POWERUPS[d.key].name); audio.fx('bad'); break;
      case 'portal': audio.fx('portal'); break;
      case 'geyser': audio.fx('geyser'); break;
      case 'geyserHit': audio.fx('bump'); break;
      case 'shot': audio.fx('shot'); break;
      case 'stun': audio.fx('zap'); if (d.side === -1) this.pop('ATORDOADO!', this.match.paddles[1].x, -8, '#ffee38', 34); break;
      case 'shieldHit': audio.fx('shield'); this.banner(d.side === 1 ? 'SALVO!' : 'O ESCUDO SEGUROU!', '#7fd0ff', 60, 300); break;
      case 'launch': audio.fx('go'); break;
      case 'goal':
        if (d.side === 1) { audio.fx('goal'); this.banner(d.worth > 1 ? 'GOL DUPLO!' : 'GOOOL!', '#ffd21e', 110, 600, d.super ? 'De SUPER!' : undefined); }
        else { audio.fx('lose'); navigator.vibrate?.(90); this.banner(d.worth > 1 ? 'GOL DUPLO DO RIVAL' : 'GOL DO RIVAL', '#ff6a5a', 64, 500); }
        break;
      case 'over': this.finish(); break;
    }
  }

  // ---------- apresentação ----------
  intro() {
    const { W, H } = this, p = this.phase, w = Math.min(860, W - 40);
    const news = p.news.slice(0, 3), help = !progress.data.seenHelp;
    const hgt = 372 + news.length * 74 + (news.length ? 72 : 0) + (help ? 78 : 0);
    this.over.removeAll(true);
    this.into(this.over, () => {
      this.add.rectangle(0, 0, W, H, 0x02051a, 0.45).setOrigin(0).setInteractive();
      const y0 = Math.max(10, H / 2 - hgt / 2), L = W / 2 - w / 2 + 40;
      panel(this, W / 2, y0 + hgt / 2, w, hgt);
      text(this, W / 2, y0 + 52, `FASE ${this.index + 1}: ${p.name}`, 42, '#ffffff', { max: w - 60 });
      text(this, W / 2, y0 + 102, `contra ${p.rival.name}`, 30, '#ff9a90', { max: w - 60 });
      let y = y0 + 156;
      [`Vença a partida (${p.points} pontos)`, 'Sofra no máximo 2 gols', p.mission.text].forEach((t, k) => { star(this, L + 18, y, progress.stars(this.index)[k], 38); text(this, L + 50, y, t, 26, '#ffffff', { ox: 0, thick: 4, max: w - 120 }); y += 42; });
      if (news.length) {
        y += 12; text(this, L, y, news.length > 1 ? 'NOVOS BÔNUS' : 'NOVO BÔNUS', 26, '#9bf53c', { ox: 0 }); y += 52;
        for (const k of news) { this.add.image(L + 28, y, 'icon-' + k).setDisplaySize(60, 60); text(this, L + 72, y - 15, POWERUPS[k].name, 25, '#ffe070', { ox: 0, thick: 4 }); text(this, L + 72, y + 16, POWERUPS[k].desc, 23, '#d6e8ff', { ox: 0, thick: 4, max: w - 160 }); y += 74; }
      }
      if (help) {
        const touch = this.sys.game.device.input.touch;
        text(this, W / 2, y0 + hgt - 152, touch ? 'Arraste o dedo para mover a raquete. Com o medidor cheio, toque em SUPER.' : 'Mova com o mouse ou as setas. Com o medidor cheio, clique ou aperte espaço para o SUPER.', 24, '#9fe4ff', { wrap: w - 80, thick: 4 });
      }
      button(this, W / 2, y0 + hgt - 66, 420, 92, 'COMEÇAR', () => this.begin(), { style: 'green', size: 46, stroke: '#0d4a08' });
    });
  }

  begin() {
    if (this.state !== 'intro') return;
    this.over.removeAll(true);
    this.state = 'play';
    this.world.running = true;
    if (!progress.data.seenHelp) { progress.data.seenHelp = true; progress.save(); }
    ['3', '2', '1'].forEach((n, i) => this.time.delayedCall(i * 750, () => { if (this.state === 'play') { audio.fx('count'); this.banner(n, '#ffffff', 130, 120); } }));
  }

  // ---------- pausa ----------
  pause() {
    this.state = 'pause';
    this.world.running = false;
    this.dragId = null;
    this.over.removeAll(true);
    const { W, H } = this;
    this.into(this.over, () => {
      this.add.rectangle(0, 0, W, H, 0x02051a, 0.6).setOrigin(0).setInteractive();
      panel(this, W / 2, H / 2, 560, 520);
      text(this, W / 2, H / 2 - 200, 'PAUSA', 60, '#ffffff', { font: 'Audiowide' });
      button(this, W / 2, H / 2 - 92, 440, 100, 'CONTINUAR', () => this.resume(), { style: 'green', size: 42, stroke: '#0d4a08' });
      button(this, W / 2, H / 2 + 24, 440, 92, 'RECOMEÇAR', () => this.scene.restart({ index: this.index }), { style: 'orange', size: 36, stroke: '#6a2400' });
      button(this, W / 2, H / 2 + 134, 440, 92, 'SAIR', () => this.go('Phases', { index: this.index }), { style: 'red', size: 36, stroke: '#5a0810' });
      const s = progress.data.settings;
      text(this, W / 2, H / 2 + 218, s.music ? 'Música: ligada' : 'Música: desligada', 28, '#9fe4ff').setInteractive({ useHandCursor: true }).on('pointerup', () => { s.music = !s.music; audio.setMusic(s.music); progress.save(); this.pause(); });
    });
  }
  resume() {
    this.over.removeAll(true);
    this.state = 'play';
    this.world.running = true;
  }

  // ---------- resultado ----------
  finish() {
    this.state = 'over';
    this.refresh(this.time.now);
    const before = { level: progress.data.level, xp: progress.data.xp };
    this.report = progress.finish(this.index, this.match, this.world.worstGap);
    this.report.before = before;
    this.time.delayedCall(1500, () => { audio.fx(this.report.won ? 'win' : 'over'); this.results(); });
  }

  /** Linhas de novidades da partida: nível, fase, conquistas, missões e sequência. */
  extras(r) {
    return [
      ...r.levels.map(l => [`Nível ${l}!  +30 moedas`, '#9bf53c']),
      ...(r.unlocked != null ? [[`Fase liberada: ${PHASES[r.unlocked].name}`, '#7fd0ff']] : []),
      ...r.achievements.map(a => [`Conquista: ${a.name}  +${a.coins} moedas`, '#ffd21e']),
      ...r.missions.map(q => [`Missão do dia: ${q.text}  +${q.coins}`, '#ff9ad8']),
      ...(r.streakCoins ? [[`Sequência de ${r.streak} ${r.streak > 1 ? 'dias' : 'dia'}  +${r.streakCoins} moedas`, '#ffb060']] : [])
    ].slice(0, 5);
  }

  results(instant) {
    const { W, H } = this, r = this.report, m = this.match, w = Math.min(860, W - 40);
    const extra = this.extras(r);
    const hgt = 600 + extra.length * 38;
    this.over.removeAll(true);
    this.into(this.over, () => {
      this.add.rectangle(0, 0, W, H, 0x02051a, 0.5).setOrigin(0).setInteractive();
      const y0 = Math.max(6, H / 2 - hgt / 2), L = W / 2 - w / 2 + 44;
      panel(this, W / 2, y0 + hgt / 2, w, hgt, { tint: r.won ? 0x123a86 : 0x5a1830 });
      const champion = r.won && this.index === 9;
      text(this, W / 2, y0 + 58, r.won ? (champion ? 'VOCÊ É O NOVO REI!' : 'VITÓRIA!') : 'NÃO FOI DESSA VEZ', 62, r.won ? '#ffd21e' : '#ffb0a8', { font: 'Audiowide', max: w - 60 });
      r.stars.forEach((on, k) => {
        star(this, W / 2 + (k - 1) * 138, y0 + 168 - (k === 1 ? 12 : 0), false, 122);
        if (!on) return;
        const s = star(this, W / 2 + (k - 1) * 138, y0 + 168 - (k === 1 ? 12 : 0), true, 122), full = s.scale;
        if (instant) return;
        s.setScale(0);
        this.tweens.add({ targets: s, scale: full, angle: { from: -90, to: 0 }, delay: 350 + k * 320, duration: 340, ease: 'Back.out', onStart: () => audio.fx('star', k) });
      });
      let y = y0 + 268;
      const row = (a, b, c = '#ffffff') => { text(this, L, y, a, 28, '#d6e8ff', { ox: 0, thick: 4 }); text(this, W / 2 + w / 2 - 44, y, b, 30, c, { ox: 1, thick: 5 }); y += 42; };
      row(`Placar ${m.score[0]} x ${m.score[1]}`, `${m.points.toLocaleString('pt-BR')} pontos${r.record ? '  RECORDE!' : ''}`, '#ffe070');
      row(`Maior combo ${m.stats.maxCombo}`, `${m.stats.perfects} perfeitas`);
      row(`+${r.xp} XP`, `+${r.coins} moedas`, '#ffe070');
      const d = progress.data;
      text(this, L, y + 8, `NÍVEL ${d.level}`, 24, '#ffffff', { ox: 0, thick: 4 });
      bar(this, L + 140, y - 6, w - 228, 28, d.xp / xpToNext(d.level)); y += 54;
      for (const [t, c] of extra) { text(this, W / 2, y, t, 26, c, { max: w - 60, thick: 5 }); y += 38; }

      const by = y0 + hgt - 72, last = this.index === 9;
      const next = r.won && !last;
      button(this, W / 2 - 210, by, next ? 230 : 390, 92, next ? 'REPETIR' : r.won ? 'JOGAR DE NOVO' : 'TENTAR DE NOVO', () => this.scene.restart({ index: this.index }), { style: next ? 'orange' : 'green', size: 32, stroke: next ? '#6a2400' : '#0d4a08' }).x = next ? W / 2 - w / 2 + 155 : W / 2 - 190;
      if (next) {
        button(this, W / 2, by, 200, 92, 'FASES', () => this.go('Phases', { index: this.index }), { style: 'blue', size: 32 });
        button(this, W / 2 + w / 2 - 165, by, 270, 92, 'PRÓXIMA', () => this.scene.restart({ index: this.index + 1 }), { style: 'green', size: 38, stroke: '#0d4a08' });
      } else button(this, W / 2 + 210, by, 340, 92, 'FASES', () => this.go('Phases', { index: this.index }), { style: 'blue', size: 36 });
    });
  }
}
