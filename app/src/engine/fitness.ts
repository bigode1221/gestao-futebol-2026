import {tradingClubs} from './marketClubs';
import type {Club,GameSave,Player,RoleId,TeamTactic} from './types';
export const energyTone=(energy:number)=>energy>=85?'text-emerald-300':energy>=65?'text-amber-300':energy>=45?'text-orange-300':'text-rose-400';
export const energyLabel=(energy:number)=>energy>=85?'Descansado':energy>=65?'Cansado':energy>=45?'Desgastado':'Esgotado';
export const injuryRiskFor=(energy:number):Player['injuryRisk']=>energy<60?'Elevado':energy<75?'Médio':'Baixo';
export function fatiguePenalty(energy:number){return 1-Math.max(0,70-Math.max(0,Math.min(100,energy)))/70*.20;}
export function workloadFactor(tactic:TeamTactic,role:RoleId,position:Player['macroPosition']){
  const pressing=tactic.outOfPossession.pressingIntensity==='extrema'?1.24:tactic.outOfPossession.pressingIntensity==='alta'?1.14:tactic.outOfPossession.pressingIntensity==='menor'?.90:1;
  const mentality=tactic.mentality==='muito_ofensiva'?1.14:tactic.mentality==='ofensiva'?1.07:tactic.mentality==='muito_defensiva'?.92:1;
  const active=/^(wb_|ifb_|cm_box|cm_mezzala|wg_|st_pressing)/.test(role)?1.13:position==='GOL'?.35:position==='DEF'?.94:1;
  return pressing*mentality*active;
}
// Escala do jogo. A maior parte da energia retorna nos primeiros três dias.
// Resistência, carga e descanso pesam mais que a idade isolada.
const recoveryCurve=[0,7,14,20,25,31,37,42];
export function recoveryFor(club:Club,days:number,played:boolean,player?:Player){
  const gym=club.facilities?.gym?.level??1,medical=club.facilities?.hospital?.level??1;
  const n=Math.max(0,Math.min(14,Math.floor(days)));
  const base=n<=7?recoveryCurve[n]:42+4*(n-7);
  const condition=player?1+(player.attributes.resistencia-12)*.009
    -Math.min(.12,Math.max(0,player.age-29)*.012)
    -Math.min(.09,Math.max(0,(player.trainingLoad??28)-45)*.003):1;
  return Math.round(base*(.95+.025*gym+.015*medical)*condition*(played?1:1.14));
}
export function muscleInjuryChance(energy:number,hospital:number){
  // Parâmetro por 90 min calibrado em temporadas inteiras. Referência: Série A 2019, 0,68 por partida (PMC8443013).
  return (.0345+Math.max(0,62-energy)*.00038)*Math.max(.76,1-hospital*.042);
}
export function absenceRisk(p:Player,minutes:number,hospital:number,days:number|null){
  const position=p.macroPosition==='GOL'?.42:p.macroPosition==='DEF'?.95:1.08;
  const load=1+Math.max(0,(p.trainingLoad??28)-45)*.006;
  const age=1+Math.max(0,p.age-30)*.017;
  const calendar=days!==null&&days<=4&&((p.recentMinutes??0)-minutes)>22?1.17:1;
  return Math.min(.085,muscleInjuryChance(p.stamina,hospital)*position*age*load*calendar*Math.max(0,minutes)/90);
}
export function sentLoans(save:GameSave,clubId:string){return tradingClubs(save).filter(c=>c.id!==clubId).flatMap(club=>club.players.filter(p=>p.loan?.ownerId===clubId).map(player=>({club,player})));}
export const receivedLoans=(club:Club)=>club.players.filter(p=>!!p.loan);
export const averageRating=(p:Player)=>p.stats.jogos?(p.stats.notaAcumulada/p.stats.jogos).toFixed(1):'—';
const attributeLabels:Partial<Record<keyof Player['attributes'],string>>={finalizacao:'Finalização',passe:'Passe',visao:'Visão',drible:'Drible',desarme:'Desarme',marcacao:'Marcação',cruzamento:'Cruzamento',reflexos:'Reflexos',jogoComPes:'Jogo com os pés',velocidade:'Velocidade',resistencia:'Resistência',forca:'Força',impulsao:'Impulsão',posicionamento:'Posicionamento',antecipacao:'Antecipação',decisoes:'Decisões',agressividade:'Agressividade',determinacao:'Determinação',lideranca:'Liderança'};
export function topAttributes(p:Player){return (Object.entries(p.attributes) as [keyof Player['attributes'],number][]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([key])=>attributeLabels[key]??key).join(' / ');}
