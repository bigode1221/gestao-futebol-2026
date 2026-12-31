// Execute sem argumento para a rodada completa ou em três grupos (0, 1, 2).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {preparedClub} from '../src/engine/clubWeek';
import {createLiveMatch,stepMatchMinute} from '../src/engine/matchEngine';
import {readMatchScene} from '../src/engine/venue/actors';
type Reference={fixture:string;seed:number;homeId:string;awayId:string;eleven:string[][];kickoff:number[][]};
const file='tests/round-041.jsonl';
const refs:Reference[]=readFileSync(file,'utf8').trim().split('\n').map(s=>JSON.parse(s));
assert.equal(refs.length,10);
assert.equal(new Set(refs.map(r=>r.seed)).size,10);
assert.equal(new Set(refs.flatMap(r=>[r.homeId,r.awayId])).size,20);
const save=createNewGameSave({managerName:'Medição',managerNationality:'Brasil',userClubId:''});
const states=refs.map(ref=>{
    const {fixture,seed,homeId,awayId}=ref;
    const f=save.fixtures[seed*37%save.fixtures.length];
    assert.deepEqual([f.id,f.homeClubId,f.awayClubId],[fixture,homeId,awayId]);
    const team=(id:string)=>({...preparedClub(save.clubs.find(c=>c.id===id)!,save.fixtures[0].dateIso),preparationThrough:f.dateIso});
    const home=team(homeId),away=team(awayId);
    const s=createLiveMatch({...f,id:f.id+'-benchmark-'+seed},home,away,{showEngineAuditLog:true});
    const eleven=[s.initialHomeIds!,s.initialAwayIds!];
    const kickoff=eleven.map((ids,i)=>ids.map(id=>(i?s.awayStamina:s.homeStamina)[id]));
    assert.equal(new Set(eleven.flat()).size,22);
    assert.deepEqual(eleven,ref.eleven);
    assert.deepEqual(kickoff,ref.kickoff);
    s.auditEntries=[];
    return {s,basis:{seed,fixture,homeId,awayId,eleven,kickoff,homeName:home.name,awayName:away.name,rng:s.rngSeed}};
});
for(const {s,basis} of states.filter((_,i)=>!process.argv[2]||i%3===Number(process.argv[2]))){
 const results={seed:basis.seed,frames:0,area:0,tres:0,um:0,menor:100,passes:0,recuos:0,vinte:0,longo:0,cartoes:0,infratorAusente:0,longe:0,virado:0,cobrancas:0,deCostas:0};

 while(!s.finished&&!s.needsPenalties){
  s.diceLogs=[];
  stepMatchMinute(s,null,{skipMicroSteps:false});
  const frames=s.microSteps.slice(1);
  for (const [idx,f] of frames.entries()) {
   const ref=f.referee;
   const cue=f.officiating;
   if(cue?.phase==='card'&&cue.card&&cue.age===.75){
    results.cartoes++;
    const {people}=readMatchScene(s,{frames:s.microSteps,cursor:idx+1});
    const r=people.find(p=>p.id==='referee')!,p=people.find(p=>p.id===cue.offender);
    if(!p)results.infratorAusente++;
    else {
        if(Math.hypot(r.x-p.x,r.z-p.z)>4.05)results.longe++;
        if((p.x-r.x)*r.dx+(p.z-r.z)*r.dz<=0||!r.card)results.virado++;
    }
   }
   if(cue?.phase==='released' && !cue.age && f.ballMotion && cue.kind!=='penalty'){
     results.cobrancas++;
     const p=readMatchScene(s,{frames:s.microSteps,cursor:idx+1}).people.find(p=>p.id===cue.taker);
     if(!p||p.dx*f.ballMotion.vx+p.dz*f.ballMotion.vy<0)results.deCostas++;
   }
   if(!ref||f.ballRestart)continue;
   results.frames++;
   if(Math.min(ref.x,100-ref.x)*1.05<=16.5&&Math.abs(ref.y-50)*.68<=20.16)results.area++;
   const gap=Math.min(...f.dots.filter(p=>p.slotIndex===0).map(p=>Math.hypot((p.x-ref.x)*1.05,(p.y-ref.y)*.68)));
   results.menor=Math.min(results.menor,gap);
   if(gap<3)results.tres++;
   if(gap<1)results.um++;
  }
  const exec=s.auditEntries.filter(e=>e.kind==='pass'&&e.summary.includes('| execução'));
  for (const e of exec){
   const d=s.diceLogs.find(a=>a.id===e.id);
   if(!d)throw Error('sem log');
   const sign=(e.teamSide==='home')===(s.minute<=45)?1:-1;
   const depth=(sign===1?100-d.from.x:d.from.x)*1.05;
   if(depth>16.5||Math.abs(d.from.y-50)*.68>20.16) continue;
   const back=(d.from.x-d.to.x)*sign*1.05;
   results.passes++;
   if(back>0)results.recuos++;
   if(back>=20)results.vinte++;
   results.longo=Math.max(results.longo,back);
  }
  s.auditEntries=[];
  if((s.clock?.elapsed??0)>175)throw Error('time');
 }
 const {home:h,away:a}=s.spatial!.telemetry.finishing!.counts;
 console.log(JSON.stringify({...results,entradas:h.boxEntries+a.boxEntries,chutes:h.boxShots+a.boxShots,
    perdas:h.windows.lost+a.windows.lost,gols:s.homeGoals+s.awayGoals}));
}
