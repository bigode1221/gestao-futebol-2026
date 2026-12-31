import type {MatchMicroStep} from '../matchEngine';
import {statureScale,fallback,type PlayerLook} from './athlete';
import type {Person} from './actors';
import type {V3} from './mesh';
import {BALL_REST_Y} from './scale';
import type {movementTracks} from './locomotion';

export type ReceptionPose={foot:-1|1;weight:number;pull:number;height:number};
const ease=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
type Paths=ReturnType<typeof movementTracks>;

// O ponto é fixo no campo. Projetá-lo nos eixos do corpo no instante do
// contato evita perseguir a bola que já saiu ou puxar a que ainda vem.
export function bootTarget(paths:Paths,id:string,hit:MatchMicroStep,i:number,size:number){
  const path=paths.get(id);
  if(!path)return;
  const x=((hit.ballX-50)*1.05-path.x[i])/size,z=((hit.ballY-50)*.68-path.z[i])/size;
  const yaw=path.yaw[i],c=Math.cos(yaw),s=Math.sin(yaw);
  const r=Math.hypot(x,z);
  const k=Math.max(0,1-.11/(Math.max(.001,r)*size));
  return {forward:(x*c+z*s)*k,width:(z*c-x*s)*k};
}

export function receiveBall(a:MatchMicroStep,b:MatchMicroStep,f:number,people:Person[],
  ball:V3,looks:Map<string,PlayerLook>,paths:Paths,i:number){
  const hit=a.reception?a:b, touch=hit.reception;
  const player=people.find(p=>p.id===hit.ballCarrierId);
  if(!touch||!player||player.keeper||hit.strike||hit.keeperHands||hit.ballRestart)return;
  const t=hit===a?f:f-1;
  const size=statureScale(looks.get(player.id)??fallback);
  const height=Math.min(1.34,touch.height/size);
  const lateral=Math.sin(touch.angle);
  const foot=touch.fixed||Math.abs(lateral)<.16?touch.foot:lateral<0?-1:1;
  // Só a altura precisa de transição. O plano horizontal já vem da física.
  if(t<0)ball[1]+=(1+t)*(height*size-(hit.ballHeight??0));
  else ball[1]=BALL_REST_Y+height*size*(1-t*t)+(b.ballHeight??0)*t*t;
  if(player.technique||player.action||player.contact)return;
  const weight=ease(1-Math.abs(t))*(1-(player.shot?.weight??0));
  player.kick=(player.kick??0)*(1-weight);
  player.receive={foot,height,weight,pull:ease(.5+t)};
  if(height<=.62)player.controlTarget=bootTarget(paths,player.id,hit,hit===a?i:i+1,size);
}
