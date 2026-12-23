import {careerKey} from './careerKeys';
import type { GameSave } from './types';
import { migrateSave, legacyCareer } from './storage';
import { calculateStandings } from './seasonEngine';
export type Checkpoint={key:string;saveId:string;kind:'auto'|'manual'|'safety';label:string;at:number;season:number;round:number;date:string;club:string;cash:number;rank?:number;snapshot:GameSave};
const DB=careerKey('gestao_futebol_checkpoints_v1'),STORE='snapshots';
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{if(typeof indexedDB==='undefined'){reject(new Error('IndexedDB indisponível. Exporte o save em JSON.'));return;}const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'key'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Banco de saves ocupado.'));});}
export function checkpointOf(save:GameSave,kind:Checkpoint['kind'],label:string,slot?:number):Checkpoint{const c=save.clubs.find(c=>c.id===save.userClubId)!;const pos=calculateStandings(save.clubs,save.fixtures).findIndex(r=>r.clubId===c.id)+1;return {key:kind==='manual'?`manual:${save.id}:${slot}`:kind==='safety'?`safety:${save.id}`:`auto:${save.id}:${save.seasonYear}:${save.currentRound}:${label}`,saveId:save.id,kind,label,at:Date.now(),season:save.seasonYear,round:save.currentRound,date:save.currentDateIso,club:c.name,cash:c.budgetMillions,rank:pos>0?pos:undefined,snapshot:structuredClone(save)};}
export function autoRetention(rows:Checkpoint[],saveId:string){return rows.filter(r=>r.saveId===saveId&&r.kind==='auto').sort((a,b)=>b.at-a.at).slice(5);}
export async function writeCheckpoint(save:GameSave,kind:Checkpoint['kind'],label:string,slot?:number){if(kind==='manual'&&(!Number.isInteger(slot)||slot!<1||slot!>3))throw new Error('Slot inválido.');const row=checkpointOf(save,kind,label,slot),db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);store.put(row);if(kind==='auto'){
      const prefix='auto:'+save.id+':';
      const req=store.getAll(IDBKeyRange.bound(prefix,prefix+'\uffff'));
      req.onsuccess=()=>{for(const old of autoRetention(req.result as Checkpoint[],save.id))store.delete(old.key);};
    }tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??new Error('Não foi possível gravar o checkpoint.'));});}finally{db.close();}}
export async function listCheckpoints(saveId?:string){const db=await open();try{return await new Promise<Checkpoint[]>((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),req=tx.objectStore(STORE).getAll();req.onsuccess=()=>resolve((req.result as Checkpoint[]).filter(r=>!saveId||r.saveId===saveId).sort((a,b)=>b.at-a.at));req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export async function deleteCheckpoints(saveId:string){const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),req=tx.objectStore(STORE).getAll();req.onsuccess=()=>{for(const row of req.result as Checkpoint[])if(row.saveId===saveId)tx.objectStore(STORE).delete(row.key);};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export function importSaveJson(text:string){if(text.length>20_000_000)throw new Error('Arquivo muito grande.');return migrateSave(JSON.parse(text));}
export function exportSaveJson(save:GameSave){return JSON.stringify(save);}

export const careerLimit=5;
export async function careers(current:GameSave|null){
  const saves=new Map<string,GameSave>();
  if(current)saves.set(current.id,current);
  if(typeof indexedDB!=='undefined'){
    const db=await open();
    try{
      await new Promise<void>((resolve,reject)=>{
        const tx=db.transaction(STORE,'readonly');
        const req=tx.objectStore(STORE).openCursor();
        const latest=new Map<string,number>();
        req.onsuccess=()=>{
          const cursor=req.result;
          if(!cursor)return;
          const row=cursor.value as Checkpoint;
          if(row.saveId!==current?.id && row.at>(latest.get(row.saveId)??0)){
            latest.set(row.saveId,row.at);
            saves.set(row.saveId,row.snapshot);
          }
          cursor.continue();
        };
        tx.oncomplete=()=>resolve();
        tx.onabort=()=>reject(tx.error);
      });
    }finally{db.close();}
  }
  const prior=legacyCareer();
  if(prior&&!saves.has(prior.id))saves.set(prior.id,prior);
  return [...saves.values()];
}
export async function checkSlot(current:GameSave|null,id:string){
  const list=await careers(current);
  if(list.length>=careerLimit&&!list.some(s=>s.id===id))throw Error('Limite de carreiras atingido. Apague um save antes de continuar.');
}
