import type { Side } from './matchClock';

const empty=()=>({
    possessions:0,withoutPass:0,restarts:0,attempts:0,completed:0,
    pressured:0,pressuredCompleted:0,seconds:0,progress:0,carries:0,metres:0,
    shots:0,withShot:0,disputes:0,disputedSeconds:0,rebounds:0,recoveredRebounds:0
});
type Totals=ReturnType<typeof empty>;
export type PossessionCounts=Record<Side,Totals> & {partial?:boolean};
type Possession={
    side:Side;startX:number;lastX:number;totals:Totals;
    pendingPressure?:boolean;afterShot?:boolean;loose?:boolean;
};
export type PossessionLog={counts:PossessionCounts;active?:Possession};
export function createPossessionLog(partial=false):PossessionLog{
    return {counts:{home:empty(),away:empty(),partial}};
}

export function combinePossessions(teams:readonly Totals[]){
    const sum=empty();
    for(const key of Object.keys(sum) as (keyof Totals)[])
        for(const t of teams)sum[key]+=t[key];
    return sum;
}

// Publicar só ao encerrar a posse. Os quadros anteriores conservam seus
// próprios totais e uma sequência em andamento não vira um zero provisório.
export function stop(log:PossessionLog){
    const a=log.active;
    if(!a)return;
    const {side,totals:t}=a;
    t.possessions=1;
    t.withoutPass=Number(!t.attempts);
    t.withShot=Number(t.shots>0);
    // Coordenadas táticas nos dois tempos. O destino previsto de um passe
    // perdido nunca entra no cálculo do avanço.
    t.progress=(a.lastX-a.startX)*(side==='home'?1:-1);
    log.counts={...log.counts,[side]:combinePossessions([log.counts[side],t])};
    log.active=undefined;
}

// Retorna true apenas no primeiro domínio. Uma bola solta não muda o dono.
export function control(log:PossessionLog,side:Side,x:number,restart=false){
    const a=log.active;
    if(!a || a.side!==side || restart){
        stop(log);
        log.active={side,startX:x,lastX:x,totals:{...empty(),restarts:Number(restart)}};
        return true;
    }
    if(a.loose && a.afterShot)a.totals.recoveredRebounds++;
    a.loose=a.afterShot=false;
    a.pendingPressure=undefined;
    a.lastX=x;
    return false;
}

// Tempo físico do intervalo anterior ao próximo toque. Passes e chutes
// em voo contam. Disputas têm relógio próprio e esperas ficam de fora.
export function advance(log:PossessionLog,seconds:number,loose:boolean){
    const a=log.active;
    if(!a)return;
    if(!loose){
        a.totals.seconds+=seconds;
        return;
    }
    if(!a.loose){
        a.totals.disputes++;
        if(a.afterShot)a.totals.rebounds++;
        a.loose=true;
        a.pendingPressure=undefined;
    }
    a.totals.disputedSeconds+=seconds;
}
export function attempt(log:PossessionLog,pressured:boolean){
    const a=log.active;
    if(!a)return;
    a.totals.attempts++;
    if(pressured)a.totals.pressured++;
    a.pendingPressure=pressured;
}
export function complete(log:PossessionLog,side:Side){
    const a=log.active;
    if(!a || a.side!==side || a.pendingPressure===undefined)return;
    a.totals.completed++;
    if(a.pendingPressure)a.totals.pressuredCompleted++;
    a.pendingPressure=undefined;
}
export function shoot(log:PossessionLog){
    const a=log.active;
    if(!a)return;
    a.totals.shots++;
    a.afterShot=true;
}
export function cancelPenalty(log:PossessionLog,side:Side){
    const a=log.active;
    if(!a || a.side!==side || !a.totals.restarts || !a.afterShot)return false;
    log.active=undefined;
    return true;
}

export function possessionSummary(t:Totals){
    const rate=(numerator:number,denominator=t.possessions,scale=1)=>({
        numerator,denominator,value:denominator?scale*numerator/denominator:null
    });
    return {...t,
        attemptsPerPossession:rate(t.attempts),completedPerPossession:rate(t.completed),
        secondsPerPossession:rate(t.seconds),progressPerPossession:rate(t.progress),
        carriesPerPossession:rate(t.carries),metresPerPossession:rate(t.metres),
        pressuredPerPossession:rate(t.pressured),accuracyUnderPressure:rate(t.pressuredCompleted,t.pressured,100),
        shotShare:rate(t.withShot,t.possessions,100),withoutPassShare:rate(t.withoutPass,t.possessions,100)
    };
}
