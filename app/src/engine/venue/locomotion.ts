import type { MatchMicroStep, PitchDotState } from '../matchEngine';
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

type Track={speed:Float32Array; phase:Float32Array};
const tracks=new WeakMap<MatchMicroStep[],Map<string,Track>>();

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
        track={speed:new Float32Array(frames.length),phase:new Float32Array(frames.length)};
        paths.set(id,track);
      }
      if(prev&&i){
        const v=Math.hypot((p.x-prev.x)*FIELD_LENGTH/100,(p.y-prev.y)*FIELD_WIDTH/100)/dt;
        // Uma reposição pode recolocar o time inteiro em outro ponto.
        const speed=v>12?0:v;
        track.speed[i-1]=i===1?speed:(track.speed[i-1]+speed)*.5;
        track.speed[i]=speed;
      }
      last.set(id,p);
    }
  }
  for(const {speed,phase} of paths.values()){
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
  if(!path)return {speed:0,step:offset};
  const {speed,phase}=path;
  const next=Math.min(i+1,speed.length-1);
  return {speed:mix(speed[i],speed[next],f),step:offset+mix(phase[i],phase[next],f)};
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
