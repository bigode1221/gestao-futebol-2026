import {buildClubsFromCommunityPack, createDefaultClubs} from './database';
import {nationalPacks} from './nationalLeagues';
import type {Club,GameSave} from './types';

// The catalogue is reproducible. Only clubs actually changed in a career are copied into its save.
const countries=[
  ['Argentina','Buenos Aires','Rosário','Córdoba'],
  ['Uruguai','Montevidéu','Salto','Rivera'],
  ['Chile','Santiago','Valparaíso','Concepción'],
  ['Colômbia','Bogotá','Medellín','Cali'],
  ['Equador','Quito','Guayaquil','Cuenca'],
  ['Paraguai','Assunção','Encarnación','Luque'],
  ['Peru','Lima','Arequipa','Cusco'],
  ['Bolívia','La Paz','Sucre','Santa Cruz'],
  ['Venezuela','Caracas','Mérida','Valencia'],
  ['Guiana','Georgetown','Linden','Bartica'],
  ['Suriname','Paramaribo','Lelydorp','Nieuw Nickerie'],
];
let catalogue: Map<string,Club>|undefined;
function external(){
  if(catalogue)return catalogue;
  const clubs=new Map<string,Club>();
  const store=(list:Club[],division:string)=>{
    for(const c of list){
      c.marketDivision=division;
      clubs.set(c.id,c);
    }
  };
  store(createDefaultClubs(),'A');
  nationalPacks.forEach((pack,i)=>store(buildClubsFromCommunityPack(pack),['B','C','D'][i]));
  const entries=countries.flatMap(([country,...cities],index)=>cities.map((city,k)=>({
    id:'sa-'+index+'-'+k,city,name:['Atlético ','Deportivo ','Unión '][k]+city,
    shortName:city.slice(0,3).toUpperCase(),stadium:'Estádio de '+city,
    reputation:Math.max(61,88-index*2-k*6),managerStars:3 as const,managerName:['Martín Silva','Diego Reyes','Luis Pérez'][k],
    primaryColor:['#215DC0','#AD2847','#08736E','#6239AC'][(k+index)%4],secondaryColor:'#FFFFFF',
  })));
  const foreign=buildClubsFromCommunityPack({meta:{...nationalPacks[2].meta,id:'sa-market',clubCount:entries.length},clubs:entries});
  foreign.forEach((c,i)=>{
    c.country=countries[Math.floor(i/3)][0];
    c.players.forEach((p,k)=>{if(k%5)p.nationality=c.country;});
  });
  store(foreign,'A');
  return catalogue=clubs;
}
export function divisionOf(s:GameSave,c:Club){
  if(c.marketDivision)return c.marketDivision;
  if(s.clubs.some(team=>team.id===c.id)){
    if(s.activePackMeta?.id==='serie-b-brasil-2027')return 'B';
    const pack=s.activePackMeta?.id?.match(/^national-br-([BCD])$/);
    if(pack)return pack[1];
  }
  return c.division??'A';
}
export const tradingClubs=(s:GameSave)=>s.marketClubs?.length?[...s.clubs,...s.marketClubs]:s.clubs;
export function marketClubs(s:GameSave){
  const current=tradingClubs(s);
  const ids=new Set(current.map(c=>c.id));
  const active=divisionOf(s,s.clubs[0]);
  return [...current,...Array.from(external().values()).filter(c=>!ids.has(c.id)&&(c.country!=='Brasil'||c.marketDivision!==active))];
}
export function marketClub(s:GameSave,id:string){
  const local=s.clubs.find(c=>c.id===id)??s.marketClubs?.find(c=>c.id===id);
  if(local||!id)return local;
  const c=external().get(id);
  if(c&&(c.country!=='Brasil'||c.marketDivision!==divisionOf(s,s.clubs[0])))return c;
}
export function writableClub(s:GameSave,id:string){
  const local=s.clubs.find(c=>c.id===id)??s.marketClubs?.find(c=>c.id===id);
  if(local)return local;
  const c=marketClub(s,id);
  if(!c)return;
  const copy=structuredClone(c);
  (s.marketClubs??=[]).push(copy);
  return copy;
}
