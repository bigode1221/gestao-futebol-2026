import assert from 'node:assert/strict';
import {createNewGameSave,getNextUserFixture} from '../src/engine/seasonEngine';
import {createLiveMatch,stepMatchMinute,type MatchMicroStep} from '../src/engine/matchEngine';
import {GoalReplayArchive} from '../src/engine/goalReplay';
import {MatchActors,matchLooks,readMatchScene} from '../src/engine/venue/actors';
import {color,Mesh,type V3} from '../src/engine/venue/mesh';
import {limbs} from '../src/engine/venue/rig';

// Um minuto, com o mesmo passe reproduzido quadro a quadro e no arquivo compacto.
const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=getNextUserFixture(save)!;
const club=(id:string)=>save.clubs.find(c=>c.id===id)!;
const match=createLiveMatch(fixture,club(fixture.homeClubId),club(fixture.awayClubId),{save,userClubId:save.userClubId});
match.rngSeed=29;
stepMatchMinute(match,save.userClubId);
const frames=match.microSteps,looks=matchLooks(match),actors=new MatchActors();
const read=(cursor:number,clip=frames)=>readMatchScene(match,{frames:clip,cursor},looks);
const gap=(a:V3,b:V3)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function contact(i:number,id:string,foot:number){
  const scene=read(i);
  scene.people=scene.people.filter(p=>p.id===id);
  const pose=actors.prepare(scene,color('#990033'),color('#006633'),looks,new Mesh(),'day').athletes[0].pose;
  assert(pose.every(Number.isFinite));
  const joint=limbs.find(l=>l.side===foot)!.toe*16+12;
  const distance=gap(scene.ball,[pose[joint],pose[joint+1],pose[joint+2]]);
  assert(distance>.07&&distance<.175,'Contato a '+distance+' m no quadro '+i);
}
let passes=0,touches=0,peak=0;
for(const [i,frame] of frames.entries()){
  if(frame.passKick){
    assert(!frame.strike&&!frame.throwMotion&&!frame.goalKick);
    contact(i,frame.passKick.id,frame.passKick.foot);
    passes++;
  }
  if(!frame.reception)continue;
  assert(frame.ballCarrierId&&!frame.ballFlight&&!frame.ballRestart&&!frame.strike);
  const id=frame.ballCarrierId;
  const scene=read(i),p=scene.people.find(p=>p.id===id)!;
  assert.equal(p.receive?.weight,1);
  assert.equal(p.kick,0);
  if(p.receive.height<=.62)contact(i,id,p.receive.foot);
  if(i===0||i===frames.length-1)continue;
  touches++;
  const before=read(i-.4).people.find(p=>p.id===id)!;
  const after=read(i+.4).people.find(p=>p.id===id)!;
  assert(before.receive!.pull<after.receive!.pull);
  let last=read(i-1).ball;
  for(let j=-29;j<=30;j++){
    const at=read(i+j/30).ball;
    peak=Math.max(peak,gap(last,at));last=at;
  }
  for(const t of [i,i+1]){
    assert(gap(read(t-1e-5).ball,read(t).ball)<.001);
    assert(gap(read(t+1e-5).ball,read(t).ball)<.001);
  }
}
assert(touches>1&&passes>1&&peak<.25);
const index=frames.findIndex(f=>f.reception);
const who=frames[index].ballCarrierId!;
match.marks=[{kind:'switch',side:'home',player:who,minute:match.minute,frame:index,path:[]}];
const archive=new GoalReplayArchive();
archive.ingest(match);
const replay=archive.tactical[0].frames;
for(const t of [index-.5,index,index+.5]){
  assert.deepEqual(read(t,replay).ball,read(t).ball);
  assert.deepEqual(read(t,replay).people.find(p=>p.id===who)?.receive,read(t).people.find(p=>p.id===who)?.receive);
}
// Receber na direção oposta no segundo tempo deve preservar o pé e a altura.
const rotate=(f:MatchMicroStep):MatchMicroStep=>({...f,minuteAtFrame:46,clockAtFrame:undefined,
  ballX:100-f.ballX,ballY:100-f.ballY,dots:f.dots.map(p=>({...p,x:100-p.x,y:100-p.y}))});
const rotated=replay.map(rotate);
for(const t of [index-.25,index,index+.25]){
  const [x,y,z]=read(t).ball;
  assert(gap([-x,y,-z],read(t,rotated).ball)<1e-5);
}
console.log({passes,touches,peak});
// Uma bola alta chega ao corpo e desce antes da segunda passada.
const high=replay.map((f,i)=>i===index ? {...f,reception:{...f.reception!,height:1.04}}:f);
const chest=read(index,high);
assert(chest.people.find(p=>p.id===who)!.receive!.height>.62);
assert(Math.abs(chest.ball[1]-1.19)<1e-6);
assert(read(index+.6,high).ball[1]<chest.ball[1]);
assert.deepEqual(read(index+1,high).ball,read(index+1).ball);
