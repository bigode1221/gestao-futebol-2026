import type {LiveMatchState} from './matchEngine';
import type {Side} from './matchClock';
import type {TeamTactic} from './types';

export const actionName={protect:'Proteger vantagem',chase:'Buscar gol',none:'Retomar plano base'};
export function planFor(s:LiveMatchState,side:Side) {
 const t=side==='home'?s.homeTactic:s.awayTactic;
 const opts=t.setPieces;
 const aggregate=opts.planScore!=='jogo';
 const diff=(s.homeGoals-s.awayGoals+(aggregate?(s.priorHome??0)-(s.priorAway??0):0))*(side==='home'?1:-1);
 const start=Math.min(90,Math.max(1,opts.planFrom??75));
 const margin=opts.planMargin??1;
 if(s.minute<start||!opts.gamePlanChaseGoal&&!opts.gamePlanProtectLead)return 'none';
 if(opts.planNumbers&&opts.planNumbers!=='qualquer'){
    const active=(team:TeamTactic,off:string[])=>team.slots.filter(p=>p.playerId&&!off.includes(p.playerId)).length;
    const net=(active(s.homeTactic,s.homeSentOff)-active(s.awayTactic,s.awaySentOff))*(side==='home'?1:-1);
    if((net===0?'iguais':net>0?'mais':'menos')!==opts.planNumbers)return 'none';
 }
 if(opts.gamePlanProtectLead&&diff>=margin)return 'protect';
 if(opts.gamePlanChaseGoal&&(diff<=-margin||diff===0&&opts.chaseDraw))return 'chase';
 return 'none';
}

export function applyPlan(s:LiveMatchState,side:Side):TeamTactic {
 const t=side==='home'?s.homeTactic:s.awayTactic;
 switch(planFor(s,side)){
   case 'protect': return {...t,mentality:'defensiva',inPossession:{...t.inPossession,tempo:'lento',timeWasting:'as_vezes'},inTransition:{...t.inTransition,whenBallLost:'reagrupar',whenBallWon:'manter_posse'}};
   case 'chase': return {...t,mentality:'ofensiva',inPossession:{...t.inPossession,tempo:'elevado'},outOfPossession:{...t.outOfPossession,pressingIntensity:'alta'}};
   default:return t;
 }
}
