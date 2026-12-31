import type { LiveMatchState, MatchMicroStep } from '../engine/matchEngine';
import {skies,drenched} from '../engine/weather';
import {planFor,actionName} from '../engine/conditionalPlan';
import { effectiveLiveTactic } from '../engine/spatialMatch';

export const label = (value: string) => value.replaceAll('_', ' ');

export function LiveTacticsHud({ match, frame, side, onOpen }: {
  match: LiveMatchState; frame: MatchMicroStep | null; side: 'home'|'away'; onOpen: () => void;
}) {
  const plan = effectiveLiveTactic(match, side);
  const saved = side === 'home' ? match.homeTactic : match.awayTactic;
  const seen = frame?.tacticalMetrics?.[side] ?? match.spatial?.telemetry[side];
  const order = match.bench?.[side]?.order;
  const control = (frame?.ownerTeamId??match.ballOwnerTeamId) === (side === 'home' ? match.homeClubId : match.awayClubId);
  const condition = match.matchConditions;
  const g=frame?.ground??match.weather?.ground;
  return <div className="live-tactics-hud" aria-label="Tática efetiva">
    <button type="button" onClick={onOpen} className="live-plan-link">Plano {plan.formation}</button>
    <div className="live-plan-settings">
      <span className="live-plan-phase">{control ? 'Com bola' : 'Sem bola'}</span>
      {control
        ? <span>Passe {label(plan.inPossession.passingDirectness)} · ritmo {label(plan.inPossession.tempo)} · largura {label(plan.inPossession.width)}</span>
        : <span>{label(plan.outOfPossession.engagementBlock)} · linha {label(plan.outOfPossession.defensiveLine)} · pressão {label(plan.outOfPossession.pressingIntensity)}</span>}
      {order ? <b>{order}</b> : plan !== saved && <b>{planFor(match,side)==='none'?'Ajuste tático':actionName[planFor(match,side)]}</b>}
    </div>
    <div className="live-plan-metrics">
      {g&&(g.rain>0||g.water.some(v=>v>.05))&&<span className="text-sky-200">{g.rain?skies[g.rain]:'Após chuva'} · {drenched(g)?'Campo pesado':'Gramado úmido'} · {Math.round(Math.max(...g.water)*100)}%{drenched(g)&&match.weather?.auto[side]?' · Plano de chuva':''}</span>}
      {seen && seen.traps>=2 && <span className="text-amber-200">Pressão na saída {seen.trapFirst}′ e {seen.trapLast}′ · {seen.trapLosses} perdas · {seen.trapEscapes} escapes</span>}
      {seen && seen.passCount > 0 && <span>Passe médio <b>{(seen.passMetres / seen.passCount).toFixed(1)} m</b></span>}
      {!!seen?.lineSamples && <span>Linha <b>{Math.round(seen.lineSum / seen.lineSamples)}%</b></span>}
      {!!seen?.highPresses && <span>Pressão alta <b>{Math.round(seen.highPresses)} s</b></span>}
      {condition && !seen?.passCount && <span>Gramado <b>{condition.pitch || 'padrão'}{condition.pitch > 0 ? '/3' : ''}</b> · ocupação <b>{condition.occupancy}%</b></span>}
    </div>
  </div>;
}
