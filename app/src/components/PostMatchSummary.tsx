import {FootPanel} from './FootPanel';
import {PitchSummary} from './MatchWeather';
import {CarryBreakdown} from './CarryBreakdown';
import {PossessionPanel} from './PossessionPanel';
import {OpportunityPanel} from './OpportunityPanel';
import {PeriodReview} from './PeriodReview';
import {DismissalSummary} from './LiveDiscipline';
import {GoalReplayPlayer} from './GoalReplayPlayer';
import {assignScout} from '../engine/phase2Market';
import type {GameSave} from '../engine/types';
import { useState } from 'react';
import type { Club, MatchEvent } from '../engine/types';
import type { LiveMatchState } from '../engine/matchEngine';
import { validGoals, type GoalReplay } from '../engine/goalReplay';
import { stadiumCapacity } from '../engine/clubCampus';
import { BETA_ENGINE_AUDIT_ENABLED } from '../engine/matchAudit';
import { buildPostMatchTacticalReport, MATCH_PREP_DRILLS } from '../engine/tacticalIntel';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';
import { MatchRatingsView } from './MatchRatingsView';
import { MatchAuditView } from './MatchAuditView';
const currency=(value:number)=>value.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const eventIcon=(e:MatchEvent)=>e.type==='yellow'?'🟨':e.type==='red'?'🟥':e.type==='injury'?'🚑':e.varOutcome||/\bVAR\b/i.test(e.text)?'📺':'•';
import {cornerTotals} from '../engine/cornerLedger';

export function PostMatchSummary({clips,save,onScout,match,home,away,userClubId,seasonYear,goals,onReplay,onFinish,onSaveVariation}:{clips?:GoalReplay[];save?:GameSave;onScout?:(s:GameSave)=>void;match:LiveMatchState;home:Club;away:Club;userClubId:string;seasonYear:number;goals:readonly GoalReplay[];onReplay:(index:number)=>void;onFinish:()=>void;onSaveVariation?:(applyNow:boolean)=>void}){
 const [watch,setWatch]=useState(-1),[scout,setScout]=useState('');
 const firstAdded=match.clock?.first??0;
 const at=(c:GoalReplay)=>c.minute+(c.minute>45?firstAdded:0)+(c.extra??0);
 const minute=(n:number)=>n<=45?String(n):n<=45+firstAdded?'45+'+(n-45):n>90+firstAdded?'90+'+(n-90-firstAdded):String(n-firstAdded);
 const sample=[...clips??[],...goals].sort((a,b)=>at(a)-at(b));
 const [tab,setTab]=useState<'summary'|'tactical'|'ratings'|'audit'>('summary');const [varSaved,setVarSaved]=useState(false);const isHome=match.homeClubId===userClubId;
 const scoreDiff=match.penaltyHome!==undefined&&match.penaltyAway!==undefined?match.penaltyHome-match.penaltyAway:match.homeGoals-match.awayGoals;
 const userDiff=scoreDiff*(isHome?1:-1);const status=userDiff>0?'VITÓRIA':userDiff<0?'DERROTA':'EMPATE';
 const goalsList=validGoals(match.events);const players=new Map([...match.homePlayers,...match.awayPlayers].map(p=>[p.id,p]));
 const capacity=match.stadiumCapacity??stadiumCapacity(home);const occupancy=capacity>0?Math.min(100,Math.round(match.attendance/capacity*100)):0;
 const decisive=match.events.filter(e=>['yellow','red','injury'].includes(e.type)||!!e.varOutcome||/\bVAR\b|impedimento|bola tocou no árbitro/i.test(e.text));
 const statRows=[['Posse de bola',match.homeStats.possession,match.awayStats.possession,`${match.homeStats.possession}%`,`${match.awayStats.possession}%`],['Finalizações (no gol)',match.homeStats.shots,match.awayStats.shots,`${match.homeStats.shots} (${match.homeStats.shotsOnTarget})`,`${match.awayStats.shots} (${match.awayStats.shotsOnTarget})`],['Escanteios',match.homeStats.corners,match.awayStats.corners],['Faltas',match.homeStats.fouls,match.awayStats.fouls],['Amarelos',match.homeStats.yellowCards,match.awayStats.yellowCards],['Vermelhos',match.homeStats.redCards,match.awayStats.redCards],['Impedimentos',match.homeStats.offsides??0,match.awayStats.offsides??0]] as const;
 const avatar=(e:MatchEvent)=>{const p=players.get(e.playerId??'');return p?<PlayerAvatar player={{...p,customPhotoUrl:undefined}} jerseyColor={e.teamId===home.id?match.homeColor:match.awayColor} size={28}/>:null;};
 const report = buildPostMatchTacticalReport(match, userClubId);
 const order=report.timedOrderComparison;
 const [start,end]=order?.startElapsed!==undefined&&order?.endElapsed!==undefined?[order.startElapsed,order.endElapsed]:order?.minuteWindow.match(/\d+/g)?.map(Number)??[];
 const compLabel = match.competition==='cup'
   ? `Copa Nacional · ${match.cupStage??'Mata-mata'}${match.cupLeg===1?' · Ida':match.cupLeg===2?' · Volta · Agregado '+(match.homeGoals+(match.priorHome??0))+'–'+(match.awayGoals+(match.priorAway??0)):''}`
   : match.competition==='continental'
     ? `${match.continentalTier==='sul_americana'?'Sul-Continental':'Libertadores Continental'} · ${match.continentalStage??'Grupos'}`
     : `Campeonato · ${match.round}ª rodada`;
 return <section className="phase3-postmatch" aria-label="Resumo pós-jogo"><header className="phase3-post-header"><span className={`phase3-result ${userDiff>0?'won':userDiff<0?'lost':'draw'}`}>{status}</span><span>{compLabel} · {seasonYear}</span><span className="ml-auto text-slate-400">Apito final</span></header>
 <nav className="phase3-post-tabs" aria-label="Abas do pós-jogo">{([['summary','Resumo'],['tactical','Relatório Tático & Setores'],['ratings','Notas & MVP'],['audit','Análise / Log (%)']] as const).map(([id,name])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{name}</button>)}</nav>
 <div className="phase3-post-body">{tab==='summary'?<div className="phase3-post-scroll"><section className="phase3-score-card"><div className="phase3-score-line"><div><ClubBadge club={home} size={36}/><b>{home.name}</b></div><strong>{match.homeGoals} <span>–</span> {match.awayGoals}{match.penaltyHome!==undefined&&<small>({match.penaltyHome} – {match.penaltyAway} pên.)</small>}</strong><div><ClubBadge club={away} size={36}/><b>{away.name}</b></div></div><p className="phase3-attendance">🏟 {home.stadium} · Público {match.attendance.toLocaleString('pt-BR')} ({occupancy}%) · Renda {currency(match.ticketRevenueM*1e6)}{match.sectorReport?.awayCaravan?` · Visitantes: ${match.sectorReport.awayCaravan.toLocaleString('pt-BR')}`:''}</p><button className="phase3-watch-goals" disabled={!goals.length} onClick={()=>onReplay(0)}>{goals.length?`▶ REVER OS GOLS (${goals.length})`:goalsList.length?'Replays não registrados':'Sem gols na partida'}</button></section>
 <div className="phase3-post-columns"><div className="phase3-post-card"><h3>GOLS</h3><div className="phase3-goals-columns">{[home,away].map(club=><section key={club.id}><h4><ClubBadge club={club} size={18}/>{club.shortName}</h4>{goalsList.filter(e=>e.teamId===club.id).map((e,i)=>{const p=players.get(e.playerId??''),assist=players.get(e.assistPlayerId??'');const index=goals.findIndex(g=>g.eventIndex===match.events.indexOf(e));return <div key={i} className="phase3-event-row">{avatar(e)}<div><b>{e.minute}{e.extra?'+'+e.extra:''}′ · {p ? `#${p.shirtNumber ?? '—'} ${p.name}` : e.text}</b><small>{e.finishType??'Tipo não registrado'}{e.reason==='block'&&(e.ownGoalBy?' · desvio de chute que ia para fora':' · chute já ia ao gol antes do desvio')}{assist?` · 👟 ${assist.name}`:''}</small></div>{index>=0&&<button aria-label={`Rever gol de ${p ? `#${p.shirtNumber ?? '—'} ${p.name}` : e.text}`} onClick={()=>onReplay(index)}>▶</button>}</div>})}{!goalsList.some(e=>e.teamId===club.id)&&<small className="text-slate-500">Sem gols</small>}</section>)}</div></div>
 <div className="phase3-post-card"><h3>ESTATÍSTICAS</h3>{statRows.map(([label,h,a,hs,as])=>{const total=h+a;const width=total?h/total*100:50;return <div className="phase3-stat" key={label}><div><b>{hs??h}</b><span>{label}</span><b>{as??a}</b></div><div className="phase3-stat-bar"><i style={{width:`${width}%`,background:match.homeColor}}/><i style={{width:`${100-width}%`,background:match.awayColor}}/></div></div>})}</div></div>
 <PitchSummary weather={match.weather} home={isHome}/>
 <DismissalSummary match={match}/>
 <section className="phase3-post-card"><h3>CARTÕES E LANCES</h3>{decisive.length?decisive.map((e,i)=>{const p=players.get(e.playerId??'');const club=e.teamId===home.id?home:e.teamId===away.id?away:undefined;return <div key={i} className="phase3-event-row"><b>{e.minute}{e.extra?'+'+e.extra:''}′</b>{club&&<ClubBadge club={club} size={20}/>}<span>{eventIcon(e)}</span>{avatar(e)}<div><b>{p?.name??club?.shortName??'Arbitragem'}</b><small>{e.text}{e.reason?` · ${e.reason}`:''}</small></div></div>}):<p className="text-xs text-slate-400">Nenhum lance disciplinar registrado.</p>}</section></div>
 :tab==='tactical'?<div className="phase3-post-scroll space-y-2.5 text-xs">
  <PeriodReview match={match}/>
  <FootPanel match={match} userClubId={userClubId}/>
  <OpportunityPanel counts={report.finishing} home={match.homeShort} away={match.awayShort}/>
  <PossessionPanel counts={report.possessions} home={match.homeShort} away={match.awayShort}/>
  {report.carriesByPosition && <CarryBreakdown rows={report.carriesByPosition} home={match.homeShort} away={match.awayShort}/>}
  <section className="phase3-post-card space-y-1.5">
   {match.cornerLog?.length ? <>
    <h3>ESCANTEIOS</h3>
    {(['home','away'] as const).map(side=>{
      const c=cornerTotals(match,side);
      return <div key={side} className="rounded bg-slate-900 p-2 leading-relaxed">
        <b>{side==='home'?home.name:away.name} · {c.taken} cobrados</b>
        <p>Defesas do goleiro {c.save} · Bloqueios {c.block} · Cruzamentos cortados {c.cross} · Outros cortes {c.clearance+c.tackle+c.other}</p>
        {!match.cornerLog?.some(k=>k.estimated)&&<p>Primeira bola ganha {c.first} · Segunda bola ganha {c.second} · Com finalização {c.shots} · Com gol {c.goals} · Contra-ataques com chute {c.counters}</p>}
      </div>;
    })}
    <p className="text-slate-400">Acompanhamento até a próxima parada ou por dez segundos de jogo após a cobrança.</p>
   </> : null}
   <h3>IMPACTO DA PREPARAÇÃO & ANÁLISE RIVAL</h3>
   <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
    <div className="rounded bg-slate-900 p-2"><span className="text-slate-400 block text-[10px]">Ensaio semanal</span><b className="text-emerald-300">{MATCH_PREP_DRILLS[report.drillUsed].shortLabel}</b></div>
    <div className="rounded bg-slate-900 p-2"><span className="text-slate-400 block text-[10px]">Leitura rival</span><b className={report.rivalReadPct>=45?'text-amber-300':'text-sky-300'}>{report.rivalReadPct}%{report.neutralizedTrap?' · houve escape':''}</b></div>
    <div className="rounded bg-slate-900 p-2"><span className="text-slate-400 block text-[10px]">Passe médio / Linha</span><b>{report.avgPassMetres==null?'—':report.avgPassMetres+' m'} · {report.defensiveLinePct==null?'—':report.defensiveLinePct+'%'}</b></div>
    <div className="rounded bg-slate-900 p-2"><span className="text-slate-400 block text-[10px]">Corredores (E/C/D)</span><b>{report.flankShare?[report.flankShare.left,report.flankShare.centre,report.flankShare.right].map(n=>n+'%').join(' / '):'Sem medição'}</b></div>
   </div>
   <ul className="space-y-1 text-slate-200 list-disc pl-4">{report.insights.map((ins,i)=><li key={i}>{ins}</li>)}</ul>
   {report.timedOrderComparison&&(()=>{
    const t=report.timedOrderComparison,a=start,b=end,prior=b>a&&t.baseline===b-a;
    const cell=(key:GoalReplay['indicator'],value:number,start:number,end:number)=>{
      const choices=sample.flatMap((x,i)=>x.teamSide===report.userSide&&x.indicator===key&&at(x)>start&&at(x)<=end?[i]:[]);
      const index=choices[(choices.indexOf(watch)+1)%choices.length];
      return <button disabled={!choices.length} className="text-emerald-200 disabled:text-slate-400 py-1 font-bold" onClick={()=>setWatch(index)}>{value}{choices.length?' ▶':''}</button>
    };
    return <div className="rounded bg-sky-950/60 p-2"><b>{t.orderLabel} · toque para rever cada lance</b>
     <div className="grid grid-cols-[2fr_1fr_1fr] items-center text-center"><span/><b>{prior? minute(2*a-b)+'–'+minute(a)+'′':'Sem base'}</b><b>{t.minuteWindow}</b>
     {([['loss','Perdas na saída',t.beforeErrors,t.afterErrors],['shot','Finalizações',t.beforeChances,t.afterChances],['switch','Inversões livres',t.beforeSwitches??0,t.weakSideReceptionsGain]] as const).map(([key,label,x,y])=>
     <div key={key} className="contents"><span className="text-left">{label}</span>{prior?cell(key,x,2*a-b,a):<span>—</span>}{cell(key,y,a,b)}</div>)}</div>
     <small>Saída = passes interceptados no terço defensivo. Desgaste médio na ordem · {t.staminaCost} p.p.</small>
     </div>})()}
   {sample.length>0&&<div className="p-2 bg-slate-950/75 rounded-lg">
    <b className="text-emerald-200">Rever lances da transmissão</b>
    <div className="flex gap-1 flex-wrap mt-2 max-h-28 overflow-auto">{sample.map((clip,i)=>{
      return <button key={clip.id} onClick={()=>setWatch(i)} className="px-2 py-1.5 rounded-md text-xs bg-slate-800 hover:bg-emerald-800">
        {clip.minute}{clip.extra?'+'+clip.extra:''}′ {clip.teamSide==='home'?home.shortName:away.shortName} · {clip.action??'Gol'} {start!=null?(at(clip)<=start?'· antes':at(clip)<=end?'· na ordem':'· depois'):''}
      </button>})}</div>
    {sample[watch]&&<GoalReplayPlayer key={sample[watch].id} index={watch} goals={sample} initialCamera="2d" match={match} automatic={false} userClubId={userClubId} onSelect={setWatch} onClose={()=>setWatch(-1)}/>}
   </div>}
   {report.canSaveVariation&&onSaveVariation&&<div className="flex flex-wrap items-center gap-2">{varSaved?<span className="text-emerald-300 font-bold">✓ Variação salva no caderno tático (Clube → Treinos)!</span>:<><button type="button" className="rounded bg-emerald-600 text-slate-950 font-black px-2.5 py-1" onClick={()=>{onSaveVariation(false);setVarSaved(true);}}>Salvar variação no caderno</button><button type="button" className="rounded bg-sky-600 text-slate-950 font-black px-2.5 py-1" onClick={()=>{onSaveVariation(true);setVarSaved(true);}}>Salvar e aplicar na tática base</button></>}</div>}
   {report.suggestedMarketRole&&<div className="rounded border border-amber-700/50 bg-amber-950/20 p-2 text-amber-200"><b>Sugestão de scout:</b> {report.suggestedMarketRole.label} — {report.suggestedMarketRole.reason}
   {save&&onScout&&<details className="mt-2"><summary className="cursor-pointer">Buscar por função e enviar olheiro</summary>
    {save.clubs.filter(c=>c.id!==userClubId).flatMap(c=>c.players.filter(p=>p.macroPosition===report.suggestedMarketRole!.macro&&!p.loan&&!p.injuryDays).map(p=>({p,c,fit:p.macroPosition==='MEI'?p.attributes.passe+p.attributes.visao:p.attributes.finalizacao+p.attributes.posicionamento}))).sort((a,b)=>b.fit-a.fit||a.p.marketValue-b.p.marketValue).slice(0,4).map(({p,c})=>
      <button className="block py-2 text-left underline text-sky-200" key={p.id} onClick={()=>{const res=assignScout(save,c.id,p.id,'simple');onScout(res.save);setScout(res.message)}}>{p.name} · {c.shortName} · R$ {p.marketValue} mi</button>)}
    <p role="status">{scout}</p></details>}
   </div>}
  </section>
  {match.sectorReport&&<section className="phase3-post-card space-y-1.5">
   <h3>OCUPAÇÃO POR SETOR · {home.stadium}</h3>
   <p className="text-slate-300">Público total: <b>{match.sectorReport.totalAttendance.toLocaleString('pt-BR')}</b> ({match.sectorReport.occupancyPct}%) · Setor popular: <b>{match.sectorReport.popularOccupancyPct}%</b> · Fator casa: <b>+{match.sectorReport.homeAdvantageBonusPct}%</b>{match.sectorReport.mosaicIncomplete?' · ⚠️ Mosaico incompleto!':''}</p>
   <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{match.sectorReport.rows.map(r=><div key={r.sector} className="rounded bg-slate-900 p-2"><b>{r.sector}</b><p className="text-slate-300">{r.total.toLocaleString('pt-BR')}/{r.capacity.toLocaleString('pt-BR')} ({r.occupancyPct}%)</p><p className="text-emerald-300">R$ {r.price} · R$ {r.revenueM}M</p>{r.unmetDemand>0&&<p className="text-amber-300 text-[10px]">+{r.unmetDemand.toLocaleString('pt-BR')} ficaram de fora</p>}</div>)}</div>
  </section>}
 </div>
 :tab==='ratings'?<MatchRatingsView match={match} embedded onClose={()=>setTab('summary')}/>:BETA_ENGINE_AUDIT_ENABLED&&match.auditEntries?<MatchAuditView entries={match.auditEntries} userSide={isHome?'home':'away'} title={`${home.shortName} × ${away.shortName}`}/>:<p className="p-4 text-xs">A auditoria não foi ativada para esta partida.</p>}</div>
 <footer className="phase3-post-footer"><span>O jogo é salvo quando você finaliza.</span><button onClick={onFinish}>FINALIZAR</button></footer></section>;
}
