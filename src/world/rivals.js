// Os dez rivais, montados com formas simples. Todos olham para +z (para o jogador).
export function buildRival(w, kind) {
  const root = w.addContainer(0, 0, 0);
  const body = w.addContainer(0, 0, 0);
  root.add(body);
  const parts = { body };
  const put = (m, tint, parent = body) => { if (tint !== undefined) m.setTint(tint); parent.add(m); return m; };
  const box = (x, y, z, a, b, c, t, p) => put(w.addBox(x, y, z, a, b, c), t, p);
  const ball = (x, y, z, r, t, p, seg = 12) => put(w.addSphere(x, y, z, r, null, null, seg), t, p);
  const cyl = (x, y, z, r, h, t, p, seg = 12) => put(w.addCylinder(x, y, z, r, h, null, null, seg), t, p);
  const cone = (x, y, z, r, h, t, p, seg = 10) => put(w.addCone(x, y, z, r, h, null, null, seg), t, p);
  const eyes = (x, y, z, r, white = 0xffffff, pupil = 0x101018, p = body) => {
    for (const s of [-1, 1]) { ball(s * x, y, z, r, white, p, 10); ball(s * x * 0.94, y, z + r * 0.72, r * 0.5, pupil, p, 8); }
  };
  const glow = (m, a = 1) => m.setLighting(false).setGlow(a);
  const arm = (s, x, y) => { const a = w.addContainer(s * x, y, 0); body.add(a); (parts.arms ||= []).push(a); return a; };

  switch (kind) {
    case 'crab': {
      const shell = ball(0, 0.95, 0, 0.95, 0xf0462e); shell.setScale(1.35, 0.75, 0.95);
      ball(0, 0.75, 0.25, 0.75, 0xffb48c).setScale(1.2, 0.55, 0.95);
      for (const s of [-1, 1]) {
        cyl(s * 0.4, 1.75, 0.2, 0.07, 0.6, 0xf0462e);
        const a = arm(s, 1.25, 1.0);
        cyl(s * 0.2, 0.25, 0.1, 0.13, 0.7, 0xd93520, a).setRotation(0, 0, -s * 0.7);
        ball(s * 0.55, 0.7, 0.1, 0.42, 0xff5a38, a).setScale(0.85, 1.15, 0.7);
        cone(s * 0.38, 1.25, 0.1, 0.16, 0.5, 0xff5a38, a); cone(s * 0.74, 1.25, 0.1, 0.16, 0.5, 0xff5a38, a);
        for (let i = 0; i < 3; i++) cyl(s * (0.7 + i * 0.25), 0.3, -0.3 + i * 0.25, 0.08, 0.75, 0xd93520).setRotation(0, 0, s * 0.6);
      }
      eyes(0.4, 2.1, 0.22, 0.24);
      box(0, 0.8, 0.98, 0.6, 0.08, 0.1, 0x6e1408);
      break;
    }
    case 'dj': {
      box(0, 1.0, 0, 1.7, 1.3, 0.8, 0x5a62a0);
      for (const s of [-1, 1]) {
        const c = cyl(s * 0.45, 0.95, 0.42, 0.33, 0.1, 0x111118); c.setRotation(Math.PI / 2, 0, 0);
        const c2 = cyl(s * 0.45, 0.95, 0.47, 0.17, 0.1, 0xff3cc8); c2.setRotation(Math.PI / 2, 0, 0); glow(c2);
        const a = arm(s, 0.95, 1.35); cyl(s * 0.12, -0.35, 0.1, 0.13, 0.9, 0x8a92b8, a); ball(s * 0.12, -0.85, 0.1, 0.2, 0x22e0ff, a);
        cyl(s * 0.72, 2.2, 0, 0.3, 0.2, 0xff3cc8).setRotation(0, 0, Math.PI / 2);
      }
      box(0, 2.15, 0, 1.2, 0.85, 0.8, 0x8a92b8);
      glow(box(0, 2.2, 0.41, 0.95, 0.28, 0.06, 0x22f0ff), 0.8);
      const band = box(0, 2.72, 0, 1.5, 0.1, 0.25, 0x22263a); band.name = 'band';
      cyl(0, 0.2, 0, 0.6, 0.35, 0x22263a);
      break;
    }
    case 'mummy': {
      cyl(0, 0.75, 0, 0.55, 1.5, 0xe6dcb8);
      ball(0, 1.95, 0, 0.62, 0xefe6c6);
      for (let i = 0; i < 5; i++) cyl(0, 0.2 + i * 0.3, 0, 0.58, 0.07, 0xb9a878).setRotation(0.12 * (i % 2 ? 1 : -1), 0, 0.1 * (i % 2 ? -1 : 1));
      box(0, 2.0, 0.48, 0.95, 0.2, 0.25, 0x2a2016);
      for (const s of [-1, 1]) { glow(ball(s * 0.24, 2.0, 0.6, 0.09, 0xffe23c)); const a = arm(s, 0.6, 1.3); cyl(s * 0.1, 0, 0.45, 0.15, 0.95, 0xe6dcb8, a).setRotation(Math.PI / 2, 0, 0); box(s * 0.68, 1.75, -0.12, 0.28, 1.15, 0.55, 0x2256c8); }
      box(0, 2.5, -0.05, 1.35, 0.35, 0.95, 0xf2b92c); cone(0, 2.8, 0.35, 0.1, 0.4, 0xf2b92c);
      break;
    }
    case 'penguin': {
      ball(0, 1.05, 0, 0.95, 0x1a2338).setScale(1, 1.15, 0.9);
      ball(0, 0.95, 0.22, 0.78, 0xffffff).setScale(0.95, 1.1, 0.9);
      ball(0, 2.15, 0, 0.62, 0x1a2338);
      ball(0, 2.08, 0.2, 0.48, 0xffffff);
      eyes(0.2, 2.25, 0.55, 0.13);
      cone(0, 2.05, 0.8, 0.16, 0.4, 0xff9a1e).setRotation(Math.PI / 2, 0, 0);
      cyl(0, 1.68, 0, 0.62, 0.2, 0xe2283c); box(0.35, 1.35, 0.72, 0.22, 0.6, 0.1, 0xe2283c);
      for (const s of [-1, 1]) { const a = arm(s, 0.9, 1.4); ball(s * 0.1, -0.3, 0, 0.5, 0x1a2338, a).setScale(0.3, 1.1, 0.7); box(s * 0.4, 0.06, 0.45, 0.5, 0.12, 0.7, 0xff9a1e); }
      break;
    }
    case 'pumpkin': {
      cone(0, 0.8, 0, 0.9, 1.6, 0x6a40a0);
      const head = ball(0, 2.0, 0, 0.88, 0xf57f17, body, 10); head.setScale(1.15, 0.88, 1);
      cyl(0, 2.85, 0, 0.1, 0.35, 0x4a7a2a).setRotation(0, 0, 0.3);
      for (const s of [-1, 1]) {
        glow(cone(s * 0.36, 2.2, 0.82, 0.18, 0.3, 0xffe84a, body, 4), 1);
        const a = arm(s, 0.7, 1.3); cyl(s * 0.25, 0.1, 0, 0.08, 0.9, 0x6a40a0, a).setRotation(0, 0, -s * 0.9); ball(s * 0.65, 0.35, 0, 0.17, 0xf57f17, a);
      }
      glow(box(0, 1.75, 0.86, 0.8, 0.13, 0.12, 0xffe84a), 1);
      for (const x of [-0.22, 0.05, 0.28]) box(x, 1.81, 0.9, 0.11, 0.1, 0.12, 0xf57f17);
      break;
    }
    case 'welder': {
      box(0, 0.95, 0, 1.6, 1.4, 1.0, 0xf2b01e); box(0, 0.95, 0.52, 1.0, 0.7, 0.08, 0x2a2c33);
      for (let i = -2; i <= 2; i++) box(i * 0.32, 0.42, 0.52, 0.14, 0.2, 0.06, i % 2 ? 0x1a1a1e : 0xffffff);
      cyl(0, 1.75, 0, 0.3, 0.25, 0x50545e);
      box(0, 2.2, 0, 1.0, 0.75, 0.85, 0x7a828f);
      const eye = cyl(0, 2.22, 0.46, 0.26, 0.12, 0xff3020); eye.setRotation(Math.PI / 2, 0, 0); glow(eye);
      cyl(0.32, 2.85, 0, 0.04, 0.6, 0x50545e); glow(ball(0.32, 3.18, 0, 0.1, 0xff3020));
      for (const s of [-1, 1]) { cyl(s * 0.55, 0.15, 0, 0.35, 0.5, 0x2a2c33).setRotation(0, 0, Math.PI / 2); const a = arm(s, 1.0, 1.4); cyl(s * 0.15, -0.1, 0.2, 0.16, 0.9, 0x7a828f, a).setRotation(0.9, 0, 0); if (s > 0) glow(cone(s * 0.15, -0.35, 0.75, 0.14, 0.4, 0x7ff0ff, a), 1).setRotation(Math.PI / 2, 0, 0); else box(s * 0.15, -0.35, 0.65, 0.4, 0.3, 0.3, 0xf2b01e, a); }
      break;
    }
    case 'golem': {
      const rock = (x, y, z, r, t, p = body) => { const m = w.addMesh(x, y, z, 'sphere6flat').setSize(r * 2, r * 2, r * 2); m.setTint(t); p.add(m); return m; };
      rock(0, 1.0, 0, 1.05, 0x8a5c4c).setScale(1.2, 1, 0.9); rock(0, 2.15, 0.1, 0.62, 0xa06c58);
      for (const s of [-1, 1]) { glow(ball(s * 0.24, 2.25, 0.62, 0.12, 0xffb020)); const a = arm(s, 1.25, 1.5); rock(s * 0.1, 0, 0, 0.45, 0xa06c58, a); rock(s * 0.3, -0.75, 0.2, 0.55, 0x8a5c4c, a); rock(s * 0.55, 0.1, 0, 0.45, 0x6a4438); }
      glow(box(0, 1.95, 0.62, 0.5, 0.1, 0.12, 0xff6a10)); glow(box(0.1, 1.15, 0.86, 0.12, 0.7, 0.14, 0xff6a10)).setRotation(0, 0, 0.4); glow(box(-0.25, 0.9, 0.86, 0.1, 0.5, 0.14, 0xff6a10)).setRotation(0, 0, -0.7);
      break;
    }
    case 'alien': {
      const saucer = ball(0, 0.75, 0, 1.4, 0xb8c4d8, body, 16); saucer.setScale(1, 0.32, 1); saucer.setReflection(0.5);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; glow(ball(Math.cos(a) * 1.25, 0.72, Math.sin(a) * 1.25, 0.11, i % 2 ? 0xff40d0 : 0x40ffd0)); }
      ball(0, 1.95, 0, 0.62, 0x6fe04a).setScale(1.15, 1.05, 0.95); cyl(0, 1.25, 0, 0.22, 0.6, 0x57b83a);
      for (const s of [-1, 1]) { ball(s * 0.27, 2.0, 0.46, 0.22, 0x0a0a14).setScale(0.8, 1.25, 0.6); ball(s * 0.22, 2.1, 0.6, 0.05, 0xffffff); cyl(s * 0.3, 2.75, 0, 0.03, 0.5, 0x57b83a).setRotation(0, 0, -s * 0.3); glow(ball(s * 0.38, 3.0, 0, 0.1, 0xff40d0)); const a = arm(s, 0.35, 1.3); cyl(s * 0.35, 0.05, 0.1, 0.07, 0.8, 0x57b83a, a).setRotation(0, 0, -s * 1.1); }
      box(0, 1.62, 0.55, 0.25, 0.05, 0.08, 0x1c5a10);
      break;
    }
    case 'virus': {
      const core = w.addMesh(0, 1.5, 0, 'sphere6flat').setSize(1.7, 1.7, 1.7); core.setTint(0x7030c8); body.add(core); core.setReflection(0.4);
      parts.spinner = w.addContainer(0, 1.5, 0); body.add(parts.spinner);
      for (let i = 0; i < 12; i++) { const y = 1 - 2 * (i + 0.5) / 12, q = Math.sqrt(1 - y * y), a = i * 2.4; const s = glow(box(Math.cos(a) * q * 1.05, y * 1.05, Math.sin(a) * q * 1.05, 0.2, 0.2, 0.2, i % 2 ? 0xff2a6a : 0x30ffb0), 0.8); s.setRotation(a, y, 0); parts.spinner.add(s); }
      for (const s of [-1, 1]) { glow(box(s * 0.3, 1.65, 0.78, 0.26, 0.26, 0.12, 0xff2a4a)).setRotation(0, 0, s * 0.35); const a = arm(s, 1.2, 1.4); glow(box(s * 0.2, 0, 0, 0.35, 0.35, 0.35, 0x30ffb0, a), 0.5); }
      for (let i = -2; i <= 2; i++) glow(box(i * 0.16, 1.25 + (i % 2 ? 0.05 : -0.05), 0.8, 0.12, 0.12, 0.1, 0xffffff), 0.5);
      break;
    }
    case 'king': {
      cone(0, 1.0, -0.1, 1.35, 2.1, 0xa01228); cyl(0, 0.12, -0.1, 1.38, 0.24, 0xfff4e0);
      box(0, 1.15, 0.45, 0.35, 1.5, 0.5, 0xf2c12e);
      ball(0, 2.3, 0, 0.75, 0xe8b088); cyl(0, 1.75, 0, 0.8, 0.3, 0xfff4e0);
      eyes(0.26, 2.42, 0.6, 0.17); for (const s of [-1, 1]) box(s * 0.28, 2.66, 0.68, 0.4, 0.1, 0.12, 0x4a2a18).setRotation(0, 0, s * 0.4);
      ball(0, 2.22, 0.75, 0.15, 0xf08a70);
      ball(-0.25, 2.02, 0.65, 0.2, 0x4a2a18).setScale(1.5, 0.6, 0.7); ball(0.25, 2.02, 0.65, 0.2, 0x4a2a18).setScale(1.5, 0.6, 0.7);
      cyl(0, 3.0, 0, 0.62, 0.35, 0xffcf2e).setReflection(0.4);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.52; cone(Math.sin(a) * 0.52, 3.38, Math.cos(a) * 0.52, 0.16, 0.5, 0xffcf2e); glow(ball(Math.sin(a) * 0.62, 3.0, Math.cos(a) * 0.62, 0.08, i % 2 ? 0xff2040 : 0x30a0ff), 0.6); }
      for (const s of [-1, 1]) { const a = arm(s, 0.95, 1.6); cyl(s * 0.2, -0.2, 0.2, 0.2, 0.9, 0xa01228, a).setRotation(0.6, 0, -s * 0.4); ball(s * 0.35, -0.55, 0.45, 0.24, 0xffffff, a); if (s > 0) { cyl(0.35, 0.0, 0.5, 0.06, 2.0, 0xffcf2e, a); glow(ball(0.35, 1.1, 0.5, 0.24, 0xc040ff, a)); } }
      break;
    }
  }
  root.parts = parts;
  return root;
}
