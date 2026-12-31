import {limits} from './matchRules';
import type {LiveMatchState} from './matchEngine';
import type {RoleId} from './types';

export const PHYSICAL_SECONDS=18;
export const STEP_SECONDS=.25;
export const TICKS=PHYSICAL_SECONDS/STEP_SECONDS;
export type Side='home'|'away';
export type Participation={side:Side;role:RoleId;slot:number;start:number;end:number};
export type Clock={penaltyOnly?:boolean;window?:number;lastChargedWindow?:number;elapsed:number;extra:number;announced:number;lost:number;period:1|2;first:number;eventCursor:number};
export const elapsed=(s:LiveMatchState)=>s.clock?.elapsed??s.minute;
export const timeLabel=(m:number,extra=0)=>String(m)+(extra?'+'+extra:'')+'′';

// Capture the starting lineup, even if the last touch in the interval is a dismissal.
export function openSegment(s:LiveMatchState) {
 const ledger=s.participation??={};
 const active:Participation[]=[];
 const now=s.elapsedTicks??0;
 for(const side of ['home','away'] as const){
  const home=side==='home',sent=home?s.homeSentOff:s.awaySentOff;
  for(const slot of (home?s.homeTactic:s.awayTactic).slots){
   const id=slot.playerId;
   if(!id||sent.includes(id)||s.spatial?.removed.includes(id))continue;
   const periods=ledger[id]??=[];
   let row=periods.at(-1);
   if(!row||row.end!==now||row.role!==slot.roleId||row.slot!==slot.slotIndex){
    row={side,role:slot.roleId,slot:slot.slotIndex,start:now,end:now};
    periods.push(row);
   }
   if(!active.includes(row))active.push(row);
  }
 }
 return (minutes:number)=>{
  const end=now+Math.round(minutes*TICKS);
  for(const row of active)row.end=end;
  s.elapsedTicks=end;
 }
}
export function minutesByAthlete(s:LiveMatchState,side:Side) {
 const rows=Object.entries(s.participation??{}).filter(([,ps])=>ps[0]?.side===side)
  .map(([id,ps])=>({id,ticks:ps.reduce((n,p)=>n+p.end-p.start,0)}));
 const result:Record<string,number>={};
 let left=Math.round(rows.reduce((a,r)=>a+r.ticks,0)/TICKS);
 for(const r of rows){result[r.id]=Math.floor(r.ticks/TICKS);left-=result[r.id]}
 // Round only the team sum. A 60.5' swap must not add a full minute.
 for(const r of rows.sort((a,b)=>(b.ticks%TICKS)-(a.ticks%TICKS)).slice(0,left))result[r.id]++;
 return result;
}

// Estimated lost seconds on the official clock, independent of replay speed.
// Group multiple substitutions in the same window into a single interruption.
export function beginMinute(s:LiveMatchState){
 const clock=s.clock??={elapsed:s.minute,period:s.minute>=45?2:1,first:0,announced:0,extra:0,lost:0,eventCursor:0};
 if(clock.period===1&&s.minute===45&&clock.extra>=clock.announced&&s.isHalftime){
   clock.period=2;clock.first=clock.extra;clock.extra=clock.announced=clock.lost=0;
 }
 if(clock.period===2&&s.minute===45){clock.extra=clock.announced=clock.lost=0}
 const end=clock.period===1?45:90;
 clock.elapsed++;
 if(s.minute>=end)clock.extra++;
 else s.minute++;
 s.isHalftime=false;
}
export function endMinute(s:LiveMatchState){
 const k=s.clock!;
 const window=new Set<string>();
 for(const event of s.events.slice(k.eventCursor)){
   if(event.minute===s.minute&&k.extra)event.extra=k.extra;
   if(event.type==='sub'){
      if(event.substitution?.interval||event.minute===0)continue;
      const id=event.substitution?.window;
      const key=id!==undefined?'stop'+id:'minute'+event.minute+'+'+(event.extra??0);
      if(!window.has(key)&&(id===undefined||id!==k.lastChargedWindow))k.lost+=25;
      if(id!==undefined)k.lastChargedWindow=id;
      window.add(key);
   }else if(event.type==='goal')k.lost+=40;
   else if(event.type==='injury')k.lost+=70;
   else if(event.type==='red')k.lost+=35;
   else if(event.type==='yellow')k.lost+=10;
   if(event.incident)k.lost+=35;
 }
 k.eventCursor=s.events.length;
 if(s.minute!==(k.period===1?45:90))return false;
 k.announced=Math.max(k.announced,Math.floor(k.lost/60));
 const penalty=s.spatial?.ball.restart==='penalty'||s.spatial?.ball.flight?.finishType==='pênalti';
 if(!k.penaltyOnly&&k.extra<k.announced)return false;
 // Depois do tempo esgotado, completar apenas a cobrança pendente.
 if(penalty){k.penaltyOnly=true;return false}
 delete k.penaltyOnly;
 if(k.period===1){k.first=k.extra;k.period=2}
 return true;
}
export function activeStamina(s:LiveMatchState,side:Side){
 const players=side==='home'?s.homeTactic:s.awayTactic;
 const sent=side==='home'?s.homeSentOff:s.awaySentOff;
 const map=side==='home'?s.homeStamina:s.awayStamina;
 return players.slots.flatMap(x=>x.playerId&&!sent.includes(x.playerId)&&!s.spatial?.removed.includes(x.playerId)?[map[x.playerId]??80]:[]);
}
export function windowCount(s:LiveMatchState,side:Side){
 const id=side==='home'?s.homeClubId:s.awayClubId;
 const used=new Set(s.events.filter(e=>e.type==='sub'&&e.teamId===id&&e.minute>0&&!e.substitution?.interval)
   .map(e=>e.substitution?.window??(e.minute+'+'+(e.extra??0))));
 const current=s.clock?.window??(s.minute+'+'+(s.clock?.extra??0));
 return {count:used.size,available:s.isHalftime||s.minute===0||used.size<(s.rules?.windows??limits.windows)||used.has(current)};
}

export function auditInstant(s:LiveMatchState){
 const ticks=Math.max(0,Math.round((s.spatial?.time??0)/STEP_SECONDS)-1);
 return {minute:Math.max(0,elapsed(s)-1),second:Math.floor(ticks%TICKS*60/TICKS),
    official:Math.max(0,s.minute-(s.clock?.extra?0:1)),extra:s.clock?.extra||undefined};
}
