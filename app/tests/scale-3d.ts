import assert from 'node:assert/strict';
import {color,Mesh} from '../src/engine/venue/mesh';
import {drawAthlete,matchLooks} from '../src/engine/venue/actors';
import {TURF_Y} from '../src/engine/venue/scale';
import type {Player} from '../src/engine/types';
const people:Array<Player>=[];
for(const role of ['GOL','DEF','MEI','ATA']){
  for(let i=1;i<=64;i++)people.push({id:role+i,macroPosition:role,faceSeed:i} as Player);
}
const looks=matchLooks({homePlayers:people,awayPlayers:[]});
let min=Infinity,max=0;
for(const [id,look] of looks){
 const mesh=new Mesh();
 drawAthlete(mesh,{id,x:0,z:0,dx:1,dz:0,team:'home',speed:0,step:0},color('#ff3322'),look);
 const top=Math.max(...mesh.vertices.filter((_,i)=>i%6===1))-TURF_Y;
 assert(Math.abs(top-look.stature)<1e-6);
 assert(top>=1.66-1e-6 && top<=1.98+1e-6);
 min=Math.min(min,top);max=Math.max(max,top);
}
console.log('OK',looks.size,'jogadores em pé de',min.toFixed(2),'a',max.toFixed(2),'m');
import {BAR_CENTRE_Y,FIELD_LENGTH,FIELD_WIDTH,LINE_WIDTH,POST_CENTRE,POST_RADIUS} from '../src/engine/venue/scale';
import {readMatchScene} from '../src/engine/venue/actors';
import type {LiveMatchState} from '../src/engine/matchEngine';
assert.equal(FIELD_LENGTH,105);
assert.equal(FIELD_WIDTH,68);
assert.equal(LINE_WIDTH,POST_RADIUS*2);
assert(LINE_WIDTH<=.12);
assert(Math.abs(BAR_CENTRE_Y-POST_RADIUS-TURF_Y-2.44)<1e-8);
assert(Math.abs(2*(POST_CENTRE-POST_RADIUS)-7.32)<1e-8);
const tactic={slots:[],setPieces:{}};
for(const side of [-1,1]){
 const corner=side>0?100:0;
 const r=readMatchScene({minute:1,events:[],dots:[],ballX:corner,ballY:corner,
   homePlayers:[],awayPlayers:[],homeTactic:tactic,awayTactic:tactic,homeSentOff:[],awaySentOff:[]} as unknown as LiveMatchState,null);
 assert.deepEqual(r.ball,[side*52.5,TURF_Y+.11,side*34]);
}
console.log('OK campo 105 × 68, linhas 12 cm, abertura interna de 7,32 × 2,44 m');
