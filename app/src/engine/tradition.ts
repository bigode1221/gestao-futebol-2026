import type {Club,Fixture,GameSave,Player} from './types';
import {recordConfidence} from './confidence';

const traditions=[
 {title:'Escola de craques',goal:'Dê pelo menos 30 minutos à base a cada quatro partidas.',tag:'Formador de Base'},
 {title:'Orgulho do clássico',goal:'A diretoria dá peso extra a cada clássico.',tag:'Vencedor'},
 {title:'Nossa arquibancada',goal:'Mantenha o popular em pelo menos 80% a cada três jogos em casa.',tag:'Acesso Histórico'},
 {title:'Clube formador e vendedor',goal:'Feche a temporada sem reduzir o caixa inicial.',tag:'Reconstrução Financeira'}
] as const;
export function tradition(c:Club){
 // Stable across changes of manager, division and facilities.
 const hash=Array.from(c.id).reduce((n,ch)=>(31*n+ch.charCodeAt(0))>>>0,17);
 return traditions[(hash>>>5)%traditions.length];
}
export type LocalRecord={
 club:string;year:number;games:number;home:number;minutes:number;last?:string;cash:number;result?:string;
};
export type PromiseTalk={club:string;a:string;b:string;leader:string;plan:'shared'|'private';date:string;result?:string};
export type PublicQuote={club:string;by:string;outlet:string;account:string;quote:string;day:string;round:number;year:number;used?:boolean};

export function captain(c:Club,one:string,two:string){
 return c.players.filter(p=>p.id!==one&&p.id!==two&&!p.injuryDays)
  .sort((a,b)=>Number(b.id===c.tactic.setPieces.captainId)-Number(a.id===c.tactic.setPieces.captainId)||b.attributes.lideranca-a.attributes.lideranca)[0];
}
export function bookTalk(s:GameSave,c:Club,a:string,b:string,plan:PromiseTalk['plan']){
 const w=s.life,leader=captain(c,a,b);
 if(!leader||c.delegation?.lastTalk===s.currentDateIso||c.id!==s.userClubId||!w?.bonds[c.id]?.some(x=>x.a===a&&x.b===b&&x.value<0)||w.talk?.club===c.id&&!w.talk.result)return;
 (c.delegation??={}).lastTalk=s.currentDateIso;
 w.talk={club:c.id,a,b,leader:leader.name,plan,date:s.currentDateIso};
}
export function resolveTalk(s:GameSave,c:Club,eligible:Set<string>,played:Player[],starters:string[]){
 const w=s.life,t=w?.talk;
 if(!w||!t||t.club!==c.id||t.result)return;
 const pair=[t.a,t.b],names=c.players.filter(x=>pair.includes(x.id));
 if(names.length!==2){t.result='Conversa encerrada após uma saída.';return}
 if(pair.some(id=>!eligible.has(id)))return;
 const kept=t.plan==='shared'?pair.every(id=>played.some(p=>p.id===id)):pair.filter(id=>starters.includes(id)).length===1;
 const link=w.bonds[c.id]?.find(q=>q.a===t.a&&q.b===t.b);
 if(link){link.value=kept?1:Math.max(-6,link.value-1);link.why=kept?'Acordo com a liderança':'Acordo descumprido'}
 for(const p of names)p.morale=Math.max(0,Math.min(100,p.morale+(kept?2:-2)));
 t.result=t.leader+' · '+names.map(p=>p.name).join(' e ')+(kept?' respeitaram o combinado. A tensão diminuiu.':' esperavam outra escalação. A tensão aumentou.');
 s.matchDiary?.[0]?.promises.push(t.result);
}
export function recordTradition(s:GameSave,c:Club,f?:Fixture,diff=0,played:Player[]=[]){
 const w=s.life;if(!w)return;
 const style=tradition(c);
 const r=w.local?.club===c.id&&w.local.year===s.seasonYear?w.local:
  (w.local={club:c.id,year:s.seasonYear,games:0,home:0,minutes:0,cash:s.careerMemory?.seasonArchives.find(x=>x.clubId===c.id&&x.year===s.seasonYear-1)?.cashEndM??c.budgetMillions});
 const record=(score:number,label:string)=>{
   r.result=label+' · diretoria '+(score>0?'+':'')+score;
   recordConfidence(s,'trad-'+s.seasonYear+c.id+(f?.id??'end'),style.title+' · '+label,score,0);
   if(f)s.matchDiary?.[0]?.notes.push(r.result);
 };
 if(!f){
   if(style===traditions[3])record(c.budgetMillions>=r.cash?3:-2,'Saldo anual '+(c.budgetMillions>=r.cash?'preservado':'em queda'));
   return;
 }
 if(r.last===f.id)return;
 r.last=f.id;r.games++;
 if(style===traditions[0]){
   r.minutes+=played.filter(p=>(p.academyClubId??p.promotedAtClub)===c.id).reduce((n,p)=>n+(p.lastMinutes??0),0);
   if(r.games%4===0){record(r.minutes>=30?1:-1,r.minutes+' min da base em quatro jogos');r.minutes=0}
 }else if(style===traditions[1]&&(f.isDerby||c.rivalClubIds.includes(f.homeClubId===c.id?f.awayClubId:f.homeClubId))){
   record(Math.sign(diff)*2,diff>0?'Clássico vencido':diff?'Derrota no clássico':'Empate no clássico');
 }else if(style===traditions[2]&&f.homeClubId===c.id&&f.continentalStage!=='Final'){
   r.home++;
   const rows=c.sectorHistory?.slice(0,3)??[];
   if(r.home%3===0&&rows.length===3){
     const pct=Math.round(rows.reduce((n,x)=>n+x.popularOccupancyPct,0)/3);
     record(pct>=80?1:-1,'Média no popular de '+pct+'%');
   }
 }
}
