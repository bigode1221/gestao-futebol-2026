import type { MatchMicroStep } from '../matchEngine';
import { cameraMatrix, project, type V3 } from './mesh';

// Use CSS pixels so the ball stays legible at mobile resolutions.
export function ballMarker(height:number,depth:number,fov:number,save:boolean){
  if(depth<=0) return;
  const radius=.11*height/(2*depth*Math.tan(fov*Math.PI/360));
  const minimum=save?3.25:2.4;
  if(radius<minimum || save) return {radius:Math.max(radius,minimum),fill:radius<minimum};
}

export type MatchView='tv'|'arena'|'follow'|'close';
export type Tracking={time:number;x:number;z:number;zoom:number;span:number;focus?:number};
const smooth=(v:number)=>{
  const u=Math.max(0,Math.min(1,v));
  return u*u*(3-2*u);
};

// Signed intensity: positive for a home attack, negative for the visitors.
export function chanceLevel(frame?:MatchMicroStep|null){
  if(!frame)return 0;
  const x=(frame.ballX-50)*1.05,z=(frame.ballY-50)*.68;
  const side=Math.sign(x);
  if(frame.impact)return side*(frame.impact.kind==='out'?.55:1);
  if(frame.keeperHands || frame.ballRestart || frame.signal)return 0;
  if(frame.ballFlight && frame.passTrailKind==='shot')return side;
  const player=frame.dots.find(p=>p.playerId===frame.ballCarrierId);
  if(!player || player.slotIndex===0 || (player.team==='home'?1:-1)!==side)return 0;
  const distance=Math.hypot(52.5-Math.abs(x),z);
  return side*(1-smooth((distance-9)/16))*(1-smooth((Math.abs(z)-5)/12));
}

export function focusPlay(frame?:MatchMicroStep|null){
  return !!(frame?.signal?.card || frame?.impact || frame?.strike || Math.abs(chanceLevel(frame))>.72);
}

// Home and visiting stands use opposite signs in the crowd shader.
export function crowdResponse(previous:number, danger:number, seconds:number){
  const rate=Math.abs(danger)>.1?5:1.7;
  return danger*.74+(previous-danger*.74)*Math.exp(-rate*Math.min(.45,Math.max(0,seconds)));
}

// Uma câmera lateral mantém o sentido do ataque, inclusive junto à linha de fundo.
export function broadcastCamera(ball:V3,aspect:number,time:number,previous:Tracking|null,danger=0){
  const [bx,by,bz]=ball;
  const distance=Math.hypot(Math.max(0,36-Math.abs(bx)),Math.max(0,Math.abs(bz)-20.16));
  const proximity=1-smooth(distance/16);
  const dt=previous?time-previous.time:0;
  const cut=!previous||dt<=0||dt>.45||Math.hypot(bx-previous.x,bz-previous.z)>20;
  const track=(from:number,to:number,rate:number)=>cut?to:to+(from-to)*Math.exp(-dt*rate);
  const x=track(previous?.x??bx,bx,11),z=track(previous?.z??bz,bz,12);
  const zoom=track(previous?.zoom??0,proximity,4);
  const side=Math.sign(x);
  const focus=track(previous?.focus??0,Math.abs(danger),danger?4.5:2.7);
  const aim=side*Math.min(46,Math.abs(x)+4.5*zoom);
  const corner=smooth((Math.abs(x)-36)/11)*smooth((Math.abs(z)-19)/11);
  const target:V3=[aim,.85,z*(.87-.21*zoom-.39*corner)];
  const eye:V3=[aim*.74,20.5-3.5*zoom,Math.min(46,35+target[2]*.69)];
  const range=Math.hypot(eye[0]-aim,eye[1]-target[1],eye[2]-target[2]);

  // Mede a janela em metros no plano do foco. Abre rápido nos lançamentos
  // e volta ao zoom gradualmente, sem perder a bola nem cortar o travessão.
  const matrix=cameraMatrix(eye,target,aspect,90);
  function fit(p:V3,margin:number){
    const q=project(matrix,p,2,2);
    return q?range*Math.max(Math.abs(q.x-1),Math.abs(q.y-1))/margin:0;
  }
  const required=Math.max(fit(ball,.73),fit([bx,Math.max(by,2),bz],.8));
  const goalWeight=smooth((Math.abs(x)-23)/12)*Math.max(corner,1-smooth((Math.abs(z)-20.16)/10));
  let goal=0;
  if(goalWeight>0)for(const post of [-3.66,3.66])for(const height of [0,2.44])
    goal=Math.max(goal,fit([side*52.5,height,post],.89)*goalWeight);
  const desired=Math.max((13.6-5.3*zoom-1.45*focus)*Math.max(1,1.48/aspect),required,goal);
  const span=Math.max(required,goal*.94,track(previous?.span??desired,desired,desired>(previous?.span??0)?10:4));
  return {eye,target,fov:Math.atan(span/range)*360/Math.PI,state:{time,x,z,zoom,span,focus}};
}
