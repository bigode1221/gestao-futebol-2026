import {forecast} from './weather';
import {observeSession} from './tacticalIntel';
import {trainingStory} from './stadiumStories';
import type { Club, Fixture, GameSave } from './types';
import { commerce, demand, fairTicket, fanbase, gameType, SECTORS, type GameType, type Sector, recordMoney } from './phase2Finance';
import { clubMaintenance, PROJECTS, projectState, stadiumCapacity, type StadiumProjectKey } from './clubCampus';
import { STADIUM_CAPACITIES } from './facilities';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const money = (n: number) => Math.round(n * 100) / 100;

/** Maps each stadium sector to its physical expansion project in ClubCampus. */
export const SECTOR_STAND_PROJECT: Record<Sector, StadiumProjectKey> = {
  Geral: 'north',
  'Arquib.': 'south',
  Cadeiras: 'east',
  Camarotes: 'west',
};

export interface SectorAttendanceRow {
  sector: Sector;
  capacity: number;
  fairPrice: number;
  price: number;
  members: number;
  paying: number;
  total: number;
  unmetDemand: number;
  occupancyPct: number;
  revenueM: number;
  soldOut: boolean;
}

export interface SectorMatchReport {
  fixtureId: string;
  dateIso: string;
  gameType: GameType;
  rows: SectorAttendanceRow[];
  totalCapacity: number;
  totalAttendance: number;
  awayCaravan: number;
  totalRevenueM: number;
  occupancyPct: number;
  popularOccupancyPct: number;
  mosaicIncomplete: boolean;
  idleSectorOpened: boolean;
  homeAdvantageBonusPct: number;
  fanMoodDelta: number;
  verdict: 'Popular (Caldeirão)' | 'Preço Justo' | 'Caro' | 'Abusivo (Boicote!)';
}

export interface SectorExpansionROI {
  sector: Sector;
  projectKey: StadiumProjectKey;
  projectName: string;
  currentLevel: number;
  costM: number;
  addedSeats: number;
  estimatedNewPayingPerGame: number;
  extraGrossPerGameM: number;
  extraWeeklyMaintM: number;
  paybackGames: number | null;
  selloutStreak: number;
  avgUnmetDemand: number;
  recommended: boolean;
  summary: string;
}

export interface OpenTrainingSponsorOffer {
  projectKey: StadiumProjectKey;
  projectName: string;
  mode: 'aquecimento' | 'treino_completo';
  grantM: number;
  tacticalLeakPct: number;
  description: string;
}

/** Calculates exact capacity per sector tying base stadium capacity + individual stand expansions. */
export function sectorCapacities(club: Club): Record<Sector, number> {
  const baseCap = STADIUM_CAPACITIES[Math.max(0, Math.min(4, (club.facilities?.stadium?.level ?? 1) - 1))];
  const north = projectState(club, 'north').level * 2000;
  const south = projectState(club, 'south').level * 2000;
  const east = projectState(club, 'east').level * 2500;
  const west = projectState(club, 'west').level * 2500;

  const geral = Math.floor(baseCap * 0.38) + north;
  const arquib = Math.floor(baseCap * 0.34) + south;
  const cadeiras = Math.floor(baseCap * 0.21) + east;
  const camarotes = Math.max(400, baseCap - Math.floor(baseCap * 0.38) - Math.floor(baseCap * 0.34) - Math.floor(baseCap * 0.21)) + west;

  return { Geral: geral, 'Arquib.': arquib, Cadeiras: cadeiras, Camarotes: camarotes };
}

/** Computes realistic away fan caravan ("O último ônibus") based on city distance, derby, price & opponent reputation. */
export function estimateAwayCaravan(home: Club, away: Club | undefined, isDerby: boolean, cupOrContinental: boolean, popularPrice: number): number {
  if (!away) return 0;
  const sameCity = home.city === away.city;
  const sameCountry = home.country === away.country;
  const distMult = sameCity ? 1.0 : sameCountry ? 0.42 : 0.16;
  const base = Math.round(Math.min(3500, fanbase(away) * 0.0022) * distMult * (isDerby ? 1.65 : 1) * (cupOrContinental ? 1.25 : 1));
  const priceMult = clamp(45 / Math.max(20, popularPrice), 0.45, 1.25);
  return Math.max(sameCity ? 150 : 40, Math.round(base * priceMult));
}

/** Full sector-by-sector ticket simulation with unmet demand, idle-sector overflow & atmosphere impact. */
export function simulateSectorAttendance(params: {
  home: Club;
  away?: Club;
  fixture?: Fixture;
  leagueClubCount?: number;
  fanConfidence: number;
  typeOverride?: GameType;
}): SectorMatchReport {
  const { home, away, fixture, fanConfidence } = params;
  const gType: GameType = params.typeOverride ?? (fixture ? gameType(fixture, params.leagueClubCount ?? 20) : 'Jogo comum');
  const isDerby = Boolean(fixture?.isDerby || (away && home.rivalClubIds?.includes(away.id)));
  const isCupOrCont = fixture?.competition === 'cup' || fixture?.competition === 'continental';
  const state = commerce(home);
  const caps = sectorCapacities(home);

  // Somente a procura por assentos ainda livres. Sócios e reservas continuam garantidos.
  const rain=fixture?forecast(fixture,home.city).chance/100:0;
  const roof=projectState(home,'roof').level;
  const comfort = 1 + projectState(home, 'lighting').level * 0.012 + projectState(home, 'roof').level * 0.018;
  const derbyMult = isDerby ? 1.18 : 1.0;
  const compMult = fixture?.competition === 'continental' ? 1.16 : fixture?.competition === 'cup' ? 1.1 : 1.0;
  const moodMult = 0.76 + (fanConfidence / 100) * 0.34;
  const divMult = home.division === 'C' ? 0.65 : home.division === 'B' ? 0.82 : 1.0;
  const fanScale = clamp(fanbase(home) / Math.max(10000, stadiumCapacity(home) * 2.8), 0.55, 1.45);

  const totalCap = Object.values(caps).reduce((a, b) => a + b, 0);
  let membersLeft = Math.min(
    Math.floor(Math.min(state.members, fanbase(home) * 0.012 * demand(state.membersPrice / 40) * 1.55) * 0.15),
    Math.floor(totalCap * 0.38)
  );

  // Sector elasticity: Geral/Arquib are much more price sensitive than Camarotes
  const sensitivity: Record<Sector, number> = {
    Geral: 1.15,
    'Arquib.': 1.0,
    Cadeiras: 0.88,
    Camarotes: 0.72,
  };

  const rows: SectorAttendanceRow[] = SECTORS.map(sector => {
    const cap = caps[sector];
    const fair = fairTicket(home, gType, sector);
    const price = state.prices[gType][sector];
    const ratio = price / Math.max(8, fair);
    const rawDemandFactor = demand(Math.pow(ratio, sensitivity[sector])) * moodMult * derbyMult * compMult * comfort * divMult * fanScale;

    const members = Math.min(Math.floor(cap * 0.45), membersLeft);
    membersLeft -= members;

    const sheltered=sector==='Camarotes'?1:Math.min(1,roof*.27+(sector==='Cadeiras'?.46:0));
    const desiredPaying = Math.round(cap * rawDemandFactor * 0.96 * (1+rain*(sheltered*.34-.19)));
    const maxPaying = Math.max(0, cap - members);
    const paying = Math.min(maxPaying, desiredPaying);
    const unmetDemand = Math.max(0, desiredPaying - maxPaying);
    const total = members + paying;
    const occupancyPct = cap > 0 ? Math.round((total / cap) * 100) : 0;
    const hospitalityBonus = sector === 'Camarotes' || sector === 'Cadeiras' ? projectState(home, 'hospitality').level * 3 : 0;
    // Net box-office revenue after stadium matchday ops/security/taxes (76% net)
    const revenueM = money((paying * (price + hospitalityBonus) * 0.76) / 1_000_000);
    const soldOut = total >= cap * 0.98;

    return {
      sector,
      capacity: cap,
      fairPrice: fair,
      price,
      members,
      paying,
      total,
      unmetDemand,
      occupancyPct,
      revenueM,
      soldOut,
    };
  });

  // Realocar só cadeiras vagas para quem de fato ficou sem ingresso.
  const geral=rows[0], cadeiras=rows[2];
  const shifted = home.openIdleSectorForPopular ? Math.min(
    Math.floor(caps.Cadeiras*.12), cadeiras.capacity-cadeiras.total, geral.unmetDemand
  ) : 0;
  if (shifted>0) {
    cadeiras.capacity-=shifted;
    geral.capacity+=shifted;
    geral.paying+=shifted;
    geral.total+=shifted;
    geral.unmetDemand-=shifted;
    geral.revenueM=money(geral.paying*geral.price*.76/1_000_000);
    for (const row of [geral,cadeiras]) {
      row.occupancyPct=Math.round(row.total*100/row.capacity);
      row.soldOut=row.total>=row.capacity*.98;
    }
  }
  const popularCap = geral.capacity + rows[1].capacity;
  const popularTotal = rows[0].total + rows[1].total;
  const popularOccupancyPct = popularCap > 0 ? Math.round((popularTotal / popularCap) * 100) : 0;

  const awayCaravan = estimateAwayCaravan(home, away, isDerby, isCupOrCont, rows[0].price);
  const homeTotal = rows.reduce((n, r) => n + r.total, 0);
  const awaySeatsCap = Math.max(0, totalCap - homeTotal);
  const awayActual = Math.min(awayCaravan,awaySeatsCap);
  const totalAttendance = homeTotal + awayActual;
  const totalRevenueM = money(rows.reduce((n,r)=>n+r.revenueM,0)+awayActual*geral.price*.76/1_000_000);
  const occupancyPct = totalCap > 0 ? Math.round((totalAttendance / totalCap) * 100) : 0;

  // "Mosaico incompleto": high prices emptying popular sectors hurt stadium cauldron & fan mood!
  const mosaicIncomplete = popularOccupancyPct < 48 && (rows[0].price > rows[0].fairPrice * 1.15 || rows[1].price > rows[1].fairPrice * 1.15);

  const weightedRatio = rows.reduce((n, r) => n + (r.price / Math.max(8, r.fairPrice)) * r.capacity, 0) / Math.max(1, totalCap);
  const verdict: SectorMatchReport['verdict'] =
    weightedRatio > 1.45 || mosaicIncomplete
      ? 'Abusivo (Boicote!)'
      : weightedRatio > 1.15
        ? 'Caro'
        : weightedRatio < 0.85
          ? 'Popular (Caldeirão)'
          : 'Preço Justo';

  // Popular sectors (Geral + Arquib) drive 65% of the stadium atmosphere bonus!
  const atmosphereOcc = (popularOccupancyPct * 0.65 + occupancyPct * 0.35) / 100;
  const stadiumLv = home.facilities?.stadium?.level ?? 1;
  const homeAdvantageBonusPct = Math.round(
    atmosphereOcc * (4 + stadiumLv * 1.6) * (mosaicIncomplete ? 0.55 : popularOccupancyPct >= 92 ? 1.12 : 1.0)
  );

  const fanMoodDelta =
    verdict === 'Abusivo (Boicote!)'
      ? -8
      : verdict === 'Caro'
        ? -3
        : verdict === 'Popular (Caldeirão)'
          ? 3
          : 1;

  return {
    fixtureId: fixture?.id ?? 'preview',
    dateIso: fixture?.dateIso ?? '',
    gameType: gType,
    rows,
    totalCapacity: totalCap,
    totalAttendance,
    awayCaravan: fixture?.continentalStage==='Final'?Math.floor(totalAttendance/2):awayActual,
    totalRevenueM,
    occupancyPct,
    popularOccupancyPct,
    mosaicIncomplete,
    idleSectorOpened: shifted>0,
    homeAdvantageBonusPct: fixture?.continentalStage==='Final'?0:homeAdvantageBonusPct,
    fanMoodDelta,
    verdict,
  };
}

/** Records home match sector attendance into club history (bounded to last 6 home games). */
export function recordSectorMatchHistory(club: Club, report: SectorMatchReport): void {
  const compact = {
    fixtureId: report.fixtureId,
    dateIso: report.dateIso,
    occupancyPct: report.occupancyPct,
    popularOccupancyPct: report.popularOccupancyPct,
    mosaicIncomplete: report.mosaicIncomplete,
    sectors: report.rows.map(r => ({
      sector: r.sector,
      occupancyPct: r.occupancyPct,
      unmetDemand: r.unmetDemand,
      soldOut: r.soldOut,
      revenueM: r.revenueM,
      price: r.price,
    })),
  };
  club.sectorHistory = [compact, ...(club.sectorHistory ?? []).filter(h => h.fixtureId !== report.fixtureId)].slice(0, 6);
}

/** Computes realistic payback ROI for expanding each stadium sector (PDF p.7). */
export function computeSectorExpansionROIs(club: Club, fanConfidence: number, typeOverride:GameType='Jogo comum'): SectorExpansionROI[] {
  const preview = simulateSectorAttendance({ home: club, fanConfidence, typeOverride });
  const history = club.sectorHistory ?? [];

  return SECTORS.map((sector, idx) => {
    const projectKey = SECTOR_STAND_PROJECT[sector];
    const def = PROJECTS[projectKey];
    const st = projectState(club, projectKey);
    const costM = st.level < 3 ? def.cost[st.level] : 0;
    const addedSeats = projectKey === 'north' || projectKey === 'south' ? 2000 : 2500;
    const row = preview.rows[idx];

    let selloutStreak = 0;
    for (const h of history) {
      const sRow = h.sectors.find(x => x.sector === sector);
      if (sRow?.soldOut) selloutStreak++;
      else break;
    }
    const unmetSamples = history.map(h => h.sectors.find(x => x.sector === sector)?.unmetDemand ?? 0);
    const avgUnmetDemand = unmetSamples.length
      ? Math.round(unmetSamples.reduce((a, b) => a + b, 0) / unmetSamples.length)
      : row.unmetDemand;

    const estimatedNewPayingPerGame = Math.min(addedSeats, Math.round(avgUnmetDemand*.85));
    const extraGrossPerGameM = estimatedNewPayingPerGame * row.price / 1_000_000;
    const expanded = {...club,campus:{...club.campus,[projectKey]:{level:st.level+1,remaining:0}}};
    const extraWeeklyMaintM = money(clubMaintenance(expanded)-clubMaintenance(club));
    const net = extraGrossPerGameM*.76-extraWeeklyMaintM*2;
    const paybackGames = costM>0 && net>0 ? Math.ceil(costM/net) : null;
    const recommended = paybackGames!==null && !st.remaining && (selloutStreak>=2 || avgUnmetDemand>=600) && paybackGames<=85;
    const summary = st.level>=3 ? 'Setor no nível máximo.' :
      `${st.remaining?'Obra em andamento. ':''}+${addedSeats.toLocaleString('pt-BR')} lugares · R$ ${costM} mi · ${estimatedNewPayingPerGame} novos pagantes previstos por jogo. `+
      `R$ ${(extraGrossPerGameM*1000).toFixed(1)} mil brutos. `+
      (paybackGames===null?'Sem retorno previsto após custos.':`Retorno em cerca de ${paybackGames} jogos em casa.`);

    return {
      sector,
      projectKey,
      projectName: def.name,
      currentLevel: st.level,
      costM,
      addedSeats,
      estimatedNewPayingPerGame,
      extraGrossPerGameM,
      extraWeeklyMaintM,
      paybackGames,
      selloutStreak,
      avgUnmetDemand,
      recommended,
      summary,
    };
  });
}

/** Sponsor co-financing offer for stadium works in exchange for open training (PDF p.7 & p.25). */
export function buildOpenTrainingOffers(club: Club): OpenTrainingSponsorOffer[] {
  const standKeys: StadiumProjectKey[] = ['north', 'south', 'east', 'west'];
  const activeKey = standKeys.find(k => projectState(club,k).remaining>0 && club.sponsoredStands?.[k]!==projectState(club,k).level);
  if (!activeKey) return [];
  const def = PROJECTS[activeKey];
  const st = projectState(club, activeKey);
  const refCost = def.cost[Math.min(2, st.level)];

  return [
    {
      projectKey: activeKey,
      projectName: def.name,
      mode: 'aquecimento',
      grantM: money(refCost * 0.14),
      tacticalLeakPct: 0,
      description: 'Abrir apenas o aquecimento para torcedores do patrocinador. Preserva 100% da privacidade tática, com aporte menor.',
    },
    {
      projectKey: activeKey,
      projectName: def.name,
      mode: 'treino_completo',
      grantM: money(refCost * 0.30),
      tacticalLeakPct: 35,
      description: 'Abrir o treino tático inteiro. Financia 30% da etapa da obra, mas analistas do próximo rival observam sua formação (+35% leitura rival).',
    },
  ];
}

export function acceptOpenTrainingDeal(
  save: GameSave,
  mode: 'aquecimento' | 'treino_completo',
  nextFixtureDateIso?: string
): { save: GameSave; ok: boolean; message: string } {
  const club = save.clubs.find(c => c.id === save.userClubId);
  if (!club) return { save, ok: false, message: 'Clube indisponível.' };
  const last = club.lastOpenTraining;
  if (last?.year===save.seasonYear && save.currentRound-last.round<8)
    return {save,ok:false,message:'Aguarde oito rodadas entre treinos patrocinados.'};
  const cooldownKey = `open-train-${save.seasonYear}-${Math.floor(save.currentRound / 8)}`;
  if (save.financeHistory.some(f => f.id === cooldownKey)) {
    return { save, ok: false, message: 'Ação de treino aberto com patrocinador já realizada neste ciclo (disponível a cada 8 rodadas).' };
  }
  const offer = buildOpenTrainingOffers(club).find(o => o.mode === mode);
  if (!offer) return { save, ok: false, message: 'Sem obra de arquibancada elegível no momento.' };

  const next = structuredClone(save);
  const nextClub = next.clubs.find(c => c.id === next.userClubId)!;
  const stage = projectState(club,offer.projectKey).level;
  if (club.sponsoredStands?.[offer.projectKey]===stage)
    return {save,ok:false,message:'Esta etapa da obra já recebeu patrocínio.'};
  trainingStory(next,nextClub,mode==='treino_completo',offer.grantM);
  nextClub.lastOpenTraining={year:save.seasonYear,round:save.currentRound};
  nextClub.sponsoredStands={...club.sponsoredStands,[offer.projectKey]:stage};
  recordMoney(
    next,
    nextClub,
    `Patrocínio de obra (${mode === 'treino_completo' ? 'Treino aberto completo' : 'Aquecimento aberto'})`,
    offer.grantM,
    'patrocinio',
    cooldownKey
  );

  if (mode === 'treino_completo') {
    observeSession(nextClub,next.currentDateIso,nextFixtureDateIso??next.currentDateIso,'treino');
  }

  next.fanConfidence = Math.min(100, next.fanConfidence + (mode === 'treino_completo' ? 3 : 2));
  next.socialPosts.unshift({
    id: `post-${cooldownKey}`,
    accountId: 'acc-torcida',
    dateLabel: `Rodada ${next.currentRound}`,
    headline: mode === 'treino_completo'
      ? `PORTÕES ABERTOS NO CT! ${nextClub.shortName} arrecada R$ ${offer.grantM}M para obra da arquibancada`
      : `AQUECIMENTO ABERTO: Torcida e patrocinador apoiam obra no ${nextClub.shortName} (+R$ ${offer.grantM}M)`,
    body: mode === 'treino_completo'
      ? `Crianças e sócios acompanharam o ensaio tático completo — mas olheiros adversários também anotaram a formação!`
      : `Treino tático permaneceu fechado após o aquecimento; receita ajudará na ampliação de ${offer.projectName}.`,
    hashtags: [`#${nextClub.shortName}`, '#Estádio'],
    likes: 1120,
    reposts: 145,
    replies: 64,
  });

  return {
    save: next,
    ok: true,
    message: mode === 'treino_completo'
      ? `Recebido R$ ${offer.grantM}M para a obra! Atenção: o próximo rival observou o treino (+35% leitura tática).`
      : `Recebido R$ ${offer.grantM}M com privacidade tática preservada!`,
  };
}
