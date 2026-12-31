import { WorldScene } from './scenes/world.js';
import { MenuScene, PhasesScene } from './scenes/menu.js';
import { ShopScene, AwardsScene } from './scenes/extras.js';
import { HudScene } from './scenes/hud.js';
import { OnlineScene, OnlineHudScene } from './scenes/online.js';
import { audio } from './core/audio.js';
import { progress } from './core/progress.js';

const notice = document.getElementById('aviso');

async function start() {
  await Promise.all(['Russo One', 'Audiowide'].map(f => document.fonts.load(`40px "${f}"`))).catch(() => {});
  audio.setSfx(progress.data.settings.sfx);
  audio.setMusic(progress.data.settings.music);
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(e, () => audio.unlock(), { passive: true });
  document.addEventListener('visibilitychange', () => audio.setHidden(document.hidden));

  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    backgroundColor: '#0a1030',
    // 900 é o lado menor da tela; o outro cresce para preencher, em pé ou deitado
    scale: { mode: Phaser.Scale.EXPAND, width: 900, height: 900 },
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR', powerPreference: 'high-performance' },
    input: { activePointers: 3 },
    audio: { noAudio: true },
    banner: false,
    scene: [WorldScene, MenuScene, PhasesScene, ShopScene, AwardsScene, HudScene, OnlineScene, OnlineHudScene]
  });
  game.events.once('world-ready', () => notice.remove());
  window.__pong = game;
}

const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
if (!gl) notice.textContent = 'Seu navegador está sem WebGL, que é necessário para o 3D. Ative a aceleração de hardware ou tente outro navegador.';
else start().catch((e) => { console.error(e); notice.textContent = 'O jogo não conseguiu abrir. Recarregue a página para tentar de novo.'; });
