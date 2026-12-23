import {marketClub} from '../engine/marketClubs';
import {useEffect,useRef,useState} from 'react';
import {FilmOverlay} from './FilmOverlay';
import {careerFilm} from '../engine/cutscene/career/film';
import {bookHotel} from '../engine/careerScenes';
import {formatBrDate} from '../engine/seasonEngine';
import {playCutsceneSound,stopCutsceneAudio} from '../engine/cutscene/audio';
import type {Club,GameSave} from '../engine/types';

export function CareerScenes({save,club,commit}:{save:GameSave;club:Club;commit:(s:GameSave)=>void}){
  const event=save.stories?.[0],trip=save.trip;
  const canvas=useRef<HTMLCanvasElement>(null);
  const [finished,finish]=useState(false);
  const [remember,setRemember]=useState(false);
  const [sound,setSound]=useState(save.soundEnabled!==false);
  const other=marketClub(save,event?.otherId??trip?.hostId??'');
  const reduced=save.cutsceneMode==='reduzidas'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const muted=save.cutsceneMode==='desligadas';
  const fire=event?.kind==='fireworks';
  const close=(response?:'rest'|'train')=>{
    const s=structuredClone(save);
    s.stories?.shift();
    if(response&&s.trip&&event){
      s.trip.response=response;
      const me=s.clubs.find(x=>x.id===club.id)!;
      if(response==='train')me.sleepLoss={date:event.date,ids:s.trip.disturbed??[]};
      else {
        const gain=(me.trainingFocus==='tatico'?.86:.34)*(.7+me.facilities.training.level*.11);
        for(const plan of new Set([me.tactic,...me.savedTactics??[]]))plan.familiarity=Math.max(0,plan.familiarity-gain);
      }
    }
    s.soundEnabled=sound;
    commit(s);
  };
  const audio=useRef(sound);
  audio.current=sound;
  useEffect(()=>{
    if(!sound||finished||muted)stopCutsceneAudio();
    document.addEventListener('visibilitychange',stopCutsceneAudio);
    return ()=>{document.removeEventListener('visibilitychange',stopCutsceneAudio);stopCutsceneAudio();};
  },[sound,finished,muted]);
  useEffect(()=>{
    if(!fire&&finished)close();
  },[finished]);
  const player=event?.player;
  const date=event?formatBrDate(event.date):'';
  const progress=useRef<HTMLDivElement>(null);
  const [shot,setShot]=useState(0);
  useEffect(()=>{
    if(!event||finished||muted||!other)return;
    const c=canvas.current?.getContext('2d');
    if(!c)return;
    const width=Math.min(1536,Math.ceil(c.canvas.clientWidth*window.devicePixelRatio/16)*16);
    if(width>0){c.canvas.width=width;c.canvas.height=width*9/16;}
    const film=careerFilm(c,event,club,other,date);
    const start=performance.now();
    let frame=0,prev=-1,beat=-1;
    const tick=(now:number)=>{
      const elapsed=Math.max(0,(now-start)/1000);
      const duration=reduced?3.8:film.duration;
      const t=reduced?(fire?2.88:event.kind==='farewell'?3.24:4.15):elapsed;
      if((!reduced||prev<0)&&Math.floor(t*25)!==beat){
        beat=Math.floor(t*25);
        film.draw(t);
        const next=fire?(t<1.8?0:t<5.25?1:2):event.kind==='signed'?(t<4.8?0:1):(t<3.45?0:1);
        setShot(next);
        if(!reduced)for(const [at,kind] of film.cues){
          if(prev<at&&at<=t&&t-at<.25)playCutsceneSound(kind,audio.current);
        }
        prev=t;
      }
      if(progress.current)progress.current.style.transform='scaleX('+Math.min(1,elapsed/duration)+')';
      if(elapsed>=duration)finish(true);
      else frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[event,finished,muted,reduced,club,other,date]);
  if(!other)return null;
  const panel='fixed inset-0 z-[120] bg-black/85 flex items-center justify-center p-3 text-white';
  const btn='rounded-lg border border-slate-500 px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40';
  if(!event&&trip&&!trip.hotel){
    const choose=(hotel:'central'|'reserved')=>{
      const s=structuredClone(save);
      s.hotelPreference=remember?hotel:undefined;
      bookHotel(s,hotel);
      commit(s);
    };
    return <div className={panel} role="dialog" aria-label="Hospedagem"><div className="max-h-full overflow-auto max-w-xl p-5 rounded-xl bg-slate-900 space-y-3 text-sm">
      <small className="text-emerald-300">DIRETORIA · {other.city.toUpperCase()}</small>
      <h2 className="text-xl font-bold">Onde vamos ficar, professor?</h2>
      <p>A torcida do {other.shortName} está se mobilizando. O hotel do centro economiza R$ 50 mil, mas pode haver barulho de madrugada.</p>
      <div className="flex flex-wrap gap-2"><button className={btn} onClick={()=>choose('central')}>Central · R$ 30 mil · Risco de {trip.risk}%</button>
      <button className={btn} disabled={club.budgetMillions<.08} onClick={()=>choose('reserved')}>Reservado · R$ 80 mil · Sem fogos</button></div>
      <label><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Repetir em outras viagens decisivas</label>
    </div></div>;
  }
  if(!event)return null;
  const signed=event.kind==='signed';
  const affected=club.players.filter(p=>trip?.disturbed?.includes(p.id));
  const {jogos,gols,assistencias}=event.season??{};
  const stats=[jogos===1?'1 jogo':jogos+' jogos',gols===1?'1 gol':gols+' gols',assistencias===1?'1 assistência':assistencias+' assistências'].join('  ·  ');
  const location=fire?other.city+'  /  Hotel central':signed?(shot?'Vestiário':'Departamento de futebol'):club.stadium;
  const speaker=fire?['Dia de jogo','03h17  /  Em frente ao hotel',affected[0]?.name??'Elenco'][shot]:
    signed?(shot?player?.name:'Transferência acertada'):shot&&jogos?player?.name+'  /  Nesta temporada':club.name;
  const caption=fire?['O primeiro estouro vem da rua.', 'A torcida do '+other.name+' acordou o time.',
    '“Professor, não consegui dormir. O treino de manhã tá de pé?”'][shot]:
    signed?(shot?'“Até lá, professor, eu jogo por essa camisa.”':player?.name+' vai para o '+other.name+' em '+date+'.'):
    shot?(jogos?stats:'O próximo clube de '+player?.name+' é o '+other.name+'.'):
    player?.name+' se despede da torcida em casa.';
  if(finished||muted)return <div className={panel} role="dialog" aria-label="Concentração"><div className="bg-slate-950 border border-white/15 rounded-2xl p-5 text-sm max-h-full overflow-auto max-w-xl space-y-4">
    {fire?<><small className="text-amber-300 tracking-widest uppercase">Manhã do jogo · {other.city}</small>
      <h2 className="text-2xl font-bold">O treino continua de pé?</h2>
      <p>Os fogos da torcida do {other.name} acordaram {affected.map(p=>p.name).join(', ').replace(/, ([^,]+)$/,' e $1')}.</p>
      <div className="grid grid-cols-2 gap-2">
        <button className={btn+' text-left'} onClick={()=>close('rest')}><b>Liberar a manhã</b><span className="block mt-1 text-slate-300">Recuperam o sono. O time perde o ganho tático do treino.</span></button>
        <button className={btn+' text-left'} onClick={()=>close('train')}><b>Manter o treino</b><span className="block mt-1 text-slate-300">O time treina. Quem dormiu mal perde 3 de energia só neste jogo.</span></button>
      </div></>:<><p>{caption}</p><button className={btn} onClick={()=>close()}>Continuar</button></>}
  </div></div>;
  return <div className="fixed inset-0 z-[120] bg-black grid place-items-center text-white" role="dialog" aria-label={location}>
    <div className="relative overflow-hidden" style={{width:'min(100vw, 177.77dvh)',containerType:'inline-size'}}>
      <canvas ref={canvas} width={1536} height={864} className="w-full block aspect-video" aria-hidden/>
      <FilmOverlay location={location} speaker={speaker} caption={caption} sound={sound} progress={progress}
        onToggleSound={()=>setSound(!sound)} onSkip={()=>fire?finish(true):close()}/>
    </div>
  </div>;
}
