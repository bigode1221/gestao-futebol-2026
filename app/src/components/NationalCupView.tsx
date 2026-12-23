import {useState} from 'react';
import {Trophy} from 'lucide-react';
import {aggregate,cupClub,cupDivision,cupEntry,cupStages,cupWinner} from '../engine/nationalCup';
import {formatBrDate} from '../engine/seasonEngine';
import {fixtureKickoff} from '../engine/fixtureTime';
import type {GameSave} from '../engine/types';
import {ClubBadge} from './ClubBadge';

export function NationalCupView({save:s}:{save:GameSave}){
  const [page,set]=useState<string>();
  const stages=s.cupEntries?cupStages:cupStages.slice(5);
  const live=s.cupFixtures.at(-1)?.cupStage??stages[0];
  const selected=page??live;
  const champion=s.cupChampionClubId&&cupClub(s,s.cupChampionClubId);
  const entry=s.cupEntries?.indexOf(s.userClubId);
  const mine=s.cupFixtures.filter(f=>[f.homeClubId,f.awayClubId].includes(s.userClubId));
  const games=s.cupFixtures.filter(f=>f.cupStage===selected).sort((a,b)=>Number(mine.includes(b))-Number(mine.includes(a)));
  const row=(id:string,score?:number,pens?:number,winner?:string)=>{
    const c=cupClub(s,id);
    return c&&<div className="flex items-center gap-2 text-xs py-1">
      <ClubBadge club={c} size={21}/>
      <span className={'truncate flex-1 '+(winner===id?'text-emerald-300 font-bold':'text-white')}>{c.name}</span>
      <small className="text-slate-400">{cupDivision(s,id)}</small>
      {pens!=null&&<small className="text-amber-300">({pens})</small>}
      <strong>{score}</strong>
    </div>;
  };
  return <section className="h-full flex flex-col gap-2 min-h-0 bg-[#101a2a] rounded-xl border border-slate-700 p-3">
    <header className="flex flex-wrap gap-x-4 gap-y-1 justify-between items-center">
      <h2 className="flex gap-2 items-center font-bold text-amber-300"><Trophy size={18}/> Copa Nacional {s.seasonYear}</h2>
      <span className="text-xs text-slate-300">{champion?'Campeão · '+champion.name:entry!=null?'Sua estreia · '+cupEntry(entry)+'  /  Ida e volta da 5ª fase à semifinal · Final única':'Chave em andamento · Jogo único'}</span>
    </header>
    <nav aria-label="Fases da copa" className="flex flex-wrap gap-1 shrink-0">
      {[...stages,...(s.cupEntries?['126 clubes']:[])].map(p=><button key={p} aria-pressed={p===selected} onClick={()=>set(p)}
        className={'text-xs px-2.5 py-1.5 rounded-md font-semibold '+(p===selected?'bg-emerald-400 text-slate-950':p===live?'text-emerald-300 bg-emerald-900/50':'text-slate-300 bg-slate-800 hover:bg-slate-700')}>{p}</button>)}
    </nav>
    <div key={selected} className="overflow-y-auto min-h-0 flex-1">
      {selected==='126 clubes'?<div className="grid md:grid-cols-2 xl:grid-cols-3 gap-x-5">
        {s.cupEntries?.map((id,i)=><div key={id} className="border-b border-slate-700 py-1"><small className="text-slate-400">Entra na {cupEntry(i)}</small>{row(id)}</div>)}
      </div>:!games.length?<p className="text-sm text-slate-400 py-6 text-center">Aguardando o resultado da fase anterior.</p>:
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {games.map(f=>{
          const winner=cupWinner(f);
          return <article key={f.id} className={'border rounded-lg px-3 py-2 '+(mine.includes(f)?'border-emerald-500 bg-emerald-900/25':'border-slate-700 bg-[#0a1322]')}>
            <div className="text-[11px] flex justify-between gap-1 text-slate-400 pb-1">
              <span>{formatBrDate(f.dateIso)} · {fixtureKickoff(f)}</span>
              <b className="text-sky-200">{f.cupLeg===1?'Ida':f.cupLeg===2?'Volta · Agregado '+aggregate(f).join(' × '):'Jogo único'}</b>
            </div>
            {row(f.homeClubId,f.played?f.homeGoals:undefined,f.penaltyHome,winner)}
            {row(f.awayClubId,f.played?f.awayGoals:undefined,f.penaltyAway,winner)}
          </article>;
        })}
      </div>}
    </div>
  </section>;
}
