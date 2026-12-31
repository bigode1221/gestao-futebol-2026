import { useId, useState, type ReactNode } from 'react';
import type { Club } from '../engine/types';
import type { TacticalPhase } from '../engine/tacticalShape';
import { tacticalPreview } from '../engine/tacticalPreview';
const label=(s:string)=>s.replaceAll('_',' ');
export function TacticalMiniPitch({club,tab,children}:{club:Club;tab:string;children:ReactNode}){
  const [loss,setLoss]=useState(false);const [buildup,setBuildup]=useState(false);const marker=useId();
  const phase:TacticalPhase=tab==='posse'?'com_bola':tab==='sem_posse'?'sem_bola':loss?'perda':'recuperacao';
  const p=tacticalPreview(club.tactic,phase,tab==='posse'&&buildup);const tr=club.tactic.inTransition;
  const distribution={
    adaptativa:'lê a pressão', curto_zagueiros:'prioriza os zagueiros', laterais:'prioriza os laterais',
    rapido:'repõe rápido', longo:'busca o pivô',
  }[tr.gkDistribution];
  const byId=new Map(club.players.map(v=>[v.id,v]));
  return <div className="phase3-tactics"><div className="phase3-instructions">{children}</div><aside className="phase3-mini" aria-label="Prévia tática dinâmica"><header><b>Movimentação prevista</b><small>Projeção do motor · não é uma jogada gravada</small></header>
    {tab==='posse'&&<div className="flex gap-1"><button aria-pressed={buildup} onClick={()=>setBuildup(true)}>Saída</button><button aria-pressed={!buildup} onClick={()=>setBuildup(false)}>Progressão</button></div>}
    {tab==='transicao'&&<div className="flex gap-1"><button aria-pressed={!loss} onClick={()=>setLoss(false)}>Recuperação</button><button aria-pressed={loss} onClick={()=>setLoss(true)}>Perda</button></div>}
    <svg viewBox="0 0 116 84" role="img" aria-label={`Prévia: ${label(phase)}; linha ${Math.round(p.line)}; largura ${p.width}`}>
      <defs><marker id={marker} markerWidth="3.2" markerHeight="3.2" refX="2.5" refY="1.6" orient="auto"><path d="M0 0L3 1.6L0 3Z" fill="#fcd34d"/></marker></defs>
      <g transform="translate(8 6) scale(1 .72)"><rect width="100" height="100" rx="2" fill="#184b36"/>{Array.from({length:5},(_,i)=><rect key={i} x={i*20} width="10" height="100" fill="#ffffff" opacity=".035"/>)}<g stroke="#bad9c5" strokeWidth=".6" fill="none"><rect width="100" height="100"/><path d="M50 0V100M0 20H16V80H0M100 20H84V80H100M0 38H5V62H0M100 38H95V62H100"/><ellipse cx="50" cy="50" rx="8.7" ry="13.5"/></g>
      {!p.attacking&&<><rect x={Math.max(0,p.block-p.press/2)} width={p.press} height="100" fill="#facc15" opacity=".14"/><path d={`M${p.line} 0V100`} stroke={p.offside?'#facc15':'#93c5fd'} strokeWidth="1.3" strokeDasharray="3 2"/></>}
      {p.attacking&&p.lanes.map(y=><g key={y}><rect x="48" y={y-7} width="49" height="14" fill="#34d399" opacity=".16"/><path d={`M52 ${y}H95`} stroke="#a7f3d0" strokeWidth="1.3" opacity=".8" markerEnd={`url(#${marker})`}/></g>)}
      {p.attacking&&p.width!=='normal'&&<path d={p.width==='larga'?'M45 50V8M45 50V92':'M45 8V40M45 92V60'} stroke="#a7f3d0" strokeWidth="1" markerEnd={`url(#${marker})`}/>}
      {p.attacking&&(p.long?<path d="M8 50Q48 4 88 40" fill="none" stroke="#bae6fd" strokeWidth="1.4" strokeDasharray="4 2" markerEnd={`url(#${marker})`}/>:p.nodes.filter(n=>n.slot.macroHint==='DEF'||n.slot.macroHint==='MEI').slice(0,7).map(n=><path key={n.index} d={`M${Math.max(4,n.at.x-14)} ${n.at.y}L${n.at.x} ${n.at.y}`} stroke="#bae6fd" strokeWidth=".8" strokeDasharray="2 2"/>))}
      {p.nodes.map(n=>{const player=n.slot.playerId?byId.get(n.slot.playerId):undefined;return <g key={n.index}><title>{player?.name??'Vaga'} · {label(n.slot.roleId)} · {label(n.slot.individualInstruction??'padrao')}</title><circle cx={n.base.x} cy={n.base.y} r="2" fill="none" stroke="#e2e8f0" opacity=".35"/>{Math.hypot(n.at.x-n.base.x,n.at.y-n.base.y)>3&&<path d={`M${n.base.x} ${n.base.y}L${n.at.x} ${n.at.y}`} stroke="#fcd34d" strokeWidth=".9" opacity=".85" markerEnd={`url(#${marker})`}/>}<g style={{transform:`translate(${n.at.x}px,${n.at.y}px)`,transition:'transform 220ms ease'}}><ellipse rx="3.2" ry="4.4" fill={player?'#e2e8f0':'#475569'} stroke="#0f172a" strokeWidth=".7"/><text y="1.3" textAnchor="middle" fontSize="3.6" fill={player?'#0f172a':'white'} fontWeight="bold">{n.index+1}</text></g></g>})}
      {phase==='perda'&&tr.whenBallLost==='contra_pressao'&&<path d="M38 32L55 50M38 68L55 50M72 50L55 50" stroke="#facc15" strokeWidth="1.2" markerEnd={`url(#${marker})`}/>}
      <circle cx={p.ball.x} cy={p.ball.y} r="1.5" fill="white" stroke="#111827" strokeWidth=".4"/></g><text x="58" y="82" fill="#a7f3d0" fontSize="3.4" textAnchor="middle">GOL ADVERSÁRIO →</text>
    </svg><div className="phase3-mini-legend">{label(club.tactic.outOfPossession.engagementBlock)} · largura {p.width} · foco {label(p.focus)}{p.offside?' · impedimento ativo':''} · ritmo {p.tempo}{tab==='transicao'?` · ${label(p.transition)}`:''}</div><small>{label(p.mentality)} · {phase==='recuperacao' && distribution ? `goleiro ${distribution}` : p.long?'passe longo':p.playOutFromBack?'saída curta':'circulação mista'} · amarelo: movimento</small></aside></div>;
}
