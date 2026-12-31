import { attackDirection, framePeriod } from '../pitchOrientation';
import { sampleBall } from '../ballPlayback';
import { athleteModel, fallback, modelKey, statureScale, type Appearance, type AthleteDraw, type Detail, type PlayerLook } from './athlete';
import { bakePose, BONE_COUNT, joint, limbs, segment, setBone } from './rig';
import { wallJump } from '../officiating';
import { addOfficials,drawSignal,drawMarks,officialLooks,refereeKit } from './officials';
import { posePaper } from './paperMotion';
import { receiveBall,type ReceptionPose } from './reception';
import { shotPose } from './finishing';
import { gaitAt, limbAt, movementAt, movementTracks } from './locomotion';
import { ballShadow, castPart, footShadow, groundShadow } from './shadows';
import { Frustum } from './visibility';
import { BALL_RADIUS, BALL_REST_Y, FIELD_LENGTH, FIELD_WIDTH, TURF_Y as turf } from './scale';
import { chanceLevel } from './broadcast';
import { drawGoalNets, netDepth, type NetHit } from './net';
import { throwPose } from '../restarts';
import { interventionPose } from '../boxPlay';
import type { CampusLight } from '../fixtureTime';
import type { LiveMatchState, MatchMicroStep, PitchDotState } from '../matchEngine';
import { resolveOnPitchCaptain } from '../mentoring';
import { playerLook } from '../playerLook';
import { Mesh, color, sub, type RGB, type V3 } from './mesh';

type Playback = { frames: MatchMicroStep[]; cursor: number };
import {scissors,type Gesture} from '../technique';
export type Person = {
  technique?:Gesture & {height?:number};
  id: string; x:number; z:number; dx:number; dz:number; speed:number; step:number;
  team: PitchDotState['team'] | 'official';
  carrier?:boolean; kick?:number; number?:number; flag?:boolean; flagRaised?:boolean;
  shot?:ReturnType<typeof shotPose>;
  receive?:ReceptionPose;
  grip?:V3;
  card?:'red'|'yellow';
  instruction?:'direction'|'point'|'wait'|'advantage'|'whistle'|'indirect'|'wall'|'organize'|'brace';
  flagAngle?:number;flagDirection?:[number,number];pointing?:number;
  gesture?:{kind:'miss'|'appeal'|'call';amount:number};
  overhead?: {strength:number; y:number; reach:number};
  action?: ReturnType<typeof interventionPose>;
  header?:number; handPhase?:number; ready?:number; contact?:{frame:MatchMicroStep;phase:number}; captain?:boolean; volley?:number;
  name?:string; lift?:number; jump?:number; keeper?:boolean;
};
const actorPhase=(id:string)=>[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)%11;
const dark = color('#20282e');
const lerp = (a:number,b:number,t:number)=>a+(b-a)*t;
const ballRadius=BALL_RADIUS;
const ease=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
const pitchX=(n:number)=>(n-50)*(FIELD_LENGTH/100);
const pitchZ=(n:number)=>(n-50)*(FIELD_WIDTH/100);
const angleSize=(dx:number,dz:number)=>Math.hypot(dx,dz);

export function matchLooks(match:Pick<LiveMatchState,'homePlayers'|'awayPlayers'>) {
  const looks = new Map<string, PlayerLook>();
  for (const p of [...match.homePlayers,...match.awayPlayers]) {
    const look = playerLook(p);
    looks.set(p.id, {
      ...look,
      // Altura visual em metros, estável entre partidas e replays.
      stature: (p.macroPosition==='GOL'?184+look.seed%15:
        p.macroPosition==='DEF'?173+look.seed%23:166+look.seed%28)/100,
      boot:['#252d34','#3d4c43','#c6ba84','#919da6'][look.seed%4],
    });
  }
  return looks;
}

function visibleFrames(match:LiveMatchState, playback:Playback|null) {
  const frames=playback?.frames??[], last=frames.length-1;
  // Um gol ou cartão no fim do minuto ainda precisa completar a animação.
  const end=frames[last]?.impact?.kind==='net'||frames[last]?.signal?.card ? last+.999 : last;
  const cursor=Math.max(0,Math.min(end,playback?.cursor??0)), i=Math.floor(cursor);
  const a=frames[i], b=frames[Math.min(last,i+1)]??a, prev=frames[Math.max(0,i-1)]??a;
  return {a,b,prev,f:cursor-i,time:(match.minute-1)*18+cursor*.25,i};
}
function touchPosition(a:MatchMicroStep|undefined,b:MatchMicroStep|undefined,match:LiveMatchState,f:number):V3{
  const x=a?.ballX??match.ballX,z=a?.ballY??match.ballY;
  // Never tween from a shot straight to the next dead-ball restart.
  const hit=a?.impact;
  if(hit && !a?.runOut && ['out','net','corner'].includes(hit.kind)){
    const side=Math.sign(x-50), wing=Math.sign(z-50)||1, k=1-(1-f)**2;
    if(hit.kind==='corner'){
      // The parry must clear the post before crossing the goal line.
      const clearance=lerp(pitchZ(z),wing*5.6,Math.min(k*1.55,1));
      return [lerp(pitchX(x),side*51.95,Math.min(1,k*1.5))+side*4*Math.max(0,k-.67),BALL_REST_Y+hit.height+1.5*Math.sin(k*2),clearance];
    }
    return [pitchX(x)+side*k*(hit.kind==='net'?1.35:2.3),BALL_REST_Y+hit.height*(1-.3*k),pitchZ(z)+(hit.kind==='out'?wing*k:0)];
  }
  const point = sampleBall(a,b,match,f);
  return [pitchX(point.x), BALL_REST_Y+point.height, pitchZ(point.y)];
}
// Instantes relativos ao quadro de soltura. A mesma curva posiciona a luva e a bola.
function throwingArm(t:number):V3 {
  const keys=[
    [-2,.173,1.24,.354],[-1,.38,1.4,-.29],[-.48,.36,1.88,-.19],
    [0,.27,1.78,.43],[.78,.17,1.23,.59],[1.8,.32,.9,.13]
  ];
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i];
    if(t<=b[0]){
      const f=Math.max(0,(t-a[0])/(b[0]-a[0]));
      return [lerp(a[1],b[1],f),lerp(a[2],b[2],f),lerp(a[3],b[3],f)];
    }
  }
  return [.32,.9,.13];
}
function movingAngle(x:number,z:number, dx:number,dz:number, point:V3, direction:number):[number,number]{
  if(Math.hypot(dx,dz)>.10)return [dx,dz];
  const tx=point[0]-x,tz=point[2]-z;
  if(Math.hypot(tx,tz)>1.2)return [tx,tz];
  return [direction,0];
}
// Corrige apenas a pose interpolada. O portador fica ancorado na jogada.
function separateBodies(people:Person[]){
  for(let pass=0;pass<5;pass++){
    let moved=false;
    for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++){
      const a=people[i],b=people[j];
      const gap=a.team===b.team?1.18:.76;
      const dx=b.x-a.x,dz=b.z-a.z;
      if(Math.abs(dx)>=gap||Math.abs(dz)>=gap)continue;
      const distance=Math.hypot(dx,dz);
      if(distance>=gap-.001)continue;
      const deficit=gap-distance;
      const x=distance>1e-6?dx/distance*deficit:deficit;
      const z=distance>1e-6?dz/distance*deficit:0;
      const share=a.carrier?0:b.carrier?1:.5;
      a.x-=share*x;a.z-=share*z;
      b.x+=(1-share)*x;b.z+=(1-share)*z;
      moved=true;
    }
    if(!moved)break;
  }
}
export function readMatchScene(match:LiveMatchState, playback:Playback|null, looks=matchLooks(match)) {
  const {a,b,prev,f,time,i}=visibleFrames(match,playback), frames=playback?.frames??[];
  const active=a?.dots??match.dots;
  const period=framePeriod(a,match);
  const directionOf=(team:Person['team'])=>attackDirection(team==='away'?'away':'home',period);
  // A sent-off player is removed from the simulation immediately. Keep
  // the last visible pose until the referee has actually shown the card.
  const command=a?.officiating;
  const offender=command && ['decision','review','card'].includes(command.phase)
    ?command.offender:a?.signal?.card?a.signal.offender:undefined;
  let dismissed:PitchDotState|undefined;
  if(offender&&!active.some(p=>p.playerId===offender)){
    const card=command?.booked;
    if(card) dismissed={playerId:offender,team:card.side,slotIndex:card.slot,
      shortName:command?.card?.name??'',shirtNumber:command?.card?.number??0,roleShort:'',
      x:card.at.x/1.05,y:card.at.y/.68,hasBall:false,stamina:0};
    for(let n=i-1;n>=0&&!dismissed;n--)dismissed=frames[n].dots.find(p=>p.playerId===offender);
  }
  const current=dismissed&&!active.some(p=>p.playerId===dismissed.playerId)?[...active,dismissed]:active;
  const next = new Map((b?.dots??current).map(p=>[p.playerId,p]));
  const last = new Map((prev?.dots??current).map(p=>[p.playerId,p]));
  const carrier=a?a.ballCarrierId:match.ballCarrierId;
  const ball=touchPosition(a,b,match,f);
  let net:NetHit|undefined;
  const goal=a?.impact?.kind==='net'?a:prev?.impact?.kind==='net'?prev:undefined;
  if(goal && goal.banner?.review!=='anulado'){
    const age=goal===a?f:1+f, side=Math.sign(goal.ballX-50);
    const y=Math.max(.27,Math.min(1.52,BALL_REST_Y+.83*(goal.ballHeight??goal.impact?.height??0)));
    const z=Math.max(-3.48,Math.min(3.48,pitchZ(goal.ballY)));
    net={age,side,y,z,speed:goal.impact?.power??26};
    if(age<1 || Math.abs(pitchX(a.ballX))>52.5){
      const meet=Math.min(1,age/.18);
      const settle=ease((age-.29)/.68);
      const rebound=netDepth(net,y,z)*(1-ease((age-.32)/.27));
      ball[0]=side*(52.5+1.85*meet+rebound-.5*settle);
      ball[1]=lerp(lerp(BALL_REST_Y+(goal.ballHeight??goal.impact?.height??0),y,meet),BALL_REST_Y,settle)
        +.11*Math.sin(Math.PI*settle);
      ball[2]=lerp(pitchZ(goal.ballY),z,meet);
    }
  }
  const throwing=throwPose(a?.throwMotion,b?.throwMotion,f);
  if (throwing) ball[2]+=throwing.inward*throwing.reach*throwing.strength;
  const cursor=i+f;
  const captains=[
    resolveOnPitchCaptain(a?.homeTactic??match.homeTactic,match.homePlayers,match.homeSentOff)?.id,
    resolveOnPitchCaptain(a?.awayTactic??match.awayTactic,match.awayPlayers,match.awaySentOff)?.id
  ];
  // Replays antigos podem não ter o pé e a direção registrados no passe.
  let kicker='',kick=0,aimX=0,aimZ=0,turn=1;
  for(let n=Math.max(1,i-2);n<=Math.min(i+3,frames.length-1);n++){
    const frame=frames[n],before=frames[n-1];
    const restart=frame.officiating?.phase==='released'&&frame.officiating.age===0?frame.officiating.taker:undefined;
    if(frame.strike||frame.passKick||frame.goalKick||frame.ballAction?.kind==='throw'||frame.throwMotion||(!before.ballCarrierId&&!restart)||frame.ballCarrierId||frame.ballRestart||!frame.ballFlight
        ||frame.dots.some(p=>p.intervention?.time===0 && p.intervention.result==='loose'))continue;
    const t=cursor-(restart||frame.ballMotion?n:n-1);
    if(t < -1.8||t>2.6)continue;
    kicker=restart??before.ballCarrierId!;
    turn=Math.min(1,Math.max(0,(t+1.8)/1.6));
    const points=[[-1.8,0],[-.6,-.92],[0,.55],[.65,1],[2.6,0]];
    for(let j=1;j<points.length;j++){
      const [l,from]=points[j-1],[r,to]=points[j];
      if(t<=r){kick=lerp(from,to,(t-l)/(r-l));break;}
    }
    if(frame.passTrailKind!=='shot')kick*=.72;
    aimX=frame.ballMotion?.vx??pitchX(frame.ballX)-pitchX(before.ballX);
    aimZ=frame.ballMotion?.vy??pitchZ(frame.ballY)-pitchZ(before.ballY);
    break;
  }
  const tracks=playback?movementTracks(frames):undefined;
  const people:Person[]=current.map(p=>{
    const n=next.get(p.playerId)??p, v=last.get(p.playerId)??p;
    const x=pitchX(lerp(p.x,n.x,f)),z=pitchZ(lerp(p.y,n.y,f));
    const dx=pitchX(n.x)-pitchX(v.x),dz=pitchZ(n.y)-pitchZ(v.y);
    const {speed,step}=movementAt(tracks?.get(p.playerId),i,f,actorPhase(p.playerId));
    const striking=kicker===p.playerId;
    const cover=p.slotIndex===0&&carrier!==p.playerId&&angleSize(x-ball[0],z-ball[2])<24&&!a?.ballRestart;
    let [fx,fz]=movingAngle(x,z,cover?ball[0]-x:dx,cover?ball[2]-z:dz,ball,directionOf(p.team));
    if(striking){
      const start=Math.atan2(fz,fx),delta=Math.atan2(aimZ,aimX)-start;
      const yaw=start+Math.atan2(Math.sin(delta),Math.cos(delta))*turn;
      fx=Math.cos(yaw);fz=Math.sin(yaw);
    }
    const action=striking&&kick>0&&p.intervention?.time!==0?undefined:interventionPose(p.intervention,n.intervention,f);
    const reachX=action ? action.at.x-52.5-x : 0, reachZ=action ? action.at.y-34-z : 0;
    const overhead=throwing?.id===p.playerId ? {
      strength:throwing.strength,reach:throwing.reach,y:a?.throwMotion?.phase==='release'?2.09:Math.max(1.35,ball[1]),
    }:undefined;
    const reaching=action && Math.hypot(reachX,reachZ)>.02;
    return {ready:cover?(a?.passTrailKind==='shot'?.86:.56):0,captain:captains.includes(p.playerId),id:p.playerId,x,z,action,overhead,dx:overhead?0:reaching?reachX:fx,dz:overhead?throwing!.inward:reaching?reachZ:fz,speed,step,team:p.team,carrier:carrier===p.playerId,kick:kicker===p.playerId?kick:0,number:p.shirtNumber,name:p.shortName,keeper:p.slotIndex===0};
  });
  separateBodies(people);
  if(command?.taker && ['run','whistle','quick'].includes(command.phase)){
    const p=people.find(a=>a.id===command.taker);
    if(p && !p.kick){
      p.dx=command.spot.x-52.5-p.x;
      p.dz=command.spot.y-34-p.z;
    }
  }
  if(command?.wall.length && (command.phase!=='released'||command.age<.8)){
    for(const member of command.wall){
      const player=people.find(p=>p.id===member.id);
      if(!player||Math.hypot(player.x+52.5-member.at.x,player.z+34-member.at.y)>.6)continue;
      // Não deixar a separação visual abrir um buraco na parede física.
      player.x=member.at.x-52.5;player.z=member.at.y-34;
      player.dx=command.spot.x-member.at.x;player.dz=command.spot.y-member.at.y;
      player.instruction='brace';
      if(command.phase==='released'){
        const size=statureScale(looks.get(player.id)??fallback);
        player.jump=wallJump(member,command.age+f*.25)/size;
      }
    }
    const keeper=people.find(p=>p.id===command.keeper);
    if(keeper&&command.phase==='wall'){
      keeper.instruction='organize';
      keeper.dx=command.wall[0].at.x-52.5-keeper.x;
      keeper.dz=command.wall[0].at.y-34-keeper.z;
    }
  }
  // O lançamento e a cabeçada podem acontecer no mesmo passo da recepção.
  // Usa o contato gravado, inclusive no replay, e interpola a entrada e a saída.
  for(let n=Math.max(0,i-2);n<=Math.min(frames.length-1,i+2);n++){
    const hit=frames[n],cue=hit.ballAction,t=cursor-n;
    // O tiro de meta usa o apoio e o balanço da perna, sem simular uma
    // finalização na transmissão, no placar ou no histórico da partida.
    const strike=hit.goalKick??hit.strike??hit.passKick;
    if(strike && (!cue||cue.kind==='cross')){
      const {id,dx,dz,foot=1}=strike;
      // O passe tem balanço mais curto. Conservar o instante de contato e
      // encurtar o preparo se o domínio aconteceu no passo anterior.
      const phase=hit.passKick?t*(t<0&&frames[n-1]?.reception?1.55:1.18):t;
      const p=people.find(person=>person.id===id),shot=shotPose(phase,foot);
      if(!p || !shot || p.shot && p.shot.weight>=shot.weight)continue;
      if(hit.goalKick||hit.passKick){
        const power=hit.passKick?Math.min(.82,.32+Math.hypot(dx,dz)*.016):
          hit.goalKick?.type==='curto'?.48:hit.goalKick?.type==='elevado'?.78:1;
        shot.reach=.18+(shot.reach-.18)*power;
        shot.rise=.03+(shot.rise-.03)*power;
        if(hit.passKick)shot.rise+=Math.min(.16,hit.ballHeight??0);
        shot.tilt*=power;
        shot.arm*=power;
        p.ready=0;
      }
      const {weight,drive}=shot;
      const size=statureScale(looks.get(id)??fallback),len=Math.hypot(dx,dz)||1;
      const ux=dx/len,uz=dz/len;
      // Durante o apoio o quadril avança sobre a chuteira fixa no gramado.
      // Ancorar na origem gravada evita puxar a bola em passes de primeira.
      const lateral=foot*.128*.91*size,behind=(.395-drive)*size+ballRadius;
      p.x=lerp(p.x,pitchX(hit.ballX)-ux*behind+uz*lateral,weight);
      p.z=lerp(p.z,pitchZ(hit.ballY)-uz*behind-ux*lateral,weight);
      const start=Math.atan2(p.dz,p.dx),delta=Math.atan2(uz,ux)-start;
      const yaw=start+Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,weight*1.6);
      p.dx=Math.cos(yaw);p.dz=Math.sin(yaw);
      p.shot=shot;p.kick=weight;p.action=undefined;
      continue;
    }
    if(hit.aerialTouch) {
      const touch=hit.aerialTouch;
      const weight=ease(1-Math.abs(t)/1.55);
      // O atleta encontra a bola na altura gravada, inclusive no replay.
      // A disputa não altera a trajetória para encaixá-la na animação.
      for(const p of people) {
        if(p.id!==touch.id && p.id!==touch.rival)continue;
        const size=statureScale(looks.get(p.id)??fallback);
        const heading=touch.kind==='header';
        const dx=pitchX(hit.ballX)-p.x,dz=pitchZ(hit.ballY)-p.z;
        const length=Math.hypot(dx,dz);
        const facing=length>.08?Math.atan2(dz,dx):Math.atan2(p.dz,p.dx);
        const start=Math.atan2(p.dz,p.dx);
        const yaw=start+Math.atan2(Math.sin(facing-start),Math.cos(facing-start))*weight;
        p.dx=Math.cos(yaw);p.dz=Math.sin(yaw);
        if(p.id===touch.id) {
          const reach=(heading?.56:.32)*size;
          p.x=lerp(p.x,pitchX(hit.ballX)-p.dx*reach,weight);
          p.z=lerp(p.z,pitchZ(hit.ballY)-p.dz*reach,weight);
        }
        if(heading) {
          p.header=weight;
          p.jump=Math.min(.62,Math.max(.04,((hit.ballHeight??1.7)+ballRadius)/size-1.62))*weight;
        } else p.lift=weight;
        p.speed*=1-weight;
      }
      continue;
    }
    if(!cue||cue.kind==='cross'||cue.kind==='hold'||Math.abs(t)>2)continue;
    const p=people.find(person=>person.id===cue.playerId);
    if(!p)continue;
    const out=frames[n+1];
    const toward=out&&(!out.ballRestart||out.homeGoals!==hit.homeGoals||out.awayGoals!==hit.awayGoals);
    p.contact={frame:hit,phase:t};
    p.dx=toward?pitchX(out!.ballX)-pitchX(hit.ballX):directionOf(p.team);
    p.dz=toward?pitchZ(out!.ballY)-pitchZ(hit.ballY):0;
    if(angleSize(p.dx,p.dz)<.01)p.dx=directionOf(p.team);
    p.kick=0;
    if(cue.kind==='throw')p.handPhase=t;
    else if(cue.kind==='header'){
      const force=Math.max(0,1-(t/1.55)**2);
      const size=statureScale(looks.get(p.id)??fallback);
      p.header=force;
      p.jump=Math.max(.035,Math.min(.56,((hit.ballHeight??1.8)+ballRadius)/size-1.77))*force;
      p.speed*=1-force;
    }else{
      p.volley=Math.max(0,1-Math.abs(t)*.72);
      p.kick=p.volley;
    }
  }
  // Contato e aterrissagem vêm do mesmo quadro tanto ao vivo como no replay.
  if(a?.technique&&!a.strike){
    const move=a.technique,player=people.find(p=>p.id===move.id);
    if(player&&!player.action)player.technique={...move,age:move.age+f*.25};
  }
  for(let n=Math.max(0,i-4);n<=Math.min(i+2,frames.length-1);n++){
    const hit=frames[n],move=hit.technique;
    if(!move||!hit.strike||move.move==='chapa')continue;
    const t=(cursor-n)*.25,acrobatic=scissors(move.move)||move.move==='peixinho';
    if(t<-.5 || t>(acrobatic?1:.45))continue;
    const player=people.find(p=>p.id===move.id);
    if(!player||player.action||player.technique&&Math.abs(player.technique.age)<Math.abs(t))continue;
    const size=statureScale(looks.get(player.id)??fallback);
    const height=((hit.ballHeight??0)+ballRadius)/size;
    const len=Math.hypot(hit.strike.dx,hit.strike.dz)||1;
    const ux=hit.strike.dx/len,uz=hit.strike.dz/len;
    const w=ease(1-Math.abs(t)/(t>0&&acrobatic?1:.46));
    const reach=move.move==='peixinho'?1.14:scissors(move.move)?.41:hit.ballAction?.kind==='header'?.39:.71;
    const side=hit.ballAction?.kind==='header'?0:move.foot*.133;
    player.x=lerp(player.x,pitchX(hit.ballX)+size*(side*uz-ux*(reach-t*.54)),w);
    player.z=lerp(player.z,pitchZ(hit.ballY)-size*(side*ux+uz*(reach-t*.54)),w);
    player.dx=ux;player.dz=uz;player.speed*=1-w;
    player.technique={...move,age:t,height};
    player.contact=undefined;
    if(acrobatic){player.jump=0;player.header=0;player.volley=0;player.kick=0;}
  }
  const held=a?.ballAction?.kind==='hold'?a.ballAction.playerId:!a&&match.spatial?.ball.inHands?carrier:null;
  for(const p of people){
    if(!p.contact&&held!==p.id&&!(b?.ballAction?.kind==='hold'&&b.ballAction.playerId===p.id))continue;
    if(held===p.id&&p.handPhase===undefined){
      p.handPhase=-2;p.dx=directionOf(p.team);p.dz=0;
    }
    const size=statureScale(looks.get(p.id)??fallback);
    const depth=Math.hypot(p.dx,p.dz)||1;
    const contact=(u:number,y:number,v:number,w:number,origin?:MatchMicroStep)=>{
      if(w<=0)return;
      // Corrige só a contribuição do quadro de contato, preservando o destino do passe ou do chute.
      const start=origin?touchPosition(origin,origin,match,0):ball;
      ball[0]+=(p.x+(p.dx*v-p.dz*u*.91)*size/depth-start[0])*w;
      ball[1]+=(turf+y*size-start[1])*w;
      ball[2]+=(p.z+(p.dz*v+p.dx*u*.91)*size/depth-start[2])*w;
    };
    if(p.handPhase!==undefined){
      const t=p.handPhase,[u,y,v]=throwingArm(Math.min(0,t));
      const releasing=b?.ballAction?.kind==='throw';
      const weight=t>0?Math.max(0,1-t):held===p.id&&!releasing&&b?.ballAction?.kind!=='hold'&&b?1-f:1;
      contact(u-.173*Math.min(1,Math.max(0,-1-t)),y,v+.038,weight,t>0?p.contact?.frame:weight<1?a:undefined);
    }else if(b?.ballAction?.kind==='hold'&&b.ballAction.playerId===p.id){
      p.handPhase=-2;
      contact(0,1.24,.392,f,b);
    }
    if(p.contact&&p.handPhase===undefined){
      const weight=1-Math.abs(p.contact.phase);
      if(p.header)contact(0,1.77+(p.jump??0),.39,weight,p.contact.frame);
      if(p.volley)contact(.14,.73,.89,weight,p.contact.frame);
    }
  }
  // A live rebound takes priority over any reaction to the shot.
  for(let n=i;n>=Math.max(0,i-5);n--){
    const hit=frames[n]?.impact;
    if(!hit)continue;
    if(hit.bigChance && (hit.kind==='out'||hit.kind==='catch'||hit.kind==='corner')){
      const shooter=people.find(p=>p.id===hit.shooter);
      if(shooter && !shooter.carrier && !shooter.action && !shooter.kick){
        const age=i+f-n;
        shooter.gesture={kind:'miss',amount:ease(age/.65)*(1-ease((age-2)/3))};
      }
    }
    break;
  }
  const owner=people.find(p=>p.carrier);
  if(owner && !owner.keeper && !a?.ballRestart && !a?.signal && !a?.impact && !owner.kick){
    const dir=directionOf(owner.team);
    const rivals=people.filter(p=>p.team!==owner.team);
    const line=rivals.map(p=>p.x*dir).sort((x,y)=>y-x)[1]??52.5;
    const free=people.filter(p=>{
      const gap=angleSize(p.x-owner.x,p.z-owner.z);
      return p.team===owner.team && !p.keeper && !p.action && !p.gesture && !p.kick &&
        (p.x-owner.x)*dir>2 && gap>6 && gap<23 && p.x*dir<=Math.max(0,line,owner.x*dir) &&
        rivals.every(r=>angleSize(p.x-r.x,p.z-r.z)>3.4);
    }).sort((p,q)=>dir*(q.x-p.x))[0];
    if(free){
      const phase=(time+actorPhase(free.id))%7;
      if(phase<3.5)free.gesture={kind:'call',amount:ease(phase/.65)*ease((3.5-phase)/.75)};
    }
  }
  if(a?.signal?.offender){
    const offender=people.find(p=>p.id===a.signal!.offender);
    if(offender)offender.gesture={kind:'appeal',amount:ease(f/.35)};
  }
  const keeper=a?.keeperHands?people.find(p=>p.id===a.keeperHands):undefined;
  if(keeper && b?.ballAction?.kind!=="throw" && !keeper.contact){
    // First cushion the ball, then straighten up. Preserve the exact
    // intersection on the contact frame, including a low smother.
    const touch=current.find(p=>p.playerId===keeper.id)?.intervention;
    const age=touch ? touch.time*4+f : prev?.keeperHands===keeper.id?3:f;
    const gather=ease(age/.83), rise=ease((age-.38)/1.95);
    const direction=directionOf(keeper.team);
    const from=Math.atan2(keeper.dz,keeper.dx);
    const angle=from+Math.atan2(-direction*Math.sin(from),direction*Math.cos(from))*rise;
    keeper.dx=Math.cos(angle);keeper.dz=Math.sin(angle);
    keeper.kick=0;keeper.speed=0;
    const height=BALL_REST_Y+(a?.ballHeight??0);
    const low=1-ease((height-.28)/1.15);
    if(keeper.action)keeper.action={...keeper.action,strength:(1-rise)*lerp(low,.63,gather)};
    if(!b?.ballFlight||b.keeperHands) {
      const reach=lerp(.64,.36,rise);
      ball[0]=lerp(pitchX(a.ballX),keeper.x+reach*keeper.dx,gather);
      ball[1]=lerp(height,lerp(.78,1.17,rise),gather);
      ball[2]=lerp(pitchZ(a.ballY),keeper.z+reach*keeper.dz,gather);
    }
    if(b?.ballFlight && !b.keeperHands){
      ball[0]=lerp(keeper.x+.36*direction,pitchX(b.ballX),f);
      ball[1]=lerp(1.17,BALL_REST_Y+(b.ballHeight??0),f);
      ball[2]=lerp(keeper.z,pitchZ(b.ballY),f);
    }
    if(!b?.ballFlight||f<.15)keeper.grip=ball;
  } else if(b?.keeperHands && f>.85){
    const receiver=people.find(p=>p.id===b.keeperHands);
    if(receiver && Math.hypot(ball[0]-receiver.x,ball[2]-receiver.z)<1.2) receiver.grip=ball;
  }
  if(a?.reception||b?.reception)receiveBall(a,b,f,people,ball,looks,period);
  const eventEnd=a?.eventCount??match.events.length;
  const lastEvent=match.events[eventEnd-1];
  const flag=!!a?.ballRestart&&!!lastEvent&&/impedimento/i.test(lastEvent.text);
  addOfficials(people,frames,i,f,ball,current,a?.ballX??match.ballX,flag,period,match.spatial?.referee);
  const trail=a?.ballFlight&&b?.ballFlight&&ball[1]>.7&&!b.ballRestart
    ?touchPosition(a,b,match,f-.24):undefined;
  return { ground:a?.ground??match.weather?.ground,moving:!!a?.ballMotion||!!carrier&&!a?.ballRestart,people, ball, net, command, danger:chanceLevel(a), trail, time, reviewing: (a?.banner??match.activeBanner)?.title?.includes('VAR')??false, carrier };
}

// A CPU resolve apenas as articulações. Cartão, bandeirinha e sombras são
// independentes da malha do uniforme e ficam no lote dinâmico.
function poseAthlete(mesh:Mesh,p:Person,look:PlayerLook,light:CampusLight,pose:Float32Array,shadows=mesh){
  const depth=angleSize(p.dx,p.dz);
  const facing=depth?p.dx/depth:1,forward=depth?p.dz/depth:0;
  const size=statureScale(look);
  const shot=p.shot,blend=shot?.weight??0;
  const kick=shot?0:p.kick??0,lift=p.lift??0;
  const action=p.action, effort=action?.strength??0;
  const slide=action?.kind==='slide'?effort:0;
  const hands=action?.kind==='save'||action?.kind==='smother'?effort:0;
  const lunge=action?.kind==='standing'?effort:0;
  const regret=p.gesture?.kind==='miss'?p.gesture.amount:0;
  const step=p.step,handling=p.handPhase!==undefined,header=p.header??0;
  const weight=shot?.weight??Math.min(1,Math.abs(kick)*2);
  const gait=gaitAt(p.speed,step,size,(1-.75*regret)*(1-effort)*(1-(p.overhead?.strength??0)));
  const target=action?Math.hypot(action.at.x-52.5-p.x,action.at.y-34-p.z)/size:0;
  const drop=.72*slide+.41*lunge+.58*hands;
  const rotation=handling?0:(1-weight)*(1-header);
  const tilt=-.85*slide+.25*lunge+1.04*hands+gait.lean*rotation+(shot?.tilt??0)*blend;
  const hipHeight=.91-drop;
  // Small weight transfer lets a shorter player reach the same ball.
  const shift=hands*Math.max(0,target-1.1)
    +(slide+lunge)*Math.max(0,Math.min(.42,target-1.01));
  const ready=handling?0:p.ready??0;
  const bounce=gait.bounce*rotation-.13*ready-(shot?.crouch??0)*blend;
  const lean=handling?0:-.13*kick-.06*lift+.16*header+.16*ready;
  const local=(side:number,y:number,ahead:number):V3=>{
    side*=.91;
    const reach=ahead+Math.max(0,y-.92)*lean+shift;
    return [p.x+(reach*facing-side*forward)*size,turf+(y+bounce+(p.jump??0))*size,p.z+(reach*forward+side*facing)*size];
  };
  // Rotate the trunk around the pelvis. Legs are solved independently below.
  const yaw=gait.twist*rotation+(shot?.twist??0)*blend,cosYaw=Math.cos(yaw),sinYaw=Math.sin(yaw);
  const point=(side:number,y:number,ahead:number):V3=>{
    const height=y-.91;
    const lateral=side*cosYaw-ahead*sinYaw+gait.sway*rotation;
    ahead=ahead*cosYaw+side*sinYaw;
    return local(lateral,hipHeight+height*Math.cos(tilt)-ahead*Math.sin(tilt),
      height*Math.sin(tilt)+ahead*Math.cos(tilt));
  };
  const pelvis=point(0,.91,0),neck=point(0,1.5,0);
  groundShadow(shadows,light,p.x,p.z,size,p.jump??0);
  castPart(shadows,light,pelvis,neck,.26*size);
  castPart(shadows,light,point(0,1.58,.03),point(0,1.77,.06),.15*size);
  setBone(pose,0,pelvis,sub(point(0,.91,1),pelvis),sub(point(0,1.91,0),pelvis),sub(point(1/.91,.91,0),pelvis));
  for(const limb of limbs){
    const {side}=limb;
    const path=limbAt(gait,side),strike=side===1?kick:0;
    const gaitReach=lerp(path.reach,side===1?strike*.74:.04,weight)-header*(.19+.13*side);
    const miss=action?.result==='miss' ? .25 : 0;
    const bootReach=Math.max(0,Math.min(.83,target-.18-shift-miss));
    let reach=lerp(gaitReach,hands ? -.5 : side===(action?.foot??1) ? bootReach : slide ? .23 : -.4,effort);
    let rise=lerp(path.rise,Math.abs(strike)**2*.48,weight)+header*(.11+.06*side)+(side===1?.14*(p.volley??0):0);
    let angle=lerp(path.toe,-.09*rise+.5*Math.max(0,strike),weight)-.07;
    if(shot){
      const swinging=side===shot.foot;
      reach=lerp(path.reach,swinging?shot.reach:shot.plant,blend);
      rise=lerp(path.rise,swinging?shot.rise:shot.heel,blend);
      angle=lerp(path.toe-.07,swinging?shot.toe:-.07-shot.heel*5,blend);
    }
    const clearance=Math.max(0,-.184*Math.sin(angle)-.014);
    const swingHeight=hipHeight-Math.sqrt(Math.max(0,.85**2-reach**2));
    const ankle=Math.max(.082-bounce+Math.max(rise,clearance)+.21*(p.jump??0),swingHeight*(shot?1:rotation)*(1-effort));
    // Resolve o joelho para manter os dois segmentos da perna com comprimento constante.
    const dy=hipHeight-ankle,len=Math.hypot(reach,dy)||1;
    const bend=Math.sqrt(Math.max(0,.425**2-len**2/4))/len;
    const kneeY=Math.max(.095*effort,hipHeight-dy/2+reach*bend),kneeZ=reach/2+dy*bend;
    const hip=local(side*.105+gait.sway*rotation,hipHeight,0),knee=local(side*.117,kneeY,kneeZ);
    const width=side===1? .128*(1-effort):-.128-slide*.14;
    const foot=local(width,ankle,reach);
    const toe=local(width,ankle+.177*Math.sin(angle),reach+.177*Math.cos(angle));
    castPart(shadows,light,hip,knee,.137*size);
    castPart(shadows,light,knee,foot,.102*size);
    footShadow(shadows,foot,toe,size);
    segment(pose,limb.thigh,hip,knee,size,facing,forward);
    segment(pose,limb.shin,knee,foot,size,facing,forward);
    segment(pose,limb.boot,foot,toe,size,facing,forward);
    joint(pose,limb.knee,knee,size);
    joint(pose,limb.toe,toe,size);
    const up=Math.max(lift,header*(.39+.075*side));
    const shoulder=point(side*.214,1.414,0);
    const armAngle=path.arm*(1-up)-side*kick*.42,forearm=armAngle+path.elbow*(1-up);
    const elbowY=1.414-.3*Math.cos(armAngle)+up*.5;
    const elbowX=.3*Math.sin(armAngle);
    let elbow=point(side*(.293+.095*weight+.18*Math.sin(up*2.6)),elbowY,elbowX);
    let hand=point(side*(.306+.175*weight+.45*Math.sin(up*2.6)),
      elbowY-.265*Math.cos(forearm)+up*.56,elbowX+.265*Math.sin(forearm));
    if(shot){
      const opposite=side!==shot.foot;
      const swing=opposite?-shot.arm:shot.arm;
      const open=opposite?.93:.46;
      const ext=.30*Math.cos(open),lower=.265*Math.cos(open*.8);
      const y=1.414-ext*Math.cos(swing),ahead=ext*Math.sin(swing);
      const width=.214+.30*Math.sin(open);
      const e=point(side*width,y,ahead);
      const h=point(side*(width+.265*Math.sin(open*.8)),y-lower*Math.cos(swing+.65),ahead+lower*Math.sin(swing+.65));
      for(let j=0;j<3;j++){
        elbow[j]=lerp(elbow[j],e[j],blend);
        hand[j]=lerp(hand[j],h[j],blend);
      }
    }
    if(ready){
      elbow=point(side*(.32+.19*ready),1.16+.21*ready,.12);
      hand=point(side*(.4+.38*ready),1.08+.46*ready,.31);
    }
    if(handling){
      const t=p.handPhase!, [u,y,v]=throwingArm(t);
      const open=Math.max(0,Math.min(1,(t+2)*1.3));
      hand=side>0?point(u,y,v):point(-.173-.36*open,1.24+.1*open,.354-.1*open);
      elbow=side>0?point(.31+.13*open,y-.22+(1.24-y)*.28,v*.52-.06)
        :point(-.32-.08*open,1.07+.14*open,.08);
    }
    if (effort) {
      const endpoint=hands ? local(side*.115,.115,Math.min(1.1,target))
        : local(side*.42,slide ? .13 : .72,side===1?-.36:.14);
      const middle=hands ? local(side*.24,.41,.76)
        : local(side*.37,slide ? .35 : .83,side===1?-.46:-.17);
      for (let k=0;k<3;k++) {
        elbow[k]=lerp(elbow[k],middle[k],effort);
        hand[k]=lerp(hand[k],endpoint[k],effort);
      }
    }
    if(p.gesture){
      const {kind}=p.gesture;
      const amount=kind==='call' && side<0?0:p.gesture.amount;
      const palm=kind==='miss'?point(side*.105,1.82,.046):kind==='call'
        ? point(side*.51,2,.10):point(side*.76,1.28,.33);
      const bent=kind==='miss'?point(side*.485,1.57,.15):kind==='call'
        ? point(side*.39,1.70,.10):point(side*.53,1.18,.08);
      for(let k=0;k<3;k++){
        hand[k]=lerp(hand[k],palm[k],amount);
        elbow[k]=lerp(elbow[k],bent[k],amount);
      }
    }
    if(p.overhead){
      const {strength,y,reach}=p.overhead;
      const grip=local(side*.146/size,(y-turf-.04)/size,reach/size);
      const bent=local(side*.36,(y-turf-.31)/size,reach-.12);
      for(let k=0;k<3;k++){
        elbow[k]=lerp(elbow[k],bent[k],strength);
        hand[k]=lerp(hand[k],grip[k],strength);
      }
    }
    if(p.grip){
      const bent=point(side*.29,1.02,.18);
      const glove=[p.grip[0]-side*.128*forward,p.grip[1]-.032,p.grip[2]+side*.128*facing];
      for(let k=0;k<3;k++){
        hand[k]=glove[k];
        elbow[k]=lerp(bent[k],(shoulder[k]+hand[k])/2,Math.max(hands,.25));
      }
    }
    castPart(shadows,light,shoulder,elbow,.109*size);
    castPart(shadows,light,elbow,hand,.087*size);
    segment(pose,limb.arm,shoulder,elbow,size,facing,forward);
    segment(pose,limb.forearm,elbow,hand,size,facing,forward);
    joint(pose,limb.shoulder,shoulder,size);
    joint(pose,limb.elbow,elbow,size);
    // Os dedos acompanham a direção do antebraço durante a corrida e os gestos.
    const reachHand=sub(elbow,hand);
    const scale=size/(Math.hypot(...reachHand)||1);
    segment(pose,limb.hand,hand,[hand[0]+reachHand[0]*scale,hand[1]+reachHand[1]*scale,
      hand[2]+reachHand[2]*scale],size,facing,forward);
  }
}

function appearance(p:Person,kit:RGB,look:PlayerLook,detail:Detail):Appearance{
  return {kit,look,number:p.number,keeper:!!p.keeper,captain:!!p.captain,official:p.team==='official',detail};
}

export function drawAthlete(mesh:Mesh,p:Person,kit:RGB,look:PlayerLook=fallback,light:CampusLight='day',detail=true){
  const pose=new Float32Array(BONE_COUNT*16);
  poseAthlete(mesh,p,look,light,pose);
  bakePose(mesh.vertices,athleteModel(appearance(p,kit,look,detail?'near':'medium')),pose);
}

export function drawBall(mesh:Mesh,at:V3){
  const r=BALL_RADIUS, inset=r*Math.cos(.31), width=r*Math.sin(.31);
  mesh.ellipsoid(at,[r,r,r],color('#ffffff'),12,8);
  for(const [x,y,z] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
    const patch=(a:number):V3=>[at[0]+inset*x+width*(y*Math.cos(a)+z*Math.sin(a)),
      at[1]+inset*y+width*(z*Math.cos(a)+x*Math.sin(a)),at[2]+inset*z+width*(x*Math.cos(a)+y*Math.sin(a))];
    const center:V3=[at[0]+r*x,at[1]+r*y,at[2]+r*z];
    for(let j=0;j<5;j++)mesh.triangle(center,patch(j*Math.PI*.4),patch((j+1)*Math.PI*.4),dark);
  }
}

// Faixas em pixels da tela, com folga para não trocar de malha a cada
// pequeno ajuste de zoom da transmissão.
export function detailForHeight(pixels:number,previous?:Detail):Detail{
  if(pixels>=(previous==='close'?76:87))return 'close';
  if(pixels>=(previous==='near'||previous==='close'?39:45))return 'near';
  if(pixels>=(previous==='far'?22:18))return 'medium';
  return 'far';
}

type Scene=ReturnType<typeof readMatchScene>;
export type ActorFrame={dynamic:Float32Array; opaqueCount:number; athletes:AthleteDraw[]};
export class MatchActors {
  private lastDetail=new Map<string,Detail>();
  private poses:Float32Array[]=[];
  private shadows=new Mesh();

  prepare(scene:Scene,home:RGB,away:RGB,looks:Map<string,PlayerLook>,mesh:Mesh,light:CampusLight,
    view?:Frustum,height=390):ActorFrame{
    const matrix=view?.matrix;
    this.shadows.vertices.length=0;
    const athletes:AthleteDraw[]=[];
    const focal=matrix?height*.5*Math.hypot(matrix[1],matrix[5],matrix[9]):0;
    drawGoalNets(mesh,scene.net,view);
    // Evita goleiro laranja ao lado de jogadores de amarelo, por exemplo.
    const keeperColors=[color('#23cf91'),color('#ff8619'),color('#45b9ff'),color('#c97aff'),color('#f7f4eb')];
    const contrast=(c:RGB)=>Math.min(...[home,away].map(k=>Math.hypot(c[0]-k[0],c[1]-k[1],c[2]-k[2])));
    keeperColors.sort((a,b)=>contrast(b)-contrast(a));
    const officials=refereeKit(home,away);
    for(const p of scene.people){
      // Inclui a extensão da defesa do goleiro e da sombra ao entardecer.
      const reach=p.action?Math.max(4,Math.hypot(p.action.at.x-52.5-p.x,p.action.at.y-34-p.z)+1)
        :light==='dusk'?3.6:2.4;
      if(view&&!view.intersects(p.x,1.5,p.z,reach,1.65,reach))continue;
      const look=looks.get(p.id)??officialLooks.get(p.id)??fallback;
      const kit=p.keeper?keeperColors[p.team==='home'?0:1]:p.team==='home'?home:p.team==='away'?away:officials;
      const depth=matrix?matrix[3]*p.x+matrix[7]+matrix[11]*p.z+matrix[15]:1;
      let detail:Detail;
      if(matrix){
        detail=detailForHeight(look.stature*focal/Math.max(.1,depth),this.lastDetail.get(p.id));
      }else{
        const active=p.carrier||p.header||p.handPhase!==undefined||(p.x-scene.ball[0])**2+(p.z-scene.ball[2])**2<144;
        detail=active?'near':'medium';
      }
      this.lastDetail.set(p.id,detail);
      const model=appearance(p,kit,look,detail);
      const pose=this.poses[athletes.length]??=new Float32Array(BONE_COUNT*16);
      model.paper=true;
      if(scene.ground){
        const water=scene.ground.water[p.z< -11.33?0:p.z<11.33?1:2];
        if(water>.12||scene.ground.rain)model.kit=kit.map(c=>.82*c) as RGB;
        model.mud=water>.55&&!model.official;
      }
      posePaper(p,look,scene.ball,pose,this.shadows,light,matrix,throwingArm);
      if(model.official)drawSignal(mesh,p,pose);
      athletes.push({key:modelKey(model),appearance:model,pose});
    }
    drawMarks(mesh,scene.command);
    ballShadow(this.shadows,light,scene.ball);
    drawBall(mesh,scene.ball);
    if(scene.reviewing){
      mesh.box(-5.08,2.63,35.44,10.16,.35,.23,color('#ffbb46'));
      mesh.box(4.15,2.91,35.62,.42,.31,.43,color('#f5a324'));
    }
    const opaqueCount=mesh.vertices.length/6;
    for(const value of this.shadows.vertices)mesh.vertices.push(value);
    return {dynamic:mesh.floats(),opaqueCount,athletes};
  }
}

// Interface de malha completa usada pelos testes de geometria sem WebGL.
export function actorMesh(scene:Scene,home:RGB,away:RGB,looks:Map<string,PlayerLook>,mesh=new Mesh(),light:CampusLight='day',matrix?:Float32Array){
  const frame=new MatchActors().prepare(scene,home,away,looks,mesh,light,matrix&&new Frustum(matrix));
  for(const a of frame.athletes)bakePose(mesh.vertices,athleteModel(a.appearance),a.pose);
  return mesh.floats();
}

export type GoalRun={goal:import('../goalReplay').GoalReplay;elapsed:number};

// Plano curto dos últimos metros até o alambrado. Só altera a cena de apresentação.
export function celebrate(scene:ReturnType<typeof readMatchScene>,run:GoalRun,aspect:number){
  const {goal,elapsed:t}=run,away=goal.teamSide==='away';
  const dots=goal.frames[goal.frames.length-1]?.dots??[];
  const team=dots.filter(p=>p.team===goal.teamSide);
  const scorer=team.find(p=>p.playerId===goal.scorerId)??team.find(p=>p.slotIndex!==0);
  if(!scorer)return null;
  const distance=(p:PitchDotState)=>Math.hypot(p.x-scorer.x,p.y-scorer.y);
  const mates=team.filter(p=>p!==scorer&&p.slotIndex!==0).sort((a,b)=>
    Number(b.playerId===goal.assisterId)-Number(a.playerId===goal.assisterId)||distance(a)-distance(b));
  const center=away?(scorer.y>50?14:-14):Math.max(-39,Math.min(39,pitchX(scorer.x)));
  const place=(u:number,h:number,d:number):V3=>away?[54-d,h,center+u]:[center+u,h,-35+d];
  const path=(time:number)=>{
    const r=Math.max(0,2.55-time);
    return 7.6*(r<.55?r*r/1.1:r-.275);
  };
  scene.people=[scorer,...mates.slice(0,4)].map((p,i)=>{
    const delay=[0,.19,.31,.44,.53][i],time=t-delay;
    const side=[0,-1,1,-2,2][i],d=path(time);
    const [x,,z]=place(side*(1.15+d*.065),0,d+(i===0?0:.85+Math.abs(side)*.25));
    const speed=7.6*Math.min(1,Math.max(0,(2.55-time)/.55));
    const arrival=Math.max(0,time-2.38);
    const turn=-side*.14+.14*Math.sin(time*3);
    return {id:p.playerId,team:p.team,number:p.shirtNumber,x,z,speed,step:time*13.5,
      dx:away?1:turn,dz:away?turn:-1,
      lift:time<1.92?Math.min(.51,Math.max(0,time*1.2)):Math.min(1,.51+(time-1.92)*.82)-.11*Math.sin(arrival*7)**2,
      jump:.41*Math.abs(Math.sin(arrival*5.7))};
  });
  scene.ball=[0,turf+ballRadius,0];scene.reviewing=false;
  const d=path(t),zoom=Math.max(1,1.3/aspect);
  return {eye:place(zoom*(3.4-t*1.16),3.05,d+zoom*(14.5-t*1.42)),target:place(0,1.46,d),fov:38};
}
