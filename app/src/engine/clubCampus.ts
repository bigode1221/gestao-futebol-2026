import type { Club, GameSave } from './types';
import { availableCash } from './transferMarket';
import { FACILITY_DEFS, STADIUM_CAPACITIES, getWeeklyMaintenanceCostM } from './facilities';
export const PROJECTS = {
 north:{name:'Arquibancada Norte',cost:[4,7,11],rounds:3,description:'Mais 2.000 lugares por etapa.'},
 south:{name:'Arquibancada Sul',cost:[4,7,11],rounds:3,description:'Mais 2.000 lugares por etapa.'},
 east:{name:'Arquibancada Leste',cost:[5,8,12],rounds:3,description:'Mais 2.500 lugares por etapa.'},
 west:{name:'Arquibancada Oeste',cost:[5,8,12],rounds:3,description:'Mais 2.500 lugares por etapa.'},
 lighting:{name:'Iluminação',cost:[2,4,7],rounds:2,description:'Refletores: +3,5% na chance de evolução por etapa.'},
 pitch:{name:'Gramado e drenagem',cost:[2,4,6],rounds:2,description:'Melhora a regularidade do passe rasteiro em casa.'},
 roof:{name:'Cobertura',cost:[4,8,13],rounds:3,description:'Proteção do público e conforto; melhora a demanda.'},
 hospitality:{name:'Hospitalidade',cost:[3,6,10],rounds:3,description:'Prestígio comercial e negociação: +2 de reputação efetiva por etapa.'},
} as const;
export type StadiumProjectKey=keyof typeof PROJECTS;
export type CampusDevelopment=Partial<Record<StadiumProjectKey,{level:number;remaining:number}>>;
export const projectState=(club:Club,key:StadiumProjectKey)=>club.campus?.[key]??{level:0,remaining:0};
export function stadiumCapacity(club:Club){return STADIUM_CAPACITIES[Math.max(0,Math.min(4,club.facilities.stadium.level-1))]+2000*(projectState(club,'north').level+projectState(club,'south').level)+2500*(projectState(club,'east').level+projectState(club,'west').level);}
export function clubMaintenance(club:Club){const divScale=club.division==='C'?0.32:club.division==='B'?0.58:1.0;return +((getWeeklyMaintenanceCostM(club.facilities)+(club.youthExcellenceCenter?0.16:0)+Object.keys(PROJECTS).reduce((sum,k)=>sum+projectState(club,k as StadiumProjectKey).level*(k==='lighting'?.055:.035),0))*divScale).toFixed(2);}
export function startCampusProject(save:GameSave,clubId:string,key:StadiumProjectKey):{save:GameSave;message:string;ok:boolean}{
 const club=save.clubs.find(c=>c.id===clubId),def=PROJECTS[key];const fail=(message:string)=>({save,message,ok:false});if(!club||!def||club.id!==save.userClubId)return fail('Projeto indisponível.');if(save.boardProbation?.active&&save.boardProbation.facilitiesFrozen)return fail('Obras bloqueadas pela diretoria.');const st=projectState(club,key);if(st.level>=3||st.remaining>0)return fail('Obra já iniciada ou nível máximo.');const cost=def.cost[st.level];if(!Number.isFinite(cost)||availableCash(save,club)<cost)return fail('Caixa insuficiente.');const next=structuredClone(save),c=next.clubs.find(c=>c.id===clubId)!;c.budgetMillions=+(c.budgetMillions-cost).toFixed(2);c.campus={...c.campus,[key]:{level:st.level,remaining:def.rounds+st.level}};next.financeHistory.unshift({id:`campus-${clubId}-${save.seasonYear}-${save.currentRound}-${key}-${st.level}`,round:save.currentRound,label:`Obra: ${def.name} — etapa ${st.level+1}`,amountM:-cost,category:'obra'});return {save:next,ok:true,message:`${def.name}: obra iniciada.`};
}
export function advanceCampusProjects(club:Club){const completed:string[]=[];if(!club.campus)return completed;for(const key of Object.keys(PROJECTS) as StadiumProjectKey[]){const st=club.campus[key];if(!st||st.remaining<=0)continue;st.remaining--;if(st.remaining===0){st.level=Math.min(3,st.level+1);completed.push(PROJECTS[key].name);}}return completed;}
export function facilityNext(club:Club,key:keyof Club['facilities']){const st=club.facilities[key],def=FACILITY_DEFS[key];return {state:st,def,cost:st.level<5?def.upgradeCostsM[st.level-1]:0,rounds:st.level<5?def.buildRounds[st.level-1]:0};}
