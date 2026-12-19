import {useState} from 'react';
import {createNewGameSave} from '../engine/seasonEngine';
import type {TravelKind,CareerScene} from '../engine/careerScenes';
import {CareerScenes} from './CareerScenes';
import {travelText} from '../engine/cutscene/career/travel';

// Prévia isolada: sem leitura de carreira, gravação ou efeitos nas partidas.
export default function TravelPreview(){
  const [save]=useState(()=>createNewGameSave({managerName:'Prévia',managerNationality:'Brasil',userClubId:''}));
  const club=save.clubs.find(c=>c.id===save.userClubId)!;
  const rival=save.clubs.find(c=>c.id!==club.id&&c.city!==club.city)!;
  const [index,setIndex]=useState(-1);
  const [sound,setSound]=useState(true);
  const kinds:TravelKind[]=['bus','airport','partner','bag','plaza'];
  const scenes:CareerScene[]=kinds.map(kind=>({
    id:kind,kind,date:'2026-08-09',otherId:rival.id,player:club.players[7],missing:club.players[8].name,
    returnDate:'2026-08-16',count:kind==='bus'?328:20450,total:40900
  }));
  if(scenes[index])return <CareerScenes key={index} preview club={club}
    save={{...save,stories:[scenes[index]],soundEnabled:sound,cutsceneMode:'completas'}}
    commit={s=>{setSound(s.soundEnabled!==false);setIndex(index+1);}}/>;
  return <main className="h-dvh overflow-auto bg-slate-950 text-white">
    <section className="mx-auto max-w-lg p-5 space-y-3">
      <small className="text-emerald-300 tracking-widest">PRÉVIA · CENAS DA CARREIRA</small>
      <h1 className="font-black text-3xl">Fora de casa</h1>
      <p className="text-slate-300 text-sm">Escolha por onde começar. A prévia não altera sua carreira.</p>
      {scenes.map((e,i)=><button key={e.id} onClick={()=>setIndex(i)}
        className="block text-left w-full rounded-xl bg-slate-800 hover:bg-slate-700 p-3 font-bold">
        <span className="text-emerald-300 mr-4">0{i+1}</span>{travelText(e,club,rival,false)?.title}</button>)}
      <a className="block text-center bg-emerald-400 text-slate-950 rounded-xl font-bold p-3" href="./">Abrir o jogo</a>
    </section>
  </main>;
}
