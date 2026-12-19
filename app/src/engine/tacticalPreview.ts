import { phaseAnchor, type TacticalPhase } from './tacticalShape';
import type { TeamTactic } from './types';

export function tacticalPreview(t:TeamTactic, phase:TacticalPhase, buildup=false) {
  const attacking=phase==='com_bola'||phase==='recuperacao';
  const ip=t.inPossession, op=t.outOfPossession, tr=t.inTransition;
  const ball={x:attacking?(buildup?28:62):55,y:ip.focusPlay==='esquerda'?24:ip.focusPlay==='direita'?76:50};
  const nodes=t.slots.map((slot,index)=>{const at=phaseAnchor(slot,t,phase,ball);if(!attacking&&op.offsideTrap&&op.defensiveLine!=='baixa'&&slot.macroHint==='DEF')at.x=Math.min(96,at.x+3*t.familiarity/100);return {slot,index,base:phaseAnchor(slot,t,'base'),at};});
  const defenders=nodes.filter(n=>n.slot.macroHint==='DEF');
  const line=defenders.length?defenders.reduce((n,p)=>n+p.at.x,0)/defenders.length:25;
  const press=op.pressingIntensity==='extrema'?30:op.pressingIntensity==='alta'?24:op.pressingIntensity==='menor'?12:18;
  const block=op.engagementBlock==='bloco_alto'?68:op.engagementBlock==='bloco_baixo'?35:50;
  const lanes=ip.focusPlay==='esquerda'?[18]:ip.focusPlay==='direita'?[82]:ip.focusPlay==='meio'?[50]:[18,50,82];
  const long=['direto','muito_direto'].includes(ip.passingDirectness)||(phase==='recuperacao'&&tr.whenBallWon==='contra_ataque')||(phase==='recuperacao'&&tr.gkDistribution==='longo');
  return {nodes,line,press,block,lanes,long,ball,attacking,offside:!!op.offsideTrap,tempo:ip.tempo,buildup,playOutFromBack:ip.playOutFromBack,trap:op.pressTrap,width:ip.width,focus:ip.focusPlay,mentality:t.mentality,transition:phase==='perda'?tr.whenBallLost:tr.whenBallWon};
}
