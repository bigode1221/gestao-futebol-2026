import assert from 'node:assert/strict';
import {Mesh,cameraMatrix,project,type V3} from '../src/engine/venue/mesh';
import {drawBall} from '../src/engine/venue/actors';
import {BALL_REST_Y} from '../src/engine/venue/scale';

for(const y of [BALL_REST_Y,1.17,2.4]){
 const mesh=new Mesh(),at:V3=[0,y,0];
 drawBall(mesh,at);
 const vertices:V3[]=[];
 for(let i=0;i<mesh.vertices.length;i+=6){
   const [x,h,z]=mesh.vertices.slice(i,i+3);
   assert(Math.abs(Math.hypot(x,h-y,z)-.11)<1e-6);
   vertices.push([x,h,z]);
 }
 for(const depth of [12,38,80]){
   const matrix=cameraMatrix([0,y,depth],at,2,46);
   const xs=vertices.map(p=>project(matrix,p,600,300)!.x);
   const diameter=Math.max(...xs)-Math.min(...xs);
   assert(Math.abs(diameter-.22*150/(depth*Math.tan(23*Math.PI/180)))<.001);
 }
}
console.log('OK bola de 22 cm no chão, nas mãos e no alto, a três distâncias');
import {readMatchScene} from '../src/engine/venue/actors';
import type {MatchMicroStep, LiveMatchState} from '../src/engine/matchEngine';
const tactic={slots:[],setPieces:{}};
const dummy={minute:1,events:[],homePlayers:[],awayPlayers:[],homeSentOff:[],awaySentOff:[],
 homeTactic:tactic,awayTactic:tactic} as unknown as LiveMatchState;
const frame=(v:Partial<MatchMicroStep>)=>({dots:[],ballX:50,ballY:50,...v} as MatchMicroStep);
const read=(frames:MatchMicroStep[],cursor:number)=>readMatchScene(dummy,{frames,cursor});
const caught=[0,.25,.50,.75].map((time,i)=>frame({
 keeperHands:'gk',ballX:i?95:94,ballHeight:0,
 dots:[{playerId:'gk',team:'away',slotIndex:0,x:95,y:50,intervention:{time,kind:'save',result:'control',at:{x:98.7,y:34}}}] as any,
}));
const stages=[0,.5,1,1.5,2,2.5].map(t=>read(caught,t));
for(const [i,s] of stages.entries()){
 assert.deepEqual(s.people[0].grip,s.ball);
 if(i)assert(s.ball[1]>=stages[i-1].ball[1]);
}
assert.equal(stages[0].ball[0],44*1.05);
assert.equal(stages.at(-1)!.ball[1],1.17);
assert(stages[2].people[0].action!.strength>.25);
console.log('OK contato, encaixe e recuperação do goleiro');
const shot=(kind:NonNullable<MatchMicroStep['impact']>['kind'])=>frame({dots:[{playerId:'9',team:'home',x:88,y:49,slotIndex:10}] as any,impact:{kind,height:.2,shooter:'9',bigChance:true}});
const still=frame({dots:shot('out').dots});
const react=(kind:Parameters<typeof shot>[0])=>read([shot(kind),still],.8).people[0].gesture;
for(const k of ['out','catch','corner'] as const)assert.equal(react(k)?.amount,1);
for(const k of ['net','post','bar','rebound'] as const)assert.equal(react(k),undefined);
console.log('OK reação do atacante apenas com chance perdida e rebote encerrado');
import {netDepth} from '../src/engine/venue/net';
for(const side of [-1,1]){
 const goal=(power:number)=>frame({ballX:side>0?100:0,ballHeight:1,impact:{kind:'net',height:1,power}});
 const hit=read([goal(30),still],.31), soft=read([goal(21),still],.31);
 assert(hit.ball[0]*side>soft.ball[0]*side);
 assert(hit.ball[0]*side>54.5);
 assert.equal(netDepth(hit.net!,0,0),0);
 assert.equal(netDepth(hit.net!,1,-3.66),0);
 assert.equal(read([shot('out'),still],.3).net,undefined);
}
console.log('OK rede, duas forças de chute e bordas fixas');
import {chanceLevel,broadcastCamera} from '../src/engine/venue/broadcast';
const chance=frame({dots:still.dots,ballCarrierId:'9',ballX:90});
assert(chanceLevel(chance)>.95);
assert.equal(chanceLevel({...chance,ballX:10}),0);
assert.equal(chanceLevel({...chance,keeperHands:'gk'}),0);
const wide=broadcastCamera([42,.15,0],2,1,null);
const first=broadcastCamera([42,.15,0],2,1.04,wide.state,1);
const close=broadcastCamera([42,.15,0],2,1.43,first.state,1);
assert(first.fov<wide.fov && close.fov<first.fov);
console.log('OK zoom gradual somente no ataque');
const option=frame({ballCarrierId:'9',dots:[...still.dots,{playerId:'7',team:'home',x:95,y:58,slotIndex:8}] as any});
const passing=Array(30).fill(option);
assert(passing.some((_,i)=>read(passing,i).people[1].gesture?.kind==='call'));
const foul=frame({...still,signal:{whistle:'short',offender:'9'}});
assert.equal(read([foul,still],.42).people[0].gesture?.kind,'appeal');
console.log('OK pedido de passe livre e protesto do infrator');
const booking=frame({...foul,referee:{x:79,y:48},signal:{whistle:'long',offender:'9',card:{name:'Jogador',color:'second'}},dots:[]});
const refAt=(t:number)=>read([still,booking,still],1+t).people.find(p=>p.id==='referee')!;
assert(refAt(.59).x>refAt(0).x);
assert.equal(refAt(0).card,undefined);
assert.equal(refAt(.75).card,'yellow');
assert.equal(refAt(.93).card,'red');
assert(read([still,booking,still],1.8).people.some(p=>p.id==='9'));
console.log('OK árbitro se aproxima, mostra amarelo e vermelho antes da saída');
import {crowdResponse} from '../src/engine/venue/broadcast';
const rise=crowdResponse(0,1,.3);
assert(rise>.5&&rise<1);
assert.equal(crowdResponse(0,-1,.3),-rise);
assert(crowdResponse(rise,0,.3)<rise);
console.log('OK reação de cada torcida e redução após o lance');
import {focusPlay} from '../src/engine/venue/broadcast';
assert(focusPlay(booking)&&focusPlay(chance)&&focusPlay(shot('post')));
assert(!focusPlay(still)&&!focusPlay(undefined));
console.log('OK ferramentas recolhidas só em lance de destaque');
assert.equal(readMatchScene({...dummy,dots:[],ballX:50,ballY:50},null).people.length,3);
console.log('OK inicialização e intervalo sem quadros pendentes');
import {MATCH_TIMING,broadcastCue} from '../src/engine/matchTiming';
// A transmissão atual usa 5,4 s por minuto em 1x e o dobro em 0,5x.
assert.equal(MATCH_TIMING.rapido.msPerMinute,5400);
assert.equal(MATCH_TIMING.normal.msPerMinute,2*MATCH_TIMING.rapido.msPerMinute);
assert(broadcastCue([still,frame({strike:{id:'9',dx:21,dz:1}})],1,'rapido')![0].ms>0);
assert.equal(read([still,booking],1.94).people.find(p=>p.id==='referee')!.card,'red');
console.log('OK 1×, pausa de chute e cartão no último quadro');
import {saveLabel} from '../src/engine/matchTiming';
assert.equal(saveLabel(shot('rebound').impact),'REBOTE!');
assert.equal(saveLabel(shot('catch').impact),'ENCAIXOU!');
assert.equal(saveLabel(shot('corner').impact),'ESPALMOU PARA ESCANTEIO!');
assert.equal(saveLabel(still.impact),undefined);
console.log('OK aviso específico desaparece ao retomar o jogo');
