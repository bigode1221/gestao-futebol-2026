import {marketClub,divisionOf} from '../engine/marketClubs';
import {useState} from 'react';
import {ambitious, releaseOptions, respondBid} from '../engine/transferMarket';
import {formatBrDate} from '../engine/seasonEngine';
import type {Club, GameSave} from '../engine/types';

const labels={now:'Imediata',mid:'Meio do ano',next:'Próxima temporada'};
const price=(value:number)=>'R$ '+value.toLocaleString('pt-BR',{minimumFractionDigits:2})+' mi';

export function IncomingOffers({save,club,update}:{save:GameSave;club:Club;update:(s:GameSave)=>void}) {
  const [review,setReview]=useState('');
  const [notice,setNotice]=useState('');
  const name=(id:string)=>marketClub(save,id)?.name;
  return <>
    {notice&&<p role="status" className="text-xs text-emerald-300 p-2">{notice}</p>}
    {save.signedSales?.filter(a=>a.sellerId===club.id||a.buyerId===club.id).map(a=>
      <p key={a.id} className="bg-slate-800 rounded p-2 text-xs mb-2">Acordo assinado · {save.clubs.find(c=>c.id===a.sellerId)?.players.find(p=>p.id===a.playerId)?.name} para {name(a.buyerId)} · {price(a.fee)} em {formatBrDate(a.date)}</p>)}
    {save.incomingBids?.map(b=>{
      const target=marketClub(save,b.buyerId);
      const player=club.players.find(p=>p.id===b.playerId);
      if(!player)return null;
      const options=releaseOptions(save,b);
      const choice=options.find(o=>b.id+o.kind===review);
      const replacements=club.players.filter(p=>p.id!==player.id&&p.macroPosition===player.macroPosition&&!p.injuryDays&&!save.signedSales?.some(a=>a.playerId===p.id))
        .sort((a,b)=>b.overall-a.overall).slice(0,3);
      const respond=(action:Parameters<typeof respondBid>[2])=>{
        const next=respondBid(save,b.id,action);
        setNotice(next===save?'Condições indisponíveis.':action==='counter'?'':action==='refuse'?'Proposta recusada.':action==='now'?'Venda concluída.':'Saída agendada.');
        setReview('');
        update(next);
      };
      return <section className="mb-2 rounded-lg border border-emerald-700 bg-[#10242c] text-xs p-3 space-y-2" key={b.id}>
        <div className="flex justify-between gap-2"><b className="text-emerald-300">Proposta de {name(b.buyerId)} por {player.name}</b>
          <strong className="text-amber-300">Até {formatBrDate(b.expires)}</strong></div>
        {target&&<p>{target.country} · Série {divisionOf(save,target)} · {b.role??'Elenco'}</p>}
        <p>{player.macroPosition} · Mercado {price(b.value)} · {ambitious(player)?'Super Ambicioso':player.personality} · {b.urgent?'Carência no setor':'Reforço para o elenco'}</p>
        <p>{b.interested?'Quer negociar.':'Aceita permanecer.'} {b.reason} Recusar não reduz a moral.</p>
        {b.counter!==undefined&&<p>{b.counter?'Contraproposta aceita. Valores atualizados.':'O comprador manteve a oferta original.'}</p>}
        <div className="flex flex-wrap gap-2">
          {options.map(o=><button key={o.kind} onClick={()=>setReview(b.id+o.kind)} className="bg-slate-800 border border-slate-500 rounded px-3 py-2 text-left">
            {labels[o.kind]} · <b>{price(o.fee)}</b> (+{Math.round((o.fee/b.value-1)*100)}%)</button>)}
          {b.counter===undefined&&<button className="underline p-1" onClick={()=>respond('counter')}>Pedir +{b.interested||b.urgent?10:5}%</button>}
          <button className="text-rose-200 p-1" onClick={()=>respond('refuse')}>Recusar</button>
        </div>
        {choice&&<div className="border-t border-slate-600 pt-2 space-y-2">
          <p>Saída e recebimento de {price(choice.fee)} em {formatBrDate(choice.date)}{choice.kind==='mid'?' após a rodada':''}. Até lá, o atleta joga e recebe R$ {player.wageWeekly} mil por semana.</p>
          <p>Opções no setor · {replacements.map(p=>p.name+' ('+p.overall+')').join(', ')||'Sem reposição disponível'}</p>
          <button className="rounded bg-emerald-400 text-slate-950 font-bold p-2" onClick={()=>respond(choice.kind)}>Confirmar venda</button>
          <button className="ml-3" onClick={()=>setReview('')}>Cancelar</button>
        </div>}
      </section>;
    })}
  </>;
}
