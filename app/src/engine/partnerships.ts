import type { Club, Player, TacticSlot, TeamTactic } from './types';
import type { LiveMatchState } from './matchEngine';
import { calculateRoleAffinity } from './roles';

export interface PairHistory {
  minutes: number;
  matches: number;
  scored: number;
  conceded: number;
  ratingMinutes: number;
}
interface Stint {
  players: [string,string];
  minutes: number;
  scored: number;
  conceded: number;
}
type Side = 'home' | 'away';
export type MatchPartnerships = Record<Side,Record<string,Stint>>;

export function pairKey(a:TacticSlot,b:TacticSlot) {
  const [first,second]=a.playerId! < b.playerId! ? [a,b] : [b,a];
  return JSON.stringify([first.playerId,first.roleId,second.playerId,second.roleId]);
}

// Use the formation's anchors. Changing the preview phase must never change the pair.
export function nearbyPairs(tactic:TeamTactic, excluded:readonly string[] = []) {
  const slots=tactic.slots;
  const pairs:[TacticSlot,TacticSlot][]=[];
  function link(a?:TacticSlot,b?:TacticSlot) {
    if (a?.playerId && b?.playerId && a.playerId!==b.playerId &&
        !excluded.includes(a.playerId) && !excluded.includes(b.playerId)) pairs.push([a,b]);
  }
  function neighbours(row:TacticSlot[]) {
    row.sort((a,b)=>a.x-b.x);
    for(let i=1;i<row.length;i++) link(row[i-1],row[i]);
  }
  const central=(s:TacticSlot)=>s.x>=25 && s.x<=75;
  const backs=slots.filter(s=>s.macroHint==='DEF');
  neighbours(backs.filter(central));
  const midfield=slots.filter(s=>s.macroHint==='MEI');
  const pivots=midfield.filter(s=>s.label.startsWith('VOL'));
  // In 4-2-3-1 the two pivots form the partnership behind the number ten.
  neighbours(pivots.length>=2 ? pivots : midfield);
  for(const back of backs.filter(s=>!central(s))) {
    link(back,slots.find(s=>s.macroHint==='ATA' && !central(s) && (s.x<50)===(back.x<50)));
  }
  return pairs;
}

// Capture membership before a segment. Its length and score are settled at the
// next edit, sending-off or minute boundary, including when rendering is skipped.
import {openSegment} from './matchClock';
export function startPairPeriod(s:LiveMatchState) {
  const finishSegment=openSegment(s);
  const home=s.homeGoals, away=s.awayGoals;
  const records=s.partnerships ??= {home:{},away:{}};
  const active:Stint[][]=[];
  // Rebuild after every tactical edit or sending-off. Only completed games count.
  s.activeLinks={home:[],away:[]};
  for(const side of ['home','away'] as const) {
    const tactic=side==='home'?s.homeTactic:s.awayTactic;
    const excluded=side==='home'?s.homeSentOff:s.awaySentOff;
    active.push(nearbyPairs(tactic,excluded).map(([a,b])=>{
      const key=pairKey(a,b);
      const history=s.pairHistory?.[side]?.[key];
      if(history) {
        const team=side==='home'?s.homePlayers:s.awayPlayers;
        const first=team.find(p=>p.id===a.playerId),second=team.find(p=>p.id===b.playerId);
        if(first && second) {
          const {bonus}=evaluatePair(history,calculateRoleAffinity(first,a.roleId,a.x),calculateRoleAffinity(second,b.roleId,b.x));
          if(bonus) s.activeLinks![side].push({a:first.id,b:second.id,bonus});
        }
      }
      return records[side][key] ??= {players:[a.playerId!,b.playerId!],minutes:0,scored:0,conceded:0};
    }));
  }
  return (minutes:number)=>{
    finishSegment(minutes);
    const goals=[s.homeGoals-home,s.awayGoals-away];
    active.forEach((team,index)=>{
      for(const row of team) {
        row.minutes+=minutes;
        row.scored+=goals[index];
        row.conceded+=goals[1-index];
      }
    });
  };
}

export function commitPartnerships(club:Club,s:LiveMatchState,side:Side,ratings:Record<string,number>) {
  const records=s.partnerships?.[side];
  if(!records) return;
  const history=club.partnerships ??= {};
  for(const [key,stint] of Object.entries(records)) {
    if(stint.minutes<=0)continue;
    const [a,b]=stint.players;
    if(ratings[a]==null || ratings[b]==null)continue;
    const row=history[key] ??= {minutes:0,matches:0,scored:0,conceded:0,ratingMinutes:0};
    row.minutes+=stint.minutes;
    row.matches++;
    row.scored+=stint.scored;
    row.conceded+=stint.conceded;
    row.ratingMinutes+=stint.minutes*(ratings[a]+ratings[b])/2;
  }
}

export function describePair(club:Club,a:TacticSlot,b:TacticSlot,first:Player,second:Player) {
  const key=pairKey(a,b);
  const history=club.partnerships?.[key];
  const fitA=calculateRoleAffinity(first,a.roleId,a.x);
  const fitB=calculateRoleAffinity(second,b.roleId,b.x);
  const assessment=evaluatePair(history,fitA,fitB);
  return {key,a,b,first,second,history,fitA,fitB,...assessment};
}

function evaluatePair(history:PairHistory|undefined,fitA:number,fitB:number) {
  const weakest=Math.min(fitA,fitB);
  const prediction=weakest>=80?'Alta':weakest>=65?'Média':'Baixa';
  const rating=history?.minutes ? history.ratingMinutes/history.minutes : 0;
  const balance=history ? history.scored-history.conceded : 0;
  const established=history && history.matches>=2 && history.minutes>=135;
  const strong=established && history.minutes>=360 && history.matches>=4 && weakest>=80 && rating>=7 && balance>=0;
  const good=established && weakest>=65 && rating>=6.5 && balance>=-history.minutes/90;
  const level=!established?'Poucos jogos juntos':strong?'Forte':good?'Boa':'Em adaptação';
  const color=!established?'#c1d5e5':strong?'#65ff96':good?'#c0ec63':'#ffc674';
  const thickness=!established?2:strong?5:good?3.5:2.5;
  const reason=!established?'A avaliação exige 135 minutos em pelo menos duas partidas nessas funções.'
    : weakest<65?'Um dos jogadores ainda tem pouca afinidade com a função.'
    : !good?'A nota média ou o saldo do time nos minutos juntos ainda é baixo.'
    : strong?'Os dois têm alta afinidade, média de pelo menos 7 e saldo positivo ou neutro juntos.'
    : 'As duas funções são adequadas e a média das notas é de pelo menos 6,5.';
  const bonus=strong?2:good?1:0;
  return {bonus,prediction,rating,balance,level,reason,color,thickness,established};
}

export type ActiveLinks = Record<Side,{a:string;b:string;bonus:number}[]>;

export function linkBonus(s:LiveMatchState,side:Side,from:string,to:string) {
  return s.activeLinks?.[side].find(p=>(p.a===from && p.b===to)||(p.b===from && p.a===to))?.bonus ?? 0;
}
