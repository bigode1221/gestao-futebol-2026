import type {LiveMatchState} from '../engine/matchEngine';
import type {TeamTactic} from '../engine/types';

type Side='home'|'away';

// Só consulta o placar, a escalação e os eventos do quadro já exibido.
export function cautionsInPlay(match:LiveMatchState,side:Side){
  const home=side==='home';
  const club=home?match.homeClubId:match.awayClubId;
  const squad=home?match.homePlayers:match.awayPlayers;
  const sent=home?match.homeSentOff:match.awaySentOff;
  const plan=home?match.homeTactic:match.awayTactic;
  return plan.slots.flatMap(slot=>{
    if(!slot.playerId || sent.includes(slot.playerId))return [];
    const card=match.events.find(e=>e.type==='yellow'&&e.teamId===club&&e.playerId===slot.playerId);
    if(!card||match.events.some(e=>e.type==='red'&&e.playerId===slot.playerId&&e.teamId===club))return [];
    const player=squad.find(p=>p.id===slot.playerId);
    if(!player)return [];
    return [{player,slot,minute:card.minute+(card.extra?'+'+card.extra:'')+'′',reason:card.reason}];
  });
}

export function easeMarking(t:TeamTactic,id:string):TeamTactic{
  return {...t,slots:t.slots.map(o=>o.playerId===id&&o.individualInstruction==='marcar_forte'?
    {...o,individualInstruction:'padrao'}:o)};
}

export function LiveDiscipline({match,side,update}:{
  match:LiveMatchState;side:Side;update?:(t:TeamTactic)=>void;
}){
  const cautions=cautionsInPlay(match,side);
  const plan=side==='home'?match.homeTactic:match.awayTactic;
  const hard=plan.outOfPossession.tackling==='duro';
  const label=side==='home'?match.homeShort:match.awayShort;
  if(!cautions.length)return null;
  return <section className="live-cautions" aria-label={'Amarelados em campo · '+label}>
    <h4>{label} · Amarelados em campo</h4>
    {cautions.map(({player,slot,minute,reason})=>
      <div key={player.id}>
        <span>{minute} · {slot.label} · {player.name}</span>
        {reason&&<small>{reason}</small>}
        {update&&slot.individualInstruction==='marcar_forte'&&
          <button type="button" onClick={()=>update(easeMarking(plan,player.id))}
            aria-label={'Retirar marcação forte de '+player.name}>Retirar marcação forte</button>}
      </div>)}
    {update&&hard&&<div>
      Desarme duro aumenta o risco de nova advertência.
      <button type="button" onClick={()=>update({...plan,outOfPossession:{...plan.outOfPossession,tackling:'normal'}})}>
        Usar desarme normal no time
      </button>
    </div>}
  </section>;
}

export function dismissalSummary(match:LiveMatchState){
  let home=0,away=0,homeOut=0,awayOut=0;
  const intervals:{label:string,at:string,side:string,name:string,reason:string,h:number,a:number}[]=[];
  for(const e of match.events){
    const local=e.teamId===match.homeClubId;
    if(e.type==='goal'&&e.varOutcome!=='anulado'){
      if(local)home++;else away++;
      const phase=intervals.at(-1);
      if(phase){if(local)phase.h++;else phase.a++;}
    }
    if(e.type!=='red'||e.varOutcome==='anulado')continue;
    if(local)homeOut++;else awayOut++;
    const player=(local?match.homePlayers:match.awayPlayers).find(p=>p.id===e.playerId);
    intervals.push({
      label:(11-homeOut)+' × '+(11-awayOut),
      at:e.minute+(e.extra?'+'+e.extra:'')+'′ · '+home+' × '+away,
      side:local?match.homeShort:match.awayShort,name:player?.name??'Atleta',
      reason:e.reason??'Vermelho',h:0,a:0
    });
  }
  return intervals;
}

export function DismissalSummary({match}:{match:LiveMatchState}){
  const intervals=dismissalSummary(match);
  if(!intervals.length)return null;
  return <section className="phase3-post-card">
    <h3>COMO FICOU O JOGO APÓS AS EXPULSÕES</h3>
    <p className="text-slate-300">{match.homeShort} à esquerda · {match.awayShort} à direita</p>
    {intervals.map((r,i)=><div key={i} className="rounded bg-slate-900 px-3 py-2 my-1">
      <strong>{r.at} · {r.name} ({r.side})</strong>
      <p className="text-rose-200">{r.reason}</p>
      <p>{r.label} após os cartões · Gols até {i+1===intervals.length?'o fim':'a próxima expulsão'} · {r.h} × {r.a}</p>
    </div>)}
  </section>;
}
