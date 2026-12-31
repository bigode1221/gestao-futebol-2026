import type { Club, Fixture, GameSave, StandingRow } from './types';
import { addDays } from './clubWeek';
import { hashSeed } from './cutscene/scenes';
import { assignFixtureTimes, fixtureKickoff } from './fixtureTime';
import { hydrateForeignClubForMatch } from './internationalMarket';
import {regionalClub} from './nationalCup';
import { hydrateWorldClub } from './worldDivisions';
import { simulateFullMatchFast } from './matchEngine';
import { recordMoney } from './phase2Finance';
import { applyMatchResultToClubs } from './seasonEngine';
import { compactCpuFixture } from './performance';

export type ContinentalTier = 'libertadores' | 'sul_americana';
export type GroupName = 'A' | 'B' | 'C' | 'D';

export interface ContinentalParticipant {
  clubId: string;
  name: string;
  shortName: string;
  country: string;
  primaryColor: string;
  secondaryColor: string;
  badgeStyle: Club['badgeStyle'];
  customBadgeUrl?: string;
  reputation: number;
  group: GroupName;
  isForeign: boolean;
}

export interface ContinentalTournamentState {
  tier: ContinentalTier;
  title: string;
  participants: ContinentalParticipant[];
  championClubId?: string | null;
  runnerUpClubId?: string | null;
}

export interface ContinentalSeasonState {
  seasonYear: number;
  libertadores: ContinentalTournamentState;
  sulAmericana: ContinentalTournamentState;
  brazilianLibertadoresIds: string[];
  brazilianSulIds: string[];
  cascadeApplied: boolean;
}

/** Midweek dates (Wednesdays before league rounds) that NEVER collide with Cup rounds (4, 8, 12, 16). */
const GROUP_ROUNDS = [3, 6, 9, 13, 17, 21];
const KNOCKOUT_ROUNDS: Record<'Quartas' | 'Semifinal' | 'Final', number> = {
  Quartas: 25,
  Semifinal: 29,
  Final: 34,
};

const GROUPS: GroupName[] = ['A', 'B', 'C', 'D'];

export function computeContinentalQualifiers(save: GameSave, previousSerieAStandings?: StandingRow[]): {
  libIds: string[];
  sulIds: string[];
  cascadeApplied: boolean;
} {
  const serieADiv = save.world?.divisions.A;
  const serieAClubs = save.world?.userDivision === 'A'
    ? save.clubs
    : (serieADiv?.clubs ?? save.clubs);

  const orderedIds = previousSerieAStandings?.length
    ? previousSerieAStandings.map(r => r.clubId)
    : serieADiv?.standings.some(s => s.played > 0)
      ? serieADiv.standings.map(s => s.clubId)
      : [...serieAClubs].sort((a, b) => b.reputation - a.reputation).map(c => c.id);

  const libSet = new Set<string>();
  let cascadeApplied = false;

  // Defending Brazilian Libertadores or Sul-Americana champions qualify automatically
  const prevLibChamp = save.continentalState?.libertadores.championClubId;
  const prevSulChamp = save.continentalState?.sulAmericana.championClubId;
  if (prevLibChamp && orderedIds.includes(prevLibChamp)) libSet.add(prevLibChamp);
  if (prevSulChamp && orderedIds.includes(prevSulChamp)) libSet.add(prevSulChamp);

  // National Cup Champion qualifies directly (with cascade if already in G4, even if Cup winner is in Série B/C!)
  const cupChamp = save.cupChampionClubId;
  if (cupChamp) {
    if (orderedIds.slice(0, 4).includes(cupChamp)) cascadeApplied = true;
    libSet.add(cupChamp);
  }

  // Fill up to 5 Brazilian spots in Libertadores (G4 + Cup or G5 via cascade)
  for (const id of orderedIds) {
    if (libSet.size >= 5) break;
    libSet.add(id);
  }
  if (libSet.size > 5) {
    // Keep top 5 unique
    const trimmed = Array.from(libSet).slice(0, 5);
    libSet.clear();
    trimmed.forEach(id => libSet.add(id));
  }

  // Next 5 Brazilian clubs go to Sul-Continental
  const sulIds: string[] = [];
  for (const id of orderedIds) {
    if (libSet.has(id)) continue;
    sulIds.push(id);
    if (sulIds.length >= 5) break;
  }

  return { libIds: Array.from(libSet), sulIds, cascadeApplied };
}

function lookupMeta(save: GameSave, clubId: string): Omit<ContinentalParticipant, 'group'> | null {
  const active = save.clubs.find(c => c.id === clubId);
  if (active) {
    return {
      clubId: active.id, name: active.name, shortName: active.shortName,
      country: active.country, primaryColor: active.primaryColor, secondaryColor: active.secondaryColor,
      badgeStyle: active.badgeStyle, customBadgeUrl: active.customBadgeUrl, reputation: active.reputation, isForeign: false,
    };
  }
  for (const divId of ['A', 'B', 'C'] as const) {
    const wc = save.world?.divisions[divId].clubs.find(c => c.id === clubId) ?? regionalClub(clubId);
    if (wc) {
      return {
        clubId: wc.id, name: wc.name, shortName: wc.shortName,
        country: wc.country, primaryColor: wc.primaryColor, secondaryColor: wc.secondaryColor,
        badgeStyle: wc.badgeStyle, customBadgeUrl: wc.customBadgeUrl, reputation: wc.reputation, isForeign: false,
      };
    }
  }
  const fc = save.world?.foreignClubs.find(c => c.id === clubId);
  if (fc) {
    return {
      clubId: fc.id, name: fc.name, shortName: fc.shortName,
      country: fc.country, primaryColor: fc.primaryColor, secondaryColor: fc.secondaryColor,
      badgeStyle: fc.badgeStyle, customBadgeUrl: fc.customBadgeUrl, reputation: fc.reputation, isForeign: true,
    };
  }
  return null;
}

/** Resolves ANY club participating in a continental fixture (active club, world division club, or hydrated foreign club). */
export function resolveContinentalClub(save: GameSave, clubId: string): Club | null {
  const active = save.clubs.find(c => c.id === clubId);
  if (active) return active;
  for (const divId of ['A', 'B', 'C'] as const) {
    const wc = save.world?.divisions[divId].clubs.find(c => c.id === clubId);
    if (wc) return hydrateWorldClub(wc, hashSeed(wc.id) % 50, save.seasonYear);
  }
  const regional=regionalClub(clubId);
  if(regional)return hydrateWorldClub(regional,hashSeed(clubId)%50,save.seasonYear);
  const fc = save.world?.foreignClubs.find(c => c.id === clubId);
  if (fc) return hydrateForeignClubForMatch(fc, save.seasonYear);
  return null;
}

function buildGroupFixtures(
  save: GameSave,
  tier: ContinentalTier,
  participants: ContinentalParticipant[],
  seasonStartIso: string
): Fixture[] {
  const fixtures: Fixture[] = [];
  const leagueDateForRound = (r: number) =>
    save.fixtures.find(f => f.round === r)?.dateIso ?? addDays(seasonStartIso, (r - 1) * 7);

  for (const group of GROUPS) {
    const gClubs = participants.filter(p => p.group === group);
    if (gClubs.length < 4) continue;
    // Standard 4-team double round-robin (6 matchdays)
    const pairs: Array<Array<[number, number]>> = [
      [[0, 1], [2, 3]],
      [[0, 2], [1, 3]],
      [[0, 3], [1, 2]],
      [[1, 0], [3, 2]],
      [[2, 0], [3, 1]],
      [[3, 0], [2, 1]],
    ];
    pairs.forEach((dayPairs, idx) => {
      const round = GROUP_ROUNDS[idx];
      const dateIso = addDays(leagueDateForRound(round), -3); // Midweek Wednesday!
      dayPairs.forEach(([hIdx, aIdx], mIdx) => {
        const home = gClubs[hIdx];
        const away = gClubs[aIdx];
        fixtures.push({
          id: `cont-${tier}-g${group}-d${idx + 1}-m${mIdx + 1}`,
          competition: 'continental',
          continentalTier: tier,
          continentalStage: 'Grupos',
          groupName: group,
          round,
          dateIso,
          homeClubId: home.clubId,
          awayClubId: away.clubId,
          isDerby: !home.isForeign && !away.isForeign,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          events: [],
        });
      });
    });
  }
  return assignFixtureTimes(fixtures);
}

/** Generates the full Continental season (Libertadores + Sul-Continental) integrated into the calendar. */
export function generateContinentalSeason(
  save: GameSave,
  seasonStartIso: string,
  previousSerieAStandings?: StandingRow[]
): { state: ContinentalSeasonState; fixtures: Fixture[] } | null {
  // Adapts gracefully to smaller custom mods (< 16 clubs) by skipping continental tournament when rounds wouldn't fit
  if (!save.world?.foreignClubs?.length || save.clubs.length < 16) return null;

  const { libIds, sulIds, cascadeApplied } = computeContinentalQualifiers(save, previousSerieAStandings);
  const conmebol = save.world.foreignClubs
    .filter(c => c.marketRegion === 'América do Sul')
    .sort((a, b) => b.reputation - a.reputation);

  const buildField = (brIds: string[], foreignSlice: typeof conmebol, seedTag: string): ContinentalParticipant[] => {
    const raw: Array<Omit<ContinentalParticipant, 'group'>> = [];
    for (const id of brIds) {
      const meta = lookupMeta(save, id);
      if (meta) raw.push(meta);
    }
    for (const fc of foreignSlice) {
      if (raw.length >= 16) break;
      const meta = lookupMeta(save, fc.id);
      if (meta && !raw.some(r => r.clubId === meta.clubId)) raw.push(meta);
    }
    // Fill any remaining slots with best remaining Série A / B clubs if needed
    for (const c of save.clubs) {
      if (raw.length >= 16) break;
      if (!raw.some(r => r.clubId === c.id)) {
        const meta = lookupMeta(save, c.id);
        if (meta) raw.push(meta);
      }
    }
    const sorted = raw
      .slice(0, 16)
      .sort((a, b) => b.reputation - a.reputation || hashSeed(seedTag + a.clubId) - hashSeed(seedTag + b.clubId));

    // Seeded 4 pots into 4 groups A..D
    return sorted.map((item, idx) => ({
      ...item,
      group: GROUPS[(idx + Math.floor(idx / 4)) % 4],
    }));
  };

  const libParticipants = buildField(libIds, conmebol.slice(0, 11), `lib-${save.seasonYear}`);
  // Sul-Continental uses distinct South American clubs (zero overlap with Libertadores!)
  const libForeignIds = new Set(libParticipants.filter(p => p.isForeign).map(p => p.clubId));
  const sulForeigns = conmebol.filter(c => !libForeignIds.has(c.id));
  const sulParticipants = buildField(sulIds, sulForeigns.length >= 11 ? sulForeigns : conmebol.slice(-11), `sul-${save.seasonYear}`);

  const fixtures = [
    ...buildGroupFixtures(save, 'libertadores', libParticipants, seasonStartIso),
    ...buildGroupFixtures(save, 'sul_americana', sulParticipants, seasonStartIso),
  ];

  // Participation bonus paid to active clubs playing continental group stage
  for (const club of save.clubs) {
    if (libIds.includes(club.id)) {
      recordMoney(save, club, 'Cota participação: Libertadores Continental', 3.5, 'premio', `cont-part-lib-${save.seasonYear}-${club.id}`);
    } else if (sulIds.includes(club.id)) {
      recordMoney(save, club, 'Cota participação: Sul-Continental', 1.8, 'premio', `cont-part-sul-${save.seasonYear}-${club.id}`);
    }
  }

  return {
    state: {
      seasonYear: save.seasonYear,
      libertadores: { tier: 'libertadores', title: 'Copa Libertadores Continental', participants: libParticipants, championClubId: null, runnerUpClubId: null },
      sulAmericana: { tier: 'sul_americana', title: 'Copa Sul-Continental', participants: sulParticipants, championClubId: null, runnerUpClubId: null },
      brazilianLibertadoresIds: libIds,
      brazilianSulIds: sulIds,
      cascadeApplied,
    },
    fixtures,
  };
}

export function calculateContinentalGroupTable(
  participants: ContinentalParticipant[],
  fixtures: Fixture[],
  tier: ContinentalTier,
  group: GroupName
): StandingRow[] {
  const gParts = participants.filter(p => p.group === group);
  const map = new Map<string, StandingRow>(
    gParts.map(p => [p.clubId, { clubId: p.clubId, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, form: [] }])
  );
  for (const f of fixtures) {
    if (!f.played || f.continentalTier !== tier || f.continentalStage !== 'Grupos' || f.groupName !== group) continue;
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
      h.won++; h.points += 3; h.form.push('V');
      a.lost++; a.form.push('D');
    } else if (f.awayGoals > f.homeGoals) {
      a.won++; a.points += 3; a.form.push('V');
      h.lost++; h.form.push('D');
    } else {
      h.drawn++; a.drawn++; h.points += 1; a.points += 1;
      h.form.push('E'); a.form.push('E');
    }
  }
  return Array.from(map.values())
    .map(r => ({ ...r, form: r.form.slice(-5) }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      const gdA = a.goalsFor - a.goalsAgainst;
      const gdB = b.goalsFor - b.goalsAgainst;
      if (gdB !== gdA) return gdB - gdA;
      return b.goalsFor - a.goalsFor;
    });
}

function winnerOfKnockout(f: Fixture): string {
  if (f.homeGoals > f.awayGoals) return f.homeClubId;
  if (f.awayGoals > f.homeGoals) return f.awayClubId;
  return (f.penaltyHome ?? 0) >= (f.penaltyAway ?? 0) ? f.homeClubId : f.awayClubId;
}

/** Advances Quartas -> Semifinal -> Final for both continental tournaments once prior stage finishes. */
export function advanceContinentalBracketsIfReady(save: GameSave): void {
  const state = save.continentalState;
  const list = save.continentalFixtures;
  if (!state || !list?.length) return;

  const tiers: ContinentalTournamentState[] = [state.libertadores, state.sulAmericana];
  const leagueDateForRound = (r: number) =>
    save.fixtures.find(f => f.round === r)?.dateIso ?? addDays(save.currentDateIso, 14);

  for (const tour of tiers) {
    const tFixtures = list.filter(f => f.continentalTier === tour.tier);
    const groupFx = tFixtures.filter(f => f.continentalStage === 'Grupos');
    const hasQF = tFixtures.some(f => f.continentalStage === 'Quartas');

    if (groupFx.length > 0 && groupFx.every(f => f.played) && !hasQF) {
      const firsts: string[] = [];
      const seconds: string[] = [];
      for (const g of GROUPS) {
        const tbl = calculateContinentalGroupTable(tour.participants, list, tour.tier, g);
        if (tbl[0]) firsts.push(tbl[0].clubId);
        if (tbl[1]) seconds.push(tbl[1].clubId);
      }
      const qfRound = KNOCKOUT_ROUNDS.Quartas;
      const qfDate = addDays(leagueDateForRound(qfRound), -3);
      // Cross matchups: 1A vs 2B, 1C vs 2D, 1B vs 2A, 1D vs 2C
      const pairs: Array<[string | undefined, string | undefined]> = [
        [firsts[0], seconds[1]],
        [firsts[2], seconds[3]],
        [firsts[1], seconds[0]],
        [firsts[3], seconds[2]],
      ];
      pairs.forEach(([h, a], idx) => {
        if (!h || !a) return;
        const fx: Fixture = {
          id: `cont-${tour.tier}-qf-${idx + 1}`,
          competition: 'continental',
          continentalTier: tour.tier,
          continentalStage: 'Quartas',
          round: qfRound,
          dateIso: qfDate,
          homeClubId: h,
          awayClubId: a,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          events: [],
        };
        fx.kickoffTime = fixtureKickoff(fx);
        list.push(fx);
      });
      continue;
    }

    const qfFx = tFixtures.filter(f => f.continentalStage === 'Quartas');
    const hasSF = tFixtures.some(f => f.continentalStage === 'Semifinal');
    if (qfFx.length > 0 && qfFx.every(f => f.played) && !hasSF) {
      const winners = qfFx.map(winnerOfKnockout);
      const sfRound = KNOCKOUT_ROUNDS.Semifinal;
      const sfDate = addDays(leagueDateForRound(sfRound), -3);
      for (let i = 0; i < winners.length; i += 2) {
        if (!winners[i + 1]) break;
        const flip = hashSeed(save.id + sfDate + winners[i] + winners[i + 1]) % 2;
        const h = flip ? winners[i + 1] : winners[i];
        const a = flip ? winners[i] : winners[i + 1];
        const fx: Fixture = {
          id: `cont-${tour.tier}-sf-${i / 2 + 1}`,
          competition: 'continental',
          continentalTier: tour.tier,
          continentalStage: 'Semifinal',
          round: sfRound,
          dateIso: sfDate,
          homeClubId: h,
          awayClubId: a,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          events: [],
        };
        fx.kickoffTime = fixtureKickoff(fx);
        list.push(fx);
      }
      continue;
    }

    const sfFx = tFixtures.filter(f => f.continentalStage === 'Semifinal');
    const hasFinal = tFixtures.some(f => f.continentalStage === 'Final');
    if (sfFx.length > 0 && sfFx.every(f => f.played) && !hasFinal) {
      const winners = sfFx.map(winnerOfKnockout);
      if (winners.length >= 2) {
        const finRound = KNOCKOUT_ROUNDS.Final;
        const finDate = addDays(leagueDateForRound(finRound), -3);
        const fx: Fixture = {
          id: `cont-${tour.tier}-final`,
          competition: 'continental',
          continentalTier: tour.tier,
          continentalStage: 'Final',
          round: finRound,
          dateIso: finDate,
          homeClubId: winners[0],
          awayClubId: winners[1],
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          events: [],
        };
        fx.kickoffTime = fixtureKickoff(fx);
        list.push(fx);
      }
      continue;
    }

    const finFx = tFixtures.find(f => f.continentalStage === 'Final' && f.played);
    if (finFx && !tour.championClubId) {
      const champId = winnerOfKnockout(finFx);
      const runnerId = champId === finFx.homeClubId ? finFx.awayClubId : finFx.homeClubId;
      tour.championClubId = champId;
      tour.runnerUpClubId = runnerId;
      const champClub = save.clubs.find(c => c.id === champId);
      const runnerClub = save.clubs.find(c => c.id === runnerId);
      const prizeChamp = tour.tier === 'libertadores' ? 14 : 7;
      const prizeRunner = tour.tier === 'libertadores' ? 6 : 3;
      if (champClub) recordMoney(save, champClub, `Premiação: Campeão ${tour.title}`, prizeChamp, 'premio', `cont-champ-${tour.tier}-${save.seasonYear}`);
      if (runnerClub) recordMoney(save, runnerClub, `Premiação: Vice ${tour.title}`, prizeRunner, 'premio', `cont-run-${tour.tier}-${save.seasonYear}`);

      const champMeta = tour.participants.find(p => p.clubId === champId);
      save.socialPosts.unshift({
        id: `post-cont-champ-${tour.tier}-${save.seasonYear}`,
        accountId: 'acc-globobola',
        dateLabel: finFx.dateIso,
        headline: `🏆 CAMPEÃO CONTINENTAL! ${champMeta?.name ?? 'Campeão'} conquista a ${tour.title} ${save.seasonYear}!`,
        body: `Final decidida em ${finFx.homeGoals}–${finFx.awayGoals}${finFx.penaltyHome !== undefined ? ` (${finFx.penaltyHome}–${finFx.penaltyAway} pên.)` : ''}.`,
        hashtags: ['#Continental', tour.tier === 'libertadores' ? '#Libertadores' : '#SulContinental'],
        likes: 4850,
        reposts: 1240,
        replies: 510,
        isBreaking: true,
      });
    }
  }
}

/** Simulates all non-user continental matches scheduled on or before `throughDateIso` (never skips dates!). */
export function playContinentalWithoutUser(save: GameSave, throughDateIso: string): void {
  const list = save.continentalFixtures;
  if (!list?.length) return;
  const due = list.filter(f => !f.played && f.dateIso <= throughDateIso);
  if (!due.length) return;
  // If user has an unplayed continental fixture on or before this date, only simulate matches strictly before or not same date as user's match
  const userDue = due.find(f => f.homeClubId === save.userClubId || f.awayClubId === save.userClubId);
  const toSim = userDue ? due.filter(f => f.dateIso < userDue.dateIso) : due;
  if (!toSim.length) return;

  for (const f of toSim) {
    const home = resolveContinentalClub(save, f.homeClubId);
    const away = resolveContinentalClub(save, f.awayClubId);
    if (!home || !away) {
      f.played = true;
      continue;
    }
    const sim = simulateFullMatchFast(f, home, away, { leagueClubCount: save.clubs.length });
    Object.assign(f, {
      played: true,
      homeGoals: sim.homeGoals,
      awayGoals: sim.awayGoals,
      penaltyHome: sim.penaltyHome,
      penaltyAway: sim.penaltyAway,
      events: sim.events,
      homeStats: sim.homeStats,
      awayStats: sim.awayStats,
      attendance: sim.attendance,
      stadiumCapacity: sim.stadiumCapacity,
      ticketRevenueM: sim.ticketRevenueM,
    });
    applyMatchResultToClubs(sim,save,f);
    compactCpuFixture(f);
    // Pay group stage win bonus or home ticket revenue for active domestic clubs
    const activeHome = save.clubs.find(c => c.id === f.homeClubId);
    const activeAway = save.clubs.find(c => c.id === f.awayClubId);
    if (activeHome) activeHome.budgetMillions = Math.round((activeHome.budgetMillions + sim.ticketRevenueM) * 100) / 100;
    if (f.continentalStage === 'Grupos') {
      const winBonus = f.continentalTier === 'libertadores' ? 0.9 : 0.45;
      if (f.homeGoals > f.awayGoals && activeHome) activeHome.budgetMillions = Math.round((activeHome.budgetMillions + winBonus) * 100) / 100;
      if (f.awayGoals > f.homeGoals && activeAway) activeAway.budgetMillions = Math.round((activeAway.budgetMillions + winBonus) * 100) / 100;
    }
  }
  advanceContinentalBracketsIfReady(save);
}
