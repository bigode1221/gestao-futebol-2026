import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch, type LiveMatchState} from '../src/engine/matchEngine';
import {playSpatialMinute} from '../src/engine/spatialMatch';
import {readMatchScene} from '../src/engine/venue/actors';
const s=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const f=s.fixtures[0], home=s.clubs.find(c=>c.id===f.homeClubId)!,away=s.clubs.find(c=>c.id===f.awayClubId)!;
import {broadcastCue} from '../src/engine/matchTiming';
import {broadcastCamera} from '../src/engine/venue/broadcast';
import {cameraMatrix,color,project} from '../src/engine/venue/mesh';
import {officials} from '../src/engine/venue/actors';
for(const x of [-52,52])for(const z of [-34,34])for(const aspect of [1.2,2.16]){
 const {eye,target,fov}=broadcastCamera([x,.15,z],aspect,0,null);
 for(const u of [z,-3.66,3.66])for(const y of [0,2.44]){
    const q=project(cameraMatrix(eye,target,aspect,fov),[Math.sign(x)*52.5,y,u],2,2)!;
    assert(q.x>0&&q.x<2&&q.y>0&&q.y<2);
 }
}
assert.equal(new Set(officials(color('#f2892c'),color('#ffc000')).map(c=>c.join())).size,3);
for(const side of ['home','away'] as const){
 const m=createLiveMatch(f,home,away,{userClubId:home.id});m.minute=1;
 const sign=side==='home'?1:-1;
 const cases=['post','bar','out','net'];
 playSpatialMinute(m,true,cases.map((kind,i)=>({frame:i*5,apply:m=>{
   const z=m.spatial!,x=sign>0?102:3,y=34+(kind==='post'?3.68:kind==='out'?5:3.56);
   for(const p of z.agents)p.x=52;
   z.ball={x,y,carrier:null,restart:null,restartSide:side,wait:0,flight:{kind:'shot',side,from:m.homePlayers[5].id,origin:{x,y},vx:sign*20,vy:0,z:kind==='bar'?2.48:0,vz:0,age:0,target:null,offside:false,goalRoll:1}};
   return m;
 }})));
 for(const [j,kind] of cases.entries()){
   const i=5*j+1,frames=m.microSteps,hit=frames[i];assert.equal(hit.impact?.kind,kind);
   const ball=readMatchScene(m,{frames,cursor:i+.9}).ball;
   if(j<2){
     assert(sign*ball[0]<52.5);
     for(const v of ['normal','rapido','ultra'] as const)assert.equal(broadcastCue(frames,i,v)?.[0].ms,1000);
   }else assert(sign*ball[0]>52.5);
 }
}
console.log('OK postes, travessão, rebote, gol, fora, 3 velocidades e 8 enquadramentos.');
