// node tests/compare-restarts.mjs antes.jsonl depois.jsonl
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(path,'utf8').trim().split('\n').map(s=>JSON.parse(s)).sort((a,b)=>a.seed-b.seed);
const [before,after]=process.argv.slice(2,4).map(read);
const n=before.length;
assert(n>1 && after.length===n);
assert.equal(new Set(before.map(r=>r.seed)).size,n);
for(let i=0;i<n;i++){
  assert.equal(before[i].seed,after[i].seed);
  assert.equal(before[i].fixture,after[i].fixture);
  for(const r of [before[i],after[i]]) {
    const m=r.metrics;
    assert.equal(m.goals-m.cancelled,r.home+r.away);
    assert(m.cancelled<=m.reviews && m.reviews<=m.goals);
    assert(m.throws<=m.outs);
    assert(m.direct+m.wide+m.simple<=m.frees);
  }
}
const fmt=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const total=(rows,key)=>rows.reduce((sum,r)=>sum+r.metrics[key],0);
console.log('## Bolas paradas\n');
console.log('| Indicador | Total antes | Total depois | Média antes | Média depois |');
console.log('|---|---:|---:|---:|---:|');
for(const [key,name] of Object.entries({
  frees:'Tiros livres diretos concedidos',simple:'Faltas cobradas com passe',direct:'Faltas cobradas com chute',
  wide:'Faltas cobradas com cruzamento',penalties:'Pênaltis marcados',outs:'Saídas pela lateral',throws:'Laterais cobrados',
})){
  const a=total(before,key),b=total(after,key);
  console.log('| '+[name,a,b,fmt(a/n),fmt(b/n)].join(' | ')+' |');
}
console.log('\n## Revisões de gol\n');
console.log('| Versão | Gols antes do VAR | Revisões | Anulações | Revisões por 100 gols | Anulações por 100 gols |');
console.log('|---|---:|---:|---:|---:|---:|');
for(const [name,rows] of [['Etapa 2',before],['Etapa 3',after]]){
  const goals=total(rows,'goals'),reviews=total(rows,'reviews'),cancelled=total(rows,'cancelled');
  const rate=value=>goals?fmt(value*100/goals):'—';
  console.log('| '+[name,goals,reviews,cancelled,rate(reviews),rate(cancelled)].join(' | ')+' |');
}
