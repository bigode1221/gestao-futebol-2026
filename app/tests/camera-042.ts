import assert from 'node:assert/strict';
import type {MatchMicroStep} from '../src/engine/matchEngine';
import {fieldCamera} from '../src/engine/venue/broadcast';
import {cameraMatrix,project,type V3} from '../src/engine/venue/mesh';

const frame=(x:number,z=0,h=0)=>({ballX:50+x/1.05,ballY:50+z/.68,ballHeight:h,dots:[]} as MatchMicroStep);
const pass=[0,0,0,0,4,8,12,16,16.6,16.6,16.6,16.6].map(x=>frame(x));
const camera=(cursor:number,frames=pass,ball:V3=[0,.15,0])=>fieldCamera('close',1.7,{frames,cursor},ball);
const focus=(cursor:number)=>camera(cursor).target[0];
// Comparação com a posição bruta em passos de 1/30 s na velocidade do motor.
const dt=1/7.5;
const raw=(c:number)=>{
  const i=Math.floor(c);
  return 1.05*(pass[i].ballX-50+(pass[i+1].ballX-pass[i].ballX)*(c-i));
};
const change=(f:(t:number)=>number,t:number,h=dt)=>Math.abs(f(t+h)+f(t-h)-2*f(t));
for(const t of [3,7]){
  const previous=change(raw,t),now=change(focus,t);
  assert(now<previous*.15);
  console.log(t===3?'soltura':'domínio',previous.toFixed(4),now.toFixed(4));
}
assert.deepEqual(camera(7.4),camera(7.4,pass,[.6,.31,-.3]));
assert.equal(focus(0),0);
assert(Math.abs(focus(11)-16.6)<1e-8);
for(let i=1;i<11;i++){
  const d=.001;
  assert(change(focus,i,d)/d<.005);
}
const cut=[frame(42),frame(47),{...frame(53),runOut:true},{...frame(-10),ballRestart:true},frame(-10)];
assert(camera(1.99,cut).target[0]>52);
assert.equal(camera(2.8,cut).target[0],camera(2,cut).target[0]);
assert(Math.abs(camera(3,cut).target[0]+10)<1e-8);
// Lançamento junto à lateral, dois sentidos de ataque e tela vertical.
for(const view of ['close','opposite','follow'] as const)for(const aspect of [16/9,9/16])for(const sign of [-1,1]){
  const frames=Array.from({length:13},(_,n)=>frame(sign*(n*3+15),sign*(22+n),.17*n*(12-n)));
  for(let i=0;i<=120;i++){
    const t=i/10;
    const ball:V3=[sign*(t*3+15),.15+.17*t*(12-t),sign*(22+t)];
    const {eye,target,fov}=fieldCamera(view,aspect,{frames,cursor:t},ball);
    const q=project(cameraMatrix(eye,target,aspect,fov),ball,1,1)!;
    assert(q.x>.04&&q.x<.96&&q.y>.04&&q.y<.96);
  }
}
console.log('OK passe, domínio, reposição, lançamento, lateral e replay');
