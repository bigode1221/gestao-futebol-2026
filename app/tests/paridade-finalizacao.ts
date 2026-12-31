// Uma das 25 partidas de referência em velocidade normal e avanço rápido.
import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch,stepMatchMinute} from '../src/engine/matchEngine';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=save.fixtures[0];
const home=save.clubs.find(c=>c.id===fixture.homeClubId)!;
const away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
const live=createLiveMatch(fixture,home,away,{userClubId:home.id,showEngineAuditLog:true});
live.rngSeed=10007;
const fast=structuredClone(live);
let decisions=0;
while(!live.finished&&!live.needsPenalties){
  const start=live.auditEntries!.length;
  stepMatchMinute(live,home.id);
  stepMatchMinute(fast,home.id,{skipMicroSteps:true});
  assert.deepEqual([live.homeGoals,live.awayGoals,live.rngSeed],[fast.homeGoals,fast.awayGoals,fast.rngSeed]);
  const choices=(m:typeof live)=>m.auditEntries!.slice(start).filter(e=>e.kind==='choice'||e.kind==='shot')
    .map(e=>[e.minute,e.second,e.actorId,e.targetId,e.summary,e.outcome,e.roll]);
  const log=choices(live);
  assert.deepEqual(log,choices(fast));
  assert.equal(live.auditEntries!.length,fast.auditEntries!.length);
  assert.deepEqual(live.feet,fast.feet,'Mesmos contatos, acertos e ajustes ao pular o minuto');
  decisions+=log.length;
}
for(const row of Object.values(live.feet??{})){
  for(const k of [0,1]){
    const total=Object.values(row.uses).reduce((n,p)=>n+p[k],0);
    assert.equal(row.zones?.reduce((n,p)=>n+p[k],0)??0,total);
    assert(row.accurate[k]<=row.passes[k]);
  }
}
assert(decisions>0 && fast.finished===live.finished);
console.log('OK',live.homeGoals+' × '+live.awayGoals,decisions,'decisões e finalizações iguais.');
