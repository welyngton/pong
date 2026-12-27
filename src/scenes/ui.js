// Peças de interface no estilo "botão de gel" do início dos anos 2000.
import { canvasTexture, hex, mix } from '../world/textures.js';
import { audio } from '../core/audio.js';

export const FONT = '"Russo One", sans-serif';

export function text(scene, x, y, str, size = 32, color = '#ffffff', o = {}) {
  const t = scene.add.text(x, y, str, {
    fontFamily: o.font || FONT, fontSize: size + 'px', color, align: o.align || 'center',
    stroke: o.stroke || '#07122e', strokeThickness: o.thick ?? Math.max(4, size * 0.14),
    wordWrap: o.wrap ? { width: o.wrap } : undefined, lineSpacing: o.line ?? 2, padding: { x: 4, y: 4 }
  }).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
  if (o.max && t.width > o.max) t.setScale(o.max / t.width);
  return t;
}

function rounded(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

const STYLES = {
  green: [0x9bf53c, 0x2f9a12], blue: [0x5cc4ff, 0x1450c8], orange: [0xffc53c, 0xe25a08], pink: [0xff8ad2, 0xc01a7a], gray: [0xa8b4c8, 0x46526a], red: [0xff8a7a, 0xc01a28]
};

export function gel(scene, w, h, style, r = Math.min(h / 2, 34)) {
  return canvasTexture(scene, `gel-${style}-${w}-${h}`, w + 12, h + 14, (g) => {
    const [a, b] = STYLES[style];
    g.translate(6, 4);
    g.fillStyle = 'rgba(0,0,20,.5)'; rounded(g, 0, 6, w, h, r); g.fill();
    let q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#ffffff'); q.addColorStop(0.5, hex(mix(a, 0xffffff, 0.35))); q.addColorStop(1, hex(mix(b, 0x000020, 0.35)));
    g.fillStyle = q; rounded(g, 0, 0, w, h, r); g.fill();
    q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, hex(mix(a, b, 0.35))); q.addColorStop(0.5, hex(b)); q.addColorStop(1, hex(a));
    g.fillStyle = q; rounded(g, 5, 5, w - 10, h - 10, r - 5); g.fill();
    q = g.createLinearGradient(0, 6, 0, h * 0.52);
    q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,.12)');
    g.fillStyle = q; rounded(g, 11, 8, w - 22, h * 0.42, Math.max(4, r - 12)); g.fill();
  });
}

export function panel(scene, x, y, w, h, o = {}) {
  w = Math.round(w); h = Math.round(h);
  const tint = o.tint ?? 0x123a86;
  const key = canvasTexture(scene, `panel-${w}-${h}-${tint}`, w + 8, h + 12, (g) => {
    g.translate(4, 3);
    const r = Math.min(30, h / 3);
    g.fillStyle = 'rgba(0,0,16,.45)'; rounded(g, 0, 6, w, h, r); g.fill();
    let q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#f4f9ff'); q.addColorStop(0.5, '#8ea4c4'); q.addColorStop(1, '#3a4c70');
    g.fillStyle = q; rounded(g, 0, 0, w, h, r); g.fill();
    q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, hex(mix(tint, 0xffffff, 0.12))); q.addColorStop(1, hex(mix(tint, 0x00001a, 0.62)));
    g.fillStyle = q; rounded(g, 5, 5, w - 10, h - 10, r - 5); g.fill();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(140,200,255,.07)'; g.lineWidth = 2;
    for (let i = 0; i < h; i += 6) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.ellipse(w / 2, -h * 0.05, w * 0.75, Math.min(h * 0.32, 130), 0, 0, 7); g.fill();
    g.restore();
  });
  return scene.add.image(x, y + 3, key).setAlpha(o.alpha ?? 0.94);
}

export function button(scene, x, y, w, h, label, onClick, o = {}) {
  const c = scene.add.container(x, y);
  const img = scene.add.image(0, 3, gel(scene, w, h, o.style || 'blue', o.radius));
  const t = text(scene, 0, 0, label, o.size || Math.round(h * 0.42), '#ffffff', { max: w - 36, thick: 7, stroke: o.stroke || '#0a1c48' });
  c.add([img, t]);
  c.label = t;
  img.setInteractive({ useHandCursor: true });
  img.on('pointerover', () => c.setScale(1.04));
  img.on('pointerout', () => c.setScale(1));
  img.on('pointerdown', () => c.setScale(0.95));
  img.on('pointerup', () => {
    c.setScale(1);
    audio.unlock(); audio.fx('click');
    onClick();
  });
  return c;
}

const GLYPHS = {
  pause(g) { g.fillRect(-20, -22, 14, 44); g.fillRect(6, -22, 14, 44); },
  back(g) { g.beginPath(); g.moveTo(14, -24); g.lineTo(-16, 0); g.lineTo(14, 24); g.closePath(); g.fill(); },
  next(g) { g.beginPath(); g.moveTo(-14, -24); g.lineTo(16, 0); g.lineTo(-14, 24); g.closePath(); g.fill(); },
  sfx(g) { speaker(g); g.beginPath(); g.arc(2, 0, 14, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(2, 0, 24, -0.8, 0.8); g.stroke(); },
  'sfx-off'(g) { speaker(g); cross(g); },
  music(g) { g.beginPath(); g.ellipse(-12, 18, 10, 7, -0.3, 0, 7); g.ellipse(18, 12, 10, 7, -0.3, 0, 7); g.fill(); g.beginPath(); g.moveTo(-4, 16); g.lineTo(-4, -20); g.lineTo(26, -26); g.lineTo(26, 10); g.stroke(); },
  'music-off'(g) { GLYPHS.music(g); g.strokeStyle = '#ff5a5a'; g.beginPath(); g.moveTo(-26, 26); g.lineTo(28, -28); g.stroke(); },
  full(g) { for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.beginPath(); g.moveTo(a * 24, b * 9); g.lineTo(a * 24, b * 24); g.lineTo(a * 9, b * 24); g.stroke(); } }
};
function speaker(g) { g.beginPath(); g.moveTo(-26, -9); g.lineTo(-15, -9); g.lineTo(-2, -22); g.lineTo(-2, 22); g.lineTo(-15, 9); g.lineTo(-26, 9); g.fill(); }
function cross(g) { g.beginPath(); g.moveTo(8, -10); g.lineTo(26, 10); g.moveTo(26, -10); g.lineTo(8, 10); g.stroke(); }

export function glyph(scene, name) {
  return canvasTexture(scene, 'glyph-' + name, 80, 80, (g) => { g.translate(40, 40); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,30,.7)'; g.shadowOffsetY = 3; GLYPHS[name](g); });
}

export function iconButton(scene, x, y, size, name, onClick, style = 'blue') {
  const b = button(scene, x, y, size, size, '', onClick, { style, radius: size * 0.32 });
  b.icon = scene.add.image(0, -1, glyph(scene, name)).setScale(size / 105);
  b.add(b.icon);
  return b;
}

export function starTexture(scene, on) {
  return canvasTexture(scene, 'star-' + on, 96, 96, (g) => {
    const path = (r1, r2) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? r2 : r1; g.lineTo(48 + Math.cos(a) * r, 50 + Math.sin(a) * r); } g.closePath(); };
    g.lineJoin = 'round';
    path(42, 19); g.lineWidth = 8; g.strokeStyle = on ? '#8a4a00' : '#1a2748'; g.stroke();
    const q = g.createLinearGradient(0, 8, 0, 90);
    if (on) { q.addColorStop(0, '#fffbd0'); q.addColorStop(0.5, '#ffd02a'); q.addColorStop(1, '#f08a00'); } else { q.addColorStop(0, '#4a5e8c'); q.addColorStop(1, '#22315a'); }
    g.fillStyle = q; g.fill();
  });
}
export const star = (scene, x, y, on, size = 60) => scene.add.image(x, y, starTexture(scene, !!on)).setDisplaySize(size, size);

export function coinTexture(scene) {
  return canvasTexture(scene, 'coin', 64, 64, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#fff6b0'); q.addColorStop(0.5, '#ffc21e'); q.addColorStop(1, '#b86a00');
    g.fillStyle = q; g.beginPath(); g.arc(32, 32, 29, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#8a4a00'; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 21, 0, 7); g.stroke();
    g.fillStyle = '#8a4a00'; g.font = '30px "Russo One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', 32, 34);
  });
}

export function bar(scene, x, y, w, h, value, color = 0x5cf03c) {
  const g = scene.add.graphics({ x, y });
  g.fillStyle(0x040a20, 0.85).fillRoundedRect(0, 0, w, h, h / 2);
  const v = Math.max(0, Math.min(1, value));
  if (v > 0) {
    const fw = Math.max(h, w * v);
    g.fillStyle(color, 1).fillRoundedRect(2, 2, fw - 4, h - 4, (h - 4) / 2);
    g.fillStyle(0xffffff, 0.4).fillRoundedRect(6, 4, Math.max(4, fw - 12), (h - 4) * 0.35, (h - 4) * 0.17);
  }
  g.lineStyle(3, 0xcfe0ff, 0.8).strokeRoundedRect(0, 0, w, h, h / 2);
  return g;
}

/** Título cromado do jogo. */
export function logo(scene) {
  return canvasTexture(scene, 'logo', 820, 340, (g) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const chrome = (str, x, y, size, stops, depth) => {
      g.font = `${size}px Audiowide`;
      for (let i = depth; i > 0; i--) { g.fillStyle = g.strokeStyle = i > depth - 2 ? '#020816' : hex(mix(0x0a2a78, 0x04102e, i / depth)); g.lineWidth = 16; g.strokeText(str, x, y + i * 1.6); }
      g.lineWidth = 16; g.strokeStyle = '#ffffff'; g.strokeText(str, x, y);
      g.lineWidth = 9; g.strokeStyle = '#0b2f8c'; g.strokeText(str, x, y);
      const q = g.createLinearGradient(0, y - size * 0.42, 0, y + size * 0.42);
      stops.forEach(([p, c]) => q.addColorStop(p, c));
      g.fillStyle = q; g.fillText(str, x, y);
    };
    chrome('PONG', 410, 122, 200, [[0, '#ffffff'], [0.3, '#9fd4ff'], [0.49, '#2f7de0'], [0.5, '#0c2a6a'], [0.72, '#6cc0ff'], [1, '#f4fbff']], 14);
    chrome('TURBO 3D', 410, 272, 88, [[0, '#fff8c0'], [0.45, '#ffb81e'], [0.5, '#a83a00'], [0.8, '#ff9a1e'], [1, '#fff0a0']], 9);
  });
}

/** Cena de interface que se redesenha quando a tela muda de tamanho. */
export class UIScene extends Phaser.Scene {
  create(data) {
    this.passed = data || {};
    this.W = this.scale.width; this.H = this.scale.height;
    this.wide = this.W > this.H * 1.15;
    const onResize = (size) => { if (Math.abs(size.width - this.W) > 1 || Math.abs(size.height - this.H) > 1) this.resized(); };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => this.scale.off('resize', onResize));
    this.draw(this.passed);
  }
  resized() { this.scene.restart(this.passed); }
  get world() { return this.scene.get('World'); }
  go(key, data) { this.scene.start(key, data); }

  wallet(x, y, coins) {
    const c = this.add.container(x, y);
    const t = text(this, 26, 0, String(coins), 34, '#ffe070');
    c.add([this.add.image(-t.width / 2, 0, coinTexture(this)).setDisplaySize(44, 44), t]);
    return c;
  }
  toast(msg, color = '#ffe070') {
    const t = text(this, this.W / 2, this.H * 0.5, msg, 44, color, { max: this.W - 60 }).setDepth(100).setScale(0.4);
    this.tweens.add({ targets: t, scale: Math.min(1, (this.W - 60) / t.width), duration: 200, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 60, delay: 1100, duration: 350, onComplete: () => t.destroy() });
  }
}
