import {calendarDays} from '../engine/clubWeek';
import {availableCash} from '../engine/transferMarket';
import {useState} from 'react';
import {ambitious, releaseOptions, respondBid, type BidAction} from '../engine/transferMarket';
import {formatBrDate} from '../engine/seasonEngine';
import type {Club, GameSave} from '../engine/types';

const labels={now:'Imediata',mid:'Meio do ano',next:'Próxima temporada'};
const price=(value:number)=>'R$ '+value.toLocaleString('pt-BR',{minimumFractionDigits:2})+' mi';

export function IncomingOffers({save,club,update}:{save:GameSave;club:Club;update:(s:GameSave)=>void}) {
  const [review,setReview]=useState('');
  const [useSellOn,setUseSellOn]=useState(false);
  const [notice,setNotice]=useState('');
  const name=(id:string, fallback?:string)=>fallback ?? save.clubs.find(c=>c.id===id)?.name ?? save.world?.foreignClubs.find(c=>c.id===id)?.name ?? 'Clube interessado';
  return <>
    {notice&&<p role="status" className="text-xs text-emerald-300 p-2">{notice}</p>}
    {save.signedSales?.filter(a=>a.sellerId===club.id||a.buyerId===club.id).map(a=>
      <p key={a.id} className="bg-slate-800 rounded p-2 text-xs mb-2">Acordo assinado · {save.clubs.find(c=>c.id===a.sellerId)?.players.find(p=>p.id===a.playerId)?.name} para {name(a.buyerId, a.buyerName)} · {price(a.fee)}{a.sellOnPct?` + ${a.sellOnPct}% mais-valia`:''} em {formatBrDate(a.date)}</p>)}
    {save.incomingBids?.map(b=>{
      const player=club.players.find(p=>p.id===b.playerId);
      if(!player)return null;
      const options=releaseOptions(save,b);
      const choice=options.find(o=>b.id+o.kind===review);
      const replacements=club.players.filter(p=>p.id!==player.id&&p.macroPosition===player.macroPosition&&!p.injuryDays&&!save.signedSales?.some(a=>a.playerId===p.id))
        .sort((a,b)=>b.overall-a.overall).slice(0,3);
      const games=choice?[...save.fixtures,...save.cupFixtures,...save.continentalFixtures??[]].filter(f=>
        !f.played&&[f.homeClubId,f.awayClubId].includes(club.id)&&(f.dateIso<choice.date||choice.kind==='mid'&&f.dateIso===choice.date)):[];
      const salary=choice?calendarDays(save.currentDateIso,choice.date)*player.wageWeekly/7000:0;
      const respond=(action:BidAction)=>{
        const next=respondBid(save,b.id,action);
        setNotice(next===save?'Condições indisponíveis.':action==='counter'?'':action==='refuse'?'Proposta recusada.':action.startsWith('now')?'Venda concluída.':'Saída agendada.');
        setReview('');
        setUseSellOn(false);
        update(next);
      };
      return <section className="mb-2 rounded-lg border border-emerald-700 bg-[#10242c] text-xs p-3 space-y-2" key={b.id}>
        <div className="flex justify-between gap-2"><b className="text-emerald-300">{b.isForeign?'🌎 ':''}Proposta de {name(b.buyerId, b.buyerName)} por {player.name}</b>
          <strong className="text-amber-300">Até {formatBrDate(b.expires)}</strong></div>
        <p>{player.macroPosition} · Mercado {price(b.value)} · {ambitious(player)?'Super Ambicioso':player.personality} · {b.urgent?'Carência no setor':'Reforço para o elenco'}</p>
        <p>{b.interested?'Quer negociar.':'Aceita permanecer.'} {b.reason} Recusar não reduz a moral.</p>
        {b.counter!==undefined&&<p>{b.counter?'Contraproposta aceita. Valores atualizados.':'O comprador manteve a oferta original.'}</p>}
        <div className="flex flex-wrap gap-2">
          {options.map(o=><button key={o.kind} onClick={()=>{setReview(b.id+o.kind);setUseSellOn(false);}} className="bg-slate-800 border border-slate-500 rounded px-3 py-2 text-left">
            {labels[o.kind]} · <b>{price(o.fee)}</b> (+{Math.round((o.fee/b.value-1)*100)}%)</button>)}
          {b.counter===undefined&&<button className="underline p-1" onClick={()=>respond('counter')}>Pedir +{b.interested||b.urgent?10:5}%</button>}
          <button className="text-rose-200 p-1" onClick={()=>respond('refuse')}>Recusar</button>
        </div>
        {choice&&<div className="border-t border-slate-600 pt-2 space-y-2">
          {choice.sellOnPct && choice.sellOnFee && (
            <label className="flex items-center gap-2 rounded bg-slate-900/80 border border-sky-700/60 p-2 cursor-pointer">
              <input type="checkbox" checked={useSellOn} onChange={e=>setUseSellOn(e.target.checked)}/>
              <span><b>Aposta de longo prazo:</b> aceitar <b>{price(choice.sellOnFee)}</b> + <b>{choice.sellOnPct}% do lucro</b> na próxima venda (em vez de {price(choice.fee)} à vista).</span>
            </label>
          )}
          <p>Saída e recebimento de {price(useSellOn && choice.sellOnFee ? choice.sellOnFee : choice.fee)}{useSellOn && choice.sellOnPct ? ` + ${choice.sellOnPct}% mais-valia` : ''} em {formatBrDate(choice.date)}{choice.kind==='mid'?' após a rodada':''}. Até lá, o atleta joga e recebe R$ {player.wageWeekly} mil por semana.</p>
          <div className="bg-slate-950/60 p-2 rounded space-y-1 text-slate-200">
            <b className="text-emerald-200">Impacto da decisão</b>
            <p>Caixa livre hoje · {price(availableCash(save,club))} · Salário estimado até a saída · {price(salary)}</p>
            <p>{games.length} jogos já marcados antes da saída · {games.filter(f=>f.competition!=='league').length} de copa ou continental.</p>
            {useSellOn&&choice.sellOnPct&&choice.sellOnFee&&<p>Para igualar a proposta integral, o comprador precisaria revender por {price(choice.sellOnFee+(choice.fee-choice.sellOnFee)*100/choice.sellOnPct)}. Sem revenda com lucro, não entra parcela extra.</p>}
          </div>
          <p>Opções no setor · {replacements.map(p=>p.name+' ('+p.overall+')').join(', ')||'Sem reposição disponível'}</p>
          <button className="rounded bg-emerald-400 text-slate-950 font-bold p-2" onClick={()=>respond((useSellOn && choice.sellOnPct ? `${choice.kind}_sellon` : choice.kind) as BidAction)}>Confirmar venda</button>
          <button className="ml-3" onClick={()=>{setReview('');setUseSellOn(false);}}>Cancelar</button>
        </div>}
      </section>;
    })}
  </>;
}
