// Rode no diretório app. Sem parâmetros, a rodada espacial. Com --cpu, 200 pares de equipes.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {preparedClub} from '../src/engine/clubWeek';
import {createLiveMatch,stepMatchMinute,simulateFullMatchFast} from '../src/engine/matchEngine';
const save=createNewGameSave({managerName:'Medição',managerNationality:'Brasil',userClubId:''});
const ref=readFileSync('tests/round-041.jsonl','utf8').trim().split('\n').map(x=>JSON.parse(x));
const fast=process.argv.includes('--cpu');
const count=fast?200:10;
let goals=0,shots=0,passed=0,xg=0,fouls=0,footConflicts=0;
const ambi=[0,0],tackle=[0,0],probe=[0,0];
const sums=[0,0];
const start=Date.now();
for(let i=0;i<count;i++){
  const seed=fast?4050+i:ref[i].seed;
  const fixture=save.fixtures[fast?i:seed*37%save.fixtures.length];
  const f={...fixture,id:fixture.id+'-benchmark-'+seed};
  const team=(id:string)=>({...preparedClub(save.clubs.find(c=>c.id===id)!,save.fixtures[0].dateIso),preparationThrough:f.dateIso});
  const home=team(f.homeClubId),away=team(f.awayClubId);
  const m=fast?simulateFullMatchFast(f,home,away):createLiveMatch(f,home,away,{showEngineAuditLog:true});
  if(!fast){
    assert.deepEqual([m.initialHomeIds,m.initialAwayIds],ref[i].eleven);
    while(!m.finished&&!m.needsPenalties){
      m.diceLogs=[];stepMatchMinute(m,null,{skipMicroSteps:false});
      for(const frame of m.microSteps.slice(1)){
        const e=frame.contactFoot;
        const kick=frame.goalKick??frame.strike??frame.passKick;
        if(e&&kick&&kick.id===e.id&&kick.foot!==e.foot)footConflicts++;
      }
    }
    for(const p of [...m.homePlayers,...m.awayPlayers]){
      const row=m.feet?.[p.id];if(!row)continue;
      for(const j of [0,1]){
        if(p.preferredFoot==='Ambidestro')ambi[j]+=row.passes[j];
        tackle[j]+=row.uses.bote[j];probe[j]+=row.uses.chute[j];sums[j]+=row.passes[j];
      }
    }
    console.log(seed,m.homeGoals,m.awayGoals,JSON.stringify(ambi));
  }
  goals+=m.homeGoals+m.awayGoals;
  for(const side of [m.homeStats,m.awayStats]){
    shots+=side.shots;passed+=side.passesCompleted;xg+=side.xg;fouls+=side.fouls;
  }
}
console.log({count,goals,shots,xg,passed,fouls,ambi,tackle,probe,sums,footConflicts,seconds:(Date.now()-start)/1000});
if(!fast&&sums[0]+sums[1]){assert(ambi.every(Boolean)&&tackle.every(Boolean));assert.equal(footConflicts,0)}
