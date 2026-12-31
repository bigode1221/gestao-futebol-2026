import {careerKey} from './careerKeys';
import type { LiveMatchState } from './matchEngine';
import type { Fixture, GameSave } from './types';
export const BETA_ENGINE_AUDIT_ENABLED = true;
export type AuditKind = 'pass'|'cross'|'dribble'|'duel'|'tackle'|'interception'|'shot'|'save'|'goal'|'foul'|'card'|'offside'|'restart'|'choice';
export type AuditModifier = { label: string; deltaPct: number };
export type ProbabilityTrace = { basePct: number; modifiers: AuditModifier[]; finalPct: number };
export type MatchAuditEntry = {
  id: number; minute: number; official?:number; extra?:number; second: number; teamSide: 'home'|'away'; kind: AuditKind;
  actorId?: string; actorName?: string; targetId?: string; targetName?: string; defenders: {id:string;name:string}[];
  zone: string; basePct: number|null; modifiers: AuditModifier[]; finalPct: number|null; roll: number|null;
  actionTable?: {label:string;weight:number;pct:number}[]; actionRoll?: number; outcome: string; summary: string;
  benchReason?: 'cooldown' | 'limite' | 'contexto' | 'positivo' | 'neutro' | 'ordem';
  rule?: string; // seleção categórica / condições determinísticas não são um teste binário.
};
export function probabilityTrace(basePct:number, steps:AuditModifier[], min=0, max=100):ProbabilityTrace {
  const raw=steps.reduce((v,s)=>v+s.deltaPct,basePct), finalPct=Math.max(min,Math.min(max,raw));
  return {basePct,modifiers:raw===finalPct?steps:[...steps,{label:'Limite da fórmula',deltaPct:finalPct-raw}],finalPct};
}
export function traceStages(basePct:number, stages:{label:string;value:number}[],min=0,max=100):ProbabilityTrace {
  let prev=basePct;return probabilityTrace(basePct,stages.map(x=>{const deltaPct=x.value-prev;prev=x.value;return {label:x.label,deltaPct};}),min,max);
}
export type MatchAuditArchive = { key:string; saveId:string; fixtureId:string; year:number; dateIso:string; homeName:string; awayName:string; userSide:'home'|'away'; score:string; entries:MatchAuditEntry[]; archivedAt:number };
export function createAuditArchive(save:GameSave, fixture:Fixture, state:LiveMatchState):MatchAuditArchive|null {
  if (!state.finished || !state.auditEntries?.length || fixture.played) return null;
  return {key:JSON.stringify([save.id,save.seasonYear,fixture.id]),saveId:save.id,fixtureId:fixture.id,year:save.seasonYear,dateIso:fixture.dateIso,homeName:state.homeName,awayName:state.awayName,userSide:state.homeClubId===save.userClubId?'home':'away',score:`${state.homeGoals} × ${state.awayGoals}${state.penaltyHome!==undefined?` (pên. ${state.penaltyHome} × ${state.penaltyAway})`:''}`,entries:state.auditEntries,archivedAt:Date.now()};
}
const DB_NAME=careerKey('gestao_futebol_match_audits_v1'), STORE='matches';
export const AUDIT_RETENTION=15;
function openDB():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined'){reject(new Error('IndexedDB indisponível'));return;}
  const request=indexedDB.open(DB_NAME,1);
  request.onupgradeneeded=()=>{const store=request.result.createObjectStore(STORE,{keyPath:'key'});store.createIndex('saveId','saveId');};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error('Banco de auditoria ocupado'));
});}
export async function persistMatchAudit(archive:MatchAuditArchive):Promise<void>{
  const db=await openDB();try{await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(STORE,'readwrite'), store=tx.objectStore(STORE);
    tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??new Error('Gravação cancelada'));
    store.put(archive);const req=store.index('saveId').getAll(archive.saveId);
    req.onsuccess=()=>{const rows=(req.result as MatchAuditArchive[]).sort((a,b)=>b.archivedAt-a.archivedAt||b.dateIso.localeCompare(a.dateIso));for(const row of rows.slice(AUDIT_RETENTION))store.delete(row.key);};
  });}finally{db.close();}
}
export async function listMatchAudits(saveId:string):Promise<MatchAuditArchive[]>{const db=await openDB();try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readonly'), req=tx.objectStore(STORE).index('saveId').getAll(saveId);
  req.onsuccess=()=>resolve((req.result as MatchAuditArchive[]).sort((a,b)=>b.archivedAt-a.archivedAt));req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error);
});}finally{db.close();}}
export async function deleteMatchAudits(saveId:string):Promise<void>{const db=await openDB();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),req=tx.objectStore(STORE).index('saveId').getAllKeys(saveId);req.onsuccess=()=>{for(const key of req.result)tx.objectStore(STORE).delete(key);};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export function auditText(entries:MatchAuditEntry[]):string{return entries.map(e=>`${String(e.official??e.minute).padStart(2,'0')+(e.extra?'+'+e.extra:'')}:${String(e.second).padStart(2,'0')} | ${e.teamSide==='home'?'Mandante':'Visitante'} | ${e.summary} | ${e.basePct===null?'Sem sorteio':`Base ${e.basePct.toFixed(2)}% ${e.modifiers.map(m=>`${m.label} ${m.deltaPct>=0?'+':''}${m.deltaPct.toFixed(2)} p.p.`).join('; ')} → ${e.finalPct?.toFixed(2)}% | dado ${e.roll??'—'}`} | ${e.outcome}${e.rule?' | '+e.rule:''}`).join('\n');}
