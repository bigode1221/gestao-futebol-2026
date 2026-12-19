import type {
  Club,
  Fixture,
  FormationId,
  GameSave,
  MatchEvent,
  Player,
  TeamTactic,
} from './types';
import type { LiveMatchState } from './matchEngine';
import { hashSeed } from './cutscene/scenes';
import { ROLES } from './roles';

export type MatchPrepDrill =
  | 'nenhum'
  | 'saida_inversao'
  | 'bola_parada'
  | 'finalizacao'
  | 'transicao_defensiva'
  | 'pressao_alta';

export interface MatchPrepDrillInfo {
  id: MatchPrepDrill;
  label: string;
  shortLabel: string;
  benefit: string;
  tradeoff: string;
  passBonusPct: number;
  shotBonusPct: number;
  setPieceBonusPct: number;
  defenseBonusPct: number;
  pressBonusPct: number;
  extraLoad: number;
  neutralizesFlankTrap: boolean;
}

export const MATCH_PREP_DRILLS: Record<MatchPrepDrill, MatchPrepDrillInfo> = {
  nenhum: {
    id: 'nenhum',
    label: 'Rotina padrão (sem foco extra)',
    shortLabel: 'Padrão',
    benefit: 'Preserva o entrosamento geral e mantém o elenco descansado.',
    tradeoff: 'Não cria surpresa tática contra rivais que já estudaram sua saída.',
    passBonusPct: 0,
    shotBonusPct: 0,
    setPieceBonusPct: 0,
    defenseBonusPct: 0,
    pressBonusPct: 0,
    extraLoad: 0,
    neutralizesFlankTrap: false,
  },
  saida_inversao: {
    id: 'saida_inversao',
    label: 'Saída + Inversão com Volante',
    shortLabel: 'Inversão',
    benefit: '+3,5% precisão na construção e anula encaixe rival no seu lado forte.',
    tradeoff: 'Consome tempo de treino que iria para bola parada (-1,5% em escanteios).',
    passBonusPct: 3.5,
    shotBonusPct: 0,
    setPieceBonusPct: -1.5,
    defenseBonusPct: 0,
    pressBonusPct: 0,
    extraLoad: 3,
    neutralizesFlankTrap: true,
  },
  bola_parada: {
    id: 'bola_parada',
    label: 'Jogada Ensaiada (Escanteios e Faltas)',
    shortLabel: 'Bola Parada',
    benefit: '+6% precisão em escanteios/faltas laterais e bônus na rotina treinada.',
    tradeoff: 'Menos foco em transição defensiva aberta (-1% cobertura de contra-ataque).',
    passBonusPct: 0,
    shotBonusPct: 0.8,
    setPieceBonusPct: 6,
    defenseBonusPct: -1,
    pressBonusPct: 0,
    extraLoad: 2,
    neutralizesFlankTrap: false,
  },
  finalizacao: {
    id: 'finalizacao',
    label: 'Finalização & Último Terço',
    shortLabel: 'Finalização',
    benefit: '+3,5% compostura e precisão de chutes na área.',
    tradeoff: 'Carga física extra (+4 carga semanal) para atacantes e meias.',
    passBonusPct: 0.5,
    shotBonusPct: 3.5,
    setPieceBonusPct: 0,
    defenseBonusPct: -0.5,
    pressBonusPct: 0,
    extraLoad: 4,
    neutralizesFlankTrap: false,
  },
  transicao_defensiva: {
    id: 'transicao_defensiva',
    label: 'Compactação & Cobertura de Profundidade',
    shortLabel: 'Cobertura',
    benefit: '+4% antecipação e marcação contra bolas nas costas e contra-ataques.',
    tradeoff: 'Ritmo de ataque mais cauteloso (-1% ímpeto de finalização).',
    passBonusPct: 0,
    shotBonusPct: -1,
    setPieceBonusPct: 0,
    defenseBonusPct: 4,
    pressBonusPct: 1,
    extraLoad: 3,
    neutralizesFlankTrap: false,
  },
  pressao_alta: {
    id: 'pressao_alta',
    label: 'Gatilhos de Pressão na Saída Rival',
    shortLabel: 'Pressão Alta',
    benefit: '+4,5% eficiência de pressão e desarme no campo adversário.',
    tradeoff: 'Desgaste adicional (+6 carga semanal e maior consumo de energia em campo).',
    passBonusPct: 0,
    shotBonusPct: 0.5,
    setPieceBonusPct: 0,
    defenseBonusPct: 1,
    pressBonusPct: 4.5,
    extraLoad: 6,
    neutralizesFlankTrap: false,
  },
};

export interface ExtraSpecialistSession {
  fixtureId?: string;
  dateIso: string;
  playerIds: string[];
  focus: 'faltas' | 'escanteios' | 'penaltis' | 'finalizacao';
}

export interface ObservedMatchPattern {
  fixtureId: string;
  dateIso: string;
  opponentId: string;
  formation: FormationId;
  focusPlay: TeamTactic['inPossession']['focusPlay'];
  passingDirectness: TeamTactic['inPossession']['passingDirectness'];
  defensiveLine: TeamTactic['outOfPossession']['defensiveLine'];
  pressingIntensity: TeamTactic['outOfPossession']['pressingIntensity'];
  cornerRoutine: NonNullable<TeamTactic['setPieces']['cornerRoutine']>;
  dominantFlank: 'left' | 'centre' | 'right';
  avgPassMetres: number;
  lineHeightPct: number;
  buildUpLosses: number;
  chancesCreated: number;
}

export interface PenaltyObservation {
  playerId: string;
  playerName: string;
  taken: number;
  scored: number;
  preferredSide: 'esquerda' | 'centro' | 'direita';
  lastDateIso: string;
}

export interface ClubTacticalMemory {
  recentPatterns: ObservedMatchPattern[];
  /** Penalty takers observed across matches */
  penaltyBook: Record<string, PenaltyObservation>;
  /** Rival tactical leak from open full training sessions (fixture date -> intensity 0..1) */
  openTrainingLeakDate?: string;
  openTrainingLeakLevel?: number;
  /** Saved tactical variation note */
  savedVariations?: Array<{
    id: string;
    name: string;
    dateIso: string;
    formation: FormationId;
    focusPlay: TeamTactic['inPossession']['focusPlay'];
    switchPlay: boolean;
    passingDirectness: TeamTactic['inPossession']['passingDirectness'];
    note: string;
  }>;
}

export interface MatchPreparationContext {
  homeDrill: MatchPrepDrill;
  awayDrill: MatchPrepDrill;
  homeTrainingFocus: Club['trainingFocus'];
  awayTrainingFocus: Club['trainingFocus'];
  /** 0..1: how well away team studied home's recurring exit patterns */
  awayReadOfHome: number;
  /** 0..1: how well home team studied away's recurring exit patterns */
  homeReadOfAway: number;
  homeExposedFlank?: 'left' | 'centre' | 'right';
  awayExposedFlank?: 'left' | 'centre' | 'right';
  homeExtraSpecialists: string[];
  awayExtraSpecialists: string[];
  homeExtraFocus?: ExtraSpecialistSession['focus'];
  awayExtraFocus?: ExtraSpecialistSession['focus'];
  /** Player IDs whose penalty habits the opposing goalkeeper studied */
  homeStudiedTakers: string[];
  awayStudiedTakers: string[];
  homePrepSummary: string;
  awayPrepSummary: string;
}

export interface OpponentDossier {
  opponentId: string;
  opponentName: string;
  scoutLevel: number;
  confidencePct: number;
  observedMatches: number;
  observed: string[];
  hypotheses: string[];
  recentResults: Array<{ opponentShort: string; score: string; outcome: 'V' | 'E' | 'D'; dateIso: string }>;
  recentTransfers: string[];
  formationChanges: string[];
  predictedFormation: FormationId;
  dominantFlank: 'left' | 'centre' | 'right' | null;
  threatPlayers: Array<{ id: string; name: string; pos: string; ovr: number; goals: number }>;
  absentees: Array<{ id: string; name: string; reason: string }>;
  rivalLearnedOurPattern: {
    detected: boolean;
    levelPct: number;
    flankLabel: string;
    explanation: string;
    recommendedDrill: MatchPrepDrill;
  };
  studiedPenaltyTakers: PenaltyObservation[];
}

export interface LiveTimedOrder {
  kind: 'inverter_lado' | 'lateral_construtor' | 'buscar_centroavante';
  label: string;
  startedMinute: number;
  expiresMinute: number;
  beforeBuildUpErrors: number;
  beforeChances: number;
  beforeWeakSideReceptions: number;
  beforeAvgStamina: number;
}

export interface PostMatchTacticalReport {
  userSide: 'home' | 'away';
  drillUsed: MatchPrepDrill;
  trainingFocusUsed: Club['trainingFocus'];
  rivalReadPct: number;
  neutralizedTrap: boolean;
  avgPassMetres: number;
  defensiveLinePct: number;
  flankShare: { left: number; centre: number; right: number };
  buildUpShortPct: number;
  recoveries: number;
  highPressSeconds: number;
  setPieceGoals: number;
  setPieceRoutine: string;
  timedOrderComparison?: {
    orderLabel: string;
    minuteWindow: string;
    beforeErrors: number;
    afterErrors: number;
    beforeChances: number;
    afterChances: number;
    weakSideReceptionsGain: number;
    staminaCost: number;
    verdict: string;
  };
  insights: string[];
  canSaveVariation: boolean;
  suggestedMarketRole?: { macro: Player['macroPosition']; label: string; reason: string };
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

const FLANK_LABELS: Record<'left' | 'centre' | 'right', string> = {
  left: 'corredor esquerdo',
  centre: 'corredor central',
  right: 'corredor direito',
};

/** Evaluates how predictable a club's recent tactical pattern is to an opponent analyst. */
export function evaluatePatternPredictability(
  targetClub: Club,
  observerClub: Club,
  targetNextDateIso: string,
  formerAssistantBonus = false
): { level: number; flank: 'left' | 'centre' | 'right' | undefined; formationRepeat: number; reason: string } {
  const mem = targetClub.tacticalMemory;
  const recent = mem?.recentPatterns ?? [];
  const analystPower = 0.55 + (observerClub.facilities?.scoutingLab?.level ?? 1) * 0.08 + observerClub.manager.stars * 0.05;

  let base = 0;
  let flank: 'left' | 'centre' | 'right' | undefined;
  let formationRepeat = 0;

  if (recent.length >= 2) {
    const sample = recent.slice(-4);
    const currentForm = targetClub.tactic.formation;
    formationRepeat = sample.filter(p => p.formation === currentForm).length;
    const flankCounts: Record<'left' | 'centre' | 'right', number> = { left: 0, centre: 0, right: 0 };
    for (const p of sample) flankCounts[p.dominantFlank]++;
    const topFlank = (Object.entries(flankCounts) as Array<['left' | 'centre' | 'right', number]>).sort((a, b) => b[1] - a[1])[0];
    if (topFlank && topFlank[1] >= 2) {
      flank = topFlank[0];
      base += (topFlank[1] / sample.length) * 0.42;
    }
    const shortStreak = sample.filter(p => p.passingDirectness === targetClub.tactic.inPossession.passingDirectness).length;
    base += (formationRepeat / sample.length) * 0.28 + (shortStreak / sample.length) * 0.16;
  }

  // Open full training leak gives rival direct sight of the planned setup
  let leakReason = '';
  if (mem?.openTrainingLeakDate && mem.openTrainingLeakDate >= targetNextDateIso && (mem.openTrainingLeakLevel ?? 0) > 0) {
    base += mem.openTrainingLeakLevel!;
    leakReason = 'Treino aberto completo permitiu observação direta do adversário.';
  }

  // Former assistant coach knows old scheme until you change formation/directness
  let assistantReason = '';
  if (formerAssistantBonus && recent.length > 0 && recent[recent.length - 1].formation === targetClub.tactic.formation) {
    base += 0.22;
    assistantReason = 'Ex-auxiliar no banco rival conhece bem o esquema habitual.';
  }

  const level = clamp(Number((base * analystPower).toFixed(2)), 0, 0.92);
  const reason = leakReason || assistantReason || (level >= 0.45 && flank
    ? `Adversário observou ${formationRepeat} jogos recentes no ${targetClub.tactic.formation} com saída frequente pelo ${FLANK_LABELS[flank]}.`
    : 'Padrões recentes ainda variados; rival tem leitura limitada.');

  return { level, flank, formationRepeat, reason };
}

/** AI manager selects a coherent weekly match preparation drill based on opponent & style. */
export function pickAIMatchPrepDrill(club: Club, opponent: Club, rivalReadOfSelf: number): MatchPrepDrill {
  if (club.manager.stars <= 2) return 'nenhum';
  if (rivalReadOfSelf >= 0.52) return 'saida_inversao';
  const oppLine = opponent.tactic.outOfPossession.defensiveLine;
  if (oppLine === 'alta' && club.manager.style === 'Contra-Ataque') return 'transicao_defensiva';
  if (club.manager.style === 'Gegenpress') return 'pressao_alta';
  if (club.manager.style === 'Retranca Organizada') return 'bola_parada';
  if (club.manager.style === 'Posse de Bola') return 'saida_inversao';
  return opponent.reputation > club.reputation + 4 ? 'transicao_defensiva' : 'finalizacao';
}

export function buildMatchPrepContext(
  save: GameSave | undefined,
  fixture: Fixture,
  home: Club,
  away: Club
): MatchPreparationContext {
  const isFormerAsst = (mgrClub: Club, targetClub: Club) =>
    Boolean(save?.careerMemory?.formerAssistants?.some(a => a.currentClubId === mgrClub.id && a.originClubId === targetClub.id));

  const awayRead = evaluatePatternPredictability(home, away, fixture.dateIso, isFormerAsst(away, home));
  const homeRead = evaluatePatternPredictability(away, home, fixture.dateIso, isFormerAsst(home, away));

  const homeDrill: MatchPrepDrill =
    save && home.id === save.userClubId
      ? (home.matchPrepDrill ?? 'nenhum')
      : pickAIMatchPrepDrill(home, away, awayRead.level);

  const awayDrill: MatchPrepDrill =
    save && away.id === save.userClubId
      ? (away.matchPrepDrill ?? 'nenhum')
      : pickAIMatchPrepDrill(away, home, homeRead.level);

  const homeExtra = home.extraSpecialistSession && (
    home.extraSpecialistSession.fixtureId
      ? home.extraSpecialistSession.fixtureId === fixture.id
      : (!save || home.extraSpecialistSession.dateIso >= fixture.dateIso || home.extraSpecialistSession.dateIso >= save.currentDateIso)
  ) ? home.extraSpecialistSession : undefined;
  const awayExtra = away.extraSpecialistSession && (
    away.extraSpecialistSession.fixtureId
      ? away.extraSpecialistSession.fixtureId === fixture.id
      : (!save || away.extraSpecialistSession.dateIso >= fixture.dateIso || away.extraSpecialistSession.dateIso >= save.currentDateIso)
  ) ? away.extraSpecialistSession : undefined;

  // Goalkeeper penalty book: which opponent takers have been observed in prior matches?
  const homeBook = home.tacticalMemory?.penaltyBook ?? {};
  const awayBook = away.tacticalMemory?.penaltyBook ?? {};
  const homeStudiedTakers = away.players.filter(p => (homeBook[p.id]?.taken ?? 0) > 0).map(p => p.id);
  const awayStudiedTakers = home.players.filter(p => (awayBook[p.id]?.taken ?? 0) > 0).map(p => p.id);

  const homeReadEffective = MATCH_PREP_DRILLS[awayDrill].neutralizesFlankTrap ? Math.max(0, homeRead.level - 0.45) : homeRead.level;
  const awayReadEffective = MATCH_PREP_DRILLS[homeDrill].neutralizesFlankTrap ? Math.max(0, awayRead.level - 0.45) : awayRead.level;

  const homePrepSummary = `${MATCH_PREP_DRILLS[homeDrill].shortLabel} · Foco ${home.trainingFocus}`;
  const awayPrepSummary = `${MATCH_PREP_DRILLS[awayDrill].shortLabel} · Foco ${away.trainingFocus}`;

  return {
    homeDrill,
    awayDrill,
    homeTrainingFocus: home.trainingFocus,
    awayTrainingFocus: away.trainingFocus,
    awayReadOfHome: Number(awayReadEffective.toFixed(2)),
    homeReadOfAway: Number(homeReadEffective.toFixed(2)),
    homeExposedFlank: awayReadEffective >= 0.35 ? awayRead.flank : undefined,
    awayExposedFlank: homeReadEffective >= 0.35 ? homeRead.flank : undefined,
    homeExtraSpecialists: homeExtra?.playerIds ?? [],
    awayExtraSpecialists: awayExtra?.playerIds ?? [],
    homeExtraFocus: homeExtra?.focus,
    awayExtraFocus: awayExtra?.focus,
    homeStudiedTakers,
    awayStudiedTakers,
    homePrepSummary,
    awayPrepSummary,
  };
}

/** Records real observed match patterns & penalty kicks after a fixture concludes. */
export function recordPostMatchTacticalMemory(
  save: GameSave,
  fixture: Fixture,
  state: LiveMatchState
): void {
  const home = save.clubs.find(c => c.id === fixture.homeClubId);
  const away = save.clubs.find(c => c.id === fixture.awayClubId);

  const recordClub = (
    club: Club | undefined,
    oppId: string,
    oppPlayersList: Player[],
    oppPenaltyTakerId: string | undefined,
    side: 'home' | 'away'
  ) => {
    if (!club) return;
    const tactic = side === 'home' ? state.homeTactic : state.awayTactic;
    const tel = state.spatial?.telemetry[side];
    const st = side === 'home' ? state.homeStats : state.awayStats;

    let dominantFlank: 'left' | 'centre' | 'right' = 'centre';
    if (tel && (tel.left + tel.centre + tel.right) > 0) {
      if (tel.left >= tel.centre && tel.left >= tel.right) dominantFlank = 'left';
      else if (tel.right >= tel.centre && tel.right >= tel.left) dominantFlank = 'right';
    } else if (tactic.inPossession.focusPlay === 'esquerda') dominantFlank = 'left';
    else if (tactic.inPossession.focusPlay === 'direita') dominantFlank = 'right';

    const avgPassMetres = tel && tel.passCount > 0 ? Number((tel.passMetres / tel.passCount).toFixed(1)) : 18;
    const lineHeightPct = tel && tel.lineSamples > 0 ? Math.round(tel.lineSum / tel.lineSamples) : 38;
    const buildUpLosses = Math.max(0, st.passesAttempted - st.passesCompleted);
    const chancesCreated = st.shots;

    const mem: ClubTacticalMemory = club.tacticalMemory ?? { recentPatterns: [], penaltyBook: {} };
    mem.recentPatterns = [
      ...mem.recentPatterns.filter(p => p.fixtureId !== fixture.id),
      {
        fixtureId: fixture.id,
        dateIso: fixture.dateIso,
        opponentId: oppId,
        formation: tactic.formation,
        focusPlay: tactic.inPossession.focusPlay,
        passingDirectness: tactic.inPossession.passingDirectness,
        defensiveLine: tactic.outOfPossession.defensiveLine,
        pressingIntensity: tactic.outOfPossession.pressingIntensity,
        cornerRoutine: tactic.setPieces.cornerRoutine ?? 'primeira_trave',
        dominantFlank,
        avgPassMetres,
        lineHeightPct,
        buildUpLosses,
        chancesCreated,
      },
    ].slice(-6);

    // Clear expired open-training leak after match day
    if (mem.openTrainingLeakDate && mem.openTrainingLeakDate <= fixture.dateIso) {
      delete mem.openTrainingLeakDate;
      delete mem.openTrainingLeakLevel;
    }

    // Record observed penalty kicks taken by opponent players (domestic OR foreign!) into THIS club's penalty book
    if (oppId && oppPlayersList.length) {
      const oppPlayers = new Map(oppPlayersList.map(p => [p.id, p]));
      const penEvents = state.events.filter(
        e => e.teamId === oppId && (e.finishType === 'pênalti' || /p[êe]nalti/i.test(e.text)) && e.playerId
      );
      for (const e of penEvents) {
        const taker = oppPlayers.get(e.playerId!);
        if (!taker) continue;
        const prev = mem.penaltyBook[taker.id];
        const sides = ['esquerda', 'centro', 'direita'] as const;
        const pref = prev?.preferredSide ?? sides[hashSeed(taker.id + taker.preferredFoot) % 3];
        mem.penaltyBook[taker.id] = {
          playerId: taker.id,
          playerName: taker.name,
          taken: (prev?.taken ?? 0) + 1,
          scored: (prev?.scored ?? 0) + (e.type === 'goal' ? 1 : 0),
          preferredSide: pref,
          lastDateIso: fixture.dateIso,
        };
      }
      // Also record designated opponent penalty taker if scoutingLab >= 3
      if ((club.facilities?.scoutingLab?.level ?? 1) >= 3 && oppPenaltyTakerId) {
        const taker = oppPlayers.get(oppPenaltyTakerId);
        if (taker && !mem.penaltyBook[taker.id]) {
          const sides = ['esquerda', 'centro', 'direita'] as const;
          mem.penaltyBook[taker.id] = {
            playerId: taker.id,
            playerName: taker.name,
            taken: 1,
            scored: 1,
            preferredSide: sides[hashSeed(taker.id + taker.preferredFoot) % 3],
            lastDateIso: fixture.dateIso,
          };
        }
      }
      // Keep penalty book bounded for mobile save performance
      const entries = Object.entries(mem.penaltyBook);
      if (entries.length > 48) {
        entries.sort((a, b) => b[1].lastDateIso.localeCompare(a[1].lastDateIso));
        mem.penaltyBook = Object.fromEntries(entries.slice(0, 48));
      }
    }

    club.tacticalMemory = mem;

    // Clear consumed extra specialist session
    if (
      club.extraSpecialistSession &&
      (club.extraSpecialistSession.fixtureId === fixture.id || club.extraSpecialistSession.dateIso <= fixture.dateIso)
    ) {
      delete club.extraSpecialistSession;
    }
  };

  recordClub(home, fixture.awayClubId, state.awayPlayers, state.awayTactic.setPieces.penaltyTakerId ?? undefined, 'home');
  recordClub(away, fixture.homeClubId, state.homePlayers, state.homeTactic.setPieces.penaltyTakerId ?? undefined, 'away');
}

/** Builds a rich opponent scouting dossier distinguishing confirmed observations from hypotheses. */
export function buildOpponentDossier(save: GameSave, userClub: Club, oppClub: Club, nextFixture?: Fixture | null): OpponentDossier {
  const scoutLv = userClub.facilities?.scoutingLab?.level ?? 1;
  const clubMap = new Map(save.clubs.map(c => [c.id, c]));

  const allPlayed = [...save.fixtures, ...save.cupFixtures, ...(save.continentalFixtures ?? [])]
    .filter(f => f.played && (f.homeClubId === oppClub.id || f.awayClubId === oppClub.id))
    .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
    .slice(0, 5);

  const recentResults = allPlayed.map(f => {
    const isH = f.homeClubId === oppClub.id;
    const oppId = isH ? f.awayClubId : f.homeClubId;
    const gf = isH ? f.homeGoals : f.awayGoals;
    const ga = isH ? f.awayGoals : f.homeGoals;
    const outcome: 'V' | 'E' | 'D' = gf > ga ? 'V' : gf === ga ? 'E' : 'D';
    const otherClub = clubMap.get(oppId) ?? save.world?.foreignClubs?.find(c => c.id === oppId);
    return {
      opponentShort: otherClub?.shortName ?? oppId.slice(0, 3).toUpperCase(),
      score: `${gf}-${ga}`,
      outcome,
      dateIso: f.dateIso,
    };
  });

  const patterns = oppClub.tacticalMemory?.recentPatterns ?? [];
  const observedMatches = Math.max(patterns.length, allPlayed.length);
  const confidencePct = clamp(40 + scoutLv * 9 + Math.min(5, observedMatches) * 4, 45, 98);

  const observed: string[] = [];
  const hypotheses: string[] = [];

  if (patterns.length > 0) {
    const last = patterns[patterns.length - 1];
    observed.push(`Formação recente observada: ${last.formation} (passe médio ${last.avgPassMetres}m, linha defensiva a ${last.lineHeightPct}%).`);
    observed.push(`Circulação preferencial pelo ${FLANK_LABELS[last.dominantFlank]} e escanteio na ${last.cornerRoutine.replaceAll('_', ' ')}.`);
  } else {
    hypotheses.push(`Hipótese (sem jogos recentes gravados): tendência de iniciar no ${oppClub.tactic.formation} com estilo ${oppClub.manager.style}.`);
  }

  if (recentResults.length > 0) {
    const wins = recentResults.filter(r => r.outcome === 'V').length;
    const losses = recentResults.filter(r => r.outcome === 'D').length;
    observed.push(`Últimos ${recentResults.length} jogos: ${wins}V ${recentResults.length - wins - losses}E ${losses}D.`);
  }

  const formationChanges: string[] = [];
  for (let i = 1; i < patterns.length; i++) {
    if (patterns[i].formation !== patterns[i - 1].formation) {
      formationChanges.push(`Mudou de ${patterns[i - 1].formation} para ${patterns[i].formation} em ${patterns[i].dateIso}.`);
    }
  }
  if (formationChanges.length > 0) {
    observed.push(formationChanges[formationChanges.length - 1]);
  }

  // Recent transfers involving opponent from social posts / signed sales
  const recentTransfers: string[] = [];
  for (const s of save.signedSales ?? []) {
    if (s.buyerId === oppClub.id) recentTransfers.push(`Acordo futuro de compra (R$ ${s.fee}M)`);
    if (s.sellerId === oppClub.id) recentTransfers.push(`Venda agendada (R$ ${s.fee}M)`);
  }
  for (const post of save.socialPosts.slice(0, 30)) {
    if (post.headline && (post.headline.includes(oppClub.name) || post.body.includes(oppClub.name)) &&
      /NEGÓCIO|EMPRÉSTIMO|apresenta/i.test(post.headline)) {
      recentTransfers.push(post.headline);
    }
    if (recentTransfers.length >= 3) break;
  }

  // Hypotheses based on manager profile & scouting lab
  if (scoutLv >= 2) {
    if (oppClub.manager.stars >= 4) {
      hypotheses.push(`Hipótese IA (${oppClub.manager.stars}★): tende a ajustar pressão e largura se ficar atrás após o intervalo.`);
    } else {
      hypotheses.push(`Hipótese IA (${oppClub.manager.stars}★): pouca adaptação tática no 2º tempo; mudanças de ritmo após 55' costumam abrir espaços.`);
    }
  } else {
    hypotheses.push(`Evolua a Sala de Análise & Scout (atual Nv.${scoutLv}) para separar tendências confirmadas de hipóteses do adversário.`);
  }

  if (scoutLv >= 3) {
    observed.push(`Linha defensiva configurada em "${oppClub.tactic.outOfPossession.defensiveLine}" e pressão "${oppClub.tactic.outOfPossession.pressingIntensity}".`);
  } else {
    hypotheses.push(`Hipótese de marcação: bloco compatível com estilo "${oppClub.manager.style}".`);
  }

  const threatPlayers = [...oppClub.players]
    .filter(p => p.injuryDays <= 0)
    .sort((a, b) => (b.overall + b.stats.gols * 1.5) - (a.overall + a.stats.gols * 1.5))
    .slice(0, 3)
    .map(p => ({ id: p.id, name: p.name, pos: ROLES[p.naturalRole].shortName, ovr: p.overall, goals: p.stats.gols }));

  const absentees = oppClub.players
    .filter(p => p.injuryDays > 0 || (nextFixture && (p.discipline?.[nextFixture.competition]?.suspended ?? 0) > 0))
    .slice(0, 4)
    .map(p => ({
      id: p.id,
      name: p.name,
      reason: p.injuryDays > 0 ? `Lesionado (${p.injuryDays}d)` : 'Suspenso',
    }));

  // Has rival learned OUR recurring exit pattern?
  const isFormerAsst = Boolean(save.careerMemory?.formerAssistants?.some(a => a.currentClubId === oppClub.id && a.originClubId === userClub.id));
  const ourRead = evaluatePatternPredictability(userClub, oppClub, nextFixture?.dateIso ?? save.currentDateIso, isFormerAsst);
  const dominantFlank = patterns.length > 0 ? patterns[patterns.length - 1].dominantFlank : null;
  const recommendedDrill: MatchPrepDrill =
    ourRead.level >= 0.42 ? 'saida_inversao'
      : oppClub.tactic.outOfPossession.defensiveLine === 'alta' ? 'transicao_defensiva'
        : oppClub.reputation > userClub.reputation + 4 ? 'bola_parada' : 'finalizacao';

  const userBook = userClub.tacticalMemory?.penaltyBook ?? {};
  const studiedPenaltyTakers = oppClub.players
    .map(p => userBook[p.id])
    .filter((entry): entry is PenaltyObservation => Boolean(entry && entry.taken > 0));

  return {
    opponentId: oppClub.id,
    opponentName: oppClub.name,
    scoutLevel: scoutLv,
    confidencePct,
    observedMatches,
    observed,
    hypotheses,
    recentResults,
    recentTransfers,
    formationChanges,
    predictedFormation: patterns.at(-1)?.formation ?? oppClub.tactic.formation,
    dominantFlank,
    threatPlayers,
    absentees,
    rivalLearnedOurPattern: {
      detected: ourRead.level >= 0.42,
      levelPct: Math.round(ourRead.level * 100),
      flankLabel: ourRead.flank ? FLANK_LABELS[ourRead.flank] : 'saída principal',
      explanation: ourRead.reason,
      recommendedDrill,
    },
    studiedPenaltyTakers,
  };
}

/** Schedules an optional extra specialist training session ("Luz acesa no CT") with load tradeoff & 1-per-match limit. */
export function scheduleExtraSpecialistTraining(
  save: GameSave,
  playerIds: string[],
  focus: ExtraSpecialistSession['focus'],
  nextFixture?: Fixture | null
): { save: GameSave; ok: boolean; warning?: string; message: string } {
  const uniqueIds = Array.from(new Set(playerIds)).slice(0, 2);
  if (!uniqueIds.length) return { save, ok: false, message: 'Escolha 1 ou 2 atletas para a sessão extra.' };
  const next = structuredClone(save);
  const club = next.clubs.find(c => c.id === next.userClubId);
  if (!club) return { save, ok: false, message: 'Clube indisponível.' };

  const targetDate = nextFixture?.dateIso ?? next.currentDateIso;
  if (
    club.extraSpecialistSession &&
    ((nextFixture?.id && club.extraSpecialistSession.fixtureId === nextFixture.id) ||
      club.extraSpecialistSession.dateIso === targetDate)
  ) {
    return { save, ok: false, message: 'Sessão extra já agendada para o próximo jogo (1 por partida).' };
  }

  const warnings: string[] = [];
  for (const id of uniqueIds) {
    const p = club.players.find(x => x.id === id);
    if (!p || p.injuryDays > 0) return { save, ok: false, message: 'Atleta indisponível ou lesionado.' };
    if ((p.trainingLoad ?? 28) > 60 || p.stamina < 72) {
      warnings.push(`${p.name} está perto do limite físico (energia ${Math.round(p.stamina)}%, carga ${Math.round(p.trainingLoad ?? 28)}).`);
    }
    p.trainingLoad = clamp((p.trainingLoad ?? 28) + 10, 0, 100);
    p.stamina = clamp(p.stamina - 4, 0, 100);
    const gainRoll = (hashSeed(`${save.id}|extra|${targetDate}|${p.id}|${focus}`) % 100) / 100;
    if (focus === 'faltas' && gainRoll < 0.35) p.attributes.faltas = Math.min(20, (p.attributes.faltas ?? 12) + 1);
    if (focus === 'escanteios' && gainRoll < 0.35) p.attributes.escanteios = Math.min(20, (p.attributes.escanteios ?? 12) + 1);
  }

  club.extraSpecialistSession = {
    fixtureId: nextFixture?.id,
    dateIso: targetDate,
    playerIds: uniqueIds,
    focus,
  };
  return {
    save: next,
    ok: true,
    warning: warnings.join(' '),
    message: `Treino extra de ${focus} agendado para ${uniqueIds.length} atleta(s) (+bônus técnico no próximo jogo, +10 carga).`,
  };
}

/** Saves a successful match variation into club.tacticalMemory.savedVariations (PDF p.6). */
export function saveTacticalVariationFromMatch(
  save: GameSave,
  match: LiveMatchState,
  applyNow = false
): { save: GameSave; message: string } {
  const next = structuredClone(save);
  const club = next.clubs.find(c => c.id === next.userClubId);
  if (!club) return { save, message: 'Clube indisponível.' };
  const side: 'home' | 'away' = match.homeClubId === club.id ? 'home' : 'away';
  const tactic = side === 'home' ? match.homeTactic : match.awayTactic;
  const timed = match.timedOrderReport?.[side];
  const switchPlay = Boolean(tactic.inPossession.switchPlay || timed?.orderLabel.toLowerCase().includes('invers'));
  const name = timed ? `${tactic.formation} · ${timed.orderLabel}` : `${tactic.formation} · Variação R${match.round}`;
  club.tacticalMemory ??= { recentPatterns: [], penaltyBook: {} };
  club.tacticalMemory.savedVariations = [
    {
      id: `var-${match.fixtureId}`,
      name,
      dateIso: next.currentDateIso,
      formation: tactic.formation,
      focusPlay: tactic.inPossession.focusPlay,
      switchPlay,
      passingDirectness: tactic.inPossession.passingDirectness,
      note: timed
        ? `Salva após ${timed.orderLabel} (${timed.minuteWindow}).`
        : `Salva após ensaio ${MATCH_PREP_DRILLS[side === 'home' ? (match.matchPrep?.homeDrill ?? 'nenhum') : (match.matchPrep?.awayDrill ?? 'nenhum')].shortLabel}.`,
    },
    ...(club.tacticalMemory.savedVariations ?? []).filter(v => v.id !== `var-${match.fixtureId}`),
  ].slice(0, 6);
  if (applyNow) {
    club.tactic.inPossession.switchPlay = switchPlay;
    club.tactic.inPossession.focusPlay = tactic.inPossession.focusPlay;
    club.tactic.inPossession.passingDirectness = tactic.inPossession.passingDirectness;
  }
  return {
    save: next,
    message: `Variação "${name}" salva${applyNow ? ' e aplicada à tática base' : ' no caderno tático'}!`,
  };
}

/** Generates a concrete post-match tactical report connecting pre-match prep, live orders & telemetry. */
export function buildPostMatchTacticalReport(match: LiveMatchState, userClubId: string): PostMatchTacticalReport {
  const userSide: 'home' | 'away' = match.homeClubId === userClubId ? 'home' : 'away';
  const oppSide: 'home' | 'away' = userSide === 'home' ? 'away' : 'home';
  const myStats = userSide === 'home' ? match.homeStats : match.awayStats;
  const oppStats = userSide === 'home' ? match.awayStats : match.homeStats;
  const myTactic = userSide === 'home' ? match.homeTactic : match.awayTactic;
  const tel = match.spatial?.telemetry[userSide];
  const oppTel = match.spatial?.telemetry[oppSide];

  const drillUsed: MatchPrepDrill =
    userSide === 'home' ? (match.matchPrep?.homeDrill ?? 'nenhum') : (match.matchPrep?.awayDrill ?? 'nenhum');
  const trainingFocusUsed: Club['trainingFocus'] =
    userSide === 'home' ? (match.matchPrep?.homeTrainingFocus ?? 'balanceado') : (match.matchPrep?.awayTrainingFocus ?? 'balanceado');
  const rivalReadPct = Math.round(
    (userSide === 'home' ? (match.matchPrep?.awayReadOfHome ?? 0) : (match.matchPrep?.homeReadOfAway ?? 0)) * 100
  );
  const neutralizedTrap = MATCH_PREP_DRILLS[drillUsed].neutralizesFlankTrap;

  const avgPassMetres = tel && tel.passCount > 0 ? Number((tel.passMetres / tel.passCount).toFixed(1)) : 18.5;
  const defensiveLinePct = tel && tel.lineSamples > 0 ? Math.round(tel.lineSum / tel.lineSamples) : 40;
  const flankTotal = Math.max(1, (tel?.left ?? 0) + (tel?.centre ?? 0) + (tel?.right ?? 0));
  const flankShare = {
    left: Math.round(((tel?.left ?? 0) / flankTotal) * 100),
    centre: Math.round(((tel?.centre ?? 0) / flankTotal) * 100),
    right: Math.round(((tel?.right ?? 0) / flankTotal) * 100),
  };
  const buildUpShortPct = myStats.passesAttempted > 0 ? Math.round((myStats.passesCompleted / myStats.passesAttempted) * 100) : 80;
  const recoveries = tel?.recoveries ?? myStats.tacklesWon;
  const highPressSeconds = Math.round(tel?.highPresses ?? 0);

  const userClubEvents = match.events.filter(e => e.teamId === userClubId);
  const setPieceGoals = userClubEvents.filter(
    e => e.type === 'goal' && (e.finishType === 'falta direta' || e.finishType === 'cabeça' || /escanteio|falta|ensaiada/i.test(e.text))
  ).length;
  const setPieceRoutine = (myTactic.setPieces.cornerRoutine ?? 'primeira_trave').replaceAll('_', ' ');

  const insights: string[] = [];
  if (drillUsed !== 'nenhum') {
    insights.push(`Treino pré-jogo aplicado: ${MATCH_PREP_DRILLS[drillUsed].label}.`);
  }
  if (rivalReadPct >= 40) {
    insights.push(
      neutralizedTrap
        ? `Rival tentou encaixar pressão no seu lado habitual (${rivalReadPct}% leitura), mas o ensaio de inversão abriu escapes.`
        : `O adversário previu sua saída (${rivalReadPct}% de leitura tática). Ensaiar inversão ou variar o lado de saída reduz perdas.`
    );
  }
  if (buildUpShortPct < 78) {
    insights.push(`Saída sob pressão: aproveitamento de passes em ${buildUpShortPct}% (${myStats.passesAttempted - myStats.passesCompleted} erros).`);
  } else {
    insights.push(`Circulação sólida (${buildUpShortPct}% de passes certos, média ${avgPassMetres}m).`);
  }
  if (setPieceGoals > 0) {
    insights.push(`Bola parada decisiva: ${setPieceGoals} gol(s) ligado(s) à rotina "${setPieceRoutine}".`);
  }
  if (oppTel && oppTel.lineSamples > 0 && oppTel.lineSum / oppTel.lineSamples > 44 && myStats.shots < oppStats.shots) {
    insights.push(`Adversário subiu a linha a ${Math.round(oppTel.lineSum / oppTel.lineSamples)}%: ataques em profundidade podem explorar as costas.`);
  }

  // Evaluate timed order comparison if one was used during the match
  let timedOrderComparison: PostMatchTacticalReport['timedOrderComparison'];
  const timed = match.timedOrderReport?.[userSide];
  if (timed) {
    const verdict =
      timed.afterChances > timed.beforeChances || timed.afterErrors < timed.beforeErrors
        ? 'O ajuste temporário produziu melhora direta na saída e criação.'
        : 'O ajuste reduziu desgaste pontual, mas o rival conseguiu recompor.';
    timedOrderComparison = { ...timed, verdict };
    insights.push(`${timed.orderLabel} (${timed.minuteWindow}): ${verdict}`);
  }

  // Actionable market suggestion if build-up struggled
  let suggestedMarketRole: PostMatchTacticalReport['suggestedMarketRole'];
  if (buildUpShortPct < 78 || (rivalReadPct >= 45 && !neutralizedTrap)) {
    suggestedMarketRole = {
      macro: 'MEI',
      label: 'Buscar volante/meia de passe longo',
      reason: 'Um volante construtor melhora a virada de jogo sob pressão rival.',
    };
  } else if (myStats.shots >= 10 && (userSide === 'home' ? match.homeGoals : match.awayGoals) === 0) {
    suggestedMarketRole = {
      macro: 'ATA',
      label: 'Buscar finalizador no mercado',
      reason: 'A equipe criou volume, mas faltou conversão na área.',
    };
  }

  return {
    userSide,
    drillUsed,
    trainingFocusUsed,
    rivalReadPct,
    neutralizedTrap,
    avgPassMetres,
    defensiveLinePct,
    flankShare,
    buildUpShortPct,
    recoveries,
    highPressSeconds,
    setPieceGoals,
    setPieceRoutine,
    timedOrderComparison,
    insights,
    canSaveVariation: Boolean(timedOrderComparison || drillUsed === 'saida_inversao'),
    suggestedMarketRole,
  };
}
