import {useEffect,useMemo,useRef,useState} from 'react';
import {defaults,prepareDrill,type Drill} from '../engine/footPreview';
import {footName,footScout} from '../engine/footwork';
import {STEP} from '../engine/spatialMatch';
import {MatchVenue3D} from './Venue3D';
import {SpatialPitch,type PitchPlayback} from './SpatialPitch';

const profiles=[['Esquerdo','Canhoto'],['Direito','Destro'],['Ambidestro','Ambidestro']] as const;
const outcomes={control:'recuperou a bola',loose:'desviou a bola',miss:'errou o bote',foul:'cometeu falta'};
let drill:ReturnType<typeof prepareDrill>|undefined;

export default function FootPreview(){
  const [config,update]=useState(defaults),[seed,setSeed]=useState(5);
  const [flat,setFlat]=useState(false),[failed,setFailed]=useState(false);
  const [running,play]=useState(true),[index,display]=useState(0);
  const {match,frames,attacker,defender}=useMemo(()=>(drill??=prepareDrill())(config,seed),[config,seed]);
  const playback=useRef<PitchPlayback|null>({frames,cursor:0});
  const end=frames.length-1;
  function seek(i:number){playback.current={frames,cursor:i};display(i);}
  useEffect(()=>{playback.current={frames,cursor:0};display(0);play(true);},[frames]);
  useEffect(()=>{
    if(!running)return;
    let last=performance.now(),id=0;
    const tick=(now:number)=>{
      const p=playback.current!;
      p.cursor=Math.min(end,p.cursor+Math.min(100,now-last)/(STEP*2000));
      last=now;display(Math.floor(p.cursor));
      if(p.cursor===end)play(false);else id=requestAnimationFrame(tick);
    };
    id=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(id);
  },[running,frames,end]);
  const sample=frames.slice(0,index+1);
  const exit=sample.find(f=>f.contactFoot?.id===attacker.id)?.contactFoot;
  const move=sample.find(f=>f.technique?.id===attacker.id)?.technique;
  const action=sample.map(f=>f.dots.find(d=>d.playerId===defender.id)?.intervention).find(v=>!!v?.foot);
  const boot=sample.find(f=>f.contactFoot?.id===defender.id&&f.contactFoot.kind==='bote')?.contactFoot;
  function choices<K extends keyof Drill>(key:K,title:string,list:ReadonlyArray<readonly [Drill[K],string]>){
    return <fieldset><legend className="mb-1 text-xs text-slate-300">{title}</legend>
      <div className="flex gap-1">{list.map(([v,label])=><button key={label} aria-pressed={config[key]===v}
        className="grow rounded-md bg-slate-800 px-1 py-2 text-[11px] font-semibold aria-pressed:bg-emerald-300 aria-pressed:text-emerald-950"
        onClick={()=>update({...config,[key]:v})}>{label}</button>)}</div></fieldset>;
  }
  return <main className="h-full flex portrait:flex-col bg-[#090d16] text-slate-100">
    <section className="flex flex-col flex-1 min-w-0 min-h-0">
      <header className="flex justify-between items-center px-3 py-2 text-sm"><b>Duelo na ponta <span className="text-emerald-300">· 0,5×</span></b>
        <a href={location.pathname} className="text-emerald-300">Ir para o jogo →</a></header>
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {!flat&&!failed&&match.venue?<MatchVenue3D match={match} plan={match.venue} light="day" playback={playback} view="close"
          quality="light" playing={running} selectedId="" onUnavailable={()=>setFailed(true)}/>:
          <SpatialPitch match={match} playback={playback} homeColor={match.homeColor} awayColor={match.awayColor} userClubId={match.homeClubId} ghosts={false} analysis={false} selectedId=""/>}
      </div>
      <div className="text-xs leading-5 px-3 pt-2" aria-live="polite">
        <div><b className="text-emerald-300">Ponta</b> · {exit?(move?.move??exit.kind)+' de '+footName(move?.foot??exit.foot)+(exit.kind==='drible'?' · saída de '+footName(exit.foot):''):'aproximação'}</div>
        <div><b className="text-amber-300">Zagueiro</b> · {action?.foot?footName(action.foot)+' · '+outcomes[action.result]:'acompanha o lance'}
          {boot?' · ajuste estimado de '+Math.round(1000*boot.delay)+' ms':''}</div>
      </div>
      <div className="flex gap-2 items-center text-xs px-3 py-2">
        <button className="bg-emerald-300 text-emerald-950 font-bold rounded-md py-2 w-20" onClick={()=>{if(index>=end)seek(0);play(!running);}}>{running?'Pausar':index>=end?'Repetir':'Continuar'}</button>
        <input className="flex-1 min-w-0 accent-emerald-300" aria-label="Tempo do lance" type="range" min={0} max={end} value={index} onChange={e=>{play(false);seek(+e.target.value);}}/>
        <span className="tabular-nums">{(index*STEP).toFixed(2)} s</span>
        {!failed&&<button className="bg-slate-800 rounded-md p-2" onClick={()=>setFlat(!flat)}>{flat?'Ver 3D':'Ver 2D'}</button>}
      </div>
    </section>
    <aside className="w-64 portrait:w-full portrait:max-h-[45%] overflow-auto bg-[#111827] p-3 space-y-3">
      <div className="flex justify-between items-center text-xs"><b>Treino livre · {seed}</b>
        <button className="text-emerald-300 p-1" onClick={()=>setSeed(seed+1)}>Outro lance ↻</button></div>
      {choices('attack','Ponta',profiles)}
      {choices('defense','Zagueiro',profiles)}
      {choices('plant','Apoio inicial do zagueiro',[[-1,'Esquerdo'],[1,'Direito']])}
      {choices('right','Corredor do ataque',[[false,'Esquerda'],[true,'Direita']])}
      <div className="flex justify-between gap-2">{choices('cover','Cobertura',[[false,'Sem'],[true,'Com']])}{choices('wet','Gramado',[[false,'Seco'],[true,'Chuva']])}</div>
      <p className="text-[11px] text-slate-400 leading-4">{footScout(attacker,true)} no ataque. {footScout(defender,true)} na defesa. Mude uma opção para repetir o lance nas novas condições. A carreira fica intacta.</p>
      <button className="text-emerald-300 text-xs" onClick={()=>{update({...defaults});setSeed(5);}}>Restaurar cenário</button>
    </aside>
  </main>;
}
