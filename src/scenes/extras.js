import { UIScene, text, panel, button, iconButton, bar, coinTexture, star } from './ui.js';
import { canvasTexture, hex, mix } from '../world/textures.js';
import { SHOP } from '../data/shop.js';
import { ACHIEVEMENTS } from '../data/rewards.js';
import { progress } from '../core/progress.js';
import { audio } from '../core/audio.js';

function preview(scene, kind, it) {
  return canvasTexture(scene, `prev-${kind}-${it.id}`, 200, 90, (g) => {
    if (kind === 'paddle') {
      const q = g.createLinearGradient(0, 20, 0, 70);
      q.addColorStop(0, hex(mix(it.color, 0xffffff, 0.25 + it.chrome * 0.6))); q.addColorStop(0.5, hex(it.color)); q.addColorStop(1, hex(mix(it.color, 0, 0.5)));
      g.fillStyle = q; g.beginPath(); g.roundRect(10, 22, 180, 48, 24); g.fill();
      g.fillStyle = hex(it.trim); g.shadowColor = hex(it.trim); g.shadowBlur = 12; g.fillRect(36, 34, 128, 9);
    } else if (kind === 'ball') {
      g.save(); g.beginPath(); g.arc(100, 45, 40, 0, 7); g.clip();
      g.drawImage(scene.textures.get(it.texture).getSourceImage(), 0, 0, 64, 64, 60, 5, 80, 80);
      const q = g.createRadialGradient(86, 28, 4, 100, 45, 44); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(0.4, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(0,0,20,.6)');
      g.fillStyle = q; g.fillRect(60, 5, 80, 80); g.restore();
    } else {
      for (let i = 0; i < 40; i++) { const t = i / 40; g.globalAlpha = 0.1 + t * 0.3; g.fillStyle = hex(mix(it.b, it.a, t)); g.beginPath(); g.arc(20 + t * 140, 45, 4 + t * 24, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(166, 45, 17, 0, 7); g.fill();
    }
  });
}

export class ShopScene extends UIScene {
  constructor() { super('Shop'); }

  draw(data) {
    const { W, H, wide } = this, kind = data.kind || 'paddle', d = progress.data;
    this.add.rectangle(0, 0, W, H, 0x050a22, 0.55).setOrigin(0).setInteractive();
    iconButton(this, 70, 66, 96, 'back', () => { if (this.passed.changed) this.world.refreshSkins(); this.go('Menu'); }, 'gray');
    text(this, W / 2, 66, 'LOJA', 60, '#ffffff', { font: 'Audiowide' });
    panel(this, W - 115, 62, 200, 76); this.wallet(W - 115, 60, d.coins);
    Object.entries(SHOP).forEach(([k, s], n) => button(this, W / 2 + (n - 1) * 280, 180, 266, 84, s.title, () => this.scene.restart({ ...this.passed, kind: k }), { style: k === kind ? 'orange' : 'gray', size: 32 }));

    const items = SHOP[kind].items, cols = wide ? 4 : 2, cw = Math.min(410, (W - 40) / cols), rows = Math.ceil(items.length / cols);
    const ch = Math.min(300, (H - 260) / rows);
    items.forEach((it, n) => {
      const x = W / 2 + (n % cols - (cols - 1) / 2) * cw, y = 250 + ch * (Math.floor(n / cols) + 0.5);
      const own = d.owned[kind].includes(it.id), on = d.equip[kind] === it.id;
      panel(this, x, y, cw - 18, ch - 18, { tint: on ? 0x1f7a2a : 0x123a86 });
      this.add.image(x, y - ch * 0.23, preview(this, kind, it)).setScale(Math.min(1, ch / 260));
      text(this, x, y + ch * 0.03, it.name, 28, '#ffffff', { max: cw - 50 });
      if (on) text(this, x, y + ch * 0.27, 'EM USO', 32, '#b8ff8a');
      else {
        button(this, x, y + ch * 0.27, cw - 90, Math.min(76, ch * 0.28), own ? 'USAR' : `      ${it.price}`, () => this.pick(kind, it), { style: own ? 'blue' : d.coins >= it.price ? 'green' : 'gray', size: 32 });
        if (!own) this.add.image(x - 38, y + ch * 0.27, coinTexture(this)).setDisplaySize(40, 40);
      }
    });
    this.input.keyboard.once('keydown-ESC', () => { if (this.passed.changed) this.world.refreshSkins(); this.go('Menu'); });
  }

  pick(kind, it) {
    const r = progress.pick(kind, it.id);
    if (r === 'poor') { audio.fx('deny'); this.toast('Faltam moedas! Jogue para ganhar mais.'); return; }
    audio.fx(r === 'bought' ? 'coin' : 'click');
    this.scene.restart({ ...this.passed, kind, changed: true });
  }
}

export class AwardsScene extends UIScene {
  constructor() { super('Awards'); }

  draw(data) {
    const { W, H, wide } = this, tab = data.tab || 'ach', d = progress.data;
    this.add.rectangle(0, 0, W, H, 0x050a22, 0.6).setOrigin(0).setInteractive();
    iconButton(this, 70, 66, 96, 'back', () => this.go('Menu'), 'gray');
    text(this, W / 2, 66, tab === 'ach' ? 'CONQUISTAS' : 'MISSÕES DO DIA', 52, '#ffffff', { font: 'Audiowide', max: W - 470 });
    panel(this, W - 115, 62, 200, 76); this.wallet(W - 115, 60, d.coins);
    this.input.keyboard.once('keydown-ESC', () => this.go('Menu'));

    if (tab === 'daily') {
      const w = Math.min(860, W - 40);
      progress.missions.forEach((m, n) => {
        const y = 230 + n * 172;
        panel(this, W / 2, y, w, 156, { tint: m.done ? 0x1f7a2a : 0x123a86 });
        text(this, W / 2 - w / 2 + 36, y - 34, m.text, 32, '#ffffff', { ox: 0, max: w - 230 });
        bar(this, W / 2 - w / 2 + 34, y + 12, w - 230, 32, m.value / m.goal);
        text(this, W / 2 - w / 2 + 34 + (w - 230) / 2, y + 28, `${m.value} / ${m.goal}`, 22, '#ffffff', { thick: 5 });
        if (m.done) text(this, W / 2 + w / 2 - 92, y, 'FEITO', 32, '#b8ff8a');
        else { this.add.image(W / 2 + w / 2 - 128, y, coinTexture(this)).setDisplaySize(48, 48); text(this, W / 2 + w / 2 - 74, y, `+${m.coins}`, 32, '#ffe070'); }
      });
      const y = 230 + 3 * 172 + 4;
      text(this, W / 2, y, d.streak > 0 ? `Sequência: ${d.streak} ${d.streak === 1 ? 'dia' : 'dias seguidos'}` : 'Jogue hoje para começar uma sequência!', 34, '#ffe070', { max: W - 60 });
      text(this, W / 2, y + 52, 'Cada dia seguido paga mais moedas, até 70. As missões trocam à meia-noite.', 24, '#d6e8ff', { wrap: Math.min(860, W - 60), oy: 0, thick: 4 });
      return;
    }
    const cols = wide ? 2 : 1, cw = Math.min(860, (W - 30) / cols), rows = Math.ceil(ACHIEVEMENTS.length / cols), ch = Math.min(130, (H - 170) / rows);
    ACHIEVEMENTS.forEach((a, n) => {
      const got = d.ach.includes(a.id), x = W / 2 + (Math.floor(n / rows) - (cols - 1) / 2) * cw, y = 150 + ch * (n % rows + 0.5);
      panel(this, x, y, cw - 16, ch - 10, { tint: got ? 0x8a5a08 : 0x1a2a52 });
      star(this, x - cw / 2 + 64, y, got, ch * 0.6);
      text(this, x - cw / 2 + 116, y - ch * 0.17, a.name, Math.min(30, ch * 0.28), got ? '#ffe070' : '#ffffff', { ox: 0, thick: 5 });
      text(this, x - cw / 2 + 116, y + ch * 0.18, a.desc, Math.min(23, ch * 0.22), '#d6e8ff', { ox: 0, thick: 4, max: cw - 290 });
      this.add.image(x + cw / 2 - 122, y, coinTexture(this)).setDisplaySize(38, 38);
      text(this, x + cw / 2 - 68, y, String(a.coins), 28, '#ffe070', { thick: 5 });
    });
  }
}
