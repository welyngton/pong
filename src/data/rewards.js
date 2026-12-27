// Conquistas, missões diárias e títulos de nível.
export const ACHIEVEMENTS = [
  { id: 'primeira', name: 'Saque inicial', desc: 'Vença sua primeira partida', coins: 25, test: s => s.totals.wins >= 1 },
  { id: 'combo10', name: 'No ritmo', desc: 'Faça um combo de 10', coins: 25, test: s => s.totals.maxCombo >= 10 },
  { id: 'combo25', name: 'Paredão', desc: 'Faça um combo de 25', coins: 80, test: s => s.totals.maxCombo >= 25 },
  { id: 'zerado', name: 'Muralha', desc: 'Vença sem sofrer gol', coins: 60, test: s => s.totals.cleanWins >= 1 },
  { id: 'super5', name: 'Canhão', desc: 'Marque 5 gols com o SUPER', coins: 50, test: s => s.totals.superGoals >= 5 },
  { id: 'perfeito50', name: 'Mira de sniper', desc: 'Acerte 50 batidas PERFEITAS', coins: 60, test: s => s.totals.perfects >= 50 },
  { id: 'bonus30', name: 'Caçador de caixas', desc: 'Pegue 30 bônus', coins: 50, test: s => s.totals.pickups >= 30 },
  { id: 'blocos40', name: 'Demolidor', desc: 'Destrua 40 blocos', coins: 50, test: s => s.totals.broken >= 40 },
  { id: 'virada', name: 'Virada histórica', desc: 'Vença depois de estar perdendo por 3', coins: 80, test: s => s.totals.comebacks >= 1 },
  { id: 'fase5', name: 'Meio do caminho', desc: 'Vença a fase 5', coins: 60, test: s => s.unlocked >= 6 },
  { id: 'rei', name: 'Novo rei', desc: 'Derrote o Rei Pong', coins: 200, test: s => s.beaten >= 10 },
  { id: 'estrelas15', name: 'Constelação', desc: 'Junte 15 estrelas', coins: 80, test: s => s.starCount >= 15 },
  { id: 'estrelas30', name: 'Perfeição', desc: 'Junte as 30 estrelas', coins: 300, test: s => s.starCount >= 30 },
  { id: 'estilo', name: 'Cheio de estilo', desc: 'Compre 5 itens na loja', coins: 60, test: s => s.bought >= 5 }
];

export const DAILY = [
  { id: 'd-wins', stat: 'wins', goal: 2, text: 'Vença 2 partidas', coins: 40 },
  { id: 'd-goals', stat: 'goals', goal: 12, text: 'Marque 12 gols', coins: 35 },
  { id: 'd-perf', stat: 'perfects', goal: 15, text: 'Acerte 15 batidas PERFEITAS', coins: 40 },
  { id: 'd-pick', stat: 'pickups', goal: 10, text: 'Pegue 10 bônus', coins: 35 },
  { id: 'd-hits', stat: 'hits', goal: 80, text: 'Rebata a bola 80 vezes', coins: 30 },
  { id: 'd-super', stat: 'superGoals', goal: 2, text: 'Faça 2 gols com o SUPER', coins: 50 },
  { id: 'd-matches', stat: 'matches', goal: 3, text: 'Jogue 3 partidas', coins: 30 }
];

const TITLES = ['Novato', 'Rebatedor', 'Fominha', 'Paredão', 'Craque', 'Veterano', 'Mestre', 'Lenda', 'Mito', 'Imperador do Pong'];
export const titleFor = level => TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 2))];
export const xpToNext = level => 80 + level * 40;
