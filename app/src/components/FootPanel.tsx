import {useState} from 'react';
import type {LiveMatchState} from '../engine/matchEngine';
import {routeTip,footScout,type FootRow} from '../engine/footwork';

const pair=([l,r]:number[])=>l+' / '+r;
const shot=([l,r]:number[])=>l.toFixed(2)+' / '+r.toFixed(2);
const count=(a:number[])=>a[0]+a[1];
function breakdown(row:FootRow){
  const u=row.uses;
  return [
    ['Passes certos',pair(row.accurate)],['Tentados com o pé',pair(row.passes)],
    ['Cruzamentos',pair(u.cruzamento)],['Domínios',pair(u.domínio)],['Dribles',pair(u.drible)],
    ['Chutes',pair(u.chute)],['xG',shot(row.shotsXg)],['Gols',pair(row.goals)],
    ['Assistências',pair(row.assists)],['Botes',pair(u.bote)],['Cortes e interceptações',pair(u.corte)]
  ];
}
export function FootPanel({match,live=false,userClubId}:{match:LiveMatchState;live?:boolean;userClubId:string}){
  const home=match.homeClubId===userClubId;
  const [side,choose]=useState<'home'|'away'>(home?'home':'away');
  const [id,pick]=useState('');
  const report=match.feet;
  const players=side==='home'?match.homePlayers:match.awayPlayers;
  if(!report)return null;
  const options=players.filter(p=>report[p.id]);
  const athlete=options.find(p=>p.id===id)??options.reduce<typeof options[number]|undefined>((best,p)=>
    !best||count(report[p.id].uses.chute)>count(report[best.id].uses.chute)?p:best,undefined);
  const row=athlete&&report[athlete.id];
  return <details className="my-2 rounded-lg border border-emerald-800/60 bg-[#0a191e] text-xs text-slate-200" data-feet>
    <summary className="cursor-pointer font-bold py-2 px-3 text-emerald-300">Desempenho por pé</summary>
    <div className="px-3 pb-3 space-y-2">
      <div className="flex gap-1 flex-wrap">
        {(['home','away'] as const).map(k=><button key={k} className={'rounded px-2 py-1 '+(side===k?'bg-emerald-400 text-slate-950':'bg-slate-800')} aria-pressed={side===k} onClick={()=>{choose(k);pick('')}}>{k==='home'?match.homeShort:match.awayShort}</button>)}
      </div>
      <p className="text-[11px] text-amber-200">{routeTip(report,players)??'Ainda sem padrão de saída lateral confirmado.'}</p>
      {athlete&&row?<><select aria-label="Desempenho do atleta por pé" value={athlete.id} onChange={e=>pick(e.target.value)} className="w-full text-white bg-slate-800 rounded p-1">
        {options.map(p=><option value={p.id} key={p.id}>{p.name} · {footScout(p,false)}</option>)}
      </select>
      <div className="flex justify-between text-[10px] uppercase tracking-wide font-bold text-slate-400"><span>Ação</span><span>Esquerda / Direita</span></div>
      {breakdown(row).map(([label,v])=><div key={label} className="flex justify-between gap-2 border-b border-white/5 text-[11px]"><span>{label}</span><b className="tabular-nums">{v}</b></div>)}
      {row.zones&&<div className="my-3">
        <p className="text-center text-[10px] uppercase text-emerald-200 mb-1">Contatos por setor · ataque ↑</p>
        <div className="grid grid-cols-3 gap-px border border-emerald-600/50 bg-emerald-800 rounded overflow-hidden">
          {row.zones.map((zone,i)=><div key={i} className="bg-[#0c2723] text-center text-[11px] tabular-nums py-1"
              style={{backgroundColor:'rgba(5,28,26,'+(1-Math.min(.95,count(zone)/Math.max(1,...row.zones!.map(count))))+')'}}>
            {count(zone)?pair(zone):'–'}
          </div>)}
        </div>
        <p className="text-center text-[10px] text-slate-400 mt-1">Pé esquerdo / direito · defesa ↓</p>
      </div>}
      <p>Saídas de drible E / D · {pair(row.routes)}<br/>Botes contra o pé menos hábil · {row.forced}<br/>Desarmes · {row.wins} · Com posse · {row.recovered??0}<br/>Perdas no duelo · {row.lost}<br/>
      Erros de domínio sob pressão · {row.failed} de {row.pressed}<br/>Ajustes de chute · {row.adjustments} ({row.seconds.toFixed(1)} s previstos)</p>
      <p className="text-[10px] text-slate-400">Só contatos com os pés. Cruzamentos entram nos passes. O lado da saída pode ser diferente do pé usado.{live?' Dados até o último minuto concluído.':''}</p></>:<p>Aguardando ações.</p>}
    </div>
  </details>
}
