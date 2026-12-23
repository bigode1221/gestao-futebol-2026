import assert from 'node:assert/strict';
import {createNewGameSave, getNextUserFixture, commitRoundAndAdvance} from '../src/engine/seasonEngine';
import {createLiveMatch, simulateFullMatchFast, stepMatchMinute} from '../src/engine/matchEngine';
import {createDefaultTactic, FORMATIONS} from '../src/engine/formations';
import {nearbyPairs,pairKey,describePair,startPairPeriod,commitPartnerships} from '../src/engine/partnerships';
import {migrateSave} from '../src/engine/storage';
import type {FormationId,TacticSlot} from '../src/engine/types';
import {FRAMES_PER_MINUTE} from '../src/engine/spatialMatch';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=getNextUserFixture(save)!;
const home=save.clubs.find(c=>c.id===fixture.homeClubId)!;
const away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
const options={userClubId:home.id,showEngineAuditLog:false};
const old=migrateSave(JSON.parse(JSON.stringify(save)));
assert(!old.clubs.some(c=>c.partnerships));
for(const formation of Object.keys(FORMATIONS) as FormationId[]){
  const tactic=createDefaultTactic(formation,home.players);
  const pairs=nearbyPairs(tactic);
  assert.equal(pairs.length,({'4-3-3':5,'4-2-3-1':4,'4-4-2':4,'3-4-3':5,'3-5-2':4,'5-3-2':4})[formation]);
  for(const [a,b] of pairs) {
    assert.equal(pairKey(a,b),pairKey(b,a));
    assert(!nearbyPairs(tactic,[a.playerId!]).flat().includes(a));
    assert(!nearbyPairs({...tactic,slots:tactic.slots.map(s=>s===a?{...s,playerId:null}:s)}).flat().includes(b) ||
      pairs.filter(p=>p.includes(b)).length>1);
    if(a.macroHint!==b.macroHint) assert.equal(a.x<50,b.x<50);
  }
}
const club=structuredClone(home);
club.tactic=createDefaultTactic('4-2-3-1',club.players);
const [a,b]=nearbyPairs(club.tactic).find(([slot])=>slot.macroHint==='MEI')!;
const p=(slot:TacticSlot)=>club.players.find(v=>v.id===slot.playerId)!;
const key=pairKey(a,b);
const inspect=()=>describePair(club,a,b,p(a),p(b));
for(const player of [p(a),p(b)]) for(const k of Object.keys(player.attributes) as (keyof typeof player.attributes)[]) player.attributes[k]=19;
assert.equal(inspect().level,'Poucos jogos juntos');
assert.equal(inspect().prediction,'Alta');
const match=()=>createLiveMatch(fixture,club,away,options);
for(let n=1;n<=4;n++){
  const s=match();
  const finish=startPairPeriod(s);
  s.homeGoals=1;
  finish(90);
  commitPartnerships(club,s,'home',{[a.playerId!]:7.6,[b.playerId!]:7});
  assert.equal(inspect().level,n===1?'Poucos jogos juntos':n<4?'Boa':'Forte');
}
assert.equal(inspect().balance,4);
assert.equal(inspect().history?.minutes,360);
const id=a.playerId,role=a.roleId;
a.playerId=club.tactic.benchIds[0];
assert.equal(inspect().level,'Poucos jogos juntos');
a.playerId=id;
assert.equal(inspect().level,'Forte');
a.roleId=role==='dm_destroyer'?'dm_regista':'dm_destroyer';
assert.equal(inspect().level,'Poucos jogos juntos');
a.roleId=role;
assert.equal(inspect().level,'Forte');
const base=match();
const change=structuredClone(base);
const sub=club.tactic.benchIds[0];
const subKey=pairKey({...a,playerId:sub},b);
const alternate=role==='dm_destroyer'?'dm_regista':'dm_destroyer';
const otherKey=pairKey({...a,roleId:alternate},b);
stepMatchMinute(change,home.id,{edits:[
  {frame:FRAMES_PER_MINUTE/4,apply:s=>{const next=structuredClone(s);next.homeTactic.slots[a.slotIndex].roleId=alternate;return next;}},
  {frame:FRAMES_PER_MINUTE/2,apply:s=>{const next=structuredClone(s);Object.assign(next.homeTactic.slots[a.slotIndex],{roleId:role,playerId:sub});return next;}},
  {frame:FRAMES_PER_MINUTE*3/4,apply:s=>{s.homeSentOff.push(sub);return s;}},
]});
for(const pair of [key,subKey,otherKey])assert.equal(change.partnerships!.home[pair].minutes,.25);
assert(!base.partnerships);
assert.equal(club.partnerships![key].minutes,360);
const live=match();
while(!live.finished && !live.needsPenalties)stepMatchMinute(live,home.id);
const fast=simulateFullMatchFast(fixture,club,away,options);
assert.deepEqual(live.partnerships,fast.partnerships);
assert.deepEqual(live.homeStats,fast.homeStats);
assert.deepEqual(live.awayStats,fast.awayStats);
const cpu=simulateFullMatchFast(fixture,club,away);
for(const result of [live,cpu])for(const side of ['home','away'] as const){
  const rows=Object.values(result.partnerships![side]);
  assert(rows.length>0);
  for(const row of rows){
    assert(row.minutes>0 && row.minutes<=90);
    for(const id of row.players)if(result.spatial)assert(row.minutes<=result.spatial.playerSeconds![id]/18+1e-6);
  }
}
const committed=commitRoundAndAdvance(save,fast);
const updated=committed.clubs.find(c=>c.id===club.id)!;
assert.equal(updated.partnerships![key].matches,1);
assert.equal(updated.partnerships![key].minutes,fast.partnerships!.home[key].minutes);
assert(!home.partnerships);
assert.equal(commitRoundAndAdvance(committed,fast),committed);
const reloaded=migrateSave(JSON.parse(JSON.stringify(committed)));
assert.deepEqual(reloaded.clubs.map(c=>c.partnerships),committed.clubs.map(c=>c.partnerships));
console.log('OK: seis formações, funções, banco, expulsão, 3 intervalos de ¼ de minuto, ao vivo, rápido, CPU e carreira reaberta.');
