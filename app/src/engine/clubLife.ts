import type {GameSave,Club,Player,Fixture,MacroPosition} from './types';
import type {LiveMatchState} from './matchEngine';
import {queueMoment} from './moments';
import {addDays,calendarDays,canBeSelected,travelLoad} from './clubWeek';
import {suspended} from './phase2Match';
import {recordMoney} from './phase2Finance';
import {availableCash,canPromiseSale,contractOf,hasRoom,repairTactics,windowOpen} from './transferMarket';
import {ensureClubShirtNumbers} from './shirtNumbers';
import {settleSellOnClauseOnResale} from './financeBalance';
import {settlePayroll} from './payroll';
import {portrait} from './legacyStories';
import {resolveContinentalClub} from './continentalEngine';

export type MinuteDeal={club:string;target:number;earned:number;remaining:number;extended?:boolean;outcome?:'cumprida'|'quebrada';last?:string};
export type Delegation={daily?:Record<string,import('./clubWeek').WeekIntensity>;report?:string[];rest?:number;flight?:boolean;cap?:number;partner?:string;rotation?:string;support?:'popular'|'academy'|'results';lastAssembly?:string;lastTalk?:string;quietOffers?:boolean};
type Beat='Mercado'|'Liga'|'Internacional'|'Arquibancada'|'Coletiva'|'Memória';
type Story={title:string;body:string;day:string;beat:Beat;id:string;club:string};
type Bond={a:string;b:string;value:number;why:string};
type Rival={name:string;games:number;name2:string;wins:number;losses:number;heat:number;last:string;club:string;type:'Técnicos'|'Atletas';id:string};
type School={shared?:number;club:string;year:number;minutes:number;goals:number;names:string[];sales:number;titles:number};
type Issue={club:string;id:string;player:string;due:string;cost:number;label:string};
import {tradition,recordTradition,resolveTalk} from './tradition';
export type Life={
  quotes?:import('./tradition').PublicQuote[];
  local?:import('./tradition').LocalRecord;talk?:import('./tradition').PromiseTalk;
  paper:Story[];bonds:Record<string,Bond[]>;duels:Rival[];cohorts:School[];issues:Issue[];
  plans:Record<string,{focus:MacroPosition;message:string;year:number;round:number}>;
  press:{club:string;rival:string;title:string;day:string;answered?:boolean}[];
  stands:Record<string,number[]>;race?:{owner:string;buyer:string;player:string;fee:number;year:number;deadline:number};honors:{year:number;award:string;person:string;club:string}[];
  albums:{year:number;club:string;title:string;clips:import('./careerScenes').CareerScene[]}[];
};
export const life=(s:GameSave):Life=>s.life??={paper:[],bonds:{},duels:[],cohorts:[],issues:[],plans:{},press:[],stands:{},honors:[],albums:[]};
export function publish(s:GameSave,id:string,beat:Beat,club:string,title:string,body:string){
  const w=life(s);
  if(w.paper.some(x=>x.id===id))return;
  w.paper=[{id,beat,club,title,body,day:s.currentDateIso},...w.paper].slice(0,56);
}
const clamp=(n:number,low=0,high=100)=>Math.max(low,Math.min(high,n));
const round=(v:number)=>Math.round(v*100)/100;
const starter=(c:Club,p:Player)=>c.tactic.slots.some(x=>x.playerId===p.id);
const mood=(p:Player,n:number)=>{p.morale=clamp(p.morale+n)};
export function temperament(p:Player){
  const h=p.hidden;
  return h.ambicao>=17?'Quer subir de nível e valoriza minutos.':h.lealdade>=16?'Valoriza vínculos e aceita esperar.':h.temperamento>=15?'Reage com intensidade quando perde espaço.':h.profissionalismo>=14?'Responde bem a uma meta clara.':h.pressao<=8?'Precisa de apoio depois de uma derrota.':'Busca regularidade e um papel definido.';
}
export function agreeMinutes(s:GameSave,c:Club,p:Player,target:number){
  if(c.id!==s.userClubId||!c.players.includes(p)||!Number.isInteger(target)||target<1||target>450)return;
  const d=p.minutesDeal;
  if(d&&d.club===c.id&&!d.outcome){
    if(d.extended||d.remaining>3||target<d.target)return;
    d.extended=true;d.remaining+=2;d.target=target;
  }else p.minutesDeal={club:c.id,target,earned:0,remaining:5};
}
function settleMinutes(c:Club,p:Player,f:Fixture,minutes:number,eligible:boolean){
  const d=p.minutesDeal;
  if(!d||d.club!==c.id||d.outcome||!eligible||d.last===f.id)return;
  d.last=f.id;d.earned+=minutes;d.remaining--;
  if(d.earned>=d.target||!d.remaining){
    const yes=d.earned>=d.target;
    d.outcome=yes?'cumprida':'quebrada';
    mood(p,yes?4:p.hidden.ambicao>=16?-7:-4);
    p.intimacy=clamp(p.intimacy+(yes?6:-8));
  }
  return p.name+' · '+d.earned+'/'+d.target+' min · '+(d.outcome??d.remaining+' jogos elegíveis restantes');
}
export function frustration(s:GameSave,p:Player,interested:boolean){
  if(!interested||s.life?.issues.some(x=>x.player===p.id&&x.club===s.userClubId))return 0;
  return clamp(2+Number(p.hidden.ambicao>=17)+Number(p.hidden.temperamento>=15)-Number(p.hidden.lealdade>=15),1,4);
}
export function refuseEffect(s:GameSave,p:Player,interested:boolean,id:string){
  const cost=frustration(s,p,interested);
  if(!cost)return;
  const w=life(s);const before=p.morale;mood(p,-cost);
  w.issues.push({id,club:s.userClubId,player:p.id,cost:before-p.morale,due:addDays(s.currentDateIso,14),label:'Queria ouvir a proposta. Qual é o meu espaço aqui?'});
}
export function clearIssue(s:GameSave,id?:string){
  if(!s.life)return;
  s.life.issues=s.life.issues.filter(q=>{
    if(id!==q.id&&q.due>s.currentDateIso)return true;
    const p=s.clubs.find(c=>c.id===q.club)?.players.find(p=>p.id===q.player);
    if(p)mood(p,q.cost);
    return false;
  });
}

export const supporters=['Geral do bairro','Bandeiras da base','Comando da vitória'];
export function assembly(s:GameSave,c:Club,choice:0|1|2){
  const r=c.delegation??={};
  if(r.lastAssembly&&calendarDays(r.lastAssembly,s.currentDateIso)<28)return;
  r.lastAssembly=s.currentDateIso;r.support=(['popular','academy','results'] as const)[choice];
  publish(s,'reuniao'+c.id+s.currentDateIso,'Arquibancada',c.id,c.shortName+' recebe a torcida',
    supporters[choice]+' pede '+['ingressos acessíveis','espaço para a base','um bom resultado'][choice]+'. O próximo jogo em casa será a resposta.');
}
function crowd(s:GameSave,c:Club,f:Fixture,played:Player[],win:boolean,draw:boolean){
  if(f.homeClubId!==c.id||f.continentalStage==='Final')return;
  const w=life(s),old=w.stands[c.id]??[50,50,50];
  const attendance=c.sectorHistory?.[0];
  const delta=[attendance?.mosaicIncomplete?-5:(attendance?.popularOccupancyPct??0)>85?4:0,
    played.some(p=>p.age<=22&&fromAcademy(c,p))?4:-1,win?4:draw?0:-4];
  const i=['popular','academy','results'].indexOf(c.delegation?.support??'');
  if(i>=0){delta[i]+=delta[i]>0?5:-4;delete c.delegation!.support;}
  const now=w.stands[c.id]=delta.map((n,j)=>clamp(old[j]+n,10,95));
  const j=i>=0?i:now.findIndex((n,k)=>Math.floor(n/20)!==Math.floor(old[k]/20));
  if(j>=0)publish(s,'fans'+s.seasonYear+f.id,'Arquibancada',c.id,supporters[j]+(delta[j]>0?' puxa o coro':' cobra a diretoria'),
    c.shortName+' · '+['Ocupação popular de '+(attendance?.popularOccupancyPct??0)+'%',delta[1]>0?'A base esteve em campo':'Os garotos ficaram de fora',win?'Vitória em casa':draw?'Empate em casa':'Derrota em casa'][j]+'. Apoio em '+now[j]+'%.');
  const change=clamp(Math.round(delta.reduce((a,b)=>a+b,0)/6),-2,2);
  s.fanConfidence=clamp(s.fanConfidence+change);
}
export function connect(s:GameSave,c:Club,a:Player,b:Player,change:number,why:string){
  if(a.id===b.id)return;
  const w=life(s),links=w.bonds[c.id]??=[];
  const [first,second]=[a.id,b.id].sort();
  const pair=links.find(q=>q.a===first&&q.b===second)??{a:first,b:second,value:0,why};
  const prev=pair.value;
  pair.value=clamp(prev+change,-6,6);pair.why=why;
  w.bonds[c.id]=[pair,...links.filter(x=>x!==pair)].slice(0,30);
  if((prev<3&&pair.value>=3)||(prev>-3&&pair.value<=-3)){
    const good=pair.value>0;mood(a,good?2:-2);mood(b,good?2:-2);
    if(!s.stories?.some(x=>x.kind==='circle'))queueMoment(s,{kind:'circle',id:'circle'+s.currentDateIso+first+second,otherId:c.id,date:s.currentDateIso,player:portrait(a),partner:portrait(b),detail:why,count:good?1:-1});
  }
}
export function circles(c:Club,links:Bond[]){
  const groups:Player[][]=[];
  for(const p of c.players){
    const neighbours=links.filter(x=>x.value>=3&&(x.a===p.id||x.b===p.id)).map(x=>x.a===p.id?x.b:x.a);
    const friends=groups.filter(g=>g.some(q=>neighbours.includes(q.id)));
    const merged=[p,...friends.flat()];for(const g of friends)groups.splice(groups.indexOf(g),1);
    groups.push(merged);
  }
  return groups.filter(g=>g.length>=3);
}
export function mediate(s:GameSave,c:Club,id:string,other:string){
  const link=s.life?.bonds[c.id]?.find(q=>q.a===id&&q.b===other);
  const a=c.players.find(p=>p.id===id),b=c.players.find(p=>p.id===other);
  const rules=c.delegation??={};
  if(!a||!b||!link||link.value>=0||rules.lastTalk===s.currentDateIso)return;
  rules.lastTalk=s.currentDateIso;
  connect(s,c,a,b,-link.value,'Conversa com o técnico');mood(a,1);mood(b,1);
  queueMoment(s,{kind:'circle',id:'peace'+s.currentDateIso+id,otherId:c.id,date:s.currentDateIso,player:portrait(a),partner:portrait(b),detail:'A conversa aliviou o clima.',count:0});
}
function rivalry(s:GameSave,c:Club,id:string,name:string,name2:string,type:Rival['type'],diff:number,big:boolean){
  const w=life(s);
  const x=w.duels.find(t=>t.id===id)??{id,name,name2,type,games:0,wins:0,losses:0,heat:0,last:s.currentDateIso,club:c.id};
  x.games++;x.wins+=Number(diff>0);x.losses+=Number(diff<0);
  x.heat=clamp(x.heat-Math.floor(calendarDays(x.last,s.currentDateIso)/40)+(big?24:8)+(Math.abs(diff)<=1?5:0));
  x.last=s.currentDateIso;w.duels=[x,...w.duels.filter(y=>y!==x)].slice(0,64);
  return x;
}
export function cohort(s:GameSave,club:string,p:Player){
  const w=life(s);
  const year=p.academyCohortYear??p.careerHistory?.find(t=>t.clubId===club)?.year??s.seasonYear;
  p.academyCohortYear=year;
  let row=w.cohorts.find(g=>g.club===club&&g.year===year);
  if(!row){row={club,year,minutes:0,goals:0,names:[],sales:0,titles:0};w.cohorts=[row,...w.cohorts].slice(0,36);}
  if(!row.names.includes(p.name))row.names.push(p.name);
  return row;
}
export const fromAcademy=(c:Club,p:Player)=> (p.academyClubId??p.promotedAtClub)===c.id;
export function afterClubGame(s:GameSave,before:GameSave,c:Club,opp:Club|undefined,f:Fixture,m:LiveMatchState,eligible:Set<string>){
  const w=life(s),home=c.id===f.homeClubId,sign=home?1:-1;
  const diff=sign*((f.homeGoals-f.awayGoals)||((f.penaltyHome??0)-(f.penaltyAway??0)));
  const player=(id?:string)=>c.players.find(p=>p.id===id);
  const prior=before.clubs.find(t=>t.id===c.id);
  const played:Player[]=[];
  for(const p of c.players){
    const old=prior?.players.find(q=>q.id===p.id);
    const mins=Math.max(0,(p.stats.minutes??0)-(old?.stats.minutes??0));
    p.lastMinutes=mins;
    if(mins)played.push(p);
    const note=settleMinutes(c,p,f,mins,eligible.has(p.id));
    if(note&&s.matchDiary?.[0])s.matchDiary[0].promises.push(note);
    if(mins&&fromAcademy(c,p)){
      const row=cohort(s,c.id,p);row.minutes+=mins;row.goals+=Math.max(0,p.stats.gols-(old?.stats.gols??0));
    }
    if(diff<0&&mins&&p.hidden.pressao<8)mood(p,-1);
  }
  for(const row of w.cohorts)if(row.club===c.id&&m.sharedSeconds?.[row.year])
    row.shared=(row.shared??0)+Math.round(m.sharedSeconds[row.year]/18);
  const goals=f.events.filter(e=>e.type==='goal'&&e.varOutcome!=='anulado');
  for(const e of goals){
    const a=player(e.playerId),b=player(e.assistPlayerId);
    if(a&&b)connect(s,c,a,b,2,'Gol e assistência');
  }
  for(const g of s.mentoringGroups??[]){
    const a=player(g.mentorId);
    if(a)for(const id of g.menteeIds){const b=player(id);if(b&&played.includes(b))connect(s,c,a,b,1,'Mentoria e minutos em campo');}
  }
  const blocked=c.players.find(p=>!played.includes(p)&&eligible.has(p.id)&&p.contract?.status==='titular'&&(p.hidden.ambicao>=16||p.hidden.temperamento>=15));
  const picked=blocked&&played.find(p=>p.macroPosition===blocked.macroPosition);
  if(blocked&&picked)connect(s,c,blocked,picked,-1,'Disputa por uma vaga de titular');
  for(const group of circles(c,w.bonds[c.id]??[])){
    const together=group.filter(p=>played.includes(p));
    if(together.length>=2&&diff>0)for(const p of together)mood(p,1);
    if(!together.length&&diff<0)for(const p of group)mood(p,-1);
  }
  resolveTalk(s,c,eligible,played,(home?m.initialHomeIds:m.initialAwayIds)??[]);
  recordTradition(s,c,f,diff,played);
  crowd(s,c,f,played,diff>0,diff===0);
  if(!opp)return;
  const key=s.seasonYear+'/'+f.id,score=c.shortName+' '+(home?f.homeGoals:f.awayGoals)+' × '+(home?f.awayGoals:f.homeGoals)+' '+opp.shortName;
  const big=!!(f.isDerby||f.cupStage==='Final'||f.continentalStage==='Final'||c.rivalClubIds.includes(opp.id));
  const r=rivalry(s,c,'t/'+s.managerName+'/'+opp.manager.id,s.managerName,opp.manager.name,'Técnicos',diff,big);
  const a=player(goals.find(e=>e.teamId===c.id)?.playerId)??played.find(p=>p.macroPosition==='ATA');
  const others=home?m.awayPlayers:m.homePlayers;
  const ids=home?m.initialAwayIds:m.initialHomeIds;
  const b=others.find(p=>p.id===goals.find(e=>e.teamId===opp.id)?.playerId)??others.find(p=>ids?.includes(p.id)&&p.macroPosition==='GOL');
  if(a&&b){
    const duel=rivalry(s,c,'p/'+a.id+'/'+b.id,a.name,b.name,'Atletas',diff,big);
    if(big&&duel.games>=2)queueMoment(s,{kind:'rematch',date:f.dateIso,otherId:opp.id,id:'rematch'+key,player:portrait(a),partner:portrait(b),detail:score,count:duel.games,total:diff});
  }
  if(r.games===2||r.heat>=55&&big)publish(s,'duo'+key,'Liga',c.id,r.name+' e '+r.name2+' voltam a se enfrentar',score+'. Em '+r.games+' duelos, '+r.wins+' vitórias e '+r.losses+' derrotas de '+r.name+'.');
  const tone=before.activePressEffect?.tone;
  const earlier=w.press.find(p=>p.club===c.id&&p.rival===opp.id);
  if(tone==='provocar'||tone==='confiante'&&diff<0||earlier&&!earlier.answered){
    const title=tone==='provocar'?(diff>0?'Provocou e venceu':'A provocação volta à coletiva'):tone==='confiante'?'Confiança cobrada após tropeço':'A pergunta que ficou';
    publish(s,'press'+key,'Coletiva',c.id,title,score+'. '+(earlier?'No encontro de '+earlier.day.split('-').reverse().join('/')+', a manchete foi “'+earlier.title+'”.':'A fala pública de '+s.managerName+' é assunto após o apito.'));
    if(earlier)earlier.answered=true;
    if(tone==='provocar'||tone==='confiante'&&diff<0)w.press=[{club:c.id,rival:opp.id,day:f.dateIso,title},...w.press].slice(0,16);
  }
}

export function journey(c:Club,rival:Club,f:Fixture){
  if(f.continentalStage==='Final')return 2;
  const weight=travelLoad(c,rival);
  return c.flight===f.id?Math.min(1,weight):weight;
}
export function planStaff(s:GameSave,c:Club,f:Fixture){
  const d=c.delegation;
  if(!d||d.rotation===f.id||s.currentDateIso!==f.dateIso)return;
  d.rotation=f.id;
  const other=f.awayClubId===c.id&&f.continentalStage!=='Final'?resolveContinentalClub(s,f.homeClubId):undefined;
  const log:string[]=[];
  if(other&&travelLoad(c,other)){
    const fee=travelLoad(c,other)>2?90:40;
    const total=fee+(s.trip?.fixtureId===f.id?(s.trip.hotel==='central'?30:s.trip.hotel==='reserved'?80:0):0);
    if(d.flight&&total<=(s.hotelLimit??d.cap??170)&&availableCash(s,c)>=fee/1000){
      recordMoney(s,c,'Voo para '+other.city,-fee/1000,'manutencao','flight-'+s.seasonYear+f.id);
      c.flight=f.id;
      log.push('Voo para '+other.city+' · R$ '+fee+' mil. Desgaste de viagem limitado a 1.');
    }else log.push('Ônibus do clube · sem custo extra. Desgaste de viagem '+travelLoad(c,other)+(d.flight?' (limite ou caixa insuficiente).':'.'));
  }
  if(d.rest){
    const t=structuredClone(c.tactic);
    const used=new Set(t.slots.map(x=>x.playerId));
    const valid=(p:Player)=>canBeSelected(p)&&!suspended(p,f.competition);
    for(const slot of t.slots){
      const p=c.players.find(p=>p.id===slot.playerId);
      if(!p||(p.lastMinutes??0)<d.rest||!valid(p))continue;
      if(s.playerMessages.some(m=>m.playerId===p.id&&m.chosenPromise==='play_next')||p.minutesDeal?.club===c.id&&!p.minutesDeal.outcome){
        log.push(p.name+' mantido por promessa.');continue;
      }
      const q=c.players.filter(x=>x.macroPosition===slot.macroHint&&!used.has(x.id)&&valid(x)&&(x.lastMinutes??0)<d.rest!&&
        !s.playerMessages.some(m=>m.playerId===x.id&&m.chosenPromise==='rest_next')).sort((a,b)=>b.stamina+b.overall-a.stamina-a.overall)[0];
      if(!q){
        const youth=[...c.youthSub20??[],...c.youthSub18??[]].find(x=>x.macroPosition===slot.macroHint&&valid(x));
        log.push(p.name+' sem substituto em '+slot.label+'. '+(youth?'Opção da base · '+youth.name:'Considere limitar os minutos.'));continue;
      }
      used.add(q.id);slot.playerId=q.id;
      t.benchIds=[p.id,...t.benchIds.filter(id=>id!==p.id&&id!==q.id)].slice(0,9);
      log.push(q.name+' no lugar de '+p.name+' ('+p.lastMinutes+' min).');
    }
    c.tactic=t;
  }
  d.report=log;
}
export function partnerLoan(s:GameSave,c:Club,partner:Club,p:Player,send:boolean){
  const [owner,recipient]=send?[c,partner]:[partner,c];
  if(c.id!==s.userClubId||partner===c||c.delegation?.partner!==partner.id||!windowOpen(s)||!hasRoom(s,recipient)||!canPromiseSale(s,owner,p)||p.age>23||p.loan||starter(owner,p))return false;
  if(p.marketRule?.club===owner.id&&p.marketRule.locked||s.life?.race?.player===p.id||s.incomingBids?.some(x=>x.playerId===p.id)||recipient.players.some(x=>x.loan?.ownerId===owner.id)||availableCash(s,recipient)<p.wageWeekly*.002)return false;
  if(p.minutesDeal?.club===owner.id&&!p.minutesDeal.outcome)return false;
  settlePayroll(s);
  owner.players=owner.players.filter(x=>x.id!==p.id);
  p.loan={ownerId:owner.id,share:.5,originalWage:p.wageWeekly,originalContract:contractOf(p,s.seasonYear),until:s.seasonYear,
    coach:recipient.manager.name,partner:true,startMinutes:p.stats.minutes??0,startDay:s.currentDateIso};
  recipient.players.push(p);repairTactics(owner);ensureClubShirtNumbers(recipient);
  if(send){
    const slot=recipient.tactic.slots.filter(x=>x.macroHint===p.macroPosition).sort((a,b)=>
      (recipient.players.find(t=>t.id===a.playerId)?.overall??0)-(recipient.players.find(t=>t.id===b.playerId)?.overall??0))[0];
    if(slot&&p.overall>=(recipient.players.find(t=>t.id===slot.playerId)?.overall??0)-1)slot.playerId=p.id;
  }
  repairTactics(recipient);
  publish(s,'loan'+p.id+s.currentDateIso,'Mercado',c.id,p.name+' vai para o '+recipient.shortName,'O '+owner.shortName+' empresta o atleta até o fim do ano. Os clubes dividem o salário.');
  return true;
}
export function canRecall(s:GameSave,c:Club,dest:Club,p:Player){
  return !!(p.loan?.partner&&p.loan.ownerId===c.id&&p.loan.startDay&&calendarDays(p.loan.startDay,s.currentDateIso)>=28&&windowOpen(s)&&hasRoom(s,c)&&
    dest.players.length>16&&(p.macroPosition!=='GOL'||dest.players.filter(x=>x.macroPosition==='GOL').length>2)&&
    ((p.stats.minutes??0)-(p.loan.startMinutes??0)<180||p.loan.coach!==dest.manager.name));
}
export function recall(s:GameSave,c:Club,dest:Club,p:Player){
  if(!canRecall(s,c,dest,p))return;
  settlePayroll(s);dest.players=dest.players.filter(x=>x.id!==p.id);c.players.push(p);
  p.contract=p.loan!.originalContract;delete p.loan;repairTactics(dest);ensureClubShirtNumbers(c);
  publish(s,'volta'+p.id+s.currentDateIso,'Mercado',c.id,p.name+' volta ao '+c.shortName,'O acordo com '+dest.shortName+' permitiu antecipar o retorno.');
}

const depth={GOL:2,DEF:6,MEI:6,ATA:4};
// Uma negociação por rodada de planejamento. Só há anúncio depois da movimentação real.
export function settleRace(s:GameSave){
  const w=s.life,r=w?.race;
  if(!w||!r||r.year===s.seasonYear&&s.currentRound<r.deadline)return;
  delete w.race;
  const c=s.clubs.find(x=>x.id===r.buyer),d=s.clubs.find(x=>x.id===r.owner);
  const p=d?.players.find(x=>x.id===r.player);
  if(!c||!d||!p||c.id===s.userClubId||d.id===s.userClubId||r.year!==s.seasonYear||!windowOpen(s)||!canPromiseSale(s,d,p)||!hasRoom(s,c)||availableCash(s,c)<r.fee)return;
  settlePayroll(s);
  d.players=d.players.filter(x=>x!==p);c.players.push(p);
  p.formerClubIds=[...p.formerClubIds??[],d.id].slice(-6);
  p.contract={status:'rotacao',until:s.seasonYear+2};p.transferListed=false;
  d.budgetMillions=round(d.budgetMillions+r.fee);c.budgetMillions=round(c.budgetMillions-r.fee);
  settleSellOnClauseOnResale(s,p.id,r.fee,c.name);repairTactics(d);ensureClubShirtNumbers(c);repairTactics(c);
  if(w.plans[c.id])w.plans[c.id].message='Contratou '+p.name+' · '+p.macroPosition;
  publish(s,'ia'+s.seasonYear+r.deadline,'Mercado',c.id,c.shortName+' contrata '+p.name,d.shortName+' recebeu R$ '+r.fee.toFixed(2).replace('.',',')+' mi pela transferência.');
}
export function planRivals(s:GameSave){
  const w=life(s),roundNo=s.currentRound;
  settleRace(s);
  if(roundNo!==2&&roundNo%4!==1&&roundNo!==Math.ceil((s.clubs.length-1)*.9))return;
  const clubs=s.clubs.filter(c=>c.id!==s.userClubId);
  const start=(roundNo+s.seasonYear)%clubs.length;
  let signed=false;
  for(const c of [...clubs.slice(start),...clubs.slice(0,start)]){
    const prev=w.plans[c.id];
    if(prev?.year===s.seasonYear&&prev.round===roundNo)continue;
    const recent=s.fixtures.filter(f=>f.played&&[f.homeClubId,f.awayClubId].includes(c.id)).slice(-4);
    const pts=recent.reduce((sum,f)=>sum+(f.homeGoals===f.awayGoals?1:(f.homeGoals>f.awayGoals)===(f.homeClubId===c.id)?3:0),0);
    const bad=recent.length>=3&&pts<=3;
    if(bad)c.tactic.mentality='defensiva';
    else if(pts>=8)c.tactic.mentality='positiva';
    else if(prev)c.tactic.mentality='equilibrada';
    const need=(pos:MacroPosition)=>depth[pos]-c.players.filter(p=>p.macroPosition===pos&&p.injuryDays<=7).length;
    const roles=Object.keys(depth) as MacroPosition[];
    const weakest=(pos:MacroPosition)=>{
      const group=c.players.filter(p=>p.macroPosition===pos);
      return group.reduce((sum,p)=>sum+p.overall,0)/Math.max(1,group.length);
    };
    const focus=roles.sort((a,b)=>need(b)-need(a)||weakest(a)-weakest(b))[0];
    const budget=availableCash(s,c)-c.players.reduce((n,p)=>n+p.wageWeekly*.008,0);
    const plan=w.plans[c.id]={focus,year:s.seasonYear,round:roundNo,message:budget<=0?'Conter a folha':need(focus)>0?'Busca reforço · '+focus:'Mantém o elenco'};
    if(w.race||signed||!windowOpen({...s,currentRound:roundNo+1})||!windowOpen(s)||budget<=0||(!bad&&need(focus)<=0)||!hasRoom(s,c)||s.incomingBids?.some(x=>x.buyerId===c.id))continue;
    const peers=c.players.filter(p=>p.macroPosition===focus&&!p.injuryDays);
    const threshold=peers.length?peers.reduce((n,p)=>n+p.overall,0)/peers.length-2:0;
    const list=clubs.filter(d=>d!==c&&d.players.filter(p=>p.macroPosition===focus).length>depth[focus])
      .flatMap(d=>d.players.filter(p=>!p.loan&&p.macroPosition===focus&&!starter(d,p)&&p.age<=30&&!p.injuryDays&&p.overall>=threshold&&
        !s.signedSales?.some(q=>q.playerId===p.id)&&!p.formerClubIds?.includes(c.id)&&p.marketValue>0&&p.marketValue<=budget*.45&&canPromiseSale(s,d,p)).map(p=>({p,d})));
    const profile=tradition(c);
    const grade=(p:Player)=>p.overall-.25*p.marketValue+(profile.tag==='Formador de Base'&&p.age<=21?3:0)
      -(profile.tag==='Reconstrução Financeira'?p.wageWeekly*.06:0);
    const best=list.sort((a,b)=>grade(b.p)-grade(a.p))[0];
    if(!best)continue;
    const {p,d}=best;
    const fee=round(p.marketValue*1.05);
    w.race={owner:d.id,buyer:c.id,player:p.id,fee,deadline:roundNo+1,year:s.seasonYear};
    plan.message='Negocia com '+p.name+' · '+focus;
    publish(s,'sonda'+s.seasonYear+roundNo,'Mercado',c.id,c.shortName+' faz oferta por '+p.name,d.shortName+' avalia a proposta de R$ '+fee.toFixed(2).replace('.',',')+' mi até o fim da rodada '+roundNo+'.');
    signed=true;
  }
}
export function worldEdition(s:GameSave,f:Fixture){
  const names=new Map(s.clubs.map(c=>[c.id,c.shortName]));
  const name=(id:string)=>names.get(id)??resolveContinentalClub(s,id)?.shortName;
  const other=(x:Fixture)=>x.played&&x.homeClubId!==s.userClubId&&x.awayClubId!==s.userClubId&&x.dateIso<=f.dateIso;
  const main=(games:Fixture[],beat:Beat)=>{
    const match=games.filter(other).sort((a,b)=>b.dateIso.localeCompare(a.dateIso)||b.homeGoals+b.awayGoals-a.homeGoals-a.awayGoals)[0];
    if(!match||match.dateIso<addDays(f.dateIso,-7))return;
    const a=name(match.homeClubId),b=name(match.awayClubId);if(!a||!b)return;
    const pens=match.penaltyHome!=null?' · Pênaltis '+match.penaltyHome+' × '+match.penaltyAway:'';
    publish(s,'placar'+s.seasonYear+match.id,beat,match.homeClubId,a+' '+match.homeGoals+' × '+match.awayGoals+' '+b,
      (match.continentalStage??match.cupStage??'Liga · rodada '+match.round)+pens+' · '+match.dateIso.split('-').reverse().join('/'));
  };
  main(s.continentalFixtures??[],'Internacional');main(s.cupFixtures,'Liga');main(s.fixtures,'Liga');
  const self=s.clubs.find(x=>x.id===s.userClubId);
  if(self){
    const goals=f.events.filter(e=>e.teamId===self.id&&e.type==='goal'&&e.varOutcome!=='anulado')
      .flatMap(e=>self.players.find(p=>p.id===e.playerId)?.name??[]);
    publish(s,'me'+s.seasonYear+f.id,'Liga',self.id,(name(f.homeClubId)??'Mandante')+' '+f.homeGoals+' × '+f.awayGoals+' '+(name(f.awayClubId)??'Visitante'),
      (f.continentalStage??f.cupStage??'Liga · rodada '+f.round)+(f.penaltyHome!=null?' · Pênaltis '+f.penaltyHome+' × '+f.penaltyAway:'')+(goals.length?' · Gols de '+self.shortName+' · '+goals.join(', '):''));
  }
  if(f.competition==='league'&&f.round%4===0&&s.world?.pyramidEnabled){
    for(const tier of ['A','B','C'] as const){
      if(tier===s.world.userDivision)continue;
      const table=s.world.divisions[tier],top=table.standings[0],first=table.clubs.find(c=>c.id===top?.clubId);
      if(top&&first)publish(s,'table'+tier+s.seasonYear+f.round,'Liga',first.id,first.name+' lidera a Série '+tier,top.points+' pontos após '+top.played+' partidas.');
    }
  }
}
export function retirement(s:GameSave,c:Club,retired:Player[]){
  const w=life(s);
  for(const p of retired)w.honors.unshift({year:s.seasonYear-1,award:'Aposentadoria',person:p.name,club:c.shortName});
  const a=retired.find(x=>c.players.some(p=>p.mentorIds?.includes(x.id)))??retired[0];
  const heir=c.players.find(p=>p.mentorIds?.includes(a.id))??c.players.filter(p=>p.macroPosition===a.macroPosition).sort((a,b)=>a.age-b.age)[0];
  const goodbye:import('./careerScenes').CareerScene={kind:'boots',id:'boots'+s.seasonYear+c.id,date:s.currentDateIso,otherId:c.id,player:portrait(a),partner:heir&&portrait(heir),count:retired.length,detail:retired.map(p=>p.name).join(' · ')};
  queueMoment(s,goodbye);
  const previous=w.albums.find(x=>x.club===c.id&&x.year===s.seasonYear-1);
  if(previous&&!previous.clips.some(x=>x.id===goodbye.id)){
    if(previous.clips.length>=6)previous.clips.splice(4,1);
    previous.clips.push(goodbye);
  }
  publish(s,'bye'+s.seasonYear+c.id,'Memória',c.id,'Último aplauso em '+c.stadium,retired.map(p=>p.name).join(', ')+' · fim de carreira.');
  w.honors=w.honors.slice(0,60);
}
export function closeYear(s:GameSave,c:Club,rank:number,star?:{p:Player;c:Club;n:number}){
  const w=life(s),year=s.seasonYear;
  if(w.albums.some(a=>a.club===c.id&&a.year===year))return;
  recordTradition(s,c);
  const title=c.shortName+' · '+year+' · '+rank+'º lugar';
  const won=s.careerMemory?.museum.filter(g=>g.clubId===c.id&&g.won&&g.year===year).length??0;
  for(const g of w.cohorts)if(g.club===c.id&&c.players.some(p=>p.academyCohortYear===g.year&&p.stats.jogos&&fromAcademy(c,p)))g.titles+=won;
  const scorer=s.clubs.flatMap(team=>team.players.map(p=>({p,team}))).sort((a,b)=>b.p.stats.gols-a.p.stats.gols)[0];
  if(star){
    const line=star.p.name+' · média '+star.n.toFixed(2).replace('.',',');
    w.honors.unshift({year,award:'Craque',person:star.p.name,club:star.c.shortName});
    if(scorer?.p.stats.gols)w.honors.unshift({year,award:'Artilheiro · '+scorer.p.stats.gols+' gols',person:scorer.p.name,club:scorer.team.shortName});
    w.honors=w.honors.slice(0,60);
    publish(s,'star'+year,'Memória',star.c.id,'Noite de gala · '+year,line+' pelo '+star.c.name+'.');
    queueMoment(s,{id:'gala'+year,kind:'gala',date:s.currentDateIso,otherId:star.c.id,player:portrait(star.p),detail:line,count:year,total:star.c===c?1:0});
  }
  const clips=(s.moments??[]).filter(x=>x.clubId===c.id&&x.day.startsWith(String(year))&&x.event.kind!=='boots').reverse();
  const selected=new Set<string>();
  const reel:import('./careerScenes').CareerScene[]=[];
  const rookie=clips.find(x=>x.event.kind==='debut')?.event.player;
  const linked=rookie?clips.filter(m=>[m.event.player,m.event.partner].some(q=>q?.faceSeed===rookie.faceSeed&&q.name===rookie.name)):[];
  const signature=clips.filter(m=>['roof','photo','gala'].includes(m.event.kind));
  for(const m of [...clips.filter(x=>x.starred),...signature,...linked,...clips.filter(x=>['debut','lunch','key','generation','farewell','roof','photo','gala'].includes(x.event.kind)),...clips]){
    if(selected.has(m.event.kind)||reel.length===6)continue;
    selected.add(m.event.kind);reel.push(m.event);
  }
  reel.sort((a,b)=>clips.findIndex(x=>x.event===a)-clips.findIndex(x=>x.event===b));
  w.albums=[{year,club:c.id,title,clips:reel},...w.albums].slice(0,10);
}
