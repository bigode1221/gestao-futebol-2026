import {queueMoment} from './moments';
import type {Club,Fixture,GameSave} from './types';
import type {SectorMatchReport} from './sectorAttendance';
import {forecast,evolve,meanWater,type Ground} from './weather';

export const stadiumTitles={
  opening:'O tapume caiu',gates:'Treino de portões abertos',banner:'A faixa costurada',
  rain:'Depois da chuva',mosaic:'O mosaico incompleto'
};
export type StadiumKind=keyof typeof stadiumTitles;
export type StandMemory={
  opening?:{added:number;sector?:string};
  promotion?:{year:number;members:number;attendance:number};
  seen?:string[];
};
export type StadiumData={
  maintenance?:number;added?:number;paying?:number;section?:string;
  full?:boolean;grant?:number;previous?:number;returning?:number;
  level?:number;occupancy?:number;income?:number;price?:number;
};

// A mesma partida sempre tem as mesmas condições, inclusive ao refazer um minuto.
export function wetPitch(f:Fixture,home?:Club,level=0){
  const plan=forecast(f,home?.city);
  let g:Ground={rain:0,water:[0,0,0],wear:[0,0,0],minute:0,wind:0};
  for(let m=Math.min(0,plan.start);m<=0;m++)g=evolve(g,plan,m,level);
  return !!g.rain||meanWater(g)>.02;
}
export function rollingDrag(level:number,wet:boolean){
  return 4.95-level*.09+(wet?1.35*(1-level/3):0);
}

function enqueue(s:GameSave,c:Club,kind:StadiumKind,date:string,key:string,stand:StadiumData,count?:number,total?:number){
  if(s.userClubId!==c.id)return;
  const memory=c.standMemory??={};
  const id=[c.id,s.seasonYear,kind,key].join('/');
  if(memory.seen?.includes(id))return;
  memory.seen=[...memory.seen??[],id].slice(-24);
  const p=c.players.find(p=>p.macroPosition==='ATA')??c.players[0];
  const player=p&&{name:p.name,region:p.region,faceSeed:p.faceSeed,isNewgen:p.isNewgen,shirtNumber:p.shirtNumber};
  queueMoment(s,{kind,id,otherId:c.id,date,stand,count,total,player});
}

export function trainingStory(s:GameSave,c:Club,full:boolean,grant:number){
  enqueue(s,c,'gates',s.currentDateIso,String(s.currentRound),{full,grant});
}

export function rememberExpansion(c:Club,added:number,sector?:string){
  if(added<=0)return;
  const memory=c.standMemory??={};
  memory.opening={added:added+(memory.opening?.added??0),sector:memory.opening?undefined:sector};
}

export function homeStories(s:GameSave,c:Club,f:Fixture,report:SectorMatchReport,maintenance:number,wet:boolean,level:number){
  if(f.homeClubId!==c.id||c.id!==s.userClubId||f.continentalStage==='Final')return;
  const memory=c.standMemory??={};
  const popular=report.rows.filter(r=>r.sector==='Geral'||r.sector==='Arquib.');
  const members=popular.reduce((n,r)=>n+r.members,0);
  const attendance=popular.reduce((n,r)=>n+r.total,0);
  if(memory.opening){
    const {added,sector}=memory.opening;
    const rows=sector?report.rows.filter(r=>r.sector===sector):report.rows;
    const paying=rows.reduce((n,r)=>n+r.paying,0);
    enqueue(s,c,'opening',f.dateIso,f.id,{added,section:sector,maintenance,paying},
      sector?rows[0].total:report.totalAttendance,sector?rows[0].capacity:report.totalCapacity);
    delete memory.opening;
  }
  if(f.competition==='league'){
    const division=s.world?.userDivision??c.division;
    if(division==='B')memory.promotion={year:s.seasonYear,members,attendance};
    else if(division==='A'&&memory.promotion?.year===s.seasonYear-1){
      // Só há totais de sócios por setor. A sobreposição é uma estimativa.
      const previous=memory.promotion;
      enqueue(s,c,'banner',f.dateIso,'A',{previous:previous.attendance,returning:Math.min(previous.members,members)},attendance);
      delete memory.promotion;
    }
  }
  if(wet)enqueue(s,c,'rain',f.dateIso,String(level),{level});
  if(report.mosaicIncomplete){
    const overpriced=popular.find(r=>r.price>r.fairPrice*1.15);
    enqueue(s,c,'mosaic',f.dateIso,'popular',{occupancy:report.popularOccupancyPct,income:report.totalRevenueM,
      price:overpriced?.price,section:overpriced?.sector},report.totalAttendance,report.totalCapacity);
  }
}
