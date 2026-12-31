import type {GameSave} from '../types';
import {forecast} from '../weather';
import {addDays} from '../clubWeek';
import {observeSession} from '../tacticalIntel';
import {fixtures,myClub,belongs,desk,type Vow} from './model';
import {settle} from './events';

export const audiences={fans:'Torcida',media:'Imprensa',both:'Torcida e imprensa'};
export const durations={warm:'Aquecimento',quarter:'Primeiros 15 minutos',all:'Treino completo'};
export type TrainingVisit={day:string;audience:keyof typeof audiences;duration:keyof typeof durations;covered?:boolean};
export function invited(v:Vow,audience:TrainingVisit['audience']){
  return v.kind==='visit' && (audience==='both'||audience===(v.scope==='media'?'media':'fans'));
}
export function visitDays(s:GameSave){
  const c=myClub(s);
  const busy=new Set(fixtures(s).filter(f=>belongs(c,f)).map(f=>f.dateIso));
  if(c.lastTrainingVisit)busy.add(c.lastTrainingVisit.day);
  return Array.from({length:8},(_,i)=>addDays(s.currentDateIso,i)).filter(day=>!busy.has(day));
}
export function coveredTraining(s:GameSave,day:string){
  const c=myClub(s);
  const plan=forecast({id:'ct',competition:'league',dateIso:day,kickoffTime:'10:00',homeClubId:c.id,awayClubId:c.id},c.city);
  return plan.peak===3&&plan.start<60;
}
export function holdVisit(s:GameSave,day:string){
  const c=myClub(s),v=c?.trainingVisit;
  if(!v||v.day>day)return;
  const games=fixtures(s).filter(f=>belongs(c,f)&&!f.played).sort((a,b)=>a.dateIso.localeCompare(b.dateIso));
  if(games.some(f=>f.dateIso===v.day)){
    const next=visitDays(s).find(d=>d>v.day);
    if(next){
      for(const p of desk(s).vows)if(!p.status&&invited(p,v.audience)&&p.due>=v.day&&p.due<next)p.due=next;
      v.day=next;
    }
    return;
  }
  v.covered=coveredTraining(s,v.day);
  c.lastTrainingVisit=v;
  delete c.trainingVisit;
  if(v.duration==='all')observeSession(c,v.day,games.find(f=>f.dateIso>v.day)?.dateIso??v.day,'treino');
  for(const p of desk(s).vows){
    if(!p.status&&invited(p,v.audience)&&p.day<=v.day)
      settle(s,p,v.day<=p.due,'Treino aberto · '+audiences[v.audience]);
  }
}
export function bookVisit(save:GameSave,v:TrainingVisit){
  if(!visitDays(save).includes(v.day)||!Object.hasOwn(audiences,v.audience)||!Object.hasOwn(durations,v.duration))return save;
  const s=structuredClone(save);
  myClub(s).trainingVisit={...v,covered:coveredTraining(s,v.day)};
  holdVisit(s,s.currentDateIso);
  return s;
}
