import assert from 'node:assert/strict';
import {
  calculateStandings,
  commitRoundAndAdvance,
  createNewGameSave,
  getNextUserFixture,
  startNextSeason,
} from '../src/engine/seasonEngine';
import { simulateFullMatchFast } from '../src/engine/matchEngine';
import { resolveContinentalClub } from '../src/engine/continentalEngine';
import {
  buildCashFlowForecast,
  registerSellOnClause,
  settleSellOnClauseOnResale,
} from '../src/engine/financeBalance';
import {
  foreignCareerLeap,
  scoutForeignPlayer,
  signForeignPlayer,
} from '../src/engine/internationalMarket';
import {
  activateYouthExcellenceCenter,
  analyzeLoanDestinations,
  hireRetiredVeteranAsAssistant,
} from '../src/engine/youthEcosystem';
import { measureSaveFootprint } from '../src/engine/performance';
import { migrateSave } from '../src/engine/storage';
import type { CommunityPackData } from '../src/engine/communityPacks';
import type { DivisionId } from '../src/engine/worldDivisions';
import type { GameSave } from '../src/engine/types';

// --- PART 1: Unit & Compatibility Checks (Save Migration, Mod Adaptation, Intl Market, Sell-on Math) ---

// 1A. Legacy save v10 migration without inventing fake memories
const legacyBase = createNewGameSave({ managerName: 'Legado QA', managerNationality: 'Brasil', userClubId: '' });
const legacyRaw = structuredClone(legacyBase) as Partial<GameSave>;
legacyRaw.schemaVersion = 10;
delete legacyRaw.world;
delete legacyRaw.continentalState;
delete legacyRaw.continentalFixtures;
delete legacyRaw.careerMemory;
delete legacyRaw.sellOnClauses;
delete legacyRaw.academyCohorts;
delete legacyRaw.staffMarket;
const migrated = migrateSave(legacyRaw as GameSave);
assert.equal(migrated.schemaVersion, 11);
assert(migrated.world && migrated.world.foreignClubs.length >= 30, 'Migração deve inicializar world/clubes estrangeiros');
assert.equal(migrated.careerMemory?.museum.length ?? 0, 0, 'Migração NÃO deve inventar troféus ou memórias falsas');

// 1B. Small community mod adaptation (6 clubs -> no 3-division pyramid or continental collision)
const smallPack: CommunityPackData = {
  meta: {
    id: 'pack-small-test',
    name: 'Torneio Regional 6',
    version: '1.0.0',
    author: 'QA',
    leagueName: 'Copa Regional',
    description: 'Teste mod pequeno',
    clubCount: 6,
    isOfficialDefault: false,
    installedAt: new Date().toISOString(),
  },
  clubs: legacyBase.clubs.slice(0, 6).map((c, i) => ({
    id: `mod-c${i + 1}`,
    name: `Mod Clube ${i + 1}`,
    shortName: `MC${i + 1}`,
    city: c.city,
    stadium: c.stadium,
    primaryColor: c.primaryColor,
    secondaryColor: c.secondaryColor,
    badgeStyle: c.badgeStyle,
    reputation: 70 + i,
    budgetMillions: 15,
    managerName: c.manager.name,
    managerStars: 3,
    managerStyle: 'Equilibrado',
    formation: '4-3-3',
  })),
};
const modSave = createNewGameSave({
  managerName: 'Mod QA',
  managerNationality: 'Brasil',
  userClubId: 'mod-c1',
  customPack: smallPack,
});
assert.equal(modSave.clubs.length, 6);
assert.equal(modSave.world?.pyramidEnabled, false, 'Mod com 6 clubes deve desativar pirâmide automaticamente');
assert.equal(modSave.continentalState, undefined, 'Mod com 6 clubes não deve forçar calendário continental');

// 1C. Continental participant distinctness (zero overlap between Libertadores and Sul-Continental!)
const baseA = createNewGameSave({ managerName: 'Intl QA', managerNationality: 'Brasil', userClubId: '' });
const libIds = new Set(baseA.continentalState!.libertadores.participants.map(p => p.clubId));
const sulIds = new Set(baseA.continentalState!.sulAmericana.participants.map(p => p.clubId));
assert.equal(libIds.size, 16, 'Libertadores deve ter 16 clubes únicos');
assert.equal(sulIds.size, 16, 'Sul-Continental deve ter 16 clubes únicos');
for (const id of libIds) {
  assert(!sulIds.has(id), `Clube ${id} não pode disputar Libertadores e Sul-Continental ao mesmo tempo`);
}

// 1D. International market: Super Ambicioso salto esportivo + scout + signing + PDF p.16 sell-on math!
const myClub = baseA.clubs.find(c => c.id === baseA.userClubId)!;
const euroGiant = baseA.world!.foreignClubs.find(fc => fc.reputation >= 93)!;
const weakPlayer = { ...myClub.players[0], overall: 68, hidden: { ...myClub.players[0].hidden, ambicao: 20 } };
const leapWeak = foreignCareerLeap(weakPlayer, myClub, euroGiant);
assert.equal(leapWeak.isLeap, false, 'Jogador sem nível para disputar posição na Europa não deve achar que é salto real');

const saClub = baseA.world!.foreignClubs.find(fc => fc.marketRegion === 'América do Sul' && fc.reputation <= myClub.reputation + 5)!;
const targetFp = saClub.players[0];
myClub.budgetMillions = 120;
const scRes = scoutForeignPlayer(baseA, saClub.id, targetFp.id);
assert(scRes.ok, scRes.message);
assert(!signForeignPlayer(scRes.save, saClub.id, targetFp.id,NaN).ok);
const buyRes = signForeignPlayer(scRes.save, saClub.id, targetFp.id, Math.round(targetFp.marketValue * 1.15 * 100) / 100);
assert(buyRes.ok, buyRes.message);
assert(buyRes.save.clubs.find(c => c.id === myClub.id)!.players.some(p => p.id === targetFp.id));

// Exact PDF p.16 Sell-on Profit Clause math: sold for 15M + 20% of profit; resold for 50M -> profit 35M -> 7M payout!
const sellOnSave = structuredClone(baseA);
const sellerClub = sellOnSave.clubs.find(c => c.id === sellOnSave.userClubId)!;
const cashBeforeSellOn = sellerClub.budgetMillions;
const prospect = sellerClub.players[0];
registerSellOnClause(sellOnSave, {
  player: prospect,
  originalSellerId: sellerClub.id,
  buyerId: 'for-por-lis',
  originalFeeM: 15,
  pct: 20,
});
const lisboa=sellOnSave.world!.foreignClubs.find(c=>c.id==='for-por-lis')!;
const beforeLisboa=lisboa.budgetMillions;
const payout = settleSellOnClauseOnResale(sellOnSave, prospect.id, 50, 'Real Castela CF');
assert.equal(lisboa.budgetMillions,Math.round((beforeLisboa-7)*100)/100);
assert.equal(settleSellOnClauseOnResale(sellOnSave,prospect.id,50,'Real Castela CF'),0);
assert.equal(payout, 7, `Cláusula 20% sobre lucro de 35M deve pagar exatamente 7M, pagou ${payout}`);
assert.equal(sellerClub.budgetMillions, Math.round((cashBeforeSellOn + 7) * 100) / 100);

// 1E. Youth Excellence Center + Loan Analyzer
sellerClub.facilities.youthAcademy.level = 2;
sellerClub.budgetMillions = 20;
const excRes = activateYouthExcellenceCenter(sellOnSave);
assert(excRes.ok, excRes.message);
const youngP = sellerClub.players.find(p => p.age <= 22) ?? { ...sellerClub.players[0], age: 19 };
const loanOpts = analyzeLoanDestinations(excRes.save, sellerClub, youngP);
assert(loanOpts.length > 0, 'Deve retornar destinos de empréstimo analisados');

// --- PART 2: 10-Season Long-Term Stress Test Across 3 Club Profiles ---

function playOneFullSeason(save: GameSave): { save: GameSave; ms: number; userMatches: number } {
  const t0 = performance.now();
  let cur = save;
  cur.needsBoardMeeting = false;
  cur.needsEmergencyMeeting = false;
  let userMatches = 0;

  while (true) {
    const fx = getNextUserFixture(cur);
    if (!fx) break;
    const home = cur.clubs.find(c => c.id === fx.homeClubId) ?? resolveContinentalClub(cur, fx.homeClubId);
    const away = cur.clubs.find(c => c.id === fx.awayClubId) ?? resolveContinentalClub(cur, fx.awayClubId);
    assert(home && away, `Clubes não resolvidos para fixture ${fx.id} (${fx.homeClubId} x ${fx.awayClubId})`);
    const sim = simulateFullMatchFast(fx, home, away, {
      // Run full spatial physics on season opener, fast macro engine on bulk 10-season stress sim (just like career-benchmark.ts)
      userClubId: userMatches === 0 ? cur.userClubId : undefined,
      fanConfidence: cur.fanConfidence,
      leagueClubCount: cur.clubs.length,
      showEngineAuditLog: false,
      save: cur,
    });
    cur = commitRoundAndAdvance(cur, sim);
    // Keep simulation automated (don't stall on board crisis/firing modals)
    cur.needsEmergencyMeeting = false;
    cur.firedFromClubName = null;
    userMatches++;
    if (userMatches > 75) throw new Error('Loop infinito detectado em playOneFullSeason');
  }

  const ms = Math.round(performance.now() - t0);
  return { save: cur, ms, userMatches };
}

interface ProfileSummary {
  label: string;
  startDivision: DivisionId;
  endDivision: DivisionId;
  userClubName: string;
  seasonsSimulated: number;
  totalMs: number;
  avgMsPerSeason: number;
  userCashTrajectory: number[];
  aiMinCashAt10: number;
  aiMedianCashAt10: number;
  aiMaxCashAt10: number;
  bankruptClubsAt10: number;
  distinctChampions: number;
  avgSquadAgeAt10: number;
  minSquadSizeAt10: number;
  minGksAt10: number;
  libChampionsCount: number;
  sulChampionsCount: number;
  staffMarketCount: number;
  compressedSaveKBAt10: number;
  rawSaveKBAt10: number;
}

function run10SeasonProfile(params: {
  label: string;
  startingDivision: DivisionId;
  clubIndex: number;
  seasons?: number;
}): ProfileSummary {
  const seasons = params.seasons ?? 10;
  let save = createNewGameSave({
    managerName: `Sim ${params.label}`,
    managerNationality: 'Brasil',
    userClubId: '',
    startingDivision: params.startingDivision,
  });
  // Switch to chosen profile club in starting division
  const chosen = save.clubs[Math.min(params.clubIndex, save.clubs.length - 1)];
  save.userClubId = chosen.id;
  if (params.label.includes('Formador')) {
    chosen.academyFocus = 'tecnico_posse';
  }
  const userClubName = chosen.name;

  const champions = new Set<string>();
  const userCashTrajectory: number[] = [chosen.budgetMillions];
  let totalMs = 0;
  let libChamps = 0;
  let sulChamps = 0;

  for (let s = 1; s <= seasons; s++) {
    const played = playOneFullSeason(save);
    save = played.save;
    totalMs += played.ms;

    // Verify standings & league champion before rollover
    const table = calculateStandings(save.clubs, save.fixtures);
    if (table[0]) champions.add(table[0].clubId);

    // Rollover to next season (finishes any remaining continental matches, prizes, retirements, promo/releg!)
    const preRollCont = save.continentalState;
    save = startNextSeason(save);
    if (preRollCont) {
      // Continental champions are settled inside startNextSeason before next season's state is generated;
      // check archived/social posts for both champions
      const yearDone = save.seasonYear - 1;
      if (save.socialPosts.some(p => p.id === `post-cont-champ-libertadores-${yearDone}`)) libChamps++;
      if (save.socialPosts.some(p => p.id === `post-cont-champ-sul_americana-${yearDone}`)) sulChamps++;
    }

    const uClub = save.clubs.find(c => c.id === save.userClubId)!;
    assert(uClub, `Clube do usuário sumiu na temporada ${s}`);
    userCashTrajectory.push(uClub.budgetMillions);

    // Assert structural integrity every single season!
    assert.equal(save.clubs.length, 20, `Temporada ${s}: divisão ativa deve ter 20 clubes`);
    const allWorldIds = [
      ...save.world!.divisions.A.clubs.map(c => c.id),
      ...save.world!.divisions.B.clubs.map(c => c.id),
      ...save.world!.divisions.C.clubs.map(c => c.id),
    ];
    assert.equal(new Set(allWorldIds).size, 60, `Temporada ${s}: pirâmide A/B/C deve ter 60 clubes únicos sem duplicação`);

    for (const c of save.clubs) {
      const gks = c.players.filter(p => p.macroPosition === 'GOL').length;
      assert(c.players.length >= 16 && c.players.length <= 32, `Temporada ${s} (${c.shortName}): elenco fora da faixa (${c.players.length})`);
      assert(gks >= 2, `Temporada ${s} (${c.shortName}): menos de 2 goleiros (${gks})`);
      assert(Number.isFinite(c.budgetMillions), `Temporada ${s} (${c.shortName}): caixa NaN/Infinity`);
    }
  }

  // Test hiring a retired veteran from staffMarket if available
  if (save.staffMarket?.length) {
    const uClub = save.clubs.find(c => c.id === save.userClubId)!;
    const prevBudget = uClub.budgetMillions;
    uClub.budgetMillions = Math.max(uClub.budgetMillions, 20);
    const hireRes = hireRetiredVeteranAsAssistant(save, save.staffMarket[0].id);
    assert(hireRes.ok, hireRes.message);
    uClub.budgetMillions = prevBudget;
  }

  const aiBudgets = save.clubs.filter(c => c.id !== save.userClubId).map(c => c.budgetMillions).sort((a, b) => a - b);
  const allPlayers = save.clubs.flatMap(c => c.players);
  const avgAge = Number((allPlayers.reduce((sum, p) => sum + p.age, 0) / allPlayers.length).toFixed(2));
  const minSquad = Math.min(...save.clubs.map(c => c.players.length));
  const minGks = Math.min(...save.clubs.map(c => c.players.filter(p => p.macroPosition === 'GOL').length));
  const footprint = measureSaveFootprint(save);
  const cf = buildCashFlowForecast(save, save.clubs.find(c => c.id === save.userClubId)!);
  assert(Number.isFinite(cf.projected3MonthsM), 'CashFlowForecast deve ser finito');

  // Assertions on 10-season health (including calibrated financial balance & compact mobile save!)
  const finalUserCash = save.clubs.find(c => c.id === save.userClubId)!.budgetMillions;
  assert(finalUserCash > -45 && finalUserCash < 480, `${params.label}: caixa final fora da faixa equilibrada (${finalUserCash}M)`);
  assert.equal(aiBudgets.filter(b => b < -20).length, 0, `${params.label}: não deve haver clubes IA em falência permanente`);
  assert(avgAge >= 21.5 && avgAge <= 29.5, `${params.label}: idade média fora de faixa saudável (${avgAge})`);
  assert(footprint.compressedKB <= 380, `${params.label}: save comprimido grande demais para celular (${footprint.compressedKB} KB)`);
  assert.equal(save.careerMemory?.seasonArchives.length, seasons, 'Arquivo de temporadas deve conter todas as 10 temporadas');
  assert(libChamps >= seasons - 1, `${params.label}: Libertadores deve ter campeão em quase todas/todas temporadas (${libChamps}/${seasons})`);
  assert(sulChamps >= seasons - 1, `${params.label}: Sul-Continental deve ter campeão em quase todas/todas temporadas (${sulChamps}/${seasons})`);

  return {
    label: params.label,
    startDivision: params.startingDivision,
    endDivision: save.world!.userDivision,
    userClubName,
    seasonsSimulated: seasons,
    totalMs,
    avgMsPerSeason: Math.round(totalMs / seasons),
    userCashTrajectory,
    aiMinCashAt10: aiBudgets[0],
    aiMedianCashAt10: aiBudgets[Math.floor(aiBudgets.length / 2)],
    aiMaxCashAt10: aiBudgets[aiBudgets.length - 1],
    bankruptClubsAt10: aiBudgets.filter(b => b < -20).length,
    distinctChampions: champions.size,
    avgSquadAgeAt10: avgAge,
    minSquadSizeAt10: minSquad,
    minGksAt10: minGks,
    libChampionsCount: libChamps,
    sulChampionsCount: sulChamps,
    staffMarketCount: save.staffMarket?.length ?? 0,
    compressedSaveKBAt10: footprint.compressedKB,
    rawSaveKBAt10: footprint.rawKB,
  };
}

const PROFILES: Array<{ label: string; startingDivision: DivisionId; clubIndex: number; seasons: number }> = [
  { label: 'Rico (Série A)', startingDivision: 'A', clubIndex: 0, seasons: 10 },
  { label: 'Formador (Série A)', startingDivision: 'A', clubIndex: 10, seasons: 10 },
  { label: 'Bairro (Série C)', startingDivision: 'C', clubIndex: 19, seasons: 10 },
];
const arg = process.argv[2];
const selected = arg === '0' || arg === '1' || arg === '2' ? [PROFILES[Number(arg)]] : PROFILES;
const results = selected.map(p => run10SeasonProfile(p));

console.log(JSON.stringify({ etapa5LongTerm10Seasons: 'OK', profiles: results }, null, 2));
