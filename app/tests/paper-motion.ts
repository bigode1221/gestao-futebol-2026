import assert from 'node:assert/strict';
import { MatchActors, matchLooks, readMatchScene, celebrate, type Person } from '../src/engine/venue/actors';
import { athleteModel, fallback } from '../src/engine/venue/athlete';
import { Mesh,color,type V3 } from '../src/engine/venue/mesh';
import { previewPlays } from '../src/engine/venue/preview';
import { bakePose, EYES, HEAD, MOUTH, limbs, STRIDE } from '../src/engine/venue/rig';
import { paperStride,paperFoot } from '../src/engine/venue/paperMotion';
import { paperCadence } from '../src/engine/venue/locomotion';

const joint=(pose:Float32Array,n:number)=>Array.from(pose.subarray(n*16+12,n*16+15)) as V3;
const gap=(a:V3,b:V3)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const home=color('#dc2626'),away=color('#ca8a04');
const actors=new MatchActors();
let rate=0,lift=0;
for(const speed of [1.4,3.3,6.7]){
  let highest=0;
  assert(paperCadence(speed)>rate);
  rate=paperCadence(speed);
  for(let i=0;i<120;i++){
    const step=i*Math.PI/60;
    const stride=paperStride(speed,step,1,1),leg=paperFoot(stride,1);
    const opposite=paperFoot(paperStride(speed,step+Math.PI,1,1),-1);
    assert(Math.abs(leg.reach-opposite.reach)<1e-6);
    highest=Math.max(highest,leg.rise);
    if(stride.phase<stride.stance-.001){
      const next=paperFoot(paperStride(speed,step+rate*2*Math.PI*.0001,1,1),1);
      assert(Math.abs((leg.reach-next.reach)/.0001-speed)<1e-5,'A sola escorregou');
    }
  }
  assert(highest>lift);
  lift=highest;
}
async function check(){
  const {match,clips}=await previewPlays();
  const looks=matchLooks(match);
  assert(clips.some(c=>c.id==='slide')&&clips.some(c=>c.id==='standing'));
  for(const clip of clips){
    const {frames}=clip;
    const at=(cursor:number)=>readMatchScene(match,{cursor,frames},looks);
    const action=clip.id==='throw'?'throw':clip.finishType==='cabeça'?'header':undefined;
    const index=frames.findIndex(f=>action?f.ballAction?.kind===action:
      f.dots.some(d=>d.intervention?.kind===clip.id&&d.intervention.time===0));
    assert(index>=0);
    const player=frames[index].ballAction?.playerId??clip.scorerId;
    function read(t:number){
      const scene=at(t);
      scene.people=scene.people.filter(p=>p.id===player);
      const a=actors.prepare(scene,home,away,looks,new Mesh(),'day').athletes[0];
      assert(a.appearance.paper&&a.pose.every(Number.isFinite));
      return {ball:scene.ball,pose:a.pose.slice()};
    }
    const {ball,pose}=read(index);
    const before=read(index-.73),after=read(index+.75);
    assert.notDeepEqual(before.pose,pose);
    assert.notDeepEqual(after.pose,pose);
    assert.deepEqual(pose,read(index).pose,'O replay mudou ao voltar');
    if(action==='throw'){
      assert(gap(joint(pose,limbs[1].hand),ball)<.15);
    }else if(action==='header'){
      const d=gap(joint(pose,HEAD),ball);
      assert(d>.33&&d<.59,'Contato da testa');
    }else{
      const foot=frames[index].dots.find(d=>d.playerId===player)!.intervention!.foot??1;
      assert(gap(joint(pose,limbs.find(l=>l.side===foot)!.toe),ball)<.22,'Contato da chuteira');
      const down=joint(pose,0)[1];
      assert(clip.id==='slide'?down<.3:down>.3);
      assert(joint(read(index+4).pose,0)[1]>down);
    }
  }
  const goal=clips.find(c=>c.finishType==='cabeça')!;
  const scene=readMatchScene(match,{frames:goal.frames,cursor:3},looks);
  assert(celebrate(scene,{goal,elapsed:2.67},1.7));
  assert(scene.people.length>=3&&scene.people[0].lift!>.7);
  const base:Person={id:'teste',x:0,z:0,team:'home',number:15,speed:0,step:0,dx:1,dz:0};
  const target:V3=[.83,.16,0];
  const pose=(extra:Partial<Person>)=>{
    const f=actors.prepare({...scene,ball:target,people:[{...base,...extra}]},home,away,looks,new Mesh(),'day');
    const a=f.athletes[0];
    assert(a.appearance.paper&&a.pose.every(Number.isFinite));
    return a.pose.slice();
  };
  const rest=pose({});
  for(const kind of ['call','appeal','miss'] as const){
    const active=pose({gesture:{kind,amount:1}});
    assert(gap(joint(active,limbs[1].hand),joint(rest,limbs[1].hand))>.25);
    assert.notEqual(active[MOUTH*16+5],rest[MOUTH*16+5]);
  }
  for(const kind of ['save','smother'] as const){
    const active=pose({keeper:true,action:{kind,at:{x:53.33,y:34},strength:1,time:0,result:'control'}});
    for(const l of limbs)assert(gap(joint(active,l.hand),target)<.16);
  }
  const overhead=pose({overhead:{y:2.04,reach:.44,strength:1}});
  for(const l of limbs)assert(joint(overhead,l.hand)[1]>1.95);
  assert(joint(pose({volley:1,kick:1}),limbs[1].toe)[1]>.64);
  assert(joint(pose({lift:1,jump:.35}),0)[1]>joint(rest,0)[1]+.32);
  for(const detail of ['far','medium','near','close'] as const){
    const data=athleteModel({paper:true,detail,number:15,look:fallback,kit:home,captain:true,keeper:false,official:false});
    const ids=new Set<number>();
    for(let i=6;i<data.length;i+=STRIDE)ids.add(data[i]);
    assert(ids.has(HEAD)&&ids.has(EYES)&&ids.has(MOUTH));
    const out=new Float32Array(data.length/STRIDE*6);
    bakePose(out,data,rest,0);
    assert(out.every(Number.isFinite));
  }
  console.log('OK recorte 3D, ritmos, contatos, goleiro, gestos, comemoração, distância e replay');
}
check().catch(e=>{console.error(e);process.exitCode=1;});
