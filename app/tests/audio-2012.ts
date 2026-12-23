import assert from 'node:assert/strict';
import {blasts,matchSignal} from '../src/engine/matchAudio';
import {broadcastCue} from '../src/engine/matchTiming';
const p={id:'6',name:'Rafael Costa',shirtNumber:6};
const signal=(types:string[],penalty=false)=>matchSignal(types.map(type=>({type,playerId:'6',text:'Falta de Rafael Costa'})) as any,penalty,[p as any]);
assert.equal(signal([]),undefined);
assert.equal(signal(['buildup'])?.whistle,'short');
assert.equal(signal(['buildup','yellow'])?.whistle,'short');
assert.equal(signal(['buildup','yellow'],true)?.whistle,'long');
assert.equal(signal(['buildup','red'])?.whistle,'long');
const second=signal(['buildup','yellow','red'])!;
assert.equal(second.whistle,'long');
assert.deepEqual(second.card,{color:'second',name:p.name,number:6});
for(const v of ['normal','rapido','ultra'] as const)assert.equal(broadcastCue([{}, {signal:second}] as any,1,v)?.length,1);
assert.equal(blasts('short').length,1);
assert.equal(blasts('long').length,1);
assert.equal(blasts('end').length,2);
console.log('OK falta, pênalti, amarelo, expulsão, dois apitos finais e 3 velocidades.');

// O volume antigo da torcida pode estar no máximo quando a partida é carregada.
import {MatchAudio,savedVolume} from '../src/engine/matchAudio';
let contexts=0,tones=0;
let stored=JSON.stringify({crowd:100,whistle:0});
const param={setValueAtTime(){},linearRampToValueAtTime(){}};
class FakeAudio {
  constructor(){contexts++;}
  currentTime=0;
  state='running';
  createGain(){return {gain:param,connect(){},disconnect(){}};}
  createOscillator(){
    return {frequency:param,connect:(node:unknown)=>node,start(){tones++;},stop(){},disconnect(){}};
  }
  async close(){}
}
Object.assign(globalThis,{
  document:{hidden:false},AudioContext:FakeAudio,
  localStorage:{getItem:()=>stored,setItem:(_:string,next:string)=>{stored=next;}},
});
const audio=new MatchAudio('clube',savedVolume(true));
audio.unlock();
audio.chant(1);
assert.equal(contexts,0,'Torcida sozinha não deve iniciar o áudio');
audio.change({...savedVolume(true),whistle:42});
for(const danger of [0,1,-1])audio.chant(danger);
assert.equal(tones,0,'Sem cantos em ataques e gols');
audio.whistle('short');
assert.equal(tones,2);
audio.whistle('end');
assert.equal(tones,6);
assert.deepEqual(JSON.parse(stored),{crowd:100,whistle:42});
audio.close();
console.log('OK torcida suspensa com volume antigo em 100%, apitos e preferências mantidos.');
