import type {LiveMatchState} from './matchEngine';
import type {Side} from './matchClock';
import type {TeamTactic} from './types';

export type CornerSource='save'|'block'|'cross'|'clearance'|'tackle'|'other';
export type Routine=NonNullable<TeamTactic['setPieces']['cornerRoutine']>;
export interface Corner {
  side:Side;source:CornerSource;minute:number;extra:number;
  closed?:boolean;estimated?:boolean;lastTouch?:string;
  takenAt?:number;routine?:Routine;observed?:Routine;first?:'attack'|'defence';second?:'attack'|'defence';
  shot?:boolean;goal?:boolean;counter?:boolean;
  coverIds?:string[];
}

export function awardCorner(s:LiveMatchState,side:Side,source:CornerSource,lastTouch?:string,estimated=false){
  const stats=side==='home'?s.homeStats:s.awayStats;
  stats.corners++;
  (s.cornerLog??=[]).push({side,source,minute:s.minute,extra:s.clock?.extra??0,lastTouch,estimated});
}

export function activeCorner(s:LiveMatchState){
  const c=s.cornerLog?.at(-1);
  const now=s.spatial?.time;
  if(c&&!c.closed&&now!==undefined&&c.takenAt!==undefined&&now-c.takenAt<=10)return c;
}

export function cornerTouch(s:LiveMatchState,side:Side){
  const c=activeCorner(s);
  if(!c)return;
  const touch=c.side===side?'attack':'defence';
  if(!c.first)c.first=touch;
  else if(!c.second)c.second=touch;
}

export function cornerTotals(s:LiveMatchState,side?:Side){
  const list=(s.cornerLog??[]).filter(c=>!side||side===c.side);
  const sources=Object.fromEntries((['save','block','cross','clearance','tackle','other'] as const)
    .map(source=>[source,list.filter(c=>c.source===source).length])) as Record<CornerSource,number>;
  return { ...sources,
    taken:list.filter(c=>c.takenAt!==undefined).length,first:list.filter(c=>c.first==='attack').length,
    second:list.filter(c=>c.second==='attack').length,shots:list.filter(c=>c.shot).length,
    goals:list.filter(c=>c.goal).length,counters:list.filter(c=>c.counter).length};
}
