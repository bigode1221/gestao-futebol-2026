import assert from 'node:assert/strict';
import { createNewGameSave, getNextUserFixture, commitRoundAndAdvance } from '../src/engine/seasonEngine';
import { createLiveMatch, shootoutDecided, resolvePenaltyKick, simulateFullMatchFast, stepMatchMinute } from '../src/engine/matchEngine';
import { createSeededRng } from '../src/engine/playChain';
import { orientTimedOrder } from '../src/engine/phase2Match';
import {
  buildMatchPrepContext,
  buildOpponentDossier,
  buildPostMatchTacticalReport,
  evaluatePatternPredictability,
  recordPostMatchTacticalMemory,
  saveTacticalVariationFromMatch,
  scheduleExtraSpecialistTraining,
} from '../src/engine/tacticalIntel';
import {
  evaluateMentoringGroup,
  findGenerationalChains,
  processMentoringRound,
  resolveOnPitchCaptain,
  setVeteranMentorRole,
} from '../src/engine/mentoring';
import {
  acceptOpenTrainingDeal,
  computeSectorExpansionROIs,
  recordSectorMatchHistory,
  sectorCapacities,
  simulateSectorAttendance,
} from '../src/engine/sectorAttendance';
import {
  buildReputationClubOffers,
  evaluatePinnedStoryFacts,
  initCareerMemory,
  logCareerDecision,
  recordRivalryTransfer,
  recordTrophyOrFinal,
  resolvePlayerCurrentStatus,
  reviewCareerDecision,
  togglePinnedStory,
  transitionManagerToClub,
} from '../src/engine/careerMemory';
import { commerce } from '../src/engine/phase2Finance';

// 1. Opponent Dossier (observed vs hypotheses), rival learning & drill counter
let save = createNewGameSave({
  managerName: 'QA Etapa 4',
  managerNationality: 'Brasil',
  userClubId: '',
});
const userClub = save.clubs.find(c => c.id === save.userClubId)!;
const firstFx = getNextUserFixture(save)!;
const oppId = firstFx.homeClubId === userClub.id ? firstFx.awayClubId : firstFx.homeClubId;
const oppClub = save.clubs.find(c => c.id === oppId)!;

const preDossier = buildOpponentDossier(save, userClub, oppClub, firstFx);
assert.equal(preDossier.observedMatches, 0);
assert(preDossier.hypotheses.length > 0, 'Deve gerar hipótese antes de jogos observados');

// Simulate 3 matches repeating same formation/flank so rival learns our exit pattern
userClub.tactic.inPossession.focusPlay = 'direita';
userClub.tacticalMemory = {
  recentPatterns: [1, 2, 3].map(i => ({
    fixtureId: `mock-${i}`,
    dateIso: `2026-04-0${i}`,
    opponentId: oppClub.id,
    formation: userClub.tactic.formation,
    focusPlay: 'direita',
    passingDirectness: userClub.tactic.inPossession.passingDirectness,
    defensiveLine: userClub.tactic.outOfPossession.defensiveLine,
    pressingIntensity: userClub.tactic.outOfPossession.pressingIntensity,
    cornerRoutine: 'primeira_trave',
    dominantFlank: 'right',
    avgPassMetres: 17.5,
    lineHeightPct: 42,
    buildUpLosses: 14,
    chancesCreated: 8,
  })),
  penaltyBook: {},
};

const predBefore = evaluatePatternPredictability(userClub, oppClub, firstFx.dateIso);
assert(predBefore.level >= 0.42, `Esperava previsibilidade >= 0.42, veio ${predBefore.level}`);
const dossierLearned = buildOpponentDossier(save, userClub, oppClub, firstFx);
assert(dossierLearned.rivalLearnedOurPattern.detected, 'Dossiê deve alertar que rival aprendeu saída');
assert.equal(dossierLearned.rivalLearnedOurPattern.recommendedDrill, 'saida_inversao');

// Counter with 'saida_inversao' drill -> lowers effective rival read
userClub.matchPrepDrill = 'nenhum';
const ctxNoDrill = buildMatchPrepContext(save, firstFx, userClub, oppClub);
userClub.matchPrepDrill = 'saida_inversao';
const ctxWithDrill = buildMatchPrepContext(save, firstFx, userClub, oppClub);
const readNoDrill = firstFx.homeClubId === userClub.id ? ctxNoDrill.awayReadOfHome : ctxNoDrill.homeReadOfAway;
const readWithDrill = firstFx.homeClubId === userClub.id ? ctxWithDrill.awayReadOfHome : ctxWithDrill.homeReadOfAway;
assert(readWithDrill < readNoDrill, `Ensaio de inversão deve reduzir leitura rival (${readWithDrill} < ${readNoDrill})`);

// 2. Extra Specialist Training ("Luz acesa no CT") — works days before match + prevents duplicate spam
const specialist = userClub.players.find(p => p.injuryDays === 0)!;
const staminaBefore = specialist.stamina;
const extraRes = scheduleExtraSpecialistTraining(save, [specialist.id], 'faltas', firstFx);
assert(extraRes.ok, extraRes.message);
const spAfter = extraRes.save.clubs.find(c => c.id === userClub.id)!.players.find(p => p.id === specialist.id)!;
assert.equal(spAfter.stamina, Math.max(0, staminaBefore - 4));
const dupRes = scheduleExtraSpecialistTraining(extraRes.save, [specialist.id], 'faltas', firstFx);
assert.equal(dupRes.ok, false, 'Não deve permitir agendar 2 sessões extras para o mesmo jogo');
const matchCtxExtra = buildMatchPrepContext(
  extraRes.save,
  firstFx,
  extraRes.save.clubs.find(c => c.id === firstFx.homeClubId)!,
  extraRes.save.clubs.find(c => c.id === firstFx.awayClubId)!
);
const extraList = firstFx.homeClubId === userClub.id ? matchCtxExtra.homeExtraSpecialists : matchCtxExtra.awayExtraSpecialists;
assert(extraList.includes(specialist.id), 'Sessão extra agendada antes do dia do jogo deve valer no dia da partida');

// 3. Timed 10-min live order + post-match tactical report + saving variation
const hClub = save.clubs.find(c => c.id === firstFx.homeClubId)!;
const aClub = save.clubs.find(c => c.id === firstFx.awayClubId)!;
let live = createLiveMatch(firstFx, hClub, aClub, { userClubId: userClub.id, fanConfidence: save.fanConfidence, save });
const userSide = live.homeClubId === userClub.id ? 'home' : 'away';
for (let m = 0; m < 15; m++) stepMatchMinute(live);
live = orientTimedOrder(live, userSide, 'inverter_lado');
assert.equal(live.timedOrder?.[userSide]?.kind, 'inverter_lado');
for (let m = 0; m < 14; m++) stepMatchMinute(live);
assert(live.timedOrderReport?.[userSide], 'Relatório antes/depois da ordem de 10 minutos deve ser gravado');
while (!live.finished && live.minute < 95) {
  if (live.isHalftime) live.isHalftime = false;
  stepMatchMinute(live);
}
const tacReport = buildPostMatchTacticalReport(live, userClub.id);
assert(tacReport.timedOrderComparison, 'PostMatchTacticalReport deve incluir comparativo da ordem temporária');
assert(tacReport.canSaveVariation, 'Deve permitir salvar variação tática');
const savedVar = saveTacticalVariationFromMatch(save, live, true);
assert(
  (savedVar.save.clubs.find(c => c.id === userClub.id)?.tacticalMemory?.savedVariations?.length ?? 0) >= 1,
  'Variação tática deve ficar salva na memória do clube'
);

// 4. Goalkeeper Penalty Study Book
const oppTaker = oppClub.players.find(p => p.macroPosition === 'ATA') ?? oppClub.players[0];
const userGk = userClub.players.find(p => p.macroPosition === 'GOL') ?? userClub.players[0];
assert(shootoutDecided(3, 3, 3, 0));
assert(!shootoutDecided(6, 5, 5, 4));
assert(shootoutDecided(6, 6, 5, 4));
const opponentSide = userSide === 'home' ? 'away' : 'home';
live.events = [];
live.shootoutKicks = [];
live[opponentSide === 'home' ? 'homeTactic' : 'awayTactic'].setPieces.penaltyTakerId = oppTaker.id;
userClub.tacticalMemory!.penaltyBook = {};
recordPostMatchTacticalMemory(save, firstFx, live);
assert.equal(userClub.tacticalMemory!.penaltyBook[oppTaker.id], undefined);
resolvePenaltyKick(oppTaker, userGk, 85, () => .99, { state: live, side: opponentSide });
live.events.push({
  minute: 40,
  type: 'goal',
  teamId: oppClub.id,
  playerId: oppTaker.id,
  finishType: 'pênalti',
  text: `Pênalti convertido por ${oppTaker.name}`,
});
recordPostMatchTacticalMemory(save, firstFx, live);
assert(userClub.tacticalMemory?.penaltyBook[oppTaker.id], 'Goleiro deve registrar cobrador adversário no caderno de pênaltis');
assert.equal(userClub.tacticalMemory!.penaltyBook[oppTaker.id].taken, 2);
assert.equal(userClub.tacticalMemory!.penaltyBook[oppTaker.id].scored, 1);
// Statistical proof that studiedByKeeper reduces penalty conversion rate
let scoredNormal = 0;
let scoredStudied = 0;
for (let i = 0; i < 400; i++) {
  if (resolvePenaltyKick(oppTaker, userGk, 85, createSeededRng(1000 + i), { studiedByKeeper: false })) scoredNormal++;
  if (resolvePenaltyKick(oppTaker, userGk, 85, createSeededRng(1000 + i), { studiedByKeeper: true })) scoredStudied++;
}
assert(scoredStudied < scoredNormal, `Goleiro que estudou cobrador deve defender mais (${scoredStudied} < ${scoredNormal})`);

// 5. Mentoring: multi-group, veteran mentor role, negative personality cure, toxic risk & captainOrder
const mentor = userClub.players.find(p => p.age >= 26) ?? userClub.players[0];
mentor.age = 33;
mentor.personality = 'Cidadão Modelo';
mentor.hidden.profissionalismo = 19;
mentor.attributes.determinacao = 18;
mentor.attributes.lideranca = 17;
mentor.contract = { until: 2028, status: 'titular' };

const mentee = userClub.players.find(p => p.id !== mentor.id)!;
mentee.age = 18;
mentee.isNewgen = true;
mentee.personality = 'Preguiçoso';
mentee.hidden.profissionalismo = 5;
mentee.attributes.determinacao = 7;

const roleRes = setVeteranMentorRole(save, mentor.id, true);
assert(roleRes.ok, roleRes.message);
save = roleRes.save;
const mRef = save.clubs.find(c => c.id === userClub.id)!.players.find(p => p.id === mentor.id)!;
assert.equal(mRef.mentorRole, true);
assert.equal(mRef.contract?.status, 'rotacao');

save.mentoringGroups = [
  { id: 'g1', name: 'Grupo 1', mentorId: mentor.id, menteeIds: [mentee.id], focusRole: mentor.naturalRole },
];
const evalGood = evaluateMentoringGroup(save.clubs.find(c => c.id === userClub.id)!, save.mentoringGroups[0])!;
assert.equal(evalGood.risk, 'positivo');
assert(evalGood.effectivenessPct >= 120, 'Mentor veterano deve ter bônus de +25%');

for (let r = 1; r <= 24; r++) {
  save.currentRound = r;
  processMentoringRound(save, save.clubs.find(c => c.id === userClub.id)!);
}
const healedMentee = save.clubs.find(c => c.id === userClub.id)!.players.find(p => p.id === mentee.id)!;
assert(healedMentee.hidden.profissionalismo > 5, 'Mentoria deve elevar profissionalismo');
assert.notEqual(healedMentee.personality, 'Preguiçoso', `Mentoria deveria curar personalidade negativa, ficou ${healedMentee.personality}`);
assert((save.mentorshipLinks?.length ?? 0) >= 1, 'Linhagem de mentoria deve ser registrada');

// Toxic mentor check
const toxic = save.clubs.find(c => c.id === userClub.id)!.players.find(p => p.id !== mentor.id && p.id !== mentee.id)!;
toxic.personality = 'Temperamental';
const evalToxic = evaluateMentoringGroup(save.clubs.find(c => c.id === userClub.id)!, {
  id: 'g-tox', name: 'Toxico', mentorId: toxic.id, menteeIds: [mentee.id],
})!;
assert.equal(evalToxic.risk, 'toxico');

// Captain handoff order
const uClubNow = save.clubs.find(c => c.id === userClub.id)!;
const cap1 = uClubNow.tactic.slots[0].playerId!;
const cap2 = uClubNow.tactic.slots[1].playerId!;
uClubNow.tactic.setPieces.captainId = cap1;
uClubNow.tactic.setPieces.captainOrder = [cap2];
assert.equal(resolveOnPitchCaptain(uClubNow.tactic, uClubNow.players, [])?.id, cap1);
assert.equal(resolveOnPitchCaptain(uClubNow.tactic, uClubNow.players, [cap1])?.id, cap2, 'Braçadeira deve passar ao 2º capitão');

// 6. Sector Attendance, Expansion ROI, Idle Sector, Mosaic Incomplete & Open Training Sponsor Leak
const baseCaps = sectorCapacities(uClubNow);
uClubNow.campus = { ...(uClubNow.campus ?? {}), north: { level: 1, remaining: 0 } };
const expandedCaps = sectorCapacities(uClubNow);
assert.equal(expandedCaps.Geral, baseCaps.Geral + 2000, 'Arquibancada Norte deve somar 2.000 lugares à Geral');

const mCom = commerce(uClubNow);
uClubNow.commerce = mCom;
mCom.prices['Jogo comum'].Geral = 220;
mCom.prices['Jogo comum']['Arquib.'] = 240;
const abusiveRep = simulateSectorAttendance({ home: uClubNow, away: oppClub, fanConfidence: 70, typeOverride: 'Jogo comum' });
assert(abusiveRep.mosaicIncomplete, 'Preço abusivo na popular deve disparar mosaico incompleto');
assert(abusiveRep.fanMoodDelta < 0);
assert(abusiveRep.totalAttendance <= abusiveRep.totalCapacity);

mCom.prices['Jogo comum'].Geral = 25;
mCom.prices['Jogo comum']['Arquib.'] = 35;
const fairRep = simulateSectorAttendance({ home: uClubNow, away: oppClub, fanConfidence: 90, typeOverride: 'Jogo comum' });
assert(fairRep.homeAdvantageBonusPct > abusiveRep.homeAdvantageBonusPct, 'Caldeirão popular deve gerar fator casa maior que mosaico incompleto');
recordSectorMatchHistory(uClubNow, fairRep);
const rois = computeSectorExpansionROIs(uClubNow, 90);
assert.equal(rois.length, 4);
assert(rois.every(r => r.paybackGames === null ? !r.recommended : r.paybackGames > 0));
assert.equal(rois[0].paybackGames, null, 'Ingressos de R$25 não cobrem a manutenção de 2 mil novos lugares');
assert.equal(fairRep.totalAttendance, fairRep.rows.reduce((n,r)=>n+r.total,0)+fairRep.awayCaravan);
const idleTest=structuredClone(uClubNow);
idleTest.openIdleSectorForPopular=true;
idleTest.commerce!.prices['Jogo comum'].Geral=600;
assert.equal(simulateSectorAttendance({home:idleTest,fanConfidence:50}).idleSectorOpened,false);
assert(!acceptOpenTrainingDeal(save,'aquecimento',firstFx.dateIso).ok);
uClubNow.campus.north={level:1,remaining:3};

// Open training tradeoff: aquecimento = 0 leak vs treino_completo = 0.35 leak
const dealWarm = acceptOpenTrainingDeal(save, 'aquecimento', firstFx.dateIso);
assert(dealWarm.ok);
const repeat=structuredClone(dealWarm.save);
repeat.currentRound+=8;
assert(!acceptOpenTrainingDeal(repeat,'treino_completo',firstFx.dateIso).ok);
assert.equal(dealWarm.save.clubs.find(c => c.id === userClub.id)!.tacticalMemory?.openTrainingLeakLevel, undefined);
const dealFull = acceptOpenTrainingDeal(save, 'treino_completo', firstFx.dateIso);
assert(dealFull.ok);
assert.equal(dealFull.save.clubs.find(c => c.id === userClub.id)!.tacticalMemory?.openTrainingLeakLevel, 0.35);

// 7. Career Memory: Museum (won + lost final), Rivalries, Club Transition (assistant becomes rival coach!), Decisions & Pinned Stories
initCareerMemory(save);
recordTrophyOrFinal(save, { club: uClubNow, competition: 'Copa Nacional', won: false, opponentName: oppClub.name, score: '1-2', fixture: firstFx });
recordTrophyOrFinal(save, { club: uClubNow, competition: 'Libertadores Continental', won: true, opponentName: 'Atlético del Plata', score: '2-1', fixture: firstFx });
assert.equal(save.careerMemory!.museum.length, 2);
assert(save.careerMemory!.reputationTags.includes('Vencedor'));
const firstLineupMember = save.careerMemory!.museum[0].lineup[0];
assert(resolvePlayerCurrentStatus(save, firstLineupMember.playerId).includes(uClubNow.shortName));

recordRivalryTransfer(save, uClubNow, oppClub, mentee.name);
assert(save.careerMemory!.rivalries.some(r => r.directTransfers >= 1));

logCareerDecision(save, {
  kind: 'venda_estrela',
  title: `Venda de ${mentee.name}`,
  clubId: uClubNow.id,
  playerId: mentee.id,
  playerName: mentee.name,
  shirtNumber: mentee.shirtNumber,
  amountM: 25,
  buyerOrTargetName: oppClub.name,
  summary: 'Venda estratégica para financiar arquibancada.',
});
const decReview = reviewCareerDecision(save, save.careerMemory!.decisions[0]);
assert.equal(decReview.totalEarnedM, 25);

save = togglePinnedStory(save, { kind: 'promessa', targetId: mentee.id, title: mentee.name });
assert.equal(save.careerMemory!.pinnedStories.length, 1);
const pinFacts = evaluatePinnedStoryFacts(save, save.careerMemory!.pinnedStories[0]);
assert(pinFacts.status.includes('OVR'), 'História fixada deve retornar fatos vivos do atleta');

const offers = buildReputationClubOffers(save, 'promotion');
assert.equal(offers.length, 3);
uClubNow.assistant.stars = 3;
const trans = transitionManagerToClub(save, oppClub.id, { bringAssistant: false, exitReason: 'poached' });
assert.equal(trans.save.careerMemory!.stints.length, 2);
assert.equal(trans.save.careerMemory!.formerAssistants.length, 1, 'Ex-auxiliar deve assumir ex-clube e virar técnico rival');

// 8. Full round commit works cleanly with all Etapa 4 hooks
const freshSave = createNewGameSave({ managerName: 'Commit QA', managerNationality: 'Brasil', userClubId: '' });
const fx = getNextUserFixture(freshSave)!;
const sim = simulateFullMatchFast(
  fx,
  freshSave.clubs.find(c => c.id === fx.homeClubId)!,
  freshSave.clubs.find(c => c.id === fx.awayClubId)!,
  { userClubId: freshSave.userClubId, fanConfidence: freshSave.fanConfidence, save: freshSave }
);
const afterCommit = commitRoundAndAdvance(freshSave, sim);
assert(afterCommit.lastMatchReport, 'commitRoundAndAdvance deve preencher lastMatchReport');
assert.equal(afterCommit.careerMemory?.stints[0].games, 1);
assert.equal(findGenerationalChains(afterCommit, afterCommit.userClubId).length, 0);

console.log(JSON.stringify({
  etapa4Regression: 'OK',
  rivalReadReduction: `${readNoDrill} -> ${readWithDrill}`,
  penaltyStudyDelta: `${scoredNormal}/400 -> ${scoredStudied}/400`,
  mentoringHealedTo: healedMentee.personality,
  museumEntries: save.careerMemory!.museum.length,
  formerAssistants: trans.save.careerMemory!.formerAssistants.length,
}));
