import {wetPitch} from './stadiumStories';
import { preparedRoleFit } from './matchSkills';
import { startPairPeriod } from './partnerships';
import { currentOrders, markingKey } from './marking';
import { fitLineup } from './formations';
import { venuePlan, type VenuePlan } from './venue/model';
import { fixtureKickoff, kickoffLight, type CampusLight } from './fixtureTime';
import type { PlayerActions } from './types';
import { preparedClub, restDays, travelLoad, canBeSelected } from './clubWeek';
import type { LiveEdit } from './spatialMatch';
import { refreshLiveRatings, STARTING_RATING, type RatingSnapshot } from './playerRatings';
import { simulateSectorAttendance, type SectorMatchReport } from './sectorAttendance';
import { buildMatchPrepContext, type LiveTimedOrder, type MatchPreparationContext } from './tacticalIntel';
import { suspended, type BenchState } from './phase2Match';
import { workloadFactor } from './fitness';
import { BETA_ENGINE_AUDIT_ENABLED, probabilityTrace, type ProbabilityTrace, type MatchAuditEntry } from './matchAudit';
import { resolveMatchKitColors } from './kitContrast';
import { projectState } from './clubCampus';
import { initSpatial, spatialDots, playSpatialMinute, secondHalf, type SpatialState } from './spatialMatch';
import { applyFormationChange } from './formations';
import { PERSONALITIES } from './personalities';
import {
  buildDuelSetup,
  createSeededRng,
  resolveDuelAndAction,
  type DiceLog,
} from './playChain';
import { calculateRoleAffinity, ROLES } from './roles';
import type {
  AssistantCoach,
  Club,
  Fixture,
  FormationId,
  GameSave,
  MatchEvent,
  MatchTeamStats,
  Mentality,
  Player,
  PressMatchEffect,
  TeamTactic,
} from './types';

export interface PitchDotState {
  intervention?: import('./boxPlay').Intervention;
  yellow?: number;
  playerId: string;
  slotIndex: number;
  shirtNumber: number;
  shortName: string;
  roleShort: string;
  team: 'home' | 'away';
  x: number;
  y: number;
  hasBall: boolean;
  stamina: number;
}

export interface MatchMicroStep {
  signal?:import('./matchAudio').Signal;
  keeperHands?:string;
  impact?:{kind:'post'|'bar'|'out'|'net'|'corner'|'rebound'|'catch',height:number,shooter?:string,power?:number,bigChance?:boolean};
  strike?:{id:string;dx:number;dz:number;foot?:-1|1};
  throwMotion?: import("./restarts").ThrowMotion;
  individualMetrics?: Record<string, PlayerActions>;
  tacticalMetrics?: import('./spatialMatch').TacticalMetrics;
  homeTactic?: TeamTactic;
  awayTactic?: TeamTactic;
  liveDisplayedRatings?: RatingSnapshot;
  referee?: {x:number;y:number};
  ballFromX: number;
  ballFromY: number;
  ballX: number;
  ballY: number;
  ballCarrierId: string | null;
  ballCarrierName: string;
  passTrailKind: 'pass' | 'shot' | 'dribble' | 'none';
  phaseLabel: string;
  dots: PitchDotState[];
  isHighlight?: boolean;
  ballAction?: {kind:'hold'|'throw'|'header'|'volley'|'cross';playerId:string};
  ballHeight?: number; ballFlight?: boolean; ballRestart?: boolean;
  homeGoals?: number; awayGoals?: number;
  banner?: LiveActionBanner | null;
  activeDuel?: LiveMatchState['activeDuel']; duelSummary?: DuelSummary;
  homeStats?: MatchTeamStats; awayStats?: MatchTeamStats;
  eventCount?: number; logSeq?: number;
  ownerTeamId?: string; attackStage?: 0|1|2|3;
}

export interface LiveActionBanner {
  review?: 'confirmado'|'anulado';
  id: number;
  kind: 'goal' | 'save' | 'chance' | 'ai_tactic' | 'yellow' | 'red' | 'sub' | 'halftime' | 'fulltime' | 'duel';
  title: string;
  subtitle: string;
  accentColor: string;
}

export interface AssistantTip {
  assistantName: string;
  stars: number;
  diagnosis: string;
  suggestionLabel: string;
  patch: {
    mentality?: Mentality;
    pressingIntensity?: TeamTactic['outOfPossession']['pressingIntensity'];
    defensiveLine?: TeamTactic['outOfPossession']['defensiveLine'];
    width?: TeamTactic['inPossession']['width'];
    tempo?: TeamTactic['inPossession']['tempo'];
    engagementBlock?: TeamTactic['outOfPossession']['engagementBlock'];
    passingDirectness?: TeamTactic['inPossession']['passingDirectness'];
    whenBallLost?: TeamTactic['inTransition']['whenBallLost'];
  };
  applied?: boolean;
}

export interface DuelSummary {
  flankHomeWon: number;
  flankAwayWon: number;
  midHomeWon: number;
  midAwayWon: number;
  boxHomeWon: number;
  boxAwayWon: number;
}

export interface LiveMatchState {
  lockerTalks?: import("./press/model").Speech[];
  venue?: VenuePlan;
  venueLight?: CampusLight;
  fixtureId: string;
  competition: Fixture['competition'];
  cupStage?: Fixture['cupStage'];
  cupLeg?: 1|2;
  priorHome?:number;
  priorAway?:number;
  continentalTier?: Fixture['continentalTier'];
  continentalStage?: Fixture['continentalStage'];
  isDerby: boolean;
  matchConditions?: { wet?:boolean; homeRest: number|null; awayRest: number|null; awayTravel: number; pitch: number; occupancy: number };
  matchPrep?: MatchPreparationContext;
  matchMoments?:import('./careerScenes').CareerScene[];
  sectorReport?: SectorMatchReport;
  userAcademy?:Record<string,number>; sharedSeconds?:Record<number,number>;
  marks?:Array<{minute:number;frame:number;side:'home'|'away';kind:'loss'|'shot'|'switch';player:string;path:number[]}>;
  timedOrder?: Partial<Record<'home' | 'away', LiveTimedOrder>>;
  timedOrderReport?: Partial<Record<'home' | 'away', {
    orderLabel: string;
    minuteWindow: string;
    baseline?:number; beforeSwitches?:number;
    beforeErrors: number;
    afterErrors: number;
    beforeChances: number;
    afterChances: number;
    weakSideReceptionsGain: number;
    staminaCost: number;
  }>>;
  round: number;
  minute: number;
  finished: boolean;
  isHalftime: boolean;
  needsPenalties: boolean;
  shootoutKicks?: {side:'home'|'away';playerId:string;scored:boolean}[];
  penaltyHome?: number;
  penaltyAway?: number;
  attendance: number;
  stadiumCapacity?: number;
  ticketRevenueM: number;
  homeClubId: string;
  awayClubId: string;
  homeName: string;
  awayName: string;
  homeShort: string;
  awayShort: string;
  homeColor: string;
  awayColor: string;
  homeManagerName: string;
  awayManagerName: string;
  homeManagerStars: 1 | 2 | 3 | 4 | 5;
  awayManagerStars: 1 | 2 | 3 | 4 | 5;
  homeAdvantageBonus: number;
  homePitchQuality?: number;
  initialHomeIds?: string[];
  initialAwayIds?: string[];
  homeGymLv: number;
  awayGymLv: number;
  homePsychLv: number;
  awayPsychLv: number;
  userAssistant?: AssistantCoach;
  assistantTip: AssistantTip | null;
  pressEffect: PressMatchEffect | null;
  pressEffectSide: 'home' | 'away' | null;
  homeGoals: number;
  awayGoals: number;
  homeTactic: TeamTactic;
  awayTactic: TeamTactic;
  homePlayers: Player[];
  awayPlayers: Player[];
  homeStamina: Record<string, number>;
  awayStamina: Record<string, number>;
  liveDisplayedRatings?: RatingSnapshot;
  homeRatings: Record<string, number>;
  awayRatings: Record<string, number>;
  homeSentOff: string[];
  awaySentOff: string[];
  homeSubsUsed: number;
  awaySubsUsed: number;
  homeStats: MatchTeamStats;
  awayStats: MatchTeamStats;
  duelSummary: DuelSummary;
  possessionTicksHome: number;
  possessionTicksAway: number;
  ballFromX: number;
  ballFromY: number;
  ballX: number;
  ballY: number;
  ballOwnerTeamId: string;
  ballCarrierId: string | null;
  ballCarrierName: string;
  passTrailKind: 'pass' | 'shot' | 'dribble' | 'none';
  phaseLabel: string;
  dots: PitchDotState[];
  momentumHistory: number[];
  activeBanner: LiveActionBanner | null;
  events: MatchEvent[];
  aiAdjustmentsDone: number[];
  rngSeed: number;
  diceLogs: DiceLog[]; // prévia curta para HUD; arquivo integral em auditEntries
  auditEntries?: MatchAuditEntry[];
  activeDuel: {
    attackerIds: string[];
    defenderIds: string[];
    doubleTeam: boolean;
    boxTrap: boolean;
  } | null;
  lastTickHighlight: boolean;
  attackStage: 0 | 1 | 2 | 3;
  microSteps: MatchMicroStep[];
  partnerships?: import('./partnerships').MatchPartnerships;
  pairHistory?: Record<'home'|'away',Club['partnerships']>;
  activeLinks?: import('./partnerships').ActiveLinks;
  spatial?: SpatialState;
  bench?: Partial<Record<"home"|"away",BenchState>>;
  bonusSide?: "home"|"away";
  bonusPct?: number;
}

interface TeamStrengths {
  execution: number;
  attack: number;
  midfield: number;
  buildup: number;
  defense: number;
  pressing: number;
  goalkeeping: number;
  foulRisk: number;
  counterBonus: number;
}

function emptyStats(): MatchTeamStats {
  return {
    possession: 50,
    shots: 0,
    shotsOnTarget: 0,
    xg: 0,
    passesCompleted: 0,
    passesAttempted: 0,
    tacklesWon: 0,
    fouls: 0,
    corners: 0,
    yellowCards: 0,
    redCards: 0,
    duelsWon: 0,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getMentalityMultipliers(mentality: TeamTactic['mentality']): { atk: number; def: number; risk: number } {
  switch (mentality) {
    case 'muito_defensiva':
      return { atk: 0.78, def: 1.24, risk: 0.85 };
    case 'defensiva':
      return { atk: 0.89, def: 1.14, risk: 0.92 };
    case 'equilibrada':
      return { atk: 1.0, def: 1.0, risk: 1.0 };
    case 'positiva':
      return { atk: 1.09, def: 0.95, risk: 1.06 };
    case 'ofensiva':
      return { atk: 1.18, def: 0.87, risk: 1.14 };
    case 'muito_ofensiva':
      return { atk: 1.28, def: 0.77, risk: 1.24 };
  }
}

function computeTeamStrengths(
  tactic: TeamTactic,
  players: Player[],
  staminaMap: Record<string, number>,
  sentOff: string[],
  homeFactor: number,
  isTrailing: boolean,
  isDerby: boolean,
  psychLevel: number,
  stars: number
): TeamStrengths {
  const playerById = new Map(players.map((p) => [p.id, p]));
  let attack = 0;
  let midfield = 0;
  let buildup = 0;
  let defense = 0;
  let pressing = 0;
  let goalkeeping = 40;
  let foulRisk = isDerby ? 1.15 : 1.0;

  let activeCount = 0;
  let execution = 0;

  for (const slot of tactic.slots) {
    if (!slot.playerId || sentOff.includes(slot.playerId)) continue;
    const p = playerById.get(slot.playerId);
    if (!p) continue;
    activeCount++;

    const role = ROLES[slot.roleId];
    const affinity = preparedRoleFit(calculateRoleAffinity(p, slot.roleId, slot.x), tactic.familiarity, stars) / 100;
    const stam = (staminaMap[p.id] ?? p.stamina) / 100;
    const fatigueFactor = 0.62 + stam * 0.38;
    const pers = PERSONALITIES[p.personality];

    // Psicologia blinda jogadores Inconstantes e amplifica jogos grandes/clássicos
    let clutchFactor = isTrailing || isDerby ? pers.bigMatchBonus : 1.0;
    if (clutchFactor < 1.0) {
      const shield = psychLevel * 0.03;
      clutchFactor = Math.min(1.0, clutchFactor + shield);
    } else if (isDerby && clutchFactor > 1.0) {
      clutchFactor += 0.04;
    }

    const intimacyFactor = 0.94 + ((p.intimacy ?? 70) / 100) * 0.1;
    const moraleFactor = 0.9 + (p.morale / 100) * 0.16;

    // Instrução individual do jogador na Prancheta v2
    const ind = slot.individualInstruction ?? 'padrao';
    const indAtk = ind === 'subir_mais' ? 1.09 : ind === 'ficar_atras' ? 0.9 : 1.0;
    const indDef = ind === 'ficar_atras' || ind === 'marcar_forte' ? 1.1 : ind === 'subir_mais' ? 0.92 : 1.0;
    const indBuild = ind === 'arriscar_passes' ? 1.08 : 1.0;

    const eff = p.overall * affinity * fatigueFactor * clutchFactor * moraleFactor * intimacyFactor;

    execution += eff;
    if (slot.macroHint === 'GOL' || role.macroPosition === 'GOL') {
      goalkeeping = eff * (1 + role.modifiers.defense * 0.35);
      buildup += eff * Math.max(0, 0.35 + role.modifiers.buildup);
    } else {
      attack += eff * indAtk * Math.max(0.05, (slot.y < 42 ? 0.95 : slot.y < 65 ? 0.45 : 0.15) + role.modifiers.attack);
      midfield += eff * Math.max(0.1, (slot.y >= 32 && slot.y <= 68 ? 0.95 : 0.4) + role.modifiers.buildup * 0.5);
      buildup += eff * indBuild * Math.max(0.1, 0.45 + role.modifiers.buildup);
      defense += eff * indDef * Math.max(0.05, (slot.y > 55 ? 0.95 : slot.y > 35 ? 0.45 : 0.12) + role.modifiers.defense);
      pressing += eff * Math.max(0.1, 0.4 + role.modifiers.pressing);
    }

    const cardMult = pers.cardRiskMult > 1 ? Math.max(1, pers.cardRiskMult - psychLevel * 0.08) : pers.cardRiskMult;
    foulRisk += role.modifiers.riskFoul * 0.12 + (cardMult - 1) * 0.1 + (ind === 'marcar_forte' ? 0.08 : 0);
  }

  const manAdvantageFactor = activeCount >= 11 ? 1 : Math.max(0.55, activeCount / 11);
  const ment = getMentalityMultipliers(tactic.mentality);
  const famFactor = 0.9 + (tactic.familiarity / 100) * 0.14;

  const ip = tactic.inPossession;
  if (ip.playOutFromBack) {
    buildup *= 1.08;
    midfield *= 1.05;
  }
  if (ip.passingDirectness === 'curto' || ip.passingDirectness === 'muito_curto') {
    buildup *= 1.07;
    midfield *= 1.06;
  } else if (ip.passingDirectness === 'direto' || ip.passingDirectness === 'muito_direto') {
    attack *= 1.05;
    buildup *= 0.94;
  }
  if (ip.tempo === 'elevado' || ip.tempo === 'altissimo') {
    attack *= 1.07;
    buildup *= 0.96;
  } else if (ip.tempo === 'lento') {
    buildup *= 1.06;
    attack *= 0.95;
  }
  if (ip.dribbling === 'enfrentar') attack *= 1.06;
  if (ip.creativeFreedom === 'expressivo') attack *= 1.05;
  if (ip.creativeFreedom === 'disciplinado') defense *= 1.05;
  if (ip.overlapLeft || ip.overlapRight) {
    attack *= 1.04;
    defense *= 0.96;
  }

  const tr = tactic.inTransition;
  let counterBonus = 1.0;
  if (tr.whenBallLost === 'contra_pressao') {
    pressing *= 1.15;
    defense *= 0.96;
  } else if (tr.whenBallLost === 'reagrupar') {
    defense *= 1.08;
    pressing *= 0.88;
  }
  if (tr.whenBallWon === 'contra_ataque') {
    counterBonus = 1.14;
  } else if (tr.whenBallWon === 'manter_posse') {
    midfield *= 1.07;
  }

  const oop = tactic.outOfPossession;
  if (oop.defensiveLine === 'alta') {
    pressing *= 1.12;
    midfield *= 1.05;
    defense *= 0.95;
  } else if (oop.defensiveLine === 'baixa') {
    defense *= 1.12;
    pressing *= 0.86;
  }
  if (oop.engagementBlock === 'bloco_alto') pressing *= 1.1;
  if (oop.engagementBlock === 'bloco_baixo') defense *= 1.08;
  if (oop.pressingIntensity === 'alta') pressing *= 1.12;
  if (oop.pressingIntensity === 'extrema') {
    pressing *= 1.22;
    foulRisk += 0.14;
  }
  if (oop.tackling === 'duro') {
    defense *= 1.06;
    foulRisk += 0.25;
  } else if (oop.tackling === 'cauteloso') {
    foulRisk = Math.max(0.5, foulRisk - 0.2);
    defense *= 0.95;
  }

  return {
    execution: execution / Math.max(1,activeCount),
    attack: attack * ment.atk * famFactor * homeFactor * manAdvantageFactor,
    midfield: midfield * famFactor * homeFactor * manAdvantageFactor,
    buildup: buildup * famFactor * homeFactor * manAdvantageFactor,
    defense: defense * ment.def * famFactor * homeFactor * manAdvantageFactor,
    pressing: pressing * famFactor * manAdvantageFactor,
    goalkeeping: goalkeeping * homeFactor,
    foulRisk: Math.max(0.5, foulRisk * ment.risk),
    counterBonus,
  };
}

export function computeDynamicPitchDots(state: LiveMatchState, subBeat = 0): PitchDotState[] {
  if (state.spatial) return spatialDots(state, state.spatial);
  const dots: PitchDotState[] = [];
  const homeHasBall = state.ballOwnerTeamId === state.homeClubId;
  const ballX = state.ballX;
  const ballY = state.ballY;

  const buildSide = (
    team: 'home' | 'away',
    tactic: TeamTactic,
    players: Player[],
    stamina: Record<string, number>,
    sentOff: string[]
  ) => {
    const isHome = team === 'home';
    const hasPoss = isHome ? homeHasBall : !homeHasBall;
    const pMap = new Map(players.map((p) => [p.id, p]));

    const lineShift =
      tactic.outOfPossession.defensiveLine === 'alta'
        ? 7
        : tactic.outOfPossession.defensiveLine === 'baixa'
        ? -7
        : 0;
    const mentShift =
      tactic.mentality === 'muito_ofensiva'
        ? 9
        : tactic.mentality === 'ofensiva'
        ? 5
        : tactic.mentality === 'positiva'
        ? 2.5
        : tactic.mentality === 'defensiva'
        ? -4
        : tactic.mentality === 'muito_defensiva'
        ? -8
        : 0;
    const widthScale =
      tactic.inPossession.width === 'larga' ? 1.25 : tactic.inPossession.width === 'estreita' ? 0.75 : 1.0;
    const blockShift =
      !hasPoss && tactic.outOfPossession.engagementBlock === 'bloco_alto'
        ? 6
        : !hasPoss && tactic.outOfPossession.engagementBlock === 'bloco_baixo'
        ? -6
        : 0;
    const focusLane = tactic.inPossession.focusPlay;

    const dir = isHome ? 1 : -1;
    const ballProgress = isHome ? ballX / 100 : (100 - ballX) / 100;
    const sideDots: PitchDotState[] = [];

    tactic.slots.forEach((slot, idx) => {
      if (!slot.playerId || sentOff.includes(slot.playerId)) return;
      const p = pMap.get(slot.playerId);
      if (!p) return;

      const isCarrier = state.ballCarrierId === p.id;
      let progress = clamp((100 - slot.y) / 105, 0.05, 0.84);
      let lateral = isHome ? slot.x : 100 - slot.x;

      if (slot.macroHint === 'GOL') {
        if (slot.roleId === 'gk_sweeper') {
          progress = hasPoss ? clamp(0.11 + ballProgress * 0.09, 0.07, 0.22) : clamp(0.07 + ballProgress * 0.04, 0.05, 0.14);
        } else {
          progress = 0.055;
        }
        lateral = clamp(50 + (ballY - 50) * 0.22, 38, 62);
      } else {
        const ballPull = (ballProgress - 0.5) * (tactic.outOfPossession.engagementBlock === 'bloco_baixo' && !hasPoss ? 0.24 : 0.36);
        const phaseOffset = hasPoss ? 0.08 : -0.09;
        const isLeftSide = lateral < 45;
        const isRightSide = lateral > 55;
        const hasOverlap =
          hasPoss &&
          ((isLeftSide && tactic.inPossession.overlapLeft) || (isRightSide && tactic.inPossession.overlapRight));

        let roleShift =
          slot.roleId === 'wb_attack' && hasPoss
            ? 0.22
            : slot.roleId === 'fb_classic' && hasPoss && hasOverlap
            ? 0.16
            : slot.roleId === 'cb_stopper' && !hasPoss
            ? 0.12
            : slot.roleId === 'cb_ball_playing' && hasPoss
            ? 0.08
            : slot.roleId === 'st_false9' && hasPoss
            ? -0.14
            : slot.roleId === 'dm_destroyer' && !hasPoss
            ? -0.06
            : slot.roleId === 'cm_mezzala' && hasPoss
            ? 0.1
            : 0;

        if (hasOverlap && slot.macroHint === 'DEF' && (isLeftSide || isRightSide)) {
          roleShift = Math.max(roleShift, 0.18);
          // Lateral em overlap acompanha até a altura da bola!
          if (ballProgress > progress) {
            roleShift += Math.min(0.12, (ballProgress - progress) * 0.45);
          }
        }

        const indShift =
          slot.individualInstruction === 'subir_mais' && hasPoss
            ? 0.13
            : slot.individualInstruction === 'ficar_atras'
            ? -0.13
            : 0;

        progress = clamp(
          progress + ballPull + phaseOffset + roleShift + indShift + (lineShift + mentShift + blockShift) / 100,
          0.11,
          0.93
        );

        const centered = (lateral - 50) * (hasPoss ? widthScale : 0.85);
        lateral = 50 + centered;

        if (slot.roleId === 'ifb_inverted' && hasPoss) {
          lateral = lateral < 50 ? lateral + 16 : lateral - 16;
        } else if (tactic.inPossession.underlap && hasPoss && slot.macroHint === 'DEF' && (isLeftSide || isRightSide)) {
          lateral = lateral < 50 ? lateral + 13 : lateral - 13;
        } else if ((slot.roleId === 'wg_inverted' || (hasOverlap && slot.macroHint === 'ATA')) && hasPoss && ballProgress > 0.5) {
          lateral = lateral < 50 ? lateral + 13 : lateral - 13;
        } else if ((slot.roleId === 'wb_attack' || hasOverlap) && hasPoss && slot.macroHint === 'DEF') {
          lateral = lateral < 50 ? Math.max(6, lateral - 8) : Math.min(94, lateral + 8);
        }

        if (hasPoss && (slot.macroHint === 'MEI' || slot.macroHint === 'ATA')) {
          if (focusLane === 'esquerda') lateral = Math.max(7, lateral - 8);
          else if (focusLane === 'direita') lateral = Math.min(93, lateral + 8);
        }

        lateral = clamp(lateral + (ballY - lateral) * (hasPoss ? 0.18 : 0.34), 6, 94);
      }

      const phaseTime = state.minute * 1.7 + subBeat * 0.55;
      const jitterX = Math.sin(phaseTime + idx * 2.3 + (isHome ? 0 : 4)) * 1.8;
      const jitterY = Math.cos(phaseTime * 0.85 + idx * 1.9 + (isHome ? 1 : 5)) * 2.3;

      let x = isHome ? progress * 100 + jitterX : 100 - progress * 100 + jitterX;
      let y = lateral + jitterY;

      if (isCarrier) {
        x = ballX - dir * 1.2;
        y = ballY;
      }

      sideDots.push({
        playerId: p.id,
        slotIndex: slot.slotIndex,
        shirtNumber: p.shirtNumber ?? 0,
        shortName: p.name.split(' ').slice(-1)[0],
        roleShort: ROLES[slot.roleId].shortName,
        team,
        x: clamp(x, 4, 96),
        y: clamp(y, 6, 94),
        hasBall: isCarrier,
        stamina: Math.round(stamina[p.id] ?? p.stamina),
      });
    });

    if (!hasPoss && sideDots.length > 1) {
      const pressCount =
        tactic.outOfPossession.pressingIntensity === 'extrema'
          ? 3
          : tactic.outOfPossession.pressingIntensity === 'alta'
          ? 2
          : 1;
      const pressPull =
        tactic.outOfPossession.pressingIntensity === 'extrema'
          ? 0.72
          : tactic.outOfPossession.pressingIntensity === 'alta'
          ? 0.62
          : 0.45;
      const sortedByDist = sideDots
        .filter(d => d.slotIndex !== 0)
        .map((d) => ({ d, dist: Math.hypot(d.x - ballX, d.y - ballY) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, pressCount);

      sortedByDist.forEach(({ d, dist }, idx) => {
        if (dist < (idx === 0 ? 38 : 28)) {
          const factor = idx === 0 ? pressPull : pressPull * 0.55;
          const arcOffY = idx === 1 ? -4 : idx === 2 ? 4 : 0;
          d.x = clamp(d.x + (ballX - d.x) * factor + dir * 2.2, 6, 94);
          d.y = clamp(d.y + (ballY - d.y) * factor + arcOffY, 7, 93);
        }
      });
    }

    dots.push(...sideDots);
  };

  buildSide('home', state.homeTactic, state.homePlayers, state.homeStamina, state.homeSentOff);
  buildSide('away', state.awayTactic, state.awayPlayers, state.awayStamina, state.awaySentOff);

  return dots;
}

// Respect the coach's healthy starters. Replace only invalid/duplicate/injured slots before kickoff.
export function availableLineup(club:Club,competition:Fixture['competition']):TeamTactic {
 const t=structuredClone(club.tactic),pm=new Map(club.players.map(p=>[p.id,p])),used=new Set<string>();
 for(const sl of t.slots){const p=pm.get(sl.playerId??'');if(!p||!canBeSelected(p)||suspended(p,competition)||used.has(p.id)||(sl.macroHint==='GOL'&&p.macroPosition!=='GOL'))sl.playerId=null;else used.add(p.id);}
 const pool=club.players.filter(p=>!used.has(p.id)&&canBeSelected(p)&&!suspended(p,competition));
 const gaps=fitLineup(t.slots.filter(sl=>!sl.playerId),pool,p=>p.overall*.3+p.stamina*.08);
 for(const sl of gaps){
   t.slots[t.slots.findIndex(s=>s.slotIndex===sl.slotIndex)]=sl;
   if(sl.playerId)used.add(sl.playerId);
 }
 t.benchIds=[...new Set([...t.benchIds,...club.players.map(p=>p.id)])].filter(id=>!used.has(id)&&pm.has(id)&&canBeSelected(pm.get(id)!)&&!suspended(pm.get(id)!,competition)).slice(0,9);return t;
}
export function createLiveMatch(
  fixture: Fixture,
  home: Club,
  away: Club,
  options?: { userClubId?: string; fanConfidence?: number; pressEffect?: PressMatchEffect | null; showEngineAuditLog?: boolean; bonusM?:number; leagueClubCount?:number; save?: GameSave; cpuOnly?: boolean }
): LiveMatchState {
  const neutral=fixture.continentalStage==='Final';
  const awayTravel = neutral?2:away.flight===fixture.id?Math.min(1,travelLoad(away,home)):travelLoad(away,home);
  const homeRest = restDays(home, fixture.dateIso), awayRest = restDays(away, fixture.dateIso);
  if (!options?.cpuOnly || home.preparationThrough !== fixture.dateIso || home.sleepLoss?.date === fixture.dateIso) {
    home = preparedClub(home, fixture.dateIso);
  }
  if (!options?.cpuOnly || away.preparationThrough !== fixture.dateIso || away.sleepLoss?.date === fixture.dateIso) {
    away = preparedClub(away, fixture.dateIso);
  }
  const homeLineup=availableLineup(home,fixture.competition),awayLineup=availableLineup(away,fixture.competition);
  for (const team of [homeLineup, awayLineup]) {
    if (team.markingOrders) team.markingOrders = currentOrders(team, markingKey(fixture));
  }
  const initStam = (players: Player[], penalty = 0) => Object.fromEntries(players.map((p) => [p.id, Math.max(0, p.stamina - penalty)]));
  const initRatings = (players: Player[]) => Object.fromEntries(players.map((p) => [p.id, STARTING_RATING]));
  const kickoffPlayer = home.players.find((p) => p.id === home.tactic.slots[9]?.playerId) ?? home.players[9];

  const isDerby = Boolean(fixture.isDerby) || home.rivalClubIds?.includes(away.id);
  const homeFan = options?.userClubId === home.id ? (options.fanConfidence ?? 72) : 72;
  const sectorReport = simulateSectorAttendance({
    home,
    away,
    fixture,
    leagueClubCount: options?.leagueClubCount ?? 20,
    fanConfidence: homeFan,
  });
  const matchPrep = buildMatchPrepContext(options?.save, fixture, home, away,options?.userClubId);

  const userClub = options?.userClubId === home.id ? home : options?.userClubId === away.id ? away : undefined;
  const compTitle =
    fixture.competition === 'cup'
      ? `Copa Nacional (${fixture.cupStage ?? 'Mata-Mata'})`
      : fixture.competition === 'continental'
        ? `${fixture.continentalTier === 'sul_americana' ? 'Sul-Continental' : 'Libertadores Continental'} (${fixture.continentalStage ?? 'Grupos'})`
        : `Rodada ${fixture.round}`;

  const kits = resolveMatchKitColors(home, away);
  const state: LiveMatchState = {
    fixtureId: fixture.id,
    venue: options?.cpuOnly ? undefined : venuePlan(neutral ? options?.save?.clubs.find(c=>c.id!==home.id&&c.id!==away.id)??home : home),
    venueLight: options?.cpuOnly ? undefined : kickoffLight(fixtureKickoff(fixture)),
    bonusSide:options?.bonusM&&options.userClubId?(options.userClubId===home.id?'home':'away'):undefined,
    bonusPct:options?.bonusM?Math.min(5,options.bonusM/Math.max(1,userClub?.budgetMillions??1)*100):0,
    competition: fixture.competition ?? 'league',
    cupStage: fixture.cupStage,
    cupLeg:fixture.cupLeg,priorHome:fixture.priorHome,priorAway:fixture.priorAway,
    continentalTier: fixture.continentalTier,
    continentalStage: fixture.continentalStage,
    isDerby,
    matchPrep,
    sectorReport,
    round: fixture.round,
    minute: 0,
    finished: false,
    isHalftime: false,
    needsPenalties: false,
    attendance: sectorReport.totalAttendance,
    stadiumCapacity: sectorReport.totalCapacity,
    ticketRevenueM: sectorReport.totalRevenueM,
    homeClubId: home.id,
    awayClubId: away.id,
    homeName: home.name,
    awayName: away.name,
    homeShort: home.shortName,
    awayShort: away.shortName,
    homeColor: kits.homeKit.fill,
    awayColor: kits.awayKit.fill,
    homeManagerName: home.manager.name,
    awayManagerName: away.manager.name,
    homeManagerStars: home.manager.stars,
    awayManagerStars: away.manager.stars,
    homeAdvantageBonus: 1 + (sectorReport.homeAdvantageBonusPct * (isDerby ? 1.35 : 1)) / 100,
    homePitchQuality: projectState(home,'pitch').level,
    matchConditions: { wet:wetPitch(fixture), homeRest, awayRest, awayTravel, pitch: projectState(home,'pitch').level, occupancy: sectorReport.occupancyPct },
    userAcademy:options?.userClubId?Object.fromEntries((options.userClubId===home.id?home:away).players
      .filter(p=>(p.academyClubId??p.promotedAtClub)===options.userClubId&&p.academyCohortYear).map(p=>[p.id,p.academyCohortYear!])):undefined,
    initialHomeIds:homeLineup.slots.flatMap(s=>s.playerId?[s.playerId]:[]),
    initialAwayIds:awayLineup.slots.flatMap(s=>s.playerId?[s.playerId]:[]),
    homeGymLv: home.facilities?.gym.level ?? 1,
    awayGymLv: away.facilities?.gym.level ?? 1,
    homePsychLv: home.facilities?.psychology.level ?? 1,
    awayPsychLv: away.facilities?.psychology.level ?? 1,
    userAssistant: userClub?.assistant,
    assistantTip: null,
    pressEffect: userClub && options?.pressEffect ? options.pressEffect : null,
    pressEffectSide: userClub && options?.pressEffect ? (userClub.id === home.id ? 'home' : 'away') : null,
    homeGoals: 0,
    awayGoals: 0,
    homeTactic: homeLineup,
    awayTactic: awayLineup,
    pairHistory: {home: home.partnerships, away: away.partnerships},
    homePlayers: home.players,
    awayPlayers: away.players,
    homeStamina: initStam(home.players,neutral?2:0),
    awayStamina: initStam(away.players, awayTravel),
    homeRatings: initRatings(home.players),
    awayRatings: initRatings(away.players),
    homeSentOff: [],
    awaySentOff: [],
    homeSubsUsed: 0,
    awaySubsUsed: 0,
    homeStats: emptyStats(),
    awayStats: emptyStats(),
    duelSummary: {
      flankHomeWon: 0,
      flankAwayWon: 0,
      midHomeWon: 0,
      midAwayWon: 0,
      boxHomeWon: 0,
      boxAwayWon: 0,
    },
    possessionTicksHome: 1,
    possessionTicksAway: 1,
    ballFromX: 50,
    ballFromY: 50,
    ballX: 50,
    ballY: 50,
    ballOwnerTeamId: home.id,
    ballCarrierId: kickoffPlayer?.id ?? null,
    ballCarrierName: kickoffPlayer?.name ?? '',
    passTrailKind: 'none',
    phaseLabel: isDerby ? '🔥 Clima de Clássico! Saída de bola no centro' : 'Saída de bola no centro',
    dots: [],
    momentumHistory: [0],
    activeBanner: options?.pressEffect && userClub
      ? {
          id: 0,
          kind: 'ai_tactic',
          title: 'CLIMA PÓS-COLETIVA',
          subtitle: options.pressEffect.label,
          accentColor: '#A855F7',
        }
      : null,
    events: [
      {
        minute: 0,
        type: 'kickoff',
        text: `${isDerby ? '🔥 CLÁSSICO! ' : ''}Apita o árbitro! ${home.name} x ${away.name} (${compTitle}) — Público: ${sectorReport.totalAttendance.toLocaleString('pt-BR')} torcedores.`,
        zoneX: 50,
        zoneY: 50,
      },
    ],
    aiAdjustmentsDone: [],
    rngSeed:
      fixture.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 31, 1337) +
      fixture.round * 7919,
    diceLogs: [],
    auditEntries: BETA_ENGINE_AUDIT_ENABLED && options?.userClubId && options.showEngineAuditLog !== false ? [] : undefined,
    activeDuel: null,
    lastTickHighlight: false,
    attackStage: 1,
    microSteps: [],
  };

  refreshLiveRatings(state);
  if (!options?.cpuOnly) {
    state.spatial = initSpatial(state);
    state.ballCarrierId = null; state.ballCarrierName = '';
    state.dots = spatialDots(state,state.spatial);
  }
  return state;
}

function buildAssistantHalftimeTip(state: LiveMatchState, userClubId: string | null): AssistantTip | null {
  if (!userClubId || !state.userAssistant) return null;
  const isHome = state.homeClubId === userClubId;
  const asst = state.userAssistant;
  const myGoals = isHome ? state.homeGoals : state.awayGoals;
  const oppGoals = isHome ? state.awayGoals : state.homeGoals;
  const myPoss = isHome ? state.homeStats.possession : state.awayStats.possession;
  const myFlank = isHome ? state.duelSummary.flankHomeWon : state.duelSummary.flankAwayWon;
  const oppFlank = isHome ? state.duelSummary.flankAwayWon : state.duelSummary.flankHomeWon;
  const myMid = isHome ? state.duelSummary.midHomeWon : state.duelSummary.midAwayWon;
  const oppMid = isHome ? state.duelSummary.midAwayWon : state.duelSummary.midHomeWon;

  if(state.spatial && asst.stars>=4){
    const me=state.spatial.telemetry[isHome?'home':'away'],rival=state.spatial.telemetry[isHome?'away':'home'];
    const opponentLine=rival.lineSamples?rival.lineSum/rival.lineSamples:0;
    if(opponentLine>42&&myGoals<=oppGoals)return {assistantName:asst.name,stars:asst.stars,diagnosis:`A linha defensiva rival atuou em média a ${opponentLine.toFixed(0)}% do campo próprio. Há oportunidade de atacar o espaço atrás dela.`,suggestionLabel:'Passes diretos + ritmo elevado',patch:{passingDirectness:'direto',tempo:'elevado'}};
    if(oppFlank>myFlank+2)return {assistantName:asst.name,stars:asst.stars,diagnosis:`Duelos pelos corredores: ${myFlank} a ${oppFlank}. Evite que nossos defensores saiam sozinhos da estrutura.`,suggestionLabel:'Bloco médio + reagrupar',patch:{engagementBlock:'bloco_medio',whenBallLost:'reagrupar'}};
    if(me.passCount>12&&me.passMetres/me.passCount>30&&myPoss<45)return {assistantName:asst.name,stars:asst.stars,diagnosis:`Passe médio ${(me.passMetres/me.passCount).toFixed(1)} m e ${myPoss}% de posse. Aproximar os jogadores pode ajudar na circulação.`,suggestionLabel:'Passe curto + ritmo normal',patch:{passingDirectness:'curto',tempo:'normal'}};
  }
  // Auxiliar 2★ dá dica genérica; 4★–5★ dá leitura cirúrgica dos duelos 1v1!
  if (asst.stars <= 2) {
    return {
      assistantName: asst.name,
      stars: asst.stars,
      diagnosis: 'O jogo está disputado, mister. Podemos tentar acelerar um pouco para buscar o gol.',
      suggestionLabel: 'Subir Ritmo para Elevado',
      patch: { tempo: 'elevado' },
    };
  }

  if (oppFlank > myFlank + 1) {
    return {
      assistantName: asst.name,
      stars: asst.stars,
      diagnosis: `Perdemos ${oppFlank} a ${myFlank} nos duelos 1v1 pelos lados! O rival está explorando nossos corredores.`,
      suggestionLabel: 'Bloco Médio + Linha Média',
      patch: { engagementBlock:'bloco_medio', defensiveLine: 'media' },
    };
  }

  if (myPoss < 45 || oppMid > myMid + 1) {
    return {
      assistantName: asst.name,
      stars: asst.stars,
      diagnosis: `Estamos sofrendo no meio-campo (${myPoss}% posse, duelos ${myMid}-${oppMid}). Precisamos morder mais na saída rival!`,
      suggestionLabel: 'Pressão Alta + Postura Positiva',
      patch: { pressingIntensity: 'alta', mentality: 'positiva' },
    };
  }

  if (myGoals < oppGoals) {
    return {
      assistantName: asst.name,
      stars: asst.stars,
      diagnosis: `Saímos atrás (${myGoals}-${oppGoals}), mas temos controle. Hora de abrir o campo e acelerar o ritmo!`,
      suggestionLabel: 'Postura Ofensiva + Largura Larga',
      patch: { mentality: 'ofensiva', width: 'larga', tempo: 'elevado' },
    };
  }

  if (myGoals > oppGoals) {
    return {
      assistantName: asst.name,
      stars: asst.stars,
      diagnosis: `Estamos vencendo (${myGoals}-${oppGoals}) e controlando os duelos. Cuidado com a reação do rival no 2º tempo!`,
      suggestionLabel: 'Postura Equilibrada + Linha Média',
      patch: { mentality: 'equilibrada', defensiveLine: 'media' },
    };
  }

  return {
    assistantName: asst.name,
    stars: asst.stars,
    diagnosis: 'Jogo igual no 1º tempo — aumentar a pressão pode forçar o erro na saída de bola adversária.',
    suggestionLabel: 'Subir Pressão para Alta',
    patch: { pressingIntensity: 'alta', tempo: 'elevado' },
  };
}

function pickActivePlayers(
  tactic: TeamTactic,
  players: Player[],
  sentOff: string[],
  macro?: Player['macroPosition']
): Player[] {
  const activeIds = new Set(
    tactic.slots.map((s) => s.playerId).filter((id): id is string => id !== null && !sentOff.includes(id))
  );
  const active = players.filter((p) => activeIds.has(p.id));
  if (!macro) return active;
  const filtered = active.filter((p) => p.macroPosition === macro);
  return filtered.length > 0 ? filtered : active;
}

function weightedPick<T>(items: T[], weightFn: (item: T) => number, rng:()=>number): T {
  const weights = items.map((i) => Math.max(0.1, weightFn(i)));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function performAISubstitution(
  state: LiveMatchState,
  side: 'home' | 'away',
  minStaminaThreshold: number
): MatchEvent | null {
  const isHome = side === 'home';
  const subsUsed = isHome ? state.homeSubsUsed : state.awaySubsUsed;
  if (subsUsed >= 5) return null;

  const tactic = isHome ? state.homeTactic : state.awayTactic;
  const players = isHome ? state.homePlayers : state.awayPlayers;
  const stamina = isHome ? state.homeStamina : state.awayStamina;
  const sentOff = isHome ? state.homeSentOff : state.awaySentOff;
  const playerMap = new Map(players.map((p) => [p.id, p]));

  const load = (id: string) => {
    const p = playerMap.get(id);
    return state.minute >= 48 && p?.medical && p.medical.plan !== 'liberado' ? 0 : stamina[id] ?? 80;
  };
  const tiredSlot = tactic.slots
    .filter((s) => s.macroHint !== 'GOL' && s.playerId && !sentOff.includes(s.playerId))
    .sort((a, b) => load(a.playerId!) - load(b.playerId!))[0];

  if (!tiredSlot || !tiredSlot.playerId) return null;
  if (load(tiredSlot.playerId) > minStaminaThreshold) return null;

  const benchCandidates = tactic.benchIds
    .map((id) => playerMap.get(id))
    .filter((p): p is Player => Boolean(p && p.macroPosition !== 'GOL' && canBeSelected(p) && !sentOff.includes(p.id) && !state.spatial?.removed.includes(p.id) && !tactic.slots.some(v=>v.playerId===p.id)));

  if (benchCandidates.length === 0) return null;

  const bestSub = benchCandidates.sort(
    (a, b) => calculateRoleAffinity(b, tiredSlot.roleId, tiredSlot.x) - calculateRoleAffinity(a, tiredSlot.roleId, tiredSlot.x)
  )[0];

  const outPlayer = playerMap.get(tiredSlot.playerId);
  tiredSlot.playerId = bestSub.id;
  tactic.benchIds = tactic.benchIds.filter((id) => id !== bestSub.id);
  if (isHome) state.homeSubsUsed++;
  else state.awaySubsUsed++;

  return {
    minute: state.minute,
    type: 'sub',
    teamId: isHome ? state.homeClubId : state.awayClubId,
    playerId: bestSub.id,
    text: `🔄 Substituição (${isHome ? state.homeShort : state.awayShort}): entra ${bestSub.name} no lugar de ${outPlayer?.name ?? 'titular'}.`,
    zoneX: 50,
    zoneY: 96,
  };
}

function runManagerAI(state: LiveMatchState, side: 'home' | 'away', userClubId: string | null): void {
  const isHome = side === 'home';
  const clubId = isHome ? state.homeClubId : state.awayClubId;
  if (clubId === userClubId) return;

  const stars = isHome ? state.homeManagerStars : state.awayManagerStars;
  const managerName = isHome ? state.homeManagerName : state.awayManagerName;
  const shortName = isHome ? state.homeShort : state.awayShort;
  const myTactic = isHome ? state.homeTactic : state.awayTactic;
  const oppTactic = isHome ? state.awayTactic : state.homeTactic;
  const myGoals = isHome ? state.homeGoals : state.awayGoals;
  const oppGoals = isHome ? state.awayGoals : state.homeGoals;
  const myPoss = isHome ? state.homeStats.possession : state.awayStats.possession;
  const myPlayers = isHome ? state.homePlayers : state.awayPlayers;
  const activeIds = new Set(myTactic.slots.map(v=>v.playerId));
  const changeShape = (formation: FormationId) => {
    const available = myPlayers.filter(p=>activeIds.has(p.id) && !(isHome?state.homeSentOff:state.awaySentOff).includes(p.id));
    const changed = applyFormationChange(myTactic, formation, available);
    return {...changed, benchIds: [...myTactic.benchIds]};
  };

  const diff = myGoals - oppGoals;
  const checkpointKey = (isHome ? 100 : 200) + state.minute;
  if (state.aiAdjustmentsDone.includes(checkpointKey)) return;
  state.aiAdjustmentsDone.push(checkpointKey);

  if (stars <= 2) {
    if (state.minute >= 74) {
      const subEvt = performAISubstitution(state, side, 68);
      if (subEvt) state.events.push(subEvt);
    }
    return;
  }

  if (stars === 3 || stars === 4) {
    if (state.minute >= 60) {
      const subEvt = performAISubstitution(state, side, 74);
      if (subEvt) state.events.push(subEvt);
    }
    if (diff < 0 && (state.minute === 45 || state.minute === 62)) {
      myTactic.mentality = 'ofensiva';
      myTactic.outOfPossession.pressingIntensity = 'alta';
      myTactic.inPossession.tempo = 'elevado';
      const msg = `${managerName} (${stars}★ • ${shortName}) adiantou as linhas buscando o empate!`;
      state.events.push({ minute: state.minute, type: 'ai_tactic', teamId: clubId, text: `🧠 ${msg}`, zoneX: 50, zoneY: 50 });
      state.activeBanner = { id: Date.now(), kind: 'ai_tactic', title: `AJUSTE TÁTICO (${stars}★)`, subtitle: msg, accentColor: '#A855F7' };
    } else if (diff > 0 && state.minute >= 74) {
      myTactic.mentality = 'defensiva';
      myTactic.outOfPossession.engagementBlock = 'bloco_baixo';
      myTactic.inPossession.timeWasting = 'as_vezes';
      const msg = `${managerName} (${stars}★ • ${shortName}) fechou o bloco defensivo para segurar a vitória.`;
      state.events.push({ minute: state.minute, type: 'ai_tactic', teamId: clubId, text: `🧠 ${msg}`, zoneX: 50, zoneY: 50 });
      state.activeBanner = { id: Date.now(), kind: 'ai_tactic', title: `AJUSTE TÁTICO (${stars}★)`, subtitle: msg, accentColor: '#A855F7' };
    }
    return;
  }

  if (state.minute >= 58) {
    const subEvt = performAISubstitution(state, side, 78);
    if (subEvt) state.events.push(subEvt);
  }

  if (state.minute === 45 || state.minute === 62) {
    if (oppTactic.outOfPossession.defensiveLine === 'alta' && diff <= 0) {
      myTactic.inPossession.passingDirectness = 'direto';
      myTactic.inTransition.whenBallWon = 'contra_ataque';
      myTactic.mentality = diff < 0 ? 'ofensiva' : 'positiva';
      const nextForm: FormationId = myTactic.formation === '4-3-3' ? '3-4-3' : '4-3-3';
      const updated = changeShape(nextForm);
      Object.assign(myTactic, updated, { familiarity: 86 });
      const msg = `[Leitura 5★] ${managerName} (${shortName}) mudou para ${nextForm} explorando as costas da sua linha alta!`;
      state.events.push({ minute: state.minute, type: 'ai_tactic', teamId: clubId, text: `🧠 ${msg}`, zoneX: 50, zoneY: 50 });
      state.activeBanner = { id: Date.now(), kind: 'ai_tactic', title: 'LEITURA DE ELITE (5★)', subtitle: msg, accentColor: '#C084FC' };
      return;
    }

    if (myPoss < 43 && diff <= 0) {
      const updated = changeShape('3-5-2');
      Object.assign(myTactic, updated, { familiarity: 85 });
      myTactic.inTransition.whenBallLost = 'contra_pressao';
      myTactic.outOfPossession.pressingIntensity = 'alta';
      myTactic.mentality = 'positiva';
      const msg = `[Leitura 5★] ${managerName} (${shortName}) mudou para 3-5-2 com contra-pressão para dominar o meio!`;
      state.events.push({ minute: state.minute, type: 'ai_tactic', teamId: clubId, text: `🧠 ${msg}`, zoneX: 50, zoneY: 50 });
      state.activeBanner = { id: Date.now(), kind: 'ai_tactic', title: 'LEITURA DE ELITE (5★)', subtitle: msg, accentColor: '#C084FC' };
      return;
    }

    if (diff < 0) {
      const updated = changeShape('3-4-3');
      Object.assign(myTactic, updated, { familiarity: 84 });
      myTactic.mentality = 'muito_ofensiva';
      myTactic.inPossession.width = 'larga';
      myTactic.inPossession.tempo = 'altissimo';
      myTactic.outOfPossession.pressingIntensity = 'extrema';
      const msg = `[Leitura 5★] ${managerName} (${shortName}) partiu pro 3-4-3 com pressão máxima buscando a virada!`;
      state.events.push({ minute: state.minute, type: 'ai_tactic', teamId: clubId, text: `🧠 ${msg}`, zoneX: 50, zoneY: 50 });
      state.activeBanner = { id: Date.now(), kind: 'ai_tactic', title: 'LEITURA DE ELITE (5★)', subtitle: msg, accentColor: '#C084FC' };
      return;
    }
  }

  if (state.minute >= 74 && diff > 0) {
    const updated = changeShape('5-3-2');
    Object.assign(myTactic, updated, { familiarity: 88 });
    myTactic.mentality = 'defensiva';
    myTactic.inPossession.tempo = 'lento';
    myTactic.inPossession.timeWasting = 'sempre';
    myTactic.outOfPossession.defensiveLine = 'baixa';
    myTactic.outOfPossession.engagementBlock = 'bloco_baixo';
    const msg = `[Leitura 5★] ${managerName} (${shortName}) fechou em 5-3-2 para cozinhar o resultado!`;
    state.events.push({ minute: state.minute, type: 'ai_tactic', teamId: clubId, text: `🧠 ${msg}`, zoneX: 50, zoneY: 50 });
    state.activeBanner = { id: Date.now(), kind: 'ai_tactic', title: 'LEITURA DE ELITE (5★)', subtitle: msg, accentColor: '#C084FC' };
  }
}

interface TacticStyleProfile {
  possessionBias: number; // > +0.10 = posse/curto paciente; < -0.10 = direto/vertical
  isPatient: boolean;
  isDirect: boolean;
  passesPerMin: number;
}

function getTacticStyleProfile(tactic: TeamTactic): TacticStyleProfile {
  const ip = tactic.inPossession;
  const tr = tactic.inTransition;
  let bias = 0;

  if (ip.passingDirectness === 'muito_curto') bias += 0.24;
  else if (ip.passingDirectness === 'curto') bias += 0.14;
  else if (ip.passingDirectness === 'direto') bias -= 0.14;
  else if (ip.passingDirectness === 'muito_direto') bias -= 0.24;

  if (ip.playOutFromBack) bias += 0.1;
  if (tr.whenBallWon === 'manter_posse') bias += 0.12;
  else if (tr.whenBallWon === 'contra_ataque') bias -= 0.15;

  if (ip.finalThird === 'levar_area') bias += 0.08;
  else if (ip.finalThird === 'rematar_sempre') bias -= 0.08;

  if (ip.tempo === 'lento') bias += 0.08;
  else if (ip.tempo === 'elevado') bias -= 0.08;
  else if (ip.tempo === 'altissimo') bias -= 0.14;

  const isPatient = bias >= 0.12;
  const isDirect = bias <= -0.1;
  const passesPerMin = isPatient ? 7 : isDirect ? 3 : 5;
  return { possessionBias: bias, isPatient, isDirect, passesPerMin };
}

function stageBoundsX(stage: 0 | 1 | 2 | 3, isHome: boolean): [number, number] {
  const raw: [number, number] =
    stage === 0 ? [18, 36] : stage === 1 ? [40, 62] : stage === 2 ? [66, 82] : [80, 91];
  return isHome ? raw : [100 - raw[1], 100 - raw[0]];
}

function stepLegacyMinute(
  state: LiveMatchState,
  userClubId: string | null,
  options?: { skipMicroSteps?: boolean }
): LiveMatchState {
  if (state.finished) return state;

  state.minute += 1;
  state.activeBanner = null;
  state.ballFromX = state.ballX;
  state.ballFromY = state.ballY;
  state.passTrailKind = 'pass';
  state.microSteps = [];

  if (state.minute === 45) {
    state.isHalftime = true;
    state.ballX = 50;
    state.ballY = 50;
    state.passTrailKind = 'none';
    state.phaseLabel = 'Intervalo — leia os duelos 1v1 e a dica do Auxiliar!';
    state.assistantTip = buildAssistantHalftimeTip(state, userClubId);
    state.activeBanner = {
      id: 45,
      kind: 'halftime',
      title: "INTERVALO (45')",
      subtitle: `${state.homeShort} ${state.homeGoals} - ${state.awayGoals} ${state.awayShort}`,
      accentColor: '#F59E0B',
    };
    state.events.push({
      minute: 45,
      type: 'halftime',
      text: `⏱️ Fim do 1º tempo! Placar: ${state.homeShort} ${state.homeGoals} x ${state.awayGoals} ${state.awayShort} | Duelos 1v1 ganhos: ${state.homeStats.duelsWon} x ${state.awayStats.duelsWon}.`,
      zoneX: 50,
      zoneY: 50,
    });
    startPairPeriod(state)(1);
    runManagerAI(state, 'home', userClubId);
    runManagerAI(state, 'away', userClubId);
    if (!options?.skipMicroSteps) state.dots = computeDynamicPitchDots(state);
    return state;
  } else {
    state.isHalftime = false;
  }

  if (state.minute === 62 || state.minute === 76) {
    runManagerAI(state, 'home', userClubId);
    runManagerAI(state, 'away', userClubId);
  }

  const finishPairs=startPairPeriod(state);
  // Desgaste físico reduzido pela Academia nos últimos 15 minutos!
  const drainTeam = (tactic: TeamTactic, stamina: Record<string, number>, sentOff: string[], gymLv: number, players:Player[]) => {
    const lateShield = state.minute >= 75 ? Math.max(0.65, 1 - gymLv * 0.06) : 1.0;
    const intensityMult =
      (0.24 +
        (tactic.outOfPossession.pressingIntensity === 'extrema'
          ? 0.16
          : tactic.outOfPossession.pressingIntensity === 'alta'
          ? 0.1
          : 0.04) +
        (tactic.inTransition.whenBallLost === 'contra_pressao' ? 0.07 : 0)) *
      lateShield;
    for (const s of tactic.slots) {
      if (!s.playerId || sentOff.includes(s.playerId)) continue;
      const p=players.find(p=>p.id===s.playerId);
      stamina[s.playerId] = Math.max(0, (stamina[s.playerId] ?? 85) - .76 * intensityMult * workloadFactor(tactic,s.roleId,s.macroHint) * (1.4-(p?.attributes.resistencia??12)/35));
    }
  };
  drainTeam(state.homeTactic, state.homeStamina, state.homeSentOff, state.homeGymLv,state.homePlayers);
  drainTeam(state.awayTactic, state.awayStamina, state.awaySentOff, state.awayGymLv,state.awayPlayers);

  // CAMADA 1 (MACRO — TIME × TIME / SETOR × SETOR)
  const homeStr = computeTeamStrengths(
    state.homeTactic,
    state.homePlayers,
    state.homeStamina,
    state.homeSentOff,
    state.homeAdvantageBonus,
    state.homeGoals < state.awayGoals,
    state.isDerby,
    state.homePsychLv,
    state.homeManagerStars
  );
  const awayStr = computeTeamStrengths(
    state.awayTactic,
    state.awayPlayers,
    state.awayStamina,
    state.awaySentOff,
    1.0,
    state.awayGoals < state.homeGoals,
    state.isDerby,
    state.awayPsychLv,
    state.awayManagerStars
  );

  // Efeito psicológico da coletiva de imprensa (fala do técnico entra em campo!)
  if (state.pressEffect && state.pressEffectSide) {
    const e = state.pressEffect;
    const mine = state.pressEffectSide === 'home' ? homeStr : awayStr;
    const rival = state.pressEffectSide === 'home' ? awayStr : homeStr;
    mine.attack *= e.atkMult;
    mine.defense *= e.defMult;
    mine.pressing *= e.pressMult;
    mine.foulRisk *= e.foulMult;
    rival.attack *= e.rivalAtkMult;
    rival.foulRisk *= e.rivalFoulMult;
  }

  const rng = createSeededRng(state.rngSeed + state.minute * 997);
  state.lastTickHighlight = false;
  state.activeDuel = null;

  const homeStyle = getTacticStyleProfile(state.homeTactic);
  const awayStyle = getTacticStyleProfile(state.awayTactic);

  // The summary engine models passing by team. Scale by active links, not club reputation.
  const cohesion = (side:'home'|'away') => (state.activeLinks?.[side]??[]).reduce((n,p)=>n+p.bonus,0)*.0015;
  homeStr.buildup *= 1 + cohesion('home');
  awayStr.buildup *= 1 + cohesion('away');
  const prevOwner = state.ballOwnerTeamId;
  const prevWasHome = prevOwner === state.homeClubId;
  const basePossProb =
    (homeStr.midfield + homeStr.buildup * 0.75) /
    Math.max(1, homeStr.midfield + homeStr.buildup * 0.75 + awayStr.midfield + awayStr.buildup * 0.75);

  // Continuidade de posse + estilo tático (Posse/Curto mantém a bola ~62-66% vs Direto!)
  const styleDiff = (homeStyle.possessionBias - awayStyle.possessionBias) * 0.085;
  const ownerStyle = prevWasHome ? homeStyle : awayStyle;
  const oppPress = prevWasHome
    ? state.awayTactic.outOfPossession.pressingIntensity
    : state.homeTactic.outOfPossession.pressingIntensity;
  const pressPenalty = oppPress === 'extrema' ? 0.06 : oppPress === 'alta' ? 0.035 : 0;
  const keepBonus = clamp(0.055 + ownerStyle.possessionBias * 0.08 - pressPenalty, 0.01, 0.12);
  const homePossProb = clamp(basePossProb + styleDiff + (prevWasHome ? keepBonus : -keepBonus), 0.28, 0.72);
  const homeHasBall = rng() < homePossProb;

  if (homeHasBall) state.possessionTicksHome++;
  else state.possessionTicksAway++;

  const totalTicks = state.possessionTicksHome + state.possessionTicksAway;
  state.homeStats.possession = Math.round((state.possessionTicksHome / totalTicks) * 100);
  state.awayStats.possession = 100 - state.homeStats.possession;

  const atkSide: 'home' | 'away' = homeHasBall ? 'home' : 'away';
  const atkStr = homeHasBall ? homeStr : awayStr;
  const defStr = homeHasBall ? awayStr : homeStr;
  const atkStats = homeHasBall ? state.homeStats : state.awayStats;
  const defStats = homeHasBall ? state.awayStats : state.homeStats;
  const atkTactic = homeHasBall ? state.homeTactic : state.awayTactic;
  const defTactic = homeHasBall ? state.awayTactic : state.homeTactic;
  const atkStyle = homeHasBall ? homeStyle : awayStyle;
  const atkPlayers = homeHasBall ? state.homePlayers : state.awayPlayers;
  const defPlayers = homeHasBall ? state.awayPlayers : state.homePlayers;
  const atkSentOff = homeHasBall ? state.homeSentOff : state.awaySentOff;
  const defSentOff = homeHasBall ? state.awaySentOff : state.homeSentOff;
  const atkRatings = homeHasBall ? state.homeRatings : state.awayRatings;
  const defRatings = homeHasBall ? state.awayRatings : state.homeRatings;
  const atkClubId = homeHasBall ? state.homeClubId : state.awayClubId;
  const defClubId = homeHasBall ? state.awayClubId : state.homeClubId;
  const atkShort = homeHasBall ? state.homeShort : state.awayShort;
  const defShort = homeHasBall ? state.awayShort : state.homeShort;
  const atkColor = homeHasBall ? state.homeColor : state.awayColor;

  const prevBallX = state.ballX;
  const prevBallY = state.ballY;
  const isTurnover = prevOwner !== atkClubId;
  state.ballOwnerTeamId = atkClubId;

  const passCount = Math.max(2,atkStyle.passesPerMin - 2 + Math.floor(rng()*3));
  const passAcc = Math.min(
    0.94,
    Math.max(
      0.57,
      0.59 + cohesion(atkSide) +
        atkStyle.possessionBias * 0.14 +
        (atkStr.buildup / Math.max(1, atkStr.buildup + defStr.pressing)) * 0.22
    )
  );
  atkStats.passesAttempted += passCount;
  atkStats.passesCompleted += Math.floor(passCount * passAcc + rng());

  const activeAtk = pickActivePlayers(atkTactic, atkPlayers, atkSentOff);
  const activeDef = pickActivePlayers(defTactic, defPlayers, defSentOff);

  // PROGRESSÃO DE POSSE COM MEMÓRIA (attackStage 0 -> 1 -> 2 -> 3) GUIADA PELA TÁTICA!
  let nextStage: 0 | 1 | 2 | 3 = state.attackStage;
  const stageRoll = rng();
  if (isTurnover) {
    const highPressWin =
      atkTactic.inTransition.whenBallLost === 'contra_pressao' ||
      atkTactic.outOfPossession.engagementBlock === 'bloco_alto';
    if (atkStyle.isDirect) {
      // Time direto / contra-ataque já estica a bola verticalmente!
      nextStage = stageRoll < 0.56 ? 2 : stageRoll < 0.88 ? 1 : 0;
    } else if (atkStyle.isPatient || atkTactic.inPossession.playOutFromBack) {
      // Time de posse / saída curta começa de trás (ou no meio se roubou em contra-pressão)
      nextStage = highPressWin && stageRoll < 0.42 ? 1 : 0;
    } else {
      nextStage = highPressWin && stageRoll < 0.5 ? 1 : stageRoll < 0.45 ? 0 : 1;
    }
  } else {
    if (atkStyle.isPatient) {
      // Posse paciente: avança degrau por degrau e circula bastante no meio/defesa!
      if (state.attackStage === 0) nextStage = stageRoll < 0.7 ? 1 : 0;
      else if (state.attackStage === 1) nextStage = stageRoll < 0.6 ? 2 : 1;
      else if (state.attackStage === 2) nextStage = stageRoll < 0.58 ? 3 : stageRoll < 0.85 ? 2 : 1;
      else nextStage = stageRoll < 0.55 ? 3 : 2;
    } else if (atkStyle.isDirect) {
      // Jogo direto: pula estágios com lançamentos verticais!
      if (state.attackStage === 0) nextStage = stageRoll < 0.62 ? 2 : 1;
      else if (state.attackStage === 1) nextStage = stageRoll < 0.72 ? 3 : 2;
      else nextStage = 3;
    } else {
      // Equilibrado: progride naturalmente
      if (state.attackStage === 0) nextStage = stageRoll < 0.72 ? 1 : stageRoll < 0.86 ? 2 : 0;
      else if (state.attackStage === 1) nextStage = stageRoll < 0.68 ? 2 : stageRoll < 0.84 ? 1 : 3;
      else if (state.attackStage === 2) nextStage = stageRoll < 0.65 ? 3 : 2;
      else nextStage = stageRoll < 0.6 ? 3 : 2;
    }
  }
  state.attackStage = nextStage;

  const pickByStage = (stg: 0 | 1 | 2 | 3, excludeId?: string | null): Player => {
    const macro: Player['macroPosition'] = stg === 0 ? 'DEF' : stg === 1 ? 'MEI' : 'ATA';
    const pool = pickActivePlayers(atkTactic, atkPlayers, atkSentOff, macro).filter((p) => p.id !== excludeId);
    const fallback = activeAtk.filter((p) => p.macroPosition !== 'GOL' && p.id !== excludeId);
    const list = pool.length > 0 ? pool : fallback.length > 0 ? fallback : activeAtk;
    if (stg === 0) return weightedPick(list, (p) => p.attributes.passe + p.attributes.jogoComPes,rng);
    if (stg === 1) return weightedPick(list, (p) => p.attributes.passe + p.attributes.visao,rng);
    return weightedPick(list, (p) => p.attributes.drible + p.attributes.velocidade + p.attributes.finalizacao,rng);
  };

  const focusYFor = (laneBias?: 'left' | 'right' | 'center'): number => {
    const lane =
      laneBias ??
      (atkTactic.inPossession.focusPlay === 'esquerda'
        ? 'left'
        : atkTactic.inPossession.focusPlay === 'direita'
        ? 'right'
        : 'center');
    if (lane === 'left') return Math.round(12 + rng() * 26);
    if (lane === 'right') return Math.round(62 + rng() * 26);
    return Math.round(18 + rng() * 64);
  };

  // MICRO-PASSES CONTÍNUOS (2–3 toques de construção antes do desfecho do minuto!)
  const microSteps: MatchMicroStep[] = [];
  let cursorX = prevBallX;
  let cursorY = prevBallY;
  let lastCarrierId = state.ballCarrierId;

  if (!options?.skipMicroSteps) {
    const buildupCount = atkStyle.isPatient ? 3 : atkStyle.isDirect ? 2 : 3;
    for (let s = 0; s < buildupCount; s++) {
      const stepStage: 0 | 1 | 2 | 3 =
        s === 0 && nextStage > 0
          ? (Math.max(0, nextStage - 1) as 0 | 1 | 2 | 3)
          : nextStage;
      const passer = pickByStage(stepStage, lastCarrierId);
      const [minX, maxX] = stageBoundsX(stepStage, homeHasBall);
      const frac = buildupCount > 1 ? s / (buildupCount - 1) : 1;
      const targetX = Math.round(clamp(minX + (maxX - minX) * (0.25 + frac * 0.6 + (rng() - 0.5) * 0.25), 10, 90));
      const lateralFlip = s % 2 === 1 && atkStyle.isPatient ? (cursorY < 50 ? 'right' : 'left') : undefined;
      const targetY = focusYFor(lateralFlip);

      const shortP = passer.name.split(' ').slice(-1)[0];
      const stepLabel =
        stepStage === 0
          ? `${atkShort} constrói de trás com ${shortP}`
          : stepStage === 1
          ? `${atkShort} troca passes no meio com ${shortP}`
          : atkStyle.isDirect && s === 0
          ? `${atkShort} lança vertical para ${shortP}!`
          : `${atkShort} envolve o último terço com ${shortP}`;

      state.ballFromX = cursorX;
      state.ballFromY = cursorY;
      state.ballX = targetX;
      state.ballY = targetY;
      state.ballCarrierId = passer.id;
      state.ballCarrierName = shortP;
      state.passTrailKind = atkStyle.isDirect && s === 0 ? 'pass' : s === buildupCount - 1 && stepStage >= 2 ? 'dribble' : 'pass';
      state.phaseLabel = stepLabel;

      const stepDots = computeDynamicPitchDots(state, s);
      microSteps.push({
        ballFromX: cursorX,
        ballFromY: cursorY,
        ballX: targetX,
        ballY: targetY,
        ballCarrierId: passer.id,
        ballCarrierName: shortP,
        passTrailKind: state.passTrailKind,
        phaseLabel: stepLabel,
        dots: stepDots,
      });

      cursorX = targetX;
      cursorY = targetY;
      lastCarrierId = passer.id;
    }
  }

  const carrier = pickByStage(nextStage, lastCarrierId);
  const [finalMinX, finalMaxX] = stageBoundsX(nextStage, homeHasBall);
  const finalBallX = Math.round(finalMinX + rng() * (finalMaxX - finalMinX));
  const finalBallY = focusYFor();
  const zoneKind: 'mid' | 'flank' | 'box' =
    nextStage <= 1 ? 'mid' : nextStage === 3 || (finalBallY >= 30 && finalBallY <= 70) ? 'box' : 'flank';

  state.ballFromX = cursorX;
  state.ballFromY = cursorY;
  state.ballX = finalBallX;
  state.ballY = finalBallY;
  state.ballCarrierId = carrier.id;
  state.ballCarrierName = carrier.name.split(' ').slice(-1)[0];
  state.passTrailKind = 'pass';
  state.phaseLabel =
    nextStage === 0
      ? `${atkShort} mantém posse na defesa com ${state.ballCarrierName}`
      : nextStage === 1
      ? `${atkShort} cadencia o meio-campo com ${state.ballCarrierName}`
      : nextStage === 2
      ? `${atkShort} infiltra no terço final com ${state.ballCarrierName}`
      : `${atkShort} pressiona a área com ${state.ballCarrierName}!`;

  let minuteMomentum = (homeHasBall ? 1 : -1) * (20 + Math.round(rng() * 25));

  // CAMADA 2 (MICRO — CADEIA DO DADO: ZONA -> DUELO -> TABELA DE AÇÕES!)
  let duelAttackBoost = 1.0;
  let forcedShotFromDice = false;
  let duelKilledPlay = false;

  if (rng() < 0.42) {
  // Mapa rápido das posições reais em campo para contar defensores no raio (1x1 vs Dobra vs Caixa!)
  const preDots = computeDynamicPitchDots(state);
  const atkDotCoords = new Map<string, { x: number; y: number }>();
  const defDotCoords = new Map<string, { x: number; y: number }>();
  for (const d of preDots) {
    if (d.team === atkSide) atkDotCoords.set(d.playerId, { x: d.x, y: d.y });
    else defDotCoords.set(d.playerId, { x: d.x, y: d.y });
  }

    const setup = buildDuelSetup({
      carrier,
      ballX: state.ballX,
      ballY: state.ballY,
      atkIsHome: homeHasBall,
      atkTactic,
      defTactic,
      atkPlayers,
      defPlayers,
      atkSentOff,
      defSentOff,
      atkDotCoords,
      defDotCoords,
    });

    const targetX = clamp(state.ballX + (homeHasBall ? 10 : -10), 6, 94);
    const targetY = clamp(state.ballY + Math.round((rng() - 0.5) * 14), 8, 92);
    if(setup.defenders.length){
    const resolved = resolveDuelAndAction({
      minute: state.minute,
      logIdBase: state.minute * 10 + 1,
      teamSide: atkSide,
      setup,
      atkTactic,
      defTactic,
      atkStamina: homeHasBall ? state.homeStamina : state.awayStamina,
      defStamina: homeHasBall ? state.awayStamina : state.homeStamina,
      ballX: state.ballX,
      ballY: state.ballY,
      targetX,
      targetY,
      rng,
    });

    state.activeDuel = {
      attackerIds: setup.attackers.map((a) => a.id),
      defenderIds: setup.defenders.map((d) => d.id),
      doubleTeam: setup.doubleTeam,
      boxTrap: setup.boxTrap,
    };
    const newLogs: DiceLog[] = [resolved.duelLog];
    if (resolved.actionLog) newLogs.push(resolved.actionLog);
    state.diceLogs = [...newLogs.reverse(), ...state.diceLogs].slice(0, 60);

    const primaryDef = setup.defenders[0];
    if (resolved.attackerWon) {
      atkStats.duelsWon += 1;
      atkRatings[carrier.id] = Math.min(9.8, (atkRatings[carrier.id] ?? 6.5) + 0.14);
      if (zoneKind === 'flank') {
        if (homeHasBall) state.duelSummary.flankHomeWon++;
        else state.duelSummary.flankAwayWon++;
      } else if (zoneKind === 'mid') {
        if (homeHasBall) state.duelSummary.midHomeWon++;
        else state.duelSummary.midAwayWon++;
      } else {
        if (homeHasBall) state.duelSummary.boxHomeWon++;
        else state.duelSummary.boxAwayWon++;
      }

      const act = resolved.actionChoice?.action;
      if (act === 'Chute') {
        forcedShotFromDice = true;
        duelAttackBoost = 1.35;
        state.passTrailKind = 'shot';
        state.phaseLabel = `🎯 ${state.ballCarrierName} vence duelo e arma o chute!`;
      } else if (act === 'Cruzamento') {
        duelAttackBoost = 1.24;
        state.ballFromX = state.ballX;
        state.ballFromY = state.ballY;
        state.ballX = homeHasBall ? 89 : 11;
        state.ballY = 46 + Math.round((rng() - 0.5) * 14);
        state.passTrailKind = 'pass';
        state.phaseLabel = `🎯 ${state.ballCarrierName} cruza na área!`;
      } else if (act === 'Drible') {
        duelAttackBoost = 1.28;
        state.passTrailKind = 'dribble';
        state.phaseLabel = `⚡ ${state.ballCarrierName} dribla ${primaryDef.name.split(' ').slice(-1)[0]}!`;
      } else if (act === 'Perda de bola') {
        duelKilledPlay = true;
        duelAttackBoost = 0.45;
        state.passTrailKind = 'none';
        state.phaseLabel = `❌ ${state.ballCarrierName} erra o domínio e perde a bola!`;
      } else if (act === 'Falta sofrida') {
        defStats.fouls += 1;
        duelAttackBoost = 1.15;
        state.phaseLabel = `🟨 Falta sofrida por ${state.ballCarrierName}!`;
      } else {
        duelAttackBoost = 1.12;
        state.passTrailKind = 'pass';
        state.phaseLabel = `✅ ${state.ballCarrierName} toca bem e mantém a posse`;
      }
    } else {
      defStats.duelsWon += 1;
      defStats.tacklesWon += 1;
      duelAttackBoost = 0.45;
      duelKilledPlay = true;
      state.passTrailKind = 'none';
      defRatings[primaryDef.id] = Math.min(9.8, (defRatings[primaryDef.id] ?? 6.5) + 0.16);
      if (zoneKind === 'flank') {
        if (homeHasBall) state.duelSummary.flankAwayWon++;
        else state.duelSummary.flankHomeWon++;
      } else if (zoneKind === 'mid') {
        if (homeHasBall) state.duelSummary.midAwayWon++;
        else state.duelSummary.midHomeWon++;
      } else {
        if (homeHasBall) state.duelSummary.boxAwayWon++;
        else state.duelSummary.boxHomeWon++;
      }
      state.phaseLabel = `🛡️ ${primaryDef.name.split(' ').slice(-1)[0]}${setup.doubleTeam ? ' (Dobra)' : ''} desarma ${state.ballCarrierName}!`;
      state.attackStage = 0;
    }
  }

    } // setup.defenders.length
  // Falta / Cartão
  if (rng() < 0.055 * defStr.foulRisk) {
    defStats.fouls += 1;
    const defenders = pickActivePlayers(defTactic, defPlayers, defSentOff, 'DEF');
    const offender = weightedPick(defenders, (p) => p.attributes.agressividade * PERSONALITIES[p.personality].cardRiskMult,rng);
    if (rng() < 0.26 * PERSONALITIES[offender.personality].cardRiskMult) {
      defStats.yellowCards += 1;
      defRatings[offender.id] = Math.max(4.5, (defRatings[offender.id] ?? 6.5) - 0.3);
      state.events.push({
        minute: state.minute,
        type: 'yellow',
        teamId: defClubId,
        playerId: offender.id,
        text: `🟨 Cartão amarelo para ${offender.name} (${defShort}) após chegada firme no duelo.`,
        zoneX: state.ballX,
        zoneY: state.ballY,
      });
    }
  }

  // Chance de finalização (exige chegar ao Terço Final/Área — ou chute de longe se "rematar_sempre"!)
  const ratio = (atkStr.attack * atkStr.counterBonus * duelAttackBoost) / Math.max(1, atkStr.attack + defStr.defense);
  // Each macro possession may end with a run behind the defensive line.
  const line=defTactic.outOfPossession;
  const offsideRisk=.077+(line.offsideTrap?.029:0)+(line.defensiveLine==='alta'?.018:line.defensiveLine==='baixa'?-.015:0)+(atkStyle.isDirect?.027:0);
  const offside=nextStage>=1&&!duelKilledPlay&&rng()<offsideRisk;
  if(offside){
    atkStats.offsides=(atkStats.offsides??0)+1;
    state.attackStage=0; state.ballOwnerTeamId=defClubId;
    state.events.push({minute:state.minute,type:'buildup',teamId:atkClubId,zoneX:state.ballX,zoneY:state.ballY,text:'Impedimento · '+atkShort});
  }
  const canShootInStage = !offside && nextStage >= 1;
  const stageShotMult = nextStage === 3 ? 2.3 : nextStage === 2 ? 1.85 : atkTactic.inPossession.finalThird==='rematar_sempre'?1.3:atkTactic.inPossession.finalThird==='levar_area'?.60:.94;
  const shotProb = !canShootInStage
    ? 0
    : duelKilledPlay
    ? 0.03
    : forcedShotFromDice
    ? 0.9
    : (0.43 + (ratio - 0.5) * 0.36) * stageShotMult;

  if (shotProb > 0 && rng() < Math.max(0.02, Math.min(0.92, shotProb))) {
    const shooter = weightedPick(activeAtk, (p) => {
      const slot = atkTactic.slots.find((s) => s.playerId === p.id);
      const posMult = slot && slot.y < 30 ? 4.2 : slot && slot.y < 52 ? 2.0 : 0.4;
      const indMult = slot?.individualInstruction === 'chutar_menos' ? 0.55 : 1.0;
      return p.attributes.finalizacao * posMult * indMult;
    },rng);
    const creatorPool = activeAtk.filter((p) => p.id !== shooter.id);
    const assister =
      creatorPool.length > 0
        ? weightedPick(creatorPool, (p) => p.attributes.passe + p.attributes.visao + p.attributes.cruzamento,rng)
        : shooter;
    const defGk = pickActivePlayers(defTactic, defPlayers, defSentOff, 'GOL')[0] ?? activeDef[0];

    const chanceQuality = .84 * Math.min(
      0.58,
      Math.max(
        0.04,
        (nextStage===3?.135:nextStage===2?.065:.003) +
          (shooter.attributes.finalizacao / 20) * 0.078 +
          (ratio - 0.5) * 0.22 +
          (atkTactic.inPossession.finalThird === 'levar_area' ? 0.015 : -0.009) +
          (rng() - 0.45) * 0.14
      )
    );

    atkStats.shots += 1;
    atkStats.xg = Number((atkStats.xg + chanceQuality).toFixed(2));
    state.ballFromX = homeHasBall ? 76 : 24;
    state.ballFromY = clamp(state.ballY, 25, 75);
    state.ballX = homeHasBall ? 95 : 5;
    state.ballY = 44 + Math.round(rng() * 12);
    state.ballCarrierId = shooter.id;
    state.ballCarrierName = shooter.name.split(' ').slice(-1)[0];
    state.passTrailKind = 'shot';
    state.lastTickHighlight = true;
    minuteMomentum = (homeHasBall ? 1 : -1) * 78;

    const onTargetProb = Math.min(0.76, 0.24 + (shooter.attributes.finalizacao / 20) * 0.31);
    const shotRoll = Math.floor(rng() * 100) + 1;
    const onTargetPct = Math.round(onTargetProb * 100);
    const isOnTarget = shotRoll <= onTargetPct;

    if (isOnTarget) {
      atkStats.shotsOnTarget += 1;
      const gkFactor = defStr.goalkeeping / 75;
      const goalProb = Math.min(0.72, Math.max(0.025, (chanceQuality * 1.86) / Math.max(0.7, gkFactor)));
      const goalPct = Math.round(goalProb * 100);
      const goalRoll = Math.floor(rng() * 100) + 1;
      const isGoal = goalRoll <= goalPct;

      state.diceLogs = [
        {
          id: state.minute * 10 + 9,
          minute: state.minute,
          kind: (isGoal ? 'shot' : 'save') as 'shot' | 'save',
          teamSide: atkSide,
          text: `🥅 Chute ${shooter.name.split(' ').slice(-1)[0]} (${goalPct}% gol) vs ${
            defGk?.name.split(' ').slice(-1)[0] ?? 'GOL'
          } → rolou ${goalRoll} → ${isGoal ? '⚽ GOOOL!' : '🧤 Defesa!'}`,
          pAtk: goalPct,
          roll: goalRoll,
          winnerId: isGoal ? shooter.id : defGk?.id ?? '',
          loserIds: [],
          from: { x: state.ballFromX, y: state.ballFromY },
          to: { x: state.ballX, y: state.ballY },
        },
        ...state.diceLogs,
      ].slice(0, 60);

      if (isGoal) {
        if (atkSide === 'home') state.homeGoals += 1;
        else state.awayGoals += 1;

        minuteMomentum = (homeHasBall ? 1 : -1) * 100;
        atkRatings[shooter.id] = Math.min(10, (atkRatings[shooter.id] ?? 6.5) + 1.15);
        if (assister.id !== shooter.id) {
          atkRatings[assister.id] = Math.min(9.9, (atkRatings[assister.id] ?? 6.5) + 0.65);
        }
        if (defGk) defRatings[defGk.id] = Math.max(4.8, (defRatings[defGk.id] ?? 6.5) - 0.35);

        const roleName =
          ROLES[atkTactic.slots.find((s) => s.playerId === shooter.id)?.roleId ?? shooter.naturalRole].shortName;
        state.phaseLabel = `⚽ GOOOL! ${shooter.name} (${atkShort}) balança as redes!`;
        state.activeBanner = {
          id: state.minute * 100 + atkStats.shots,
          kind: 'goal',
          title: `⚽ GOOOL DO ${atkShort}! (${state.minute}')`,
          subtitle: `${shooter.name} (${roleName}) • Assistência: ${assister.name}`,
          accentColor: atkColor,
        };
        state.events.push({
          minute: state.minute,
          type: 'goal',
          teamId: atkClubId,
          playerId: shooter.id,
          assistPlayerId: assister.id !== shooter.id ? assister.id : undefined,
          text: `⚽ GOOOL do ${atkShort}! ${shooter.name} (${roleName}) recebe de ${assister.name} e manda pro fundo da rede!`,
          zoneX: state.ballX,
          zoneY: 50,
        });
      } else {
        if (defGk) defRatings[defGk.id] = Math.min(9.8, (defRatings[defGk.id] ?? 6.5) + 0.32);
        if (rng() < 0.4) atkStats.corners += 1;
        state.phaseLabel = `🧤 Grande defesa de ${defGk?.name.split(' ').slice(-1)[0] ?? 'Goleiro'}!`;
        state.activeBanner = {
          id: state.minute * 100 + atkStats.shots,
          kind: 'save',
          title: `🧤 DEFESAÇA! (${defShort})`,
          subtitle: `${defGk?.name ?? 'Goleiro'} para o chute de ${shooter.name}!`,
          accentColor: '#38BDF8',
        };
        state.events.push({
          minute: state.minute,
          type: 'save',
          teamId: defClubId,
          playerId: defGk?.id,
          text: `🧤 DEFESAÇA! ${shooter.name} (${atkShort}) finaliza no 1v1, mas ${defGk?.name ?? 'o goleiro'} salva o ${defShort}!`,
          zoneX: state.ballX,
          zoneY: 50,
        });
      }
    } else if (chanceQuality > 0.18) {
      state.phaseLabel = `⚡ Finalização perigosa de ${shooter.name.split(' ').slice(-1)[0]} pra fora!`;
      state.events.push({
        minute: state.minute,
        type: 'chance',
        teamId: atkClubId,
        playerId: shooter.id,
        text: `⚡ Quase! ${shooter.name} (${atkShort}) aparece livre após passe de ${assister.name}, mas finaliza para fora.`,
        zoneX: state.ballX,
        zoneY: state.ballY,
      });
    }
    // Após finalização (gol, defesa ou fora), o lance reinicia da saída de bola/tiro de meta
    state.attackStage = 0;
  }

  state.momentumHistory = [...state.momentumHistory.slice(-44), minuteMomentum];

  if (state.minute >= 90) {
    const isKnockout = state.competition === 'cup' || (state.competition === 'continental' && Boolean(state.continentalStage && state.continentalStage !== 'Grupos'));
    if (isKnockout && needsShootout(state)) {
      state.needsPenalties = true;
      state.finished = false;
      state.phaseLabel = '⚖️ Empate no mata-mata! Vamos para a DISPUTA DE PÊNALTIS!';
      state.activeBanner = {
        id: 90,
        kind: 'halftime',
        title: 'DISPUTA DE PÊNALTIS!',
        subtitle: `${state.homeShort} ${state.homeGoals} - ${state.awayGoals} ${state.awayShort} • Escolha os batedores!`,
        accentColor: '#F59E0B',
      };
      state.events.push({
        minute: 90,
        type: 'fulltime',
        text: `⚖️ Empate no tempo normal pela Copa Nacional! Decisão vai para os PÊNALTIS!`,
        zoneX: 50,
        zoneY: 50,
      });
    } else {
      state.finished = true;
      state.phaseLabel = 'Apito final!';
      state.activeBanner = {
        id: 90,
        kind: 'fulltime',
        title: 'FIM DE JOGO',
        subtitle: `${state.homeName} ${state.homeGoals} - ${state.awayGoals} ${state.awayName}`,
        accentColor: '#10B981',
      };
      state.events.push({
        minute: 90,
        type: 'fulltime',
        text: `🏁 Fim de jogo! ${state.homeName} ${state.homeGoals} x ${state.awayGoals} ${state.awayName}.`,
        zoneX: 50,
        zoneY: 50,
      });
    }
  }

  if (!options?.skipMicroSteps) state.dots = computeDynamicPitchDots(state, microSteps.length);
  if (!options?.skipMicroSteps) {
    microSteps.push({
      ballFromX: state.ballFromX,
      ballFromY: state.ballFromY,
      ballX: state.ballX,
      ballY: state.ballY,
      ballCarrierId: state.ballCarrierId,
      ballCarrierName: state.ballCarrierName,
      passTrailKind: state.passTrailKind,
      phaseLabel: state.phaseLabel,
      dots: state.dots,
      isHighlight: state.lastTickHighlight,
    });
    state.microSteps = microSteps;
  }
  finishPairs(1);
  return state;
}

function runSpatialManagerAI(state: LiveMatchState, side:'home'|'away', userClubId:string|null){
  const h=side==='home',id=h?state.homeClubId:state.awayClubId;if(id===userClubId)return;
  const stars=h?state.homeManagerStars:state.awayManagerStars,t=h?state.homeTactic:state.awayTactic,me=h?state.homeStats:state.awayStats,rival=h?state.awayStats:state.homeStats;
  const diff=h?state.homeGoals-state.awayGoals:state.awayGoals-state.homeGoals;
  const checkpoint=1000+(h?0:100)+state.minute;if(state.aiAdjustmentsDone.includes(checkpoint))return;state.aiAdjustmentsDone.push(checkpoint);
  if(state.minute>=55){const e=performAISubstitution(state,side,stars===1?50:stars===2?60:stars===3?67:stars===4?73:78);if(e)state.events.push(e);}
  if(stars<=2)return;
  const op=state.spatial?.telemetry[h?'away':'home'];
  const threat=state.spatial?.telemetry[side].shotThreat??me.xg;
  const rivalThreat=op?.shotThreat??rival.xg;
  let reason='';
  if(diff>0&&state.minute>=75){t.mentality='defensiva';t.inTransition.whenBallLost='reagrupar';t.inPossession.tempo='lento';t.inPossession.timeWasting='as_vezes';reason='protege a vantagem e mantém o bloco';}
  else if(stars>=4&&op&&op.lineSamples>=8&&op.lineSum/op.lineSamples>42&&diff<=0){t.inPossession.passingDirectness='direto';t.inTransition.whenBallWon='contra_ataque';t.inPossession.tempo='elevado';reason='identificou espaço atrás da linha defensiva';}
  else if(stars>=4&&op&&op.passCount>12&&op.passMetres/op.passCount<17&&me.possession<45){t.outOfPossession.engagementBlock='bloco_medio';t.outOfPossession.pressingIntensity='alta';t.inTransition.whenBallLost='contra_pressao';reason='tenta interromper a circulação curta rival';}
  else if(diff<0&&state.minute>=45){t.mentality=state.minute>=75?'muito_ofensiva':'ofensiva';t.inPossession.tempo='elevado';if(stars>=4&&threat<rivalThreat){t.inPossession.width='larga';t.inPossession.finalThird='equilibrado';}reason='aumenta a presença ofensiva para buscar o resultado';}
  if(stars===5&&diff<0&&(state.minute===62||state.minute===70)&&threat+.35<rivalThreat){
    const ids=new Set(t.slots.map(v=>v.playerId));const available=(h?state.homePlayers:state.awayPlayers).filter(p=>ids.has(p.id)&&!(h?state.homeSentOff:state.awaySentOff).includes(p.id)&&p.injuryDays===0);
    if(available.length===11){const formation:FormationId=t.formation==='4-2-3-1'?'3-4-3':'4-2-3-1';const changed=applyFormationChange(t,formation,available);Object.assign(t,changed,{benchIds:t.benchIds});reason=`muda a estrutura para ${formation} após baixa criação de chances`;}
  }
  if(reason){state.events.push({minute:state.minute,type:'ai_tactic',teamId:id,text:`${h?state.homeManagerName:state.awayManagerName} (${stars}★) ${reason}.`,zoneX:50,zoneY:50});}
}

/** All user speeds and skip controls use exactly this simulation. skipMicroSteps only omits snapshots. */
export function stepMatchMinute(state: LiveMatchState, userClubId: string | null, options?: {skipMicroSteps?: boolean; edits?: readonly LiveEdit[]}): LiveMatchState {
  if(state.finished || state.needsPenalties)return state;
  state.spatial ??= initSpatial(state);
  if(state.isHalftime){state.isHalftime=false;secondHalf(state);}
  state.minute++;
  if([30,55,62,70,76,82].includes(state.minute)){runSpatialManagerAI(state,'home',userClubId);runSpatialManagerAI(state,'away',userClubId);}
  playSpatialMinute(state,!options?.skipMicroSteps,options?.edits);
  // Finalize any 10-minute timed tactical order once its window closes or at 90'
  for (const side of ['home', 'away'] as const) {
    const timed = state.timedOrder?.[side];
    if (timed && (state.minute >= timed.expiresMinute || state.minute >= 90)) {
      const st = side === 'home' ? state.homeStats : state.awayStats;
      const stamVals = Object.values(side === 'home' ? state.homeStamina : state.awayStamina);
      const avgStam = stamVals.length ? stamVals.reduce((a, b) => a + b, 0) / stamVals.length : 70;
      const from=timed.startedMinute, duration=state.minute-from;
      const marks=(state.marks??[]).filter(x=>x.side===side);
      const count=(type:'loss'|'shot'|'switch',end:number)=>marks.filter(x=>x.kind===type&&x.minute>end-duration&&x.minute<=end).length;
      state.timedOrderReport = {
        ...state.timedOrderReport,
        [side]: {
          orderLabel: timed.label,
          minuteWindow: `${from}'–${state.minute}'`,baseline:Math.min(from,duration),
          beforeErrors: count('loss',from),afterErrors:count('loss',state.minute),
          beforeChances: count('shot',from),afterChances:count('shot',state.minute),
          beforeSwitches:count('switch',from),weakSideReceptionsGain:count('switch',state.minute),
          staminaCost: Math.max(0, Math.round(timed.beforeAvgStamina - avgStam)),
        },
      };
      delete state.timedOrder![side];
    }
  }
  if(state.minute===45){
    state.isHalftime=true;state.assistantTip=buildAssistantHalftimeTip(state,userClubId);
    state.events.push({minute:45,type:'halftime',text:`Intervalo: ${state.homeShort} ${state.homeGoals} - ${state.awayGoals} ${state.awayShort}`,zoneX:50,zoneY:50});
    state.activeBanner={id:45,kind:'halftime',title:'INTERVALO',subtitle:`${state.homeGoals} - ${state.awayGoals}`,accentColor:'#F59E0B'};
    runSpatialManagerAI(state,'home',userClubId);runSpatialManagerAI(state,'away',userClubId);
  }
  if(state.minute>=90){
    const isKnockout = state.competition === 'cup' || (state.competition === 'continental' && Boolean(state.continentalStage && state.continentalStage !== 'Grupos'));
    state.needsPenalties=isKnockout&&needsShootout(state);
    state.finished=!state.needsPenalties;
    state.events.push({minute:90,type:'fulltime',text:state.needsPenalties?'Empate: disputa de pênaltis':`Fim de jogo: ${state.homeShort} ${state.homeGoals} - ${state.awayGoals} ${state.awayShort}`,zoneX:50,zoneY:50});
    state.activeBanner={id:90,kind:'fulltime',title:state.needsPenalties?'PÊNALTIS':'FIM DE JOGO',subtitle:`${state.homeGoals} - ${state.awayGoals}`,accentColor:'#10B981'};
  }
  return state;
}

export function needsShootout(state: Pick<LiveMatchState,'homeGoals'|'awayGoals'|'cupLeg'|'priorHome'|'priorAway'>){
  return state.cupLeg!==1 && state.homeGoals+(state.priorHome??0)===state.awayGoals+(state.priorAway??0);
}

function penaltyAudit(state:LiveMatchState|undefined,side:'home'|'away',trace:ProbabilityTrace,roll:number,scored:boolean,taker?:Player,keeper?:Player){
  if(!state?.auditEntries)return;
  state.auditEntries.push({id:(state.auditEntries.at(-1)?.id??0)+1,minute:90,second:0,teamSide:side,kind:'shot',actorId:taker?.id,actorName:taker?.name,targetId:keeper?.id,targetName:keeper?.name,defenders:keeper?[{id:keeper.id,name:keeper.name}]:[],zone:'Grande área',...trace,roll,outcome:scored?'gol':'pênalti perdido',summary:`Pênalti${taker?' de '+taker.name:''}: ${scored?'converteu':'perdeu'}`,rule:'Disputa de pênaltis; sorteio contínuo menor que a chance final.'});
}
export function penaltyGroup(match:LiveMatchState,side:'home'|'away',selectedTakerIds:string[]=[]): { takers: Player[]; gk: Player } {
    const tactic = side === 'home' ? match.homeTactic : match.awayTactic;
    const players = side === 'home' ? match.homePlayers : match.awayPlayers;
    const sentOff = side === 'home' ? match.homeSentOff : match.awaySentOff;
    const onIds = new Set(
      tactic.slots.map((s) => s.playerId).filter((id): id is string => Boolean(id && !sentOff.includes(id)))
    );
    const active = players.filter((p) => onIds.has(p.id));
    const keeper = tactic.slots.find(s => s.macroHint === 'GOL')?.playerId;
    const gk = active.find(p => p.id === keeper) ?? active.find(p => p.macroPosition === 'GOL') ?? active[0] ?? players[0];

    if (!active.length) return { takers: [gk], gk };
    if (selectedTakerIds.length > 0) {
      const chosen = selectedTakerIds
        .map((id) => active.find((p) => p.id === id))
        .filter((p): p is Player => Boolean(p));
      const rest = active
        .filter((p) => !selectedTakerIds.includes(p.id))
        .sort((a, b) => b.attributes.finalizacao - a.attributes.finalizacao);
      return { takers: [...chosen, ...rest], gk };
    }

    const sorted = [...active].sort(
      (a, b) => b.attributes.finalizacao + b.attributes.decisoes - (a.attributes.finalizacao + a.attributes.decisoes)
    );
    const first=sorted.find(p=>p.id===tactic.setPieces.penaltyTakerId);return { takers: first?[first,...sorted.filter(p=>p.id!==first.id)]:sorted, gk };
  };

export function shootoutDecided(hTaken:number,aTaken:number,hScore:number,aScore:number){
  if(hTaken<=5 && aTaken<=5) return hScore>aScore+5-aTaken || aScore>hScore+5-hTaken;
  return hTaken===aTaken && hScore!==aScore;
}

export function resolvePenaltyKick(taker: Player, goalkeeper: Player, stamina: number, rng:()=>number=Math.random, audit?:{state:LiveMatchState;side:'home'|'away';studiedByKeeper?:boolean}): boolean {
  const pers = PERSONALITIES[taker.personality];
  const studied = Boolean(audit?.studiedByKeeper);
  const prep=audit?.state?.matchPrep;
  const trained=audit?.side==='home'
    ? prep?.homeExtraFocus==='penaltis' && prep.homeExtraSpecialists.includes(taker.id)
    : prep?.awayExtraFocus==='penaltis' && prep.awayExtraSpecialists.includes(taker.id);
  const modifiers=[{label:'Treino extra de pênaltis',deltaPct:trained?3.2:0},{label:'Finalização',deltaPct:(taker.attributes.finalizacao-12)*1.8},{label:'Decisões',deltaPct:(taker.attributes.decisoes-12)},{label:'Personalidade',deltaPct:(pers.bigMatchBonus-1)*55},{label:'Reflexos do goleiro',deltaPct:-(goalkeeper.attributes.reflexos-12)*1.5},{label:'Goleiro estudou cobranças anteriores',deltaPct:studied?-5.5:0},{label:'Fadiga',deltaPct:stamina<60?-6:0}];
  const trace=probabilityTrace(72,modifiers,42,94), roll=rng()*100, scored=roll<trace.finalPct;
  if(audit?.state) (audit.state.shootoutKicks??=[]).push({side:audit.side,playerId:taker.id,scored});
  if(audit)penaltyAudit(audit.state,audit.side,trace,roll,scored,taker,goalkeeper);
  return scored;
}

export function simulateFullMatchFast(
  fixture: Fixture,
  home: Club,
  away: Club,
  options?: { userClubId?: string; fanConfidence?: number; pressEffect?: PressMatchEffect | null; showEngineAuditLog?: boolean; bonusM?:number; leagueClubCount?:number; save?: GameSave }
): LiveMatchState {
  const cpuOnly = !options?.userClubId;
  const state = createLiveMatch(fixture, home, away, cpuOnly ? { ...options, cpuOnly: true } : options);
  // CPU-only matches retain the inexpensive macro approximation; the watched match never switches to this path.
  if (cpuOnly) { delete state.spatial; }
  while (!state.finished && !state.needsPenalties) {
    if(options?.userClubId)stepMatchMinute(state,options.userClubId,{skipMicroSteps:true});else stepLegacyMinute(state, null, { skipMicroSteps: true });
  }
  if (state.needsPenalties) {
    const homeGroup=penaltyGroup(state,'home'), awayGroup=penaltyGroup(state,'away');
    let pH=0,pA=0;
    for(let i=0;;i++){
      const h=homeGroup.takers[i%homeGroup.takers.length];
      const a=awayGroup.takers[i%awayGroup.takers.length];
      if(resolvePenaltyKick(h,awayGroup.gk,state.homeStamina[h.id]??75,
        createSeededRng(state.rngSeed+100003+i*31),{state,side:'home',studiedByKeeper:state.matchPrep?.awayStudiedTakers.includes(h.id)}))pH++;
      if(shootoutDecided(i+1,i,pH,pA))break;
      if(resolvePenaltyKick(a,homeGroup.gk,state.awayStamina[a.id]??75,
        createSeededRng(state.rngSeed+200003+i*31),{state,side:'away',studiedByKeeper:state.matchPrep?.homeStudiedTakers.includes(a.id)}))pA++;
      if(shootoutDecided(i+1,i+1,pH,pA))break;
    }
    state.penaltyHome = pH;
    state.penaltyAway = pA;
    state.needsPenalties = false;
    state.finished = true;
  }
  return state;
}
