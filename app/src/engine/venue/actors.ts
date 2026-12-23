import { BALL_RADIUS, BALL_REST_Y, FIELD_LENGTH, FIELD_WIDTH, TURF_Y as turf } from './scale';
import { chanceLevel } from './broadcast';
import { drawGoalNets, netDepth, type NetHit } from './net';
import { throwPose } from '../restarts';
import { interventionPose } from '../boxPlay';
import type { CampusLight } from '../fixtureTime';
import type { LiveMatchState, MatchMicroStep, PitchDotState } from '../matchEngine';
import { resolveOnPitchCaptain } from '../mentoring';
import { playerLook } from '../playerLook';
import { Mesh, color, project, tint, type RGB, type V3 } from './mesh';

type Playback = { frames: MatchMicroStep[]; cursor: number };
type PlayerLook = ReturnType<typeof playerLook> & { stature: number; boot: string };
type Person = {
  id: string; x:number; z:number; dx:number; dz:number; speed:number; step:number;
  team: PitchDotState['team'] | 'official';
  carrier?:boolean; kick?:number; number?:number; flag?:boolean; flagRaised?:boolean;
  grip?:V3;
  card?:'red'|'yellow';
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
const hairSize=(style:number)=>[.043,.066,.086,.107][style]??.06;
const pitchX=(n:number)=>(n-50)*(FIELD_LENGTH/100);
const pitchZ=(n:number)=>(n-50)*(FIELD_WIDTH/100);
const angleSize=(dx:number,dz:number)=>Math.hypot(dx,dz);
const clock = (ms:number) => Math.max(0,ms);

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
  const cursor=Math.max(0,Math.min(last,playback?.cursor??0)), i=Math.floor(cursor);
  const a=frames[i], b=frames[Math.min(last,i+1)]??a, prev=frames[Math.max(0,i-1)]??a;
  return {a,b,prev,f:cursor-i,time:(match.minute-1)*18+cursor*.25,i};
}
function touchPosition(a:MatchMicroStep|undefined,b:MatchMicroStep|undefined,match:LiveMatchState,f:number):V3{
  const x=a?.ballX??match.ballX,z=a?.ballY??match.ballY;
  const nextX=b?.ballX??x,nextZ=b?.ballY??z;
  // Never tween from a shot straight to the next dead-ball restart.
  const hit=a?.impact;
  if(hit && ['out','net','corner'].includes(hit.kind)){
    const side=Math.sign(x-50), wing=Math.sign(z-50)||1, k=1-(1-f)**2;
    if(hit.kind==='corner'){
      // The parry must clear the post before crossing the goal line.
      const clearance=lerp(pitchZ(z),wing*5.6,Math.min(k*1.55,1));
      return [lerp(pitchX(x),side*51.95,Math.min(1,k*1.5))+side*4*Math.max(0,k-.67),BALL_REST_Y+hit.height+1.5*Math.sin(k*2),clearance];
    }
    return [pitchX(x)+side*k*(hit.kind==='net'?1.35:2.3),BALL_REST_Y+hit.height*(1-.3*k),pitchZ(z)+(hit.kind==='out'?wing*k:0)];
  }
  const shift=b?.ballRestart&&Math.hypot(pitchX(nextX)-pitchX(x),pitchZ(nextZ)-pitchZ(z))>12;
  const t=shift?0:f, fallback=match.spatial?.ball;
  const h=a?.ballHeight??(fallback?.inHands?1.08:fallback?.flight?.z??0), nextH=b?.ballHeight??h;
  const arch=a?.ballFlight && h>0 && nextH>0 ? 4.9*.25**2*t*(1-t) : 0;
  return [pitchX(lerp(x,nextX,t)),turf+ballRadius+lerp(h,nextH,t)+arch,pitchZ(lerp(z,nextZ,t))] as V3;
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
const statureScale=(look:PlayerLook)=>look.stature/Math.max(1.859,1.796+hairSize(look.hairStyle));
function movingAngle(x:number,z:number, dx:number,dz:number, point:V3, team:Person['team']):[number,number]{
  if(Math.hypot(dx,dz)>.10)return [dx,dz];
  const tx=point[0]-x,tz=point[2]-z;
  if(Math.hypot(tx,tz)>1.2)return [tx,tz];
  return [team==='away'?-1:1,0];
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
  // A sent-off player is removed from the simulation immediately. Keep
  // the last visible pose until the referee has actually shown the card.
  const dismissed=a?.signal?.card && prev?.dots.find(p=>p.playerId===a.signal?.offender);
  const current=dismissed&&!active.some(p=>p.playerId===dismissed.playerId)?[...active,dismissed]:active;
  const next = new Map((b?.dots??current).map(p=>[p.playerId,p]));
  const last = new Map((prev?.dots??current).map(p=>[p.playerId,p]));
  const carrier=a?a.ballCarrierId:match.ballCarrierId;
  const ball=touchPosition(a,b,match,f);
  let net:NetHit|undefined;
  const goal=a?.impact?.kind==='net'?a:prev?.impact?.kind==='net'?prev:undefined;
  if(goal && goal.banner?.review!=='anulado'){
    const age=goal===a?f:1+f, side=Math.sign(goal.ballX-50);
    const y=Math.max(.24,Math.min(1.52,BALL_REST_Y+.74*(goal.ballHeight??0)));
    const z=Math.max(-3.48,Math.min(3.48,pitchZ(goal.ballY)));
    net={age,side,y,z,speed:goal.impact?.power??26};
    if(age<1 || Math.abs(pitchX(a.ballX))>52.5){
      const meet=1-(1-Math.min(1,age/.2))**2;
      const settle=ease((age-.35)/.65);
      ball[0]=side*(52.5+1.88*meet+netDepth(net,y,z)-.53*settle);
      ball[1]=lerp(BALL_REST_Y+(goal.ballHeight??0),y,meet)*(1-settle)+BALL_REST_Y*settle;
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
  // Reserva a animação de chute para quem de fato soltou a bola com o pé.
  // O contato ocorre no início da interpolação que põe a bola em voo.
  let kicker='',kick=0,aimX=0,aimZ=0,turn=1;
  for(let n=Math.max(1,i-2);n<=Math.min(i+3,frames.length-1);n++){
    const frame=frames[n],before=frames[n-1];
    if(frame.ballAction?.kind==="throw"||frame.throwMotion||!frame.strike&&(!before.ballCarrierId||frame.ballCarrierId||frame.ballRestart||!frame.ballFlight
        ||frame.dots.some(p=>p.intervention?.time===0 && p.intervention.result==='loose')))continue;
    const t=i+f-(n-1);
    if(t < -1.8||t>2.6)continue;
    kicker=frame.strike?.id??before.ballCarrierId!;
    turn=Math.min(1,Math.max(0,(t+1.8)/1.6));
    const points=[[-1.8,0],[-.6,-.92],[0,.55],[.65,1],[2.6,0]];
    for(let j=1;j<points.length;j++){
      const [l,from]=points[j-1],[r,to]=points[j];
      if(t<=r){kick=lerp(from,to,(t-l)/(r-l));break;}
    }
    if(frame.passTrailKind!=='shot')kick*=.72;
    aimX=frame.strike?.dx??(pitchX(frame.ballX)-pitchX(before.ballX));
    aimZ=frame.strike?.dz??(pitchZ(frame.ballY)-pitchZ(before.ballY));
    break;
  }
  const people:Person[]=current.map(p=>{
    const n=next.get(p.playerId)??p, v=last.get(p.playerId)??p;
    const x=pitchX(lerp(p.x,n.x,f)),z=pitchZ(lerp(p.y,n.y,f));
    const dx=pitchX(n.x)-pitchX(v.x),dz=pitchZ(n.y)-pitchZ(v.y);
    const speed=angleSize(pitchX(n.x)-pitchX(p.x),pitchZ(n.y)-pitchZ(p.y))*4||angleSize(dx,dz)*2;
    const striking=kicker===p.playerId;
    const cover=p.slotIndex===0&&carrier!==p.playerId&&angleSize(x-ball[0],z-ball[2])<24&&!a?.ballRestart;
    let [fx,fz]=movingAngle(x,z,cover?ball[0]-x:dx,cover?ball[2]-z:dz,ball,p.team);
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
    return {ready:cover?(a?.passTrailKind==='shot'?.86:.56):0,captain:captains.includes(p.playerId),id:p.playerId,x,z,action,overhead,dx:overhead?0:reaching?reachX:fx,dz:overhead?throwing!.inward:reaching?reachZ:fz,speed,step:clock(time)*4.5+actorPhase(p.playerId),team:p.team,carrier:carrier===p.playerId,kick:kicker===p.playerId?kick:0,number:p.shirtNumber,name:p.shortName,keeper:p.slotIndex===0};
  });
  separateBodies(people);
  // O lançamento e a cabeçada podem acontecer no mesmo passo da recepção.
  // Usa o contato gravado, inclusive no replay, e interpola a entrada e a saída.
  for(let n=Math.max(0,i-2);n<=Math.min(frames.length-1,i+2);n++){
    const hit=frames[n],cue=hit.ballAction,t=cursor-n;
    if(!cue||cue.kind==='cross'||cue.kind==='hold'||Math.abs(t)>2)continue;
    const p=people.find(person=>person.id===cue.playerId);
    if(!p)continue;
    const out=frames[n+1];
    const toward=out&&(!out.ballRestart||out.homeGoals!==hit.homeGoals||out.awayGoals!==hit.awayGoals);
    p.contact={frame:hit,phase:t};
    p.dx=toward?pitchX(out!.ballX)-pitchX(hit.ballX):p.team==='home'?1:-1;
    p.dz=toward?pitchZ(out!.ballY)-pitchZ(hit.ballY):0;
    if(angleSize(p.dx,p.dz)<.01)p.dx=p.team==='home'?1:-1;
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
  const held=a?.ballAction?.kind==='hold'?a.ballAction.playerId:!a&&match.spatial?.ball.inHands?carrier:null;
  for(const p of people){
    if(!p.contact&&held!==p.id&&!(b?.ballAction?.kind==='hold'&&b.ballAction.playerId===p.id))continue;
    if(held===p.id&&p.handPhase===undefined){
      p.handPhase=-2;p.dx=p.team==='home'?1:-1;p.dz=0;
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
    const dir=owner.team==='home'?1:-1;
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
    const direction=keeper.team==='home'?1:-1;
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
  if(!keeper&&owner&&!owner.action&&!b?.dots.some(v=>v.intervention?.time===0)&&!a?.ballRestart&&ball[1]<.4&&Math.hypot(ball[0]-owner.x,ball[2]-owner.z)<.45){
    const scale=(.47+.13*Math.sin(owner.step)**2+.29*Math.max(0,owner.kick??0))/Math.max(.01,Math.hypot(owner.dx,owner.dz));
    ball[0]=owner.x+owner.dx*scale;ball[2]=owner.z+owner.dz*scale;
  }
  const ref=a?.referee, rn=b?.referee??ref;
  const referee:Person={id:'referee',x:ref&&rn?pitchX(lerp(ref.x,rn.x,f)):ball[0]-5,z:ref&&rn?pitchZ(lerp(ref.y,rn.y,f)):ball[2]+5,
    dx:1,dz:.3,speed:ref&&rn?angleSize(pitchX(rn.x)-pitchX(ref.x),pitchZ(rn.y)-pitchZ(ref.y))*4:0,step:clock(time)*5,team:'official'};
  for(let n=i;n>=Math.max(0,i-7);n--){
    const entry=frames[n],card=entry?.signal?.card;
    if(!card || !entry.referee)continue;
    const player=entry.dots.find(p=>p.playerId===entry.signal?.offender)
      ??frames[n-1]?.dots.find(p=>p.playerId===entry.signal?.offender);
    if(!player)break;
    const age=i+f-n, approach=ease(age/.62), leave=ease((age-1)/6);
    const x=pitchX(entry.referee.x),z=pitchZ(entry.referee.y);
    const dx=pitchX(player.x)-x,dz=pitchZ(player.y)-z, distance=Math.hypot(dx,dz)||1;
    const run=Math.min(7,Math.max(0,distance-1.65))*approach/distance;
    referee.x=lerp(x+dx*run,referee.x,leave);
    referee.z=lerp(z+dz*run,referee.z,leave);
    referee.dx=dx;referee.dz=dz;
    referee.step+=Math.min(.62,age)*16;
    referee.speed=age<.62?Math.min(6,run*distance*5):leave*referee.speed;
    referee.lift=ease((age-.47)/.22)*(1-ease((age-1)/1.5));
    if(age>.6 && age<1.5)referee.card=card.color==='yellow'||(card.color==='second'&&age<.83)?'yellow':'red';
    break;
  }
  people.push(referee);
  const linesmanX=(team:'home'|'away',dots:PitchDotState[],atBall:number)=>{
    const values=dots.filter(q=>q.team===team).map(q=>pitchX(q.x)).sort((x,y)=>team==='home'?x-y:y-x);
    const line=values[1]??values[0]??0;
    return team==='home'?Math.min(0,line,atBall):Math.max(0,line,atBall);
  };
  const eventEnd=a?.eventCount??match.events.length;
  const lastEvent=match.events[eventEnd-1];
  const flag=!!a?.ballRestart&&!!lastEvent&&/impedimento/i.test(lastEvent.text);
  for(const team of ['home','away'] as const){
    const north=team==='away', x0=linesmanX(team,current,pitchX(a?.ballX??match.ballX));
    const x1=linesmanX(team,b?.dots??current,pitchX(b?.ballX??match.ballX));
    const x=lerp(x0,x1,f);
    people.push({
      id:north?'assistant-north':'assistant-south',x,z:north?-34.65:34.65,
      dx:Math.abs(x1-x0)>.15?Math.sign(x1-x0):0,dz:north?1:-1,
      speed:Math.abs(x1-x0)*4,step:clock(time)*4.7+(north?0:.9),team:'official',
      flag:true,flagRaised:flag&&(north?ball[0]>=0:ball[0]<0),
    });
  }
  const trail=a?.ballFlight&&b?.ballFlight&&ball[1]>.7&&!b.ballRestart
    ?touchPosition(a,b,match,f-.24):undefined;
  return { people, ball, net, danger:chanceLevel(a), trail, time, reviewing: (a?.banner??match.activeBanner)?.title?.includes('VAR')??false, carrier };
}

const digits = ['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abfgcd'];
const glyphs:[string,number,number,number,number][] = [
  ['a',0,.12,.074,.015],['g',0,.057,.074,.015],['d',0,0,.074,.015],
  ['f',0,.066,.016,.055],['b',.058,.066,.016,.055],['e',0,.009,.016,.051],['c',.058,.009,.016,.051],
];

const fallback:PlayerLook={seed:0,bg:'#132a2e',skin:'#c19070',hair:'#3a2c24',hairStyle:0,hasBeard:false,stature:1.80,boot:'#25282e'};

// Um retângulo com queda radial por sombra. G negativo seleciona o material no shader.
function shadow(mesh:Mesh,x:number,z:number,dx:number,dz:number,radius:number,opacity:number,y:number){
  const scale=radius/Math.hypot(dx,dz);
  const vertex=(u:number,v:number)=>mesh.vertices.push(
    x+u*dx-v*dz*scale,y,z+u*dz+v*dx*scale,opacity,u-2,v
  );
  vertex(-1,-1);vertex(1,-1);vertex(1,1);
  vertex(-1,-1);vertex(1,1);vertex(-1,1);
}

export function drawAthlete(mesh:Mesh,p:Person,kit:RGB,look:PlayerLook=fallback,light:CampusLight='day',detail=true){
  const depth=angleSize(p.dx,p.dz)||1, facing=p.dx/depth, forward=p.dz/depth;
  const hairHeight=hairSize(look.hairStyle);
  const size=statureScale(look);
  const kick=p.kick??0,lift=p.lift??0;
  const action=p.action, effort=action?.strength??0;
  const slide=action?.kind==='slide'?effort:0;
  const hands=action?.kind==='save'||action?.kind==='smother'?effort:0;
  const lunge=action?.kind==='standing'?effort:0;
  const regret=p.gesture?.kind==='miss'?p.gesture.amount:0;
  const gait=(1-.75*regret)*Math.min(1,p.speed/5.3)*(1-effort)*(1-(p.overhead?.strength??0)),step=p.step;
  const target=action?Math.hypot(action.at.x-52.5-p.x,action.at.y-34-p.z)/size:0;
  const drop=.72*slide+.41*lunge+.58*hands;
  const tilt=-.85*slide+.25*lunge+1.04*hands;
  const hipHeight=.91-drop;
  // Small weight transfer lets a shorter player reach the same ball.
  const shift=hands*Math.max(0,target-1.1)
    +(slide+lunge)*Math.max(0,Math.min(.42,target-1.01));
  const header=p.header??0,handling=p.handPhase!==undefined;
  const ready=handling?0:p.ready??0;
  const bounce=handling?0:(.038*Math.cos(2*step)-.035)*gait-.13*ready;
  const lean=handling?0:.18*gait-.13*kick-.06*lift+.16*header+.16*ready;
  const local=(side:number,y:number,ahead:number):V3=>{
    side*=.91;
    const reach=ahead+Math.max(0,y-.92)*lean+shift;
    return [p.x+(reach*facing-side*forward)*size,turf+(y+bounce+(p.jump??0))*size,p.z+(reach*forward+side*facing)*size];
  };
  // Rotate the trunk around the pelvis. Legs are solved independently below.
  const point=(side:number,y:number,ahead:number):V3=>{
    const height=y-.91;
    return local(side,hipHeight+height*Math.cos(tilt)-ahead*Math.sin(tilt),
      height*Math.sin(tilt)+ahead*Math.cos(tilt));
  };
  const tone=color(look.skin),hair=color(look.hair),boot=color(look.boot);
  const ink=kit[0]*.22+kit[1]*.70+kit[2]*.08>.52?dark:color('#f3eee5');
  const shorts=tint(kit,.49),trim=tint(kit,1.24);
  const sleeve=p.keeper?kit:tone;
  const stretch=(light==='night'?.45:light==='dusk'?1.68:1)*size;
  const height=p.jump??0;
  const dx=.57*stretch,dz=.38*stretch;
  shadow(mesh,p.x+dx*(1+height),p.z+dz*(1+height),dx*1.58,dz*1.58,.39*size,light==='night'?.27:.43,.073);
  shadow(mesh,p.x,p.z,.48*size,0,.34*size,.59/(1+height*3),.079);
  // Perfis locais acompanham a orientação e a inclinação do atleta.
  const sides=detail?16:10,segments=detail?10:7;
  const circle=Array.from({length:sides},(_,i)=>{
    const angle=i*2*Math.PI/sides;
    return {s:Math.sin(angle),c:Math.cos(angle)};
  });
  const shades=circle.map(({s,c})=>.90-.19*(c*facing-s*forward)-.13*(c*forward+s*facing));
  const profile=(rows:[number,number,number,number,RGB][])=>{
    let prev:V3[]=[];
    for(const [y,w,d,offset,material] of rows){
      const row=circle.map(({s,c})=>point(w*s,y,offset+d*c));
      if(prev.length)mesh.smoothBand(prev,row,shades,material);
      prev=row;
    }
  };
  profile([
    [.82,.195,.132,0,shorts],[.98,.185,.137,0,shorts],[1.015,.19,.137,0,trim],
    [1.11,.185,.138,0,kit],[1.30,.223,.157,.004,kit],[1.39,.24,.152,0,kit],
    [1.455,.224,.126,0,kit],[1.49,.17,.105,0,trim],[1.51,.10,.09,0,kit],
    [1.531,.081,.08,0,ink],[1.63,.076,.075,0,tone]
  ]);
  const jaw=look.hasBeard?hair:tint(tone,.88);
  profile([
    [1.548,.034,.039,.064,jaw],[1.574,.091,.098,.048,jaw],
    [1.623,.123,.129,.03,jaw],[1.694,.137,.145,.018,tone],
    [1.762,.134,.14,.015,tone],[1.811,.11,.119,.008,tone],
    [1.848,.05,.055,.005,hair],[1.852,0,0,.005,hair]
  ]);
  // Linha do cabelo desce até a nuca, deixando a testa livre.
  const curls=look.hairStyle===3,part=look.hairStyle===2;
  const hairline=circle.map(({s,c})=>point(.151*s,1.728+.072*c+(part?.021*s:0),.008+.156*c));
  const crown=circle.map(({s,c},i)=>{
    const wave=curls&&i%2?.014:0;
    return point((.142+wave)*s,1.785+hairHeight*.24+wave+(part?.022*s:0),.009+(.15+wave)*c);
  });
  mesh.smoothBand(hairline,crown,shades,hair);
  mesh.smoothBand(crown,circle.map(({s,c})=>point(.105*s,1.81+hairHeight*.68,.009+.102*c)),shades,hair);
  profile([[1.81+hairHeight*.68,.105,.102,.009,hair],[1.824+hairHeight*.78,0,0,.01,hair]]);
  mesh.ellipsoid(point(0,1.68,.162),[.021*size,.03*size,.023*size],tone,6,3);
  mesh.beam(point(-.037,1.619,.154),point(.037,1.619,.154),.007*size,tint(tone,.53));
  if(p.team!=='official'){
    // Gola em V, escudo em duas cores e recortes laterais no tecido.
    for(const side of [-1,1]){
      mesh.beam(point(0,1.435,.14),point(side*.086,1.51,.065),.012*size,ink,.012*size,4);
      mesh.quad(point(side*.184,1.015,-.04),point(side*.184,1.015,.04),
        point(side*.242,1.393,.05),point(side*.242,1.393,-.05),trim,true);
      mesh.quad(point(side*.176,1.015,.057),point(side*.169,1.015,.071),
        point(side*.213,1.37,.081),point(side*.225,1.37,.061),ink,true);
    }
    mesh.quad(point(.062,1.397,.152),point(.137,1.397,.133),point(.137,1.342,.139),point(.062,1.342,.158),ink,true);
    mesh.triangle(point(.062,1.343,.158),point(.137,1.343,.139),point(.10,1.313,.157),color('#ffcc53'),true);
    mesh.beam(point(-.13,1.37,.138),point(-.069,1.38,.158),.009*size,ink);
  }
  if(p.number){
    const numeral=p.number.toString();
    const mark=(side:number,y:number)=>{
      const u=(side-(numeral.length===1?.037:.088))*1.58;
      return point(u,1.13+(y-1.15)*1.56,-.165-(y-1.15)*.064+u*u*1.24);
    };

    for(let i=0;i<numeral.length;i++){
      const code=digits[Number(numeral[i])]??'';
      for(const [id,x,y,w,h] of glyphs){
        if(!code.includes(id))continue;
        const base=.102*i+x;
        mesh.quad(mark(base,1.15+y),mark(base+w,1.15+y),mark(base+w,1.15+y+h),mark(base,1.15+y+h),ink,true);
      }
    }
  }
  if(look.hasBeard)mesh.ellipsoid(point(0,1.59,.082),[.119*size,.064*size,.086*size],hair,7,3);
  for(const side of [-1,1]){
    const phase=step+(side<0?Math.PI:0),stride=Math.sin(phase)*gait;
    const strike=side===1?kick:0,weight=Math.min(1,Math.abs(kick)*2);
    const recovery=Math.max(0,Math.cos(phase))*gait;
    const gaitReach=lerp(stride*.43-.12*recovery,side===1?strike*.74:.04,weight)-header*(.19+.13*side);
    const miss=action?.result==='miss' ? .25 : 0;
    const bootReach=Math.max(0,Math.min(.83,target-.18-shift-miss));
    const reach=lerp(gaitReach,hands ? -.5 : side===1 ? bootReach : slide ? .23 : -.4,effort);
    const rise=lerp(.33*recovery**2+.09*stride**2,Math.abs(strike)**2*.48,weight)+header*(.11+.06*side)+(side===1?.14*(p.volley??0):0);
    const ankle=.082-bounce+rise+.21*(p.jump??0);
    // Resolve o joelho para manter os dois segmentos da perna com comprimento constante.
    const dy=hipHeight-ankle,len=Math.hypot(reach,dy)||1;
    const bend=Math.sqrt(Math.max(0,.425**2-len**2/4))/len;
    const kneeY=Math.max(.095*effort,hipHeight-dy/2+reach*bend),kneeZ=reach/2+dy*bend;
    const hip=point(side*.105,.91,0),knee=local(side*.117,kneeY,kneeZ);
    const width=side===1? .128*(1-effort):-.128-slide*.14;
    const foot=local(width,ankle,reach);
    const between=(a:V3,b:V3,f:number):V3=>[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)];
    const hem=between(hip,knee,.62),sock=between(knee,foot,.22);
    mesh.limb(hip,hem,.112*size,.102*size,shorts,segments);
    mesh.beam(between(hip,hem,.88),hem,.106*size,trim,.104*size,5);
    mesh.limb(hem,knee,.091*size,.07*size,tone,segments);
    mesh.limb(knee,sock,.071*size,.077*size,tone,segments);
    const calf=between(sock,foot,.21);
    mesh.limb(sock,calf,.079*size,.084*size,kit,segments);
    mesh.limb(calf,foot,.084*size,.044*size,kit,segments);
    mesh.limb(sock,between(sock,foot,.11),.084*size,.085*size,ink,segments);
    if(detail)mesh.ellipsoid(knee,[.072*size,.075*size,.072*size],tone,8,4);
    const toe=local(width,ankle-.016-.09*rise+.09*Math.max(0,strike),reach+.177);
    mesh.limb(foot,toe,.072*size,.055*size,boot,segments);
    if(detail)mesh.ellipsoid(toe,[.056*size,.052*size,.056*size],boot,8,4);
    mesh.beam([foot[0],foot[1]-.057*size,foot[2]],[toe[0],toe[1]-.045*size,toe[2]],.023*size,dark);
    if(detail){
      mesh.beam(between(foot,toe,.27),between(foot,toe,.6),.067*size,ink,.058*size,6);
      mesh.limb(between(sock,foot,.8),between(sock,foot,.86),.055*size,.053*size,ink,6);
    }
    const up=p.flagRaised&&side===1?1:Math.max(lift,header*(.39+.075*side));
    const pump=-stride*.217-side*kick*.125;
    const shoulder=point(side*.214,1.414,-stride*.04);
    let elbow=point(side*(.293+.095*weight+.18*Math.sin(up*2.6)),1.126+.085*gait+up*.5,pump);
    let hand=point(side*(.306+.175*weight+.45*Math.sin(up*2.6)),.86+.286*gait+pump*.79+up*(1.06-.31*gait),.087+.145*gait+pump);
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
    if(p.card && side===1){
      mesh.box(hand[0]-.105,hand[1]+.015,hand[2]-.048,.21,.32,.096,
        color(p.card==='red'?'#ff2222':'#fff200'));
    }
    const cuff=between(shoulder,elbow,.59);
    mesh.beam(point(side*.095,1.515,0),point(side*.226,1.462,0),.022*size,ink,.027*size,4);
    mesh.ellipsoid(shoulder,[.094*size,.095*size,.095*size],kit,segments,4);
    mesh.limb(shoulder,cuff,.094*size,.083*size,kit,segments);
    mesh.beam(cuff,between(cuff,elbow,.22),.085*size,ink,.083*size,5);
    if(p.captain&&side===1)
      mesh.limb(between(shoulder,cuff,.45),between(shoulder,cuff,.93),.099*size,.094*size,color('#ffbd23'),8);
    mesh.limb(between(cuff,elbow,.22),elbow,.068*size,.056*size,sleeve,segments);
    mesh.limb(elbow,hand,.061*size,.042*size,sleeve,segments);
    if(p.keeper){
      mesh.limb(between(elbow,hand,.62),hand,.069*size,.084*size,dark,7);
      mesh.ellipsoid(hand,[.089*size,.112*size,.085*size],color('#fbf4dc'),9,5);
      mesh.beam(between(elbow,hand,.77),between(elbow,hand,.89),.081*size,color('#e9ff43'),.084*size,7);
    }else{
      if(side===1&&look.seed%3===1)mesh.limb(between(elbow,hand,.63),between(elbow,hand,.88),.057*size,.056*size,ink,6);
      mesh.ellipsoid(hand,[.064*size,.076*size,.06*size],tone,detail?9:6,detail?5:3);
    }
    if(p.flag&&side===1){
      const rise=p.flagRaised?1:-1;
      const cloth=(u:number,v:number):V3=>[
        hand[0]+rise*.065*v+u,hand[1]+rise*(.28+.42*v)-.14*u,
        hand[2]+u*(.36+.17*Math.sin(step+u*5))];
      mesh.beam(hand,cloth(0,1),.022,dark);
      for(let row=0;row<2;row++)for(let col=0;col<2;col++){
        const u=col*.27,v=row*.5;
        mesh.quad(cloth(u,v),cloth(u+.27,v),cloth(u+.27,v+.5),cloth(u,v+.5),
          color(row===col?'#ff5326':'#fff344'),true);
      }
    }
    mesh.ellipsoid(point(side*.052,1.708,.154),[.014*size,.011*size,.014*size],dark,6,3);
    if(detail){
      mesh.ellipsoid(point(side*.143,1.678,.004),[.021*size,.034*size,.022*size],tone,7,4);
      mesh.beam(point(side*.028,1.738,.157),point(side*.082,1.732,.139),.008*size,hair);
      mesh.ellipsoid(elbow,[.06*size,.061*size,.06*size],sleeve,7,4);
    }
  }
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

export function actorMesh(scene:ReturnType<typeof readMatchScene>,home:RGB,away:RGB,looks:Map<string,PlayerLook>,mesh=new Mesh(),light:CampusLight='day',matrix?:Float32Array) {
  drawGoalNets(mesh,scene.net);
  // Evita goleiro laranja ao lado de jogadores de amarelo, por exemplo.
  const keeperColors=[color('#23cf91'),color('#ff8619'),color('#45b9ff'),color('#c97aff'),color('#f7f4eb')];
  const contrast=(c:RGB)=>Math.min(...[home,away].map(k=>Math.hypot(c[0]-k[0],c[1]-k[1],c[2]-k[2])));
  keeperColors.sort((a,b)=>contrast(b)-contrast(a));
  for(const p of scene.people){
    // Evita construir milhares de vértices para quem está fora do enquadramento.
    if(matrix){
      const pt=project(matrix,[p.x,1,p.z],2,2);
      if(!pt||Math.abs(pt.x-1)>1+5/pt.depth||Math.abs(pt.y-1)>1+6/pt.depth)continue;
    }
    drawAthlete(mesh,p,p.keeper?keeperColors[p.team==='home'?0:1]:p.team==='home'?home:p.team==='away'?away:color('#d6e462'),looks.get(p.id),light,
    !!p.carrier || !!p.header || p.handPhase!==undefined || (p.x-scene.ball[0])**2+(p.z-scene.ball[2])**2<144);
  }
  const blur=Math.min(1,Math.max(0,scene.ball[1]-.15)*.5);
  shadow(mesh,scene.ball[0],scene.ball[2],.25+blur*.18,0,.19+blur*.16,.87-blur*.31,.082);
  drawBall(mesh,scene.ball);
  if(scene.reviewing){
    mesh.box(-5.08,2.63,35.44,10.16,.35,.23,color('#ffbb46'));
    mesh.box(4.15,2.91,35.62,.42,.31,.43,color('#f5a324'));
  }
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
