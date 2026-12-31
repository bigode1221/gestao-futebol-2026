import type { GameSave } from './types';
import { migrateSave, legacyCareer } from './storage';
import { calculateStandings } from './seasonEngine';
import {careerInfo,careerTransaction,summary,type CareerInfo,type CheckpointInfo} from './careerDb';

export const careerLimit=10;
export const manualSlots=10;
export const importLimitMB=64;
export type Checkpoint={key:string;saveId:string;kind:'auto'|'manual'|'safety';label:string;at:number;season:number;round:number;date:string;club:string;cash:number;rank?:number;snapshot:GameSave};

export function checkpointOf(save:GameSave,kind:Checkpoint['kind'],label:string,slot?:number):Checkpoint{
  if(kind==='manual'&&(!Number.isInteger(slot)||!slot||slot<1||slot>manualSlots))throw Error('Slot inválido.');
  const c=save.clubs.find(c=>c.id===save.userClubId)!;
  const pos=calculateStandings(save.clubs,save.fixtures).findIndex(r=>r.clubId===c.id)+1;
  const key=kind==='manual'?`manual:${save.id}:${slot}`:kind==='safety'?`safety:${save.id}`:
    `auto:${save.id}:${save.seasonYear}:${save.currentRound}:${label}`;
  return {key,saveId:save.id,kind,label,at:Date.now(),season:save.seasonYear,round:save.currentRound,
    date:save.currentDateIso,club:c.name,cash:c.budgetMillions,rank:pos>0?pos:undefined,snapshot:structuredClone(save)};
}
export function autoRetention<T extends Pick<Checkpoint,'saveId'|'kind'|'at'>>(rows:T[],saveId:string){
  return rows.filter(r=>r.saveId===saveId&&r.kind==='auto').sort((a,b)=>b.at-a.at).slice(5);
}
export function writeCheckpoint(save:GameSave,kind:Checkpoint['kind'],label:string,slot?:number){
  const row=checkpointOf(save,kind,label,slot);
  return careerTransaction(['snapshots','summaries'],'readwrite',tx=>{
    const data=tx.objectStore('snapshots'),list=tx.objectStore('summaries');
    data.put(row);list.put(summary(row));
    if(kind==='auto'){
      const req=list.index('saveId').getAll(save.id);
      req.onsuccess=()=>{
        for(const old of autoRetention(req.result as CheckpointInfo[],save.id)){
          data.delete(old.key);list.delete(old.key);
        }
      };
    }
    return ()=>undefined;
  });
}
export function listCheckpoints(saveId?:string){
  return careerTransaction(['summaries'],'readonly',tx=>{
    const store=tx.objectStore('summaries');
    const req=saveId?store.index('saveId').getAll(saveId):store.getAll();
    return ()=>(req.result as CheckpointInfo[]).sort((a,b)=>b.at-a.at);
  });
}
export async function readCheckpoint(key:string){
  const row=await careerTransaction(['snapshots'],'readonly',tx=>{
    const req=tx.objectStore('snapshots').get(key);
    return ()=>req.result as Checkpoint|undefined;
  });
  if(!row)throw Error('Esta gravação não está mais disponível.');
  return row.snapshot;
}
export function deleteCheckpoints(saveId:string){
  return careerTransaction(['snapshots','summaries'],'readwrite',tx=>{
    const list=tx.objectStore('summaries'),req=list.index('saveId').getAllKeys(saveId);
    req.onsuccess=()=>{
      for(const key of req.result){list.delete(key);tx.objectStore('snapshots').delete(key);}
    };
    return ()=>undefined;
  });
}
export function checkImportSize(bytes:number){
  if(bytes>importLimitMB*1_000_000)throw Error(`O arquivo ultrapassa ${importLimitMB} MB.`);
}
export function importSaveJson(text:string){
  checkImportSize(new Blob([text]).size);
  return migrateSave(JSON.parse(text));
}
export function exportSaveJson(save:GameSave){return JSON.stringify(save);}

export async function careers(current:GameSave|null){
  const saves=new Map<string,CareerInfo>();
  if(current)saves.set(current.id,careerInfo(current));
  if(typeof indexedDB!=='undefined'){
    for(const row of await listCheckpoints()){
      if(!saves.has(row.saveId))saves.set(row.saveId,row.career);
    }
  }
  const prior=legacyCareer();
  if(prior&&!saves.has(prior.id))saves.set(prior.id,careerInfo(prior));
  return [...saves.values()];
}
export async function checkSlot(current:GameSave|null,id:string){
  const list=await careers(current);
  if(list.length>=careerLimit&&!list.some(s=>s.id===id))throw Error(`Limite de ${careerLimit} carreiras atingido. Apague um save antes de continuar.`);
}
