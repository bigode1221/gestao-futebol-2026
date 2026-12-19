import type { CutsceneSoundKind } from './audio';
import type { ActorClip } from './rig';
export type CutsceneId='board_arrival'|'press_arrival'|'board_departure'|'club_presentation'|'coach_dismissal'|'season_celebration'|'season_crisis'|'ambient_vignette'|'supporters_meeting';
export type CutsceneMode='completas'|'reduzidas'|'desligadas';
export interface SceneContext {
 eventId?:string; meetingOutcome?:'agreement'|'tension'|'neutral'; departureReason?:'dismissed'|'contract_end';
 achievement?:'title'|'promotion'|'both'; crisisReason?:'relegation'|'crisis'; mood?:'confident'|'neutral'|'pressured';
 supportersTone?:'firm'|'dialogue'; supportersLocation?:'training'|'office'; vignette?:'blink'|'wave'|'sigh'|'glance';
}
export interface CutsceneStageConfig {id:CutsceneId;title:string;durationMs:number;variant:string;isShort:boolean;actors:{coachStartX:number;coachEndX:number;coachFacing:1|-1;presidentPresent:boolean;presidentX:number};soundCueAtMs:Array<{at:number;sound:CutsceneSoundKind}>;getCoachClipAt:(ms:number)=>{clip:ActorClip;x:number};getPresidentClipAt:(ms:number)=>{clip:ActorClip;x:number};getCameraZoomAt:(ms:number)=>number;hasFlashAt?:(ms:number)=>boolean;context?:SceneContext;seed?:number;}
export type Shot='entry'|'greeting'|'meeting'|'press'|'reaction'|'action'|'exit'|'hero'|'object'|'door'|'ambient'|'reverse';
export const DURATIONS:Record<CutsceneId,readonly[number,number]>={board_arrival:[4600,1450],press_arrival:[3800,1400],board_departure:[3000,1200],club_presentation:[5000,1800],coach_dismissal:[5000,1600],season_celebration:[4800,1800],season_crisis:[3000,1200],ambient_vignette:[1100,900],supporters_meeting:[3800,1400]};
export function shotAt(id:CutsceneId,short:boolean,ms:number):Shot{
 switch(id){
 case 'board_arrival':return short?(ms<790?'greeting':'meeting'):(ms<1250?'entry':ms<3050?'greeting':'meeting');
 case 'press_arrival':return !short&&ms<1180?'entry':'press';
 case 'board_departure':return short?(ms<830?'action':'exit'):(ms<650?'reaction':ms<1350?'action':ms<2250?'greeting':'exit');
 case 'club_presentation':return short?'hero':ms<850?'entry':ms<1650?'action':ms<3300?'hero':ms<4250?'object':'hero';
 case 'coach_dismissal':return short?'exit':ms<1000?'reaction':ms<2100?'action':ms<4400?'exit':'door';
 case 'season_celebration':return short?'hero':ms<850?'reaction':ms<1650?'action':ms<3150?'hero':ms<4100?'reverse':'hero';
 case 'season_crisis':return ms<(short?1200:1700)?'reaction':'reverse';
 case 'ambient_vignette':return 'ambient';
 case 'supporters_meeting':return short?(ms<700?'action':'reverse'):ms<800?'entry':ms<1650?'action':ms<2650?'reverse':'meeting';
 }
}
export const hashSeed=(str:string)=>{let n=2166136261;for(let i=0;i<str.length;i++)n=Math.imul(n^str.charCodeAt(i),16777619);return n>>>0;};
export const smooth=(v:number)=>{const s=Math.max(0,Math.min(1,v));return s*s*(3-2*s);};
export function gripAt(t:number,a:number,b:number,c:number,d:number){return {reach:smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c))),locked:t>=b&&t<=c,shake:t>=b&&t<=c?Math.sin((t-b)/1000*Math.PI*3.8)*4*Math.sin(Math.PI*(t-b)/(c-b)):0};}
export function greetingAt(short:boolean,ms:number){return short?gripAt(ms,85,220,550,740):gripAt(ms-1250,140,480,1250,1680);}
export function buildCutsceneConfig(p:{id:CutsceneId;mode:CutsceneMode;seenCount:number;seasonYear:number;round:number;isImportantPress?:boolean;boardConfidence:number;saveId:string;context?:SceneContext}):CutsceneStageConfig|null{
 if(p.mode==='desligadas')return null;
 const id=p.id,context={...p.context};
 // Never manufacture a result. Only the game may confirm these events.
 if(id==='board_departure'&&(!context.meetingOutcome||context.meetingOutcome==='neutral'))return null;
 if(id==='season_celebration'&&!context.achievement)return null;
 if(id==='season_crisis'&&!context.crisisReason)return null;
 const unique=['club_presentation','coach_dismissal','season_celebration'].includes(id);
 const full=p.mode==='completas'&&(unique||p.seenCount===0||(id==='board_arrival'&&p.seasonYear%3===0)||(id==='press_arrival'&&!!p.isImportantPress));
 const isShort=!full,durationMs=DURATIONS[id][full?0:1];
 const mood=context.mood??(id==='board_arrival'?(p.boardConfidence<40?'pressured':p.boardConfidence>=75?'confident':'neutral'):'neutral');context.mood=mood;
 const titles:Record<CutsceneId,string>={board_arrival:'Sala da Presidência',press_arrival:'Coletiva de Imprensa',board_departure:'Fim da reunião',club_presentation:'Apresentação ao clube',coach_dismissal:context.departureReason==='contract_end'?'Despedida do clube':'Demissão',season_celebration:context.achievement==='promotion'?'Acesso confirmado':context.achievement==='both'?'Título e acesso':'Campeão',season_crisis:context.crisisReason==='crisis'?'Momento de crise':'Rebaixamento',ambient_vignette:'',supporters_meeting:context.supportersLocation==='training'?'Cobrança no centro de treinamento':'Reunião de emergência'};
 const variant=context.meetingOutcome??context.achievement??context.departureReason??context.crisisReason??context.supportersTone??context.vignette??mood;
 const cues:Array<{at:number;sound:CutsceneSoundKind}>=[];
 const add=(sound:CutsceneSoundKind,...times:number[])=>times.forEach(at=>{if(at<durationMs)cues.push({at,sound});});
 switch(id){
 case 'board_arrival':if(full)add('footstep',200,580,960);add('handshake',full?1730:220);add('chair',full?3290:920);break;
 case 'press_arrival':if(full){add('footstep',200,580,960);add('chair',1400);}add('flash',...(full?[1810,2670,3260]:[330,1000]));add('murmur',full?3150:1100);break;
 case 'board_departure':if(context.meetingOutcome==='agreement')add('handshake',full?1590:240);else add('impact',full?940:350);if(full)add('chair',750);add('footstep',full?2450:970);break;
 case 'club_presentation':if(full)add('footstep',250,650);add('cloth',full?1800:320);add('flash',...(full?[2400,3500,4350]:[780,1370]));add('cheer',full?2800:900);break;
 case 'coach_dismissal':if(full)add('cloth',1350);add('footstep',...(full?[2280,2670,3060,3450,3840]:[380,760,1140]));if(full)add('door',4520);break;
 case 'season_celebration':add('cloth',full?1750:220);add('cheer',full?2300:680);break;
 case 'season_crisis':break;
 case 'ambient_vignette':break;
 case 'supporters_meeting':if(full)add('footstep',250,630);add('murmur',full?1050:230);if(full)add('cloth',2950);break;
 }
 const hasPresident=id==='board_arrival'||id==='board_departure'||id==='club_presentation'||id==='season_celebration';
 return {id,title:titles[id],durationMs,variant,isShort,context,seed:hashSeed(`${p.saveId}:${context.eventId??`${p.seasonYear}:${p.round}`}:${id}`),actors:{coachStartX:.5,coachEndX:.5,coachFacing:1,presidentPresent:hasPresident,presidentX:.65},soundCueAtMs:cues.sort((a,b)=>a.at-b.at),getCoachClipAt:ms=>{const shot=shotAt(id,isShort,ms);return {clip:shot==='entry'||shot==='exit'?'walk':shot==='greeting'?'handshake':shot==='meeting'||shot==='press'?'sit':'idle',x:.5};},getPresidentClipAt:ms=>({clip:shotAt(id,isShort,ms)==='greeting'?'handshake':'idle',x:.65}),getCameraZoomAt:()=>1,hasFlashAt:ms=>cues.some(q=>q.sound==='flash'&&Math.abs(q.at-ms)<70)};
}
