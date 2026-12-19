import type { HiddenMentalAttributes, PersonalityType } from './types';

export interface PersonalityInfo {
  type: PersonalityType;
  category: 'positiva' | 'neutra' | 'negativa';
  shortEffect: string;
  description: string;
  trainingMult: number;
  bigMatchBonus: number; // impacto em jogos decisivos ou quando está perdendo
  cardRiskMult: number;
  mentorPower: number; // capacidade de influenciar jovens
}

export const PERSONALITIES: Record<PersonalityType, PersonalityInfo> = {
  'Cidadão Modelo': {
    type: 'Cidadão Modelo',
    category: 'positiva',
    shortEffect: 'Evolução máxima • Zero conflitos • Mentor elite',
    description:
      'O padrão-ouro do jogo — profissionalismo, ambição, determinação, lealdade, pressão e temperamento altíssimos. Evolui rápido e estabiliza o vestiário.',
    trainingMult: 1.25,
    bigMatchBonus: 1.12,
    cardRiskMult: 0.72,
    mentorPower: 10,
  },
  'Profissional Exemplar': {
    type: 'Profissional Exemplar',
    category: 'positiva',
    shortEffect: 'Rei dos treinos • Ideal para grupos de mentoria',
    description:
      'Profissionalismo no máximo. Extrai todo o potencial físico e técnico nos treinos e puxa os jovens da base para cima.',
    trainingMult: 1.22,
    bigMatchBonus: 1.06,
    cardRiskMult: 0.85,
    mentorPower: 9,
  },
  Perfeccionista: {
    type: 'Perfeccionista',
    category: 'positiva',
    shortEffect: 'Treina duro e cobra alto • Pavio um pouco curto',
    description:
      'Combina alta ambição, determinação e profissionalismo, mas tem temperamento curto e pode estourar em campo ou no vestiário.',
    trainingMult: 1.18,
    bigMatchBonus: 1.08,
    cardRiskMult: 1.22,
    mentorPower: 6,
  },
  Decidido: {
    type: 'Decidido',
    category: 'positiva',
    shortEffect: 'Cresce em jogos difíceis • Busca viradas',
    description:
      'Muita determinação e ambição: não se entrega quando sai atrás no placar e mantém foco total para evoluir.',
    trainingMult: 1.14,
    bigMatchBonus: 1.15,
    cardRiskMult: 1.0,
    mentorPower: 7,
  },
  'Líder Carismático': {
    type: 'Líder Carismático',
    category: 'positiva',
    shortEffect: 'Capitão nato • Segura o vestiário em fases ruins',
    description:
      'Altíssima liderança e influência positiva sobre o elenco, elevando a moral coletiva mesmo em sequências difíceis.',
    trainingMult: 1.08,
    bigMatchBonus: 1.1,
    cardRiskMult: 0.9,
    mentorPower: 9,
  },
  'Líder Natural': {
    type: 'Líder Natural',
    category: 'positiva',
    shortEffect: 'Referência de comando em campo',
    description:
      'Comanda a organização defensiva e mantém a equipe focada nos momentos de pressão.',
    trainingMult: 1.08,
    bigMatchBonus: 1.08,
    cardRiskMult: 0.92,
    mentorPower: 8,
  },
  Equilibrado: {
    type: 'Equilibrado',
    category: 'neutra',
    shortEffect: 'Estável e previsível',
    description: 'Perfil mental equilibrado, sem extremos positivos nem negativos.',
    trainingMult: 1.0,
    bigMatchBonus: 1.0,
    cardRiskMult: 1.0,
    mentorPower: 4,
  },
  Preguiçoso: {
    type: 'Preguiçoso',
    category: 'negativa',
    shortEffect: 'Treina mal • Dificilmente atinge potencial (Newgen)',
    description:
      'O pesadelo da base: profissionalismo mínimo. Precisa urgentemente de mentoria para não desperdiçar talento.',
    trainingMult: 0.72,
    bigMatchBonus: 0.92,
    cardRiskMult: 1.05,
    mentorPower: 1,
  },
  Indiferente: {
    type: 'Indiferente',
    category: 'negativa',
    shortEffect: 'Falta compromisso • Estagna fácil (Newgen)',
    description:
      'Baixa vontade nos treinos e pouco engajamento competitivo, estagnando rápido se não for cobrado.',
    trainingMult: 0.78,
    bigMatchBonus: 0.93,
    cardRiskMult: 1.0,
    mentorPower: 1,
  },
  Mercenário: {
    type: 'Mercenário',
    category: 'negativa',
    shortEffect: 'Evolui bem, mas força saída por salário maior (Newgen)',
    description:
      'Muito ambicioso com lealdade mínima: se destaca em campo, mas pede transferência na primeira proposta maior.',
    trainingMult: 1.08,
    bigMatchBonus: 1.02,
    cardRiskMult: 1.05,
    mentorPower: 2,
  },
  Temperamental: {
    type: 'Temperamental',
    category: 'negativa',
    shortEffect: 'Pavio curto • Acumula cartões e conflitos (Newgen)',
    description:
      'Temperamento explosivo e baixo profissionalismo — corre alto risco de expulsões bobas em jogos tensos.',
    trainingMult: 0.88,
    bigMatchBonus: 0.94,
    cardRiskMult: 1.55,
    mentorPower: 1,
  },
  Inconstante: {
    type: 'Inconstante',
    category: 'negativa',
    shortEffect: 'Sente pressão e desaba após sofrer gol (Newgen)',
    description:
      'Baixa autoestima e pouca resistência à pressão: oscila drasticamente em jogos grandes ou quando o time sai atrás.',
    trainingMult: 0.9,
    bigMatchBonus: 0.82,
    cardRiskMult: 1.05,
    mentorPower: 2,
  },
};

export function resolvePersonality(
  hidden: HiddenMentalAttributes,
  determinacao: number,
  lideranca: number,
  allowNegative: boolean
): PersonalityType {
  if (
    hidden.profissionalismo >= 17 &&
    hidden.ambicao >= 15 &&
    determinacao >= 15 &&
    hidden.lealdade >= 15 &&
    hidden.pressao >= 15 &&
    hidden.temperamento >= 15
  ) {
    return 'Cidadão Modelo';
  }
  if (hidden.profissionalismo >= 18) return 'Profissional Exemplar';
  if (hidden.profissionalismo >= 15 && hidden.ambicao >= 15 && hidden.temperamento <= 8) {
    return 'Perfeccionista';
  }
  if (lideranca >= 17 && hidden.profissionalismo >= 13) return 'Líder Carismático';
  if (lideranca >= 16) return 'Líder Natural';
  if (determinacao >= 15 && hidden.ambicao >= 14) return 'Decidido';

  if (allowNegative) {
    if (hidden.profissionalismo <= 4) return 'Preguiçoso';
    if (hidden.profissionalismo <= 6 && determinacao <= 8) return 'Indiferente';
    if (hidden.ambicao >= 15 && hidden.lealdade <= 5) return 'Mercenário';
    if (hidden.temperamento <= 5) return 'Temperamental';
    if (hidden.pressao <= 6) return 'Inconstante';
  }

  return 'Equilibrado';
}
