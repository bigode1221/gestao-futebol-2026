import {marketClub} from '../engine/marketClubs';
import {completeScene,trainingGain} from '../engine/moments';
import {availableCash} from '../engine/transferMarket';
import {lifeText} from '../engine/cutscene/career/life';
import {legacyText} from '../engine/cutscene/career/legacy';
import {stadiumText} from '../engine/cutscene/career/stands';
import {pitchText} from '../engine/cutscene/career/pitch';
import {marketText} from '../engine/cutscene/career/market';
import {clubText} from '../engine/cutscene/career/club';
import {travelLoad} from '../engine/clubWeek';
import {resolveContinentalClub} from '../engine/continentalEngine';
import {travelText} from '../engine/cutscene/career/travel';
import {useEffect,useMemo,useRef,useState} from 'react';
import {FilmOverlay} from './FilmOverlay';
import {careerFilm} from '../engine/cutscene/career/film';
import {bookHotel,hotelCost} from '../engine/careerScenes';
import {formatBrDate} from '../engine/seasonEngine';
import {playCutsceneSound,stopCutsceneAudio} from '../engine/cutscene/audio';
import type {Club,GameSave} from '../engine/types';

export function CareerScenes({save,club,commit,preview=false}:{preview?:boolean;save:GameSave;club:Club;commit:(s:GameSave)=>void}){
  const event=save.stories?.[0],trip=save.trip;
  const canvas=useRef<HTMLCanvasElement>(null);
  const [finished,finish]=useState(false);
  const [remember,setRemember]=useState(false);
  const [sound,setSound]=useState(save.soundEnabled!==false);
  const rivalId=event?.otherId??trip?.hostId;
  const other=useMemo(()=>rivalId?marketClub(save,rivalId)??resolveContinentalClub(save,rivalId):null,[save,rivalId]);
  const short=save.cutsceneMode==='reduzidas';
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const muted=save.cutsceneMode==='desligadas';
  const fire=event?.kind==='fireworks',airport=event?.kind==='airport';
  const choice=!preview&&(fire||airport);
  const close=(response?:'rest'|'train')=>{
    if(preview){commit({...save,soundEnabled:sound});return;}
    if(!event)return;
    const next=completeScene(save,event.id,response);
    if(next!==save)commit({...next,soundEnabled:sound});
  };
  const paused=useRef(false);
  const [isPaused,setPaused]=useState(false);
  const [captions,setCaptions]=useState(save.filmOptions?.captions!==false);
  const [restart,rewind]=useState(0);
  const soft=save.filmOptions?.softLight===true;
  const volume=save.filmOptions?.volume??1;
  const audio=useRef(sound);
  audio.current=sound;
  useEffect(()=>{
    if(!sound||finished||muted)stopCutsceneAudio();
    document.addEventListener('visibilitychange',stopCutsceneAudio);
    return ()=>{document.removeEventListener('visibilitychange',stopCutsceneAudio);stopCutsceneAudio();};
  },[sound,finished,muted]);
  useEffect(()=>{
    if(event&&(!other||(!choice&&(finished||muted))))close();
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
    const film=careerFilm(c,event,club,other,date,soft);
    let last=performance.now(),elapsed=0;
    let frame=0,prev=-1,beat=-1;
    const tick=(now:number)=>{
      if(!document.hidden&&!paused.current)elapsed+=Math.min(.1,Math.max(0,(now-last)/1000));
      last=now;
      const duration=reduced||short?3.8:film.duration;
      const t=reduced?(elapsed<duration*.46?1.5:fire?6.1:event.kind==='signed'?5.7:4.65):elapsed*film.duration/duration;
      if(Math.floor(t*25)!==beat){
        beat=Math.floor(t*25);
        film.draw(t);
        const next=fire?(t<1.8?0:t<5.25?1:2):event.kind==='signed'?(t<4.8?0:1):(t<(event.kind==='farewell'?3.45:3.2)?0:1);
        setShot(next);
        if(!reduced)for(const [at,kind] of film.cues){
          if(prev<at&&at<=t&&t-at<.25)playCutsceneSound(kind,audio.current,volume);
        }
        prev=t;
      }
      if(progress.current)progress.current.style.transform='scaleX('+Math.min(1,elapsed/duration)+')';
      if(elapsed>=duration)finish(true);
      else frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[event,finished,muted,reduced,short,club,other,date,restart,soft,volume]);
  if(!other)return null;
  const panel='fixed inset-0 z-[120] bg-black/85 flex items-center justify-center p-3 text-white';
  const btn='rounded-lg border border-slate-500 px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40';
  if(!event&&trip&&!trip.hotel){
    const free=availableCash(save,club);
    const fare=travelLoad(club,other)>2?90:40;
    const cap=save.hotelLimit??club.delegation?.cap??80;
    const cost=(night:number)=>{
      const fly=club.delegation?.flight&&travelLoad(club,other)>0&&fare+night<=cap&&free>=(fare+night)/1000;
      return (fly?'voo':'ônibus')+' · R$ '+(free-(night+(fly?fare:0))/1000).toFixed(2).replace('.',',')+' mi livres';
    };
    const choose=(hotel:'central'|'reserved'|'partner')=>{
      const s=structuredClone(save);
      if(remember){s.hotelPreference=hotel;s.hotelLimit=Math.max(s.hotelLimit??s.clubs.find(c=>c.id===s.userClubId)?.delegation?.cap??0,hotelCost(hotel));}
      bookHotel(s,hotel);
      commit(s);
    };
    return <div className={panel} role="dialog" aria-label="Hospedagem"><div className="max-h-full overflow-auto max-w-xl p-5 rounded-xl bg-slate-900 space-y-3 text-sm">
      <small className="text-emerald-300">DIRETORIA · {other.city.toUpperCase()}</small>
      <h2 className="text-xl font-bold">Onde vamos ficar, professor?</h2>
      <p>A torcida do {other.shortName} está se mobilizando. O hotel do centro economiza R$ 50 mil, mas pode haver barulho de madrugada.</p>
      <p className="text-emerald-200">Teto total R$ {cap} mil · Centro com {cost(30)}<br/>Reservado com {cost(80)} · CT com {cost(0)}</p>
      {save.hotelPreference&&<p className="text-amber-200">A preferência salva passou do limite ou do caixa disponível. A escolha vale só para esta viagem, salvo se marcar a opção abaixo.</p>}
      <div className="flex flex-wrap gap-2"><button className={btn} disabled={free<.03} onClick={()=>choose('central')}>Central · R$ 30 mil · Risco de {trip.risk}%</button>
      <button className={btn} disabled={free<.08} onClick={()=>choose('reserved')}>Reservado · R$ 80 mil · Sem fogos</button></div>
      <button className={btn} onClick={()=>choose('partner')}>CT parceiro · Sem diária · Receber o {other.shortName} no CT em 7 dias. Nesse dia, treino leve e metade do ganho tático.</button>
      <label><input type="checkbox"  checked={remember} onChange={e=>setRemember(e.target.checked)}/> Repetir em outras viagens decisivas</label>
    </div></div>;
  }
  if(!event)return null;
  const signed=event.kind==='signed';
  const affected=club.players.filter(p=>trip?.disturbed?.includes(p.id));
  const {jogos,gols,assistencias}=event.season??{};
  const stats=[jogos===1?'1 jogo':jogos+' jogos',gols===1?'1 gol':gols+' gols',assistencias===1?'1 assistência':assistencias+' assistências'].join('  ·  ');
  const people=lifeText(event,shot===1)??legacyText(event,shot===1)??stadiumText(event,shot===1)??pitchText(event,shot===1)??marketText(event,shot===1)??clubText(event,shot===1);
  const travel=travelText(event,club,other,shot===1);
  const location=people?people.title:travel?travel.title:fire?other.city+'  /  Hotel central':signed?(shot?'Vestiário':'Departamento de futebol'):club.stadium;
  const speaker=people?people.speaker:travel?(airport?club.city:event.kind==='plaza'?'Final continental':other.city):fire?['Dia de jogo','03h17  /  Em frente ao hotel',event.player?.name??affected[0]?.name??'Elenco'][shot]:
    signed?(shot?player?.name:'Transferência acertada'):shot&&jogos?player?.name+'  /  Nesta temporada':club.name;
  const caption=people?people.caption:travel?travel.caption:fire?['O primeiro estouro vem da rua.', 'A torcida do '+other.name+' acordou o time.',
    '“Professor, não consegui dormir. O treino de manhã tá de pé?”'][shot]:
    signed?(shot?'“Até lá, professor, eu jogo por essa camisa.”':player?.name+' vai para o '+other.name+' em '+date+'.'):
    shot?(jogos?stats:'O próximo clube de '+player?.name+' é o '+other.name+'.'):
    player?.name+' se despede da torcida em casa.';
  if((finished||muted)&&!choice)return null;
  if(finished||muted)return <div className={panel} role="dialog" aria-label="Concentração"><div className="bg-slate-950 border border-white/15 rounded-2xl p-5 text-sm max-h-full overflow-auto max-w-xl space-y-4">
    {airport?<><small className="text-amber-300">ACESSO CONFIRMADO</small>
      <h2 className="text-xl font-bold">O ônibus chegou tarde. Adiar a reapresentação?</h2>
      <p>Voltar mais tarde recupera 3 de energia. Amanhã o treino será leve, com metade do ganho tático.</p>
      <div className="flex gap-2"><button className={btn} onClick={()=>close('rest')}>Adiar</button>
      <button className={btn} onClick={()=>close('train')}>Manter o horário</button></div></>:fire?<><small className="text-amber-300 tracking-widest uppercase">Manhã do jogo · {other.city}</small>
      <h2 className="text-2xl font-bold">O treino continua de pé?</h2>
      <p>Os fogos da torcida do {other.name} acordaram {affected.map(p=>p.name).join(', ').replace(/, ([^,]+)$/,' e $1')}.</p>
      <div className="grid grid-cols-2 gap-2">
        <button className={btn+' text-left'} onClick={()=>close('rest')}><b>Liberar a manhã</b><span className="block mt-1 text-slate-300">Recuperam o sono. Entrosamento cai até {trainingGain(club,event.date).toFixed(2).replace('.',',')} ponto.</span></button>
        <button className={btn+' text-left'} onClick={()=>close('train')}><b>Manter o treino</b><span className="block mt-1 text-slate-300">O time treina. Quem dormiu mal perde 3 de energia só neste jogo.</span></button>
      </div></>:<><p>{caption}</p><button className={btn} onClick={()=>close()}>Continuar</button></>}
  </div></div>;
  return <div className="fixed inset-0 z-[120] bg-black grid place-items-center text-white" role="dialog" aria-label={location}>
    <div className="relative overflow-hidden" style={{width:'min(100vw, 177.77dvh)',containerType:'inline-size'}}>
      <canvas ref={canvas} width={1536} height={864} className="w-full block aspect-video" aria-hidden/>
      <FilmOverlay paused={isPaused} onPause={()=>{paused.current=!paused.current;setPaused(paused.current)}}
        captions={captions} onCaptions={()=>setCaptions(!captions)}
        onRestart={()=>{paused.current=false;setPaused(false);rewind(v=>v+1)}}
        skipLabel={choice?'Decidir':'Pular'} location={location} speaker={speaker} caption={caption} sound={sound} progress={progress}
        onToggleSound={()=>setSound(!sound)} onSkip={()=>choice?finish(true):close()}/>
    </div>
  </div>;
}
