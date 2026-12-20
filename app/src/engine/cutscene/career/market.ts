import type {CareerScene} from '../../careerScenes';
import type {Club} from '../../types';
import {marketTitles,type MarketKind} from '../../marketStories';
import {badge,ease,glow,gradient,label,layer,path,rect,spot,zoom,type Ctx} from './art';
import {playerCutout,terrace} from './cast';
import {locker,stadium,wavingStands} from './player';

const ink='#101529',cream='#fff4da',gold='#ffcd68';
const last=(name:string)=>name.trim().split(/\s+/).at(-1)!.toUpperCase();
export function marketText(e:CareerScene,second:boolean){
  const title=marketTitles[e.kind as MarketKind];
  if(!title||!e.player)return;
  const name=e.player.name;
  const lines:Record<MarketKind,string[]>={
    photographer:['“Deixa a camisa ali. A foto oficial só depois do registro.”',
      'Registro confirmado. “Olha pra cá, '+name+'!”'],
    successor:['“Devagar com a costura. Esse 9 ainda tem muito jogo pela frente.”',
      'A camisa 9 de '+e.missing+' agora é de '+name+'.'],
    oldShirt:['No meio da torcida, uma camisa com o nome de '+name+'.',
      e.notes?.[0]??(e.detail==='good'?'A arquibancada canta o nome dele. “Também senti saudade!”':
      e.detail==='tense'?'Entre vaias e aplausos, ele segue em silêncio.':'Hoje ele defende outras cores. A camisa antiga continua na arquibancada.')]
  };
  const voices={photographer:'Fotógrafo',successor:'Rouparia',oldShirt:second?name:'Arquibancada'};
  return {title,speaker:voices[e.kind as MarketKind],caption:lines[e.kind as MarketKind][Number(second)]};
}

function jersey(c:Ctx,team:Club,name:string,num:number|undefined,x:number,y:number,s:number,angle:number){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  const shape='M-43 0 Q-82 7 -112 28 L-160 99 L-105 125 L-88 99 L-94 251 Q0 262 94 251 L88 99 L105 125 L160 99 L112 28 Q82 7 43 0 Q0 29 -43 0Z';
  path(c,shape,team.primaryColor);path(c,shape,ink,4);
  c.save();c.clip(new Path2D(shape));
  for(let u=-158;u<160;u+=9)rect(c,u,0,3,260,'#ffffff0b');
  path(c,'M-148 78 L-94 106 M148 78 L94 106 M-100 240 H100 M-48 0 Q0 35 48 0',team.secondaryColor,11);
  path(c,'M-112 34 L-52 6 M112 34 L52 6','#ffffffa0',4);
  path(c,'M-97 101 L-67 157 L-80 128 L-83 258 L-112 250 M90 120 L67 181 L83 165 L66 249 L106 255','#06081944');
  rect(c,-170,0,340,265,gradient(c,-160,0,163,22,'#19142980','#ffe4a326','#ffffff04','#090c2861'));
  rect(c,-78,38,156,37,ink,5);
  label(c,name,0,65,24,cream,143,'900');
  if(num){
    c.font='900 137px Arial';c.lineWidth=6;c.strokeStyle=ink;c.textAlign='center';
    c.strokeText(String(num),0,202,152);label(c,String(num),0,202,137,cream,152,'900');
  }else badge(c,team,0,144,93);
  c.restore();c.restore();
}

function camera(c:Ctx,x:number,y:number,t:number){
  c.save();c.translate(x,y);c.rotate(.04*Math.sin(t*4));
  rect(c,-85,-48,170,99,'#191c2c',16);
  rect(c,-32,-75,73,32,ink,8);rect(c,-25,-69,59,18,cream,4);
  rect(c,-72,-54,26,7,'#dde2ee',3);
  for(const [r,col] of [[47,'#080e20'],[41,'#afb3bd'],[37,'#1d2f4a'],[28,'#090e22'],[19,'#315576']] as const)spot(c,0,0,r,col);
  spot(c,-9,-9,9,'#f0feffab');spot(c,61,-28,5,'#fa4740');
  for(const side of [-1,1]){spot(c,side*82,16,19,'#ce8759',26);rect(c,side*82-10,1,19,8,'#f4ba7e',4);}
  c.restore();
}

function workbench(c:Ctx,team:Club){
  rect(c,0,0,960,540,gradient(c,0,0,870,460,'#422e30','#ad7147','#674030'));
  for(let i=0;i<9;i++){rect(c,i*120,0,4,540,'#39192770');rect(c,i*120+4,0,2,540,'#ffd69838');}
  for(const [i,color] of [cream,team.primaryColor,team.secondaryColor].entries()){
    const x=107+66*i,y=145-14*(i%2);
    rect(c,x-24,y,48,52,color,5);
    for(let j=0;j<9;j++)rect(c,x-24,y+j*6,48,2,'#09092333');
    spot(c,x,y,26,cream,9);spot(c,x,y,8,ink,4);
  }
  c.save();c.translate(786,238);c.rotate(.36);rect(c,0,-170,38,380,gold,4);
  for(let j=0;j<42;j++)rect(c,0,-165+j*9,j%5?9:20,2,ink);c.restore();
}

export function marketFilm(c:Ctx,e:CareerScene,team:Club,rival:Club,soft=false){
  const p=e.player!,name=last(p.name);
  const crew=team.players.find(a=>a.faceSeed!==p.faceSeed)??p;
  const photo=e.kind==='photographer',replacement=e.kind==='successor';
  const background=layer(c,d=>photo?locker(d,team,p):replacement?workbench(d,team):stadium(d,team));
  const dressing=replacement?layer(c,d=>locker(d,team,p)):undefined;
  return (t:number)=>{
    const second=t>=3.2,u=second?t-3.2:t;
    zoom(c,1+.045*ease(u/3),480,238);
    if(replacement&&second)dressing!();else background();
    if(photo){
      const lift=second?ease((u-.3)/.63):1-ease((u-.35)/.88);
      const x=219+8*Math.sin(t*2),y=346-142*lift;
      playerCutout(c,team,crew,t,x,193,1.51,'work',{x:x+84,y},{x:x-84,y});
      camera(c,x,y,t);
      if(!second){
        const tick=Math.floor(u*3);
        spot(c,760,196,79,ink);spot(c,760,196,69,cream);
        for(let i=0;i<12;i++)spot(c,760+Math.cos(i*Math.PI/6)*57,196+Math.sin(i*Math.PI/6)*57,3,ink);
        path(c,'M725 174 L760 196',ink,6);
        path(c,'M760 196 l'+Math.sin(tick*.524)*53+' '+(-53*Math.cos(tick*.524)),'#cf352d',4);
        rect(c,641,299,237,49,ink,7);label(c,'AGUARDANDO'+'.'.repeat(tick%4),759,330,20,gold,215);
      }else{
        const enter=ease(u/.84),raise=ease((u-.5)/.63);
        const px=1100-476*enter,py=408-133*raise+5*Math.sin(u*5);
        playerCutout(c,team,p,u,px,172,1.42,'speak',{x:px+116,y:py+42},{x:px-116,y:py+42});
        jersey(c,team,name,p.shirtNumber,px,py,.85,.03*Math.sin(u*4));
        if(!soft)for(const at of [1.37,2.37])glow(c,x,y-62,611,'#d9faff',.94*Math.exp(-((u-at)**2)/.008));
      }
    }else if(replacement){
      if(!second){
        const progress=ease((u-.27)/1.41),press=ease((u-1.76)/.69);
        jersey(c,team,name,9,480,78,1.29,0);
        c.save();c.beginPath();c.rect(378+204*progress,125,210,53);c.clip();
        rect(c,378,126,204,51,ink);label(c,last(e.missing!),480,162,29,cream,179,'900');c.restore();
        const x=379+201*progress;
        if(u<1.82){
          path(c,'M184 151 Q313 66 '+x+' 137',cream,2);
          c.save();c.translate(x,148);c.rotate(.72);
          for(const side of [-1,1]){
            c.save();c.rotate(side*(.11+.19*Math.abs(Math.sin(u*17))));
            path(c,'M-56 0 L43 -4 L67 2 L-56 5Z','#d6e5eb');
            spot(c,-68,1,19,ink);spot(c,-68,1,10,'#895434');c.restore();
          }
          spot(c,0,0,5,gold);c.restore();
        }else{
          const y=147-245*(1-press)+249*ease((u-2.63)/.56);
          path(c,'M371 '+y+' q37 -59 110 -59 h82 q38 34 31 59Z','#23455a');
          rect(c,370,y,225,16,'#d8dbcb',7);rect(c,444,y-71,125,28,ink,12);
          rect(c,475,y-220,67,163,team.primaryColor,16);spot(c,506,y-69,38,'#db955e',26);
          for(let j=0;j<5;j++)glow(c,396+43*j,y-38-38*Math.sin(t*5+j),58,'#fffdeb',.26*press);
        }
      }else{
        const stand=203+ease(u/1.05)*70;
        playerCutout(c,team,crew,u,stand,196,1.54,'speak',{x:stand+142,y:326});
        playerCutout(c,team,p,u,686,189,1.6,'wave',undefined,{x:556,y:323});
        jersey(c,team,name,9,480,289+6*Math.cos(u*5),.81,.065*Math.sin(u*4));
      }
    }else{
      wavingStands(c,team,t);
      if(!second){
        terrace(c,team,t,0,960,298,6,1.08,3);
        const lift=ease(u/.82),x=482+18*Math.sin(u*3),y=478-290*lift+10*Math.sin(u*5);
        for(const side of [-1,1]){
          const hand=x+side*129;
          path(c,'M'+(hand+side*45)+' 565 L'+hand+' '+(y+47),'#be8157',55);
          spot(c,hand,y+40,31,'#d6996e');
        }
        jersey(c,team,name,e.count,x,y,1.18,.059*Math.sin(u*4));
      }else{
        const warm=e.detail==='good',cold=e.detail==='tense';
        const goal=e.notes?.[1]==='goal',heir=e.notes?.[1]==='heir';
        const x=175+318*ease(u/1.36);
        const lift=goal?ease((u-.45)/.8):0;
        playerCutout(c,rival,p,u,x,196-(goal&&!warm?Math.abs(Math.sin(u*7))*23:0),1.67,warm?'wave':cold?'work':'wait',
          goal?{x:x+88,y:324-lift*145}:warm?undefined:{x:x+43,y:342+8*Math.sin(t*3)},
          goal?{x:x-84,y:321-lift*144}:undefined);
        terrace(c,team,t,-12,311,415,2,1.28,3,true);
        terrace(c,team,t,685,283,421,2,1.28,6,true);
        if(heir){
          const y=512-209*ease((u-.38)/1.05)+9*Math.sin(t*6);
          for(const a of [153,787]){
            path(c,'M'+a+' 575 L'+a+' '+y,'#ad684a',51);
            spot(c,a,y,32,'#e2a379');
          }
          rect(c,92,y-32,776,67,team.primaryColor,8);
          for(const a of [111,138,793,820])rect(c,a,y-32,15,67,cream);
          rect(c,191,y-22,578,46,ink,8);
          label(c,team.name.toUpperCase(),480,y+11,30,cream,545);
        }
      }
    }
    rect(c,0,0,960,540,'rgba(6,10,24,'+(.75*(1-ease(Math.abs(t-3.2)/.17)))+')');
  };
}
