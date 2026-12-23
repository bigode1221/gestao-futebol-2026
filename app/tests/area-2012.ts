import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch, type LiveMatchState} from '../src/engine/matchEngine';
import {playSpatialMinute} from '../src/engine/spatialMatch';
import {readMatchScene} from '../src/engine/venue/actors';
const s=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const f=s.fixtures[0], home=s.clubs.find(c=>c.id===f.homeClubId)!,away=s.clubs.find(c=>c.id===f.awayClubId)!;
const game=()=>createLiveMatch(f,home,away,{userClubId:home.id});
let shots=0,held=0;
for(const side of ['home','away'] as const){
 const sign=side==='home'?1:-1,goal=sign===1?105:0;
 const match=game(),team=sign===1?match.homeTactic:match.awayTactic;
 const id=team.slots[10].playerId!, gk=(sign===1?match.awayTactic:match.homeTactic).slots[0].playerId!;
 match.rngSeed=219;
 function setup(m:LiveMatchState,depth:number,speed:number){
   const z=m.spatial!,x=goal-sign*depth;
   for(const a of z.agents){
     a.x=a.id===id?x-sign*.65:a.id===gk?goal-sign*1.5:52;
     a.y=34;a.vx=a.id===id?sign*speed:0;a.vy=0;
     a.intervention=undefined;a.recoverUntil=undefined;
   }
   z.lastSide=side;z.hold=0;z.challenge=undefined;z.lastPass=null;
   z.ball={x,y:34,carrier:id,flight:null,restart:null,restartSide:side,wait:0};
   return m;
 }
 for(const [depth,speed] of [[8,0],[8,-5],[14,2]])for(let run=0;run<5;run++){
   match.minute++;
   playSpatialMinute(match,true,Array.from({length:10},(_,i)=>({frame:i*7,apply:(m:LiveMatchState)=>setup(m,depth,speed)})));
   const frames=match.microSteps;
   for(let i=0;i<70;i+=7){
      const strike=frames[i+1].strike;
      assert.equal(strike?.id,id);
      const who=readMatchScene(match,{frames,cursor:i}).people.find(p=>p.id===id)!;
      assert(who.dx*sign>0 && who.kick!>0);
      shots++;
   }
 }
 match.minute++;
 playSpatialMinute(match,true,[{frame:0,apply:m=>{
   setup(m,11,0);
   m.spatial!.ball={x:goal-sign*11,y:34,carrier:null,restart:'penalty',restartSide:side,wait:2,flight:null};
   for (const a of m.spatial!.agents) a.x=goal-sign*3;
   return m;
 }}]);
 const k=match.microSteps.findIndex(f=>!!f.strike);
 assert(k>0);
 const hit=match.microSteps[k];assert(Math.abs(hit.ballX*1.05-(goal-sign*11))<1e-6);assert.equal(hit.ballY,50);
 for(const p of hit.dots) {
   const x=p.x*1.05;
   if(p.playerId===gk) assert.equal(x,goal);
   else if(p.playerId!==hit.strike?.id)assert(Math.abs(x-goal)>=20.15);
 }
 // A winger must release or cut in instead of sliding along the goal line.
 const wing=game();wing.minute=1;
 playSpatialMinute(wing,true,[{frame:0,apply:m=>{
   setup(m,2,1); const z=m.spatial!;
   z.agents.find(a=>a.id===id)!.y=z.ball.y=18;
   const support=z.agents.find(a=>a.id===team.slots[6].playerId)!;
   support.x=goal-sign*13; support.y=30;
   return m;
 }}]);
 assert(wing.microSteps.slice(1,6).some(frame=>frame.ballCarrierId!==id||Math.abs(frame.ballX*1.05-goal)>3.6));
 const block=game();block.minute=1;
 playSpatialMinute(block,true,[{frame:0,apply:m=>{
   setup(m,5,0);
   const z=m.spatial!,keeper=z.agents.find(a=>a.id===gk)!;
   keeper.x=goal-sign*4.9;
   return m;
 }}]);
 assert.equal(block.microSteps[1].keeperHands,gk);
 for(let i=1;i<12;i++){
   if(!block.microSteps[i].keeperHands){assert(block.microSteps[i].ballFlight);break;}
   held++;assert.equal(block.microSteps[i].ballCarrierId,gk);
 }
}
assert(held>=4);
console.log('OK',shots,'chutes alinhados, duas cobranças e',held,'quadros com posse protegida.');
