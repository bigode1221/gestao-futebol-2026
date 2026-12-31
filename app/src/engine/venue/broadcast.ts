import { attackDirection, framePeriod } from '../pitchOrientation';
import type { MatchMicroStep } from '../matchEngine';
import { cameraMatrix, project, type V3 } from './mesh';

export const cameraModes={tv:'TV automática',arena:'Vista geral',follow:'Seguir bola',close:'Vista próxima',opposite:'Lado dos bancos'};
export type MatchView=keyof typeof cameraModes;
export type Tracking={time:number;x:number;z:number;zoom:number;span:number;focus?:number};
const smooth=(v:number)=>{
  const u=Math.max(0,Math.min(1,v));
  return u*u*(3-2*u);
};

// Signed intensity: positive for a home attack, negative for the visitors.
export function chanceLevel(frame?:MatchMicroStep|null){
  if(!frame)return 0;
  const x=(frame.ballX-50)*1.05,z=(frame.ballY-50)*.68;
  const side=Math.sign(x)*attackDirection('home',framePeriod(frame));
  if(frame.impact)return side*(frame.impact.kind==='out'?.55:1);
  if(frame.keeperHands || frame.ballRestart || frame.signal)return 0;
  if(frame.ballFlight && frame.passTrailKind==='shot')return side;
  const player=frame.dots.find(p=>p.playerId===frame.ballCarrierId);
  if(!player || player.slotIndex===0 || (player.team==='home'?1:-1)!==side)return 0;
  const distance=Math.hypot(52.5-Math.abs(x),z);
  return side*(1-smooth((distance-9)/16))*(1-smooth((Math.abs(z)-5)/12));
}

export function focusPlay(frame?:MatchMicroStep|null){
  return !!(frame?.officiating?.controlled || frame?.signal?.card || frame?.impact || frame?.strike || Math.abs(chanceLevel(frame))>.72);
}

// Home and visiting stands use opposite signs in the crowd shader.
export function crowdResponse(previous:number, danger:number, seconds:number){
  const rate=Math.abs(danger)>.1?5:1.7;
  return danger*.74+(previous-danger*.74)*Math.exp(-rate*Math.min(.45,Math.max(0,seconds)));
}

// Uma câmera lateral mantém o sentido do ataque, inclusive junto à linha de fundo.
export function broadcastCamera(ball:V3,aspect:number,time:number,previous:Tracking|null,danger=0,
  setup?:{cue:NonNullable<MatchMicroStep['officiating']>;official?:{x:number;z:number}}){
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
  const target:V3=[aim,.85+Math.max(0,by-1.8)*.26,z*(.87-.21*zoom-.39*corner)];
  const eye:V3=[aim*.74,20.5-3.5*zoom,Math.min(46,35+target[2]*.69)];
  const range=Math.hypot(eye[0]-aim,eye[1]-target[1],eye[2]-target[2]);

  // Mede a janela em metros no plano do foco. Abre rápido nos lançamentos
  // e volta ao zoom gradualmente, sem perder a bola nem cortar o travessão.
  const matrix=cameraMatrix(eye,target,aspect,90);
  function fit(p:V3,margin:number){
    const q=project(matrix,p,2,2);
    return q?range*Math.max(Math.abs(q.x-1),Math.abs(q.y-1))/margin:0;
  }
  const required=Math.max(fit(ball,.73),fit([bx,Math.max(by,2),bz],.8),fit([bx,0,bz],.86));
  const goalWeight=smooth((Math.abs(x)-23)/12)*Math.max(corner,1-smooth((Math.abs(z)-20.16)/10));
  let goal=0;
  if(goalWeight>0)for(const post of [-3.66,3.66])for(const height of [0,2.44])
    goal=Math.max(goal,fit([side*52.5,height,post],.89)*goalWeight);
  // A TV abre o quadro durante a organização. As câmeras manuais continuam livres.
  let formation=0;
  if(setup?.cue.controlled && setup.cue.phase!=='released'){
    const ref=setup.official;
    if(setup.cue.phase==='card' && setup.cue.booked){
      const {x,y}=setup.cue.booked.at;
      formation=fit([x-52.5,2.1,y-34],.82);
    }
    if(ref && Math.hypot(ref.x-bx,ref.z-bz)<26)formation=Math.max(formation,fit([ref.x,2.1,ref.z],.84));
    for(const member of setup.cue.wall)
      formation=Math.max(formation,fit([member.at.x-52.5,2.5,member.at.y-34],.86));
    if(Math.abs(bx)>22)for(const z of [-3.66,3.66])
      formation=Math.max(formation,fit([side*52.5,2.44,z],.87));
  }
  const desired=Math.max(formation,(13.6-5.3*zoom-1.45*focus)*Math.max(1,1.48/aspect),required,goal);
  const span=Math.max(formation,required,goal*.94,track(previous?.span??desired,desired,desired>(previous?.span??0)?10:4));
  return {eye,target,fov:Math.atan(span/range)*360/Math.PI,state:{time,x,z,zoom,span,focus}};
}
