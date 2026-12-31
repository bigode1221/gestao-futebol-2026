import type { MatchMicroStep, PitchDotState } from '../matchEngine';
import {attackDirection,framePeriod} from '../pitchOrientation';
import { FIELD_LENGTH, FIELD_WIDTH } from './scale';

const turn=2*Math.PI;
const dt=.25;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function smooth(value:number){
  const t=Math.min(1,Math.max(0,value));
  return t*t*(3-2*t);
}

// Ciclos completos por segundo. O passo encurta na desaceleração.
function cadence(speed:number){
  if(speed<2)return Math.min(.55+speed*.255,speed*1.1);
  if(speed<4.5)return 1.06+(speed-2)*.19;
  return Math.min(2.04,1.535+(speed-4.5)*.123);
}

// A perna curta troca de apoio com mais frequência, inclusive ao acelerar.
export function paperCadence(speed:number){
  if(speed<2)return Math.min(.57+speed*.48,speed*1.36);
  if(speed<4.5)return 1.53+(speed-2)*.176;
  return Math.min(2.57,1.97+(speed-4.5)*.168);
}

type Track={start:number;end:number;speed:Float32Array;phase:Float32Array;yaw:Float64Array;x:Float64Array;z:Float64Array};
const tracks=new WeakMap<MatchMicroStep[],Map<string,Track>>();
const delta=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const limit=(a:number,max:number)=>Math.max(-max,Math.min(max,a));

function heading(p:PitchDotState,prev:PitchDotState|undefined,frame:MatchMicroStep){
  const sign=attackDirection(p.team,framePeriod(frame)),forward=sign>0?0:Math.PI;
  const dx=(frame.ballX-p.x)*1.05,dz=(frame.ballY-p.y)*.68;
  // O goleiro acompanha a origem do chute. Depois que a bola o ultrapassa,
  // o alvo das luvas não pode fazer o tronco virar para a rede.
  if(p.slotIndex===0){
    if(p.intervention||frame.keeperHands===p.playerId)return forward;
    return forward+limit(Math.atan2(dz*sign,Math.max(2.5,dx*sign)),.84);
  }
  const vx=prev?(p.x-prev.x)*1.05:0,vz=prev?(p.y-prev.y)*.68:0;
  const base=p.facing??(Math.hypot(vx,vz)>.14?Math.atan2(vz,vx):forward);
  const setup=frame.officiating;
  if(setup?.taker===p.playerId&&['run','whistle','quick'].includes(setup.phase))
    return Math.atan2(setup.spot.y-p.y*.68,setup.spot.x-p.x*1.05);
  if(frame.aerialTouch?.id===p.playerId||frame.aerialTouch?.rival===p.playerId)
    return Math.hypot(dx,dz)>.08?Math.atan2(dz,dx):base;
  if(p.intervention?.time===0){
    const at=p.intervention.at;
    return Math.atan2(at.y-p.y*.68,at.x-p.x*1.05);
  }
  const kick=frame.passKick?.id===p.playerId?frame.passKick:frame.strike?.id===p.playerId?frame.strike:undefined;
  if(kick){
    // Em um recuo basta abrir o quadril. A perna completa o gesto.
    const toBall=Math.hypot(dx,dz)>.18?Math.atan2(dz,dx):base;
    return toBall+limit(delta(Math.atan2(kick.dz,kick.dx)-toBall),frame.passKick?.57:.95);
  }
  if(frame.ballCarrierId===p.playerId && Math.hypot(dx,dz)>.25)
    return base+limit(delta(Math.atan2(dz,dx)-base),1.17);
  return base;
}

// Resolver a separação uma vez por amostra evita trocar o lado da correção
// no meio da passada. O jogador que toca a bola mantém o próprio apoio.
function positionPlayers(frame:MatchMicroStep,paths:Map<string,Track>,i:number){
  const bodies=frame.dots.map(p=>{
    const path=paths.get(p.playerId)!;
    const kick=frame.passKick?.id===p.playerId||frame.strike?.id===p.playerId;
    const owner=frame.ballCarrierId===p.playerId;
    let x=(p.x-50)*1.05,z=(p.y-50)*.68;
    if(kick||owner&&frame.reception||p.playerId===frame.aerialTouch?.id){
      const dx=(frame.ballX-p.x)*1.05,dz=(frame.ballY-p.y)*.68;
      const range=Math.hypot(dx,dz);
      // Pequeno ajuste radial de apoio, independente do destino do passe.
      const high=(frame.reception?.height??0)>.62||frame.aerialTouch?.kind==='body';
      const shift=limit(range-(high?.34:.49),.34);
      const angle=range>.08?Math.atan2(dz,dx):path.yaw[i];
      x+=Math.cos(angle)*shift;z+=Math.sin(angle)*shift;
    }
    path.x[i]=x;path.z[i]=z;
    return {path,team:p.team,fixed:kick||owner||!!p.intervention};
  });
  for(let pass=0;pass<5;pass++){
    let moved=false;
    for(let j=0;j<bodies.length;j++)for(let k=j+1;k<bodies.length;k++){
      const a=bodies[j],b=bodies[k];
      if(a.fixed&&b.fixed)continue;
      const gap=a.team===b.team?1.18:.76;
      const dx=b.path.x[i]-a.path.x[i],dz=b.path.z[i]-a.path.z[i];
      if(Math.abs(dx)>=gap||Math.abs(dz)>=gap)continue;
      const distance=Math.hypot(dx,dz);
      if(distance>=gap-.001)continue;
      const deficit=gap-distance;
      const x=distance>1e-6?dx/distance*deficit:deficit;
      const z=distance>1e-6?dz/distance*deficit:0;
      const share=a.fixed?0:b.fixed?1:.5;
      a.path.x[i]-=share*x;a.path.z[i]-=share*z;
      b.path.x[i]+=(1-share)*x;b.path.z[i]+=(1-share)*z;
      moved=true;
    }
    if(!moved)break;
  }
}

// Integra a cadência uma vez por minuto gravado. Repetir, pausar ou buscar
// um quadro dá a mesma passada, mesmo que o aparelho tenha pulado quadros.
export function movementTracks(frames:MatchMicroStep[]){
  const cached=tracks.get(frames);
  if(cached)return cached;
  const paths=new Map<string,Track>();
  const last=new Map<string,PitchDotState>();
  for(let i=0;i<frames.length;i++){
    for(const p of frames[i].dots){
      const id=p.playerId,prev=last.get(id);
      let track=paths.get(id);
      if(!track){
        const count=frames.length;
        track={start:i,end:i,speed:new Float32Array(count),phase:new Float32Array(count),
          yaw:new Float64Array(count),x:new Float64Array(count),z:new Float64Array(count)};
        paths.set(id,track);
      }
      if(prev&&i){
        const v=Math.hypot((p.x-prev.x)*FIELD_LENGTH/100,(p.y-prev.y)*FIELD_WIDTH/100)/dt;
        // Uma reposição pode recolocar o time inteiro em outro ponto.
        const speed=v>12?0:v;
        track.speed[i-1]=i===1?speed:(track.speed[i-1]+speed)*.5;
        track.speed[i]=speed;
      }
      track.end=i;
      track.yaw[i]=heading(p,prev,frames[i]);
      last.set(id,p);
    }
    positionPlayers(frames[i],paths,i);
  }
  for(const {speed,phase,yaw,start,end} of paths.values()){
    // Antecipar com um passo, atravessar ±π pelo menor arco e limitar a velocidade
    // angular. A busca no replay independe da taxa de quadros da tela.
    for(let i=start+1;i<=end;i++){
      const aim=yaw[i]+.3*delta(yaw[Math.min(i+1,end)]-yaw[i]);
      yaw[i]=yaw[i-1]+limit(delta(aim-yaw[i-1]),speed[i]>4?.70:.95);
    }
    let rate=paperCadence(speed[0]);
    for(let i=1;i<frames.length;i++){
      const next=paperCadence(speed[i]);
      phase[i]=phase[i-1]+turn*dt*(rate+next)*.5;
      rate=next;
    }
  }
  tracks.set(frames,paths);
  return paths;
}

export function movementAt(path:Track|undefined,i:number,f:number,offset:number){
  if(!path||i>path.end||i<path.start)return {speed:0,step:offset};
  const {speed,phase}=path;
  const {start,end}=path;
  const next=Math.min(i+1,end);
  // Curva cúbica com tangente compartilhada entre amostras.
  function sample(v:Float64Array){
    const a=v[i],b=v[next],d=b-a;
    const left=i>start?(b-v[i-1])*.5:d,right=next<end?(v[next+1]-a)*.5:d;
    const tangent=(s:number)=>s*d>0?limit(s,1.5*Math.abs(d)):0;
    return a+d*smooth(f)+f*(1-f)*((1-f)*tangent(left)-f*tangent(right));
  }
  return {speed:mix(speed[i],speed[next],f),step:offset+mix(phase[i],phase[next],f),
    yaw:sample(path.yaw),x:sample(path.x),z:sample(path.z)};
}

// Um ciclo começa no contato do calcanhar direito. A caminhada tem dois
// apoios simultâneos. No trote e na corrida há uma fase de voo entre apoios.
export function gaitAt(speed:number,step:number,size:number,strength=1){
  const motion=smooth((speed-.1)/.65)*strength;
  const jog=smooth((speed-1.55)/1.05),run=smooth((speed-3.85)/1.65);
  const stance=.59-.23*jog-.135*run;
  const span=Math.min(.9,speed*stance/(Math.max(.1,cadence(speed))*size))*motion;
  const cycle=step/turn-Math.floor(step/turn);
  const vertical=Math.cos(2*turn*(cycle-stance*.5));
  const bounce=motion*(-.039-.03*jog+.009*run+(.021-.055*jog-.02*run)*vertical);
  const lean=motion*(.035+.073*jog+.114*run);
  const swing=Math.cos(step+.48)*motion;
  const twist=-swing*(.075+.065*jog+.06*run);
  const sway=motion*(.04-.026*jog)*Math.cos(step-Math.PI*stance);
  return {motion,jog,run,cycle,stance,span,bounce,lean,swing,twist,sway};
}

export function limbAt(g:ReturnType<typeof gaitAt>,side:number){
  const {motion,jog,run,cycle,stance,span}=g;
  const phase=(cycle+(side===1?0:.5))%1;
  const u=Math.max(0,(phase-stance)/(1-stance));
  const land=span*(.46-.063*jog-.044*run);
  const release=smooth((phase/stance-.67)/.33)*(1-smooth(u/.37));
  const heel=Math.sin(Math.PI*u);
  const recovery=heel*heel*(1.48-u)+jog*.124*Math.sin(2*Math.PI*u)*heel;
  const rise=(release*(.089+.031*jog)+recovery*(.103+.181*jog+.178*run))*motion;
  // A sola recua na velocidade do corpo até a saída da ponta do pé.
  const reach=phase<stance ? land-span*phase/stance
    : land-span*(1-smooth(u))-Math.min(.155,span*(1-stance)/(turn*stance))*(.9-.25*u)*Math.sin(turn*u);
  const toe=motion*(.13*Math.cos(turn*phase)*(1-jog)-.51*release-(.32+.42*jog+.25*run)*recovery);
  const pump=-side*g.swing;
  const arm=pump*(.34+.18*jog+.139*run)-motion*(.09+.132*jog+.048*run);
  const elbow=.31+motion*(.08+.67*jog+.21*run)+pump*.15;
  return {rise,reach,toe,arm,elbow};
}
