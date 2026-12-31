import {clearKeeper} from '../officiating';
import { attackDirection, framePeriod, type Period } from '../pitchOrientation';
import type { MatchMicroStep, PitchDotState } from '../matchEngine';
import type { Person } from './actors';
import { fallback,type PlayerLook } from './athlete';
import { color,type Mesh,type V3 } from './mesh';
import { limbs } from './rig';
import { FIELD_LENGTH,FIELD_WIDTH,TURF_Y } from './scale';
import { paperCadence } from './locomotion';

const pitchX=(x:number)=>(x-50)*FIELD_LENGTH/100;
const pitchZ=(y:number)=>(y-50)*FIELD_WIDTH/100;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
const uniform=color('#d6ed54'),dark=color('#1d2030');
export const officialLooks=new Map<string,PlayerLook>([
  ['referee',{...fallback,seed:19,hair:'#241923',hairStyle:1,skin:'#c68759'}],
  ['assistant-north',{...fallback,seed:52,hair:'#191b21',hairStyle:0,skin:'#955533'}],
  ['assistant-south',{...fallback,seed:63,hair:'#412321',hairStyle:3,skin:'#edb58b'}],
]);
export const refereeKit=(home:V3,away:V3)=>[home,away].every(c=>Math.hypot(c[0]-uniform[0],c[1]-uniform[1],c[2]-uniform[2])>.42)
  ?uniform:color('#191f33');

type Pos={x:number;z:number};
type Segment={start:Pos; dx:number; dz:number; speed:number; step:number; phase:number};
const distance=(v:Pos)=>Math.hypot(v.x,v.z);

function line(dots:PitchDotState[],ballX:number,north:boolean,period:Period){
  const sign=north?1:-1;
  let first=-Infinity,second=-Infinity;
  for(const dot of dots)if(attackDirection(dot.team,period)===-sign){
    const x=sign*pitchX(dot.x);
    if(x>first){second=first;first=x;}
    else if(x>second)second=x;
  }
  return sign*Math.max(0,Number.isFinite(second)?second:first,sign*pitchX(ballX));
}

// O deslocamento, a frente do corpo e a passada vêm da mesma trajetória.
// O acumulador é indexado pelo instante gravado, inclusive ao rebobinar.
function track(points:Pos[],samples=1){
  let step=0;
  return points.map((start,i):Segment=>{
    const end=points[i+1]??start;
    const dx=end.x-start.x,dz=end.z-start.z;
    const speed=Math.min(9,Math.hypot(dx,dz)*4*samples);
    const phase=paperCadence(speed)*Math.PI/(2*samples);
    const part={start,dx,dz,speed,step,phase};
    step+=phase;
    return part;
  });
}
function locate(path:Segment[],t:number,lookAt:Pos){
  const i=Math.min(path.length-1,Math.floor(t)),f=t-i;
  const {start,dx,dz,speed,step,phase}=path[i];
  const x=start.x+dx*f,z=start.z+dz*f;
  return {x,z,speed,step:step+phase*f,
    dx:speed>1e-5?dx:lookAt.x-x,dz:speed>1e-5?dz:lookAt.z-z};
}

type Booking={at:number;player:Pos;stop:Pos;color:string};
const samples=8;
function paths(frames:MatchMicroStep[]){
  const refs:Pos[]=[],bookings:(Booking|undefined)[]=[];
  const north:Pos[]=[],south:Pos[]=[];
  let booking:Booking|undefined;
  for(let i=0;i<frames.length;i++){
    const frame=frames[i],next=frames[i+1]??frame;
    const ref=frame.referee??next.referee??frames[i-1]?.referee;
    const a=ref?{x:pitchX(ref.x),z:pitchZ(ref.y)}:{x:pitchX(frame.ballX)-5,z:pitchZ(frame.ballY)+5};
    const b=next.referee?{x:pitchX(next.referee.x),z:pitchZ(next.referee.y)}
      :!ref?{x:pitchX(next.ballX)-5,z:pitchZ(next.ballY)+5}:a;
    const card=frame.officiating?undefined:frame.signal?.card;
    if(booking&&i-booking.at>=7)booking=undefined;
    if(card&&frame.referee){
      const offender=frame.signal?.offender;
      const dot=frame.dots.find(p=>p.playerId===offender)??frames[i-1]?.dots.find(p=>p.playerId===offender);
      if(dot){
        const player={x:pitchX(dot.x),z:pitchZ(dot.y)};
        const gap=distance({x:player.x-a.x,z:player.z-a.z});
        const run=Math.min(7,Math.max(0,gap-(dot.slotIndex===0?3.2:1.65)))/(gap||1);
        booking={at:i,player,stop:{x:lerp(a.x,player.x,run),z:lerp(a.z,player.z,run)},color:card.color};
      }
    }
    bookings.push(booking);
    const keepers=frame.dots.filter(d=>d.slotIndex===0).map(d=>{
      const to=next.dots.find(p=>p.playerId===d.playerId)??d;
      return {d,to};
    });
    // Aproximação, parada com o braço erguido e volta ao lance.
    for(let j=0;j<samples;j++){
      const f=j/samples;
      let x=lerp(a.x,b.x,f),z=lerp(a.z,b.z,f);
      if(booking){
        const age=i+f-booking.at,approach=ease(age/.625),leave=ease((age-1.5)/5.5);
        x=lerp(lerp(a.x,booking.stop.x,approach),x,leave);
        z=lerp(lerp(a.z,booking.stop.z,approach),z,leave);
      }
      // Desviar antes de calcular orientação e passada, inclusive nos replays antigos.
      const ref={x:x+52.5,y:z+34};
      for(const {d,to} of keepers)clearKeeper(ref,{x:lerp(d.x,to.x,f)*1.05,y:lerp(d.y,to.y,f)*.68},3.1);
      refs.push({x:ref.x-52.5,z:ref.y-34});
    }
    north.push({x:line(frame.dots,frame.ballX,true,framePeriod(frame)),z:-34.65});
    south.push({x:line(frame.dots,frame.ballX,false,framePeriod(frame)),z:34.65});
  }
  return {ref:track(refs,samples),north:track(north),south:track(south),bookings};
}
const cached=new WeakMap<MatchMicroStep[],ReturnType<typeof paths>>();

export function addOfficials(people:Person[],frames:MatchMicroStep[],i:number,f:number,
  ball:V3,dots:PitchDotState[],ballX:number,flag:boolean,period:Period=1,referee?:{x:number;y:number}){
  let path=cached.get(frames);
  if(!path&&frames.length){path=paths(frames);cached.set(frames,path);}
  const focus={x:ball[0],z:ball[2]},booking=path?.bookings[i],time=i+f;
  const x=referee?referee.x-FIELD_LENGTH/2:ball[0]-5;
  const z=referee?referee.y-FIELD_WIDTH/2:ball[2]+5;
  const ref:Person={id:'referee',team:'official',...(path
    ?locate(path.ref,time*samples,booking?.player??focus)
    :{x,z,dx:ball[0]-x,dz:ball[2]-z,speed:0,step:0})};
  // O árbitro e o goleiro podem se cruzar entre dois quadros do motor.
  const at={x:ref.x+52.5,y:ref.z+34};
  for(const p of people)if(p.keeper)clearKeeper(at,{x:p.x+52.5,y:p.z+34},3);
  ref.x=at.x-52.5;ref.z=at.y-34;
  if(booking){
    const age=time-booking.at;
    ref.lift=ease((age-.35)/.25)*(1-ease((age-1.5)/.55));
    if(age>.6&&age<1.5)ref.card=booking.color==='yellow'||(booking.color==='second'&&age<.83)?'yellow':'red';
  }
  const frame=frames[i],cue=frame?.officiating;
  if(cue){
    const side=attackDirection(cue.side,period);
    const phase=cue.phase;
    const age=cue.age+f*.25;
    const spot={x:cue.spot.x-52.5,z:cue.spot.y-34};
    const aim=(x:number,z:number)=>{if(!ref.speed){ref.dx=x-ref.x;ref.dz=z-ref.z;}};
    if(phase==='card'&&cue.card){
      const player=people.find(p=>p.id===cue.offender);
      const at=cue.booked?.at;
      if(player || at){
        ref.dx=(player?.x??at!.x-52.5)-ref.x;
        ref.dz=(player?.z??at!.y-34)-ref.z;
        if(player){player.dx=-ref.dx;player.dz=-ref.dz;player.speed=0;}
      }else aim(spot.x,spot.z);
      ref.lift=ease(age/.25);
      if(age>=.18)ref.card=cue.card.color==='second'?(age<.82?'yellow':'red'):cue.card.color;
    }else if(phase==='advantage'||phase==='decision'&&cue.kind==='free_kick'){
      ref.instruction=phase==='advantage'?'advantage':'direction';
      ref.pointing=side;
      if(!ref.speed){ref.dx=side;ref.dz=0;}
    }else if(phase==='whistle'){
      aim(spot.x,spot.z);ref.instruction='whistle';ref.pointing=side;
      if(cue.kind==='indirect')ref.lift=1;
    }else if(cue.kind==='indirect' && (phase==='decision'||phase==='quick'||phase==='clear'||phase==='run'||phase==='released')){
      ref.instruction='indirect';
    }else if(phase==='wall'){
      ref.instruction='wall';
      if(ref.speed<2){
        const w=cue.wall[Math.floor(cue.wall.length/2)];
        if(w)aim(w.at.x-52.5,w.at.y-34);
      }
    }else if(phase==='decision'||phase==='mark'){
      ref.instruction='point';aim(spot.x,spot.z);
    }else if(phase==='check'||phase==='clear'||phase==='treatment'||phase==='review'){
      ref.instruction='wait';
    }
  }
  people.push(ref);
  for(const north of [true,false]){
    const pos=path?locate(north?path.north:path.south,time,focus)
      :{x:line(dots,ballX,north,period),z:north?-34.65:34.65,dx:0,dz:north?1:-1,speed:0,step:0};
    const kind=frame?.restartKind;
    const touch=kind==='throw',goal=kind==='goal_kick',corner=kind==='corner';
    const relevant=north?ball[0]>=0:ball[0]<0;
    const lifted=(cue?.offside?cue.phase==='decision':flag)&&relevant;
    const indicate=touch?north===(frame.ballY<50):relevant&&(goal||corner);
    const assistant:Person={...pos,team:'official',id:north?'assistant-north':'assistant-south',
      flag:true,flagRaised:lifted};
    if(indicate && frame.restartSide){
      const dir=attackDirection(frame.restartSide,period);
      assistant.flagAngle=touch?Math.PI/4:goal?0:-Math.PI/4;
      assistant.flagDirection=touch?[dir,0]:corner?[north?.707:-.707,north?.707:-.707]:[0,north?1:-1];
      if(!assistant.speed)[assistant.dx,assistant.dz]=assistant.flagDirection;
    }
    people.push(assistant);
  }
}

// Os acessórios seguem o osso da mão, inclusive na troca de câmera e na pausa.
export function drawSignal(mesh:Mesh,p:Person,pose:Float32Array){
  if(!p.card&&!p.flag)return;
  const h=limbs[1].hand*16+12;
  const x=pose[h],y=pose[h+1],z=pose[h+2];
  if(p.card){
    const c=color(p.card==='red'?'#ff242b':'#ffdf16');
    mesh.box(x-.111,y+.034,z-.045,.222,.33,.09,dark);
    mesh.box(x-.101,y+.044,z-.049,.202,.31,.098,c);
  }
  if(p.flag){
    const rise=p.flagRaised?1:-1;
    const at=(u:number,v:number):V3=>{
      if(p.flagAngle===undefined)return [x+u,y+rise*(.14+v)-u*.083,z+u*(.37+.17*Math.sin(p.step+u*5))];
      const forward=(v+.14)*Math.cos(p.flagAngle)+u*Math.sin(p.flagAngle);
      const [dx,dz]=p.flagDirection??[p.dx,p.dz];
      return [x+forward*dx,y+(v+.14)*Math.sin(p.flagAngle)-u,z+forward*dz];
    };
    mesh.beam([x,y,z],at(0,.433),.023,dark);
    for(let row=0;row<2;row++)for(let col=0;col<2;col++){
      const u=col*.27,v=row*.21;
      mesh.quad(at(u,v),at(u+.27,v),at(u+.27,v+.21),at(u,v+.21),color(row===col?'#ff5326':'#fff344'),true);
    }
  }
}

// A espuma é desenhada no gramado a partir dos mesmos pontos usados na conferência.
export function drawMarks(mesh:Mesh,cue?:MatchMicroStep['officiating']){
  if(!cue?.wall.length || !['wall','clear','whistle','run','released'].includes(cue.phase))return;
  const white=color('#f8fff9');
  const mark=(x:number,y:number):V3=>[x-52.5,TURF_Y+.025,y-34];
  const first=cue.wall[0].at,last=cue.wall.at(-1)!.at;
  const x=(first.x+last.x)/2,y=(first.y+last.y)/2;
  const length=Math.hypot(x-cue.spot.x,y-cue.spot.y);
  const dx=(x-cue.spot.x)/length,dy=(y-cue.spot.y)/length;
  const width=cue.wall.length*.455+.15;
  const at=(t:number)=>mark(x-.19*dx-t*dy,y-.19*dy+t*dx);
  const end=cue.phase==='wall'?-width+2*width*ease((cue.age-.5)/.65):width;
  if(end>-width)mesh.beam(at(-width),at(end),.047,white);
  const circle=(angle:number)=>mark(cue.spot.x+.38*Math.cos(angle),cue.spot.y+.38*Math.sin(angle));
  for(let i=0;i<14;i++)mesh.beam(circle(i*.4),circle((i+1)*.4),.034,white);
}
