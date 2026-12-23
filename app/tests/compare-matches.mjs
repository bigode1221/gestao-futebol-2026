// node tests/compare-matches.mjs antes.jsonl final.jsonl [cpu|cpu-lineups|cpu-balance|live-balance]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const [oldPath, newPath, mode] = process.argv.slice(2);
const load = path => readFileSync(path, 'utf8').trim().split('\n').map(line=>JSON.parse(line)).sort((a,b)=>a.seed-b.seed);
const before = load(oldPath), after = load(newPath);
const n = before.length;
assert(n > 1 && n === after.length, 'Amostras incompletas');
assert.equal(new Set(before.map(r=>r.seed)).size,n,'Sementes repetidas');
for(let i=0; i<n; i++) {
  assert.equal(before[i].seed,after[i].seed);
  assert.equal(before[i].fixture,after[i].fixture);
}
if (mode==='cpu') assert.deepEqual(before,after, 'Mudança na simulação da CPU');
const metrics = {
  'Gols':r=>r.home+r.away, 'Finalizações':r=>r.shots, 'No alvo':r=>r.onTarget,
  'Gols esperados (xG)':r=>r.xg, 'Passes tentados':r=>r.attempts, 'Passes certos':r=>r.passes,
  'Acerto por jogo (%)':r=>100*r.passes/r.attempts, 'Posse do mandante (%)':r=>r.homePoss,
  'Desarmes registrados':r=>r.tackles, 'Impedimentos':r=>r.offsides,
  'Faltas':r=>r.fouls, 'Cartões':r=>r.cards, 'Escanteios':r=>r.corners,
};
const balance=mode==='cpu-balance'||mode==='live-balance';
if(mode==='live-balance') {
  metrics['Passes curtos livres (%)']=r=>100*r.shortCompleted/r.shortAttempts;
}
const avg = xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const fmt = v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
console.log('## '+n+(mode?.startsWith('cpu')?' jogos entre clubes da CPU':' jogos do motor ao vivo')+'\n');
if(balance)assert(n>=100 && n%50===0,'Use lotes completos de 50 jogos');
const range = xs=>{
  const means=Array.from({length:n/50},(_,i)=>avg(xs.slice(50*i,50*i+50)));
  return fmt(Math.min(...means))+' a '+fmt(Math.max(...means));
};
console.log('| Por partida | Antes | Depois | Diferença | IC 95% da diferença |'+(balance?' Lotes antes | Lotes depois |':''));
console.log('|---|---:|---:|---:|---:|'+(balance?'---:|---:|':''));
for (const [name,get] of Object.entries(metrics)) {
  const x=before.map(get), y=after.map(get);
  const diff=y.map((v,i)=>v-x[i]), mean=avg(diff);
  const margin=1.96*Math.sqrt(avg(diff.map(v=>(v-mean)**2))/(n-1));
  assert.ok(Number.isFinite(margin),name);
  console.log('| '+[name,fmt(avg(x)),fmt(avg(y)),fmt(mean),fmt(mean-margin)+' a '+fmt(mean+margin),...(balance?[range(x),range(y)]:[])].join(' | ')+' |');
}
console.log();
