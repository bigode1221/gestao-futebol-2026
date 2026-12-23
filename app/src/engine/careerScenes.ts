import {availableCash} from './transferMarket';
import {queueMoment} from './moments';
import {simulateSectorAttendance} from './sectorAttendance';
import type {Club, Fixture, GameSave, Player} from './types';
import {hashSeed} from './cutscene/scenes';
import {recordMoney} from './phase2Finance';
import {addDays,canBeSelected,travelLoad} from './clubWeek';
import {suspended} from './phase2Match';

export type TravelKind='bus'|'airport'|'partner'|'bag'|'plaza';
export type CareerScene = {
  partner?: Pick<Player,'name'|'region'|'faceSeed'|'isNewgen'|'shirtNumber'>;
  keeper?:CareerScene['player'];
  detail?:string; notes?:string[];
  disturbedId?:string; count?:number; total?:number; missing?:string; returnDate?:string;
  stand?:import('./stadiumStories').StadiumData;
  coach?:import('./types').AvatarConfig;
  roster?:NonNullable<CareerScene['player']>[];
  kind:'gala'|'boots'|'circle'|'rematch'|import('./legacyStories').LegacyKind|import('./stadiumStories').StadiumKind|import('./pitchStories').PitchKind|'signed'|'farewell'|'fireworks'|TravelKind|import('./clubStories').ClubKind|import('./marketStories').MarketKind; id:string; otherId:string;
  player?:Pick<Player,'name'|'region'|'faceSeed'|'isNewgen'|'shirtNumber'>;
  season?:Pick<Player['stats'],'jogos'|'gols'|'assistencias'>;
  date:string;
};
export type Trip = {fixtureId:string; hostId:string; risk:number; hotel?:'central'|'reserved'|'partner'; disturbed?:string[]; response?:'rest'|'train'};

export function planTrip(s:GameSave,f:Fixture) {
  if(f.awayClubId!==s.userClubId || addDays(f.dateIso,-1)!==s.currentDateIso || s.trip?.fixtureId===f.id)return;
  const club=s.clubs.find(c=>c.id===s.userClubId)!;
  const host=s.clubs.find(c=>c.id===f.homeClubId);
  if(!host||!travelLoad(club,host))return;
  const derby=f.isDerby||club.rivalClubIds.includes(host.id);
  if(!derby && f.competition!=='cup')return;
  s.trip={fixtureId:f.id,hostId:host.id,risk:derby?35:25};
  if(s.hotelPreference&&hotelCost(s.hotelPreference)<=(s.hotelLimit??s.clubs.find(c=>c.id===s.userClubId)?.delegation?.cap??80))bookHotel(s,s.hotelPreference);
}

export const hotelCost=(hotel:NonNullable<Trip['hotel']>)=>hotel==='central'?30:hotel==='reserved'?80:0;
export function bookHotel(s:GameSave,hotel:NonNullable<Trip['hotel']>) {
  const trip=s.trip;
  if(!trip||trip.hotel)return;
  const club=s.clubs.find(c=>c.id===s.userClubId)!;
  if(hotel==='partner'){
    const host=s.clubs.find(c=>c.id===trip.hostId);
    if(!host)return;
    trip.hotel=hotel;
    const date=addDays(s.currentDateIso,7);
    club.trainingGuests=[...(club.trainingGuests??[]).filter(v=>v.date>=s.currentDateIso),{guest:host.shortName,date}];
    travelScene(s,'partner',trip.fixtureId,host.id,{returnDate:date});
    return;
  }
  const cost=hotelCost(hotel)/1000;
  if(availableCash(s,club)<cost)return;
  trip.hotel=hotel;
  recordMoney(s,club,hotel==='central'?'Hotel central':'Hotel reservado',-cost,'manutencao',
    'hotel-'+s.seasonYear+'-'+trip.fixtureId);
}

export function hotelNight(s:GameSave,f:Fixture) {
  const t=s.trip;
  if(!t||t.fixtureId!==f.id||f.dateIso!==s.currentDateIso||t.hotel!=='central'||t.disturbed)return;
  const key=[s.id,s.seasonYear,f.id,t.hostId].join('/');
  if(hashSeed(key)%100>=t.risk)return;
  const club=s.clubs.find(c=>c.id===s.userClubId)!;
  const players=club.players.filter(p=>club.tactic.slots.some(slot=>slot.playerId===p.id)&&canBeSelected(p)&&!suspended(p,f.competition))
    .sort((a,b)=>hashSeed(key+a.id)-hashSeed(key+b.id)).slice(0,4);
  if(!players.length)return;
  t.disturbed=players.map(p=>p.id);
  const snapshot=({name,faceSeed,region,isNewgen,shirtNumber}:Player)=>({name,faceSeed,region,isNewgen,shirtNumber});
  queueMoment(s,{kind:'fireworks',disturbedId:players[0].id,player:snapshot(players[0]),partner:players[1]&&snapshot(players[1]),id:key,otherId:t.hostId,date:f.dateIso});
}

export function story(s:GameSave,kind:'signed'|'farewell',player:Player,otherId:string,date:string,id:string) {

  const {name,region,faceSeed,isNewgen,shirtNumber}=player;
  const {jogos,gols,assistencias}=player.stats;
  const season=kind==='farewell'?{jogos,gols,assistencias}:undefined;
  queueMoment(s,{kind,id:kind+id,otherId,date,season,player:{name,region,faceSeed,isNewgen,shirtNumber}});
}

export function farewell(s:GameSave,f:Fixture) {
  if(f.homeClubId!==s.userClubId||f.continentalStage==='Final')return;
  for(const sale of s.signedSales??[]) {
    if(sale.sellerId!==s.userClubId||sale.farewellShown)continue;
    if([...s.fixtures,...s.cupFixtures,...s.continentalFixtures??[]].some(x=>!x.played&&x.homeClubId===s.userClubId&&x.continentalStage!=='Final'&&x.dateIso<=sale.date))continue;
    const player=s.clubs.find(c=>c.id===s.userClubId)?.players.find(p=>p.id===sale.playerId);
    if(!player)continue;
    sale.farewellShown=true;
    story(s,'farewell',player,sale.buyerId,sale.date,sale.id);
  }
}

export function travelScene(s:GameSave,kind:TravelKind,fixtureId:string,otherId:string,data:Partial<CareerScene>={}){
  if(s.travelScenes?.season!==s.seasonYear || s.travelScenes.clubId!==s.userClubId)
    s.travelScenes={season:s.seasonYear,clubId:s.userClubId,seen:[]};
  const key=kind==='bus'||kind==='airport'?kind:kind+fixtureId;
  if(s.travelScenes.seen.includes(key))return;
  s.travelScenes.seen.push(key);

  const id=[s.seasonYear,s.userClubId,fixtureId,kind].join('/');
  queueMoment(s,{...data,id,kind,otherId,date:s.currentDateIso});
}

export function departureScenes(s:GameSave,f:Fixture,club:Club,rival:Club,lineup:Club['tactic']){
  const neutral=f.continentalStage==='Final',home=f.homeClubId===club.id;
  if(!neutral&&(home||!travelLoad(club,rival)))return;
  for(const slot of club.tactic.slots){
    const out=club.players.find(p=>p.id===slot.playerId);
    if(!out||canBeSelected(out))continue;
    const replacement=lineup.slots.find(p=>p.slotIndex===slot.slotIndex)?.playerId;
    const sub=club.players.find(p=>p.id===replacement);
    if(!sub)continue;
    const {name,region,faceSeed,isNewgen,shirtNumber}=sub;
    travelScene(s,'bag',f.id,rival.id,{missing:out.name,player:{name,region,faceSeed,isNewgen,shirtNumber}});
    break;
  }
  const report=simulateSectorAttendance({home:home?club:rival,away:home?rival:club,fixture:f,
    leagueClubCount:s.clubs.length,fanConfidence:home?s.fanConfidence:72});
  if(neutral){
    const count=home?report.totalAttendance-report.awayCaravan:report.awayCaravan;
    travelScene(s,'plaza',f.id,rival.id,{count,total:report.totalAttendance});
  }else if(report.awayCaravan>0){
    travelScene(s,'bus',f.id,rival.id,{count:report.awayCaravan});
  }
}
