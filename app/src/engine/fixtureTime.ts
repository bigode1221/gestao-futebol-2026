import type {Fixture} from './types';

export type CampusLight = 'day'|'dusk'|'night';
const validTime=(v:unknown):v is string=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
function hash(s:string){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;}
/** Local fictional kickoff time. Never derived from device clock or unseeded random. */
export function fixtureKickoff(f:Pick<Fixture,'id'|'competition'|'homeClubId'|'awayClubId'|'dateIso'|'kickoffTime'>):string{
 if(validTime(f.kickoffTime))return f.kickoffTime;
 const options=f.competition==='cup'?['16:00','18:00','19:30','20:30','21:30']:['11:00','16:00','16:00','17:30','18:00','19:30','20:30','21:30'];
 return options[hash(`${f.id}:${f.dateIso}:${f.homeClubId}:${f.awayClubId}`)%options.length];
}
export function assignFixtureTimes(fixtures:Fixture[]):Fixture[]{return fixtures.map(f=>({...f,kickoffTime:fixtureKickoff(f)}));}
export function kickoffLight(time:string):CampusLight{if(!validTime(time))return 'day';const [h,m]=time.split(':').map(Number);const n=h*60+m;return n>=19*60||n<6*60?'night':n>=17*60+30?'dusk':'day';}
/** Calendar advances by round, not by hour. Preview the pending home match of the current round only. */
export function campusMatchContext(f:Fixture|null|undefined,clubId:string,round:number){
 const matchday=!!f&&!f.played&&f.homeClubId===clubId&&f.round===round;
 const time=matchday&&f?fixtureKickoff(f):null;
 return {matchday,light:time?kickoffLight(time):'day' as CampusLight,time,date:matchday&&f?f.dateIso:null};
}
