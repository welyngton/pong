// Todas as texturas são pintadas em canvas na hora: o jogo não baixa nenhuma imagem.
import { POWERUPS } from '../data/powerups.js';
import { halfWidthAt } from '../sim/match.js';

export const FLOOR_L = 10.4;   // o piso passa um pouco da linha do gol
const TAU = Math.PI * 2;

export const hex = n => '#' + n.toString(16).padStart(6, '0');
export const mix = (a, b, t) => {
  const c = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
  return c(16) | c(8) | c(0);
};
export function seeded(seed) {
  return () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
}

export function canvasTexture(scene, key, w, h, paint) {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, w, h);
  paint(t.getContext(), w, h);
  t.refresh();
  return key;
}

function speckle(g, w, h, color, n, size, alpha, rnd) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * rnd();
    const s = size * (0.4 + rnd());
    g.fillRect(rnd() * w, rnd() * h, s, s);
  }
  g.globalAlpha = 1;
}

function vertical(g, w, h, stops) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  stops.forEach(([p, c]) => gr.addColorStop(p, c));
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
}

// ---------- ícones dos bônus ----------
const ICONS = {
  big(g) { g.fillRect(-38, -9, 76, 18); tri(g, -52, 0, -34, -20, -34, 20); tri(g, 52, 0, 34, -20, 34, 20); },
  shrink(g) { g.fillRect(-13, -9, 26, 18); tri(g, -18, 0, -42, -20, -42, 20); tri(g, 18, 0, 42, -20, 42, 20); },
  coins(g) { g.lineWidth = 9; circle(g, 0, 0, 36, true); g.fillRect(-5, -28, 10, 56); g.lineWidth = 8; g.beginPath(); g.arc(0, -9, 13, 0.3, Math.PI * 1.5 - 1.2, true); g.arc(0, 9, 13, -1.2, Math.PI * 0.9); g.stroke(); },
  multi(g) { circle(g, 0, -20, 18); circle(g, -22, 18, 18); circle(g, 22, 18, 18); },
  shield(g) { g.beginPath(); g.moveTo(0, -42); g.quadraticCurveTo(20, -28, 36, -28); g.quadraticCurveTo(38, 20, 0, 44); g.quadraticCurveTo(-38, 20, -36, -28); g.quadraticCurveTo(-20, -28, 0, -42); g.fill(); },
  fire(g) { g.beginPath(); g.moveTo(4, -46); g.bezierCurveTo(8, -20, 36, -10, 32, 16); g.bezierCurveTo(28, 44, -28, 46, -32, 14); g.bezierCurveTo(-34, -4, -20, -10, -18, -26); g.bezierCurveTo(-8, -20, -4, -14, -4, -6); g.bezierCurveTo(6, -18, 6, -32, 4, -46); g.fill(); },
  ice(g) { g.lineWidth = 8; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); line(g, 0, 0, 0, -42); line(g, 0, -26, -11, -37); line(g, 0, -26, 11, -37); g.restore(); } },
  magnet(g) { g.lineWidth = 20; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-26, 36); g.lineTo(-26, -6); g.arc(0, -6, 26, Math.PI, 0); g.lineTo(26, 36); g.stroke(); g.globalCompositeOperation = 'destination-out'; g.fillRect(-40, 16, 80, 6); g.globalCompositeOperation = 'source-over'; },
  slow(g) { g.lineWidth = 9; circle(g, 0, 0, 37, true); line(g, 0, 0, 0, -23); line(g, 0, 0, 17, 9); },
  curve(g) { g.lineWidth = 11; g.beginPath(); g.moveTo(-42, 18); g.bezierCurveTo(-18, -50, 2, 50, 28, -14); g.stroke(); tri(g, 38, -38, 12, -16, 44, -4); },
  ghost(g) { g.beginPath(); g.arc(0, -10, 30, Math.PI, 0); g.lineTo(30, 38); g.lineTo(15, 26); g.lineTo(0, 38); g.lineTo(-15, 26); g.lineTo(-30, 38); g.fill(); g.globalCompositeOperation = 'destination-out'; circle(g, -11, -10, 7); circle(g, 11, -10, 7); g.globalCompositeOperation = 'source-over'; },
  laser(g) { g.beginPath(); g.moveTo(10, -46); g.lineTo(-26, 8); g.lineTo(-4, 8); g.lineTo(-12, 46); g.lineTo(28, -12); g.lineTo(4, -12); g.closePath(); g.fill(); }
};
function tri(g, a, b, c, d, e, f) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.fill(); }
function circle(g, x, y, r, stroke) { g.beginPath(); g.arc(x, y, r, 0, TAU); stroke ? g.stroke() : g.fill(); }
function line(g, a, b, c, d) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }

function drawIcon(g, key, size, color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const q = c.getContext('2d');
  q.translate(64, 64);
  q.fillStyle = q.strokeStyle = color;
  q.lineCap = q.lineJoin = 'round';
  ICONS[key](q);
  g.drawImage(c, -size / 2, -size / 2, size, size);
}

/** Texturas que existem o tempo todo. */
export function makeSharedTextures(scene) {
  for (const [key, p] of Object.entries(POWERUPS)) {
    canvasTexture(scene, 'crate-' + key, 128, 128, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, hex(mix(p.color, 0xffffff, 0.45)));
      gr.addColorStop(0.5, hex(p.color));
      gr.addColorStop(1, hex(mix(p.color, 0x000000, 0.45)));
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(12, 12, 104, 104);
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.strokeRect(9, 9, 110, 110);
      g.translate(64, 64); drawIcon(g, key, 104, '#fff');
    });
    canvasTexture(scene, 'icon-' + key, 96, 96, (g) => {
      const gr = g.createRadialGradient(38, 30, 4, 48, 48, 48);
      gr.addColorStop(0, hex(mix(p.color, 0xffffff, 0.6)));
      gr.addColorStop(0.55, hex(p.color));
      gr.addColorStop(1, hex(mix(p.color, 0x000000, 0.5)));
      g.fillStyle = gr; circle(g, 48, 48, 46);
      g.translate(48, 49); drawIcon(g, key, 74, 'rgba(0,0,0,.45)');
      g.translate(0, -2); drawIcon(g, key, 74, '#fff');
    });
  }
  canvasTexture(scene, 'dot', 64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  canvasTexture(scene, 'smoke', 64, 64, (g) => {
    const r = seeded(5);
    for (let i = 0; i < 14; i++) {
      const x = 32 + (r() - 0.5) * 28, y = 32 + (r() - 0.5) * 28, s = 8 + r() * 10;
      const gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    }
  });
  canvasTexture(scene, 'shard', 16, 16, (g) => { g.fillStyle = '#fff'; g.fillRect(2, 2, 12, 12); });
  canvasTexture(scene, 'ring', 128, 128, (g) => {
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 7; circle(g, 64, 64, 54, true);
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 18; circle(g, 64, 64, 50, true);
  });
  canvasTexture(scene, 'swirl', 128, 128, (g) => {
    g.translate(64, 64); g.lineCap = 'round';
    for (let a = 0; a < 3; a++) {
      g.rotate(TAU / 3);
      for (let i = 0; i < 40; i++) { const t = i / 40; g.fillStyle = `rgba(255,255,255,${0.95 - t * 0.6})`; circle(g, Math.cos(t * 5) * t * 58, Math.sin(t * 5) * t * 58, 3 + t * 4); }
    }
  });
  canvasTexture(scene, 'belt', 64, 64, (g) => {
    g.fillStyle = '#33363c'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#f2b51d';
    g.beginPath(); g.moveTo(8, 6); g.lineTo(30, 6); g.lineTo(54, 32); g.lineTo(30, 58); g.lineTo(8, 58); g.lineTo(32, 32); g.fill();
  });
  // peles das bolas
  const ball = (key, paint) => canvasTexture(scene, 'ball-' + key, 128, 64, paint);
  ball('chrome', (g, w, h) => vertical(g, w, h, [[0, '#ffffff'], [0.48, '#c9d6e6'], [0.5, '#5b6b80'], [1, '#e8eef6']]));
  ball('beach', (g, w, h) => ['#ff4a4a', '#ffffff', '#2f8cff', '#ffffff', '#ffd21e', '#ffffff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 6, 0, w / 6 + 1, h); }));
  ball('soccer', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#16181d'; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) circle(g, x * 32 + (y % 2) * 16 + 8, 10 + y * 22, 7); });
  ball('eight', (g, w, h) => { g.fillStyle = '#101014'; g.fillRect(0, 0, w, h); for (const x of [32, 96]) { g.fillStyle = '#fff'; circle(g, x, 32, 13); g.fillStyle = '#101014'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('8', x, 39); } });
  ball('lava', (g, w, h) => { g.fillStyle = '#2a0d08'; g.fillRect(0, 0, w, h); const r = seeded(3); g.strokeStyle = '#ff7a18'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.stroke(); } });
  ball('galaxy', (g, w, h) => { vertical(g, w, h, [[0, '#2a0f5c'], [0.5, '#c43bd0'], [1, '#12235f']]); speckle(g, w, h, '#fff', 90, 2, 1, seeded(9)); });
  ball('gold', (g, w, h) => vertical(g, w, h, [[0, '#fff6c4'], [0.45, '#ffcf3a'], [0.5, '#9a6300'], [1, '#ffe58a']]));
}

// ---------- texturas repetidas dos cenários ----------
export const TILES = {
  sand(g, w, h, r) { g.fillStyle = '#ecd08c'; g.fillRect(0, 0, w, h); speckle(g, w, h, '#b98d4a', 500, 3, 0.45, r); speckle(g, w, h, '#fff3c8', 400, 3, 0.6, r); },
  dune(g, w, h, r) { g.fillStyle = '#d99c50'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(140,80,30,.28)'; g.lineWidth = 4; for (let y = 8; y < h; y += 16) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / w * TAU * 2) * 4); g.stroke(); } speckle(g, w, h, '#ffdf9a', 300, 3, 0.5, r); },
  asphalt(g, w, h, r) { g.fillStyle = '#23242e'; g.fillRect(0, 0, w, h); speckle(g, w, h, '#565a6c', 600, 2, 0.6, r); g.fillStyle = '#d9c24a'; g.fillRect(w / 2 - 3, 0, 6, h / 2); },
  snow(g, w, h, r) { g.fillStyle = '#e6f1fb'; g.fillRect(0, 0, w, h); speckle(g, w, h, '#a9c8e6', 300, 8, 0.35, r); speckle(g, w, h, '#ffffff', 400, 3, 0.9, r); },
  grave(g, w, h, r) { g.fillStyle = '#2c3a2c'; g.fillRect(0, 0, w, h); speckle(g, w, h, '#4c6a3c', 700, 4, 0.6, r); speckle(g, w, h, '#1b2218', 400, 6, 0.6, r); },
  metal(g, w, h, r) { g.fillStyle = '#4a4f58'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2c3038'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); g.fillStyle = '#6c7480'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.save(); g.translate(8 + i * 16, 8 + j * 16); g.rotate((i + j) % 2 ? 0.8 : -0.8); g.fillRect(-5, -1.5, 10, 3); g.restore(); } speckle(g, w, h, '#7a4a24', 120, 6, 0.3, r); },
  lava(g, w, h, r) { g.fillStyle = '#ff6a10'; g.fillRect(0, 0, w, h); speckle(g, w, h, '#ffd23a', 120, 14, 0.6, r); for (let i = 0; i < 26; i++) { g.fillStyle = '#3a130c'; g.globalAlpha = 0.85; g.beginPath(); const x = r() * w, y = r() * h, s = 8 + r() * 16; for (let a = 0; a < 6; a++) g.lineTo(x + Math.cos(a) * s * (0.6 + r() * 0.5), y + Math.sin(a) * s * (0.6 + r() * 0.5)); g.fill(); } g.globalAlpha = 1; },
  grid(g, w, h) { g.fillStyle = '#04101c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#0fd2ff'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); g.strokeStyle = 'rgba(15,210,255,.25)'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); },
  stone(g, w, h, r) { g.fillStyle = '#4b4656'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const v = 70 + r() * 35; g.fillStyle = `rgb(${v},${v - 5},${v + 14})`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } speckle(g, w, h, '#000', 300, 3, 0.25, r); },
  water(g, w, h, r) { g.fillStyle = '#1b9fd0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,250,255,.5)'; g.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.arc(x, y, 6 + r() * 10, 0.3, 2.2); g.stroke(); } },
  sandstone(g, w, h, r) { g.fillStyle = '#c98f4c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7d5226'; g.lineWidth = 3; for (let y = 0; y < 4; y++) { g.strokeRect(-2, y * 32, w + 4, 32); for (let x = 0; x < 3; x++) line(g, x * 43 + (y % 2) * 20, y * 32, x * 43 + (y % 2) * 20, y * 32 + 32); } speckle(g, w, h, '#ffdc96', 250, 3, 0.4, r); },
  windows(g, w, h, r) { g.fillStyle = '#141626'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 16) { const v = r(); g.fillStyle = v < 0.45 ? '#0b0c16' : v < 0.75 ? '#ffd676' : v < 0.9 ? '#7fd4ff' : '#ff8ad8'; g.fillRect(x, y, 9, 10); } },
  hull(g, w, h, r) { g.fillStyle = '#8a93a5'; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { const v = 120 + r() * 60; g.fillStyle = `rgb(${v},${v + 6},${v + 18})`; g.fillRect(r() * w, r() * h, 16 + r() * 40, 10 + r() * 26); } g.strokeStyle = 'rgba(20,26,40,.6)'; g.lineWidth = 2; for (let i = 0; i <= 128; i += 32) { line(g, i, 0, i, h); line(g, 0, i, w, i); } },
  wood(g, w, h, r) { g.fillStyle = '#8a5a2e'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(50,25,8,.4)'; for (let i = 0; i < 40; i++) g.fillRect(r() * w, 0, 2, h); }
};
export function tile(scene, name) {
  return canvasTexture(scene, 'tile-' + name, 128, 128, (g, w, h) => TILES[name](g, w, h, seeded(name.length * 97 + 13)));
}

// ---------- céu panorâmico ----------
export function skyTexture(scene, id, s) {
  return canvasTexture(scene, 'sky-' + id, 2048, 1024, (g) => {
    const w = 1024, h = 512;   // desenha em 1024x512 com o dobro de nitidez
    g.scale(2, 2);
    const r = seeded(id.length * 31 + id.charCodeAt(0));
    vertical(g, w, h, [[0, s.top], [0.5, s.horizon], [0.52, s.ground], [1, s.ground]]);
    if (s.stars) for (let i = 0; i < s.stars; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.fillStyle = r() < 0.8 ? '#fff' : '#9fd0ff'; const z = r() * 2 + 0.6; g.fillRect(r() * w, r() * h * (s.allStars ? 1 : 0.48), z, z); }
    g.globalAlpha = 1;
    if (s.nebula) for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 60 + r() * 130; const gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, s.nebula[i % s.nebula.length]); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
    if (s.sun) {
      const [x, y, q, c] = s.sun;
      const gr = g.createRadialGradient(x * w, y * h, q * 0.6, x * w, y * h, q * 4);
      gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.7; g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.52); g.globalAlpha = 1;
      g.fillStyle = s.sunCore || '#fffbe0'; circle(g, x * w, y * h, q);
    }
    if (s.clouds) for (let i = 0; i < 16; i++) {
      const x = r() * w, y = h * (0.3 + r() * 0.16);
      g.fillStyle = s.clouds; g.globalAlpha = 0.55;
      for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(x + (k - 3) * 9, y + r() * 4, 12 + r() * 8, 4 + r() * 4, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    if (s.hills) s.hills.forEach(([color, base, amp, jag], n) => {
      g.fillStyle = color; g.beginPath(); g.moveTo(0, h * 0.53);
      const a = n * 2 + 1;
      for (let x = 0; x <= w; x += jag) {
        const t = x / w * TAU;
        const y = Math.sin(t * 3 + a) * 0.4 + Math.sin(t * 7 + a * 2) * 0.35 + ((x / jag) % 2 && x < w ? 0.5 : 0);
        g.lineTo(x, h * (0.5 - base - amp * 0.42 * (0.5 + y * 0.5)));
      }
      g.lineTo(w, h * 0.53); g.fill();
    });
    if (s.skyline) for (let x = 0; x < w; x += 12 + r() * 14) {
      const bw = 14 + r() * 18, bh = 8 + r() * 34;
      g.fillStyle = '#0d0f20'; g.fillRect(x, h * 0.51 - bh, bw, bh);
      for (let yy = h * 0.51 - bh + 4; yy < h * 0.5; yy += 4) for (let xx = x + 2; xx < x + bw - 2; xx += 3) if (r() < 0.4) { g.fillStyle = r() < 0.7 ? '#ffd27a' : '#6fd8ff'; g.fillRect(xx, yy, 1.2, 2); }
    }
    if (s.gridlines) { g.strokeStyle = 'rgba(20,220,255,.35)'; g.lineWidth = 1.5; for (let x = 0; x <= w; x += 32) line(g, x, h * 0.3, x, h * 0.5); for (let y = 0.3; y < 0.5; y += 0.04) line(g, 0, h * y, w, h * y); }
  });
}

// ---------- piso da quadra ----------
export function floorTexture(scene, phase, t) {
  return canvasTexture(scene, 'floor-' + phase.id, 512, 1024, (g, w, h) => {
    const r = seeded(phase.id.length * 57);
    const maxW = Math.max(...phase.shape.map(p => p[1]));
    const sx = w / (2 * maxW), sz = h / (2 * FLOOR_L);
    const X = x => w / 2 + x * sx, Z = z => h / 2 + z * sz;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    TILES[t.tile](c.getContext('2d'), 128, 128, r);
    g.fillStyle = g.createPattern(c, 'repeat'); g.fillRect(0, 0, w, h);
    g.fillStyle = t.wash; g.fillRect(0, 0, w, h);
    // xadrez leve, bem típico da época
    if (t.checker) { g.fillStyle = t.checker; const q = sx; for (let i = 0; i * q < w; i++) for (let j = 0; j * sz < h; j++) if ((i + j) % 2) g.fillRect(i * q, j * sz, q, sz); }
    const edge = (inset) => {
      g.beginPath();
      for (let z = -9; z <= 9; z += 0.25) g.lineTo(X(halfWidthAt(phase.shape, z) - inset), Z(z));
      for (let z = 9; z >= -9; z -= 0.25) g.lineTo(X(-halfWidthAt(phase.shape, z) + inset), Z(z));
      g.closePath();
    };
    const stroke = (lw, a) => { g.lineWidth = lw; g.globalAlpha = a; g.strokeStyle = t.line; };
    const lines = () => {
      edge(0.45); g.stroke();
      line(g, X(-halfWidthAt(phase.shape, 0) + 0.45), Z(0), X(halfWidthAt(phase.shape, 0) - 0.45), Z(0));
      g.beginPath(); g.ellipse(X(0), Z(0), 1.7 * sx, 1.7 * sz, 0, 0, TAU); g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X(0), Z(9 * s), 2.6 * sx, 2.4 * sz, 0, s > 0 ? Math.PI : 0, s > 0 ? TAU : Math.PI); g.stroke(); }
    };
    stroke(16, 0.16); lines();
    stroke(5, 0.9); lines();
    g.globalAlpha = 1;
    // áreas de cada lado
    for (const [z, col] of [[9, 'rgba(40,150,255,.22)'], [-9, 'rgba(255,50,60,.22)']]) {
      const gr = g.createLinearGradient(0, Z(z), 0, Z(z * 0.45));
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, z > 0 ? h / 2 : 0, w, h / 2);
    }
  });
}
