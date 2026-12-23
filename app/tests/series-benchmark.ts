// Historical A-vs-league benchmark. For all pairs, use divisions.ts.
import {nationalPacks} from '../src/engine/nationalLeagues';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {buildClubsFromCommunityPack} from '../src/engine/database';
import {simulateFullMatchFast} from '../src/engine/matchEngine';
import type {Club} from '../src/engine/types';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const A=save.clubs;
const [B,C,D]=nationalPacks.map(buildClubsFromCommunityPack);
const groups={A,B,C,D};
const avg=(club:Club,ids:string[])=>club.players.filter(p=>ids.includes(p.id)).reduce((n,p)=>n+p.overall,0)/ids.length;
const live=process.argv[2]==='live', count=Number(process.argv[3]??100);
const first=Number(process.argv[4]??0);
for(let i=first;i<first+count;i++) {
  for(const [division,clubs] of Object.entries(groups)) {
    const a=A[i%A.length], b=clubs[(i+1+Math.floor(i/A.length))%clubs.length];
    if (a.id===b.id) throw Error('Mesmo clube');
    for(const reverse of [false,true]) {
      const [home,away]=reverse?[b,a]:[a,b];
      const round=2*i+Number(reverse)+1;
      const f={...save.fixtures[0],homeClubId:home.id,awayClubId:away.id,isDerby:false,
        round,id:'teste-'+round};
      const m=simulateFullMatchFast(f,home,away,{userClubId:live?a.id:undefined,showEngineAuditLog:false});
      const h=avg(home,m.initialHomeIds!),v=avg(away,m.initialAwayIds!);
      const [one,two]=reverse?[m.awayStats,m.homeStats]:[m.homeStats,m.awayStats];
      console.log(JSON.stringify({division,i,reverse,home:home.id,away:away.id,
        gap:reverse?v-h:h-v,gd:(reverse?-1:1)*(m.homeGoals-m.awayGoals),
        shots:one.shots,against:two.shots,xg:one.xg,xga:two.xg}));
    }
  }
}
