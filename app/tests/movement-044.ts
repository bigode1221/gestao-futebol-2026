import assert from 'node:assert/strict';
import {previewPlays} from '../src/engine/venue/preview';
import {matchLooks,readMatchScene,MatchActors} from '../src/engine/venue/actors';
import {Mesh,color} from '../src/engine/venue/mesh';
import {HEAD} from '../src/engine/venue/rig';
import {attackDirection} from '../src/engine/pitchOrientation';
import {sampleBall} from '../src/engine/ballPlayback';
import {actionFrameMs} from '../src/engine/matchTiming';
import type {MatchMicroStep} from '../src/engine/matchEngine';

const {match,clips}=await previewPlays(true);
const looks=matchLooks(match);
const read=(frames:MatchMicroStep[],cursor:number)=>readMatchScene(match,{frames,cursor},looks);
const actors=new MatchActors();
const kit=color('#4477ff');
const seen=new Set<string>();
for(const clip of clips){
  const frames=clip.frames;
  if(!['return','feint','save','slide'].includes(clip.id))continue;
  for(let i=1;i<frames.length-1;i++){
    const frame=frames[i],scene=read(frames,i);
    const p=scene.people.find(p=>p.id===clip.scorerId)!;
    if(p.technique&&p.technique.age>0)seen.add('feint');
    if(p.action?.kind==='slide'&&p.action.strength===1)seen.add('slide');
    if(p.shot&&frame.strike)seen.add('shot');
    if(scene.people.some(k=>k.keeper&&k.action?.kind==='save')){
      seen.add('save');
      const keeper=scene.people.find(k=>k.keeper&&k.action?.kind==='save')!;
      assert(keeper.dx*(keeper.team==='home'?1:-1)>0);
    }
    if(frame.reception){
      seen.add('reception');
      for(let j=0;j<=16;j++){
        const t=j/16,ball=read(frames,i-1+t).ball;
        const where=sampleBall(frames[i-1],frame,match,t);
        assert(Math.hypot(ball[0]-(where.x-50)*1.05,ball[2]-(where.y-50)*.68)<1e-7);
      }
    }
    if(frame.passKick&&frame.passKick.id===clip.scorerId&&clip.id==='return'){
      seen.add('return');
      // No recuo o quadril continua do lado de origem da bola.
      const k=frame.passKick;
      assert((scene.ball[0]-p.x)*k.dx+(scene.ball[2]-p.z)*k.dz<0);
      const who=(t:number)=>read(frames,i+t).people.find(p=>p.id===k.id)!;
      let prev=who(-1);
      for(let n=-15;n<=16;n++){
        const next=who(n/16);
        assert(Math.hypot(next.x-prev.x,next.z-prev.z)<.16);
        assert(next.dx*prev.dx+next.dz*prev.dz>Math.cos(.1));
        prev=next;
      }
      assert.deepEqual(who(0),p);
    }
  }
}
for(const key of ['return','reception','feint','slide','shot','save'])assert(seen.has(key),key);

// Mesmo com o ponto de contato atrás do goleiro, a defesa é de frente.
// Cobrir os dois sentidos e os replays anteriores ao registro da orientação.
for(const period of [1,2] as const)for(const team of ['home','away'] as const){
  const sign=attackDirection(team,period);
  const keeper=match.dots.find(d=>d.slotIndex===0&&d.team===team)!;
  const x=52.5-50*sign;
  const frames=Array.from({length:5},(_,i)=>({
    minuteAtFrame:period===1?20:60,ballX:(x+sign*(1.8-2*i))/1.05,ballY:51,ballHeight:.85,
    dots:[{...keeper,x:x/1.05,y:50,facing:undefined,intervention:i?{time:(i-1)*.25,kind:'save',
      result:'loose',at:{x:x-.25*sign,y:34.71}}:undefined}]
  } as MatchMicroStep));
  for(let i=0;i<=32;i++){
    const scene=read(frames,i/8),g=scene.people[0];
    assert(g.dx*sign>.5);
    scene.people=[g];
    const pose=actors.prepare(scene,kit,kit,looks,new Mesh(),'day').athletes[0].pose;
    assert(pose.every(Number.isFinite)&&pose[HEAD*16]*sign>0);
  }
}
const chip=clips.find(c=>c.id==='feint')!.frames.find(f=>f.technique);
assert(actionFrameMs(chip,undefined,'normal',150)>150);
assert.equal(actionFrameMs(chip,undefined,'ultra',5),5);
console.log('OK',...seen);
