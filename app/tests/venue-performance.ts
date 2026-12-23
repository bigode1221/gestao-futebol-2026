// Medição local do trabalho de preparação do quadro. Não inclui o tempo de GPU.
import assert from 'node:assert/strict';
import { createNewGameSave, getNextUserFixture } from '../src/engine/seasonEngine';
import { createLiveMatch, stepMatchMinute } from '../src/engine/matchEngine';
import { detailForHeight, MatchActors, matchLooks, readMatchScene } from '../src/engine/venue/actors';
import { athleteModel, modelKey } from '../src/engine/venue/athlete';
import { CROWD_LIMIT, CrowdSelection, frontSeats, supporterModel } from '../src/engine/venue/crowd';
import { broadcastCamera } from '../src/engine/venue/broadcast';
import { Mesh, cameraMatrix, color } from '../src/engine/venue/mesh';
import { venueMesh, venuePlan } from '../src/engine/venue/model';
import { BONE_COUNT, STRIDE, bakePose } from '../src/engine/venue/rig';
import { ModelCache } from '../src/engine/venue/skinning';
import { flags } from '../src/engine/venue/supporters';
import { coaches } from '../src/engine/venue/touchline';
import { Frustum, drawVisible, partitionWorld } from '../src/engine/venue/visibility';

const save=createNewGameSave({managerName:'Teste 3D',managerNationality:'Brasil',userClubId:''});
const fixture=getNextUserFixture(save)!;
const home=save.clubs.find(c=>c.id===fixture.homeClubId)!;
const away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
const match=createLiveMatch(fixture,home,away,{userClubId:save.userClubId});
match.rngSeed=5;
const plan=match.venue??venuePlan(home),light=match.venueLight??'day';
const world=venueMesh(plan,light,100,true);
const {data,sectors}=partitionWorld(world);
assert.equal(data.length,world.length);
assert.equal(sectors.reduce((n,s)=>n+s.count,0),world.length/6);
for(const s of sectors){
  assert.equal(s.count%3,0);
  for(let i=s.first*6;i<(s.first+s.count)*6;i+=6){
    assert(Math.abs(s.x-data[i])<=s.rx+1e-5);
    assert(Math.abs(s.y-data[i+1])<=s.ry+1e-5);
    assert(Math.abs(s.z-data[i+2])<=s.rz+1e-5);
  }
}
const aspect=844/390;
const arena=new Frustum(cameraMatrix([15,70,78],[0,0,0],aspect,49));
assert(arena.intersects(0,1,0,1,1,1));
assert(!arena.intersects(0,150,160,2,2,2));
assert.equal(detailForHeight(20,'far'),'far');
assert.equal(detailForHeight(20,'medium'),'medium');
assert.equal(detailForHeight(42,'near'),'near');
assert.equal(detailForHeight(42,'medium'),'medium');
assert.equal(detailForHeight(81,'near'),'near');
assert.equal(detailForHeight(81,'close'),'close');

const seats=frontSeats(world);
assert(seats.length>CROWD_LIMIT);
assert.equal(frontSeats(venueMesh(plan,light,0,true)).length,0);
const crowd=new CrowdSelection(seats);
const modelTris=Array.from({length:16},(_,k)=>{
  const model=supporterModel(k<8?plan.primary:match.awayColor,k%8);
  assert(model.every(Number.isFinite)&&model.length%18===0);
  return model.length/18;
});
for(const [x,z,awaySection] of [[0,-39,false],[58,0,true]] as const){
  const view=new Frustum(cameraMatrix([x*.66,3,z*.66],[x,2,z],aspect,38));
  const threshold=crowd.select(view,390);
  const count=crowd.counts.reduce((n,c)=>n+c,0);
  assert(count>0&&count<=CROWD_LIMIT);
  assert(crowd.counts.slice(awaySection?8:0,awaySection?16:8).some(Boolean));
  const m=view.matrix;
  const replaced=seats.filter(({x,y,z,seed})=>view.intersects(x,y+1.34,z,.93,1.5,.93)
    &&m[3]*x+m[7]*y+m[11]*z+m[15]+seed*.67<threshold);
  assert.equal(replaced.length,count);
}
crowd.select(arena,390);
assert.equal(crowd.counts.reduce((n,c)=>n+c,0),0);


const homeColor=color(match.homeColor),awayColor=color(match.awayColor),looks=matchLooks(match);

function checkAnimation(scene:ReturnType<typeof readMatchScene>){
  const squad=new MatchActors();
  const person={...scene.people[2],x:0,z:0,dx:1,dz:0,step:0,speed:5};
  const sample=(distance:number)=>{
    const view=new Frustum(cameraMatrix([0,1,distance],[0,1,0],aspect,49));
    return squad.prepare({...scene,people:[person]},homeColor,awayColor,looks,new Mesh(),light,view).athletes;
  };
  const initial=sample(10)[0];
  const firstPose=initial.pose.slice();
  person.step=1;
  const moved=sample(10)[0];
  assert.equal(initial.key,moved.key);
  assert.equal(initial.pose,moved.pose,'Reutiliza a memória dos ossos');
  assert.notDeepEqual(firstPose,moved.pose,'O passo muda a pose');
  assert.equal(moved.appearance.detail,'near');
  assert.equal(sample(5)[0].appearance.detail,'close');
  assert.equal(sample(30)[0].appearance.detail,'medium');
  assert.equal(sample(100)[0].appearance.detail,'far');
  person.x=90;
  assert.equal(sample(10).length,0,'Atleta fora do enquadramento');
}

function runView(){
  let builds=0,releases=0,requests=0;
  const cache=new ModelCache(model=>{
    builds++;
    assert.equal(model.length%(3*STRIDE),0);
    return model.length/(3*STRIDE);
  },()=>releases++);
  const squad=new MatchActors();
  const samples:{triangles:number;staticCount:number;bytes:number;ms:number}[]=[];
  function measure(scene:ReturnType<typeof readMatchScene>,view:Frustum){
    const start=performance.now();
    let staticCount=0;
    drawVisible(sectors,view,(_,count)=>staticCount+=count/3);
    const extras=new Mesh();
    flags(extras,scene.time,0,plan.primary,match.awayColor,100,view);
    coaches(extras,scene.ball,scene.time,homeColor,awayColor,view);
    const frame=squad.prepare(scene,homeColor,awayColor,looks,extras,light,view,390);
    let triangles=staticCount+frame.dynamic.length/18,bytes=frame.dynamic.byteLength;
    crowd.select(view,390);
    for(let i=0;i<16;i++){
      triangles+=crowd.counts[i]*modelTris[i];
      bytes+=crowd.counts[i]*16;
    }
    for(const actor of frame.athletes){
      requests++;
      triangles+=cache.get(actor);
      bytes+=actor.pose.byteLength;
    }
    samples.push({triangles,staticCount,bytes,ms:performance.now()-start});
    assert(frame.dynamic.every(Number.isFinite));
    for(const actor of frame.athletes){
      assert.equal(actor.pose.length,16*BONE_COUNT);
      assert(actor.pose.every(Number.isFinite));
    }
    if(samples.length===1){
      const actor=frame.athletes[0];
      const first=builds;
      cache.get(actor);
      assert.equal(first,builds);
      assert.notEqual(modelKey({...actor.appearance,captain:!actor.appearance.captain}),actor.key);
      assert.notEqual(modelKey({...actor.appearance,number:99+(actor.appearance.number??0)}),actor.key);
      const counts=(['far','medium','near','close'] as const).map(detail=>{
        const model=athleteModel({...actor.appearance,detail});
        const transformed=new Float32Array(model.length/STRIDE*6);
        assert.equal(bakePose(transformed,model,actor.pose,0),transformed.length);
        assert(transformed.every(Number.isFinite));
        return model.length;
      });
      assert(counts[0]<counts[1]&&counts[1]<counts[2]&&counts[2]<counts[3]);
      assert(counts[3]/(3*STRIDE)>7500);
      assert(counts[3]/(3*STRIDE)<10500);
    }
  }
  function report(){
    const mean=(field:keyof typeof samples[number])=>Math.round(samples.reduce((sum,s)=>sum+s[field],0)/samples.length);
    const ms=samples.map(s=>s.ms).sort((a,b)=>a-b);
    assert(mean('staticCount')<world.length/18);
    assert(builds<requests/4);
    cache.dispose();
    assert.equal(releases,builds);
    return {frames:samples.length,triangles:mean('triangles'),world:mean('staticCount'),dynamicBytes:mean('bytes'),
      builds,requests,medianMs:+ms[Math.floor(ms.length*.5)].toFixed(2),p95Ms:+ms[Math.floor(ms.length*.95)].toFixed(2)};
  }
  return {measure,report};
}
const tv=runView(),wide=runView();
for(let minute=0;minute<6;minute++){
  stepMatchMinute(match,save.userClubId);
  const frames=match.microSteps;
  for(let cursor=0;cursor<frames.length;cursor+=Math.ceil(frames.length/10)){
    const scene=readMatchScene(match,{frames,cursor},looks);
    if(!minute&&!cursor)checkAnimation(scene);
    const cam=broadcastCamera(scene.ball,aspect,minute*100+cursor,null,scene.danger);
    tv.measure(scene,new Frustum(cameraMatrix(cam.eye,cam.target,aspect,cam.fov)));
    wide.measure(scene,arena);
  }
}
console.log({fullWorld:world.length/18,tv:tv.report(),arena:wide.report()});
