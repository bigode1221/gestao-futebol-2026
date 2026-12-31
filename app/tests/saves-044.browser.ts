// Rodar via Vite em um contexto descartável do navegador, antes de abrir o jogo.
import {createNewGameSave} from '../src/engine/seasonEngine';
import {careers,checkSlot,checkpointOf,writeCheckpoint,readCheckpoint,listCheckpoints,deleteCheckpoints,
  importSaveJson,exportSaveJson,checkImportSize} from '../src/engine/checkpoints';
import {loadActiveCareer,restoreGameNow,saveGameNow,saveGameAsync,flushSave} from '../src/engine/storage';
import {readActive} from '../src/engine/careerDb';
import {encodeCareer} from '../src/engine/careerCodec';
function check(value:unknown,label:string){if(!value)throw Error(label);}
export async function testSaves(){
  check(location.hostname==='127.0.0.1'&&!localStorage.length&&!(await indexedDB.databases()).length,'Use um perfil de teste vazio.');
  const save=createNewGameSave({managerName:'Carreira original',managerNationality:'Brasil',userClubId:''});
  const old=checkpointOf(save,'manual','Primeira rodada',1);
  await new Promise<void>((resolve,reject)=>{
    const req=indexedDB.open('gestao_futebol_checkpoints_v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('snapshots',{keyPath:'key'}).put(old);
    req.onsuccess=()=>{req.result.close();resolve();};
    req.onerror=()=>reject(req.error);
  });
  const bytes=encodeCareer(JSON.parse(exportSaveJson(save)));
  let encoded='';
  for(let i=0;i<bytes.length;i+=16384)encoded+=String.fromCharCode(...bytes.subarray(i,i+16384));
  localStorage.setItem('gestao_futebol_save_v1','c:'+btoa(encoded));
  check((await loadActiveCareer())?.id===save.id,'Save anterior');
  check((await listCheckpoints(save.id))[0].label===old.label,'Índice anterior');
  check((await readCheckpoint(old.key)).id===save.id,'Checkpoint anterior');
  for(let i=2;i<=10;i++)await writeCheckpoint(save,'manual','Rodada '+i,i);
  for(let i=1;i<=6;i++)await writeCheckpoint(save,'auto','Teste '+i);
  const rows=await listCheckpoints(save.id);
  check(rows.length===15&&rows.filter(r=>r.kind==='manual').length===10,'Retenção');
  for(const slot of [0,-1,1.2,11]){
    let rejected=false;
    try{await writeCheckpoint(save,'manual','Inválido',slot);}catch{rejected=true;}
    check(rejected,'Slot inválido');
  }
  for(let i=2;i<=10;i++){
    const next={...save,id:'career-'+i,managerName:'Técnico '+i};
    await checkSlot(save,next.id);
    await writeCheckpoint(next,'manual','Rodada 10',10);
  }
  check((await careers(save)).length===10,'Dez carreiras');
  await checkSlot(save,'career-10');
  let blocked=false;
  try{await checkSlot(save,'career-11');}catch{blocked=true;}
  check(blocked,'Limite de carreiras');
  await deleteCheckpoints('career-9');
  await checkSlot(save,'career-11');
  check((await readCheckpoint('manual:career-10:10')).managerName==='Técnico 10','Independência');
  const large={...save,testData:'a'.repeat(21_000_000)};
  const json=exportSaveJson(large);
  const imported=importSaveJson(json) as typeof large;
  check(imported.testData.length===large.testData.length,'Importar arquivo acima do limite antigo');
  checkImportSize(64_000_000);
  let tooLarge=false;
  try{checkImportSize(64_000_001);}catch{tooLarge=true;}
  check(tooLarge,'Limite de arquivo');
  check((await restoreGameNow(imported)).ok,'Restaurar arquivo grande');
  saveGameAsync({...imported,managerName:'Teste 10'});
  check((await flushSave()).ok,'Gravação automática');
  check((await readActive(true))?.managerName===save.managerName,'Cópia anterior');
  check((await saveGameNow({...imported,managerName:'Teste grande'})).ok,'Gravação manual');
  check(((await loadActiveCareer()) as typeof large).testData.length===large.testData.length,'Integridade');
  return {bytes:new Blob([json]).size,manual:10,auto:5,careers:10};
}
