import {sentLoans} from '../src/engine/fitness';
import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {assignScout,advanceScouts,watchPlayer} from '../src/engine/phase2Market';
import {marketClub,marketClubs,divisionOf} from '../src/engine/marketClubs';
import {quoteDeal,executeDeal,destinations,rolloverContracts,weeklyPayroll,advanceClubEconomy,exitCapacity,exitBlock} from '../src/engine/transferMarket';
import {migrateSave} from '../src/engine/storage';
import {nationalPacks} from '../src/engine/nationalLeagues';
const params={managerName:'Teste',managerNationality:'Brasil',userClubId:''};
const s=createNewGameSave(params);
s.id='market-2012';
const me=s.clubs[0];me.budgetMillions=500;
const all=marketClubs(s);
assert.equal(new Set(all.map(c=>c.id)).size,all.length);
assert.equal(new Set(all.flatMap(c=>c.players.map(p=>p.id))).size,all.flatMap(c=>c.players).length);
assert.equal(s.clubs.length,20);
assert.equal(new Set(all.map(c=>c.country)).size,12);
for(const pack of nationalPacks){
 const test=createNewGameSave({...params,customPack:pack});
 assert.equal(marketClubs(test).length,all.length);
 assert.equal(new Set(marketClubs(test).map(c=>divisionOf(test,c))).size,4);
}
for(const c of [all.find(c=>c.country==='Argentina')!,...['B','C','D'].map(d=>all.find(c=>divisionOf(s,c)===d)!)]){
 const p=c.players.find(p=>p.macroPosition==='MEI')!;
 const fav=watchPlayer(s,c.id,p.id,'toggle');
 const priority=watchPlayer(fav,c.id,p.id,'priority');
 assert(migrateSave(JSON.parse(JSON.stringify(priority))).watchlist?.[0].priority);
 assert.equal(priority.clubs[0].budgetMillions,me.budgetMillions);
 assert.equal(watchPlayer(priority,c.id,p.id,'toggle').watchlist!.length,0);
 const scout=assignScout(priority,c.id,p.id,'full').save;scout.currentDateIso=scout.scoutAssignments![0].due;advanceScouts(scout);
 assert(marketClub(scout,c.id)!.players.find(x=>x.id===p.id)!.scouted);
 const r=executeDeal(s,{...quoteDeal(s,'buy',c.id,p.id)!.deal,status:'titular',installments:3});
 assert(r.ok,r.message);
 const next=migrateSave(JSON.parse(JSON.stringify(r.save)));
 assert.equal(next.clubs.length,20);
 assert.equal(next.fixtures.length,s.fixtures.length);
 assert(!marketClub(next,c.id)!.players.some(q=>q.id===p.id));
 assert(next.clubs[0].players.some(q=>q.id===p.id));
 next.currentRound++;advanceClubEconomy(next);next.currentRound++;advanceClubEconomy(next);
 assert(!next.installments?.length);
 const loan=executeDeal(s,quoteDeal(s,'loan',c.id,p.id)!.deal);assert(loan.ok,loan.message);
 loan.save.seasonYear++;rolloverContracts(loan.save);
 assert(marketClub(loan.save,c.id)!.players.some(q=>q.id===p.id&&!q.loan));
}
s.excludeLeagueBuyers=true;
const p=me.players.find(p=>destinations(s,me,p).offers.length===3)!;
assert(p);
for(const loanOut of [true,false]){
 const {offers}=destinations(s,me,p,loanOut);
 assert.equal(new Set(offers.map(o=>o.club.id)).size,3);
 const dest=offers[2].club;
 assert(!s.clubs.includes(dest));
 const r=executeDeal(s,{...quoteDeal(s,'sell',me.id,p.id)!.deal,buyerId:dest.id,loanOut});
 assert(r.ok,r.message);
 assert(marketClub(r.save,dest.id)!.players.some(q=>q.id===p.id));
 if(loanOut){
   assert(sentLoans(r.save,me.id).some(x=>x.player.id===p.id&&x.club.id===dest.id));
   assert(Math.abs(weeklyPayroll(r.save.clubs[0],r.save)-(weeklyPayroll(me,s)-p.wageWeekly*.65/1000))<.011);
   r.save.seasonYear++;rolloverContracts(r.save);
   assert(r.save.clubs[0].players.some(q=>q.id===p.id&&!q.loan));
 }
}
let sales=s;
for(let n=0;n<6;n++){
 const own=sales.clubs[0];
 const player=own.players.find(p=>destinations(sales,own,p).offers.length);
 assert(player,'Sem venda '+n);
 const r=executeDeal(sales,quoteDeal(sales,'sell',own.id,player.id)!.deal);
 assert(r.ok,r.message);sales=r.save;
}
assert.equal(exitCapacity(sales,sales.clubs[0]).spots,0);
assert.match(exitBlock(sales,sales.clubs[0],sales.clubs[0].players[0]),/16/);
console.log('OK',all.length,'clubes, A–D, 12 países, observação, compra parcelada, 6 vendas, empréstimos, folha e retorno.');
