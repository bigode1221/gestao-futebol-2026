import assert from 'node:assert/strict';
import {normalizeAvatarConfig,OUTFIT_STYLES} from '../src/engine/characterDNA';
import {actorTrouserGeometry, evaluateClipPose, actorLocalTarget, type ActorClip} from '../src/engine/cutscene/rig';

let cases=0;
const clips:ActorClip[]=['idle','walk','handshake','sit','gesture_open','check_watch'];
for(const gender of ['male','female'] as const){
 for(const style of OUTFIT_STYLES){
  const base=normalizeAvatarConfig({gender,outfitStyle3D:style.id});
  for(const shoulderBuild of [-1,0,1]){
   const d={...base,faceMorphs:{...base.faceMorphs,shoulderBuild}};
   for(const clip of clips)for(let i=0;i<48;i++){
    const pose=evaluateClipPose(clip,i/24),g=actorTrouserGeometry(d,pose);
    assert(g.half<g.waist && g.waist-g.half>=3);
    assert.equal(g.hem,Math.round(157-10*pose.sitBlend));
    assert.equal(g.foot,265-40*pose.sitBlend);
    assert(g.legs[0].ankle.x<g.legs[1].ankle.x,'legs never cross their centers');
    for(const l of g.legs){
     assert([l.top.x,l.top.y,l.knee.x,l.knee.y,l.ankle.x,l.ankle.y,l.thigh,l.kneeHalf,l.ankleHalf,l.soleY].every(Number.isFinite));
     assert(l.top.y<l.knee.y && l.knee.y<l.ankle.y);
     assert(l.thigh>l.kneeHalf && l.kneeHalf>l.ankleHalf && l.ankleHalf>10);
     assert(Math.abs(l.top.x)+l.thigh<=g.half+1e-8);
     assert(Math.abs(l.ankle.x-l.top.x)<7.5);
     assert(l.soleY+g.bodyOffset<=g.foot+1e-8 && l.soleY+g.bodyOffset>=g.foot-3.5-1e-8);
     if(clip!=='walk'){
      assert(Math.abs(l.ankle.x)+l.ankleHalf<g.waist);
      assert(Math.abs(l.knee.x)+l.kneeHalf<g.waist);
     }
    }
    for(const dir of [-1,1] as const){
     const q={x:480,y:359},x=dir===1?325:635,y=158+g.bodyOffset*1.55,s=1.55;
     const lean=Math.max(-.10,Math.min(.10,pose.torsoLean+(g.sit?-.018:0))),pivot=g.hipY;
     const local=actorLocalTarget(q,x,y,s,dir,lean,pivot),co=Math.cos(lean),si=Math.sin(lean);
     assert(Math.abs(x+s*dir*(co*local.x-si*(local.y-pivot))-q.x)<1e-8);
     assert(Math.abs(y+s*(si*local.x+co*(local.y-pivot)+pivot)-q.y)<1e-8);
    }
    cases++;
   }
  }
 }
}
console.log(`PASS: ${cases} samples, 6 outfits, 2 genders, 3 shoulder builds, 6 clips; waist, legs, feet and hand targets.`);
