import { showBadge } from '../engine/badgeLinks';
import React, {useId, useState, useMemo, useContext, useRef, useEffect} from 'react';
import type {Club, FacilityKey} from '../engine/types';
import {FACILITY_DEFS} from '../engine/facilities';
import {projectState, stadiumCapacity, type StadiumProjectKey} from '../engine/clubCampus';

type P=[number,number,number?];
type Lot={key:Exclude<FacilityKey,'stadium'>;x:number;y:number;w:number;d:number;name:string;sign:string};
const lots:Lot[]=[
 {key:'training',x:474,y:30,w:190,d:195,name:'CT profissional',sign:'CT'},
 {key:'youthAcademy',x:680,y:30,w:190,d:195,name:'Categorias de base',sign:'BASE'},
 {key:'gym',x:474,y:240,w:190,d:102,name:'Academia',sign:'FISIO'},
 {key:'hospital',x:680,y:240,w:190,d:102,name:'Hospital',sign:'MED'},
 {key:'scoutingLab',x:474,y:357,w:190,d:98,name:'Análise e scout',sign:'SCOUT'},
 {key:'psychology',x:680,y:357,w:190,d:98,name:'Psicologia',sign:'PSICO'},
];
// Orthographic oblique camera: three angles in the same visible quadrant.
// Reproject world geometry, not the already flattened SVG. No animation loop.
export type CampusAngle=0|1|2;
export type CampusZoom=0|1|2;
const angles=[8,20,32] as const;
type Projection=(p:P)=>[number,number];
export function campusProjection(angle:CampusAngle):Projection {
 const a=angles[angle]*Math.PI/180, c=Math.cos(a), q=Math.sin(a);
 return ([x,y,z=0])=>[490+.96*(c*(x-460)-q*(y-245)),235+.67*(q*(x-460)+c*(y-245))-.90*z];
}
const ProjectionContext=React.createContext<Projection>(campusProjection(0));
const useProjection=()=>useContext(ProjectionContext);
const LightingContext=React.createContext(false);
const poly=(p:P[],pt:Projection)=>p.map(v=>pt(v).map(n=>n.toFixed(2)).join(',')).join(' ');
type ViewRect={x:number;y:number;w:number;h:number};
export function campusViewRect(angle:CampusAngle,zoom:CampusZoom,aspect:number,focus?:FacilityKey|null,immersive=false):ViewRect{
 const pt=campusProjection(angle);
 const ratio=clamp(Number.isFinite(aspect)&&aspect>0?aspect:1.7,.5,4);
 if(focus){
  const lot=focus==='stadium'?{x:22,y:52,w:414,d:385}:lots.find(l=>l.key===focus);
  if(lot){
   // Fit all four corners including roof/crane height before a bounded close-up.
   const points=[...plane(lot.x,lot.y,lot.w,lot.d),...plane(lot.x,lot.y,lot.w,lot.d,focus==='stadium'?75:67)].map(pt);
   const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
   const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
   const margin=[1.48,1.30,1.16][zoom];
   const h=Math.max((bottom-top)*margin,(right-left)*margin/ratio),w=h*ratio;
   return {x:(left+right-w)/2,y:(top+bottom-h)/2,w,h};
  }
 }
 if(immersive){
  // A tighter whole-campus overview. Unlike cropping the image, fit the
  // projected site corners and elevation with a small city margin.
  const points=[...plane(0,0,920,490),...plane(28,40,405,365,65)].map(pt);
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const margin=[1.23,1.12,1.045][zoom];
  const h=Math.max((bottom-top)*margin,(right-left)*margin/ratio),w=h*ratio;
  return {x:(left+right-w)/2,y:(top+bottom-h)/2,w,h};
 }
 const points=plane(0,0,920,490).map(pt);
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const w0=Math.max(...xs)-Math.min(...xs)+210,h0=Math.max(...ys)-Math.min(...ys)+174;
 const z=[1,1.10,1.20][zoom];
 const h=Math.max(h0,w0/ratio)/z,w=h*ratio;
 return {x:490-w/2,y:222-h/2,w,h};
}
const hash=(str:string)=>{let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);return h>>>0;};
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const safeColor=(s:string,f:string)=>/^#[0-9a-f]{6}$/i.test(s)?s:f;
function tint(c:string,n:number){return '#'+[1,3,5].map(i=>Math.round(clamp(parseInt(c.slice(i,i+2),16)+n,0,255)).toString(16).padStart(2,'0')).join('');}
function plane(x:number,y:number,w:number,d:number,z=0):P[]{return [[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]];}
function Face({p,fill,stroke,sw=.65}:{p:P[];fill:string;stroke?:string;sw?:number}){return <polygon points={poly(p,useProjection())} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round"/>;}
function Ground({x,y,w,d,z=0,fill,stroke}:{x:number;y:number;w:number;d:number;z?:number;fill:string;stroke?:string}){return <Face p={plane(x,y,w,d,z)} fill={fill} stroke={stroke}/>;}
function Line({p,color,width=1,dash}:{p:P[];color:string;width?:number;dash?:string}){return <polyline points={poly(p,useProjection())} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round"/>;}
function Block({x,y,w,d,h,z=0,top,front,side}:{x:number;y:number;w:number;d:number;h:number;z?:number;top:string;front:string;side:string}){return <g><Face p={[[x,y,z],[x,y+d,z],[x,y+d,z+h],[x,y,z+h]]} fill={side}/><Face p={[[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]]} fill={front}/><Ground x={x} y={y} w={w} d={d} z={z+h} fill={top}/><Line p={[[x,y,z+h],[x,y+d,z+h],[x+w,y+d,z+h]]} color={tint(top,-22)} width={.6}/></g>;}
function Shadow({x,y,w,d,h}:{x:number;y:number;w:number;d:number;h:number}){return <g opacity=".22"><Ground x={x+7} y={y+8} w={w+h*.25} d={d+h*.16} fill="#172b25"/></g>;}
function Tree({x,y,size=1,night=false,variant=0}:{x:number;y:number;size?:number;night?:boolean;variant?:number}){
 const pt=useProjection(); const [a,b]=pt([x,y]);const colors=night?['#243f39','#36594a','#486b54']:variant%9===7?['#715260','#a57280','#c69a9a']:variant%3===0?['#365b3b','#547b47','#769557']:variant%3===1?['#426345','#63864c','#8ca268']:['#365b48','#4b7858','#71956e'];
 return <g transform={`translate(${a} ${b}) scale(${size})`}><ellipse cx="8" cy="3" rx="15" ry="5.5" fill="#17291f" opacity=".25"/><path d="M0 1V-14M0 -7L-5 -13M0 -9L5 -16" stroke="#6c5b44" strokeWidth="2.6"/>{variant%7===6?<g><path d="M0 -6Q3 -20 2 -32" stroke="#8b7552" strokeWidth="3" fill="none"/>{seq(5).map(i=><path key={i} d="M2 -32Q-15 -40 -20 -24Q-6 -32 2 -32" fill={colors[i%3]} transform={`rotate(${i*54-80} 2 -32)`}/>)}</g>:variant%5===4?<g><path d="M0 -10Q-13 -22 0 -34Q13 -22 0 -10Z" fill={colors[0]}/><path d="M0 -34Q-10 -21 -1 -12Q6 -21 0 -34Z" fill={colors[1]}/></g>:<g><path d="M-12 -9Q-22 -16 -11 -24Q-11 -34 0 -30Q12 -36 17 -24Q24 -16 12 -9Q4 -3 -12 -9Z" fill={colors[0]}/><path d="M-13 -13Q-19 -22 -8 -25Q-2 -35 8 -27Q17 -28 16 -20Q12 -11 2 -13Q-5 -7 -13 -13Z" fill={colors[1]}/><path d="M-9 -21Q-6 -29 2 -27Q9 -26 8 -20Q0 -16 -9 -21Z" fill={colors[2]}/></g>}</g>;
}
// The surrounding city is fictional and deterministic per city. No map data or external assets.
function UrbanRoad({x,y,w,d,night}:{x:number;y:number;w:number;d:number;night:boolean}){
 const horizontal=w>d;const kerb=night?'#61706d':'#b8b6a7';const asphalt=night?'#333f47':'#666f72';
 return <g><Ground x={x} y={y} w={w} d={d} fill={kerb}/><Ground x={x+(horizontal?0:4)} y={y+(horizontal?4:0)} w={w-(horizontal?0:8)} d={d-(horizontal?8:0)} fill={asphalt}/><Line p={horizontal?[[x,y+d/2],[x+w,y+d/2]]:[[x+w/2,y],[x+w/2,y+d]]} color={night?'#a5a79b':'#d9d7c3'} dash="9 10" width={.85}/></g>;
}
// Seven silhouettes/material systems; geometry is projected in world coordinates.
function CityBuilding({x,y,w,d,floors,style,night,seed}:{x:number;y:number;w:number;d:number;floors:number;style:number;night:boolean;seed:number}){
 const pt=useProjection(),h=7+floors*9,kind=style%7;const colors=['#cab9a0','#aabcc1','#ddd1bb','#b79d88','#a2b5ab','#c9c2b8','#c9a39a'];const wall=night?'#53636b':colors[seed%colors.length];const side=tint(wall,-29),roof=night?'#657379':tint(wall,16);const glass=night?'#40535d':kind===3?'#6d9ca8':'#637c82';
 const windows:Record<string,string>={};const pane=(points:P[],fill:string)=>{windows[fill]=(windows[fill]??'')+'M'+poly(points,pt).replaceAll(' ','L')+'Z';};
 const cols=Math.max(2,Math.floor(w/(kind===3?9:kind===4?17:12)));
 for(let f=0;f<floors;f++){const z=5+f*9;for(let i=0;i<cols;i++){const xx=x+4+i*(w-8)/cols;const ww=(w-8)/cols-(kind===3?1:3);pane([[xx,y+d+.15,z],[xx+ww,y+d+.15,z],[xx+ww,y+d+.15,z+(kind===3?8:kind===4&&f===0?7:5)],[xx,y+d+.15,z+(kind===3?8:kind===4&&f===0?7:5)]],night&&(seed+i+f*7)%5<2?'#ddbd81':glass);}
 for(let i=0;i<Math.max(1,Math.floor(d/14));i++){const yy=y+4+i*14;pane([[x-.1,yy,z],[x-.1,yy+7,z],[x-.1,yy+7,z+5],[x-.1,yy,z+5]],night&&(seed+i+f)%5===0?'#e1bc82':tint(glass,-12));}}
 const pitched=kind===0||kind===6;const ridge=kind===6?7:12;const tile=night?'#655956':seed%2?'#a46d50':'#8b8070';
 return <g data-building-style={kind}><Shadow x={x} y={y} w={w} d={d} h={h}/><Block x={x} y={y} w={w} d={d} h={h} top={roof} front={kind===3?tint(wall,-9):wall} side={side}/>{Object.entries(windows).map(([fill,path])=><path key={fill} d={path} fill={fill}/>)}
 {pitched?<g><Face p={[[x-2,y+d+2,h],[x+w+2,y+d+2,h],[x+w/2,y+d+2,h+ridge]]} fill={tint(wall,-8)}/><Face p={[[x-2,y-2,h],[x+w/2,y-2,h+ridge],[x+w/2,y+d+2,h+ridge],[x-2,y+d+2,h]]} fill={tint(tile,-14)}/><Face p={[[x+w/2,y-2,h+ridge],[x+w+2,y-2,h],[x+w+2,y+d+2,h],[x+w/2,y+d+2,h+ridge]]} fill={tint(tile,14)}/><Line p={[[x+w/2,y-2,h+ridge],[x+w/2,y+d+2,h+ridge]]} color={tint(tile,-18)} width={1}/>{kind===6&&<Block x={x+w*.68} y={y+6} w={5} d={6} z={h+2} h={9} top="#9a8e7a" front="#806c60" side="#6e5a50"/>}</g>:<g><Block x={x+2} y={y+2} w={w-4} d={d-4} z={h} h={2} top={tint(roof,-9)} front={tint(wall,8)} side={side}/>{kind===2?<Block x={x+w*.18} y={y+d*.12} w={w*.64} d={d*.57} z={h+2} h={10+seed%9} top={roof} front={wall} side={side}/>:kind===3?<Ground x={x+5} y={y+5} w={w-10} d={d-10} z={h+2.1} fill={tint(glass,-5)}/>:<Block x={x+w*.65} y={y+d*.24} w={w*.19} d={d*.28} z={h+2} h={4} top={tint(roof,10)} front={side} side={tint(side,-15)}/>}</g>}
 {kind===1&&seq(Math.max(0,floors-1)).map(i=><Block key={i} x={x+3} y={y+d-.1} w={w-6} d={3} h={1.2} z={10+i*9} top={roof} front={tint(wall,12)} side={side}/>)}
 {kind===4&&<><Block x={x-1} y={y+d} w={w+2} d={5} z={8} h={2} top="#d4d1be" front={night?'#725f54':'#a16c49'} side="#827468"/><Face p={[[x+5,y+d+.2,11],[x+w-5,y+d+.2,11],[x+w-5,y+d+.2,15],[x+5,y+d+.2,15]]} fill={night?'#9d865c':'#466d75'}/></>}
 {kind===5&&<Face p={[[x+w*.36,y+d+.2,0],[x+w*.64,y+d+.2,0],[x+w*.64,y+d+.2,h],[x+w*.36,y+d+.2,h]]} fill={tint(wall,-21)}/>}
 </g>;
}
// Surround the campus with multiple complete blocks, not just a single row of houses.
// Lots are stable by city and world coordinate; only visible lots are mounted.
type UrbanLot={x:number;y:number;w:number;d:number;seed:number;front:boolean};
function urbanLots(city:string):UrbanLot[]{
 const seed=hash(city), out:UrbanLot[]=[];
 const add=(x:number,y:number,front:boolean)=>out.push({x,y,w:112,d:82,seed:hash(`${seed}:${x}:${y}`),front});
 for(let y=-632;y<=-132;y+=100)for(let x=-694;x<=1610;x+=128)add(x,y,false);
 for(let y=526;y<=1226;y+=100)for(let x=-694;x<=1610;x+=128)add(x,y,true);
 for(let y=-32;y<468;y+=100){for(let x=-666;x<=-154;x+=128)add(x,y,false);for(let x=958;x<=1726;x+=128)add(x,y,false);}
 return out;
}
// Stable neighborhood zoning: a mix of residential, commercial, recreational and service blocks.
export function urbanParcelKind(seed:number,front:boolean,y:number){
 const k=seed%100;return k<11?'park':k<19?'court':k<28?'market':k<34?'service':k<40?'parking':k<59?'houses':k<78?'apartments':!front&&y<0?'offices':'townhouses';
}
function UrbanParcel({lot,night}:{lot:UrbanLot;night:boolean}){
 const {x,y,w,d,seed:k,front}=lot;const green=night?'#40574b':'#82966e',paving=night?'#68716e':'#bdb9aa',asphalt=night?'#39474b':'#737b7b';
 const kind=urbanParcelKind(k,front,y),tall=!front&&y<0;const f=tall?3+k%5:2+k%3;const jitter=(k>>>5)%8;
 const building=(xx:number,yy:number,ww:number,dd:number,floors:number,style:number,seed=k)=><CityBuilding x={x+xx} y={y+yy} w={ww} d={dd} floors={floors} style={style} night={night} seed={seed}/>;
 const parking=(xx:number,yy:number,ww:number,dd:number)=><g><Ground x={x+xx} y={y+yy} w={ww} d={dd} fill={asphalt}/>{seq(Math.floor(ww/16)).map(i=><g key={i}><Line p={[[x+xx+i*16,y+yy],[x+xx+i*16,y+yy+dd]]} color="#c6cbc0" width={.7}/>{(k+i*3)%5<2&&<CityCar x={x+xx+i*16+1} y={y+yy+3} color={['#9baab0','#b4a99b','#824b47'][i%3]}/>}</g>)}</g>;
 return <g data-urban-parcel={kind}>
 <Line p={[[x,y+d+9],[x+w,y+d+9]]} color={night?"#929e96":"#c5c5b9"} dash="5 9" width={.65}/><Line p={[[x+w+8,y],[x+w+8,y+d]]} color={night?"#929e96":"#c5c5b9"} dash="5 9" width={.65}/><Ground x={x} y={y} w={w} d={d} fill={paving}/><Ground x={x+4} y={y+4} w={w-8} d={d-8} fill={green}/>
 {kind==='park'?<g><Ground x={x+9} y={y+10} w={w-18} d={d-20} fill={green}/><Line p={[[x+10,y+66],[x+42,y+45],[x+65,y+29],[x+101,y+12]]} width={6} color={paving}/><Ground x={x+52} y={y+40} w={25} d={20} fill={paving}/><Ground x={x+58} y={y+44} w={13} d={12} fill={night?'#456c76':'#78aeb6'}/>{seq(7).map(i=><Tree key={i} x={x+12+(i*37+k)%88} y={y+13+(i*19+k)%54} size={.6+(i%3)*.12} night={night} variant={k+i}/>)}</g>:
 kind==='court'?<g><Ground x={x+9} y={y+9} w={w-18} d={d-18} fill={night?'#4f6463':'#a0a9a1'}/><Ground x={x+14} y={y+13} w={84} d={48} fill={night?'#526d6c':'#648e8c'}/><Line p={[...plane(x+18,y+17,76,40),[x+18,y+17]]} color="#e0dfce"/><Line p={[[x+56,y+17],[x+56,y+57]]} color="#e0dfce"/><Fence x={x+12} y={y+12} w={88} d={52} night={night}/><Tree x={x+15} y={y+69} size={.65} night={night} variant={k}/></g>:
 kind==='market'?<g>{building(9,9,94,39,1,4)}{parking(9,53,94,18)}<Tree x={x+103} y={y+74} size={.55} night={night} variant={k}/></g>:
 kind==='service'?<g>{building(12,10,42,25,1,5)}<Ground x={x+57} y={y+15} w={46} d={54} fill={asphalt}/><Block x={x+61} y={y+20} w={38} d={28} z={12} h={2} top={night?'#89968b':'#d4d4c8'} front="#a97848" side="#757e73"/>{[65,94].map(v=><Line key={v} p={[[x+v,y+39,0],[x+v,y+39,12]]} color="#727f76" width={2}/>)}<CityCar x={x+69} y={y+53} color="#b2b8ae"/><Tree x={x+18} y={y+64} night={night} size={.75} variant={k}/></g>:
 kind==='parking'?<g>{parking(10,11,92,24)}{parking(10,49,92,22)}<Ground x={x+10} y={y+36} w={92} d={12} fill={asphalt}/><Tree x={x+6} y={y+75} night={night} size={.55} variant={k}/></g>:
 kind==='offices'?<g>{building(13+jitter,9,68,46,f+1,3)}{building(84,19,19,28,2,5,k>>>4)}<Ground x={x+15} y={y+61} w={73} d={13} fill={paving}/><Tree x={x+96} y={y+67} night={night} size={.6} variant={k}/></g>:
 kind==='apartments'?<g>{building(10,10,62,37,f, k%2?1:2)}{building(77,18+jitter,25,32,Math.max(1,f-2),5,k>>>3)}<Ground x={x+13} y={y+58} w={63} d={13} fill={paving}/><Tree x={x+86} y={y+66} size={.85} night={night} variant={k}/></g>:
 kind==='houses'?<g>{building(10,13+jitter,28,29,1,0)}{building(43,8,25,33,1+k%2,6,k>>>4)}{building(76,17,25,29,1, k%2?0:6,k>>>7)}{seq(3).map(i=><Tree key={i} x={x+19+i*35} y={y+63} size={.65+(i%2)*.15} night={night} variant={k+i}/>)}</g>:
 <g>{building(8,8,47,46,2,5)}{building(61,12+jitter,41,33,2,1,k>>>3)}<Ground x={x+12} y={y+59} w={88} d={13} fill={paving}/><Tree x={x+81} y={y+65} size={.75} night={night} variant={k}/></g>}
 <Tree x={x+7} y={y+72} size={.48} night={night} variant={k+1}/><Tree x={x+w-8} y={y+72} size={.57} night={night} variant={k+2}/></g>;
}
const CityDistrict=React.memo(function CityDistrict({city,night,front,view}:{city:string;night:boolean;front:boolean;view:ViewRect}){
 const pt=useProjection();const tiles=useMemo(()=>urbanLots(city),[city]);
 const visible=tiles.filter(l=>{if(l.front!==front)return false;const p=plane(l.x,l.y,l.w,l.d).map(pt),xs=p.map(v=>v[0]),ys=p.map(v=>v[1]);return Math.max(...xs)>view.x-35&&Math.min(...xs)<view.x+view.w+35&&Math.max(...ys)>view.y-20&&Math.min(...ys)-80<view.y+view.h+20;}).sort((a,b)=>pt([a.x+a.w,a.y+a.d])[1]-pt([b.x+b.w,b.y+b.d])[1]);
 return <g pointerEvents="none" data-city={city} data-district={front?'front':'back'}>{visible.map(l=><UrbanParcel key={`${l.x}:${l.y}`} lot={l} night={night}/>)}</g>;
});
function CityCar({x,y,color}:{x:number;y:number;color:string}){return <g><Shadow x={x} y={y} w={17} d={7} h={3}/><Block x={x} y={y} w={17} d={7} h={2.5} top={color} front={tint(color,-33)} side={tint(color,-40)}/><Block x={x+5} y={y+.6} w={7} d={5.8} z={2.5} h={2} top="#697f83" front="#3f535e" side="#415159"/></g>;}
function Crossing({x,y,night}:{x:number;y:number;night:boolean}){return <g>{seq(6).map(i=><Ground key={i} x={x+i*3.4} y={y} w={1.8} d={22} fill={night?'#a6aea3':'#e2dfd3'}/>)}</g>;}
function CityForecourt({city,night,view,matchday=false}:{city:string;night:boolean;view:ViewRect;matchday?:boolean}){return <g pointerEvents="none"><UrbanRoad x={-740} y={489} w={2500} d={37} night={night}/><Crossing x={440} y={497} night={night}/><Crossing x={-36} y={497} night={night}/><Crossing x={935} y={497} night={night}/>{(matchday?[48,138,266,354,575,669,783,872]:[70,266,575,783]).map((x,i)=><CityCar key={i} x={x} y={i%2?512:497} color={['#a6b2b3','#4c5a61','#b4a99b','#9c5150'][i%4]}/>)}<CityDistrict city={city} night={night} view={view} front/></g>;}
function Garden({x,y,w,d,night,seed=0}:{x:number;y:number;w:number;d:number;night:boolean;seed?:number}){return <g pointerEvents="none"><Ground x={x} y={y} w={w} d={d} fill={night?'#41594a':'#879c6e'} stroke={night?'#596961':'#b9bba0'}/>{seq(Math.max(1,Math.floor(w/22))).map(i=><Tree key={i} x={x+10+i*22} y={y+d*.65} size={.45+(i+seed)%3*.08} variant={i+seed} night={night}/> )}</g>;}
function Badge({club,x,y,size,id,custom}:{club:Club;x:number;y:number;size:number;id:string;custom:boolean}){return <g transform={`translate(${x-size/2} ${y-size/2}) scale(${size/48})`}>{custom&&club.customBadgeUrl?<image {...{referrerPolicy:"no-referrer"}} href={club.customBadgeUrl} width="48" height="48" preserveAspectRatio="xMidYMid meet"/>:<use href={`#${id}-badge`}/>}</g>;}
function BadgeDef({club,id,primary,secondary}:{club:Club;id:string;primary:string;secondary:string}){const circle=club.badgeStyle==='circle';const outline=circle?'M24 4a20 20 0 1 0 0 40a20 20 0 1 0 0 -40':'M8 6H40V24C40 35 31 42 24 45C17 42 8 35 8 24Z';return <><clipPath id={`${id}-clip`}><path d={outline}/></clipPath><g id={`${id}-badge`}><g clipPath={`url(#${id}-clip)`}><rect width="48" height="48" fill={primary}/>{club.badgeStyle==='stripes'&&<path d="M14 0H20V48H14ZM28 0H34V48H28Z" fill={secondary}/>}{club.badgeStyle==='diagonal'&&<path d="M0 38L38 0H48V10L10 48H0Z" fill={secondary}/>}{club.badgeStyle==='chevron'&&<path d="M0 18L24 32L48 18V27L24 41L0 27Z" fill={secondary}/>}{circle&&<circle cx="24" cy="24" r="14" fill="none" stroke={secondary} strokeWidth="2.5"/>}<rect y="16" width="48" height="15" fill="#111827" opacity=".68"/></g><path d={outline} fill="none" stroke="#e5e7eb" strokeWidth="1.8"/><text x="24" y="27.5" fill="#fff" textAnchor="middle" fontSize="11.5" fontWeight="800">{club.shortName.slice(0,3)}</text></g></>;}
function Pitch({x,y,w,d,quality=1,night=false,small=false,lighting=0}:{x:number;y:number;w:number;d:number;quality?:number;night?:boolean;small?:boolean;lighting?:number}){const grass=night?tint('#365b47',Math.round(lighting*11)):['#68844c','#5c884a','#518747','#4b8846'][clamp(quality,0,3)];const ink=night?tint('#a0baa0',lighting*14):'#e3e9d7';const a=w*.045,b=d*.055;const X=x+a,Y=y+b,W=w-2*a,D=d-2*b;return <g><Ground x={x} y={y} w={w} d={d} fill={grass}/>{seq(10).map(i=><Ground key={i} x={x+i*w/10} y={y} w={w/10} d={d} fill={i%2?tint(grass,7):tint(grass,-4)}/>)}<Line p={[...plane(X,Y,W,D),[X,Y]]} color={ink} width={small?.8:1.25}/><Line p={[[X+W/2,Y],[X+W/2,Y+D]]} color={ink}/><Line p={seq(33).map(i=>[X+W/2+Math.cos(i*Math.PI/16)*D*.145,Y+D/2+Math.sin(i*Math.PI/16)*D*.145])} color={ink}/>{[0,1].map(i=>{const xx=i?X+W:X,dir=i?-1:1;return <g key={i}><Line p={[[xx,Y+D*.19],[xx+dir*W*.16,Y+D*.19],[xx+dir*W*.16,Y+D*.81],[xx,Y+D*.81]]} color={ink}/><Line p={[[xx,Y+D*.36],[xx+dir*W*.055,Y+D*.36],[xx+dir*W*.055,Y+D*.64],[xx,Y+D*.64]]} color={ink}/><Line p={[[xx,Y+D*.44,0],[xx,Y+D*.44,small?3:7],[xx,Y+D*.56,small?3:7],[xx,Y+D*.56,0]]} color="#f0eee4" width={small?.7:1.5}/><Line p={[[xx-dir*4,Y+D*.44],[xx-dir*4,Y+D*.44,small?3:7],[xx,Y+D*.44,small?3:7]]} color="#b9c7c0" width={.7}/></g>;})}</g>;}
function Fence({x,y,w,d,night}:{x:number;y:number;w:number;d:number;night:boolean}){return <g opacity=".8">{[0,1].map(side=><Line key={side} p={[[x,y+side*d,5],[x+w,y+side*d,5]]} color={night?'#607a74':'#647b70'} width={.9}/>)}{seq(Math.ceil(w/18)+1).map(i=><Line key={i} p={[[x+i*w/Math.ceil(w/18),y,0],[x+i*w/Math.ceil(w/18),y,8]]} color="#65796e" width={.8}/>)}</g>;}
function Light({x,y,level,night}:{x:number;y:number;level:number;night:boolean}){const pt=useProjection();const dusk=useContext(LightingContext);const lit=night||dusk;const h=25+level*8;const [a,b]=pt([x,y,h]);return <g><Block x={x-3} y={y-3} w={6} d={6} h={3} top="#b4b8ad" front="#7b8780" side="#62766d"/><Line p={[[x,y,2],[x,y,h]]} color="#70817e" width={2+level*.25}/><rect x={a-6-level*2} y={b-4} width={12+level*4} height="7" rx="1" fill="#596a68"/>{seq(level+2).map(i=><rect key={i} x={a-5-level*2+i*4} y={b-2.5} width="3" height="4" fill={lit?'#fff3c1':'#dbe2db'}/>)}{lit&&<ellipse cx={a} cy={b} rx={15+level*3} ry={8+level} fill="#fff3b5" opacity=".1"/>}</g>;}
function Flag({x,y,primary,secondary}:{x:number;y:number;primary:string;secondary:string}){return <g><Line p={[[x,y,0],[x,y,23]]} color="#b8c0b9" width={1.1}/><Face p={[[x,y,23],[x+12,y,22],[x+12,y,13],[x,y,14]]} fill={primary}/><Face p={[[x,y,14],[x+12,y,13],[x+12,y,16],[x,y,17]]} fill={secondary}/></g>;}
function Crane({x,y}:{x:number;y:number}){return <g><Ground x={x-6} y={y-6} w={12} d={12} fill="#9b8d70"/><Line p={[[x,y,0],[x,y,51],[x+34,y,51]]} color="#e3ad43" width={2.4}/><Line p={[[x,y,32],[x+22,y,51],[x-12,y,51],[x,y,32]]} color="#bd8537"/><Line p={[[x+29,y,51],[x+29,y,28]]} color="#54544b" width={.8}/><Block x={x-12} y={y-3} w={9} d={6} z={48} h={5} top="#c9a35e" front="#9c7d4b" side="#81643e"/></g>;}
function Building({x,y,w,d,lv,primary,secondary,night,sign,club,id,custom}:{x:number;y:number;w:number;d:number;lv:number;primary:string;secondary:string;night:boolean;sign:string;club:Club;id:string;custom:boolean}){const pt=useProjection();const h=13+lv*4+(sign==='MED'?3:sign==='FISIO'?5:sign==='BASE'?2:sign==='PSICO'?-3:0);const roof=night?'#748684':'#d1d5cb';const front=night?'#485957':lv<=2?'#b0afa2':'#bfc4b9';const side=night?'#394947':'#939d95';const glass=night?'#d9ac68':'#526d73';const n=Math.max(3,Math.floor(w/15));const [bx,by]=pt([x+w*.83,y+d,h*.58]);const [tx,ty]=pt([x+w*.39,y+d,h*.79]);return <g><Shadow x={x} y={y} w={w} d={d} h={h}/><Block x={x} y={y} w={w} d={d} h={h} top={roof} front={front} side={side}/><Face p={[[x,y+d+.03,h-4],[x+w,y+d+.03,h-4],[x+w,y+d+.03,h],[x,y+d+.03,h]]} fill={primary}/><Face p={[[x,y+d+.05,0],[x+5,y+d+.05,0],[x+5,y+d+.05,h-4],[x,y+d+.05,h-4]]} fill={secondary}/>{seq(n).map(i=>{const xx=x+7+i*(w-14)/n;return <Face key={i} p={[[xx,y+d+.1,3],[xx+(w-14)/n-2,y+d+.1,3],[xx+(w-14)/n-2,y+d+.1,h-8],[xx,y+d+.1,h-8]]} fill={glass} stroke={tint(front,-30)} sw={.5}/>;})}<Block x={x+2} y={y+d-3} w={w-4} d={6} z={h-4} h={2} top={tint(roof,12)} front={secondary} side={side}/>{lv>=2&&<Block x={x+w*.73} y={y+5} w={w*.15} d={d*.18} z={h} h={2.5} top={tint(roof,9)} front={tint(front,-10)} side={side}/>} {lv>=3&&<Block x={x+7} y={y+6} w={w*.42} d={d*.42} h={5+lv} z={h} top={tint(roof,10)} front={front} side={side}/>}{lv>=4&&seq(3).map(i=><Ground key={i} x={x+w*.55+i*w*.12} y={y+7} w={w*.10} d={d*.4} z={h+.1} fill="#456574" stroke="#8b9da2"/>)}{sign==='MED'&&<g transform={`translate(${tx-24} ${ty-1})`}><rect x="-4" y="-4" width="8" height="8" rx="1" fill="#f3f1e7"/><path d="M-2.8 0H2.8M0 -2.8V2.8" stroke="#ad403d" strokeWidth="1.8"/></g>}{sign==='SCOUT'&&lv>=2&&<g><Line p={[[x+w*.78,y+d*.3,h],[x+w*.78,y+d*.3,h+12+lv]]} color="#697a77" width={1.2}/><Line p={[[x+w*.78-5,y+d*.3,h+10+lv],[x+w*.78+5,y+d*.3,h+10+lv]]} color="#697a77" width={1.4}/></g>}{sign==='FISIO'&&lv>=3&&<Block x={x+w*.65} y={y+3} w={w*.29} d={d*.25} h={4} z={h} top="#9bb5ba" front="#728d92" side="#617a7b"/>}{sign==='PSICO'&&lv>=2&&<g><Ground x={x+4} y={y+d+1} w={w-8} d={5} fill="#81946c"/><Ground x={x+w*.4} y={y+d+2} w={w*.2} d={4} fill="#c5c4b4"/></g>}<rect x={tx-14} y={ty-4} width="28" height="8" rx="1" fill={secondary} opacity=".94"/><text x={tx} y={ty+2.3} fontSize="5.9" fontWeight="700" fill="#fff" textAnchor="middle">{sign}</text><Badge club={club} x={bx} y={by} size={12+lv} id={id} custom={custom}/></g>;}
function Tag({x,y,label,active,building,onSelect,immersive=false}:{x:number;y:number;label:string;active:boolean;building:boolean;onSelect?:()=>void;immersive?:boolean}){
 const pt=useProjection(),[a,b]=pt([x,y]);
 if(!immersive)return <g pointerEvents="none"><rect x={a-57} y={b-7} width="114" height="14" rx="4" fill={active?'#f0e2b5':'#172a2e'} opacity=".96" stroke={active?'#fff1c8':'#63746b'} strokeWidth=".6"/><text x={a} y={b+2.8} textAnchor="middle" fontSize="8" fontWeight="700" fill={active?'#25332d':'#e9eee7'}>{label}{building?' • OBRA':''}</text></g>;
 const w=Math.max(92,label.length*5.8+23+(building?31:0));
 return <g aria-hidden="true" onClick={onSelect} style={{cursor:'pointer'}} pointerEvents="all">
  <rect x={a-w/2-5} y={b-20} width={w+10} height="40" fill="transparent"/>
  {active&&<path d={`M ${a-5} ${b-13} L ${a} ${b-20} L ${a+5} ${b-13} Z`} fill="#ffe7a3"/>}
  <rect x={a-w/2} y={b-11} width={w} height="22" rx="11" fill={active?'#f9e4a9':'#112b2b'} stroke={active?'#fff5d7':'#88ad9e'} strokeWidth={active?1.7:1} opacity=".97"/>
  <text x={a} y={b+3.4} textAnchor="middle" fontSize="10.2" fontWeight="700" fill={active?'#203028':'#f2f7ee'}>{label}{building?' · OBRA':''}</text>
 </g>;
}
function Stadium({club,primary,secondary,night,id,custom}:{club:Club;primary:string;secondary:string;night:boolean;id:string;custom:boolean}){
 const pt=useProjection();
 const sl=clamp(club.facilities.stadium.level,1,5),roof=projectState(club,'roof').level,lighting=projectState(club,'lighting').level,hosp=projectState(club,'hospitality').level;
 const signature=hash(club.id||club.stadium),style=signature%3;const x=95,y=139,w=263,d=171;const grass=projectState(club,'pitch').level;
 const large=sl>=3;const cladding=style===0?'#b8c0c1':style===1?'#b9afa0':'#9daeb0';
 const sides:StadiumProjectKey[]=['north','east','west','south'];
 const rows=(k:StadiumProjectKey)=>2+sl*2+projectState(club,k).level*2+(style===1&&(k==='north'||k==='south')?1:0);
 const material=night?'#72817d':cladding;
 function ring(k:StadiumProjectKey){const n=rows(k),step=2.65,hh=1.65;const isH=k==='north'||k==='south';const side=k==='north'||k==='west'?-1:1;const base=k==='north'?y:k==='south'?y+d:k==='west'?x:x+w;return <g key={k}>
 {seq(n).map(i=>{const j=(k==='south'||k==='east')?i:n-1-i;const zz=4+j*hh;const off=side*(j*step+5);const rx=isH?x-6:base+off-(side<0?step:0);const ry=isH?base+off-(side<0?step:0):y;const rw=isH?w+12:step,rd=isH?step:d;return <g key={i}><Block x={rx} y={ry} w={rw} d={rd} h={zz} z={0} top={style===1?(j%4===0?primary:secondary):style===2?(j<Math.ceil(n*.5)?primary:secondary):j%3===0?secondary:primary} front={tint(material,-20)} side={tint(material,-34)}/>{seq(isH?9:6).map(a=><Ground key={a} x={isH?rx+rw*(a+.5)/9:rx} y={isH?ry:ry+rd*(a+.5)/6} w={isH?2.5:rw} d={isH?rd:2.5} z={zz+.05} fill={material}/>)}</g>;})}
 </g>;}
 function corner(k1:StadiumProjectKey,k2:StadiumProjectKey,cx:number,cy:number,a0:number){
   if(!large||style===1)return null;
   const n=Math.min(rows(k1),rows(k2));const angle=(i:number)=>a0+i*Math.PI/8;
   const arc=(radius:number,z:number,i:number):P=>[cx+Math.cos(angle(i))*radius,cy+Math.sin(angle(i))*radius,z];
   return <g>{seq(n).map(i=>{const j=n-1-i,r=5+j*2.65,z=4+j*1.65;return <g key={j}>{seq(4).map(a=><g key={a}><Face p={[arc(r+2.65,z,a),arc(r+2.65,z,a+1),arc(r,z,a+1),arc(r,z,a)]} fill={style===2&&j<n/2?primary:j%3===0?secondary:primary} stroke={material} sw={.28}/><Face p={[arc(r,z,a),arc(r,z,a+1),arc(r,Math.max(0,z-1.65),a+1),arc(r,Math.max(0,z-1.65),a)]} fill={tint(material,-25)}/></g>)}</g>;})}</g>;
 }
 function canopy(k:StadiumProjectKey){const n=rows(k),z=9+n*1.65+sl*1.5;const depth=roof?8+roof*5:sl>=3?(style===0?10:style===1&&k!=='north'?0:7):0;if(!depth)return null;const outer=n*2.65+5;const horizontal=k==='north'||k==='south';const rx=horizontal?x-7:k==='west'?x-outer-3:x+w+outer-depth;const ry=horizontal?(k==='north'?y-outer-3:y+d+outer-depth):y;const rw=horizontal?w+14:depth,rd=horizontal?depth:d;return <g>{seq(horizontal?7:5).map(i=>{const xx=horizontal?rx+rw*(i+.5)/7:rx+rw*.5;const yy=horizontal?ry+rd*.5:ry+rd*(i+.5)/5;return <Line key={i} p={[[xx,yy,0],[xx,yy,z]]} color="#899791" width={1.5}/>;})}<Block x={rx} y={ry} w={rw} d={rd} z={z} h={2.4} top={night?'#9caea9':'#d8ddd5'} front={primary} side={secondary}/>{seq(horizontal?12:8).map(i=><Line key={i} p={horizontal?[[rx+i*rw/12,ry,z+2.5],[rx+i*rw/12,ry+rd,z+2.5]]:[[rx,ry+i*rd/8,z+2.5],[rx+rw,ry+i*rd/8,z+2.5]]} color="#9ea9a5" width={.65}/>)}</g>;}
 const frontY=y+d+rows('south')*2.65+8;const [bx,by]=pt([x+w*.5,frontY+7,11+sl*2]);
 return <g><Ground x={31} y={62} w={401} d={332} fill={night?'#5b6c66':'#b8b8a7'}/><Ground x={42} y={73} w={379} d={310} fill={night?'#435954':'#b3b5a6'}/><Ground x={158} y={374} w={138} d={57} fill={night?'#65706a':'#d2cbbb'}/><Garden x={56} y={398} w={90} d={27} seed={style} night={night}/><Garden x={309} y={398} w={96} d={27} seed={style+1} night={night}/><Garden x={45} y={66} w={376} d={13} seed={style} night={night}/><Shadow x={x-30} y={y-35} w={w+65} d={d+75} h={30}/><Ground x={x-8} y={y-8} w={w+16} d={d+16} fill="#77887a"/><Pitch x={x} y={y} w={w} d={d} quality={grass} night={night} lighting={1+lighting}/>{corner('north','west',x,y,Math.PI)}{corner('north','east',x+w,y,-Math.PI/2)}{ring('north')}{canopy('north')}{ring('east')}{canopy('east')}{ring('west')}{canopy('west')}{corner('south','west',x,y+d,Math.PI/2)}{corner('south','east',x+w,y+d,0)}{ring('south')}{canopy('south')}
 <Block x={x-6} y={frontY} w={w+12} d={7} h={9+sl*2} top={material} front={night?'#52615c':'#a7afa5'} side="#6f8277"/>{seq(12).map(i=><Face key={i} p={[[x+i*w/12,frontY+7.1,1],[x+i*w/12+13,frontY+7.1,1],[x+i*w/12+13,frontY+7.1,7+sl],[x+i*w/12,frontY+7.1,7+sl]]} fill={night?'#c8a370':'#4f6468'}/>)}<Face p={[[x-6,frontY+7.2,8+sl*2],[x+w+6,frontY+7.2,8+sl*2],[x+w+6,frontY+7.2,10+sl*2],[x-6,frontY+7.2,10+sl*2]]} fill={primary}/>
 {hosp>0&&<g><Block x={x+w*.23} y={frontY-3} w={w*.54} d={10} h={6+hosp*4} z={9+sl*2} top={material} front={night?'#c3aa78':'#54717a'} side="#657b79"/>{seq(8).map(i=><Line key={i} p={[[x+w*.23+i*w*.54/8,frontY+7.1,9+sl*2],[x+w*.23+i*w*.54/8,frontY+7.1,15+sl*2+hosp*4]]} color="#a7b4ac" width={1}/>)}</g>}
 {large&&<g>{seq(10).map(i=>{const xx=x-5+i*(w+10)/10;return <Face key={i} p={[[xx,frontY+7.35,1],[xx+3+(style===0?2:0),frontY+7.35,1],[xx+(style===2?9:3),frontY+7.35,8+sl*2],[xx+(style===2?5:0),frontY+7.35,8+sl*2]]} fill={i%3===0?primary:material}/>;})}</g>}
 <Block x={x+w*.35} y={frontY+5} w={w*.30} d={9} h={7+sl*2} top={material} front={secondary} side={tint(material,-25)}/><Face p={[[x+w*.40,frontY+14.1,1],[x+w*.60,frontY+14.1,1],[x+w*.60,frontY+14.1,6+sl],[x+w*.40,frontY+14.1,6+sl]]} fill={night?'#d5b17c':'#536f77'}/><Line p={[[x+w*.5,frontY+14.2,1],[x+w*.5,frontY+14.2,6+sl]]} color={material}/>
 <Badge club={club} x={bx-1.2} y={by+3} size={20+sl*2} id={id} custom={custom}/>
 {[[50,94],[405,94],[50,366],[405,366]].map(([a,b],i)=><Light key={i} x={a} y={b} level={lighting} night={night}/>)}
 {sides.map((k,i)=>projectState(club,k).remaining>0?<Crane key={k} x={i===0?215:i===1?414:i===2?40:240} y={i===0?86:i===3?386:220}/>:null)}
 {(['roof','pitch','lighting','hospitality'] as const).map((k,i)=>projectState(club,k).remaining>0?<g key={k}><Ground x={72+i*77} y={396} w={45} d={9} fill="#dfad4b"/><Line p={[[73+i*77,396,0],[114+i*77,405,0]]} color="#684c2b" width={1.6}/></g>:null)}
 {club.facilities.stadium.upgradingRoundsLeft>0&&<Crane x={34} y={385}/>}
 <Flag x={130} y={395} primary={primary} secondary={secondary}/><Flag x={335} y={395} primary={primary} secondary={secondary}/>
 </g>;
}
export const CampusAerial=React.memo(function CampusAerial({club,selected,night,dusk=false,matchday=false,onSelect,close=false,angle=0,zoom,onRotate,focus=null,immersive=false}:{club:Club;selected:FacilityKey|null;night:boolean;dusk?:boolean;matchday?:boolean;onSelect:(k:FacilityKey)=>void;close?:boolean;angle?:CampusAngle;zoom?:CampusZoom;onRotate?:(delta:number)=>void;focus?:FacilityKey|null;immersive?:boolean}){
 const svgRef=useRef<SVGSVGElement>(null),[aspect,setAspect]=useState(1740/1020);
 const drag=useRef<{id:number;x:number;y:number;moved:boolean}|null>(null),suppress=useRef(false);
 useEffect(()=>{const el=svgRef.current;if(!el||typeof ResizeObserver==='undefined')return;const measure=()=>{const {width,height}=el.getBoundingClientRect();if(width>0&&height>0)setAspect(width/height);};measure();const ro=new ResizeObserver(measure);ro.observe(el);return()=>ro.disconnect();},[]);
 const pt=useMemo(()=>campusProjection(angle),[angle]);const view=useMemo(()=>campusViewRect(angle,zoom??(close?1:0),aspect,focus,immersive),[angle,zoom,close,aspect,focus,immersive]);

 const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');const primary=safeColor(club.primaryColor,'#b33a37'),secondary=safeColor(club.secondaryColor,'#27343a');
 const [failed,setFailed]=useState('');const custom=showBadge(club.customBadgeUrl)&&failed!==club.customBadgeUrl;
 const ground=night?'#29463e':'#78905f';const road=night?'#333e43':'#646d6c';
 const hit=(k:FacilityKey)=>({role:'button',tabIndex:0,'aria-label':FACILITY_DEFS[k].name,'aria-pressed':selected===k,onClick:()=>onSelect(k),onKeyDown:(e:React.KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(k);}}});
 return <ProjectionContext.Provider value={pt}><LightingContext.Provider value={dusk}><svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio="xMidYMid slice" className="w-full h-full block" style={{touchAction:onRotate?'none':'auto',background:night?'#333f47':'#666f72'}} data-campus-light={night?'night':dusk?'dusk':'day'} data-matchday={matchday} data-camera-angle={angle} data-camera-focus={focus??"overview"} data-camera-zoom={zoom??(close?1:0)} aria-label="Complexo esportivo em perspectiva aérea oblíqua" onErrorCapture={()=>setFailed(club.customBadgeUrl??'')}
 onPointerDown={e=>{suppress.current=false;if(onRotate&&e.isPrimary&&e.button===0)drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};}}
 onPointerMove={e=>{const d=drag.current;if(d&&d.id===e.pointerId&&Math.abs(e.clientX-d.x)>22&&Math.abs(e.clientX-d.x)>Math.abs(e.clientY-d.y)){d.moved=true;e.currentTarget.setPointerCapture?.(e.pointerId);}}}
 onPointerUp={e=>{const d=drag.current;drag.current=null;if(d?.id===e.pointerId&&d.moved){suppress.current=true;const dx=e.clientX-d.x;if(Math.abs(dx)>28)onRotate?.(dx>0?-1:1);}}}
 onPointerCancel={()=>{drag.current=null;suppress.current=false;}} onClickCapture={e=>{if(suppress.current&&e.detail!==0){e.stopPropagation();e.preventDefault();suppress.current=false;}}}>
 <defs><BadgeDef club={club} id={id} primary={primary} secondary={secondary}/></defs>
 <rect x={view.x-20} y={view.y-20} width={view.w+40} height={view.h+40} fill={night?'#333f47':'#666f72'}/>
 <CityDistrict city={club.city||club.name} night={night} front={false} view={view}/>
 <UrbanRoad x={-740} y={-32} w={2500} d={30} night={night}/><UrbanRoad x={-42} y={-32} w={34} d={521} night={night}/><UrbanRoad x={920} y={-32} w={34} d={521} night={night}/><Ground x={4} y={2} w={910} d={488} fill={ground}/>
 {seq(50).map(i=><Ground key={i} x={9+(i*139)%882} y={8+(i*71)%464} w={8+i%12} d={4+i%7} fill={tint(ground,i%2?4:-5)}/>)}
 <Ground x={0} y={464} w={920} d={26} fill={road}/><Ground x={439} y={8} w={27} d={456} fill={road}/><Ground x={466} y={227} w={417} d={10} fill={road}/><Ground x={466} y={345} w={417} d={9} fill={road}/><Line p={[[0,477],[920,477]]} color="#c0c3b7" dash="11 12" width={.9}/><Line p={[[452,8],[452,464]]} color="#c0c3b7" dash="9 13" width={.9}/>
 {seq(22).map(i=><Tree key={i} x={18+i*41} y={14} size={.65+(i%3)*.08} variant={i} night={night}/>)}
 <g {...hit('stadium')} data-stadium-style={hash(club.id||club.stadium)%3} style={{cursor:'pointer'}}><Stadium club={club} primary={primary} secondary={secondary} night={night} id={id} custom={custom}/></g>
 {lots.map(b=>{const st=club.facilities[b.key];const lv=clamp(st.level,1,5);const pitch=b.key==='training'||b.key==='youthAcademy';const bw=b.w*(.58+lv*.075);const bx=b.x+(b.w-bw)/2;const by=pitch?b.y+b.d-38:b.y+24-lv*2;const bd=pitch?24+lv*1.8:34+lv*4;return <g key={b.key} {...hit(b.key)} style={{cursor:'pointer'}}><Ground x={b.x} y={b.y} w={b.w} d={b.d} fill={night?'#476159':'#9ba98b'} stroke={selected===b.key?'#e6d59b':tint(ground,-15)}/><Ground x={b.x+5} y={b.y+6} w={b.w-10} d={b.d-12} fill={night?'#53675f':'#b6b8a7'}/><Garden x={b.x+7} y={b.y+b.d-16} w={b.w-14} d={11} night={night} seed={hash(b.key)%7}/>
 {pitch&&<g>{seq(lv>=4?2:1).map(i=>{const ww=lv>=4?82:148;return <g key={i}><Pitch x={b.x+9+i*88} y={b.y+10} w={ww} d={108+lv*2} quality={Math.min(3,lv-1)} night={night} lighting={lv>=3?2:lv>=2?1:0} small/><Fence x={b.x+8+i*88} y={b.y+9} w={ww+2} d={110+lv*2} night={night}/></g>;})}{lv>=2&&<Light x={b.x+13} y={b.y+17} level={Math.min(2,lv-2)} night={night}/>}{lv>=3&&<Light x={b.x+b.w-12} y={b.y+118} level={1} night={night}/>}</g>}
 <Building x={bx} y={by} w={bw} d={bd} lv={lv} primary={primary} secondary={secondary} night={night} sign={b.sign} club={club} id={id} custom={custom}/>
 {lv>=2&&<Tree x={b.x+11} y={b.y+b.d-14} size={.54+lv*.04} night={night}/>}{lv>=3&&<Tree x={b.x+b.w-12} y={b.y+b.d-14} size={.6} night={night}/>}{st.upgradingRoundsLeft>0&&<Crane x={b.x+b.w-12} y={b.y+15}/>}
 </g>;})}
 <Garden x={10} y={431} w={404} d={9} night={night} seed={3}/>
 {seq(9).map(i=><g key={i}><Ground x={21+i*42} y={441} w={31} d={14} fill="#737b72"/><Line p={[[21+i*42,441],[21+i*42,455],[52+i*42,455]]} color="#b5bbb0" width={.7}/>{(matchday||i%3!==1)&&<Block x={28+i*42} y={443} w={15} d={8} h={3} top={['#a6b2b3','#4c5a61','#b4a99b'][i%3]} front="#485552" side="#56625e"/>}</g>)}
 <Block x={416} y={459} w={72} d={10} h={16} top={night?'#7c8d87':'#c9cfc4'} front={secondary} side={primary}/>{(()=>{const [a,b]=pt([452,469,10]);return <Badge club={club} x={a} y={b} size={17} id={id} custom={custom}/>;})()}
 <Line p={[[0,460,5],[416,460,5]]} color={secondary} width={2.5}/><Line p={[[488,460,5],[914,460,5]]} color={primary} width={2.5}/>
 <CityForecourt city={club.city||club.name} night={night} view={view} matchday={matchday}/>{dusk&&<rect pointerEvents="none" x={view.x} y={view.y} width={view.w} height={view.h} fill="#c67c48" opacity=".15"/>}<Tag immersive={immersive} onSelect={()=>onSelect('stadium')} x={230} y={420} label={`Estádio · ${stadiumCapacity(club).toLocaleString('pt-BR')}`} active={selected==='stadium'} building={club.facilities.stadium.upgradingRoundsLeft>0||Object.values(club.campus??{}).some(p=>p.remaining>0)}/>
 {lots.map(b=><Tag key={b.key} immersive={immersive} onSelect={()=>onSelect(b.key)} x={b.x+b.w/2} y={b.y+b.d-3} label={`${b.name} · ${club.facilities[b.key].level}`} active={selected===b.key} building={club.facilities[b.key].upgradingRoundsLeft>0}/>)}
 {!immersive&&<g pointerEvents="none"><rect x={view.x+12} y={view.y+12} width="275" height="40" rx="5" fill="#152629" opacity=".94"/><text x={view.x+23} y={view.y+28} fontSize="13" fill="#f5f4ec" fontWeight="700">{club.name}</text><text x={view.x+23} y={view.y+42} fontSize="9" fill="#d0ddd2">{club.city} · {club.stadium}</text></g>}
 </svg></LightingContext.Provider></ProjectionContext.Provider>;
});
