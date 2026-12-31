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

## Jogar online

No menu, **ONLINE** abre o modo para duas pessoas, cada uma no seu aparelho:

- **Criar sala**: gera um código de 5 letras e um link de convite. Todas as 10 quadras ficam liberadas.
- **Partida rápida**: junta duas pessoas que estejam procurando rival ao mesmo tempo.

O [Supabase Realtime](https://supabase.com/docs/guides/realtime) apresenta os jogadores. Depois os navegadores tentam uma conexão direta (WebRTC), na qual um aparelho fica sabendo o IP do outro. Se a rede não permitir, a partida segue pelo Supabase. Nenhuma tabela é usada.

Para ligar o modo online:

1. Crie um projeto grátis no Supabase.
2. Copie a URL do projeto e a chave **publishable** para `src/net/config.js`. Essa chave é pública. A `secret` nunca deve entrar no código.
3. Em Realtime > Settings, deixe ligado o acesso público aos canais (já vem assim).

Enquanto `config.js` estiver vazio, o botão ONLINE não aparece.

A partida roda no aparelho de quem criou a sala e não há servidor conferindo o placar. Isso basta para jogar com amigos, mas não para um ranking valendo prêmio.

## Rodar no computador

Não há etapa de build. Basta servir a pasta:

```sh
npm start        # abre em http://localhost:8080 (usa o Python 3)
npm test         # testes das regras, do progresso e da sincronização online (Node 22 ou mais novo)
```

## Organização

| Pasta | Conteúdo |
| --- | --- |
| `src/data` | Fases, bônus, loja e recompensas. É aqui que se ajusta a dificuldade ou se cria uma fase |
| `src/sim` | Regras e física da partida, sem Phaser |
| `src/world` | Cenários, rivais, texturas e câmera em 3D |
| `src/scenes` | Menus, placar e telas |
| `src/net` | Modo online: salas, fila e sincronização da partida |
| `src/core` | Som sintetizado e progresso salvo |
| `vendor` | Phaser 4.3.0 e o cliente do Supabase Realtime 2.121.0 |

O GitHub Pages publica o conteúdo da branch `main`.

Código sob licença MIT. As fontes Russo One e Audiowide usam a licença OFL (veja `assets/fonts`).
