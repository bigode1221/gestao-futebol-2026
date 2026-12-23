import { useState } from 'react';
import { addDays, plannedIntensity, type WeekIntensity } from '../engine/clubWeek';
import { formatBrDate } from '../engine/seasonEngine';
import type { Club, Fixture, GameSave } from '../engine/types';

export function CareerWeek({save, club, fixture, advance, update}: {
  save: GameSave; club: Club; fixture: Fixture;
  advance: (date:string)=>void; update:(save:GameSave)=>void;
}) {
  const [selected, select] = useState('');
  const today = save.currentDateIso;
  const fixtures = [...save.fixtures,...save.cupFixtures,...(save.continentalFixtures??[])].filter(f=>!f.played && [f.homeClubId,f.awayClubId].includes(club.id));
  const clubMeta = (id: string) =>
    save.clubs.find(c=>c.id===id)
    ?? save.world?.foreignClubs.find(c=>c.id===id)
    ?? save.continentalState?.libertadores.participants.find(p=>p.clubId===id)
    ?? save.continentalState?.sulAmericana.participants.find(p=>p.clubId===id);
  const days = Array.from({length:7},(_,i)=>{
    const date = addDays(today,i);
    const game = fixtures.find(f=>f.dateIso===date);
    const rivalId = game && (game.homeClubId===club.id?game.awayClubId:game.homeClubId);
    const rival = rivalId ? clubMeta(rivalId) : undefined;
    const events:string[]=[];
    if(club.restAfterPromotion===date)events.push('Reapresentação adiada · treino curto');
    for(const visit of club.trainingGuests??[])if(visit.date===date)events.push('CT com '+visit.guest+' · treino leve, metade do ganho tático');
    if(game){
      const compLabel = game.competition==='cup'?'Copa':game.competition==='continental'?(game.continentalTier==='sul_americana'?'Sul-Cont.':'Libertadores'):'Liga';
      events.push(compLabel+' · '+(rival?.shortName??'Rival')+(game.homeClubId===club.id?' em casa':' fora'));
    }
    else if(date===club.lastMatchIso) events.push('Pós-jogo');
    else events.push('Treino · carga '+plannedIntensity(club,date));
    const trip = fixtures.find(f=>f.awayClubId===club.id && f.dateIso===addDays(date,1));
    const host = trip && (save.clubs.find(c=>c.id===trip.homeClubId) ?? save.world?.foreignClubs.find(c=>c.id===trip.homeClubId));
    if(host && host.city!==club.city) events.unshift('Viagem · '+host.city+(host.country!==club.country?` (${host.country})`:''));
    for(const offer of save.incomingBids??[])if(offer.expires===date)events.unshift('Prazo · '+(club.players.find(p=>p.id===offer.playerId)?.name??'proposta'));
    for(const sale of save.signedSales??[])if(sale.date===date&&sale.buyerId===club.id)events.unshift('Chegada · '+(save.clubs.find(x=>x.id===sale.sellerId)?.players.find(p=>p.id===sale.playerId)?.name??'reforço'));
    for(const sale of save.signedSales??[])if(sale.date===date&&sale.sellerId===club.id)events.unshift('Saída · '+(club.players.find(p=>p.id===sale.playerId)?.name??'transferência'));
    if(date.endsWith('-01')) events.push('Fechamento da folha');
    if(save.scoutAssignments?.some(j=>j.due===date)) events.push('Relatório de olheiro');
    for(const p of club.players) if(p.medical?.expected===date) events.push('Retorno previsto de '+p.name);
    for(const p of club.players) if(p.contract?.untilIso===date) events.push('Fim do contrato de '+p.name);
    return {date,events,game};
  });
  const day=days.find(d=>d.date===selected);
  const edit=(patch:Partial<Club>)=>update({...save,clubs:save.clubs.map(c=>c.id===club.id?{...c,...patch}:c)});
  return <section aria-label="Semana do clube" className="shrink-0 text-xs bg-[#111929] rounded-lg border border-slate-700 p-1.5 mb-2">
    <div className="flex gap-1 items-stretch">
      {days.map(({date,game,events})=><button key={date} title={events.join(' · ')} aria-pressed={date===selected}
        onClick={()=>select(date===selected?'':date)}
        className={'flex-1 min-w-0 rounded py-1 px-1 text-[10px] truncate cursor-pointer '+(selected===date?'bg-emerald-700':game?'bg-emerald-950 text-emerald-300':'bg-slate-800')}>
        <b className="block">{date===today?'Hoje':['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][new Date(date).getUTCDay()]} {date.slice(-2)}</b>
        <span className="block truncate">{events.length>1?'• ':''}{events[0].split(' · ')[0]}</span>
      </button>)}
      <button className="rounded px-2 font-bold bg-slate-700 disabled:opacity-40" disabled={today>=fixture.dateIso} onClick={()=>advance(addDays(today,1))}>+1 dia</button>
    </div>
    {day && <div className="flex flex-wrap items-center gap-3 p-2">
      <b className="text-emerald-300">{formatBrDate(day.date)}</b>{day.events.join(' · ')}
      {day.date>today && <button className="bg-emerald-400 text-slate-950 rounded px-2 py-1 font-bold" onClick={()=>advance(day.date)}>{day.date>=fixture.dateIso?'Ir até o jogo':'Avançar até aqui'}</button>}
      <label>Viagem decisiva <select className="bg-slate-800 p-1" value={save.hotelPreference??''} onChange={e=>update({...save,hotelPreference:(e.target.value||undefined) as GameSave['hotelPreference']})}>
        <option value="">Perguntar</option><option value="central">Centro · R$ 30 mil</option><option value="reserved">Reservado · R$ 80 mil</option><option value="partner">CT parceiro · treino curto em 7 dias</option></select></label>
      <label>Teto único · voo e hotel <select className="bg-slate-800 p-1" value={save.hotelLimit??club.delegation?.cap??80} onChange={e=>update({...save,hotelLimit:+e.target.value})}>
        {[0,30,40,60,70,80,90,120,170].map(v=><option key={v} value={v}>R$ {v} mil</option>)}</select></label>
      {day.date>today&&!day.game&&<label>Treino neste dia <select className="rounded bg-slate-800 p-1" value={club.delegation?.daily?.[day.date]??''} onChange={e=>{
        const daily=Object.fromEntries(Object.entries(club.delegation?.daily??{}).filter(([date])=>date>today));
        if(e.target.value)daily[day.date]=e.target.value as WeekIntensity;else delete daily[day.date];
        edit({delegation:{...club.delegation,daily}});
      }}><option value="">Padrão</option><option value="leve">Leve</option><option value="equilibrada">Equilibrada</option><option value="intensa">Intensa</option></select> · carga efetiva {plannedIntensity(club,day.date)}</label>}
      <label><input type="checkbox" checked={!!club.delegation?.quietOffers} onChange={e=>edit({delegation:{...club.delegation,quietOffers:e.target.checked}})}/> Ocultar avisos de ofertas comuns até o prazo</label>
      <label>Poupar titulares após <select className="bg-slate-800 p-1" value={club.delegation?.rest??0} onChange={e=>edit({delegation:{...club.delegation,rest:+e.target.value}})}>
        <option value={0}>Escalação manual</option>{[60,75,90].map(n=><option key={n} value={n}>{n} min ou mais</option>)}</select></label>
      <label><input type="checkbox" checked={!!club.delegation?.flight} onChange={e=>edit({delegation:{...club.delegation,flight:e.target.checked}})}/> Preferir voo · nacional R$ 40 mil, internacional R$ 90 mil · desgaste 1</label>
      <p>O hotel tem prioridade. Se o total ultrapassar o teto, o auxiliar mantém a diária e troca o voo pelo ônibus.</p>
      <p>Sem voo, a delegação usa o ônibus do clube sem gasto extra. A rotação respeita promessas. Revise as trocas antes da partida.</p>
      <label>Carga padrão <select className="bg-slate-800 p-1" value={club.weekIntensity??'equilibrada'} onChange={e=>edit({weekIntensity:e.target.value as WeekIntensity})}>
        {['leve','equilibrada','intensa'].map(v=><option key={v}>{v}</option>)}</select></label>
      <label><input type="checkbox" checked={!!club.easeShortWeeks} onChange={e=>edit({easeShortWeeks:e.target.checked})}/> Carga leve entre jogos com até 4 dias de intervalo</label>
      <label><input type="checkbox" checked={save.pauseForRequests!==false} onChange={e=>update({...save,pauseForRequests:e.target.checked})}/> Pausar ao receber pedidos</label>
    </div>}
  </section>;
}
