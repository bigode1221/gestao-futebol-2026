import type {Club, Fixture, GameSave, Player} from './types';
import {hashSeed} from './cutscene/scenes';
import {recordMoney} from './phase2Finance';
import {addDays,canBeSelected,travelLoad} from './clubWeek';
import {suspended} from './phase2Match';

export type CareerScene = {
  kind:'signed'|'farewell'|'fireworks'; id:string; otherId:string;
  player?:Pick<Player,'name'|'region'|'faceSeed'|'isNewgen'|'shirtNumber'>;
  season?:Pick<Player['stats'],'jogos'|'gols'|'assistencias'>;
  date:string;
};
export type Trip = {fixtureId:string; hostId:string; risk:number; hotel?:'central'|'reserved'; disturbed?:string[]; response?:'rest'|'train'};

export function planTrip(s:GameSave,f:Fixture) {
  if(f.awayClubId!==s.userClubId || addDays(f.dateIso,-1)!==s.currentDateIso || s.trip?.fixtureId===f.id)return;
  const club=s.clubs.find(c=>c.id===s.userClubId)!;
  const host=s.clubs.find(c=>c.id===f.homeClubId);
  if(!host||!travelLoad(club,host))return;
  const derby=f.isDerby||club.rivalClubIds.includes(host.id);
  if(!derby && f.competition!=='cup')return;
  s.trip={fixtureId:f.id,hostId:host.id,risk:derby?35:25};
  if(s.hotelPreference)bookHotel(s,s.hotelPreference);
}

export function bookHotel(s:GameSave,hotel:NonNullable<Trip['hotel']>) {
  const trip=s.trip;
  if(!trip||trip.hotel)return;
  const club=s.clubs.find(c=>c.id===s.userClubId)!;
  const cost=hotel==='central'?.03:.08;
  if(hotel==='reserved'&&club.budgetMillions<cost)return;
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
  s.stories=[...s.stories??[],{kind:'fireworks',id:key,otherId:t.hostId,date:f.dateIso}];
}

export function story(s:GameSave,kind:'signed'|'farewell',player:Player,otherId:string,date:string,id:string) {
  if(s.cutsceneMode==='desligadas')return;
  const {name,region,faceSeed,isNewgen,shirtNumber}=player;
  const {jogos,gols,assistencias}=player.stats;
  const season=kind==='farewell'?{jogos,gols,assistencias}:undefined;
  s.stories=[...s.stories??[],{kind,id:kind+id,otherId,date,season,player:{name,region,faceSeed,isNewgen,shirtNumber}}];
}

export function farewell(s:GameSave,f:Fixture) {
  if(f.homeClubId!==s.userClubId)return;
  for(const sale of s.signedSales??[]) {
    if(sale.sellerId!==s.userClubId||sale.farewellShown)continue;
    if([...s.fixtures,...s.cupFixtures].some(x=>!x.played&&x.homeClubId===s.userClubId&&x.dateIso<=sale.date))continue;
    const player=s.clubs.find(c=>c.id===s.userClubId)?.players.find(p=>p.id===sale.playerId);
    if(!player)continue;
    sale.farewellShown=true;
    story(s,'farewell',player,sale.buyerId,sale.date,sale.id);
  }
}
