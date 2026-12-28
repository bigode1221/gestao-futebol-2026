import type { CampusLight } from '../fixtureTime';
import { Mesh, color, tint, type RGB, type V3 } from './mesh';

const sidewalk = color('#aaa99b');
const asphalt = color('#4e5758');
const grass = color('#567850');
const carPaint = ['#e37658','#4478aa','#ebbd57','#eceadd','#4f9581','#bd7188'].map(color);
const clothes = ['#a75d49','#3a526d','#bf9e58','#557366','#c9c2a6','#763f59'].map(color);
const seedOf = (s:string) => [...s].reduce((n,c)=>(n*37+c.charCodeAt(0))>>>0,21);
export const AVENUE = { start:-250, end:310, north:64, south:78, lanes:[67.8,74.15] as const };

function rand(seed:number) {
  let n=seed>>>0;
  return ()=>{
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    return n/4294967296;
  };
}

function road(m:Mesh,x:number,z:number,w:number,d:number,horizontal:boolean) {
  m.flat(x-2.7,z-2.7,w+5.4,d+5.4,-.051,sidewalk);
  m.flat(x,z,w,d,-.027,asphalt);
  const length=horizontal?w:d;
  for(let i=5;i<length-4;i+=13){
    m.flat(horizontal?x+i:x+w/2-.07,horizontal?z+d/2-.07:z+i,horizontal?5:.14,horizontal?.14:5,-.02,color('#d3bb78'));
  }
}

function crossing(m:Mesh,x:number){
  for(let i=0;i<11;i++)m.flat(x-2.05,AVENUE.north+i*1.27,4.10,.64,.015,color('#e9e4cc'));
}

// Silhuetas de baixa complexidade, com uma face iluminada por plano.
export function ovalPlot(m:Mesh,x:number,y:number,z:number,w:number,d:number,c:RGB,n=9){
  const pt=(i:number):V3=>[x+w*Math.cos(i*2*Math.PI/n),y,z+d*Math.sin(i*2*Math.PI/n)];
  for(let i=0;i<n;i++)m.triangle([x,y,z],pt(i),pt(i+1),c,true);
}

function crown(m:Mesh,x:number,y:number,z:number,r:number,h:number,tone:RGB,rng:()=>number){
  const phase=rng()*6.28;
  const rim:V3[]=Array.from({length:6},(_,i)=>{
    const a=phase+i*Math.PI/3, radius=r*(.87+rng()*.26);
    return [x+radius*Math.cos(a),y+h*(rng()-.5)*.25,z+radius*Math.sin(a)];
  });
  const peak:V3=[x+r*(rng()-.5)*.5,y+h,z+r*(rng()-.5)*.5];
  for(let i=0;i<6;i++){
    const a=rim[i],b=rim[(i+1)%6];
    m.triangle(peak,b,a,tint(tone,1.05+rng()*.16));
    m.triangle([x,y-h*.79,z],a,b,tint(tone,.78));
  }
}

export function tree(m:Mesh,x:number,z:number,scale:number,variant:number,light:CampusLight){
  const rng=rand(seedOf(x.toFixed(2)+'/'+z.toFixed(2)));
  const species=variant%12;
  const s=scale*(.87+rng()*.37);
  const bark=color('#70553e');
  const green=color(['#407656','#5b914e','#388065','#759741','#38724c','#538547'][Math.floor(rng()*6)]);
  const base=tint(green,light==='night'?.54:light==='dusk'?.83:1);
  const height=s*(species===0?7.8:species===1?3:3.1+2*rng());
  const cx=x+(rng()-.5)*s,cz=z+(rng()-.5)*s;


  m.beam([x,0,z],[cx,height,cz],.24*s,bark,.12*s,4);
  if(species===0){
    // Palmeiras com folhas dobradas em leque.
    for(let i=0;i<9;i++){
      const a=i*2.4,l=(2.45+rng())*s,u=Math.cos(a),v=Math.sin(a);
      const tip:V3=[cx+l*u,height+s*(rng()*2.3-1.35),cz+l*v];
      const mid:V3=[cx+l*u*.54,height+s*(.7+rng()*.65),cz+l*v*.54];
      for(const sign of [-1,1]){
        const edge:V3=[mid[0]+v*s*.55*sign,mid[1]-.43*s,mid[2]-u*s*.55*sign];
        m.quad([cx,height,cz],mid,tip,edge,tint(base,sign===1?1.24:.93),true);
      }
    }
  }else if(species===1){
    crown(m,cx,height,cz,1.48*s,4.4*s,tint(base,.87),rng);
  }else{
    const flower=species===2?'#df93b1':species===3?'#ecc04d':null;
    const tone=flower?tint(color(flower),light==='night'?.48:1):base;
    const broad=species>=8;
    const phase=rng()*6;
    const count=scale>1.36?4:3;
    for(let i=0;i<count;i++){
      const angle=phase+i*(count===3?Math.PI:2.1);
      const r=i===count-1?0:(broad?1.52:1.04)*s;
      crown(m,cx+r*Math.cos(angle),height+s*(i===count-1?1.35:rng()*.68),cz+r*Math.sin(angle),
        s*(broad?2.05:1.56),s*(broad?1.45:2.15),tint(tone,.85+.08*i),rng);
    }
  }
}

function block(m:Mesh,x:number,z:number,w:number,d:number,h:number,kind:number,light:CampusLight,detail:boolean){
  const rng=rand(seedOf(x+','+z));
  const night=light==='night',warm=light!=='day';
  const wall=tint(color(['#e9d5b7','#c2cfd0','#c78163','#ebcf92','#80b2a8','#d7a690','#e9e4d9','#a3b7ca'][kind%8]),night?.5:1);
  const glass=color(night?'#233953':'#42647b'),edge=tint(color('#f1eee0'),night?.55:1);
  const front=z+d;
  const villa=h<10,office=h>18&&kind%2===0;
  const dark=color('#334350');
  const top=office?glass:wall;
  const roof=color(['#b55539','#cb744e','#674345','#8d5741'][kind%4]);
  m.flat(x-1.2,z-1.2,w+2.4,d+2.4,-.06,tint(sidewalk,night?.45:1));

  m.box(x,0,z,w,h,d,top);
  if(villa){
    const rise=Math.min(3.9,d*.29);
    const a:V3=[x-.55,h,z-.55],b:V3=[x+w+.55,h,z-.55],c:V3=[x+w+.55,h,front+.55],e:V3=[x-.55,h,front+.55];
    const l:V3=[x+w*.22,h+rise,z+d/2],r:V3=[x+w*.78,h+rise,z+d/2];
    m.quad(a,l,r,b,roof);m.quad(e,c,r,l,tint(roof,1.12));
    m.triangle(a,e,l,tint(roof,.86));m.triangle(b,r,c,roof);
    if(kind%2)m.box(x+w*.64,h,z+d*.22,1.1,rise+1,1.15,wall);
  }else{
    m.box(x-.32,h,z-.32,w+.64,.42,d+.64,office?dark:edge);
    const inset=kind%3===0?.58:.29;
    m.box(x+w*.15,h+.42,z+d*.19,w*inset,office?4:1.8,d*.44,office?dark:wall,edge);
    if(office){
      for(const f of [.05,.48,.93])m.box(x+w*f,0,z-.15,.55,h+1.5,d+.3,edge);
      m.beam([x+w*.35,h,z+d*.37],[x+w*.35,h+9,z+d*.37],.16,edge,.05,4);
    }
  }
  const rows=Math.max(1,Math.floor(h/(detail?3.2:5.5)));
  const cols=office?2:villa?3:detail?4:2;
  for(let j=0;j<rows;j++){
    const y=.85+j*h/rows;
    const paneHeight=office?h/rows*.72:1.42;
    for(let i=0;i<cols;i++){
      const left=x+(i+.14)*w/cols,right=x+(i+.86)*w/cols;
      const pane=warm&&rng()<.38?color(rng()>.5?'#ffda86':'#ffe7bd'):tint(office?color(night?'#344b66':'#78a8be'):glass,.84+rng()*.36);
      m.quad([left,y,front+.05],[right,y,front+.05],[right,y+paneHeight,front+.05],[left,y+paneHeight,front+.05],pane,true);
    }
    for(const side of [x-.045,x+w+.045]){
      m.quad([side,y,z+d*.15],[side,y,z+d*.85],[side,y+paneHeight,z+d*.85],[side,y+paneHeight,z+d*.15],tint(glass,1.12),true);
    }
    if(detail&&!villa&&!office&&j>0&&kind%3!==1){
      const bx=x+(kind%2?.08:.55)*w;
      m.box(bx,y-.63,front,w*.37,.3,1.23,edge);
      m.box(bx,y-.33,front+1.12,w*.37,.78,.11,glass);
    }
  }
  if(detail||villa){
    m.box(x+w*.41,0,front,w*.18,2.65,.18,dark);
    if(kind%3===1)m.box(x+w*.06,2.8,front,w*.88,.38,1.7,color('#cd6845'));
  }
}

export function cityScenery(m:Mesh,clubId:string,light:CampusLight,campus=false) {
  const random=rand(seedOf(clubId));
  const ground=light==='night'?color('#243b36'):light==='dusk'?color('#536747'):color('#789364');
  m.flat(-900,-900,1800,1800,-.23,ground);
  // Copas distantes em relevo suavizam o encontro entre a cidade e a serra.
  for(let i=0;i<26;i++){
    const a=i*Math.PI/13;
    m.ellipsoid([358*Math.cos(a),-4,358*Math.sin(a)],[55,24+9*Math.sin(a*7),48],tint(ground,.72+.1*Math.sin(a*3)),7,3);
  }
  // Camadas de serras em volta do bairro.
  for(let layer=0;layer<2;layer++){
    const distance=391+layer*96;
    const ridge=(i:number):V3=>{
      const angle=i*Math.PI/28;
      const height=18+layer*20+18*Math.sin(angle*5+layer)+12*Math.cos(angle*11)+8*Math.sin(angle*23);
      return [distance*Math.cos(angle),height,distance*Math.sin(angle)];
    };
    for(let i=0;i<56;i++){
      const a=ridge(i),b=ridge(i+1);
      const col=color(light==='night'?'#253947':layer?'#74949a':'#507f70');
      m.quad([a[0]*.91,-2,a[2]*.91],a,b,[b[0]*.91,-2,b[2]*.91],tint(col,.86+random()*.2),true);
    }
  }
  const plant=(x:number,z:number,s:number)=>tree(m,x,z,s,Math.floor(random()*12),light);
  // Bosques em clareiras, mantendo as vias e os acessos livres.
  for(const [x,z,w,d,count] of [[-93,-104,264,27,22],[197,-94,26,142,10],[-91,84,95,32,5],[91,84,114,31,7]]){
    m.flat(x,z,w,d,-.082,tint(grass,.87+random()*.25));
    for(let i=0;i<count;i++){
      const cx=x+5+random()*(w-10),cz=z+5+random()*(d-10);
      for(let k=0;k<2;k++){
        if(z>0 && cz>92 && ((cx>-81&&cx< -43)||(cx>100&&cx<187)))continue;
        if(campus && cx>71 && cx<171)continue;
        const angle=k*2.1+random();
        plant(cx+4*Math.cos(angle),cz+4*Math.sin(angle),.8+random()*1.04);
      }
    }
  }
  for(let i=0;i<3;i++){
    ovalPlot(m,28+i*16,-.07,101+Math.sin(i*3)*4,22,12,color('#c4b790'),14);
    ovalPlot(m,28+i*16,-.05,101+Math.sin(i*3)*4,20,10,color(light==='night'?'#264655':'#48969b'),14);
  }
  for(let i=0;i<12;i++)plant(10+i*6,85+random()*3,.88+random()*.5);
  road(m,AVENUE.start-240,AVENUE.north,AVENUE.end-AVENUE.start+480,AVENUE.south-AVENUE.north,true);
  road(m,-104,-190,7,254,false);
  road(m,184,-210,8,274,false);
  road(m,-261,-117,535,9,true);
  road(m,-251,-177,515,9,true);
  road(m,-455,121,920,9,true);
  road(m,-153,-117,7,181,false);
  road(m,229,-117,8,247,false);
  // The west pocket park has its own loop, planting beds and crossings to the arena.
  m.flat(-148,-99,42,155,-.077,tint(grass,1.09));
  m.flat(-144,-96,2.0,149,-.015,color('#cbbfa1'));
  m.flat(-112,-96,2.0,149,-.015,color('#cbbfa1'));
  m.flat(-144,-96,34,2.2,-.015,color('#cbbfa1'));
  m.flat(-144,11,34,2.2,-.014,color('#cbbfa1'));
  m.flat(-144,50,34,2.2,-.015,color('#cbbfa1'));
  m.flat(-140,-41,25,30,-.061,tint(grass,1.17));
  m.flat(-138,-40,22,28,-.006,color('#729878'));
  for(const x of [-138,-116])m.flat(x,-40,.15,28,.005,color('#d9ead5'));
  for(const z of [-40,-26,-12])m.flat(-138,z,22,.15,.005,color('#d9ead5'));
  for(let i=0;i<20;i++){
    const z=-89+i*6.85, x=i%2===0?-140+random()*5:-117+random()*5;
    if(z> -40&&z< -12)continue;
    tree(m,x,z,.78+random()*.60,i%12,light);
  }
  for(let i=0;i<15;i++){
    const x=-231+i%4*17+random()*4,z=-76+Math.floor(i/4)*35+random()*8;
    block(m,x,z,9+random()*6,8+random()*8,5+random()*13,i+13,light,i>8);
    if(i%2===0)tree(m,x+4,z+19,.73+random()*.31,i%12,light);
  }
  // Small transit shelters give the pedestrians a recognizable destination.
  for(const x of [-55,116]){
    m.box(x,.10,60.15,5.5,.16,1.85,color('#9d9c8d'));
    for(const dx of [0.2,5.26]) m.beam([x+dx,.16,60.30],[x+dx,2.4,60.30],.075,color('#5c6f70'));
    m.box(x,.25,60.30,5.5,1.74,.17,light==='day'?color('#88aaa6'):color('#a3aba2'));
    m.box(x-.07,2.38,60.06,5.68,.13,1.79,color('#466769'));
  }
  crossing(m,-35);
  crossing(m,55);
  crossing(m,161);
  // Casas junto ao parque, comércio nas esquinas e torres recuadas.
  for(const [near,far] of [[-121,-164],[-182,-228],[139,193]]){
    for(const [start,end] of [[-248,-158],[-141,-109],[-91,180],[197,225],[242,273]]){
      let x=start;
      while(x+11<end){
        const district=Math.sin(x*.043+near*.07+seedOf(clubId)%13);
        const high=near===-182&&district>.03;
        const w=Math.min(end-x,high?16+random()*10:10+random()*10);
        const d=10+random()*8;
        const z=near>0?near+random()*7:near-d-random()*6;
        if(random()<.15){
          for(let i=0;i<3;i++)plant(x+random()*w,z+random()*d,1+random());
        }else{
          const h=high?24+random()*33:district<-.1?4.8+random()*4:10+random()*12;
          block(m,x,z,w,d,h,Math.floor(random()*64),light,near===-121);
          if(w>14&&near===-121)plant(x+w+1.6,z+d*.51,1.1);
        }
        if(near===-121 && far<z-14 && random()>.33)
          block(m,x,far,w*.84,11,5+random()*11,Math.floor(random()*48),light,false);
        x+=w+3.6+random()*6;
      }
    }
  }
  // Quadras laterais seguem a rua transversal, com jardins entre os lotes.
  for(const x of [247,278,-274]){
    for(let j=0;j<7;j++){
      const z=-94+j*31;
      const w=13+random()*9;
      if(j===3&&x>0){
        for(let i=0;i<6;i++)plant(x+random()*20,z+random()*26,.9+random());
        continue;
      }
      const h=j%3===0?20+random()*23:5+random()*10;
      block(m,x,z,w,12+random()*9,h,Math.floor(random()*40),light,x===247);
      plant(x+4,z+24,1.2);
    }
  }
  for(const x of [-76,105,154]){
    const y=.04, border=color('#f5e7bc');
    m.flat(x-1,96,30,22,y,color('#466970'));
    m.flat(x,97,28,20,y+.02,color(x===105?'#be7455':'#59978b'));
    for(const dx of [0,14,28])m.flat(x+dx,97,.19,20,y+.04,border);
    for(const dz of [97,117])m.flat(x,dz,28,.19,y+.04,border);
    for(const dx of [0,23]){
      m.flat(x+dx,103,5,8,y+.03,color('#335e71'));
      m.beam([x+dx*1.22,.1,107],[x+dx*1.22,3.2,107],.09,border);
      m.box(x+dx*1.22,2.8,106,.12,1.25,2,border);
    }
    ovalPlot(m,x+14,y+.05,107,2.25,2.25,border,14);
    ovalPlot(m,x+14,y+.06,107,2.07,2.07,color('#335e71'),14);
  }
  // Faixa de vegetação visível atrás das arquibancadas.
  for(let i=0;i<25;i++){
    const x=-85+i*6.1;
    plant(x,-72-random()*3,1.1+random()*.72);
  }
  // Park paths, stadium access and street furniture.
  m.flat(-49,53,11,12,.025,color('#c8bca5'));
  m.flat(-83,93,96,1.55,-.014,sidewalk);
  m.flat(92,93,104,1.55,-.014,sidewalk);
  for(let i=0;i<19;i++){
    const x=-82+i*15;
    tree(m,x,89+Math.sin(i)*1.7,1+random()*.5,i%3===0?0:4+i%7,light);
  }
  for(let x=-91;x<179;x+=16){
    m.beam([x,0,62.35],[x,5.7,62.35],.075,color('#687673'));
    m.beam([x,5.7,62.35],[x,5.7,64.6],.074,color('#71817a'));
    m.box(x-.24,5.61,64.57,.48,.23,.60,light==='day'?color('#dce0d2'):color('#f6d994'));
  }
  for(const x of [-72,14,97,138]){
    m.box(x,.27,61.3,1.7,.16,.46,color('#9d805e'));
    m.box(x,.11,61.34,.13,.25,.37,color('#656a5b'));
    m.box(x+1.55,.11,61.34,.13,.25,.37,color('#656a5b'));
    m.box(x,.55,61.63,1.7,.33,.10,color('#9d805e'));
  }
}

function vehicle(mesh:Mesh,x:number,z:number,dir:1|-1,rgb:RGB,light:CampusLight,van:boolean) {
  const length=van?5.5:4.75,w=van?2.12:1.86, at=x-length*.5;
  mesh.flat(at-.12,z-w*.57,length+.24,w*1.14,.029,color('#394445'));
  mesh.box(at,.38,z-w/2,length,.66,w,rgb,tint(rgb,1.11));
  const cabin=van?length*.66:length*.52;
  const cab=x-cabin*.55-dir*.24;
  mesh.box(cab,.98,z-w*.41,cabin,van?.95:.60,w*.82,color('#66898d'));
  mesh.box(cab-.06,van?1.94:1.60,z-w*.43,cabin+.12,.13,w*.86,tint(rgb,.92));
  for(const offset of [-1,1]){
    for(const dz of [-1,1]){
      const c:V3=[x+offset*length*.31,.31,z+dz*w*.42];
      mesh.ellipsoid(c,[.37,.31,.19],color('#25282c'),6,3);
      mesh.ellipsoid([c[0],c[1],c[2]+dz*.115],[.17,.17,.095],color('#a9ad9f'),6,2);
    }
  }
  for(const dz of [-1,1]){
    const z0=z+dz*w*.33-.16;
    mesh.box(x+dir*(length/2+.005)-.035,.59,z0,.087,.22,.32,color(light==='day'?'#f0e2b4':'#fff6b7'));
    mesh.box(x-dir*(length/2+.008)-.043,.63,z0,.088,.22,.32,color('#a74237'));
  }
}

function pedestrian(mesh:Mesh,x:number,z:number,t:number,dir:1|-1,seed:number,speed:number){
  const scale=1.01+(seed%5)*.091, cloth=clothes[seed%clothes.length], pants=color(seed%3===0?'#555768':'#333e42');
  const tan=color(['#a17254','#d9a683','#80543e','#e2b698'][seed%4]);
  const step=Math.sin(t*6+seed)*speed, speedRatio=speed/.33;
  const bob=Math.abs(step)*.14;
  const point=(side:number,height:number,ahead:number):V3=>[x+ahead*dir*scale,.065+(height+bob)*scale,z+side*scale];
  mesh.flat(x-.29,z-.22,.58,.44,.036,color('#8b8a76'));
  mesh.beam(point(0,.67,0),point(0,1.48,0),.232*scale,cloth,.26*scale,5);
  mesh.ellipsoid(point(0,1.67,.01),[.165*scale,.187*scale,.161*scale],tan,5,3);
  mesh.ellipsoid(point(0,1.81,-.015),[.169*scale,.072*scale,.164*scale],color(seed%3===0?'#655445':'#342d2d'),5,2);
  for(const side of [-1,1]){
    const shift=step*side;
    const foot=point(side*.128,.03+Math.max(0,-shift)*.48,shift);
    mesh.beam(point(side*.118,.72,0),foot,.092*scale,pants,.060*scale,5);
    mesh.beam(foot,point(side*.128,.035+Math.max(0,-shift)*.48,shift+.12),.070*scale,color('#323333'));
    const wrist=point(side*.27,.86+Math.abs(shift)*.18,-shift*.57);
    mesh.beam(point(side*.213,1.40,.02),wrist,.073*scale,cloth,.052*scale,5);
    mesh.ellipsoid(wrist,[.061*scale,.072*scale,.062*scale],tan,5,3);
  }
  if(seed%4===1)mesh.box(x-.30*dir-.11,1.04*scale,z-.22,.22,.39*scale,.44,tint(cloth,.60));
  if(seed%5===0&&speedRatio>0.5)mesh.beam(point(.10,1.83,-.07),point(.10,1.88,.15),.08*scale,tint(cloth,1.2),.06*scale,5);
}

/** Cosmetic city life. Time is independent of the pitch RNG and all career data. */
export function cityMotion(mesh:Mesh,seconds:number,light:CampusLight) {
  const length=AVENUE.end-AVENUE.start;
  for(let i=0;i<6;i++){
    const dir=i%2===0?1:-1,phase=(seconds*(8.1+i%3*1.3)+72+i*83)%length;
    const x=dir===1?AVENUE.start+phase:AVENUE.end-phase;
    vehicle(mesh,x,AVENUE.lanes[i%2],dir,carPaint[i%carPaint.length],light,i%5===2);
  }
  for(let i=0;i<10;i++){
    const direction=i%3===0?-1:1;
    const fraction=(seconds*(1.26+i%4*.18)+i*29+39)%288;
    const x=direction===1?-118+fraction:171-fraction;
    const z=i%3===0?80.1:61.75+(i%2)*.73;
    pedestrian(mesh,x,z,seconds,direction,i,.27+i%3*.045);
  }

}
