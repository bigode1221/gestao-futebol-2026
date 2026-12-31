import type {carriesByPosition} from '../engine/carryMetrics';

const names={DEF:'Defesa',MEI:'Meio-campo',ATA:'Ataque'};
const rates=[['Conduções','carries',''],['Distância','metres',' m'],['Avanço','progress',' m'],['Perdas','losses','']] as const;
const number=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});

export function CarryBreakdown({rows,home,away}:{rows:ReturnType<typeof carriesByPosition>;home:string;away:string}){
    return <details className="phase3-post-card shrink-0 text-xs tabular-nums">
        <summary className="cursor-pointer font-bold text-slate-100 py-1">Conduções por setor</summary>
        <p className="text-[11px] text-slate-300 mt-1">As médias usam todas as posses do time. O avanço mede o deslocamento em direção ao gol durante a condução. Os dribles aparecem como duelos vencidos sobre tentados.</p>
        <table aria-label="Conduções por setor" className="table-fixed w-full text-left leading-snug mt-2">
            <thead><tr>
                <th scope="col" className="w-[42%] font-medium text-slate-300">Por posse</th>
                <th scope="col" className="text-center text-emerald-300 break-words">{home}</th>
                <th scope="col" className="text-center text-sky-300 break-words">{away}</th>
            </tr></thead>
            {rows.map(row=><tbody key={row.position}>
                <tr><th colSpan={3} scope="rowgroup" className="bg-slate-800 p-1">{names[row.position]}</th></tr>
                {rates.map(([label,key,unit])=><tr key={key} className="border-t border-slate-800">
                    <th scope="row" className="py-1 font-normal">{label}</th>
                    {[row.home,row.away].map((t,i)=><td key={i} className="py-1 text-center">
                        {t.perPossession ? <>
                            <b>{number.format(t.perPossession[key])}{unit}</b>
                            <span className="block text-[10px] text-slate-400">{number.format(t[key])} / {t.possessions}</span>
                        </> : 'Sem amostra'}
                    </td>)}
                </tr>)}
                <tr className="border-t border-slate-800">
                    <th scope="row" className="py-1 font-normal">Dribles no jogo</th>
                    {[row.home,row.away].map((t,i)=><td key={i} className="text-center">{t.takeOns?t.beaten+' / '+t.takeOns:'Sem amostra'}</td>)}
                </tr>
            </tbody>)}
        </table>
    </details>;
}
