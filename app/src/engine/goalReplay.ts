import type { LiveMatchState, MatchMicroStep } from './matchEngine';
import type { MatchEvent } from './types';
export type FinishType=import('./technique').Finish|'gol contra'|'gol olímpico'|'cruzamento direto'|'desvio'|'chute colocado'|'cabeça'|'voleio'|'pênalti'|'falta direta'|'bomba de fora'|'toque na saída'|'chute na área'|'chute de fora';
export function classifyFinish(p:{penalty:boolean;directFreeKick:boolean;airHeight?:number;distance:number;crossingY:number;keeperAdvanced:boolean}):FinishType{
 if(p.penalty)return 'pênalti';if(p.directFreeKick)return 'falta direta';if((p.airHeight??0)>=1.3)return 'cabeça';if((p.airHeight??0)>=.4)return 'voleio';
 if(p.distance<=9&&p.keeperAdvanced)return 'toque na saída';if(p.distance>=22)return 'bomba de fora';if(Math.abs(p.crossingY-34)>=1.5)return 'chute colocado';return p.distance<=17?'chute na área':'chute de fora';
}
export const REPLAY_FRAME_MS=250; // STEP=.25 s no motor espacial; 40 intervalos = 10 segundos ativos.
export const REPLAY_MAX_FRAMES=41;
export interface GoalReplay {
 action?:string;indicator?:'loss'|'shot'|'switch'|'trap';extra?:number;
 id:string;eventIndex:number;minute:number;teamSide:'home'|'away';scorerId?:string;scorerName:string;assisterId?:string;assisterName?:string;finishType?:FinishType;scoreAfter:{home:number;away:number};frames:MatchMicroStep[];
}
export const validGoals=(events:readonly MatchEvent[])=>events.filter(e=>e.type==='goal'&&e.varOutcome!=='anulado');
// Apenas propriedades usadas pelo renderizador de campo. Nunca guarda o LiveMatchState.
function compact(f:MatchMicroStep):MatchMicroStep{return {contactFoot:f.contactFoot,ground:f.ground,technique:f.technique,reception:f.reception,runOut:f.runOut,officiating:f.officiating,restartKind:f.restartKind,restartSide:f.restartSide,signal:f.signal,clockAtFrame:f.clockAtFrame,minuteAtFrame:f.minuteAtFrame,impact:f.impact,strike:f.strike,passKick:f.passKick,goalKick:f.goalKick,aerialTouch:f.aerialTouch,keeperHands:f.keeperHands,throwMotion:f.throwMotion,referee:f.referee,ballFromX:f.ballFromX,ballFromY:f.ballFromY,ballX:f.ballX,ballY:f.ballY,ballCarrierId:f.ballCarrierId,ballCarrierName:f.ballCarrierName,passTrailKind:f.passTrailKind,phaseLabel:f.phaseLabel,dots:f.dots,ballHeight:f.ballHeight,ballMotion:f.ballMotion,ballAction:f.ballAction,ballFlight:f.ballFlight,ballRestart:f.ballRestart,homeGoals:f.homeGoals,awayGoals:f.awayGoals,eventCount:f.eventCount};}
/** Arquivo transitório de uma partida do usuário. Frames são snapshots imutáveis já produzidos pelo motor. */
export class GoalReplayArchive {
 private ring:MatchMicroStep[]=[];
 private cursor=0;private size=0;private seenEvents=0;
 readonly tactical:GoalReplay[]=[];
 readonly goals:GoalReplay[]=[];
 readonly analysis:GoalReplay[]=[];
 private push(frame:MatchMicroStep){this.ring[this.cursor]=compact(frame);this.cursor=(this.cursor+1)%REPLAY_MAX_FRAMES;this.size=Math.min(this.size+1,REPLAY_MAX_FRAMES);}
 private snapshot(){return Array.from({length:this.size},(_,i)=>this.ring[(this.cursor-this.size+i+REPLAY_MAX_FRAMES)%REPLAY_MAX_FRAMES]);}
 ingest(match:LiveMatchState){
  const frames=match.microSteps;
  // O primeiro frame do minuto duplica o fim do anterior; conserva apenas no início/intervalo.
  if(match.minute===46){this.ring=[];this.cursor=0;this.size=0;}
  const people=new Map([...match.homePlayers,...match.awayPlayers].map(p=>[p.id,p.name]));
  const marks=(match.marks??[]).filter(x=>(x.elapsed??x.minute)===(match.clock?.elapsed??match.minute)&&x.frame>0);
  for(let i=0;i<frames.length;i++){
   const f=frames[i];if(i!==0||this.size===0)this.push(f);
   for(const x of marks)if(this.size>=3&&i===Math.min(frames.length-1,x.frame+(x.kind==='trap'?12:x.kind==='shot'?6:3))){
     this.tactical.push({id:'m'+(x.elapsed??x.minute)+'-'+x.frame,eventIndex:-1,minute:x.minute,extra:match.clock?.extra,teamSide:x.side,
       indicator:x.kind,scorerName:people.get(x.player)??'',scoreAfter:{home:f.homeGoals??0,away:f.awayGoals??0},
       frames:this.snapshot(),action:{loss:'Perda na saída',shot:'Finalização',switch:'Inversão livre',trap:'Pressão na saída'}[x.kind]});
   }
   const until=Math.min(f.eventCount??this.seenEvents,match.events.length);
   for(let j=this.seenEvents;j<until;j++){
    const e=match.events[j];
    if(this.size>=3&&e.teamId&&['chance','save','duel'].includes(e.type)&&!this.analysis.some(x=>x.minute===e.minute)){
      const side=e.teamId===match.homeClubId?'home':'away';
      this.analysis.push({id:'action'+j,eventIndex:j,minute:e.minute,extra:e.extra,teamSide:side,
        scorerName:people.get(e.playerId??'')??(side==='home'?match.homeShort:match.awayShort),
        scoreAfter:{home:f.homeGoals??0,away:f.awayGoals??0},frames:this.snapshot(),
        action:e.type==='chance'?'Chance criada':e.type==='save'?'Defesa':'Disputa de bola'});
      if(this.analysis.length>16)this.analysis.splice(4,1);
    }
    if(e.type!=='goal'||e.varOutcome==='anulado')continue;
    const side=e.teamId===match.homeClubId?'home':e.teamId===match.awayClubId?'away':null;if(!side)continue;
    this.goals.push({id:`${match.fixtureId}:${j}`,eventIndex:j,minute:e.minute,extra:e.extra,teamSide:side,scorerId:e.playerId,scorerName:e.ownGoalBy?(people.get(e.ownGoalBy)??'Gol')+' (contra)':people.get(e.playerId??'')??'Autor não registrado',assisterId:e.assistPlayerId,assisterName:people.get(e.assistPlayerId??''),finishType:e.finishType,scoreAfter:e.scoreAfter??{home:f.homeGoals??match.homeGoals,away:f.awayGoals??match.awayGoals},frames:this.snapshot()});
   }
   this.seenEvents=Math.max(this.seenEvents,until);
  }
 }
 preview(match: LiveMatchState) {
  const copy = new GoalReplayArchive();
  copy.ring = this.ring.slice();
  copy.cursor = this.cursor;
  copy.size = this.size;
  copy.seenEvents = this.seenEvents;
  copy.goals.push(...this.goals);
  copy.ingest(match);
  return copy.goals;
 }
 clear(){this.tactical.length=0;this.ring=[];this.size=0;this.cursor=0;this.seenEvents=0;this.goals.length=0;this.analysis.length=0;}
}
