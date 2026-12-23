import assert from 'node:assert/strict';
import { createNewGameSave,getNextUserFixture } from '../src/engine/seasonEngine';
import { createLiveMatch,stepMatchMinute,type MatchMicroStep } from '../src/engine/matchEngine';
import { broadcastCue } from '../src/engine/matchTiming';
import { MatchActors,matchLooks,readMatchScene } from '../src/engine/venue/actors';
import { gaitAt,limbAt } from '../src/engine/venue/locomotion';
import { Mesh,color } from '../src/engine/venue/mesh';
import { drawGoalNets,netDepth } from '../src/engine/venue/net';
import { ballShadow } from '../src/engine/venue/shadows';
import { BALL_REST_Y,TURF_Y } from '../src/engine/venue/scale';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=getNextUserFixture(save)!;
const club=(id:string)=>save.clubs.find(c=>c.id===id)!;
const match=createLiveMatch(fixture,club(fixture.homeClubId),club(fixture.awayClubId),{userClubId:save.userClubId});
match.rngSeed=5;
stepMatchMinute(match,save.userClubId);
const looks=matchLooks(match);
const read=(frames:MatchMicroStep[],cursor:number)=>readMatchScene(match,{frames,cursor},looks);
const live=match.microSteps,players=new Map<string,Set<string>>();
for(let i=0;i<live.length-1;i++){
  for(const p of read(live,i+.5).people){
    if(p.team==='official'||p.keeper||p.speed<.75)continue;
    const gait=gaitAt(p.speed,p.step,1);
    const seen=players.get(p.id)??new Set<string>();
    if(gait.run===1)seen.add('corrida');
    if(gait.jog===1&&gait.run===0)seen.add('trote');
    if(gait.jog===0)seen.add('caminhada');
    players.set(p.id,seen);
  }
}
assert([...players.values()].some(seen=>seen.size===3),'Um mesmo atleta passa pelos três ritmos ao vivo');

const dot=live[0].dots.find(p=>p.slotIndex>0)!;
function running(speed:number){
  return Array.from({length:14},(_,i)=>({
    ballX:80,ballY:80,dots:[{...dot,x:50+speed*i*.25/1.05,y:50}],
  } as MatchMicroStep));
}
const actors=new MatchActors();
const pose=(frames:MatchMicroStep[],cursor:number)=>{
  const scene=read(frames,cursor);
  scene.people=scene.people.slice(0,1);
  const frame=actors.prepare(scene,color('#bb2436'),color('#ffffff'),looks,new Mesh(),'day');
  assert(frame.opaqueCount>0&&frame.opaqueCount*6<frame.dynamic.length);
  assert(frame.dynamic.every(Number.isFinite));
  return frame.athletes[0].pose.slice();
};
const resting=running(0);
assert.deepEqual(pose(resting,0),pose(resting,7.5));
let previousRate=0,previousLift=0,previousFlight=-1;
for(const speed of [1.4,3.3,6.7]){
  const frames=running(speed);
  const p=read(frames,1).people[0],q=read(frames,5).people[0];
  assert(Math.abs(p.speed-speed)<1e-5);
  assert(q.step-p.step>previousRate);
  previousRate=q.step-p.step;
  const start=pose(frames,1.8);
  assert.notDeepEqual(start,pose(frames,2.55));
  assert.deepEqual(start,pose(frames,1.8),'Pausa e retorno do replay não trocam a passada');
  let lift=0,flight=0;
  for(let i=0;i<120;i++){
    const gait=gaitAt(speed,i*Math.PI/60,1);
    const a=limbAt(gait,1),b=limbAt(gait,-1);
    assert(Math.abs(a.rise-limbAt(gaitAt(speed,i*Math.PI/60+Math.PI,1),-1).rise)<1e-7);
    lift=Math.max(lift,a.rise);
    // Elevar o calcanhar durante o impulso ainda deixa a ponta da chuteira apoiada.
    const clearance=(foot:typeof a)=>foot.rise+Math.min(0,.177*Math.sin(foot.toe-.07))+.013;
    if(Math.min(clearance(a),clearance(b))>.02)flight++;
  }
  assert.equal(flight===0,speed===1.4);
  assert(lift>previousLift&&flight>previousFlight);
  previousLift=lift;
  previousFlight=flight;
}
const accelerating=running(1);
for(let i=5;i<accelerating.length;i++)accelerating[i].dots[0].x=accelerating[4].dots[0].x+(i-4)*6*.25/1.05;
for(const i of [4,5]){
  const before=read(accelerating,i-.0001).people[0],after=read(accelerating,i+.0001).people[0];
  assert(Math.abs(before.step-after.step)<.001&&Math.abs(before.speed-after.speed)<.001);
}
console.log('OK caminhada, trote, corrida, aceleração, pausa e replay');

for(const side of [-1,1]){
  const goal=(power:number)=>({ballX:side>0?100:0,ballY:50,ballHeight:.9,dots:[],impact:{kind:'net',height:.9,power}} as MatchMicroStep);
  const frames=[resting[0],goal(30)];
  assert.equal(broadcastCue(frames,1,'normal',true)![0].ms,1050);
  assert.equal(broadcastCue(frames,1,'normal')![0].ms,760);
  const hard=read(frames,1.31),soft=read([resting[0],goal(21)],1.31);
  assert(hard.ball[0]*side>54.5&&hard.ball[0]*side>soft.ball[0]*side);
  const hit=hard.net!;
  assert.equal(netDepth(hit,TURF_Y,0),0);
  assert.equal(netDepth(hit,1.75,0),0);
  assert.equal(netDepth(hit,.9,3.66),0);
  assert(netDepth({...hit,age:.51},hit.y,hit.z)<0);
  assert.equal(read([{...goal(30),impact:{kind:'post',height:.9}},resting[1]],.31).net,undefined);
  const net=new Mesh();
  drawGoalNets(net,hit);
  assert(net.vertices.every(Number.isFinite));
  assert(net.vertices.some((value,i)=>i%6===0&&value*side>54.9));
}
const shadow=(light:'day'|'dusk'|'night',height:number)=>{
  const mesh=new Mesh();
  ballShadow(mesh,light,[0,height,0]);
  assert(mesh.vertices.every(Number.isFinite));
  return mesh.vertices.filter((_,i)=>i%6===0).reduce((a,b)=>a+b,0);
};
assert(shadow('dusk',2)>shadow('day',2)&&shadow('day',2)>shadow('night',2));
assert(shadow('day',2)>shadow('day',BALL_REST_Y));
console.log('OK sombras, rede nos dois gols, força, retorno e último quadro do minuto');
