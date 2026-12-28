import {sessionOpen} from './press/model';
import type {Fixture,GameSave,PlayerInboxMessage} from './types';
import {importantFixture} from './phase2Finance';

export type Letter={
  id:string; source:string; club:string; day:string; from:string; subject:string; body:string;
  category:'Vestiário'|'Diretoria'|'Imprensa'|'Mercado'|'Olheiros'|'Comissão'|'Departamento médico';
  read?:boolean; reply?:string; facts?:[string,string][];
};
export const promiseText:Record<NonNullable<PlayerInboxMessage['chosenPromise']>,string>={
  play_next:'Prometi a titularidade',rest_next:'Combinei o descanso',list_transfer:'Liberei para negociação',refused:'Recusei o pedido'
};
export const normalizeQuery=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const date=(iso:string)=>iso.slice(0,10).split('-').reverse().join('/');

// O motor pode descartar pedidos já resolvidos. O correio mantém uma cópia pequena,
// com o nome, a resposta e os números daquele dia, independente do elenco atual.
export function collectMail(s:GameSave,next:Fixture|null) {
  const c=s.clubs.find(x=>x.id===s.userClubId);
  if(!c)return;
  const messages=new Map((s.mailbox??[]).map(m=>[m.id,m]));
  const fresh:Letter[]=[];
  function deliver(m:Omit<Letter,'id'|'club'|'day'> & {day?:string;club?:string}){
    const id=m.category+'/'+m.source;
    const old=messages.get(id);
    if(old){
      if(m.category==='Imprensa'&&(old.reply!==m.reply||old.body!==m.body))messages.set(id,{...old,from:m.from,body:m.body,reply:m.reply});
      else if(m.reply && old.reply!==m.reply)messages.set(id,{...old,reply:m.reply});
      return;
    }
    const letter={...m,id,day:m.day??s.currentDateIso,club:m.club??s.userClubId};
    messages.set(id,letter);
    fresh.push(letter);
  }
  if(s.seasonObjective?.negotiated){
    deliver({category:'Diretoria',source:'metas/'+s.seasonYear+'/'+c.id,from:c.presidentName,
      subject:'Metas do '+c.shortName+' para '+s.seasonYear,body:'Registramos o acordo da reunião. A diretoria vai acompanhar a campanha e o trabalho com o elenco ao longo da temporada.',
      facts:[['Objetivo',s.seasonObjective.label],['Orçamento acordado','R$ '+s.seasonObjective.agreedBudgetMillions.toLocaleString('pt-BR')+' mi'],['Base',s.seasonObjective.youthFocusPromised?'Prioridade acordada':'Sem compromisso'] ]});
  }
  for(const m of s.playerMessages){
    const p=c.players.find(p=>p.id===m.playerId);
    const answer=m.chosenPromise?promiseText[m.chosenPromise]:messages.get('Vestiário/'+m.id)?.reply?.split(' · ')[0];
    const result=m.outcome?{expired:'Pedido encerrado',kept:'Promessa cumprida',broken:'Promessa descumprida'}[m.outcome]:undefined;
    deliver({category:'Vestiário',source:m.id,from:m.playerName,day:m.dateIso,
      subject:m.kind==='play_time'?'Quero começar jogando':m.kind==='rest_or_leave'?'Preciso de descanso':'Retorno do atleta',
      body:m.text,reply:[answer===result?undefined:answer,result].filter(Boolean).join(' · ')||undefined,
      facts:p?[['Posição',p.macroPosition],['Geral',String(p.overall)],['Fôlego',Math.round(p.stamina)+'%'],['Intimidade',(p.intimacy??70)+'%']]:undefined});
  }
  if(next&&importantFixture(s,next)){
    const rival=s.clubs.find(x=>x.id===(next.homeClubId===c.id?next.awayClubId:next.homeClubId));
    deliver({category:'Diretoria',source:s.seasonYear+'/'+c.id+'/'+next.id,from:c.presidentName,
      subject:'Jogo importante'+(rival?' contra '+rival.name:''),body:'A torcida espera uma grande atuação. Você pode oferecer um bônus ao elenco, pago apenas em caso de vitória ou classificação.',
      facts:[['Partida',date(next.dateIso)],['Rodada',String(next.round)]]});
  }
  for(const m of s.pressConferences){
    deliver({category:'Imprensa',source:m.id,day:m.session?.day,from:m.journalistName,subject:m.contextLabel||'Coletiva de imprensa',
      body:m.session&&!m.session.start?'Convite · '+m.contextLabel:m.question,reply:m.session?.turns.map(t=>t.line).join(' · ')||m.quote||m.summary||(m.expired?'Coletiva encerrada':undefined),
      facts:[['Veículo',m.outletName??s.socialAccounts?.find(a=>a.id===m.portalAccountId)?.name??'Imprensa'],['Rodada',String(m.round)]]});
  }
  for(const b of s.incomingBids??[]){
    const player=c.players.find(p=>p.id===b.playerId);
    deliver({category:'Mercado',source:b.id,from:b.buyerName??s.clubs.find(x=>x.id===b.buyerId)?.name??'Diretoria de futebol',
      day:b.created,subject:'Proposta por '+(player?.name??'atleta do clube'),body:b.reason,
      facts:[['Oferta','R$ '+b.value.toLocaleString('pt-BR')+' mi'],['Prazo',date(b.expires)]]});
  }
  for(const r of s.scoutAssignments??[]){
    if(!r.ready)continue;
    const team=s.clubs.find(x=>x.id===r.clubId),player=team?.players.find(p=>p.id===r.playerId);
    deliver({category:'Olheiros',source:[r.start,r.playerId,r.kind].join('/'),from:'Equipe de observação',
      day:r.due,subject:'Relatório de '+(player?.name??'observação'),body:'Concluímos a análise '+(r.kind==='full'?'completa':'simples')+' do jogador. O parecer está disponível no mercado.',
      facts:[['Equipe',team?.name??'Sem clube'],['Nível',String(r.level)]]});
  }
  for(const p of c.players)if(p.medical&&p.injuryDays>0){
    deliver({category:'Departamento médico',source:p.medical.started+'/'+p.id,day:p.medical.started,
      from:'Equipe médica',subject:'Boletim de '+p.name,body:p.injuryName??'Atleta em recuperação',
      facts:[['Previsão de retorno',date(p.medical.expected)],['Posição',p.macroPosition]]});
  }
  for(const page of s.matchDiary??[]){
    deliver({category:'Comissão',source:page.id,day:page.date,club:page.clubId,from:'Auxiliar técnico',
      subject:page.club+' '+page.score+' '+page.opponent,body:[page.competition,...page.notes,...page.scorers,...page.promises].join('\n'),
      facts:[['Formação',page.formation],['Mando',page.home?'Em casa':'Fora'],['Público',page.crowd?.toLocaleString('pt-BR')??'—']]});
  }
  const previous=(s.mailbox??[]).map(m=>messages.get(m.id)!);
  if(fresh.length)s.mailbox=[...fresh,...previous].sort((a,b)=>b.day.localeCompare(a.day));
  else s.mailbox=previous;
}

export function mailPending(s:GameSave,m:Letter){
  if(m.club!==s.userClubId)return false;
  if(m.category==='Vestiário')return s.playerMessages.some(p=>p.id===m.source&&!p.resolved);
  if(m.category==='Imprensa')return s.pressConferences.some(p=>p.id===m.source&&sessionOpen(s,p));
  if(m.category==='Mercado')return !!s.incomingBids?.some(b=>b.id===m.source);
  return false;
}
