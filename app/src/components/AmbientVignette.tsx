import React,{useEffect,useMemo,useRef} from 'react';
import {normalizeAvatarConfig} from '../engine/characterDNA';
import type {AvatarConfig} from '../engine/types';
import type {ClubBrandInfo} from '../engine/characterTextures';
import {buildCutsceneConfig,type CutsceneMode,type SceneContext} from '../engine/cutscene/scenes';
import {evaluateClipPose} from '../engine/cutscene/rig';
import {renderCutsceneFrame} from './CutsceneStage';
export interface AmbientVignetteProps{avatar:AvatarConfig;brand:ClubBrandInfo;coachName:string;mode:CutsceneMode;enabled?:boolean;blocked?:boolean;negativeMood?:boolean;}
// A decoration only: mount inside the desired menu corner, never in the modal queue.
export const AmbientVignette:React.FC<AmbientVignetteProps>=({avatar,brand,coachName,mode,enabled=true,blocked=false,negativeMood=false})=>{
 const ref=useRef<HTMLCanvasElement|null>(null);const dna=useMemo(()=>normalizeAvatarConfig(avatar),[avatar]);
 useEffect(()=>{const canvas=ref.current;if(!canvas||!enabled||blocked||mode==='desligadas')return;const ctx=canvas.getContext('2d');if(!ctx)return;const mq=window.matchMedia('(prefers-reduced-motion: reduce)');let timer=0,raf=0,lastInput=performance.now(),lastAction=-Infinity,seq=0,visible=true,disposed=false;const hide=()=>{canvas.style.opacity='0';cancelAnimationFrame(raf);raf=0;};
 const stop=()=>{clearTimeout(timer);hide();};
 const schedule=()=>{clearTimeout(timer);if(disposed||!visible||document.hidden||mq.matches)return;const wait=Math.max(100,15000-(performance.now()-lastInput),45000-(performance.now()-lastAction));timer=window.setTimeout(start,wait);};
 const start=()=>{if(disposed||!visible||document.hidden||mq.matches)return;const variants:NonNullable<SceneContext['vignette']>[]=['blink','wave','glance',negativeMood?'sigh':'blink'];const config=buildCutsceneConfig({id:'ambient_vignette',mode,seenCount:0,seasonYear:0,round:0,boardConfidence:50,saveId:'ambient',context:{vignette:variants[seq++%variants.length]}});if(!config)return;lastAction=performance.now();const began=lastAction;const w=320,h=180,dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 const frame=(now:number)=>{if(disposed||!visible||document.hidden||mq.matches){hide();return;}const ms=Math.min(config.durationMs,now-began);const p=evaluateClipPose('idle',ms/1000);ctx.setTransform(dpr,0,0,dpr,0,0);renderCutsceneFrame({ctx,w,h,config,clampedMs:ms,coachDNA:dna,coachName,coachPose:p,coachXNorm:.5,coachClip:'idle',presDNA:null,presPose:p,presXNorm:.65,presClip:'idle',brand});canvas.style.opacity=String(Math.min(1,ms/120,(config.durationMs-ms)/120));if(ms<config.durationMs)raf=requestAnimationFrame(frame);else{hide();schedule();}};raf=requestAnimationFrame(frame);};
 const activity=()=>{lastInput=performance.now();stop();schedule();};const visibility=()=>{lastInput=performance.now();stop();schedule();};const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility();});observer?.observe(canvas);const events=['pointerdown','pointermove','keydown','touchstart','wheel'];events.forEach(e=>window.addEventListener(e,activity,{passive:true}));document.addEventListener('visibilitychange',visibility);mq.addEventListener?.('change',visibility);schedule();return()=>{disposed=true;stop();observer?.disconnect();events.forEach(e=>window.removeEventListener(e,activity));document.removeEventListener('visibilitychange',visibility);mq.removeEventListener?.('change',visibility);};},[dna,brand,coachName,mode,enabled,blocked,negativeMood]);
 return <canvas ref={ref} aria-hidden="true" style={{display:'block',width:'100%',aspectRatio:'16 / 9',opacity:0,pointerEvents:'none',borderRadius:12}}/>;
};
