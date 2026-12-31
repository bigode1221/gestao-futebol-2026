import {shortTraining,trainingGain} from './moments';
import type { Club, Player, PlayerAttributes, TeamTactic, RoleId } from './types';
import { matchAttributes, matchReadiness } from './matchSkills';
import { injuryRiskFor, recoveryFor } from './fitness';
import { ROLES } from './roles';
import { MATCH_PREP_DRILLS } from './tacticalIntel';

const DAY = 86_400_000;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const dateValue = (date: string) => Date.parse(date.slice(0, 10) + 'T00:00:00Z');
export function calendarDays(from: string, until: string) {
  const days = (dateValue(until) - dateValue(from)) / DAY;
  return Number.isFinite(days) ? Math.max(0, days) : 0;
}
export type WeekIntensity = 'leve' | 'equilibrada' | 'intensa';
export type MedicalCase = { type: 'muscular' | 'contato'; started: string; expected: string; limitedUntil: string; plan?: 'poupar'|'gradual'|'liberado' };

export const addDays = (date: string, days: number) => new Date(dateValue(date) + days * DAY).toISOString().slice(0, 10);
const focusAttributes: Record<Club['trainingFocus'], (keyof PlayerAttributes)[]> = {
  balanceado: [],
  tatico: ['posicionamento', 'antecipacao', 'decisoes', 'trabalhoEmEquipe'],
  tecnico: ['passe', 'primeiroToque', 'finalizacao', 'cruzamento', 'jogoComPes'],
  fisico: ['resistencia', 'acceleration', 'forca', 'agilidade'],
  mental: ['compostura', 'concentracao', 'lideranca', 'determinacao'],
};

export function canBeSelected(player: Player) {
  return player.injuryDays <= 0 && player.medical?.plan !== 'poupar';
}

export function medicalRisk(player: Player): Player['injuryRisk'] {
  const load = player.trainingLoad ?? 28;
  if (player.injuryDays > 0 || load > 68 || player.medical || player.stamina < 58) return 'Elevado';
  if (load > 47 || matchReadiness(player) < 75) return 'Médio';
  return injuryRiskFor(player.stamina);
}

export function diagnose(player: Player, date: string, hospital: number, contact: boolean, roll: number) {
  const length=contact?2+roll**2*11:roll<.4?2+roll*10:6+(roll-.4)**2*54;
  const days=Math.max(2,Math.round(length*(1-hospital*.035)));
  player.medical = { type: contact ? 'contato' : 'muscular', started: date.slice(0, 10), expected: addDays(date, days), limitedUntil: addDays(date, days + 5) };
  player.injuryDays = days;
  player.injuryName = contact ? 'Contusão' : 'Estiramento muscular';
}

export function restDays(club: Club, date: string) {
  return club.lastMatchIso ? calendarDays(club.lastMatchIso, date) : null;
}

export function travelLoad(away: Club, home: Club) {
  return away.city === home.city ? 0 : away.country === home.country ? 2 : 5;
}

function progressPlayer(p:Player,club:Club,days:number,workload:number,academy=false){
  if(!days || p.injuryDays>0 || p.age>=31 || p.overall>=p.potential)return;
  const minutes=p.stats.minutes??0;
  const regular=Math.min(1,minutes/900);
  const young=p.age<=20;
  const peak=p.age<=26;
  const cap=academy?2:minutes<450?(young?1:0):young?5:peak?3:1;
  const annual=academy?1.65:young?1.12+3.8*regular:peak?.32+2.6*regular:
    minutes>=1200 && p.stats.notaAcumulada/Math.max(1,p.stats.jogos)>=7?1.2:0;
  const quality=.80+club.facilities.training.level*.045+p.hidden.profissionalismo*.009;
  const growth=days/270*annual*quality*(.75+.25*workload)*Math.min(1,(p.potential-p.overall)/4);
  const role=ROLES[p.trainingFocusRole??p.naturalRole];
  const focus=focusAttributes[club.trainingFocus]??[];
  const keys=Array.from(new Set([...Object.keys(role.weights),...focus,'resistencia','agilidade','decisoes','posicionamento','concentracao','forca','antecipacao','passe','lideranca','determinacao'])) as (keyof PlayerAttributes)[];
  const priority=(key:keyof PlayerAttributes)=>(role.weights[key]??0)+(focus.includes(key)?.1:0)-(p.attributes[key]??12)*.025;
  p.developmentCredit=(p.developmentCredit??0)+4*growth;
  while(p.developmentCredit>=1){
    const key=keys.filter(k=>(p.attributes[k]??12)<20).sort((a,b)=>priority(b)-priority(a))[0];
    if(!key || (p.seasonGrowth??0)>=cap || p.overall>=p.potential){p.developmentCredit%=1;break;}
    p.attributes[key]=(p.attributes[key]??12)+1;
    p.developmentCredit--;
    p.overallDevelopmentCredit=(p.overallDevelopmentCredit??0)+.25;
    if(p.overallDevelopmentCredit>=1){
      p.overallDevelopmentCredit--;
      p.overall++;
      p.seasonGrowth=(p.seasonGrowth??0)+1;
    }
  }
}

export function plannedIntensity(club: Club, date: string): WeekIntensity {
  if (shortTraining(club,date)) return 'leve';
  if (club.easeShortWeeks && club.recoveryUntil && date <= club.recoveryUntil) return 'leve';
  if(club.delegation?.daily?.[date])return club.delegation.daily[date];
  return club.weekIntensity ?? 'equilibrada';
}

// A projeção pré-jogo deve seguir os mesmos passos que o calendário.
// O intervalo longo da pré-temporada mantém os limites de recuperação e evolução.
export function advancePreparation(club: Club, date: string) {
  const through = date.slice(0, 10);
  const previous = club.preparationThrough ?? through;
  const days = calendarDays(previous, through);
  if (days > 1 && days <= 14) {
    for (let i = 1; i <= days; i++) prepareInterval(club, addDays(previous, i));
  } else {
    prepareInterval(club, through);
  }
}

function prepareInterval(club: Club, date: string) {
  const through = date.slice(0, 10);
  const previous = club.preparationThrough ?? through;
  if (previous > through) return;
  const days = calendarDays(previous, through);
  club.preparationThrough = through;
  const intensity = plannedIntensity(club, through);
  if(days>0)club.lastDrill={kind:club.matchPrepDrill??'nenhum',day:through,coach:club.manager.id};
  const drillLoad = MATCH_PREP_DRILLS[club.matchPrepDrill ?? 'nenhum'].extraLoad;
  const workload = (intensity === 'intensa' ? 1.35 : intensity === 'leve' ? .63 : 1) + drillLoad * 0.025;
  const medical = club.facilities.hospital.level;
  for (const p of club.players) {
    p.attributes = { ...matchAttributes(p.attributes), ...p.attributes };
    if (p.medical) {
      p.injuryDays = calendarDays(through, p.medical.expected);
      if (through >= p.medical.limitedUntil) delete p.medical;
    } else if (days) p.injuryDays = Math.max(0, p.injuryDays - Math.floor(days * (1 + medical * .07)));
    if (!p.injuryDays) delete p.injuryName;
    // Arredondar a recuperação acumulada, não cada dia isolado.
    const elapsed = days === 1 && club.lastMatchIso ? calendarDays(club.lastMatchIso, previous) % 14 : 0;
    // Uma pausa longa já limita a recuperação a 14 dias. O treino dos
    // dias anteriores pertence a ciclos já encerrados e não pode ser
    // descontado de novo do fôlego atual. Ritmo e carga seguem o calendário.
    const recoveryDays = Math.min(days,14);
    const recovered = days ? recoveryFor(club, elapsed + recoveryDays, !!p.recentMinutes,p)
      - (elapsed ? recoveryFor(club, elapsed, !!p.recentMinutes,p) : 0) - recoveryDays * workload * .72 : 0;
    p.stamina = clamp(p.stamina + recovered, 0, 100);
    p.trainingLoad = clamp((p.trainingLoad ?? 28) * Math.pow(.83, days) + workload * 19 * (1 - Math.pow(.83, days)), 0, 100);
    p.matchSharpness = clamp((p.matchSharpness ?? 83) + days * (p.injuryDays ? -1.05 : .57 * workload - .93), 18, 100);
    p.recentMinutes = Math.round((p.recentMinutes ?? 0) * Math.pow(.86, days));
    if (p.medical && !p.injuryDays && p.medical.plan !== 'liberado') p.stamina = Math.min(p.stamina, 91);
    p.injuryRisk = medicalRisk(p);
    progressPlayer(p, club, Math.min(days, 21), workload);
  }
  if (days) {
    for(const p of [...club.youthSub18??[],...club.youthSub20??[]])progressPlayer(p,club,Math.min(days,21),1,true);
    const gain = days * trainingGain(club,through);
    const plans = new Set([club.tactic, ...club.savedTactics ?? []]);
    for (const plan of plans) plan.familiarity = Math.min(99, plan.familiarity + gain);
  }
}

export function preparedClub(club: Club, date: string): Club {
  const squad = club.players.map(p => ({ ...p, attributes: { ...p.attributes } }));
  const copy = { ...club, youthSub18:undefined,youthSub20:undefined, players: squad, tactic: { ...club.tactic }, savedTactics: club.savedTactics?.map(t => ({ ...t })) };
  advancePreparation(copy, date);
  const loss=club.sleepLoss;
  if(loss?.date===date)for(const p of squad)if(loss.ids.includes(p.id))p.stamina=Math.max(0,p.stamina-3);
  return {...copy,youthSub18:club.youthSub18,youthSub20:club.youthSub20};
}

export function playedMinutes(player: Player, minutes: number, remainingEnergy: number) {
  player.stamina = clamp(remainingEnergy, 0, 100);
  player.recentMinutes = (player.recentMinutes ?? 0) + minutes;
  player.matchSharpness = clamp((player.matchSharpness ?? 83) + minutes / 18, 18, 100);
  player.trainingLoad = clamp((player.trainingLoad ?? 28) + minutes * .18 + Math.max(0, 70 - remainingEnergy) * .21, 0, 100);
  player.injuryRisk = medicalRisk(player);
}

export function trainRole(p: Player, t: TeamTactic, minutes: number, actualRole?:RoleId) {
  const role = actualRole ?? t.slots.find(s => s.playerId === p.id)?.roleId ?? p.naturalRole;
  p.roleExperience = { ...p.roleExperience, [role]: Math.min(100, (p.roleExperience?.[role] ?? 0) + minutes / 45) };
}
