import type {Club,GameSave,Fixture} from './types';
import type {LiveMatchState} from './matchEngine';
import {canBeSelected} from './clubWeek';
import {suspended} from './phase2Match';

export type MatchPage={
  examples?:{path:number[];minute:number;label:string}[];
  id:string;date:string;club:string;clubId:string;opponent:string;opponentId:string;
  home:boolean;competition:string;score:string;result:'V'|'E'|'D';formation:string;
  scorers:string[];crowd?:number;income?:number;promises:string[];notes:string[];
};

export function recordMatchPage(s:GameSave,f:Fixture,m:LiveMatchState,c:Club,opp:Club|undefined,before:GameSave){
  const home=c.id===f.homeClubId;
  const us=home?f.homeGoals:f.awayGoals,them=home?f.awayGoals:f.homeGoals;
  const ours=home?f.penaltyHome:f.penaltyAway,theirs=home?f.penaltyAway:f.penaltyHome;
  const diff=us-them||((ours??0)-(theirs??0));
  const competition=f.competition==='league'?'Liga · '+f.round+'ª rodada':f.competition==='cup'?'Copa · '+f.cupStage:
    (f.continentalTier==='sul_americana'?'Sul-Continental':'Libertadores')+' · '+f.continentalStage;
  const people=new Map([...m.homePlayers,...m.awayPlayers].map(p=>[p.id,p.name]));
  const report=s.lastMatchReport;
  const order=report?.timedOrderComparison;
  const id=[c.id,s.seasonYear,f.id].join('/');
  const promises=s.playerMessages.flatMap(msg=>{
    const prior=before.playerMessages.find(p=>p.id===msg.id);
    if(!prior||prior.outcome||!['play_next','rest_next'].includes(prior.chosenPromise??''))return [];
    const what=prior.chosenPromise==='play_next'?'titularidade':'descanso';
    return [msg.playerName+' · '+what+' · '+(msg.outcome==='kept'?'cumprida':msg.outcome==='broken'?'descumprida':msg.outcome?'encerrada':'adiada por indisponibilidade')];
  });
  const page:MatchPage={id,date:f.dateIso,club:c.shortName,clubId:c.id,opponent:opp?.shortName??(home?m.awayShort:m.homeShort),
    examples:['loss','switch','shot'].flatMap(kind=>(m.marks??[]).filter(x=>x.side===(home?'home':'away')&&x.kind===kind).slice(-1).map(x=>({
      path:x.path,minute:x.minute,label:(kind==='loss'?'Saída interceptada':kind==='switch'?'Inversão livre':'Finalização')+' · '+(people.get(x.player)??'')
    }))),
    opponentId:home?f.awayClubId:f.homeClubId,home,competition,score:us+' × '+them+(ours!=null?' ('+ours+' × '+theirs+' pên.)':''),
    result:diff>0?'V':diff<0?'D':'E',formation:(home?m.homeTactic:m.awayTactic).formation,
    scorers:f.events.filter(e=>e.type==='goal'&&e.varOutcome!=='anulado').map(e=>e.minute+'′ '+(people.get(e.playerId??'')??'Gol')+(e.teamId===c.id?'':' (rival)')),
    income:home&&f.continentalStage!=='Final'?f.ticketRevenueM:undefined,crowd:f.attendance,promises,
    notes:[...(order?[order.orderLabel+' · '+order.verdict]:[]),...report?.insights.slice(0,2)??[]]};
  s.matchDiary=[page,...(s.matchDiary??[]).filter(item=>item.id!==id)].slice(0,32);
}

export function promiseStatus(c:Club,f:Fixture,id:string,starting:boolean){
  const p=c.players.find(p=>p.id===id);
  if(!p||!canBeSelected(p)||suspended(p,f.competition))return 'adiada por indisponibilidade';
  return c.tactic.slots.some(slot=>slot.playerId===id)===starting?'escalação compatível':'rever escalação';
}
export function briefing(s:GameSave,c:Club,f:Fixture|null){
  const list:{text:string;to:[string,string];label:string}[]=[];
  const add=(text:string,label:string,a:string,b:string)=>list.push({text,label,to:[a,b]});
  for(const v of s.newsroom?.vows??[])if(!v.status)add('Palavra dada · '+v.label,'Coletivas','social','coletivas');
  const visitor=f?.homeClubId===c.id&&f.continentalStage!=='Final'?s.clubs.find(t=>t.id===f.awayClubId):undefined;
  const ex=visitor?.players.find(p=>p.formerClubIds?.includes(c.id)&&canBeSelected(p)&&f&&!suspended(p,f.competition));
  if(ex){
    const shirt=s.shirtArchive?.find(r=>r.id===ex.id&&r.clubId===c.id);
    const heir=shirt&&c.players.find(p=>p.shirtNumber===shirt.number);
    add('Possível retorno de '+ex.name+(shirt?.goals!=null?' · '+shirt.goals+' gols no ano da saída':'')+(heir?' · '+heir.name+' tem '+heir.stats.gols+' com a '+shirt?.number:''),'Coletiva','social','coletivas');
  }
  const talk=s.life?.talk;
  if(talk?.club===c.id&&!talk.result)add('Acordo com '+talk.leader+' · '+[talk.a,talk.b].map(id=>c.players.find(p=>p.id===id)?.name).join(' e ')+(talk.plan==='shared'?' precisam jogar':' · só um titular'),'Escalar','taticas','campinho');
  const race=s.life?.race;
  if(race&&s.scoutAssignments?.some(x=>x.playerId===race.player))add('Um rival fez oferta por um dos alvos do olheiro.','Disputar','clube','mercado');
  for(const bid of s.incomingBids??[]){
    const p=c.players.find(p=>p.id===bid.playerId);
    if(c.delegation?.quietOffers&&!bid.urgent&&bid.expires>s.currentDateIso)continue;
    if(p)add('Proposta por '+p.name+' · '+(bid.expires===s.currentDateIso?'vence hoje':'até '+bid.expires.slice(5).split('-').reverse().join('/')),'Avaliar','clube','mercado');
  }
  for(const i of s.life?.issues??[]){
    const p=c.players.find(x=>x.id===i.player);
    if(i.club===c.id&&p)add(p.name+' quer conversar sobre a proposta recusada','Conversar','inicio','bastidores');
  }
  for(const p of c.players)if(p.minutesDeal?.club===c.id&&!p.minutesDeal.outcome)
    add(p.name+' · '+p.minutesDeal.earned+'/'+p.minutesDeal.target+' min · '+p.minutesDeal.remaining+' jogos restantes','Acompanhar','inicio','bastidores');
  for(const m of s.playerMessages){
    if(!m.resolved)add(m.playerName+' aguarda sua resposta','Conversar','social','mensagens');
    if(f&&(!m.fixtureId||m.fixtureId===f.id)&&(m.chosenPromise==='play_next'||m.chosenPromise==='rest_next')){
      const status=promiseStatus(c,f,m.playerId,m.chosenPromise==='play_next');
      add(m.playerName+' · '+(m.chosenPromise==='play_next'?'titularidade':'descanso')+' · '+status,'Prancheta','taticas','campinho');
    }
  }
  if(f){
    const rivalId=f.homeClubId===c.id?f.awayClubId:f.homeClubId;
    const previous=s.matchDiary?.find(p=>p.clubId===c.id&&p.opponentId===rivalId);
    if(previous)add('Último confronto · '+previous.club+' '+previous.score+' '+previous.opponent+' · '+previous.formation,'Ver diário','inicio','diario');
    const atRisk=c.players.filter(p=>p.injuryRisk==='Elevado'&&c.tactic.slots.some(slot=>slot.playerId===p.id));
    if(atRisk.length)add('Risco elevado hoje · '+atRisk.map(p=>p.name).join(', '),'Ver condição','plantel','medico');
    const returnee=c.players.find(p=>p.medical&&!p.injuryDays&&p.medical.plan!=='liberado');
    if(returnee)add(returnee.name+' em transição · ritmo '+Math.round(returnee.matchSharpness??83)+'%','Reavaliar','plantel','medico');
  }
  if(c.sectorHistory?.[0]?.mosaicIncomplete)add('O setor popular ficou com '+c.sectorHistory[0].popularOccupancyPct+'% de ocupação no último jogo em casa.','Rever preços','clube','bilheteria');
  if(c.sectorHistory?.length&&c.sectorHistory.length>=3&&c.sectorHistory.slice(0,3).every(h=>h.sectors.some(r=>r.sector==='Geral'&&r.soldOut)))
    add('Geral lotada em três jogos seguidos.','Avaliar ampliação','clube','estrutura');
  const suggestion=s.matchDiary?.[0]?.clubId===c.id?s.lastMatchReport?.suggestedMarketRole:undefined;
  if(suggestion)add(suggestion.label+' · '+suggestion.reason,'Ver opções','clube','mercado');
  for(const sale of s.signedSales??[])if(sale.sellerId===c.id){
    const p=c.players.find(x=>x.id===sale.playerId);
    if(p)add('Preparar sucessão de '+p.name+' · saída em '+sale.date.split('-').reverse().join('/'),'Ver acordos','clube','mercado');
  }
  return list;
}
