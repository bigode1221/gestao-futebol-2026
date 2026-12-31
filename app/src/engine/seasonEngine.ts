import {applyCoachStyle} from './coachTactics';
import {schedulePress,expireSessions} from './press/session'
import {evaluateWorkAtGates,matchNews,updateSources} from './press/events'
import {afterClubGame,clearIssue,planStaff,planRivals,worldEdition,closeYear} from './clubLife';
import {recordMatchPage} from './diary';
import {rememberMoment} from './moments';
import {afterLegacyGame,generationStory,leagueSecured} from './legacyStories';
import {homeStories,rememberExpansion} from './stadiumStories';
import {travelScene, departureScenes, planTrip, hotelNight, farewell} from './careerScenes';
import {startNationalCup,advanceNationalCup,cupClub,cupWinner,aggregate} from './nationalCup';
import { commitPartnerships } from './partnerships';
import {hashSeed} from './cutscene/scenes';
import { emptyPlayerActions } from './spatialMatch';
import { addDays as addDaysIso, calendarDays, canBeSelected, advancePreparation, diagnose, playedMinutes, trainRole } from './clubWeek';
import { createSeededRng } from './playChain';
import { ensureAcademyShirtNumbers, ensureClubShirtNumbers } from './shirtNumbers';
import { suspended, finalRating, settleDiscipline, playedIds, extraAttributes } from './phase2Match';
import { advanceFinanceCalendar, settleBonus, ticketEconomics, gameType, recordMoney, trimLedger } from './phase2Finance';
import { advanceScouts, contractMonths, renewBatch } from './phase2Market';
import { collectMail } from './mail';
import { absenceRisk } from './fitness';
import {assignFixtureTimes, fixtureKickoff} from './fixtureTime';
import {matchConfidence,recordConfidence,updatePlayerConfidence,checkCrisis} from './confidence';
import { settleSales, updateBids, advanceClubEconomy, rolloverContracts, contractOf, reinforceRivals } from './transferMarket';
import { advanceCampusProjects, clubMaintenance, stadiumCapacity, PROJECTS } from './clubCampus';
import { processMentoringRound } from './mentoring';
import { observeSession, evaluatePatternPredictability, pickAIMatchPrepDrill, buildPostMatchTacticalReport, recordPostMatchTacticalMemory } from './tacticalIntel';
import { recordSectorMatchHistory, simulateSectorAttendance, SECTOR_STAND_PROJECT } from './sectorAttendance';
import {
  evaluateSeasonEndCareerMemory,
  initCareerMemory,
  recordUserMatchMemory,
  snapshotPlayerSeasonHistories,
} from './careerMemory';
import {
  calibrateClubWagesOnRollover,
  distributeSeasonEndPrizes,
  runAIFinancialGovernance,
} from './financeBalance';
import { runSeasonYouthAndRetirementCycle } from './youthEcosystem';
import {
  applyDivisionPromotionRelegation,
  createClubsForDivision,
  createInitialWorldState,
  DIVISION_META,
  simulateBackgroundDivisionsUpToRound,
  type DivisionId,
} from './worldDivisions';
import {
  advanceContinentalBracketsIfReady,
  generateContinentalSeason,
  playContinentalWithoutUser,
  resolveContinentalClub,
} from './continentalEngine';
import { rolloverForeignClubs } from './internationalMarket';
import { compactCpuFixture, compactSaveForStorage } from './performance';
import {
  evaluatePlayerPromisesPostMatch,
  evaluatePressPostMatch,
  generateClubOffers,
  schedulePlayerRequest,
  deliverPlayerRequest,
  getBargainingPower,
  getDefaultSeasonObjective,
} from './careerEvents';
import {
  createAvatarConfigFromDNA,
  enforceAntiCloneAcrossClubs,
  normalizeAvatarConfig,
} from './characterDNA';
import {
  buildClubsFromCommunityPack,
  createDefaultClubs,
  getPackDivisionClubs,
  OFFICIAL_DEFAULT_PACK_META,
  packHasDivisions,
} from './database';
import {
  FACILITY_LIST,
  generateYouthIntakePlayers,
  getWeeklyMaintenanceCostM,
  simulateTicketEconomics,
} from './facilities';
import {rainRisk} from './weather';
import { availableLineup, simulateFullMatchFast, type LiveMatchState } from './matchEngine';
import { PERSONALITIES, resolvePersonality } from './personalities';
import { createInitialSocialAccounts, createInitialSocialPosts, generatePostMatchSocialPosts } from './socialFeed';
import type {
  AvatarConfig,
  Club,
  CommunityPackData,
  Fixture,
  GameSave,
  ManagerExperienceLevel,
  MentoringGroup,
  Player,
  PlayerAttributes,
  StandingRow,
} from './types';

export function formatBrDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${d} ${months[Math.max(0, Number(m) - 1)]} ${y}`;
}

export const DEFAULT_MANAGER_AVATAR: AvatarConfig = createAvatarConfigFromDNA(
  normalizeAvatarConfig({
    gender: 'male',
    age: 35,
    skinColor: '#DDA882',
    eyeColor: 'castanho',
    hairStyle3D: 'topete',
    hairColor: '#2D1E16',
    greyHairPct: 0,
    beardStyle3D: 'por_fazer',
    glassesStyle3D: 'sem',
    outfitStyle3D: 'terno_italiano',
    suitPalette: 'marinho',
    shirtColor: 'branca',
    accentColor: '#10B981',
  })
);

export function generateLeagueFixtures(clubs: Club[], seasonStartIso: string): Fixture[] {
  const ids = clubs.map((c) => c.id);
  const clubMap = new Map(clubs.map((c) => [c.id, c]));
  const n = ids.length;
  const half = n / 2;
  const rotating = ids.slice(1);
  const fixtures: Fixture[] = [];

  for (let round = 0; round < n - 1; round++) {
    const roundDate = addDaysIso(seasonStartIso, round * 7);
    const list = [ids[0], ...rotating];
    for (let i = 0; i < half; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      const flip = (round + i) % 2 === 1;
      const homeId = flip ? b : a;
      const awayId = flip ? a : b;
      const isDerby = Boolean(clubMap.get(homeId)?.rivalClubIds?.includes(awayId));
      fixtures.push({
        id: `r${round + 1}-m${i + 1}`,
        competition: 'league',
        round: round + 1,
        dateIso: roundDate,
        homeClubId: homeId,
        awayClubId: awayId,
        isDerby,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      });
    }
    rotating.unshift(rotating.pop()!);
  }

  const firstHalfCount = fixtures.length;
  for (let i = 0; i < firstHalfCount; i++) {
    const orig = fixtures[i];
    const round = orig.round + (n - 1);
    fixtures.push({
      id: `r${round}-m${(i % half) + 1}`,
      competition: 'league',
      round,
      kickoffTime:round===2*(n-1)?'16:00':undefined,
      dateIso: addDaysIso(seasonStartIso, (round - 1) * 7),
      homeClubId: orig.awayClubId,
      awayClubId: orig.homeClubId,
      isDerby: orig.isDerby,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      events: [],
    });
  }

  return assignFixtureTimes(fixtures);
}

function advanceCupBracketIfReady(save: GameSave): void {
  if(save.cupEntries)return advanceNationalCup(save);
  // Chaves da versão anterior que já tiveram resultados continuam até a final.
  const stages: Array<{ stage: NonNullable<Fixture['cupStage']>; nextStage?: NonNullable<Fixture['cupStage']>; nextRound: number }> = [
    { stage: 'Oitavas', nextStage: 'Quartas', nextRound: 8 },
    { stage: 'Quartas', nextStage: 'Semifinal', nextRound: 12 },
    { stage: 'Semifinal', nextStage: 'Final', nextRound: 16 },
    { stage: 'Final', nextRound: 99 },
  ];

  for (const s of stages) {
    const stageFixtures = save.cupFixtures.filter((f) => f.cupStage === s.stage);
    if (stageFixtures.length === 0) continue;
    const allPlayed = stageFixtures.every((f) => f.played);
    if (!allPlayed) return;

    const winners = stageFixtures.map((f) => {
      if (f.homeGoals > f.awayGoals) return f.homeClubId;
      if (f.awayGoals > f.homeGoals) return f.awayClubId;
      return (f.penaltyHome ?? 0) >= (f.penaltyAway ?? 0) ? f.homeClubId : f.awayClubId;
    });

    if (s.stage === 'Final') {
      save.cupChampionClubId = winners[0] ?? null;
      return;
    }

    if (s.nextStage && !save.cupFixtures.some((f) => f.cupStage === s.nextStage)) {
      const leagueDate = save.fixtures.find(f => f.round === s.nextRound)?.dateIso;
      const date = leagueDate ? addDaysIso(leagueDate, -3) : addDaysIso(save.currentDateIso, 14);
      for (let i = 0; i < winners.length; i += 2) {
        if (!winners[i + 1]) break;
        const flip=hashSeed(save.id+date+winners[i]+winners[i+1])%2;
        if(flip)[winners[i],winners[i+1]]=[winners[i+1],winners[i]];
        const home = save.clubs.find((c) => c.id === winners[i]);
        save.cupFixtures.push({
          id: `cup-${s.nextStage.toLowerCase()}-${i / 2 + 1}`,
          competition: 'cup',
          cupStage: s.nextStage,
          round: s.nextRound,
          dateIso: date,
          homeClubId: winners[i],
          awayClubId: winners[i + 1],
          isDerby: home?.rivalClubIds?.includes(winners[i + 1]),
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          events: [],
        });
      }
      for(const f of save.cupFixtures)f.kickoffTime=fixtureKickoff(f);
      return;
    }
  }
}

export function createNewGameSave(params: {
  managerName: string;
  managerNationality: string;
  managerLevel?: ManagerExperienceLevel;
  managerAvatar?: AvatarConfig;
  userClubId: string;
  customPack?: CommunityPackData | null;
  startingDivision?: DivisionId;
}): GameSave {
  const multiDivMod = Boolean(params.customPack && packHasDivisions(params.customPack));
  const packUserClub = multiDivMod
    ? params.customPack!.clubs.find((c) => c.id === params.userClubId)
    : undefined;
  const startDiv: DivisionId = multiDivMod
    ? packUserClub?.division === 'A' || packUserClub?.division === 'B' || packUserClub?.division === 'C'
      ? packUserClub.division
      : (params.startingDivision ?? 'A')
    : params.customPack
    ? 'A'
    : (params.startingDivision ?? 'A');
  const rawClubs = (() => {
    if (!params.customPack) return createClubsForDivision(startDiv, 2026);
    if (multiDivMod) {
      const divPackClubs = getPackDivisionClubs(params.customPack, startDiv);
      if (divPackClubs.length >= 4 && divPackClubs.length % 2 === 0) {
        return buildClubsFromCommunityPack(params.customPack, new Set(divPackClubs.map((c) => c.id)));
      }
      return createClubsForDivision(startDiv, 2026);
    }
    return buildClubsFromCommunityPack(params.customPack);
  })();
  const activePackMeta = params.customPack ? params.customPack.meta : OFFICIAL_DEFAULT_PACK_META;
  const userClubSeed = rawClubs.find((c) => c.id === params.userClubId) ?? rawClubs[0];

  const level: ManagerExperienceLevel = params.managerLevel ?? 'regional';
  const power = getBargainingPower(level);
  const avatar: AvatarConfig = createAvatarConfigFromDNA(
    normalizeAvatarConfig({
      ...(params.managerAvatar ?? DEFAULT_MANAGER_AVATAR),
      accentColor: userClubSeed.primaryColor,
    })
  );

  // Garante Anti-Clone global em TODOS os 20 Presidentes, 20 Técnicos Rivais e 20 Auxiliares!
  const clubs = enforceAntiCloneAcrossClubs(rawClubs, userClubSeed.id, avatar);
  const userClub = clubs.find((c) => c.id === userClubSeed.id) ?? clubs[0];

  // O técnico humano começa com liberdade de distribuição. Não herdar a
  // pressão ou a ligação direta do treinador substituído na criação do jogo.
  applyCoachStyle(userClub.tactic,'Equilibrado',userClub.players);
  if(userClub.savedTactics?.[0])userClub.savedTactics[0]=userClub.tactic;
  userClub.manager = {
    id: 'mgr-user',
    name: params.managerName.trim() || 'Mister',
    nationality: params.managerNationality || 'Brasil',
    stars: power.stars,
    style: 'Equilibrado',
    preferredFormation: userClub.tactic.formation,
    adaptability: power.stars * 4,
    avatar,
  };

  const seasonYear = 2026;
  const startIso = `${seasonYear}-04-12`;
  const preparationStart = addDaysIso(startIso, -6);
  const fixtures = generateLeagueFixtures(clubs, startIso);

  const socialAccounts = createInitialSocialAccounts(clubs);
  const socialPosts = createInitialSocialPosts(userClub, userClub.manager.name, activePackMeta.leagueName);
  const seasonObjective = getDefaultSeasonObjective(userClub);

  const mentor = [...userClub.players]
    .filter((p) => !p.isNewgen)
    .sort((a, b) => PERSONALITIES[b.personality].mentorPower - PERSONALITIES[a.personality].mentorPower)[0];
  const mentees = userClub.players.filter((p) => p.isNewgen).slice(0, 3);
  const mentoringGroups: MentoringGroup[] =
    mentor && mentees.length > 0
      ? [{ id: 'mg-1', name: 'Grupo de Mentoria Principal', mentorId: mentor.id, menteeIds: mentees.map((m) => m.id) }]
      : [];

  const handleSlug = (params.managerName || 'Manager')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 14);

  const save: GameSave = {
    id: `save-${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    managerName: userClub.manager.name,
    managerHandle: `@${handleSlug || 'Manager'}`,
    managerNationality: userClub.manager.nationality,
    managerLevel: level,
    managerAvatar: avatar,
    use3DAvatars: false,
    userClubId: userClub.id,
    leagueName: params.customPack
      ? multiDivMod
        ? `${activePackMeta.name} · ${DIVISION_META[startDiv].shortName}`
        : activePackMeta.leagueName
      : DIVISION_META[startDiv].name,
    seasonYear,
    currentDateIso: preparationStart,
    payroll: { through: preparationStart, accrued: {} },
    currentRound: 1,
    boardConfidence: level === 'profissional' ? 78 : level === 'regional' ? 70 : 62,
    fanConfidence: level === 'profissional' ? 76 : level === 'regional' ? 68 : 60,
    seasonObjective,
    needsBoardMeeting: true, // Abre diálogo de negociação com a diretoria ao iniciar a carreira!
    needsEmergencyMeeting: false,
    emergencyChallenge: null,
    boardProbation: null,
    cutsceneSeen: {},
    cutsceneMode: 'completas',
    soundEnabled: true,
    firedFromClubName: null,
    pendingClubOffers: [],
    playerMessages: [],
    pressConferences: [],
    financeHistory: [
      {
        id: 'fin-init',
        round: 1,
        label: 'Caixa inicial da temporada',
        amountM: userClub.budgetMillions,
        category: 'premio',
      },
    ],
    cupFixtures: [],
    cupChampionClubId: null,
    activePackMeta,
    clubs,
    fixtures,
    socialAccounts,
    socialPosts,
    mentoringGroups,
    facepackEnabled: true,
  };

  // Primeira coletiva de imprensa de estreia!
  save.world = createInitialWorldState({
    activeClubs: save.clubs,
    userDivision: startDiv,
    seasonYear,
    isCustomMod: Boolean(params.customPack),
    customPack: params.customPack,
  });
  startNationalCup(save);
  const cont = generateContinentalSeason(save, startIso);
  save.continentalState = cont?.state;
  save.continentalFixtures = cont?.fixtures ?? [];
  initCareerMemory(save);

  queueNextPress(save);

  collectMail(save,getNextUserFixture(save));
  save.schemaVersion=11;
  for(const c of save.clubs){c.preparationThrough = preparationStart;c.division = startDiv;for(const p of c.players)if(!p.contract)p.contract=contractOf(p,save.seasonYear);}
  return save;
}

export function calculateStandings(clubs: Club[], fixtures: Fixture[]): StandingRow[] {
  const map = new Map<string, StandingRow>();
  for (const club of clubs) {
    map.set(club.id, {
      clubId: club.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      form: [],
    });
  }

  for (const f of fixtures) {
    if (!f.played || f.competition === 'cup') continue;
    const h = map.get(f.homeClubId);
    const a = map.get(f.awayClubId);
    if (!h || !a) continue;

    h.played++;
    a.played++;
    h.goalsFor += f.homeGoals;
    h.goalsAgainst += f.awayGoals;
    a.goalsFor += f.awayGoals;
    a.goalsAgainst += f.homeGoals;

    if (f.homeGoals > f.awayGoals) {
      h.won++;
      h.points += 3;
      h.form.push('V');
      a.lost++;
      a.form.push('D');
    } else if (f.homeGoals < f.awayGoals) {
      a.won++;
      a.points += 3;
      a.form.push('V');
      h.lost++;
      h.form.push('D');
    } else {
      h.drawn++;
      a.drawn++;
      h.points += 1;
      a.points += 1;
      h.form.push('E');
      a.form.push('E');
    }
  }

  return Array.from(map.values())
    .map((row) => ({ ...row, form: row.form.slice(-5) }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.won !== a.won) return b.won - a.won;
      const gdA = a.goalsFor - a.goalsAgainst;
      const gdB = b.goalsFor - b.goalsAgainst;
      if (gdB !== gdA) return gdB - gdA;
      return b.goalsFor - a.goalsFor;
    });
}

function postMatchAssessment(state: LiveMatchState, club: Club, date: string) {
  const rng = createSeededRng(state.rngSeed + (club.id === state.homeClubId ? 441 : 831));
  const hospital = club.facilities.hospital.level;
  const days = club.lastMatchIso ? calendarDays(club.lastMatchIso, date) : null;
  return (p: Player, minutes: number) => {
    if (p.injuryDays) return;
    const contact = state.events.some(e => e.type === 'injury' && e.playerId === p.id);
    // Um choque pede avaliação. Nem toda pancada afasta o jogador.
    const risk = contact ? .38 : rainRisk(absenceRisk(p, minutes, hospital, days),p,minutes,state.weather);
    if (rng() < risk) diagnose(p, date, hospital, contact, rng());
  };
}

import {minutesByAthlete,TICKS,PHYSICAL_SECONDS} from './matchClock';
export function applyMatchResultToClubs(state: LiveMatchState, save: GameSave, fixture: Fixture): void {
  if(fixture.settled)return;
  // Súmulas antigas podem manter o gol invalidado. A ocorrência permanece
  // no histórico, sem crédito de gol, assistência ou estudo do cobrador.
  if(state.events.some(e=>e.type==='goal'&&e.varOutcome==='anulado')){
    state={...state,events:state.events.filter(e=>e.type!=='goal'||e.varOutcome!=='anulado')};
  }
  const home = resolveContinentalClub(save,state.homeClubId);
  const away = resolveContinentalClub(save,state.awayClubId);
  if (!home || !away) return;

  if(state.weather){
    fixture.pitchReport=structuredClone(state.weather.report);
    home.pitchCare={date:fixture.dateIso,wear:state.weather.ground.wear.slice()};
    const repair=state.weather.report.maintenance/1_000_000;
    if(repair>0){
      home.budgetMillions-=repair;
      if(save.userClubId===home.id)save.financeHistory.unshift({id:'pitch-'+fixture.id,round:fixture.round,
        dateIso:fixture.dateIso,label:'Recuperação do gramado após chuva',amountM:-repair,category:'manutencao'});
    }
  }
  fixture.ratings={};
  for(const side of ['home','away'] as const){const club=side==='home'?home:away;for(const p of club.players){const yellow=state.events.filter(e=>e.playerId===p.id&&e.type==='yellow').length,red=state.events.find(e=>e.playerId===p.id&&e.type==='red');settleDiscipline(p,fixture.competition,yellow,!!red,!!red&&yellow<2);if(playedIds(state,side).has(p.id))fixture.ratings[p.id]=finalRating(state,side,p);}}
  commitPartnerships(home,state,'home',fixture.ratings);
  commitPartnerships(away,state,'away',fixture.ratings);
  fixture.mvpId=Object.entries(fixture.ratings).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0];
  const updateSide = (
    club: Club,
    tactic: LiveMatchState['homeTactic'],
    ratings: Record<string, number>,
    staminaAfter: Record<string, number>,
    goalsFor: number,
    goalsAgainst: number
  ) => {
    const initialIds=new Set((club.id===state.homeClubId?state.initialHomeIds:state.initialAwayIds)??tactic.slots.flatMap(s=>s.playerId?[s.playerId]:[]));
    const starterIds=new Set([...initialIds,...tactic.slots.flatMap(s=>s.playerId?[s.playerId]:[]),...state.events.filter(e=>e.teamId===club.id&&e.type==='sub').flatMap(e=>e.playerId?[e.playerId]:[])]);
    const actualSeconds=state.spatial?.playerSeconds;
    const totals=minutesByAthlete(state,club.id===state.homeClubId?'home':'away');
    advancePreparation(club, fixture.dateIso);
    const assess = postMatchAssessment(state, club, fixture.dateIso);
    const psychLv = club.facilities.psychology.level;
    const baseMoraleDelta = goalsFor > goalsAgainst ? 5 : goalsFor < goalsAgainst ? -(5 - Math.min(3, psychLv - 1)) : 1;
    for (const p of club.players) {
      const minutes = state.participation ? totals[p.id]??0 : actualSeconds ? Math.round((actualSeconds[p.id] ?? 0) / PHYSICAL_SECONDS)
        : initialIds.has(p.id) ? 90 : starterIds.has(p.id) ? Math.max(0, 90 - (state.events.find(e => e.type === 'sub' && e.playerId === p.id)?.minute ?? 75)) : 0;
      const periods=state.participation?.[p.id];
      const played = state.participation ? !!periods?.some(x=>x.end>x.start) : actualSeconds ? (actualSeconds[p.id] ?? 0) > 0 : starterIds.has(p.id);
      const rating = fixture.ratings?.[p.id] ?? 6.5;
      if (played) {
        p.stats.jogos++;
        p.stats.minutes = (p.stats.minutes ?? 0) + minutes;
        p.stats.starts = (p.stats.starts ?? 0) + Number(initialIds.has(p.id));
        p.form = [...(p.form ?? []), rating].slice(-5);
        p.stats.notaAcumulada = Number((p.stats.notaAcumulada + rating).toFixed(2));
        const measured = state.spatial?.telemetry.players[p.id];
        if (measured) {
          const totals = p.stats.actions ??= emptyPlayerActions();
          for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += measured[key];
        }
        const energy = staminaAfter[p.id] ?? p.stamina;
        playedMinutes(p, minutes, energy);
        if(periods) for(const period of periods) trainRole(p,tactic,(period.end-period.start)/TICKS,period.role);
        else trainRole(p, tactic, minutes);
        assess(p, minutes);
      }
      const disappointed=p.contract?.status==='titular'&&!p.mentorRole&&!played&&p.injuryDays===0;
      updatePlayerConfidence(p,rating,played,goalsFor>goalsAgainst,goalsFor<goalsAgainst,disappointed);
      p.morale = Math.max(30, Math.min(99, p.morale + baseMoraleDelta-(disappointed?2:0)));
      if(played){p.marketValue=Math.max(.1,Math.round(p.marketValue*(1+(rating-6)*.004)*100)/100);}
    }
    club.lastMatchIso = fixture.dateIso;
  };

  const playerMap = new Map([...home.players, ...away.players].map((p) => [p.id, p]));
  for (const evt of state.events) {
    if (evt.type === 'goal' && evt.playerId) {
      const p = playerMap.get(evt.playerId);
      if (p) p.stats.gols += 1;
      if (evt.assistPlayerId) {
        const a = playerMap.get(evt.assistPlayerId);
        if (a) a.stats.assistencias += 1;
      }
    } else if (evt.type === 'yellow' && evt.playerId) {
      const p = playerMap.get(evt.playerId);
      if (p) p.stats.cartoesAmarelos += 1;
    } else if (evt.type === 'red' && evt.playerId) {
      const p = playerMap.get(evt.playerId);
      if (p) p.stats.cartoesVermelhos += 1;
    }
  }

  updateSide(home, state.homeTactic, state.homeRatings, state.homeStamina, state.homeGoals, state.awayGoals);
  updateSide(away, state.awayTactic, state.awayRatings, state.awayStamina, state.awayGoals, state.homeGoals);
  recordPostMatchTacticalMemory(save,fixture,state);
  if(state.rules)fixture.rules={...state.rules};
  fixture.settled=true;
}

export function getNextUserFixture(save: GameSave): Fixture | null {
  // Se houver jogo da Copa pendente nesta rodada, prioriza Copa!
  const cupGame = save.cupFixtures.find(
    (f) =>
      f.round === save.currentRound &&
      !f.played &&
      (f.homeClubId === save.userClubId || f.awayClubId === save.userClubId)
  );
  if (cupGame) return cupGame;

  // Se houver jogo Continental pendente nesta rodada (quarta-feira), joga antes da liga no fim de semana!
  const contGame = (save.continentalFixtures ?? []).find(
    (f) =>
      f.round === save.currentRound &&
      !f.played &&
      (f.homeClubId === save.userClubId || f.awayClubId === save.userClubId)
  );
  if (contGame) return contGame;

  return (
    save.fixtures.find(
      (f) =>
        f.round === save.currentRound &&
        !f.played &&
        (f.homeClubId === save.userClubId || f.awayClubId === save.userClubId)
    ) ?? null
  );
}

/** Uma coletiva por partida, inclusive Copa e liga na mesma rodada. */
export function expireOldPress(save:GameSave){
  const fixture=getNextUserFixture(save);
  expireSessions(save,fixture);
  let kept=false;
  for(const p of save.pressConferences){
    if(p.session)continue;
    if(p.chosenTone){p.answered=true;delete p.expired;continue;}
    if(p.answered)continue;
    if(!kept && fixture && !p.expired && p.round===save.currentRound &&
       (p.seasonYear??save.seasonYear)===save.seasonYear && (!p.fixtureId || p.fixtureId===fixture.id)){
      kept=true;
      p.seasonYear=save.seasonYear;
      p.fixtureId=fixture.id;
    } else {p.expired=true;p.answered=true;}
  }
}
function queueNextPress(save:GameSave,played?:Fixture){
  expireOldPress(save)
  schedulePress(save,getNextUserFixture(save),played)
}

// Processa a Copa na data real, inclusive quando só restam clubes da IA.
// Se o técnico disputa a fase, a chave inteira fecha junto com sua partida.
function simulateCupGame(save:GameSave,f:Fixture){
  const active=save.clubs.some(c=>c.id===f.homeClubId||c.id===f.awayClubId);
  if (!active) {
    // As outras divisões usam os dados resumidos, sem criar 22 jogadores por partida.
    const home=cupClub(save,f.homeClubId)!,away=cupClub(save,f.awayClubId)!;
    const rng=createSeededRng(hashSeed(f.id+home.id+away.id));
    const goals=(mean:number)=>{let n=0;for(let i=0;i<7;i++)if(rng()<mean/7)n++;return n;};
    const edge=Math.max(-.85,Math.min(.85,(home.reputation-away.reputation)*.042));
    f.homeGoals=goals(1.45+edge);
    f.awayGoals=goals(1.12-edge);
    const [h,a]=aggregate(f);
    if(f.cupLeg!==1&&h===a){
      const score=3+Math.floor(rng()*3);
      const win=rng()<.5+edge*.1;
      f.penaltyHome=win?score+1:score;
      f.penaltyAway=win?score:score+1;
    }
    f.played=true;
    return;
  }
  const home=resolveContinentalClub(save,f.homeClubId)!;
  const away=resolveContinentalClub(save,f.awayClubId)!;
  const sim=simulateFullMatchFast(f,home,away,{leagueClubCount:save.clubs.length});
  Object.assign(f,{played:true,homeGoals:sim.homeGoals,awayGoals:sim.awayGoals,
    penaltyHome:sim.penaltyHome,penaltyAway:sim.penaltyAway,events:sim.events,
    homeStats:sim.homeStats,awayStats:sim.awayStats,attendance:sim.attendance,
    stadiumCapacity:sim.stadiumCapacity,ticketRevenueM:sim.ticketRevenueM});
  home.budgetMillions=Number((home.budgetMillions+sim.ticketRevenueM).toFixed(2));
  applyMatchResultToClubs(sim,save,f);
  compactCpuFixture(f);
}

function playCupWithoutUser(save: GameSave, through: string) {
  const due=save.cupFixtures.filter(f=>!f.played&&f.dateIso<=through&&f.round<=save.currentRound);
  if(!due.length||due.some(f=>f.homeClubId===save.userClubId||f.awayClubId===save.userClubId))return;
  for(const f of due)simulateCupGame(save,f);
  advanceCupBracketIfReady(save);
}

export function restoreNationalCup(save:GameSave) {
  if(save.cupEntries||save.cupFixtures.some(f=>f.played))return;
  startNationalCup(save);
  playCupWithoutUser(save,save.currentDateIso);
}

import {holdVisit} from './press/training'
function prepareDay(save:GameSave,day:string){
  holdVisit(save,day);
  const schedule=[...save.fixtures,...save.cupFixtures,...(save.continentalFixtures??[])]
    .filter(f=>!f.played&&f.dateIso>=day).sort((a,b)=>a.dateIso.localeCompare(b.dateIso));
  for(const club of save.clubs){
    if(club.id!==save.userClubId){
      const game=schedule.find(f=>f.homeClubId===club.id||f.awayClubId===club.id);
      const rival=game&&save.clubs.find(c=>c.id===(game.homeClubId===club.id?game.awayClubId:game.homeClubId));
      club.matchPrepDrill=rival&&game ? pickAIMatchPrepDrill(club,rival,evaluatePatternPredictability(club,rival,day).level):'nenhum';
    }
    const mem=club.tacticalMemory;
    if(mem?.openTrainingLeakDate&&mem.openTrainingLeakDate<day){
      delete mem.openTrainingLeakDate;delete mem.openTrainingLeakLevel;delete mem.exposure;
    }
    advancePreparation(club,day);
    // Only someone present at a tactical session can relay its contents.
    // An open press room alone, a transfer rumour or a closed session cannot.
    if(club.id===save.userClubId&&save.newsroom?.mode==='aberto'&&club.lastDrill?.day===day
       &&club.lastDrill.kind!=='nenhum'&&club.lastDrill.kind!=='finalizacao'){
      const next=schedule.find(f=>f.homeClubId===club.id||f.awayClubId===club.id);
      const source=club.players.find(p=>p.injuryDays===0 && p.medical?.plan!=='poupar' &&
        p.minutesDeal?.club===club.id&&p.minutesDeal.outcome==='quebrada'&&p.intimacy<45&&p.morale<50&&p.hidden.lealdade<10);
      if(next&&source&&day<next.dateIso&&club.tacticalMemory?.exposure?.until!==next.dateIso)
        observeSession(club,day,next.dateIso,'relato');
    }
  }
}

function advanceClock(save: GameSave, target: string, fixture: Fixture, allowStop: boolean) {
  // Fixar lançamentos antigos sem data antes do primeiro passo.
  save.financeHistory = trimLedger(save);
  while (save.currentDateIso < target) {
    const day = addDaysIso(save.currentDateIso, 1);
    advanceFinanceCalendar(save, day);
    prepareDay(save,day);
    playCupWithoutUser(save, day);
    playContinentalWithoutUser(save, day);
    advanceScouts(save);
    const request = deliverPlayerRequest(save, fixture);
    clearIssue(save);
    updateBids(save);
    if(request||save.incomingBids?.length)collectMail(save,fixture);
    const bidDeadline = save.incomingBids?.some(b => b.expires === day);
    const club = save.clubs.find(c => c.id === save.userClubId);
    if (club?.autoRenew) {
      const ids = club.players.filter(p => !p.loan && contractMonths(p, save) === 0).map(p => p.id);
      if (ids.length) save = renewBatch(save, ids, 12).save;
    }
    if (allowStop) {
      planTrip(save,fixture);
      hotelNight(save,fixture);
      if(club)planStaff(save,club,fixture);
      if(day===fixture.dateIso && club && (fixture.awayClubId===club.id||fixture.continentalStage==='Final')){
        const rival=resolveContinentalClub(save,fixture.homeClubId===club.id?fixture.awayClubId:fixture.homeClubId);
        if(rival)departureScenes(save,fixture,club,rival,availableLineup(club,fixture.competition));
      }
      if(save.trip && !save.trip.hotel)break;
      checkCrisis(save);
      if (bidDeadline || save.needsEmergencyMeeting || (request && save.pauseForRequests !== false)) break;
    }
  }
  collectMail(save,fixture);
  return save;
}

export function advanceBreak(save:GameSave){
  if(getNextUserFixture(save)||save.needsBoardMeeting||save.needsEmergencyMeeting||save.firedFromClubName||save.currentDateIso>=save.seasonYear+'-12-31')return save;
  const s=structuredClone(save);
  for(let i=0;i<7&&s.currentDateIso<s.seasonYear+'-12-31';i++){
    if(s.incomingBids?.some(b=>b.expires===s.currentDateIso)&&i)break;
    const day=addDaysIso(s.currentDateIso,1);
    advanceFinanceCalendar(s,day);
    prepareDay(s,day);
    playCupWithoutUser(s,day);playContinentalWithoutUser(s,day);
    advanceScouts(s);clearIssue(s);
    const pending=s.incomingBids?.length;
    updateBids(s);
    if(s.incomingBids?.length&&!pending)break;
  }
  updateSources(s);
  expireSessions(s,null);
  collectMail(s,null);
  return s;
}
export function advanceCareerToDate(save: GameSave, dateIso: string): GameSave {
  const fixture = getNextUserFixture(save);
  if ((save.trip && !save.trip.hotel) || !fixture || save.needsBoardMeeting || save.needsEmergencyMeeting || save.firedFromClubName) return save;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso) || !Number.isFinite(Date.parse(dateIso)) ||
      addDaysIso(dateIso, 0) !== dateIso) return save;
  const target = dateIso < fixture.dateIso ? dateIso : fixture.dateIso;
  if (target <= save.currentDateIso) return save;
  const next = advanceClock(structuredClone(save), target, fixture, true);
  updateSources(next);
  expireSessions(next,fixture);
  next.financeHistory = trimLedger(next);
  next.updatedAt = new Date().toISOString();
  return next;
}

export function commitRoundAndAdvance(save: GameSave, userLiveMatch: LiveMatchState): GameSave {
  const original=[...save.fixtures,...save.cupFixtures,...(save.continentalFixtures??[])].find(f=>f.id===userLiveMatch.fixtureId);
  if (!original || original.played || !userLiveMatch.finished || getNextUserFixture(save)?.id !== original.id) return save;
  const nextSave = advanceClock(structuredClone(save), original.dateIso, original, false);
  const round = nextSave.currentRound;
  const isCupMatch = userLiveMatch.competition === 'cup';
  const isContMatch = userLiveMatch.competition === 'continental';
  const isKnockoutMidweek = isCupMatch || isContMatch;

  let userFixtureCompleted: Fixture | null = null;
  const userClub = nextSave.clubs.find((c) => c.id === nextSave.userClubId);

  // A disciplina e novas lesões são atualizadas no pós-jogo. Registrar antes
  // quem podia cumprir uma promessa, inclusive em partidas de Copa ou Continental.
  const eligible = new Set(userClub?.players.filter(p =>
    canBeSelected(p) && !suspended(p, original.competition)).map(p => p.id));

  if (isContMatch) {
    const contList = nextSave.continentalFixtures ?? [];
    const dueCont = contList.filter(f => !f.played && f.round === round && f.dateIso <= original.dateIso);
    for (const f of dueCont) {
      if (f.id === userLiveMatch.fixtureId) {
        f.played = true;
        f.homeGoals = userLiveMatch.homeGoals;
        f.awayGoals = userLiveMatch.awayGoals;
        f.penaltyHome = userLiveMatch.penaltyHome;
        f.penaltyAway = userLiveMatch.penaltyAway;
        f.attendance = userLiveMatch.attendance;
        f.stadiumCapacity = userLiveMatch.stadiumCapacity;
        f.ticketRevenueM = userLiveMatch.ticketRevenueM;
        f.events = userLiveMatch.events;
        f.homeStats = userLiveMatch.homeStats;
        f.awayStats = userLiveMatch.awayStats;
        applyMatchResultToClubs(userLiveMatch, nextSave, f);
        // Group stage win prize for user club
        if (userClub && f.continentalStage === 'Grupos') {
          const isH = f.homeClubId === userClub.id;
          const myG = isH ? f.homeGoals : f.awayGoals;
          const opG = isH ? f.awayGoals : f.homeGoals;
          if (myG > opG) {
            const winBonus = f.continentalTier === 'libertadores' ? 0.9 : 0.45;
            recordMoney(nextSave, userClub, `Vitória Continental (${f.continentalTier === 'libertadores' ? 'Libertadores' : 'Sul-Continental'})`, winBonus, 'premio', `cont-win-${f.id}`);
          }
        }
        userFixtureCompleted = f;
      } else {
        const home = resolveContinentalClub(nextSave, f.homeClubId);
        const away = resolveContinentalClub(nextSave, f.awayClubId);
        if (home && away) {
          const sim = simulateFullMatchFast(f, home, away, { leagueClubCount: nextSave.clubs.length });
          f.played = true;
          f.homeGoals = sim.homeGoals;
          f.awayGoals = sim.awayGoals;
          f.penaltyHome = sim.penaltyHome;
          f.penaltyAway = sim.penaltyAway;
          f.events = sim.events;
          f.homeStats = sim.homeStats;
          f.awayStats = sim.awayStats;
          f.attendance = sim.attendance;
          f.stadiumCapacity = sim.stadiumCapacity;
          f.ticketRevenueM = sim.ticketRevenueM;
          applyMatchResultToClubs(sim,nextSave,f);
          compactCpuFixture(f);
        }
      }
    }
    advanceContinentalBracketsIfReady(nextSave);
  } else if (isCupMatch) {
    const cupRoundFixtures = nextSave.cupFixtures.filter((f) => f.round === round && !f.played);
    for (const f of cupRoundFixtures) {
      if (f.id === userLiveMatch.fixtureId) {
        f.played = true;
        f.homeGoals = userLiveMatch.homeGoals;
        f.awayGoals = userLiveMatch.awayGoals;
        f.penaltyHome = userLiveMatch.penaltyHome;
        f.penaltyAway = userLiveMatch.penaltyAway;
        f.attendance = userLiveMatch.attendance;
        f.stadiumCapacity=userLiveMatch.stadiumCapacity;
        f.ticketRevenueM = userLiveMatch.ticketRevenueM;
        f.events = userLiveMatch.events;
        f.homeStats = userLiveMatch.homeStats;
        f.awayStats = userLiveMatch.awayStats;
        applyMatchResultToClubs(userLiveMatch,nextSave,f);
        userFixtureCompleted = f;
      } else simulateCupGame(nextSave,f);
    }
    advanceCupBracketIfReady(nextSave);
  } else {
    // Compatibilidade com saves antigos que já estavam no dia da liga.
    playCupWithoutUser(nextSave, original.dateIso);
    playContinentalWithoutUser(nextSave, original.dateIso);
    const roundFixtures = nextSave.fixtures.filter((f) => f.round === round);
    for (const f of roundFixtures) {
      if (f.id === userLiveMatch.fixtureId) {
        f.played = true;
        f.homeGoals = userLiveMatch.homeGoals;
        f.awayGoals = userLiveMatch.awayGoals;
        f.attendance = userLiveMatch.attendance;
        f.stadiumCapacity=userLiveMatch.stadiumCapacity;
        f.ticketRevenueM = userLiveMatch.ticketRevenueM;
        f.events = userLiveMatch.events;
        f.homeStats = userLiveMatch.homeStats;
        f.awayStats = userLiveMatch.awayStats;
        applyMatchResultToClubs(userLiveMatch,nextSave,f);
        userFixtureCompleted = f;
      } else if (!f.played) {
        const home = nextSave.clubs.find((c) => c.id === f.homeClubId);
        const away = nextSave.clubs.find((c) => c.id === f.awayClubId);
        if (home && away) {
          const sim = simulateFullMatchFast(f, home, away,{leagueClubCount:nextSave.clubs.length});
          f.played = true;
          f.homeGoals = sim.homeGoals;
          f.awayGoals = sim.awayGoals;
          f.events = sim.events;
          f.homeStats = sim.homeStats;
          f.awayStats = sim.awayStats;
          f.attendance=sim.attendance;f.stadiumCapacity=sim.stadiumCapacity;f.ticketRevenueM=sim.ticketRevenueM;
          home.budgetMillions=Number((home.budgetMillions+sim.ticketRevenueM).toFixed(2));
          applyMatchResultToClubs(sim,nextSave,f);
          compactCpuFixture(f);
        }
      }
    }
  }

  if (userClub && userFixtureCompleted) {
    evaluateWorkAtGates(nextSave,userFixtureCompleted);
    const isUserHome = userFixtureCompleted.homeClubId === userClub.id;
    const oppId = isUserHome ? userFixtureCompleted.awayClubId : userFixtureCompleted.homeClubId;
    const opponent = nextSave.clubs.find(c => c.id === oppId) ?? resolveContinentalClub(nextSave, oppId) ?? undefined;
    if(!isUserHome){const host=nextSave.clubs.find(c=>c.id===userFixtureCompleted!.homeClubId);if(host)host.budgetMillions=Number((host.budgetMillions+userLiveMatch.ticketRevenueM).toFixed(2));}
    const myGoals = isUserHome ? userFixtureCompleted.homeGoals : userFixtureCompleted.awayGoals;
    const oppGoals = isUserHome ? userFixtureCompleted.awayGoals : userFixtureCompleted.homeGoals;
    const isPenDecided = (isCupMatch && userFixtureCompleted.penaltyHome!==undefined) || (isContMatch && Boolean(userFixtureCompleted.continentalStage && userFixtureCompleted.continentalStage !== 'Grupos'));
    const won =
      myGoals > oppGoals ||
      (myGoals === oppGoals &&
        isPenDecided &&
        (isUserHome
          ? (userFixtureCompleted.penaltyHome ?? 0) > (userFixtureCompleted.penaltyAway ?? 0)
          : (userFixtureCompleted.penaltyAway ?? 0) > (userFixtureCompleted.penaltyHome ?? 0)));
    const draw = myGoals === oppGoals && !isPenDecided;
    const pointsGained = won ? 3 : draw ? 1 : 0;
    settleBonus(nextSave,userFixtureCompleted,userFixtureCompleted.cupLeg===2?
      cupWinner(userFixtureCompleted)===userClub.id:won);

    // Etapa 4: Grava memória tática observada, relatório pós-jogo e histórico de carreira/rivalidades
    nextSave.lastMatchReport = buildPostMatchTacticalReport(userLiveMatch, userClub.id);
    for(const event of userLiveMatch.matchMoments??[])rememberMoment(nextSave,event);
    recordUserMatchMemory(nextSave, userFixtureCompleted, userClub, opponent,userLiveMatch);
    const rounds=2*(nextSave.clubs.length-1);
    const secured=(s:GameSave)=>leagueSecured(calculateStandings(s.clubs,s.fixtures),userClub.id,rounds);
    const wonHere=isUserHome&&userFixtureCompleted.competition==='league'&&round>rounds/2&&secured(nextSave)&&!secured(save);
    afterLegacyGame(nextSave,userClub,userFixtureCompleted,userLiveMatch,wonHere);

    // 1. Bilheteria por setor (em casa) + Manutenção das Instalações + Avanço das Obras
    if (isUserHome) {
      const sectorRep = userLiveMatch.sectorReport ?? simulateSectorAttendance({
        home: userClub,
        away: opponent,
        fixture: userFixtureCompleted,
        leagueClubCount: nextSave.clubs.length,
        fanConfidence: nextSave.fanConfidence,
      });
      homeStories(nextSave,userClub,userFixtureCompleted,sectorRep,clubMaintenance(userClub),
        !!userLiveMatch.weather?.report.minutes||!!userLiveMatch.matchConditions?.wet,userLiveMatch.homePitchQuality??0);
      recordSectorMatchHistory(userClub, sectorRep);
      userFixtureCompleted.sectorSummary = sectorRep.rows.map(r => ({
        sector: r.sector, occupancyPct: r.occupancyPct, unmetDemand: r.unmetDemand, revenueM: r.revenueM,
      }));
      userClub.budgetMillions = Number((userClub.budgetMillions + (userFixtureCompleted.ticketRevenueM??sectorRep.totalRevenueM)).toFixed(2));
      nextSave.financeHistory.unshift({
        id: `fin-tkt-${userFixtureCompleted.id}`,
        round,
        dateIso: userFixtureCompleted.dateIso,
        label: `Bilheteria (${sectorRep.totalAttendance.toLocaleString('pt-BR')} presentes • ${sectorRep.occupancyPct}% · Pop ${sectorRep.popularOccupancyPct}%)`,
        amountM: userFixtureCompleted.ticketRevenueM??sectorRep.totalRevenueM,
        category: 'bilheteria',
      });

      recordConfidence(nextSave,`ticket-${userFixtureCompleted.id}`,sectorRep.mosaicIncomplete ? 'Mosaico incompleto: setor popular esvaziado por ingresso caro' : 'Política de ingressos e reação da arquibancada',0,sectorRep.fanMoodDelta);
      if (sectorRep.verdict === 'Abusivo (Boicote!)') {
        nextSave.socialPosts.unshift({
          id: `post-boicote-${Date.now()}`,
          accountId: 'acc-torcida',
          dateLabel: `Rodada ${round}`,
          headline: sectorRep.mosaicIncomplete
            ? `MOSAICO INCOMPLETO! Setor popular (${sectorRep.popularOccupancyPct}%) vazio por preços altos!`
            : `PROTESTO! Estádio vazio (${sectorRep.occupancyPct}%) após ingresso abusivo!`,
          body: `A torcida do ${userClub.name} reclamou dos valores nos setores populares do ${userClub.stadium}! Compare a renda e ocupação por setor em Finanças → Bilheteria.`,
          hashtags: ['#IngressoAbusivo', `#${userClub.shortName}`, '#RespeiteATorcida'],
          likes: 3420,
          reposts: 910,
          replies: 485,
          isBreaking: true,
        });
      }
    }

    if (!isKnockoutMidweek) {
      advanceClubEconomy(nextSave);
      for(const c of nextSave.clubs)if(c.id!==userClub.id)c.budgetMillions=Number((c.budgetMillions-clubMaintenance(c)).toFixed(2));
      const maintCost = clubMaintenance(userClub);
      userClub.budgetMillions = Number((userClub.budgetMillions - maintCost).toFixed(2));
      nextSave.financeHistory.unshift({
        id: `fin-maint-${round}`,
        round,
        label: 'Manutenção semanal da infraestrutura',
        amountM: -maintCost,
        category: 'manutencao',
      });

      if(userClub.budgetMillions<0)recordConfidence(nextSave,`deficit-${nextSave.seasonYear}-${round}`,'Caixa deficitário após folha e manutenção',-3,0);
      const beforeSeats=stadiumCapacity(userClub),beforeLevel=userClub.facilities.stadium.level;
      const completedCampus=advanceCampusProjects(userClub);
      for(const name of completedCampus) nextSave.socialPosts.unshift({id:`campus-complete-${nextSave.seasonYear}-${round}-${name}`,accountId:'acc-globobola',dateLabel:`Rodada ${round}`,headline:`OBRA CONCLUÍDA: ${name}`,body:`${userClub.name} concluiu a obra. Falta a primeira utilização.`,hashtags:['#Infraestrutura'],likes:420,reposts:28,replies:12});
      // Avançar obras em andamento
      for (const def of FACILITY_LIST) {
        const st = userClub.facilities[def.key];
        if (st.upgradingRoundsLeft > 0) {
          st.upgradingRoundsLeft -= 1;
          if (st.upgradingRoundsLeft === 0 && st.level < 5) {
            st.level += 1;
            nextSave.socialPosts.unshift({
              id: `post-obra-${def.key}-${round}`,
              accountId: 'acc-globobola',
              dateLabel: `Rodada ${round}`,
              headline: `OBRA CONCLUÍDA! ${userClub.name} inaugura ${def.name} Nível ${st.level}!`,
              body: `O investimento estrutural no clube já começa a refletir em campo: ${def.levelSummary(st.level)}.`,
              hashtags: [`#${userClub.shortName}`, '#Infraestrutura'],
              likes: 1650,
              reposts: 280,
              replies: 95,
            });
          }
        }
      }
      const opened=Object.entries(SECTOR_STAND_PROJECT).filter(([,key])=>completedCampus.includes(PROJECTS[key].name));
      rememberExpansion(userClub,stadiumCapacity(userClub)-beforeSeats,
        opened.length===1&&beforeLevel===userClub.facilities.stadium.level?opened[0][0]:undefined);
    }

    // 2. Avaliar promessas feitas aos jogadores (Intimidade!)
    const userTacticPlayed = isUserHome ? userLiveMatch.homeTactic : userLiveMatch.awayTactic;
    const starterIdsPlayed = new Set((isUserHome?userLiveMatch.initialHomeIds:userLiveMatch.initialAwayIds)??userTacticPlayed.slots.flatMap(s=>s.playerId?[s.playerId]:[]));
    evaluatePlayerPromisesPostMatch(nextSave, userClub, starterIdsPlayed, eligible, original.id);
    // Conversas privadas ficam no diário do técnico.
    recordMatchPage(nextSave,userFixtureCompleted,userLiveMatch,userClub,opponent,save);
    matchNews(nextSave,userFixtureCompleted,userLiveMatch,starterIdsPlayed,eligible);

    // 3. Atualizar Confiança da Diretoria (%) & Torcida (%)
    if(opponent)matchConfidence(nextSave,userClub,opponent,userLiveMatch,won,draw,Boolean(userFixtureCompleted.isDerby));
    // 3.2. Cobrança/glória da fala da coletiva de imprensa (Efeito Bumerangue / Profeta / Escudo)
    evaluatePressPostMatch(nextSave, userClub, won ? 'win' : draw ? 'draw' : 'loss', isUserHome, round);

    // 3.5. Avaliar Período de Provação da Diretoria (5 primeiras rodadas após atrito na reunião)
    if (nextSave.boardProbation?.active && !isKnockoutMidweek) {
      nextSave.boardProbation.matchesPlayed += 1;
      nextSave.boardProbation.pointsEarned += pointsGained;

      if (nextSave.boardProbation.pointsEarned >= nextSave.boardProbation.targetPoints) {
        const pts = nextSave.boardProbation.pointsEarned;
        const jg = nextSave.boardProbation.matchesPlayed;
        nextSave.boardProbation = null;
        nextSave.boardConfidence = Math.min(100, nextSave.boardConfidence + 12);
        nextSave.fanConfidence = Math.min(100, nextSave.fanConfidence + 6);
        nextSave.socialPosts.unshift({
          id: `post-prob-ok-${round}`,
          accountId: 'acc-globobola',
          dateLabel: `Rodada ${round}`,
          headline: `PROVAÇÃO SUPERADA! ${nextSave.managerName} responde em campo e diretoria libera obras no ${userClub.shortName}!`,
          body: `Com ${pts} pontos em ${jg} jogos, o técnico reconquistou a confiança do presidente ${userClub.presidentName} (+12% Diretoria) e destravou os investimentos em estrutura!`,
          hashtags: [`#${userClub.shortName}`, '#RespostaEmCampo'],
          likes: 3150,
          reposts: 620,
          replies: 245,
          isBreaking: true,
        });
      } else if (nextSave.boardProbation.matchesPlayed >= nextSave.boardProbation.matchesTotal) {
        const pts = nextSave.boardProbation.pointsEarned;
        const total = nextSave.boardProbation.matchesTotal;
        nextSave.boardProbation = null;
        if (pts <= 3) {
          nextSave.boardConfidence = Math.max(0, nextSave.boardConfidence - 10);
          nextSave.socialPosts.unshift({
            id: `post-prob-fail-${round}`,
            accountId: 'acc-lancetotal',
            dateLabel: `Rodada ${round}`,
            headline: `SINAL VERMELHO! ${nextSave.managerName} fracassa no Período de Provação no ${userClub.shortName}!`,
            body: `Apenas ${pts} pontos nos ${total} primeiros jogos! A diretoria liberou o bloqueio burocrático, mas a confiança despencou (-10%) e o cargo balança!`,
            hashtags: [`#${userClub.shortName}`, '#PressãoTotal'],
            likes: 2890,
            reposts: 740,
            replies: 410,
            isBreaking: true,
          });
        } else {
          nextSave.socialPosts.unshift({
            id: `post-prob-end-${round}`,
            accountId: 'acc-globobola',
            dateLabel: `Rodada ${round}`,
            headline: `Fim do Período de Provação: obras liberadas no ${userClub.shortName}`,
            body: `Com ${pts} pontos em ${total} rodadas, ${nextSave.managerName} encerrou o período sob lupa e já pode investir em infraestrutura, mas segue observado pelo conselho.`,
            hashtags: [`#${userClub.shortName}`, '#Bastidores'],
            likes: 1180,
            reposts: 165,
            replies: 88,
          });
        }
      }
    }

    // 4. Avaliar Desafio de Emergência (Torcida Organizada)
    if (nextSave.emergencyChallenge?.active) {
      nextSave.emergencyChallenge.matchesPlayed += 1;
      nextSave.emergencyChallenge.pointsEarned += pointsGained;

      if (nextSave.emergencyChallenge.pointsEarned >= nextSave.emergencyChallenge.targetPoints) {
        nextSave.emergencyChallenge = null;
        nextSave.boardConfidence = Math.min(100, nextSave.boardConfidence + 22);
        nextSave.fanConfidence = Math.min(100, nextSave.fanConfidence + 26);
        nextSave.socialPosts.unshift({
          id: `post-emerg-ok-${round}`,
          accountId: 'acc-torcida',
          dateLabel: `Rodada ${round}`,
          headline: `DE VOLTA AOS TRILHOS! ${nextSave.managerName} cumpre meta da Torcida Organizada!`,
          body: `A resposta veio dentro de campo! A arquibancada voltou a abraçar o trabalho no ${userClub.name}! 🙌🔥`,
          hashtags: [`#${userClub.shortName}`, '#ViradaDeChave'],
          likes: 4200,
          reposts: 890,
          replies: 340,
          isBreaking: true,
        });
      } else if (nextSave.emergencyChallenge.matchesPlayed >= nextSave.emergencyChallenge.matchesTotal) {
        // Falhou na meta de emergência -> Demissão inevitável!
        nextSave.emergencyChallenge = null;
        nextSave.firedFromClubName = userClub.name;
        nextSave.pendingClubOffers = generateClubOffers(nextSave, 'rebuild');
      }
    } else if (!isKnockoutMidweek) {
      checkCrisis(nextSave);
    }

    // 5. Proposta de clube maior se estiver voando!
    if (
      !nextSave.firedFromClubName &&
      !isKnockoutMidweek &&
      round >= 6 &&
      round % 5 === 0 &&
      nextSave.boardConfidence >= 86 &&
      nextSave.pendingClubOffers.length === 0
    ) {
      nextSave.pendingClubOffers = generateClubOffers(nextSave, 'promotion');
    }

    // 6. Mentoria estruturada (Etapa 4: grupos, papel de mentor veterano, transmissão de função e mentoria IA)
    const mentorLogs = processMentoringRound(nextSave, userClub);
    generationStory(nextSave,userClub);
    for (const log of mentorLogs) {
      nextSave.socialPosts.unshift({
        id: `post-mentor-${round}-${nextSave.socialPosts.length}`,
        accountId: 'acc-lancetotal',
        dateLabel: `Rodada ${round}`,
        headline: 'Evolução na Mentoria',
        body: log,
        hashtags: [`#${userClub.shortName}`, '#Mentoria'],
        likes: 640,
        reposts: 72,
        replies: 28,
      });
    }

    // 7. Posts no Twitter da Bola
    const compDateLabel = isCupMatch
      ? `Copa (${userFixtureCompleted.cupStage})`
      : isContMatch
        ? `${userFixtureCompleted.continentalTier === 'sul_americana' ? 'Sul-Cont.' : 'Libertadores'} (${userFixtureCompleted.continentalStage})`
        : `Rodada ${round}`;
    const newPosts = generatePostMatchSocialPosts(
      userFixtureCompleted,
      opponent && !nextSave.clubs.some(c => c.id === opponent.id) ? [...nextSave.clubs, opponent] : nextSave.clubs,
      nextSave.userClubId,
      `${compDateLabel} • ${formatBrDate(userFixtureCompleted.dateIso)}`
    );
    nextSave.socialPosts = [...newPosts, ...nextSave.socialPosts].slice(0, 65);
  }

  // Avançar rodada apenas quando não houver jogo de liga/copa/continental pendente nesta rodada
  if(original.competition==='league' && nextSave.world?.pyramidEnabled && nextSave.world.userDivision!=='A'){
    const secured=(s:GameSave)=>{
      const table=calculateStandings(s.clubs,s.fixtures);
      const mine=table.find(row=>row.clubId===s.userClubId);
      if(!mine)return false;
      if(table.every(r=>r.played===(s.clubs.length-1)*2))return table.indexOf(mine)<4;
      return table.filter(r=>r!==mine&&r.points+3*((s.clubs.length-1)*2-r.played)>=mine.points).length<4;
    };
    if(original.awayClubId===save.userClubId && secured(nextSave)&&!secured(save))
      travelScene(nextSave,'airport',original.id,original.homeClubId,{returnDate:addDaysIso(original.dateIso,1)});
  }
  if(userClub&&userFixtureCompleted){
    const other=userFixtureCompleted.homeClubId===userClub.id?userFixtureCompleted.awayClubId:userFixtureCompleted.homeClubId;
    afterClubGame(nextSave,save,userClub,resolveContinentalClub(nextSave,other)??undefined,userFixtureCompleted,userLiveMatch,eligible);
  }
  farewell(nextSave,original);
  delete nextSave.trip;
  if(userClub)delete userClub.sleepLoss;
  const hasLeagueGameThisRound = nextSave.fixtures.some(
    (f) => f.round === round && !f.played && (f.homeClubId === nextSave.userClubId || f.awayClubId === nextSave.userClubId)
  );
  const maxRound = (nextSave.clubs.length - 1) * 2;

  if (!hasLeagueGameThisRound) {
    // Etapa 5: sincroniza divisões em background (Série A/B/C) e governança financeira IA
    const currentStandings = calculateStandings(nextSave.clubs, nextSave.fixtures);
    simulateBackgroundDivisionsUpToRound(nextSave, round, currentStandings);
    runAIFinancialGovernance(nextSave);
    if (nextSave.currentRound < maxRound) {
      nextSave.currentRound += 1;
      settleSales(nextSave);
    }
  }
  const upcoming = getNextUserFixture(nextSave);
  if (userClub && upcoming && userFixtureCompleted) {
    userClub.recoveryUntil = calendarDays(original.dateIso, upcoming.dateIso) <= 4 ? upcoming.dateIso : undefined;
    schedulePlayerRequest(nextSave, userClub, userFixtureCompleted, upcoming);
  }

  if(original.competition==='league')planRivals(nextSave);
  worldEdition(nextSave,original);
  advanceScouts(nextSave);
  updateSources(nextSave);
  queueNextPress(nextSave,userFixtureCompleted??undefined);
  if (save.currentRound !== nextSave.currentRound) reinforceRivals(nextSave);
  const managerClub=nextSave.clubs.find(c=>c.id===nextSave.userClubId);
  let result=nextSave;
  if(managerClub?.autoRenew){const ids=managerClub.players.filter(p=>!p.loan&&contractMonths(p,result)===0).map(p=>p.id);if(ids.length)result=renewBatch(result,ids,12).save;}
  result.financeHistory = trimLedger(result);
  collectMail(result,upcoming);
  compactSaveForStorage(result);
  result.updatedAt = new Date().toISOString();
  return result;
}

export function startNextSeason(save: GameSave): GameSave {
  const nextSave = structuredClone(save);
  expireSessions(nextSave,null,undefined,true);
  for(const c of nextSave.clubs)for(const p of c.players)if(!p.contract)p.contract=contractOf(p,nextSave.seasonYear);

  // Etapa 4/5: Concluir jogos continentais/copa pendentes do ano antes de fechar a temporada
  for (let pass = 0; pass < 4; pass++) {
    playContinentalWithoutUser(nextSave, `${nextSave.seasonYear}-12-31`);
    advanceContinentalBracketsIfReady(nextSave);
  }

  const finalStandings = calculateStandings(nextSave.clubs, nextSave.fixtures);
  const prevUserClub = nextSave.clubs.find(c => c.id === nextSave.userClubId);
  const userRank = finalStandings.findIndex(r => r.clubId === nextSave.userClubId) + 1;
  const userPoints = finalStandings[userRank - 1]?.points ?? 0;
  const champClub = nextSave.clubs.find(c => c.id === finalStandings[0]?.clubId);
  const cupChamp = nextSave.cupChampionClubId ? cupClub(nextSave,nextSave.cupChampionClubId) : undefined;
  const contLibChampId = nextSave.continentalState?.libertadores.championClubId;
  const contLibChampName = contLibChampId
    ? (nextSave.continentalState?.libertadores.participants.find(p => p.clubId === contLibChampId)?.name ?? undefined)
    : undefined;

  // 1. Gravar histórico de carreira de atletas, museu, tags de reputação e arquivo da temporada
  snapshotPlayerSeasonHistories(nextSave);
  if (prevUserClub) {
    const userInLib = nextSave.continentalState?.brazilianLibertadoresIds.includes(prevUserClub.id);
    const userInSul = nextSave.continentalState?.brazilianSulIds.includes(prevUserClub.id);
    const contRes = contLibChampId === prevUserClub.id
      ? 'Campeão da Libertadores'
      : nextSave.continentalState?.sulAmericana.championClubId === prevUserClub.id
        ? 'Campeão da Sul-Continental'
        : userInLib ? 'Disputou Libertadores' : userInSul ? 'Disputou Sul-Continental' : 'Sem vaga continental';
    evaluateSeasonEndCareerMemory(
      nextSave,
      prevUserClub,
      Math.max(1, userRank),
      userPoints,
      champClub?.name ?? 'Campeão',
      cupChamp?.name,
      contLibChampName,
      contRes
    );
  }

  // 2. Premiação justa por mérito para TODOS os clubes (substitui o bônus mágico exclusivo do usuário)
  distributeSeasonEndPrizes(nextSave, finalStandings);

  const ranked=nextSave.clubs.flatMap(c=>c.players.filter(p=>p.stats.jogos>=5).map(p=>({p,c,n:p.stats.notaAcumulada/p.stats.jogos}))).sort((a,b)=>b.n-a.n);
  if(ranked[0])nextSave.socialPosts.unshift({id:`award-${save.seasonYear}`,accountId:'acc-globobola',dateLabel:String(save.seasonYear),headline:`Craque da temporada: ${ranked[0].p.name}`,body:`Nota média ${ranked[0].n.toFixed(1)} · ${ranked[0].c.name}`,hashtags:[],likes:0,reposts:0,replies:0});
  if(prevUserClub)closeYear(nextSave,prevUserClub,userRank,ranked[0]);
  nextSave.seasonYear += 1;
  const startIso = `${nextSave.seasonYear}-04-12`;
  const preparationStart = addDaysIso(startIso, -6);
  delete nextSave.pendingPlayerRequest;
  advanceFinanceCalendar(nextSave, `${nextSave.seasonYear}-01-01`);
  clearIssue(nextSave);
  nextSave.currentRound = 1;
  delete nextSave.incomingBids;
  settleSales(nextSave);
  nextSave.clubs.forEach(c => advancePreparation(c, preparationStart));
  rolloverContracts(nextSave);
  advanceFinanceCalendar(nextSave, preparationStart);
  advanceScouts(nextSave);

  for (const club of nextSave.clubs) {
    delete club.flight;
    if(club.delegation){delete club.delegation.rotation;delete club.delegation.report;}
    for (const p of club.players) {
      p.seasonGrowth=0;
      p.age += 1;
      if(p.age>=30){const gym=club.facilities.gym.level,decline=p.age>=35?1:p.age>=32?.6:.3;if(Math.random()<decline*(1-gym*.15)){const key=p.macroPosition==='GOL'?'impulsao':'velocidade';p.attributes[key]=Math.max(3,p.attributes[key]-1);p.overall=Math.max(40,p.overall-1);}}
      p.attributes={...p.attributes,...extraAttributes(p.attributes)};
      p.marketValue=Math.max(.1,Math.round(p.marketValue*(p.age>32?.85:p.age<24?1.06:1)*10)/10);
      p.stamina = Math.max(p.stamina, p.injuryDays ? 67 : 95);
      delete p.lastMinutes;
      p.stats = { jogos: 0, gols: 0, assistencias: 0, cartoesAmarelos: 0, cartoesVermelhos: 0, notaAcumulada: 0 };
      delete p.discipline;
    }
    club.matchPrepDrill = 'nenhum';
    delete club.extraSpecialistSession;
  }

  // 3. Ciclo demográfico da base: aposentadorias, veteranos -> staff, turmas e fornadas balanceadas
  const userClubBeforeDiv = nextSave.clubs.find((c) => c.id === nextSave.userClubId);
  runSeasonYouthAndRetirementCycle(nextSave, userClubBeforeDiv);

  // 4. Mercado internacional: evolução de clubes estrangeiros, compras e mais-valias (cláusulas de revenda!)
  rolloverForeignClubs(nextSave);

  // 5. Pirâmide de divisões: concluir todas as rodadas em background, capturar G4 da Série A e aplicar acesso & rebaixamento 4x4!
  const maxDivRounds = Math.max(
    38,
    (nextSave.clubs.length - 1) * 2,
    ...(['A', 'B', 'C'] as DivisionId[]).map((d) => Math.max(0, ((nextSave.world?.divisions[d]?.clubs.length ?? 20) - 1) * 2))
  );
  simulateBackgroundDivisionsUpToRound(nextSave, maxDivRounds, finalStandings);
  const prevSerieAStandings = nextSave.world?.userDivision === 'A'
    ? finalStandings
    : structuredClone(nextSave.world?.divisions.A.standings ?? []);
  applyDivisionPromotionRelegation(nextSave, finalStandings);

  const userClub = nextSave.clubs.find((c) => c.id === nextSave.userClubId);
  const activeDiv = nextSave.world?.userDivision ?? userClub?.division ?? 'A';
  for (const c of nextSave.clubs) {
    c.division = activeDiv;
    calibrateClubWagesOnRollover(c, activeDiv);
  }

  if (userClub) {
    nextSave.youthIntakeDoneSeason = nextSave.seasonYear;
    nextSave.seasonObjective = getDefaultSeasonObjective(userClub);
    nextSave.boardProbation = null;
    nextSave.activePressEffect = null;
    nextSave.needsBoardMeeting = true; // Nova reunião de objetivos com a diretoria!
  }

  for(const c of nextSave.clubs){
    const younger=c.youthSub18??[], older=c.youthSub20??[];
    for(const p of [...younger,...older]){
      p.age++;
      p.seasonGrowth=0;
      p.contract={status:'promessa',until:nextSave.seasonYear+Math.max(1,21-p.age)};
    }
    const up=younger.filter(p=>p.age>=19);
    const graduating=older.filter(p=>p.age>=21).sort((a,b)=>b.overall-a.overall);
    const promoted:string[]=[], released:string[]=[];
    for(const p of graduating){
      const peers=c.players.filter(q=>q.macroPosition===p.macroPosition);
      const threshold=peers.reduce((sum,q)=>sum+q.overall,0)/Math.max(1,peers.length)-7;
      if(c.players.length<32 && (p.overall>=threshold || (p.macroPosition==='GOL' && peers.length<3))){
        c.players.push(p);promoted.push(p.name);
      }else{
        delete p.contract;
        (nextSave.freeAgents??=[]).push(p);released.push(p.name);
      }
    }
    c.youthSub20=[...older.filter(p=>p.age<21),...up];
    c.youthSub18=[...younger.filter(p=>p.age<19),...generateYouthIntakePlayers(c,nextSave.seasonYear)];
    if(!c.youthSub20.some(p=>p.macroPosition==='GOL')){
      const keeper=generateYouthIntakePlayers(c,nextSave.seasonYear)[0];
      keeper.id+='-sub20';keeper.age=18;c.youthSub20.push(keeper);
    }
    ensureAcademyShirtNumbers(c);
    if(c===userClub)nextSave.socialPosts.unshift({
      id:'academy-'+nextSave.seasonYear,accountId:'acc-globobola',dateLabel:String(nextSave.seasonYear),
      headline:'Nova fornada em Plantel → Sub-18',
      body:`${up.length} subiram ao Sub-20. Principal: ${promoted.join(', ')||'ninguém'}. Fim de ciclo: ${released.join(', ')||'ninguém'}.`,
      hashtags:[],likes:0,reposts:0,replies:0
    });
  }
  nextSave.clubs.forEach(ensureClubShirtNumbers);
  nextSave.fixtures = generateLeagueFixtures(nextSave.clubs, startIso);
  const nextCont = generateContinentalSeason(nextSave, startIso, prevSerieAStandings);
  nextSave.continentalState = nextCont?.state;
  nextSave.continentalFixtures = nextCont?.fixtures ?? [];
  startNationalCup(nextSave);
  reinforceRivals(nextSave);
  runAIFinancialGovernance(nextSave);
  queueNextPress(nextSave);
  collectMail(nextSave,getNextUserFixture(nextSave));
  compactSaveForStorage(nextSave);
  nextSave.updatedAt = new Date().toISOString();
  return nextSave;
}
