import type {Point} from './boxPlay';
import type {Side} from './matchClock';

export interface PenaltyMove{
 id:string; side:Side; at:Point;
}
export interface PenaltyCheck{
 side:Side; taker:string; keeper?:string;
 earlyKeeper?:boolean; affectsKicker?:boolean; affectsKeeper?:boolean;
 accidentalDouble?:boolean; illegalFeint?:boolean; wrongKicker?:boolean; backward?:boolean;
 early:PenaltyMove[];
}
export type PenaltyResult='goal'|'save'|'miss'|'woodwork';
export type PenaltyDecision={restart:'play'|'retake'|'indirect';reason?:string;warnKeeper?:boolean;bookTaker?:boolean;spot?:Point};
const play:PenaltyDecision={restart:'play'};

// O pé de trás é o último que deixa a linha. A posição do tronco, sozinha,
// não permite concluir que o goleiro se adiantou.
export function keeperOverLine(side:Side,trailingFoot:number){
 return (side==='home'?105-trailingFoot:trailingFoot)>1e-6;
}
export function encroached(side:Side,p:Point){
 const depth=side==='home'?105-p.x:p.x;
 return depth<11||(depth<=16.5&&Math.abs(p.y-34)<=20.16)||Math.hypot(depth-11,p.y-34)<9.15;
}
// Distância do primeiro apoio na antecipação de quem busca o rebote.
// Antecipar não exige invadir. O deslocamento é limitado ao último passo.
export function firstStep(anticipation:number,focus:number,decisions:number,previous:boolean){
 const lead=anticipation-.6*focus-.4*decisions-(previous?5:0);
 return Math.min(.92,Math.max(0,lead-2)*.116);
}

// Lei 14. A entrada antecipada só é punida com interferência na batida
// ou participação decisiva na disputa pela sobra.
export function penaltyDecision(k:PenaltyCheck,result:PenaltyResult,impact?:{attack:boolean;defence:boolean}):PenaltyDecision{
 const goal=result==='goal';
 if(k.illegalFeint||k.wrongKicker||k.backward)return {restart:'indirect',
    reason:k.illegalFeint?'Finta ilegal após a corrida':k.wrongKicker?'Cobrador não identificado':'Cobrança para trás',
    bookTaker:!!(k.illegalFeint||k.wrongKicker)};
 if(k.accidentalDouble)return {restart:goal?'retake':'indirect',reason:'Toque acidental no pé de apoio'};
 const keeper=k.earlyKeeper&&(result==='save'||(!goal&&k.affectsKicker));
 const attack=k.affectsKeeper||impact?.attack;
 const defence=k.affectsKicker||impact?.defence||keeper;
 if(attack&&defence)return {restart:'retake',reason:'Interferência dos dois times',warnKeeper:!!keeper};
 if(attack)return {restart:goal?'retake':'indirect',reason:'Invasão com interferência do ataque'};
 if(!goal&&defence)return {restart:'retake',reason:keeper?'Goleiro adiantado na cobrança':'Invasão com interferência da defesa',warnKeeper:!!keeper};
 return play;
}

export function reboundDecision(check:PenaltyCheck,player:PenaltyMove,others:PenaltyMove[]){
 const attacker=player.side===check.side;
 const goal=check.side==='home'?105:0;
 if(Math.hypot(player.at.x-goal,player.at.y-34)>17)return play;
 const near=others.filter(p=>p.id!==player.id&&p.side!==player.side&&
   Math.hypot(p.at.x-player.at.x,p.at.y-player.at.y)<1.65);
 const early=(id:string)=>check.early.some(p=>p.id===id);
 // Exigir uma chance concreta no rebote. Uma sobra na lateral da área,
 // longe do gol, não basta para invalidar o lance.
 const at=player.at;
 const distance=Math.hypot(at.x-goal,at.y-34);
 const angle=Math.atan2(7.32*Math.abs(at.x-goal),distance*distance-3.66**2);
 if(distance>14||angle<.31)return play;
 const offending=attacker?early(player.id)?player:undefined:near.find(p=>early(p.id));
 const defence=attacker?near.some(p=>early(p.id)):early(player.id)&&near.length>0;
 const decision=penaltyDecision(check,'woodwork',{attack:!!offending,defence});
 if(decision.restart==='indirect')return {...decision,spot:check.early.find(p=>p.id===offending?.id)?.at};
 return decision;
}

// Projeção da bola nos primeiros centímetros. Em piso molhado o pé de
// apoio pode deslizar para dentro da linha da batida quando falta equilíbrio.
export function supportContact(wet:boolean,balance:number,energy:number,foot:number,forward:number,lateral:number){
 if(!wet||forward<=0)return false;
 const slide=Math.min(.11,Math.max(0,10-balance)*.009+Math.max(0,40-energy)*.001);
 const boot=-foot*(.255-slide);
 const ball=lateral*.12/forward;
 return Math.abs(boot-ball)<=.16;
}
