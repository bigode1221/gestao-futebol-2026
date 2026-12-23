import {useState} from 'react';
import {ArrowRight,BookOpen,ChevronDown,Film,Play,Star} from 'lucide-react';
import {CareerScenes} from './CareerScenes';
import type {GameSave,Club,Fixture} from '../engine/types';
import {briefing} from '../engine/diary';
import {catalogue,groupOf,groups,setFavorite,type Moment} from '../engine/moments';
import {resolveContinentalClub} from '../engine/continentalEngine';
import {formatBrDate} from '../engine/seasonEngine';
import {evaluatePinnedStoryFacts} from '../engine/careerMemory';
import {ClubBadge} from './ClubBadge';

type Go=(section:string,tab?:string)=>void;
function Examples({items}:{items:import('../engine/diary').MatchPage['examples']}){
 return <div className="flex gap-2 overflow-x-auto">{items?.map(({label,minute,path:[x,y,a,b]},i)=><div key={i} className="min-w-32 grow p-1 text-[10px] text-white">
 <svg className="w-full h-20" viewBox="0 0 105 68"><rect width="105" height="68" fill="#136453"/><path stroke="#88ad9b" fill="none" d="M52 0V68M0 14H16V54H0M105 14H89V54H105"/><circle cx={52} cy={34} r={9} fill="none" stroke="#88ad9b"/><line x1={x} y1={y} x2={a} y2={b} stroke="#ffdc7d" strokeWidth={1.5} strokeDasharray="3 1"/><circle cx={x} cy={y} r={2} fill="white"/><circle cx={a} cy={b} r={3} fill="#ffbb36"/></svg>
 {minute}′ {label}</div>)}</div>
}
export function Desk({s,c,f,go}:{s:GameSave;c:Club;f:Fixture|null;go:Go}){
  const list=briefing(s,c,f);
  const prior=f&&s.matchDiary?.find(g=>g.clubId===c.id&&g.opponentId===(f.homeClubId===c.id?f.awayClubId:f.homeClubId)&&g.examples?.length);
  const last=s.matchDiary?.find(g=>g.clubId===c.id);
  const [open,toggle]=useState(false);
  return <section className="shrink-0 mb-2 rounded-xl border border-emerald-500/25 bg-gradient-to-r from-[#123335] to-[#101b2a] text-xs">
    <div className="flex items-center px-3 py-1 gap-3">
      <button className="flex items-center gap-2 py-2 text-emerald-200 font-bold shrink-0" onClick={()=>go('inicio','diario')}><BookOpen size={15}/> Diário</button>
      {last&&<span className="border-l border-white/15 pl-3 shrink-0 text-slate-200">{last.club} <b>{last.score}</b> {last.opponent}</span>}
      {list.length?<button className="flex items-center min-w-0 ml-auto gap-2 py-2" aria-expanded={open} onClick={()=>toggle(!open)}>
        <span className="truncate">{list[0].text}</span><b className="rounded-full bg-emerald-300 px-2 text-slate-950">{list.length}</b>
        <ChevronDown size={14} className={'shrink-0 '+(open?'rotate-180':'')}/></button>:
        <span className="ml-auto truncate text-slate-300">{s.moments?.[0]?.clubId===c.id?'Última cena · '+catalogue[s.moments[0].event.kind]:'Seu histórico começa aqui'}</span>}
    </div>
    {prior&&<details className="mx-3 mb-1 text-emerald-200"><summary className="cursor-pointer">Rever jogadas contra {prior.opponent} · {prior.score}</summary><Examples items={prior.examples}/></details>}
    {open&&list.map((item,i)=><button key={i} className="flex text-left items-center justify-between gap-4 w-full px-3 py-2 border-t border-white/10 hover:bg-white/5" onClick={()=>go(...item.to)}>
      {item.text}<b className="text-emerald-200 shrink-0">{item.label} ›</b></button>)}
  </section>;
}
function subject(m:Moment){
  const e=m.event;
  if(e.kind==='opening')return e.stand?.section??'Ampliação do estádio';
  if(e.kind==='rain')return 'Drenagem '+e.stand?.level+'/3';
  if(e.kind==='mosaic')return 'Setor popular · '+e.stand?.occupancy+'%';
  if(e.kind==='gates')return e.stand?.full?'Treino completo':'Aquecimento';
  if(e.kind==='radio'||e.kind==='door'||e.kind==='benches'||e.kind==='roof'||e.kind==='photo')return e.detail;
  if(e.kind==='bus'||e.kind==='plaza')return (e.count??0).toLocaleString('pt-BR')+' torcedores';
  if(e.kind==='partner')return 'CT compartilhado em '+formatBrDate(e.returnDate!);
  if(e.kind==='signed')return e.player?.name+' · saída em '+formatBrDate(e.date);
  if(e.kind==='band'||e.kind==='generation'||e.kind==='note')return e.player?.name+' → '+e.partner?.name;
  return e.player?.name;
}
export function CareerDiary({s,update,go}:{s:GameSave;update:(s:GameSave)=>void;go:Go}){
  const [filter,setFilter]=useState('tudo'),[query,setQuery]=useState('');
  const [replay,watch]=useState<Moment>();
  const [sound,setSound]=useState(s.soundEnabled);
  const trim=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const contains=(...words:(string|undefined)[])=>trim(words.join(' ')).includes(trim(query.trim()));
  const team=replay&&resolveContinentalClub(s,replay.clubId);
  const rows=(s.moments??[]).filter(m=>(filter==='tudo'||filter==='cenas'||filter==='favoritas'&&m.starred||filter===String(groupOf(m.event.kind)))&&
    contains(m.day,m.clubName,catalogue[m.event.kind],subject(m),m.event.player?.name,m.event.partner?.name,m.result));
  const matches=(s.matchDiary??[]).filter(g=>(filter==='tudo'||filter==='jogos')&&contains(g.date,g.club,g.opponent,g.competition,...g.scorers,...g.promises));
  const limit=(s.moments??[]).filter(x=>x.starred).length>=12;
  const timeline=[...rows.map(m=>({day:m.day,m,g:undefined})),...matches.map(g=>({day:g.date,g,m:undefined}))].sort((a,b)=>b.day.localeCompare(a.day));
  const pins=s.careerMemory?.pinnedStories??[];
  return <section aria-label="Diário da carreira" className="h-full overflow-y-auto bg-[#0a1120] rounded-xl border border-slate-700 text-xs">
    <div className="max-w-4xl mx-auto p-3 space-y-3">
      <header className="bg-gradient-to-br from-[#17454a] to-[#111e31] rounded-xl p-4 flex items-center gap-4">
        <ClubBadge club={s.clubs.find(c=>c.id===s.userClubId)!} size={46}/>
        <div className="flex-1"><span className="text-[10px] uppercase tracking-widest text-emerald-200">{s.managerName} · {s.seasonYear}</span>
          <h2 className="text-xl font-black">Diário da carreira</h2>
          <p className="text-slate-300">Últimos 32 jogos e 48 cenas. Guarde até 12 favoritas.</p></div>
        <button className="text-emerald-200 font-bold" onClick={()=>go('inicio','perfil')}>Perfil e museu ›</button>
      </header>
      <div className="flex flex-wrap gap-2 items-center">
        <select aria-label="Filtrar diário" className="bg-slate-800 p-2 rounded" value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="tudo">Toda a carreira</option><option value="jogos">Partidas</option><option value="cenas">Cenas</option><option value="favoritas">Favoritas</option>
          {groups.map((g,i)=>i!==7&&<option key={g} value={i}>{g}</option>)}
        </select>
        <input className="bg-slate-800 rounded flex-1 p-2 min-w-32" type="search" aria-label="Pesquisar no diário" placeholder="Buscar atleta, clube, cena ou ano" value={query} onChange={e=>setQuery(e.target.value)}/>
        <button onClick={()=>go('mods','facepack')} className="text-slate-300 p-2">Ajustar cenas</button>
      </div>
      {!!pins.length&&filter==='tudo'&&!query&&<details className="p-3 rounded-lg border border-amber-300/25 bg-amber-200/5">
        <summary className="text-amber-200 cursor-pointer">Histórias que você acompanha · {pins.length}</summary>
        {pins.map(p=>{const fact=evaluatePinnedStoryFacts(s,p);return <p key={p.id} className="mt-2"><b>{p.title}</b> · {fact.status} {fact.navTarget&&<button className="text-emerald-300" onClick={()=>go(...fact.navTarget!)}>{fact.actionLabel} ›</button>}</p>})}
      </details>}
      {!timeline.length&&<div className="text-center py-7 space-y-2 text-slate-300"><Film className="mx-auto text-emerald-200"/>
        <p>{query||filter!=='tudo'?'Nenhum registro com esse filtro.':'As próximas partidas e cenas vão aparecer aqui. Rever uma cena não altera a carreira.'}</p>
        <button className="inline-flex items-center gap-2 text-emerald-200" onClick={()=>go('inicio','visao')}>Voltar ao clube <ArrowRight size={14}/></button></div>}
      {timeline.map(({m,g,day},i)=><div key={m?.key??g?.id}>
        {day!==timeline[i-1]?.day&&<h3 className="text-slate-400 uppercase tracking-wider text-[10px] mb-1.5">{formatBrDate(day)}</h3>}
        {m?<article className="rounded-xl bg-[#142136] flex items-center p-3 gap-3 border border-slate-700/60">
          <button className="flex items-center gap-3 text-left flex-1 min-w-0" aria-label={'Rever '+catalogue[m.event.kind]} onClick={()=>watch(m)}>
            <span className="rounded-full bg-emerald-300 text-slate-950 p-2"><Play fill="currentColor" size={15}/></span>
            <span><small className="text-emerald-200">{m.clubName} · {groups[groupOf(m.event.kind)]}</small>
              <b className="block text-sm text-white">{catalogue[m.event.kind]}</b>
              <span className="text-slate-300">{subject(m)}</span>{m.result&&<span className="block text-amber-200">{m.result}</span>}</span>
          </button>
          <button aria-label="Favorita" aria-pressed={!!m.starred} className="p-2 text-amber-300 disabled:opacity-30" disabled={!m.starred&&limit} onClick={()=>update(setFavorite(s,m.key))}><Star size={18} fill={m.starred?'currentColor':'none'}/></button>
        </article>:g&&<details className="bg-[#121b2a] p-3 rounded-xl border border-slate-700/60">
          <summary className="cursor-pointer"><b className={'mr-3 '+(g.result==='V'?'text-emerald-300':g.result==='D'?'text-rose-300':'text-amber-300')}>{g.result}</b>
            <b>{g.club} &nbsp;{g.score}&nbsp; {g.opponent}</b><span className="ml-3 text-slate-400">{g.competition} · {g.formation}</span></summary>
          <div className="mt-3 space-y-1.5 text-slate-300">
            <Examples items={g.examples}/>
            {!!g.scorers.length&&<p>{g.scorers.join(' · ')}</p>}
            {g.crowd!=null&&<p>{g.crowd.toLocaleString('pt-BR')} presentes {g.income!=null?' · R$ '+g.income.toFixed(2).replace('.',',')+' mi de bilheteria':''}</p>}
            {g.promises.map((line,j)=><p key={j} className="text-amber-200">{line}</p>)}
            {g.notes.map((line,j)=><p key={j}>{line}</p>)}
          </div>
        </details>}
      </div>)}
    </div>
    {team&&replay&&<CareerScenes preview key={replay.key} club={team} save={{...s,stories:[replay.event],trip:undefined,soundEnabled:sound,cutsceneMode:'completas'}} commit={v=>{setSound(v.soundEnabled);watch(undefined)}}/>}
  </section>;
}
