import {catalogue,groups,order as career} from '../engine/moments';
import {lifeFilm} from '../engine/cutscene/career/life';
import {useState,useRef,useEffect} from 'react';
import {createNewGameSave} from '../engine/seasonEngine';
import type {CareerScene} from '../engine/careerScenes';
import {CareerScenes} from './CareerScenes';
import {CutsceneStage} from './CutsceneStage';
import {buildCutsceneConfig,type CutsceneId} from '../engine/cutscene/scenes';

const covers=new URL('./gallery.webp',import.meta.url).href;
const coach:CutsceneId[]=['club_presentation','board_arrival','press_arrival','board_departure','supporters_meeting','season_celebration','season_crisis','coach_dismissal','ambient_vignette'];
const names=[...career.slice(0,31).map(k=>catalogue[k]),'Apresentação','Reunião com a diretoria','Coletiva de imprensa','Acordo com a diretoria','Conversa com a torcida','Festa do título','Crise no clube','Demissão','Bastidores',...career.slice(31).map(k=>catalogue[k])];
const kindIndex=(i:number)=>i<31?i:i>=40?i-9:-1;
function Still({event,club,rival}:{event:CareerScene;club:import('../engine/types').Club;rival:import('../engine/types').Club}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const c=ref.current?.getContext('2d');if(!c)return;
    c.save();c.scale(.3,.3);lifeFilm(c,event,club,rival,true)(event.kind==='boots'?2.5:5.5);c.restore();
  },[event,club,rival]);
  return <canvas aria-hidden className="absolute inset-0 w-full h-full" ref={ref} width={288} height={162}/>;
}

// Situações possíveis na carreira. O calendário e o elenco decidem quando acontecem.
const hints:Record<CareerScene['kind'],string>={
  gala:'A temporada termina com a entrega do prêmio de craque.',
  boots:'Um atleta do clube encerra a carreira.',
  circle:'Uma parceria, um conflito ou uma conversa no vestiário.',
  rematch:'Dois adversários voltam a se enfrentar em um jogo decisivo.',
  bus:'A caravana acompanha o time fora de casa.',
  airport:'O acesso é confirmado como visitante.',
  partner:'Você troca a diária por uma visita ao CT.',
  bag:'Um titular vetado precisa de substituto na viagem.',
  plaza:'As duas torcidas se encontram na final em campo neutro.',
  debut:'Um jovem da base estreia em casa.',
  freeKick:'Dois atletas treinam faltas em uma sessão extra.',
  lunch:'Um recém-promovido ganha um mentor.',
  clearance:'Um atleta volta de uma lesão longa.',
  key:'O goleiro veterano dá lugar ao seu aprendiz.',
  signed:'A venda foi fechada com saída futura.',
  photographer:'Um reforço chega ao clube.',
  farewell:'Última partida em casa antes da transferência.',
  successor:'Outro jogador assume a camisa 9.',
  oldShirt:'Um ex-jogador volta como adversário.',
  note:'Um reserva entra com uma instrução tática.',
  bottle:'O jogo vai para os pênaltis.',
  routine:'O gol sai de uma jogada de escanteio.',
  band:'A troca do capitão passa a faixa adiante.',
  radio:'Um gol em outro estádio muda sua posição na última rodada.',
  opening:'A ampliação recebe o primeiro público.',
  gates:'O clube organiza um treino aberto.',
  banner:'A torcida reencontra o time na Série A após o acesso.',
  rain:'A drenagem é posta à prova em casa.',
  mosaic:'A baixa ocupação deixa buracos no setor popular.',
  door:'Você visita o clube que o demitiu.',
  benches:'Um ex-auxiliar dirige o rival no clássico.',
  photo:'O elenco posa após perder uma final.',
  generation:'Um ex-aprendiz orienta outra geração da base.',
  roof:'O time conquista o título em seu estádio.',
  fireworks:'O hotel central recebe uma visita de madrugada.'
};
const coachHints=['Primeiro dia no clube.','O presidente recebe o técnico.','Os jornalistas esperam sua resposta.','Fim da reunião no clube.','A torcida pede explicações.','O elenco comemora a temporada.','A pressão aumenta no clube.','Último dia no cargo.','Um instante entre compromissos.'];

// Uma carreira descartável, sem ler ou gravar saves.
export default function TravelPreview(){
  const [save]=useState(()=>createNewGameSave({managerName:'Renato',managerNationality:'Brasil',userClubId:''}));
  const club=save.clubs.find(c=>c.id===save.userClubId)!;
  const rival=save.clubs.find(c=>c.id!==club.id&&c.city!==club.city)!;
  const [index,setIndex]=useState(()=>{
    const chapter=['fora','gente-do-clube','mercado','campo','estadio','legado','hotel'].indexOf(location.hash.slice(1));
    if(location.hash==='#lacos')return 40;
    if(chapter>=0)return chapter*5;
    const n=Number(location.hash.slice(1));
    return Number.isInteger(n)&&n>=1&&n<=names.length?n-1:-1;
  });
  const [loop,autoplay]=useState(true);
  const [search,find]=useState('');
  const normalize=(v:string)=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const matches=(name:string,i:number)=>normalize([String(i+1).padStart(2,'0'),name,groups[i<31?Math.floor(i/5):i>=40?8:7]].join(' ')).includes(normalize(search.trim()));
  const [sound,setSound]=useState(true);
  const [events]=useState(()=>career.map((kind):CareerScene=>({
    id:kind,kind,date:'2026-08-09',otherId:rival.id,player:kind==='photo'?club.players[0]:kind==='key'?club.players[1]:{...club.players[7],shirtNumber:kind==='successor'?9:27},missing:club.players[8].name,
    partner:club.players[kind==='photo'?10:kind==='key'?0:3],
    stand:kind==='opening'?{added:2000,section:'Geral',paying:7550,maintenance:1.18}:
      kind==='gates'?{full:true,grant:1.2}:kind==='banner'?{previous:12450,returning:1230}:
      kind==='rain'?{level:2}:kind==='mosaic'?{occupancy:37,price:95,income:.89,section:'Geral'}:undefined,
    coach:save.managerAvatar,roster:kind==='photo'?club.players.slice(0,11):undefined,
    keeper:kind==='routine'?rival.players.find(p=>p.macroPosition==='GOL'):undefined,
    notes:kind==='oldShirt'?['O novo camisa 9 decide. A arquibancada ergue o cachecol!','heir']:kind==='benches'?['4-4-2','4-3-3']:kind==='generation'?['2020','2026']:kind==='photo'?['1-2']:kind==='bottle'?['Silva|3/4','Pinto|','Cruz|2/2','Dantas|1/3','Costa|']:kind==='radio'?['UNI 2 × 1 ATL','caiu']:undefined,
    detail:kind==='gala'?club.players[7].name+' · média 8,14':kind==='boots'?club.players[7].name:kind==='circle'?'Conversa com o técnico':kind==='rematch'?club.shortName+' 2 × 1 '+rival.shortName:kind==='door'?'Levar o clube à Libertadores':kind==='benches'?rival.manager.name:kind==='photo'?'Copa Nacional':kind==='generation'?club.players[0].name:kind==='roof'?save.leagueName:kind==='radio'?'4º → 5º':kind==='routine'?'primeira trave':kind==='note'?'Volante marcador':kind==='oldShirt'?'good':kind==='lunch'?'Meia armador':kind==='clearance'?'Ritmo de jogo · 67%':kind==='debut'?'24 min em campo':'Carga atual · 54/100',
    disturbedId:club.players[7].id,season:{jogos:72,gols:13,assistencias:19},
    returnDate:'2026-08-16',count:kind==='gala'?2026:kind==='circle'?0:kind==='rematch'?3:kind==='benches'?0:kind==='opening'?8500:kind==='oldShirt'?9:kind==='bus'?328:20450,total:kind==='opening'?10000:40900
  })));
  const next=()=>setIndex(loop&&index+1<names.length?index+1:-1);
  const navigation=<nav aria-label="Navegação das cenas" className="fixed bottom-1 left-1/2 -translate-x-1/2 z-[220] rounded-full bg-slate-950/85 text-white text-[11px] flex whitespace-nowrap items-center px-2">
    <button className="px-2 py-1 disabled:opacity-40" disabled={!index} onClick={()=>setIndex(index-1)}>‹ Anterior</button>
    <button className="px-2 py-1 text-emerald-200" onClick={()=>setIndex(-1)}>Galeria · {index+1}/{names.length}</button>
    <button className="px-2 py-1 disabled:opacity-40" disabled={index===names.length-1} onClick={()=>setIndex(index+1)}>Próxima ›</button>
  </nav>;
  if(events[kindIndex(index)])return <>{navigation}<CareerScenes key={index} preview club={club}
    save={{...save,stories:[events[kindIndex(index)]],soundEnabled:sound,cutsceneMode:'completas'}}
    commit={s=>{setSound(s.soundEnabled!==false);next();}}/></>;
  const id=coach[index-31];
  if(id){
    const config=buildCutsceneConfig({id,mode:'completas',seenCount:0,
      seasonYear:save.seasonYear,round:1,boardConfidence:71,saveId:save.id,
      context:{meetingOutcome:'agreement',supportersLocation:'training',supportersTone:'firm',
        achievement:'title',crisisReason:'crisis',departureReason:'dismissed',vignette:'wave'}})!;
    return <>{navigation}<CutsceneStage key={index} config={config} coachAvatar={save.managerAvatar}
      coachName={save.managerName} presidentAvatar={club.presidentAvatar} brand={club}
      onDone={next} soundEnabled={sound} onToggleSound={()=>setSound(!sound)}/></>;
  }
  return <main className="h-dvh overflow-auto bg-slate-950 text-white">
    <section className="mx-auto max-w-4xl p-5 space-y-4">
      <small className="text-emerald-300 tracking-widest">PRÉVIA · {names.length} CENAS</small>
      <h1 className="font-black text-3xl">Bastidores da carreira</h1>
      <p className="text-slate-300 text-sm">Escolha por onde começar. A prévia não altera sua carreira.</p>
      <div className="flex items-center flex-wrap gap-3 text-xs">
        <input type="search" className="bg-slate-800 py-2 px-3 rounded-lg flex-1" aria-label="Procurar cena" placeholder="Buscar cena, número ou capítulo" value={search} onChange={e=>find(e.target.value)}/>
        <label><input type="checkbox" checked={loop} onChange={e=>autoplay(e.target.checked)}/> Reproduzir em sequência</label>
      </div>
      {!names.some(matches)&&<button className="text-sm text-emerald-300" onClick={()=>find('')}>Nenhuma cena encontrada. Limpar busca ›</button>}
      {groups.map((group,j)=>{
        const match=(name:string,i:number)=>(i<31?Math.floor(i/5):i>=40?8:7)===j&&matches(name,i);
        if(!names.some(match))return null;
        return <div key={group}><h2 className="text-base font-bold mb-2">{group}</h2>
        <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">{names.map((name,i)=>match(name,i)&&
          <button key={name} aria-label={name} onClick={()=>setIndex(i)} className="group text-left flex flex-col overflow-hidden rounded-xl bg-slate-800 hover:bg-slate-700 focus-visible:ring-2 ring-emerald-300">
            <span aria-hidden className="relative w-full aspect-video bg-no-repeat" style={{backgroundImage:'url('+covers+')',backgroundSize:'500% 800%',backgroundPosition:(i%5)*25+'% '+Math.floor(i/5)*100/7+'%'}}>
              {i>=40&&<Still event={events[kindIndex(i)]} club={club} rival={rival}/>}
              <span className="absolute top-1 left-1 px-1.5 text-[10px] font-bold text-emerald-200 rounded bg-slate-950/85">{String(i+1).padStart(2,'0')}</span>
            </span>
            <b className="text-[13px] px-2 pt-2 group-hover:text-emerald-200">{name}</b>
            <span className="text-slate-300 text-[11px] px-2 pt-1 pb-3">{career[kindIndex(i)]?hints[career[kindIndex(i)]]:coachHints[i-31]}</span>
          </button>)}</div></div>})}
      <a className="block text-center bg-emerald-400 text-slate-950 rounded-xl font-bold p-3" href="./">Abrir o jogo</a>
    </section>
  </main>;
}
