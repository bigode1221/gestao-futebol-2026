import type {CareerScene} from '../../careerScenes';
import type {Club} from '../../types';
import {pitchTitles,type PitchKind} from '../../pitchStories';
import {badge,ease,gradient,label,layer,path,rect,spot,zoom,type Ctx} from './art';
import {ball,glove,pitch} from './club';
import {stadium,wavingStands} from './player';
import {playerCutout} from './cast';

const ink='#11172b',paper='#fff6dc',gold='#ffcd45',mint='#7ef9cb';
export function pitchText(e:CareerScene,second:boolean){
  const k=e.kind as PitchKind,title=pitchTitles[k];
  if(!title)return;
  const a=e.player!.name,b=e.partner?.name??'';
  const lines:Record<PitchKind,[string,string][]>={
    note:[[a,'“O professor mandou. Lê antes de a bola voltar!”'],[b,'“Pode deixar comigo.” · Função em campo · '+e.detail]],
    bottle:[['Analista','“Deixei as cobranças que a gente viu na fita da garrafa.”'],[a,'“Onde ficou em branco, vou esperar o cara bater.”']],
    routine:[['No treino','“Quando eu levantar a mão, dispara!” · Escanteio · '+e.detail],['Replay · Gol',a+' cobrou, '+b+' marcou. Igualzinho ao treino!']],
    band:[[a,'“Vem cá, '+b+'. Agora é com você.”'],[b,'“Cabeça erguida, pessoal! Vamos juntos até o fim!”']],
    radio:[['Banco de reservas','“Aumenta aí... saiu gol no outro jogo!” · '+e.notes?.[0]],['Auxiliar','“Professor, a gente '+e.notes?.[1]+'! Vamos mexer no ataque?” · '+e.detail]]
  };
  const [speaker,caption]=lines[k][Number(second)];
  return {title,speaker,caption};
}

export function armband(c:Ctx,x:number,y:number,angle:number,scale:number){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  rect(c,-51,-32,102,64,ink,12);
  rect(c,-47,-28,94,56,gradient(c,-47,0,47,0,'#ce7027',gold,'#ffe889','#d78321'),9);
  for(const a of [-20,16])rect(c,-47,a,94,4,ink);
  rect(c,-21,-26,42,52,gold,5);label(c,'C',0,16,46,ink);
  c.restore();
}

function bottle(c:Ctx,e:CareerScene,x:number,y:number,size:number,angle:number,t:number){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  const body='M-46 -113 L-46 -88 Q-84 -78 -84 -48 V111 Q-84 127 -65 127 H65 Q84 127 84 111 V-48 Q84 -78 46 -88 V-113Z';
  path(c,body,gradient(c,-85,0,84,0,'#207e97','#b4edf9','#70c6da','#216283'));path(c,body,ink,5);
  c.save();c.clip(new Path2D(body));
  path(c,'M-90 -32 Q-34 '+(-52+20*Math.sin(t*6))+' 90 -30 V137 H-90Z','#018eb7');
  for(let i=0;i<10;i++)spot(c,-65+(i*31)%130,119-(i*31+t*45)%142,3,'#c9fbff99');
  rect(c,-74,-74,10,181,'#ffffff73',5);c.restore();
  rect(c,-19,-148,38,29,ink,5);rect(c,-52,-129,104,31,ink,6);rect(c,-48,-125,96,21,'#ed643b',5);
  for(let i=-41;i<=41;i+=9)rect(c,i,-123,3,16,'#ffbe83');
  rect(c,-91,-57,182,153,paper,4);label(c,'GOLS / BATIDAS',0,-36,15,ink);
  e.notes?.forEach((line,i)=>{
    const [name,record]=line.split('|'),y=-12+i*23;
    rect(c,-79,y+4,158,1,'#a5aea9');label(c,name,-31,y,17,ink,92);
    label(c,record,48,y,18,'#1e5899',62);
  });
  c.restore();
}

function radio(c:Ctx,x:number,y:number,t:number){
  c.save();c.translate(x,y);c.rotate(-.14+.04*Math.sin(5*t));
  path(c,'M-49 -44 L-82 -164',ink,9);path(c,'M-49 -44 L-82 -164','#a3bac4',4);spot(c,-82,-164,7,ink);
  rect(c,-66,-64,133,131,ink,15);rect(c,-59,-57,119,113,'#454f62',10);
  rect(c,-46,-44,92,35,ink,5);label(c,'91.7 FM',0,-21,20,mint);
  for(let i=0;i<5;i++)rect(c,-45,2+9*i,51,5,ink,2);
  spot(c,30,21,19,ink);spot(c,30,21,14,gold);
  path(c,'M30 21 l'+(10*Math.sin(t*3))+' -10',ink,4);
  for(let i=0;i<3;i++){
    c.globalAlpha=.45+.4*Math.sin(10*t-i);
    c.beginPath();c.arc(44,-24,42+i*18,-.75,.75);c.lineWidth=6;c.strokeStyle=gold;c.stroke();
  }
  c.restore();
}

function corner(c:Ctx,e:CareerScene,team:Club,u:number,second:boolean){
  const short=e.detail==='curto',far=e.detail==='segunda trave';
  const run=ease((u-.43)/1.23),flight=ease((u-.6)/1.06),finish=ease((u-1.66)/.58);
  const end=short?379:far?600:481;
  const leap=short?0:Math.sin(Math.PI*ease((u-1.23)/.91));
  const x=end-(short?70:173)*(1-run),y=191-50*leap-5*Math.sin(16*u)*(1-run);
  if(second){
    rect(c,612,158,284,156,'#17294677');
    for(let i=0;i<21;i++)path(c,'M'+(612+i*14)+' 158 q'+(u>2.15?12*Math.sin(u*21):0)+' 72 0 156','#e5ffff88',1.4);
    for(let i=0;i<13;i++)rect(c,612,158+i*13,285,1,'#e5ffff88');
    path(c,'M612 315 V158 H896 V315',paper,7);
  }
  if(second&&e.keeper){
    const dive=ease((u-1.72)/.55),dir=far?1:-1;
    c.save();c.translate(752+dir*dive*47,245+36*dive-20*Math.sin(Math.PI*dive));
    c.rotate(-dir*dive*1.27);
    playerCutout(c,{...team,primaryColor:'#efa332',secondaryColor:ink},e.keeper,u,0,-50,.49,'wait',
      {x:56,y:6-90*dive},{x:-56,y:6-90*dive});
    c.scale(.38,.38);
    glove(c,147,16-237*dive,.44);glove(c,-147,16-237*dive,-.44);
    c.restore();
  }
  rect(c,46,251,6,155,paper);path(c,'M50 251 l65 16 -65 22Z','#ff7043');
  if(!second){
    c.save();c.setLineDash([12,11]);c.lineDashOffset=-u*52;
    path(c,'M200 393 Q315 '+(short?374:-23)+' '+(end+40)+' '+(short?375:136),gold,5);c.restore();
  }
  const kick=(at:number)=>(-ease((u-at+.28)/.19)*.5+1.55*ease((u-at+.11)/.17))*(1-ease((u-at-.09)/.39));
  playerCutout(c,team,e.player!,u,89+56*ease(u/.5),160,.94,'wait',undefined,{x:58,y:113+174*ease(u/.68)},kick(.6));
  spot(c,x,400,58-20*leap,'#0b202865',9);
  playerCutout(c,team,e.partner!,u,x,y,.79,second&&u>2.15?'wave':'wait',undefined,undefined,short?kick(1.66):.42*Math.sin(u*15)*(1-run));
  const tx=end+39,ty=short?383:120;
  const bx=200+(tx-200)*flight+((far?841:694)-tx)*finish;
  const by=393+(ty-393)*flight-(short?12:121)*Math.sin(Math.PI*flight)+(222-ty)*finish+78*ease((u-2.24)/.58);
  spot(c,bx,410-102*finish,16,'#101b2866',5);ball(c,bx,by,16-5*finish,u*14);
  rect(c,384,73,192,37,ink,12);label(c,second?'REPLAY  •  GOL':'CT  /  ENSAIO',480,99,21,second?mint:gold);
}

export function pitchFilm(c:Ctx,e:CareerScene,team:Club){
  const a=e.player!,b=e.partner??a,k=e.kind;
  const ground=layer(c,d=>stadium(d,team));
  const training=k==='routine'?layer(c,d=>pitch(d,team,false)):null;
  return (t:number)=>{
    const second=t>=3.2,u=second?t-3.2:t;
    zoom(c,1+.05*ease(u/3.2));
    if(training&&!second)training();
    else{
      ground();wavingStands(c,team,t);
      rect(c,0,349,960,191,gradient(c,0,349,0,490,'#4b9458','#153e37'));
      path(c,'M0 418 H960 M435 540 L502 349','#f6ffdcaa',5);
    }
    const give=ease((u-.27)/1.45),take=ease((u-1.54)/1.2);
    if(k==='routine')corner(c,e,team,u,second);
    else if((k==='note'||k==='band')&&!second){
      const x=337+152*give+89*take,y=351-89*give+45*take+5*Math.sin(6*u);
      playerCutout(c,team,a,u,199+90*give,188+6*Math.sin(u*10)*(1-give),1.48,'speak',{x:x-41-164*take,y:y+8+68*take});
      playerCutout(c,team,b,u+.4,729-37*give,185,1.51,'wait',undefined,{x:x+40+208*(1-give),y:y+16+29*(1-give)});
      if(k==='band')armband(c,x,y,.32-.56*give+.39*take,1.13);
      else{
        c.save();c.translate(x,y);c.rotate(-.26+.35*give-.2*take);
        rect(c,-63,-40,126,80,ink,6);rect(c,-59,-36,118,72,paper,3);
        path(c,'M-59 -36 L0 11 L59 -36','#e2c88c',3);
        badge(c,team,0,8,31);c.restore();
      }
    }else if(k==='note'){
      const open=ease(u/.64);
      playerCutout(c,team,b,u,692,194,1.76,'speak',undefined,{x:486,y:342});
      c.save();c.translate(333,267-36*open+5*Math.sin(u*5));c.rotate(-.13+.08*open);c.scale(1,.23+.77*open);
      rect(c,-181,-138,362,276,ink,8);rect(c,-176,-133,352,266,paper,6);
      rect(c,-176,-4,352,6,'#dcca9e');badge(c,team,-135,-96,44);label(c,e.detail!,20,-87,26,ink,240);
      rect(c,-136,-56,272,159,'#237060',5);rect(c,-128,20,256,2,paper);
      c.strokeStyle=paper;c.lineWidth=2;c.beginPath();c.arc(0,20,31,0,Math.PI*2);c.stroke();
      for(const dx of [-92,0,92])spot(c,dx,79,10,paper);
      const move=ease((u-.75)/1.53);
      path(c,'M-88 44 Q-25 42 12 -21 M-12 -16 L12 -21 L11 4',gold,5);
      spot(c,-88+100*move,44-65*move*move,15,ink);spot(c,-88+100*move,44-65*move*move,11,gold);
      c.restore();
    }else if(k==='band'){
      const lift=ease((u-.7)/.81);
      playerCutout(c,team,a,u,172-126*ease(u/3),213,1.13,'wave');
      playerCutout(c,team,b,u,546,187,1.78,'speak',{x:745+19*Math.sin(7*u)*lift,y:383-268*lift}, {x:416+155*(1-lift),y:327+58*lift});
      armband(c,664+30*lift,342-74*lift,-.5+1.34*lift,.94);
    }else if(k==='bottle'){
      const x=second?600:437+86*give,y=second?244:479-218*give;
      playerCutout(c,team,a,t,second?247:305,192,second?1.91:1.64,second?'speak':'wait',{x:x-57,y:y+53});
      bottle(c,e,x,y,second?1.19:.76,second?.04*Math.sin(u*3):.17-.41*give,t);
      glove(c,x-(second?111:69),y+53,-.6);
      if(second){
        const y=219+26*ease((u-.35)/.38)+26*ease((u-1)/.38)+26*ease((u-1.65)/.38)+26*ease((u-2.3)/.38);
        const arm='M978 440 Q871 325 742 '+y;
        path(c,arm,ink,48);path(c,arm,team.primaryColor,39);
        glove(c,738,y,-1.11);
      }
    }else if(!second){
      const x=468-61*give,y=391-162*give;
      playerCutout(c,team,b,u,737,198,1.54,'wait');
      playerCutout(c,team,a,u,269,190,1.55,'speak',{x,y:y+39});
      radio(c,x,y,u);
    }else{
      playerCutout(c,team,a,u,252,188,1.63,'speak',{x:449,y:351-39*give});
      c.save();c.translate(653,327-88*ease(u/.62));c.rotate(.11-.15*give);
      rect(c,-208,-130,416,260,ink,21);rect(c,-197,-119,394,238,'#203653',13);
      label(c,'ÚLTIMA RODADA  •  AO VIVO',0,-73,20,gold);
      label(c,e.notes![0],0,-17,36,paper,352);
      rect(c,-173,5,346,2,'#608495');
      c.globalAlpha=ease((u-.48)/.55);label(c,e.detail!,0,83,73,e.notes![1]==='caiu'?'#ff9069':mint,315);
      c.restore();
    }
  };
}
