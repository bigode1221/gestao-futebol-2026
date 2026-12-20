import {bookTalk,captain} from '../engine/tradition';
import {useState} from 'react';
import {Handshake,Users,Newspaper,Trophy,Flag,History,Play,Check} from 'lucide-react';
import type {Club,GameSave,Player} from '../engine/types';
import {agreeMinutes,assembly,canRecall,circles,clearIssue,mediate,partnerLoan,recall,supporters,temperament} from '../engine/clubLife';
import {calendarDays} from '../engine/clubWeek';
import {canPromiseSale,windowOpen} from '../engine/transferMarket';
import {resolveContinentalClub} from '../engine/continentalEngine';
import {formatBrDate} from '../engine/seasonEngine';
import {CareerScenes} from './CareerScenes';
import {catalogue} from '../engine/moments';
import {ROLES} from '../engine/roles';
import {PlayerAvatar} from './PlayerAvatar';
import './LifeView.css';

type Props={save:GameSave;update:(s:GameSave)=>void;openPaper?:boolean};
const sections=['Jornal','Elenco','Torcida','Parcerias','Duelos','Temporadas'];
const icons=[Newspaper,Users,Flag,Handshake,History,Trophy];
const descriptions=['Ingressos acessíveis e setor popular cheio','Atletas da base em campo','Vitória no próximo jogo em casa'];
const br=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:2});
const key=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const member=(c:Club,id:string)=>c.players.find(p=>p.id===id);
const current=(s:GameSave)=>s.clubs.find(c=>c.id===s.userClubId)!;

export default function LifeView({save:s,update,openPaper}:Props){
  const c=current(s),w=s.life;
  const [page,tab]=useState(openPaper?0:1);
  const [query,search]=useState(''),[filter,select]=useState('Tudo');
  const [notice,tell]=useState(''),[selected,pick]=useState('');
  const talk=w?.talk?.club===c.id?w.talk:undefined;
  const [host,choose]=useState(c.delegation?.partner??'');
  const [send,direction]=useState(true);
  const [deal,review]=useState('');
  const [target,setTarget]=useState(180);
  const [floor,minPrice]=useState('');
  const [play,watch]=useState<{album:number;index:number;sound?:boolean}>();
  const album=play&&w?.albums[play.album],film=album&&play&&album.clips[play.index];
  const team=album&&resolveContinentalClub(s,album.club);
  const act=(fn:(s:GameSave,c:Club)=>void,msg='Alteração salva.')=>{
    const n=structuredClone(s);fn(n,current(n));update(n);tell(msg);
  };
  const clauses=c.players.filter(p=>p.minutesDeal?.club===c.id&&!p.minutesDeal.outcome);
  const alerts=w?.issues.filter(q=>q.club===c.id&&member(c,q.player))??[];
  const p=member(c,selected)??member(c,alerts[0]?.player??'')??clauses[0]??c.players[0];
  const rule=p.marketRule?.club===c.id?p.marketRule:undefined;
  const promise=p.minutesDeal?.club===c.id?p.minutesDeal:undefined;
  const bonds=(w?.bonds[c.id]??[]).filter(b=>member(c,b.a)&&member(c,b.b));
  const partner=s.clubs.find(x=>x!==c&&x.id===host);
  const active=partner&&c.delegation?.partner===partner.id;
  const source=send?c:partner,dest=send?partner:c;
  const loanList=(source?.players??[]).filter(p=>p.age<=23&&!p.loan&&!(p.marketRule?.club===source?.id&&p.marketRule?.locked)&&s.life?.race?.player!==p.id&&!source!.tactic.slots.some(t=>t.playerId===p.id)&&
    canPromiseSale(s,source!,p)&&!s.incomingBids?.some(b=>b.playerId===p.id)&&!(p.minutesDeal?.club===source!.id&&!p.minutesDeal.outcome));
  const paper=(w?.paper??[]).filter(x=>(filter==='Tudo'||x.beat===filter)&&key(x.title+' '+x.body).includes(key(query)));
  const header=paper[0];
  const lists=(w?.duels??[]).slice().sort((a,b)=>b.heat-a.heat);
  const pickPlayer=(id:string)=>{pick(id);tell('');minPrice('');};
  return <section className="life" aria-label="Bastidores">
    <nav>{sections.map((name,i)=>{const Icon=icons[i];return <button key={name} aria-pressed={page===i} onClick={()=>{tab(i);tell('')}}><Icon size={14}/>{name}</button>})}</nav>
    <div key={page} className="life-scroll">
      {notice&&<button role="status" className="life-notice" onClick={()=>tell('')}><Check size={14}/>{notice} ×</button>}
      {page===0&&<>
        <div className="paper-title"><div><small>EDIÇÃO DE {formatBrDate(s.currentDateIso)}</small><h2>Jornal da Bola</h2></div>
          <input aria-label="Pesquisar no jornal" placeholder="Clube ou assunto" value={query} onChange={e=>search(e.target.value)}/></div>
        <div className="life-row">{['Tudo','Liga','Mercado','Internacional','Arquibancada','Coletiva','Memória'].map(t=><button key={t} aria-pressed={t===filter} onClick={()=>select(t)}>{t}</button>)}</div>
        {header?<article className="life-lead"><small>{header.beat} · {formatBrDate(header.day)}</small><h2>{header.title}</h2><p>{header.body}</p></article>:
          <article className="life-lead"><h2>{query||filter!=='Tudo'?'Nenhuma matéria encontrada':c.name+' abre a temporada'}</h2><p>{query||filter!=='Tudo'?'Busque outro nome ou escolha outra editoria.':s.managerName+' comanda '+c.players.length+' jogadores. O jornal acompanha transferências, resultados e entrevistas.'}</p></article>}
        <div className="life-grid">{paper.slice(1).map(x=><article key={x.id}><small>{x.beat} · {formatBrDate(x.day)}</small><h3>{x.title}</h3><p>{x.body}</p></article>)}</div>
        <details><summary>Planejamento dos rivais</summary>{s.clubs.filter(x=>x!==c).map(x=><p key={x.id}><b>{x.shortName}</b> · {x.manager.name} · {x.tactic.formation} · {x.tactic.mentality.replaceAll('_',' ')} · {w?.plans[x.id]?.message??'Em avaliação'}</p>)}</details>
      </>}
      {page===1&&<>
        <div className="life-row"><label>Atleta <select value={p.id} onChange={e=>pickPlayer(e.target.value)}>{c.players.map(q=><option key={q.id} value={q.id}>{q.name} · {q.macroPosition}</option>)}</select></label>
        {[...new Set([...alerts.map(x=>x.player),...clauses.map(x=>x.id)])].map(id=><button onClick={()=>pickPlayer(id)} key={id}>{member(c,id)?.name} ›</button>)}</div>
        <div className="life-grid"><article>
          <div className="life-row"><PlayerAvatar player={p} jerseyColor={c.primaryColor} size={48}/><div><small>{p.personality} · {ROLES[p.naturalRole]?.name}</small><h3>{p.name}</h3></div></div>
          <p>{temperament(p)}</p><b>Moral {p.morale} · Relação {p.intimacy} · {p.stats.minutes??0} min</b>
          {alerts.filter(x=>x.player===p.id).map(x=><p key={x.id} className="life-amber">“{x.label}” · −{x.cost} de moral até {formatBrDate(x.due)} <button onClick={()=>act(n=>clearIssue(n,x.id),'O técnico explicou a recusa. O jogador recuperou a moral.')}>Explicar a recusa</button></p>)}
          <hr/><small>Política de venda</small>
          <p>{rule?.locked?'Inegociável':rule?.floor?'Piso de R$ '+br(rule.floor)+' mi':'Aberto a propostas'}</p>
          {s.signedSales?.some(q=>q.playerId===p.id)||p.loan?<p>Já há um acordo em vigor.</p>:<>
            <div className="life-row"><input type="number" aria-label="Preço mínimo em milhões" min="0" step=".1" placeholder="R$ mi" value={floor} onChange={e=>minPrice(e.target.value)}/>
            <button disabled={s.incomingBids?.some(b=>b.playerId===p.id)||!floor||Number(floor)<0||!Number.isFinite(Number(floor))} onClick={()=>act((_,t)=>{member(t,p.id)!.marketRule={club:t.id,floor:Number(floor)}})}>Definir piso</button>
            <button disabled={s.incomingBids?.some(b=>b.playerId===p.id)} onClick={()=>act((_,t)=>{member(t,p.id)!.marketRule={club:c.id,locked:!rule?.locked,floor:rule?.floor}})}>{rule?.locked?'Ouvir propostas':'Tornar inegociável'}</button></div>
            <p>O piso vale para novas propostas. Use 0 para retirar.</p></>}
        </article><article><small>Compromisso de minutos</small><h3>{promise?promise.earned+' de '+promise.target+' min':'Um plano para cinco jogos'}</h3>
          {promise&&<><progress max={promise.target} value={promise.earned}/><p>{promise.outcome?'Promessa '+promise.outcome:promise.remaining+' jogos elegíveis restantes'}</p></>}
          <p>Lesão e suspensão pausam a cobrança. Após dois jogos, dá para negociar mais dois uma única vez. Cumprir melhora a confiança no técnico. Quebrar afeta a relação e a moral.</p>
          {(!promise||promise.outcome)&&!p.loan&&!s.signedSales?.some(a=>a.playerId===p.id)?<div className="life-row"><select aria-label="Minutos prometidos" value={target} onChange={e=>setTarget(Number(e.target.value))}>{[90,180,270,360,450].map(t=><option key={t} value={t}>{t} minutos</option>)}</select>
          <button className="yes" onClick={()=>act((n,t)=>agreeMinutes(n,t,member(t,p.id)!,target),'O jogador aceitou o plano de minutos.')}>Assumir compromisso</button></div>:
          promise&&!promise.outcome&&!promise.extended&&promise.remaining<=3&&<button onClick={()=>act((n,t)=>agreeMinutes(n,t,member(t,p.id)!,promise.target),'Prazo renegociado.')}>Renegociar · +2 jogos</button>}
          <hr/><small>Histórico do atleta</small>{p.careerHistory?.slice(-4).reverse().map((y,i)=><p key={i}>{y.year} · {y.clubName} · {y.managerName} · {y.jogos} jogos {y.shirtNumber?'· camisa '+y.shirtNumber:''}{!!y.partners?.length&&<span className="block text-emerald-200">Parceiros · {y.partners.join(', ')}</span>}</p>)}
          {!p.careerHistory?.length&&<p>Primeira temporada registrada.</p>}
        </article></div>
        <article><small>Dentro do vestiário</small><h3>Grupos e disputas</h3>
        {talk&&<p className="life-amber">{talk.result??talk.leader+' vai cobrar o combinado no próximo jogo com os dois disponíveis. '+(talk.plan==='shared'?'Ambos precisam jogar.':'Apenas um começa como titular.')}</p>}
        {circles(c,bonds).map(group=><p key={group[0].id}>Grupo · {group.map(x=>x.name).join(', ')}</p>)}
        {!bonds.length&&<p>Mentorias e assistências aproximam os atletas. Perder a vaga pode gerar tensão.</p>}
        {bonds.map(x=><div className="life-row" key={x.a+x.b}><b>{member(c,x.a)?.name} e {member(c,x.b)?.name}</b><span className={x.value<0?'life-amber':''}>{x.value>=3?'Amigos':x.value<=-3?'Conflito':x.value<0?'Tensão':x.value?'Afinidade':'Trégua'} · {x.why}</span>
        {x.value<0&&c.delegation?.lastTalk!==s.currentDateIso&&(!talk||talk.result)&&captain(c,x.a,x.b)&&<div><p>{captain(c,x.a,x.b)?.name} oferece ajuda. Se cumprir, cada um ganha 2 de moral. Se quebrar, perde 2.</p>
          <button onClick={()=>act((n,t)=>bookTalk(n,t,x.a,x.b,'shared'),'Conversa em grupo marcada.')}>Juntos · dar minutos aos dois</button>{' '}
          <button onClick={()=>act((n,t)=>bookTalk(n,t,x.a,x.b,'private'),'A liderança vai falar com cada um.')}>Em particular · um titular</button></div>}
        {x.value<0&&(!talk||talk.result)&&<button disabled={c.delegation?.lastTalk===s.currentDateIso} onClick={()=>act((n,t)=>mediate(n,t,x.a,x.b),'Conversa concluída. Uma mediação por dia.')}>Mediar conflito</button>}</div>)}</article>
      </>}
      {page===2&&<>
        <article className="life-lead"><small>{c.stadium} · Confiança {s.fanConfidence}%</small><h2>A voz da arquibancada</h2><p>Receba um grupo a cada 28 dias. A próxima partida em casa aumenta o peso da reivindicação escolhida.</p></article>
        <div className="life-grid">{supporters.map((name,i)=>{
          const value=w?.stands[c.id]?.[i]??50,days=c.delegation?.lastAssembly?28-calendarDays(c.delegation.lastAssembly,s.currentDateIso):0;
          return <article key={name}><small>Apoio · {value}%</small><h3>{name}</h3><progress value={value} max={100}/><p>{descriptions[i]}</p>
          <button disabled={days>0} onClick={()=>act((n,t)=>assembly(n,t,i as 0|1|2),'Reunião realizada. O jornal registrou o pedido.')}>{c.delegation?.support===['popular','academy','results'][i]?'Pedido em aberto':days>0?'Disponível em '+days+' dias':'Receber representantes'}</button></article>})}</div>
        {w?.paper.filter(x=>x.beat==='Arquibancada'&&x.club===c.id).map(x=><article key={x.id}><small>{formatBrDate(x.day)}</small><h3>{x.title}</h3><p>{x.body}</p></article>)}
      </>}
      {page===3&&<>
        <article><small>Intercâmbio de jovens · {windowOpen(s)?'janela aberta':'janela fechada'}</small><h3>Dividir o salário, abrir espaço</h3>
        <p>Um reserva de até 23 anos por sentido, com salário dividido pela metade. A parceria não cancela empréstimos anteriores.</p>
        <div className="life-row"><select aria-label="Clube parceiro" value={host} onChange={e=>{choose(e.target.value);review('');tell('')}}><option value="">Escolha um clube</option>{s.clubs.filter(t=>t.id!==c.id).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
        {partner&&<button disabled={active} onClick={()=>act((_,t)=>{(t.delegation??={}).partner=partner.id},'Parceria ativa.')}>{active?'Parceiro atual':'Firmar parceria'}</button>}</div>
        {active&&<div className="life-row"><button aria-pressed={send} onClick={()=>{direction(true);review('')}}>Emprestar</button><button aria-pressed={!send} onClick={()=>{direction(false);review('')}}>Receber</button></div>}</article>
        {active&&dest&&source&&<article><small>Destino · {dest.shortName} · {dest.manager.name} · {dest.tactic.formation}</small>
        {!loanList.length&&<p>Nenhum reserva elegível no momento.</p>}
        {loanList.map(x=>{
          const peers=dest.players.filter(q=>q.macroPosition===x.macroPosition&&q.overall>=x.overall).length;
          return <div key={x.id} className="life-row"><b>{x.name} · {x.age} anos</b><span>{x.macroPosition} · {peers} concorrentes de nível igual ou superior · {br(x.wageWeekly*.5)} mil/semana</span>
          <button disabled={!windowOpen(s)} onClick={()=>{if(deal!==x.id){review(x.id);return}
            const n=structuredClone(s),me=current(n),other=n.clubs.find(v=>v.id===host)!;
            if(partnerLoan(n,me,other,member(send?me:other,x.id)!,send)){update(n);tell('Empréstimo registrado.');review('')}
            else tell('Confira a janela, limite de empréstimos, vagas e saldo do destino.');
          }}>{deal===x.id?'Confirmar até dezembro':'Analisar'}</button></div>})}</article>}
        <article><h3>Empréstimos em andamento</h3><p>Nos acordos de parceria, após 28 dias é possível chamar de volta na janela se o técnico mudar ou o atleta somar menos de 180 minutos. Os dois elencos precisam comportar o retorno.</p>
        {s.clubs.flatMap(t=>t.players.filter(q=>q.loan&&(t===c||q.loan.ownerId===c.id)).map(q=><div className="life-row" key={q.id}><b>{q.name} · {t.shortName}</b>
          <span>{(q.stats.minutes??0)-(q.loan?.startMinutes??0)} min · {t.tactic.formation} · {t.manager.name}{q.loan?.coach&&q.loan.coach!==t.manager.name?' (novo técnico)':''}</span>
          {q.loan?.ownerId===c.id&&q.loan.partner&&<button disabled={!canRecall(s,c,t,q)} onClick={()=>act((n,me)=>{const d=n.clubs.find(v=>v.id===t.id)!;recall(n,me,d,member(d,q.id)!)},'Atleta reintegrado.')}>Chamar de volta</button>}</div>))}</article>
      </>}
      {page===4&&<>
        <article className="life-lead"><small>Encontros que marcam a carreira</small><h2>Rivais de longa data</h2><p>Clássicos e finais pesam mais. O histórico registra os resultados das equipes nos jogos em que os dois se encontraram.</p></article>
        {['Técnicos','Atletas'].map(type=><article key={type}><h3>{type}</h3>
        {!lists.some(d=>d.type===type)&&<p>Os próximos encontros vão aparecer aqui.</p>}
        {lists.filter(d=>d.type===type).map(d=><div className="life-row" key={d.id}><b>{d.name} × {d.name2}</b><span>{d.games} jogos · {d.wins}V {d.games-d.wins-d.losses}E {d.losses}D</span><small>Intensidade {d.heat}% · {formatBrDate(d.last)}</small></div>)}</article>)}
      </>}
      {page===5&&<>
        <article className="life-lead"><small>Arquivo da carreira</small><h2>Seu ano em cenas</h2>
          <p>Até seis cenas por temporada, com prioridade para favoritas e momentos marcantes. O filme não altera suas escolhas.</p>
          {!w?.albums.length&&<p>A primeira edição ficará disponível ao virar a temporada.</p>}
          {w?.albums.map((a,i)=><div key={a.title} className="life-row"><button disabled={!a.clips.length} onClick={()=>watch({album:i,index:0})}><Play size={13}/>{a.title}</button><span>{a.clips.length} {a.clips.length===1?'cena':'cenas'}</span></div>)}
        </article>
        <div className="life-grid"><article><h3>Premiações e despedidas</h3>{w?.honors.map((x,i)=><p key={i}>{x.year} · {x.award} · <b>{x.person}</b> · {x.club}</p>)}{!w?.honors.length&&<p>Os prêmios são apurados no encerramento do ano.</p>}</article>
        <article><h3>Gerações do clube</h3>{w?.cohorts.filter(x=>x.club===c.id).map(x=><p key={x.year}><b>Turma de {x.year}</b> · {x.names.join(', ')}<br/>{x.minutes} min · {x.shared??0} min juntos (2 ou mais em campo) · {x.goals} gols · {x.titles} títulos · R$ {br(x.sales)} mi em vendas</p>)}
        {!w?.cohorts.some(x=>x.club===c.id)&&<p>Acompanhe a produção da base quando os jovens jogarem pelo profissional.</p>}</article></div>
      </>}
    </div>
    {film&&team&&album&&play&&<>
      <CareerScenes key={film.id} preview club={team} save={{...s,stories:[film],trip:undefined,soundEnabled:play.sound??s.soundEnabled,cutsceneMode:'completas'}} commit={v=>watch(play.index+1<album.clips.length?{...play,index:play.index+1,sound:v.soundEnabled}:undefined)}/>
      <button className="life-stop" onClick={()=>watch(undefined)}>{play.index+1}/{album.clips.length} · {catalogue[film.kind]} · Encerrar</button>
    </>}
  </section>
}
