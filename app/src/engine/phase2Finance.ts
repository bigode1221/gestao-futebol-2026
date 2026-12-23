import { settlePayroll } from './payroll';
import type { Club, Fixture, GameSave, FinanceLedgerItem, Player } from './types';
import { stadiumCapacity } from './clubCampus';
import { availableCash } from './transferMarket';
import { divisionFinanceScale } from './financeBalance';
import { sectorCapacities } from './sectorAttendance';
import type { TicketEconomicsResult } from './facilities';
export const GAME_TYPES=['Jogo comum','Reta final da liga','Oitavas','Quartas','Semifinal','Final'] as const;
export const SECTORS=['Geral','Arquib.','Cadeiras','Camarotes'] as const;
export const SPACES=['Master','Secundário','Material'] as const;
export type GameType=typeof GAME_TYPES[number];export type Sector=typeof SECTORS[number];export type Space=typeof SPACES[number];
export type Prices=Record<GameType,Record<Sector,number>>;
export type Sponsor={name:string;monthly:number;signing:number;remaining:number;reputation:number};
export type Commerce={prices:Prices;presets:{name:string;prices:Prices}[];shirtPrice:number;membersPrice:number;annualPrice:number;members:number;sponsors:Partial<Record<Space,Sponsor>>;vacant:Partial<Record<Space,string>>;lastMonth?:string;shirtMonths:{month:string;count:number;revenue:number;players:Record<string,number>}[];salePenalty?:number;starBoost?:number;};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));const money=(n:number)=>Math.round(n*100)/100;
export const averageRating=(p:Player)=>p.stats.jogos?p.stats.notaAcumulada/p.stats.jogos:6;
export const fanbase=(c:Club)=>Math.round(15000*Math.pow(1.105,Math.max(0,c.reputation-45)));
export function fairTicket(c:Club,type:GameType,sector:Sector){const divScale=divisionFinanceScale(c.division);return Math.max(10,Math.round((36+c.facilities.stadium.level*11+(c.reputation-65)*.85)*Math.max(.55,Math.sqrt(divScale))*[1,1.12,1.2,1.35,1.55,1.8][GAME_TYPES.indexOf(type)]*[.55,.85,1.25,2.3][SECTORS.indexOf(sector)]));}
export function sponsorOffer(c:Club,space:Space,option=0):Sponsor{const divScale=divisionFinanceScale(c.division);const base=(.5+Math.max(0,c.reputation-50)*.055)*divScale*[1,.55,.4][SPACES.indexOf(space)];return {name:[['Vértice','Horizonte','Nexo'],['Pulso','Norte','Ponto'],['Arena','Trilha','Ritmo']][SPACES.indexOf(space)][option%3],monthly:money(base*[1,.87,1.07][option%3]),signing:money(base*[1.5,2,0.6][option%3]),remaining:[24,12,36][option%3],reputation:c.reputation};}
export function commerce(c:Club):Commerce{if(c.commerce)return c.commerce;const prices=Object.fromEntries(GAME_TYPES.map(t=>[t,Object.fromEntries(SECTORS.map(s=>[s,fairTicket(c,t,s)]))])) as Prices;return {prices,presets:[],shirtPrice:180,membersPrice:40,annualPrice:408,members:Math.max(100,Math.round(fanbase(c)*.012)),sponsors:Object.fromEntries(SPACES.map(s=>[s,sponsorOffer(c,s)])),vacant:{},shirtMonths:[]};}
export function demand(ratio:number){return clamp(ratio<=1?1.08-.08*ratio:Math.pow(ratio,-2.7),.035,1);}
export function gameType(f:Fixture,clubs:number):GameType{if(f.competition==='continental'){if(f.continentalStage==='Final')return 'Final';if(f.continentalStage==='Semifinal')return 'Semifinal';if(f.continentalStage==='Quartas')return 'Quartas';return 'Oitavas';}return f.competition==='cup'?(f.cupStage==='Final'||f.cupStage==='Semifinal'||f.cupStage==='Quartas'?f.cupStage:'Oitavas'):f.round>=Math.ceil((clubs-1)*2*.82)?'Reta final da liga':'Jogo comum';}
export function sectorDetails(c:Club,type:GameType,fan:number){const state=commerce(c),caps=sectorCapacities(c);return SECTORS.map((sector)=>{const capacity=caps[sector];const fair=fairTicket(c,type,sector),price=state.prices[type][sector],ratio=price/fair;const occupancy=clamp(demand(ratio)*(.83+fan*.002),.03,1);return {sector,capacity,fair,price,occupancy};});}
export function ticketEconomics(c:Club,type:GameType,fan:number):TicketEconomicsResult{const rows=sectorDetails(c,type,fan),capacity=rows.reduce((n,r)=>n+r.capacity,0);let members=Math.min(Math.floor(Math.min(commerce(c).members,fanbase(c)*.012*demand(commerce(c).membersPrice/40)*1.55)*.15),Math.floor(capacity*.4)),attendance=0,revenue=0;for(const r of rows){const seats=Math.min(r.capacity,members);members-=seats;const paying=Math.min(r.capacity-seats,Math.round(r.capacity*r.occupancy));attendance+=seats+paying;revenue+=paying*r.price;}const occupancy=attendance/capacity,ratio=rows.reduce((n,r)=>n+r.price/r.fair*r.capacity,0)/capacity;return {capacity,fairPrice:fairTicket(c,type,'Arquib.'),occupancyPct:Math.round(occupancy*100),expectedAttendance:attendance,expectedRevenueM:money(revenue/1e6),homeAdvantageBonusPct:Math.round(occupancy*(4+c.facilities.stadium.level*1.6)),fanMoodDelta:ratio>1.45?-9:ratio>1.15?-3:ratio<.85?3:1,verdict:ratio>1.45?'Abusivo (Boicote!)':ratio>1.15?'Caro':ratio<.85?'Popular (Caldeirão)':'Preço Justo'};}
export function shirtRank(c:Club,fan:number){const state=commerce(c);const total=Math.round(fanbase(c)*.003*(.5+fan/100)*demand(state.shirtPrice/180)*(state.salePenalty? .8:1)*(state.starBoost?1.2:1));const weights=c.players.map(p=>({p,w:Math.pow(Math.max(1,p.overall)/65,3)*(p.macroPosition==='ATA'?1.5:1)*Math.max(.5,averageRating(p)/6)*(p.isNewgen?1.15:1)}));const sum=weights.reduce((n,x)=>n+x.w,0)||1;return weights.map(({p,w})=>({id:p.id,name:p.name,count:Math.floor(total*w/sum)})).sort((a,b)=>b.count-a.count);}
export function memberRevenue(c:Club){const m=commerce(c),base=fanbase(c)*.012,monthlyDemand=demand(m.membersPrice/40),annualDemand=demand(m.annualPrice/408),monthlyPaying=Math.min(m.members*.7,base*.7*monthlyDemand*1.55),annualPaying=Math.min(m.members*.3,base*.3*annualDemand*1.55);return money((monthlyPaying*m.membersPrice+annualPaying*m.annualPrice/12)/1e6);}
export function recordMoney(s:GameSave,c:Club,label:string,amount:number,category:FinanceLedgerItem['category'],id:string,date=s.currentDateIso){c.budgetMillions=money(c.budgetMillions+amount);if(c.id===s.userClubId)s.financeHistory.unshift({id,round:s.currentRound,dateIso:date,label,amountM:money(amount),category});}
export function monthOffset(month:string,n:number){const d=new Date(month+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7);}
export function leagueRights(club: Club, leagueSize: number) {
  const equalShare = 4.10;
  const audienceShare = Math.max(0, club.reputation - 65) * .041;
  const solidarityShare = Math.max(0, 75 - club.reputation) * .065;
  const divScale = divisionFinanceScale(club.division);
  return money((equalShare + audienceShare + solidarityShare) * Math.min(1, Math.sqrt(leagueSize / 20)) * divScale);
}

export function settleCommerce(save: GameSave, previousDate: string, leagueSize=save.clubs.length) {
  const from = previousDate.slice(0, 7), to = save.currentDateIso.slice(0, 7);
  if (to <= from) return;
  for (const club of save.clubs) {
    const m = club.commerce ??= commerce(club);
    for (let month = from, count = 0; month < to && count < 24; month = monthOffset(month, 1), count++) {
      if (m.lastMonth && month <= m.lastMonth) continue;
      const isUser = club.id === save.userClubId;
      const date = monthOffset(month, 1) + '-01';
      const fan = isUser ? save.fanConfidence : 72;
      recordMoney(save, club, 'Direitos de transmissão da liga', leagueRights(club, leagueSize), 'direitos', `tv-${club.id}-${month}`, date);
      const rank = shirtRank(club, fan);
      const units = rank.reduce((n, r) => n + r.count, 0), revenue = money(units * m.shirtPrice / 1e6);
      m.shirtMonths = [...m.shirtMonths, { month, count: units, revenue, players: Object.fromEntries(rank.map(r => [r.id, r.count])) }].slice(-24);
      recordMoney(save, club, 'Loja de camisas', revenue, 'loja', `shirts-${club.id}-${month}`, date);
      const target = fanbase(club) * .012 * demand(m.membersPrice / 40) * (.55 + fan / 100);
      const retention = m.annualPrice <= m.membersPrice * 10.8 ? .4 : 1;
      m.members = Math.max(0, Math.round(m.members + (target - m.members) * (target < m.members ? .2 * retention : .2)));
      recordMoney(save, club, 'Sócios-torcedores', memberRevenue(club), 'socios', `members-${club.id}-${month}`, date);
      for (const space of SPACES) {
        if (!m.sponsors[space] && !isUser && (!m.vacant[space] || m.vacant[space]! <= month)) {
          const offer = sponsorOffer(club, space, club.budgetMillions < 0 ? 1 : 0);
          m.sponsors[space] = offer;
          recordMoney(save, club, `Luvas: ${offer.name}`, offer.signing, 'patrocinio', `cpu-sign-${club.id}-${space}-${month}`, date);
        }
        const sponsor = m.sponsors[space];
        if (sponsor) {
          recordMoney(save, club, `Patrocínio ${space}: ${sponsor.name}`, sponsor.monthly, 'patrocinio', `sponsor-${club.id}-${space}-${month}`, date);
          if (--sponsor.remaining <= 0) delete m.sponsors[space];
        }
      }
      m.salePenalty = Math.max(0, (m.salePenalty ?? 0) - 1);
      m.starBoost = Math.max(0, (m.starBoost ?? 0) - 1);
      m.lastMonth = month;
      if (isUser) {
        save.cashHistory = [...save.cashHistory ?? [], { month, balance: club.budgetMillions, clubId: club.id }].slice(-24);
        if (m.shirtPrice > 270) save.fanConfidence = Math.max(0, save.fanConfidence - 2);
      }
    }
  }
}

export function advanceFinanceCalendar(save: GameSave, target: string, leagueSize=save.clubs.length) {
  if (target < save.currentDateIso) return;
  save.payroll ??= { through: save.currentDateIso, accrued: {} };
  let previous = save.currentDateIso;
  while (previous.slice(0, 7) < target.slice(0, 7)) {
    const boundary = monthOffset(previous.slice(0, 7), 1) + '-01';
    save.currentDateIso = boundary;
    settlePayroll(save);
    settleCommerce(save, previous, leagueSize);
    previous = boundary;
  }
  save.currentDateIso = target;
  settlePayroll(save);
}

export const sponsorPenalty=(sp:Sponsor)=>money(sp.monthly*sp.remaining*.25);
export function cancelSponsor(s:GameSave,space:Space){const next=structuredClone(s),c=next.clubs.find(c=>c.id===s.userClubId)!;const m=c.commerce??(c.commerce=commerce(c)),sp=m.sponsors[space];if(!sp||availableCash(next,c)<sponsorPenalty(sp))return null;recordMoney(next,c,`Multa patrocínio ${space}`,-sponsorPenalty(sp),'patrocinio',`cancel-${space}-${s.currentDateIso}`);delete m.sponsors[space];m.vacant[space]=monthOffset(s.currentDateIso.slice(0,7),c.reputation>=sp.reputation+5?1:3);return next;}
export function signSponsor(s:GameSave,space:Space,option:number){const next=structuredClone(s),c=next.clubs.find(c=>c.id===s.userClubId)!;const m=c.commerce??(c.commerce=commerce(c));if(m.sponsors[space]||(m.vacant[space]??'')>s.currentDateIso.slice(0,7)||option<0||option>2)return null;const sp=sponsorOffer(c,space,option);m.sponsors[space]=sp;recordMoney(next,c,`Luvas: ${sp.name}`,sp.signing,'patrocinio',`sign-${space}-${s.currentDateIso}`);return next;}
export function importantFixture(s:GameSave,f:Fixture){const c=s.clubs.find(c=>c.id===s.userClubId);return !!f.isDerby||f.competition==='cup'||f.competition==='continental'||!!c?.rivalClubIds.includes(f.homeClubId===s.userClubId?f.awayClubId:f.homeClubId)||f.round>=Math.ceil((s.clubs.length-1)*2*.85);}
export function bonusOptions(s:GameSave){const c=s.clubs.find(c=>c.id===s.userClubId)!;const cash=Math.max(0,availableCash(s,c));return [0,.008,.02,.045].map(v=>money(cash*v));}
export function promisedBonus(s:GameSave,f:Fixture){const club=s.clubs.find(c=>c.id===s.userClubId);return club?Math.max(0,Math.min(s.bonuses?.[f.id]??0,availableCash(s,club))):0;}
export function settleBonus(s:GameSave,f:Fixture,won:boolean){const c=s.clubs.find(c=>c.id===s.userClubId);const amount=s.bonuses?.[f.id]??0;if(c&&won&&amount>0){recordMoney(s,c,'Bicho de vitória',-Math.min(amount,Math.max(0,availableCash(s,c))),'bicho',`bonus-${f.id}`);for(const p of c.players){p.morale=Math.min(99,p.morale+3);p.intimacy=Math.min(99,p.intimacy+2);}}if(s.bonuses)delete s.bonuses[f.id];}

export function trimLedger(s:GameSave){const cutoff=monthOffset(s.currentDateIso.slice(0,7),-24)+'-01';return s.financeHistory.map(e=>({...e,dateIso:e.dateIso??s.currentDateIso})).filter(e=>e.dateIso>=cutoff).sort((a,b)=>b.dateIso.localeCompare(a.dateIso)).slice(0,400);}
