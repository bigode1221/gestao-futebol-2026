import {clubTitles,type ClubKind} from '../../clubStories';
import type {CareerScene} from '../../careerScenes';
import type {Club} from '../../types';
import {badge,ease,glow,gradient,label,layer,path,rect,spot,zoom,type Ctx} from './art';
import {locker,stadium,wavingStands} from './player';
import {playerCutout,terrace} from './cast';
import {chair} from '../props';

const ink='#101929',white='#fff8e6',gold='#ffc657';
export function clubText(e:CareerScene,second:boolean){
  const title=clubTitles[e.kind as ClubKind];
  if(!title)return;
  const a=e.player!.name,b=e.partner?.name;
  const lines:Record<ClubKind,string[]>={
    debut:['“A manga ficou grande, mas hoje eu não troco essa camisa por nada.”',
      '“Olha o '+a+'! Tira uma foto do número dele!” · '+e.detail],
    freeKick:['“Mais uma, '+b+'! Agora vou tentar por cima da barreira.”',
      'Treino de faltas encerrado. '+e.detail+'. Hora de recuperar.'],
    lunch:['“Senta aqui, '+a+'. Guardamos um lugar pra você.”',
      b+' acompanha o primeiro treino da dupla. Função em foco · '+e.detail],
    clearance:['“Pode deixar o colete comigo, '+a+'. Você voltou ao grupo.”',
      'Liberado para treinar. O ritmo volta aos poucos. '+e.detail],
    key:['“Essa chave era minha desde a primeira vez que defendi esse gol.”',
      '“Agora é sua, '+a+'. Amanhã a gente treina junto.”']
  };
  return {title,caption:lines[e.kind as ClubKind][Number(second)],speaker:
    (e.kind==='key'||e.kind==='lunch'&&!second)?b:e.kind==='clearance'?'Fisioterapia':e.kind==='debut'&&second?'Arquibancada':e.kind==='freeKick'&&second?'Preparação física':a};
}

export function pitch(c:Ctx,team:Club,night:boolean){
  rect(c,0,0,960,540,gradient(c,0,0,0,304,...night?['#091628','#294c65','#977876']:['#62aacb','#d4e7dd','#ffdc99']));
  for(let i=0;i<25;i++){
    const h=50+Math.sin(i*53)*34;
    rect(c,i*40,253-h,42,h+30,night?'#1d2d43':'#74949c');
    for(let j=0;j<3;j++)rect(c,6+i*40+j*10,260-h,5,7,night?gold:'#577584');
    spot(c,i*40,251,42,night?'#0d2a32':'#326047',35+Math.sin(i*33)*10);
  }
  for(const x of [114,795]){
    rect(c,x,91,8,203,ink);rect(c,x-57,66,122,52,ink,6);
    for(let i=0;i<10;i++)rect(c,x-49+i%5*22,72+Math.floor(i/5)*22,18,16,night?white:'#738698',3);
    if(night){glow(c,x,95,172,'#ffdfac',.67);path(c,'M'+(x-44)+' 90 l-114 295 h390 L'+(x+45)+' 90Z','#ffdfb214');}
  }
  rect(c,0,274,960,266,gradient(c,0,274,0,540,night?'#337459':'#52a560','#123b3b'));
  for(let i=-5;i<6;i+=2)path(c,'M'+(480+110*i)+' 274 h110 L'+(480+232*(i+1))+' 540 h-232Z','#bce86613');
  rect(c,0,261,960,31,team.primaryColor);
  for(let i=0;i<7;i++)label(c,team.shortName,65+140*i,282,16,white,118);
  path(c,'M0 399 H960 M563 540 L605 294','#e1efdb99',4);
  rect(c,612,158,284,156,'#15263666');
  for(let x=612;x<=896;x+=14)rect(c,x,158,1,156,'#ffffff66');
  for(let y=158;y<=314;y+=12)rect(c,612,y,284,1,'#ffffff66');
  path(c,'M612 315 V158 H896 V315',white,7);
}
export function ball(c:Ctx,x:number,y:number,r:number,spin:number){
  c.save();c.translate(x,y);c.rotate(spin);c.scale(r/20,r/20);
  spot(c,0,0,21,ink);spot(c,0,0,19,white);
  path(c,'M0 -9 L9 -2 L5 8 H-5 L-9 -2Z',ink);
  for(let i=0;i<5;i++){c.rotate(Math.PI*.4);path(c,'M-7 -18 L0 -13 L7 -18 Q0 -21 -7 -18Z',ink);rect(c,-.65,-15,1.3,7,ink);}
  c.restore();
}
export function glove(c:Ctx,x:number,y:number,rot:number){
  c.save();c.translate(x,y);c.rotate(rot);
  const d='M-22 24 Q-42 -5 -40 -15 Q-38 -23 -27 -14 L-21 -9 L-20 -39 Q-15 -49 -10 -39 L-9 -23 L-7 -50 Q0 -60 5 -49 L5 -24 L10 -44 Q16 -50 20 -40 L18 -19 L23 -31 Q31 -35 31 -23 L23 23 Z';
  path(c,d,white);path(c,d,ink,3);rect(c,-23,16,47,17,ink,3);
  path(c,'M-16 -9 L18 -19 L1 -4 L18 -7 L-9 12Z','#f27f47');c.restore();
}
function cafeteria(c:Ctx,team:Club){
  rect(c,0,0,960,540,gradient(c,0,0,0,540,'#284352','#e7ba80'));
  for(const x of [30,664]){
    rect(c,x,76,266,205,ink,8);rect(c,x+8,84,250,190,gradient(c,0,80,0,275,'#86c2dc','#ffdf9e'));
    for(let i=0;i<7;i++)spot(c,x+22+i*35,249,22,'#417464',28+Math.sin(i)*13);
    rect(c,x+125,80,10,200,ink);rect(c,x,191,260,7,ink);
  }
  rect(c,0,268,960,42,team.primaryColor);badge(c,team,480,150,110);
  for(const x of [159,803]){
    rect(c,x,0,4,87,ink);spot(c,x,83,54,ink,22);spot(c,x,92,46,white,8);glow(c,x,101,149,'#ffca7e',.48);
  }
}
function plate(c:Ctx,x:number,t:number){
  spot(c,x,395,96,'#40292980',22);spot(c,x,388,88,white,21);
  spot(c,x-21,384,46,'#f2d69c',15);spot(c,x+24,384,29,'#783423',14);
  for(let i=0;i<4;i++)spot(c,x+38+i*5,382-5*(i%2),12,'#539443',8);
  rect(c,x-115,331,37,58,'#bbebfa',6);rect(c,x-112,348+Math.sin(t*4)*2,31,36,'#4294bc',4);
  for(let i=0;i<3;i++){
    const u=(i/3+t*.65)%1;
    path(c,'M'+(x-25+i*17)+' '+(372-53*u)+' q'+Math.sin(t*5+i)*13+' -9 0 -23','rgba(255,252,236,'+(.42*Math.sin(Math.PI*u))+')',3);
  }
}

export function clubFilm(c:Ctx,e:CareerScene,team:Club,soft=false){
  const a=e.player!,b=e.partner??team.players.find(p=>p.name!==a.name)??a;
  const k=e.kind;
  const first=layer(c,d=>{
    if(k==='freeKick')pitch(d,team,true);
    else if(k==='lunch')cafeteria(d,team);
    else locker(d,team,k==='key'?b:a);
  });
  const last=layer(c,d=>{
    if(k==='debut')stadium(d,team);
    else if(k==='key')locker(d,team,a);
    else pitch(d,team,k==='freeKick');
  });
  return (t:number)=>{
    const second=t>=3.2,u=second?t-3.2:t;
    zoom(c,1+.056*ease(u/3.15),480,252);
    if(second)last();else first();
    if(k==='debut'){
      if(!second){
        const wrap=ease((u-.42)/1.14),x=418+13*Math.sin(u*3);
        playerCutout(c,team,a,u,316,200,1.64,'speak',{x:x+94,y:335},{x:x-62+53*wrap,y:368-44*wrap});
        path(c,'M375 295 Q440 302 478 291 L476 368 Q409 396 368 366Z',team.primaryColor);
        path(c,'M389 369 Q448 378 476 357',team.secondaryColor,9);
        c.save();c.translate(x,332);c.rotate(-.14);
        rect(c,0,-26,14+42*wrap,54,'#f0f2dd',5);
        for(let i=0;i<4;i++)rect(c,3+wrap*i*12,-24,2,50,'#b4bdbd');
        const turn=wrap*9.42;
        spot(c,20+38*wrap,Math.cos(turn)*32,21,white);spot(c,20+38*wrap,Math.cos(turn)*32,11,ink);
        c.restore();
      }else{
        wavingStands(c,team,t);terrace(c,team,t,0,960,304,6,1.03,5);
        const rise=ease(u/.8),x=480+10*Math.sin(u*3);
        c.save();c.translate(x,495-242*rise);c.rotate(.036*Math.sin(u*3));
        rect(c,-155,-87,310,174,ink,18);rect(c,-143,-77,268,151,team.primaryColor,9);
        label(c,a.name.toUpperCase(),-11,-34,18,white,199);
        label(c,String(a.shirtNumber??''),-11,54,89,white,142);
        spot(c,137,0,10,white);for(const s of [-1,1]){spot(c,s*164,43,32,'#c68652',47);rect(c,s*165-18,36,36,190,'#c68652',15);}
        c.restore();
        if(!soft)glow(c,620,242,327,'#fffef5',.9*Math.exp(-((u-1.54)**2)/.009));
      }
    }else if(k==='freeKick'&&!second){
      const approach=ease(u/.89),swing=ease((u-.61)/.29),strike=ease((u-.91)/.28),flight=ease((u-1.02)/1.17);
      playerCutout(c,team,b,u,479,161,.82,'wait');
      playerCutout(c,team,a,u,108+116*approach,143,1.04,'wait',undefined,undefined,
        (-.59*swing+1.59*strike)*(1-ease((u-1.23)/.63)));
      const x=281+540*flight,y=400-188*flight-129*Math.sin(flight*Math.PI)+92*ease((u-2.18)/.72);
      spot(c,x,425-110*flight,22,'#03161975',6);ball(c,x,y,17-6*flight,u*13);
      if(u>2.1)path(c,'M613 158 Q'+(834+13*Math.sin(24*u))+' 198 896 314','#fffffe77',2);
    }else if(k==='lunch'&&!second){
      const pull=ease(u/1.17),seat=ease((u-1.25)/.72);
      chair(c,560+108*pull,309,1.5);
      playerCutout(c,team,b,u,321+76*pull,193,1.53,'speak',{x:467+110*pull,y:279});
      playerCutout(c,team,a,u,1110-445*ease((u-.48)/1.22),149+64*seat,1.49,'wait');
      rect(c,-20,361,1010,202,gradient(c,0,361,0,500,'#b67745','#482737'));
      plate(c,343,u);plate(c,690,u+.5);
    }else if(k==='clearance'&&!second){
      const take=ease((u-.6)/1.15),fold=ease((u-1.85)/.76);
      const x=325+244*take,y=337-71*Math.sin(Math.PI*take)+32*fold;
      playerCutout(c,team,a,u,312,196,1.58,'wait');
      playerCutout(c,team,b,u,660,195,1.54,'work',{x:751,y:354},{x:539-112*Math.sin(take*Math.PI),y:y-22});
      c.save();c.translate(x,y);c.rotate(.23*Math.sin(take*Math.PI));c.scale(1-.44*fold,1-.39*fold);
      const bib='M-92 -60 L-45 -81 Q0 -16 45 -81 L92 -60 Q64 -13 101 22 L104 119 H-102 L-101 22 Q-68 -17 -92 -60Z';
      path(c,bib,'#d2f954');path(c,bib,ink,4);badge(c,team,0,16,55);
      rect(c,-98,80,197,12,'#82aa32');c.restore();
    }else if(k==='key'){
      const pass=ease((t-1.34)/1.55),raise=second?ease(u/.9):0;
      const x=433+94*pass+10*Math.sin(t*3),y=314-36*Math.sin(pass*Math.PI)-92*raise;
      playerCutout(c,team,b,t,289,189,1.56,second?'wait':'speak',{x:second?402:433+84*pass,y:second?341:y});
      playerCutout(c,team,a,t,659,188,1.56,second?'speak':'wait',undefined,{x:second?x:535,y:second?y:327});
      c.save();c.translate(x,y);c.rotate(Math.sin(t*6)*.29);
      spot(c,0,0,16,gold);spot(c,0,0,9,ink);rect(c,-6,12,12,57,gold,2);
      rect(c,3,43,17,10,gold);rect(c,3,58,13,8,gold);
      rect(c,-52,14,43,39,team.primaryColor,8);badge(c,team,-31,33,29);c.restore();
      glove(c,103,327+Math.sin(t*4)*3,-.24);glove(c,160,323,.28);
    }else if(k==='lunch'){
      const travel=ease((u-.4)/1.04),back=ease((u-1.71)/1.08);
      for(const x of [399,486,575])path(c,'M'+x+' 363 l16 34 h-32Z','#ff8a32');
      playerCutout(c,team,b,u,229,141,1.03,'wait',undefined,undefined,Math.sin(ease(u/.87)*Math.PI)*.8);
      playerCutout(c,team,a,u,735,139,1.04,'wait',undefined,undefined,-Math.sin(ease((u-1.34)/.85)*Math.PI)*.84);
      ball(c,304+386*(travel-back),399-27*Math.sin(Math.PI*(travel+back)),17,u*8);
    }else{
      const night=k==='freeKick';
      playerCutout(c,team,night?b:a,u,317,199,1.68,night?'tired':'wave');
      playerCutout(c,team,night?a:b,u,656,203,1.51,'speak');
      if(night){
        rect(c,385,64,190,59,ink,9);label(c,'21:47',480,104,34,gold,155,'700','monospace');
        const off=ease((u-2.72)/.5);
        rect(c,0,0,960,540,'rgba(0,6,22,'+off*.7+')');
      }else{
        ball(c,831-365*ease(u/2.9),415-64*Math.abs(Math.sin(u*4))*Math.exp(-u*.7),19,-u*6);
      }
    }
    rect(c,0,0,960,540,'rgba(8,11,27,'+.72*(1-ease(Math.abs(t-3.2)/.17))+')');
  };
}
