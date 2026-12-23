import type {GameSave,Fixture} from './types';
import type {WorldClub} from './worldDivisions';
import {hashSeed} from './cutscene/scenes';
import {fixtureKickoff} from './fixtureTime';

export const cupStages=['1ª fase','2ª fase','3ª fase','4ª fase','5ª fase','Oitavas','Quartas','Semifinal','Final'] as const;
export type CupStage=typeof cupStages[number];
const roundSlots=[2,4,5,7,10,12,15,18,22,24,28,31,36];
const regions='AC:Rio Branco|AL:Arapiraca|AP:Macapá|AM:Manaus|BA:Ilhéus|CE:Sobral|DF:Gama|ES:Vitória|GO:Anápolis|MA:Caxias|MT:Sinop|MS:Dourados|MG:Uberaba|PA:Marabá|PB:Patos|PR:Cascavel|PE:Caruaru|PI:Parnaíba|RJ:Macaé|RN:Mossoró|RS:Pelotas|RO:Vilhena|RR:Boa Vista|SC:Lages|SP:Franca|SE:Itabaiana|TO:Palmas'.split('|');
const colors=['#166534','#C52634','#295ac3','#402884','#1b273e','#048187','#9b214c'];
// As ligas jogáveis terminam na C. Participantes regionais usam a mesma
// geração de elenco, sem acrescentar dezenas de elencos ao arquivo da carreira.
export function regionalClub(id:string):WorldClub|undefined {
  if(!/^regional-\d+$/.test(id))return;
  const i=Number(id.substring(9)), group=Math.floor(i/regions.length);
  const [uf,city]=regions[i%regions.length].split(':');
  const prefixes=['União de','Atlético de','Estrela de','Ferroviário de','Grêmio de','Nacional de','Sport de','Real','Comercial de','Operário de','Independente de','Esportivo de','Central de','Olímpico de','Fortaleza de','Aurora de','Portuguesa de','Vila Nova de','Cruzeiro de','Juventude de','Primavera de'];
  const name=prefixes[(i*5+group)%prefixes.length]+' '+city;
  const rep=43+hashSeed(id)%15;
  return {id,name,shortName:name[0]+uf,city,stateUf:uf,country:'Brasil',stadium:'Municipal de '+city,
    primaryColor:colors[i%colors.length],secondaryColor:'#f8fafc',badgeStyle:i%2?'stripes':'shield',
    division:'C',reputation:rep,strengthOvr:rep+5,budgetMillions:2,managerStars:2,managerStyle:'Equilibrado',
    managerName:['Paulo','Marcos','Tadeu','Luís','André'][i%5]+' '+['Rocha','Santos','Costa','Pires','Alves','Campos','Rios'][i%7],
    formation:i%2?'4-4-2':'4-2-3-1'};
}
export function cupClub(s:GameSave,id:string){
  return s.clubs.find(c=>c.id===id)??s.world?.divisions.A.clubs.find(c=>c.id===id)
    ??s.world?.divisions.B.clubs.find(c=>c.id===id)??s.world?.divisions.C.clubs.find(c=>c.id===id)??regionalClub(id);
}
export function cupDivision(s:GameSave,id:string) {
  if(id.startsWith('regional-'))return Number(id.substring(9))<38?'Série D':'Estadual';
  return 'Série '+(cupClub(s,id)?.division??s.world?.userDivision??'A');
}
export function cupEntry(index:number) {
  return cupStages[index<28?0:index<102?1:index<106?2:4];
}
function draw(ids:string[],seed:string) {
  // Fisher-Yates evita confrontos repetidos entre identificadores consecutivos.
  const result=[...ids];
  let state=hashSeed(seed);
  for(let i=result.length-1;i>0;i--){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    const j=Math.floor((state/4294967296)*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

export function startNationalCup(s:GameSave){
  const div=s.world?.userDivision??'A';
  const pool=(d:'A'|'B'|'C')=>(div===d?s.clubs:s.world?.divisions[d].clubs??[]).slice()
    .sort((a,b)=>b.reputation-a.reputation).map(c=>c.id);
  const top=pool('A'), others=[...pool('B'),...pool('C')];
  const entries=[...new Set([...top,...others])].slice(0,126);
  if(!entries.includes(s.userClubId))entries[entries.length-1]=s.userClubId;
  for(let i=0;entries.length<126;i++)entries.push('regional-'+i);
  // 28 + 74 + 4 + 20. A reputação substitui os classificatórios regionais
  // ausentes no jogo e garante as vagas tardias da primeira divisão.
  const late=entries.splice(0,20);
  const seeded:string[]=[];
  const choose=(eligible:(id:string)=>boolean)=>{
    const id=entries.filter(eligible).sort((a,b)=>(cupClub(s,b)?.reputation??0)-(cupClub(s,a)?.reputation??0))[0]??entries[0];
    seeded.push(...entries.splice(entries.indexOf(id),1));
  };
  // No jogo, representantes equivalentes às vagas das Séries C e D,
  // do Nordeste e da Copa Verde. Não há torneios estaduais simulados.
  choose(id=>cupDivision(s,id)==='Série C');
  choose(id=>cupDivision(s,id)==='Série D');
  choose(id=>['AL','BA','CE','MA','PB','PE','PI','RN','SE'].includes(cupClub(s,id)?.stateUf??''));
  choose(id=>['AC','AP','AM','DF','ES','GO','MT','MS','PA','RO','RR','TO'].includes(cupClub(s,id)?.stateUf??''));
  const ranked=entries.sort((a,b)=>(cupClub(s,b)?.reputation??0)-(cupClub(s,a)?.reputation??0));
  const preliminary=ranked.splice(74);
  s.cupEntries=[...preliminary,...entries,...seeded,...late];
  s.cupFixtures=[];
  s.cupChampionClubId=null;
  advanceNationalCup(s);
}

export type CupScore={homeGoals:number;awayGoals:number;cupLeg?:1|2;priorHome?:number;priorAway?:number};
export function aggregate(f:CupScore) {
  return [f.homeGoals+(f.priorHome??0),f.awayGoals+(f.priorAway??0)];
}
export function cupWinner(f:Fixture) {
  if(!f.played||f.cupLeg===1)return undefined;
  const [h,a]=aggregate(f);
  return (h===a?(f.penaltyHome??0)>(f.penaltyAway??0):h>a)?f.homeClubId:f.awayClubId;
}
function slot(s:GameSave,index:number){
  const rounds=(s.clubs.length-1)*2;
  if(rounds>=36)return roundSlots[index];
  // Campeonatos menores de pacotes da comunidade.
  const free=Array.from({length:rounds},(_,i)=>i+1).filter(r=>![3,6,9,13,17,21,25,29,34].includes(r));
  return free[Math.floor(index*free.length/13)]??1;
}
export function advanceNationalCup(s:GameSave){
  if(!s.cupEntries || s.cupChampionClubId || s.cupFixtures.some(f=>!f.played))return;
  const last=s.cupFixtures.at(-1);
  if(last?.cupStage==='Final'){s.cupChampionClubId=cupWinner(last)??null;return;}
  const returning=last?.cupLeg===1;
  const stageIndex=last?cupStages.indexOf(last.cupStage!)+(returning?0:1):0;
  const stage=cupStages[stageIndex];
  const leg=returning?2:stageIndex>=4&&stageIndex<8?1:undefined;
  const previous=last?s.cupFixtures.filter(f=>f.cupStage===last.cupStage&&f.cupLeg===last.cupLeg):[];
  const index=stageIndex+Math.max(0,stageIndex-4)+(returning?1:0);
  const round=slot(s,index);
  const league=s.fixtures.find(f=>f.round===round)!;
  const day=new Date(league.dateIso);
  day.setUTCDate(day.getUTCDate()-3);
  const dateIso=day.toISOString().slice(0,10);
  const seed='cn-'+s.seasonYear+'-'+stageIndex+'-';
  const teams=returning?previous.flatMap(f=>[f.awayClubId,f.homeClubId])
    :draw([...previous.map(f=>cupWinner(f)!),...s.cupEntries.filter((_,i)=>cupEntry(i)===stage)],seed);
  for(let i=0;i<teams.length;i+=2){
    const homeClubId=teams[i],awayClubId=teams[i+1];
    const first=returning?previous[i/2]:undefined;
    const f:Fixture={id:seed+(leg??0)+'-'+i/2,competition:'cup',cupStage:stage,cupLeg:leg,
      priorHome:first?.awayGoals,priorAway:first?.homeGoals,round,dateIso,homeClubId,awayClubId,
      isDerby:s.clubs.find(c=>c.id===homeClubId)?.rivalClubIds?.includes(awayClubId)??s.clubs.find(c=>c.id===awayClubId)?.rivalClubIds?.includes(homeClubId)??false,
      played:false,homeGoals:0,awayGoals:0,events:[]};
    f.kickoffTime=fixtureKickoff(f);
    s.cupFixtures.push(f);
  }
}
