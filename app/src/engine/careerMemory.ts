import {applyCoachStyle} from './coachTactics';
import {tradition} from './tradition';
import {resolveOnPitchCaptain} from './mentoring';
import type {LiveMatchState} from './matchEngine';
import type { Club, ClubOffer, Fixture, GameSave, Player } from './types';
import { calculateStandings } from './seasonEngine';
import { availableCash } from './transferMarket';
import { hashSeed } from './cutscene/scenes';
import { createAvatarConfigFromDNA, normalizeAvatarConfig } from './characterDNA';

export type ReputationTag =
  | 'Reconstrução Financeira'
  | 'Formador de Base'
  | 'Salvador contra Queda'
  | 'Vencedor'
  | 'Tático Adaptável'
  | 'Acesso Histórico';

export interface ManagerStint {
  clubId: string;
  clubName: string;
  division: 'A' | 'B' | 'C';
  startYear: number;
  endYear?: number;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  trophies: string[];
  bestRank: number;
  youthPromoted: number;
  startingCashM: number;
  endingCashM: number;
  exitReason: 'active' | 'resigned' | 'dismissed' | 'poached';
  dismissalGoal?: string;
}

export interface TrophyLineupMember {
  playerId: string;
  name: string;
  shirtNumber?: number;
  macroPosition: Player['macroPosition'];
  wasAcademy?: boolean;
}

export interface TrophyRecord {
  id: string;
  year: number;
  competition: string;
  clubId: string;
  clubName: string;
  managerName: string;
  won: boolean;
  opponentName?: string;
  score?: string;
  decisiveGoal?: string;
  captainName?: string;
  captainWasAcademy?: boolean;
  lineup: TrophyLineupMember[];
  photo?:import('./careerScenes').CareerScene;
  photoYear?:number;
  returnees?:string[];
}

export interface RivalryRecord {
  clubAId: string;
  clubBId: string;
  clubAName: string;
  clubBName: string;
  historical: boolean;
  heat: number; // 0..100
  meetings: number;
  winsA: number;
  draws: number;
  winsB: number;
  cupEliminations: number;
  directTransfers: number;
  lastEvent?: string;
}

export interface CareerDecisionRecord {
  id: string;
  dateIso: string;
  year: number;
  kind: 'venda_estrela' | 'obra_estadio' | 'promocao_base' | 'contratacao_impacto' | 'clausula_revenda';
  title: string;
  clubId: string;
  playerId?: string;
  playerName?: string;
  shirtNumber?: number;
  amountM: number;
  buyerOrTargetName?: string;
  successorId?: string;
  successorName?: string;
  sellOnPct?: number;
  sellOnEarnedM?: number;
  summary: string;
}

export interface PinnedStory {
  id: string;
  kind: 'emprestado' | 'rival' | 'promessa' | 'obra' | 'ex_jogador';
  targetId: string;
  title: string;
  createdDateIso: string;
  notes: string[];
}

export type CareerProjectKind = 'formar_geracao' | 'bairro_elite' | 'renovar_campeao' | 'marco_pessoal';

export interface CareerProject {
  kind: CareerProjectKind;
  title: string;
  description: string;
  startedYear: number;
  cohortYear?: number;
  targetNote: string;
  completed?: boolean;
  completedYear?: number;
}

export interface FormerAssistantRecord {
  name: string;
  stars: 1 | 2 | 3 | 4 | 5;
  originClubId: string;
  currentClubId: string;
  leftYear: number;
  formation?:Club['tactic']['formation'];
  directness?:Club['tactic']['inPossession']['passingDirectness'];
}

export interface SeasonArchiveSummary {
  year: number;
  clubId: string;
  clubName: string;
  division: 'A' | 'B' | 'C';
  rank: number;
  points: number;
  cupStageReached: string;
  continentalResult?: string;
  cashEndM: number;
  youthDebuts: number;
  topScorer: string;
  championName: string;
  cupChampionName?: string;
  continentalChampionName?: string;
}

export interface CareerMemory {
  stints: ManagerStint[];
  reputationTags: ReputationTag[];
  museum: TrophyRecord[];
  rivalries: RivalryRecord[];
  decisions: CareerDecisionRecord[];
  pinnedStories: PinnedStory[];
  project?: CareerProject;
  formerAssistants: FormerAssistantRecord[];
  seasonArchives: SeasonArchiveSummary[];
}

export const CAREER_PROJECT_PRESETS: Array<{ kind: CareerProjectKind; title: string; description: string; targetNote: string }> = [
  {
    kind: 'formar_geracao',
    title: 'Formar uma geração',
    description: 'Promover jovens da mesma turma Sub-18/Sub-20, dar minutos juntos no profissional e acompanhar títulos e vendas.',
    targetNote: 'Meta pessoal: 3 jovens da mesma turma com 450+ min cada no profissional.',
  },
  {
    kind: 'bairro_elite',
    title: 'Levar o bairro à elite',
    description: 'Subir divisões na pirâmide nacional, ampliar arquibancadas com retorno real e manter ingressos acessíveis.',
    targetNote: 'Meta pessoal: permanecer na Série A e ocupar 90% do popular nos últimos 3 jogos em casa.',
  },
  {
    kind: 'renovar_campeao',
    title: 'Renovar um campeão',
    description: 'Usar ídolos veteranos como mentores para passar a faixa à nova geração sem derrubar o rendimento.',
    targetNote: 'Meta pessoal: reduzir idade média abaixo de 25,5 mantendo Top 4.',
  },
  {
    kind: 'marco_pessoal',
    title: 'Taça com capitão da base',
    description: 'Conquistar um título oficial com um capitão revelado nas categorias de base do clube.',
    targetNote: 'Meta pessoal: erguer taça de Liga, Copa ou Continental com capitão formado em casa.',
  },
];

export function initCareerMemory(save: GameSave): CareerMemory {
  if (save.careerMemory) return save.careerMemory;
  const userClub = save.clubs.find(c => c.id === save.userClubId) ?? save.clubs[0];
  const div = userClub?.division ?? save.world?.userDivision ?? 'A';
  const rivalries: RivalryRecord[] = [];
  const seen = new Set<string>();
  for (const club of save.clubs) {
    for (const rid of club.rivalClubIds ?? []) {
      const pairKey = [club.id, rid].sort().join('::');
      if (seen.has(pairKey)) continue;
      seen.add(pairKey);
      const other = save.clubs.find(c => c.id === rid);
      if (!other) continue;
      rivalries.push({
        clubAId: club.id,
        clubBId: other.id,
        clubAName: club.name,
        clubBName: other.name,
        historical: true,
        heat: 65,
        meetings: 0,
        winsA: 0,
        draws: 0,
        winsB: 0,
        cupEliminations: 0,
        directTransfers: 0,
        lastEvent: 'Clássico histórico da cidade/estado.',
      });
    }
  }

  const mem: CareerMemory = {
    stints: userClub
      ? [
          {
            clubId: userClub.id,
            clubName: userClub.name,
            division: div,
            startYear: save.seasonYear,
            games: 0,
            wins: 0,
            draws: 0,
            losses: 0,
            goalsFor: 0,
            goalsAgainst: 0,
            trophies: [],
            bestRank: save.clubs.length,
            youthPromoted: 0,
            startingCashM: userClub.budgetMillions,
            endingCashM: userClub.budgetMillions,
            exitReason: 'active',
          },
        ]
      : [],
    reputationTags: [],
    museum: [],
    rivalries,
    decisions: [],
    pinnedStories: [],
    formerAssistants: [],
    seasonArchives: [],
  };
  save.careerMemory = mem;
  return mem;
}

export function activeStint(save: GameSave): ManagerStint | undefined {
  const mem = initCareerMemory(save);
  return mem.stints.find(s => s.exitReason === 'active' && s.clubId === save.userClubId) ?? mem.stints[0];
}

export function findOrCreateRivalry(save: GameSave, clubA: Club, clubB: Club): RivalryRecord {
  const mem = initCareerMemory(save);
  const existing = mem.rivalries.find(
    r => (r.clubAId === clubA.id && r.clubBId === clubB.id) || (r.clubAId === clubB.id && r.clubBId === clubA.id)
  );
  if (existing) return existing;
  const created: RivalryRecord = {
    clubAId: clubA.id,
    clubBId: clubB.id,
    clubAName: clubA.name,
    clubBName: clubB.name,
    historical: Boolean(clubA.rivalClubIds?.includes(clubB.id)),
    heat: clubA.rivalClubIds?.includes(clubB.id) ? 65 : 20,
    meetings: 0,
    winsA: 0,
    draws: 0,
    winsB: 0,
    cupEliminations: 0,
    directTransfers: 0,
  };
  mem.rivalries.push(created);
  return created;
}

/** Updates manager stint stats, rivalries, and museum entries after a user match. */
export function recordUserMatchMemory(save: GameSave, fixture: Fixture, userClub: Club, opponent: Club | undefined, live?:LiveMatchState): void {
  const mem = initCareerMemory(save);
  const stint = activeStint(save);
  const isHome = fixture.homeClubId === userClub.id;
  const gf = isHome ? fixture.homeGoals : fixture.awayGoals;
  const ga = isHome ? fixture.awayGoals : fixture.homeGoals;
  const wonPen = gf === ga && (isHome ? (fixture.penaltyHome ?? 0) > (fixture.penaltyAway ?? 0) : (fixture.penaltyAway ?? 0) > (fixture.penaltyHome ?? 0));
  const won = gf > ga || wonPen;
  const lost = gf < ga || (gf === ga && fixture.penaltyHome !== undefined && !wonPen);

  if (stint) {
    stint.games += 1;
    stint.goalsFor += gf;
    stint.goalsAgainst += ga;
    stint.endingCashM = userClub.budgetMillions;
    if (won) stint.wins += 1;
    else if (lost) stint.losses += 1;
    else stint.draws += 1;

    if (fixture.competition === 'league') {
      const rank = calculateStandings(save.clubs, save.fixtures).findIndex(r => r.clubId === userClub.id) + 1;
      if (rank > 0 && rank < stint.bestRank) stint.bestRank = rank;
    }

    // Track underdog tactical wins
    if (opponent && won && opponent.reputation >= userClub.reputation + 5 && stint.wins >= 8) {
      if (!mem.reputationTags.includes('Tático Adaptável')) {
        mem.reputationTags.push('Tático Adaptável');
      }
    }
  }

  // Update rivalry heat & head-to-head
  if (opponent && (fixture.isDerby || fixture.competition === 'cup' || fixture.competition === 'continental' || Math.abs(gf - ga) >= 3)) {
    const riv = findOrCreateRivalry(save, userClub, opponent);
    riv.meetings += 1;
    const userIsA = riv.clubAId === userClub.id;
    if (won) {
      if (userIsA) riv.winsA += 1;
      else riv.winsB += 1;
    } else if (lost) {
      if (userIsA) riv.winsB += 1;
      else riv.winsA += 1;
    } else {
      riv.draws += 1;
    }
    const isKnockout = (fixture.competition === 'cup' && fixture.cupLeg!==1) || (fixture.competition === 'continental' && fixture.continentalStage !== 'Grupos');
    if (isKnockout) {
      riv.cupEliminations += 1;
      riv.heat = Math.min(100, riv.heat + 16);
      riv.lastEvent = `Eliminação no mata-mata (${fixture.cupStage ?? fixture.continentalStage ?? 'Copa'} ${save.seasonYear}: ${fixture.homeGoals}-${fixture.awayGoals}).`;
    } else if (Math.abs(gf - ga) >= 3) {
      riv.heat = Math.min(100, riv.heat + 10);
      riv.lastEvent = `Goleada de ${fixture.homeGoals}-${fixture.awayGoals} na temporada ${save.seasonYear}.`;
    } else if (fixture.isDerby) {
      riv.heat = Math.min(100, riv.heat + 5);
      riv.lastEvent = `Clássico na Rodada ${fixture.round} (${fixture.homeGoals}-${fixture.awayGoals}).`;
    }
  }

  // Record Cup / Continental Final in Museum (both won AND lost finals — "A foto que faltava")
  const isCupFinal = fixture.competition === 'cup' && fixture.cupStage === 'Final';
  const isContFinal = fixture.competition === 'continental' && fixture.continentalStage === 'Final';
  if (isCupFinal || isContFinal) {
    const compName = isCupFinal
      ? 'Copa Nacional'
      : fixture.continentalTier === 'sul_americana'
        ? 'Copa Sul-Continental'
        : 'Copa Libertadores Continental';
    const tactic=live?(isHome?live.homeTactic:live.awayTactic):userClub.tactic;
    const sent=live?(isHome?live.homeSentOff:live.awaySentOff):[];
    const captain=resolveOnPitchCaptain(tactic,userClub.players,sent);
    const finalTactic={...tactic,slots:tactic.slots.filter(slot=>!slot.playerId||!sent.includes(slot.playerId)),
      setPieces:{...tactic.setPieces,captainId:captain?.id??null}};
    recordTrophyOrFinal(save, {
      club: {...userClub,tactic:finalTactic},
      competition: compName,
      won,
      opponentName: opponent?.name,
      score: `${fixture.homeGoals}-${fixture.awayGoals}${fixture.penaltyHome !== undefined ? ` (${fixture.penaltyHome}-${fixture.penaltyAway} pên.)` : ''}`,
      fixture,kicks:live?.shootoutKicks,
    });
  }
}

export function recordTrophyOrFinal(
  save: GameSave,
  params: {
    club: Club;
    competition: string;
    won: boolean;
    opponentName?: string;
    score?: string;
    fixture?: Fixture;
    kicks?:LiveMatchState['shootoutKicks'];
  }
): void {
  const mem = initCareerMemory(save);
  const { club, competition, won, opponentName, score, fixture } = params;
  const id = `museum-${save.seasonYear}-${competition}-${club.id}-${won ? 'W' : 'L'}`;
  if (mem.museum.some(m => m.id === id)) return;

  const lineup: TrophyLineupMember[] = club.tactic.slots
    .map(sl => club.players.find(p => p.id === sl.playerId))
    .filter((p): p is Player => Boolean(p))
    .map(p => ({
      playerId: p.id,
      name: p.name,
      shirtNumber: p.shirtNumber,
      macroPosition: p.macroPosition,
      wasAcademy: Boolean((p.academyClubId??p.promotedAtClub) === club.id),
    }));

  const captain = club.players.find(p => p.id === club.tactic.setPieces.captainId) ?? lineup[0];
  const captainPlayer = club.players.find(p => p.id === club.tactic.setPieces.captainId);

  let decisiveGoal: string | undefined;
  if (fixture) {
    if(fixture.penaltyHome!=null && fixture.penaltyAway!=null){
      const kick=params.kicks?.at(-1);
      const name=save.clubs.flatMap(t=>t.players).find(p=>p.id===kick?.playerId)?.name;
      decisiveGoal='Pênaltis '+fixture.penaltyHome+' × '+fixture.penaltyAway+(kick?' · '+(name??'Último cobrador')+(kick.scored?' converteu':' não converteu'):'');
    }else if(fixture.homeGoals!==fixture.awayGoals){
      const winner=fixture.homeGoals>fixture.awayGoals?fixture.homeClubId:fixture.awayClubId;
      const goals=fixture.events.filter(e=>e.type==='goal'&&e.varOutcome!=='anulado'&&e.teamId===winner);
      const deciding=goals[Math.min(fixture.homeGoals,fixture.awayGoals)];
      if(deciding)decisiveGoal=deciding.minute+'′ — '+deciding.text;
    }
  }

  mem.museum.unshift({
    id,
    year: save.seasonYear,
    competition,
    clubId: club.id,
    clubName: club.name,
    managerName: save.managerName,
    won,
    opponentName,
    score,
    decisiveGoal,
    captainName: captain?.name,
    captainWasAcademy: Boolean((captainPlayer?.academyClubId??captainPlayer?.promotedAtClub) === club.id),
    lineup,
  });

  if (won) {
    const stint = activeStint(save);
    if (stint) stint.trophies.push(`${competition} ${save.seasonYear}`);
    if (!mem.reputationTags.includes('Vencedor')) mem.reputationTags.push('Vencedor');

    if (mem.project?.kind === 'marco_pessoal' && !mem.project.completed && ((captainPlayer?.academyClubId??captainPlayer?.promotedAtClub) === club.id)) {
      mem.project.completed = true;
      mem.project.completedYear = save.seasonYear;
    }
  }
}

/** Logs a major transfer/building/academy decision so the manager can review outcomes later ("Rever uma escolha"). */
export function logCareerDecision(save: GameSave, entry: Omit<CareerDecisionRecord, 'id' | 'dateIso' | 'year'>): void {
  const mem = initCareerMemory(save);
  const record: CareerDecisionRecord = {
    ...entry,
    id: `dec-${save.seasonYear}-${save.currentRound}-${mem.decisions.length + 1}`,
    dateIso: save.currentDateIso,
    year: save.seasonYear,
  };
  mem.decisions = [record, ...mem.decisions].slice(0, 30);
}

/** Records a direct transfer between two clubs into rivalry memory. */
export function recordRivalryTransfer(save: GameSave, seller: Club, buyer: Club, playerName: string): void {
  if (seller.id === buyer.id) return;
  const riv = findOrCreateRivalry(save, seller, buyer);
  riv.directTransfers += 1;
  riv.heat = Math.min(100, riv.heat + 12);
  riv.lastEvent = `Transferência direta de ${playerName} (${seller.shortName} → ${buyer.shortName}) em ${save.seasonYear}.`;
}

/** Snapshots player career season stats before rolling over to the next year. */
export function snapshotPlayerSeasonHistories(save: GameSave): void {
  for (const club of save.clubs) {
    const keep = club.id === save.userClubId ? 12 : 5;
    for (const p of club.players) {
      if (p.stats.jogos <= 0) continue;
      p.careerHistory = [
        ...(p.careerHistory ?? []),
        {
          year: save.seasonYear,
          clubId: club.id,
          clubName: club.shortName,
          jogos: p.stats.jogos,
          gols: p.stats.gols,
          assistencias: p.stats.assistencias,
          avgRating: Number((p.stats.notaAcumulada / p.stats.jogos).toFixed(2)),
          ...(club.id===save.userClubId?{shirtNumber:p.shirtNumber,partners:(save.life?.bonds[club.id]??[])
            .filter(x=>x.value>=3&&(x.a===p.id||x.b===p.id)).flatMap(x=>club.players.find(q=>q.id===(x.a===p.id?x.b:x.a))?.name??[]).slice(0,3)}:{}),
          managerName: club.manager.name,
        },
      ].slice(-keep);
    }
  }
}

/** Evaluates earned reputation tags & season retrospective at season end. */
export function evaluateSeasonEndCareerMemory(
  save: GameSave,
  userClub: Club,
  userRank: number,
  userPoints: number,
  championName: string,
  cupChampionName?: string,
  continentalChampionName?: string,
  continentalResult?: string
): void {
  const mem = initCareerMemory(save);
  const stint = activeStint(save);

  // League title trophy!
  const divLabel = userClub.division === 'C' ? 'Série C' : userClub.division === 'B' ? 'Série B' : save.leagueName;
  if (userRank === 1) {
    recordTrophyOrFinal(save, {
      club: userClub,
      competition: divLabel,
      won: true,
      score: `${userPoints} pts`,
    });
  }

  // Reputation tags earned from actual season data
  const youthMinutes = userClub.players
    .filter(p => (p.academyClubId??p.promotedAtClub) === userClub.id && p.age <= 22)
    .reduce((n, p) => n + (p.stats.minutes ?? 0), 0);
  const youthDebuts = userClub.players.filter(
    p => (p.academyClubId??p.promotedAtClub) === userClub.id && p.age <= 21 && p.stats.jogos > 0
  ).length;

  if (youthMinutes >= 900 || youthDebuts >= 3) {
    if (!mem.reputationTags.includes('Formador de Base')) mem.reputationTags.push('Formador de Base');
  }
  if (stint && userClub.budgetMillions >= stint.startingCashM + 10 && userClub.budgetMillions > 15) {
    if (!mem.reputationTags.includes('Reconstrução Financeira')) mem.reputationTags.push('Reconstrução Financeira');
  }
  if (save.seasonObjective.goalType === 'permanencia' && userRank <= save.clubs.length - 4) {
    if (!mem.reputationTags.includes('Salvador contra Queda')) mem.reputationTags.push('Salvador contra Queda');
  }

  // Evaluate Career Project completion
  if (mem.project && !mem.project.completed) {
    if (mem.project.kind === 'formar_geracao') {
      const qualified=userClub.players.filter(p=>(p.academyClubId??p.promotedAtClub)===userClub.id&&p.academyCohortYear!=null&&(p.stats.minutes??0)>=450);
      if (qualified.some(p=>qualified.filter(x=>x.academyCohortYear===p.academyCohortYear).length>=3)) {
        mem.project.completed = true;
        mem.project.completedYear = save.seasonYear;
      }
    } else if (mem.project.kind === 'renovar_campeao') {
      const avgAge = userClub.players.reduce((s, p) => s + p.age, 0) / Math.max(1, userClub.players.length);
      if (avgAge <= 25.5 && userRank <= 4) {
        mem.project.completed = true;
        mem.project.completedYear = save.seasonYear;
      }
    } else if (mem.project.kind === 'bairro_elite') {
      const recent=(userClub.sectorHistory??[]).filter(h=>h.dateIso.startsWith(String(save.seasonYear))).slice(0,3);
      if ((userClub.division ?? 'A') === 'A' && userRank <= 16 && recent.length===3 && recent.every(h=>h.popularOccupancyPct>=90)) {
        mem.project.completed = true;
        mem.project.completedYear = save.seasonYear;
      }
    }
  }

  // Decay recent rivalry tension gently while keeping historical derbies alive
  for (const r of mem.rivalries) {
    const floor = r.historical ? 55 : 10;
    r.heat = Math.max(floor, r.heat - 6);
  }
  mem.rivalries = mem.rivalries.sort((a, b) => b.heat - a.heat).slice(0, 30);

  // Archive season summary
  const topScorer = [...userClub.players].sort((a, b) => b.stats.gols - a.stats.gols)[0];
  const cupPlayed = save.cupFixtures.filter(f => f.homeClubId === userClub.id || f.awayClubId === userClub.id);
  const cupStageReached = save.cupChampionClubId === userClub.id
    ? 'Campeão'
    : cupPlayed.at(-1)?.cupStage ?? 'Não disputou';

  mem.seasonArchives.unshift({
    year: save.seasonYear,
    clubId: userClub.id,
    clubName: userClub.name,
    division: userClub.division ?? 'A',
    rank: userRank,
    points: userPoints,
    cupStageReached,
    continentalResult,
    cashEndM: userClub.budgetMillions,
    youthDebuts,
    topScorer: topScorer ? `${topScorer.name} (${topScorer.stats.gols}g)` : '—',
    championName,
    cupChampionName,
    continentalChampionName,
  });
  mem.seasonArchives = mem.seasonArchives.slice(0, 20);
}

/** Reputation-aware club offers matching the manager's proven track record (PDF p.17). */
export function buildReputationClubOffers(save: GameSave, mode: 'rebuild' | 'promotion'): ClubOffer[] {
  const mem = initCareerMemory(save);
  const tags = new Set(mem.reputationTags);
  const current = save.clubs.find(c => c.id === save.userClubId);
  const standings = calculateStandings(save.clubs, save.fixtures);
  const rankMap = new Map(standings.map((r, i) => [r.clubId, i + 1]));

  const candidates = save.clubs.filter(c => c.id !== save.userClubId);
  const scored = candidates.map(c => {
    const rank = rankMap.get(c.id) ?? 10;
    let score = 0;
    let reason = '';

    if (mode === 'promotion') {
      if (c.reputation >= (current?.reputation ?? 75) + 1) score += 25;
      if (tags.has('Vencedor') && c.reputation >= 84) {
        score += 20;
        reason = 'Diretoria busca um técnico vencedor comprovado para brigar por títulos.';
      } else if (tags.has('Formador de Base') && c.facilities.youthAcademy.level >= 3) {
        score += 18;
        reason = 'Clube com base estruturada oferece projeto de longo prazo para revelar titulares.';
      } else if (tags.has('Reconstrução Financeira') && c.budgetMillions < 20) {
        score += 16;
        reason = 'Diretoria quer sua experiência em equilibrar folha e reconstruir o caixa.';
      } else {
        reason = `Destaque na temporada! Orçamento livre R$ ${availableCash(save, c)}M e ambição esportiva.`;
      }
    } else {
      if (rank >= save.clubs.length - 6) score += 20;
      if (tags.has('Salvador contra Queda') && rank >= save.clubs.length - 5) {
        score += 22;
        reason = 'Clube ameaçado procura alguém que já evitou rebaixamento sob pressão.';
      } else if (tags.has('Reconstrução Financeira') && c.budgetMillions < 25) {
        score += 18;
        reason = 'Projeto de reestruturação financeira compatível com seu histórico.';
      } else if (tags.has('Formador de Base')) {
        score += 15;
        reason = 'Clube busca renovar elenco aproveitando a base após temporada irregular.';
      } else {
        reason = 'Clube busca novo comando imediato para retomar estabilidade na liga.';
      }
    }
    const style=tradition(c);
    if([...tags].some(tag=>tag===style.tag))score+=14;
    reason+=' '+style.title+' · '+style.goal;
    return { club: c, score: score + (hashSeed(save.id + c.id + save.currentRound) % 10), reason };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ club, reason }) => ({
      clubId: club.id,
      clubName: club.name,
      reputation: club.reputation,
      budgetMillions: club.budgetMillions,
      reason,
    }));
}

/** Handles club transition cleanly: closes old stint, hires replacement AI coach at old club, optionally brings assistant. */
export function transitionManagerToClub(
  save: GameSave,
  newClubId: string,
  options?: { bringAssistant?: boolean; exitReason?: ManagerStint['exitReason'] }
): { save: GameSave; assistantFeeM: number } {
  const next = structuredClone(save);
  const mem = initCareerMemory(next);
  const oldClub = next.clubs.find(c => c.id === next.userClubId);
  const newClub = next.clubs.find(c => c.id === newClubId);
  if (!newClub) return { save, assistantFeeM: 0 };

  const exitReason = options?.exitReason ?? (next.voluntaryExit?'resigned':next.firedFromClubName?'dismissed':'poached');
  delete next.voluntaryExit;
  const currentStint = activeStint(next);
  if (currentStint) {
    currentStint.endYear = next.seasonYear;
    currentStint.exitReason = exitReason;
    if (exitReason === 'dismissed') currentStint.dismissalGoal = next.seasonObjective.label;
    if (oldClub) currentStint.endingCashM = oldClub.budgetMillions;
  }

  // Old club hires a real successor manager (never leaves mgr-user behind!)
  let assistantFeeM = 0;
  if (oldClub && oldClub.id !== newClub.id) {
    const oldAssistant = structuredClone(oldClub.assistant);
    // Sometimes former assistant takes over the old club or a rival ("Dois bancos")!
    if (!options?.bringAssistant && oldAssistant.stars >= 3) {
      oldClub.manager = {
        id: `mgr-asst-${oldClub.id}-${next.seasonYear}`,
        name: oldAssistant.name,
        nationality: 'Brasil',
        stars: oldAssistant.stars,
        style: oldAssistant.specialty==='Defesa'?'Retranca Organizada':oldAssistant.specialty==='Transição'?'Contra-Ataque':
          oldAssistant.specialty==='Ataque'?'Gegenpress':'Equilibrado',
        preferredFormation: oldClub.tactic.formation,
        adaptability: oldAssistant.stars * 4,
        avatar: oldAssistant.avatar,
      };
      mem.formerAssistants.push({
        name: oldAssistant.name,
        stars: oldAssistant.stars,
        originClubId: oldClub.id,
        currentClubId: oldClub.id,
        leftYear: next.seasonYear,
        formation:oldClub.tactic.formation,
        directness:oldClub.tactic.inPossession.passingDirectness,
      });
    } else {
      const candidates = [
        ['Eduardo Baptista','Posse de Bola'], ['Rodrigo Santana','Equilibrado'],
        ['Cláudio Tencati','Contra-Ataque'], ['Thiago Carpini','Gegenpress'],
        ['Fábio Carille','Retranca Organizada'], ['Jair Ventura','Contra-Ataque']
      ] as const;
      const [chosenName,style]=candidates[hashSeed(oldClub.id + next.seasonYear) % candidates.length];
      oldClub.manager = {
        id: `mgr-repl-${oldClub.id}-${next.seasonYear}`,
        name: chosenName,
        nationality: 'Brasil',
        stars: Math.max(2, Math.min(4, Math.round(oldClub.reputation / 22))) as 2 | 3 | 4,
        style,
        preferredFormation: oldClub.tactic.formation,
        adaptability: 12,
        avatar: createAvatarConfigFromDNA(normalizeAvatarConfig({
          skinColor: '#DDA882', hairStyle: 'curto', hairColor: '#2D1E16',
          beardStyle: 'por_fazer', glasses: 'sem', outfit: 'terno', accentColor: oldClub.primaryColor,
        })),
      };
    }

    // O sucessor organiza o próprio time e preserva as variações salvas.
    oldClub.tactic=structuredClone(oldClub.tactic);
    applyCoachStyle(oldClub.tactic,oldClub.manager.style,oldClub.players);
    if (options?.bringAssistant) {
      assistantFeeM = Number((oldAssistant.stars * 0.6).toFixed(2));
      if (availableCash(next, newClub) >= assistantFeeM) {
        newClub.budgetMillions = Number((newClub.budgetMillions - assistantFeeM).toFixed(2));
        newClub.assistant = oldAssistant;
        newClub.tactic.familiarity = Math.min(95, newClub.tactic.familiarity + 8);
      } else {
        assistantFeeM = 0;
      }
    }
  }

  mem.stints.unshift({
    clubId: newClub.id,
    clubName: newClub.name,
    division: newClub.division ?? next.world?.userDivision ?? 'A',
    startYear: next.seasonYear,
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    trophies: [],
    bestRank: next.clubs.length,
    youthPromoted: 0,
    startingCashM: newClub.budgetMillions,
    endingCashM: newClub.budgetMillions,
    exitReason: 'active',
  });

  return { save: next, assistantFeeM };
}

/** Resolves where a player from a museum trophy lineup is right now in the save! */
export function resolvePlayerCurrentStatus(save: GameSave, playerId: string): string {
  for (const club of save.clubs) {
    const p = club.players.find(x => x.id === playerId);
    if (p) return `${club.shortName} (${p.age}a · OVR ${p.overall})`;
  }
  for (const fc of save.world?.foreignClubs ?? []) {
    const p = fc.players.find(x => x.id === playerId);
    if (p) return `${fc.shortName} · ${fc.country} (${p.age}a)`;
  }
  if (save.freeAgents?.some(p => p.id === playerId)) return 'Agente livre';
  if (save.staffMarket?.some(s => s.originPlayerId === playerId)) return 'Virou membro de comissão técnica';
  return 'Aposentado / fora da liga';
}

/** Pin or unpin a story item ("Seguir uma história", max 6 pinned). */
export function togglePinnedStory(
  save: GameSave,
  item: Omit<PinnedStory, 'id' | 'createdDateIso' | 'notes'>
): GameSave {
  const next = structuredClone(save);
  const mem = initCareerMemory(next);
  const exists = mem.pinnedStories.find(p => p.kind === item.kind && p.targetId === item.targetId);
  if (exists) {
    mem.pinnedStories = mem.pinnedStories.filter(p => p.id !== exists.id);
  } else {
    mem.pinnedStories = [
      {
        ...item,
        id: `pin-${item.kind}-${item.targetId}`,
        createdDateIso: next.currentDateIso,
        notes: [`Acompanhamento iniciado em ${next.currentDateIso}.`],
      },
      ...mem.pinnedStories,
    ].slice(0, 6);
  }
  return next;
}

/** Computes live dynamic status lines for pinned stories without nagging alerts. */
export function evaluatePinnedStoryFacts(save: GameSave, story: PinnedStory): { status: string; actionLabel?: string; navTarget?: [string, string] } {
  const userClub = save.clubs.find(c => c.id === save.userClubId);
  if (story.kind === 'emprestado') {
    for (const c of save.clubs) {
      const p = c.players.find(x => x.id === story.targetId);
      if (p) {
        const mins = p.stats.minutes ?? 0;
        const lowMinutes = save.currentRound >= 6 && mins < save.currentRound * 22;
        return {
          status: `${c.name} (${c.tactic.formation}) · ${p.stats.jogos}j, ${mins} min, ${p.stats.gols}g.${lowMinutes ? ' Pouco utilizado no destino!' : ' Ganhando minutos regularmente.'}`,
          actionLabel: 'Ver plantel',
          navTarget: ['plantel', 'elenco'],
        };
      }
    }
    return { status: 'Empréstimo encerrado ou atleta retornou.' };
  }
  if (story.kind === 'ex_jogador') {
    const clause = save.sellOnClauses?.find(cl => cl.playerId === story.targetId);
    const loc = resolvePlayerCurrentStatus(save, story.targetId);
    return {
      status: `${loc}${clause ? ` · Cláusula ativa: ${clause.pct}% sobre lucro acima de R$ ${clause.originalFeeM}M` : ''}`,
      actionLabel: 'Ver mercado',
      navTarget: ['clube', 'mercado'],
    };
  }
  if (story.kind === 'rival') {
    const rival = save.clubs.find(c => c.id === story.targetId);
    if (!rival) return { status: 'Clube em outra divisão.' };
    const rank = calculateStandings(save.clubs, save.fixtures).findIndex(r => r.clubId === rival.id) + 1;
    return {
      status: `${rank}º lugar · ${rival.tactic.formation} · Técnico ${rival.manager.name} (${rival.manager.stars}★) · Caixa R$ ${rival.budgetMillions}M`,
      actionLabel: 'Ver tabela',
      navTarget: ['competicoes', 'tabela'],
    };
  }
  if (story.kind === 'promessa') {
    const allMine = [...(userClub?.players ?? []), ...(userClub?.youthSub20 ?? []), ...(userClub?.youthSub18 ?? [])];
    const p = allMine.find(x => x.id === story.targetId);
    if (!p) return { status: 'Atleta saiu do clube.' };
    return {
      status: `${p.age}a · OVR ${p.overall}/POT ${p.potential} · ${p.stats.jogos}j (${p.stats.minutes ?? 0} min) · ${p.personality}`,
      actionLabel: 'Ver plantel',
      navTarget: ['plantel', 'elenco'],
    };
  }
  if (story.kind === 'obra') {
    const [id,type,key]=story.targetId.split('/');
    const club=save.clubs.find(c=>c.id===id);
    const item=type==='project'?club?.campus?.[key as keyof NonNullable<Club['campus']>]:club?.facilities[key as keyof Club['facilities']];
    const remaining=item&&('remaining' in item?item.remaining:'upgradingRoundsLeft' in item?item.upgradingRoundsLeft:0);
    return {
      status: !item?'Obra fora da divisão atual.':club!.shortName+' · '+(remaining?remaining+' rodadas para concluir':'Concluída · nível '+item.level),
      actionLabel: 'Ver estrutura',
      navTarget: ['clube', 'estrutura'],
    };
  }
  return { status: story.notes[0] ?? '' };
}

/** Increments youthPromoted counter on active manager stint. */
export function recordYouthPromotion(save: GameSave, playerName?: string): void {
  const stint = activeStint(save);
  if (stint) stint.youthPromoted += 1;
  if (playerName) {
    logCareerDecision(save, {
      kind: 'promocao_base',
      title: `Promoção da base: ${playerName}`,
      clubId: save.userClubId,
      playerName,
      amountM: 0,
      summary: `${playerName} promovido ao elenco principal em ${save.seasonYear}.`,
    });
  }
}

/** Builds a rich "Rever uma escolha" breakdown (PDF p.18): money earned, reinvestments, shirt successor production & player's current club. */
export function reviewCareerDecision(save: GameSave, decision: CareerDecisionRecord): {
  totalEarnedM: number;
  whereInvested: string[];
  shirtSuccessor?: string;
  playerNow?: string;
} {
  const totalEarnedM = Math.round((decision.amountM + (decision.sellOnEarnedM ?? 0)) * 100) / 100;
  const userClub = save.clubs.find(c => c.id === decision.clubId) ?? save.clubs.find(c => c.id === save.userClubId);

  // Find infrastructure/transfer outflows from the same year/period as this decision
  const whereInvested = save.financeHistory
    .filter(f => f.amountM < -0.5 && (f.category === 'obra' || f.category === 'transferencia') && (!f.dateIso || f.dateIso >= decision.dateIso))
    .slice(0, 3)
    .map(f => `${f.label} (R$ ${Math.abs(f.amountM)}M)`);

  let shirtSuccessor: string | undefined;
  if (decision.shirtNumber && userClub) {
    const holder = userClub.players.find(p => p.shirtNumber === decision.shirtNumber && p.id !== decision.playerId);
    if (holder) {
      const avg = holder.stats.jogos ? (holder.stats.notaAcumulada / holder.stats.jogos).toFixed(1) : '—';
      shirtSuccessor = `#${decision.shirtNumber} atual: ${holder.name} (${holder.age}a · ${holder.stats.jogos}j, ${holder.stats.gols}g, ${holder.stats.assistencias}a, nota ${avg})`;
    }
  }

  const playerNow = decision.playerId ? resolvePlayerCurrentStatus(save, decision.playerId) : undefined;
  return { totalEarnedM, whereInvested, shirtSuccessor, playerNow };
}
