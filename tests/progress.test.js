import test from 'node:test';
import assert from 'node:assert/strict';
import { Progress } from '../src/core/progress.js';

const memory = (init = {}) => ({ m: { ...init }, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } });
const win = (extra = {}) => ({ winner: 0, points: 2000, coins: 0, stats: { maxCombo: 10, pickups: 3, broken: 0, perfects: 4, superGoals: 0, portals: 0, hits: 30, conceded: 0, goals: 5, ...extra } });
const loss = () => ({ ...win({ conceded: 5, goals: 1 }), winner: 1 });

test('vencer libera a próxima fase, dá estrelas e fica salvo', () => {
  const s = memory(), p = new Progress(s);
  assert.equal(p.unlocked, 1);
  const r = p.finish(0, win());
  assert.deepEqual(r.stars, [true, true, true]);
  assert.equal(r.unlocked, 1);
  const again = new Progress(s);
  assert.equal(again.unlocked, 2);
  assert.equal(again.data.coins, p.data.coins);
  assert.ok(again.data.ach.includes('primeira') && again.data.ach.includes('zerado'));
  // repetir não paga as estrelas de novo
  assert.deepEqual(again.finish(0, win()).newStars, [false, false, false]);
});

test('perder não libera fase nem apaga estrelas', () => {
  const p = new Progress(memory());
  assert.equal(p.finish(0, loss()).unlocked, null);
  assert.equal(p.unlocked, 1);
  p.finish(0, win()); p.finish(0, loss());
  assert.equal(p.starCount, 3);
});

test('loja: sem moedas não compra; com moedas compra e equipa', () => {
  const p = new Progress(memory());
  assert.equal(p.pick('paddle', 'ouro'), 'poor');
  p.data.coins = 600;
  assert.equal(p.pick('paddle', 'ouro'), 'bought');
  assert.equal(p.data.coins, 0);
  assert.equal(p.data.equip.paddle, 'ouro');
  assert.equal(p.pick('paddle', 'azul'), 'equipped');
});

test('missões diárias trocam a cada dia e a sequência conta dias seguidos', () => {
  let day = new Date(2026, 11, 27, 12);
  const p = new Progress(memory(), () => new Date(day));
  assert.equal(new Set(p.missions.map(m => m.id)).size, 3);
  assert.equal(p.finish(0, win()).streak, 1);
  day = new Date(2026, 11, 28, 12);
  assert.ok(p.missions.every(m => m.value === 0));
  assert.equal(p.finish(0, win()).streak, 2);
  day = new Date(2026, 11, 31, 12);
  assert.equal(p.finish(0, win()).streak, 1);
});

test('dado salvo estragado ou bloqueado não quebra o jogo', () => {
  assert.equal(new Progress(memory({ 'pong-turbo-3d': '{ruim' })).unlocked, 1);
  assert.equal(new Progress({ getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } }).finish(0, win()).won, true);
});

test('partida online paga recompensa e conta no histórico, sem mexer nas fases', () => {
  const p = new Progress(memory());
  const a = p.finishOnline(win(), true);
  assert.ok(a.won && a.coins >= 30 && a.xp > 0);
  p.finishOnline(loss(), false);
  p.quitOnline();
  assert.deepEqual(p.data.online, { wins: 1, losses: 2 });
  assert.equal(p.unlocked, 1);
  assert.equal(p.starCount, 0);
  assert.equal(p.data.totals.matches, 2);
});
