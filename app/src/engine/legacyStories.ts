import {queueMoment} from './moments';
import type {Club,Fixture,GameSave,Player} from './types';
import type {CareerScene} from './careerScenes';
import type {LiveMatchState} from './matchEngine';
import {resolveOnPitchCaptain} from './mentoring';

export const legacyTitles={door:'A outra porta',benches:'Dois bancos',photo:'A foto que faltava',generation:'Troca de geração',roof:'O teto da cidade'};
export type LegacyKind=keyof typeof legacyTitles;
export function portrait({name,region,faceSeed,isNewgen,shirtNumber}:Player){
  return {name,region,faceSeed,isNewgen,shirtNumber};
}
function show(s:GameSave,kind:LegacyKind,key:string,date:string,data:Partial<CareerScene>){
  const id=[s.userClubId,kind,key].join('/');
  if(s.legacySeen?.includes(id))return;
  s.legacySeen=[...s.legacySeen??[],id].slice(-96);
  const event:CareerScene={otherId:s.userClubId,...data,id,kind,date};
  queueMoment(s,event);
  return event;
}

export function formerAssistant(s:GameSave|undefined,opponent:Club){
  return s?.careerMemory?.formerAssistants.find(a=>a.currentClubId===opponent.id&&a.name===opponent.manager.name);
}
export function knowsScheme(s:GameSave|undefined,observer:Club,target:Club){
  if(!s||target.id!==s.userClubId)return false;
  const former=formerAssistant(s,observer);
  const last=target.tacticalMemory?.recentPatterns.filter(p=>p.coverage!=='resumo'&&p.dateIso<=s.currentDateIso).at(-1);
  return !!former&&(!last||(former.formation===last.formation&&(!last.passingDirectness||former.directness===last.passingDirectness)));
}

// Antes da preparação, inclusive na simulação rápida. Só substitui as listas da cópia.
export function beforeLegacyGame(save:GameSave,f:Fixture){
  const s={...save},club=s.clubs.find(c=>c.id===s.userClubId);
  if(!club||f.played||![f.homeClubId,f.awayClubId].includes(club.id))return save;
  const rival=s.clubs.find(c=>c.id===(club.id===f.homeClubId?f.awayClubId:f.homeClubId));
  if(!rival)return save;
  const previous=s.careerMemory?.stints.find(st=>st.clubId===rival.id);
  const shared={coach:s.managerAvatar,otherId:rival.id};
  if(f.homeClubId===rival.id&&f.continentalStage!=='Final'&&previous?.exitReason==='dismissed'){
    show(s,'door',rival.id+'/'+previous.endYear,f.dateIso,{...shared,detail:previous.dismissalGoal});
  }
  const former=formerAssistant(s,rival);
  if(former&&(f.isDerby||club.rivalClubIds.includes(rival.id)||rival.rivalClubIds.includes(club.id))){
    show(s,'benches',rival.id+'/'+former.leftYear,f.dateIso,{...shared,detail:former.name,
      notes:[former.formation??'',club.tactic.formation],count:Number(knowsScheme(s,rival,club))});
  }
  return s.legacySeen===save.legacySeen?save:s;
}

export function generationStory(s:GameSave,c:Club){
  const links=s.mentorshipLinks?.filter(l=>l.clubId===c.id&&l.sessions>=2)??[];
  const academy=(p:Player)=>p.academyClubId===c.id||p.promotedAtClub===c.id;
  for(const second of links){
    const first=links.find(l=>l.menteeId===second.mentorId&&l.mentorId!==second.menteeId&&l.startYear<second.startYear);
    if(!first)continue;
    const mentor=c.players.find(p=>p.id===second.mentorId),kid=c.players.find(p=>p.id===second.menteeId);
    if(!mentor||!kid||!academy(mentor)||!academy(kid)||kid.age>22||mentor.age<=kid.age)continue;
    if(!mentor.careerHistory?.some(h=>h.clubId===c.id&&h.year<s.seasonYear&&h.jogos>0))continue;
    if(show(s,'generation',second.id,s.currentDateIso,{player:portrait(mentor),partner:portrait(kid),
      detail:first.mentorName,notes:[String(first.startYear),String(second.startYear)]}))break;
  }
}

export function leagueSecured(rows:{clubId:string;points:number;played:number}[],clubId:string,rounds:number){
  const [leader,...others]=rows;
  return leader?.clubId===clubId&&others.every(r=>r.played===rounds||leader.points>r.points+3*(rounds-r.played));
}

export function afterLegacyGame(s:GameSave,c:Club,f:Fixture,m:LiveMatchState,wonLeagueHere:boolean){
  const home=f.homeClubId===c.id;
  const final=f.cupStage==='Final'||f.continentalStage==='Final';
  if(!final&&!wonLeagueHere)return;
  const tactic=home?m.homeTactic:m.awayTactic,sent=home?m.homeSentOff:m.awaySentOff;
  const players=home?m.homePlayers:m.awayPlayers;
  const captain=resolveOnPitchCaptain(tactic,players,sent);
  if(!captain)return;
  const competition=final?(f.competition==='cup'?'Copa Nacional':f.continentalTier==='sul_americana'?'Copa Sul-Continental':'Copa Libertadores Continental'):
    c.division==='C'?'Série C':c.division==='B'?'Série B':s.leagueName;
  const museum=s.careerMemory?.museum??[];
  const trophy=museum.find(x=>x.clubId===c.id&&x.year===s.seasonYear&&x.competition===competition);
  const key=s.seasonYear+'/'+competition;
  if(final&&trophy){
    const previous=museum.find(x=>x.clubId===c.id&&x.year<s.seasonYear&&!x.won&&x.competition===competition);
    if(previous){
      trophy.returnees=previous.lineup.filter(p=>c.players.some(q=>q.id===p.playerId)).map(p=>p.name);
      trophy.photoYear=previous.year;
    }
    if(!trophy.won){
      const ids=tactic.slots.flatMap(slot=>slot.playerId&&!sent.includes(slot.playerId)?[slot.playerId]:[]);
      const roster=[captain,...players.filter(p=>p.id!==captain.id&&ids.includes(p.id))].map(portrait);
      if(roster.length>=2){
        trophy.photo=show(s,'photo',key,f.dateIso,{player:roster[0],partner:roster.at(-1),roster,detail:competition,notes:[trophy.score??'']});
      }
    }
  }
  if(home&&f.continentalStage!=='Final'&&(wonLeagueHere||trophy?.won)){
    show(s,'roof',key,f.dateIso,{player:portrait(captain),detail:competition,notes:[trophy?.score??'']});
  }
}
