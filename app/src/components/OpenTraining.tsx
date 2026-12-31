import {useState} from 'react';
import type {GameSave} from '../engine/types';
import {dayBR,myClub} from '../engine/press/model';
import {coveredTraining,audiences,bookVisit,durations,invited,visitDays,type TrainingVisit} from '../engine/press/training';

export function OpenTraining({save,update}:{save:GameSave;update:(s:GameSave)=>void}){
  const club=myClub(save),days=visitDays(save),plan=club.trainingVisit,last=club.lastTrainingVisit;
  const vows=save.newsroom?.vows.filter(v=>v.kind==='visit'&&!v.status)??[];
  const [draft,setDraft]=useState<TrainingVisit>();
  const selection=plan??{day:days[0],audience:vows.length>1?'both':vows[0]?.scope==='media'?'media':'fans',duration:'warm'} as TrainingVisit;
  const field='block w-full min-w-0 mt-1 bg-slate-950 border border-slate-600 p-2 rounded text-slate-100';
  return <div className="shrink-0 rounded-xl bg-[#101e29] border border-emerald-700 p-3 text-xs text-slate-100 space-y-2">
    <b>Portões do CT</b>
    {last&&<p>Realizado em {dayBR(last.day)} · {audiences[last.audience]} · {durations[last.duration]}{last.covered?' · coberto':''}</p>}
    {plan&&<p>Agendado para {dayBR(plan.day)} · {audiences[plan.audience]} · {durations[plan.duration]}{plan.covered?' · coberto':''}</p>}
    {vows.map(v=><p key={v.key}>{v.label} até {dayBR(v.due)}</p>)}
    {!draft ? <><p>{days.length?'Próxima data livre · '+dayBR(days[0]):'Sem data livre nos próximos sete dias.'}</p>
      <button type="button" disabled={!days.length} className="rounded bg-emerald-700 px-3 py-2 text-white" onClick={()=>setDraft(selection)}>{plan?'Editar abertura':'Abrir treino'}</button></>:
    <>
      <label className="block">Data<select className={field} value={draft.day} onChange={e=>setDraft({...draft,day:e.target.value})}>
        {days.map(d=><option key={d} value={d}>{dayBR(d)}{d===save.currentDateIso?' · Hoje':''}</option>)}</select></label>
      {coveredTraining(save,draft.day)&&<p className="text-sky-200">Temporal previsto. Sessão coberta na mesma data, com os convidados.</p>}
      <label className="block">Convidados<select className={field} value={draft.audience} onChange={e=>setDraft({...draft,audience:e.target.value as TrainingVisit['audience']})}>
        {Object.entries(audiences).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label className="block">Acesso<select className={field} value={draft.duration} onChange={e=>setDraft({...draft,duration:e.target.value as TrainingVisit['duration']})}>
        {Object.entries(durations).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <p>{draft.duration==='all'?'+35% de leitura para o próximo adversário.':'Ensaio tático reservado.'} Sem patrocínio.</p>
      {vows.map(v=><p key={v.key} className="text-amber-200">{v.label} · {invited(v,draft.audience)&&draft.day<=v.due?'Cumpre ao realizar':'Não cumpre'}</p>)}
      <button className="rounded bg-emerald-700 p-2" onClick={()=>{update(bookVisit(save,draft));setDraft(undefined)}}>{draft.day===save.currentDateIso?'Realizar hoje':'Agendar treino'}</button>
      <button className="p-2 ml-2" onClick={()=>setDraft(undefined)}>Voltar</button>
    </>}
  </div>
}
