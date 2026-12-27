// Itens da loja. Os primeiros de cada lista já vêm liberados.
export const SHOP = {
  paddle: {
    title: 'RAQUETES',
    items: [
      { id: 'azul', name: 'Azul Clássico', price: 0, color: 0x1f74ff, trim: 0x9fe0ff, chrome: 0.3 },
      { id: 'verde', name: 'Verde Ácido', price: 80, color: 0x3fc41e, trim: 0xe6ff7a, chrome: 0.3 },
      { id: 'rosa', name: 'Rosa Choque', price: 120, color: 0xff2e9a, trim: 0xffd0f0, chrome: 0.35 },
      { id: 'cromo', name: 'Cromo 2001', price: 250, color: 0xdfe8f4, trim: 0x40e0ff, chrome: 0.9 },
      { id: 'magma', name: 'Magma', price: 350, color: 0x3a1410, trim: 0xff6a10, chrome: 0.2 },
      { id: 'ouro', name: 'Ouro Real', price: 600, color: 0xffc22e, trim: 0xffffff, chrome: 0.75 }
    ]
  },
  ball: {
    title: 'BOLAS',
    items: [
      { id: 'cromo', name: 'Cromada', price: 0, texture: 'ball-chrome', chrome: 0.45 },
      { id: 'praia', name: 'Praiana', price: 60, texture: 'ball-beach', chrome: 0.05 },
      { id: 'futebol', name: 'Pelada', price: 100, texture: 'ball-soccer', chrome: 0 },
      { id: 'oito', name: 'Bola 8', price: 180, texture: 'ball-eight', chrome: 0.2 },
      { id: 'lava', name: 'Lava', price: 300, texture: 'ball-lava', chrome: 0, glow: 0.4 },
      { id: 'galaxia', name: 'Galáxia', price: 450, texture: 'ball-galaxy', chrome: 0.25, glow: 0.3 },
      { id: 'ouro', name: 'Dourada', price: 700, texture: 'ball-gold', chrome: 0.5 }
    ]
  },
  trail: {
    title: 'RASTROS',
    items: [
      { id: 'azul', name: 'Azul', price: 0, a: 0x60c0ff, b: 0x1030ff },
      { id: 'verde', name: 'Tóxico', price: 60, a: 0xd0ff50, b: 0x10a020 },
      { id: 'roxo', name: 'Neon', price: 120, a: 0xff60f0, b: 0x5010ff },
      { id: 'sol', name: 'Pôr do sol', price: 200, a: 0xffe060, b: 0xff2060 },
      { id: 'gelo', name: 'Cometa', price: 320, a: 0xffffff, b: 0x40f0ff }
    ]
  }
};
const find = kind => id => SHOP[kind].items.find(i => i.id === id) || SHOP[kind].items[0];
export const paddleSkin = find('paddle');
export const ballSkin = find('ball');
export const trailSkin = find('trail');
