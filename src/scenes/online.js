// Modo online: tela de salas e a partida contra outra pessoa.
import { UIScene, text, panel, button, iconButton, bar } from './ui.js';
import { HudScene } from './hud.js';
import { ask, closeForm } from './form.js';
import { PHASES } from '../data/phases.js';
import { xpToNext } from '../data/rewards.js';
import { progress } from '../core/progress.js';
import { audio } from '../core/audio.js';
import { online, cleanName, cleanCode } from '../net/online.js';

const WALKOVER = 25;   // segundos de espera por quem sumiu

/** Liga eventos de `online` à cena e desliga quando ela fecha. */
function listen(scene, map) {
  for (const k in map) online.addEventListener(k, map[k]);
  scene.events.once('shutdown', () => { for (const k in map) online.removeEventListener(k, map[k]); });
}

export class OnlineScene extends UIScene {
  constructor() { super('Online'); }

  draw() {
    const { W, H } = this;
    this.stale = false;
    listen(this, { change: () => { this.stale = true; } });
    this.events.once('shutdown', closeForm);
    this.time.delayedCall(60, () => { this.world.show(online.view === 'room' || online.view === 'waiting' ? online.map : progress.current); this.world.stage.viewShift = 0; });
    this.add.rectangle(0, 0, W, H, 0x02051a, 0.35).setOrigin(0);
    iconButton(this, 70, 66, 96, 'back', () => this.back(), 'gray');
    this.input.keyboard.on('keydown-ESC', () => this.back());
    this.w = Math.min(820, W - 40);
    this.cx = W / 2;
    this[online.view]();
  }
  // Olha o estado a cada quadro em vez de reagir ao evento: trocar de cena no meio de outra troca se perde.
  update() {
    if (online.round) this.go('OnlineHud', { index: online.map });
    else if (this.stale) { this.stale = false; this.scene.restart(); }
  }
  back() {
    if (online.view === 'home') { online.leave(); this.go('Menu'); return; }
    online.leave();
    this.scene.restart();
  }

  frame(h, title) {
    const y0 = Math.max(130, this.H / 2 - h / 2);
    panel(this, this.cx, y0 + h / 2, this.w, h);
    text(this, this.cx, y0 + 58, title, 50, '#ffffff', { font: 'Audiowide', max: this.w - 60 });
    return y0;
  }
  note(y, fallback = '') {
    const msg = online.offline ? 'Sem conexão com o servidor. Tentando de novo…' : online.note || fallback;
    if (msg) text(this, this.cx, y, msg, 26, online.offline || online.note ? '#ffb0a0' : '#d6e8ff', { wrap: this.w - 80, thick: 4 });
  }
  dots(t) {   // reticências andando enquanto espera
    const s = t.text;
    this.time.addEvent({ delay: 400, loop: true, callback: () => t.setText(s + '.'.repeat(1 + Math.floor(this.time.now / 400) % 3)) });
  }

  home() {
    const y = this.frame(700, 'JOGAR ONLINE'), d = progress.data, bw = Math.min(560, this.w - 80);
    progress.save();   // guarda o apelido sorteado
    text(this, this.cx, y + 118, `${d.nick}   ${d.online.wins} V  ${d.online.losses} D`, 30, '#ffe070', { max: this.w - 60 });
    button(this, this.cx, y + 192, 300, 70, 'TROCAR APELIDO', async () => {
      const v = cleanName(await ask({ title: 'Seu apelido', value: d.nick, max: 14 }));
      if (v) { d.nick = v; progress.save(); }
      if (this.scene.isActive()) this.scene.restart();
    }, { style: 'gray', size: 26 });
    button(this, this.cx, y + 308, bw, 116, 'PARTIDA RÁPIDA', () => online.search(), { style: 'green', size: 46, stroke: '#0d4a08' });
    button(this, this.cx, y + 440, bw, 104, 'CRIAR SALA', () => online.create(progress.current), { style: 'orange', size: 40, stroke: '#6a2400' });
    button(this, this.cx, y + 560, bw, 104, 'ENTRAR COM CÓDIGO', async () => {
      const v = await ask({ title: 'Código da sala', max: 5, ok: 'Entrar', upper: true });
      const code = cleanCode(v);
      if (code.length === 5) online.join(code);
      else if (v) { online.note = 'O código tem 5 letras ou números.'; online.change(); }
    }, { style: 'blue', size: 38 });
    this.note(y + 652, 'Jogue contra outra pessoa, cada um no seu aparelho.');
  }

  searching() {
    const y = this.frame(430, 'PARTIDA RÁPIDA');
    this.dots(text(this, this.cx, y + 150, 'Procurando rival', 38, '#ffe070'));
    this.note(y + 240, 'Se não aparecer ninguém, crie uma sala e mande o link para um amigo.');
    button(this, this.cx, y + 350, 420, 92, 'CRIAR SALA', () => online.create(progress.current), { style: 'orange', size: 36, stroke: '#6a2400' });
  }

  joining() {
    const y = this.frame(330, `SALA ${online.code}`);
    this.dots(text(this, this.cx, y + 150, 'Entrando', 38, '#ffe070'));
    this.note(y + 245);
  }

  waiting() {
    const y = this.frame(690, 'SUA SALA');
    text(this, this.cx, y + 128, 'Código', 28, '#9fe4ff');
    text(this, this.cx, y + 200, online.code, 92, '#ffe070', { font: 'Audiowide', max: this.w - 80 });
    button(this, this.cx, y + 322, 480, 100, 'CONVIDAR AMIGO', () => this.share(), { style: 'green', size: 38, stroke: '#0d4a08' });
    this.mapPicker(y + 460);
    this.dots(text(this, this.cx, y + 570, 'Esperando alguém entrar', 32, '#ffffff'));
    this.note(y + 634, 'Deixe esta tela aberta até seu amigo entrar.');
  }

  room() {
    const y = this.frame(580, `SALA ${online.quick ? '' : online.code}`);
    this.versus(y + 170);
    this.mapPicker(y + 330);
    if (online.host) button(this, this.cx, y + 480, 460, 110, 'COMEÇAR', () => online.start(), { style: 'green', size: 48, stroke: '#0d4a08' });
    else this.dots(text(this, this.cx, y + 480, `Esperando ${online.peer.name} começar`, 32, '#ffe070', { max: this.w - 80 }));
  }
  versus(y) {
    const q = this.w / 4;
    text(this, this.cx - q, y, progress.data.nick, 40, '#7fd0ff', { max: this.w / 2 - 80 });
    text(this, this.cx - q, y + 44, `Nível ${progress.data.level}`, 24, '#d6e8ff', { thick: 4 });
    text(this, this.cx, y + 10, 'X', 50, '#ffffff', { font: 'Audiowide' });
    text(this, this.cx + q, y, online.peer.name, 40, '#ff9a90', { max: this.w / 2 - 80 });
    text(this, this.cx + q, y + 44, `Nível ${online.peer.level}`, 24, '#d6e8ff', { thick: 4 });
  }
  /** Online todas as quadras estão liberadas. */
  mapPicker(y) {
    const n = PHASES.length;
    text(this, this.cx, y - 20, 'Quadra', 24, '#9fe4ff', { thick: 4 });
    text(this, this.cx, y + 20, PHASES[online.map].name, 36, '#ffffff', { max: this.w - 280 });
    if (!online.host) return;
    iconButton(this, this.cx - this.w / 2 + 80, y, 92, 'back', () => online.setMap((online.map + n - 1) % n));
    iconButton(this, this.cx + this.w / 2 - 80, y, 92, 'next', () => online.setMap((online.map + 1) % n));
  }

  async share() {
    const url = online.link;
    if (navigator.share && this.sys.game.device.input.touch) {
      try { await navigator.share({ title: 'Pong Turbo 3D', text: 'Joga Pong comigo!', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); this.toast('Link copiado! Mande para seu amigo.'); }
    catch { ask({ title: 'Copie o link e mande para seu amigo', value: url, max: 200 }); }
  }
}

export class OnlineHudScene extends HudScene {
  constructor() { super('OnlineHud'); }

  openMatch() {
    const round = this.round = online.round, peer = online.peer;
    this.foeName = peer?.name || 'Rival';
    this.menuOpen = false;
    this.waitBox = null;
    this.rivalLeft = !peer;
    this.world.playOnline(this.index, { host: online.host, paddle: peer?.paddle, rate: () => online.rate(), send: (m) => online.sendGame({ ...m, n: round }) });
    this.net = this.world.net;
    listen(this, {
      game: ({ detail: m }) => {
        if (m.n !== round) return;             // sobra da partida anterior
        if (m.t === 'ready') { if (online.host) this.begin(true); }
        else if (m.t === (online.host ? 'i' : 's')) { this.net.receive(m); if (!online.host) this.begin(true); }
      },
      change: () => { if (this.shownResults) this.results(true); }
    });
    if (!online.host) this.time.addEvent({ delay: 400, loop: true, callback: () => { if (this.state === 'intro') online.tell({ t: 'ready', n: round }); } });
  }
  interrupted() { if (this.menuOpen) this.openMenu(); }

  // ---------- apresentação ----------
  intro() {
    if (this.rivalLeft) { this.time.delayedCall(0, () => this.quit()); return; }
    const { W, H } = this, w = Math.min(820, W - 40);
    this.shownResults = false;
    this.over.removeAll(true);
    this.into(this.over, () => {
      this.add.rectangle(0, 0, W, H, 0x02051a, 0.45).setOrigin(0).setInteractive();
      panel(this, W / 2, H / 2, w, 420);
      text(this, W / 2, H / 2 - 140, this.phase.name, 40, '#9fe4ff', { max: w - 60 });
      text(this, W / 2, H / 2 - 60, `${online.name}  x  ${this.foeName}`, 46, '#ffffff', { max: w - 60 });
      text(this, W / 2, H / 2 + 20, `Quem fizer ${this.phase.points} pontos primeiro vence`, 28, '#ffe070', { max: w - 60 });
      text(this, W / 2, H / 2 + 70, `Preparando a quadra…`, 26, '#d6e8ff', { thick: 4 });
      button(this, W / 2, H / 2 + 146, 260, 76, 'SAIR', () => this.quit(), { style: 'red', size: 32, stroke: '#5a0810' });
    });
  }
  /** Só começa quando os dois navegadores estão com a quadra pronta, nunca por tecla. */
  begin(ready) { if (ready === true) super.begin(); }

  act() {
    if (online.host) return super.act();
    const m = this.match, me = m.paddles[0], held = m.balls.some(b => b.held === me);
    if (!held && (me.meter < 1 || me.armed)) return;
    this.net.act();
    audio.fx(held ? 'hit' : 'ready', 5);
  }

  update(time, delta) {
    if (online.peer && online.round !== this.round) { this.scene.restart({ index: online.map }); return; }
    if (!online.peer && !this.rivalLeft) { this.left(); return; }
    super.update(time, delta);
    if (this.state === 'play') this.watchRival();
  }
  /** Se o outro para de responder a partida congela; se demorar demais, acaba. */
  watchRival() {
    if (!this.net.waiting) { this.waitBox?.destroy(); this.waitBox = null; return; }
    const cut = online.offline && !online.isDirect, left = Math.ceil(WALKOVER - this.net.silence / 1000);
    if (left <= 0) { this.finishEarly(!cut); return; }
    this.waitBox ||= text(this, this.W / 2, this.H * 0.45, '', 38, '#ffe070', { wrap: this.W - 80 }).setDepth(40);
    this.waitBox.setText(cut ? `Sua conexão caiu. Tentando voltar… ${left}` : `Esperando ${this.foeName}… ${left}`);
  }

  // ---------- menu, sem pausar ----------
  pause() { if (this.menuOpen) this.closeMenu(); else this.openMenu(); }
  openMenu() {
    const { W, H } = this;
    this.closeMenu();
    this.menuOpen = true;
    this.into(this.over, () => {
      this.add.rectangle(0, 0, W, H, 0x02051a, 0.35).setOrigin(0).setInteractive();
      panel(this, W / 2, H / 2, 560, 400);
      text(this, W / 2, H / 2 - 140, 'A partida não para!', 36, '#ffe070');
      button(this, W / 2, H / 2 - 36, 440, 100, 'CONTINUAR', () => this.closeMenu(), { style: 'green', size: 42, stroke: '#0d4a08' });
      button(this, W / 2, H / 2 + 84, 440, 92, 'DESISTIR', () => { progress.quitOnline(); this.quit(); }, { style: 'red', size: 36, stroke: '#5a0810' });
    });
  }
  closeMenu() { this.menuOpen = false; this.over.removeAll(true); }

  quit() { this.rivalLeft = true; online.leave(); this.go('Online'); }
  left() {
    this.rivalLeft = true;
    if (this.state === 'intro') { const name = this.foeName; online.leave(); online.note = `${name} saiu da sala.`; this.go('Online'); }
    else if (this.state === 'play') this.finishEarly(true);
    else if (this.shownResults) this.results(true);
  }

  // ---------- resultado ----------
  finish() {
    this.endMatch();
    this.report = progress.finishOnline(this.match, this.match.winner === 0, this.world.worstGap);
    this.time.delayedCall(1500, () => this.showResults());
  }
  /** Rival saiu (vitória) ou a própria conexão caiu (não conta). */
  finishEarly(won) {
    this.endMatch();
    this.world.running = false;
    this.rivalLeft = true;
    this.report = won ? { ...progress.finishOnline(this.match, true, this.world.worstGap), early: `${this.foeName} saiu da partida` } : { early: 'Sua conexão caiu. A partida não contou.', void: true };
    this.showResults();
  }
  endMatch() {
    this.closeMenu();
    this.waitBox?.destroy(); this.waitBox = null;
    this.state = 'over';
    this.refresh(this.time.now);
  }
  showResults() { audio.fx(this.report.won ? 'win' : 'over'); this.results(); }

  results() {
    const { W, H } = this, r = this.report, m = this.match, w = Math.min(820, W - 40), d = progress.data;
    const extra = r.void ? [] : this.extras(r);
    const hgt = (r.void ? 400 : 560) + extra.length * 38;
    this.shownResults = true;
    this.over.removeAll(true);
    this.into(this.over, () => {
      this.add.rectangle(0, 0, W, H, 0x02051a, 0.5).setOrigin(0).setInteractive();
      const y0 = Math.max(6, H / 2 - hgt / 2), L = W / 2 - w / 2 + 44;
      panel(this, W / 2, y0 + hgt / 2, w, hgt, { tint: r.won ? 0x123a86 : 0x5a1830 });
      text(this, W / 2, y0 + 62, r.void ? 'PARTIDA INTERROMPIDA' : r.won ? 'VITÓRIA!' : 'DERROTA', 62, r.won ? '#ffd21e' : '#ffb0a8', { font: 'Audiowide', max: w - 60 });
      text(this, W / 2, y0 + 142, `${online.name}  ${m.score[0]} x ${m.score[1]}  ${this.foeName}`, 38, '#ffffff', { max: w - 60 });
      let y = y0 + 196;
      if (r.early) text(this, W / 2, y, r.early, 26, '#ffe070', { max: w - 60, thick: 4 });
      y += 48;
      if (!r.void) {
        const row = (a, b, c = '#ffffff') => { text(this, L, y, a, 28, '#d6e8ff', { ox: 0, thick: 4 }); text(this, W / 2 + w / 2 - 44, y, b, 30, c, { ox: 1, thick: 5 }); y += 42; };
        row(`Maior combo ${m.stats.maxCombo}`, `${m.stats.perfects} perfeitas`);
        row(`+${r.xp} XP`, `+${r.coins} moedas`, '#ffe070');
        text(this, L, y + 8, `NÍVEL ${d.level}`, 24, '#ffffff', { ox: 0, thick: 4 });
        bar(this, L + 140, y - 6, w - 228, 28, d.xp / xpToNext(d.level)); y += 54;
        for (const [t, c] of extra) { text(this, W / 2, y, t, 26, c, { max: w - 60, thick: 5 }); y += 38; }
      }
      const by = y0 + hgt - 72;
      if (this.rivalLeft) { button(this, W / 2, by, 400, 92, 'VOLTAR', () => this.quit(), { style: 'blue', size: 36 }); return; }
      text(this, W / 2, by - 78, online.again ? `Esperando ${this.foeName}…` : online.peerAgain ? `${this.foeName} quer revanche!` : '', 28, '#9bf53c', { max: w - 60 });
      button(this, W / 2 - 160, by, 400, 92, online.again ? 'PEDIDO ENVIADO' : 'REVANCHE', () => { if (!online.again) online.wantAgain(); }, { style: online.again ? 'gray' : 'green', size: online.again ? 30 : 38, stroke: '#0d4a08' });
      button(this, W / 2 + 210, by, 280, 92, 'SAIR', () => this.quit(), { style: 'red', size: 36, stroke: '#5a0810' });
    });
  }
}
