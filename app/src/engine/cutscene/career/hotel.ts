import type {Club} from '../../types';
import {clamp,flag,glow,gradient,label,layer,path,random,rect,spot,zoom,type Ctx} from './art';

const bursts=[
  // Ignition, centre and spread
  [.55,345,154,123],[1.86,138,103,90],[2.43,376,174,156],
  [3.35,202,156,141],[3.98,451,97,94],[4.68,312,209,110],[5.76,129,119,134],[6.35,391,145,146],
];
export const explosions=bursts.map(([at])=>at);

function rockets(c:Ctx,t:number,club:Club){
  c.save();c.globalCompositeOperation='lighter';
  bursts.forEach(([start,x,y,r],i)=>{
    const a=t-start;
    if(a<-.6||a>2.15)return;
    const color=i%2?club.secondaryColor:club.primaryColor;
    const rand=random(234+i);
    if(a<0){
      const h=y+520*a*a-132*a;
      for(let j=0;j<40;j++)spot(c,x+j*.22+rand()*3,h+j*1.85,.4+rand(),'#ffca77');
      glow(c,x,h,17,'#ffa850',.9);return;
    }
    glow(c,x,y,1.55*r,color,.26*(2.15-a));
    glow(c,x,y,50,'#fff6bc',.6*Math.exp(-a*7));
    for(let j=0;j<135;j++){
      const rand=random(234+i+j*25329);
      const dir=j*2.4+rand()*.18, speed=r*(.27+.86*Math.sqrt(rand()));
      const dx=Math.cos(dir)*speed,dy=Math.sin(dir)*speed,life=1+rand()*1.12;
      if(a>=life)continue;
      const distance=1-Math.exp(-a*2.6);
      c.globalAlpha=clamp((life-a)*1.18);
      const px=x+dx*distance,py=y+dy*distance+41*a*a;
      c.beginPath();c.moveTo(px,py);
      const b=Math.max(0,a-.22);
      const f=1-Math.exp(-b*2.6);
      c.lineTo(x+dx*f,y+dy*f+41*b*b);
      c.strokeStyle=j%6?color:'#ffb677';c.lineWidth=rand()+.35;c.stroke();
      spot(c,px,py,.6+rand()*.9,'#fff1c7');
      for(let n=0;n<6;n++){
        const age=Math.max(0,a-rand()*.46),d=1-Math.exp(-age*2.6);
        spot(c,x+dx*d+rand()*3,y+dy*d+41*age*age,.35+.63*rand(),color);
      }
    }
    c.globalAlpha=1;
  });
  c.restore();
}
export function skyline(c:Ctx){
  rect(c,0,0,960,540,gradient(c,0,0,0,427,'#060a22','#172449','#60476a','#ffc58f'));
  const rand=random(83);
  for(let i=0;i<180;i++)spot(c,960*rand(),300*rand(),.2+rand()*.7,'#bbc4eb99');
  for(let i=0;i<30;i++){
    const x=i*33-30,y=224+rand()*107;
    rect(c,x,y,42,224,'#172038');rect(c,x+6,y-7,21,9,'#172038');
    rect(c,x+14,y-31,1,28,'#172038');spot(c,x+14,y-31,1.2,'#ff6e4f');
    for(let j=0;j<110;j++)if(rand()<.32)rect(c,x+4+(j%4)*8,y+4+Math.floor(j/4)*9,4,5,rand()<.6?'#ffce8a99':'#accbfd66');
  }
  glow(c,304,378,354,'#ff752b',.58,108);
  for(let i=0;i<180;i++)spot(c,rand()*606,340+rand()*50,rand()*4,'#ffda97ac');
}

function windowPane(c:Ctx,x:number,y:number,lit:boolean){
  rect(c,x-3,y-3,67,61,'#0a0e21');
  rect(c,x,y,61,55,lit?gradient(c,x,y,x+12,y+55,'#fff4cd','#ffbd69','#9a4d39'):gradient(c,x,y,x,y+55,'#283459','#101726'));
  rect(c,x,y,8,55,'#24143077');rect(c,x+49,y,12,55,'#24143077');
  rect(c,x+29,y,3,55,'#17172c');rect(c,x,y+9,61,2,'#17172c');
  if(lit)glow(c,x+35,y+18,62,'#ff9138',.22);
}
function facade(c:Ctx,t?:number){
  c.save();c.transform(1,-.29,0,1,602,101);
  const staticLayer=t===undefined;
  if(staticLayer){
    rect(c,0,0,400,600,gradient(c,0,0,385,0,'#574e65','#293047','#121a31'));
    rect(c,-9,-11,410,12,'#9e92a3');rect(c,-8,-8,410,11,'#191828');
    rect(c,0,0,6,470,'#ffd199');
  }
  for(let i=0;i<5;i++){
    const y=16+89*i;
    for(let j=0;j<4;j++){
      const x=22+96*j;
      const wake=[5,10,8,1,6,13].indexOf(i*4+j);
      if(staticLayer)windowPane(c,x,y,[3,4,11,14,16].includes(i*4+j));
      else if(wake>=0&&t>2.1+wake*.48){
        windowPane(c,x,y,true);
        if(wake===0||wake===2){
          const u=x+16+Math.min(6,(t-2)*3);
          c.save();c.beginPath();c.rect(x,y,61,55);c.clip();
          spot(c,u,y+24,6,'#372432',8);spot(c,u,y+47,14,'#372432',17);c.restore();
        }
      }
    }
    if(staticLayer){
      rect(c,-4,y+59,400,14,'#161a30');rect(c,-5,y+58,400,3,'#a095a6');
    }
    rect(c,0,y+42,400,2,'#070e22');rect(c,0,y+41,400,1,'#ffffff7a');
    for(let k=0;k<39;k++)rect(c,10*k,y+42,2,16,'#080f20');
  }
  c.restore();
  if(!staticLayer)return;
  path(c,'M602 100 L530 152 V444 H602Z','#151627');
  path(c,'M602 91 L524 145 V151 L602 99Z','#5d566d');
  rect(c,511,119,61,228,'#070a16',8);
  rect(c,512,118,54,224,'#ffba7b',6);rect(c,514,120,50,220,'#401c29',5);
  glow(c,538,230,99,'#ff4e2a',.37,194);
  for(let i=0;i<5;i++){
    label(c,'HOTEL'[i],539,158+41*i,32,'#ffe9b2');
    glow(c,539,147+41*i,33,'#ff833e',.55);
  }
}

function street(c:Ctx,club:Club,t:number){
  const rand=random(904);
  for(let i=0;i<3;i++){
    const n=[66,38,17][i];
    if(i===1){
      flag(c,club,22,260,153,-.29,t);flag(c,club,395,302,75,.36,t);
      flag(c,club,707,260,173,.24,t);flag(c,club,900,315,109,-.3,t);
    }
    for(let j=0;j<n;j++){
      c.save();
      const s=(.45+i*.62)*(.78+rand()*.62);
      c.translate((j+rand()*.46)*990/n,365+i*50+rand()*24+Math.sin(j*4+t*5)*6);
      c.scale(s,s);c.rotate((rand()-.5)*.31);
      const dark=['#242033','#121329','#070c1b'][i];
      if(rand()<.46){
        c.save();c.rotate(.36*Math.sin(t*3+j));
        path(c,'M9 21 L28 1 33 -35 41 -34 40 7 21 33Z',dark);
        rect(c,31,-46,13,14,dark,4);
        if(j%4===0){rect(c,34,-59,11,21,dark,2);rect(c,35,-57,9,15,'#869cca',1);}
        c.restore();
      }
      path(c,'M-28 91 L-24 31 Q-24 17 -6 15 L-6 5 H7 L8 15 Q25 17 27 31 L30 91Z',dark);
      spot(c,0,1,11+rand()*2,dark,15);
      path(c,'M-11 -2 Q-11 -19 6 -13 Q-8 -15 -11 -2 M-24 32 Q-24 17 -6 15 Q-23 21 -24 32','#ffbc78a6');
      c.restore();
    }
    if(i===0)glow(c,277,363,190,club.primaryColor,.85,105);
    if(i===1)glow(c,669,402,168,'#ff6932',.72,99);
  }
}
function bedroom(c:Ctx){
  for(const x of [0,744]){
    for(let j=0;j<7;j++)rect(c,x+32*j,0,33,500,gradient(c,x+j*32,0,x+j*32+32,0,'#060818','#202343','#090e25'));
  }
  rect(c,470,0,16,408,'#080b1c');
  rect(c,0,389,960,160,gradient(c,0,389,0,534,'#484156','#121325','#060918'));
  rect(c,288,269,384,164,'#040716',26);
  rect(c,292,272,376,145,'#2c3144',24);
  rect(c,295,275,370,142,'#050918',22);
  label(c,'03:17',480,384,105,'#ff855e',330,'400','monospace');
  glow(c,480,354,259,'#f85f40',.27,98);glow(c,476,447,226,'#f55c33',.21,31);
}
export function hotel(c:Ctx,host:Club){
  const sky=layer(c,skyline),building=layer(c,facade);
  return (t:number)=>{
    const inside=t<1.8;
    zoom(c,inside?1+t*.045:1+(t-1.8)*.014,470,220);
    sky();rockets(c,t,host);
    if(inside){bedroom(c);return;}
    building();facade(c,t);street(c,host,t);
  };
}
