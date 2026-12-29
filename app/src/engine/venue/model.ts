import {accents} from './details'
import {gardens} from './gardens'
import {academy} from './training'
import {arena,type Stand} from './arena'
import { drawGoalNets, goalCanopy } from './net';
import { pressCrew } from './touchline';
import { banners, fans } from './supporters';
import { cityScenery, tree, ovalPlot } from './city';
import type { Club, FacilityKey } from '../types';
import { FACILITY_DEFS } from '../facilities';
import { PROJECTS, projectState, stadiumCapacity, type StadiumProjectKey } from '../clubCampus';
import type { CampusLight } from '../fixtureTime';
import { Mesh, color, tint, type RGB, type V3 } from './mesh';

import { BAR_CENTRE_Y, FIELD_LENGTH, FIELD_WIDTH, GOAL_WIDTH, LINE_WIDTH, POST_CENTRE, POST_RADIUS, TURF_Y } from './scale';
export { FIELD_LENGTH, FIELD_WIDTH } from './scale';
type Build = { level:number; remaining:number; progress:number };
export interface VenuePlan {
  id:string; name:string; primary:string; secondary:string; capacity:number;
  projects:Record<StadiumProjectKey,Build>;
  facilities:Record<FacilityKey,Build>;
}
export const sectors = ['north','south','west','east'] as const;
const index = (id:string) => [...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);
const progress = (remaining:number,total:number) => remaining>0?Math.max(0,Math.min(1,1-remaining/Math.max(1,total))):0;

export function venuePlan(club:Club):VenuePlan {
  const projects={} as VenuePlan['projects'];
  for(const key of Object.keys(PROJECTS) as StadiumProjectKey[]){
    const p=projectState(club,key),level=Math.max(0,Math.min(3,p.level));
    projects[key]={level,remaining:p.remaining,progress:progress(p.remaining,PROJECTS[key].rounds+level)};
  }
  const facilities={} as VenuePlan['facilities'];
  for(const key of Object.keys(FACILITY_DEFS) as FacilityKey[]){
    const s=club.facilities[key],level=Math.max(1,Math.min(5,s.level));
    facilities[key]={level,remaining:s.upgradingRoundsLeft,progress:progress(s.upgradingRoundsLeft,FACILITY_DEFS[key].buildRounds[level-1]??1)};
  }
  return {id:club.id,name:club.stadium,primary:club.primaryColor,secondary:club.secondaryColor,capacity:stadiumCapacity(club),projects,facilities};
}

const palette = (light:CampusLight) => ({
  ground:color(light==='night'?'#203833':light==='dusk'?'#596b54':'#718867'),
  pavement:color(light==='night'?'#354751':'#b2b9b3'),
  concrete:color(light==='night'?'#617b82':'#b6c3c2'),
  rail:color('#dde3db'),
  dark:color('#222f36'),
  window:color(light==='night'?'#c1a66c':'#5a8790'),
  roof:color(light==='night'?'#708b91':'#dbe8e4'),
  safety:color('#efa941'),
});
const corners = [[-1,-1],[1,-1],[-1,1],[1,1]] as const;
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));
const bannerHeight = 3;
const signs: {key:FacilityKey; name:string; at:V3; w:number; d:number; accent:string}[] = [
  {key:'training',name:'Centro de treino',at:[96,0,-42],w:40,d:25,accent:'#57b489'},
  {key:'youthAcademy',name:'Base',at:[146,0,-42],w:35,d:25,accent:'#8585d9'},
  {key:'gym',name:'Academia',at:[96,0,-3],w:39,d:23,accent:'#d8a455'},
  {key:'hospital',name:'Departamento médico',at:[146,0,-3],w:37,d:23,accent:'#c66d69'},
  {key:'scoutingLab',name:'Olheiros',at:[96,0,36],w:39,d:23,accent:'#6799c7'},
  {key:'psychology',name:'Psicologia',at:[146,0,36],w:37,d:23,accent:'#8b9ebd'},
];
export function venuePoints(plan:VenuePlan){
  return [
    {key:'stadium' as FacilityKey,name:'Estádio', at:[0,12,-29] as V3,progress:plan.facilities.stadium},
    ...signs.map(l=>({key:l.key,name:l.name,at:[l.at[0],buildingHeight(plan.facilities[l.key].level)+4,l.at[2]] as V3,progress:plan.facilities[l.key]})),
  ];
}
export function venueFocus(key:FacilityKey|null):V3{
  if(key==='stadium')return [0,4,0];
  const item=signs.find(s=>s.key===key);
  return item?[item.at[0],3,item.at[2]]:[48,0,-8];
}
function buildingHeight(level:number){return 4+Math.ceil(level/2)*3.5+(level>=4?2:0);}
function stripes(mesh:Mesh, x:number,z:number,w:number,d:number,light:CampusLight,grade:number,y=.04){
  const dark=light==='night'?color('#246638'):color('#357b39'), bright=light==='night'?color('#2e7841'):color('#418e43');
  for(let i=0;i<12;i++)mesh.flat(x+i*w/12,z,w/12,d,y,tint(i%2?dark:bright,1+grade*.026));
}
function line(mesh:Mesh,x:number,z:number,w:number,d:number,y=.065){
  mesh.flat(x,z,w,d,y,color('#dfeee4'));
}
function field(mesh:Mesh,plan:VenuePlan,light:CampusLight,live:boolean){
  const l=FIELD_LENGTH/2,d=FIELD_WIDTH/2,w=LINE_WIDTH;
  const white=color('#f0f5e9'),net=color('#a9bfb5'),paint=color('#e8f2e9');
  stripes(mesh,-l,-d,FIELD_LENGTH,FIELD_WIDTH,light,plan.projects.pitch.level,TURF_Y);
  function arc(x:number,z:number,r:number,start:number,end:number,steps:number,thickness=w){
    const at=(a:number,radius:number):V3=>[x+radius*Math.cos(a),.065,z+radius*Math.sin(a)];
    for(let i=0;i<steps;i++){
      const a=start+(end-start)*i/steps,b=start+(end-start)*(i+1)/steps;
      mesh.quad(at(a,r-thickness),at(b,r-thickness),at(b,r),at(a,r),paint,true);
    }
  }
  const spot=(x:number)=>arc(x,0,.11,0,2*Math.PI,16,.11);
  line(mesh,-w/2,-d,w,FIELD_WIDTH);
  arc(0,0,9.15,0,2*Math.PI,80);
  spot(0);
  for(const s of [-1,1]){
    // Dimensions include the line at the outside of each rectangle.
    line(mesh,s<0?-l:l-w,-d,w,FIELD_WIDTH);
    line(mesh,-l,s<0?-d:d-w,FIELD_LENGTH,w);
    for(const depth of [16.5,5.5]){
      const x=s<0?-l:l-depth,half=GOAL_WIDTH/2+depth;
      line(mesh,x,-half,depth,w);
      line(mesh,x,half-w,depth,w);
      line(mesh,s<0?x+depth-w:x,-half,w,half*2);
    }
    const mark=s*(l-11),towardCentre=s<0?0:Math.PI,angle=Math.acos((16.5-11)/9.15);
    spot(mark);
    arc(mark,0,9.15,towardCentre-angle,towardCentre+angle,24);
    const post=s*(l-POST_RADIUS),back=s*(l+2);
    for(const wing of [-1,1]){
      const x=s*l,z=wing*d,start=Math.atan2(-wing,-s)-Math.PI/4;
      arc(x,z,1,start,start+Math.PI/2,10);
      mesh.beam([x,TURF_Y,z],[x,TURF_Y+1.52,z],.025,paint);
      mesh.triangle([x,1.56,z],[x,1.21,z],[x+s*.46,1.39,z],color('#f3c649'),true);

      // The clear opening is measured between the inner faces of the posts.
      const frontZ=wing*POST_CENTRE,rearZ=wing*GOAL_WIDTH/2;
      mesh.beam([post,TURF_Y,frontZ],[post,BAR_CENTRE_Y,frontZ],POST_RADIUS,white,POST_RADIUS,12);
      mesh.beam([post,BAR_CENTRE_Y,frontZ],[back,1.75,rearZ],.028,net);
    }
    mesh.beam([post,BAR_CENTRE_Y,-POST_CENTRE],[post,BAR_CENTRE_Y,POST_CENTRE],POST_RADIUS,white,POST_RADIUS,12);
    mesh.beam([back,1.75,-GOAL_WIDTH/2],[back,1.75,GOAL_WIDTH/2],.026,net);
    goalCanopy(mesh,s);
  }
  if(!live)drawGoalNets(mesh);
}
function crane(mesh:Mesh,x:number,z:number,amount:number,axis:number){
  const c=color('#efad3b'),h=11+amount*7;
  mesh.box(x-1.1,.13,z-1.1,2.2,.48,2.2,color('#889195'));
  mesh.beam([x,.3,z],[x,h,z],.30,c);
  const end:V3=[x+Math.cos(axis)*7,h,z+Math.sin(axis)*7];
  mesh.beam([x-Math.cos(axis)*3,h,z-Math.sin(axis)*3],end,.22,c);
  mesh.beam([x,h+1.7,z],end,.07,c);
  mesh.beam(end,[end[0],h-3.3,end[2]],.045,color('#504b3c'));
}
function site(mesh:Mesh,x:number,z:number,amount:number,axis=0){
  mesh.flat(x-2.6,z-2.3,5.2,4.6,.17,color('#b89970'));
  mesh.box(x-2.6,.18,z-2.3,5.2,.55,.24,color('#d69341'));
  mesh.box(x-2.6,.18,z+2.08,5.2,.55,.24,color('#d69341'));
  for(let i=0;i<4;i++)mesh.box(x-2+i*.8,.20,z+1.95,.32,.58,.4,color('#f2c548'));
  crane(mesh,x,z,amount,axis);
}
function landscaping(mesh:Mesh,plan:VenuePlan,light:CampusLight){
  const seed=index(plan.id);
  const lawn=color(light==='night'?'#294737':'#68934f');
  const path=color(light==='night'?'#606768':'#d6c9ab');
  const plant=(x:number,z:number,i:number,s:number)=>tree(mesh,x,z,s,(seed+i*7)%12,light);
  // Passeio central e canteiros entre os edifícios.
  mesh.flat(117,-60,10,116,.081,path);
  for(const z of [-59,-20,19,53])mesh.flat(75,z,99,3,.084,path);
  for(let i=0;i<15;i++){
    const z=-53+i*7.3;
    if([-20,19,53].some(v=>Math.abs(z-v)<3))continue;
    const x=i%2?119:125;
    ovalPlot(mesh,x,.103,z,1.75,2.3,lawn);
    tree(mesh,x,z,.81+i%3*.09,i%4===0?2:0,light);
  }
  for(let i=0;i<17;i++){
    const z=-63+i*7.1;
    plant(175+Math.sin(i*4)*2,z,i,1.14+.21*Math.cos(i));
    if(i%3!==0)plant(-87+Math.cos(i)*3,z,i+17,1.25+.25*Math.sin(i));
  }
  for(const x of [-76,-59,-16,19,43,69]){
    ovalPlot(mesh,x,.036,57,7.2,3.55,lawn,12);
    tree(mesh,x,57,1.13,0,light);
    for(let i=0;i<3;i++)mesh.ellipsoid([x-4+i*2,.45,58.7],[1.65,.9,1.05],tint(lawn,.65+i*.12),5,2);
  }
  // Alamedas de acesso às laterais da arena.
  for(const x of [-80,74]){
    for(let i=0;i<8;i++){
      const z=-35+i*10;
      ovalPlot(mesh,x,.043,z,2.35,3.1,lawn);
      tree(mesh,x,z,.98,i%4===0?3:1,light);
    }
  }
}

type Section = typeof sectors[number];
type BowlPoint = {x:number;z:number;nx:number;nz:number;rows:number;cover:number};

function grandstands(mesh:Mesh,plan:VenuePlan,light:CampusLight,crowd:number,live:boolean) {
  const p=palette(light),tier=plan.facilities.stadium.level;
  const primary=color(plan.primary),accent=color(plan.secondary);
  const steel=color('#344653'),trim=light==='day'?p.rail:color('#fff1bc');
  const signature=index(plan.id)%3;
  const rows=(key:Section)=>5+tier*2+plan.projects[key].level;
  const upgrade=plan.projects.roof.level;
  const depth=(key:Section)=>{
    const base=tier===5?.89:tier===4?.54:tier===3&&(key==='north'||key==='south')?.52:tier===2&&key==='north'?.44:0;
    const fraction=Math.min(1,Math.max(base,upgrade*.27)+upgrade*.055);
    return fraction*(rows(key)*.91+1.4);
  };
  // Os pontos de tangência são comuns aos lances retos e às quatro curvas.
  const ring:BowlPoint[]=[];
  const sequence:Section[]=['north','east','south','west'];
  sequence.forEach((key,i)=>{
    const next=sequence[(i+1)%4],angle=(i-1)*Math.PI/2;
    const nx=Math.cos(angle),nz=Math.sin(angle);
    const half=i%2?29:48,parts=i%2?6:10;
    const x=nx*48,z=nz*29;
    for(let j=0;j<parts;j++){
      const along=half*(2*j/parts-1);
      ring.push({x:x-nz*along,z:z+nx*along,nx,nz,rows:rows(key),cover:depth(key)});
    }
    for(let j=0;j<8;j++){
      const u=j/8,theta=angle+u*Math.PI/2;
      const blend=u*u*(3-2*u);
      ring.push({x:x-nz*half,z:z+nx*half,nx:Math.cos(theta),nz:Math.sin(theta),
        rows:rows(key)+(rows(next)-rows(key))*blend,
        cover:depth(key)+(depth(next)-depth(key))*blend});
    }
    if(plan.projects[key].remaining){
      const dist=10+rows(key)*.91+5;
      site(mesh,x+nx*dist-nz*half*.44,z+nz*dist+nx*half*.44,plan.projects[key].progress);
    }
  });
  const at=(v:BowlPoint,r:number,y:number):V3=>[v.x+v.nx*r,y,v.z+v.nz*r];
  const outer=(v:BowlPoint)=>10+v.rows*.91;
  const height=(v:BowlPoint)=>1.15+(v.rows-1)*.6;
  const skin=(v:BowlPoint,offset:number,up:number)=>at(v,outer(v)+offset,height(v)+up);
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    const straight=Math.hypot(a.x-b.x,a.z-b.z)>1;
    const count=Math.ceil(Math.max(a.rows,b.rows));
    const strip=(start:(v:BowlPoint)=>V3,end:(v:BowlPoint)=>V3,c:RGB,lit=false)=>
      mesh.quad(start(a),start(b),end(b),end(a),c,!lit);
    strip(v=>at(v,10,0),v=>at(v,10,1.15),p.concrete);
    for(let row=0;row<count;row++){
      // A última fileira encurta na curva quando só um setor foi ampliado.
      const seat=(v:BowlPoint,f:number,rise=0)=>at(v,10+.91*Math.min(row+f,v.rows),
        1.15+.6*Math.min(row,v.rows-1)+rise);
      const seatColor=signature===1&&row%4!==0?accent:row%4===0?accent:primary;
      strip(v=>seat(v,0),v=>seat(v,1),tint(seatColor,.8));
      if(row>0)strip(v=>seat(v,0,-.6),v=>seat(v,0),tint(p.concrete,.76));
      const stair=straight||i%4===0;
      const inset=stair?(straight?.09:.28):0;
      const inside=(f:number,h:number):V3=>{
        const u=seat(a,f,h),v=seat(b,f,h);
        return [u[0]+(v[0]-u[0])*inset,u[1]+(v[1]-u[1])*inset,u[2]+(v[2]-u[2])*inset];
      };
      if(stair)mesh.quad(seat(a,0,.025),inside(0,.025),inside(1,.025),seat(a,1,.025),p.concrete,true);
      if(crowd>0){
        const away=live&&a.nx>.99;
        fans(mesh,inside(.49,.02),seat(b,.49,.02),crowd,away,(i*53+row+1)*7919,
          live&&row<3);
      }
    }
    // Galeria contínua, faixa envidraçada e pilares externos.
    strip(v=>at(v,outer(v),0),v=>skin(v,0,1.15),p.concrete,true);
    strip(v=>at(v,outer(v)+1,0),v=>skin(v,1,1.15),steel,true);
    strip(v=>skin(v,0,1.15),v=>skin(v,1,1.15),p.roof);
    strip(v=>skin(v,1.04,-2.1),v=>skin(v,1.04,-.35),p.window);
    strip(v=>skin(v,1.12,-.35),v=>skin(v,1.12,.28),primary);
    strip(v=>skin(v,1.12,.28),v=>skin(v,1.12,.41),accent);
    mesh.beam(at(a,outer(a)+.52,.1),skin(a,1.28,1.16),.43,p.concrete,.26,4);
    if(straight){
      const x=(a.x+b.x)/2+a.nx*(outer(a)+1.07),z=(a.z+b.z)/2+a.nz*(outer(a)+1.07);
      const w=Math.abs(a.nz)>0.5?4.2:.15,d=w>1?.15:4.2;
      mesh.box(x-w/2,.1,z-d/2,w,2.7,d,p.dark);
      mesh.box(x-w/2-.45,2.8,z-d/2-.45,w+.9,.23,d+.9,primary);
    }
    if(a.cover===0&&b.cover===0)continue;
    // Na transmissão, recua só o beiral diante da câmera para liberar a linha lateral.
    const span=(v:BowlPoint)=>{
      if(!live||v.nz<=0)return v.cover;
      const limit=Math.max(1,outer(v)-20);
      return v.cover-Math.max(0,v.cover-limit)*v.nz*v.nz;
    };
    if(!span(a)&&!span(b))continue;
    const roof=(v:BowlPoint,f:number,dy=0)=>skin(v,1.45-span(v)*f,4+span(v)*(.12*f+.055*Math.sin(Math.PI*f))+dy);
    mesh.beam(skin(a,1.23,.68),roof(a,0,.16),.22,steel,.15,4);
    mesh.beam(skin(a,1.23,1.2),roof(a,.48,-.14),.135,p.rail,.105,4);
    for(let j=0;j<3;j++){
      const panel=j===2&&tier>=4?color(light==='night'?'#85acbe':'#afd1dc'):p.roof;
      strip(v=>roof(v,j/3),v=>roof(v,(j+1)/3),tint(panel,i%2?.96:1));
    }
    strip(v=>roof(v,1),v=>roof(v,1,-.72),primary);
    strip(v=>roof(v,1,-.73),v=>roof(v,1,-.91),trim);
    strip(v=>roof(v,0),v=>roof(v,0,-.64),steel);
    mesh.beam(roof(a,0,.08),roof(a,1,.1),.12,p.rail,.095,4);
    if(straight&&tier>=4){
      const mast=roof(a,0,2.45);
      mesh.beam(roof(a,0),mast,.14,steel,.09,4);
      mesh.beam(mast,roof(a,.86,.08),.065,p.rail,.055,3);
    }
  }
  const hosp=plan.projects.hospitality.level;
  const suiteZ=-40-rows('north')*.91;
  if(hosp){
    const z=suiteZ-5,d=5, y=1.25;
    mesh.box(-26,y,z,52,3+hosp*1.5,d,p.window);
    for(let i=0;i<13;i++)mesh.box(-25+i*4.1,y,z-.14,.21,3+hosp*1.5,.25,p.concrete);
    mesh.box(-27,y+3+hosp*1.5,z-.5,54,.32,6,p.roof);
  }
}
function officials(mesh:Mesh,light:CampusLight){
  const p=palette(light);
  // Technical areas and the fixed VAR room are part of the shared venue.
  for(const x of [-21,21]){
    mesh.flat(x-4,35,8,3,.08,color('#456353'));
    mesh.box(x-4,.15,37.1,8,1.5,.22,p.window);
    mesh.box(x-4,1.56,35.8,8,.20,1.7,p.roof);
    for(let i=0;i<5;i++)mesh.box(x-3.25+i*1.38,.24,36.7,.65,.48,.48,p.dark);
  }
  mesh.box(-5,.12,35.5,10,2.5,3.15,p.concrete);
  mesh.box(-4.5,.55,35.4,9,1.58,.14,p.window);
  for(let i=0;i<4;i++)mesh.box(-4+i*2.65,.51,35.3,.13,1.65,.2,p.roof);
  mesh.box(-5.28,2.62,35.25,10.56,.24,3.65,p.roof);
}
function campusBuildings(mesh:Mesh,plan:VenuePlan,light:CampusLight,classic:boolean){
  if(!classic){academy(mesh,plan,light);gardens(mesh,plan,light);accents(mesh,plan);}
  const p=palette(light), accent=color(plan.primary);
  for(const lot of signs){
    if(!classic&&lot.key==="training")continue;
    const level=plan.facilities[lot.key].level,h=buildingHeight(level),w=lot.w,d=lot.d,x=lot.at[0]-w/2,z=lot.at[2]-d/2;
    const c=color(lot.accent);
    mesh.flat(x-3,z-3,w+6,d+7,.075,p.pavement);
    const roofY=h+.45,front=z+d;
    const glass=color(light==='night'?'#f4bf72':'#396079');
    const white=light==='night'?p.concrete:color('#eae8dc');
    const wood=color('#ae714a');
    const steel=color('#384d61');
    const gym=lot.key==='gym',medical=lot.key==='hospital',garden=lot.key==='psychology';
    const tech=lot.key==='scoutingLab',academy=lot.key==='youthAcademy';
    const facade=medical?white:gym?steel:garden?wood:tech?color('#355268'):academy?color(classic?'#c97b56':'#bb7451'):p.concrete;
    mesh.flat(x+1.4,z+1.4,w+1.3,d+1.4,.082,tint(p.pavement,.69));
    mesh.box(x,0,z,w,h,d,facade);
    mesh.box(x-.55,h,z-.55,w+1.1,.45,d+1.1,steel,garden?color('#62894b'):tech?steel:white);
    for(let i=0;i<Math.ceil(level/2);i++){
      const y=1.25+i*3.45;
      mesh.box(x+.75,y,front,w-1.5,2.25,.12,glass);
      mesh.box(x-.08,y,z+1,w+.16,2.25,d-2,glass);
      mesh.box(x+.35,y-.3,front,w-.7,.25,.72,white);
    }
    const bays=garden?14:gym?5:academy?8:6;
    for(let i=0;i<=bays;i++){
      mesh.box(x+.55+(w-1.7)*i/bays,0,front+.15,.6,h,.58,garden?wood:medical?white:steel);
    }
    mesh.box(x+w*.42,.09,front+.21,w*.16,3.3,.73,p.dark);
    mesh.box(x+w*.32,3.45,front,w*.36,.4,2.95,c);
    for(const u of [.34,.65])mesh.box(x+w*u,0,front+2.4,.23,3.5,.23,steel);
    if(medical){
      // Heliponto e cruz na torre de emergência.
      const cx=x+w*.58,cz=z+d*.5;
      ovalPlot(mesh,cx,roofY+.05,cz,9,9,white,24);
      ovalPlot(mesh,cx,roofY+.09,cz,8.4,8.4,color('#398278'),24);
      for(const dx of [-3,1.8])mesh.flat(cx+dx,cz-4,1.2,8,roofY+.14,white);
      mesh.flat(cx-2,cz-.6,4,1.2,roofY+.14,white);
      mesh.box(x+1,0,z+4,8,h+3,d-3,white);
      mesh.box(x+2,h-1,front+1,6,1.6,.23,color('#ed4748'));
      mesh.box(x+4.2,h-3.2,front+1.05,1.6,6,.23,color('#ed4748'));
    }else if(gym){
      // Cobertura curva com faixas translúcidas.
      const arc=(i:number,dz:number):V3=>[x-1+(w+2)*i/12,roofY+Math.sin(i*Math.PI/12)*5,z+dz];
      for(let i=0;i<12;i++){
        mesh.quad(arc(i,-1),arc(i,d+1),arc(i+1,d+1),arc(i+1,-1),i%4===1?p.window:white);
        for(const dz of [0,d])mesh.triangle(arc(i,dz),arc(i+1,dz),[x+w/2,roofY,z+dz],steel);
      }
    }else if(garden){
      // Jardim suspenso com pérgola de madeira.
      mesh.flat(x+2,z+3,w-4,d-6,roofY+.04,color('#a6ba76'));
      for(let i=0;i<6;i++){
        mesh.ellipsoid([x+5+i*5.2,roofY+.62,z+5],[2.45,1.5,2],color(i%2?'#3a704e':'#548444'),6,3);
      }
      for(const dx of [8,25])for(const dz of [10,18])mesh.box(x+dx,roofY,z+dz,.36,3,.36,wood);
      for(let i=0;i<10;i++)mesh.box(x+7+i*2,roofY+3,z+9,.72,.29,10,wood);
    }else if(tech){
      mesh.box(x+4,h,z+3,w*.47,3.4,d-6,glass);
      mesh.box(x+3.5,h+3.4,z+2.5,w*.47+1,.4,d-5,white);
      mesh.beam([x+30,h,z+8],[x+30,h+10,z+8],.27,white,.11);
      for(const dy of [4,6,8])mesh.box(x+28,h+dy,z+8,4,.16,.18,white);
      mesh.ellipsoid([x+30,h+10,z+8],[.42,.42,.42],color('#ff5944'),5,2);
    }else if(academy){
      for(let i=0;i<3;i++){
        const a=x+i*w/3,b=a+w/3;
        mesh.quad([a,roofY,z],[a,roofY,front],[b,roofY+3,front],[b,roofY+3,z],classic?tint(c,1.17):color("#c8d2cf"));
        mesh.box(b-.2,roofY,z,.2,3,d,glass);
        mesh.triangle([a,roofY,front],[b,roofY,front],[b,roofY+3,front],white);
      }
    }else{
      for(let i=0;i<5;i++)for(let j=0;j<3;j++){
        const a=x+3+i*6.9,b=z+3+j*6.1;
        mesh.quad([a,roofY+1,b],[a,roofY+.1,b+5],[a+6.6,roofY+.1,b+5],[a+6.6,roofY+1,b],color('#345679'));
      }
    }
    if(classic&&(lot.key==='training'||lot.key==='youthAcademy')){
      stripes(mesh,x,z-16,w,13,light,0,.07);
      line(mesh,x+w*.5,z-16,.12,13,.098);
      line(mesh,x,z-16,w,.12,.098);
      line(mesh,x,z-3,w,.12,.098);

    }
    if(level>=3){
      const extension=w*(.19+(level-3)*.045);
      mesh.box(x+w-extension,0,z-4.2,extension,h*.66,5,c);
      mesh.box(x+w-extension-.26,h*.66,z-4.4,extension+.52,.27,5.4,p.roof);
    }
    mesh.box(x+w*.28,h-.62,z+d+.14,w*.44,.30,.24,accent);
    if(plan.facilities[lot.key].remaining>0){
      const job=plan.facilities[lot.key];
      site(mesh,x+w*.27,z+d+4.5,job.progress,1.1);
      mesh.box(x+w*.66,0,z+d+.5,w*.26,Math.max(.45,h*job.progress),3.6,tint(p.concrete,.88));
    }
  }
}

// Guarda blocos compactos enquanto constrói o complexo. Evita um único
// array de milhões de doubles e suas realocações no WebView.
class CampusMesh extends Mesh {
  private blocks:Float32Array[]=[];
  override triangle(a:V3,b:V3,c:V3,rgb:RGB,unlit=false){
    super.triangle(a,b,c,rgb,unlit);
    if(this.vertices.length>=65536){
      this.blocks.push(super.floats());
      this.vertices.length=0;
    }
  }
  override floats(){
    const data=new Float32Array(this.blocks.reduce((n,b)=>n+b.length,this.vertices.length));
    let offset=0;
    for(const b of this.blocks){data.set(b,offset);offset+=b.length;}
    data.set(this.vertices,offset);
    return data;
  }
}

export function venueMesh(plan:VenuePlan, light:CampusLight, occupancy=0, live=false, detail?:{ghost?:Stand}) {
  // As partidas compartilham a arena. Só a visita ao complexo precisa dos
  // interiores do CT, jardins e demais edifícios em primeiro plano.
  const campus=!!detail&&!live;
  const mesh=detail?new CampusMesh():new Mesh(), p=palette(light), c=color(plan.primary);
  cityScenery(mesh,plan.id,light,campus);
  if(detail){
    for(let i=0;i<48;i++){
      const at=(j:number,h:number):V3=>[430*Math.cos(j*Math.PI/24),h,430*Math.sin(j*Math.PI/24)]
      mesh.quad(at(i,-6),at(i+1,-6),at(i+1,290),at(i,290),[0,2,0],true)
    }
  }
  mesh.flat(-84,-67,168,134,-.035,p.pavement);
  mesh.flat(-57,-37.5,114,75,.008,tint(p.ground,1.11));
  mesh.flat(72,-61,5,124,.001,tint(p.concrete,.81));
  mesh.flat(76,campus?-59:-62,97,campus?2:5,.01,p.pavement);
  mesh.flat(77,11,97,5,.011,p.pavement);
  field(mesh,plan,light,live);
  if(!detail)grandstands(mesh,plan,light,clamp(occupancy,0,100),live);
  else {
    arena(mesh,plan,light,live?undefined:detail.ghost,clamp(occupancy,0,100),live);
    const sites = {north:[-25,-63],south:[-31,60],east:[76,18],west:[-82,-17]} as const;
    for(const key of sectors){
      const job=plan.projects[key];
      if(job.remaining){
        const [x,z]=sites[key];
        site(mesh,x,z,job.progress,key==='north'||key==='south'?0:Math.PI/2);
      }
    }
    const training=plan.facilities.training;
    if(campus&&training.remaining)site(mesh,119,-52,training.progress,Math.PI);
  }
  if(live&&occupancy>0)banners(mesh);
  officials(mesh,light);
  if(live)pressCrew(mesh);
  if(!detail||plan.projects.lighting.level||plan.facilities.stadium.level<3)for(const [sx,sz] of corners){
    const radius=(14+(5+plan.facilities.stadium.level*2+3)*.91)*Math.SQRT1_2;
    const x=sx*(48+radius),z=sz*(29+radius);
    const height=13+plan.facilities.stadium.level*1.3+plan.projects.lighting.level*3.6;
    mesh.box(x-.49,0,z-.49,.98,.66,.98,p.dark);
    mesh.beam([x,0,z],[x,height,z],.21,p.rail);
    mesh.box(x-1.55,height-.2,z-.34,3.1,.64,.68,p.dark);
    for(let i=0;i<5;i++)mesh.box(x-1.38+i*.55,height-.12,z-.38,.45,.43,.13,light==='day'?p.roof:color('#fff0aa'));
  }
  // Painéis junto às linhas de fundo e à lateral oposta aos bancos.
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const along=-52+i*10.5;
      if(side>0&&i>=3&&i<=6)continue;
      const panel=i%3===0?c:i%3===1?color('#12665b'):color('#1f3656');
      mesh.box(along,.08,side*37.8,10.35,.88,.12,panel);
      for(const pos of [1,3,5,7])mesh.flat(along+pos,side*37.8,1.1,.14,.98,p.rail);
    }
    for(let i=0;i<6;i++)
      mesh.box(side*56,.08,-31+i*10.5,.12,.89,10.33,i%2?color('#204960'):c);
  }
  const projects=plan.projects;
  const works=[['roof',-62,-53],['pitch',-51,48],['lighting',61,-47],['hospitality',20,-63]] as const;
  for(const [key,x,z] of works)if(projects[key].remaining)site(mesh,x,z,projects[key].progress);
  if(plan.facilities.stadium.remaining)site(mesh,-58,55,plan.facilities.stadium.progress);
  landscaping(mesh,plan,light);
  campusBuildings(mesh,plan,light,!campus);
  for(let i=0;i<4;i++){
    const x=-36+i*24,z=58;
    mesh.beam([x,0,z],[x,6,z],.12,p.rail);
    mesh.triangle([x,6,z],[x+3,5.9,z],[x,4.6,z],c,true);
  }
  return mesh.floats();
}
