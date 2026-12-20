import {queueMoment} from './moments';
import type {GameSave,Player} from './types';
import type {CareerScene} from './careerScenes';
import {calendarDays} from './clubWeek';
import {ROLES} from './roles';

export const clubTitles={
  debut:'A camisa grande',freeKick:'Luz acesa no CT',lunch:'Um lugar à mesa',
  clearance:'Sem o colete',key:'A chave do armário'
};
export type ClubKind=keyof typeof clubTitles;
function portrait({name,region,faceSeed,isNewgen,shirtNumber}:Player){
  return {name,region,faceSeed,isNewgen,shirtNumber};
}

// Observa transições já confirmadas. Nenhuma cena decide escalação, recuperação ou bônus.
export function observeClubStories(prev:GameSave,next:GameSave){
  if(prev.id!==next.id||prev.userClubId!==next.userClubId||prev.seasonYear!==next.seasonYear)return;
  const club=next.clubs.find(c=>c.id===next.userClubId);
  const old=prev.clubs.find(c=>c.id===prev.userClubId);
  if(!club||!old)return;
  const byId=new Map(club.players.map(p=>[p.id,p]));
  const before=new Map(old.players.map(p=>[p.id,p]));
  const stamp=club.id+'/'+next.seasonYear;
  const seen=new Set(next.clubStoryLog?.stamp===stamp?next.clubStoryLog.seen:[]);
  const emit=(kind:ClubKind,player:Player,partner?:Player,detail?:string,unique=player.id)=>{
    const key=kind+'/'+unique;
    if(seen.has(key))return;
    seen.add(key);
    next.clubStoryLog={stamp,seen:[...seen]};

    const scene:CareerScene={id:stamp+'/'+key,kind,otherId:club.id,date:next.currentDateIso,
      player:portrait(player),partner:partner&&portrait(partner),detail};
    queueMoment(next,scene);
  };
  const extra=club.extraSpecialistSession;
  if(extra?.focus==='faltas'&&extra.playerIds.length===2&&extra.dateIso!==old.extraSpecialistSession?.dateIso){
    const [a,b]=extra.playerIds.map(id=>byId.get(id));
    if(a&&b)emit('freeKick',a,b,'Carga atual de '+a.name+' · '+Math.round(a.trainingLoad??0)+'/100','first');
  }
  for(const p of club.players){
    const prior=before.get(p.id);
    if(!prior)continue;
    const med=prior.medical;
    if(med&&calendarDays(med.started,med.expected)>=14&&p.injuryDays===0&&
      (!p.medical||p.medical.plan==='liberado')&&(prior.injuryDays>0||med.plan!=='liberado')){
      emit('clearance',p,undefined,'Ritmo de jogo · '+Math.round(p.matchSharpness??83)+'%',p.id+med.started);
    }
    if(prior.stats.jogos===0&&p.stats.jogos===1&&p.age<=21&&((p.academyClubId??p.promotedAtClub)===club.id||(!p.academyClubId&&!p.promotedAtClub&&p.isNewgen&&!p.formerClubIds?.length))&&
      !p.careerHistory?.some(row=>row.jogos>0)){
      const atHome=[...next.fixtures,...next.cupFixtures,...next.continentalFixtures??[]].some(f=>
        f.homeClubId===club.id&&f.played&&f.dateIso===next.currentDateIso&&f.ratings?.[p.id]!=null);
      if(atHome)emit('debut',p,undefined,(p.stats.minutes??0)+' min em campo');
    }
  }
  const previousKeeper=old.tactic.slots.find(slot=>slot.macroHint==='GOL')?.playerId;
  const starter=club.tactic.slots.find(slot=>slot.macroHint==='GOL')?.playerId;
  for(const group of next.mentoringGroups){
    const mentor=byId.get(group.mentorId);
    if(!mentor||mentor.age<24||group.menteeIds.length>3)continue;
    for(const id of group.menteeIds){
      const kid=byId.get(id);
      if(!kid||kid.id===mentor.id)continue;
      const joined=!prev.mentoringGroups.some(g=>g.mentorId===mentor.id&&g.menteeIds.includes(id));
      if(joined&&kid.promotedAtClub===club.id)emit('lunch',kid,mentor,ROLES[group.focusRole??kid.naturalRole]?.name);
      if(mentor.mentorRole&&mentor.age>=30&&mentor.macroPosition==='GOL'&&kid.macroPosition==='GOL'&&
        previousKeeper===mentor.id&&starter===kid.id&&mentor.injuryDays===0&&kid.injuryDays===0)
        emit('key',kid,mentor);
    }
  }
}
