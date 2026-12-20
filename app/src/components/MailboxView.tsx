import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowRight,CheckCheck,ChevronDown,Inbox,Mail,MailOpen,Search,Star} from 'lucide-react';
import type {Club,GameSave,PlayerInboxMessage} from '../engine/types';
import {formatBrDate,getNextUserFixture} from '../engine/seasonEngine';
import {bonusOptions} from '../engine/phase2Finance';
import {mailPending,normalizeQuery,type Letter} from '../engine/mail';
import {ClubBadge} from './ClubBadge';
import './MailboxView.css';

type Props={
  save:GameSave;club:Club;update:(s:GameSave)=>void;
  respond:(id:string,choice:NonNullable<PlayerInboxMessage['chosenPromise']>)=>void;
  navigate:(section:string,tab:string)=>void;
};
const categories=['Todas','Não lidas','Pendentes','Vestiário','Diretoria','Imprensa','Mercado','Olheiros','Comissão','Departamento médico'];
const dateFmt=new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'long',year:'numeric',timeZone:'UTC'});

export function MailboxView({save,club,update,respond,navigate}:Props){
  const all=save.mailbox??[];
  const pending=useMemo(()=>new Set(all.filter(m=>mailPending(save,m)).map(m=>m.id)),[save,all]);
  const [id,select]=useState(()=>all.find(m=>pending.has(m.id))?.id??all[0]?.id);
  const [category,filter]=useState('Todas'),[term,search]=useState('');
  const [collapsed,fold]=useState<string[]>([]);
  const detail=useRef<HTMLDivElement>(null);
  const groups=useMemo(()=>{
    const q=normalizeQuery(term);
    const days=new Map<string,Letter[]>();
    for(const m of all){
      if(category==='Não lidas'?m.read && m.id!==id:category==='Pendentes'?!pending.has(m.id):category!=='Todas'&&category!==m.category)continue;
      if(q&&!normalizeQuery([m.from,m.subject,m.body,m.reply,m.category,m.facts?.flat().join(' ')].join(' ')).includes(q))continue;
      if(!days.has(m.day))days.set(m.day,[]);
      days.get(m.day)!.push(m);
    }
    return [...days];
  },[term,category,pending,all,id]);
  const letters=groups.flatMap(([,items])=>items);
  const current=letters.find(m=>m.id===id)??letters[0];
  const unread=all.filter(m=>!m.read).length;
  const mark=(target?:string)=>update({...save,mailbox:all.map(m=>m.read||target&&target!==m.id?m:{...m,read:true})});
  // Só abrir a mensagem marca leitura. A busca não responde nem consome pedidos.
  useEffect(()=>{
    if(detail.current)detail.current.scrollTop=0;
    if(current&&current.id===id&&!current.read)mark(id);
  },[id,current?.id]);
  const next=getNextUserFixture(save);
  const bonus=next&&current?.category==='Diretoria'&&current.source===save.seasonYear+'/'+club.id+'/'+next.id?next:null;
  const request=current?.category==='Vestiário'&&pending.has(current.id)?save.playerMessages.find(p=>p.id===current.source):undefined;
  const active=current&&pending.has(current.id);
  const badge=save.clubs.find(c=>c.id===current?.club);
  const rest=request?.kind==='rest_or_leave';
  return <section className="mail-room" aria-label="Caixa de entrada">
    <aside className="mail-index">
      <header><Inbox size={17}/><b>Recebidas</b><span>{unread} novas</span>
        <button disabled={!unread} onClick={()=>mark()} title="Marcar todas como lidas" aria-label="Marcar todas como lidas"><CheckCheck size={16}/></button>
      </header>
      <div className="mail-tools">
        <label><Search size={14}/><input type="search" value={term} placeholder="Buscar no correio" aria-label="Buscar no correio" onChange={e=>{search(e.target.value);select('');fold([]);}}/></label>
        <select aria-label="Filtrar mensagens" value={category} onChange={e=>{filter(e.target.value);select('');fold([]);}}>
          {categories.map(c=><option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="mail-scroll">
        {groups.map(([day,items])=><section key={day}>
          <button className="mail-date" aria-expanded={!collapsed.includes(day)} onClick={()=>fold(prev=>prev.includes(day)?prev.filter(x=>x!==day):[...prev,day])}>
            <ChevronDown size={13}/>{dateFmt.format(new Date(day))} <span>{items.length}</span>
          </button>
          {!collapsed.includes(day)&&items.map(m=><button key={m.id} className="mail-row" aria-current={current?.id===m.id} data-unread={!m.read}
            onClick={()=>select(m.id)}>
            {m.read?<MailOpen size={14}/>:<Mail size={14}/>}
            <span><small>{m.from}</small><b>{m.subject}</b></span>
            {pending.has(m.id)&&<Star aria-label="Pendente" size={12} fill="currentColor"/>}
          </button>)}
        </section>)}
        {!groups.length&&<p>Nenhuma mensagem neste filtro.</p>}
      </div>
    </aside>
    <div className="mail-reader" ref={detail}>
      {current?<div key={current.id}>
        <header>
          {badge&&<ClubBadge club={badge} size={40}/>}
          <div><small>{current.from} · {current.category}</small><h2>{current.subject}</h2></div>
          <time>{formatBrDate(current.day)}</time>
        </header>
        <div className="mail-body">
          <p>{current.body}</p>
          {current.facts?.length?<dl>{current.facts.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>:null}
          {current.reply&&<blockquote><small>Registro da conversa</small>{current.reply}</blockquote>}
          {request&&<div className="mail-actions"><small>Responder a {request.playerName}</small>
            <button onClick={()=>respond(request.id,rest?'rest_next':'play_next')}>{rest?'Começar no banco':'Prometer titularidade'}</button>
            <button onClick={()=>respond(request.id,'refused')}>{rest?'Preciso de você em campo':'Explicar decisão tática'}</button>
            <button onClick={()=>respond(request.id,'list_transfer')}>Liberar para negociação</button>
            <p>{rest?'Poupar rende 10 pontos de intimidade. Escalar custa 20.':'Cumprir a promessa rende 14 pontos de intimidade. Quebrá-la custa 22.'}</p>
          </div>}
          {bonus&&<div className="mail-actions"><small>Bônus por vitória ou classificação</small>
            {bonusOptions(save).map((v,i)=><button key={i} aria-pressed={(save.bonuses?.[bonus.id]??0)===v} disabled={i>0&&!v}
              onClick={()=>update({...save,bonuses:{...save.bonuses,[bonus.id]:v}})}>{i?'R$ '+v.toLocaleString('pt-BR')+' mi':'Sem bônus'}</button>)}
          </div>}
          <div className="mail-actions">
            {current.id!==id&&!current.read&&<button onClick={()=>select(current.id)}>Marcar como lida</button>}
            {active&&current.category==='Imprensa'&&<button onClick={()=>navigate('social','coletivas')}>Responder na coletiva <ArrowRight size={13}/></button>}
            {((active&&current.category==='Mercado')||current.category==='Olheiros'&&current.club===club.id)&&<button onClick={()=>navigate('clube','mercado')}>Mercado e olheiros <ArrowRight size={13}/></button>}
            {current.category==='Comissão'&&<button onClick={()=>navigate('inicio','diario')}>Abrir diário <ArrowRight size={13}/></button>}
          </div>
        </div>
      </div>:<div className="mail-empty"><Inbox size={30}/><b>{all.length?'Nenhum resultado':'Caixa de entrada vazia'}</b>
        <span>{all.length?'Escolha outro filtro ou mude a busca.':'Seus pedidos e relatórios vão aparecer aqui.'}</span></div>}
    </div>
  </section>;
}
