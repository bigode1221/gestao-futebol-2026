import type { LiveMatchState, MatchMicroStep } from './matchEngine';
import type { Side } from './matchClock';
import type { SpatialState } from './spatialMatch';

export type Period = 1 | 2;
type Point = {x:number; y:number};

// O relógio já prepara o período seguinte ao apitar o intervalo. A imagem
// de 45 + acréscimos ainda pertence ao primeiro tempo, inclusive na pausa.
export function pitchPeriod(s:Pick<LiveMatchState,'minute'|'clock'>):Period {
    if (s.minute===45) return 1;
    return s.clock?.period ?? (s.minute>45 ? 2 : 1);
}

export function framePeriod(frame:MatchMicroStep|undefined, live?:LiveMatchState):Period {
    if (!frame) return live ? pitchPeriod(live) : 1;
    return frame.clockAtFrame?.period ?? ((frame.minuteAtFrame??0)>45 ? 2 : 1);
}

export function attackDirection(side:Side, period:Period):1|-1 {
    return (side==='home')===(period===1) ? 1 : -1;
}

// Rotação de 180° em torno do centro, nunca uma reflexão. O corredor
// esquerdo de cada equipe continua à esquerda de quem está atacando.
export function fieldPoint(p:Point, period:Period):Point {
    return period===1 ? {x:p.x,y:p.y} : {x:105-p.x,y:68-p.y};
}
export function fieldPercent(p:Point, period:Period):Point {
    const at=fieldPoint(p,period);
    return {x:at.x/105*100,y:at.y/68*100};
}
export function tacticalPoint(slot:Point, side:Side, period:Period):Point {
    return attackDirection(side,period)>0 ? {x:100-slot.y,y:slot.x} : {x:slot.y,y:100-slot.x};
}

// Os dois tempos alimentam a mesma grade relativa às táticas.
export function heatCell(index:number, period:Period):number {
    return period===1 ? index : 59-index; // 10 colunas × 6 linhas
}

// O motor calcula as duas equipes no referencial tático (mandante para
// a direita). Fora do passo de simulação, o estado usa o campo do estádio.
// Trocar o referencial duas vezes recupera o mesmo lance. Os registros de
// lances passados e as coordenadas relativas das táticas não são alterados.
export function orientSpatial(z:SpatialState, period:Period) {
    if ((z.pitchPeriod??1)===period) return;
    const turn=(p:Point)=>fieldPoint(p,2);
    const reverse=(v:{vx:number;vy:number})=>{v.vx=-v.vx;v.vy=-v.vy;};
    const b=z.ball, f=b.flight;
    if (f) {
        f.origin=turn(f.origin);
        if(f.destination)f.destination=turn(f.destination);
        reverse(f);
        if(f.keeperDive!==undefined)f.keeperDive=-f.keeperDive;
    }
    if(b.adjustment)b.adjustment.target=turn(b.adjustment.target);
    if(b.carry)b.carry.target=turn(b.carry.target);
    if(z.control){
        z.control.spot=turn(z.control.spot);
        if(z.control.booked)z.control.booked.at=turn(z.control.booked.at);
        for(const w of z.control.wall)w.at=turn(w.at);
    }
    if(z.advantage)z.advantage.at=turn(z.advantage.at);
    if(z.referee)z.referee=turn(z.referee);
    if(z.visualAt)z.visualAt=turn(z.visualAt);
    if(z.throwMotion)z.throwMotion={...z.throwMotion,inward:-z.throwMotion.inward};
    for(const early of z.pendingPenalty?.check.early??[])early.at=turn(early.at);
    for(const a of z.agents){
        if(a.intervention)a.intervention={...a.intervention,at:turn(a.intervention.at)};
        Object.assign(a,turn(a));
        reverse(a);
        if(a.facing!==undefined)a.facing=a.facing>0?a.facing-Math.PI:a.facing+Math.PI;
    }
    Object.assign(b,turn(b));
    z.pitchPeriod=period;
}
