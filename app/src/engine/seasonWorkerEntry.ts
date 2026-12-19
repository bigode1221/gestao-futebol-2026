import { resolveSeasonTaskWithAudit,type SeasonTask } from './seasonWorker';
const worker=self as unknown as {onmessage:((e:MessageEvent<SeasonTask>)=>void)|null;postMessage:(data:unknown)=>void};
worker.onmessage=e=>{try{worker.postMessage({ok:true,result:resolveSeasonTaskWithAudit(e.data)});}catch(err){worker.postMessage({ok:false,error:err instanceof Error?err.message:String(err)});}};
