import {generateFoot} from './footwork';
import { ensureFootProfile } from './roles';
import { stadiumCapacity, projectState } from './clubCampus';
import { resolvePersonality } from './personalities';
import type {
  Club,
  ClubFacilities,
  FaceRegion,
  FacilityKey,
  MacroPosition,
  Player,
  PlayerAttributes,
  RoleId,
} from './types';

export interface FacilityDefinition {
  key: FacilityKey;
  name: string;
  icon: string;
  shortRole: string;
  description: string;
  upgradeCostsM: [number, number, number, number]; // Lv1->2, 2->3, 3->4, 4->5
  buildRounds: [number, number, number, number];
  weeklyMaintenanceM: [number, number, number, number, number]; // Lv1..5
  levelSummary: (level: number) => string;
}

export const STADIUM_CAPACITIES = [15000, 28000, 42000, 60000, 78000];

export const FACILITY_DEFS: Record<FacilityKey, FacilityDefinition> = {
  stadium: {
    key: 'stadium',
    name: 'Estádio & Arena',
    icon: '🏟️',
    shortRole: 'Capacidade, Gramado & Fator Casa',
    description:
      'Aumenta a capacidade de público, melhora a qualidade do gramado (favorecendo passe curto e reduzindo lesões) e amplia o Fator Casa.',
    upgradeCostsM: [12, 24, 42, 68],
    buildRounds: [3, 4, 5, 6],
    weeklyMaintenanceM: [0.18, 0.34, 0.55, 0.85, 1.25],
    levelSummary: (lv) =>
      `${(STADIUM_CAPACITIES[lv - 1] / 1000).toFixed(0)} mil lugares • Gramado Nv.${lv} • Fator Casa +${lv * 2}%`,
  },
  hospital: {
    key: 'hospital',
    name: 'Hospital Esportivo',
    icon: '🏥',
    shortRole: 'Reabilitação & Prevenção',
    description:
      'Acelera a recuperação de atletas lesionados e reduz drasticamente lesões musculares em times que pressionam muito (Gegenpress).',
    upgradeCostsM: [6, 13, 22, 34],
    buildRounds: [2, 3, 4, 5],
    weeklyMaintenanceM: [0.1, 0.18, 0.3, 0.48, 0.72],
    levelSummary: (lv) => `Recuperação -${lv * 9}% dias • Risco lesão -${lv * 10}%`,
  },
  training: {
    key: 'training',
    name: 'Centro de Treinamento',
    icon: '⚽',
    shortRole: 'Técnica, Tática & Funções',
    description:
      'Acelera evolução de atributos técnicos, aumenta o ganho semanal de Familiaridade Tática e adapta atletas mais rápido a novas Funções Dinâmicas.',
    upgradeCostsM: [7, 15, 26, 40],
    buildRounds: [2, 3, 4, 5],
    weeklyMaintenanceM: [0.12, 0.22, 0.36, 0.54, 0.78],
    levelSummary: (lv) => `Familiaridade +${lv + 1}%/sem • Evolução técnica x${(1 + lv * 0.12).toFixed(2)}`,
  },
  gym: {
    key: 'gym',
    name: 'Academia & Fisiologia',
    icon: '🏋️',
    shortRole: 'Fôlego (Stamina) & Físico',
    description:
      'Melhora atributos físicos, acelera a recuperação de fôlego entre uma rodada e outra e reduz o desgaste nos 15 minutos finais das partidas.',
    upgradeCostsM: [5, 11, 19, 30],
    buildRounds: [2, 3, 3, 4],
    weeklyMaintenanceM: [0.09, 0.16, 0.27, 0.42, 0.62],
    levelSummary: (lv) => `Recuperação +${14 + lv * 3} stamina/sem • Desgaste final -${lv * 6}%`,
  },
  psychology: {
    key: 'psychology',
    name: 'Centro de Psicologia',
    icon: '🧠',
    shortRole: 'Mental, Moral & Personalidades',
    description:
      'Recupera moral após derrotas, blinda atletas Inconstantes em jogos grandes, reduz cartões em Temperamentais e potencializa a Mentoria.',
    upgradeCostsM: [5, 10, 18, 28],
    buildRounds: [2, 2, 3, 4],
    weeklyMaintenanceM: [0.08, 0.15, 0.25, 0.38, 0.56],
    levelSummary: (lv) => `Proteção mental +${lv * 12}% • Mentoria +${lv * 10}% • Sessões individuais`,
  },
  youthAcademy: {
    key: 'youthAcademy',
    name: 'Categorias de Base',
    icon: '🌱',
    shortRole: 'Fábrica de Newgens & Joias',
    description:
      'Aumenta a qualidade e potencial (POT) das fornadas de Newgens, eleva a chance de personalidades positivas (Cidadão Modelo) e amplia captação regional.',
    upgradeCostsM: [8, 16, 28, 44],
    buildRounds: [3, 3, 4, 5],
    weeklyMaintenanceM: [0.14, 0.24, 0.38, 0.58, 0.85],
    levelSummary: (lv) => `Potencial médio base ${72 + lv * 4}–${80 + lv * 3} • +${lv * 8}% joias positivas`,
  },
  scoutingLab: {
    key: 'scoutingLab',
    name: 'Sala de Análise & Scout',
    icon: '🔭',
    shortRole: 'Dossiê IA Rival & Olheiros',
    description:
      'Revela personalidades ocultas no mercado de transferências e entrega relatório pré-jogo sobre como a IA do técnico rival costuma reagir no 2º tempo.',
    upgradeCostsM: [5, 11, 19, 30],
    buildRounds: [2, 2, 3, 4],
    weeklyMaintenanceM: [0.08, 0.16, 0.26, 0.4, 0.58],
    levelSummary: (lv) => `Precisão scout ${55 + lv * 9}% • Dossiê IA rival Nv.${lv}`,
  },
};

export const FACILITY_LIST: FacilityDefinition[] = Object.values(FACILITY_DEFS);

export function createInitialFacilities(reputation: number, startingBudgetM?: number): ClubFacilities {
  // Initial investment profile only. Existing construction levels are authoritative.
  const cashAdjustment = typeof startingBudgetM === 'number' && Number.isFinite(startingBudgetM)
    ? Math.max(-3, Math.min(3, (startingBudgetM - 48) / 12)) : 0;
  const profile = reputation + cashAdjustment;
  const baseLv = profile >= 85 ? 3 : profile >= 76 ? 2 : 1;
  return {
    stadium: { level: Math.min(4, baseLv + (profile >= 87 ? 1 : 0)), upgradingRoundsLeft: 0 },
    hospital: { level: baseLv, upgradingRoundsLeft: 0 },
    training: { level: baseLv, upgradingRoundsLeft: 0 },
    gym: { level: baseLv, upgradingRoundsLeft: 0 },
    psychology: { level: Math.max(1, baseLv - 1), upgradingRoundsLeft: 0 },
    youthAcademy: { level: baseLv, upgradingRoundsLeft: 0 },
    scoutingLab: { level: Math.max(1, baseLv - 1), upgradingRoundsLeft: 0 },
  };
}

export function getWeeklyMaintenanceCostM(facilities: ClubFacilities): number {
  let total = 0;
  for (const def of FACILITY_LIST) {
    const lv = Math.max(1, Math.min(5, facilities[def.key].level));
    total += def.weeklyMaintenanceM[lv - 1];
  }
  return Number(total.toFixed(2));
}

export interface TicketEconomicsResult {
  capacity: number;
  fairPrice: number;
  occupancyPct: number;
  expectedAttendance: number;
  expectedRevenueM: number;
  homeAdvantageBonusPct: number;
  fanMoodDelta: number;
  verdict: 'Popular (Caldeirão)' | 'Preço Justo' | 'Caro' | 'Abusivo (Boicote!)';
}

/**
 * Curva de demanda anti-exploit para ingressos:
 * - Preço justo depende do estádio, reputação, confiança da torcida e se é Clássico!
 * - Subir além do razoável esvazia drasticamente a arquibancada -> receita cai,
 *   Fator Casa zera e gera protestos no Twitter da Bola!
 */
export function simulateTicketEconomics(params: {
  club: Club;
  fanConfidence: number;
  isDerby: boolean;
  ticketPrice?: number;
}): TicketEconomicsResult {
  const { club, fanConfidence, isDerby } = params;
  const price = params.ticketPrice ?? club.ticketPrice;
  const stadiumLv = club.facilities.stadium.level;
  const capacity = stadiumCapacity(club);

  const fairPrice = Math.round(
    36 +
      stadiumLv * 11 +
      (club.reputation - 65) * 0.85 +
      (fanConfidence - 50) * 0.25 +
      (isDerby ? 22 : 0)
  );

  const ratio = price / Math.max(25, fairPrice);

  let occupancy = 0.86;
  if (ratio <= 0.8) {
    occupancy = Math.min(0.99, 0.94 + (0.8 - ratio) * 0.25);
  } else if (ratio <= 1.12) {
    occupancy = 0.92 - (ratio - 0.8) * 0.45;
  } else if (ratio <= 1.45) {
    occupancy = 0.77 - (ratio - 1.12) * 1.18;
  } else {
    // Boicote forte da torcida se abusar do preço!
    occupancy = Math.max(0.11, 0.38 - (ratio - 1.45) * 0.65);
  }

  // Confiança da torcida e clássico influenciam a lotação
  const moodMult = 0.78 + (fanConfidence / 100) * 0.3;
  const derbyBoost = isDerby ? 1.14 : 1.0;
  const comfort=1+projectState(club,'lighting').level*.012+projectState(club,'roof').level*.018;
  const finalOcc = Math.max(0.1, Math.min(1.0, occupancy * moodMult * derbyBoost * comfort));
  const expectedAttendance = Math.round(capacity * finalOcc);
  const expectedRevenueM = Number(((expectedAttendance * (price+projectState(club,'hospitality').level*3)) / 1_000_000).toFixed(2));

  let verdict: TicketEconomicsResult['verdict'] = 'Preço Justo';
  let fanMoodDelta = 0;
  if (ratio <= 0.85) {
    verdict = 'Popular (Caldeirão)';
    fanMoodDelta = 3;
  } else if (ratio <= 1.15) {
    verdict = 'Preço Justo';
    fanMoodDelta = 1;
  } else if (ratio <= 1.4) {
    verdict = 'Caro';
    fanMoodDelta = -3;
  } else {
    verdict = 'Abusivo (Boicote!)';
    fanMoodDelta = -9;
  }

  const homeAdvantageBonusPct = Math.round(finalOcc * (4 + stadiumLv * 1.6));

  return {
    capacity,
    fairPrice,
    occupancyPct: Math.round(finalOcc * 100),
    expectedAttendance,
    expectedRevenueM,
    homeAdvantageBonusPct,
    fanMoodDelta,
    verdict,
  };
}

export function getRivalScoutReport(oppClub: Club, scoutLevel: number): string[] {
  const lines: string[] = [];
  lines.push(
    `Técnico ${oppClub.manager.name} (${oppClub.manager.stars}★) joga no ${oppClub.tactic.formation} com estilo "${oppClub.manager.style}".`
  );

  if (scoutLevel >= 2) {
    const keyPlayer = [...oppClub.players].sort((a, b) => b.overall - a.overall)[0];
    if (keyPlayer) {
      lines.push(
        `Perigo principal: ${keyPlayer.name} (${keyPlayer.macroPosition}, OVR ${keyPlayer.overall}) — atenção especial à marcação.`
      );
    }
  }

  if (scoutLevel >= 3) {
    if (oppClub.manager.stars >= 5) {
      lines.push(
        `⚠️ Alerta IA 5★: costuma ler o jogo no intervalo e mudar para 3-5-2 ou 3-4-3 explorando linha alta ou meio-campo vazio.`
      );
    } else if (oppClub.manager.stars <= 2) {
      lines.push(
        `✅ Brecha tática: técnico ${oppClub.manager.stars}★ tem pouca adaptação no 2º tempo — mudar ritmo/postura após 55' costuma quebrar o time dele.`
      );
    } else {
      lines.push(
        `ℹ️ Comportamento IA: reage ao placar adiantando linhas se sair atrás e fechando o bloco após os 74' se estiver vencendo.`
      );
    }
  }

  if (scoutLevel >= 4) {
    lines.push(
      `Linha defensiva adversária configurada em "${oppClub.tactic.outOfPossession.defensiveLine}" e pressão "${oppClub.tactic.outOfPossession.pressingIntensity}".`
    );
  }

  return lines;
}

export function generateYouthIntakePlayers(club: Club, seasonYear: number): Player[] {
  const lv = club.facilities.youthAcademy.level;
  const macros: Array<{ macro: MacroPosition; role: RoleId }> = [
    { macro: 'GOL', role: 'gk_classic' },
    { macro: 'DEF', role: 'cb_ball_playing' },
    { macro: 'MEI', role: 'am_playmaker' },
    { macro: 'ATA', role: 'wg_inverted' },
  ];
  const firstNames = ['Cauã', 'João Pedro', 'Breno', 'Vitor Hugo', 'Enzo', 'Thales', 'Matheus', 'Ryan', 'Henrique'];
  const lastNames = ['Moura', 'Teixeira', 'Silveira', 'Queiroz', 'Ramos', 'Lacerda', 'Duarte', 'Ferreira', 'Pinto'];
  const regions: FaceRegion[] = ['brasil', 'brasil', 'brasil', 'cone_sul', 'africa'];

  return macros.map((slot, idx) => {
    const overall = Math.min(76, Math.max(58, 57 + lv * 3 + Math.floor(Math.random() * 5)));
    const potential = Math.min(95, Math.max(overall + 8, 72 + lv * 4 + Math.floor(Math.random() * 9)));
    const baseAttr = Math.round(((overall - 45) / 45) * 10 + 7);
    const r = () => Math.max(4, Math.min(20, baseAttr + Math.floor((Math.random() - 0.45) * 6)));

    const attributes: PlayerAttributes = {
      finalizacao: r(),
      passe: r(),
      visao: r(),
      drible: r(),
      desarme: r(),
      marcacao: r(),
      cruzamento: r(),
      reflexos: slot.macro==='GOL'?Math.min(20,r()+3):5,
      jogoComPes: r(),
      velocidade: Math.min(20, r() + 2),
      resistencia: r(),
      forca: Math.max(5, r() - 1),
      impulsao: r(),
      posicionamento: r(),
      antecipacao: r(),
      decisoes: r(),
      agressividade: r(),
      determinacao: Math.min(20, 8 + lv * 2 + Math.floor(Math.random() * 6)),
      lideranca: Math.min(18, 6 + Math.floor(Math.random() * 9)),
    };

    const positiveBoost = lv * 2;
    const hidden = {
      profissionalismo: Math.min(20, Math.max(2, Math.floor(Math.random() * 15) + positiveBoost)),
      ambicao: Math.min(20, Math.max(5, Math.floor(Math.random() * 14) + positiveBoost)),
      lealdade: Math.min(20, Math.max(3, Math.floor(Math.random() * 15) + lv)),
      pressao: Math.min(20, Math.max(3, Math.floor(Math.random() * 15) + lv)),
      temperamento: Math.min(20, Math.max(3, Math.floor(Math.random() * 15) + lv)),
    };

    const personality = resolvePersonality(hidden, attributes.determinacao, attributes.lideranca, true);
    const region = regions[Math.floor(Math.random() * regions.length)];

    return ensureFootProfile({
      id: `${club.id}-ng-${seasonYear}-${idx + 1}-${Date.now().toString().slice(-3)}`,
      name: `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`,
      age: 16 + Math.floor(Math.random() * 3),
      nationality: region === 'brasil' ? 'Brasil' : region === 'cone_sul' ? 'Uruguai' : 'Angola',
      region,
      macroPosition: slot.macro,
      preferredFoot: generateFoot(Math.random()),
      naturalRole: slot.role,
      attributes,
      hidden,
      personality,
      isNewgen: true,
      faceSeed: Math.floor(Math.random() * 999999),
      overall,
      potential,
      stamina: 95,
      morale: 85,
      intimacy: 72,
      injuryDays: 0,
      injuryRisk: 'Baixo',
      wageWeekly: 4,
      contract:{until:seasonYear+2,status:'promessa'},
      marketValue: Number((1.2 + lv * 0.6).toFixed(1)),
      stats: { jogos: 0, gols: 0, assistencias: 0, cartoesAmarelos: 0, cartoesVermelhos: 0, notaAcumulada: 0 },
    });
  });
}
