import type { MatchMicroStep } from './matchEngine';

export type SpeedMode = 'tecnico' | 'real' | 'normal' | 'rapido' | 'ultra';

export const MATCH_TIMING: Record<
  SpeedMode,
  {
    label: string;
    shortLabel: string;
    msPerMinute: number;
    transitionMs: number;
    slowMoMultiplier: number;
  }
> = {
  tecnico:{label:'Técnico',shortLabel:'Técnico',msPerMinute:5400,transitionMs:70,slowMoMultiplier:1},
  real: {
    label: 'Ritmo de campo',
    shortLabel: 'Real',
    msPerMinute: 18000,
    transitionMs: 120,
    slowMoMultiplier: 1,
  },
  normal: {
    label: 'Cadenciado',
    shortLabel: '0.5x',
    msPerMinute: 10800, // 18 segundos ativos, com câmera mais lenta nos lances decisivos.
    transitionMs: 100,
    slowMoMultiplier: 1.5,
  },
  rapido: {
    label: 'Dinâmico',
    shortLabel: '1x',
    msPerMinute: 5400,
    transitionMs: 50,
    slowMoMultiplier: 1.4,
  },
  ultra: {
    label: 'Ultra',
    shortLabel: 'Ultra',
    msPerMinute: 180,
    transitionMs: 140,
    slowMoMultiplier: 1.0,
  },
};

export function computeTickDelayMs(
  mode: SpeedMode,
  isHighlightOrShot: boolean
): number {
  const cfg = MATCH_TIMING[mode];
  return isHighlightOrShot
    ? Math.round(cfg.msPerMinute * cfg.slowMoMultiplier)
    : cfg.msPerMinute;
}


// A save has one specific outcome. Drop its label as soon as play
// resumes, even if the simulation's generic banner is still active.
export function saveLabel(hit?:MatchMicroStep['impact']){
  if(hit?.kind==='catch')return 'ENCAIXOU!';
  if(hit?.kind==='corner')return 'ESPALMOU PARA ESCANTEIO!';
  if(hit?.kind==='rebound')return 'REBOTE!';
}

// Pause presentation only. A minute of simulated play always has the same frames.
export function broadcastCue(frames: MatchMicroStep[], index:number, speed:SpeedMode, live3D=false) {
  const frame=frames[index], previous=frames[index-1];
  if (!previous || !frame) return;
  const banner=frame.banner;
  if (banner?.review && previous.banner?.id!==banner.id) {
    const [analysis,verdict]=speed==='ultra'?[650,950]:speed==='rapido'?[1200,1500]:[2000,1800];
    // Preserve the previous score, events, ratings and log until the verdict.
    const checking:MatchMicroStep={
      ...previous, ballX:frame.ballX,ballY:frame.ballY,ballHeight:frame.ballHeight,
      dots:frame.dots,phaseLabel:'VAR EM ANÁLISE',
      banner:{id:banner.id,kind:'chance',title:'VAR EM ANÁLISE',subtitle:'Verificando a linha do gol',accentColor:'#fbbf24'},
    };
    return [{frame:checking,ms:analysis},{frame,ms:verdict}];
  }
  if(frame.officiating?.phase==='card' && previous.officiating?.phase!=='card' && speed==='ultra')
    return [{frame,ms:1150}];
  if(frame.signal?.card)return [{frame,ms:speed==='ultra'?1150:1550}];
  if(frame.signal)return [{frame,ms:frame.signal.whistle==='long'?760:255}];
  if(frame.impact) {
    const kind=frame.impact.kind;
    const ms=kind==='bar'||kind==='post'?1000:kind==='net'?(live3D&&speed!=='ultra'?1050:760):kind==='out'?460:kind==='catch'?640:420;
    return [{frame,ms}];
  }
  if(frame.strike && speed!=='ultra') return [{frame,ms:live3D?(speed==='rapido'?162:250):(speed==='rapido'?125:165)}];
  if(frame.keeperHands && previous.keeperHands!==frame.keeperHands)return [{frame,ms:320}];
  if (frame.throwMotion?.phase==='release') {
    return [{frame,ms:speed==='ultra'?300:180}];
  }
  if (speed==='ultra' && frame.throwMotion?.phase==='ready' && previous.throwMotion?.phase!=='ready')
    return [{frame,ms:160}];
}

export type Tempo={ms:number;remaining:number};
export function technicalTempo(last:Tempo,at:MatchMicroStep,minute:number,homeId:string,prior=0,watch=false):Tempo{
  if(at.officiating?.controlled&&at.officiating.phase!=='released')
    return {ms:at.officiating.phase==='run'?235:190,remaining:6};
  const rivals=at.ownerTeamId===homeId?'away':'home';
  const pressed=at.attackStage===0 && at.ballCarrierId && at.dots.some(p=>p.team===rivals&&
    Math.hypot((p.x-at.ballX)*1.05,(p.y-at.ballY)*.68)<=3);
  const tight=minute>85&&Math.abs((at.homeGoals??0)-(at.awayGoals??0)+prior)<=1;
  const focus=pressed||watch||tight||at.isHighlight||at.attackStage===3||minute<=2||minute===46||minute===47;
  const hold=!at.ballRestart&&focus?6:last.remaining;
  const target=at.isHighlight?250:hold>0?150:75;
  return {ms:last.ms+Math.max(-25,Math.min(25,target-last.ms)),remaining:Math.max(0,hold-1)};
}

// Dar tempo para ler o apoio, o contato e a recuperação sem congelar
// o lance ou mudar o ritmo da simulação e das outras câmeras.
export function actionFrameMs(at:MatchMicroStep|undefined,next:MatchMicroStep|undefined,speed:SpeedMode,ms:number){
  if(speed==='ultra')return ms;
  const quick=speed==='rapido';
  const slide=(f?:MatchMicroStep)=>f?.dots.some(p=>p.intervention?.kind==='slide'&&p.intervention.time<.75);
  if(at?.strike||next?.strike||next?.goalKick||slide(at)||slide(next))return Math.max(ms,quick?162:245);
  if(at?.technique||next?.technique)return Math.max(ms,quick?137:224);
  if(at?.reception||next?.reception||at?.passKick||next?.passKick)return Math.max(ms,quick?97:180);
  return ms;
}

// Somente duração de exibição. Mesmo acelerando, passar por todos os sinais.
export function restartFrameMs(frame:MatchMicroStep|undefined,speed:SpeedMode,normal:number,fast:boolean){
  const signal=frame?.officiating;
  if(!signal || speed==='ultra')return normal;
  if(signal.phase==='released')return signal.wall.length&&signal.age<.75?Math.max(normal,210):normal;
  if(!signal.controlled)return Math.max(normal,speed==='rapido'?90:130);
  if(fast && signal.phase!=='whistle' && signal.phase!=='run')return 68;
  const min=signal.phase==='run'?215:speed==='rapido'?110:speed==='tecnico'?190:155;
  return Math.max(normal,min);
}
