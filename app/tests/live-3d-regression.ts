import assert from 'node:assert/strict';
import { actorMesh, matchLooks, readMatchScene } from '../src/engine/venue/actors';
import { ballScreenRadius } from '../src/engine/venue/ball';
import { color, Mesh } from '../src/engine/venue/mesh';
import { coaches, pressCrew } from '../src/engine/venue/touchline';
import { previewPlays } from '../src/engine/venue/preview';

async function test(){
  for(const height of [240,390,768,1080]){
    for(const fov of [24,49,60]){
      // Inclui o antigo corte em 2,5 px de diâmetro.
      const depth=.11*height/(2.5*Math.tan(fov*Math.PI/360));
      const near=ballScreenRadius(height,depth-.01,fov);
      const far=ballScreenRadius(height,depth+.01,fov);
      assert(near.radius>=far.radius && far.radius>=far.physical && far.radius<1.45 && near.radius-far.radius<.01);
      const distant=ballScreenRadius(height,120,fov);
      assert(distant.radius>=1 && distant.radius<=Math.max(1.35,distant.physical*1.1));
      const close=ballScreenRadius(height,5,fov);
      assert(Math.abs(close.radius-close.physical)<.05);
    }
  }
  const {match,clips}=await previewPlays();
  const goal=clips.find(c=>c.finishType==='cabeça')!;
  const keeper=clips.find(c=>c.action==='Reposição com a mão')!;
  assert(goal && keeper);
  const looks=matchLooks(match);
  const read=(frames:typeof match.microSteps,cursor:number)=>readMatchScene(match,{frames,cursor},looks);
  const shot=goal.frames.findIndex(f=>f.ballAction?.kind==='header');
  assert(shot>3 && goal.frames[shot].ballAction?.playerId===goal.scorerId);
  assert(goal.frames.slice(0,shot).some(f=>f.ballAction?.kind==='cross'&&f.ballHeight!>3));
  const impact=read(goal.frames,shot);
  const striker=impact.people.find(p=>p.id===goal.scorerId)!;
  assert(striker.header===1 && striker.jump!>0 && !striker.kick);
  assert(impact.ball[1]>1.75 && Math.hypot(impact.ball[0]-striker.x,impact.ball[2]-striker.z)<.5);
  assert(Math.abs(read(goal.frames,goal.frames.length-1).ball[0])>52.49,'Bola chegou à linha do gol');
  const release=keeper.frames.findIndex(f=>f.ballAction?.kind==='throw');
  assert(release>=2&&keeper.frames[release-1].ballAction?.kind==='hold');
  const hand=read(keeper.frames,release);
  const gk=hand.people.find(p=>p.id===keeper.frames[release].ballAction?.playerId)!;
  assert(gk.keeper && gk.handPhase===0 && !gk.kick && hand.ball[1]>1.6);
  assert(Math.hypot(hand.ball[0]-gk.x,hand.ball[2]-gk.z)<.73);
  for(const {frames} of clips){
    for(let i=0;i<frames.length-1;i+=.125){
      const {ball}=read(frames,i);
      assert(ball.every(Number.isFinite)&&ball[1]>.1);
    }
  }
  for(const frame of [hand,impact]){
    const athletes=actorMesh(frame,color(match.homeColor),color(match.awayColor),looks);
    assert(athletes.every(Number.isFinite));
  }
  const crew=new Mesh();
  pressCrew(crew);
  const a=new Mesh(),b=new Mesh();
  coaches(a,impact.ball,1,color(match.homeColor),color(match.awayColor));
  coaches(b,impact.ball,2,color(match.homeColor),color(match.awayColor));
  assert(crew.vertices.length>0 && crew.vertices.every(Number.isFinite));
  assert.notDeepEqual(a.vertices,b.vertices);
  console.log('PASS',goal.minute,keeper.minute,'imprensa e reservas',crew.vertices.length/18,'triângulos');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
