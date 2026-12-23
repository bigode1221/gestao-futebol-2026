import React from 'react';
import { X } from 'lucide-react';
import { getPhaseSlotCoords } from '../engine/formations';
import { describePair } from '../engine/partnerships';
import { ROLES } from '../engine/roles';
import type { TeamTactic } from '../engine/types';

type Pair = ReturnType<typeof describePair>;
export const pairId = ({a,b}:Pair) => a.slotIndex+'-'+b.slotIndex;

export function PartnershipLines({pairs,tactic,phase,focus,selected,live,onSelect}:{
  pairs:Pair[]; tactic:TeamTactic; phase:'base'|'com_bola'|'sem_bola';
  focus:number|null; selected?:Pair; live:boolean; onSelect:(pair:Pair)=>void;
}) {
  const field=React.useRef<HTMLDivElement>(null);
  const [{width,height},setSize]=React.useState({width:340,height:270});
  React.useLayoutEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setSize(entry.contentRect));
    observer.observe(field.current!);
    return ()=>observer.disconnect();
  },[]);
  const lift=live?7:12;
  const slots=tactic.slots.map(slot=>{
    const coords=getPhaseSlotCoords(slot,phase,tactic);
    return {x:coords.x*width/100,y:Math.min(85,Math.max(14,coords.y))*height/100-lift};
  });
  // Keep labels clear of the shirts, nameplates and other links on small pitches.
  const occupied=slots.flatMap(({x,y})=>[
    {x,y,w:14,h:14},{x,y:y+lift+13,w:42,h:lift+2},
  ]);
  return <div className="pair-lines" ref={field}>
    {pairs.map(pair=>{
      const {a,b,first,second,color,thickness,level,established}=pair;
      const {x,y}=slots[tactic.slots.indexOf(a)],{x:u,y:v}=slots[tactic.slots.indexOf(b)];
      const flank=a.macroHint==='DEF' && b.macroHint==='ATA';
      const midX=(x+u)/2,midY=(y+v)/2;
      const preferredX=flank ? (midX+(a.x<50?0:width))/2 : midX;
      const preferredY=flank ? midY : midY-Math.min(height*.065,Math.abs(x-u)*.18);
      let left=preferredX,top=preferredY,best=Infinity;
      const halfWidth=established?18:9;
      for(let dx=-48;dx<=48;dx+=4) for(let dy=-56;dy<=56;dy+=4) {
        const px=preferredX+dx,py=preferredY+dy;
        if(px<halfWidth+2 || px>width-halfWidth-2 || py<12 || py>height-12) continue;
        // Bending down is preferable to looping over a different line of players.
        const detour=Math.max(0,Math.hypot(px-midX,py-midY)-30);
        let cost=dx*dx+dy*dy+detour*detour*4;
        if(cost>=best)continue;
        for(const box of occupied) {
          const overlapX=halfWidth+box.w-Math.abs(px-box.x);
          const overlapY=10+box.h-Math.abs(py-box.y);
          if(overlapX>0 && overlapY>0)cost+=overlapX*overlapY*40;
        }
        if(cost<best){left=px;top=py;best=cost;}
      }
      occupied.push({x:left,y:top,w:halfWidth+3,h:12});
      const path='M '+x+' '+y+' Q '+(2*left-midX)+' '+(2*top-midY)+' '+u+' '+v;
      const active=pair===selected;
      const dimmed=focus!==null ? a.slotIndex!==focus && b.slotIndex!==focus : !!selected && !active;
      const title=first.name+' e '+second.name+' · '+level;
      return <div key={pairId(pair)} className="pair-link" style={{color,opacity:dimmed?.16:1}}>
        <svg aria-hidden="true">
          <g fill="none" strokeLinecap="round">
            <path d={path} stroke="#031917" strokeOpacity=".48" strokeWidth={thickness+2} vectorEffect="non-scaling-stroke"/>
            <path d={path} stroke="currentColor" strokeWidth={thickness} strokeDasharray={established?undefined:'4 5'} vectorEffect="non-scaling-stroke"/>
            <path d={path} stroke="transparent" strokeWidth="22" pointerEvents="stroke" vectorEffect="non-scaling-stroke"
              className="cursor-pointer" onClick={()=>onSelect(pair)}><title>{title}</title></path>
          </g>
        </svg>
        <button type="button" className="pair-label" data-pair={pairId(pair)} aria-label={title} aria-pressed={active} title={title}
          style={{left,top}} onClick={()=>onSelect(pair)}>
          <span>{established ? level==='Em adaptação'?'Adapt.':level : '?'}</span>
        </button>
      </div>;
    })}
  </div>;
}

export function PartnershipInfo({pair,close}:{pair:Pair;close:()=>void}) {
  const {first,second,fitA,fitB,history,level,reason,prediction,rating,color}=pair;
  const minutes=history?.minutes??0;
  return <section aria-label="Entrosamento da dupla" aria-live="polite" className="pair-info" style={{borderColor:color}}>
    <div className="flex items-center justify-between gap-1">
      <span className="text-[9px] font-bold text-slate-400 uppercase">Entrosamento</span>
      <button type="button" aria-label="Fechar entrosamento" className="p-1 text-slate-300 hover:text-white" onClick={close}><X size={14}/></button>
    </div>
    <strong style={{color}} className="block text-sm">{level}</strong>
    <div className="font-bold text-white text-xs my-1">{first.name} e {second.name}</div>
    <p>{history?.matches??0} {history?.matches===1?'jogo':'jogos'} · {minutes>0 && minutes<1?'<1':Math.round(minutes)} min juntos nessas funções</p>
    {history && <p>Nota média {rating.toFixed(2).replace('.',',')} · Gols do time {history.scored} a {history.conceded}</p>}
    <p className="my-1">{reason}</p>
    {pair.bonus>0 && <p className="mb-1 text-emerald-300">Entre os dois, +{pair.bonus} p.p. na execução do passe e +{2*pair.bonus} p.p. no domínio, até o limite de precisão.</p>}
    <div className="pt-1 border-t border-slate-700">
      <div className="flex justify-between gap-1 font-bold text-cyan-200"><span>Compatibilidade prevista</span>{prediction}</div>
      <div className="flex justify-between gap-1"><span>#{first.shirtNumber} · {ROLES[pair.a.roleId].shortName}</span>{fitA}%</div>
      <div className="flex justify-between gap-1"><span>#{second.shirtNumber} · {ROLES[pair.b.roleId].shortName}</span>{fitB}%</div>
    </div>
  </section>;
}
