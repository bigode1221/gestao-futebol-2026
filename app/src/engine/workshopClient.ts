import { normalizeWorkshopPack, WORKSHOP_MAX_BYTES, type WorkshopCategory } from './workshopPack';
import type { CommunityPackData } from './types';

const env = (import.meta as ImportMeta & {env?:Record<string,string|undefined>}).env ?? {};
const base = (env.VITE_WORKSHOP_URL ?? '').replace(/\/+$/, '');
const key = env.VITE_WORKSHOP_PUBLIC_KEY ?? '';
export const workshopContact = env.VITE_WORKSHOP_CONTACT ?? '';
const isPublicKey=()=>{if(key.startsWith('sb_publishable_'))return true;try{return JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';}catch{return false;}};
export const workshopConfigured = /^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/i.test(base) && isPublicKey() && !!workshopContact;
export type WorkshopSort = 'trending'|'popular'|'recent'|'updated';
export interface WorkshopMod {id:string;author_id:string;name:string;author:string;description:string;version:string;category:WorkshopCategory;notes:string;clubs:number;bytes:number;downloads:number;week_downloads:number;created_at:string;updated_at:string;}
export interface WorkshopMine {id:string;name:string;version:string;status:'pending'|'approved'|'rejected'|'hidden';review_note:string;submitted_at:string;}
let session: {access_token:string;email:string;expires_at:number}|null = null;
export const workshopEmail=()=>session && Date.now()<session.expires_at?session.email:null;
const assertConfigured=()=>{if(!workshopConfigured)throw new Error('Comunidade online ainda não configurada. Os mods locais continuam funcionando.');};
let transientDevice='';
function randomId(){const a=new Uint8Array(16);crypto.getRandomValues(a);a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const h=Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;}
function deviceId(){if(transientDevice)return transientDevice;try{const old=localStorage.getItem('gf-workshop-device-v1');if(old&&/^[a-f0-9-]{36}$/.test(old))return transientDevice=old;transientDevice=randomId();localStorage.setItem('gf-workshop-device-v1',transientDevice);}catch{transientDevice ||= randomId();}return transientDevice;}

export async function boundedJson(resp:Response,max=WORKSHOP_MAX_BYTES*1.5):Promise<unknown>{
  const declared=Number(resp.headers.get('content-length')||0);if(declared>max)throw new Error('Arquivo maior que o limite permitido.');
  if(!resp.body){const s=await resp.text();if(new TextEncoder().encode(s).length>max)throw new Error('Arquivo muito grande.');return JSON.parse(s);}
  const reader=resp.body.getReader(),decoder=new TextDecoder();let total=0,s='';try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();throw new Error('Arquivo muito grande.');}s+=decoder.decode(value,{stream:true});}s+=decoder.decode();return JSON.parse(s);}finally{reader.releaseLock();}
}
async function request<T>(path:string,data:unknown,auth=false):Promise<T>{
  assertConfigured();
  if(auth&&!workshopEmail()){session=null;throw new Error('Entre novamente com seu e-mail para continuar.');}
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),path.includes('gf_mod_download')||path.includes('gf_mod_submit')?120000:20000);
  try{
    const headers:Record<string,string>={'apikey':key,'Content-Type':'application/json'};
    if(auth&&session)headers.Authorization=`Bearer ${session.access_token}`;
    else if(key.startsWith('eyJ'))headers.Authorization=`Bearer ${key}`; // legacy anon JWT; never service_role
    const r=await fetch(`${base}${path}`,{method:'POST',headers,body:JSON.stringify(data),signal:controller.signal,cache:'no-store'});
    let result:unknown;
    try{result=await boundedJson(r);}catch(e){if(r.ok&&path==='/auth/v1/otp'&&e instanceof SyntaxError)return {} as T;if(r.ok)throw e;result={};}
    const details=result as Record<string,unknown>;
    if(!r.ok){
      if(r.status===401&&auth){session=null;throw new Error('Sessão expirada. Entre novamente.');}
      const rawMsg=String(details?.message ?? details?.msg ?? details?.error_description ?? `Servidor indisponível (${r.status}).`).slice(0,250);
      const low=rawMsg.toLowerCase();
      if(low.includes('invalid login credentials'))throw new Error('E-mail ou senha incorretos.');
      if(low.includes('already registered'))throw new Error('Este e-mail já tem conta. Use "Entrar" com sua senha.');
      if(low.includes('email not confirmed'))throw new Error('E-mail ainda não confirmado. Desative "Confirm email" no Supabase.');
      if(low.includes('at least 6')||low.includes('weak_password'))throw new Error('A senha precisa ter pelo menos 6 caracteres.');
      throw new Error(rawMsg);
    }
    return result as T;
  }catch(e){if(e instanceof Error && (e.name==='AbortError'||e instanceof TypeError))throw new Error('Sem conexão com a comunidade. Tente novamente quando estiver online.');throw e;}finally{clearTimeout(timer);}
}
const rpc=<T>(fn:string,args:unknown,auth=false)=>request<T>(`/rest/v1/rpc/${fn}`,args,auth);
export async function listWorkshop(sort:WorkshopSort,query:string,category:string,page:number):Promise<WorkshopMod[]>{const rows=await rpc<unknown>('gf_mod_catalog',{p_sort:sort,p_query:query.slice(0,80),p_category:category,p_page:page});if(!Array.isArray(rows)||rows.length>20||rows.some(r=>!r||typeof r.id!=='string'||typeof r.author_id!=='string'||typeof r.name!=='string'||typeof r.description!=='string'||typeof r.downloads!=='number'||typeof r.week_downloads!=='number'))throw new Error('Catálogo incompatível. Atualize o jogo.');return rows;}
export async function getWorkshopPack(id:string,version:string){const raw=await rpc<unknown>('gf_mod_download',{p_id:id,p_version:version,p_device:deviceId()});const pack=normalizeWorkshopPack(raw);if(pack.meta.id!==`workshop-${id}`||pack.meta.version!==version)throw new Error('A versão mudou. Atualize o catálogo e tente novamente.');return pack;}
export async function signUpWorkshop(email:string,password:string){
  if(password.length<6)throw new Error('A senha precisa ter pelo menos 6 caracteres.');
  const r=await request<{access_token?:string;expires_in?:number}>('/auth/v1/signup',{email,password});
  if(!r.access_token)throw new Error('Conta criada, mas o Supabase ainda exige confirmação por e-mail. Desative "Confirm email" em Authentication → Providers → Email.');
  session={email,access_token:r.access_token,expires_at:Date.now()+Math.max(60,r.expires_in||3600)*1000-10000};
}
export async function signInWorkshop(email:string,password:string){
  const r=await request<{access_token?:string;expires_in?:number}>('/auth/v1/token?grant_type=password',{email,password});
  if(!r.access_token)throw new Error('E-mail ou senha incorretos.');
  session={email,access_token:r.access_token,expires_at:Date.now()+Math.max(60,r.expires_in||3600)*1000-10000};
}
export function workshopLogout(){session=null;}
export const listMySubmissions=()=>rpc<WorkshopMine[]>('gf_mod_mine',{},true);
export const publishWorkshop=(pack:CommunityPackData,category:WorkshopCategory,notes:string,id:string|null)=>rpc<string>('gf_mod_submit',{p_pack:normalizeWorkshopPack(pack),p_category:category,p_notes:notes,p_mod_id:id,p_accept_terms:true},true);
export const reportWorkshop=(id:string,reason:string)=>rpc<boolean>('gf_mod_report',{p_id:id,p_reason:reason,p_device:deviceId()});
export function getBlockedAuthors():string[]{try{const a=JSON.parse(localStorage.getItem('gf-workshop-blocked-v1')||'[]');return Array.isArray(a)?a.filter((x):x is string=>typeof x==='string'):[];}catch{return [];}}
export function saveBlockedAuthors(a:string[]){localStorage.setItem('gf-workshop-blocked-v1',JSON.stringify(a));}
