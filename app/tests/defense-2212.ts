import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch} from '../src/engine/matchEngine';
import {playSpatialMinute} from '../src/engine/spatialMatch';

const s=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=s.fixtures[0];
const home=s.clubs.find(c=>c.id===fixture.homeClubId)!,away=s.clubs.find(c=>c.id===fixture.awayClubId)!;
for(const side of ['home','away'] as const){
  const dir=side==='home'?1:-1, x=dir>0?7:98;
  const m=createLiveMatch(fixture,home,away,{userClubId:home.id});
  const us=dir>0?m.homeTactic:m.awayTactic, them=dir>0?m.awayTactic:m.homeTactic;
  const defender=us.slots[2].playerId!, forward=them.slots[10].playerId!;
  m.minute=1;
  playSpatialMinute(m,true,[{frame:0,apply:match=>{
    const z=match.spatial!;
    for(const a of z.agents){
      a.x=a.id===forward?x+dir*3:x;
      a.y=a.id===forward||a.id===defender?34:25;
      a.vx=a.vy=0;
    }
    z.ball={x,y:34,carrier:defender,flight:null,restart:null,restartSide:side,wait:0};
    return match;
  }}]);
  assert.match(m.microSteps[1].phaseLabel!,/afasta o perigo/);
  assert.equal(m.microSteps[1].ballCarrierId,null);
  assert((m.microSteps[2].ballX-m.microSteps[1].ballX)*dir>0);
  const keeper=us.slots[0].playerId!;
  m.minute++;
  playSpatialMinute(m,true,[{frame:0,apply:match=>{
    const z=match.spatial!;
    for(const a of z.agents){
      a.x=a.id===keeper?x:a.id===forward?x+dir:52;
      a.y=34;
      a.vx=a.vy=0;
    }
    z.lastSide=side; z.hold=2;
    z.ball={x,y:34,carrier:keeper,hands:true,flight:null,restart:null,restartSide:side,wait:0};
    return match;
  }}]);
  assert.match(m.microSteps[1].phaseLabel!,/Reposição longa/);
  assert.equal(m.microSteps[2].ballCarrierId,null);
  assert((m.microSteps[2].ballX-m.microSteps[1].ballX)*dir>3);
  // Both sides leave their usual lanes to meet the ricochet.
  m.minute++;
  const rival=them.slots[9].playerId!;
  playSpatialMinute(m,true,[{frame:0,apply:match=>{
    const z=match.spatial!;
    for(const a of z.agents){
      a.x=a.id===defender||a.id===forward?x+dir*5:52;
      a.y=a.id===forward?29:a.id===defender?39:34;
      a.vx=a.vy=0;
      a.recoverUntil=undefined;
    }
    z.ball={x,y:34,carrier:null,restart:null,restartSide:side,wait:0,
      flight:{kind:'loose',from:rival,side,origin:{x,y:34},target:null,vx:dir*8,vy:0,vz:0,z:0,age:0,offside:false,rebound:true}};
    return match;
  }}]);
  for(const id of [defender,forward]){
    const gap=(i:number)=>Math.abs(m.microSteps[i].dots.find(p=>p.playerId===id)!.y-50);
    assert(gap(2)<gap(0));
  }
}
console.log('OK saída pressionada, reposição e disputa de rebotes dos dois lados');
