import type { MacroPosition } from './types';
import type { Side } from './matchClock';
import type { Point } from './boxPlay';
import type { PossessionLog } from './possessionMetrics';
import type { CarryPlan } from './carryReading';

type Totals={
    carries:number;metres:number;progress:number;takeOns:number;beaten:number;shields:number;losses:number;
};
type Segment={
    side:Side;position:MacroPosition;player:string;metres:number;progress:number;
    marker?:string;shielding?:boolean;
};
export type CarryLedger={
    owner?:Side;active?:Segment;loose?:Segment;
    home:Partial<Record<MacroPosition,Totals>>;
    away:Partial<Record<MacroPosition,Totals>>;
    players:Record<string,Totals>;
};
type Stats={carries?:CarryLedger;possessions?:PossessionLog;home:{possessionCount:number};away:{possessionCount:number}};
const totals=():Totals=>({carries:0,metres:0,progress:0,takeOns:0,beaten:0,shields:0,losses:0});
function add(log:CarryLedger,run:Segment,key:keyof Totals,n=1){
    (log[run.side][run.position]??=totals())[key]+=n;
    (log.players[run.player]??=totals())[key]+=n;
}

// Uma bola desviada ainda não é perda. A posse só muda no domínio ou
// termina na interrupção. Um passe ou um chute já encerra a condução.
export function control(t:Stats,side:Side,player:string,position?:MacroPosition){
    const log:CarryLedger=t.carries??={home:{},away:{},players:{}};
    // Em campo, o diário de posses também trata anulações e vantagens.
    if(!t.possessions && log.owner!==side)t[side].possessionCount++;
    const run=log.loose??log.active;
    if(run && run.side!==side && (run.metres>=2 || run.shielding!==undefined))add(log,run,'losses');
    if(log.active?.player!==player)log.active=undefined;
    if(position)log.active??={side,position,player,metres:0,progress:0};
    log.loose=undefined;
    log.owner=side;
}
export function release(t:Stats,loose=false){
    const log=t.carries;
    if(!log)return;
    if(loose && log.active)log.loose=log.active;
    log.active=undefined;
}
export function interrupt(t:Stats,receiving:Side){
    const log=t.carries;
    if(!log)return;
    const run=log.loose??log.active;
    if(run && run.side!==receiving && (run.metres>=2 || run.shielding!==undefined))add(log,run,'losses');
    log.owner=log.active=log.loose=undefined;
}

export function startCarry(t:Stats,side:Side,player:string,position:MacroPosition,plan:CarryPlan){
    control(t,side,player,position);
    const log=t.carries!,run=log.active!;
    if(plan.kind==='proteção'&&!run.shielding)add(log,run,'shields');
    run.shielding=plan.kind==='proteção';
    if(plan.kind==='drible' && plan.marker && run.marker!==plan.marker){
        add(log,run,'takeOns');
        run.marker=plan.marker;
    }
}

// A primeira passada de ajuste não basta. Contabilizar o trajeto desde o
// início ao atingir 2 m. Reavaliar a mesma corrida não cria uma nova ação.
export function advanceCarry(t:Stats,from:Point,at:Point,sign:number,rivals:(Point&{id:string})[]){
    const log=t.carries,run=log?.active;
    if(!log||!run||run.shielding)return;
    const dx=(at.x-from.x)*sign,step=Math.hypot(dx,at.y-from.y);
    const first=run.metres<2;
    run.metres+=step;
    run.progress+=dx;
    if(run.metres>=2){
        if(first)add(log,run,'carries');
        const metres=first?run.metres:step;
        add(log,run,'metres',metres);
        const possession=t.possessions?.active;
        if(possession?.side===run.side){
            if(first)possession.totals.carries++;
            possession.totals.metres+=metres;
        }
        add(log,run,'progress',first?run.progress:dx);
    }
    if(run.marker){
        const marker=rivals.find(a=>a.id===run.marker);
        if(marker && (at.x-marker.x)*sign>1.15 && Math.hypot(at.x-marker.x,at.y-marker.y)>2.3){
            add(log,run,'beaten');
            run.marker=undefined;
        }
    }
}

export function carrySummary(t:Stats,side:Side,position:MacroPosition){
    const n=t[side].possessionCount;
    const values=t.carries?.[side][position]??totals();
    return {...values,possessions:n,perPossession:n?{
        carries:values.carries/n,metres:values.metres/n,progress:values.progress/n,losses:values.losses/n
    }:null};
}

export function carriesByPosition(t:Stats){
    const positions=['DEF','MEI','ATA'] as const;
    return positions.map(position=>({
        position,home:carrySummary(t,'home',position),away:carrySummary(t,'away',position)
    }));
}
