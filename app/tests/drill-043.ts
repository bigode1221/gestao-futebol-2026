import assert from 'node:assert/strict';
import {prepareDrill,defaults} from '../src/engine/footPreview';
import {footName} from '../src/engine/footwork';
import {readMatchScene} from '../src/engine/venue/actors';
const drill=prepareDrill(),profiles=['Esquerdo','Direito','Ambidestro'] as const;
let count=0,duels=0,dribbles=0;
const legs=new Set<string>(),delays=new Set<number>();
for(const attack of profiles)for(const defense of profiles)for(const plant of [-1,1] as const)
 for(const right of [true,false])for(const cover of [false,true])for(const wet of [false,true]){
   const {match,frames,attacker,defender}=drill({attack,defense,plant,right,cover,wet});
   assert.equal(attacker.preferredFoot,attack);
   assert.equal(defender.preferredFoot,defense);
   assert.equal(!!match.weather?.ground.rain,wet);
   assert(frames.length>=5);
   for(const [i,f] of frames.entries()){
      assert(Number.isFinite(f.ballX+f.ballY));
      const e=f.contactFoot;
      if(!e)continue;
      if(e.kind==='drible'){
        legs.add(footName(e.foot));dribbles++;
        if(f.technique?.id===e.id)assert.equal(f.technique.exitFoot,e.foot);
      }
      if(e.kind==='bote'){
        const action=f.dots.find(p=>p.playerId===e.id)?.intervention;
        assert.equal(action?.foot,e.foot);
        assert.equal(readMatchScene(match,{frames,cursor:i}).people.find(p=>p.id===e.id)?.action?.foot,e.foot);
        duels++;delays.add(e.delay);
      }
   }
   count++;
 }
assert.equal(count,144);
assert.equal(legs.size,2);
assert(duels>0&&dribbles>0&&delays.size>1);
assert.deepEqual(drill(defaults).frames,drill(defaults).frames);
console.log({count,dribbles,duels,delaySamples:delays.size});
