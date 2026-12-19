import assert from 'node:assert/strict';
import { createNewGameSave, getNextUserFixture, commitRoundAndAdvance, startNextSeason } from '../src/engine/seasonEngine';
import { simulateFullMatchFast } from '../src/engine/matchEngine';

let save = createNewGameSave({ managerName:'QA Carreira',managerNationality:'Brasil',userClubId:'' });
const count = Number(process.argv[2] ?? 2);
for(let season=0;season<count;season++){
  let fixture = getNextUserFixture(save);
  let min = Infinity, games = 0;
  while(fixture){
    const home = save.clubs.find(c=>c.id===fixture!.homeClubId)!;
    const away = save.clubs.find(c=>c.id===fixture!.awayClubId)!;
    const result = simulateFullMatchFast(fixture,home,away,{leagueClubCount:save.clubs.length});
    const advanced = commitRoundAndAdvance(save,result);
    assert.notEqual(advanced,save);
    save=advanced;
    games++;
    min = Math.min(min,save.clubs.find(c=>c.id===save.userClubId)!.budgetMillions);
    fixture=getNextUserFixture(save);
  }
  const debits = save.financeHistory.filter(e=>e.label==='Folha salarial mensal');
  assert(debits.length>5);
  assert.equal(debits.length,new Set(debits.map(e=>e.id)).size);
  assert(save.clubs.every(c=>Number.isFinite(c.budgetMillions) && c.players.length>=16));
  assert(save.clubs.every(c=>new Set(c.players.map(p=>p.shirtNumber)).size===c.players.length));
  const user = save.clubs.find(c=>c.id===save.userClubId)!;
  console.log(JSON.stringify({year:save.seasonYear,games,cash:user.budgetMillions,duringSeasonMinimum:min,negativeClubCount:save.clubs.filter(c=>c.budgetMillions<0).length,salaryDebits:debits.length,lowestClubCash:Math.min(...save.clubs.map(c=>c.budgetMillions))}));
  if(season+1<count)save=startNextSeason(save);
}
