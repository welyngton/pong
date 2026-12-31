// Cena do 3D: guarda a partida em andamento e a desenha. As outras cenas ficam por cima.
import { Match } from '../sim/match.js';
import { PHASES } from '../data/phases.js';
import { Stage } from '../world/stage.js';
import { makeSharedTextures } from '../world/textures.js';
import { progress } from '../core/progress.js';
import { audio } from '../core/audio.js';
import { versusPhase, rotatePhase, HostSync, GuestSync } from '../net/sync.js';

const DEMO_AI = { speed: 9, error: 0.9, react: 0.22, aim: 0.5, super: true };

export class WorldScene extends Phaser.Scene {
  constructor() { super('World'); }

  create() {
    makeSharedTextures(this);
    this.timeScale = 1;
    const q = progress.data.settings.quality;
    this.quality = q === 'auto' ? 'high' : q;
    this.slowFrames = 0; this.frames = 0;
    this.show(progress.current);
    this.scale.on('resize', () => this.stage?.layout());
    this.scene.launch('Menu');
    this.game.events.emit('world-ready');
  }

  /** Vitrine: a fase roda sozinha, com a câmera passeando. */
  show(index) {
    if (this.demo && this.index === index && this.stage) return;
    this.loadPhase(index, true);
  }

  play(index) { this.loadPhase(index, false); }

  /** Partida contra outra pessoa. link: host, send(msg), rate() e a raquete do rival. */
  playOnline(index, link) { this.loadPhase(index, false, link); }

  loadPhase(index, demo, link = null) {
    this.stage?.destroy();
    this.stage = null;
    this.index = index;
    this.demo = demo;
    this.running = demo;
    this.timeScale = 1;
    this.worstGap = 0;
    this.net = null;
    let phase = PHASES[index];
    if (link) { phase = versusPhase(phase); if (!link.host) phase = rotatePhase(phase); }
    this.match = new Match(phase, {
      endless: demo,
      playerAI: demo ? DEMO_AI : null,
      versus: !!link,
      mirror: !!link && !link.host,
      onEvent: (type, data) => {
        this.net?.onEvent(type, data);
        if (!link || link.host) this.onSim(type, data);   // o convidado recebe os efeitos pelo GuestSync
      }
    });
    if (link) {
      const o = { match: this.match, send: link.send, rate: link.rate, now: () => performance.now(), emit: (type, data) => this.onSim(type, data) };
      this.net = link.host ? new HostSync(o) : new GuestSync(o);
      this.match.serveTimer = 3.2;
    }
    if (demo) this.match.serveTimer = 0.6;
    this.stage = new Stage(this, this.match, phase, { quality: this.quality, skins: progress.data.equip, foeSkins: link && { paddle: link.paddle } });
    this.stage.orbit = demo ? 1 : 0;
    audio.play(demo ? 'menu' : PHASES[index].id);
  }

  refreshSkins() { if (this.stage) { const i = this.index; this.demo = false; this.show(i); } }

  onSim(type, data) {
    if (!this.stage) return;               // eventos do próprio construtor da partida
    this.stage.onEvent(type, data);
    if (this.demo) return;
    if (type === 'goal') {
      this.worstGap = Math.max(this.worstGap, this.match.score[1] - this.match.score[0]);
      if (!this.net) this.timeScale = 0.25; // câmera lenta rápida no gol
      this.time.delayedCall(420, () => { this.timeScale = 1; });
    }
    this.events.emit('sim', type, data);
  }

  update(time, delta) {
    if (!this.stage) return;
    this.watchSpeed(delta);
    const dt = Math.min(delta / 1000, 0.05);
    if (this.running) this.net ? this.net.tick(dt) : this.match.update(dt * this.timeScale);
    this.stage.update(this.running ? dt * this.timeScale : dt);
  }

  /** Se o aparelho não dá conta, baixa a qualidade sozinho. */
  watchSpeed(delta) {
    if (progress.data.settings.quality !== 'auto' || this.quality === 'low' || delta > 400) return;
    this.frames++;
    if (delta > 27) this.slowFrames++;
    if (this.frames >= 150) {
      if (this.slowFrames > 75) this.setQuality('low');
      this.frames = this.slowFrames = 0;
    }
  }
  setQuality(q) { this.quality = q; this.stage?.setQuality(q); }
}
