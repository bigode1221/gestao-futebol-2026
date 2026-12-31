import type { Side } from './matchClock';
import type { Point, finishWindow } from './boxPlay';
import { inPenaltyArea } from './boxIncidents';

type Look=Pick<ReturnType<typeof finishWindow>,'distance'|'angle'|'clear'|'contested'|'lanes'|'keeperGap'>;
type Outcome='shot'|'closed'|'betterPass'|'lost'|'declined'|'interrupted';
type Results=Record<Outcome,number>;
type TeamCounts={
    thirdEntries:number;boxEntries:number;thirdShots:number;boxShots:number;
    shots:number;directShots:number;blockedShots:number;rebounds:number;
    windows:Results;clear:Results;
};
export type FinishingCounts=Record<Side,TeamCounts> & {partial?:boolean};
export type OpportunityLog={
    counts:FinishingCounts;
    side?:Side;third?:boolean;box?:boolean;rebound?:Side;
    window?:{player:string;clear:boolean;kept?:boolean;pass?:{receiver:string;better:boolean}};
};
const outcomes=():Results=>({shot:0,closed:0,betterPass:0,lost:0,declined:0,interrupted:0});
const empty=():TeamCounts=>({
    thirdEntries:0,boxEntries:0,thirdShots:0,boxShots:0,shots:0,directShots:0,blockedShots:0,rebounds:0,
    windows:outcomes(),clear:outcomes()
});
export function createOpportunityLog(partial=false):OpportunityLog{
    return {counts:{home:empty(),away:empty(),partial}};
}

// Os quadros já exibidos compartilham apenas contadores imutáveis. Trocar
// a referência quando o placar da medição mudar evita antecipar o futuro.
function change(log:OpportunityLog,side:Side,patch:Partial<TeamCounts>){
    log.counts={...log.counts,[side]:{...log.counts[side],...patch}};
}
function resolve(log:OpportunityLog,outcome:Outcome){
    const {side,window}=log;
    if(!window||!side)return;
    const t=log.counts[side];
    const add=(r:Results)=>({...r,[outcome]:r[outcome]+1});
    change(log,side,{windows:add(t.windows),clear:window.clear?add(t.clear):t.clear});
    log.window=undefined;
}

// Janela técnica comum a todos os estilos de jogo. A instrução de chutar
// menos não pode reduzir o denominador. As chances claras usam a leitura
// da etapa 5, inclusive na batida de primeira.
export function available(view?:Look){
    return !!view && view.keeperGap>.92 && (view.clear ||
        (view.distance<=25 && view.angle>=.20 && view.lanes>0 && !view.contested));
}

// Coordenadas táticas do motor, em metros. Bola em trânsito não chama esta
// função. Um passe dentro da mesma zona não duplica a entrada da equipe.
export function control(log:OpportunityLog,side:Side,player:string,at:Point,view?:Look,striking=false){
    const same=log.side===side,open=available(view);
    const pass=log.window?.pass;
    if(!same)resolve(log,'lost');
    else if(pass){
        if(pass.better && pass.receiver===player && open && view?.clear)resolve(log,'betterPass');
        else if(pass.better && !open)resolve(log,'closed');
        else resolve(log,'declined');
    }else if(log.window && log.window.player!==player)resolve(log,'lost');
    log.side=side;
    const third=side==='home'?at.x>=70:at.x<=35;
    const box=inPenaltyArea(at,side==='home'?'away':'home');
    const enterThird=third&&(!same||!log.third),enterBox=box&&(!same||!log.box);
    const rebound=log.rebound===side && open;
    log.rebound=undefined;
    if(enterThird||enterBox||rebound){
        const t=log.counts[side];
        change(log,side,{thirdEntries:t.thirdEntries+Number(enterThird),boxEntries:t.boxEntries+Number(enterBox),
            rebounds:t.rebounds+Number(rebound)});
    }
    log.third=third;log.box=box;
    if(!open){
        // Um bloqueio no quadro da batida não apaga o chute já iniciado.
        if(!striking){
            const closed=view && (!view.lanes||view.contested||view.keeperGap<=.92);
            resolve(log,!closed && log.window?.kept?'declined':'closed');
        }
    }else if(!log.window)log.window={player,clear:!!view?.clear};
    else if(view?.clear)log.window.clear=true;
}

export function keep(log:OpportunityLog){
    if(log.window)log.window.kept=true;
}
export function pass(log:OpportunityLog,receiver:string,better:boolean){
    // Só creditar a vantagem ao confirmar a recepção com espaço para bater.
    if(log.window)log.window.pass={receiver,better};
}
export function loseControl(log:OpportunityLog){
    resolve(log,'lost');
}
export function stop(log:OpportunityLog,restartSide?:Side){
    const lostPass=log.window?.pass && restartSide && restartSide!==log.side;
    resolve(log,lostPass?'lost':'interrupted');
    log.side=log.rebound=undefined;
    log.third=log.box=false;
}

export function shoot(log:OpportunityLog,side:Side,direct:boolean){
    if(direct)stop(log);
    else resolve(log,'shot');
    const t=log.counts[side];
    change(log,side,{shots:t.shots+1,directShots:t.directShots+Number(direct),
        thirdShots:t.thirdShots+Number(!direct && !!log.third),
        boxShots:t.boxShots+Number(!direct && !!log.box)});
    // Só o próximo domínio do ataque pode abrir uma janela de rebote.
    log.rebound=side;
}
export function block(log:OpportunityLog,side:Side){
    change(log,side,{blockedShots:log.counts[side].blockedShots+1});
}
export function cancelDirectShot(log:OpportunityLog,side:Side){
    const t=log.counts[side];
    if(t.directShots)change(log,side,{shots:t.shots-1,directShots:t.directShots-1});
    log.rebound=undefined;
}

// Agregar as contagens antes da divisão. Uma equipe sem entradas não
// contribui com um zero artificial para a taxa da amostra.
export function combineFinishing(teams:readonly TeamCounts[]):TeamCounts{
    const total=empty();
    for(const t of teams){
        for(const key of Object.keys(total) as (keyof TeamCounts)[]){
            if(key==='windows'||key==='clear'){
                for(const outcome of Object.keys(total[key]) as Outcome[])total[key][outcome]+=t[key][outcome];
            }else total[key]+=t[key];
        }
    }
    return total;
}
const ratio=(numerator:number,denominator:number)=>({
    numerator,denominator,value:denominator?100*numerator/denominator:null
});
export function opportunitySummary(t:TeamCounts){
    const sum=(r:Results)=>Object.values(r).reduce((a,b)=>a+b,0);
    const n=sum(t.windows),clear=sum(t.clear);
    return {
        ...t,outsideWindow:t.shots-t.directShots-t.windows.shot,thirdPer100:ratio(t.thirdShots,t.thirdEntries),boxPer100:ratio(t.boxShots,t.boxEntries),
        withShot:ratio(t.windows.shot,n),clearWithShot:ratio(t.clear.shot,clear),
        abandoned:ratio(t.clear.declined,clear),
    };
}
