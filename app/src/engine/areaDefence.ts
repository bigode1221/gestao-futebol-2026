import type {Point} from './boxPlay';

const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));

// Na bola dividida, nem a intenção do passe nem o time do cobrador
// decidem o primeiro contato. A distância é medida no ponto de disputa.
export function aerialPriority(height:number,reach:number,gap:number,speed:number,
  heading:number,anticipation:number,keeper:boolean){
  const lift=clamp((reach-height)*.55,0,.36);
  const technique=(heading+anticipation-24)*.018;
  return lift+technique+Math.min(.15,speed*.025)+(keeper?.18:0)-gap*.46;
}

export function cornerZone(goal:number,point:Point,runner:Point,nearPost:number){
  const direction=goal===0?1:-1;
  const targetDepth=(runner.x-goal)*direction;
  const depth=clamp(targetDepth-1.1,2.5,13);
  return {x:goal+depth*direction,
    y:clamp(runner.y*.68+point.y*.19+nearPost*.13,21,47)};
}

// Com a luva ou o corpo já na trajetória, uma batida central exige menos
// deslocamento. Bola alta, chute muito próximo e finalização no canto
// reduzem a capacidade de reação. O pênalti tem uma resolução própria.
export function keeperShield(gap:number,height:number,travelTime:number,handling:number){
  if(gap>=.92||height>2.1)return 1;
  const centre=1-Math.pow(clamp(gap/.92,0,1),1.5);
  const time=clamp((travelTime-.16)/.44,0,1);
  const lift=clamp((height-1.1)/1,0,1);
  const strength=clamp(.43+time*.24+(handling-12)*.012-lift*.19,.22,.8);
  return 1-strength*centre;
}

// Perder um defensor não elimina a necessidade de fechar seu corredor.
// Um volante pode baixar, desde que outro jogador continue protegendo a sobra.
export function emergencyCover<T extends {slot:{macroHint:string;y:number};a:Point}>(
  group:T[],nearGoal:boolean,shortHanded:boolean){
  if(!shortHanded||!nearGoal||group.filter(p=>p.slot.macroHint==='MEI').length<2||group.filter(p=>p.slot.macroHint==='DEF').length>=4)return;
  return group.filter(p=>p.slot.macroHint==='MEI').sort((a,b)=>b.slot.y-a.slot.y)[0];
}

// No escanteio curto, o receptor precisa de espaço para girar.
// Se o adversário fechou a linha, o cobrador ainda pode buscar a área.
export function shortCornerOption(space:number,lane:number,decisions:number){
  const danger=clamp((3.8-Math.min(space,lane))/2.7,0,1);
  return 8-danger*(8+decisions*.28);
}

// Em uma devolução vinda da linha de fundo, o defensor pode acompanhar
// o curso da bola para fora da área. Não é preciso invertê-la contra a meta.
export function cutbackExit(origin:Point,contact:Point,sign:number,gap:number,retreat:number){
  const advance=(contact.x-origin.x)*sign;
  if(advance<.7||gap>1.17||retreat< -4.2||Math.abs(origin.y-34)<13)return;
  const lateral=Math.abs(origin.y-contact.y);
  return clamp(advance/Math.hypot(advance,lateral)*.62+.12+retreat*.032,.06,.68);
}
