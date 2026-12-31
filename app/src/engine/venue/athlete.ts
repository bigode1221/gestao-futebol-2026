import { color, tint, type RGB, type V3 } from './mesh';
import { paperModel } from './paperPlayer';
import { shirtDetails, shirtNumber } from './jersey';
import { limbs, RigMesh } from './rig';
import type { playerLook } from '../playerLook';

export type PlayerLook = ReturnType<typeof playerLook> & { stature:number; boot:string };
export type Detail='far'|'medium'|'near'|'close';
export type Appearance={
  paper?:boolean; mud?:boolean; look:PlayerLook; kit:RGB; number?:number; official:boolean; captain:boolean; keeper:boolean; detail:Detail;
};
export type AthleteDraw={key:string; appearance:Appearance; pose:Float32Array};

const dark=color('#20282e');
const hairSize=(style:number)=>[.043,.066,.086,.107][style]??.06;
export const fallback:PlayerLook={seed:0,bg:'#132a2e',skin:'#c19070',hair:'#3a2c24',hairStyle:0,hasBeard:false,stature:1.80,boot:'#25282e'};

const modelHeight=(look:PlayerLook)=>Math.max(1.859,1.796+hairSize(look.hairStyle));
export const statureScale=(look:PlayerLook)=>look.stature/modelHeight(look);

// A chave depende só do que muda a malha. Altura, postura e movimento
// entram nas matrizes, permitindo compartilhar modelos idênticos.
export function modelKey(a:Appearance){
  const l=a.look;
  return [a.paper?'papel':'classico',a.detail,a.mud,a.kit.join(','),a.number,a.official,a.captain,a.keeper,l.skin,l.hair,l.hairStyle,
    l.hasBeard,l.boot,l.seed%3===1,l.seed%4].join('/');
}

export function athleteModel(a:Appearance){
  if(a.paper)return paperModel(a);
  const {kit,look}=a,close=a.detail==='close',far=a.detail==='far';
  const detail=close||a.detail==='near';
  const mesh=new RigMesh(close?10500:detail?5400:far?1100:2200),hairHeight=hairSize(look.hairStyle);
  const point=(side:number,y:number,ahead:number):V3=>[ahead,y-.91,side*.91];
  const tone=color(look.skin),hair=color(look.hair),boot=color(look.boot);
  const ink=kit[0]*.22+kit[1]*.70+kit[2]*.08>.52?dark:color('#f3eee5');
  const shorts=tint(kit,.42),trim=tint(kit,1.24);
  const accent=color(['#a9ff3d','#f5f7f8','#ff602b','#6be4ff'][look.seed%4]);
  const sleeve=a.keeper?kit:tone;
  // Perfis locais acompanham a orientação e a inclinação do atleta.
  const sides=close?32:detail?22:far?8:14,segments=close?18:detail?12:far?6:9;
  const circle=Array.from({length:sides},(_,i)=>{
    const angle=i*2*Math.PI/sides;
    return {s:Math.sin(angle),c:Math.cos(angle)};
  });
  const shades:number[]=[];
  const profile=(rows:[number,number,number,number,RGB][])=>{
    const rings=rows.map(([y,w,d,offset])=>circle.map(({s,c})=>point(w*s,y,offset+d*c)));
    mesh.surface(rings,rows.map(row=>row[4]));
  };
  profile([
    [.79,.209,.121,0,shorts],[.865,.228,.143,0,shorts],[.98,.192,.137,0,shorts],[1.015,.19,.137,0,shorts],
    [1.041,.198,.143,0,trim],[1.065,.19,.139,0,kit],[1.079,.194,.145,0,kit],[1.11,.188,.14,0,kit],[1.30,.223,.157,.004,kit],[1.39,.24,.152,0,kit],
    [1.455,.224,.126,0,kit],[1.49,.17,.105,0,kit],[1.51,.10,.09,0,kit],
    [1.531,.081,.08,0,ink],[1.63,.076,.075,0,tone]
  ]);
  const jaw=look.hasBeard?hair:tint(tone,.95);
  const jawWidth=.112+.006*(look.seed%4);
  profile([
    [1.548,.034,.039,.064,jaw],[1.574,jawWidth*.73,.098,.048,jaw],
    [1.623,jawWidth,.129,.03,jaw],[1.658,.131,.135,.025,tone],[1.694,.137,.145,.018,tone],[1.714,.138,.141,.018,tone],
    [1.762,.134,.14,.015,tone],[1.811,.11,.119,.008,tone],
    [1.848,.05,.055,.005,hair],[1.852,0,0,.005,hair]
  ]);
  // Linha do cabelo desce até a nuca, deixando a testa livre.
  const curls=look.hairStyle===3,part=look.hairStyle===2;
  const hairline=circle.map(({s,c})=>point(.151*s,1.728+.072*c+(part?.021*s:0),.008+.156*c));
  const crown=circle.map(({s,c},i)=>{
    const wave=curls&&i%2?.012:0;
    return point((.142+wave)*s,1.785+hairHeight*.24+wave+(part?.022*s:0),.009+(.15+wave)*c);
  });
  mesh.smoothBand(hairline,crown,shades,hair);
  mesh.smoothBand(crown,circle.map(({s,c})=>point(.105*s,1.81+hairHeight*.68,.009+.102*c)),shades,hair);
  profile([[1.81+hairHeight*.68,.105,.102,.009,hair],[modelHeight(look),0,0,.01,hair]]);
  if(!far){
    mesh.ellipsoid(point(0,1.668,.163),[.021,.018,.019],tone,detail?10:6,detail?5:3);
    for(const side of [-1,1]){
      mesh.beam(point(0,1.625,.161),point(.035*side,1.628,.155),.005,tint(tone,.47),.003,5);
    }
    if(look.hasBeard){
      const edge=circle.map(({s,c})=>point(.136*s,1.643-.025*c,.027+.136*c));
      const chin=circle.map(({s,c})=>point(.102*s,1.571+.004*c,.049+.105*c));
      mesh.smoothBand(chin,edge,shades,tint(hair,1.18));
      mesh.ellipsoid(point(0,1.578,.071),[.068,.037,.078],hair,detail?10:7,detail?5:3);
      if(detail)mesh.beam(point(-.054,1.639,.151),point(.054,1.639,.151),.009,hair,.009,6);
    }
  }
  if(detail){
    // Silhuetas de cabelo distintas que preservam a altura nominal do jogador.
    const locks=close?12:7;
    for(let i=0;i<locks;i++){
      const angle=(i/(locks-1)-.5)*2.68;
      const side=Math.sin(angle),front=Math.cos(angle);
      const h=1.775+hairHeight*.27+(part?.029*side:0)-.041*(1-front);
      const r=curls?.046:.025;
      const pos=point(.134*side,h,.012+.139*front);
      const highlight=tint(hair,.94+(i%3)*.17);
      if(curls)mesh.ellipsoid(pos,[r*.92,r,r],highlight,close?9:6,close?5:3);
      else if(look.hairStyle>0){
        const center=point(.118*side+(part?.008:0),h+.015,.011+.119*front);
        mesh.ellipsoid(center,[.034,.032,.033],highlight,close?8:5,close?5:3);
      }
    }
    if(close){
      for(const side of [-1,1]){
        mesh.beam(point(side*.126,1.7,.053),point(side*.129,1.757,.061),.013,hair,.023,7);
        mesh.ellipsoid(point(side*.148,1.683,.01),[.014,.022,.018],tint(tone,.79),8,4);
      }
      mesh.ellipsoid(point(0,1.689,.157),[.016,.031,.013],tone,9,5);
    }
  }
  if(!a.official&&!far)shirtDetails(mesh,point,kit,ink,close);
  if(a.number)shirtNumber(mesh,a.number,ink,tint(kit,.34),detail);

  // Cada segmento usa Y como fração do comprimento atual do membro.
  const at=(y:number):V3=>[0,y,0];
  const origin=at(0),end=at(1);
  // Faixas contínuas, sem tampas internas entre os músculos e as peças do uniforme.
  const shaft=(rows:[number,number,RGB,number?,number?][],resolution=segments)=>{
    const rings=rows.map(([y,r,,width=r,offset=0])=>Array.from({length:resolution},(_,i):V3=>{
      const angle=i*2*Math.PI/resolution;
      return [offset-r*Math.sin(angle),y,-width*Math.cos(angle)];
    }));
    mesh.surface(rings,rows.map(row=>row[2]));
  };
  for(const limb of limbs){
    const {side}=limb;
    mesh.bone=0;
    if(!far){
      if(detail)mesh.ellipsoid(point(side*.054,1.705,.148),[.011,.01,.022],color('#f7e9db'),close?10:7,4);
      mesh.ellipsoid(point(side*.054,1.705,.156),[.008,.009,.01],dark,close?10:6,close?5:3);
    }
    if(detail){
      mesh.ellipsoid(point(side*.143,1.678,.004),[.021,.034,.022],tone,close?12:8,close?6:4);
      mesh.beam(point(side*.028,1.731,.157),point(side*.081,1.738,.138),.008,hair,.006,6);
      if(close){
        mesh.ellipsoid(point(side*.05,1.709,.163),[.003,.003,.003],color('#ffffff'),6,3);
        mesh.beam(point(side*.082,1.738,.138),point(side*.095,1.732,.128),.006,hair,.003,5);
      }
    }
    mesh.bone=limb.thigh;
    if(detail){
      shaft([[0,.098,shorts],[.135,.115,shorts],[.26,.123,shorts],[.54,.114,shorts],[.58,.115,ink],[.63,.115,shorts],
        [.64,.092,tint(tone,.81)],[.78,.087,tone],[.94,.073,tone],[1,.07,tone]]);
      for(const [y,r,h,w] of [[.12,.115,.26,.125],[.26,.125,.54,.116]]){
        mesh.quad([-.011,y,r*side],[.011,y,r*side],[.012,h,w*side],[-.012,h,w*side],ink,true);
      }
    }else{
      mesh.limb(origin,at(.62),.116,.106,shorts,segments);
      if(!far)mesh.beam(at(.55),at(.6),.111,ink,.109,6);
      mesh.limb(at(.62),end,.091,.07,tone,segments);
    }

    mesh.bone=limb.shin;
    if(detail){
      shaft([[0,.07,tone],[.13,.076,tone],[.22,.079,tone],[.24,.085,kit],[.285,.087,ink],[.32,.087,kit],
        [.34,.088,ink],[.44,.087,kit,.08,.008],[.63,.07,kit,.064,.009],[.84,.054,kit],[.9,.052,trim],[1,.048,kit]]);
    }else{
      shaft([[0,.071,tone],[.22,.08,tone],[.31,.088,ink],[.45,.084,kit],[1,.046,kit]]);
    }
    mesh.bone=limb.boot;
    if(detail){
      // A sola segue a inclinação do pé durante o chute. X aponta para baixo.
      shaft([[-.39,0,boot,0,.012],[-.27,.059,boot,.047,.008],[0,.066,boot,.057],
        [.38,.057,boot,.059,.007],[.78,.047,boot,.063,.015],[1.04,.041,boot,.058,.021],
        [1.23,.028,boot,.043,.027],[1.31,0,boot,0,.034]]);
      mesh.beam([.054,-.24,0],[.051,1.13,0],.019,dark,.013,6);
      for(const side of [-1,1]){
        mesh.beam([.038,-.22,.043*side],[.043,1.13,.048*side],.012,accent,.009,5);
        mesh.triangle([.022,.05,.059*side],[-.025,.33,.054*side],[.016,.91,.066*side],accent,true);
        if(close)for(const p of [-.12,.27,.78,1.08]){
          mesh.beam([.05,p,side*.032],[.067,p,side*.032],.011,dark,.008,6);
        }
      }
      for(let i=0;i<(close?5:3);i++){
        const y=.18+i*(close?.106:.17),x=-.061+.034*y;
        mesh.beam([x,y,-.032],[x+.003,y+.05,.032],.004,ink,.004,5);
      }
    }else{
      mesh.limb(origin,end,.072,.055,boot,segments);
      mesh.beam([.044,0,0],[.043,1.03,0],.023,accent,.016,5);
    }
    mesh.bone=limb.knee;
    if(!far)mesh.ellipsoid(origin,[.076,.078,.074],tone,close?15:detail?10:6,close?8:detail?5:3);

    mesh.bone=limb.shoulder;
    mesh.ellipsoid(origin,[.098,.102,.099],kit,segments,close?8:detail?6:4);
    mesh.bone=limb.arm;
    if(detail){
      shaft([[0,.095,kit],[.32,.102,kit],[.535,.091,kit],[.61,.09,ink],[.67,.089,trim],
        [.68,.069,tint(sleeve,.8)],[.79,.071,sleeve],[1,.055,sleeve]]);
    }else{
      shaft([[0,.095,kit],[.56,.088,kit],[.66,.087,ink],[.67,.07,sleeve],[1,.056,sleeve]]);
    }
    if(a.captain&&side===1){
      mesh.limb(at(.27),at(.51),.106,.098,color('#ffbd23'),segments);
      if(detail)mesh.limb(at(.31),at(.355),.107,.106,dark,segments);
    }
    mesh.bone=limb.forearm;
    if(detail)shaft([[0,.057,sleeve],[.2,.066,sleeve],[.5,.061,sleeve],[.86,.043,sleeve],[1,.041,sleeve]]);
    else mesh.limb(origin,end,.061,.042,sleeve,segments);
    if(a.keeper){
      mesh.limb(at(.62),end,.069,.084,dark,segments);
      if(!far)mesh.beam(at(.77),at(.89),.081,color('#e9ff43'),.084,segments);
    }else if(!far&&side===1&&look.seed%3===1){
      mesh.limb(at(.63),at(.88),.061,.054,ink,segments);
    }
    mesh.bone=limb.hand;
    const palm=a.keeper?color('#fbf4dc'):tone,k=a.keeper?1.33:1;
    mesh.ellipsoid(origin,[.061*k,.073*k,.052*k],palm,close?13:detail?9:6,close?7:detail?5:3);
    if(detail){
      mesh.ellipsoid([.041*k,.008*k,-side*.03*k],[.034*k,.041*k,.023*k],palm,close?10:6,4);
      if(close||a.keeper)for(let finger=0;finger<4;finger++){
        const x=(finger-1.5)*.024*k;
        mesh.ellipsoid([x,-.046*k,side*.012*k],[.016*k,(.04-.003*Math.abs(finger-1))*k,.029*k],
          a.keeper&&finger===0?accent:palm,7,4);
      }
      mesh.bone=limb.elbow;
      mesh.ellipsoid(origin,[.059,.061,.059],sleeve,close?13:8,close?6:4);
    }
  }
  return mesh.floats();
}
