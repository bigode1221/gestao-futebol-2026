import type {MatchMicroStep} from '../engine/matchEngine';

// Durante uma revisão, o placar, os eventos e as notas do veredito ficam
// ocultos. Uma ordem dada na pausa precisa aparecer na prancheta desde já.
export function visibleEdit(visible:MatchMicroStep|null,revised:MatchMicroStep){
  if(visible?.phaseLabel!=='VAR EM ANÁLISE')return revised;
  return {...visible,homeTactic:revised.homeTactic,awayTactic:revised.awayTactic,
    autoChanges:revised.autoChanges,changesDue:revised.changesDue,
    timedOrder:revised.timedOrder,bench:revised.bench};
}

// Detectar o primeiro quadro da parada, antes de uma câmera rápida
// ultrapassá-la. A falta com vantagem não interrompe a transmissão.
export function pauseAtRestart(before:MatchMicroStep,now:MatchMicroStep){
  if(!['Escanteio','Pênalti','Falta','Tiro livre indireto'].includes(now.phaseLabel))return false;
  return now.phaseLabel!==before.phaseLabel&&(now.eventCount??0)>(before.eventCount??0);
}
