import type {CareerScene} from '../../careerScenes';
import {legacyTitles,type LegacyKind} from '../../legacyStories';
import {normalizeAvatarConfig} from '../../characterDNA';
import type {Club} from '../../types';
import {venuePlan} from '../../venue/model';
import {drawPaperActor,evaluateClipPose,joinedHands} from '../rig';
import {paintProp} from '../props';
import {badge,ease,glow,gradient,label,layer,path,rect,spot,zoom,type Ctx} from './art';
import {stadium,wavingStands} from './player';
import {playerCutout,terrace} from './cast';
import {rockets,skyline} from './hotel';
import {armband} from './pitch';
import {pitch} from './club';

const ink='#10182c',white='#fff4da',gold='#ffca50',mint='#73ecc7';
export function legacyText(e:CareerScene,second:boolean){
  const k=e.kind as LegacyKind,title=legacyTitles[k];
  if(!title)return;
  const a=e.player?.name??'',b=e.partner?.name??'';
  const lines:Record<LegacyKind,[string,string][]>={
    door:[['Funcionário do estádio','“Professor! Por aqui, lembra? Hoje o seu vestiário é o outro.”'],
      ['Técnico visitante',e.detail?'“Ainda lembro da meta que me custou o cargo.” · '+e.detail:'“Foram tantos anos entrando pela outra porta…”']],
    benches:[[e.detail??'Ex-auxiliar','“Dois toques e um aperto de mão. Igual aos velhos tempos, professor.”'],
      ['Banco rival',e.count?'“Reconheço essa saída de bola. Treinamos isso juntos.”':'“Mudou a saída de bola. Vamos observar antes de apertar.”']],
    photo:[[a,'“Espera! Ainda falta um. A gente chegou até aqui junto.”'],
      [e.detail+' · '+(e.notes?.[0]??''),'“Agora sim. Essa também vai pro museu.”']],
    generation:[[a,'“Foi o '+e.detail+' que me ensinou a chamar o time pra perto.”'],
      [b,'“Posso juntar o pessoal agora?” · Três gerações no mesmo clube.']],
    roof:[[e.detail??'Campeão','O estádio inteiro canta. Lá fora, a cidade responde nas cores do clube.'],
      [a,'“Essa é de todo mundo que estava aqui desde o começo!”']]
  };
  const [speaker,caption]=lines[k][Number(second)];
  return {title,speaker,caption};
}

function corridor(c:Ctx,team:Club,host:Club,open:number){
  rect(c,0,0,960,540,gradient(c,0,0,0,455,'#101b32','#7d98a4','#30435a'));
  rect(c,0,241,960,50,host.primaryColor);rect(c,0,295,960,7,host.secondaryColor);
  rect(c,0,409,960,131,gradient(c,0,409,0,540,'#2c3a52','#0a1524'));
  for(let x=-4;x<=4;x++)path(c,'M480 400 L'+(480+320*x)+' 540','#97b1bd55',2);
  for(const [i,x] of [190,770].entries()){
    rect(c,x-134,58,268,357,ink,6);rect(c,x-120,118,240,288,'#afdbd8');
    label(c,i?'VISITANTE':'MANDANTE',x,98,25,i?mint:white);
    const w=235*(1-(i?open:0)*.89);
    rect(c,x-118,118,w,288,gradient(c,x-120,118,x+115,350,'#527895','#19324a'));
    for(let j=0;j<6;j++)rect(c,x-116+w*j/6,118,2,283,'#d3ffff19');
    if(w>89)badge(c,i?team:host,x-118+w/2,210,83);
    rect(c,x-143+w,286,35,10,gold,5);
    rect(c,x-113,38,226,8,white,4);glow(c,x,42,205,'#d8f7ff',.36,73);
  }
  path(c,'M398 146 H530 L508 124 M530 146 L508 168',mint,10);
}

function coachScene(c:Ctx,e:CareerScene,team:Club,rival:Club,u:number,second:boolean){
  const coach=normalizeAvatarConfig(e.coach);
  const other=normalizeAvatarConfig(e.kind==='door'?{dnaSeed:481,skinColor:'#bc7955',hairStyle3D:'raspado',beardStyle3D:'curta',outfitStyle3D:'corta_vento'}:rival.manager.avatar);
  const actor=(first:boolean,x:number,y:number,s:number,dir:1|-1,talk:boolean,hand?:{x:number;y:number},lock=false,walk=false)=>{
    const t=u+(first?0:.57);
    const pose=evaluateClipPose(walk?'walk':'idle',t);
    pose.headNod=.062*Math.sin(t*(talk?7:4));pose.smile=talk?.54:.12;
    drawPaperActor({ctx:c,dna:first?coach:other,brand:first?team:rival,x,y,scale:s,lookDir:dir,pose,timeSec:t,
      handTarget:hand,omitHand:lock,gesture:.38+.24*Math.sin(t*5),mouthOpen:talk?([0,1,2,1,0,2,0] as const)[Math.floor(t*8)%7]:0});
  };
  if(e.kind==='door'){
    const approach=ease(u/1.24),turn=ease((u-1.61)/.64);
    corridor(c,team,rival,second?ease((u-1.77)/1.13):0);
    if(!second){
      actor(true,514-184*approach+45*turn,201,1.05,turn>.45?1:-1,false,{x:437-160*approach+159*turn,y:336-46*approach+44*turn},false,u<1.24);
      actor(false,992-383*ease((u-.65)/1.12),209,1.02,1,true,{x:747+10*Math.sin(5*u),y:309-123*turn},false,u<1.8);
    }else{
      const walk=ease(u/2.13);
      actor(false,470-71*walk,206,1.04,1,false,{x:560,y:262+32*walk});
      actor(true,205+547*walk,231-47*walk,1.21-.36*walk,1,true,undefined,false,u<2.15);
      glow(c,862,220,117,'#ffdca4',ease((u-2)/1.3)*.58,199);
    }
  }else if(!second){
    const reach=ease((u-.18)/.73)*(1-ease((u-2.27)/.64)),lock=reach>.97;
    const y=367-reach*(42+17*Math.sin((u-.91)*10));
    actor(true,258+54*reach,175,1.5,1,false,{x:346+109*reach,y},lock);
    actor(false,702-54*reach,175,1.5,-1,true,{x:614-109*reach,y},lock);
    if(lock)joinedHands(c,{x:480,y},coach.skinColor,other.skinColor,1.38);
  }else{
    actor(true,163,201,1.09,1,false,{x:258,y:268+29*Math.sin(5*u)});
    actor(false,755,181,1.65,-1,true,{x:607,y:320-72*ease(u/1.3)});
    c.save();c.translate(449,323-99*ease(u/.59));c.rotate(-.045);
    rect(c,-153,-140,306,296,ink,16);rect(c,-141,-128,282,228,'#196c57',5);
    rect(c,-141,-19,282,2,white);c.strokeStyle=white;c.lineWidth=2;c.beginPath();c.arc(0,-18,30,0,7);c.stroke();
    for(const [i,slot] of team.tactic.slots.entries()){
      const move=ease((u-.35-i*.04)/1.14);
      const x=(slot.x-50)*2.32,y=(slot.y-50)*1.99-16;
      spot(c,x+(1-move)*Math.sin(i)*61,y+18*(1-move),12,ink);spot(c,x+(1-move)*Math.sin(i)*61,y+18*(1-move),9,gold);
    }
    label(c,(e.notes?.[0]||'Antes')+'  →  '+team.tactic.formation,0,136,22,white,259);c.restore();
  }
}

function group(c:Ctx,e:CareerScene,team:Club,t:number){
  const players=e.roster??[];
  for(let i=1;i<players.length;i++){
    const rear=i<=6,x=rear?180+(i-1)*120:230+(i-7)*136+(i>8?90:0);
    playerCutout(c,team,players[i],t+i*.23,x,rear?151:247,rear?.72:.82,'work');
  }
  playerCutout(c,team,players[0],t,480,236,.9,'work');
  armband(c,534,319,-.3,.48);
  rect(c,98,350,764,51,ink,8);
  label(c,team.shortName+'   •   '+e.detail+'   •   '+e.date.slice(0,4),480,384,25,white,716);
}

// O museu redesenha o instante da foto com o elenco salvo na final.
export function drawFinalPhoto(canvas:HTMLCanvasElement,e:CareerScene,team:Club){
  const c=canvas.getContext('2d');
  if(!c||!e.roster?.length)return;
  c.save();c.scale(canvas.width/960,canvas.height/540);
  stadium(c,team);group(c,e,team,1.81);
  rect(c,0,421,960,119,white);label(c,'FINAL  •  '+e.detail+'   '+e.date.slice(0,4)+'   '+(e.notes?.[0]??''),480,489,32,ink,865);
  c.restore();
}

function night(c:Ctx,team:Club){
  const plan=venuePlan(team),h=71+plan.facilities.stadium.level*9;
  skyline(c);
  for(let i=0;i<4;i++){
    const x=133+i*230;
    rect(c,x-4,172,8,173,ink);
    rect(c,x-38,152,76,45,ink,6);
    for(let j=0;j<15;j++)rect(c,x-33+j%5*14,157+12*Math.floor(j/5),11,9,white,2);
    glow(c,x,170,121,'#b0eaff',.44+.065*plan.projects.lighting.level,72);
  }
  spot(c,480,307,419,'#11182c',h);
  for(let i=0;i<6;i++)spot(c,480,306,390-i*17,i%2?team.primaryColor:team.secondaryColor,h-i*11);
  spot(c,480,301,275,'#5ab779',36);
  path(c,'M95 286 Q480 430 865 286 L814 431 Q480 506 146 431Z',gradient(c,0,300,0,450,'#465a75','#101d32'));
  for(let i=-16;i<=16;i++){
    const x=i*22,y=357-x*x*.00048;
    rect(c,476+x,y,11,80,i%2?team.primaryColor:team.secondaryColor);
    rect(c,476+x,y+19,11,7,white);
  }
  if(plan.projects.roof.level){
    c.beginPath();c.ellipse(480,292,386,h-12,0,0,Math.PI*2);c.lineWidth=29;c.strokeStyle='#e4e6ea';c.stroke();
  }
  rect(c,255,326,450,70,ink,9);badge(c,team,302,360,57);label(c,plan.name,502,367,25,white,314);
}

export function legacyFilm(c:Ctx,e:CareerScene,team:Club,rival:Club,soft=false){
  const k=e.kind,a=e.player!,b=e.partner!;
  const arena=k==='door'?null:layer(c,d=>stadium(d,team,venuePlan(team)));
  const first=k==='generation'?layer(c,d=>pitch(d,team,false)):k==='roof'?layer(c,d=>night(d,team)):arena;
  return (t:number)=>{
    const second=t>=3.2,u=second?t-3.2:t;
    zoom(c,1+.062*ease(u/3.2));
    if(second)arena?.();else first?.();
    if(k==='door'||k==='benches'){
      if(k==='benches')wavingStands(c,team,t);
      coachScene(c,e,team,rival,u,second);
    }else if(k==='photo'&&!second){
      const arrive=ease((u-.36)/2.1);
      playerCutout(c,team,a,u,288,183,1.56,'speak',{x:408+58*arrive,y:231+103*arrive+21*Math.sin(7*u)});
      armband(c,196,320,.24,.81);
      playerCutout(c,team,b,u,1040-397*arrive,178+9*Math.sin(u*12)*(1-arrive),1.46,'tired',undefined,{x:531+310*(1-arrive),y:337},.38*Math.sin(u*11)*(1-arrive));
    }else if(k==='photo'){
      const snap=ease((u-1.91)/.86);
      c.save();c.translate(480,257-12*snap);c.rotate(-.072*snap);c.scale(1-.31*snap,1-.31*snap);c.translate(-480,-257);
      rect(c,0,0,960,530,white);c.save();c.beginPath();c.rect(17,16,926,457);c.clip();
      arena?.();group(c,e,team,Math.min(1.81,u));c.restore();
      label(c,e.detail+'  ·  '+e.date.slice(0,4),480,511,24,ink);c.restore();
      if(!soft)rect(c,0,0,960,540,'rgba(255,255,255,'+Math.max(0,1-Math.abs(u-1.91)*6)+')');
    }else if(k==='generation'){
      const give=ease((u-.39)/1.51);
      if(!second){
        playerCutout(c,team,a,u,287,182,1.53,'speak',{x:361+103*give,y:385-117*give});
        playerCutout(c,team,b,u,681,210,1.33,'wait',undefined,{x:591-55*give,y:342-63*give});
        armband(c,385+113*give,374-111*give,-.3+.6*give,1.18);
      }else{
        terrace(c,team,u,0,960,315,13,.47,2);
        playerCutout(c,team,a,u,211,210,1.1,'wave');
        const up=ease((u-.51)/1.06);
        playerCutout(c,team,b,u,572,188,1.69,'speak',{x:745+24*Math.sin(8*u)*up,y:372-258*up});
        armband(c,674+31*up,344-78*up,-.46+1.32*up,.91);
        rect(c,244,355,472,43,ink,7);label(c,[e.detail,a.name,b.name].join('  →  '),480,384,21,gold,441);
      }
    }else if(!second){
      if(soft)return;
      rockets(c,u,team);c.save();c.translate(960,0);c.scale(-1,1);rockets(c,u+.54,team);c.restore();
    }else{
      wavingStands(c,team,t);
      const up=ease((u-.43)/1.1),x=480+7*Math.sin(5*u),y=366-244*up+5*Math.sin(u*7);
      playerCutout(c,team,a,u,480,237+8*Math.cos(u*6),1.35,'speak',{x:x+72,y:y-15},{x:x-72,y:y-15});
      paintProp(c,'trophy',x,y,.97,team);
      armband(c,412,346-86*up,.12,.58);
      for(let i=0;i<89;i++){
        const px=(i*167+28*Math.sin(4*u+i)+960)%960,py=(i*29+u*139)%610-55;
        c.save();c.translate(px,py);c.rotate(i+u*5);rect(c,-4,-9,8,15,[gold,white,team.primaryColor,team.secondaryColor][i%4]);c.restore();
      }
    }
  };
}
