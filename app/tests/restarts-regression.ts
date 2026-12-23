import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch} from '../src/engine/matchEngine';
import {initSpatial,playSpatialMinute} from '../src/engine/spatialMatch';
const s=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const f=s.fixtures[0];
for(const side of ['home','away'] as const){
  for(const kind of ['goal_kick','free_kick','indirect'] as const){
    const m=createLiveMatch(f,s.clubs.find(c=>c.id===f.homeClubId)!,s.clubs.find(c=>c.id===f.awayClubId)!,{userClubId:s.userClubId});
    const z=m.spatial=initSpatial(m);
    const x=kind==='free_kick'?51:side==='home'?5.5:99.5,y=34;
    z.ball={x,y,carrier:null,flight:null,restart:kind,restartSide:side,wait:.25};
    const rivals=z.agents.filter(a=>a.side!==side);
    rivals.slice(-3).forEach((a,i)=>Object.assign(a,{x,y:y+i-1,vx:0,vy:0}));
    playSpatialMinute(m,true);
    const frame=m.microSteps.find(step=>!step.ballRestart)!;
    assert(frame&&frame.ballFlight,'A cobrança precisa ocorrer');
    for(const p of frame.dots.filter(p=>p.team!==side)){
      const px=p.x*1.05,py=p.y*.68;
      if(kind!=='goal_kick')assert(Math.hypot(px-x,py-y)>=9.15-1e-6);
      if(kind!=='free_kick')assert((side==='home'?px:105-px)>16.5 || Math.abs(py-34)>20.16);
    }
  }
}
console.log('Distância nas faltas e área livre nas duas direções OK');
