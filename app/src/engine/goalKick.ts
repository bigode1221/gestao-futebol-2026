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

type Outlet={
    order:Distribution;type:GoalKick;progress:number;
    centreBack:boolean;wide:boolean;pivot:boolean;support:number;
    playOut:boolean;counter:boolean;pressure:number;
    feet:number;decisions:number;touch:number;aerial:number;rivalAerial:number;
    reading:import('./passReading').PassReading;
};

// Comparar os destinos depois de projetar o corte e o domínio. Um chutão
// disputado no campo rival tem custo diferente de uma perda na própria área.
export function keeperOutlet(o:Outlet){
    const {reading:r,type,order}=o;
    const short=type==='curto',long=type==='longo';
    // Uma passada para orientar o domínio e outra para soltar a bola.
    // Perto da meta, reservar espaço mesmo para um receptor habilidoso.
    const caution=(12-o.touch)*.08+(12-o.feet)*.05+(12-o.decisions)*.04;
    const margin=short?Math.max(2.9,3.5+caution):Math.max(1.9,2.65+caution);
    const blocked=r.kind==='interceptável'||r.kind==='fora de alcance';
    if(blocked || o.progress < -2)return;
    if(short){
        if(r.reject || r.space<margin || r.lane<1.4 || (o.pressure<3 && o.progress<4))return;
        const room=Math.min(1,(r.space-margin)/3, (r.lane-1.4)/2);
        const confidence=(o.feet+o.touch-24)*.08;
        const score=5.2+1.9*room+confidence+(o.playOut ? .75 : 0)+Math.min(2,o.support)*.25
            +(order==='curto_zagueiros'&&o.centreBack?2:0)+(order==='laterais'&&o.wide?2:0)
            -Math.max(0,4-o.pressure)*.5;
        return {score,reason:o.wide?'Lado livre para receber':'Linha de passe e tempo para dominar'};
    }
    if(!long){
        if(r.reject || r.space<margin || r.lane<1.15)return;
        const score=4.35+Math.min(6,r.space)*.28+Math.min(30,o.progress)*.035
            +(order==='laterais'&&o.wide?3:0)+(order==='rapido'&&o.progress>14?1.5:0);
        return {score,reason:o.wide?'Corredor livre além da pressão':'Apoio livre após a primeira linha'};
    }
    if(o.progress<18 || r.kind==='cercado' && !o.support)return;
    const duel=r.space<2.5;
    const aerialEdge=o.aerial-o.rivalAerial;
    if(duel && !o.support && !o.pivot && aerialEdge<0)return;
    const contest=duel?aerialEdge*.22+(o.pivot ? .75 : 0)-1:Math.min(7,r.space)*.21;
    const score=2.35+contest+Math.min(o.progress,50)*.035+Math.min(o.support,2)*.55
        +(order==='longo'?4.3:0)+(order==='rapido'&&o.counter?1.25:0)
        +(!o.playOut ? .6 : 0)+Math.max(0,4-o.pressure)*.5;
    return {score,reason:duel?(o.support?'Disputa pelo alto com apoio na sobra':'Disputa pelo alto longe da área'):'Espaço nas costas da primeira linha'};
}
