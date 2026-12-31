import { possessionSummary, type PossessionCounts } from '../engine/possessionMetrics';

type Props={counts?:PossessionCounts;home:string;away:string;live?:boolean};
const number=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});
const rates=[
    ['Passes tentados','attemptsPerPossession',''],
    ['Passes certos','completedPerPossession',''],
    ['Tempo de posse','secondsPerPossession',' s'],
    ['Avanço líquido','progressPerPossession',' m'],
    ['Conduções','carriesPerPossession',''],
    ['Bola conduzida','metresPerPossession',' m'],
    ['Passes sob pressão','pressuredPerPossession','']
] as const;
const shares=[
    ['Acerto sob pressão','accuracyUnderPressure','%'],
    ['Posses sem passe','withoutPassShare','%'],
    ['Posses com chute','shotShare','%']
] as const;
const details=[
    ['Início em cobrança','restarts',''],['Bolas disputadas','disputes',''],
    ['Tempo em disputa','disputedSeconds',' s'],['Rebotes de chute','rebounds',''],
    ['Rebotes recuperados','recoveredRebounds',''],['Chutes','shots','']
] as const;

export function PossessionPanel({counts,home,away,live=false}:Props){
    const teams=counts?[possessionSummary(counts.home),possessionSummary(counts.away)]:[];
    const header=(label:string)=><tr>
        <th scope="col" className="w-[44%] text-slate-400 font-medium py-1">{label}</th>
        <th scope="col" className="text-center text-emerald-300 break-words">{home}</th>
        <th scope="col" className="text-center text-sky-300 break-words">{away}</th>
    </tr>;
    return <details className="phase3-post-card shrink-0 text-xs tabular-nums" open={!live}>
        <summary className="cursor-pointer font-bold text-slate-100 py-1">Passes por posse</summary>
        {!counts?<p className="text-slate-400">Sem medição nesta partida.</p>:<>
            {counts.partial&&<p className="text-amber-300 py-1">Medição parcial desde a retomada.</p>}
            <table aria-label="Sequências de posse" className="table-fixed w-full text-left leading-snug mt-1">
                <thead>{header('Indicador')}</thead>
                <tbody>
                    <tr><th scope="row" className="font-medium py-1">Posses encerradas</th>
                        {teams.map((t,i)=><td key={i} className="text-center font-bold">{t.possessions}</td>)}
                    </tr>
                </tbody>
                {[rates,shares].map((rows,index)=><tbody key={index}>
                    <tr><th scope="rowgroup" colSpan={3} className="p-1 bg-slate-800 text-slate-300 text-[11px]">
                        {index?'Percentuais':'Médias por posse'}
                    </th></tr>
                    {rows.map(([title,key,unit])=><tr key={key} className="border-t border-slate-800">
                        <th scope="row" className="font-medium py-1 text-slate-200">{title}</th>
                        {teams.map((t,i)=>{
                            const r=t[key];
                            return <td key={i} className={'py-1 text-center '+(i?'text-sky-300':'text-emerald-300')}>
                                {r.value===null?<span className="text-slate-400 text-[10px]">Sem amostra</span>:<>
                                    <strong className="block text-sm">{number.format(r.value)}{unit}</strong>
                                    <span className="block text-[10px] text-slate-300">{number.format(r.numerator)} / {r.denominator}</span>
                                </>}
                            </td>;
                        })}
                    </tr>)}
                </tbody>)}
            </table>
            <details className="mt-1 rounded-md bg-slate-950/60 p-2">
                <summary className="cursor-pointer font-semibold text-slate-200">Reinícios, disputas e critérios</summary>
                <table aria-label="Detalhes das posses" className="table-fixed w-full text-left mt-2 text-[11px]">
                    <thead>{header('Totais')}</thead>
                    <tbody>{details.map(([title,key,unit])=><tr key={key} className="border-t border-slate-800">
                        <th scope="row" className="font-normal py-1">{title}</th>
                        {teams.map((t,i)=><td key={i} className="text-center">{number.format(t[key])}{unit}</td>)}
                    </tr>)}</tbody>
                </table>
                <div className="mt-2 space-y-1 text-[11px] text-slate-300">
                    <p>Cada posse vai do domínio à interrupção, ao fim do tempo ou ao domínio rival. Entram também as posses sem passe. Laterais ficam fora dos passes.</p>
                    <p>O relógio físico inclui o voo da bola e desconta esperas e disputas. O avanço mede a diferença entre o primeiro e o último domínio na direção do gol. A condução conta a partir de 2 m.</p>
                    <p>Há pressão quando um rival em condições de disputar está a menos de 4 m da bola no passe. O acerto usa apenas esses passes.</p>
                    <p>Rebotes são disputas após chutes. Se o ataque recupera a bola, a posse continua.</p>
                </div>
            </details>
        </>}
    </details>;
}
