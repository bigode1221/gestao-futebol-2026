import {useState} from 'react';
import {createNewGameSave} from '../engine/seasonEngine';
import type {CareerScene} from '../engine/careerScenes';
import {CareerScenes} from './CareerScenes';
import {CutsceneStage} from './CutsceneStage';
import {buildCutsceneConfig,type CutsceneId} from '../engine/cutscene/scenes';

const career:CareerScene['kind'][]=['bus','airport','partner','bag','plaza','fireworks','signed','farewell'];
const coach:CutsceneId[]=['club_presentation','board_arrival','press_arrival','board_departure','supporters_meeting','season_celebration','season_crisis','coach_dismissal','ambient_vignette'];
const names=['O último ônibus','Desembarque em casa','O campo emprestado','A mala que ficou','A praça dividida','A madrugada dos fogos','Assinou e ficou','A última volta','Apresentação','Reunião com a diretoria','Coletiva de imprensa','Acordo com a diretoria','Conversa com a torcida','Festa do título','Crise no clube','Demissão','Bastidores'];

// Uma carreira descartável, sem ler ou gravar saves.
export default function TravelPreview(){
  const [save]=useState(()=>createNewGameSave({managerName:'Renato',managerNationality:'Brasil',userClubId:''}));
  const club=save.clubs.find(c=>c.id===save.userClubId)!;
  const rival=save.clubs.find(c=>c.id!==club.id&&c.city!==club.city)!;
  const [index,setIndex]=useState(-1);
  const [sound,setSound]=useState(true);
  const [events]=useState(()=>career.map((kind):CareerScene=>({
    id:kind,kind,date:'2026-08-09',otherId:rival.id,player:club.players[7],missing:club.players[8].name,
    disturbedId:club.players[7].id,season:{jogos:72,gols:13,assistencias:19},
    returnDate:'2026-08-16',count:kind==='bus'?328:20450,total:40900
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
      <small className="text-emerald-300 tracking-widest">PRÉVIA · 17 CENAS</small>
      <h1 className="font-black text-3xl">Bastidores da carreira</h1>
      <p className="text-slate-300 text-sm">Escolha por onde começar. A prévia não altera sua carreira.</p>
      {['Fora de casa','Histórias do elenco','Vida de técnico'].map((group,j)=>
        <div key={group}><h2 className="text-sm font-bold mb-2">{group}</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{names.map((name,i)=>(i<5?0:i<8?1:2)===j&&
          <button key={name} onClick={()=>setIndex(i)} className="text-left rounded-xl bg-slate-800 hover:bg-slate-700 p-3 text-sm font-bold">
          <span className="text-emerald-300 mr-3">{String(i+1).padStart(2,'0')}</span>{name}</button>)}</div></div>)}
      <a className="block text-center bg-emerald-400 text-slate-950 rounded-xl font-bold p-3" href="./">Abrir o jogo</a>
    </section>
  </main>;
}
