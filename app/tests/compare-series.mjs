// node tests/compare-series.mjs series-live.jsonl series-cpu.jsonl
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const fmt=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
for(const file of process.argv.slice(2)){
  const data=readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line));
  const pairs=new Map();
  for(const g of data){
    assert(['A','B','C','D'].includes(g.division) && Number.isFinite(g.gap) && Number.isFinite(g.gd));
    const key=g.division+'-'+g.i;
    if(!pairs.has(key))pairs.set(key,[]);
    pairs.get(key).push(g);
  }
  for(const games of pairs.values()){
    assert.equal(games.length,2);
    const [a,b]=games;
    assert(a.reverse!==b.reverse && a.home===b.away && a.away===b.home);
    assert(Math.abs(a.gap-b.gap)<.001);
  }
  console.log('### '+data.length+(file.includes('cpu')?' jogos da CPU':' jogos do motor ao vivo')+'\n');
  console.log('| Grupo | Jogos | Δ OVR | Vitórias | Empates | Derrotas | Saldo/jogo | Chutes | xG | xG rival |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  const row=(name,filter)=>{
    const rows=data.filter(filter);
    const n=rows.length;
    if(!n)return;
    const mean=k=>fmt(rows.reduce((acc,g)=>acc+g[k],0)/n);
    const pct=sign=>fmt(100*rows.filter(g=>Math.sign(g.gd)===sign).length/n)+'%';
    console.log('| '+[name,n,mean('gap'),pct(1),pct(0),pct(-1),mean('gd'),mean('shots'),mean('xg'),mean('xga')].join(' | ')+' |');
  };
  row('A × A',r=>r.division==='A');
  row('A × B',r=>r.division==='B');
  row('A × C',r=>r.division==='C');
  row('A × D',r=>r.division==='D');
  row('Abaixo de −4',r=>r.gap< -4);
  row('De −4 até menos de 4',r=>r.gap>=-4 && r.gap<4);
  row('De 4 até menos de 10',r=>r.gap>=4 && r.gap<10);
  row('10 ou mais',r=>r.gap>=10);
  console.log();
}
