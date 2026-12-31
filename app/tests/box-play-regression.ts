import assert from 'node:assert/strict';
import { clearFinish, keeperPosition, keeperContact, tackleStep, interventionPose } from '../src/engine/boxPlay';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { createLiveMatch, type LiveMatchState } from '../src/engine/matchEngine';
import { playSpatialMinute } from '../src/engine/spatialMatch';
import { GoalReplayArchive } from '../src/engine/goalReplay';
import { readMatchScene, actorMesh, matchLooks } from '../src/engine/venue/actors';
import { color } from '../src/engine/venue/mesh';

for (const direction of [1,-1]) {
  const point=(depth:number,y=34)=>({x:direction===1?105-depth:depth,y});
  assert(clearFinish(point(9),direction,[point(9,35),point(10)]));
  assert(!clearFinish(point(9),direction,[point(5)]));
  assert(!clearFinish(point(1,41),direction,[]));
  const near = keeperPosition(point(5,21),-direction,false);
  const far = keeperPosition(point(5,47),-direction,false);
  assert(near.y<31 && far.y>37);
  const advance = keeperPosition(point(10),-direction,true);
  const cover = keeperPosition(point(10),-direction,false);
  assert((cover.x-advance.x)*direction>2);
  assert(keeperContact(point(5),point(2),point(3),point(4)));
  assert(!keeperContact(point(5,36),point(2,36),point(3),point(4)));
}
assert(!tackleStep({x:0,y:0},{x:1,y:0},{x:2.55,y:0},6,true));
assert(tackleStep({x:0,y:0},{x:1,y:0},{x:2.5,y:0},6,true));
assert(!tackleStep({x:0,y:0},{x:1,y:0},{x:2.5,y:0},6,false));

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const f=save.fixtures[0],home=save.clubs.find(c=>c.id===f.homeClubId)!,away=save.clubs.find(c=>c.id===f.awayClubId)!;
const match=()=>createLiveMatch(f,home,away,{userClubId:home.id});
const attacker=home.tactic.slots.at(-1)!.playerId!, keeper=away.tactic.slots[0].playerId!, marker=away.tactic.slots[2].playerId!;

function place(s:LiveMatchState, x:number, gk:number, defender:number, offset=0) {
  const z=s.spatial!;
  for(const a of z.agents) {
    a.x=a.id===attacker?x-.65:a.id===keeper?gk:a.id===marker?defender:35;
    a.y=a.id===marker?34+offset:34;
    a.vx=a.vy=0;
    a.intervention=undefined;
    a.recoverUntil=undefined;
  }
  z.ball={x,y:34,carrier:attacker,flight:null,restart:null,restartSide:'home',wait:0};
  // As edições usam o campo já virado no segundo tempo.
  if(z.pitchPeriod===2){
    for(const a of z.agents){a.x=105-a.x;a.y=68-a.y;}
    z.ball.x=105-x;
  }
  z.hold=0;
  z.lastSide='home';
  z.challenge=undefined;
  z.lastPass=null;
  return s;
}

const s=match();
s.rngSeed=21893;
let onTarget=0, goals=0;
for(let round=1;round<=50;round++){
  s.minute=round;
  // Reset the drill every three ticks, leaving the seeded random stream intact.
  playSpatialMinute(s,true,Array.from({length:20},(_,i)=>({frame:i*3,apply:(m:LiveMatchState)=>place(m,103,95,102,1.55)})));
  for(let i=0;i<60;i+=3) {
    const [before,shot,finish]=s.microSteps.slice(i,i+3);
    assert(shot.ballFlight && shot.passTrailKind==='shot','Chute imediato com marcador ao lado');
    onTarget+=finish.homeStats!.shotsOnTarget-before.homeStats!.shotsOnTarget;
    goals+=finish.homeGoals!-before.homeGoals!;
  }
}
const attempts=s.auditEntries!.filter(entry=>entry.kind==='shot' && entry.summary.includes(': chute '));
assert.equal(attempts.length,1000);
assert(attempts.every(e=>e.finalPct!>=98));

const off=attempts.filter(e=>e.outcome==='fora').length;
assert(off<=40);
const annulled=s.events.filter(e=>e.varOutcome==='anulado').length;
assert.equal(goals+annulled,onTarget,'Goleiro superado não pode defender');
console.log(`${off} finalizações fora e ${annulled} anulações.`);
assert(onTarget>=955 && goals>=935,`Gol vazio: ${onTarget} no alvo e ${goals} gols`);
console.log(`Gol vazio a 2 m: 1000 chutes imediatos, ${onTarget} no alvo, ${goals} gols.`);

const breakout=place(match(),99,99.4,51);
playSpatialMinute(breakout,true);
const stopped=breakout.microSteps[1];
assert.equal(stopped.ballCarrierId,keeper);
assert.equal(stopped.dots.find(p=>p.playerId===keeper)?.intervention?.kind,'smother');
const late=place(match(),72,104,76);
late.spatial!.hold=.25;
late.spatial!.challenge={carrier:attacker,defender:marker,slide:true};
playSpatialMinute(late,true);
const miss=late.microSteps[1].dots.find(p=>p.playerId===marker)!.intervention!;
assert.equal(miss.result,'miss');
assert.equal(late.microSteps[1].ballCarrierId,attacker);
for(const frame of late.microSteps.slice(2,4)) assert.notEqual(frame.ballCarrierId,marker);
assert.equal(interventionPose(undefined,miss,.5)?.strength,.5);
assert.equal(interventionPose(miss,undefined,0)?.strength,1);
assert(!interventionPose({...miss,time:1},undefined,0));

const seen=new Set<string>();
let touches=0;
function verifyFrames(live:LiveMatchState) {
  const looks=matchLooks(live);
  const frames=live.microSteps;
  for(let i=1;i<frames.length;i++) {
    const frame=frames[i];
    for(const dot of frame.dots){
      const hit=dot.intervention;
      if(!hit || hit.time!==0) continue;
      const key=hit.kind+'-'+hit.result;
      if(hit.result==='control'||hit.result==='loose'){
        const gap=Math.hypot(dot.x*1.05-hit.at.x,dot.y*.68-hit.at.y);
        assert(gap<=(hit.kind==='slide'?1.04:hit.kind==='smother'?1.55:1.28)+1e-6,`${key} fora do alcance: ${gap}`);
        const scene=readMatchScene(live,{frames,cursor:i});
        assert(Math.hypot(scene.ball[0]+52.5-hit.at.x,scene.ball[2]+34-hit.at.y)<1e-5,key);
        if(hit.result==='control' && hit.kind!=='save') assert.equal(frame.ballCarrierId,dot.playerId);
        if(hit.result==='loose') assert(!frame.ballCarrierId);
        touches++;
        if(!seen.has(key)){
          const compact=frames.slice(i-1,i+1).map((v,j)=>({...v,eventCount:j}));
          const archive=new GoalReplayArchive();
          archive.ingest({...live,microSteps:compact,events:[{type:'goal',teamId:live.homeClubId,minute:live.minute,text:'Teste',zoneX:100,zoneY:50}]});
          const replay=readMatchScene(live,{frames:archive.goals[0].frames,cursor:1});
          assert.deepEqual(replay.ball,scene.ball);
          assert.deepEqual(replay.people.find(p=>p.id===dot.playerId)?.action,scene.people.find(p=>p.id===dot.playerId)?.action);
          for(const cursor of [i-.5,i,i+.5]) {
            const mesh=actorMesh(readMatchScene(live,{frames,cursor}),color('#fffefe'),color('#221111'),looks);
            assert(mesh.every(Number.isFinite));
          }
        }
      }
      seen.add(key);
    }
  }
}

// Exercise every outcome without relying on a rare slide during regular play.
const drill=match();
drill.rngSeed=739;
const outcomes=new Set<string>();
for(let minute=1;minute<=5;minute++){
  drill.minute=minute;
  playSpatialMinute(drill,true,Array.from({length:18},(_,i)=>({frame:i*4,apply:(m:LiveMatchState)=>{
    place(m,72,104,73.6);
    m.spatial!.yellow[marker]=0; // Independent drills must not accumulate bookings.
    m.spatial!.hold=.25;
    m.spatial!.challenge={carrier:attacker,defender:marker,slide:true};
    return m;
  }})));
  verifyFrames(drill);
  for(let i=1;i<72;i+=4){
    const at=drill.microSteps[i];
    const dot=at.dots.find(d=>d.playerId===marker)!;
    const hit=dot.intervention!;
    assert.equal(hit.kind,'slide');
    outcomes.add(hit.result);
    if(hit.result==='control'||hit.result==='loose'){
      assert(Math.hypot(dot.x*1.05-hit.at.x,dot.y*.68-hit.at.y)<=1.040001);
      assert(Math.hypot(at.ballX*1.05-hit.at.x,at.ballY*.68-hit.at.y)<1e-6);
      assert.equal(at.ballCarrierId,hit.result==='control'?marker:null);
      assert.equal(at.ballFlight,hit.result==='loose');
    } else if(hit.result==='foul') assert(at.ballRestart);
    else assert.equal(at.ballCarrierId,attacker);
  }
}
assert.deepEqual(outcomes,new Set(['control','loose','miss','foul']));
console.log('90 carrinhos com domínio, desvio, erro e falta.');

const live=match();
live.rngSeed=421;
for(let minute=1;minute<=90;minute++){
  live.minute=minute;
  playSpatialMinute(live,true);
  verifyFrames(live);
}
// Um carrinho escolhido pela IA depende da velocidade e do ângulo de chegada.
// Repete a aproximação lateral sem marcar a disputa ou o tipo de bote.
const approach=match();
approach.rngSeed=421;
approach.awayTactic.outOfPossession.pressingIntensity='extrema';
approach.awayTactic.outOfPossession.tackling='duro';
// Repetir com ângulos distintos. Sem forçar z.challenge, o bote
// depende também da contenção e da reação do atacante.
for(let sample=0;sample<6 && !approach.auditEntries!.some(e=>e.summary==='Carrinho');sample++){
approach.minute=sample+1;
playSpatialMinute(approach,true,Array.from({length:18},(_,i)=>({frame:i*4,apply:(m:LiveMatchState)=>{
  place(m,72,104,72.5,3.5+sample*.12);
  const z=m.spatial!;
  z.hold=1;
  z.yellow[marker]=0;
  const defender=z.agents.find(a=>a.id===marker);
  if(defender)defender.vy=-6.6;
  return m;
}})));
verifyFrames(approach);
}
assert(approach.auditEntries!.some(e=>e.summary==='Carrinho'),'Carrinho espontâneo');
for (const outcome of ['fora','bloqueado','defesa']) assert(live.auditEntries!.some(e=>e.outcome===outcome),outcome);
for(const key of ['standing-control','slide-control','slide-loose','save-control']) assert(seen.has(key),key);
console.log(`OK: ${touches} contatos conferidos, ao vivo e replay 3D. ${[...seen].join(', ')}`);
