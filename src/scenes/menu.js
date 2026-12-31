import { UIScene, text, panel, button, iconButton, star, bar, logo } from './ui.js';
import { PHASES } from '../data/phases.js';
import { titleFor, xpToNext } from '../data/rewards.js';
import { progress } from '../core/progress.js';
import { audio } from '../core/audio.js';
import { online, takeInvite } from '../net/online.js';

export class MenuScene extends UIScene {
  constructor() { super('Menu'); }

  draw() {
    const { W, H, wide } = this, d = progress.data;
    const invite = online.enabled && takeInvite();
    if (invite) { this.go('Online'); online.join(invite); return; }
    this.world.show(progress.current);
    this.world.stage.viewShift = 0;

    // nível e carteira
    panel(this, 175, 62, 320, 92);
    text(this, 34, 42, `NÍVEL ${d.level}`, 27, '#ffffff', { ox: 0 });
    text(this, 316, 42, titleFor(d.level), 20, '#9fd8ff', { ox: 1, max: 150 });
    bar(this, 32, 66, 286, 20, d.xp / xpToNext(d.level));
    panel(this, W - 115, 62, 200, 76);
    this.wallet(W - 115, 60, d.coins);

    const cx = wide ? W * 0.3 : W / 2;
    const lg = this.add.image(cx, wide ? H * 0.34 : H * 0.235, logo(this)).setScale(Math.min(1, (wide ? W * 0.52 : W * 0.94) / 820));
    this.tweens.add({ targets: lg, y: lg.y - 12, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const bx = wide ? W * 0.74 : W / 2, more = online.enabled ? 110 : 0;
    const by = wide ? H * 0.31 - more / 2 : Math.min(H * 0.59, H - 462 - more);
    const cur = PHASES[progress.current];
    const play = button(this, bx, by, 520, 138, 'JOGAR', () => this.go('Phases', { index: progress.current }), { style: 'green', size: 68, radius: 46, stroke: '#0d4a08' });
    this.tweens.add({ targets: play, scale: 1.035, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    text(this, bx, by + 96, progress.beaten === 10 ? 'Você venceu o Rei Pong!' : `Fase ${progress.current + 1}: ${cur.name}`, 28, '#ffe070', { max: 520 });
    if (more) button(this, bx, by + 182, 520, 100, 'ONLINE', () => this.go('Online'), { style: 'red', size: 44, stroke: '#5a0810' });
    button(this, bx - 133, by + 182 + more, 254, 96, 'LOJA', () => this.go('Shop', {}), { style: 'orange', size: 36, stroke: '#6a2400' });
    button(this, bx + 133, by + 182 + more, 254, 96, 'CONQUISTAS', () => this.go('Awards', { tab: 'ach' }), { style: 'pink', size: 36, stroke: '#5a0838' });
    const left = progress.missions.filter(m => !m.done).length;
    button(this, bx, by + 296 + more, 520, 96, left ? `MISSÕES DO DIA  ${3 - left}/3` : 'MISSÕES DO DIA: TUDO FEITO!', () => this.go('Awards', { tab: 'daily' }), { style: 'blue', size: 34 });

    // opções
    const oy = H - 72, s = d.settings, gap = 112;
    const items = [];
    items.push(['sfx' + (s.sfx ? '' : '-off'), () => { s.sfx = !s.sfx; audio.setSfx(s.sfx); progress.save(); this.scene.restart(); }]);
    items.push(['music' + (s.music ? '' : '-off'), () => { s.music = !s.music; audio.setMusic(s.music); progress.save(); this.scene.restart(); }]);
    if (this.scale.fullscreen.available) items.push(['full', () => this.scale.toggleFullscreen()]);
    const ox = wide ? cx - 170 - (items.length - 1) * gap / 2 : W / 2 - 160 - (items.length - 1) * gap / 2;
    items.forEach(([n, fn], i) => iconButton(this, ox + i * gap, oy, 92, n, fn, 'gray'));
    const names = { auto: 'GRÁFICO: AUTO', high: 'GRÁFICO: ALTO', low: 'GRÁFICO: LEVE' };
    button(this, ox + items.length * gap + 110, oy, 310, 84, names[s.quality], () => {
      s.quality = { auto: 'high', high: 'low', low: 'auto' }[s.quality];
      progress.save();
      this.world.setQuality(s.quality === 'low' ? 'low' : 'high');
      this.scene.restart();
    }, { style: 'gray', size: 26 });
    this.input.keyboard.once('keydown-ENTER', () => this.go('Phases', { index: progress.current }));
  }
}

export class PhasesScene extends UIScene {
  constructor() { super('Phases'); }

  draw(data) {
    const { W, H, wide } = this;
    const i = this.i = data.index ?? progress.current;
    this.passed = { index: i };
    const p = PHASES[i], open = progress.isUnlocked(i);
    this.time.delayedCall(60, () => { this.world.show(i); this.world.stage.viewShift = wide ? 4.5 : 0; });

    iconButton(this, 70, 66, 96, 'back', () => this.go('Menu'), 'gray');
    panel(this, W - 105, 62, 180, 76);
    star(this, W - 150, 60, true, 52); text(this, W - 88, 62, `${progress.starCount}/30`, 30, '#ffe070');

    text(this, W / 2, wide ? 62 : 178, p.boss ? 'FASE 10: CHEFÃO' : `FASE ${i + 1}`, 36, '#9fe4ff');
    text(this, W / 2, wide ? 126 : 246, p.name, 66, '#ffffff', { max: W - 60, font: 'Audiowide', thick: 12, stroke: '#0b2f8c' });

    const pw = wide ? Math.min(640, W * 0.42) : Math.min(W - 40, 860), ph = wide ? 470 : 400;
    const py = wide ? H / 2 + 30 : H - 330, px = wide ? pw / 2 + 40 : W / 2;
    panel(this, px, py, pw, ph);
    const L = px - pw / 2 + 36, top = py - ph / 2;
    text(this, L, top + 44, `Rival: ${p.rival.name}`, 32, '#ffe070', { ox: 0, max: pw - 72 });
    text(this, L, top + 84, p.hint, 25, '#d6e8ff', { ox: 0, oy: 0, align: 'left', wrap: pw - 72, thick: 4 });
    const got = progress.stars(i), my = wide ? 206 : 182;
    [`Vença a partida (${p.points} pontos)`, 'Sofra no máximo 2 gols', p.mission.text].forEach((m, k) => {
      star(this, L + 20, top + my + k * 44, got[k], 40);
      text(this, L + 52, top + my + k * 44, m, 25, got[k] ? '#ffe070' : '#ffffff', { ox: 0, thick: 4, max: pw - 120 });
    });
    if (progress.data.best[p.id]) text(this, px + pw / 2 - 36, top + my + 132, `Recorde: ${progress.data.best[p.id]}`, 22, '#9fe4ff', { ox: 1, thick: 4 });

    if (open) button(this, px, py + ph / 2 - 58, 440, 96, 'JOGAR', () => this.start(), { style: 'green', size: 48, stroke: '#0d4a08' });
    else text(this, px, py + ph / 2 - 58, `Vença a fase ${i} para liberar`, 32, '#ff9a8a', { max: pw - 60 });

    const ay = wide ? H / 2 : py - ph / 2 - 150;
    if (i > 0) iconButton(this, wide ? pw + 130 : 84, ay, 120, 'back', () => this.move(-1));
    if (i < 9) iconButton(this, W - 84, ay, 120, 'next', () => this.move(1));

    // trilha das 10 fases
    const gap = Math.min(82, (W - 60) / 10), dy = H - 60;
    for (let k = 0; k < 10; k++) {
      const x = W / 2 + (k - 4.5) * gap, ok = progress.isUnlocked(k), won = progress.stars(k)[0];
      const g = this.add.circle(x, dy, k === i ? 36 : 29, k === i ? 0xffc53c : won ? 0x2f9a12 : ok ? 0x1f74ff : 0x26324e).setStrokeStyle(4, 0xffffff, k === i ? 1 : 0.55);
      text(this, x, dy, String(k + 1), k === i ? 34 : 26, ok ? '#ffffff' : '#7a88a8', { thick: 5 });
      g.setInteractive({ useHandCursor: true }).on('pointerup', () => { if (k !== this.i) { audio.fx('click'); this.scene.restart({ index: k }); } });
    }

    this.input.keyboard.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard.on('keydown-ENTER', () => open && this.start());
    this.input.keyboard.on('keydown-ESC', () => this.go('Menu'));
    this.input.on('pointerup', (q, over) => { if (!over.length && Math.abs(q.upX - q.downX) > 110) this.move(q.upX < q.downX ? 1 : -1); });
  }

  move(d) {
    const n = this.i + d;
    if (n >= 0 && n < 10) this.scene.restart({ index: n });
  }
  start() { this.go('Hud', { index: this.i }); }
}
