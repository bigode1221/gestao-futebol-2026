import type {LiveMatchState} from '../engine/matchEngine';
import {cornerTotals} from '../engine/cornerLedger';
import {validGoals} from '../engine/goalReplay';

export function PeriodReview({match:m}:{match:LiveMatchState}) {
  const report=m.spatial?.contactReport;
  const fouls=m.homeStats.fouls+m.awayStats.fouls;
  const complete=report&&report.ordinary+report.body+report.inArea+report.arm===fouls;
  const goals=new Set(validGoals(m.events));
  let home=0,away=0;
  const timeline=m.events.flatMap((e,index)=>{
    const goal=goals.has(e);
    if(!goal&&e.type!=='ai_tactic'&&e.type!=='sub'&&e.type!=='red')return [];
    const local=e.teamId===m.homeClubId;
    if(goal){if(local)home++;else away++;}
    return [{index,e,local,goal,score:home+' × '+away}];
  });
  const scores=[45,75,90].map(minute=>{
    const until=timeline.filter(v=>v.e.minute<=minute);
    return {minute,score:until.at(-1)?.score??'0 × 0',
      changes:until.filter(v=>v.e.type==='sub').length,reds:until.filter(v=>v.e.type==='red').length};
  });
  const sides=['home','away'] as const;
  const breakdown=sides.map(side=>{
    const local=side==='home',club=local?m.homeShort:m.awayShort;
    const scored=timeline.filter(v=>v.goal&&v.local===local);
    const half=scored.filter(v=>v.e.minute<=45).length;
    const corners=cornerTotals(m,side);
    const fromCorner=scored.filter(v=>v.e.origin==='corner').length;
    const pens=scored.filter(v=>v.e.origin==='penalty').length;
    const setPlays=scored.filter(v=>v.e.origin==='free_kick'||v.e.origin==='indirect').length;
    return {club,half,after:scored.length-half,corners,fromCorner,pens,setPlays};
  });
  const firstRed=timeline.find(v=>v.e.type==='red');
  const afterRed=firstRed&&sides.map(side=>timeline.filter(v=>v.goal&&
    v.index>firstRed.index&&v.local===(side==='home')).length);
  const origin={corner:'Escanteio',penalty:'Pênalti',indirect:'Tiro livre indireto',free_kick:'Falta'};
  if(home!==m.homeGoals||away!==m.awayGoals)return null;
  return <section className="phase3-post-card space-y-2" aria-label="Evolução da partida">
    <h3>PLACAR E DECISÕES DOS BANCOS</h3>
    <p>{m.homeShort} × {m.awayShort} · Trocas e expulsões acumuladas das duas equipes</p>
    <div className="grid grid-cols-3 gap-1 text-center">
      {scores.map(x=><div key={x.minute} className="rounded bg-slate-900 px-1 py-2">
        <div className="text-slate-300">{x.minute===45?'Intervalo':x.minute===75?'75′':'Fim do jogo'}</div>
        <b className="block text-base text-emerald-300">{x.score}</b>
        <div>Trocas {x.changes}</div><div>Expulsões {x.reds}</div>
      </div>)}
    </div>
    <details>
      <summary className="cursor-pointer py-2 text-emerald-300">Gols por tempo e aproveitamento dos escanteios</summary>
      <div className="grid grid-cols-2 gap-2">
        {breakdown.map((v,i)=><div key={i} className="min-w-0 rounded bg-slate-900 p-2 leading-relaxed">
          <b className="text-slate-100">{v.club}</b>
          <p>Gols no 1º tempo · {v.half}</p><p>Gols no 2º tempo · {v.after}</p>
          <p>De pênalti · {v.pens}</p><p>De falta ou indireto · {v.setPlays}</p>
          {m.cornerLog&&<><p>Escanteios cobrados · {v.corners.taken}</p>
            <p>1º toque do ataque · {v.corners.first}</p>
            <p>Com finalização · {v.corners.shots}</p></>}
          <p>Gols após escanteio · {v.fromCorner}</p>
        </div>)}
      </div>
      {firstRed&&afterRed&&<p>Gols depois da primeira expulsão ({firstRed.e.minute}{firstRed.e.extra?'+'+firstRed.e.extra:''}′) · {afterRed.join(' × ')}</p>}
    </details>
    {report&&complete&&<details>
      <summary className="cursor-pointer py-2 text-emerald-300">Faltas, vantagens e cortes das duas equipes</summary>
      <div className="rounded bg-slate-900 p-3 space-y-2 leading-relaxed">
        <p><b>{fouls} faltas</b> · {report.body} em botes atravessados ou esticados fora da área, {report.ordinary} nas demais disputas fora da área, {report.inArea} na área e {report.arm} por mão.</p>
        {report.advantage>0&&<p>O árbitro deu vantagem {report.advantage} {report.advantage===1?'vez':'vezes'} e voltou à falta em {report.recalled} {report.recalled===1?'lance':'lances'}. Cada falta conta uma vez.</p>}
        <p>Cruzamentos travados na origem · {report.crossBlocks}</p>
        <p>Cortes de raspão na área em jogo corrido · {report.glances}</p>
      </div>
    </details>}
    {timeline.length>0&&<details>
      <summary className="cursor-pointer py-2 text-emerald-300">Ver a sequência dos lances e ajustes</summary>
      <ol>{timeline.map(({index,e,goal,score,local})=><li key={index} className="py-2 border-t border-slate-700 leading-relaxed">
        <b className={goal?'text-emerald-300':e.type==='red'?'text-rose-300':'text-slate-200'}>
          {e.minute}{e.extra?'+'+e.extra:''}′ · {local?m.homeShort:m.awayShort} · {goal?score:e.type==='sub'?'Troca':e.type==='red'?'Expulsão':'Banco'}
        </b> {goal&&e.origin?origin[e.origin]+' · ':''}{e.text}{e.type==='red'&&e.reason?' · '+e.reason:''}
      </li>)}</ol>
    </details>}
  </section>;
}
