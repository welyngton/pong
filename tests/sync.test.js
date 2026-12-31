import test from 'node:test';
import assert from 'node:assert/strict';
import { PHASES } from '../src/data/phases.js';
import { Match, STEP, halfWidthAt } from '../src/sim/match.js';
import { versusPhase, rotatePhase, HostSync, GuestSync } from '../src/net/sync.js';

function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Joga uma partida inteira com atraso, variação e perda de pacotes. As duas pontas são robôs que só veem a própria tela. */
function play(phase, { delay, jitter, loss, rate, seed, silence }) {
  const rand = rng(seed), vs = versusPhase(phase), wire = [];
  let now = 0;
  const post = (to) => (msg) => { if (rand() >= loss) wire.push([now + delay + rand() * jitter, to, JSON.stringify(msg)]); };
  const seen = { host: [], guest: [] };
  let H, G;
  const host = new Match(vs, { rng: rng(seed + 1), versus: true, onEvent: (t, d) => { H?.onEvent(t, d); seen.host.push([t, d]); } });
  const guest = new Match(rotatePhase(vs), { rng: rng(seed + 2), versus: true, mirror: true, onEvent: (t, d) => G?.onEvent(t, d) });
  H = new HostSync({ match: host, send: post('guest'), now: () => now, rate: () => rate });
  G = new GuestSync({ match: guest, send: post('host'), now: () => now, rate: () => rate, emit: (t, d) => seen.guest.push([t, d]) });
  const aim = [0, 0], bot = (m, k) => {
    const b = m.balls.filter(q => q.vz > 0 && !q.held).sort((a, c) => c.z - a.z)[0];
    if (b) aim[k] += Math.max(-0.35, Math.min(0.35, b.x - aim[k]));
    m.setPlayerTarget(aim[k]);
    if (rand() < 0.02) k ? guest.paddles[0].meter >= 1 && G.act() : m.action();
  };
  let end = Infinity;
  for (; now < 900000 && now < end; now += 1000 / 60) {
    const due = wire.filter(w => w[0] <= now);
    for (const w of due) { wire.splice(wire.indexOf(w), 1); (w[1] === 'guest' ? G : H).receive(JSON.parse(w[2])); }
    if (silence && now > silence[0] && now < silence[1]) { H.tick(1 / 60); continue; }
    bot(host, 0); bot(guest, 1);
    H.tick(1 / 60); G.tick(1 / 60);
    if (host.state === 'over' && end === Infinity) end = now + 3000;
  }
  return { host, guest, seen, H, G };
}
const count = (list, type, f = () => true) => list.filter(([t, d]) => t === type && f(d)).length;

test('girar a quadra duas vezes devolve a mesma quadra', () => {
  for (const p of PHASES) {
    const a = new Match(versusPhase(p), { versus: true }), b = new Match(rotatePhase(rotatePhase(versusPhase(p))), { versus: true });
    for (let i = 0; i < 500; i++) { a.step(STEP); b.step(STEP); }
    a.obstacles.forEach((o, i) => assert.ok(Math.hypot(o.x - b.obstacles[i].x, o.z - b.obstacles[i].z) < 1e-6));
    for (let z = -9; z <= 9; z++) assert.equal(halfWidthAt(a.phase.shape, z), halfWidthAt(b.phase.shape, z));
  }
});

const NETS = {
  'direta': { delay: 25, jitter: 10, loss: 0.01, rate: 30 },
  'pelo Supabase': { delay: 70, jitter: 30, loss: 0.01, rate: 10 },
  'ruim': { delay: 110, jitter: 60, loss: 0.08, rate: 10 }
};
for (const [name, net] of Object.entries(NETS)) {
  test(`conexão ${name}: os dois lados veem a mesma partida nas 10 fases`, () => {
    let kept = 0, claimed = 0;
    PHASES.forEach((phase, i) => {
      const { host, guest, seen } = play(phase, { ...net, seed: 50 + i });
      assert.equal(host.state, 'over', phase.id);
      assert.equal(guest.state, 'over', phase.id);
      assert.deepEqual(guest.score, [host.score[1], host.score[0]]);
      assert.equal(guest.winner, 1 - host.winner);
      assert.equal(guest.points, host.tally[1].points);
      assert.deepEqual(guest.stats, host.tally[1].stats);
      for (const t of ['goal', 'pickup', 'super', 'over', 'break']) assert.equal(count(seen.guest, t), count(seen.host, t), `${phase.id}: ${t}`);
      claimed += count(seen.guest, 'hit', d => d.side === 1);
      kept += count(seen.host, 'hit', d => d.side === -1);
    });
    // Quase toda batida que o convidado viu na tela dele valeu na partida.
    assert.ok(Math.min(kept, claimed) / Math.max(kept, claimed) > 0.9, `valeram ${kept} de ${claimed}`);
    console.log(`# ${name}: ${kept} batidas valeram, ${claimed} vistas`);
  });
}

test('se o convidado some, a partida congela e depois continua', () => {
  const { host, guest } = play(PHASES[0], { ...NETS.direta, seed: 9, silence: [5000, 15000] });
  assert.equal(host.state, 'over');
  assert.deepEqual(guest.score, [host.score[1], host.score[0]]);
});

test('no modo contra a máquina só o jogador soma pontos', () => {
  const m = new Match(PHASES[0], { rng: rng(3), playerAI: { speed: 13, error: 1.25, react: 0.25, aim: 0.45 } });
  while (m.state !== 'over') m.step(STEP);
  assert.equal(m.tally[1].points, 0);
  assert.ok(m.points > 0);
});
