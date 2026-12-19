import type {GameSave,Player} from './types';
import type {CareerScene} from './careerScenes';

export const marketTitles={
  photographer:'O fotógrafo espera',successor:'O mesmo número',oldShirt:'A camisa antiga'
};
export type MarketKind=keyof typeof marketTitles;
export type ShirtRecord={id:string;name:string;number:number;clubId:string};

export function observeMarketStories(prev:GameSave,next:GameSave){
  const club=next.clubs.find(c=>c.id===next.userClubId);
  const old=prev.clubs.find(c=>c.id===next.userClubId);
  if(!club||!old||prev.id!==next.id||prev.userClubId!==next.userClubId||prev.seasonYear!==next.seasonYear)return;
  const prior=new Map(old.players.map(p=>[p.id,p]));
  const roster=new Map(club.players.map(p=>[p.id,p]));
  const emit=(kind:MarketKind,p:Player,extra:Partial<CareerScene>={})=>{
    if(next.cutsceneMode==='desligadas')return;
    const id=[club.id,next.seasonYear,kind,p.id].join('/');
    const seen=next.marketSceneIds??[];
    if(seen.includes(id))return;
    next.marketSceneIds=[...seen,id].slice(-80);
    const {name,region,faceSeed,isNewgen,shirtNumber}=p;
    next.stories=[...next.stories??[],{otherId:club.id,date:next.currentDateIso,...extra,kind,id,
      player:{name,region,faceSeed,isNewgen,shirtNumber}}];
  };
  // Guardar o número antes que a numeração do destino seja aplicada.
  for(const p of old.players){
    if(!p.shirtNumber||roster.get(p.id)?.shirtNumber===p.shirtNumber)continue;
    const record={id:p.id,name:p.name,number:p.shirtNumber,clubId:club.id};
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
    if(ex)emit('oldShirt',ex,{otherId:rival.id,count:archive.find(r=>r.id===ex.id)?.number,detail:ex.farewellMood??'neutral'});
  }
}
