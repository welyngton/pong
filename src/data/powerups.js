// Os 12 bônus do jogo. `side` diz em quem o efeito cai: em quem pegou ou no adversário.
export const POWERUPS = {
  big:    { name: 'GIGANTE',     icon: '⬌', color: 0x3ddc5a, time: 10, target: 'self',  desc: 'Sua raquete cresce' },
  coins:  { name: 'MOEDAS',      icon: '$', color: 0xffc928, time: 0,  target: 'self',  desc: 'Ganha 15 moedas na hora' },
  multi:  { name: 'MULTIBOLA',   icon: '⁂', color: 0xff5ac8, time: 0,  target: 'self',  desc: 'Mais duas bolas em jogo' },
  shield: { name: 'ESCUDO',      icon: '◈', color: 0x38b6ff, time: 0,  target: 'self',  desc: 'Barreira que salva um gol' },
  fire:   { name: 'BOLA DE FOGO', icon: '♨', color: 0xff5a1e, time: 0,  target: 'self',  desc: 'Mais rápida e o gol vale 2' },
  ice:    { name: 'GELO',        icon: '❄', color: 0x9be8ff, time: 6,  target: 'other', desc: 'O rival fica lento' },
  magnet: { name: 'ÍMÃ',         icon: '∩', color: 0xe0304a, time: 14, target: 'self',  desc: 'Segura a bola para você mirar' },
  slow:   { name: 'CÂMERA LENTA', icon: '◔', color: 0xb48cff, time: 10, target: 'self',  desc: 'A bola chega devagar em você' },
  shrink: { name: 'ENCOLHER',    icon: '⇥', color: 0xff9a2e, time: 9,  target: 'other', desc: 'A raquete do rival diminui' },
  curve:  { name: 'EFEITO',      icon: '∿', color: 0xc8f03c, time: 10, target: 'self',  desc: 'Suas batidas fazem curva' },
  ghost:  { name: 'FANTASMA',    icon: '☁', color: 0xe8e8ff, time: 9,  target: 'self',  desc: 'O rival quase não vê a bola' },
  laser:  { name: 'LASER',       icon: '⚡', color: 0xffee38, time: 7,  target: 'self',  desc: 'Tiros que atordoam o rival' }
};
export const POWERUP_KEYS = Object.keys(POWERUPS);
