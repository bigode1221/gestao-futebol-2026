import {refuseEffect,cohort,fromAcademy,publish,clearIssue} from './clubLife';
import {marketClub,marketClubs,tradingClubs,writableClub} from './marketClubs';
import {story} from './careerScenes';
import { addDays, calendarDays } from './clubWeek';
import { payrollRates, settlePayroll } from './payroll';
import { ensureClubShirtNumbers } from './shirtNumbers';
import { commerce, shirtRank } from './phase2Finance';
import {recordConfidence} from './confidence';
import { registerSellOnClause, settleSellOnClauseOnResale } from './financeBalance';
import { logCareerDecision, recordRivalryTransfer } from './careerMemory';
import { tryGenerateForeignIncomingBid } from './internationalMarket';
import type { Club, GameSave, Player, TeamTactic } from './types';
import { calculateRoleAffinity } from './roles';
export type SquadStatus='titular'|'rotacao'|'promessa';
export type Contract={until:number;untilIso?:string;status:SquadStatus};
export type Loan={ownerId:string;until:number;originalWage:number;share:number;originalContract:Contract;startMinutes?:number;coach?:string;partner?:boolean;startDay?:string};
export type ScoutReport={clubId:string;playerId:string;remaining:number;level:number};
export type Installment={id:string;buyerId:string;sellerId:string;amountM:number;remaining:number;nextYear:number;nextRound:number;balanceM?:number};
export type DealKind='buy'|'sell'|'loan'|'renew'|'free';
export type Deal={buyerId?:string;loanOut?:boolean;kind:DealKind;playerId:string;clubId:string;fee:number;wage:number;years:number;status:SquadStatus;installments:number;loanShare:number};
const money=(n:number)=>Math.round(n*100)/100;
const valid=(n:number,a:number,b:number)=>Number.isFinite(n)&&n>=a&&n<=b;
export const contractOf=(p:Player,year:number):Contract=>p.contract??{until:year+2,status:p.age<21?'promessa':'rotacao'};
export const windowOpen=(s:GameSave)=>s.currentRound<=5||s.currentRound>=Math.ceil((s.clubs.length-1)*.9)&&s.currentRound<=Math.ceil((s.clubs.length-1)*.9)+5;
export function weeklyPayroll(club:Club,save?:GameSave){return money(payrollRates(save?tradingClubs(save):[club]).get(club.id) ?? 0);}
export function weeklySponsor(club:Club){return money(.9+Math.max(0,club.reputation-60)*.045);}
export function reservedCash(s:GameSave,clubId:string){return money((s.signedSales??[]).filter(a=>a.buyerId===clubId).reduce((sum,a)=>sum+a.fee,0)+(s.installments??[]).filter(i=>i.buyerId===clubId).reduce((n,i)=>n+(i.balanceM??i.amountM*i.remaining),0));}
export function availableCash(s:GameSave,club:Pick<Club,"id"|"budgetMillions">){return money(club.budgetMillions-reservedCash(s,club.id));}
function canLose(c:Club,p:Player){return c.players.length>16&&(p.macroPosition!=='GOL'||c.players.filter(q=>q.macroPosition==='GOL').length>2);}
export function repairTactics(club:Club){const players=club.players;const map=new Map(players.map(p=>[p.id,p]));const fix=(t:TeamTactic)=>{const used=new Set<string>();for(const slot of t.slots){if(slot.playerId&&map.has(slot.playerId)&&!used.has(slot.playerId)){used.add(slot.playerId);continue;}slot.playerId=null;}for(const slot of t.slots){if(slot.playerId)continue;const next=players.filter(p=>!used.has(p.id)&&p.injuryDays<=0&&(slot.macroHint==='GOL'?p.macroPosition==='GOL':p.macroPosition!=='GOL')).sort((a,b)=>calculateRoleAffinity(b, slot.roleId, slot.x)-calculateRoleAffinity(a, slot.roleId, slot.x))[0];if(next){slot.playerId=next.id;used.add(next.id);}}t.benchIds=players.filter(p=>!used.has(p.id)&&p.injuryDays<=0).sort((a,b)=>b.overall-a.overall).slice(0,9).map(p=>p.id);for(const key of ['captainId','penaltyTakerId','freeKickTakerId','cornerTakerId'] as const)if(t.setPieces[key]&&!map.has(t.setPieces[key]!))t.setPieces[key]=null;};fix(club.tactic);for(const t of club.savedTactics??[])fix(t);}
function ledger(s:GameSave,clubId:string,label:string,amountM:number,id:string,category:'transferencia'|'salarios'|'patrocinio'|'manutencao'='transferencia'){if(clubId===s.userClubId)s.financeHistory.unshift({id,round:s.currentRound,dateIso:s.currentDateIso,label,amountM:money(amountM),category});}
export function exitCapacity(s:GameSave,c:Club){
  const own=c.players.filter(p=>!p.loan&&!s.signedSales?.some(a=>a.playerId===p.id));
  return {spots:Math.max(0,own.length-16),keepers:own.filter(p=>p.macroPosition==='GOL').length};
}
export function exitBlock(s:GameSave,c:Club,p:Player,immediate=true){
  if(p.loan)return 'Atleta emprestado.';
  if(s.signedSales?.some(a=>a.playerId===p.id))return 'Já há uma saída assinada.';
  const {spots,keepers}=exitCapacity(s,c);
  if(!spots)return 'Mínimo de 16 atletas próprios após as saídas assinadas.';
  if(p.macroPosition==='GOL'&&keepers<=2)return 'É preciso manter dois goleiros próprios.';
  if(immediate&&!windowOpen(s))return 'Janela fechada para saída imediata.';
  return '';
}
type Role='Titular'|'Reserva';
function placement(c:Club,p:Player){
  const group=p.macroPosition;
  const positions=Math.max(1,c.tactic.slots.filter(sl=>sl.macroHint===group).length);
  const peers=c.players.filter(q=>q.macroPosition===group&&!q.injuryDays).sort((a,b)=>b.overall-a.overall);
  const first=peers[positions-1]?.overall??0;
  const role:Role=first<=p.overall?'Titular':'Reserva';
  const depth=positions+Math.ceil(positions*.6);
  const missing=peers.length<depth;
  const improves=p.overall>(peers[depth-1]?.overall??0);
  const fit=role==='Titular'?p.overall>first||missing:improves&&p.overall>=first-12;
  const reason=role==='Titular'?'Disputa a vaga entre os titulares':'Reforço para o banco';
  const fillsSide=group!=='GOL'&&c.tactic.slots.some(slot=>slot.macroHint===group&&Math.abs(slot.x-50)>19&&
    calculateRoleAffinity(p,slot.roleId,slot.x)>Math.max(60,...peers.map(r=>calculateRoleAffinity(r,slot.roleId,slot.x)))+3);
  const score=(fillsSide?1.5:0)+(missing?9:0)+Math.min(10,p.overall-first)+(role==='Titular'?4:0);
  return {role,fit,missing,reason:reason+(fillsSide?' · encaixe no corredor':'')+' · '+group+' · '+peers.length+' disponíveis',score};
}
export function destinations(s:GameSave,seller:Club,p:Player,loan=false,immediate=true){
  const blocked=exitBlock(s,seller,p,immediate);
  const candidates:{club:Club,fee:number,role:Role,reason:string,urgent:boolean,score:number}[]=[];
  if(blocked)return {offers:candidates,blocked};
  const league=new Set(s.clubs.map(c=>c.id));
  let error='Sem clube com vaga no elenco.';
  for(const club of marketClubs(s)){
    if(club.id===seller.id||s.excludeLeagueBuyers&&league.has(club.id)||s.excludeRivals&&seller.rivalClubIds.includes(club.id)||!hasRoom(s,club))continue;
    const fit=placement(club,p);
    if(!fit.fit){if(error.startsWith('Sem clube'))error='Sem necessidade nesta posição.';continue;}
    if(!loan&&club.reputation<seller.reputation-22){if(!error.includes('caixa'))error='Reputação dos interessados insuficiente.';continue;}
    const price=loan?.10:.82+(fit.role==='Titular'?.05:0)+(fit.missing?.035:0)+draw(p.id+club.id)*.045;
    const fee=money(p.marketValue*price);
    if(availableCash(s,club)<fee+p.wageWeekly/1000*4*(loan?.65:1)){error='Sem caixa para taxa e salário nos clubes interessados.';continue;}
    candidates.push({club,fee,role:fit.role,reason:fit.reason,urgent:fit.missing,score:fit.score+draw(s.id+p.id+club.id)*6});
  }
  candidates.sort((a,b)=>b.score-a.score||b.fee-a.fee);
  return {offers:candidates.slice(0,3),blocked:candidates.length?'':error};
}
export function eligibleBuyer(s:GameSave,seller:Club,p:Player){return destinations(s,seller,p).offers[0]?.club;}
export function nextSigningDay(s:GameSave){
  const middle=Math.ceil((s.clubs.length-1)*.9);
  const match=s.fixtures.find(f=>f.round===middle-1);
  return s.currentRound<middle&&match&&match.dateIso>=s.currentDateIso?match.dateIso:(s.seasonYear+1)+'-01-01';
}
const stage=(s:GameSave|undefined,c:Club)=>s?.continentalState?.brazilianLibertadoresIds.includes(c.id)?2:s?.continentalState?.brazilianSulIds.includes(c.id)?1:0;
export function quoteDeal(s:GameSave,kind:DealKind,clubId:string,playerId:string):{deal:Deal;minimum:number;wageMin:number;message:string}|null{const me=s.clubs.find(c=>c.id===s.userClubId),c=marketClub(s,clubId);const p=kind==='free'?s.freeAgents?.find(p=>p.id===playerId):c?.players.find(p=>p.id===playerId);if(!me||!p||(!c&&kind!=='free'))return null;const ct=contractOf(p,s.seasonYear);const important=c?.tactic.slots.some(v=>v.playerId===p.id)??false;const competing=kind==='buy'&&s.life?.race?.player===p.id?s.life.race.fee:0;const exposed=kind==='buy'&&s.newsroom?.observed.some(v=>v.target===playerId&&v.club===clubId&&v.raised&&!v.closed);const baseFee=competing?money(competing+.01):kind==='sell'?(destinations(s,me,p).offers[0]?.fee??money(p.marketValue*.85)):kind==='loan'?money(p.marketValue*.10):kind==='free'||kind==='renew'?0:money(p.marketValue*(p.transferListed?.9:ct.until<=s.seasonYear?.87:important?1.15:1.0));const fee=exposed?money(baseFee*1.05):baseFee;const wageMin=Math.max(1,Math.ceil(p.wageWeekly*(kind==='renew'?1.08:kind==='free'?1:1.06+(c&&kind==='buy'?(stage(s,c)-stage(s,me))*.04:0))));const deal:Deal={kind,clubId,playerId,fee,wage:wageMin,years:p.age>=32?1:3,status:p.overall>=me.players.reduce((n,p)=>n+p.overall,0)/Math.max(1,me.players.length)+4?'titular':'rotacao',installments:1,loanShare:.65};return {deal,minimum:kind==='sell'?0:fee,wageMin,message:kind==='sell'?'Oferta de clube interessado.':kind==='loan'?'Empréstimo até o fim da temporada, sem opção automática de compra.':kind==='renew'?'Negocie a duração, o salário e o espaço prometido.':'Valor pedido pelo clube; o atleta também precisa aceitar.'};}
export function executeDeal(save:GameSave,d:Deal):{save:GameSave;ok:boolean;message:string}{const fail=(message:string)=>({save,ok:false,message});const me=save.clubs.find(c=>c.id===save.userClubId),other=marketClub(save,d.clubId);const p=d.kind==='free'?save.freeAgents?.find(p=>p.id===d.playerId):other?.players.find(p=>p.id===d.playerId);if(!me||!p||(!other&&d.kind!=='free'))return fail('Atleta indisponível.');const q=quoteDeal(save,d.kind,d.clubId,d.playerId);if(!q)return fail('Oferta expirada.');if(!valid(d.fee,0,10000)||!valid(d.wage,1,10000)||!Number.isInteger(d.years)||!valid(d.years,1,5)||!Number.isInteger(d.installments)||!valid(d.installments,1,3)||!valid(d.loanShare,.5,1)||!['titular','rotacao','promessa'].includes(d.status))return fail('Condições inválidas.');if(save.signedSales?.some(a=>a.playerId===p.id))return fail('Já há uma transferência assinada.');
 if(d.kind==='sell'&&!d.loanOut&&p.marketRule?.club===me.id&&(p.marketRule.locked||q.deal.fee<(p.marketRule.floor??0)))return fail('O jogador está protegido pela política de venda em Bastidores.');
 if(p.loan)return fail('Atleta emprestado não pode mudar de clube nem renovar aqui.');if(d.kind!=='renew'&&d.kind!=='free'&&d.kind!=='buy'&&!windowOpen(save))return fail('Janela fechada.');if((d.kind==='sell'||d.kind==='renew')&&other?.id!==me.id)return fail('Atleta não pertence ao clube.');if((d.kind==='buy'||d.kind==='loan')&&other?.id===me.id)return fail('Atleta já está no elenco.');if((d.kind==='buy'||d.kind==='loan'||d.kind==='sell')&&other&&!canPromiseSale(save,other,p))return fail('O elenco vendedor ficaria sem atletas suficientes.');if(d.kind!=='sell'&&d.kind!=='renew'&&!hasRoom(save,me))return fail('Elenco cheio (32).');if(d.kind!=='sell'&&d.kind!=='loan'&&d.wage<q.wageMin)return fail(`Agente pede pelo menos R$ ${q.wageMin} mil/semana.`);if((d.kind==='buy'||d.kind==='loan')&&d.fee<q.minimum)return fail(`Clube pede R$ ${q.minimum}M. Faça uma contraproposta.`);if(d.kind==='loan'&&d.loanShare<.65)return fail('Clube exige no mínimo 65% do salário.');if((d.kind==='buy'||d.kind==='free')&&other&&me.reputation+(me.campus?.hospitality?.level??0)*2+12<other.reputation&&p.hidden.ambicao>=13&&d.status!=='titular')return fail('O atleta exige status de titular para aceitar a mudança.');const list=d.kind==='sell'?destinations(save,me,p,!!d.loanOut):undefined;
 const offer=list?.offers.find(o=>!d.buyerId||o.club.id===d.buyerId);
 const buyer=d.kind==='sell'?offer?.club:me;if(!buyer)return fail('Nenhum comprador com caixa e necessidade de elenco.');const fee=d.kind==='sell'?offer!.fee:d.kind==='renew'||d.kind==='free'?0:money(d.fee);if(availableCash(save,buyer)<fee)return fail('Caixa livre insuficiente (inclui parcelas já comprometidas).');const next=structuredClone(save);settlePayroll(next);const b=writableClub(next,buyer.id)!,seller=other?writableClub(next,other.id):undefined;const player=d.kind==='free'?next.freeAgents!.find(p=>p.id===d.playerId)!:seller!.players.find(p=>p.id===d.playerId)!;const id=`deal-${save.seasonYear}-${save.currentRound}-${player.id}-${d.kind}`;
 if(d.kind==='buy'&&seller&&!windowOpen(save)){
   const date=nextSigningDay(save),ct=contractOf(p,save.seasonYear);
   if((ct.untilIso??ct.until+'-12-31')<date)return fail('O contrato termina antes da próxima janela.');
   if(p.marketRule?.club===seller.id&&(p.marketRule.locked||fee<(p.marketRule.floor??0)))return fail('O clube recusou liberar o atleta nessas condições.');
   if(d.installments!==1)return fail('Uma compra agendada exige pagamento integral na apresentação.');
   (next.signedSales??=[]).push({id,playerId:p.id,buyerId:b.id,sellerId:seller.id,date,fee,arrival:{status:d.status,years:d.years,wage:d.wage}});
   publish(next,id,'Mercado',b.id,p.name+' assina com o '+b.shortName,'O atleta fica no '+seller.shortName+' até se apresentar em '+date.split('-').reverse().join('/')+'.');
   return {save:next,ok:true,message:p.name+' · vaga e R$ '+fee+' mi reservados até '+date.split('-').reverse().join('/')+'.'};
 }
 if(next.life?.race?.player===p.id&&d.kind==='buy'){
   const plan=next.life.plans[next.life.race.buyer];if(plan)plan.message='Busca alternativa para '+p.macroPosition;
   delete next.life.race;
   publish(next,id+'-race','Mercado',me.id,me.shortName+' vence a disputa por '+p.name,'A proposta de R$ '+fee.toFixed(2).replace('.',',')+' mi superou a concorrência.');
 }
 if(d.kind==='renew'){player.contract={until:save.seasonYear+d.years-1,status:d.status};player.wageWeekly=d.wage;player.morale=Math.min(99,player.morale+3);const increase=d.wage/Math.max(1,p.wageWeekly);if(increase>1.75)recordConfidence(next,id,'Renovação com aumento salarial elevado',-Math.min(4,Math.ceil(increase-1.5)),0);return {save:next,ok:true,message:`Contrato renovado até ${player.contract.until}.`};}
 if(seller){next.incomingBids=next.incomingBids?.filter(a=>a.playerId!==p.id);const star=shirtRank(seller,next.fanConfidence).slice(0,3).some(r=>r.id===player.id);if(star){seller.commerce=commerce(seller);seller.commerce.salePenalty=2;}seller.players=seller.players.filter(p=>p.id!==player.id);if(d.kind==='buy'||d.kind==='sell'){settleSellOnClauseOnResale(next,player.id,fee,b.name);player.formerClubIds=Array.from(new Set([...(player.formerClubIds??[]),seller.id])).slice(-6);recordRivalryTransfer(next,seller,b,player.name);}}else next.freeAgents=next.freeAgents?.filter(p=>p.id!==player.id);if(player.overall>=Math.max(70,...b.players.map(p=>p.overall))-2){b.commerce=commerce(b);b.commerce.starBoost=2;}b.players.push(player);ensureClubShirtNumbers(b);player.transferListed=false;player.scouted=b.id===save.userClubId;player.morale=80;player.intimacy=70;player.matchConfidence=70;
 if(d.kind==='sell'&&!d.loanOut&&seller&&seller.id===next.userClubId){if(fromAcademy(seller,player)){const g=cohort(next,seller.id,player);g.sales=money(g.sales+fee);}player.farewellMood=p.morale<43?'tense':p.transferListed?'neutral':'good';if(player.academyClubId===seller.id&&player.academyCohortYear){const coh=next.academyCohorts?.find(x=>x.clubId===seller.id&&x.cohortYear===player.academyCohortYear);if(coh)coh.salesRevenueM=money(coh.salesRevenueM+fee);}if(fee>=4){logCareerDecision(next,{kind:'venda_estrela',title:`Venda de ${player.name} (#${player.shirtNumber??'—'})`,clubId:seller.id,playerId:player.id,playerName:player.name,shirtNumber:player.shirtNumber,amountM:fee,buyerOrTargetName:b.name,summary:`Vendido ao ${b.name} por R$ ${fee}M.`});}}
 if(d.kind==='buy'&&b.id===next.userClubId&&fee>=6){logCareerDecision(next,{kind:'contratacao_impacto',title:`Contratação de ${player.name}`,clubId:b.id,playerId:player.id,playerName:player.name,shirtNumber:player.shirtNumber,amountM:-fee,buyerOrTargetName:seller?.name,summary:`Contratado${seller?` do ${seller.name}`:''} por R$ ${fee}M (OVR ${player.overall}).`});}
 const isLoan=d.kind==='loan'||d.kind==='sell'&&!!d.loanOut; if(isLoan&&seller){player.loan={startDay:next.currentDateIso,startMinutes:player.stats.minutes??0,coach:b.manager.name,ownerId:seller.id,until:save.seasonYear,originalWage:player.wageWeekly,share:d.kind==='sell'?.65:d.loanShare,originalContract:contractOf(player,save.seasonYear)};}else if(d.kind!=='sell'){player.wageWeekly=d.wage;player.contract={until:save.seasonYear+d.years-1,status:d.status};}else{player.contract={until:save.seasonYear+2,status:offer?.role==='Titular'?'titular':'rotacao'};}
 const n=d.kind==='buy'?d.installments:1,first=money(fee/n);b.budgetMillions=money(b.budgetMillions-first);if(seller)seller.budgetMillions=money(seller.budgetMillions+first);ledger(next,b.id,`Contratação: ${player.name} (1/${n})`,-first,id+'-buy');if(seller)ledger(next,seller.id,`Negociação: ${player.name} (1/${n})`,first,id+'-sell');if(n>1&&seller){next.installments=[...(next.installments??[]),{id,buyerId:b.id,sellerId:seller.id,amountM:Math.floor((fee-first)/(n-1)*100+1e-6)/100,balanceM:money(fee-first),remaining:n-1,nextYear:save.seasonYear,nextRound:save.currentRound+1}];}if(seller)repairTactics(seller);repairTactics(b);const mine=new Set(next.clubs.find(c=>c.id===next.userClubId)!.players.map(p=>p.id));next.mentoringGroups=next.mentoringGroups.filter(g=>mine.has(g.mentorId)).map(g=>({...g,menteeIds:g.menteeIds.filter(id=>mine.has(id))}));next.socialPosts.unshift({id:'post-'+id,accountId:'acc-globobola',dateLabel:`Rodada ${save.currentRound}`,headline:`${isLoan?'EMPRÉSTIMO':'NEGÓCIO FECHADO'}: ${player.name} chega ao ${b.name}`,body:`Operação de R$ ${fee}M. ${isLoan?'Retorno previsto ao fim da temporada.':'Contrato registrado.'}`,hashtags:['#MercadoDaBola'],likes:620,reposts:76,replies:45});if(d.kind==='buy'||d.kind==='loan'||d.kind==='free'){const ratio=fee/Math.max(.1,q.deal.fee),salaryRatio=d.wage/Math.max(1,q.wageMin);const risky=ratio>1.35||salaryRatio>1.6;const weak=availableCash(next,b)<weeklyPayroll(b,next)*3;if(risky||weak)recordConfidence(next,id+'-trust','Contratação com custo elevado ou reserva de caixa baixa',-(risky?2:0)-(weak?2:0),0);else if(d.kind==='buy'&&p.overall>=me.players.reduce((n,v)=>n+v.overall,0)/Math.max(1,me.players.length)+5)recordConfidence(next,id+'-trust','Chegada de reforço acima da média do elenco',0,2);}else if(d.kind==='sell'&&me.tactic.slots.some(sl=>sl.playerId===p.id)&&p.overall>=me.players.reduce((n,v)=>n+v.overall,0)/Math.max(1,me.players.length)+3&&!p.transferListed)recordConfidence(next,id+'-trust','Venda de titular importante sem pedido de saída',0,-3);return {save:next,ok:true,message:`${player.name}: negociação concluída.`};}
export function advanceClubEconomy(s:GameSave){settlePayroll(s);for(const it of s.installments??[]){if(it.remaining<=0||it.nextYear>s.seasonYear||it.nextYear===s.seasonYear&&it.nextRound>s.currentRound)continue;const b=s.clubs.find(c=>c.id===it.buyerId),c=writableClub(s,it.sellerId);if(!b||!c)continue;const payment=it.remaining===1?(it.balanceM??it.amountM):it.amountM;b.budgetMillions=money(b.budgetMillions-payment);c.budgetMillions=money(c.budgetMillions+payment);ledger(s,b.id,'Parcela de transferência',-payment,it.id+'-out-'+it.remaining);ledger(s,c.id,'Parcela de transferência',payment,it.id+'-in-'+it.remaining);it.balanceM=money((it.balanceM??it.amountM*it.remaining)-payment);it.remaining--;it.nextRound++;}s.installments=s.installments?.filter(i=>i.remaining>0);for(const r of s.scoutReports??[]){if(r.remaining>0)r.remaining--;if(r.remaining===0){const p=s.clubs.find(c=>c.id===r.clubId)?.players.find(p=>p.id===r.playerId);if(p)p.scouted=true;}}}
export function rolloverContracts(s:GameSave){for(const club of tradingClubs(s)){for(const p of [...club.players])if(p.loan&&p.loan.until<s.seasonYear){const owner=writableClub(s,p.loan!.ownerId);if(!owner)continue;club.players=club.players.filter(q=>q.id!==p.id);p.wageWeekly=p.loan.originalWage;p.contract=p.loan.originalContract;delete p.loan;owner.players.push(p);ensureClubShirtNumbers(owner);}}for(const club of tradingClubs(s)){for(const p of [...club.players]){if(!p.contract)p.contract=contractOf(p,s.seasonYear);if(p.contract.until>=s.seasonYear)continue;if(club.id!==s.userClubId||!canLose(club,p)){p.contract={...p.contract,until:s.seasonYear};continue;}club.players=club.players.filter(q=>q.id!==p.id);s.freeAgents=[...(s.freeAgents??[]),p];}repairTactics(club);}s.freeAgents=(s.freeAgents??[]).map(p=>({...p,age:p.age+1})).filter(p=>p.age<40);for(const i of s.installments??[]){i.nextYear=s.seasonYear;i.nextRound=1;}}

/** Free-agent recruitment during transfer windows, subject to need and projected cash. */
export function reinforceRivals(save: GameSave) {
  if (![1, 20].includes(save.currentRound) || !save.freeAgents?.length) return;
  const rates = payrollRates(tradingClubs(save));
  const groups = ['GOL', 'DEF', 'MEI', 'ATA'] as const;
  const depth = { GOL: 3, DEF: 6, MEI: 6, ATA: 4 };
  for (const club of save.clubs.filter(c => c.id !== save.userClubId && (c.players.length < 25 || (c.players.length<32 && c.players.filter(p=>p.macroPosition==='GOL').length<3)))) {
    if (!hasRoom(save, club)) continue;
    const focus = groups.map(position => {
      const players = club.players.filter(p => p.macroPosition === position);
      return { position, missing: depth[position] - players.length, quality: players.reduce((n,p)=>n+p.overall,0)/Math.max(1,players.length) };
    }).sort((a,b) => b.missing - a.missing || a.quality - b.quality)[0];
    if (focus.missing <= 0 && club.players.length >= 23) continue;
    const reserve = (rates.get(club.id) ?? 0) * 52 / 12 * 2;
    const free: Player | undefined = save.freeAgents.filter(p => p.macroPosition === focus.position && p.age <= 35 &&
      (focus.position==='GOL'||p.overall >= focus.quality - 4) && availableCash(save, club) > reserve + p.wageWeekly * 52 / 6000)
      .sort((a,b) => (b.overall + b.potential * .22 - b.wageWeekly * .12) - (a.overall + a.potential * .22 - a.wageWeekly * .12))[0];
    if (!free) continue;
    free.contract = { until: save.seasonYear + 1, status: 'rotacao' };
    free.morale = 74;
    save.freeAgents = save.freeAgents.filter(p => p.id !== free.id);
    club.players.push(free);
    ensureClubShirtNumbers(club);
    repairTactics(club);
  }
}

type Release = 'now' | 'mid' | 'next';
export type BidAction = Release | 'now_sellon' | 'mid_sellon' | 'next_sellon' | 'refuse' | 'counter';
export interface IncomingBid {
  id:string; buyerId:string; buyerName?:string; isForeign?:boolean; sellerId:string; playerId:string;
  created:string; expires:string; value:number; interested:boolean;
  requested?:{kind:Release;fee:number;accepted:boolean};deferred?:boolean;
  urgent:boolean; role?:Role; reason:string; counter?:number; sellOnOptionPct?:number;
}
export interface SignedSale {
  farewellShown?:boolean;
  id:string; buyerId:string; buyerName?:string; isForeign?:boolean; sellerId:string; playerId:string;
  fee:number; date:string; role?:Role; sellOnPct?:number;
  arrival?:Pick<Deal,'wage'|'years'|'status'>;
}

export function hasRoom(s:GameSave,c:{id:string;players:readonly unknown[]}) {
  return c.players.length + tradingClubs(s).reduce((n,x)=>n+x.players.filter(p=>p.loan?.ownerId===c.id).length,0) + (s.signedSales??[]).filter(a=>a.buyerId===c.id).length < 32;
}

export function canPromiseSale(s:GameSave,c:Club,p:Player) {
  const remaining=c.players.filter(x=>!x.loan&&!s.signedSales?.some(a=>a.playerId===x.id));
  return remaining.includes(p) && canLose({...c,players:remaining},p);
}

export const ambitious=(p:Player)=>p.hidden.ambicao>=17;
export function careerInterest(p:Player,from:Club,to:Club,s?:GameSave) {
  const peers=to.players.filter(x=>x.macroPosition===p.macroPosition);
  const best=Math.max(0,...peers.map(x=>x.overall));
  const level=to.players.reduce((sum,x)=>sum+x.overall,0)/Math.max(1,to.players.length);
  const cup=stage(s,to)-stage(s,from);
  const wages=peers.reduce((v,x)=>v+x.wageWeekly,0)/Math.max(1,peers.length);
  const pay=Math.max(-.12,Math.min(.12,.2*(wages/Math.max(1,p.wageWeekly)-1)));
  if(to.reputation-from.reputation+cup*4<6) return {chance:0,reason:'O destino não representa um salto esportivo.'};
  if(p.overall<level-3 || p.overall<best-4) return {chance:0,reason:'Pouco espaço para disputar a posição no destino.'};
  const starter=from.tactic.slots.some(x=>x.playerId===p.id);
  const chance=(ambitious(p)?.86:.32)-(starter?.10:0)-(p.hidden.lealdade>=15?.12:0)-(p.intimacy>=80?.09:0);
  return {chance:Math.max(0,Math.min(.98,chance+pay+.07*cup)),reason:'Há espaço para disputar a posição.'+(cup>0?' Vitrine continental maior.':cup<0?' Perde espaço continental.':'')+(pay>.04?' Faixa salarial mais alta.':pay<-.04?' Salários menores na posição.':'')};
}

export function releaseOptions(s:GameSave,bid:IncomingBid) {
  const seller=s.clubs.find(c=>c.id===bid.sellerId);
  const buyer=marketClub(s,bid.buyerId);
  const foreignBuyer=bid.isForeign ? s.world?.foreignClubs.find(c=>c.id===bid.buyerId) : undefined;
  const p=seller?.players.find(x=>x.id===bid.playerId);
  const options:{kind:Release;date:string;fee:number;sellOnFee?:number;sellOnPct?:number}[]=[];
  if(!p||!seller||(!buyer&&!foreignBuyer)||!canPromiseSale(s,seller,p))return options;
  if((s.excludeLeagueBuyers&&s.clubs.some(c=>c.id===bid.buyerId))||(s.excludeRivals&&seller.rivalClubIds.includes(bid.buyerId)))return options;
  if(!hasRoom(s,buyer??foreignBuyer!))return options;
  const buyerCash=availableCash(s,buyer??foreignBuyer!);
  const ct=contractOf(p,s.seasonYear);
  const end=ct.untilIso??ct.until+'-12-31';
  if(p.marketRule?.club===seller.id&&p.marketRule.locked)return [];
  const floor=p.marketRule?.club===seller.id?p.marketRule.floor??0:0;
  const sellOnPct=bid.sellOnOptionPct ?? (p.age<=24 ? 20 : undefined);
  const add=(kind:Release,date:string,bonus:number)=>{
    const fee=bid.requested?.accepted&&bid.requested.kind===kind?bid.requested.fee:money(bid.value*(1+bonus)*(1+(bid.counter??0)));
    if(fee<floor)return;
    if(date<=end && fee<=buyerCash){
      options.push({kind,date,fee,sellOnPct,sellOnFee:sellOnPct&&money(fee*.8)>=floor?money(fee*0.80):undefined});
    }
  };
  const premium=bid.interested||bid.urgent;
  if(windowOpen(s))add('now',s.currentDateIso,premium?.40:.10);
  const middle=Math.ceil((s.clubs.length-1)*.9);
  const opening=s.fixtures.find(f=>f.round===middle-1)?.dateIso;
  if(opening && s.currentRound<middle && opening>=s.currentDateIso)add('mid',opening,premium?.30:.05);
  add('next',(s.seasonYear+1)+'-01-01',premium?.15:0);
  return options;
}

function closeBid(s:GameSave,b:IncomingBid,result:string) {
  s.incomingBids=s.incomingBids?.filter(x=>x.id!==b.id);
  s.bidHistory=[{buyerId:b.buyerId,playerId:b.playerId,date:s.currentDateIso,result},...s.bidHistory??[]].slice(0,24);
}

// Um sorteio por data e carreira. Recarregar ou avançar em passos não altera a busca.
function draw(key:string) {
  let v=2166136261;
  for(const ch of key)v=Math.imul(v^ch.charCodeAt(0),16777619);
  v=Math.imul(v^(v>>>16),0x45d9f3b);
  return (v>>>0)/4294967296;
}

export function updateBids(s:GameSave) {
  const today=s.currentDateIso;
  for(const b of s.incomingBids??[]) {
    if(today>b.expires || b.sellerId!==s.userClubId || !releaseOptions(s,b).length)
      closeBid(s,b,'Encerrada');
  }
  if(s.incomingBids?.length || s.bidHistory?.some(h=>calendarDays(h.date,today)<10))return;
  const key=s.id+today;
  if(draw(key)>.10)return;
  const seller=s.clubs.find(c=>c.id===s.userClubId)!;
  const allowForeignFirst = Boolean(s.bidHistory?.length) && draw(key + '|forFirst') < 0.35;
  if (allowForeignFirst) {
    const foreignBid = tryGenerateForeignIncomingBid(s, seller);
    if (foreignBid && releaseOptions(s, foreignBid).length) {
      s.incomingBids = [foreignBid];
      return;
    }
  }
  const targets=seller.players.filter(p=>!p.loan&&!s.bidHistory?.some(h=>h.playerId===p.id&&calendarDays(h.date,today)<90))
    .sort((a,b)=>Number(!!b.transferListed)-Number(!!a.transferListed)||draw(key+a.id)-draw(key+b.id));
  for(const p of targets){
    const bids:IncomingBid[]=[];
    for(const {club:buyer,urgent,reason,role} of destinations(s,seller,p,false,false).offers){
      const interest=careerInterest(p,seller,buyer,s);
      const interested=draw(key+p.id+buyer.id)<interest.chance;
      const bid:IncomingBid={id:key+buyer.id+p.id,playerId:p.id,sellerId:seller.id,buyerId:buyer.id,
        created:today,expires:addDays(today,5),value:p.marketValue,urgent,interested,reason,role};
      if(releaseOptions(s,bid).length)bids.push(bid);
    }
    if(bids.length){s.incomingBids=bids;return;}
  }
  const fallbackForeign = tryGenerateForeignIncomingBid(s, seller);
  if (fallbackForeign && releaseOptions(s, fallbackForeign).length) {
    s.incomingBids = [fallbackForeign];
  }
}

export function customBid(save:GameSave,id:string,kind:Release,fee:number){
  const s=structuredClone(save),b=s.incomingBids?.find(b=>b.id===id);
  if(!b||b.expires<s.currentDateIso||b.requested||b.counter!==undefined||!Number.isFinite(fee))return save;
  const current=releaseOptions(s,b).find(o=>o.kind===kind);
  const buyer=marketClub(s,b.buyerId)??s.world?.foreignClubs.find(c=>c.id===b.buyerId);
  if(!current||!buyer||fee<current.fee)return save;
  const max=Math.min(availableCash(s,buyer),money(current.fee*(b.urgent?1.23:b.interested?1.15:1.07)));
  b.requested={kind,fee:money(fee),accepted:money(fee)<=max};
  return s;
}
export function deferBid(save:GameSave,id:string,until:string){
  const s=structuredClone(save),b=s.incomingBids?.find(b=>b.id===id);
  if(!b||b.deferred||!/^\d{4}-\d{2}-\d{2}$/.test(until)||until<=b.expires||until>addDays(b.expires,b.urgent?2:7)||s.currentDateIso>b.expires)return save;
  b.expires=until;b.deferred=true;return s;
}
export function respondBid(save:GameSave,id:string,action:BidAction) {
  const s=structuredClone(save);
  const bid=s.incomingBids?.find(x=>x.id===id);
  if(!bid || bid.sellerId!==s.userClubId || bid.expires<s.currentDateIso)return save;
  if(action==='refuse') {
    const p=s.clubs.find(c=>c.id===s.userClubId)?.players.find(p=>p.id===bid.playerId);
    if(p)refuseEffect(s,p,bid.interested,id);
    closeBid(s,bid,'Recusada');
    return s;
  }
  if(action==='counter') {
    if(bid.counter!==undefined||bid.requested)return save;
    const previous=releaseOptions(s,bid).length;
    bid.counter=(bid.urgent || bid.interested) ? .10 : .05;
    // Uma contraproposta não elimina datas que já estavam na mesa.
    if(releaseOptions(s,bid).length < previous)bid.counter=0;
    return s;
  }
  const wantsSellOn = action.endsWith('_sellon');
  const baseKind = (wantsSellOn ? action.replace('_sellon', '') : action) as Release;
  const selected=releaseOptions(s,bid).find(o=>o.kind===baseKind);
  if(!selected)return save;
  const {playerId,buyerId,sellerId}=bid;
  if(wantsSellOn&&!selected.sellOnFee)return save;
  const finalFee = wantsSellOn && selected.sellOnFee ? selected.sellOnFee : selected.fee;
  const sellOnPct = wantsSellOn ? selected.sellOnPct : undefined;
  s.signedSales=[...s.signedSales??[],{id,playerId,buyerId,role:bid.role,buyerName:bid.buyerName,isForeign:bid.isForeign,sellerId,fee:finalFee,date:selected.date,sellOnPct}];
  closeBid(s,bid,'Assinada');
  for(const other of s.incomingBids??[])if(other.playerId===playerId)closeBid(s,other,'Outra oferta aceita');
  if(baseKind==='now')settleSales(s);
  else story(s,'signed',s.clubs.find(c=>c.id===sellerId)!.players.find(p=>p.id===playerId)!,buyerId,selected.date,id);
  return s;
}

export function settleSales(s:GameSave) {
  for(const a of [...(s.signedSales??[])]) {
    if(a.date>s.currentDateIso || !windowOpen(s))continue;
    const seller=writableClub(s,a.sellerId);
    const buyer=writableClub(s,a.buyerId);
    const foreignBuyer=a.isForeign ? s.world?.foreignClubs.find(c=>c.id===a.buyerId) : undefined;
    const p=seller?.players.find(x=>x.id===a.playerId);
    if(!p||!seller||(!buyer&&!foreignBuyer)||!canLose(seller,p))continue;
    if(buyer && buyer.players.length>=32)continue;
    settlePayroll(s);
    s.signedSales=s.signedSales!.filter(x=>x.id!==a.id);
    if(seller.id===s.userClubId)p.farewellMood=p.morale<43||p.minutesDeal?.outcome==='quebrada'?'tense':p.transferListed?'neutral':'good';
    seller.players=seller.players.filter(x=>x.id!==p.id);
    const destName = buyer?.name ?? a.buyerName ?? foreignBuyer?.name ?? 'Clube estrangeiro';
    if(fromAcademy(seller,p)){
      const row=cohort(s,seller.id,p);row.sales=money(row.sales+a.fee);
    }
    publish(s,'sale'+a.id,'Mercado',seller.id,p.name+' chega ao '+destName,seller.name+' recebeu R$ '+a.fee.toFixed(2).replace('.',',')+' mi.');
    settleSellOnClauseOnResale(s, p.id, a.fee, destName);
    if(buyer){
      buyer.players.push(p);
      p.contract=a.arrival?{until:s.seasonYear+a.arrival.years-1,status:a.arrival.status}:{until:s.seasonYear+2,status:a.role==='Titular'?'titular':'rotacao'};
      if(a.arrival){p.wageWeekly=a.arrival.wage;p.formerClubIds=[...new Set([...(p.formerClubIds??[]),seller.id])].slice(-6);
        if(buyer.id===s.userClubId)logCareerDecision(s,{kind:'contratacao_impacto',title:'Chegada de '+p.name,clubId:buyer.id,playerId:p.id,playerName:p.name,summary:'Compra acertada antes da janela e executada na apresentação.',amountM:-a.fee});
      }
      p.transferListed=false;
      p.scouted=false;
      p.intimacy=70;
      p.formerClubIds=Array.from(new Set([...(p.formerClubIds??[]),seller.id])).slice(-6);
      buyer.budgetMillions=money(buyer.budgetMillions-a.fee);
      ledger(s,buyer.id,'Compra de '+p.name,-a.fee,a.id+'-in');
      repairTactics(buyer);
      ensureClubShirtNumbers(buyer);
      recordRivalryTransfer(s, seller, buyer, p.name);
    } else if(foreignBuyer) {
      foreignBuyer.budgetMillions=money(foreignBuyer.budgetMillions-a.fee);
      foreignBuyer.players.push({
        id:p.id, name:p.name, age:p.age, nationality:p.nationality, region:p.region,
        macroPosition:p.macroPosition, naturalRole:p.naturalRole, preferredFoot:p.preferredFoot,
        weakFoot:p.weakFoot,preferredSide:p.preferredSide,footPractice:p.footPractice,
        overall:p.overall, potential:p.potential, marketValue:a.fee, wageWeekly:Math.round(p.wageWeekly*1.35),
        faceSeed:p.faceSeed, originClubId:seller.id,
      });
    }
    if(a.sellOnPct){
      registerSellOnClause(s,{player:p,originalSellerId:seller.id,buyerId:a.buyerId,originalFeeM:a.fee,pct:a.sellOnPct});
    }
    if(seller.id===s.userClubId){
      if(s.pendingPlayerRequest?.playerId===p.id)delete s.pendingPlayerRequest;
      for(const m of s.playerMessages.filter(m=>m.playerId===p.id && !m.outcome)){
        m.resolved=true;
        m.outcome='expired';
        delete m.chosenPromise;
      }
      if(p.academyClubId===seller.id&&p.academyCohortYear){
        const coh=s.academyCohorts?.find(x=>x.clubId===seller.id&&x.cohortYear===p.academyCohortYear);
        if(coh)coh.salesRevenueM=money(coh.salesRevenueM+a.fee);
      }
      logCareerDecision(s,{
        kind:a.sellOnPct?'clausula_revenda':'venda_estrela',
        title:`Venda de ${p.name} (#${p.shirtNumber??'—'})`,
        clubId:seller.id,playerId:p.id,playerName:p.name,shirtNumber:p.shirtNumber,
        amountM:a.fee,buyerOrTargetName:destName,sellOnPct:a.sellOnPct,
        summary:`Vendido ao ${destName} por R$ ${a.fee}M${a.sellOnPct?` + ${a.sellOnPct}% de mais-valia na revenda`:''}.`,
      });
    }
    seller.budgetMillions=money(seller.budgetMillions+a.fee);
    ledger(s,seller.id,'Venda de '+p.name,a.fee,a.id+'-out');
    repairTactics(seller);
    s.mentoringGroups=s.mentoringGroups.filter(g=>g.mentorId!==p.id)
      .map(g=>({...g,menteeIds:g.menteeIds.filter(id=>id!==p.id)}));
    s.socialPosts.unshift({id:a.id,accountId:'acc-globobola',dateLabel:s.currentDateIso,
      headline:p.name+' se apresenta ao '+destName,body:'Transferência concluída por R$ '+a.fee+' mi.'+(a.sellOnPct?` Cláusula de ${a.sellOnPct}% de mais-valia ativa.`:''),
      hashtags:['#Mercado'],likes:0,reposts:0,replies:0});
  }
}
