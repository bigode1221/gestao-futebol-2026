import { footName } from '../engine/footwork';
import { cameraModes, type MatchView } from '../engine/venue/broadcast';
import { MatchVenue3D, MatchQualityPicker, type MatchQuality } from './Venue3D';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { LiveMatchState } from '../engine/matchEngine';
import { REPLAY_FRAME_MS, type GoalReplay } from '../engine/goalReplay';
import { SpatialPitch, type PitchPlayback } from './SpatialPitch';

export function GoalReplayPlayer({goals,index,match,userClubId,automatic,initialCamera='2d',initialQuality='auto',onSelect,onClose}:{goals:readonly GoalReplay[];index:number;match:LiveMatchState;userClubId:string;automatic:boolean;initialCamera?:'2d'|'3d';initialQuality?:MatchQuality;onSelect:(index:number)=>void;onClose:()=>void}){
 const [camera,setCamera]=useState(initialCamera),[failed,setFailed]=useState(false);
 const [quality,setQuality]=useState(initialQuality);
 const [view,setView]=useState<MatchView>(goals[index].finishType==='cabeça'||goals[index].id==='return'?'close':'tv');
 const goal=goals[index];const [playing,setPlaying]=useState(true),[speed,setSpeed]=useState(.75),[pct,setPct]=useState(0);
 const finish=useMemo(()=>{
   if(!goal.scorerId||goal.action||goal.finishType==='gol contra')return;
   for(let i=goal.frames.length-1;i>=0;i--){
     const f=goal.frames[i];
     if(f.strike)return f.strike.id===goal.scorerId?f.strike.foot:undefined;
     if(f.passKick?.id===goal.scorerId)return f.passKick.foot;
   }
 },[goal]);
 // Let the ball settle into the net at the end of a 3D goal clip.
 const frames=useMemo(()=>{
   const last=goal.frames.at(-1);
   if(camera!=='3d'||last?.impact?.kind!=='net')return goal.frames;
   const finish={...last,impact:undefined,ballX:last.ballX+(last.ballX>50?1:-1)*1.35/1.05,ballHeight:0};
   return [...goal.frames,finish,finish];
 },[goal.frames,camera]);
 const playback=useRef<PitchPlayback|null>({frames,cursor:0});const closeRef=useRef(onClose);closeRef.current=onClose;
 const end=Math.max(0,frames.length-1);
 useEffect(()=>{playback.current={frames,cursor:0};setPct(0);setPlaying(true);},[goal.id,frames]);
 useEffect(()=>{if(!playing)return;let raf=0,last=performance.now(),lastUI=0;const tick=(now:number)=>{if(document.hidden){last=now;raf=requestAnimationFrame(tick);return;}const p=playback.current;if(!p)return;p.cursor=Math.min(end,p.cursor+Math.min(100,Math.max(0,now-last))*speed/REPLAY_FRAME_MS);last=now;if(now-lastUI>=80||p.cursor===end){lastUI=now;setPct(end?p.cursor/end*100:100);}if(p.cursor>=end){setPlaying(false);if(automatic)closeRef.current();return;}raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[playing,speed,end,goal.id,automatic]);
 function seek(value:number){if(playback.current)playback.current.cursor=end*value/100;setPct(value);}
 function toggle(){if(!playing&&(playback.current?.cursor??0)>=end)seek(0);setPlaying(v=>!v);}
 return <div role="dialog" aria-modal="true" aria-label={goal.action?'Replay tático':'Replay de gol'} className="phase3-replay"><header className="phase3-replay-heading"><div><span className="phase3-onair">● REPLAY</span><b>{goal.action??'Gol'} {index+1}/{goals.length} · {goal.scorerName} {goal.minute}'</b><small>{goal.action??goal.finishType??'Tipo não registrado'}{finish?' · de '+footName(finish):''}{goal.assisterName?` · Assist.: ${goal.assisterName}`:''}</small></div><div className="text-lg font-black tabular-nums">{goal.scoreAfter.home} – {goal.scoreAfter.away}</div><button onClick={onClose}>{automatic?'Pular replay':'Fechar'}</button></header>
 <div className="phase3-replay-field">{camera==='3d'&&match.venue?<MatchVenue3D match={match} plan={match.venue} light={match.venueLight??'day'} playback={playback}
  view={view} quality={quality} playing={playing} selectedId="" onUnavailable={()=>{
   if(quality==='4k')setQuality('auto');
   else if(quality==='auto')setQuality('light');
   else {setFailed(true);setCamera('2d');}
  }}/>:<SpatialPitch match={match} playback={playback} homeColor={match.homeColor} awayColor={match.awayColor} userClubId={userClubId} ghosts={false} analysis={false} selectedId=""/>}</div>
 <footer className="phase3-replay-controls"><input type="range" min="0" max="100" step=".5" value={pct} aria-label="Progresso do replay" onChange={e=>seek(Number(e.target.value))}/><div>{match.venue&&!failed&&<button aria-pressed={camera==='3d'} onClick={()=>setCamera(camera==='3d'?'2d':'3d')}>{camera==='3d'?'Campo 2D':'Replay 3D'}</button>}
 {camera==='3d'&&match.venue&&<MatchQualityPicker quality={quality} onChange={setQuality}/>}
 {camera==='3d'&&match.venue&&<select aria-label="Câmera do replay 3D" value={view} onChange={e=>setView(e.target.value as MatchView)}>
  {Object.entries(cameraModes).map(([id,label])=><option key={id} value={id}>{label}</option>)}
 </select>}
 <button disabled={automatic||index===0} onClick={()=>onSelect(index-1)}>◀ Anterior</button><button onClick={toggle}>{playing?'Pausar':'▶ Reproduzir'}</button><button disabled={automatic||index+1>=goals.length} onClick={()=>onSelect(index+1)}>Próximo ▶</button><select aria-label="Velocidade do replay" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{[.5,.75,1].map(n=><option value={n} key={n}>{n}x</option>)}</select></div></footer></div>;
}
