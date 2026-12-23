import {playerCutout} from './cast';
import type {CareerScene} from '../../careerScenes';
import type {Club} from '../../types';
import {badge,clamp,ease,glow,gradient,label,layer,path,random,rect,spot,zoom,type Ctx} from './art';
import {locker} from './player';

function desk(c:Ctx,club:Club){
  rect(c,0,0,960,540,gradient(c,0,0,960,260,'#2a1b20','#8d4931','#c08654','#50312a'));
  const rand=random(515);
  for(let i=0;i<1100;i++)rect(c,rand()*1100-230,rand()*540,rand()*500,.2+rand()*2,rand()<.4?'#120d1918':'#ffc49112');
  for(let y=51;y<540;y+=128)rect(c,0,y,960,3,'#260e0f65');
  c.save();c.translate(121,367);c.rotate(-.24);
  rect(c,-170,-156,347,437,'#180f12a6',17);
  rect(c,-171,-169,342,440,gradient(c,-90,0,120,250,'#32313a','#101321','#050817'),12);
  c.setLineDash([3,4]);path(c,'M-160 248 V-157 H160 V248','#c99e66',1);c.setLineDash([]);
  badge(c,club,0,-49,92);label(c,club.name.toUpperCase(),0,35,15,'#f3d8a8',239);
  rect(c,-30,51,60,1,'#c99e66');c.restore();
  spot(c,187,90,94,'#1d0f1573',82);
  spot(c,181,77,92,gradient(c,90,48,218,113,'#9a8680','#fff6dc','#d7cec1'));
  rect(c,81,51,53,38,'#ebded2',13);rect(c,89,59,37,21,'#887971',10);
  spot(c,177,72,65,'#846c5b');spot(c,181,65,63,'#f6eddb');
  spot(c,181,65,57,gradient(c,139,26,205,92,'#0d0b12','#341911','#8b4320'));
  spot(c,183,65,53,'#29150f');
  for(let i=0;i<99;i++){
    const a=rand()*6.28;spot(c,181+Math.cos(a)*53,65+Math.sin(a)*53,rand()*1.8,'#cb924b');
  }
  path(c,'M141 39 Q163 14 193 20 L184 49 Q156 47 134 75Z','#fff6e122');
}
function paper(c:Ctx,club:Club,buyer:Club,name:string,date:string){
  rect(c,-266,-244,538,585,'#170e13a6',9);
  rect(c,-269,-259,534,591,'#172031',9);
  rect(c,-253,-242,508,570,'#b8a48a');
  rect(c,-250,-246,500,570,gradient(c,-234,190,234,-178,'#d3c6aa','#fff9e6','#fffefa'));
  const rand=random(32);
  for(let i=0;i<9500;i++)rect(c,rand()*500-250,rand()*570-246,1,1,'#38271810');
  const ink='#182333';
  rect(c,-214,-197,428,3,ink);
  label(c,'ACORDO DE TRANSFERÊNCIA',0,-158,24,ink,420,'bold','Georgia,serif');
  for(const [x,team] of [[-111,club],[111,buyer]] as const){
    badge(c,team,x,-103,67);
    label(c,team.name,x,-42,17,ink,199);
    label(c,x<0?'CLUBE ATUAL':'NOVO CLUBE',x,-23,10,'#6d655a');
  }
  path(c,'M-25 -96 H22 L13 -104 M22 -96 L13 -88',ink,2);
  rect(c,-214,-3,428,1,'#917e64');
  label(c,'ATLETA',-210,22,11,'#63594c',180,'bold','sans-serif','left');
  label(c,name,-210,53,27,ink,256,'bold','Georgia,serif','left');
  label(c,'DATA DE SAÍDA',137,22,11,'#63594c');
  label(c,date,137,53,21,ink,147);
  rect(c,-214,73,428,1,'#917e64');
  rect(c,-121,155,242,1,'#685b47');
  label(c,'ASSINATURA DO ATLETA',0,176,10,'#63594c');
}

function autograph(c:Ctx,t:number,seed:number){
  const rand=random(seed);
  const points=[[-111,138],[-77,88],[-99,145],[-39,101],[-95,164]];
  for(let j=0;j<18;j++)points.push([-71+j*8,138-rand()*(j%2?10:34)]);
  points.push([95,108],[54,147],[99,124],[-80,152],[117,136]);
  const u=clamp((t-.85)/2.22),steps=(points.length-1)*u;
  let [x,y]=points[0];
  c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(x,y);
  for(let j=1;j<points.length&&j-1<steps;j++){
    const f=clamp(steps-j+1);
    const lastX=x,lastY=y;
    x+=(points[j][0]-x)*f;y+=(points[j][1]-y)*f;
    c.quadraticCurveTo(lastX+(x-lastX)*.35+(j%2?8:-7)*f,lastY+(y-lastY)*.7,x,y);
  }
  c.strokeStyle='#143b82';c.lineWidth=2.2;c.stroke();
  const enter=1-ease(t/.8),exit=ease((t-3.1)/.83);
  c.save();c.translate(x+enter*440+exit*170,y+enter*150+exit*35);
  c.rotate(-.12+exit*1.79+.048*Math.sin(u*11));
  path(c,'M-6 7 L37 -5 H252 Q276 12 250 19 H35Z','#130c1a45');
  path(c,'M0 0 L38 -9 H47 V9 H38Z',gradient(c,0,-8,0,8,'#885320','#ffecac','#9f692d'));
  rect(c,32,-10,223,20,gradient(c,0,-10,0,10,'#060915','#444856','#111325','#01020a'),8);
  for(const dx of [39,44,138,142,237])rect(c,dx,-10,3,20,gradient(c,0,-10,0,10,'#9f6827','#ffeba9','#895822'));
  path(c,'M80 11 Q68 -5 77 -32 L108 -64 Q125 -84 151 -71 L180 -45 L351 -26 L340 82 L191 43 L156 20 L134 23Z','#351f24',6);
  path(c,'M80 11 Q68 -5 77 -32 L108 -64 Q125 -84 151 -71 L180 -45 L351 -26 L340 82 L191 43 L156 20 L134 23Z','#cd865b');
  for(let i=0;i<3;i++)rect(c,68+i*22,-21-i*7,26,43+i*6,'#e0a071',12);
  path(c,'M162 -40 Q118 -74 67 -18 Q52 9 85 8 L128 -16','#f5bd84');
  path(c,'M204 -54 L180 57 L374 103 L373 -33Z','#1c3146');
  path(c,'M217 -50 L194 59','#fef3d6',9);
  rect(c,159,-6,79,3,'#dca760',2);c.restore();
}
export function signing(c:Ctx,club:Club,buyer:Club,p:NonNullable<CareerScene['player']>,date:string){
  const office=layer(c,b=>{
    desk(b,club);b.translate(559,243);b.rotate(-.068);paper(b,club,buyer,p.name,date);
  });
  const kit=layer(c,b=>locker(b,club,p));
  return (t:number)=>{
    if(t<4.8){
      zoom(c,1.015+t*.014,560,258);office();
      glow(c,852,56,392,'#ffdb96',.17);
      c.translate(559,243);c.rotate(-.068);autograph(c,t,p.faceSeed);
    }else{
      const u=t-4.8;
      zoom(c,1.12-.029*u,480,222);kit();
      playerCutout(c,club,p,u,12+264*ease(u/.72),207,1.71,'speak',
        {x:319+94*ease(u/1.1),y:354-100*ease(u/1.2)+6*Math.sin(6*u)});
    }
  };
}
