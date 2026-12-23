import {useMemo,useState} from 'react';
import {ArrowLeft,ArrowUpRight,ArrowLeftRight,CalendarDays,ChartNoAxesColumn,ChevronDown,Newspaper as PaperIcon,Search,Trophy} from 'lucide-react';
import type {Club,Fixture,GameSave,StandingRow} from '../engine/types';
import type {DivisionId,WorldClub} from '../engine/worldDivisions';
import {calculateStandings,formatBrDate} from '../engine/seasonEngine';
import {fixtureKickoff} from '../engine/fixtureTime';
import {resolveContinentalClub} from '../engine/continentalEngine';
import {normalizeQuery} from '../engine/mail';
import {ClubBadge} from './ClubBadge';
import './Newspaper.css';

type Team=Club|WorldClub;
type Story={id:string;title:string;body:string;day:string;beat:string;club:string;fixture?:Fixture};
const sections=['Tudo','Liga','Mercado','Internacional','Arquibancada','Coletiva','Memória'];
const divisions:DivisionId[]=['A','B','C'];
const competition=(f:Fixture)=>f.cupStage?'Copa · '+f.cupStage:f.continentalStage?'Continental · '+f.continentalStage:f.round+'ª rodada';

function League({teams,table,me,title}:{teams:Team[];table:StandingRow[];me:string;title:string}){
  const clubs=new Map(teams.map(c=>[c.id,c]));
  const [full,setFull]=useState(false);
  return <details className="press-league" open>
    <summary>{title}<ChevronDown size={15}/></summary>
    <table><thead><tr><th>#</th><th>Clube</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th><th>Pts</th></tr></thead>
      <tbody>{table.map((r,i)=>{
        const c=clubs.get(r.clubId);
        if(!c||(!full&&i>=5&&c.id!==me))return null;
        return <tr key={r.clubId} data-user={c.id===me}>
          <td>{i+1}</td><td><span><ClubBadge club={c} size={17}/><b>{c.shortName}</b></span></td>
          <td>{r.played}</td><td>{r.won}</td><td>{r.drawn}</td><td>{r.lost}</td><td>{r.goalsFor-r.goalsAgainst}</td><td>{r.points}</td>
        </tr>;
      })}</tbody>
    </table>
    {table.length>5&&<button onClick={()=>setFull(!full)} aria-expanded={full}>{full?'Mostrar menos':'Tabela completa'}</button>}
  </details>;
}

export function Newspaper({save:s}:{save:GameSave}){
  const [term,search]=useState(''),[section,change]=useState('Tudo'),[article,read]=useState<Story>();
  const [limit,expand]=useState(6);
  const user=s.clubs.find(c=>c.id===s.userClubId)!;
  const tier=s.world?.userDivision??user.division??'A';
  const table=useMemo(()=>calculateStandings(s.clubs,s.fixtures),[s]);
  const lookup=useMemo(()=>{
    const teams=new Map<string,Team>();
    for(const div of Object.values(s.world?.divisions??{}))for(const c of div.clubs)teams.set(c.id,c);
    for(const c of s.clubs)teams.set(c.id,c);
    return (id:string)=>{
      if(!teams.has(id)){
        const team=resolveContinentalClub(s,id);
        if(team)teams.set(id,team);
      }
      return teams.get(id);
    };
  },[s]);
  const fixtures=[...s.fixtures,...s.cupFixtures,...s.continentalFixtures??[]];
  const upcoming=fixtures.filter(f=>!f.played&&(f.homeClubId===user.id||f.awayClubId===user.id))
    .sort((a,b)=>a.dateIso.localeCompare(b.dateIso)).slice(0,3);
  const scores=fixtures.filter(f=>f.played&&f.dateIso<=s.currentDateIso)
    .sort((a,b)=>b.dateIso.localeCompare(a.dateIso)||b.homeGoals+b.awayGoals-a.homeGoals-a.awayGoals);
  const matchStory=(f:Fixture):Story=>{
    const h=lookup(f.homeClubId),a=lookup(f.awayClubId);
    const title=(h?.name??'Mandante')+(f.played?' '+f.homeGoals+' × '+f.awayGoals+' ':' recebe ')+(a?.name??'Visitante');
    const goals=f.events.filter(e=>e.type==='goal'&&e.varOutcome!=='anulado').map(e=>e.minute+'′ '+e.text);
    const pens=f.penaltyHome!=null?'Pênaltis · '+f.penaltyHome+' × '+f.penaltyAway:'';
    return {id:'match'+f.id,title,body:[competition(f)+' · '+formatBrDate(f.dateIso)+' às '+fixtureKickoff(f),h?.stadium,pens,...goals].filter(Boolean).join('\n'),
      fixture:f,beat:f.competition==='continental'?'Internacional':'Liga',club:f.homeClubId,day:f.dateIso};
  };
  const stories:Story[]=(s.life?.paper??[]).map(x=>({...x,fixture:scores.find(f=>x.id==='me'+s.seasonYear+f.id||x.id==='placar'+s.seasonYear+f.id)}));
  const covered=new Set(stories.map(x=>x.fixture?.id));
  for(const f of scores.slice(0,8))if(!covered.has(f.id))stories.push(matchStory(f));
  if(!stories.length){
    const f=upcoming[0];
    stories.push({id:'opening',club:user.id,beat:'Liga',title:user.name+' abre a temporada com '+s.managerName,
      body:'O treinador inicia o trabalho com '+user.players.length+' atletas.'+(f?' A estreia será contra o '+(lookup(f.homeClubId===user.id?f.awayClubId:f.homeClubId)?.name??'adversário')+', em '+formatBrDate(f.dateIso)+'.':''),
      day:s.currentDateIso});
    for(const fixture of s.fixtures.filter(x=>!x.played&&x.round===s.currentRound).slice(0,5))stories.push(matchStory(fixture));
  }
  const filtered=stories.filter(x=>(section==='Tudo'||x.beat===section)&&normalizeQuery(
    [x.title,x.body,lookup(x.club)?.name,x.fixture&&lookup(x.fixture.awayClubId)?.name].join(' ')).includes(normalizeQuery(term)));
  const lead=article??filtered[0];
  function showStory(x:Story,node:HTMLElement){
    read(x);
    const section=node.closest('.press-desk');
    section?.scrollTo(0,0);
    section?.querySelector('.press-main')?.scrollTo(0,0);
  }
  const market=stories.filter(x=>x.beat==='Mercado').slice(0,4);
  const scorers=s.clubs.flatMap(c=>c.players.filter(p=>p.stats.gols>0).map(p=>({c,p}))).sort((a,b)=>b.p.stats.gols-a.p.stats.gols);
  const art=(story:Story,large=false)=>{
    const f=story.fixture,h=lookup(story.club),a=f&&lookup(f.awayClubId);
    return <div className="press-pitch" aria-hidden="true">
      <div className="press-stands"/><div className="press-lights"/>
      <div className="press-crests">
        {h?<ClubBadge club={h} size={large?72:36}/>:<Trophy size={38}/>}
        {f&&a&&<><strong>{f.played?f.homeGoals+' – '+f.awayGoals:'×'}</strong><ClubBadge club={a} size={large?72:36}/></>}
      </div>
      <span>{f?competition(f):s.leagueName}</span>
    </div>;
  };
  return <section className="press-desk" aria-label="Jornal da Bola">
    <div className="press-columns">
      <div className="press-main">
        <header className="press-brand">
          <b><PaperIcon size={23}/> Jornal <i>da Bola</i></b>
          <div>{formatBrDate(s.currentDateIso)}</div>
          <label><Search size={14}/><input type="search" aria-label="Pesquisar no jornal" placeholder="Clube ou assunto" value={term}
            onChange={e=>{search(e.target.value);expand(6);read(undefined)}}/></label>
        </header>
        <div className="press-sections">{sections.map(t=><button key={t} aria-pressed={section===t} onClick={()=>{change(t);expand(6);read(undefined)}}>{t}</button>)}</div>
        {article&&<button className="press-back" onClick={()=>read(undefined)}><ArrowLeft size={14}/> Voltar à capa</button>}
        {lead?<div className={'press-lead'+(article?' reading':'')}>
          {art(lead,true)}
          <div><small>{lead.beat} · {formatBrDate(lead.day)}</small><h2>{lead.title}</h2>
            <p>{lead.body}</p>
            {!article&&<button onClick={()=>read(lead)}>Ler matéria <ArrowUpRight size={14}/></button>}
          </div>
        </div>:<p className="press-none">Nenhuma matéria encontrada. Tente outra editoria ou busca.</p>}
        {!article&&<div className="press-grid">{filtered.slice(1,limit+1).map(x=><button key={x.id} onClick={e=>showStory(x,e.currentTarget)}>{art(x)}<span><small>{x.beat} · {formatBrDate(x.day)}</small><b>{x.title}</b></span></button>)}</div>}
        {!article&&filtered.length>limit+1&&<button className="press-back" onClick={()=>expand(limit+8)}>Mais notícias <ChevronDown size={14}/></button>}
        <details className="press-plans"><summary>Planejamento dos rivais <ChevronDown size={14}/></summary>
          {s.clubs.filter(x=>x.id!==user.id).map(x=><p key={x.id}><b>{x.shortName}</b> · {x.manager.name} · {x.tactic.formation} · {x.tactic.mentality.replaceAll('_',' ')} · {s.life?.plans[x.id]?.message??'Em avaliação'}</p>)}</details>
      </div>
      <aside className="press-rail">
        <h3><CalendarDays size={15}/>Próximos jogos</h3>
        {upcoming.map(f=>{
          const other=lookup(f.homeClubId===user.id?f.awayClubId:f.homeClubId);
          return <button key={f.id} onClick={e=>showStory(matchStory(f),e.currentTarget)}>
            {other&&<ClubBadge club={other} size={28}/>}<span><b>{other?.name??'Adversário'} ({f.homeClubId===user.id?'C':'F'})</b><small>{formatBrDate(f.dateIso)} · {fixtureKickoff(f)}</small></span>
          </button>;
        })}
        {!upcoming.length&&<p>Sem jogos agendados.</p>}
        <h3><ArrowLeftRight size={15}/>Mercado da bola</h3>
        {market.map(x=><button key={x.id} onClick={e=>showStory(x,e.currentTarget)}>{lookup(x.club)&&<ClubBadge club={lookup(x.club)!} size={25}/>}<span><b>{x.title}</b><small>{formatBrDate(x.day)}</small></span></button>)}
        {!market.length&&<p>Sem movimentações recentes.</p>}
        <div className="press-stat"><small><ChartNoAxesColumn size={14}/> Em números</small>
          {scorers[0]?<><strong>{scorers[0].p.stats.gols} gols</strong>{scorers[0].p.name}, do {scorers[0].c.name}, lidera a artilharia entre os atletas da divisão na temporada.</>:
          <><strong>{user.players.length} atletas</strong>no elenco do {user.name}. A equipe de {s.managerName} joga no {user.tactic.formation}.</>}
        </div>
      </aside>
      <aside className="press-tables">
        <h3><Trophy size={15}/>Ligas em foco</h3>
        <League teams={s.clubs} table={table} me={user.id} title={s.leagueName}/>
        {s.world?.pyramidEnabled&&divisions.filter(d=>d!==tier).map(d=>{
          const other=s.world!.divisions[d];
          return other&&<League key={d} teams={other.clubs} table={other.standings} me={user.id} title={'Série '+d}/>;
        })}
      </aside>
    </div>
  </section>;
}
