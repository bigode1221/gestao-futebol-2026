// Dez jogos por execução. --extras substitui a rodada por outros dez confrontos.
// Para dividir uma rodada em três grupos, use 0, 1 ou 2.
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
const extra=process.argv.includes('--extras');
const states=refs.slice(0,10).map(ref=>{
    const {fixture,seed,homeId,awayId}=ref;
    const f=save.fixtures[(seed*37+(extra?13:0))%save.fixtures.length];
    if(!extra)assert.deepEqual([f.id,f.homeClubId,f.awayClubId],[fixture,homeId,awayId]);
    const team=(id:string)=>({...preparedClub(save.clubs.find(c=>c.id===id)!,save.fixtures[0].dateIso),preparationThrough:f.dateIso});
    const home=team(f.homeClubId),away=team(f.awayClubId);
    const s=createLiveMatch({...f,id:f.id+'-benchmark-'+seed},home,away,{showEngineAuditLog:true});
    const eleven=[s.initialHomeIds!,s.initialAwayIds!];
    const kickoff=eleven.map((ids,i)=>ids.map(id=>(i?s.awayStamina:s.homeStamina)[id]));
    assert.equal(new Set(eleven.flat()).size,22);
    if(!extra){assert.deepEqual(eleven,ref.eleven);assert.deepEqual(kickoff,ref.kickoff);}
    s.auditEntries=[];
    return {s,basis:{seed,fixture,homeId,awayId,eleven,kickoff,homeName:home.name,awayName:away.name,rng:s.rngSeed}};
});
for(const {s,basis} of states.filter((_,i)=>!process.argv[2]||process.argv[2]==='--extras'||i%3===Number(process.argv[2]))){
 const results={seed:basis.seed,frames:0,area:0,tres:0,um:0,menor:100,menorParada:100,menor3d:100,amostras3d:0,parados:0,passes:0,recuos:0,vinte:0,longo:0,cartoes:0,infratorAusente:0,longe:0,virado:0,cobrancas:0,deCostas:0};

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
   if(!ref)continue;
   // Conferir o ponto de maior aproximação de cada segmento, inclusive
   // nos intervalos entre quadros e nas fases de bola parada.
   const prev=s.microSteps[idx],before=prev.referee??ref;
   const distance=(point:typeof ref,dot:typeof f.dots[number])=>
    Math.hypot((dot.x-point.x)*1.05,(dot.y-point.y)*.68);
   for(const g of f.dots.filter(p=>p.slotIndex===0)){
     const old=prev.dots.find(p=>p.playerId===g.playerId)??g;
     const x=(old.x-before.x)*1.05,y=(old.y-before.y)*.68;
     const dx=(g.x-ref.x)*1.05-x,dy=(g.y-ref.y)*.68-y;
     const t=Math.min(1,Math.max(0,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
     if(Math.hypot(x+t*dx,y+t*dy)<8){
        for(const fraction of [0,.25,.5,.75,t,1]){
          const {people}=readMatchScene(s,{frames:s.microSteps,cursor:idx+fraction});
          const r=people.find(p=>p.id==='referee')!;
          for(const k of people.filter(p=>p.keeper)){
            results.menor3d=Math.min(results.menor3d,Math.hypot(r.x-k.x,r.z-k.z));
            results.amostras3d++;
          }
        }
     }
     if(f.ballRestart){
        results.menorParada=Math.min(results.menorParada,distance(ref,g));
        results.parados++;
     }
   }
   if(f.ballRestart)continue;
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
 assert(results.menor>=2.99&&results.menorParada>=2.99&&results.menor3d>=2.99,JSON.stringify(results));
 assert.equal(results.virado+results.longe+results.infratorAusente+results.deCostas,0);
 const {home:h,away:a}=s.spatial!.telemetry.finishing!.counts;
 console.log(JSON.stringify({...results,chuva:s.weather?.report.minutes??0,entradas:h.boxEntries+a.boxEntries,chutes:h.boxShots+a.boxShots,
    perdas:h.windows.lost+a.windows.lost,gols:s.homeGoals+s.awayGoals}));
}
