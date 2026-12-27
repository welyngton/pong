import test from 'node:test';
import assert from 'node:assert/strict';
import { PHASES } from '../src/data/phases.js';
import { POWERUPS, POWERUP_KEYS } from '../src/data/powerups.js';
import { Match, STEP, L, BALL_R, halfWidthAt, starsFor } from '../src/sim/match.js';

export function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const HUMAN = { speed: 13, error: 1.25, react: 0.25, aim: 0.45, super: true };

test('são 10 fases, todas com mapa, rival e tema diferentes', () => {
  assert.equal(PHASES.length, 10);
  assert.equal(new Set(PHASES.map(p => p.id)).size, 10);
  assert.equal(new Set(PHASES.map(p => p.rival.kind)).size, 10);
  const maps = PHASES.map(p => JSON.stringify([p.shape, p.obstacles, p.zones, p.wrap, p.slide]));
  assert.equal(new Set(maps).size, 10);
});

test('todo bônus existe e aparece em alguma fase', () => {
  for (const p of PHASES) for (const k of p.powers) assert.ok(POWERUPS[k], k);
  const used = new Set(PHASES.flatMap(p => p.powers));
  assert.deepEqual([...used].sort(), [...POWERUP_KEYS].sort());
});

for (const [i, phase] of PHASES.entries()) {
  test(`fase ${i + 1} (${phase.id}): partidas terminam e a bola nunca escapa`, () => {
    let wins = 0, total = 0;
    const N = 30;
    for (let s = 0; s < N; s++) {
      const m = new Match(phase, { rng: rng(s * 77 + i), playerAI: HUMAN });
      while (m.state !== 'over' && m.time < 900) {
        m.step(STEP);
        for (const b of m.balls) {
          assert.ok(Number.isFinite(b.x + b.z + b.vx + b.vz), 'posição inválida');
          assert.ok(Math.abs(b.x) <= halfWidthAt(phase.shape, b.z) + 0.75, `fora da quadra: ${b.x}, ${b.z}`);
          assert.ok(Math.abs(b.z) <= L + 1);
        }
      }
      assert.equal(m.state, 'over', 'partida não terminou');
      assert.ok(Math.max(...m.score) >= phase.points);
      total += m.time; wins += m.winner === 0;
    }
    console.log(`  ${phase.id}: jogador simulado vence ${Math.round(wins / N * 100)}%, ${Math.round(total / N)} s por partida`);
  });
}

function quiet(phase = PHASES[0]) {
  const m = new Match(phase, { rng: rng(1) });
  m.pickupTimer = 1e9; m.spellTimer = 1e9;
  return m;
}

test('cada bônus faz o que promete', () => {
  const m = quiet();
  m.launch();
  const [me, foe] = m.paddles;
  for (const k of ['big', 'magnet', 'slow', 'curve', 'ghost', 'laser']) { m.applyPower(k, 1); assert.ok(me.fx[k] > 0, k); }
  for (const k of ['ice', 'shrink']) { m.applyPower(k, 1); assert.ok(foe.fx[k] > 0, k); }
  m.applyPower('coins', 1); assert.equal(m.coins, 15);
  m.applyPower('coins', -1); assert.equal(m.coins, 15);
  m.applyPower('shield', 1); assert.ok(me.shield);
  m.applyPower('multi', 1); assert.equal(m.balls.length, 3);
  m.applyPower('fire', 1); assert.ok(m.balls.some(b => b.fire));
});

test('gol com bola de fogo vale 2 e o escudo salva um gol', () => {
  const m = quiet();
  m.launch();
  const b = m.balls[0];
  Object.assign(b, { x: 4, z: -8.9, vx: 0, vz: -10, fire: true, owner: 1 });
  m.paddles[1].x = -3;
  for (let i = 0; i < 60 && m.state === 'play'; i++) m.step(STEP);
  assert.deepEqual(m.score, [2, 0]);

  const n = quiet();
  n.launch();
  n.paddles[0].shield = true;
  n.setPlayerTarget(-3);
  Object.assign(n.balls[0], { x: 4, z: 7, vx: 0, vz: 10 });
  for (let i = 0; i < 60; i++) n.step(STEP);
  assert.deepEqual(n.score, [0, 0]);
  assert.equal(n.paddles[0].shield, false);
  assert.ok(n.balls[0].vz < 0);
});

test('ímã prende a bola e a ação solta; SUPER só arma com o medidor cheio', () => {
  const m = quiet();
  m.launch();
  m.applyPower('magnet', 1);
  Object.assign(m.balls[0], { x: 0, z: 7, vx: 0, vz: 10 });
  for (let i = 0; i < 40; i++) m.step(STEP);
  assert.equal(m.balls[0].held, m.paddles[0]);
  assert.equal(m.action(), 'release');
  assert.ok(m.balls[0].vz < 0);
  m.paddles[0].meter = 0.5;
  assert.equal(m.action(), null);
  m.paddles[0].meter = 1;
  assert.equal(m.action(), 'super');
});

test('estrelas: vitória, poucos gols sofridos e missão', () => {
  const p = PHASES[0];
  assert.deepEqual(starsFor(p, { winner: 1, stats: {} }), [false, false, false]);
  assert.deepEqual(starsFor(p, { winner: 0, stats: { conceded: 3, maxCombo: 8 } }), [true, false, true]);
});
