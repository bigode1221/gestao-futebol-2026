import assert from 'node:assert/strict';
import {chooseContact,otherFoot,pressOffset,developFoot,type Foot,bendKick} from '../src/engine/footwork';
import {travelBall} from '../src/engine/ballPhysics';
import {tackleStep} from '../src/engine/boxPlay';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {scheduleExtraSpecialistTraining} from '../src/engine/tacticalIntel';
import {hydrateForeignPlayer} from '../src/engine/internationalMarket';
import {ensureFootProfile} from '../src/engine/roles';
import {generateBalancedYouthIntake} from '../src/engine/youthEcosystem';
import {generateYouthIntakePlayers} from '../src/engine/facilities';
import {migrateSave} from '../src/engine/storage';
import {createWorkshopCreatorTemplate,normalizeWorkshopPack} from '../src/engine/workshopPack';
const feet=[-1,1] as const;
const players=(['Direito','Esquerdo','Ambidestro'] as const).map(preferredFoot=>({preferredFoot,weakFoot:preferredFoot==='Ambidestro'?20:8}));
const mirror=(p:typeof players[number])=>players[p.preferredFoot==='Ambidestro'?2:p.preferredFoot==='Direito'?1:0];
let tests=0;
for(const striker of players)for(const marker of players)for(const side of feet)for(const support of feet)
 for(const cover of [true,false])for(const wet of [true,false]){
   const out=(flip:Foot)=>{
      const a={x:45,y:34,vx:wet?2:4,vy:0},b={x:47.1,y:34+.65*side*flip};
      const player=flip===1?striker:mirror(striker);
      const carry=chooseContact({player,sign:1,actor:a,ball:{x:45.4,y:34+.35*side*flip},target:b,time:.5,kind:'drible',pressure:cover?1:2});
      const defender={x:47.4,y:34,vx:-1,vy:0};
      const poke=chooseContact({player:flip===1?marker:mirror(marker),actor:defender,sign:-1,kind:'bote',
        plant:(support*flip) as Foot,time:.5,ball:b,target:a});
      const reach=tackleStep(defender,defender,b,(wet?3:4)*(1-poke.delay/.25),false);
      return {carry,poke,reach};
   };
   const r=out(1),l=out(-1);
   for(const k of ['carry','poke'] as const){
      assert.equal(r[k].foot,otherFoot(l[k].foot));assert.equal(r[k].support,otherFoot(r[k].foot));
      assert(Math.abs(l[k].cost-r[k].cost)<1e-8);
      assert(Math.abs(l[k].delay-r[k].delay)<1e-8);
   }
   assert.equal(!!l.reach,!!r.reach);tests++;
 }
assert.equal(tests,144);
const choice=(plant:Foot)=>chooseContact({player:players[0],actor:{x:5,y:3,vx:-2,vy:0},ball:{x:4.8,y:2.5},
 target:{x:3,y:3},kind:'bote',plant,sign:-1,time:0});
assert.equal(choice(-1).foot,1);assert(choice(1).delay>choice(-1).delay);
assert(!tackleStep({x:4,y:4},{x:4,y:4},{x:4,y:10},6,true));
assert.equal(pressOffset('weak',players[0],1,45,true,true),-1);
assert.equal(pressOffset('weak',players[0],1,45,true,false),1);
for(const f of feet){
 const kick=chooseContact({player:players[2],sign:1,actor:{x:10,y:8,vx:0,vy:0},ball:{x:10,y:8+f*.5},target:{x:25,y:8+f*6},kind:'passe',time:0});
 assert.equal(kick.foot,f);assert.equal(kick.cost,0);
 const v={vx:21,vy:0,vz:6,z:.15};
 bendKick(v,20,{...kick,surface:'interna'},.3);
 const ground={drag:2,wet:false};
 const early=travelBall(v,ground,.25);
 const full=travelBall(v,ground,.5);
 const late=travelBall({...v,...early},ground,.25);
 assert(early.dy*f>0);assert(Math.abs(full.dx-early.dx-late.dx)<1e-6);assert(Math.abs(full.dy-early.dy-late.dy)<1e-6);
}
const save=createNewGameSave({managerName:'Pés',managerNationality:'Brasil',userClubId:''});
const club=save.clubs.find(c=>c.id===save.userClubId)!;
const p=club.players.find(a=>a.preferredFoot!=='Ambidestro')!;
p.weakFoot=8;p.injuryDays=0;
const trained=scheduleExtraSpecialistTraining(save,[p.id],'pe_passe',save.fixtures[0]);assert(trained.ok);
assert(!scheduleExtraSpecialistTraining(trained.save,[p.id],'pe_passe',save.fixtures[0]).ok);
assert.equal(p.footPractice,undefined);
for(let i=0;i<5;i++)developFoot(p);
assert.equal(p.weakFoot,9);
p.preferredSide='Ambos';
const fp=save.world!.foreignClubs[0].players[0];
Object.assign(fp,{preferredFoot:p.preferredFoot,weakFoot:p.weakFoot,preferredSide:p.preferredSide});
const returned=hydrateForeignPlayer(fp,save.seasonYear);
assert.equal(returned.preferredFoot,p.preferredFoot);assert.equal(returned.weakFoot,9);assert.equal(returned.preferredSide,'Ambos');
const old=structuredClone(save);const before=old.clubs[0].players[0];delete before.weakFoot;delete before.preferredSide;
const migrated=migrateSave(old);
const current=migrated.clubs[0].players[0];
assert(current.weakFoot&&current.preferredSide);assert.deepEqual(current,ensureFootProfile(structuredClone(current)));
const profiles=new Set<string>();
let intake=0;
for(let year=2027;year<2037;year++)for(const c of save.clubs){
 const youth=[...generateBalancedYouthIntake(c,year),...generateYouthIntakePlayers(c,year)];
 for(const player of youth){
  assert(player.preferredSide&&player.weakFoot&&player.weakFoot<=20);
  profiles.add(player.preferredFoot);intake++;
 }
}
assert.equal(profiles.size,3);
console.log({tests,intake,profiles:[...profiles]})
