import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {advanceNationalCup,aggregate,cupClub,cupDivision,cupEntry,cupStages,cupWinner} from '../src/engine/nationalCup';
import {needsShootout} from '../src/engine/matchEngine';
import {migrateSave} from '../src/engine/storage';
import {resolveContinentalClub} from '../src/engine/continentalEngine';

for(const division of ['A','B','C'] as const){
  const s=createNewGameSave({managerName:'Copa',managerNationality:'Brasil',userClubId:'',startingDivision:division});
  const ids=s.cupEntries!;
  assert.equal(new Set(ids).size,126);
  assert.equal(ids.filter(id=>!cupClub(s,id)).length,0);
  assert.deepEqual(new Set(ids.map(id=>cupDivision(s,id))),new Set(['Série A','Série B','Série C','Série D','Estadual']));
  assert.deepEqual(cupStages.map(stage=>ids.filter((_,i)=>cupEntry(i)===stage).length),[28,74,4,0,20,0,0,0,0]);
  assert(ids.slice(-20).every(id=>cupDivision(s,id)==='Série A'));
  assert.equal(resolveContinentalClub(s,ids[1])?.id,ids[1]);
  const legacy=structuredClone(s);
  delete legacy.cupEntries;
  legacy.cupFixtures=[];
  assert.deepEqual(migrateSave(legacy).cupEntries,ids);
  const entered=new Set<string>();
  let round=0, prior=new Set<string>();
  for(const count of [14,44,24,12,16,16,8,8,4,4,2,2,1]){
    const games=s.cupFixtures.filter(f=>!f.played);
    assert.equal(games.length,count);
    assert(games[0].round>round);
    round=games[0].round;
    assert(!s.continentalFixtures?.some(f=>f.round===round));
    const pool=new Set(games.flatMap(f=>[f.homeClubId,f.awayClubId]));
    assert.equal(pool.size,2*count);
    for(const id of prior)assert(pool.has(id));
    for(const id of pool)entered.add(id);
    prior=new Set();
    for(const f of games){
      f.played=true;
      if(f.cupLeg===1){
        f.homeGoals=2;
        assert(!needsShootout({...f,homeGoals:0}));
        assert.equal(cupWinner(f),undefined);
        prior.add(f.homeClubId);prior.add(f.awayClubId);
      }else{
        if(f.cupLeg===2){
          assert.deepEqual(aggregate(f),[0,2]);
          assert(!needsShootout(f));
          f.homeGoals=2;
        }
        assert(needsShootout(f));
        f.penaltyHome=3;f.penaltyAway=4;
        assert.equal(cupWinner(f),f.awayClubId);
        prior.add(f.awayClubId);
      }
    }
    advanceNationalCup(s);
  }
  assert.equal(s.cupFixtures.length,155);
  assert.equal(entered.size,126);
  assert.equal(s.cupChampionClubId,s.cupFixtures.at(-1)?.awayClubId);
  assert.equal(migrateSave(s).cupChampionClubId,s.cupChampionClubId);
}
console.log('Copa 126 clubes, 155 jogos, ida e volta, pênaltis e migração OK');
