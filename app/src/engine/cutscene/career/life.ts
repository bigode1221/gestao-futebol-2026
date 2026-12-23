import type {CareerScene} from '../../careerScenes';
import type {Club} from '../../types';
import {catalogue} from '../../moments';
import {rect,spot,glow,gradient,ease,label,path,layer,zoom,badge,type Ctx} from './art';
import {playerCutout} from './cast';
import {stadium,wavingStands} from './player';
import {venuePlan} from '../../venue/model';

const gold='#ffd278',milk='#fff4dc',dark='#10192b',mint='#67e4ca';
export function lifeText(e:CareerScene,second:boolean){
  const a=e.player?.name,b=e.partner?.name;
  const scene={
    gala:[['Cerimônia · '+e.count,'O envelope se abre. O prêmio de craque da temporada vai para…'],[a,e.total===1?'“É nosso! Levo esse prêmio para o vestiário inteiro.”':e.detail]],
    boots:[[a,'“Amarrei estas chuteiras antes de cada jogo. Hoje vou guardar as duas.”'],[b??'Arquibancada',b?'“O senhor encerra a carreira. Tudo que me ensinou vai entrar em campo.”':'A torcida se levanta numa última homenagem.']],
    circle:[[a,e.count===1?'“A gente nem precisa mais se olhar.”':e.count===0?'“Você tinha razão, professor. Melhor falar aqui dentro.”':'“Eu treino a semana toda. Por que ele tem sempre a primeira chance?”'],[b,e.count===1?'“Se eu correr, sei que a bola chega.”':e.count===0?'“Amanhã a gente treina junto. Fechado?”':'“Também lutei por essa vaga. Vamos conversar com o professor.”']],
    rematch:[[a,'“Você de novo? Já é o nosso '+e.count+'º encontro.”'],[b,(e.total===0?'“A gente desempata na próxima.”':(e.total??0)>0?'“Na volta eu quero ver.”':'“Hoje a noite foi nossa.”')+' · '+e.detail]]
  }[e.kind as 'gala'|'boots'|'circle'|'rematch'];
  if(!scene)return;
  const [speaker,caption]=scene[Number(second)];
  return {title:catalogue[e.kind],speaker,caption:caption??''};
}
function boot(c:Ctx,x:number,y:number,tilt:number,col:string){
  c.save();c.translate(x,y);c.rotate(tilt);
  path(c,'M-72 -34 Q-39 -8 -5 -40 L18 -18 Q91 -9 79 16 Q2 30 -74 14Z',col);
  path(c,'M-73 14 Q4 28 79 16',milk,6);
  for(let i=-2;i<=2;i++)rect(c,30*i,22,10,11,gold,3);
  for(let i=0;i<4;i++)path(c,'M'+(-10+10*i)+' -23 l-13 15',milk,4);
  c.restore();
}
function confetti(c:Ctx,t:number){
  for(let i=0;i<57;i++){
    c.save();c.translate((i*337+30*Math.sin(t+i))%960,((i*139+t*149)%750)-208);
    c.rotate(t*3+i);rect(c,0,0,4+3*Math.sin(i+5*t),12,[gold,mint,milk][i%3]);c.restore();
  }
}
function room(c:Ctx,club:Club){
  rect(c,0,0,960,540,gradient(c,0,0,0,500,'#384567','#0c1120'));
  for(let i=0;i<6;i++){
    const x=i*160;rect(c,x+2,46,156,351,'#142338',7);rect(c,x+8,53,145,320,'#26354b',5);
    rect(c,x+8,137,145,35,club.primaryColor);badge(c,club,x+78,154,58);
    for(let j=0;j<3;j++)rect(c,x+41,79+j*11,82,5,dark,2);
  }
  rect(c,0,332,960,40,'#9c7252');rect(c,0,363,960,17,'#483230');
  rect(c,372,15,216,8,milk,8);glow(c,480,30,323,'#cfdaff',.3);
}
export function lifeFilm(c:Ctx,e:CareerScene,club:Club,rival:Club,soft:boolean){
  const k=e.kind,a=e.player!,b=e.partner;
  const stage=k==='gala'?rival:club;
  const arena=k==='boots'||k==='rematch'?layer(c,d=>stadium(d,club,venuePlan(club))):null;
  return (t:number)=>{
    const second=t>=3.2,u=second?t-3.2:t;
    zoom(c,1+ease(u/3.4)*.052);
    if(k==='gala'){
      rect(c,0,0,960,540,gradient(c,0,0,0,520,'#0c112a','#473260','#100e2b'));
      for(let i=0;i<5;i++){
        const x=88+196*i,dx=soft?0:122*Math.sin(u*1.8+i);
        path(c,'M'+x+' 0 l'+(dx-105)+' 448 h210Z','#fceab81a');glow(c,x,18,94,gold,.42);
      }
      for(let i=0;i<4;i++)rect(c,110-i*45,362+26*i,740+90*i,19,'#241932',6);
      if(!second)label(c,'CRAQUE DA TEMPORADA  ·  '+e.count,480,95,35,gold);
      if(!second){
        const y=278-ease((u-.42)/1.54)*120;
        rect(c,246,y,468,166,milk,12);badge(c,stage,480,y+42,62);
        label(c,a.name,480,y+107,37,dark,429);
        path(c,'M219 254L480 358L741 254V450H219Z',gradient(c,0,254,0,456,'#bb8847','#ffdc7c'));
        path(c,'M219 450L480 338L741 450','#eaba5a');
        spot(c,480,351,44,'#7d2635');label(c,'★',480,365,44,gold);
      }else{
        const h=328-173*ease((u-.32)/1.3)+6*Math.sin(u*6);
        playerCutout(c,stage,a,u,433,212,1.48,'speak',{x:568,y:h},{x:322,y:226+11*Math.sin(u*6)});
        rect(c,516,h,105,22,dark,5);rect(c,544,h-24,50,26,gold,4);
        spot(c,569,h-65,53,gradient(c,525,h-103,616,h-28,'#fff5bc','#ffc04c','#925225'));
        path(c,'M547 '+(h-74)+'l21 -16 22 15 -9 25 -26 0 Z','#b27436');
        label(c,e.detail??a.name,480,418,27,milk,616);confetti(c,u);
      }
    }else if(k==='boots'){
      if(!second){
        room(c,club);rect(c,0,342,960,198,'#5e4132');
        for(let i=0;i<12;i++)rect(c,0,357+17*i,960,3,'#b698653b');
        const lift=ease((u-.28)/1.6);
        boot(c,388,118+234*lift,-.42+.52*lift,club.primaryColor);
        boot(c,558,142+227*lift,.4-.48*lift,dark);
        rect(c,258,404,444,50,'#261e1b',7);label(c,a.name,480,438,30,gold,408);
      }else{
        arena?.();wavingStands(c,club,t);
        playerCutout(c,club,a,u,b?365:480,198+11*Math.sin(u*3),1.55,'wave');
        if(b)playerCutout(c,club,b,u,1040-424*ease(u/1.7),204,1.45,'speak',undefined,{x:980-507*ease(u/1.7),y:282});
        label(c,'OBRIGADO  ·  '+(e.detail??a.name),480,430,26,gold,729);
      }
    }else if(b){
      const duel=k==='rematch',tense=k==='circle'&&e.count===-1;
      if(duel&&second){arena?.();wavingStands(c,club,t);}
      else room(c,club);
      const x=duel&&!second?90+222*ease(u/2):second?336:280;
      const dx=tense?42:0;
      const greet=ease((u-.34)/1.18);
      const hand=second?480:395+24*Math.sin(4*u);
      const y=second?307+9*Math.sin(7*u):300+36*Math.sin(5*u);
      playerCutout(c,club,a,u,x-dx,181,1.58,second?tense?'tired':'wait':'speak',{x:x+64+greet*(hand-x-64)-dx,y});
      playerCutout(c,duel?rival:club,b,u+.4,960-x+dx,184,1.54,second?'speak':tense?'tired':'wait',undefined,{x:960-x-64-greet*(hand-x-64)+dx,y:y+3});
      if(!second&&duel){badge(c,club,402,99,63);badge(c,rival,558,99,63);label(c,'×',480,110,31,milk);}
      if(!duel){
        rect(c,0,390,960,150,'#704b38');
        const bx=474+67*ease((u-.2)/1.4);
        rect(c,bx,333,41,82,'#a3e3efbf',9);rect(c,bx+6,322,29,13,mint,3);rect(c,bx,365,41,21,club.primaryColor);
      }
      if(second)label(c,e.detail??'',480,439,27,milk,680);
    }
  };
}
