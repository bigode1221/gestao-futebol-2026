import type {CareerScene} from '../../careerScenes';
import type {Club} from '../../types';
import {stadiumTitles,type StadiumKind} from '../../stadiumStories';
import {playerLook} from '../../playerLook';
import {venuePlan} from '../../venue/model';
import {badge,ease,flag,gradient,label,layer,path,rect,spot,zoom,type Ctx} from './art';
import {fan,playerCutout,terrace} from './cast';
import {stadium} from './player';
import {ball,pitch} from './club';

const ink='#10192b',cream='#fff5db',gold='#ffcb4d',steel='#5b7287';
const n=(value=0)=>value.toLocaleString('pt-BR');
const money=(value=0)=>'R$ '+value.toFixed(2).replace('.',',')+' mi';

export function stadiumText(e:CareerScene,second:boolean){
  const k=e.kind as StadiumKind,title=stadiumTitles[k];
  if(!title||!e.stand)return;
  const d=e.stand;
  const lines:Record<StadiumKind,[string,string][]>={
    opening:[['Dia da obra','“Quando tirarem isso aqui, vão caber mais '+n(d.added)+' pessoas.”'],
      [d.section??'Estádio',n(d.paying)+' pagantes · '+n((e.total??0)-(e.count??0))+' lugares vazios. Manutenção do clube por semana · '+money(d.maintenance)]],
    gates:[['Na grade do CT','“Pai, olha o ingresso que eu ganhei! Dá pra ver o aquecimento daqui!”'],
      d.full?['Analista rival','“Abriram o treino todo. Anota como eles saem jogando.”']:['Portões fechados','A torcida viu o aquecimento. O ensaio tático ficou entre os jogadores.']],
    banner:[['Na campanha do acesso','“Sobrou um pedaço de pano. Guarda pra quando a gente subir.”'],
      ['Série A · Setor popular',n(e.count)+' torcedores, ante '+n(d.previous)+' no último jogo em casa na B. Até '+n(d.returning)+' sócios podem ter voltado.']],
    rain:[['À beira do campo','“Olha a bola perdendo velocidade nessa poça!”'],
      ['Drenagem · '+d.level+'/3',d.level===3?'A água escoou. A bola voltou a correr no ritmo normal para os dois times.':d.level?'Os drenos reduzem o acúmulo de água. A bola ainda perde velocidade para os dois times.':'Sem drenagem extra, a bola rasteira perde velocidade para os dois times.']],
    mosaic:[['Na arquibancada','“Deixei o cartão dele aqui. Com o ingresso a R$ '+d.price+', hoje ele não veio.”'],
      ['Bilheteria · '+d.occupancy+'% do setor popular ocupado',n(e.count)+' presentes no estádio · '+money(d.income)+' de renda líquida. Vale rever o próximo lote?']]
  };
  const [speaker,caption]=lines[k][Number(second)];
  return {title,speaker,caption};
}

function rail(c:Ctx,y:number){
  for(let i=0;i<12;i++)rect(c,21+i*87,y,9,175,steel);
  rect(c,0,y,960,19,ink,6);rect(c,0,y+3,960,6,'#aac5ce',3);
}
function seat(c:Ctx,x:number,y:number,s:number,i:number){
  c.save();c.translate(x,y);c.scale(s,s);
  rect(c,-32,-35,64,70,ink,11);rect(c,-28,-31,56,61,gradient(c,0,-29,0,30,'#627c96','#203858'),10);
  rect(c,-22,-25,44,4,'#adc4d786',2);
  rect(c,-30,16,60,15,ink,5);rect(c,-28,17,56,8,steel,4);
  label(c,String(i).padStart(2,'0'),0,1,13,cream);
  c.restore();
}
function crowd(c:Ctx,team:Club,t:number,fill:number,mosaic=false){
  const cols=mosaic?21:15,rows=mosaic?5:3,w=960/cols,h=244/rows;
  for(let r=0;r<rows;r++){
    const y=147+h*r;
    rect(c,0,y,960,h,ink);rect(c,0,y+h-11,960,9,steel);
    for(let j=0;j<cols;j++){
      const x=w*(j+.5),i=r*cols+j;
      seat(c,x,y+h*.56,w/71,i+1);
      if(((i*43+13)%(cols*rows)+.5)/(cols*rows)>fill)continue;
      fan(c,team,(i*7+r)%12,t,x,y+.32*h,w/188,false);
      if(mosaic){
        const lift=ease((t-.055*j-.05*r)/.54),dy=y+29-34*lift+Math.sin(5*t+i)*2;
        const stripe=Math.abs(j-2*r-6)<3;
        c.save();c.translate(x,dy);c.rotate(Math.sin(i+t*3)*.08);
        rect(c,-21,-16,42,34,ink,2);rect(c,-19,-14,38,30,stripe?cream:team.primaryColor);
        rect(c,-18,-13,36,4,stripe?gold:team.secondaryColor);
        c.restore();
      }
    }
  }
  rail(c,390);
}

function works(c:Ctx,team:Club,t:number,e:CareerScene){
  const slide=ease((t-2.12)/1.08);
  path(c,'M80 252 V50 H717 L670 29 H90 M80 50 L118 251 M370 50 L94 8 L80 50',gold,7);
  const hook=514+70*Math.sin(t);
  rect(c,hook,50,4,71-32*Math.sin(t*2),ink);
  rect(c,hook-8,118-32*Math.sin(t*2),20,15,gold,4);
  for(const side of [-1,1]){
    c.save();c.translate(480+side*507*slide,0);if(side===-1)c.scale(-1,1);
    rect(c,0,136,490,291,gradient(c,0,136,0,420,'#728b9b','#233d56'));
    for(let i=0;i<25;i++){rect(c,i*20,136,8,289,'#0b19374a');rect(c,i*20+8,136,2,285,'#cde9ff65');}
    for(let i=0;i<9;i++)path(c,'M'+(i*60)+' 396 l26 -40 h32 l-26 40Z',gold);
    rect(c,0,133,490,9,ink);c.restore();
  }
  if(slide<.96){
    c.save();c.translate(480+507*slide,237);c.rotate(.019*Math.sin(t*3));
    rect(c,-175,-66,350,133,ink,8);rect(c,-168,-59,336,119,gold,6);
    badge(c,team,-108,0,79);label(c,'EM OBRAS',44,-4,36,ink,216);label(c,team.shortName,44,34,25,ink,200);c.restore();
  }
  const x=154+36*ease(t)-370*ease((t-1.86)/1.25),y=234+4*Math.sin(t*9);
  playerCutout(c,{...team,primaryColor:'#e9722b',secondaryColor:cream},
    {...e.player!,faceSeed:215},t,x,y,1.31,'work',{x:x+123,y:279+46*Math.sin(4*t)});
  c.save();c.translate(x,y-54);
  const hat='M-90 0 Q-85 -75 0 -75 Q85 -75 90 0Z';
  path(c,hat,gold);path(c,hat,ink,5);
  rect(c,-13,-79,26,77,'#e99722',8);rect(c,-102,-10,204,19,ink,8);rect(c,-98,-8,196,11,gold,6);
  c.restore();
}

function ticket(c:Ctx,team:Club,x:number,y:number,t:number){
  c.save();c.translate(x,y);c.rotate(-.24+.09*Math.sin(t*7));
  rect(c,-90,-46,180,92,ink,8);rect(c,-86,-42,172,84,cream,5);
  rect(c,-86,-42,135,24,gold,4);label(c,'CONVITE DO CT',-18,-25,14,ink,124);
  badge(c,team,-57,10,41);label(c,'PORTÃO',7,3,13,ink,65);label(c,'01',7,29,25,ink);
  for(let i=0;i<9;i++)rect(c,52+3*i,-30,i%2+1,61,ink);c.restore();
}

function training(c:Ctx,e:CareerScene,team:Club,u:number,second:boolean){
  const shot=ease((u-.92)/1.44);
  playerCutout(c,team,e.player!,u,534+66*ease(u/.9),142,.72,'wait',undefined,undefined,
    (1.4*ease((u-.7)/.24)-.45*ease((u-.44)/.2))*(1-ease((u-1)/.52)));
  const x=642+188*shot;
  spot(c,x,337-32*shot,16,ink+'80',4);ball(c,x,320-32*shot-74*Math.sin(shot*Math.PI),13,shot*11);
  if(second&&!e.stand!.full){
    for(const side of [-1,1]){
      c.save();c.translate(480+side*490*(1-ease(u/1.4)),0);if(side<0)c.scale(-1,1);
      for(let i=0;i<15;i++)rect(c,34*i,24,9,477,ink,4);
      rect(c,0,74,490,14,ink);rect(c,0,315,490,14,ink);c.restore();
    }
    rect(c,288,171,384,85,ink,9);label(c,'TREINO RESERVADO',480,227,33,gold);return;
  }
  if(second){
    const rise=ease(u/.62);
    const analyst={...e.player!,faceSeed:222};
    playerCutout(c,{...team,primaryColor:'#384054',secondaryColor:steel},analyst,u,238,182,1.51,'work',{x:380,y:363-61*rise},{x:142,y:364});
    c.save();c.translate(442,392-121*rise);c.rotate(-.16);
    rect(c,-111,-113,222,228,'#4d3029',10);rect(c,-101,-103,202,206,cream,5);
    rect(c,-45,-122,90,31,steel,6);
    label(c,team.tactic.formation,0,-54,26,ink,149);
    rect(c,-83,-41,166,129,'#24725c');rect(c,-83,20,166,2,cream);
    team.tactic.slots.forEach((s,i)=>{if(u>.45+i*.12)spot(c,(s.x-50)*1.38,-34+s.y*1.13,6,gold);});
    c.restore();
    const px=433+57*Math.sin(u*6),py=392-121*rise+24*Math.cos(u*5);
    const arm='M297 344 Q330 437 '+(px+62)+' '+(py+47);
    path(c,arm,ink,43);path(c,arm,'#384054',34);
    path(c,'M'+px+' '+py+' l113 81',ink,15);path(c,'M'+px+' '+py+' l113 81',gold,9);
    spot(c,px+79,py+57,19,ink);spot(c,px+79,py+57,16,playerLook(analyst).skin);
    rail(c,391);
  }else{
    fan(c,team,6,u,145,188,1.57,false);fan(c,team,11,u,377,273+10*Math.sin(6*u),1.08,false);
    const y=330-144*ease(u/.73)+12*Math.sin(u*7);
    const arm='M421 343 Q496 356 480 '+(y+38);
    path(c,arm,ink,33);path(c,arm,team.primaryColor,26);
    rail(c,365);ticket(c,team,486,y,u);
    spot(c,480,y+38,17,ink);spot(c,480,y+38,14,'#f5ce9d');
  }
}

function banner(c:Ctx,team:Club,t:number,big:boolean){
  const open=ease(t/1.15),width=big?832:390;
  terrace(c,team,t,0,960,212,9,.76,1);
  for(const side of [-1,1])fan(c,team,side<0?6:11,t,480+side*(big?306:193),185,1.28,false);
  c.save();c.translate(480,361-70*open);c.scale(width/800,.6+.4*open);
  const wave=(x:number)=>Math.sin((x/74)+t*4)*7+Math.cos(t*3+x/149)*6;
  for(let x=-400;x<400;x+=8){
    const y=wave(x);
    rect(c,x,y-66,9,133,ink);rect(c,x,y-61,9,123,team.primaryColor);
    rect(c,x,y-53,9,8,team.secondaryColor);rect(c,x,y+45,9,8,team.secondaryColor);
    if(x%16===0)for(const a of [-57,56])rect(c,x,y+a,8,2,cream);
    if(big&&Math.abs(x)===200)for(let a=-50;a<55;a+=12)rect(c,x-3,y+a,6,7,gold);
  }
  for(const x of [-317,317])badge(c,team,x,wave(x),81);
  rect(c,-240,-35,480,70,ink,12);
  const text='SEMPRE AQUI';
  [...text].forEach((l,i)=>{const x=(i-5)*40;label(c,l,x,18+wave(x)*.67,49,cream,38);});
  c.restore();
}

function water(c:Ctx,team:Club,u:number,level:number,second:boolean){
  rect(c,0,0,960,540,gradient(c,0,0,0,540,'#0d254b77','#172e3b99'));
  rect(c,0,185,960,355,gradient(c,0,185,0,540,'#57975b','#195341','#0c3030'));
  path(c,'M0 228 L960 195 M250 540 L483 211','#dbeddb99',9);
  for(let i=0;i<150;i++){
    const x=i*157%963,y=193+i*47%248;
    path(c,'M'+x+' '+y+' l-5 -8 8 6 3 -9 -1 11Z',i%3?'#7bb66399':'#173e3499');
  }
  const drain=second?level/3*ease(u/2.1):0;
  const w=353-245*drain;
  spot(c,468,326,w,gradient(c,0,253,0,393,'#366676','#87c8cf','#34576c'),65-45*drain);
  for(let i=0;i<18;i++){
    const p=(u*1.25+i*.17)%1;
    c.strokeStyle='rgba(221,250,255,'+(1-p)+')';c.lineWidth=2;c.beginPath();
    c.ellipse(468+Math.sin(i*47)*w*.75,326+Math.sin(i*73)*(36-drain*30),4+35*p,2+6*p,0,0,7);c.stroke();
  }
  if(second&&level>0){
    path(c,'M475 320 Q650 309 770 355','#75cadd',19-9*drain);
    rect(c,695,300,194,80,ink,16);
    for(let i=0;i<10;i++)rect(c,708+18*i,305,8,70,steel,4);
    for(let i=0;i<10;i++){
      const a=(u*1.48+i*.11)%1;
      spot(c,536+191*a,321+a*a*32+7*Math.sin(i),8,'#b5f0ff',3);
    }
  }
  const p=Math.min(1,u/2.86),x=second?68+(459+level*130)*p*(2-p):95+497*p*(2-p);
  const y=258-24*Math.sin(Math.PI*Math.min(1,u/.95))+5*Math.sin(9*u)*(1-p);
  spot(c,x,331,86,'#0e2838aa',15);ball(c,x,y,71,x/71);
  for(let i=0;i<23;i++){
    const a=(u*1.55+i*.19)%1;
    const height=(41+i%6*13)*(1-p)*(1-drain);
    spot(c,x+Math.sin(i*7)*(46+112*a),326-4*a*(1-a)*height,1+5*(1-a),'#cffaff',2+6*(1-a));
  }
  for(let i=0;i<93;i++){
    const dx=(i*211+970-u*96)%970,dy=(i*53+u*485)%532;
    path(c,'M'+dx+' '+dy+' l-4 16','#dcfaff77',1.6);
  }
  if(second){rect(c,631,106,237,44,ink,7);label(c,'DRENAGEM   '+level+'/3',750,136,22,cream);}
  else flag(c,team,14,79,108,.06,u,141);
}

export function standFilm(c:Ctx,e:CareerScene,team:Club){
  const k=e.kind,d=e.stand!;
  const background=layer(c,b=>k==='gates'?pitch(b,team,false):stadium(b,team,venuePlan(team)));
  return (t:number)=>{
    const second=t>=3.2,u=second?t-3.2:t;
    zoom(c,k==='mosaic'&&second?1.42-.42*ease(u/1.67):1+.048*ease(u/3));
    background();
    if(k==='opening'){
      crowd(c,team,t,second?e.count!/e.total!:0);
      if(!second)works(c,team,u,e);
      else{
        flag(c,team,28,86,151,.1,t,300);flag(c,team,791,83,124,-.17,t,303);
        rect(c,300,83,360,51,ink,8);label(c,n(e.count)+' / '+n(e.total)+' PRESENTES',480,118,25,cream,338);
      }
    }else if(k==='gates')training(c,e,team,u,second);
    else if(k==='banner'){
      flag(c,team,42,76,183,.12,t,326);flag(c,team,763,63,160,-.09,t,310);
      banner(c,team,u,second);
    }else if(k==='rain')water(c,team,u,d.level!,second);
    else if(second)crowd(c,team,u,d.occupancy!/100,true);
    else{
      terrace(c,team,u,0,960,206,12,.51,3);
      seat(c,625,282,3.52,17);
      const reach=ease(u/1.46);
      const arm='M378 331 Q426 382 '+(425+140*reach)+' '+(223+91*reach);
      fan(c,team,2,u,314,194,1.72,false,true);
      path(c,arm,ink,48);path(c,arm,team.primaryColor,38);
      c.save();c.translate(440+174*ease(u/1.46),215+91*ease(u/1.46));c.rotate(-.43+.59*ease(u/1.46));
      rect(c,-72,-49,144,98,ink,5);rect(c,-68,-45,136,90,cream,4);
      badge(c,team,0,0,78);c.restore();
      spot(c,425+140*reach,223+91*reach,26,ink);spot(c,425+140*reach,223+91*reach,22,'#7a412e');rail(c,390);
    }
  };
}
