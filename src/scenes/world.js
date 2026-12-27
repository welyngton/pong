// Cena do 3D: guarda a partida em andamento e a desenha. As outras cenas ficam por cima.
import { Match } from '../sim/match.js';
import { PHASES } from '../data/phases.js';
import { Stage } from '../world/stage.js';
import { makeSharedTextures } from '../world/textures.js';
import { progress } from '../core/progress.js';
import { audio } from '../core/audio.js';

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

  loadPhase(index, demo) {
    this.stage?.destroy();
    this.stage = null;
    this.index = index;
    this.demo = demo;
    this.running = demo;
    this.timeScale = 1;
    this.worstGap = 0;
    this.match = new Match(PHASES[index], {
      endless: demo,
      playerAI: demo ? DEMO_AI : null,
      onEvent: (type, data) => this.onSim(type, data)
    });
    if (demo) this.match.serveTimer = 0.6;
    this.stage = new Stage(this, this.match, PHASES[index], { quality: this.quality, skins: progress.data.equip });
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
      this.timeScale = 0.25;               // câmera lenta rápida no gol
      this.time.delayedCall(420, () => { this.timeScale = 1; });
    }
    this.events.emit('sim', type, data);
  }

  update(time, delta) {
    if (!this.stage) return;
    this.watchSpeed(delta);
    const dt = Math.min(delta / 1000, 0.05);
    if (this.running) this.match.update(dt * this.timeScale);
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
