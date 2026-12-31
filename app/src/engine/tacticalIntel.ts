import {publish} from './clubLife';
import {routeTip,developFoot,trainingNames} from './footwork';
import { carriesByPosition } from './carryMetrics';
import {knowsScheme} from './legacyStories';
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
  extraLoad: number;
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
    extraLoad: 0,
  },
  saida_inversao: {
    id: 'saida_inversao',
    label: 'Saída + Inversão com Volante',
    shortLabel: 'Inversão',
    benefit: 'Melhora passes na saída e prepara o lado oposto para receber sob pressão.',
    tradeoff: 'Consome tempo de treino que iria para bola parada (-1,5% em escanteios).',
    passBonusPct: 3.5,
    shotBonusPct: 0,
    setPieceBonusPct: -1.5,
    defenseBonusPct: 0,
    extraLoad: 3,
  },
  bola_parada: {
    id: 'bola_parada',
    label: 'Jogada Ensaiada (Escanteios e Faltas)',
    shortLabel: 'Bola Parada',
    benefit: 'Melhora a execução de escanteios e faltas laterais.',
    tradeoff: 'Menos foco em transição defensiva aberta (-1% cobertura de contra-ataque).',
    passBonusPct: 0,
    shotBonusPct: 0.8,
    setPieceBonusPct: 6,
    defenseBonusPct: -1,
    extraLoad: 2,
  },
  finalizacao: {
    id: 'finalizacao',
    label: 'Finalização & Último Terço',
    shortLabel: 'Finalização',
    benefit: 'Melhora a precisão de chutes na área.',
    tradeoff: 'Aumenta a carga de treino do elenco.',
    passBonusPct: 0.5,
    shotBonusPct: 3.5,
    setPieceBonusPct: 0,
    defenseBonusPct: -0.5,
    extraLoad: 4,
  },
  transicao_defensiva: {
    id: 'transicao_defensiva',
    label: 'Compactação & Cobertura de Profundidade',
    shortLabel: 'Cobertura',
    benefit: 'Melhora interceptações nos primeiros cinco segundos após a perda.',
    tradeoff: 'Ritmo de ataque mais cauteloso (-1% ímpeto de finalização).',
    passBonusPct: 0,
    shotBonusPct: -1,
    setPieceBonusPct: 0,
    defenseBonusPct: 4,
    extraLoad: 3,
  },
  pressao_alta: {
    id: 'pressao_alta',
    label: 'Gatilhos de Pressão na Saída Rival',
    shortLabel: 'Pressão Alta',
    benefit: 'Antecipa a pressão alta sobre a saída rival.',
    tradeoff: 'Mais carga no treino e corridas para pressionar em campo.',
    passBonusPct: 0,
    shotBonusPct: 0.5,
    setPieceBonusPct: 0,
    defenseBonusPct: 1,
    extraLoad: 6,
  },
};

export interface ExtraSpecialistSession {
  fixtureId?: string;
  dateIso: string;
  playerIds: string[];
  focus: 'faltas' | 'escanteios' | 'penaltis' | 'finalizacao' | keyof typeof trainingNames;
}

export interface ObservedMatchPattern {
  routeTip?:string;
  coverage?:'video'|'resumo';
  exits?: [number,number,number];
  fixtureId: string;
  dateIso: string;
  opponentId: string;
  formation: FormationId;
  pressureSeconds?:number;
  focusPlay?: TeamTactic['inPossession']['focusPlay'];
  passingDirectness?: TeamTactic['inPossession']['passingDirectness'];
  defensiveLine?: TeamTactic['outOfPossession']['defensiveLine'];
  pressingIntensity?: TeamTactic['outOfPossession']['pressingIntensity'];
  cornerRoutine?: NonNullable<TeamTactic['setPieces']['cornerRoutine']>;
  dominantFlank?: 'left' | 'centre' | 'right';
  avgPassMetres?: number;
  lineHeightPct?: number;
  buildUpLosses: number;
  chancesCreated: number;
}

export interface PenaltyObservation {
  playerId: string;
  playerName: string;
  taken: number;
  scored: number;
  preferredSide?: 'esquerda' | 'centro' | 'direita';
  lastDateIso: string;
}

export interface ClubTacticalMemory {
  recentPatterns: ObservedMatchPattern[];
  /** Penalty takers observed across matches */
  penaltyBook: Record<string, PenaltyObservation>;
  /** Rival tactical leak from open full training sessions (fixture date -> intensity 0..1) */
  openTrainingLeakDate?: string;
  openTrainingLeakLevel?: number;
  exposure?:{source:'treino'|'coletiva'|'relato';at:string;until:string;formation:FormationId;focus:TeamTactic['inPossession']['focusPlay']};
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
  elapsedStart?:number;startedExtra?:number;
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
  finishing?: import('./opportunityMetrics').FinishingCounts;
  possessions?: import('./possessionMetrics').PossessionCounts;
  carriesByPosition?: ReturnType<typeof carriesByPosition>;
  userSide: 'home' | 'away';
  drillUsed: MatchPrepDrill;
  trainingFocusUsed: Club['trainingFocus'];
  rivalReadPct: number;
  neutralizedTrap: boolean;
  avgPassMetres?: number;
  defensiveLinePct?: number;
  flankShare?: { left: number; centre: number; right: number };
  buildUpShortPct: number;
  recoveries: number;
  highPressSeconds: number;
  setPieceGoals: number;
  setPieceRoutine: string;
  timedOrderComparison?: {
    orderLabel: string;
    minuteWindow: string;
    startElapsed?:number;endElapsed?:number;
    baseline?:number; beforeSwitches?:number;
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
export function observeSession(club:Club,at:string,until:string,source:'treino'|'coletiva'|'relato'){
  const mem=club.tacticalMemory??={recentPatterns:[],penaltyBook:{}};
  const previous=mem.exposure;
  if(previous?.until===until && (source!=='treino'||previous.source==='treino'))return;
  mem.openTrainingLeakDate=until;
  mem.openTrainingLeakLevel=source==='treino'?.35:source==='coletiva'?.2:.26;
  mem.exposure={source,at,until,formation:club.tactic.formation,focus:club.tactic.inPossession.focusPlay};
}

export function evaluatePatternPredictability(
  targetClub: Club,
  observerClub: Club,
  targetNextDateIso: string,
  formerAssistantBonus = false
): { level: number; flank: 'left' | 'centre' | 'right' | undefined; formationRepeat: number; reason: string } {
  const mem = targetClub.tacticalMemory;
  const recent=(mem?.recentPatterns??[]).filter(p=>p.dateIso<targetNextDateIso && (p.coverage!=='resumo'||!!p.exits)
    && Date.parse(targetNextDateIso)-Date.parse(p.dateIso)<=75*86400000);
  const analystPower = 0.55 + (observerClub.facilities?.scoutingLab?.level ?? 1) * 0.08 + observerClub.manager.stars * 0.05;

  let base = 0;
  let flank: 'left' | 'centre' | 'right' | undefined;
  let formationRepeat = 0;

  if (recent.length) {
    const sample = recent.slice(-4);
    const currentForm = sample.at(-1)!.formation;
    formationRepeat = sample.filter(p => p.formation === currentForm).length;
    const flankCounts: Record<'left' | 'centre' | 'right', number> = { left: 0, centre: 0, right: 0 };
    for(const p of sample){
      const total=p.exits?.reduce((a,b)=>a+b,0);
      if(p.exits && (!total||total<5||Math.max(...p.exits)/total<.42))continue;
      if(p.dominantFlank)flankCounts[p.dominantFlank]++;
    }
    const topFlank = (Object.entries(flankCounts) as Array<['left' | 'centre' | 'right', number]>).sort((a, b) => b[1] - a[1])[0];
    if (topFlank && topFlank[1] >= (sample.length===1?1:2)) {
      flank = topFlank[0];
      base += (topFlank[1] / sample.length) * 0.42;
    }
    const detailed=sample.filter(p=>p.coverage!=='resumo'&&p.passingDirectness);
    const shortStreak=detailed.filter(p=>p.passingDirectness===detailed.at(-1)?.passingDirectness).length;
    base += (formationRepeat / sample.length) * 0.28 + (shortStreak / sample.length) * 0.16;
  }

  if(recent.length===1)base*=.48;
  const last=recent.at(-1);
  if(last)base*=Math.max(.25,1-(Date.parse(targetNextDateIso)-Date.parse(last.dateIso))/(90*86400000));
  let leakReason='';
  const sighting=mem?.exposure;
  if(sighting && sighting.at<=targetNextDateIso && sighting.until>=targetNextDateIso){
    base+=mem?.openTrainingLeakLevel??0;
    const observed=sighting.focus;
    if(observed!=='equilibrado')flank=observed==='direita'?'right':observed==='esquerda'?'left':'centre';
    leakReason=(sighting.source==='treino'?'Treino aberto':sighting.source==='relato'?'Relato sobre o treino':'Declaração pública')+' em '+sighting.at+' · saída '+observed+'. O plano pode ter mudado.';
  }
  // Former assistant coach knows old scheme until you change formation/directness
  let assistantReason = '';
  if (formerAssistantBonus) {
    base += 0.22;
    assistantReason = 'Ex-auxiliar no banco rival conhece bem o esquema habitual.';
  }

  const level = clamp(Number((base * analystPower).toFixed(2)), 0, 0.92);
  const reason = leakReason || assistantReason || (recent.length===1 && flank? "Hipótese baseada em uma partida pelo "+FLANK_LABELS[flank]+".":level >= 0.45 && flank
    ? `Adversário observou ${formationRepeat} jogos recentes no ${recent.at(-1)?.formation} com saída frequente pelo ${FLANK_LABELS[flank]}.`
    : 'Padrões recentes ainda variados; rival tem leitura limitada.');

  return { level, flank, formationRepeat, reason };
}

/** AI manager selects a coherent weekly match preparation drill based on opponent & style. */
export function pickAIMatchPrepDrill(club: Club, opponent: Club, rivalReadOfSelf: number): MatchPrepDrill {
  if (club.manager.stars <= 2) return 'nenhum';
  if (rivalReadOfSelf >= 0.52) return 'saida_inversao';
  const oppLine = opponent.tacticalMemory?.recentPatterns.filter(p=>p.coverage!=='resumo').at(-1)?.defensiveLine;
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
  away: Club,
  controlledId=save?.userClubId
): MatchPreparationContext {
  const isFormerAsst = (mgrClub: Club, targetClub: Club) =>
    knowsScheme(save,mgrClub,targetClub);

  const awayRead = evaluatePatternPredictability(home, away, fixture.dateIso, isFormerAsst(away, home));
  const homeRead = evaluatePatternPredictability(away, home, fixture.dateIso, isFormerAsst(home, away));

  // Match preparation is fixed by the sessions completed before kickoff.
  const completed=(c:Club):MatchPrepDrill=>{
    const x=c.lastDrill;
    return x&&x.coach===c.manager.id&&x.day<=fixture.dateIso&&Date.parse(fixture.dateIso)-Date.parse(x.day)<=6*86400000
      && (!c.lastMatchIso||c.lastMatchIso<x.day)?x.kind:'nenhum';
  };
  const homeDrill=completed(home),awayDrill=completed(away);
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

  const homePrepSummary = MATCH_PREP_DRILLS[homeDrill].shortLabel+' · Foco '+home.trainingFocus;
  const awayPrepSummary = MATCH_PREP_DRILLS[awayDrill].shortLabel+' · Foco '+away.trainingFocus;
  const homeReadEffective=homeRead.level, awayReadEffective=awayRead.level;

  return {
    homeDrill,
    awayDrill,
    homeTrainingFocus: home.trainingFocus,
    awayTrainingFocus: away.trainingFocus,
    awayReadOfHome: Number(awayReadEffective.toFixed(2)),
    homeReadOfAway: Number(homeReadEffective.toFixed(2)),
    homeExposedFlank: awayReadEffective >= 0.23 ? awayRead.flank : undefined,
    awayExposedFlank: homeReadEffective >= 0.23 ? homeRead.flank : undefined,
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
    side: 'home' | 'away'
  ) => {
    if (!club) return;
    const tactic = side === 'home' ? state.homeTactic : state.awayTactic;
    const tel = state.spatial?.telemetry[side];
    const st = side === 'home' ? state.homeStats : state.awayStats;
    const exits=state.summaryExits?.[side];

    let dominantFlank: ObservedMatchPattern['dominantFlank'];
    if(tel && tel.opportunities>0){
      const {exitLeft:l,exitRight:r,exitCentral:m}=tel;
      dominantFlank=l>m&&l>r?'left':r>m&&r>l?'right':m>l&&m>r?'centre':undefined;
    } else if (tel && (tel.left + tel.centre + tel.right) > 0) {
      const {left:l,centre:m,right:r}=tel;
      dominantFlank=l>m&&l>r?'left':r>m&&r>l?'right':m>l&&m>r?'centre':undefined;
    }
    if(!tel&&exits){
        const [l,m,r]=exits;
        dominantFlank=l>m&&l>r?'left':r>m&&r>l?'right':m>l&&m>r?'centre':undefined;
    }
    const avgPassMetres = tel && tel.passCount > 0 ? Number((tel.passMetres / tel.passCount).toFixed(1)) : 0;
    const lineHeightPct = tel && tel.lineSamples > 0 ? Math.round(tel.lineSum / tel.lineSamples) : 0;
    const buildUpLosses = state.marks?.filter(m=>m.side===side&&m.kind==='loss').length??0;
    const chancesCreated = st.shots;
    // Infer only recurring, observable behaviour. A short summary has no tactical settings.
    for(const p of side==='home'?state.homePlayers:state.awayPlayers){
      const goals=state.feet?.[p.id]?.goals;
      if(goals?.[0] && goals[1])publish(save,'dois-pes-'+fixture.id+'-'+p.id,'Liga',club.id,
        p.name+' marcou com os dois pés',club.name+' · '+goals[0]+' de esquerda e '+goals[1]+' de direita na mesma partida.');
    }
    const observed:Partial<ObservedMatchPattern>={routeTip:routeTip(state.feet,side==='home'?state.homePlayers:state.awayPlayers)};
    if(tel){
      if(tel.passCount>=15)observed.passingDirectness=avgPassMetres<12?'muito_curto':avgPassMetres<16?'curto':avgPassMetres<20?'normal':avgPassMetres<25?'direto':'muito_direto';
      if(tel.lineSamples>=10)observed.defensiveLine=lineHeightPct<30?'baixa':lineHeightPct>=42?'alta':'media';
      observed.pressureSeconds=Math.round(tel.pressures);
      if(tel.observedCorner)observed.cornerRoutine=tel.observedCorner;
    }

    const mem: ClubTacticalMemory = club.tacticalMemory ?? { recentPatterns: [], penaltyBook: {} };
    mem.recentPatterns = [
      ...mem.recentPatterns.filter(p => p.fixtureId !== fixture.id),
      {
        coverage:tel?'video' as const:'resumo' as const,
        exits:tel?[tel.exitLeft,tel.exitCentral,tel.exitRight] as [number,number,number]:exits,
        fixtureId: fixture.id,
        dateIso: fixture.dateIso,
        opponentId: oppId,
        formation: tactic.formation,
        ...observed,
        dominantFlank,
        avgPassMetres:tel?.passCount?avgPassMetres:undefined,
        lineHeightPct:tel?.lineSamples?lineHeightPct:undefined,
        buildUpLosses,
        chancesCreated,
      },
    ].slice(-6);

    // Clear expired open-training leak after match day
    if (mem.openTrainingLeakDate && mem.openTrainingLeakDate <= fixture.dateIso) {
      delete mem.openTrainingLeakDate;
      delete mem.openTrainingLeakLevel;
      delete mem.exposure;
    }

    // Record observed penalty kicks taken by opponent players (domestic OR foreign!) into THIS club's penalty book
    if (oppId && oppPlayersList.length) {
      const oppPlayers = new Map(oppPlayersList.map(p => [p.id, p]));
      const observed = state.events
        .filter(e => e.teamId === oppId && e.finishType === 'pênalti' && e.playerId && (e.type === 'goal' || e.type === 'chance'))
        .map(e => ({ playerId: e.playerId!, scored: e.type === 'goal' }));
      observed.push(...(state.shootoutKicks ?? []).filter(k => k.side !== side));
      for (const kick of observed) {
        const taker = oppPlayers.get(kick.playerId);
        if (!taker) continue;
        const prev = mem.penaltyBook[taker.id];
        mem.penaltyBook[taker.id] = {
          playerId: taker.id, playerName: taker.name, taken: (prev?.taken ?? 0) + 1,
          scored: (prev?.scored ?? 0) + Number(kick.scored), lastDateIso: fixture.dateIso,
        };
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

  recordClub(home, fixture.awayClubId, state.awayPlayers, 'home');
  recordClub(away, fixture.homeClubId, state.homePlayers, 'away');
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

  const patterns = (oppClub.tacticalMemory?.recentPatterns ?? []).filter(p=>p.dateIso<(nextFixture?.dateIso??save.currentDateIso));
  const observedMatches = Math.max(patterns.length, allPlayed.length);
  const confidencePct = clamp(40 + scoutLv * 9 + Math.min(5, observedMatches) * 4, 45, 98);

  const observed: string[] = [];
  const hypotheses: string[] = [];

  if (patterns.length > 0) {
    const last = patterns[patterns.length - 1];
    if(last.routeTip&&confidencePct>=55)observed.push(last.routeTip);
    if(last.coverage==='resumo'){
      observed.push('Resumo da partida · '+last.formation+' e '+last.chancesCreated+' finalizações.'+(last.exits?' Saídas estimadas (esquerda, centro, direita) · '+last.exits.join(' / '):' Sem vídeo dos corredores.'));
    }else{
    observed.push([String(last.formation),last.avgPassMetres?`passe médio ${last.avgPassMetres} m`:'',
      last.lineHeightPct?`linha defensiva a ${last.lineHeightPct}%`:''].filter(Boolean).join(' · '));
    if(last.exits)observed.push('Saídas pela esquerda, pelo centro e pela direita · '+last.exits.join(' / ')+'.');
    if(last.cornerRoutine)observed.push('Último escanteio identificado · '+last.cornerRoutine.replaceAll('_',' ')+'.');
    }
  } else {
    hypotheses.push(`Hipótese (sem jogos recentes gravados): tendência de iniciar no ${oppClub.manager.preferredFormation} com estilo ${oppClub.manager.style}.`);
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

  const seen=patterns.filter(p=>p.coverage!=='resumo').at(-1);
  if (scoutLv >= 3 && seen && seen.coverage!=='resumo') {
    if(seen.pressureSeconds!==undefined)observed.push('Tempo de pressão registrado em campo · '+seen.pressureSeconds+' s de simulação.');
    if(seen.defensiveLine)observed.push('Altura média do bloco sem bola · '+seen.defensiveLine+'.');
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
  const isFormerAsst = knowsScheme(save,oppClub,userClub);
  const ourRead = evaluatePatternPredictability(userClub, oppClub, nextFixture?.dateIso ?? save.currentDateIso, isFormerAsst);
  const dominantFlank = seen?.dominantFlank ?? null;
  const recommendedDrill: MatchPrepDrill =
    ourRead.level >= 0.42 ? 'saida_inversao'
      : seen?.defensiveLine === 'alta' ? 'transicao_defensiva'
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
    predictedFormation: patterns.at(-1)?.formation ?? oppClub.manager.preferredFormation,
    dominantFlank,
    threatPlayers,
    absentees,
    rivalLearnedOurPattern: {
      detected: ourRead.level >= 0.42 || !!(userClub.tacticalMemory?.exposure && userClub.tacticalMemory.exposure.at<=save.currentDateIso && userClub.tacticalMemory.exposure.until>=save.currentDateIso),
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
    if(focus.startsWith('pe_')){
      if(p.preferredFoot==='Ambidestro'||(p.weakFoot??11)>=20)return {save,ok:false,message:p.name+' já domina os dois pés.'};
      if(focus==='pe_goleiro'&&p.macroPosition!=='GOL')return {save,ok:false,message:'Selecione um goleiro para treinar reposições.'};
      developFoot(p);
    }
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
    message: focus.startsWith('pe_')?'Treino bilateral realizado · +10 carga e −4 energia. Confira a evolução no plantel.':`Treino extra de ${focus} agendado para ${uniqueIds.length} atleta(s) (+bônus técnico no próximo jogo, +10 carga).`,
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
  const tel = match.spatial?.telemetry[userSide];
  const oppTel = match.spatial?.telemetry[oppSide];

  const drillUsed: MatchPrepDrill =
    userSide === 'home' ? (match.matchPrep?.homeDrill ?? 'nenhum') : (match.matchPrep?.awayDrill ?? 'nenhum');
  const trainingFocusUsed: Club['trainingFocus'] =
    userSide === 'home' ? (match.matchPrep?.homeTrainingFocus ?? 'balanceado') : (match.matchPrep?.awayTrainingFocus ?? 'balanceado');
  const rivalReadPct = Math.round(
    (userSide === 'home' ? (match.matchPrep?.awayReadOfHome ?? 0) : (match.matchPrep?.homeReadOfAway ?? 0)) * 100
  );
  const neutralizedTrap = (tel?.trapSwitches??0)>0;

  const avgPassMetres = tel && tel.passCount > 0 ? Number((tel.passMetres / tel.passCount).toFixed(1)) : undefined;
  const defensiveLinePct = tel && tel.lineSamples > 0 ? Math.round(tel.lineSum / tel.lineSamples) : undefined;
  const flankTotal = Math.max(1, (tel?.left ?? 0) + (tel?.centre ?? 0) + (tel?.right ?? 0));
  const flankShare = tel&&(tel.left+tel.centre+tel.right)>0?{
    left: Math.round(((tel?.left ?? 0) / flankTotal) * 100),
    centre: Math.round(((tel?.centre ?? 0) / flankTotal) * 100),
    right: Math.round(((tel?.right ?? 0) / flankTotal) * 100),
  }:undefined;
  const buildUpShortPct=tel?.buildUpShort?Math.round(100*tel.shortExitsCompleted/tel.buildUpShort):0;
  const recoveries = tel?.recoveries ?? myStats.tacklesWon;
  const highPressSeconds = Math.round(tel?.highPresses ?? 0);

  const userClubEvents = match.events.filter(e => e.teamId === userClubId);
  const setPieceGoals = userClubEvents.filter(
    e => e.type === 'goal' && (!!e.origin || e.finishType === 'falta direta' || !!e.reason?.startsWith('corner:'))
  ).length;
  const setPieceRoutine = [...new Set(userClubEvents.flatMap(e=>e.type==='goal'&&e.reason?.startsWith('corner:')?[e.reason.slice(7).replaceAll('_',' ')]:[]))].join(', ');

  const insights: string[] = [];
  if (drillUsed !== 'nenhum') {
    insights.push(`Treino pré-jogo aplicado: ${MATCH_PREP_DRILLS[drillUsed].label}.`);
  }
  if(tel?.traps){
    insights.push('Pressão na saída · '+tel.traps+' ações, '+tel.trapLosses+' perdas e '+tel.trapEscapes+' escapes, incluindo '+tel.trapSwitches+' inversões livres.');
  }else if(rivalReadPct>=40)insights.push('Havia sinais de estudo rival. Nenhuma pressão coordenada confirmada na saída.');
  if(!tel)insights.push('Súmula parcial. Sem dados de trajetória para avaliar as saídas.');
  else if(!tel.buildUpShort)insights.push('Sem tentativas de saída curta observadas.');
  else if (buildUpShortPct < 78) {
    insights.push(`Saídas curtas completas · ${buildUpShortPct}%. Interceptações sofridas na saída · ${match.marks?.filter(x=>x.side===userSide&&x.kind==='loss').length??0}.`);
  } else {
    insights.push(`Saída curta (${buildUpShortPct}% de passes certos${avgPassMetres===undefined?'':', média '+avgPassMetres+' m'}).`);
  }
  if (setPieceGoals > 0) {
    insights.push('Gols de bola parada · '+setPieceGoals+'.'+(setPieceRoutine?' Jogada identificada em escanteio · '+setPieceRoutine+'.':''));
  }
  if (oppTel && oppTel.lineSamples > 0 && oppTel.lineSum / oppTel.lineSamples > 44 && myStats.shots < oppStats.shots) {
    insights.push(`Adversário subiu a linha a ${Math.round(oppTel.lineSum / oppTel.lineSamples)}%: ataques em profundidade podem explorar as costas.`);
  }

  // Evaluate timed order comparison if one was used during the match
  let timedOrderComparison: PostMatchTacticalReport['timedOrderComparison'];
  const timed = match.timedOrderReport?.[userSide];
  if (timed) {
    const [start,end]=timed.startElapsed!==undefined&&timed.endElapsed!==undefined?[timed.startElapsed,timed.endElapsed]:timed.minuteWindow.match(/\d+/g)!.map(Number);
    const verdict = end<=start?'Tempo insuficiente para avaliar a ordem.':start<end-start?'Sem intervalo anterior completo para comparação.':
      'Em '+(end-start)+' min, '+(timed.afterErrors===timed.beforeErrors?'o mesmo número de':timed.afterErrors<timed.beforeErrors?'menos':'mais')+
      ' passes interceptados na saída e '+(timed.afterChances===timed.beforeChances?'o mesmo número de':timed.afterChances>timed.beforeChances?'mais':'menos')+' finalizações.';
    timedOrderComparison = { ...timed, verdict };
    insights.push(`${timed.orderLabel} (${timed.minuteWindow}): ${verdict}`);
  }

  // Actionable market suggestion if build-up struggled
  let suggestedMarketRole: PostMatchTacticalReport['suggestedMarketRole'];
  if ((tel?.buildUpShort??0)>=20 && buildUpShortPct < 78 && (match.marks?.filter(m=>m.side===userSide&&m.kind==='loss').length??0)>=6) {
    suggestedMarketRole = {
      macro: 'MEI',
      label: 'Buscar volante/meia de passe longo',
      reason: 'Um volante construtor melhora a virada de jogo sob pressão rival.',
    };
  } else if (myStats.shots>=10 && myStats.xg>=2 && (userSide === 'home' ? match.homeGoals : match.awayGoals) === 0) {
    insights.push('A equipe criou chances e ficou sem marcar. Reveja as finalizações antes de avaliar o elenco.');  }

  return {
    userSide,
    finishing:match.spatial?.telemetry.finishing?.counts,
    possessions:match.spatial?.telemetry.possessions?.counts,
    carriesByPosition:match.spatial?.telemetry.carries ? carriesByPosition(match.spatial.telemetry) : undefined,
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
