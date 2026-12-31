// Progresso salvo no navegador: estrelas, nível, moedas, loja, conquistas e missões diárias.
import { PHASES } from '../data/phases.js';
import { ACHIEVEMENTS, DAILY, xpToNext } from '../data/rewards.js';
import { SHOP } from '../data/shop.js';
import { starsFor } from '../sim/match.js';

const KEY = 'pong-turbo-3d';
const fresh = () => ({
  v: 1, stars: {}, best: {}, xp: 0, level: 1, coins: 0, ach: [],
  owned: { paddle: ['azul'], ball: ['cromo'], trail: ['azul'] },
  equip: { paddle: 'azul', ball: 'cromo', trail: 'azul' },
  totals: { matches: 0, wins: 0, goals: 0, hits: 0, perfects: 0, pickups: 0, broken: 0, superGoals: 0, portals: 0, maxCombo: 0, cleanWins: 0, comebacks: 0 },
  daily: { day: '', ids: [], progress: {}, done: [] }, streak: 0, lastDay: '',
  settings: { sfx: true, music: true, quality: 'auto' }, seenHelp: false,
  nick: 'Jogador ' + (100 + Math.floor(Math.random() * 900)), online: { wins: 0, losses: 0 }
});

const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export class Progress {
  constructor(storage, now = () => new Date()) {
    this.storage = storage;
    this.now = now;
    const base = fresh();
    let saved = null;
    try { saved = JSON.parse(storage?.getItem(KEY)); } catch { /* sem armazenamento ou dado estragado: começa do zero */ }
    this.data = base;
    if (saved && saved.v === 1) {
      for (const k in base) {
        if (saved[k] === undefined || saved[k] === null) continue;
        const plain = typeof base[k] === 'object' && !Array.isArray(base[k]);
        base[k] = plain ? { ...base[k], ...saved[k] } : saved[k];
      }
    }
    this.rollDaily();
  }

  save() { try { this.storage?.setItem(KEY, JSON.stringify(this.data)); } catch { /* modo privado: joga sem salvar */ } }

  stars(i) { return this.data.stars[PHASES[i].id] || [false, false, false]; }
  get starCount() { return PHASES.reduce((n, _, i) => n + this.stars(i).filter(Boolean).length, 0); }
  get beaten() { return PHASES.filter((_, i) => this.stars(i)[0]).length; }
  isUnlocked(i) { return i === 0 || this.stars(i - 1)[0]; }
  get unlocked() { let n = 1; while (n < PHASES.length && this.isUnlocked(n)) n++; return n; }
  /** Próxima fase a jogar: a mais avançada já liberada. */
  get current() { return this.unlocked - 1; }

  rollDaily() {
    const day = dayKey(this.now());
    if (this.data.daily.day === day) return;
    let seed = [...day].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 100003, 7);
    const pool = [...DAILY], ids = [];
    while (ids.length < 3) { seed = (seed * 16807 + 11) % 2147483647; ids.push(pool.splice(seed % pool.length, 1)[0].id); }
    this.data.daily = { day, ids, progress: {}, done: [] };
  }
  get missions() {
    this.rollDaily();
    const d = this.data.daily;
    return d.ids.map(id => { const m = DAILY.find(q => q.id === id); return { ...m, value: Math.min(m.goal, d.progress[m.stat] || 0), done: d.done.includes(id) }; });
  }

  addXp(n) {
    const d = this.data, ups = [];
    d.xp += n;
    while (d.xp >= xpToNext(d.level)) { d.xp -= xpToNext(d.level); d.level++; d.coins += 30; ups.push(d.level); }
    return ups;
  }

  checkAchievements() {
    const d = this.data;
    const bought = Object.values(d.owned).reduce((n, l) => n + l.length - 1, 0);
    const view = { totals: d.totals, unlocked: this.unlocked, beaten: this.beaten, starCount: this.starCount, bought };
    const news = ACHIEVEMENTS.filter(a => !d.ach.includes(a.id) && a.test(view));
    for (const a of news) { d.ach.push(a.id); d.coins += a.coins; }
    return news;
  }

  /** Registra o fim de uma partida e devolve tudo que o jogador ganhou. */
  finish(index, match, worstGap = 0) {
    this.rollDaily();
    const phase = PHASES[index], d = this.data, won = match.winner === 0;
    const wasUnlocked = this.unlocked;
    const now = starsFor(phase, match), before = this.stars(index);
    const newStars = now.map((v, i) => v && !before[i]);
    d.stars[phase.id] = before.map((v, i) => v || now[i]);

    const record = won && match.points > (d.best[phase.id] || 0);
    if (record) d.best[phase.id] = match.points;
    const extra = newStars.filter(Boolean).length;
    const gains = this.settle(match, {
      won, worstGap,
      coins: match.coins + Math.floor(match.points / 100) + (won ? 20 : 5) + extra * 25,
      xp: Math.round(match.points / 25) + (won ? 40 + index * 5 : 12) + extra * 20
    });
    return { won, stars: now, newStars, record, unlocked: this.unlocked > wasUnlocked ? this.unlocked - 1 : null, ...gains };
  }

  /** Partida online: vale XP, moedas, missões e conquistas, mas não mexe nas fases. */
  finishOnline(match, won, worstGap = 0) {
    this.rollDaily();
    this.data.online[won ? 'wins' : 'losses']++;
    return { won, ...this.settle(match, {
      won, worstGap,
      coins: match.coins + Math.floor(match.points / 100) + (won ? 30 : 10),
      xp: Math.round(match.points / 25) + (won ? 60 : 20)
    }) };
  }
  /** Sair no meio conta como derrota e não paga nada. */
  quitOnline() { this.data.online.losses++; this.save(); }

  /** Parte comum: soma os números da partida, fecha missões e paga as recompensas. */
  settle(match, { won, coins, xp, worstGap }) {
    const d = this.data, s = match.stats;
    const inc = { matches: 1, wins: won ? 1 : 0, goals: s.goals, hits: s.hits, perfects: s.perfects, pickups: s.pickups, broken: s.broken, superGoals: s.superGoals, portals: s.portals };
    for (const k in inc) d.totals[k] += inc[k];
    d.totals.maxCombo = Math.max(d.totals.maxCombo, s.maxCombo);
    if (won && s.conceded === 0) d.totals.cleanWins++;
    if (won && worstGap >= 3) d.totals.comebacks++;

    const missions = [];
    for (const k in inc) d.daily.progress[k] = (d.daily.progress[k] || 0) + inc[k];
    for (const m of this.missions) if (!m.done && m.value >= m.goal) { d.daily.done.push(m.id); d.coins += m.coins; missions.push(m); }

    // sequência de dias jogados
    let streakCoins = 0;
    const today = dayKey(this.now());
    if (d.lastDay !== today) {
      const y = this.now(); y.setDate(y.getDate() - 1);
      d.streak = d.lastDay === dayKey(y) ? d.streak + 1 : 1;
      d.lastDay = today;
      streakCoins = 10 * Math.min(7, d.streak);
      d.coins += streakCoins;
    }

    d.coins += coins;
    const levels = this.addXp(xp);
    const achievements = this.checkAchievements();
    this.save();
    return { coins, xp, levels, missions, achievements, streak: d.streak, streakCoins };
  }

  /** Compra ou equipa. Devolve 'bought', 'equipped' ou 'poor'. */
  pick(kind, id) {
    const d = this.data, item = SHOP[kind].items.find(i => i.id === id);
    if (!item) return 'poor';
    if (!d.owned[kind].includes(id)) {
      if (d.coins < item.price) return 'poor';
      d.coins -= item.price;
      d.owned[kind].push(id);
      d.equip[kind] = id;
      this.checkAchievements();
      this.save();
      return 'bought';
    }
    d.equip[kind] = id;
    this.save();
    return 'equipped';
  }
}

let store = null;
try { store = globalThis.localStorage ?? null; } catch { /* cookies bloqueados */ }
export const progress = new Progress(store);
