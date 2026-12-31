import assert from 'node:assert/strict';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { createLiveMatch, stepMatchMinute, type LiveMatchState } from '../src/engine/matchEngine';
import { freeKickPlan } from '../src/engine/restarts';
import { playSpatialMinute } from '../src/engine/spatialMatch';
import { broadcastCue, MATCH_TIMING, type SpeedMode } from '../src/engine/matchTiming';
import { GoalReplayArchive } from '../src/engine/goalReplay';
import { actorMesh, matchLooks, readMatchScene } from '../src/engine/venue/actors';
import { color } from '../src/engine/venue/mesh';
import { createSeededRng, rollD100 } from '../src/engine/playChain';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const f=save.fixtures[0],home=save.clubs.find(c=>c.id===f.homeClubId)!,away=save.clubs.find(c=>c.id===f.awayClubId)!;
const match=()=>createLiveMatch(f,home,away,{userClubId:home.id});
const modes:SpeedMode[]=['normal','rapido','ultra'];
const slot=(macro:string,i=0)=>home.tactic.slots.filter(v=>v.macroHint===macro)[i].playerId!;
const striker=slot('ATA'),mid=slot('MEI'),back=slot('DEF'),cross=slot('MEI',1),keeper=slot('GOL');
function position(s:LiveMatchState,id:string,x:number,y:number) {
  Object.assign(s.spatial!.agents.find(a=>a.id===id)!,{x,y,vx:0,vy:0});
}
for (const [x,y,plan,taker,action] of [
  [8,35,'simple',back,'pass'],[4,30,'simple',keeper,'pass'],
  [47,39,'simple',mid,'pass'],[82,34,'direct',striker,'shot'],[84,8,'wide',cross,'cross'],
] as const) {
  assert.equal(freeKickPlan({x,y},1),plan);
  assert.equal(freeKickPlan({x:105-x,y:68-y},-1),plan);
  const s=match(),z=s.spatial!;
  s.homeTactic.setPieces.freeKickTakerId=striker;
  s.homeTactic.setPieces.cornerTakerId=cross;
  s.homePlayers.find(p=>p.id===striker)!.name='Alerrandro';
  for(const a of z.agents)position(s,a.id,60,59);
  position(s,striker,94,34);
  position(s,slot('DEF',1),x+10,y);
  position(s,taker,x-.45,y);
  z.ball={x,y,carrier:null,flight:null,restart:'free_kick',restartSide:'home',wait:.25};
  // Observar a primeira cobrança depois do preparo e da autorização.
  let released=0;
  playSpatialMinute(s,true,Array.from({length:72},(_,index)=>({frame:index+1,apply(state:LiveMatchState){
    const flight=state.spatial!.ball.flight;
    if(!flight||released)return state;
    released=index+1;
    assert.equal(flight.from,taker);
    assert.equal(flight.kind,action);
    if(plan==='simple') {
      assert.equal(flight.target,slot('DEF',1));
      assert(state.spatial!.agents.find(a=>a.id===striker)!.x>90);
    }
    if(plan==='wide')assert(flight.vz>0);
    if(plan==='direct')assert.equal(flight.finishType,'falta direta');
    return state;
  }})));
  assert(released && s.microSteps[released].ballFlight);
}

assert.equal(freeKickPlan({x:80,y:34},1),'direct');
assert.equal(freeKickPlan({x:79,y:34},1),'simple');
assert.equal(freeKickPlan({x:85,y:47},1),'wide');

const observed={normal:0,rapido:0,ultra:0};
for (const side of ['home','away'] as const) for(const line of [0,68]){
  const s=match(),z=s.spatial!, inward=line===0?1:-1;
  for(const a of z.agents)position(s,a.id,30,36);
  const taker=side==='home'?away.tactic.slots[2].playerId!:back;
  const runner=side==='home'?away.tactic.slots[3].playerId!:mid;
  position(s,taker,54,line+inward*2.4);
  position(s,runner,47,line+inward*9);
  const start={x:54,y:line+inward*.4};
  z.ball={...start,carrier:null,flight:{kind:'loose',side,from:side==='home'?striker:away.tactic.slots[1].playerId!,target:null,
    origin:start,vx:0,vy:-inward*9,z:0,vz:0,age:0,offside:false},restart:null,restartSide:side,wait:0};
  playSpatialMinute(s,true);
  const frames=s.microSteps;
  assert.equal(frames[1].ballY,line===0?0:100);
  assert.equal(frames[1].ownerTeamId,side==='home'?away.id:home.id);
  const i=frames.findIndex(v=>v.throwMotion?.phase==='release');
  assert(i>2);
  assert.equal(frames[i].throwMotion!.id,taker);
  assert.equal(frames[i-1].throwMotion!.phase,'ready');
  assert.equal(frames[i].ballHeight,1.94);
  const statsKey=side==='home'?'awayStats':'homeStats';
  const received=frames.slice(i+1).find(frame=>!frame.ballFlight);
  assert(received);
  assert.equal(frames[i][statsKey]!.throwIns,1);
  assert.equal(frames[i][statsKey]!.passesAttempted,0);
  assert.equal(received[statsKey]!.passesCompleted,0);
  assert.equal(received.individualMetrics![taker].passes,0);
  assert.equal(received.individualMetrics![taker].completed,0);
  assert(frames[i].ballFlight && frames[i+1].ballHeight!>0);
  assert((frames[i+1].ballY-frames[i].ballY)*inward>0);
  assert.notEqual(frames[i].dots.find(p=>p.playerId===runner)!.x,frames[1].dots.find(p=>p.playerId===runner)!.x);
  for(const mode of modes) {
    const cue=broadcastCue(frames,i,mode)!;
    assert.equal(cue[0].frame.throwMotion?.phase,'release');
    assert(cue[0].ms>=150);
    observed[mode]++;
  }
  const scene=readMatchScene(s,{frames,cursor:i-1});
  const actor=scene.people.find(p=>p.id===taker)!;
  assert.equal(actor.overhead?.strength,1);
  assert.equal(actor.kick,0);
  assert(Math.abs(actor.z)===34 && scene.ball[1]>2);
  assert(actorMesh(scene,color('#abcdef'),color('#fedcba'),matchLooks(s)).every(Number.isFinite));
  assert(z.telemetry.restarts!.outs>0 && z.telemetry.restarts!.throws>0);
  const replay=new GoalReplayArchive();
  replay.ingest({...s,events:[{type:'goal',teamId:home.id,minute:1,text:'Teste',zoneX:100,zoneY:50}],
    microSteps:frames.slice(i-2,i+1).map((v,j)=>({...v,eventCount:j===2?1:0}))});
  assert.deepEqual(replay.goals[0].frames.at(-1)!.throwMotion,frames[i].throwMotion);
}

// Replay the same pass with and without a glancing touch. The last
// player to touch it determines which team gets the throw-in.
function wingPass(roll:number) {
  const s=match(), z=s.spatial!;
  let seed=1;
  while(rollD100(createSeededRng(seed))!==roll) seed++;
  s.rngSeed=seed;
  for (const a of z.agents) position(s,a.id,40,34);
  const defender=away.tactic.slots[2].playerId!;
  position(s,defender,57,2);
  const origin={x:55,y:2};
  z.ball={...origin,carrier:null,restart:null,restartSide:'home',wait:0,flight:{
    kind:'pass',side:'home',from:mid,target:striker,origin,vx:18,vy:0,z:0,vz:0,age:0,offside:false,
  }};
  playSpatialMinute(s,true);
  const check=s.auditEntries!.find(e=>e.kind==='interception' && e.actorId===defender)!;
  assert.equal(check.roll,roll);
  return {s,defender,threshold:check.finalPct!};
}
const untouched=wingPass(100);
assert(!untouched.s.microSteps[1].dots.find(d=>d.playerId===untouched.defender)?.intervention);
const deflected=wingPass(Math.floor(untouched.threshold)+1);
const contact=deflected.s.microSteps[1];
assert.equal(contact.dots.find(d=>d.playerId===deflected.defender)?.intervention?.result,'loose');
const awarded=deflected.s.microSteps[2];
assert(awarded.ballRestart && awarded.phaseLabel==='Lateral');
assert.equal(awarded.ownerTeamId,home.id);
assert.equal(awarded.ballY,0);

for (const cancel of [false,true]){
  const s=match(),z=s.spatial!;
  // A revisão exige um incidente na linha. Usar o lado interno e externo da trave.
  s.rngSeed=41;
  for(const a of z.agents)position(s,a.id,49,11);
  const origin={x:103,y:34+(cancel?3.68:3.56)};
  z.ball={...origin,carrier:null,flight:{kind:'shot',side:'home',from:striker,target:null,origin,
    vx:24,vy:0,vz:0,z:0,age:0,offside:false,goalRoll:1},restart:null,restartSide:'home',wait:0};
  stepMatchMinute(s,home.id);
  const frames=s.microSteps, result=frames[1];
  const verdict=cancel?'anulado':'confirmado';
  assert.equal(result.banner?.review,verdict);
  assert.equal(s.events.find(e=>e.varOutcome)?.reason,result.banner?.subtitle);
  for (const mode of modes) {
    const [check,decision]=broadcastCue(frames,1,mode)!;
    assert(check.ms>=600 && decision.ms>=900);
    assert.equal(check.frame.banner!.title,'VAR EM ANÁLISE');
    assert.equal(check.frame.homeGoals,0);
    assert.equal(check.frame.eventCount,frames[0].eventCount);
    assert.equal(check.frame.logSeq,frames[0].logSeq);
    assert.equal(decision.frame.homeGoals,cancel?0:1);
    assert.equal(decision.frame.banner!.review,verdict);
    assert(!broadcastCue(frames,2,mode));
  }
  const archive=new GoalReplayArchive();
  archive.ingest({...s,microSteps:[frames[0],...frames.slice(0,2)]});
  assert.equal(archive.goals.length,cancel?0:1);
}
console.log('OK: faltas por setor, chute e cruzamento, laterais nos dois lados, VAR confirmado e anulado nas três velocidades.', observed);

// Follow a full match at the largest allowed render step. Ultra traverses
// multiple simulation frames per tick, so iterate the entire crossed interval.
const game=createLiveMatch({...f,id:f.id+'-benchmark-0'},home,away,{userClubId:home.id,showEngineAuditLog:false});
const shown={normal:0,rapido:0,ultra:0};
while(!game.finished && !game.needsPenalties){
  stepMatchMinute(game,home.id);
  const frames=game.microSteps;
  for(const mode of modes){
    const step=80*(frames.length-1)/MATCH_TIMING[mode].msPerMinute;
    for(let cursor=0;cursor<frames.length-1;){
      const end=Math.min(frames.length-1,cursor+step);
      let next=end;
      for(let i=Math.floor(cursor)+1;i<=Math.floor(end);i++){
        const cue=broadcastCue(frames,i,mode);
        if(!cue)continue;
        if(cue[0].frame.throwMotion?.phase==='release')shown[mode]++;
        next=i;
        break;
      }
      cursor=next;
    }
  }
}
const counts=game.spatial!.telemetry.restarts!;
assert(counts.throws>0 && counts.throws<=counts.outs);
assert.equal((game.homeStats.throwIns??0)+(game.awayStats.throwIns??0),counts.throws);
for(const mode of modes)assert.equal(shown[mode],counts.throws);
assert.equal(counts.goals-counts.cancelled,game.homeGoals+game.awayGoals);
assert.equal(counts.reviews,game.events.filter(e=>!!e.varOutcome).length);
console.log('Lateral na partida completa',counts.outs,counts.throws,shown);
