// Bundle from app with esbuild tests/divisions.ts --platform=node --bundle --outfile=/tmp/div.cjs
// Modes: cpu 400, live 20, managers 100, promotion 5, seasons 3 or ratings
import assert from 'node:assert/strict';
import {createDefaultClubs,buildClubsFromCommunityPack} from '../src/engine/database';
import {nationalPacks} from '../src/engine/nationalLeagues';
import {generateLeagueFixtures,calculateStandings} from '../src/engine/seasonEngine';
import {simulateFullMatchFast,availableLineup,createLiveMatch,stepMatchMinute} from '../src/engine/matchEngine';
import type {Club,Fixture} from '../src/engine/types';

const [mode='cpu', n='400',start='0']=process.argv.slice(2);
const leagues=[createDefaultClubs(),...nationalPacks.map(buildClubsFromCommunityPack)];
const letters='ABCD';
const output=(row:object)=>console.log(JSON.stringify(row));
const mean=(values:number[])=>values.reduce((a,b)=>a+b,0)/values.length;
const all=leagues.flat();
assert.equal(new Set(all.map(c=>c.id)).size,80);
const ratings=new Map<string,number>();
for (const [i,clubs] of leagues.entries()){
  const bench:number[]=[];
  for(const c of clubs){
    const t=availableLineup(c,'league');
    const xi=c.players.filter(p=>t.slots.some(slot=>slot.playerId===p.id));
    const subs=c.players.filter(p=>t.benchIds.includes(p.id));
    assert.equal(xi.length,11);assert.equal(subs.length,9);
    assert(c.players.every(p=>p.potential>=p.overall && p.wageWeekly>0 && p.marketValue>0));
    const rating=mean(xi.map(p=>p.overall));
    ratings.set(c.id,rating);
    bench.push(mean(subs.map(p=>p.overall)));
    if(mode==='ratings')output({serie:letters[i],time:c.name,id:c.id,titulares:rating,banco:bench.at(-1),craque:Math.max(...c.players.map(p=>p.overall)),tecnico:c.manager.stars});
  }
  const values=clubs.map(c=>ratings.get(c.id)!);
  assert.deepEqual([Math.min(...values),mean(values),Math.max(...values),mean(bench)],[75,79,84,75].map(x=>x-5*i));
}
const base=generateLeagueFixtures(leagues[0],'2026-04-12')[0];
const rank=(clubs:Club[])=>[...clubs].sort((a,b)=>ratings.get(b.id)!-ratings.get(a.id)!);
function game(a:Club,b:Club,seed:number,reverse:boolean,group:string){
  const [home,away]=reverse?[b,a]:[a,b];
  const f:Fixture={...base,id:'bench-'+seed,round:seed,homeClubId:home.id,awayClubId:away.id,isDerby:false};
  const m=mode==='live'?createLiveMatch(f,home,away):simulateFullMatchFast(f,home,away);
  if(mode==='live')while(!m.finished)stepMatchMinute(m,null,{skipMicroSteps:true});
  const [gf,ga]=reverse?[m.awayGoals,m.homeGoals]:[m.homeGoals,m.awayGoals];
  output({group,seed,reverse,a:a.id,b:b.id,gf,ga});
}
function coach(c:Club,stars:2|5):Club{return {...c,manager:{...c.manager,stars,adaptability:stars*4}}}
function season(clubs:Club[],seed:number){
  const byId=new Map(clubs.map(c=>[c.id,c]));
  const fixtures=generateLeagueFixtures(clubs,'2026-04-12');
  for(const [index,f] of fixtures.entries()){
    const m=simulateFullMatchFast({...f,round:1+index+380*seed},byId.get(f.homeClubId)!,byId.get(f.awayClubId)!);
    Object.assign(f,{played:true,homeGoals:m.homeGoals,awayGoals:m.awayGoals});
  }
  const table=calculateStandings(clubs,fixtures);
  assert(table.every(r=>r.played===38));
  return table;
}
for(let k=Number(start);k<Number(start)+Number(n);k++){
  if(mode==='seasons'){
    // Qualify by points, then exchange four clubs across all three boundaries at once.
    const seed=100+7*k;
    const ranked=leagues.map((clubs,i)=>season(clubs,seed+i).map(row=>clubs.find(c=>c.id===row.clubId)!));
    for(let i=0;i<3;i++){
      const promoted=ranked[i+1].slice(0,4);
      const relegated=i===0?[]:ranked[i-1].slice(-4);
      const league=[...ranked[i].slice(i===0?0:4,16),...relegated,...promoted];
      const table=season(league,seed+4+i);
      for(const p of promoted){
        const place=1+table.findIndex(r=>r.clubId===p.id);
        output({group:letters[i]+letters[i+1],k,id:p.id,place,points:table[place-1].points});
      }
    }
    continue;
  }
  for(let i=0;i<4;i++){
    if(mode==='managers'){
      const c=leagues[i][k%20],rival=leagues[i][(k+1+Math.floor(k/20)%19)%20];
      for(const reverse of [false,true])for(const stars of [2,5] as const)
        game(coach(c,stars),rival,1+k*8+2*i+Number(reverse),reverse,stars+'★');
    }
    for(let j=i+1;j<4;j++){
      const group=letters[i]+letters[j];
      if(mode==='promotion' && j===i+1){
        const promoted=rank(leagues[j]).slice(0,4);
        const clubs=[...rank(leagues[i]).slice(0,16),...promoted];
        const table=season(clubs,k*3+i);
        for(const p of promoted){
          const place=1+table.findIndex(r=>r.clubId===p.id);
          output({group,k,id:p.id,place,points:table[place-1].points});
        }
      }
      if(mode!=='cpu'&&mode!=='live')continue;
      const a=leagues[i][k%20],b=leagues[j][(k*7+Math.floor(k/20)+3)%20];
      for(const reverse of [false,true]) game(a,b,1+32*k+8*i+2*j+Number(reverse),reverse,group);
    }
  }
}
