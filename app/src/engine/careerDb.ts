import {careerKey} from './careerKeys';
import type {GameSave} from './types';
import type {Checkpoint} from './checkpoints';

export function careerInfo(save:GameSave,key?:string){
  const {id,managerName,updatedAt,seasonYear,currentRound,userClubId}=save;
  const club=save.clubs.find(c=>c.id===userClubId)!;
  const {name,shortName,primaryColor,secondaryColor,badgeStyle,customBadgeUrl}=club;
  return {key,id,managerName,updatedAt,seasonYear,currentRound,userClubId,
    club:{name,shortName,primaryColor,secondaryColor,badgeStyle,customBadgeUrl}};
}
export type CareerInfo=ReturnType<typeof careerInfo>;
export function summary(row:Checkpoint){
  const {snapshot,...info}=row;
  return {...info,career:careerInfo(snapshot,row.key)};
}
export type CheckpointInfo=ReturnType<typeof summary>;

const DB=careerKey('gestao_futebol_checkpoints_v1');
let connection:Promise<IDBDatabase>|undefined;
function open(){
  if(connection)return connection;
  connection=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open(DB,2);
    req.onupgradeneeded=event=>{
      const db=req.result;
      const snapshots=event.oldVersion===0?db.createObjectStore('snapshots',{keyPath:'key'}):
        req.transaction!.objectStore('snapshots');
      db.createObjectStore('active');
      const list=db.createObjectStore('summaries',{keyPath:'key'});
      list.createIndex('saveId','saveId');
      // Indexar as gravações antigas uma a uma sem reescrever os originais.
      if(event.oldVersion===1){
        const cursor=snapshots.openCursor();
        cursor.onsuccess=()=>{
          const row=cursor.result;
          if(row){list.put(summary(row.value));row.continue();}
        };
      }
    };
    req.onsuccess=()=>{
      const db=req.result;
      db.onversionchange=()=>{db.close();connection=undefined;};
      db.onclose=()=>{connection=undefined;};
      resolve(db);
    };
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(new Error('Feche as outras abas do jogo e tente novamente.'));
  }).catch(e=>{connection=undefined;throw e;});
  return connection;
}

// Confirmar gravações somente no commit. Snapshot e índice são atômicos.
export async function careerTransaction<T>(stores:string[],mode:IDBTransactionMode,
  start:(tx:IDBTransaction)=>()=>T):Promise<T>{
  if(typeof indexedDB==='undefined')throw Error('Banco de saves indisponível. Exporte o save em JSON.');
  const db=await open();
  return new Promise<T>((resolve,reject)=>{
    const tx=db.transaction(stores,mode);
    tx.onabort=()=>reject(tx.error??new Error('Operação de save cancelada.'));
    try{
      const result=start(tx);
      tx.oncomplete=()=>{
        try{resolve(result());}catch(e){reject(e);}
      };
    }catch(e){tx.abort();reject(e);}
  });
}

type Head={id:string;slot:0|1};
// Alternar dois registros permite recuperar a gravação anterior da mesma
// carreira, sem converter o arquivo inteiro em texto a cada salvamento.
export function writeActive(save:GameSave){
  return careerTransaction(['active'],'readwrite',tx=>{
    const store=tx.objectStore('active'),req=store.get('head');
    req.onsuccess=()=>{
      const prev:Head|undefined=req.result;
      const slot=prev?.slot===0?1:0;
      if(prev&&prev.id!==save.id)store.delete(prev.slot);
      store.put(save,slot);
      store.put({id:save.id,slot},'head');
    };
    return ()=>undefined;
  });
}

export function readActive(backup=false){
  return careerTransaction(['active'],'readonly',tx=>{
    const store=tx.objectStore('active'),req=store.get('head');
    let data:IDBRequest<GameSave>|undefined;
    req.onsuccess=()=>{
      const head:Head|undefined=req.result;
      if(head)data=store.get(backup?1-head.slot:head.slot);
    };
    // null marca uma exclusão explícita. undefined permite a primeira
    // leitura do save legado antes da migração para o IndexedDB.
    return ()=>req.result===null?null:data?.result;
  });
}

export function deleteActive(id?:string){
  return careerTransaction(['active'],'readwrite',tx=>{
    const store=tx.objectStore('active'),req=store.get('head');
    req.onsuccess=()=>{
      if(!id||req.result?.id===id){
        store.clear();
        store.put(null,'head');
      }
    };
    return ()=>undefined;
  });
}
