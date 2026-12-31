import {Trash2,FolderOpen,Play,ChevronRight} from 'lucide-react';
import {ClubBadge} from './ClubBadge';
import {useEffect,useState} from 'react';
import {careers,careerLimit,readCheckpoint,writeCheckpoint} from '../engine/checkpoints';
import type {CareerInfo} from '../engine/careerDb';
import {legacyCareer,migrateSave,restoreGameNow} from '../engine/storage';
import type {GameSave} from '../engine/types';

export function CareerList({save,onRestore,onDeleteSave,onContinue}:{
  onContinue?:()=>void;
  save:GameSave|null;
  onRestore?:(s:GameSave)=>void;
  onDeleteSave:(s:GameSave)=>Promise<void>;
}){
  const [list,setList]=useState<CareerInfo[]>([]);
  const [loading,setLoading]=useState(true);
  const [revision,refresh]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    setError('');
    careers(save).then(rows=>{if(active)setList(rows);}).catch(()=>{
      if(active){setList([]);setError('Arquivo de carreiras indisponível.');}
    }).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[save,revision]);
  async function resolve(s:CareerInfo){
    const data=s.id===save?.id?save:s.key?await readCheckpoint(s.key):legacyCareer();
    if(!data||data.id!==s.id)throw Error('Carreira indisponível.');
    return data;
  }
  async function open(s:CareerInfo){
    setBusy(true);
    try{
      const next=migrateSave(await resolve(s));
      if(save)await writeCheckpoint(save,'safety','Último progresso');
      const result=await restoreGameNow(next);
      if(!result.ok)throw Error(result.message);
      onRestore?.(next);
    }catch(e){setError(String(e));}
    finally{setBusy(false);}
  }
  if(loading)return <p className="py-6 text-slate-400">Carregando carreiras…</p>;
  return <section className="space-y-2">
    <header className="flex items-center gap-3 py-1">
      <h2 className="text-base font-black">Carreiras salvas</h2>
      <div className="ml-auto flex items-center gap-2 text-slate-400">
        <span className="flex gap-1" aria-hidden="true">
          {Array.from({length:careerLimit},(_,i)=><i key={i} className={`h-1.5 w-2 sm:w-4 rounded-full ${i<list.length?'bg-emerald-400':'bg-slate-700'}`}/>)}
        </span>
        <span className="tabular-nums">{list.length}/{careerLimit}</span>
      </div>
    </header>
    {error&&<p role="alert" className="text-amber-300">{error}</p>}
    {!list.length&&<div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-slate-400">
      <FolderOpen className="mx-auto mb-2 text-emerald-400"/>Nenhuma carreira salva. Crie uma carreira ou importe um arquivo.
    </div>}
    {list.map(s=>{
      const current=s.id===save?.id;
      const club=s.club;
      const date=new Date(s.updatedAt);
      const stamp=Number.isFinite(date.getTime())?date.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
      return <article key={s.id} className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${current?'bg-emerald-400/[0.07] border-emerald-500/45':'bg-[#101a2b] border-slate-800'}`}>
        {club&&<ClubBadge club={club} size={34}/>}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <strong className="truncate text-[13px]">{s.managerName}</strong>
            {current&&<span className="text-[9px] font-black tracking-wider uppercase text-emerald-300">Atual</span>}
          </div>
          <p className="truncate text-[11px] text-slate-400">{club?.name} · {s.seasonYear} · Rodada {s.currentRound}</p>
        </div>
        <time className="text-[10px] text-slate-400 tabular-nums max-[760px]:hidden">{stamp}</time>
        {current ? onContinue&&<button disabled={busy} onClick={onContinue} className="flex gap-1 items-center justify-center rounded-lg bg-emerald-400 px-3 h-9 font-bold text-slate-950"><Play size={13} fill="currentColor"/>Continuar</button>
          : <button disabled={busy} onClick={()=>void open(s)} className="flex gap-1 items-center justify-center rounded-lg bg-slate-700/60 hover:bg-slate-700 px-3 h-9 font-bold">Abrir<ChevronRight size={14}/></button>}
        <button title="Apagar save" aria-label={`Apagar save de ${s.managerName}, ${club?.name}, ${s.seasonYear}`} disabled={busy}
          className="grid place-items-center size-9 rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 focus-visible:text-rose-300"
          onClick={async()=>{
            setBusy(true);
            try{await onDeleteSave(await resolve(s));refresh(v=>v+1);}catch(e){setError(String(e));}finally{setBusy(false);}
          }}><Trash2 size={16}/></button>
      </article>;
    })}
  </section>;
}
