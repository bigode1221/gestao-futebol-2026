import assert from 'node:assert/strict';
import {normalizeAvatarConfig,OUTFIT_STYLES} from '../src/engine/characterDNA';
import {evaluateClipPose,evaluatePaperWalk,PAPER_WALK_FRAME_SEC as dt,PAPER_WALK_CYCLE_SEC as cycle,actorTrouserGeometry} from '../src/engine/cutscene/rig';
const base=normalizeAvatarConfig({});
let samples=0;
assert.equal(cycle,8*dt);
for(let i=0;i<8;i++){
 const p=evaluatePaperWalk((i+.1)*dt);
 assert.deepEqual(p,evaluateClipPose('walk',(i+.9)*dt),'pose held for the whole frame');
 assert.deepEqual(p,evaluatePaperWalk((i+.1)*dt+cycle),'periodic animation');
 assert.equal(p.headNod,0,'head moves together with the torso');
 assert(Math.abs(p.torsoLean)<=.052 && Math.abs(p.armFrontAngle)<=.075);
 assert(Math.abs(p.legFrontAngle)<=.13 && p.hipOffsetY>=-3.3 && p.hipOffsetY<=0);
 for(const gender of ['male','female'] as const)for(const style of OUTFIT_STYLES)for(const shoulderBuild of [-1,0,1]){
  const d={...base,gender,outfitStyle3D:style.id,faceMorphs:{...base.faceMorphs,shoulderBuild}};
  const g=actorTrouserGeometry(d,p),soles=g.legs.map(l=>l.soleY+g.bodyOffset);
  assert(g.walking,'contact frame is still a walking pose');
  assert(Math.abs(Math.max(...soles)-g.foot)<1e-8,'at least one foot remains planted');
  assert(soles.every(y=>y>=g.foot-3.5-1e-8&&y<=g.foot+1e-8));
  if(i===0||i===4)assert(Math.abs(soles[0]-soles[1])<1e-8,'both feet on floor at contact');
  else if(i<4)assert(soles[1]<soles[0],'right foot lifts first');
  else assert(soles[0]<soles[1],'left foot lifts second');
  assert(g.legs.every(l=>Math.abs(l.ankle.x-l.top.x)<3.5),'steps remain compact');
  samples++;
 }
}
assert.equal(actorTrouserGeometry(base,evaluateClipPose('idle',.6)).bodyOffset,0);
assert.equal(actorTrouserGeometry(base,evaluateClipPose('sit',.6)).bodyOffset,0);
console.log(`PASS: ${samples} frame/character combinations; held poses, loop, alternating feet and planted support.`);
