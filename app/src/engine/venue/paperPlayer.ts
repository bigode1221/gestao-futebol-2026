import type { Appearance } from './athlete';
import { color,tint,type Mesh,type RGB,type V3 } from './mesh';
import { EYES, HEAD, MOUTH, RigMesh, STRIDE, limbs } from './rig';
import { figures } from './jersey';

const ink=color('#211927'), white=color('#fffbf4'), boot=color('#232433');
const tau=2*Math.PI, {sin,cos,sqrt}=Math;
const point=(y:number):V3=>[0,y,0];
const circle=(n:number,at:(t:number)=>V3)=>Array.from({length:n},(_,i)=>at(i*tau/n));

// O recorte tem volume também de perfil e de costas. Cabelo, barba e rosto
// compartilham a borda dos anéis. Não há texturas nem uma malha por quadro.
type Face=Pick<Appearance['look'],'skin'|'hair'|'seed'|'hairStyle'|'hasBeard'>;

function face(m:RigMesh,look:Face,q:number){
  const skin=color(look.skin),hair=color(look.hair);
  const style=look.hairStyle,beard=look.hasBeard;
  const sides=[12,18,28,44][q],rows=[2,3,4,7][q];
  const radius=.436,depth=.337;
  const onFace=(y:number,z:number,h=0):V3=>[
    depth*sqrt(Math.max(.001,1-(y/radius)**2-(z/.463)**2))+h,y,z
  ];
  const crown=(angle:number)=>{
    const front=cos(angle),u=Math.min(1,Math.max(0,front*1.45));
    const edge=[.654-.043*cos(5*angle),.58+.15*sin(3*angle+.16),
      .64+.099*cos(11*angle),.56+.063*cos(4*angle)+.054*sin(15*angle)][style];
    return (1-u)*(-.36+front*.18)+u*edge;
  };
  const jaw=(t:number)=>beard?-.431+.29*(1-cos(t))+.056*sin(t*2)**2:-Math.PI/2;
  const rings:V3[][]=[],colors:RGB[]=[];
  function band(from:(t:number)=>number,to:(t:number)=>number,n:number,c:RGB){
    for(let j=rings.length?1:0;j<=n;j++){
      rings.push(circle(sides,t=>{
        const lat=from(t)+(to(t)-from(t))*j/n;
        const fringe=c===hair&&lat>.5?sin((lat-.5)*Math.PI)*.026:0;
        return [(depth+fringe)*cos(t)*cos(lat),radius*sin(lat),(.463+fringe)*sin(t)*cos(lat)];
      }));
      colors.push(c);
    }
  }
  m.bone=HEAD;
  if(beard)band(()=>-Math.PI/2,jaw,rows,hair);
  band(jaw,t=>Math.max(jaw(t),crown(t)),rows+1,skin);
  band(t=>Math.max(jaw(t),crown(t)),()=>Math.PI/2,rows+1,hair);
  m.surface(rings,colors);
  if(style===2&&q>0){
    for(let j=-3;j<=3;j++){
      const z=j*.101,top:V3=[.067,.493-z*z*.8,z-.055];
      const l:V3=[.191,.307-z*z,z-.098],r:V3=[.191,.307-z*z,z+.098];
      const b:V3=[-.144,.279-z*z,z];
      m.triangle(l,top,r,hair);m.triangle(l,b,top,hair);m.triangle(b,r,top,hair);
    }
  }
  // Elipses sobre a curvatura do rosto. Cada cor tem um só contorno.
  const arc=[8,12,20,32][q];
  function disk(y:number,z:number,height:number,width:number,h:number,c:RGB,tilt=0){
    const center=onFace(y,z,h);
    const edge=circle(arc,t=>{
      const u=width*cos(t),v=height*sin(t);
      return onFace(y+v*cos(tilt)-u*sin(tilt),z+u*cos(tilt)+v*sin(tilt),h);
    });
    for(let i=0;i<arc;i++)m.triangle(center,edge[i],edge[(i+1)%arc],c,true);
  }
  for(const s of [-1,1]){
    m.bone=HEAD;
    if(q)m.ellipsoid([0,-.047,s*.449],[.067,.086,.052],skin,4+q*3,2+q);
    if(q>1&&style===3){
      for(let i=0;i<5;i++){
        const z=s*(.04+i*.078);
        m.ellipsoid([.176-.58*z*z,.362-1.1*z*z,z],[.093,.086,.096],hair,4+q*2,2+q);
      }
    }
    if(beard&&q){
      if(s===-1)disk(-.202,0,.067,.125,.014,skin);
      disk(-.158,s*.059,.022,.072,.032,hair,.14*s);
    }
    m.bone=EYES;
    const center=s*.113;
    disk(.011,center,.15,.12,.015,ink,.319*s);
    disk(.011,center,.143,.114,.023,white,.319*s);
    disk(.009,s*.084+(look.seed%4-2)*.007,q===0?.034:.022,q===0?.03:.02,.044,ink);
    const y=.137+.009*(look.seed%3);
    m.bone=HEAD;
    m.quad(onFace(y-.013,s*.012,.042),onFace(.192,s*.235,.039),
      onFace(.216,s*.23,.039),onFace(y+.015,s*.01,.043),ink,true);
  }
  m.bone=MOUTH;
  // Abertura controlada na pose. A escala varia em torno do lábio.
  const mouth=(t:number):V3=>[.006*cos(t),.048*sin(t),.094*cos(t)];
  const edge=circle(arc,mouth);
  for(let i=0;i<arc;i++)m.triangle([.004,0,0],edge[i],edge[(i+1)%arc],ink,true);
  if(q)m.quad([.009,.006,-.054],[.009,.006,.054],[.009,.014,.05],[.009,.014,-.05],white,true);
}

// Imprensa e arquibancada usam os mesmos traços dos atletas, já projetados
// no espaço local. Sem ossos adicionais nem trabalho por torcedor a cada quadro.
export function paperHead(mesh:Mesh,look:Face,at:(side:number,y:number,front:number)=>V3,
  scale:number,open:number,detail:0|1){
  const head=new RigMesh(detail?720:320);
  face(head,look,detail);
  const data=head.floats();
  for(let i=0;i<data.length;i+=STRIDE){
    const lip=data[i+6]===MOUTH;
    const p=at(data[i+2]*scale,(lip?data[i+1]*open-.21:data[i+1])*scale,
      (data[i]+(lip?.321:0))*scale);
    mesh.vertices.push(...p,data[i+3],data[i+4],data[i+5]);
  }
}

function lettering(m:RigMesh,number:number,c:RGB,front:boolean){
  const text=String(number),scale=(front?.0063:.0108)*(text.length>2?.76:1);
  for(let i=0;i<text.length;i++){
    const path=figures[Number(text[i])];
    const at=(x:number,y:number):V3=>{
      const z=(x-5+15*(i-(text.length-1)/2))*scale*(front?-1:1);
      const h=(front?.252:.342)-y*scale;
      return [(front?1:-1)*(.219-.097*h-.86*z*z),h,z];
    };
    for(let j=2;j<path.length;j+=2){
      const x=path[j-2],y=path[j-1],u=path[j],v=path[j+1];
      const length=Math.hypot(u-x,v-y),dx=(u-x)*1.33/length,dy=(v-y)*1.33/length;
      m.quad(at(x-dy-dx*.58,y+dx-dy*.58),at(x+dy-dx*.58,y-dx-dy*.58),
        at(u+dy+dx*.58,v-dx+dy*.58),at(u-dy+dx*.58,v+dx+dy*.58),c,true);
    }
  }
}

export function paperModel(a:Appearance){
  const q={far:0,medium:1,near:2,close:3}[a.detail];
  const m=new RigMesh([850,1800,4100,10100][q]);
  const {kit,look}=a,skin=color(look.skin),shorts=color('#262032');
  const trim=kit[0]*.22+kit[1]*.7+kit[2]*.08>.68?ink:white;
  const sleeve=a.keeper?kit:skin,glove=a.keeper?white:skin;
  const sides=[5,7,10,18][q],rows=[2,3,5,10][q];
  function ball(bone:number,r:V3,c:RGB,at:V3=point(0)){
    m.bone=bone;m.ellipsoid(at,r,c,sides,rows);
  }
  function band(bone:number,lo:number,hi:number,w:number,end:number,c:RGB){
    m.bone=bone;m.limb(point(lo),point(hi),w,end,c,sides);
  }
  ball(0,[.196,.145,.299],shorts,point(-.047));
  const body=[[.005,.197,.333],[.034,.209,.353],[.339,.177,.308],[.437,.153,.244],[.458,.006,.015]];
  m.surface(body.map(([h,x,z])=>circle(sides*2,t=>[x*cos(t),h,z*sin(t)])),[kit,tint(kit,.73),kit,kit,kit]);
  if(a.mud&&q>0){
    const mud=color('#64452c');
    for(let i=0;i<5;i++){
      const t=look.seed%7+2.4*i,y=.043+.017*i;
      ball(0,[.012,.019,.026],mud,[.205*cos(t),y,.345*sin(t)]);
    }
  }
  // A nuca cobre a união do recorte durante o salto e a rotação do pescoço.
  band(0,.403,.555,.141,.121,skin);
  if(q){
    if(a.official){
      // Gola, bolsos, distintivo e cordão do apito.
      for(const s of [-1,1]){
        m.quad([.191,.309,s*.059],[.175,.309,s*.19],[.176,.273,s*.19],[.194,.273,s*.059],trim,true);
        m.beam([.171,.406,s*.107],[.204,.177,0],.008,trim,.007,4);
      }
      m.ellipsoid([.217,.171,0],[.026,.035,.026],trim,6,4);
      m.quad([.187,.293,.114],[.181,.293,.17],[.185,.236,.17],[.19,.236,.114],white,true);
    }else if(a.number){
      lettering(m,a.number,trim,true);
      lettering(m,a.number,trim,false);
    }
    const shield=(size:number,h:number,c:RGB)=>{
      const v=(x:number,y:number):V3=>[.167+h-.016*x*size,.329+y*.04*size,.145+x*.04*size];
      m.quad(v(-1,1),v(1,1),v(.91,0),v(-.91,0),c,true);
      m.triangle(v(-.91,0),v(.91,0),v(0,-1.08),c,true);
    };
    if(!a.official){
      shield(1,0,trim);shield(.76,.004,tint(kit,.46));shield(.48,.009,kit);
    }
    if(q>1&&!a.official){
      for(let i=-1;i<=1;i++){
        const x=.181-i*.004,z=.145+i*.011;
        m.quad([x,.34,z],[x,.34,z+.005],[x,.322,z+.005],[x,.322,z],white,true);
      }
      m.ellipsoid([.158,.393,.143],[.008,.011,.012],color('#ffd368'),6,3);
      for(let j=0;j<3;j++){
        const z=-.132+j*.013;
        m.quad([.172,.319,z],[.172,.319,z+.008],[.172,.328+.009*j,z+.015],[.172,.328+.009*j,z+.006],trim,true);
      }
    }
  }
  for(const l of limbs){
    band(l.thigh,.24,1,.109,.083,skin);
    band(l.thigh,-.08,.64,.145,.144,shorts);
    if(q)band(l.thigh,.50,.58,.149,.149,kit);
    ball(l.knee,[.089,.092,.088],skin);
    band(l.shin,-.01,.28,.086,.094,skin);
    band(l.shin,.18,1,.101,.065,a.official?shorts:kit);
    if(q)band(l.shin,.214,.322,.104,.102,trim);
    ball(l.boot,[.076,.871,.092],boot,[.003,.41,0]);
    if(q>1){
      band(l.boot,-.13,.88,.065,.065,boot);
      for(const s of [-1,1])m.beam([.029,-.08,s*.082],[.04,.84,s*.078],.008,color('#564c64'),.005,5);
    }
    ball(l.shoulder,[.127,.128,.128],kit);
    band(l.arm,-.02,.71,.129,.117,kit);
    band(l.arm,.57,1,.094,.076,sleeve);
    if(q)band(l.arm,.56,.638,.123,.122,trim);
    if(a.captain&&l.side===1)band(l.arm,.21,.46,.134,.13,color('#ffbf32'));
    ball(l.elbow,[.082,.083,.082],sleeve);
    band(l.forearm,-.04,1,.083,.067,sleeve);
    if(q)band(l.forearm,.71,.94,.077,.078,a.keeper||a.official?ink:trim);
    ball(l.hand,a.keeper?[.108,.128,.099]:[.087,.103,.08],glove);
    if(q>1)m.ellipsoid([-.066,-.023,-l.side*.041],[.043,.052,.046],glove,sides-3,rows-1);
  }
  face(m,a.look,q);
  // A cor chapada usa o caminho sem normais do mesmo shader e do fallback CPU.
  const data=m.floats();
  for(let i=7;i<data.length;i+=STRIDE)data[i]=data[i+1]=data[i+2]=0;
  return data;
}
