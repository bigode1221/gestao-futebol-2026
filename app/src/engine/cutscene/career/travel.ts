import type {Club} from '../../types';
import type {CareerScene,TravelKind} from '../../careerScenes';
import {badge,ease,flag,glow,gradient,label,layer,path,random,rect,spot,zoom,type Ctx} from './art';
import {athlete,locker,stadium,wavingStands} from './player';

const titles={bus:'O último ônibus',airport:'Desembarque em casa',partner:'O campo emprestado',bag:'A mala que ficou',plaza:'A praça dividida'};
export function travelText(e:CareerScene,club:Club,rival:Club,second:boolean){
  const title=titles[e.kind as TravelKind];
  if(!title)return;
  const fans=(e.count??0).toLocaleString('pt-BR');
  const date=e.returnDate?.split('-').reverse().join('/');
  const lines={
    bus:['Ainda está escuro. O último ônibus da caravana acaba de sair.',fans+' visitantes nas arquibancadas. A faixa chegou antes do time.'],
    airport:['O acesso veio fora de casa. Olha quem veio esperar no aeroporto!','“Professor, já passou da meia-noite. Podemos voltar mais tarde amanhã?”'],
    partner:['O '+rival.name+' abriu as portas do CT. O clube poupou a diária de hotel.','Em '+date+' é a nossa vez de receber o '+rival.shortName+' no CT.'],
    bag:[e.missing+' recebeu o veto médico. As chuteiras ficam.',e.player?.name+' assume a vaga e recebe o cartão de embarque.'],
    plaza:['Final continental em campo neutro. As duas torcidas tomaram a praça.',club.shortName+' · '+fans+' ingressos     /     '+rival.shortName+' · '+((e.total??0)-(e.count??0)).toLocaleString('pt-BR')]
  };
  return {title,caption:lines[e.kind as TravelKind][second?1:0]};
}

const ink='#11172b',paper='#fff3d6';
function street(c:Ctx,day:boolean){
  const rand=random(477);
  rect(c,0,0,960,540,gradient(c,0,0,0,350,...day?['#4797b4','#ffe7ad']:['#121638','#674974','#f8a165']));
  glow(c,731,130,127,'#ffce94',.48);spot(c,731,130,35,paper);
  for(let i=0;i<21;i++){
    const y=90+rand()*140,x=i*49;
    rect(c,x,y,53,320,day?'#537686':'#252844');
    for(let j=0;j<5;j++)for(let k=0;k<3;k++)rect(c,x+5+k*15,y+10+j*23,9,12,rand()>.57?'#ffc684':'#10193177');
  }
  rect(c,0,305,960,235,gradient(c,0,305,0,540,'#46485b',ink));
  for(let x=0;x<960;x+=154)rect(c,x,403,93,5,'#ffd89285');
  for(const x of [76,884]){
    rect(c,x,128,7,192,ink);rect(c,x-25,115,57,15,ink,6);
    rect(c,x-19,125,44,6,paper);glow(c,x,131,90,'#ffbf58',.7);
  }
}
function bus(c:Ctx,club:Club,x:number,y:number,scale:number,t:number){
  c.save();c.translate(x,y);c.scale(scale,scale);
  spot(c,0,0,254,'#040a1999',16);
  for(const u of [-155,156]){
    spot(c,u,-25,34,'#070c17');spot(c,u,-25,19,'#838ca0');spot(c,u,-25,12,ink);
    for(let i=0;i<6;i++)spot(c,u+Math.sin(i*1.047+t*8)*13,-25+Math.cos(i*1.047+t*8)*13,2,paper);
  }
  c.translate(0,Math.sin(t*6)*1.5);
  rect(c,-235,-192,470,153,club.primaryColor,24);
  rect(c,-234,-180,468,83,ink,15);
  for(let i=0;i<8;i++){
    const u=-224+i*57;
    rect(c,u,-174,51,68,gradient(c,u,-174,u+43,-105,'#7699aa','#233655','#09132a'),6);
    spot(c,u+23,-130,12,ink);spot(c,u+23,-112,21,ink,9);
    path(c,'M'+u+' -107 l32 -66 h13 l-32 66Z','#ffffff23');
  }
  path(c,'M-235 -91 L235 -67 V-55 L-235 -75Z',club.secondaryColor);
  rect(c,-86,-91,178,47,ink,8);label(c,club.name.toUpperCase(),12,-62,16,paper,135);
  badge(c,club,-70,-69,41);
  rect(c,215,-68,21,13,paper,4);glow(c,239,-62,78,'#ffdc80',.78,39);
  rect(c,-236,-73,12,20,'#ff6856',4);c.restore();
}
function crowd(c:Ctx,club:Club,x:number,w:number,t:number,n=24){
  const rand=random(661);
  for(let i=0;i<n;i++){
    const u=x+rand()*w,y=308+Math.floor(i/12)*30+6*Math.sin(t*5+i);
    const skin=['#9e5539','#efb37e','#713e34','#d88b5b'][i%4];
    const col=i%3?club.primaryColor:club.secondaryColor;
    rect(c,u-22,y-8,44,81,col,15);
    for(const s of [-1,1]){
      const hand=u+s*(30+Math.sin(t*4+i)*9);
      path(c,'M'+u+' '+(y+18)+' L'+hand+' '+(y-36),col,12);
      spot(c,hand,y-36,7,skin);
    }
    spot(c,u,y-19,21,ink);spot(c,u,y-16,18,skin);
    rect(c,u-20,y-37,40,13,ink,6);spot(c,u-7,y-17,2,ink);spot(c,u+7,y-17,2,ink);
    spot(c,u,y-7,4,ink,5);rect(c,u-18,y,36,8,club.secondaryColor,4);
  }
  for(let i=0;i<3;i++)flag(c,club,x+w*(i+.4)/3,157+i%2*25,Math.min(110,w/4),-.18,t+i,175);
}
function banner(c:Ctx,club:Club,y:number){
  rect(c,262,y,436,67,club.primaryColor,5);rect(c,267,y+5,426,57,ink,3);
  badge(c,club,306,y+33,48);label(c,'ATÉ O FIM  •  '+club.shortName,507,y+43,28,paper,320,'900');
}
function confetti(c:Ctx,club:Club,t:number){
  const rand=random(265);
  for(let i=0;i<105;i++){
    const x=rand()*960+Math.sin(t*4+i)*21,y=(rand()*540+t*(74+rand()*66))%540;
    rect(c,x,y,3+Math.abs(Math.sin(i+t*6))*7,5,[club.primaryColor,club.secondaryColor,paper][i%3]);
  }
}
function boot(c:Ctx,x:number,y:number,angle:number){
  c.save();c.translate(x,y);c.rotate(angle);
  for(let i=0;i<6;i++)rect(c,-78+i*32,20,11,14,'#e6aa41',3);
  path(c,'M-96 11 Q-100 -49 -81 -61 L-40 -38 L-11 -58 Q32 -14 81 -9 Q111 0 92 23 H-92Z',ink);
  path(c,'M-91 -45 L-40 -28 L-14 -44 L26 -15 L-29 6 L-62 -20Z','#e4573f');
  path(c,'M-95 16 H95 M-22 -40 l-17 20 M-9 -31 l-17 19 M4 -22 l-15 17',paper,6);c.restore();
}
export function travelFilm(c:Ctx,e:CareerScene,club:Club,rival:Club){
  const k=e.kind;
  const city=layer(c,b=>street(b,k==='plaza'));
  const arena=k==='bus'||k==='plaza'?layer(c,b=>stadium(b,k==='bus'?rival:club)):null;
  const room=k==='bag'&&e.player?layer(c,b=>locker(b,club,e.player!)):null;
  return (t:number)=>{
    const second=t>=3.2,u=second?t-3.2:t,f=ease(u/3.2);
    zoom(c,1+.046*f);
    if(k==='bus'){
      if(!second){
        city();crowd(c,club,40,340,t,Math.min(24,Math.ceil((e.count??0)/7)));
        bus(c,club,530+700*ease((u-.63)/2.8),377,1,t);
        c.save();c.translate(-520*ease(u/1.2),0);
        for(let x=0;x<460;x+=28)rect(c,x,74,9,356,ink);
        rect(c,0,89,460,12,ink);rect(c,0,339,460,14,ink);c.restore();
        banner(c,club,349);
      }else{arena!();crowd(c,club,209,525,t);banner(c,club,334+Math.sin(t*4)*4);}
    }else if(k==='airport'){
      city();
      if(!second){
        rect(c,0,72,960,205,'#0d2339cc');
        for(let x=0;x<960;x+=120)rect(c,x,70,6,214,'#6e879a');
        rect(c,207,91,546,70,ink,9);label(c,'✈   DESEMBARQUE   ↓',480,139,36,'#ffcc68');
        crowd(c,club,0,960,t,43);banner(c,club,343);confetti(c,club,t);
      }else{
        rect(c,570,84,390,250,'#28334b');rect(c,594,160,340,170,ink);
        badge(c,club,655,123,63);label(c,'CENTRO DE TREINAMENTO',806,129,18,paper,212);
        bus(c,club,-240+738*ease(u/2.7),385,1.08,t);
      }
    }else if(k==='partner'){
      rect(c,0,0,960,540,gradient(c,0,0,960,440,'#687486','#263447',ink));
      for(let x=0;x<960;x+=72)rect(c,x,0,2,540,'#05112844');
      rect(c,229,53,504,487,'#142037');rect(c,249,69,464,471,'#525765');
      rect(c,249,337,464,23,club.primaryColor);rect(c,651,368,44,9,paper,3);
      label(c,'VESTIÁRIO   •   02',480,132,24,paper);
      const flip=Math.cos(Math.PI*ease((t-1)/1.25));
      c.save();c.translate(480,234);c.scale(Math.max(.01,Math.abs(flip)),1);
      rect(c,-151,-77,302,154,ink,9);badge(c,flip>0?rival:club,0,0,122);c.restore();
      if(!second){
        const arm=655-680*ease((u-2.12)/.94);
        path(c,'M-10 513 L'+(arm-83)+' 344 L'+arm+' 271','#c68054',49);
        spot(c,arm,264,31,'#efad78',39);rect(c,arm-9,225,28,52,'#ffcb91',13);
        rect(c,arm-83,300,49,21,ink,6);
      }else{
        c.save();c.translate(480,339+220*(1-ease(u/.68)));c.rotate(-.045);
        rect(c,-224,-49,448,117,paper,7);badge(c,rival,-163,9,74);
        label(c,'RETRIBUIÇÃO NO CT',31,-10,17,ink,230);
        label(c,e.returnDate!.split('-').reverse().join('/'),31,39,41,ink);c.restore();
      }
    }else if(k==='bag'&&e.player){
      room!();
      if(!second){
        rect(c,0,0,960,540,'#08112099');rect(c,216,146,528,264,ink,48);
        rect(c,235,165,490,226,'#485263',37);badge(c,club,480,277,97);
        for(const s of [-1,1]){
          const lift=ease((u-(s<0?.35:1.32))/1.25);
          boot(c,480+s*(118+145*lift),278-420*lift,s*(.99+.64*lift));
        }
        label(c,e.missing!.toUpperCase(),480,132,26,paper,384);
      }else{
        c.save();c.translate(-193,23);c.scale(.94,.94);athlete(c,club,e.player,u);c.restore();
        c.save();c.translate(668+510*(1-ease(u/.9)),278);c.rotate(-.075);
        rect(c,-200,-94,400,188,paper,15);rect(c,-200,-94,400,47,ink,10);
        label(c,'CARTÃO DE EMBARQUE',0,-63,21,paper);badge(c,club,-142,21,73);
        label(c,e.player.name,37,0,25,ink,245);label(c,rival.city.toUpperCase(),37,30,17,ink,228);
        for(let i=0;i<63;i++)rect(c,-85+i*4,49,i%3?1:3,23,ink);c.restore();
      }
    }else{
      const divide=960*(e.total?e.count!/e.total:.5);
      if(second){arena!();wavingStands(c,club,t);}else city();
      crowd(c,club,0,divide,t,32);crowd(c,rival,divide,960-divide,t+.75,32);
      if(!second)bus(c,club,-289+1610*f,424,.95,t);
      else{
        rect(c,254,94,452,112,ink,18);badge(c,club,341,150,86);badge(c,rival,619,150,86);
        label(c,'FINAL',480,161,27,paper);confetti(c,club,t);
      }
    }
    rect(c,0,0,960,540,'rgba(4,8,22,'+(.76*(1-ease(Math.abs(t-3.2)/.19)))+')');
  };
}
