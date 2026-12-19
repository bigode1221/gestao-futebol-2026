import { matchAttributes } from './matchSkills';
import { fatiguePenalty } from './fitness';
import type {Club,GameSave,Player,PlayerAttributes} from './types';
import type {LiveMatchState} from './matchEngine';
export interface ConfidenceEntry {id:string;round:number;year:number;reason:string;board:number;fans:number;}
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export const pct=(n:number)=>Math.round(clamp(Number.isFinite(n)?n:70,0,100));
export function recordConfidence(s:GameSave,id:string,reason:string,board:number,fans:number){
 if((s.confidenceHistory??[]).some(e=>e.id===id))return;
 const beforeB=s.boardConfidence,beforeF=s.fanConfidence;
 s.boardConfidence=pct(beforeB+board);s.fanConfidence=pct(beforeF+fans);
 const b=s.boardConfidence-beforeB,f=s.fanConfidence-beforeF;
 if(b||f)s.confidenceHistory=[{id,round:s.currentRound,year:s.seasonYear,reason,board:b,fans:f},...(s.confidenceHistory??[])].slice(0,80);
}
export function matchConfidence(s:GameSave,club:Club,opponent:Club,m:LiveMatchState,won:boolean,draw:boolean,derby:boolean){
 const home=m.homeClubId===club.id,gf=home?m.homeGoals:m.awayGoals,ga=home?m.awayGoals:m.homeGoals;
 const a=home?m.homeStats:m.awayStats,b=home?m.awayStats:m.homeStats;
 const strength=(c:Club)=>c.players.filter(p=>c.tactic.slots.some(sl=>sl.playerId===p.id)).reduce((sum,p,_,arr)=>sum+p.overall/arr.length,0);
 const expectation=clamp((strength(club)-strength(opponent))/18+(home?.12:-.12),-.75,.75);
 const outcome=won?1:draw?0:-1, surprise=outcome-expectation;
 const margin=clamp(gf-ga,-3,3),performance=clamp((a.xg-b.xg)*.8,-1.5,1.5);
 let board=clamp(3.3*surprise+.6*margin+.5*performance,-7,7),fans=clamp(4.1*surprise+.8*margin+.7*performance,-9,9);
 if(derby){board*=1.22;fans*=1.4;}
 if(m.competition==='cup'){board*=1.15;fans*=1.15;}
 recordConfidence(s,`match-${m.fixtureId}`,'Resultado, expectativa, desempenho e contexto',Math.round(clamp(board,-10,10)),Math.round(clamp(fans,-12,12)));
 // Substitution outcome: only observed score swing plus player's actual contribution, no automatic penalty for a change of formation.
 const changes=m.events.filter(e=>e.type==='sub'&&e.teamId===club.id&&e.substitution);
 if(changes.length){let sum=0;for(const e of changes){const sub=e.substitution!;const rating=(home?m.homeRatings:m.awayRatings)[e.playerId??'']??6.5;const minutes=(m.spatial?.playerSeconds?.[e.playerId??'']??0)/18;const contributions=m.events.filter(x=>x.minute>=e.minute&&x.teamId===club.id&&x.type==='goal'&&(x.playerId===e.playerId||x.assistPlayerId===e.playerId)).length;
 if(minutes>=12){const swing=(gf-ga)-sub.scoreDiff;sum+=clamp((rating-6.5)*.65+contributions*.85+(swing<0&&rating<6.1?-.6:0),-1.5,1.5);}}
 const delta=Math.round(clamp(sum,-2,2));recordConfidence(s,`subs-${m.fixtureId}`,'Impacto observado das substituições (nota e participação)',delta,delta);}
}
export function observeAction(prev:GameSave,next:GameSave):GameSave{
 if(prev.id!==next.id||prev.userClubId!==next.userClubId||prev.seasonYear!==next.seasonYear)return next;
 const prior=new Set((prev.confidenceHistory??[]).map(e=>e.id));
 const newly=(next.confidenceHistory??[]).filter(e=>!prior.has(e.id));
 const netB=next.boardConfidence-prev.boardConfidence-newly.reduce((n,e)=>n+e.board,0),netF=next.fanConfidence-prev.fanConfidence-newly.reduce((n,e)=>n+e.fans,0);
 // Preserve existing domain effects (press, negotiations, promises, ticket prices, probation); log only residual, never charge twice.
 if(!netB&&!netF)return next;
 const reason=prev.needsBoardMeeting&&!next.needsBoardMeeting?'Negociação com a diretoria':next.pressConferences.some(p=>p.answered&&!prev.pressConferences.some(q=>q.id===p.id&&q.answered))?'Declaração à imprensa':next.currentRound!==prev.currentRound||newly.length?'Outros efeitos da rodada (bilheteria, coletiva, metas)':'Decisão de gestão / confiança';
 const id=`action-${next.seasonYear}-${next.currentRound}-${(next.confidenceHistory?.[0]?.id??'start').slice(0,45)}-${next.boardConfidence}-${next.fanConfidence}`;
 if((next.confidenceHistory??[]).some(e=>e.id===id))return next;
 return {...next,confidenceHistory:[{id,year:next.seasonYear,round:next.currentRound,reason,board:netB,fans:netF},...(next.confidenceHistory??[])].slice(0,80)};
}
export function crisisSource(s:GameSave):'Torcida Organizada'|'Diretoria'{return s.fanConfidence<32?'Torcida Organizada':'Diretoria';}
export function checkCrisis(s:GameSave){if(s.lastEmergency?.clubId===s.userClubId&&s.lastEmergency.year===s.seasonYear&&s.currentRound<=s.lastEmergency.round+4)return;if(s.currentRound<3||s.firedFromClubName||s.needsBoardMeeting||s.emergencyChallenge?.active||s.needsEmergencyMeeting)return;if(s.fanConfidence<32||s.boardConfidence<30)s.needsEmergencyMeeting=true;}
// Separate physical execution from psychological state. All outputs bounded and no random changes to base attributes.
export function executionFactor(p:Player,stamina:number,mental=true){const fitness=clamp(stamina,0,100)/100;const composure=clamp((p.matchConfidence??p.morale??70)-70,-70,30)/100;const sharpness=(p.matchSharpness??83)-83;const resilience=(p.hidden.pressao-10)/100;return clamp((.76+.24*fitness)*(mental?1+composure*.10+resilience*.12+sharpness*.0014+((p.morale??70)-70)*.0008+((p.intimacy??70)-70)*.00035:1),.70,1.07);}
export function effectiveAttribute(p:Player,key:keyof PlayerAttributes,stamina:number){return clamp((p.attributes[key]??matchAttributes(p.attributes)[key as keyof ReturnType<typeof matchAttributes>]??12)*(['velocidade','drible','passe','finalizacao','cruzamento','jogoComPes'].includes(key)?fatiguePenalty(stamina):1)*executionFactor(p,stamina,!['velocidade','resistencia','forca','impulsao'].includes(key)),1,20);}
export function updatePlayerConfidence(p:Player,rating:number,played:boolean,won:boolean,lost:boolean,disappointed:boolean){const old=p.matchConfidence??p.morale;const delta=played?clamp((rating-6.5)*1.8+(won?1:lost?-1:0),-4,4):disappointed?-1:0;p.matchConfidence=pct(old+delta+(70-old)*.035);}
