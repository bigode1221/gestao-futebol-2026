import { Fragment } from 'react';
import { opportunitySummary, type FinishingCounts } from '../engine/opportunityMetrics';

type Props={counts?:FinishingCounts;home:string;away:string;live?:boolean};
type Summary=ReturnType<typeof opportunitySummary>;
const format=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
const rates=[
    ['Último terço', 'thirdPer100',false],
    ['Grande área','boxPer100',false],
    ['Oportunidades com chute','withShot',true],
    ['Claras com chute','clearWithShot',true],
    ['Claras abandonadas','abandoned',true]
] as const;
const reasons=[
    ['Caminho fechado','closed'],['Passe vantajoso','betterPass'],['Perda de bola','lost'],
    ['Optou por não chutar','declined'],['Interrupção','interrupted']
] as const;

function Rate({rate,percent}:{rate:Summary['withShot'];percent:boolean}){
    if(rate.value===null)return <span className="text-slate-400 text-[10px]">Sem amostra</span>;
    return <>
        <strong className="block text-sm">{format.format(rate.value)}{percent?'%':''}</strong>
        <span className="block text-[10px] text-slate-300">{rate.numerator} / {rate.denominator}</span>
    </>;
}

export function OpportunityPanel({counts,home,away,live=false}:Props){
    const teams=counts?[opportunitySummary(counts.home),opportunitySummary(counts.away)]:[];
    return <details className="phase3-post-card shrink-0 text-xs tabular-nums" open={!live}>
        <summary className="cursor-pointer font-bold text-slate-100 py-1">Finalizações por oportunidade</summary>
        {!counts?<p className="text-slate-400">Sem medição nesta partida.</p>:<>
            {counts.partial&&<p className="text-amber-300 py-1">Medição parcial desde a retomada.</p>}
            <table aria-label="Aproveitamento das oportunidades" className="table-fixed w-full text-left leading-snug mt-1">
                <thead><tr>
                    <th scope="col" className="w-[44%] text-slate-400 font-medium py-1">Indicador</th>
                    <th scope="col" className="text-center text-emerald-300 break-words">{home}</th>
                    <th scope="col" className="text-center text-sky-300 break-words">{away}</th>
                </tr></thead>
                <tbody>
                    {rates.map(([title,key,percent])=><Fragment key={key}>
                        {(key==='thirdPer100'||key==='withShot')&&<tr><th colSpan={3} className="py-1 px-1 bg-slate-800 text-slate-300 text-[11px]">
                            {percent?'Aproveitamento das chances':'Chutes por 100 entradas'}
                        </th></tr>}
                        <tr className="border-t border-slate-800">
                        <th scope="row" className="font-medium py-1 text-slate-200">{title}</th>
                        {teams.map((t,i)=><td key={i} className={'py-1 text-center '+(i?'text-sky-300':'text-emerald-300')}>
                            <Rate rate={t[key]} percent={percent}/>
                        </td>)}
                        </tr>
                    </Fragment>)}
                </tbody>
            </table>
            <details className="mt-1 rounded-md bg-slate-950/60 p-2">
                <summary className="cursor-pointer font-semibold text-slate-200">Desfechos e critérios</summary>
                <table aria-label="Oportunidades sem chute" className="table-fixed w-full text-left mt-2 text-[11px]">
                    <thead><tr>
                        <th scope="col" className="w-[48%]">Sem chute</th>
                        <th scope="col" className="text-center text-emerald-300 break-words">{home}</th>
                        <th scope="col" className="text-center text-sky-300 break-words">{away}</th>
                    </tr></thead>
                    <tbody>
                        {reasons.map(([title,key])=><tr key={key} className="border-t border-slate-800">
                            <th scope="row" className="font-normal py-1">{title}</th>
                            {teams.map((t,i)=><td key={i} className="text-center">{t.windows[key]} <span className="text-slate-400">({t.clear[key]})</span></td>)}
                        </tr>)}
                    </tbody>
                </table>
                <p className="text-[10px] text-slate-400">Os parênteses mostram quantas eram claras.</p>
                <div className="mt-2 space-y-1 text-[11px] text-slate-300">
                    {teams.map((t,i)=><p key={i}><strong className={i?'text-sky-300':'text-emerald-300'}>{i?away:home}</strong>
                        {' · '}Chances no rebote {t.rebounds} · Chutes bloqueados {t.blockedShots} · Cobranças diretas {t.directShots} · Chutes sem janela {t.outsideWindow}</p>)}
                    <p>Uma entrada exige domínio na zona. Cada rebote pode gerar outro chute na mesma entrada. As taxas por 100 podem passar de 100.</p>
                    <p>A oportunidade exige domínio, ângulo e espaço para chutar a até 25 m do gol. Uma chance contínua só entra na conta quando termina. Pênaltis e cobranças diretas ficam à parte.</p>
                    <p>Um chute bloqueado conta como chute. A chance clara conta como abandonada se o jogador preferiu carregar ou passar sem criar uma chance melhor. Perdas e interrupções ficam separadas.</p>
                </div>
            </details>
        </>}
    </details>;
}
