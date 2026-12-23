import type {GameSave,FacilityKey,Fixture} from './types';
import {advanceCampusProjects,clubMaintenance,projectState,type StadiumProjectKey} from './clubCampus';
import {advanceFinanceCalendar,gameType,monthOffset,ticketEconomics} from './phase2Finance';
import {addDays,travelLoad} from './clubWeek';
import {availableCash,reservedCash} from './transferMarket';
import {tradingClubs} from './marketClubs';

export const headings={
  direitos:'Direitos de TV',patrocinio:'Patrocínios',vendas:'Vendas assinadas',
  salarios:'Folha salarial',parcelas:'Parcelas',manutencao:'Manutenção',
  bilheteria:'Bilheteria',viagens:'Viagens e hotel',socios:'Sócios',loja:'Loja',bicho:'Bônus por vitória',
};
type Category=keyof typeof headings;
type Entry={date:string,amount:number,category:Category};
export const variable:Category[]=['bilheteria','viagens','socios','loja','bicho'];
const money=(n:number)=>Math.round(n*100)/100;
export type ProjectPreview={cost:number;rounds:number;facility:FacilityKey;project:StadiumProjectKey|null};

export function budgetForecast(save:GameSave,project?:ProjectPreview){
  const today=save.currentDateIso.slice(0,10),month=monthOffset(today.slice(0,7),1);
  const start=month+'-01',end=addDays(monthOffset(month,1)+'-01',-1);
  const seasonEnd=save.seasonYear+'-12-31',through=end>seasonEnd?end:seasonEnd;
  const team=save.clubs.find(c=>c.id===save.userClubId)!;
  const c=structuredClone(team);
  if(project){
    c.budgetMillions=money(c.budgetMillions-project.cost);
    if(project.project)c.campus={...c.campus,[project.project]:{...projectState(c,project.project),remaining:project.rounds}};
    else c.facilities[project.facility].upgradingRoundsLeft=project.rounds;
  }
  const opening=c.budgetMillions;
  // Use the actual payroll and commercial calendar. The other clubs are read only for loan shares.
  const plan:GameSave={...save,clubs:[c],marketClubs:tradingClubs(save).filter(other=>other.id!==c.id),
    financeHistory:[],payroll:structuredClone(save.payroll),cashHistory:[]};
  const entries:Entry[]=[];
  function add(date:string,category:Category,amount:number){
    if(amount&&date>=today&&date<=through)entries.push({date,category,amount:money(amount)});
  }
  const schedule=new Map<string,(()=>void)[]>();
  function at(date:string,action:()=>void){
    if(date<today||date>through)return;
    const day=schedule.get(date)??[];
    day.push(action);
    schedule.set(date,day);
  }
  for(const deal of save.signedSales??[]){
    if(deal.sellerId!==c.id&&deal.buyerId!==c.id)continue;
    at(deal.date,()=>{
      if(deal.sellerId===c.id){
        add(deal.date,'vendas',deal.fee);
        c.players=c.players.filter(p=>p.id!==deal.playerId);
      }else{
        add(deal.date,'parcelas',-deal.fee);
        const p=plan.marketClubs?.find(other=>other.id===deal.sellerId)?.players.find(q=>q.id===deal.playerId);
        if(p)c.players.push(p);
      }
    });
  }
  const games=[...save.fixtures,...save.cupFixtures??[]].filter(f=>!f.played&&(f.homeClubId===c.id||f.awayClubId===c.id))
    .sort((a,b)=>a.dateIso.localeCompare(b.dateIso));
  const dues=structuredClone(save.installments??[]);
  function play(f:Fixture){
    const date=f.dateIso;
    if(f.homeClubId===c.id)add(date,'bilheteria',f.ticketRevenueM??ticketEconomics(c,gameType(f,save.clubs.length),plan.fanConfidence).expectedRevenueM);
    add(date,'bicho',-(save.bonuses?.[f.id]??0));
    if(f.competition==='cup')return;
    for(const line of dues){
      if(!line.remaining||line.nextYear>save.seasonYear||line.nextYear===save.seasonYear&&line.nextRound>f.round)continue;
      const balance=line.balanceM??line.remaining*line.amountM;
      const paid=line.remaining===1?balance:line.amountM;
      if(line.buyerId===c.id)add(date,'parcelas',-paid);
      if(line.sellerId===c.id)add(date,'vendas',paid);
      line.balanceM=money(balance-paid);
      line.remaining--;line.nextRound++;
    }
    add(date,'manutencao',-clubMaintenance(c));
    advanceCampusProjects(c);
    for(const facility of Object.values(c.facilities)){
      if(facility.upgradingRoundsLeft>0&&--facility.upgradingRoundsLeft===0&&facility.level<5)facility.level++;
    }
  }
  for(const f of games){
    at(f.dateIso,()=>play(f));
    const host=save.clubs.find(other=>other.id===f.homeClubId);
    if(f.awayClubId!==c.id||!host||!travelLoad(c,host)||(!f.isDerby&&!c.rivalClubIds.includes(host.id)&&f.competition!=='cup'))continue;
    if(save.trip?.fixtureId===f.id&&save.trip.hotel)continue;
    add(addDays(f.dateIso,-1),'viagens',save.hotelPreference==='reserved'?-.08:-.03);
  }
  for(const date of [...schedule.keys()].sort()){
    advanceFinanceCalendar(plan,date,save.clubs.length);
    for(const action of schedule.get(date)!)action();
  }
  // Salaries are posted on the closing day when the clock enters the following month.
  advanceFinanceCalendar(plan,addDays(through,1),save.clubs.length);
  for(const r of plan.financeHistory){
    if(r.dateIso&&r.category in headings)add(r.dateIso,r.category as Category,r.amountM);
  }
  entries.sort((a,b)=>a.date.localeCompare(b.date));
  function period(from:string,to:string){
    const totals=Object.fromEntries(Object.keys(headings).map(k=>[k,0])) as Record<Category,number>;
    let initial=opening,income=0,expenses=0,fixed=0,estimated=0;
    for(const r of entries){
      if(r.date>to)break;
      if(r.date<from){initial+=r.amount;continue;}
      totals[r.category]=money(totals[r.category]+r.amount);
      if(r.amount>0)income+=r.amount;
      else expenses+=r.amount;
      if(variable.includes(r.category))estimated+=r.amount;
      else fixed+=r.amount;
    }
    return {from,to,initial:money(initial),income:money(income),expenses:money(expenses),fixed:money(fixed),estimated:money(estimated),
      profit:money(income+expenses),closing:money(initial+income+expenses),totals};
  }
  let cash=opening,negative=opening<0?today:undefined;
  entries.forEach((e,i)=>{
    cash=money(cash+e.amount);
    if(!negative&&cash<0&&entries[i+1]?.date!==e.date)negative=e.date;
  });
  return {opening,free:availableCash(save,team)-(project?.cost??0),reserved:reservedCash(save,c.id),negative,entries,
    month:period(start,end),season:period(today,seasonEnd)};
}
