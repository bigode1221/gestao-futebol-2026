import {resolveSeasonTaskWithAudit,type SeasonTask,type SeasonTaskResult} from './seasonWorker';
import type { GameSave } from './types';
let moduleWorkerBroken=false;
export async function runSeasonTaskWithAudit(task:SeasonTask):Promise<SeasonTaskResult>{
  if (!moduleWorkerBroken && typeof Worker !== 'undefined') {
    try { return await new Promise<SeasonTaskResult>((resolve,reject)=>{
      const w=new Worker(new URL('./seasonWorkerEntry.ts',import.meta.url),{type:'module'});
      let settled=false;
      const finish=(error?:unknown,result?:SeasonTaskResult)=>{if(settled)return;settled=true;clearTimeout(timeout);w.terminate();if(error)reject(error);else if(result)resolve(result);else reject(new Error('Resposta inválida'));};
      const timeout=setTimeout(()=>finish(new Error('Tempo limite do Worker')),30000);
      w.onmessage=e=>{if(e.data?.ok&&e.data.result?.save)finish(undefined,e.data.result);else finish(new Error(e.data?.error??'Falha de simulação'));};
      w.onerror=e=>{e.preventDefault();finish(new Error('Falha no carregamento/execução do Worker'));};
      w.onmessageerror=()=>finish(new Error('Falha na mensagem do Worker'));
      try{w.postMessage(task);}catch(e){finish(e);}
    }); } catch {moduleWorkerBroken=true;}
  }
  // Importação estática evita repetir uma falha de módulo/chunk no Safari. Cede um turno à HUD antes do cálculo.
  await new Promise<void>(resolve=>setTimeout(resolve,0));
  return resolveSeasonTaskWithAudit(task);
}
export async function runSeasonTask(task:SeasonTask):Promise<GameSave>{return (await runSeasonTaskWithAudit(task)).save;}
