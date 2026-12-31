import type {Fixture} from './types';

// Regulamentos internos do universo da carreira. Não inferir a edição de um
// torneio real a partir do nome de uma liga ou de um pacote da comunidade.
export type MatchRules={
  revision:1; season:number; competition:Fixture['competition']; stage:string;
  neutral:boolean; videoReview:boolean; tieBreak:'draw'|'first_leg'|'shootout'|'aggregate';
  bench:number; changes:number; windows:number;
};
export const limits={bench:9,changes:5,windows:3};
export function rulesFor(f:Fixture):MatchRules{
  if(f.rules?.revision===1)return {...f.rules};
  const competition=f.competition??'league';
  const stage=f.cupStage??f.continentalStage??'Liga';
  const knockout=competition==='cup'||(competition==='continental'&&!!f.continentalStage&&f.continentalStage!=='Grupos');
  const tieBreak=!knockout?'draw':f.cupLeg===1?'first_leg':f.cupLeg===2?'aggregate':'shootout';
  return {revision:1,season:Number(f.dateIso?.slice(0,4))||0,competition,stage,
    neutral:f.continentalStage==='Final',videoReview:true,tieBreak,...limits};
}
export function knockoutAtFullTime(s:Pick<Fixture,'competition'|'continentalStage'|'rules'|'cupLeg'>){
  if(s.rules)return s.rules.tieBreak==='aggregate'||s.rules.tieBreak==='shootout';
  return s.cupLeg!==1&&(s.competition==='cup'||(s.competition==='continental'&&!!s.continentalStage&&s.continentalStage!=='Grupos'));
}
