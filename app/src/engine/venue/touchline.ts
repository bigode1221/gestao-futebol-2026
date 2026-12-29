import type { CampusLight } from '../fixtureTime';
import { castPart, groundShadow } from './shadows';
import type { Frustum } from './visibility';
import { color, Mesh, tint, type RGB, type V3 } from './mesh';
import { paperHead } from './paperPlayer';

const black=color('#161f2a'), navy=color('#273349'), silver=color('#c9d2d9'), white=color('#edece0');
type Job='photo'|'tv'|'reporter';

// Um enquadramento local por profissional, incluindo as lentes e o microfone.
function press(out:Mesh,job:Job,x:number,z:number,dx:number,dz:number,tone:string,kit:RGB){
  // O estádio fecha blocos de vértices durante a construção. Monte a pessoa
  // em separado para que a marca de cor alcance o corpo e o rosto inteiros.
  let m=new Mesh();
  const d=Math.hypot(dx,dz)||1;
  const p=(s:number,y:number,f=0):V3=>[x+(dx*f-dz*s)/d,y,z+(dz*f+dx*s)/d];
  const photo=job==='photo',reporter=job==='reporter',skin=color(tone);
  const hips=photo?.281:.529,chest=hips+.397,head=chest+.37;
  const seed=Math.round(Math.abs(x*10+z*3));
  const accent=reporter?color('#eb5048'):white;
  const panel=(side:number,y:number,f:number,w:number,h:number,c:RGB)=>{
    m.quad(p(side-w,y,f),p(side+w,y,f),p(side+w,y+h,f),p(side-w,y+h,f),c,true);
  };
  // Fotógrafos ficam de joelho. A equipe de TV fica junto ao tripé.
  for(const s of [-1,1]){
    const foot=p(.157*s,.13,photo?(s>0?.189:-.306):s*.077);
    const knee=p(.157*s,photo?(s>0?.269:.147):.329,photo?(s>0?.233:-.031):.065);
    m.limb(p(s*.13,hips),knee,.136,.113,navy,7);
    m.limb(knee,foot,.113,.086,navy,7);
    m.ellipsoid(knee,[.112,.106,.112],navy,7,4);
    m.ellipsoid([foot[0]+dx*.057/d,.118,foot[2]+dz*.057/d],[.126,.083,.118],black,8,4);
  }
  m.ellipsoid(p(0,hips),[.247,.138,.205],navy,9,5);
  const ring=(y:number,w:number,r:number)=>Array.from({length:16},(_,j)=>p(w*Math.sin(j*Math.PI/8),y,r*Math.cos(j*Math.PI/8)));
  const hem=ring(hips,.31,.194),collar=ring(chest,.269,.148);
  for(let j=0;j<hem.length;j++){
    const k=(j+1)%hem.length;
    m.quad(hem[j],hem[k],collar[k],collar[j],kit,true);
  }
  m.limb(p(0,chest-.08),p(0,chest+.11),.202,.111,kit,9);
  for(const s of [-1,1]){
    const shoulder=p(s*.26,chest-.05);
    const elbow=p(s*.39,chest-.199,.191);
    const palm=reporter?(s===1?p(.17,chest-.053,.32):p(-.366,hips,.174))
      :p(s>0?.216:-.039,head-.201,s>0?.407:.647);
    m.ellipsoid(shoulder,[.114,.113,.112],kit,8,4);
    m.limb(shoulder,elbow,.112,.089,kit,7);
    m.limb(elbow,palm,.084,.067,reporter?kit:skin,7);
    m.ellipsoid(palm,[.09,.092,.087],skin,8,5);
    m.beam(p(s*.17,chest,.143),p(0,chest-.244,.205),.013,white,.011,5);
  }
  panel(0,chest-.332,.21,.057,.109,white);
  panel(0,chest-.274,.214,.046,.041,black);
  panel(0,chest-.308,.214,.039,.017,accent);
  paperHead(m,{skin:tone,hair:seed%2?'#422526':'#211b26',hairStyle:photo?0:reporter?1:3,
    hasBeard:!reporter&&seed%2===0,seed},(u,v,f)=>p(u,head+v,.018+f),.911,reporter?.88:.23,1);
  if(reporter){
    m.beam(p(.211,chest-.154,.298),p(.109,chest+.135,.414),.033,black);
    m.beam(p(.157,chest+.013,.362),p(.118,chest+.098,.401),.077,accent,.077,5);
    m.ellipsoid(p(.102,chest+.151,.419),[.084,.094,.082],black,9,6);
    // Fone e prancheta.
    m.ellipsoid(p(-.417,head,.036),[.053,.078,.052],black,8,4);
    m.beam(p(-.419,head,.023),p(-.279,chest,.1),.009,black);
    m.quad(p(-.428,hips-.083,.204),p(-.223,hips-.048,.217),p(-.235,hips+.158,.26),p(-.44,hips+.125,.247),white,true);
  }
  // A imprensa pertence ao estádio estático, mas recebe a mesma cor
  // chapada dos jogadores. O canal azul indica isso ao shader do estádio.
  const v=m.vertices;
  for(let i=0;i<v.length;i+=6)out.vertices.push(v[i],v[i+1],v[i+2],v[i+3],v[i+4],v[i+5]+3);
  if(reporter)return;
  m=out;
  if(photo){
    m.ellipsoid(p(0,head+.241),[.368,.179,.341],navy,12,5);
    m.beam(p(-.218,head+.202,.317),p(.218,head+.202,.317),.06,navy,.06,9);
    panel(0,hips+.086,.204,.234,.047,white);
  }else{
    for(const s of [-1,1])m.ellipsoid(p(s*.407,head,.006),[.068,.124,.093],black,8,5);
  }
  const lens=photo?.874:.949,level=head-.09;
  m.beam(p(.097,level,.314),p(.097,level,.544),.16,black,.158,8);
  m.beam(p(.097,level,.516),p(.097,level,lens),.106,photo?white:navy,.134,10);
  for(const f of [.545,lens-.149,lens])m.beam(p(.097,level,f-.042),p(.097,level,f),.142,black,.14,10);
  m.beam(p(.097,level,lens),p(.097,level,lens+.016),.108,color('#426585'),.094,10);
  m.ellipsoid(p(.064,level+.039,lens+.018),[.016,.019,.017],white,6,3);
  if(photo)m.beam(p(.097,.059,.618),p(.097,level-.106,.618),.02,black);
  else{
    m.beam(p(.097,level+.12,.475),p(.097,level+.217,.475),.047,color('#fb4038'));
    for(const a of [0,2.094,4.188])m.beam(p(.097,level-.1,.56),p(.097+.407*Math.cos(a),.058,.56+.407*Math.sin(a)),.031,silver,.024);
  }
}

function coach(m:Mesh,x:number,z:number,dx:number,dz:number,skin:RGB,kit:RGB,t:number){
  const d=Math.hypot(dx,dz)||1;
  const p=(s:number,y:number,f=0):V3=>[x+(dx*f-dz*s)/d,y,z+(dz*f+dx*s)/d];
  const step=.19*Math.sin(t*3)*Math.cos(t*.64),shout=Math.max(0,Math.sin(t*1.86))**2;
  for(const s of [-1,1]){
    const foot=p(.16*s,.14,step*s),knee=p(.16*s,.54,step*s*.55+.1);
    m.limb(p(s*.10,.98),knee,.109,.085,navy,6);
    m.limb(knee,foot,.087,.062,navy,6);
    m.beam(foot,[foot[0]+dx*.18/d,.115,foot[2]+dz*.18/d],.084,black,.065);
  }
  m.limb(p(0,.92),p(0,1.43,.05),.185,.225,black,8);
  m.beam(p(0,1.43,.04),p(0,1.61,.06),.09,skin);
  m.ellipsoid(p(0,1.70,.078),[.147,.172,.144],skin,8,5);
  m.ellipsoid(p(0,1.784,.05),[.154,.109,.15],x>0?silver:black,8,4);
  for(const s of [-1,1]){
    const elbow=p(s*.29,1.16+shout*.23,.18);
    const hand=s===1?p(.3+.16*shout,1.04+.6*shout,.36+.18*shout):p(-.29,.93,.08+step);
    m.limb(p(s*.195,1.43,.04),elbow,.091,.071,black,6);
    m.limb(elbow,hand,.072,.052,navy,6);
    m.ellipsoid(hand,[.066,.077,.071],skin,5,3);
    m.beam(p(s*.072,1.444,.108),p(s*.195,1.43,.089),.045,kit);
    m.beam(p(s*.195,1.43,.13),p(s*.31,1.16+shout*.23,.23),.025,kit);
  }
  m.beam(p(0,1.08,.208),p(0,1.43,.28),.013,silver);
  m.quad(p(.068,1.39,.265),p(.15,1.39,.22),p(.15,1.31,.22),p(.068,1.31,.265),kit,true);
}

export function pressCrew(m:Mesh){
  const skins=['#915035','#d99463','#ebbc91','#6a382d'];
  for(const end of [-1,1]){
    for(const [i,z] of [-23,-11,-9,9,11,23].entries()){
      press(m,'photo',end*54.85,z,-end*10,-z,skins[i%4],color(i%2?'#46b6c3':'#ff884c'));
    }
    press(m,'tv',end*54.7,17*end,-end*10,-17*end,skins[2],navy);
    press(m,'reporter',end*11,36.35,end,-.34,skins[end+1],color('#3463ac'));
    press(m,'tv',end*13.2,36,-end,.2,skins[1],black);
    press(m,'tv',end*31,-36.43,-end*.4,1,skins[3],navy);
    // Reservas de colete sentados sob a cobertura, longe do corredor do assistente.
    for(let i=0;i<5;i++){
      const x=end*21-2.94+i*1.38,skin=color(skins[i%4]);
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
    coach(m,x,35.36,ball[0]-x,Math.min(-8,ball[2]-35),color(s<0?'#b97652':'#edbc93'),
      tint(s<0?home:away,1.25),t);
  }
}
