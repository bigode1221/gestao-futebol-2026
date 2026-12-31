import {kitStyle} from '../engine/kitContrast';
import type {LiveMatchState} from '../engine/matchEngine';
import type {Player, TeamTactic} from '../engine/types';
import {footScout,fitAdvice} from '../engine/footwork';
import {ROLES} from '../engine/roles';
import {STARTING_RATING} from '../engine/playerRatings';
import './LiveLineup.css';

type Props={
  match:LiveMatchState;tactic:TeamTactic;players:Map<string,Player>;stamina:Record<string,number>;
  sent:Set<string>;selected:string;pick:(id:string)=>void;color:string;
};

function Shirt({color,number}:{color:string;number?:number}){
  const kit=kitStyle(color);
  return <svg viewBox="0 0 44 39" aria-hidden="true" className="lineup-shirt">
    <path d="M14 2L6 5 1 15l7 4 3-5v22q11 2 22 0V14l3 5 7-4-5-10-8-3Q22 7 14 2Z" fill={kit.fill} stroke="#ffffff80" strokeWidth=".8"/>
    <path d="M15 2q7 10 14 0Q22 5 15 2" fill="#0f1926" stroke={kit.text} strokeWidth="1.4"/>
    <path d="M3 13l6 3m26 0 6-3M13 3L7 6m24-3 6 3" stroke={kit.text} strokeWidth="1.8"/>
    <path d="M11 12l4 9-2 15-2-1m22-23-4 9 2 15 2-1" fill="#0710194d"/>
    <text x="22" y="28" fontSize="17" fill={kit.text} fontWeight="900" textAnchor="middle">{number??'–'}</text>
  </svg>;
}

export function LiveLineup({match,tactic,players,stamina,sent,selected,pick,color}:Props){
  const cautions=new Set(match.events.filter(e=>e.type==='yellow').map(e=>e.playerId));
  const removed=[...sent].filter(id=>!tactic.slots.some(slot=>slot.playerId===id));
  const keeper=kitStyle(color).text==='#000000'?'#7166d9':'#f6ce54';
  return <div className="lineup-strip" role="group" aria-label="Minha escalação ao vivo">
    {tactic.slots.map(slot=>{
      const id=slot.playerId??removed.shift()??'',p=players.get(id),out=sent.has(id);
      const dot=match.dots.find(d=>d.playerId===id);
      const name=dot?.shortName??p?.name.split(' ').at(-1)??'Vaga';
      const role=ROLES[slot.roleId]?.shortName??slot.macroHint;
      const energy=Math.round(stamina[id]??0);
      const score=match.liveDisplayedRatings?.values[id]??STARTING_RATING;
      const label=p?'#'+p.shirtNumber+' '+p.name+' · '+role+' · '+footScout(p,true)+' · '+fitAdvice(p,slot)+(out?' · Expulso':' · Nota '+score.toFixed(1)+' · Fôlego '+energy+'%'+(cautions.has(id)?' · Amarelo':'')):'Vaga · '+role;
      return <button key={slot.slotIndex} type="button" title={label} aria-label={label} aria-pressed={!!id&&selected===id}
        disabled={!p||out||!dot} onClick={()=>pick(selected===id?'':id)}>
        <b>{name}</b>
        <span className="lineup-kit">
          <Shirt color={slot.macroHint==='GOL'?keeper:color} number={p?.shirtNumber}/>
          <span><small>{(slot.label||slot.macroHint).split(' ')[0].slice(0,3)}</small><strong data-score={score>=7?'high':score<6.3?'low':''}>{out?'Exp.':p?score.toFixed(1).replace('.',','):'—'}</strong></span>
        </span>
        {(out||cautions.has(id))&&<i className="lineup-card" data-red={out}/>}
        <span className="lineup-fitness"><i style={{width:(out?0:energy)+'%',background:energy<45?'#fd6c69':energy<70?'#ffbf4c':'#39ddae'}}/></span>
      </button>;
    })}
  </div>;
}
