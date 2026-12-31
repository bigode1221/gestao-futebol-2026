import type {Point} from './boxPlay';
import type {Side} from './matchClock';

const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));

// A linha pertence à área. O pé do atacante pode estar fora mesmo com a
// bola dentro. O contato do carrinho sem toque na bola é no corpo do corredor.
export function inPenaltyArea(p:Point,defending:Side) {
  const x=defending==='home'?p.x:105-p.x;
  return x>=0 && x<=16.5 && Math.abs(p.y-34)<=20.16+1e-8;
}
export function foulLocation(ball:Point,runner:Point,defending:Side,hitBall:boolean) {
  const spot=hitBall?{x:(ball.x+runner.x)/2,y:(ball.y+runner.y)/2}:{x:runner.x,y:runner.y};
  const pen=inPenaltyArea(spot,defending);
  return {spot,pen,disputed:pen!==inPenaltyArea(ball,defending)};
}

// Projeção do chute na linha antes de qualquer desvio, em metros.
export function goalProjection(p:Point,v:{vx:number;vy:number;vz:number;z:number},attack:Side) {
  const sign=attack==='home'?1:-1;
  if(v.vx*sign<=0)return;
  const t=((attack==='home'?105.11:-.11)-p.x)/v.vx;
  if(t<0)return;
  return {y:p.y+v.vy*t,height:Math.max(0,v.z+v.vz*t-4.9*t*t)};
}

// Uma disputa aérea depende da chegada à bola, não de quem foi selecionado
// como destinatário do passe. O alcance horizontal encurta no salto.
export function aerialReach(jump:number,heading:number,speed:number,height:number) {
  const reach=1.5+jump*.035;
  const lift=clamp((height-.7)/(reach-.7),0,1);
  return clamp(1.06+.016*(heading-12)+Math.min(.22,speed*.04)-lift*.19,.68,1.4);
}

// Confronto de perto. Quem corre para bloquear diminui a janela de
// preparação. Um marcador atrás da bola não fecha o ângulo de chute.
export function closingPenalty(distance:number,run:number,balance:number) {
  const pressure=clamp((3.2-distance)/2.5,0,1);
  return pressure*clamp(8+run*.9-(balance-12)*.5,3,16);
}

export function penaltyDuel(lateral:number,commitment:number,reflex:number,read:boolean) {
  const side=Math.sign(lateral);
  const edge=clamp(Math.abs(lateral)/3.5,0,1);
  const matched=commitment===side;
  // Um goleiro que já caiu para o outro canto deixa o meio descoberto.
  const save=matched?.46-.27*edge:commitment===0?.56-.54*edge:.08-.06*edge;
  return clamp(100*(1-save*(1+(reflex-12)*.045+(read?.18:0))),30,99);
}

// O goleiro escolhe antes da reação ao chute. Um estudo melhora a leitura,
// mas pode levar a um salto para o lado errado.
export function keeperCommitment(roll:number,side:number,read:boolean) {
  const correct=read?.58:.41;
  return roll<correct?side:roll<correct+.16?0:-side;
}


// Aproximação dos braços abertos em um salto lateral. O contato deve
// ultrapassar o tronco, no lado estendido e à altura do braço.
export function extendedArm(height:number,gap:number,lateralSpeed:number,sideOffset:number) {
  return height>=.92 && height<=1.48 && gap>.63 && gap<=.9 &&
    Math.abs(sideOffset)>.56 && Math.abs(lateralSpeed)>2.6 && sideOffset*lateralSpeed>0;
}
