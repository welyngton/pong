# Pong Turbo 3D

Pong em 3D retrô, no estilo dos jogos do início dos anos 2000, feito com [Phaser 4](https://phaser.io).

**Jogue agora: https://welyngton.github.io/pong/**

![Pong Turbo 3D](assets/capa.jpg)

## Como jogar

| | Celular | Computador |
| --- | --- | --- |
| Mover a raquete | Arraste o dedo | Mouse, setas ou A/D |
| SUPER ou soltar a bola do ímã | Botão SUPER ou toque duplo | Clique ou espaço |
| Pausar | Botão de pausa | Esc ou P |

- Rebater com o centro da raquete é uma batida **PERFEITA**: vale mais pontos e enche o SUPER mais rápido.
- Rebater com a ponta manda a bola mais de lado.
- Os bônus vão para quem bateu na bola por último, inclusive o rival.

## O que tem

- **10 fases**, cada uma com mapa, rival, clima e música próprios: Praia Tropical, Cidade Neon, Templo do Deserto, Geleira, Cemitério, Fábrica, Vulcão, Estação Orbital, Cibergrade e o Castelo do Rei Pong, com chefão.
- **12 bônus**: gigante, moedas, multibola, escudo, bola de fogo, gelo, ímã, câmera lenta, encolher, efeito, fantasma e laser.
- **Progressão**: 3 estrelas por fase, combos, níveis, moedas, loja de raquetes, bolas e rastros, 14 conquistas e 3 missões por dia. Tudo fica salvo no navegador.

## Rodar no computador

Não há etapa de build. Basta servir a pasta:

```sh
npm start        # abre em http://localhost:8080 (usa o Python 3)
npm test         # testes das regras e do progresso (Node 22 ou mais novo)
```

## Organização

| Pasta | Conteúdo |
| --- | --- |
| `src/data` | Fases, bônus, loja e recompensas. É aqui que se ajusta a dificuldade ou se cria uma fase |
| `src/sim` | Regras e física da partida, sem Phaser |
| `src/world` | Cenários, rivais, texturas e câmera em 3D |
| `src/scenes` | Menus, placar e telas |
| `src/core` | Som sintetizado e progresso salvo |
| `vendor` | Phaser 4.3.0 |

O GitHub Pages publica o conteúdo da branch `main`.

Código sob licença MIT. As fontes Russo One e Audiowide usam a licença OFL (veja `assets/fonts`).
