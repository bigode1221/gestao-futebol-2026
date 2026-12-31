import {sides,type Stand} from '../engine/venue/arena'
import type {StadiumProjectKey} from '../engine/clubCampus'
import {rainLayer,type Shower} from '../engine/venue/rain';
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
type Frame = { shower?:Shower; eye:V3; target:V3; fov:number; labels:Label[]; dynamic?:Float32Array; actors?:(frustum:Frustum)=>ActorFrame; ball?:V3; trail?:V3; cheer?:number; home?:string; away?:string };
type Dimensions = { width:number; height:number; ambientTime:number; time:number };
type ViewportProps = {
  quality?:MatchQuality;
  label:string; cameraFocus?:string; ultra?:boolean; light:CampusLight; world:Float32Array; revision:unknown; ambient?:boolean; clock?:React.RefObject<PitchPlayback|null>;
  frame:(dimensions:Dimensions)=>Frame; onSelect?:(id:string)=>void; onUnavailable:()=>void;
};
const sky = {day:'#b3cbc7', dusk:'#978d95', night:'#1c3041'};
export type MatchQuality='auto'|'4k'|'light';

export function MatchQualityPicker({quality,onChange}:{quality:MatchQuality;onChange:(q:MatchQuality)=>void}){
  return <select className="venue3d-camera" aria-label="Qualidade do estádio 3D" title="Qualidade do estádio 3D"
    value={quality} onChange={e=>onChange(e.target.value as MatchQuality)}>
    <option value="auto">Auto HD</option>
    <option value="4k">4K</option>
    <option value="light">Leve</option>
  </select>;
}

export function venueScale(w:number,h:number,ultra:boolean,limit:number,dpr:number){
  const long=Math.max(w,h),short=Math.min(w,h);
  const desired=ultra?Math.min(3840/long,2160/short):Math.min(Math.max(1,dpr),1920/long,1080/short);
  return Math.min(desired,limit/long);
}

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
    try{renderer=createVenueRenderer(el,props.ultra,!!props.quality&&props.quality!=='light');}catch(e){console.error(e);latest.current.onUnavailable();return;}
    let raf=0,dirty=true,failed=false,then=-100,scaling=1,width=1,height=1,lastRevision:unknown,lastClock=-1,lastFrames:PitchPlayback['frames']|undefined;
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
    let ambience=0,slowFrames=0,resolution=1,fastFrames=0;
    const size=()=>{
      const box=el.getBoundingClientRect();
      width=Math.max(1,box.width);height=Math.max(1,box.height);
      const dpr=window.devicePixelRatio||1;
      scaling=venueScale(width,height,!!props.ultra,renderer.maxDimension,props.quality==='light'?1:props.clock?Math.min(dpr,1.6):dpr);
      const w=Math.max(1,Math.round(width*scaling)),h=Math.max(1,Math.round(height*scaling));
      const sw=Math.max(1,Math.round(w*resolution)),sh=Math.max(1,Math.round(h*resolution));
      if(el.width===sw&&el.height===sh&&ink.width===w&&ink.height===h)return;
      if(el.width!==sw)el.width=sw;
      if(el.height!==sh)el.height=sh;
      if(ink.width!==w)ink.width=w;
      if(ink.height!==h)ink.height=h;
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
      // Quando a GPU fica ocupada, preserve o acesso aos controles e reduza
      // o movimento de fundo. A transmissão segue o relógio da partida.
      if(!p.clock&&now-then>260&&then>0&&now-then<3000)slowFrames++;
      const animate=!!p.ambient&&!reduce.matches&&(!!p.clock||(renderer.animatedCity&&slowFrames<3));
      if(document.hidden||now-then<(p.clock?30:120)||(!animate&&!dirty&&lastRevision===p.revision&&lastClock===cursor&&lastFrames===frames))return;
      // Só o mundo varia de resolução. A bola e os números continuam nítidos.
      if(p.quality==='auto'&&then>0&&!dirty&&animate){
        const dt=now-then;
        slowFrames=dt>53?slowFrames+1:0;
        fastFrames=dt<38?fastFrames+1:0;
        if((slowFrames>=8&&resolution>.65)||(fastFrames>=100&&resolution<1)){
          resolution=slowFrames>=8?Math.max(.65,resolution-.18):Math.min(1,resolution+.09);
          slowFrames=fastFrames=0;
          size();
        }
      }
      if(animate)ambience+=Math.min(90,Math.max(0,now-then))/1000;
      then=now;dirty=false;lastRevision=p.revision;lastClock=cursor;lastFrames=frames;
      try{
        const scene=p.frame({width,height,ambientTime:ambience,time:now/1000});
        const matrix=cameraMatrix(scene.eye,scene.target,width/height,scene.fov);
        const frustum=new Frustum(matrix);
        renderer.draw(frustum,p.world,scene.actors?.(frustum)??scene.dynamic??null,color(sky[p.light]),p.light==='night'?.91:p.light==='dusk'?.98:1.05,ambience,scene.cheer,scene.home,scene.away,height,p.light,scene.eye,scene.shower?.ground);
        labels.setTransform(scaling,0,0,scaling,0,0);
        labels.clearRect(0,0,width,height);
        if(scene.shower)rainLayer(labels,matrix,width,height,scene.shower,p.quality??'auto',p.light==='night');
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
          // Em telas baixas, a barra de instalações já mostra o nível de cada prédio.
          const compact=p.cameraFocus!==undefined&&height<350;
          const detail=compact?undefined:marker.detail;
          labels.font=compact?'750 10px system-ui':'750 12px system-ui';
          const span=Math.max(labels.measureText(marker.text).width, detail?48:0)+(compact?12:18);
          const h=detail?33:compact?18:16;
          const x=Math.min(width-span/2-1,Math.max(span/2+1,marker.x));
          const options=compact?[0,-22,22,-44,44,-66,66]:detail?[0,-30,30,-51,51]:[0,-17,17,-34];
          const topLimit=compact?6:detail?32:0,bottomLimit=marker.detail?39:0;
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
          labels.fillStyle='#fff';labels.fillText(marker.text,x,y-(detail?6:0));
          if(detail){labels.font='600 10px system-ui';labels.fillStyle=marker.tone??'#c8e4e2';labels.fillText(detail,x,y+7);}
        }
        hits.current=nextHits;
      }catch(e){console.error(e);
        failed=true;
        cancelAnimationFrame(raf);
        latest.current.onUnavailable();
      }
    };
    raf=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener('resize',size);el.removeEventListener('webglcontextlost',lost);renderer.dispose();};
  },[props.ultra,props.quality]);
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

export function CampusVenue3D({ultra=false,photo=false,project,preview,plan,light,matchday,angle,zoom,selected,onSelect,onUnavailable}:{
  ultra?:boolean;photo?:boolean;project?:StadiumProjectKey|null;preview?:boolean;plan:VenuePlan;light:CampusLight;matchday:boolean;angle:number;zoom:number;selected:FacilityKey|null;
  onSelect:(id:FacilityKey)=>void;onUnavailable:()=>void;
}){
  const side=sides.indexOf(project as Stand)
  const ghost=preview&&side>=0?sides[side]:undefined
  const world=useMemo(()=>{try{return venueMesh(plan,light,matchday?72:0,false,{ghost});}catch(e){console.error(e);return null;}},[plan,light,matchday,ghost]);
  const points=useMemo(()=>venuePoints(plan),[plan]);
  useEffect(()=>{if(!world)onUnavailable();},[world,onUnavailable]);
  if(!world)return null;
  return <VenueViewport key={ultra?"4k":"auto"} label="Complexo esportivo em 3D" cameraFocus={selected??'overview'} light={light} world={world} ultra={ultra} ambient={!ultra&&!photo&&!selected}
    revision={`${plan.id}/${world.length}/${light}/${matchday}/${angle}/${zoom}/${selected}/${project}/${preview}/${photo}/${JSON.stringify(plan)}`}
    frame={({width,height,ambientTime})=>{
      const street=new Mesh();
      cityMotion(street,ambientTime,light);
      const markers:Label[]=selected||photo?[]:points.map(p=>({
          key:p.key,at:p.at,text:({training:'CT',youthAcademy:'Base',hospital:'Médico',scoutingLab:'Olheiros'} as Partial<Record<FacilityKey,string>>)[p.key]??p.name,detail:p.progress.remaining?'Em obra':`Nível ${p.progress.level}`,
          tone:p.progress.remaining?'#ffd58a':undefined,select:true,
        }));
      const aspect=width/height
      const target=venueFocus(selected), orbit=[-.25,.24,.69][angle]??0
      const stand=selected==='stadium'?121:selected?49:172
      const ratio=selected?1.36:1.89
      const distance=stand*[1.19,1,.81][zoom]*Math.min(2.3,Math.max(1,ratio/aspect))
      if(!selected){
        target[0]=42;target[1]=2;target[2]=-5.5
        // No retrato, enquadre o campus pelo eixo mais longo.
        if(aspect<.9){
          const d=182*[1.1,1,.86][zoom]*Math.max(1,.65/aspect)
          const a=[1.48,1.73,2.02][angle]
          return {eye:[42+Math.sin(a)*d,1.25*d,-5.5+Math.cos(a)*d],target,
            fov:Math.max(49,Math.min(75,32/aspect)),dynamic:street.floats(),home:plan.primary,labels:markers}
        }
      }
      let eye:V3=[target[0]+Math.sin(orbit)*distance,target[1]+distance*(selected&&selected!=='stadium'?.7:.94),target[2]+Math.cos(orbit)*distance]
      let fov=selected?46:40
      if(selected==='training'){
        const t=[.26,-.14,-.34][angle],d=[52,42,28][zoom]*Math.max(1,1.34/aspect)
        target[0]=97.3;target[1]=3.35;target[2]=-60
        eye=[97.3+t*d,3.35+d*.28,-60-d];fov=40
      }
      if(side>=0){
        const dx=[0,1,0,-1][side],dz=[-1,0,1,0][side]
        const turn=[-.215,.03,.31][angle]
        const d=(side%2?58:74)*[1.13,1,.8][zoom]
        const r=(side%2?60:42)
        target[0]=dx*r;target[1]=10.6;target[2]=dz*r
        eye=[dx*(r-d)-dz*d*turn,9.4+angle*1.3,dz*(r-d)+dx*d*turn]
        fov=Math.min(80,Math.max(39,70/aspect))
      }
      return {
        eye,target,fov,dynamic:street.floats(),home:plan.primary,
        labels:markers,
      };
    }} onSelect={id=>onSelect(id as FacilityKey)} onUnavailable={onUnavailable}/>;
}

export function MatchVenue3D({clean,celebration,match,plan,light,playback,view,selectedId,onSelect,onUnavailable,quality='auto',playing=true}:{
  clean?:boolean;quality?:MatchQuality;playing?:boolean;
  celebration?:React.RefObject<GoalRun|null>;match:LiveMatchState;plan:VenuePlan;light:CampusLight;playback:React.RefObject<PitchPlayback|null>;
  view:MatchView;selectedId:string;onSelect?:(id:string)=>void;onUnavailable:()=>void;
}){
  const squad=useMemo(()=>new MatchActors(),[]);
  const reaction=useRef({at:0,level:0});
  const tracking=useRef<Tracking|null>(null);
  const score=useRef({home:match.homeGoals,away:match.awayGoals,start:-10,side:0});
  const attendance=match.matchConditions?.occupancy??Math.round((match.attendance??0)/Math.max(1,plan.capacity)*100);
  const detailed=quality!=='light';
  const world=useMemo(()=>{try{return venueMesh(plan,light,attendance,true,detailed?{}:undefined);}catch{return null;}},[plan,light,attendance,detailed]);
  useEffect(()=>{if(!world)onUnavailable();},[world,onUnavailable]);
  const {homePlayers,awayPlayers}=match;
  const looks=useMemo(()=>matchLooks({homePlayers,awayPlayers}),[homePlayers,awayPlayers]);
  const home=color(match.homeColor),away=color(match.awayColor);
  const revision=useMemo(()=>({match,view,selectedId,world}),[match,view,selectedId,world]);
  if(!world)return null;
  return <VenueViewport key={quality} label="Campo do jogo em 3D" world={world} light={light} ambient={playing} clock={playback} revision={revision}
    quality={quality} ultra={quality==='4k'}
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
      const shower={ground:scene.ground,time:ambientTime,people:scene.people,ball:scene.ball,moving:scene.moving};
      if(shot)return {...shot,labels:[],actors,shower,
        cheer:run.goal.teamSide==='home'?1:-1,home:plan.primary,away:match.awayColor};
      const key=scene.carrier||selectedId;
      const tv=view==='tv'?broadcastCamera(scene.ball,width/height,time,tracking.current,scene.danger,
        scene.command?{cue:scene.command,official:scene.people.find(p=>p.id==='referee')}:undefined):null;
      tracking.current=tv?.state??null;
      const opposite=view==='opposite';
      const follow=view!=='arena', close=view==='close'||opposite;
      const actionX=follow?scene.ball[0]*(close?1:.81):0;
      const actionZ=follow?scene.ball[2]*(close?1:.60):0;
      const target:V3=[actionX,close?Math.max(.85,scene.ball[1]*.65):0,actionZ];
      const narrow=Math.max(1,1.24/(width/height));
      // A câmera próxima mantém o lado da transmissão ao cruzar a lateral.
      const sideDistance=Math.min(13*narrow,40-(opposite?-actionZ:actionZ));
      const eye:V3=close?[Math.min(55,actionX+6),Math.hypot(7.5*narrow,13*narrow-sideDistance),actionZ+(opposite?-sideDistance:sideDistance)]:follow?[Math.min(54,actionX+17),26*narrow,Math.min(47,actionZ+38*narrow)]:[8,88*narrow,62*narrow];
      return {
        target:tv?.target??target,eye:tv?.eye??eye,ball:scene.ball,trail:scene.trail,fov:tv?.fov??(follow&&!close?48:49),
        actors,shower,
        cheer,home:plan.primary,away:match.awayColor,
        labels:clean?[]:[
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
