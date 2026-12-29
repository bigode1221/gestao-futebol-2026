import type { MatchMicroStep, PitchDotState } from '../matchEngine';
import type { Person } from './actors';
import { fallback,type PlayerLook } from './athlete';
import { color,type Mesh,type V3 } from './mesh';
import { limbs } from './rig';
import { FIELD_LENGTH,FIELD_WIDTH } from './scale';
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

function line(dots:PitchDotState[],ballX:number,north:boolean){
  const sign=north?1:-1;
  let first=-Infinity,second=-Infinity;
  for(const dot of dots)if(dot.team===(north?'away':'home')){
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
    const card=frame.signal?.card;
    if(booking&&i-booking.at>=7)booking=undefined;
    if(card&&frame.referee){
      const offender=frame.signal?.offender;
      const dot=frame.dots.find(p=>p.playerId===offender)??frames[i-1]?.dots.find(p=>p.playerId===offender);
      if(dot){
        const player={x:pitchX(dot.x),z:pitchZ(dot.y)};
        const gap=distance({x:player.x-a.x,z:player.z-a.z});
        const run=Math.min(7,Math.max(0,gap-1.65))/(gap||1);
        booking={at:i,player,stop:{x:lerp(a.x,player.x,run),z:lerp(a.z,player.z,run)},color:card.color};
      }
    }
    bookings.push(booking);
    // Aproximação, parada com o braço erguido e volta ao lance.
    for(let j=0;j<samples;j++){
      const f=j/samples;
      let x=lerp(a.x,b.x,f),z=lerp(a.z,b.z,f);
      if(booking){
        const age=i+f-booking.at,approach=ease(age/.625),leave=ease((age-1.5)/5.5);
        x=lerp(lerp(a.x,booking.stop.x,approach),x,leave);
        z=lerp(lerp(a.z,booking.stop.z,approach),z,leave);
      }
      refs.push({x,z});
    }
    north.push({x:line(frame.dots,frame.ballX,true),z:-34.65});
    south.push({x:line(frame.dots,frame.ballX,false),z:34.65});
  }
  return {ref:track(refs,samples),north:track(north),south:track(south),bookings};
}
const cached=new WeakMap<MatchMicroStep[],ReturnType<typeof paths>>();

export function addOfficials(people:Person[],frames:MatchMicroStep[],i:number,f:number,
  ball:V3,dots:PitchDotState[],ballX:number,flag:boolean){
  let path=cached.get(frames);
  if(!path&&frames.length){path=paths(frames);cached.set(frames,path);}
  const focus={x:ball[0],z:ball[2]},booking=path?.bookings[i],time=i+f;
  const ref:Person={id:'referee',team:'official',...(path
    ?locate(path.ref,time*samples,booking?.player??focus)
    :{x:ball[0]-5,z:ball[2]+5,dx:5,dz:-5,speed:0,step:0})};
  if(booking){
    const age=time-booking.at;
    ref.lift=ease((age-.35)/.25)*(1-ease((age-1.5)/.55));
    if(age>.6&&age<1.5)ref.card=booking.color==='yellow'||(booking.color==='second'&&age<.83)?'yellow':'red';
  }
  people.push(ref);
  for(const north of [true,false]){
    const pos=path?locate(north?path.north:path.south,time,focus)
      :{x:line(dots,ballX,north),z:north?-34.65:34.65,dx:0,dz:north?1:-1,speed:0,step:0};
    people.push({...pos,team:'official',id:north?'assistant-north':'assistant-south',
      flag:true,flagRaised:flag&&(north?ball[0]>=0:ball[0]<0)});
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
    const at=(u:number,v:number):V3=>[x+u,y+rise*(.14+v)-u*.083,z+u*(.37+.17*Math.sin(p.step+u*5))];
    mesh.beam([x,y,z],at(0,.433),.023,dark);
    for(let row=0;row<2;row++)for(let col=0;col<2;col++){
      const u=col*.27,v=row*.21;
      mesh.quad(at(u,v),at(u+.27,v),at(u+.27,v+.21),at(u,v+.21),color(row===col?'#ff5326':'#fff344'),true);
    }
  }
}
