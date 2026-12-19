import {useState} from 'react';
import {createNewGameSave} from '../engine/seasonEngine';
import type {CareerScene} from '../engine/careerScenes';
import {CareerScenes} from './CareerScenes';
import {CutsceneStage} from './CutsceneStage';
import {buildCutsceneConfig,type CutsceneId} from '../engine/cutscene/scenes';

const career:CareerScene['kind'][]=['bus','airport','partner','bag','plaza','debut','freeKick','lunch','clearance','key','photographer','successor','oldShirt','note','bottle','routine','band','radio','opening','gates','banner','rain','mosaic','door','benches','photo','generation','roof','fireworks','signed','farewell'];
const coach:CutsceneId[]=['club_presentation','board_arrival','press_arrival','board_departure','supporters_meeting','season_celebration','season_crisis','coach_dismissal','ambient_vignette'];
const names=['O último ônibus','Desembarque em casa','O campo emprestado','A mala que ficou','A praça dividida','A camisa grande','Luz acesa no CT','Um lugar à mesa','Sem o colete','A chave do armário','O fotógrafo espera','O mesmo número','A camisa antiga','A folha dobrada','O goleiro estudou','A jogada ensaiada','A braçadeira','O rádio no banco','O tapume caiu','Treino de portões abertos','A faixa costurada','Depois da chuva','O mosaico incompleto','A outra porta','Dois bancos','A foto que faltava','Troca de geração','O teto da cidade','A madrugada dos fogos','Assinou e ficou','A última volta','Apresentação','Reunião com a diretoria','Coletiva de imprensa','Acordo com a diretoria','Conversa com a torcida','Festa do título','Crise no clube','Demissão','Bastidores'];

// Uma carreira descartável, sem ler ou gravar saves.
export default function TravelPreview(){
  const [save]=useState(()=>createNewGameSave({managerName:'Renato',managerNationality:'Brasil',userClubId:''}));
  const club=save.clubs.find(c=>c.id===save.userClubId)!;
  const rival=save.clubs.find(c=>c.id!==club.id&&c.city!==club.city)!;
  const [index,setIndex]=useState(()=>location.hash==="#legado"?23:location.hash==="#estadio"?18:location.hash==="#campo"?13:location.hash==="#mercado"?10:location.hash==="#gente-do-clube"?5:-1);
  const [sound,setSound]=useState(true);
  const [events]=useState(()=>career.map((kind):CareerScene=>({
    id:kind,kind,date:'2026-08-09',otherId:rival.id,player:kind==='photo'?club.players[0]:kind==='key'?club.players[1]:{...club.players[7],shirtNumber:kind==='successor'?9:27},missing:club.players[8].name,
    partner:club.players[kind==='photo'?10:kind==='key'?0:3],
    stand:kind==='opening'?{added:2000,section:'Geral',paying:7550,maintenance:1.18}:
      kind==='gates'?{full:true,grant:1.2}:kind==='banner'?{previous:12450,returning:1230}:
      kind==='rain'?{level:2}:kind==='mosaic'?{occupancy:37,price:95,income:.89,section:'Geral'}:undefined,
    coach:save.managerAvatar,roster:kind==='photo'?club.players.slice(0,11):undefined,
    keeper:kind==='routine'?rival.players.find(p=>p.macroPosition==='GOL'):undefined,
    notes:kind==='benches'?['4-4-2','4-3-3']:kind==='generation'?['2020','2026']:kind==='photo'?['1-2']:kind==='bottle'?['Silva|3/4','Pinto|','Cruz|2/2','Dantas|1/3','Costa|']:kind==='radio'?['UNI 2 × 1 ATL','caiu']:undefined,
    detail:kind==='door'?'Levar o clube à Libertadores':kind==='benches'?rival.manager.name:kind==='photo'?'Copa Nacional':kind==='generation'?club.players[0].name:kind==='roof'?save.leagueName:kind==='radio'?'4º → 5º':kind==='routine'?'primeira trave':kind==='note'?'Volante marcador':kind==='oldShirt'?'good':kind==='lunch'?'Meia armador':kind==='clearance'?'Ritmo de jogo · 67%':kind==='debut'?'24 min em campo':'Carga atual · 54/100',
    disturbedId:club.players[7].id,season:{jogos:72,gols:13,assistencias:19},
    returnDate:'2026-08-16',count:kind==='benches'?0:kind==='opening'?8500:kind==='oldShirt'?9:kind==='bus'?328:20450,total:kind==='opening'?10000:40900
  })));
  const next=()=>setIndex(index+1);
  if(events[index])return <CareerScenes key={index} preview club={club}
    save={{...save,stories:[events[index]],soundEnabled:sound,cutsceneMode:'completas'}}
    commit={s=>{setSound(s.soundEnabled!==false);next();}}/>;
  const id=coach[index-events.length];
  if(id){
    const config=buildCutsceneConfig({id,mode:'completas',seenCount:0,
      seasonYear:save.seasonYear,round:1,boardConfidence:71,saveId:save.id,
      context:{meetingOutcome:'agreement',supportersLocation:'training',supportersTone:'firm',
        achievement:'title',crisisReason:'crisis',departureReason:'dismissed',vignette:'wave'}})!;
    return <CutsceneStage key={index} config={config} coachAvatar={save.managerAvatar}
      coachName={save.managerName} presidentAvatar={club.presidentAvatar} brand={club}
      onDone={next} soundEnabled={sound} onToggleSound={()=>setSound(!sound)}/>;
  }
  return <main className="h-dvh overflow-auto bg-slate-950 text-white">
    <section className="mx-auto max-w-4xl p-5 space-y-4">
      <small className="text-emerald-300 tracking-widest">PRÉVIA · 40 CENAS</small>
      <h1 className="font-black text-3xl">Bastidores da carreira</h1>
      <p className="text-slate-300 text-sm">Escolha por onde começar. A prévia não altera sua carreira.</p>
      {['Fora de casa','Gente do clube','Mercado e despedidas','Dentro das quatro linhas','O estádio conta a história','O que fica na carreira','Histórias do elenco','Vida de técnico'].map((group,j)=>
        <div key={group} id={j===1?'gente-do-clube':undefined}><h2 className="text-sm font-bold mb-2">{group}</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{names.map((name,i)=>(i<5?0:i<10?1:i<13?2:i<18?3:i<23?4:i<28?5:i<31?6:7)===j&&
          <button key={name} onClick={()=>setIndex(i)} className="text-left rounded-xl bg-slate-800 hover:bg-slate-700 p-3 text-sm font-bold">
          <span className="text-emerald-300 mr-3">{String(i+1).padStart(2,'0')}</span>{name}</button>)}</div></div>)}
      <a className="block text-center bg-emerald-400 text-slate-950 rounded-xl font-bold p-3" href="./">Abrir o jogo</a>
    </section>
  </main>;
}
