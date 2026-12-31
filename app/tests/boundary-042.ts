import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch} from '../src/engine/matchEngine';
import {boxOutlet,playSpatialMinute} from '../src/engine/spatialMatch';
import {readMatchScene} from '../src/engine/venue/actors';
import {sampleBall} from '../src/engine/ballPlayback';
const s=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const f=s.fixtures[0],team=(id:string)=>s.clubs.find(a=>a.id===id)!;
assert(!boxOutlet(52.665,5,10,1,true,64));
assert(boxOutlet(6,2,3,4,false,10));
assert(boxOutlet(24,4,5,1,true,85));
assert(!boxOutlet(24,1,5,1,true,85));
for(const side of ['home','away'] as const)for (const sign of [1,-1])for(const touch of [true,false]){
 const m=createLiveMatch(f,team(f.homeClubId),team(f.awayClubId),{userClubId:f.homeClubId});
 const z=m.spatial!;
 for(const a of z.agents)a.recoverUntil=100;
 const x=touch?36:sign>0?104:1,y=touch?sign>0?67:1:19;
 z.ball={x,y,carrier:null,restart:null,restartSide:side,wait:0,flight:{
    side,kind:'loose',from:z.agents[3].id,target:null,origin:{x,y},vx:touch?0:sign*12,vy:touch?sign*12:0,
    z:0,vz:0,age:0,offside:false,lastContact:'clearance'}};
 playSpatialMinute(m,true);
 const frames=m.microSteps;
 const kind=touch?'throw':(side==='home')===(sign>0)?'goal_kick':'corner';
 for(let i=1;i<=3;i++){
    const frame=frames[i];
    assert.equal(frame.restartKind,kind);
    assert(frame.runOut);
    const point=sampleBall(frame,frames[i+1],m,.5);
    assert(((touch?point.y:point.x)-50)*sign>50);
    const scene=readMatchScene(m,{frames,cursor:i+.5});
    assert(scene.ball[touch?2:0]*sign>(touch?34:52.5));
 }
 assert(!frames[5].runOut);
 assert.equal(frames.slice(1,6).filter(x=>x.restartKind!==kind).length,0);
}
console.log('Saídas, desvio, reposição e decisões da área OK');

// Minuto 64 da semente 11123, posições e velocidades anteriores ao recuo de 52,7 m.
const players=[["home", 0, 2.108, 37.838, -2.124, -0.14],
 ["home", 1, 20.895, 15.679, 3.132, -0.703],
 ["home", 2, 14.998, 25.288, 2.818, -1.231],
 ["home", 3, 15.425, 35.695, 2.142, 0.605],
 ["home", 4, 13.824, 44.259, 0.599, 2.985],
 ["home", 5, 4.89, 50.363, -6.433, 2.776],
 ["home", 6, 29.337, 24.931, 4.479, 0.246],
 ["home", 7, 22.302, 36.194, 1.965, 0.355],
 ["home", 8, 31.698, 46.094, 4.639, 1.27],
 ["home", 9, 39.858, 29.121, 4.297, 0.019],
 ["home", 10, 36.051, 44.525, 2.859, -1.061],
 ["away", 0, 102.06, 37.907, -0.0, 0.442],
 ["away", 1, 51.398, 58.731, 2.848, 0.164],
 ["away", 2, 55.661, 45.709, 0.342, 0.773],
 ["away", 3, 56.851, 37.271, 2.039, 1.571],
 ["away", 4, 54.785, 27.515, 1.987, 1.705],
 ["away", 5, 54.19, 17.666, -0.775, 0.885],
 ["away", 6, 2.248, 52.038, -4.084, 1.658],
 ["away", 7, 49.715, 37.261, -0.708, 1.386],
 ["away", 8, 31.254, 23.882, 4.045, 1.261],
 ["away", 9, 17.397, 39.516, 3.235, 0.913],
 ["away", 10, 21.024, 31.202, 3.882, -0.229]] as const;
const live=createLiveMatch(f,team(f.homeClubId),team(f.awayClubId),{userClubId:f.awayClubId});
const z=live.spatial!;
for(const [side,slot,x,y,vx,vy] of players) Object.assign(z.agents.find(q=>q.side===side&&q.slot===slot)!,{x,y,vx,vy});
const id=z.agents.find(q=>q.side==='away'&&q.slot===6)!.id;
z.ball={x:1.598,y:52.038,carrier:id,flight:null,restart:null,restartSide:'away',wait:0};
z.lastSide='away';z.hold=2;live.minute=64;
playSpatialMinute(live,true);
const frame=live.microSteps.find(x=>x.ballFlight || x.ballRestart);
assert(frame);
assert(!live.diceLogs.some(d=>d.winnerId===id && d.from.x>98 && d.to.x<50));
