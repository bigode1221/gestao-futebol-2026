import assert from 'node:assert/strict';
import {trick,finishMove,scissors,headed,type Gesture} from '../src/engine/technique';
import {previewPlays} from '../src/engine/venue/preview';
import {readMatchScene,matchLooks,MatchActors} from '../src/engine/venue/actors';
import {Mesh,color} from '../src/engine/venue/mesh';
import {limbs,HEAD} from '../src/engine/venue/rig';
const high={overall:88,skill:18,balance:17,energy:95,wet:0};
const low={...high,overall:49,skill:7,balance:8};
const moves=new Set(Array.from({length:100},(_,i)=>trick(high,8,true,i/100)));
assert.equal(moves.size,8);
assert(!scissors(finishMove(low,1.2,4,-1,true,.12)));
assert(!scissors(finishMove(high,1.2,1,-1,true,.12)));
assert(!scissors(finishMove({...high,wet:1,energy:20},1.2,4,-1,true,.12)));
assert.notEqual(trick(low,9,true,.999),'lambreta');
const {match,clips}=await previewPlays();
const frames=clips.find(c=>c.finishType==='cabeça')!.frames;
const i=frames.findIndex(f=>f.ballAction?.kind==='header');
const player=frames[i].ballAction!.playerId;
const actors=new MatchActors(),looks=matchLooks(match);
const pose=(move:Gesture['move'],t:number,height?:number)=>{
 const f=structuredClone(frames);
 const technique={move,id:player,age:0,duration:1,foot:1 as const};
 if(height!==undefined){
   f[i].technique=technique;
   f[i].ballHeight=height;
   f[i].ballAction=move==='chapa'?undefined:{kind:headed(move)?'header':'volley',playerId:player};
 }else{
   for(const frame of f){
     frame.technique=undefined;frame.ballAction=undefined;frame.strike=undefined;
     frame.ballCarrierId=player;
   }
   f[i].technique={...technique,age:t};t=0;
 }
 const scene=readMatchScene(match,{frames:f,cursor:i+t*4},looks);
 scene.people=scene.people.filter(p=>p.id===player);
 const result=actors.prepare(scene,color('#cc0011'),color('#11aabb'),looks,new Mesh(),'day').athletes[0].pose.slice();
 assert(result.every(Number.isFinite));
 const n=(headed(move)?HEAD:limbs[1].toe)*16+12;
 const gap=Math.hypot(...scene.ball.map((a,j)=>a-result[n+j]));
 return {result,gap};
};
const poses=new Set<string>();
for(const move of moves){
 const {result}=pose(move,.33);
 poses.add(JSON.stringify(result));
 assert.deepEqual(result,pose(move,.33).result);
 assert.notDeepEqual(result,pose(move,.78).result);
}
assert.equal(poses.size,moves.size);
const types=new Set();
for(const [height,face,roll] of [[.08,1,.9],[.53,1,.8],[.92,1,.8],[.93,1,.1],[1.25,-1,.1],[1.2,0,.1],[1.75,1,.1],[1.75,1,.52],[1.75,1,.9]]){
 const move=finishMove(high,height,4,face,true,roll);
 types.add(move);
 const {result,gap}=pose(move,0,height);
 console.log(move,gap);
 assert(gap<(headed(move)?.62:.32));
 assert.deepEqual(result,pose(move,0,height).result);
 assert.notDeepEqual(result,pose(move,-.23,height).result);
 assert.notDeepEqual(result,pose(move,.31,height).result);
}
assert.equal(types.size,9);
