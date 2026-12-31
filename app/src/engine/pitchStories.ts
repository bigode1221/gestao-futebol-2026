import { attackDirection, pitchPeriod } from './pitchOrientation';
import type {CareerScene} from './careerScenes';
import type {Club,GameSave,MatchEvent,Player} from './types';
import {penaltyGroup,simulateFullMatchFast,type LiveMatchState} from './matchEngine';
import {resolveOnPitchCaptain} from './mentoring';
import {ROLES} from './roles';
import {calculateStandings} from './seasonEngine';
import {fixtureKickoff} from './fixtureTime';

export const pitchTitles={note:'A folha dobrada',bottle:'O goleiro estudou',routine:'A jogada ensaiada',band:'A braçadeira',radio:'O rádio no banco'};
export type PitchKind=keyof typeof pitchTitles;

export function pitchStory(club:Club,date:string,kind:PitchKind,player:Player,partner?:Player,detail?:string,notes?:string[]):CareerScene{
  return {kind,id:kind,otherId:club.id,date,player,partner,detail,notes};
}

// Só simula uma vez, com a mesma semente usada ao fechar a rodada.
export function finalRoundRadio(save:GameSave,id:string){
  const own=save.fixtures.find(f=>f.id===id);
  if(!own||own.competition!=='league'||own.round!==(save.clubs.length-1)*2)return;
  const games=save.fixtures.filter(f=>!f.played&&f.id!==id&&f.round===own.round&&f.dateIso===own.dateIso&&fixtureKickoff(f)===fixtureKickoff(own));
  if(!games.length)return;
  const scores=games.map(f=>({...f,played:true,homeGoals:0,awayGoals:0}));
  const goals=scores.flatMap((score,i)=>{
    const home=save.clubs.find(c=>c.id===score.homeClubId)!,away=save.clubs.find(c=>c.id===score.awayClubId)!;
    const sim=simulateFullMatchFast(games[i],structuredClone(home),structuredClone(away),{leagueClubCount:save.clubs.length});
    return sim.events.filter(e=>e.type==='goal'&&e.varOutcome!=='anulado').map(e=>({minute:e.minute,score,home,away,forHome:e.teamId===home.id}));
  }).sort((a,b)=>a.minute-b.minute);
  const prior=save.fixtures.filter(f=>f.played);
  let cursor=0;
  return (match:LiveMatchState)=>{
    const rank=()=>calculateStandings(save.clubs,[...prior,...scores,{...own,played:true,homeGoals:match.homeGoals,awayGoals:match.awayGoals}]).findIndex(row=>row.clubId===save.userClubId)+1;
    while(cursor<goals.length&&goals[cursor].minute<=match.minute){
      const {score,home,away,forHome,minute}=goals[cursor++];
      const before=rank();
      if(forHome)score.homeGoals++;else score.awayGoals++;
      const after=rank();
      if(before!==after&&minute===match.minute)return {detail:before+'º → '+after+'º',notes:[home.shortName+' '+score.homeGoals+' × '+score.awayGoals+' '+away.shortName,after<before?'subiu':'caiu']};
    }
  };
}

export function cornerStory(e:MatchEvent,club:Club,date:string){
  if(e.type!=='goal'||e.teamId!==club.id||e.varOutcome==='anulado'||!e.reason?.startsWith('corner:'))return;
  const kicker=club.players.find(p=>p.id===e.assistPlayerId),finisher=club.players.find(p=>p.id===e.playerId);
  if(kicker&&finisher)return pitchStory(club,date,'routine',kicker,finisher,e.reason.slice(7).replaceAll('_',' '));
}

export function pitchDirector(initial:LiveMatchState,club:Club,save:GameSave){
  const home=initial.homeClubId===club.id,side=home?'home':'away',date=save.currentDateIso;
  const players=home?initial.homePlayers:initial.awayPlayers;
  const captain=(m:LiveMatchState)=>resolveOnPitchCaptain(home?m.homeTactic:m.awayTactic,players,home?m.homeSentOff:m.awaySentOff);
  let leader=captain(initial),bottle=false,note=false,band=false,radio=false;
  let recipient:Player|undefined;
  let lastMinute=-1,heard:ReturnType<typeof finalRoundRadio>;
  return {
    reception(m:LiveMatchState){
      if(!recipient||recipient.id!==m.ballCarrierId)return;
      const forward=attackDirection(side,pitchPeriod(m))>0;
      const x=forward?m.ballX:100-m.ballX,y=forward?m.ballY:100-m.ballY;
      const name=recipient.name;
      recipient=undefined;
      return name+' recebeu '+(x<34?'na defesa':x<67?'no meio':'no ataque')+' · '+(y<33?'esquerda':y<67?'centro':'direita');
    },
    next(m:LiveMatchState,restart:boolean){
      if(m.needsPenalties){
        if(bottle)return;
        bottle=true;
        const keeper=penaltyGroup(m,side).gk;
        const notes=penaltyGroup(m,home?'away':'home').takers.slice(0,5).map(p=>{
          const record=club.tacticalMemory?.penaltyBook[p.id];
          return p.name.split(' ').at(-1)+'|'+(record?.taken?record.scored+'/'+record.taken:'');
        });
        return pitchStory(club,date,'bottle',keeper,undefined,undefined,notes);
      }
      const tactic=home?m.homeTactic:m.awayTactic,sent=home?m.homeSentOff:m.awaySentOff;
      const active=(p:Player)=>!sent.includes(p.id)&&tactic.slots.some(s=>s.playerId===p.id);
      if(!band){
        const previous=leader;
        leader=captain(m);
        if(previous&&leader&&!active(previous)&&m.events.some(e=>e.teamId===club.id&&
          (e.substitution?.outId===previous.id||e.type==='injury'&&e.playerId===previous.id))){
          band=true;
          return pitchStory(club,date,'band',previous,leader);
        }
      }
      if(!note&&restart){
        const change=m.events.find(e=>e.teamId===club.id&&e.type==='sub'&&e.playerId&&players.some(p=>p.id===e.playerId&&active(p)));
        const incoming=players.find(p=>p.id===change?.playerId);
        if(incoming){
          const slot=tactic.slots.filter(s=>s.macroHint==='MEI'&&s.playerId&&s.playerId!==incoming.id&&!sent.includes(s.playerId)).sort((a,b)=>b.y-a.y)[0];
          recipient=players.find(p=>p.id===slot?.playerId);
          if(recipient){
            note=true;
            return pitchStory(club,date,'note',incoming,recipient,ROLES[slot.roleId].name);
          }
        }
      }
      if(!radio&&m.minute!==lastMinute){
        if(lastMinute<0)heard=finalRoundRadio(save,m.fixtureId);
        lastMinute=m.minute;
        const update=heard?.(m);
        if(update){
          radio=true;
          return pitchStory(club,date,'radio',players.find(p=>!active(p))??players[0],leader??undefined,update.detail,update.notes);
        }
      }
    }
  };
}
