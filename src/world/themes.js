// Aparência de cada fase: céu, luz, piso, paredes, clima e o que existe em volta da quadra.
import { tile, seeded } from './textures.js';

export const THEMES = {
  praia: {
    sky: { top: '#1668d8', horizon: '#bdf0ff', ground: '#2fb6dc', sun: [0.72, 0.2, 26, 'rgba(255,250,200,.9)'], clouds: '#ffffff', hills: [['#3d9a5c', 0, 0.09, 24]] },
    ambient: 0x8a93a8, sunDir: [-0.5, -1, -0.45], sunColor: 0xfff0cf, sun: 0.9, fog: [0xbdeeff, 40, 120], ground: 'sand', groundTint: 0xffffff,
    floor: { tile: 'sand', wash: 'rgba(20,150,160,.62)', checker: 'rgba(255,255,255,.07)', line: '#ffffff' }, wall: 0xff8a3c, trim: 0xffe95a
  },
  cidade: {
    sky: { top: '#0a0724', horizon: '#7a2a8c', ground: '#0c0a1c', stars: 160, sun: [0.3, 0.15, 14, 'rgba(200,210,255,.6)'], sunCore: '#f4f6ff', skyline: true },
    ambient: 0x565078, sunDir: [0.4, -1, -0.5], sunColor: 0xa8a0ff, sun: 0.5, fog: [0x2c1446, 30, 95], ground: 'asphalt', groundTint: 0xb0b0d0,
    floor: { tile: 'asphalt', wash: 'rgba(40,10,80,.72)', checker: 'rgba(255,60,200,.08)', line: '#ff48d0' }, wall: 0x2a2450, trim: 0x22e6ff, dark: true
  },
  deserto: {
    sky: { top: '#d2691e', horizon: '#ffe0a0', ground: '#d99c50', sun: [0.25, 0.32, 34, 'rgba(255,240,170,.9)'], hills: [['#c98a45', 0, 0.07, 32], ['#b87436', 0, 0.045, 24]] },
    ambient: 0x94806a, sunDir: [0.6, -1, -0.35], sunColor: 0xffe2a8, sun: 0.95, fog: [0xf6cf8c, 35, 110], ground: 'dune', groundTint: 0xffffff,
    floor: { tile: 'sandstone', wash: 'rgba(120,60,20,.35)', checker: 'rgba(0,0,0,.08)', line: '#4ff0dc' }, wall: 0xc98f4c, wallTile: 'sandstone', trim: 0x35d8c8
  },
  gelo: {
    sky: { top: '#0b2e6e', horizon: '#a9ecff', ground: '#dceefc', stars: 60, nebula: ['rgba(60,255,190,.12)', 'rgba(80,160,255,.12)'], hills: [['#8fb6dc', 0, 0.16, 28], ['#e8f4ff', 0, 0.09, 24]] },
    ambient: 0x8498bc, sunDir: [-0.4, -1, -0.5], sunColor: 0xeaf6ff, sun: 0.75, fog: [0xc4e8fa, 30, 100], ground: 'snow', groundTint: 0xffffff,
    floor: { tile: 'snow', wash: 'rgba(40,140,220,.6)', checker: 'rgba(255,255,255,.08)', line: '#ffffff' }, wall: 0xbfe6ff, trim: 0x48b8ff, shiny: 0.35, weather: 'snow'
  },
  cemiterio: {
    sky: { top: '#0c1022', horizon: '#3f5a56', ground: '#1c261e', stars: 90, sun: [0.62, 0.18, 30, 'rgba(220,240,190,.6)'], sunCore: '#f2f5cf', clouds: '#34465a', hills: [['#141c1a', 0, 0.08, 16]] },
    ambient: 0x5a6a72, sunDir: [-0.5, -1, -0.5], sunColor: 0xb8d8c8, sun: 0.55, fog: [0x33463f, 16, 60], ground: 'grave', groundTint: 0xd0e0d0,
    floor: { tile: 'stone', wash: 'rgba(16,40,40,.5)', line: '#9cff5a' }, wall: 0x5a5a68, wallTile: 'stone', trim: 0x8cff48, dark: true, weather: 'mist'
  },
  fabrica: {
    sky: { top: '#1d2126', horizon: '#c8703a', ground: '#2a2623', clouds: '#4a403c', skyline: true },
    ambient: 0x74706c, sunDir: [0.5, -1, -0.4], sunColor: 0xffd0a0, sun: 0.7, fog: [0x8a5a3c, 26, 90], ground: 'metal', groundTint: 0x8a8078,
    floor: { tile: 'metal', wash: 'rgba(20,24,30,.45)', line: '#ffb81e' }, wall: 0xf2b01e, trim: 0xff5a1e, weather: 'sparks'
  },
  vulcao: {
    sky: { top: '#16060a', horizon: '#d2360e', ground: '#4a1208', stars: 30, clouds: '#5a2018', hills: [['#2a0e0c', 0, 0.2, 40], ['#180808', 0, 0.1, 24]] },
    ambient: 0x7a5650, sunDir: [0.3, -1, -0.6], sunColor: 0xffa060, sun: 0.7, fog: [0x7a200c, 28, 90], ground: 'lava', groundTint: 0xffffff, lit: false,
    floor: { tile: 'stone', wash: 'rgba(50,14,10,.55)', line: '#ff9a2e' }, wall: 0x4a342e, wallTile: 'stone', trim: 0xff6a10, dark: true, weather: 'embers'
  },
  orbita: {
    sky: { top: '#02030c', horizon: '#070a22', ground: '#02030c', stars: 900, allStars: true, nebula: ['rgba(120,40,200,.22)', 'rgba(20,110,220,.2)', 'rgba(230,60,130,.12)'] },
    ambient: 0x707896, sunDir: [-0.7, -0.8, -0.4], sunColor: 0xffffff, sun: 0.85, fog: null, ground: null,
    floor: { tile: 'hull', wash: 'rgba(10,16,50,.72)', checker: 'rgba(90,130,255,.09)', line: '#7ad0ff' }, wall: 0x9aa6c0, trim: 0x5a8cff, dark: true, shiny: 0.3
  },
  ciber: {
    sky: { top: '#02040c', horizon: '#0a4a6a', ground: '#030a14', stars: 80, gridlines: true, sun: [0.5, 0.34, 40, 'rgba(255,40,160,.7)'], sunCore: '#ff4aa8' },
    ambient: 0x5a6888, sunDir: [0.2, -1, -0.5], sunColor: 0x80f0ff, sun: 0.5, fog: [0x052436, 26, 90], ground: 'grid', groundTint: 0xffffff, lit: false,
    floor: { tile: 'grid', wash: 'rgba(4,14,34,.72)', line: '#2effb4' }, wall: 0x0c2036, trim: 0x2effb4, dark: true, weather: 'bits'
  },
  castelo: {
    sky: { top: '#12041e', horizon: '#a02848', ground: '#1a1020', stars: 120, sun: [0.5, 0.2, 38, 'rgba(255,90,90,.6)'], sunCore: '#ffb0a0', clouds: '#40183c', hills: [['#1c0c22', 0, 0.14, 24]] },
    ambient: 0x706480, sunDir: [-0.4, -1, -0.5], sunColor: 0xffb8c0, sun: 0.65, fog: [0x4a1836, 26, 90], ground: 'stone', groundTint: 0x7a6a8a,
    floor: { tile: 'stone', wash: 'rgba(90,10,40,.55)', checker: 'rgba(0,0,0,.16)', line: '#ffcf3a' }, wall: 0x6a6078, wallTile: 'stone', trim: 0xffb81e, dark: true, weather: 'embers'
  }
};

/** Cenário em volta. Devolve funções animate(t) para o que se mexe. */
export function buildProps(w, scene, id) {
  const r = seeded(id.length * 71 + 5);
  const anim = [];
  const T = n => tile(scene, n);
  const box = (x, y, z, a, b, c, t, tex, rep) => { const m = w.addBox(x, y, z, a, b, c, tex ? T(tex) : null).setTint(t); if (rep) m.setTextureRepeat(...rep); return m; };
  const cyl = (x, y, z, rad, h, t, seg = 8) => w.addCylinder(x, y, z, rad, h, null, null, seg).setTint(t);
  const cone = (x, y, z, rad, h, t, seg = 8) => w.addCone(x, y, z, rad, h, null, null, seg).setTint(t);
  const ball = (x, y, z, rad, t, seg = 8) => w.addSphere(x, y, z, rad, null, null, seg).setTint(t);
  const rock = (x, y, z, rad, t) => w.addMesh(x, y, z, 'sphere6flat').setSize(rad * 2, rad * 1.5, rad * 2).setTint(t).setRotation(0, r() * 6, 0);
  const lit = (m, g = 1) => m.setLighting(false).setGlow(g);
  // espalha em volta da quadra sem tampar a visão da câmera
  const ring = (n, fn, x0 = 8.5, x1 = 24, z0 = -26, z1 = 7) => { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; fn(s * (x0 + r() * (x1 - x0)), z0 + r() * (z1 - z0), i, s); } };
  const back = (n, fn, z0 = -36, z1 = -15) => { for (let i = 0; i < n; i++) fn(-26 + 52 * (i + 0.2 + r() * 0.6) / n, z0 + r() * (z1 - z0), i); };
  const G = -0.8;

  if (id === 'praia') {
    const sea = w.addPlane(0, G + 0.05, -52, 200, 62, T('water')).setTextureRepeat(26, 8);
    anim.push(t => sea.setTextureScroll(Math.sin(t * 0.3) * 0.1, t * 0.12));
    const palm = (x, z) => {
      const p = w.addContainer(x, G, z), lean = (r() - 0.5) * 0.5, h = 3.6 + r() * 1.8;
      for (let i = 0; i < 5; i++) p.add(cyl(lean * i * i * 0.13, h * (i + 0.5) / 5, 0, 0.24 - i * 0.02, h / 5 + 0.1, i % 2 ? 0x9a6a3a : 0x865a30, 7));
      const crown = w.addContainer(lean * 2.4, h, 0); p.add(crown);
      for (let i = 0; i < 7; i++) { const leaf = w.addContainer(0, 0, 0); leaf.rotationY = i / 7 * Math.PI * 2; leaf.add([box(0.75, 0.12, 0, 1.6, 0.07, 0.55, 0x2fae4a).setRotation(0, 0, 0.15), box(1.9, -0.18, 0, 1.2, 0.06, 0.38, 0x48c85a).setRotation(0, 0, -0.55)]); crown.add(leaf); }
      crown.add([ball(0.2, -0.15, 0.15, 0.18, 0x5a3a1c), ball(-0.2, -0.15, 0.1, 0.18, 0x5a3a1c)]);
      const ph = r() * 6; anim.push(t => { crown.rotationZ = Math.sin(t * 1.1 + ph) * 0.05; });
    };
    ring(12, (x, z) => palm(x, z), 8.5, 20, -20, 6);
    ring(6, (x, z, i) => { const c = [0xff4a5a, 0x2f8cff, 0xffd21e][i % 3]; cyl(x, G + 1.1, z, 0.06, 2.2, 0xffffff); cone(x, G + 2.4, z, 1.4, 0.7, c); box(x + 1.2, G + 0.2, z + 0.8, 0.9, 0.15, 2, i % 2 ? 0xffffff : c); }, 8, 14, -14, 6);
    ring(8, (x, z) => rock(x, G, z, 0.4 + r() * 0.6, 0xb0a08c));
    const boat = w.addContainer(-14, G + 0.4, -34); boat.add([box(0, 0, 0, 4, 0.8, 1.4, 0xffffff), box(0, 2.2, 0, 0.1, 4, 0.1, 0x8a5a2e), box(0.9, 2.2, 0, 1.6, 2.6, 0.06, 0xff4a5a)]);
    anim.push(t => { boat.x = -14 + Math.sin(t * 0.08) * 12; boat.rotationZ = Math.sin(t * 1.2) * 0.05; });
  } else if (id === 'cidade') {
    const tower = (x, z) => { const h = 7 + r() * 15, a = 3 + r() * 2.5; w.addBox(x, G + h / 2, z, a, h, a, T('windows')).setTextureRepeat(1, Math.max(1, Math.round(h / a))).setLighting(false).setTint(0xb8b0d8); if (r() < 0.6) lit(box(x, G + h + 0.1, z, a + 0.1, 0.18, a + 0.1, r() < 0.5 ? 0xff48d0 : 0x22e6ff), 0.8); };
    ring(18, (x, z) => tower(x, z), 12, 27, -30, 4); back(9, (x, z) => tower(x, z), -40, -20);
    ring(10, (x, z, i, s) => { const X = s * 8; const Z = -14 + Math.floor(i / 2) * 5; cyl(X, G + 2, Z, 0.09, 4, 0x3a3c50); box(X - s * 0.6, G + 4, Z, 1.3, 0.1, 0.2, 0x3a3c50); lit(box(X - s * 1.1, G + 3.9, Z, 0.5, 0.1, 0.3, 0xfff0b0), 1); });
    for (let i = 0; i < 6; i++) { const c = w.addContainer(0, G + 0.45, 0), s = i % 2 ? 1 : -1; c.add([box(0, 0, 0, 1.2, 0.45, 2.6, [0xe83048, 0x30a0f0, 0xf0c030][i % 3]), box(0, 0.4, -0.1, 1, 0.4, 1.3, 0x18202c), lit(box(0.35, 0.02, 1.32, 0.25, 0.14, 0.06, 0xfff6c0)), lit(box(-0.35, 0.02, 1.32, 0.25, 0.14, 0.06, 0xfff6c0))]); c.x = s * 9.9; if (s < 0) c.rotationY = Math.PI; anim.push(t => { const q = ((t * (5 + i * 0.4) + i * 11) % 60) - 46; c.z = s > 0 ? q : -32 - q; }); }
  } else if (id === 'deserto') {
    const pyr = (x, z, a) => { for (let i = 0; i < 7; i++) box(x, G + a * (0.05 + i * 0.09), z, a * (1 - i / 7), a * 0.09, a * (1 - i / 7), i === 6 ? 0xffd23a : 0xf0c078, 'sandstone', [6, 0.6]); };
    pyr(-15, -30, 15); pyr(13, -34, 19); pyr(27, -20, 11); pyr(-28, -12, 11);
    ring(10, (x, z, i, s) => { const X = s * 8.6, Z = -13 + Math.floor(i / 2) * 4.6; const h = i % 3 === 0 ? 1.7 : 3.6; cyl(X, G + h / 2, Z, 0.5, h, 0xd8a45c, 10); box(X, G + 0.15, Z, 1.4, 0.3, 1.4, 0xb87c3c); if (h > 3) box(X, G + h + 0.15, Z, 1.4, 0.35, 1.4, 0x35b8a8); });
    ring(8, (x, z) => { const c = 0x3f8a3c; cyl(x, G + 1, z, 0.28, 2, c); cyl(x + 0.55, G + 1.2, z, 0.18, 0.8, c); box(x + 0.35, G + 0.9, z, 0.5, 0.25, 0.25, c); }, 11, 22);
    for (const s of [-1, 1]) { const c = w.addContainer(s * 6.6, G, -14.5); c.add([box(0, 0.6, 0.6, 1.2, 1.2, 3, 0xe0b060), box(0, 1.9, -0.4, 1, 1.5, 1, 0xe0b060), box(0, 2.4, -0.4, 1.6, 0.9, 0.8, 0x2256c8), ball(0, 2.55, 0, 0.5, 0xf0c070), box(-0.35, 0.2, 2.2, 0.35, 0.35, 1, 0xe0b060), box(0.35, 0.2, 2.2, 0.35, 0.35, 1, 0xe0b060)]); }
  } else if (id === 'gelo') {
    const pine = (x, z) => { const s = 0.8 + r() * 0.8; cyl(x, G + 0.4 * s, z, 0.2 * s, 0.8 * s, 0x6a4a30); for (let i = 0; i < 3; i++) { cone(x, G + (1.3 + i * 0.85) * s, z, (1.25 - i * 0.3) * s, 1.3 * s, 0x2a7a68); cone(x, G + (1.62 + i * 0.85) * s, z, (0.85 - i * 0.22) * s, 0.75 * s, 0xf4fbff); } };
    ring(18, (x, z) => pine(x, z), 9, 24);
    back(8, (x, z) => cone(x, G + 4, z - 6, 5 + r() * 3, 9 + r() * 6, 0xb8dcf6, 5));
    ring(10, (x, z) => { const m = w.addMesh(x, G + 0.8, z, 'cone5flat').setSize(1.2, 2 + r() * 2, 1.2).setTint(0x8ce0ff); m.setReflection(0.35); }, 8, 13);
    const igloo = w.addContainer(9.5, G, -9); igloo.add([ball(0, 0, 0, 2.2, 0xf0f8ff, 12), cyl(-1.6, 0.5, 1.6, 0.8, 1.6, 0xdceefa).setRotation(Math.PI / 2, 0, 0.7), cyl(-2.0, 0.4, 2.05, 0.55, 1.3, 0x1c3a5a).setRotation(Math.PI / 2, 0, 0.7)]);
    const man = w.addContainer(-8.8, G, -6); man.add([ball(0, 0.7, 0, 0.9, 0xffffff, 10), ball(0, 1.9, 0, 0.65, 0xffffff, 10), ball(0, 2.8, 0, 0.45, 0xffffff, 10), cone(0, 2.8, 0.6, 0.1, 0.5, 0xff8a1e).setRotation(Math.PI / 2, 0, 0), cyl(0, 3.3, 0, 0.36, 0.5, 0x1a1a24), cyl(0, 3.1, 0, 0.55, 0.08, 0x1a1a24), ball(-0.15, 2.92, 0.4, 0.06, 0x101010), ball(0.15, 2.92, 0.4, 0.06, 0x101010)]);
  } else if (id === 'cemiterio') {
    ring(26, (x, z, i) => { const m = i % 3; const g = w.addContainer(x, G, z); g.rotationZ = (r() - 0.5) * 0.25; g.rotationY = (r() - 0.5) * 0.5; if (m === 0) g.add([box(0, 0.8, 0, 0.25, 1.7, 0.25, 0x8a8c98), box(0, 1.1, 0, 0.95, 0.25, 0.25, 0x8a8c98)]); else g.add([box(0, 0.55, 0, 0.95, 1.1, 0.28, 0x787c8a), cyl(0, 1.1, 0, 0.475, 0.28, 0x787c8a, 12).setRotation(Math.PI / 2, 0, 0)]); }, 7.6, 18, -20, 6);
    ring(10, (x, z) => { const t = w.addContainer(x, G, z); t.rotationY = r() * 6; t.add(cyl(0, 1.7, 0, 0.3, 3.4, 0x2a2224, 6)); for (let i = 0; i < 5; i++) { const b = w.addContainer(0, 1.8 + i * 0.4, 0); b.rotationY = i * 1.4; b.add([box(0.7, 0.4, 0, 1.5, 0.14, 0.14, 0x2a2224).setRotation(0, 0, 0.55), box(1.45, 1.05, 0, 0.9, 0.09, 0.09, 0x2a2224).setRotation(0, 0, 1)]); t.add(b); } }, 9, 22);
    ring(10, (x, z, i, s) => { const X = s * 7.2, Z = -12 + Math.floor(i / 2) * 4.5; cyl(X, G + 0.8, Z, 0.07, 1.6, 0x18181c); const f = lit(ball(X, G + 1.75, Z, 0.2, 0x8cff48), 1); const p = r() * 6; anim.push(t => f.setGlow(0.7 + Math.sin(t * 7 + p) * 0.3)); });
    const m = w.addContainer(10, G, -17); m.add([box(0, 2, 0, 5, 4, 4, 0x4a4858, 'stone', [3, 2]), cone(0, 5.1, 0, 4.2, 2.4, 0x2a2430, 4).setRotation(0, 0.785, 0), box(0, 1.2, 2.05, 1.4, 2.4, 0.1, 0x0c0c10), lit(box(-1.6, 2.6, 2.05, 0.6, 0.8, 0.08, 0xffb030)), lit(box(1.6, 2.6, 2.05, 0.6, 0.8, 0.08, 0xffb030))]);
  } else if (id === 'fabrica') {
    back(6, (x, z) => { const h = 8 + r() * 7; cyl(x, G + h / 2, z, 1.2, h, 0x7a4a3c, 10); cyl(x, G + h - 0.5, z, 1.28, 0.6, 0xf0f0f0, 10); w.addParticles(x, G + h, z, 'smoke', { frequency: 420, lifespan: 5200, speed: { min: 0.8, max: 1.4 }, spread: 12, size: { start: 1.6, end: 5 }, tint: { start: 0x6a5a54, end: 0x3a3230 }, alpha: { start: 0.55, end: 0 }, maxParticles: 16 }); });
    ring(12, (x, z, i) => { box(x, G + 1.2, z, 2.4, 2.4, 2.4, i % 3 ? 0xa86a38 : 0x3a78a8, 'metal', [2, 2]); if (r() < 0.5) box(x + 0.2, G + 3.3, z, 1.8, 1.8, 1.8, 0xb88a48, 'metal', [2, 2]); }, 9.5, 18);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) cyl(s * (8 + i * 0.6), G + 0.5 + i * 0.7, -6, 0.28, 30, [0x8a929e, 0xb85a30, 0x4a8a6a][i], 8).setRotation(Math.PI / 2, 0, 0); }
    for (const [x, z, a, d] of [[-10, -15, 2.4, 1], [-6.4, -16, 1.6, -1.5], [9.5, -15.4, 2.8, -0.8]]) { const g = w.addContainer(x, 3, z); g.add(cyl(0, 0, 0, a, 0.5, 0x9aa2ae, 16).setRotation(Math.PI / 2, 0, 0)); for (let i = 0; i < 10; i++) { const q = i / 10 * Math.PI * 2; g.add(box(Math.cos(q) * a * 1.08, Math.sin(q) * a * 1.08, 0, a * 0.32, a * 0.32, 0.5, 0x9aa2ae).setRotation(0, 0, q)); } g.add(cyl(0, 0, 0.1, a * 0.3, 0.6, 0x3a3e48).setRotation(Math.PI / 2, 0, 0)); anim.push(t => { g.rotationZ = t * 0.7 * d; }); }
  } else if (id === 'vulcao') {
    const v = w.createLathe('volcano', [16, 0, 9, 6, 5.5, 12, 4, 16, 3, 15], 12, false);
    w.addMesh(0, G - 1, -42, v).setTint(0x3a1c18); lit(cyl(0, G + 14.4, -42, 3.6, 0.6, 0xff7a18, 12), 1);
    for (const a of [-0.35, 0.1, 0.45]) lit(box(Math.sin(a) * 6.5, 8, -42 + Math.cos(a) * 6.5, 0.8, 11, 0.4, 0xff5a10), 0.8).setRotation(-0.52, a, 0);
    w.addParticles(0, 15, -42, 'smoke', { frequency: 160, lifespan: 5000, speed: { min: 2, max: 4 }, spread: 18, size: { start: 3, end: 10 }, tint: { start: 0xff6a20, end: 0x2a1a18 }, alpha: { start: 0.7, end: 0 }, maxParticles: 36 });
    ring(26, (x, z) => { const s = 0.7 + r() * 1.7; rock(x, G + s * 0.2, z, s, 0x3c2624); }, 7.8, 22, -24, 7);
    ring(12, (x, z) => w.addMesh(x, G + 1.5, z, 'cone5flat').setSize(1.6, 3 + r() * 3, 1.6).setTint(0x2c1816), 9, 20);
  } else if (id === 'orbita') {
    const planet = ball(-22, -6, -46, 13, 0xffffff, 24); planet.setTexture(T('water')).setTint(0x8ab8ff); anim.push(t => { planet.rotationY = t * 0.03; });
    const sat = w.addContainer(20, 9, -38); sat.add([ball(0, 0, 0, 4, 0xe8b070, 20), cyl(0, 0, 0, 7.2, 0.12, 0xd8c0a0, 32)]); sat.setRotation(0.4, 0, 0.3);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = w.addContainer(s * 11, -1 - i * 0.2, -11 + i * 8); p.add([box(0, 0, 0, 6, 0.12, 2.6, 0x2a4ab8, 'grid', [5, 2]).setReflection(0.3), box(-s * 3.6, 0, 0, 1.8, 0.25, 0.25, 0xb8c0d0)]); p.rotationZ = s * 0.12; }
    ring(22, (x, z) => { const m = rock(x, -6 + r() * 12, z - 6, 0.3 + r() * 0.9, 0x7a7484); const k = r() + 0.2; anim.push(t => { m.rotationX = t * k * 0.4; m.rotationY = t * k * 0.3; }); }, 11, 26, -30, 0);
    box(0, -1.6, 0, 6, 1.6, 16, 0x7a8498, 'hull', [3, 6]);
    for (const s of [-1, 1]) lit(cyl(s * 2, -2.6, 0, 0.8, 0.5, 0x40a0ff), 1);
  } else if (id === 'ciber') {
    ring(30, (x, z, i) => { const h = 1 + r() * 7; const c = i % 3 === 0 ? 0xff3cd2 : 0x2effb4; const m = box(x, G + h / 2, z, 1.3, h, 1.3, 0x08182c); const cap = lit(box(x, G + h + 0.05, z, 1.35, 0.12, 1.35, c), 0.8); const p = r() * 6; anim.push(t => { const y = Math.sin(t * 0.8 + p) * 0.5; m.y = G + h / 2 + y; cap.y = G + h + 0.05 + y; }); }, 8.5, 24, -28, 5);
    for (let i = 0; i < 4; i++) { const f = w.addContainer(0, 5 + i * 0.2, -18 - i * 5); const a = 7 + i * 2; const c = [0x2ee6ff, 0xff3cd2, 0x2effb4, 0xff9a1e][i]; for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2; f.add(lit(box(Math.cos(q) * a, Math.sin(q) * a, 0, k % 2 ? a * 2 : 0.18, k % 2 ? 0.18 : a * 2, 0.18, c), 0.7)); } anim.push(t => { f.rotationZ = t * 0.15 * (i % 2 ? 1 : -1) + i * 0.4; }); }
  } else if (id === 'castelo') {
    const tw = (x, z, h, a) => { w.addCylinder(x, G + h / 2, z, a, h, T('stone'), null, 10).setTextureRepeat(4, Math.round(h / 2)).setTint(0xb0a0c8); cone(x, G + h + 1.6, z, a * 1.35, 3.2, 0x8a1430, 10); lit(box(x, G + h * 0.72, z + a, 0.5, 1, 0.15, 0xffb030), 0.8); };
    tw(-9.5, -17, 11, 1.8); tw(9.5, -17, 11, 1.8); tw(-17, -22, 15, 2.2); tw(17, -22, 15, 2.2); tw(0, -30, 21, 3.2); tw(-13, -3, 7, 1.4); tw(13, -3, 7, 1.4);
    box(0, G + 3, -20, 34, 6, 1.5, 0xa090b8, 'stone', [10, 2]); for (let i = -8; i <= 8; i++) box(i * 2, G + 6.5, -20, 1, 1, 1.5, 0xa090b8, 'stone', [0.5, 0.5]);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const X = s * 7.6, Z = -11 + i * 4.4; cyl(X, G + 1.2, Z, 0.14, 2.4, 0x3a3040); cyl(X, G + 2.45, Z, 0.4, 0.3, 0x3a3040); w.addParticles(X, G + 2.7, Z, 'dot', { frequency: 60, lifespan: { min: 300, max: 600 }, speed: { min: 1, max: 2 }, spread: 14, size: { start: 0.9, end: 0.1 }, tint: { start: 0xffd060, end: 0xff2a00 }, blendMode: 'ADD', maxParticles: 14 }); if (i % 2) { box(X + s * 1.6, G + 3, Z, 0.1, 6, 0.1, 0x3a3040); const f = box(X + s * 2.2, G + 5, Z, 1.2, 1.8, 0.05, 0xb01838); anim.push(t => { f.rotationY = Math.sin(t * 2 + i) * 0.3; }); } }
  }
  return anim;
}

export function buildWeather(w, kind) {
  const zone = { x: 30, y: 0.1, z: 34 };
  const add = (y, tex, c) => w.addParticles(0, y, -5, tex, { zone, ...c });
  if (kind === 'snow') add(11, 'dot', { frequency: 28, lifespan: 6500, speed: { min: 0.2, max: 0.6 }, gravityY: -0.45, size: 0.2, scale: { min: 0.6, max: 1.5 }, alpha: { start: 1, end: 0.7 }, maxParticles: 260 });
  if (kind === 'embers') add(-0.8, 'dot', { frequency: 55, lifespan: 4500, speed: { min: 0.8, max: 2 }, spread: 25, size: { start: 0.22, end: 0.05 }, tint: { start: 0xffb040, end: 0xff2a00 }, blendMode: 'ADD', maxParticles: 100 });
  if (kind === 'sparks') add(-0.5, 'dot', { frequency: 170, lifespan: 2200, speed: { min: 1, max: 3 }, spread: 40, gravityY: -1, size: { start: 0.18, end: 0.04 }, tint: { start: 0xffe080, end: 0xff6010 }, blendMode: 'ADD', maxParticles: 30 });
  if (kind === 'bits') add(-0.6, 'shard', { frequency: 90, lifespan: 5000, speed: { min: 0.8, max: 1.8 }, spread: 4, size: 0.12, tint: { start: 0x2effb4, end: 0x2ee6ff }, blendMode: 'ADD', maxParticles: 70 });
  if (kind === 'mist') w.addParticles(0, -0.4, -6, 'smoke', { zone: { x: 34, y: 0.3, z: 26 }, frequency: 260, lifespan: 7000, speed: 0.25, size: { start: 4, end: 7 }, tint: 0x9ab8a8, alpha: { start: 0.2, end: 0 }, maxParticles: 34 });
}
