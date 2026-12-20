import {queueMoment} from './moments';
import type {GameSave,Player} from './types';
import type {CareerScene} from './careerScenes';

export const marketTitles={
  photographer:'O fotógrafo espera',successor:'O mesmo número',oldShirt:'A camisa antiga'
};
export type MarketKind=keyof typeof marketTitles;
export type ShirtRecord={id:string;name:string;number:number;clubId:string;goals?:number;exit?:string;reaction?:string};

export function observeMarketStories(prev:GameSave,next:GameSave){
  const club=next.clubs.find(c=>c.id===next.userClubId);
  const old=prev.clubs.find(c=>c.id===next.userClubId);
  if(!club||!old||prev.id!==next.id||prev.userClubId!==next.userClubId||prev.seasonYear!==next.seasonYear)return;
  const prior=new Map(old.players.map(p=>[p.id,p]));
  const roster=new Map(club.players.map(p=>[p.id,p]));
  const emit=(kind:MarketKind,p:Player,extra:Partial<CareerScene>={})=>{

    const id=[club.id,next.seasonYear,kind,p.id,...(kind==='oldShirt'?[extra.notes?.[1],extra.detail]:[])].join('/');
    const seen=next.marketSceneIds??[];
    if(seen.includes(id))return;
    next.marketSceneIds=[...seen,id].slice(-80);
    const {name,region,faceSeed,isNewgen,shirtNumber}=p;
    queueMoment(next,{otherId:club.id,date:next.currentDateIso,...extra,kind,id,
      player:{name,region,faceSeed,isNewgen,shirtNumber}});
  };
  // Guardar o número antes que a numeração do destino seja aplicada.
  for(const p of old.players){
    if(!p.shirtNumber||roster.get(p.id)?.shirtNumber===p.shirtNumber)continue;
    const record={id:p.id,name:p.name,number:p.shirtNumber,clubId:club.id,goals:p.stats.gols,
      exit:roster.has(p.id)?undefined:p.transferListed?'foi colocado à venda':p.minutesDeal?.outcome==='quebrada'?'saiu após uma promessa quebrada':'teve a saída negociada'};
    next.shirtArchive=[...(next.shirtArchive??[]).filter(r=>r.id!==p.id||r.clubId!==club.id),record].slice(-64);
  }
  const archive=(next.shirtArchive??[]).filter(r=>r.clubId===club.id);
  for(const player of club.players){
    const before=prior.get(player.id);
    if(!before){
      const arrived=prev.clubs.some(c=>c.id!==club.id&&c.players.some(p=>p.id===player.id))||
        prev.freeAgents?.some(p=>p.id===player.id)||
        prev.world?.foreignClubs.some(c=>c.players.some(p=>p.id===player.id));
      if(arrived)emit('photographer',player);
    }
    if(player.shirtNumber===9&&before?.shirtNumber!==9){
      const previous=archive.filter(r=>r.number===9).at(-1);
      if(previous&&previous.id!==player.id)emit('successor',player,{missing:previous.name});
    }
  }
  const homeGames=(s:GameSave)=>[...s.fixtures,...s.cupFixtures,...s.continentalFixtures??[]]
    .filter(f=>f.played&&f.homeClubId===club.id&&f.continentalStage!=='Final');
  const done=new Set(homeGames(prev).map(f=>f.id));
  for(const game of homeGames(next)){
    if(done.has(game.id))continue;
    const rival=next.clubs.find(c=>c.id===game.awayClubId);
    if(!rival)continue;
    const ex=rival.players.find(p=>p.formerClubIds?.includes(club.id)&&game.ratings?.[p.id]!=null);
    if(!ex)continue;
    const shirt=archive.find(r=>r.id===ex.id),nextNine=club.players.find(p=>p.shirtNumber===shirt?.number);
    const goals=game.events.filter(e=>e.type==='goal'&&e.varOutcome!=='anulado');
    const scores=goals.some(e=>e.playerId===ex.id);
    const hero=nextNine&&game.homeGoals>game.awayGoals&&goals.filter(e=>e.teamId===club.id)[game.awayGoals]?.playerId===nextNine.id;
    const mood=ex.farewellMood??'neutral';
    const signature=mood+(hero?'heir':scores?'goal':'visit');
    const action=hero?nextNine!.name+' decide com a '+shirt?.number+'. O torcedor ergue o cachecol!':
      scores?(mood==='good'?ex.name+' marca, mas levanta as mãos em respeito à torcida.':
       mood==='tense'?ex.name+' marca e comemora com os visitantes, sob vaias.':ex.name+' marca e abraça os companheiros.'):
       ex.name+' reencontra a torcida '+(mood==='good'?'sob aplausos.':mood==='tense'?'entre vaias.':'com a antiga camisa na arquibancada.');
    const page=next.matchDiary?.find(x=>x.id===club.id+'/'+next.seasonYear+'/'+game.id);
    if(page&&!page.notes.some(x=>x.endsWith(action)))page.notes.push(ex.name+' '+(shirt?.exit??'mudou de clube')+'. '+action);
    if(shirt?.reaction===signature)continue;
    if(shirt)shirt.reaction=signature;
    emit('oldShirt',ex,{otherId:rival.id,count:shirt?.number,detail:mood,notes:[action,hero?'heir':scores?'goal':'visit']});
  }
}
