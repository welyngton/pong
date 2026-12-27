// As 10 fases. A quadra vai de z = -9 (rival) a z = +9 (jogador).
// `shape` são pontos [z, meia-largura]; `wrap` troca as paredes por portais laterais.
// `ai`: speed (velocidade), error (erro de mira), react (reação em s), aim (pontaria), super (usa SUPER).
const RECT = [[-9, 5], [9, 5]];

export const PHASES = [
  {
    id: 'praia', name: 'PRAIA TROPICAL', rival: { name: 'SIRI CASCUDO', kind: 'crab' },
    hint: 'Sol, areia e quadra livre para aquecer.',
    points: 5, speed: 9, shape: RECT, obstacles: [],
    ai: { speed: 5.2, error: 1.5, react: 0.34, aim: 0.25, super: false },
    powers: ['big', 'coins', 'multi'], news: ['big', 'coins', 'multi'],
    mission: { stat: 'maxCombo', goal: 8, text: 'Faça um combo de 8' }
  },
  {
    id: 'cidade', name: 'CIDADE NEON', rival: { name: 'DJ ROBSON', kind: 'dj' },
    hint: 'Os pinos de neon rebatem a bola com força.',
    points: 5, speed: 9.5, shape: RECT,
    obstacles: [
      { type: 'circle', look: 'bumper', x: -2.5, z: 0, r: 0.7, kick: 1.12 },
      { type: 'circle', look: 'bumper', x: 2.5, z: 0, r: 0.7, kick: 1.12 }
    ],
    ai: { speed: 5.7, error: 1.35, react: 0.31, aim: 0.35, super: false },
    powers: ['big', 'coins', 'multi', 'shield', 'fire'], news: ['shield', 'fire'],
    mission: { stat: 'pickups', goal: 4, text: 'Pegue 4 bônus' }
  },
  {
    id: 'deserto', name: 'TEMPLO DO DESERTO', rival: { name: 'FARAÓ ENFAIXADO', kind: 'mummy' },
    hint: 'Quebre os blocos antigos para abrir caminho.',
    points: 5, speed: 9.8, shape: [[-9, 5], [-3, 6], [3, 6], [9, 5]],
    obstacles: [-4.4, -2.2, 0, 2.2, 4.4].flatMap(x => [
      { type: 'box', look: 'block', x, z: -0.9, hw: 0.8, hd: 0.4, hp: 2 },
      { type: 'box', look: 'block', x: x * 0.98, z: 0.9, hw: 0.8, hd: 0.4, hp: 1 }
    ]),
    ai: { speed: 6.1, error: 1.25, react: 0.29, aim: 0.4, super: false },
    powers: ['big', 'coins', 'multi', 'shield', 'fire', 'shrink'], news: ['shrink'],
    mission: { stat: 'broken', goal: 6, text: 'Destrua 6 blocos' }
  },
  {
    id: 'gelo', name: 'GELEIRA', rival: { name: 'PINGO GELADO', kind: 'penguin' },
    hint: 'O piso escorrega: freie antes da hora.',
    points: 5, speed: 10, shape: RECT, slide: true,
    obstacles: [
      { type: 'box', look: 'ice', x: 0, z: -2.6, hw: 0.95, hd: 0.45, move: { axis: 'x', amp: 3.4, period: 6 } },
      { type: 'box', look: 'ice', x: 0, z: 2.6, hw: 0.95, hd: 0.45, move: { axis: 'x', amp: 3.4, period: 6, phase: 0.5 } }
    ],
    ai: { speed: 6.4, error: 1.2, react: 0.28, aim: 0.45, super: true },
    powers: ['big', 'coins', 'multi', 'shield', 'fire', 'shrink', 'ice'], news: ['ice'],
    mission: { stat: 'perfects', goal: 5, text: 'Acerte 5 batidas PERFEITAS' }
  },
  {
    id: 'cemiterio', name: 'CEMITÉRIO', rival: { name: 'JACK ABÓBORA', kind: 'pumpkin' },
    hint: 'A névoa esconde a bola e as almas vagam pela quadra.',
    points: 5, speed: 10.2, shape: [[-9, 5], [-4, 5], [0, 4.2], [4, 5], [9, 5]], fogBand: 1.9,
    obstacles: [
      { type: 'circle', look: 'soul', x: -1.8, z: -3.6, r: 0.55, kick: 1, move: { axis: 'orbit', amp: 1.5, period: 7 } },
      { type: 'circle', look: 'soul', x: 1.8, z: 3.6, r: 0.55, kick: 1, move: { axis: 'orbit', amp: 1.5, period: -7 } }
    ],
    ai: { speed: 6.7, error: 1.15, react: 0.27, aim: 0.5, super: true },
    powers: ['coins', 'multi', 'shield', 'fire', 'shrink', 'ice', 'ghost'], news: ['ghost'],
    mission: { stat: 'superGoals', goal: 1, text: 'Faça um gol com o SUPER' }
  },
  {
    id: 'fabrica', name: 'FÁBRICA', rival: { name: 'SOLDADOR X-90', kind: 'welder' },
    hint: 'As esteiras arrastam a bola para o lado.',
    points: 5, speed: 10.4, shape: RECT,
    zones: [
      { type: 'belt', x: 0, z: -3.7, hw: 5, hd: 1.1, ax: 9 },
      { type: 'belt', x: 0, z: 3.7, hw: 5, hd: 1.1, ax: -9 }
    ],
    obstacles: [
      { type: 'box', look: 'gear', x: -2.4, z: 0, hw: 1.3, hd: 0.25, spin: 1.3 },
      { type: 'box', look: 'gear', x: 2.4, z: 0, hw: 1.3, hd: 0.25, spin: -1.3 }
    ],
    ai: { speed: 7.0, error: 1.1, react: 0.26, aim: 0.5, super: true },
    powers: ['big', 'coins', 'multi', 'shield', 'fire', 'magnet', 'shrink', 'ice', 'laser'], news: ['magnet', 'laser'],
    mission: { stat: 'pickups', goal: 6, text: 'Pegue 6 bônus' }
  },
  {
    id: 'vulcao', name: 'VULCÃO', rival: { name: 'GOLEM MAGMA', kind: 'golem' },
    hint: 'O meio é estreito e os gêiseres mudam o rumo da bola.',
    points: 5, speed: 10.6, shape: [[-9, 5], [-5, 5], [-1.2, 3], [1.2, 3], [5, 5], [9, 5]],
    zones: [
      { type: 'geyser', x: -2.4, z: -4.4, r: 0.85, period: 4.5, on: 1.6, offset: 0 },
      { type: 'geyser', x: 2.4, z: 4.4, r: 0.85, period: 4.5, on: 1.6, offset: 2.2 },
      { type: 'geyser', x: 0, z: 0, r: 0.75, period: 6, on: 1.4, offset: 3.3 }
    ],
    obstacles: [],
    ai: { speed: 7.3, error: 1.05, react: 0.25, aim: 0.55, super: true },
    powers: ['big', 'coins', 'multi', 'shield', 'fire', 'magnet', 'shrink', 'ice', 'slow'], news: ['slow'],
    mission: { stat: 'maxCombo', goal: 14, text: 'Faça um combo de 14' }
  },
  {
    id: 'orbita', name: 'ESTAÇÃO ORBITAL', rival: { name: 'ZORG', kind: 'alien' },
    hint: 'Sem paredes: a bola sai de um lado e volta pelo outro. Os planetas puxam.',
    points: 5, speed: 10.8, shape: RECT, wrap: true,
    zones: [
      { type: 'gravity', x: -2.4, z: -1.8, r: 3, force: 26 },
      { type: 'gravity', x: 2.4, z: 1.8, r: 3, force: 26 }
    ],
    obstacles: [
      { type: 'circle', look: 'planet', x: -2.4, z: -1.8, r: 0.6, kick: 1 },
      { type: 'circle', look: 'planet2', x: 2.4, z: 1.8, r: 0.6, kick: 1 }
    ],
    ai: { speed: 7.6, error: 1.0, react: 0.24, aim: 0.6, super: true },
    powers: ['big', 'coins', 'multi', 'shield', 'fire', 'magnet', 'ghost', 'ice', 'slow', 'curve'], news: ['curve'],
    mission: { stat: 'perfects', goal: 8, text: 'Acerte 8 batidas PERFEITAS' }
  },
  {
    id: 'ciber', name: 'CIBERGRADE', rival: { name: 'VÍRUS.EXE', kind: 'virus' },
    hint: 'Portais teleportam a bola e barreiras ligam e desligam.',
    points: 6, speed: 11, shape: [[-9, 5], [-4.5, 5], [-3, 6], [3, 6], [4.5, 5], [9, 5]],
    zones: [
      { type: 'portal', x: -4, z: -2.4, r: 0.9, to: 1, color: 0x2ee6ff },
      { type: 'portal', x: 4, z: 2.4, r: 0.9, to: 0, color: 0xff9a1e },
      { type: 'portal', x: 4, z: -2.4, r: 0.9, to: 3, color: 0xff3cd2 },
      { type: 'portal', x: -4, z: 2.4, r: 0.9, to: 2, color: 0x7dff3c }
    ],
    obstacles: [
      { type: 'box', look: 'gate', x: -1.5, z: 0, hw: 1.3, hd: 0.22, cycle: { period: 5, on: 2.5, offset: 0 } },
      { type: 'box', look: 'gate', x: 1.5, z: 0, hw: 1.3, hd: 0.22, cycle: { period: 5, on: 2.5, offset: 2.5 } }
    ],
    ai: { speed: 7.9, error: 0.95, react: 0.23, aim: 0.65, super: true },
    powers: ['big', 'multi', 'shield', 'fire', 'magnet', 'ghost', 'ice', 'slow', 'curve', 'laser', 'shrink'], news: [],
    mission: { stat: 'portals', goal: 5, text: 'Mande a bola por 5 portais' }
  },
  {
    id: 'castelo', name: 'CASTELO DO REI', rival: { name: 'REI PONG', kind: 'king' }, boss: true,
    hint: 'O chefão. Ele acelera a cada gol e lança feitiços.',
    points: 7, speed: 11, shape: [[-9, 5], [-6, 5], [-3, 6], [3, 6], [6, 5], [9, 5]],
    obstacles: [
      { type: 'box', look: 'blade', x: 0, z: 0, hw: 2.1, hd: 0.24, spin: 1.1 },
      { type: 'circle', look: 'pillar', x: -4.3, z: 0, r: 0.6, kick: 1.05 },
      { type: 'circle', look: 'pillar', x: 4.3, z: 0, r: 0.6, kick: 1.05 },
      { type: 'box', look: 'brick', x: -2.6, z: -5.2, hw: 0.8, hd: 0.35, hp: 2 },
      { type: 'box', look: 'brick', x: 0, z: -5.2, hw: 0.8, hd: 0.35, hp: 2 },
      { type: 'box', look: 'brick', x: 2.6, z: -5.2, hw: 0.8, hd: 0.35, hp: 2 }
    ],
    ai: { speed: 8.1, error: 0.9, react: 0.22, aim: 0.7, super: true, width: 1.25, rage: 0.05, spells: 11 },
    powers: ['big', 'coins', 'multi', 'shield', 'fire', 'magnet', 'ghost', 'ice', 'slow', 'curve', 'laser', 'shrink'], news: [],
    mission: { stat: 'superGoals', goal: 2, text: 'Faça 2 gols com o SUPER' }
  }
];
