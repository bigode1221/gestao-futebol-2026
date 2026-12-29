import assert from 'node:assert/strict';
import {createLiveMatch,stepMatchMinute,type MatchMicroStep} from '../src/engine/matchEngine';
import {createNewGameSave,getNextUserFixture} from '../src/engine/seasonEngine';
import {MatchActors,readMatchScene,matchLooks,type Person} from '../src/engine/venue/actors';
import {athleteModel} from '../src/engine/venue/athlete';
import {drawSignal} from '../src/engine/venue/officials';
import {HEAD,EYES,MOUTH,STRIDE,limbs} from '../src/engine/venue/rig';
import {color,Mesh} from '../src/engine/venue/mesh';
import {pressCrew} from '../src/engine/venue/touchline';
import {venueMesh,venuePlan} from '../src/engine/venue/model';
import {supporterModel} from '../src/engine/venue/crowd';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fx=getNextUserFixture(save)!;
const club=(id:string)=>save.clubs.find(c=>c.id===id)!;
const game=createLiveMatch(fx,club(fx.homeClubId),club(fx.awayClubId),{userClubId:save.userClubId});
stepMatchMinute(game,save.userClubId);
const actors=new MatchActors(),looks=matchLooks(game);
const home=color(game.homeColor),away=color(game.awayColor);
const scene=(frames:MatchMicroStep[],cursor:number)=>readMatchScene(game,{frames,cursor},looks);
const at=(frames:MatchMicroStep[],t:number)=>{
  const r=scene(frames,t);
  r.people=r.people.filter(p=>p.team==='official');
  return {refs:r.people,models:actors.prepare(r,home,away,looks,new Mesh(),'day').athletes};
};
const check=(frames:MatchMicroStep[])=>{
  let runs=0;
  for(let i=0;i<(frames.length-1)*8;i++){
    const t=(i+.26)/8;
    const next=scene(frames,t+.001).people.filter(p=>p.team==='official');
    const {refs,models}=at(frames,t);
    assert.equal(models.length,3);
    for(const [j,p] of refs.entries()){
      const {appearance,pose}=models[j];
      assert(appearance.official&&appearance.paper&&pose.every(Number.isFinite));
      const dx=next[j].x-p.x,dz=next[j].z-p.z,dist=Math.hypot(dx,dz);
      if(dist<1e-7)continue;
      const cosine=(dx*pose[0]+dz*pose[2])/(dist*Math.hypot(pose[0],pose[2]));
      assert(cosine>.92,p.id+' de costas no quadro '+t);
      assert(p.speed>0);
      runs++;
    }
  }
  return runs;
};
const real=check(game.microSteps);
assert(real>50);
const base=game.microSteps[2];
const points=[[54,52],[53,52],[52,51],[52,50],[53,50],[54,51],[54,52],[54,52],[54,52]];
const fixture=points.map(([x,y])=>({...base,referee:{x,y},ballX:50,ballY:48}));
check(fixture);
const still=at(fixture,6.3).refs[0];
assert.equal(still.speed,0);
assert(still.dx<0&&still.dz<0,'Deve olhar para a bola na parada');
assert.equal(at(fixture,6.83).refs[0].step,still.step);
const player={...base.dots[0],x:48,y:52};
const foul=fixture.map((f,i):MatchMicroStep=>({...f,dots:[player],signal:i===1?
  {whistle:'long',offender:player.playerId,card:{name:'Teste',color:'second'}}:undefined}));
check(foul);
const early=at(foul,1.71).refs[0];
assert.equal(early.card,'yellow');
assert.equal(early.speed,0);
assert(early.dx<0);
const show=at(foul,1.94),ref=show.refs[0];
assert.equal(ref.card,'red');
const shot=show.models[0].pose.slice();
const hand=limbs[1].hand*16+12;
assert(shot[hand+1]>shot[HEAD*16+13]);
const item=(p:Person,pose:Float32Array)=>{
  const m=new Mesh();drawSignal(m,p,pose);
  assert(m.vertices.every(Number.isFinite)&&m.vertices.length>0);
  return m.vertices.filter((_,i)=>i%6===1);
};
assert(Math.min(...item(ref,shot))>=shot[hand+1]);
const auxiliary=show.refs[1];
const low=show.models[1].pose;
assert(Math.min(...item(auxiliary,low))>0);
const stadium=scene(foul,1.94);
const raised={...auxiliary,flagRaised:true};
const a=actors.prepare({...stadium,people:[raised]},home,away,looks,new Mesh(),'day').athletes[0];
assert(Math.max(...item(raised,a.pose))>a.pose[HEAD*16+13]+.5);
at(foul,6.12);
assert.deepEqual(at(foul,1.94).models[0].pose,shot,'Pausa e retorno à exibição do cartão');
for(const model of at(fixture,2.5).models){
  const data=athleteModel(model.appearance),bones=new Set<number>();
  for(let i=6;i<data.length;i+=STRIDE)bones.add(data[i]);
  assert([HEAD,EYES,MOUTH].every(id=>bones.has(id)));
}
const press=new Mesh();
pressCrew(press);
assert(press.vertices.every(Number.isFinite));
function pressVertices(buffer:number[]|Float32Array){
  let count=0;
  for(let i=5;i<buffer.length;i+=6)if(buffer[i]>2.5)count++;
  return count;
}
const expected=pressVertices(press.vertices);
assert(expected>0,'Recortes estáticos da imprensa');
const arena=venueMesh(venuePlan(club(fx.homeClubId)),'day',100,true,{});
assert.equal(pressVertices(arena),expected,'A divisão da arena em blocos deve preservar as cores da imprensa');
for(let k=0;k<8;k++){
  const fan=supporterModel('#ae1641',k);
  assert(fan.length%18===0&&fan.every(Number.isFinite)&&fan.length/18<1500);
  assert(fan.some((v,i)=>i%6===3&&v>=3),'Braços animados');
}
console.log('OK',real,'deslocamentos da arbitragem, inversão, cartões, impedimento, imprensa e torcida');
