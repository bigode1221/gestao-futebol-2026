import type {MatchMicroStep} from '../matchEngine';
import {attackDirection,type Period} from '../pitchOrientation';
import {statureScale,fallback,type PlayerLook} from './athlete';
import type {Person} from './actors';
import type {V3} from './mesh';
import {BALL_REST_Y} from './scale';

export type ReceptionPose={foot:-1|1;weight:number;pull:number;height:number};
const ease=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
const turn=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));

// A recepção ocupa o fim do voo e a primeira passada. A bola e a chuteira
// compartilham um único ponto de contato, mesmo com o replay pausado nele.
export function receiveBall(a:MatchMicroStep,b:MatchMicroStep,f:number,people:Person[],
  ball:V3,looks:Map<string,PlayerLook>,period:Period){
  const hit=a.reception?a:b, touch=hit.reception;
  const player=people.find(p=>p.id===hit.ballCarrierId);
  const dot=hit.dots.find(p=>p.playerId===hit.ballCarrierId);
  if(!touch||!player||!dot||player.keeper||hit.strike||hit.keeperHands||hit.ballRestart)return;
  const t=hit===a?f:f-1;
  const size=statureScale(looks.get(player.id)??fallback);
  const height=Math.min(1.34,touch.height/size),high=height>.62;
  // Abre o corpo de lado para receber de costas, sem girar 180° em um passo.
  const lateral=Math.sin(touch.angle);
  const foot=touch.fixed||Math.abs(lateral)<.16?touch.foot:lateral<0?-1:1;
  const facing=attackDirection(dot.team,period)===1?0:Math.PI;
  const yaw=facing+foot*Math.min(1.22,Math.max(0,Math.abs(touch.angle)-.28));
  const forward=high?.37:.485, width=high?0:foot*.15;
  const angle=yaw+Math.atan2(width,forward);
  const reach=size*Math.hypot(forward,width);
  const x=(dot.x-50)*1.05,z=(dot.y-50)*.68;
  const next=hit!==b&&b.ballCarrierId===player.id&&!b.ballRestart?b.dots.find(p=>p.playerId===player.id):undefined;
  if(next){
    // Amortece e sai em arco pelo lado da perna de domínio. Uma reta até a
    // próxima condução poderia atravessar a perna de apoio.
    const dx=(b.ballX-next.x)*1.05,dz=(b.ballY-next.y)*.68;
    const u=ease(t),theta=angle+turn(Math.atan2(dz,dx)-angle)*u;
    const radius=reach+(Math.hypot(dx,dz)-reach)*u-.086*size*Math.sin(Math.PI*t);
    ball[0]=x+(next.x-dot.x)*1.05*t+radius*Math.cos(theta);
    ball[2]=z+(next.y-dot.y)*.68*t+radius*Math.sin(theta);
    ball[1]=BALL_REST_Y+height*size*(1-t*t)+(b.ballHeight??0)*t*t+.018*Math.sin(Math.PI*t);
  }else{
    const w=1-Math.abs(t);
    ball[0]+=w*(x+reach*Math.cos(angle)-(hit.ballX-50)*1.05);
    ball[2]+=w*(z+reach*Math.sin(angle)-(hit.ballY-50)*.68);
    ball[1]+=w*(height*size-(hit.ballHeight??0));
  }
  if(player.technique||player.action||player.contact)return;
  const weight=ease(1-Math.abs(t))*(1-(player.shot?.weight??0));
  const start=Math.atan2(player.dz,player.dx);
  const face=start+turn(yaw-start)*weight;
  player.dx=Math.cos(face);player.dz=Math.sin(face);
  player.kick=(player.kick??0)*(1-weight);
  player.receive={foot,height,weight,pull:ease(.5+t)};
}
