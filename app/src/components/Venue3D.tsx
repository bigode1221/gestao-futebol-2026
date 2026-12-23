import { drawMatchBall } from '../engine/venue/ball';
import { crowdResponse, broadcastCamera, type Tracking, type MatchView } from '../engine/venue/broadcast';
import { coaches } from '../engine/venue/touchline';
import { flags } from '../engine/venue/supporters';
import { cityMotion } from '../engine/venue/city';
import { useEffect, useMemo, useRef } from 'react';
import type { LiveMatchState } from '../engine/matchEngine';
import type { CampusLight } from '../engine/fixtureTime';
import type { FacilityKey } from '../engine/types';
import { Frustum } from '../engine/venue/visibility';
import { celebrate, type ActorFrame, type GoalRun, MatchActors, matchLooks, readMatchScene } from '../engine/venue/actors';
import { cameraMatrix, color, Mesh, project, type V3 } from '../engine/venue/mesh';
import { createVenueRenderer } from '../engine/venue/renderer';
import { venueFocus, venueMesh, venuePoints, type VenuePlan } from '../engine/venue/model';
import type { PitchPlayback } from './SpatialPitch';

type Label = { key:string; at:V3; text:string; detail?:string; tone?:string; select?:boolean; shirt?:boolean };
type Frame = { eye:V3; target:V3; fov:number; labels:Label[]; dynamic?:Float32Array; actors?:(frustum:Frustum)=>ActorFrame; ball?:V3; trail?:V3; cheer?:number; home?:string; away?:string };
type Dimensions = { width:number; height:number; ambientTime:number; time:number };
type ViewportProps = {
  label:string; cameraFocus?:string; light:CampusLight; world:Float32Array; revision:unknown; ambient?:boolean; clock?:React.RefObject<PitchPlayback|null>;
  frame:(dimensions:Dimensions)=>Frame; onSelect?:(id:string)=>void; onUnavailable:()=>void;
};
const sky = {day:'#b3cbc7', dusk:'#978d95', night:'#1c3041'};
const DPR_LIMIT=1.35;

function VenueViewport(props:ViewportProps){
  const canvas=useRef<HTMLCanvasElement>(null), overlay=useRef<HTMLCanvasElement>(null);
  const hits=useRef<{key:string;x:number;y:number}[]>([]);
  const latest=useRef(props);latest.current=props;
  useEffect(()=>{
    const el=canvas.current, ink=overlay.current;
    if(!el||!ink)return;
    const labels=ink.getContext('2d');
    if(!labels){latest.current.onUnavailable();return;}
    let renderer:ReturnType<typeof createVenueRenderer>;
    try{renderer=createVenueRenderer(el);}catch{latest.current.onUnavailable();return;}
    let raf=0,dirty=true,failed=false,then=-100,scaling=1,width=1,height=1,lastRevision:unknown,lastClock=-1,lastFrames:PitchPlayback['frames']|undefined;
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
    let ambience=0;
    const size=()=>{
      const box=el.getBoundingClientRect();
      scaling=Math.min(DPR_LIMIT,window.devicePixelRatio||1);
      width=Math.max(1,box.width);height=Math.max(1,box.height);
      el.width=ink.width=Math.round(width*scaling);
      el.height=ink.height=Math.round(height*scaling);
      dirty=true;
    };
    const lost=(event:Event)=>{event.preventDefault();failed=true;latest.current.onUnavailable();};
    el.addEventListener('webglcontextlost',lost);
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(size):null;
    observer?.observe(el);
    window.addEventListener('resize',size);
    size();
    const draw=(now:number)=>{
      if(failed)return;
      raf=requestAnimationFrame(draw);
      const p=latest.current,cursor=p.clock?.current?.cursor??0,frames=p.clock?.current?.frames;
      const animate=!!p.ambient&&!reduce.matches;
      if(document.hidden||now-then<(p.clock?30:80)||(!animate&&!dirty&&lastRevision===p.revision&&lastClock===cursor&&lastFrames===frames))return;
      if(animate)ambience+=Math.min(90,Math.max(0,now-then))/1000;
      then=now;dirty=false;lastRevision=p.revision;lastClock=cursor;lastFrames=frames;
      try{
        const scene=p.frame({width,height,ambientTime:ambience,time:now/1000});
        const matrix=cameraMatrix(scene.eye,scene.target,width/height,scene.fov);
        const frustum=new Frustum(matrix);
        renderer.draw(frustum,p.world,scene.actors?.(frustum)??scene.dynamic??null,color(sky[p.light]),p.light==='night'?.91:p.light==='dusk'?.98:1.05,ambience,scene.cheer,scene.home,scene.away,height,p.light);
        labels.setTransform(scaling,0,0,scaling,0,0);
        labels.clearRect(0,0,width,height);
        if(scene.ball)drawMatchBall(labels,matrix,scene.ball,width,height,scene.fov,reduce.matches?undefined:scene.trail);
        const positions=scene.labels.flatMap(marker=>{
          const at=project(matrix,marker.at,width,height);
          return at?[{...at,...marker}]:[];
        }).sort((a,b)=>b.depth-a.depth);
        const nextHits:typeof hits.current=[];
        const occupied:Array<{left:number;top:number;right:number;bottom:number}>=[];
        labels.textAlign='center';labels.textBaseline='middle';
        for(const marker of positions){
          if(marker.x<5||marker.x>width-5||marker.y<11||marker.y>height-7)continue;
          if(!marker.text){
            if(marker.select)nextHits.push({key:marker.key,x:marker.x,y:marker.y});
            continue;
          }
          if(marker.shirt){
            const y=marker.y-11;
            if(y>8){
              labels.font='900 11px system-ui';
              labels.lineWidth=2.8;labels.lineJoin='round';labels.strokeStyle='#07121c';
              labels.strokeText(marker.text,marker.x,y);
              labels.fillStyle=marker.tone??'#fff';labels.fillText(marker.text,marker.x,y);
            }
            if(marker.select)nextHits.push({key:marker.key,x:marker.x,y:marker.y});
            continue;
          }
          labels.font='700 10px system-ui';
          const span=Math.max(labels.measureText(marker.text).width, marker.detail?44:0)+12;
          const h=marker.detail?27:16;
          const x=Math.min(width-span/2-1,Math.max(span/2+1,marker.x));
          const options=marker.detail?[0,-30,30,-51,51]:[0,-17,17,-34];
          const topLimit=marker.detail?32:0,bottomLimit=marker.detail?39:0;
          const y=options.map(offset=>marker.y+offset).find(trial=>{
            const top=trial-h/2,bottom=trial+h/2;
            return top>=topLimit&&bottom<=height-bottomLimit&&!occupied.some(rect=>
              rect.left<x+span/2+3&&rect.right>x-span/2-3&&rect.top<bottom+3&&rect.bottom>top-3);
          });
          if(y===undefined){
            if(marker.select)nextHits.push({key:marker.key,x:marker.x,y:marker.y});
            continue;
          }
          occupied.push({left:x-span/2,top:y-h/2,right:x+span/2,bottom:y+h/2});
          if(marker.select)nextHits.push({key:marker.key,x,y});
          if(Math.abs(y-marker.y)>8&&marker.detail){
            labels.strokeStyle='#a4c9c1';
            labels.lineWidth=.75;
            labels.beginPath();labels.moveTo(marker.x,marker.y);labels.lineTo(x,y);labels.stroke();
          }
          labels.fillStyle='#0a1922ed';
          labels.beginPath();
          if(typeof labels.roundRect==='function')labels.roundRect(x-span/2,y-h/2,span,h,5);
          else labels.rect(x-span/2,y-h/2,span,h);
          labels.fill();
          labels.strokeStyle=marker.tone??'#6d9899';labels.lineWidth=.8;labels.stroke();
          labels.fillStyle='#fff';labels.fillText(marker.text,x,y-(marker.detail?5:0));
          if(marker.detail){labels.font='600 9px system-ui';labels.fillStyle=marker.tone??'#c8e4e2';labels.fillText(marker.detail,x,y+6);}
        }
        hits.current=nextHits;
      }catch{
        failed=true;
        cancelAnimationFrame(raf);
        latest.current.onUnavailable();
      }
    };
    raf=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener('resize',size);el.removeEventListener('webglcontextlost',lost);renderer.dispose();};
  },[]);
  return <>
    <canvas ref={canvas} className="venue3d-world" aria-label={props.label} data-camera-focus={props.cameraFocus}
      onClick={props.onSelect?event=>{
        const rect=event.currentTarget.getBoundingClientRect();
        const x=event.clientX-rect.left,y=event.clientY-rect.top;
        let key='',distance=26;
        for(const target of hits.current){
          const gap=Math.hypot(target.x-x,target.y-y);
          if(gap<distance){distance=gap;key=target.key;}
        }
        if(key)props.onSelect?.(key);
      }:undefined}/>
    <canvas ref={overlay} className="venue3d-labels" aria-hidden="true"/>
  </>;
}

export function CampusVenue3D({plan,light,matchday,angle,zoom,selected,onSelect,onUnavailable}:{
  plan:VenuePlan;light:CampusLight;matchday:boolean;angle:number;zoom:number;selected:FacilityKey|null;
  onSelect:(id:FacilityKey)=>void;onUnavailable:()=>void;
}){
  const world=useMemo(()=>{try{return venueMesh(plan,light,matchday?72:0);}catch{return null;}},[plan,light,matchday]);
  const points=useMemo(()=>venuePoints(plan),[plan]);
  useEffect(()=>{if(!world)onUnavailable();},[world,onUnavailable]);
  if(!world)return null;
  return <VenueViewport label="Complexo esportivo em 3D" cameraFocus={selected??'overview'} light={light} world={world} ambient
    revision={`${plan.id}/${world.length}/${light}/${matchday}/${angle}/${zoom}/${selected}/${JSON.stringify(plan)}`}
    frame={({width,height,ambientTime})=>{
      const street=new Mesh();
      cityMotion(street,ambientTime,light);
      const target=venueFocus(selected), orbit=[-.33,.18,.63][angle]??.16;
      const stand=selected==='stadium'?137:selected?58:192;
      const distance=stand*[1.16,1,.87][zoom]*Math.max(1,1.46/(width/height));
      return {
        eye:[target[0]+Math.sin(orbit)*distance,target[1]+distance*.76,target[2]+Math.cos(orbit)*distance],
        target,fov:47,dynamic:street.floats(),home:plan.primary,
        labels:points.filter(p=>!selected||p.key===selected).map(p=>({
          key:p.key,at:p.at,text:selected?p.name:({training:'CT',youthAcademy:'Base',hospital:'Médico',scoutingLab:'Olheiros'} as Partial<Record<FacilityKey,string>>)[p.key]??p.name,detail:p.progress.remaining?'Em obra':`Nível ${p.progress.level}`,
          tone:p.progress.remaining?'#ffd58a':p.key===selected?'#8eeeaa':undefined,select:true,
        })),
      };
    }} onSelect={id=>onSelect(id as FacilityKey)} onUnavailable={onUnavailable}/>;
}

export function MatchVenue3D({celebration,match,plan,light,playback,view,selectedId,onSelect,onUnavailable}:{
  celebration?:React.RefObject<GoalRun|null>;match:LiveMatchState;plan:VenuePlan;light:CampusLight;playback:React.RefObject<PitchPlayback|null>;
  view:MatchView;selectedId:string;onSelect?:(id:string)=>void;onUnavailable:()=>void;
}){
  const squad=useMemo(()=>new MatchActors(),[]);
  const reaction=useRef({at:0,level:0});
  const tracking=useRef<Tracking|null>(null);
  const score=useRef({home:match.homeGoals,away:match.awayGoals,start:-10,side:0});
  const attendance=match.matchConditions?.occupancy??Math.round((match.attendance??0)/Math.max(1,plan.capacity)*100);
  const world=useMemo(()=>{try{return venueMesh(plan,light,attendance,true);}catch{return null;}},[plan,light,attendance]);
  useEffect(()=>{if(!world)onUnavailable();},[world,onUnavailable]);
  const {homePlayers,awayPlayers}=match;
  const looks=useMemo(()=>matchLooks({homePlayers,awayPlayers}),[homePlayers,awayPlayers]);
  const home=color(match.homeColor),away=color(match.awayColor);
  const revision=useMemo(()=>({match,view,selectedId,world}),[match,view,selectedId,world]);
  if(!world)return null;
  return <VenueViewport label="Campo do jogo em 3D" world={world} light={light} ambient clock={playback} revision={revision}
    frame={({width,height,ambientTime,time})=>{
      const last=score.current;
      if(match.homeGoals!==last.home||match.awayGoals!==last.away){
        last.side=match.homeGoals>last.home?1:match.awayGoals>last.away?-1:0;
        last.start=ambientTime;
        last.home=match.homeGoals;last.away=match.awayGoals;
      }
      const scene=readMatchScene(match,playback.current,looks);
      const level=crowdResponse(reaction.current.level,scene.danger,ambientTime-reaction.current.at);
      reaction.current={at:ambientTime,level};
      const cheer=ambientTime>0?last.side*Math.max(0,Math.min(1,(last.start+6-ambientTime)/2))||level:0;
      const run=celebration?.current;
      const shot=run&&celebrate(scene,run,width/height);
      if(shot||view!=='tv')tracking.current=null;
      const actors=(frustum:Frustum)=>{
        const extras=new Mesh();
        flags(extras,ambientTime,cheer,plan.primary,match.awayColor,attendance,frustum);
        if(!shot)coaches(extras,scene.ball,scene.time,home,away,frustum,light);
        return squad.prepare(scene,home,away,looks,extras,light,frustum,height);
      };
      if(shot)return {...shot,labels:[],actors,
        cheer:run.goal.teamSide==='home'?1:-1,home:plan.primary,away:match.awayColor};
      const key=scene.carrier||selectedId;
      const tv=view==='tv'?broadcastCamera(scene.ball,width/height,time,tracking.current,scene.danger):null;
      tracking.current=tv?.state??null;
      const opposite=view==='opposite';
      const follow=view!=='arena', close=view==='close'||opposite;
      const actionX=follow?scene.ball[0]*(close?1:.81):0;
      const actionZ=follow?scene.ball[2]*(close?1:.60):0;
      const target:V3=[actionX,close?Math.max(.85,scene.ball[1]*.65):0,actionZ];
      const narrow=Math.max(1,1.24/(width/height));
      // A câmera próxima mantém o lado da transmissão ao cruzar a lateral.
      const sideDistance=Math.min(13*narrow,40-(opposite?-actionZ:actionZ));
      const eye:V3=close?[Math.min(55,actionX+6),Math.hypot(7.5*narrow,13*narrow-sideDistance),actionZ+(opposite?-sideDistance:sideDistance)]:follow?[Math.min(56,actionX+17),26*narrow,Math.min(47,actionZ+38*narrow)]:[15,70*narrow,78*narrow];
      return {
        target:tv?.target??target,eye:tv?.eye??eye,ball:scene.ball,trail:scene.trail,fov:tv?.fov??(follow&&!close?48:49),
        actors,
        cheer,home:plan.primary,away:match.awayColor,
        labels:[
          ...scene.people.map(p=>({
            key:p.id, at:[p.x,(looks.get(p.id)?.stature??1.8)+.18+(p.jump??0),p.z] as V3,
            shirt:true,text:p.id===key&&p.number?String(p.number):'',
            tone:p.team==='official'?'#edef77':p.id===scene.carrier?'#f9ce6a':'#a4dade',
            select:p.team!=='official',
          })),
          { key:'var',at:[0,3.9,36.4],text:scene.reviewing?'VAR · revisão':'VAR',tone:scene.reviewing?'#ffcd67':'#8ba7af' },
        ],
      };
    }} onSelect={onSelect} onUnavailable={onUnavailable}/>;
}
