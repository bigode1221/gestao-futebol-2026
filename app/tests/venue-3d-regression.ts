import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createNewGameSave, getNextUserFixture } from '../src/engine/seasonEngine';
import { createLiveMatch, stepMatchMinute } from '../src/engine/matchEngine';
import { advanceCampusProjects, stadiumCapacity, startCampusProject } from '../src/engine/clubCampus';
import { venueMesh, venuePlan, venuePoints } from '../src/engine/venue/model';
import { actorMesh, matchLooks, readMatchScene } from '../src/engine/venue/actors';
import { cameraMatrix, color, project } from '../src/engine/venue/mesh';
import { cityMotion } from '../src/engine/venue/city';
import { Mesh } from '../src/engine/venue/mesh';
import { statureScale } from '../src/engine/venue/athlete';
import { playerLook } from '../src/engine/playerLook';

const save=createNewGameSave({managerName:'Teste 3D',managerNationality:'Brasil',userClubId:''});
const fixture=getNextUserFixture(save)!;
const home=save.clubs.find(c=>c.id===fixture.homeClubId)!;
const away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
const build=save.clubs.find(c=>c.id===save.userClubId)!;
build.budgetMillions=100;
const digest=(mesh:Float32Array)=>createHash('sha256').update(new Uint8Array(mesh.buffer)).digest('hex');
const plan=venuePlan(build);
const original=venueMesh(plan,'day',75);
assert(original.length>5000&&original.length/18<60000, `Modelo base ${original.length/6} vértices`);
assert(Array.from(original).every(Number.isFinite));
assert.notEqual(digest(original),digest(venueMesh(plan,'night',75)));

for(const key of ['north','south','east','west','roof','lighting','pitch','hospitality'] as const){
  const result=startCampusProject(save,build.id,key);
  assert(result.ok);
  const club=result.save.clubs.find(c=>c.id===build.id)!;
  assert.equal(venuePlan(club).projects[key].level,0);
  const work=venueMesh(venuePlan(club),'day',75);
  assert.notEqual(digest(work),digest(original),`${key} work visible`);
  advanceCampusProjects(club);
  assert(venuePlan(club).projects[key].progress>0);
  while(venuePlan(club).projects[key].remaining)advanceCampusProjects(club);
  assert.equal(venuePlan(club).projects[key].level,1);
  assert.notEqual(digest(venueMesh(venuePlan(club),'day',75)),digest(work),`${key} completed geometry`);
  const clubList=result.save.clubs;
  const match=createLiveMatch(fixture,clubList.find(c=>c.id===home.id)!,clubList.find(c=>c.id===away.id)!);
  if(club.id===home.id){
    assert.deepEqual(match.venue,venuePlan(club));
    assert.equal(match.venue!.capacity,stadiumCapacity(club));
    assert.equal(digest(venueMesh(match.venue!,'day',75)),digest(venueMesh(venuePlan(club),'day',75)));
  }
}
for(const facility of Object.keys(build.facilities) as (keyof typeof build.facilities)[]){
  const changed=structuredClone(build);
  changed.facilities[facility].level=changed.facilities[facility].level===5?4:changed.facilities[facility].level+1;
  assert.notEqual(digest(original),digest(venueMesh(venuePlan(changed),'day',75)),`Evolução visível de ${facility}`);
}
assert.equal(venuePoints(plan).length,7);
const street=new Mesh(),after=new Mesh();
cityMotion(street,0,'day');cityMotion(after,1.35,'day');
assert.notEqual(digest(street.floats()),digest(after.floats()));
assert.equal(street.vertices.length,after.vertices.length);
assert(street.vertices.length/18<5400);

const match=createLiveMatch(fixture,home,away,{userClubId:save.userClubId});
stepMatchMinute(match,save.userClubId);
const frames=match.microSteps;
assert(frames.some(f=>f.referee));
const at=readMatchScene(match,{frames,cursor:26});
const next=readMatchScene(match,{frames,cursor:27});
assert.equal(at.people.length,frames[26].dots.length+3);
assert(at.people.some(p=>p.id==='assistant-north')&&at.people.some(p=>p.id==='assistant-south'));
assert(at.people.some((p,i)=>Math.hypot(p.x-next.people[i].x,p.z-next.people[i].z)>.001));
for(const dot of frames[26].dots){
  const p=at.people.find(x=>x.id===dot.playerId)!;
  // Apenas a pose visual é deslocada para separar atletas em contato.
  const shift=Math.hypot(p.x-(dot.x-50)*1.05,p.z-(dot.y-50)*.68);
  assert(shift <= (p.carrier ? 0 : 1.18), 'Deslocamento visual excessivo');
  const isolated=readMatchScene(match,{frames:[{...frames[26],dots:[dot]}],cursor:0}).people[0];
  assert.equal(isolated.x,(dot.x-50)*1.05);
  assert.equal(isolated.z,(dot.y-50)*.68);
  assert.equal(p.number,dot.shirtNumber);
}
// Em voo a amostra é exata. No domínio a referência é a chuteira (desde a 0.42).
const flight=frames.findIndex(f=>f.ballFlight&&!f.strike&&!f.passKick&&!f.goalKick&&!f.impact);
assert(flight>=0);
assert.equal(readMatchScene(match,{frames,cursor:flight}).ball[0],(frames[flight].ballX-50)*1.05);
const touch=frames[26].reception;
if(touch){
  const receiver=at.people.find(p=>p.carrier)!;
  const scale=statureScale(matchLooks(match).get(receiver.id)!);
  const foot=receiver.receive!.foot;
  assert.equal(foot,touch.foot);
  const dot=frames[26].dots.find(p=>p.playerId===receiver.id)!;
  const yaw=(dot.team==='home'?0:Math.PI)+foot*Math.min(1.22,Math.max(0,Math.abs(touch.angle)-.28));
  const dx=(at.ball[0]-(dot.x-50)*1.05)/scale,dz=(at.ball[2]-(dot.y-50)*.68)/scale;
  assert(Math.abs(dx*Math.cos(yaw)+dz*Math.sin(yaw)-.485)<1e-8);
  assert(Math.abs(dz*Math.cos(yaw)-dx*Math.sin(yaw)-.15*foot)<1e-8);
}else assert.equal(at.ball[0],(frames[26].ballX-50)*1.05);
assert(frames.some((f,i)=>i>0&&f.ballFlight&&!f.ballCarrierId&&frames[i-1].ballCarrierId));
const review=readMatchScene(match,{frames:[{...frames[26],banner:{id:1,kind:'goal',title:'VAR · Revisão',subtitle:'',accentColor:'#ff0'}}],cursor:0});
assert(review.reviewing);
const athletes=actorMesh(at,color(match.homeColor),color(match.awayColor),matchLooks(match));
assert(athletes.every(Number.isFinite) && athletes.length/18<65000);
assert.notEqual(digest(actorMesh(at,color(match.homeColor),color(match.awayColor),matchLooks(match))),
  digest(actorMesh(next,color(match.homeColor),color(match.awayColor),matchLooks(match))));
assert.equal(matchLooks(match).get(home.players[0].id)!.skin,playerLook(home.players[0]).skin);
const camera=cameraMatrix([15,70,78],[0,0,0],844/390,49);
const center=project(camera,[0,0,0],844,390)!;
assert(Math.abs(center.x-422)<.01&&Math.abs(center.y-195)<.01);
assert.equal(project(camera,[25,120,130],844,390),null);

const full=structuredClone(build);
for(const p of Object.values(full.facilities))p.level=5;
for(const key of ['north','south','east','west','roof','lighting','pitch','hospitality'] as const)full.campus={...full.campus,[key]:{level:3,remaining:0}};
const triangles=venueMesh(venuePlan(full),'night',100).length/18;
assert(triangles<80000, `Arena completa ${triangles} triângulos`);
console.log(JSON.stringify({checks:'PASS', triangles, campusFacilities:7, projects:8, officials:3, frames:frames.length}));
