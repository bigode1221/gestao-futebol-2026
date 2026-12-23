import {useMemo} from 'react';
import {budgetForecast,headings,variable,type ProjectPreview} from '../engine/budget';
import type {GameSave} from '../engine/types';
import {executeDeal,type Deal} from '../engine/transferMarket';
import {formatBrDate} from '../engine/seasonEngine';

const money=(n:number)=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
function Warning({date}:{date?:string}){
  return date?<div role="alert" className="rounded-lg bg-rose-950 p-2 text-xs text-rose-200">Atenção · Caixa negativo previsto em {formatBrDate(date)}.</div>:null;
}
export function SpendingPreview({save,deal,project}:{save:GameSave;deal?:Deal;project?:ProjectPreview}){
  const plan=useMemo(()=>{
    const result=deal?executeDeal(save,deal):null;
    if(result&&!result.ok)return;
    return budgetForecast(result?.save??save,project);
  },[save,deal,project]);
  if(!plan)return null;
  return <div className="text-xs text-sky-200">
    {project?'Caixa livre':'Caixa livre após confirmar'} · R$ {money(plan.free)} mi
    <Warning date={plan.negative}/>
  </div>;
}

export function BudgetPanel({save}:{save:GameSave}){
  const b=useMemo(()=>budgetForecast(save),[save]);
  const {month,season}=b;
  type Period=typeof month;
  const row=(name:string,get:(p:Period)=>number,bold=false)=><tr key={name} className={bold?'bg-slate-800 font-bold':''}>
    <th scope="row">{name}</th>
    {[month,season].map((p,i)=>{
      const value=get(p);
      return <td key={i} className={value<0?'text-rose-300':value>0?'text-emerald-300':'text-slate-500'}>{money(value)}</td>;
    })}
  </tr>;
  return <section className="gf-budget">
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      <b className="text-sky-300">Caixa livre R$ {money(b.free)} mi</b>
      <span>Reservado R$ {money(b.reserved)} mi</span>
      <span className="text-slate-400">Valores em R$ milhões</span>
    </div>
    <Warning date={b.negative}/>
    <table>
      <thead><tr><th>Fluxo de caixa</th><th>Próximo mês<small>{formatBrDate(month.from)} a {formatBrDate(month.to)}</small></th>
        <th>Até o fim da temporada<small>{formatBrDate(season.from)} a {formatBrDate(season.to)}</small></th></tr></thead>
      <tbody>
        {row('Saldo inicial',p=>p.initial)}
        {row('Entradas',p=>p.income)}
        {row('Saídas',p=>p.expenses)}
        {row('Lucro ou prejuízo',p=>p.profit,true)}
        {row('Saldo final previsto',p=>p.closing,true)}
        {[false,true].map(estimated=>{
          const label=estimated?'Estimativas':'Compromissos e receitas contratadas';
          return [row(label,p=>estimated?p.estimated:p.fixed,true),...(Object.keys(headings) as (keyof typeof headings)[]).filter(k=>variable.includes(k)===estimated)
            .map(k=>row(headings[k],p=>p.totals[k]))];
        })}
      </tbody>
    </table>
    <p>O saldo parte do caixa total. As parcelas entram no vencimento. A previsão considera os jogos agendados, os hotéis previstos nas viagens e os bônus se o time vencer. O jogo não cobra transporte separado.</p>
    <p>As estimativas usam os preços e a confiança atuais. Novos jogos de copa e negociações futuras podem alterar os valores.</p>
  </section>;
}
