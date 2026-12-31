import { AIR_DRAG, GRAVITY, descendingTime } from './ballPhysics';
import type { TeamTactic } from './types';

type Point = {x:number; y:number};
type Distribution = TeamTactic['inTransition']['gkDistribution'];
export type GoalKick = 'curto' | 'elevado' | 'longo';
export const goalKickLabel = {
    curto:'Tiro de meta curto', elevado:'Tiro de meta por cima', longo:'Tiro de meta longo'
};

// A aproximação começa atrás da bola, com espaço para o balanço da perna.
export function goalKickStart(spot:Point, sign:number, order:Distribution, left:boolean):Point {
    const run = order==='longo' ? 3.25 : order==='rapido' ? 1.45 : 2.35;
    return {x:Math.max(.5,Math.min(104.5,spot.x-sign*run)),y:spot.y+sign*(left?1:-1)*run*.19};
}

export function goalKickType(order:Distribution, length:number, progress:number, lane:number, space:number):GoalKick {
    if (length>=36 || (order==='longo' && progress>18 && length>=25)) return 'longo';
    if (length>23 || (length>=14 && lane<2.1 && space>3)) return 'elevado';
    return 'curto';
}

// A mira é o ponto de disputa na descida. A bola sem contato ainda percorre
// o trecho restante até o gramado. A força disponível limita o impulso total.
export function goalKickArc(from:Point, aim:Point, type:'elevado'|'longo', strength:number, feet:number) {
    const dx=aim.x-from.x, dy=aim.y-from.y, length=Math.max(.1,Math.hypot(dx,dy));
    const long=type==='longo';
    const arrival=long ? 1.72 : 1.08;
    const seconds=long ? 1.04+length/29 : .82+length/33;
    const speed=length/seconds + .5*AIR_DRAG*seconds;
    const lift=.5*GRAVITY*seconds+arrival/seconds;
    const power=Math.min(1,(18.5+.34*strength+.19*feet)/Math.hypot(speed,lift));
    const vx=dx/length*speed*power, vy=dy/length*speed*power, vz=lift*power;
    const time=descendingTime(0,vz,arrival);
    const scale=time*(1-.5*AIR_DRAG*time/(speed*power));
    return {vx,vy,vz,z:0,destination:{x:from.x+vx*scale,y:from.y+vy*scale}};
}
