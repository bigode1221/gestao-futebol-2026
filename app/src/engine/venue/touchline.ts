import type { CampusLight } from '../fixtureTime';
import { castPart, groundShadow } from './shadows';
import type { Frustum } from './visibility';
import { color, Mesh, tint, type RGB, type V3 } from './mesh';

const black=color('#161f2a'), navy=color('#273349'), silver=color('#c9d2d9'), white=color('#edece0');
type Job='photo'|'tv'|'reporter'|'coach';

// Base local voltada para o campo. Só os dois técnicos precisam ser animados por quadro.
function person(m:Mesh,job:Job,x:number,z:number,dx:number,dz:number,skin:RGB,kit:RGB,t=0){
  const d=Math.hypot(dx,dz)||1;
  const p=(s:number,y:number,f=0):V3=>[x+(dx*f-dz*s)/d,y,z+(dz*f+dx*s)/d];
  const photo=job==='photo',coach=job==='coach',reporter=job==='reporter';
  const shift=photo?-.51:0, chest=1.43+shift, head=chest+.27;
  const step=coach?.19*Math.sin(t*3)*Math.cos(t*.64):0;
  const shout=coach?Math.max(0,Math.sin(t*1.86))**2:0;
  const suit=coach?black:kit;
  for(const s of [-1,1]){
    const foot=p(.16*s,.14,photo?(s>0?.36:-.37):step*s);
    const knee=p(.16*s,photo?(s>0?.49:.19):.54,photo?(s>0?.36:-.04):step*s*.55+.1);
    m.limb(p(s*.10,.98+shift),knee,.109,.085,navy,6);
    m.limb(knee,foot,.087,.062,navy,6);
    m.beam(foot,[foot[0]+dx*.18/d,.115,foot[2]+dz*.18/d],.084,black,.065);
  }
  m.limb(p(0,.92+shift),p(0,chest,.05),.185,.225,suit,8);
  m.beam(p(0,chest,.04),p(0,chest+.18,.06),.09,skin);
  m.ellipsoid(p(0,head,.078),[.147,.172,.144],skin,8,5);
  m.ellipsoid(p(0,head+.084,.05),[.154,.109,.15],photo?navy:coach&&x>0?silver:black,8,4);
  if(photo)m.beam(p(0,head+.09,.1),p(0,head+.09,.29),.07,navy,.034);
  if(photo||job==='tv'){
    const camera=p(0,head,.32);
    m.beam(p(0,head,.19),camera,.143,black,.164,8);
    m.beam(camera,p(0,head,.76),.108,photo?white:navy,.135,10);
    for(const y of [.41,.64,.79])m.beam(p(0,head,y-.04),p(0,head,y),.14,black,.14,10);
    m.beam(p(0,head,.79),p(0,head,.8),.106,color('#477790'),.102,10);
    if(photo)m.beam(p(0,.07,.54),p(0,head-.1,.54),.016,black);
    else{
      m.beam(p(0,head+.13,.31),p(0,head+.22,.31),.062,color('#fb4038'));
      for(const a of [0,2.094,4.188])m.beam(p(0,head-.09,.46),p(.46*Math.cos(a),.05,.46+.46*Math.sin(a)),.035,silver,.024);
    }
  }
  for(const s of [-1,1]){
    const elbow=p(s*.29,chest-.27+shout*.23,.18);
    let hand=p(s*.13,head-.08,s===1?.32:.54);
    if(reporter)hand=s===1?p(.12,1.45,.3):p(-.24,.98,.14);
    if(coach)hand=s===1?p(.3+.16*shout,1.04+.6*shout,.36+.18*shout):p(-.29,.93,.08+step);
    m.limb(p(s*.195,chest,.04),elbow,.091,.071,suit,6);
    m.limb(elbow,hand,.072,.052,coach?navy:skin,6);
    m.ellipsoid(hand,[.066,.077,.071],skin,5,3);
    if(coach){
      m.beam(p(s*.072,chest+.014,.108),p(s*.195,chest,.089),.045,kit);
      m.beam(p(s*.195,chest,.13),p(s*.31,chest-.27+shout*.23,.23),.025,kit);
    }
  }
  if(reporter){
    m.beam(p(.14,1.34,.33),p(.05,1.58,.29),.027,black);
    m.ellipsoid(p(.05,1.58,.29),[.072,.077,.072],black);
    m.beam(p(.09,1.46,.31),p(.07,1.53,.30),.061,color('#ee493b'),.061,4);
  }
  if(coach||reporter){
    m.beam(p(0,1.08,.208),p(0,1.43,.28),.013,coach?silver:white);
    m.quad(p(.068,1.39,.265),p(.15,1.39,.22),p(.15,1.31,.22),p(.068,1.31,.265),coach?kit:white,true);
  }
  if(photo)m.beam(p(0,chest-.24,.031),p(0,chest-.18,.032),.218,white,.22,8);
}

export function pressCrew(m:Mesh){
  const skins=['#915035','#d99463','#ebbc91','#6a382d'].map(color);
  for(const end of [-1,1]){
    for(const [i,z] of [-23,-11,-9,9,11,23].entries()){
      person(m,'photo',end*54.85,z,-end*10,-z,skins[i%4],color(i%2?'#46b6c3':'#ff884c'));
    }
    person(m,'tv',end*54.7,17*end,-end*10,-17*end,skins[2],navy);
    person(m,'reporter',end*11,36.35,end,-.2,skins[end+1],color('#3463ac'));
    person(m,'tv',end*13.2,36,-end,.2,skins[1],black);
    person(m,'tv',end*31,-36.43,-end*.4,1,skins[3],navy);
    // Reservas de colete sentados sob a cobertura, longe do corredor do assistente.
    for(let i=0;i<5;i++){
      const x=end*21-2.94+i*1.38,skin=skins[i%4];
      const bib=end<0?color('#fa704b'):color('#8edf59');
      m.limb([x,.72,36.93],[x,1.14,36.79],.16,.218,bib,7);
      m.ellipsoid([x,1.34,36.73],[.135,.164,.135],skin,7,4);
      m.ellipsoid([x,1.423,36.76],[.139,.099,.142],black,6,3);
      for(const s of [-1,1]){
        m.limb([x+s*.10,.74,36.9],[x+s*.14,.63,36.43],.105,.089,navy,6);
        m.limb([x+s*.14,.63,36.43],[x+s*.15,.17,36.45],.079,.057,black,5);
        m.beam([x+s*.15,.15,36.45],[x+s*.15,.15,36.25],.061,white);
        m.limb([x+s*.2,1.13,36.78],[x+s*.25,.89,36.6],.078,.062,navy,6);
        m.limb([x+s*.25,.89,36.6],[x+s*.14,.76,36.39],.063,.051,skin,6);
      }
    }
    for(let i=0;i<12;i++)m.flat(end*21-5+i*.85,35,.54,.065,.091,white);
    for(const edge of [-5,5])m.flat(end*21+edge,35,.065,2.58,.091,white);
  }
}

export function coaches(m:Mesh,ball:V3,time:number,home:RGB,away:RGB,view?:Frustum,light:CampusLight='day'){
  for(const s of [-1,1]){
    const t=time+s*2.2;
    const x=s*19.5+Math.sin(.64*t)*1.85;
    if(view&&!view.intersects(x,1,35.36,1,1.1,1))continue;
    groundShadow(m,light,x,35.36,1,0);
    castPart(m,light,[x,.15,35.36],[x,1.72,35.36],.29);
    person(m,'coach',x,35.36,ball[0]-x,Math.min(-8,ball[2]-35),color(s<0?'#b97652':'#edbc93'),
      tint(s<0?home:away,1.25),t);
  }
}
