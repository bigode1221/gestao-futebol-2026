import assert from 'node:assert/strict';
import { advanceCareerToDate, createNewGameSave, getNextUserFixture } from '../src/engine/seasonEngine';
import { addDays, plannedIntensity } from '../src/engine/clubWeek';
import { resolveSeasonTask } from '../src/engine/seasonWorker';
import { evaluatePlayerPromisesPostMatch, schedulePlayerRequest } from '../src/engine/careerEvents';
import { migrateSave } from '../src/engine/storage';

const s = createNewGameSave({managerName:'Teste agenda',managerNationality:'Brasil',userClubId:''});
const first = getNextUserFixture(s)!;
assert.equal(advanceCareerToDate(s,first.dateIso),s);
s.needsBoardMeeting=false;
const start = s.currentDateIso;
assert.equal(addDays(start,6),first.dateIso);
assert.equal(advanceCareerToDate(s,'2026-02-31'),s);
const scout=s.clubs[1];
s.scoutAssignments=[{clubId:scout.id,playerId:scout.players[0].id,start,due:addDays(start,2),kind:'full',level:1,ready:false}];
const direct=resolveSeasonTask({save:s,until:'2026-12-30'});
let daily=s;
for(let i=1;i<=6;i++){
  daily=advanceCareerToDate(daily,addDays(start,i));
  assert.equal(daily.scoutAssignments![0].ready,i>=2);
}
assert.equal(s.currentDateIso,start);
assert.equal(direct.currentDateIso,first.dateIso);
assert.equal(advanceCareerToDate(direct,'2026-12-30'),direct);
assert.deepEqual({...daily,updatedAt:''},{...direct,updatedAt:''});
const result=resolveSeasonTask({save:direct,fixture:getNextUserFixture(direct)!});
assert.equal(result.currentDateIso,first.dateIso);
assert.equal(result.currentRound,2);
assert.equal(getNextUserFixture(result)?.dateIso,addDays(first.dateIso,7));
const prior=migrateSave(result);
assert.equal(prior.currentDateIso,result.currentDateIso);
// Compatibilidade com chaves únicas das carreiras que já começaram a Copa.
const cup=structuredClone(s);
delete cup.cupEntries;
const oldTeams=[cup.userClubId,...cup.clubs.map(c=>c.id).filter(id=>id!==cup.userClubId)];
cup.cupFixtures=Array.from({length:8},(_,i)=>({
  id:'cup-oitavas-'+(i+1),competition:'cup',cupStage:'Oitavas',round:4,dateIso:'2026-04-30',
  homeClubId:oldTeams[i*2],awayClubId:oldTeams[i*2+1],played:false,homeGoals:0,awayGoals:0,events:[]
}));
cup.currentRound=4;
cup.currentDateIso='2026-04-26';
cup.pauseForRequests=false;
cup.hotelPreference="reserved"; // Isola o calendário da decisão de hospedagem na véspera.
const tie=getNextUserFixture(cup)!;
assert.equal(tie.competition,'cup');
const cupDay=advanceCareerToDate(cup,'2026-05-03');
assert.equal(cupDay.currentDateIso,'2026-04-30');
const after=resolveSeasonTask({save:cupDay,fixture:getNextUserFixture(cupDay)!});
assert.equal(after.currentRound,4);
assert.equal(getNextUserFixture(after)?.competition,'league');
assert.equal(after.currentDateIso,'2026-04-30');
const team=after.clubs.find(c=>c.id===after.userClubId)!;
team.easeShortWeeks=true;
assert.equal(plannedIntensity(team,'2026-05-02'),'leve');
const may=advanceCareerToDate(after,'2026-05-03');
const steps=advanceCareerToDate(advanceCareerToDate(after,'2026-05-01'),'2026-05-03');
assert.deepEqual(may.clubs,steps.clubs);
assert.deepEqual(may.financeHistory,steps.financeHistory);
assert.equal(may.financeHistory.filter(i=>i.category==='salarios').length,1);
const saved=structuredClone(after);
saved.pauseForRequests=true;
delete saved.pendingPlayerRequest;
const c=saved.clubs.find(c=>c.id===saved.userClubId)!;
const p=c.players.find(p=>c.tactic.slots.some(slot=>slot.playerId===p.id)&&!p.injuryDays&&!p.discipline?.league?.suspended)!;
p.stamina=49;
schedulePlayerRequest(saved,c,{...tie,ratings:{[p.id]:7}},getNextUserFixture(saved)!);
const stopped=advanceCareerToDate(migrateSave(saved),'2026-05-03');
assert.equal(stopped.currentDateIso,'2026-05-01');
assert.equal(stopped.playerMessages.length,1);
const resumed=advanceCareerToDate(migrateSave(stopped),'2026-05-03');
assert.equal(resumed.currentDateIso,'2026-05-03');
assert.equal(resumed.playerMessages.length,1);
const promiseClub=structuredClone(c);
const m=resumed.playerMessages[0];
m.resolved=true;m.chosenPromise='rest_next';
evaluatePlayerPromisesPostMatch(resumed,promiseClub,new Set(),new Set(),m.fixtureId!);
assert.equal(m.chosenPromise,'rest_next');
evaluatePlayerPromisesPostMatch(resumed,promiseClub,new Set(),new Set([p.id]),'other');
assert.equal(m.outcome,'kept');
assert.equal(evaluatePlayerPromisesPostMatch(resumed,promiseClub,new Set(),new Set([p.id]),'other').length,0);
console.log('Agenda, Copa, virada do mês, carga, pedidos e promessas OK');

const muted=migrateSave(saved);
muted.pauseForRequests=false;
const uninterrupted=advanceCareerToDate(muted,'2026-05-03');
assert.equal(uninterrupted.currentDateIso,'2026-05-03');
assert.equal(uninterrupted.playerMessages.length,1);
assert.deepEqual(migrateSave(uninterrupted).clubs,resumed.clubs);
const eliminated=structuredClone(cup);
eliminated.cupFixtures=eliminated.cupFixtures.filter(f=>f.id!==tie.id).slice(0,2);
const beforeCup=advanceCareerToDate(eliminated,'2026-04-29');
assert(beforeCup.cupFixtures.every(f=>!f.played));
const cupResults=advanceCareerToDate(beforeCup,'2026-04-30');
assert(cupResults.cupFixtures.filter(f=>f.round===4).every(f=>f.played));
assert(cupResults.cupFixtures.some(f=>f.round===8&&!f.played));
assert.equal(getNextUserFixture(cupResults)?.competition,'league');
console.log('Pedidos silenciosos e Copa sem o técnico OK');
