import { color, tint, type RGB, type V3 } from './mesh';
import type { RigMesh } from './rig';

// Traçados dos algarismos esportivos em uma grade de 10 × 16.
export const figures=[
  [2,0,8,0,10,2,10,14,8,16,2,16,0,14,0,2,2,0],
  [1,3,5,0,5,16], [0,4,0,2,2,0,8,0,10,2,10,6,0,14,0,16,10,16],
  [0,0,8,0,10,2,10,6,8,8,3,8,8,8,10,10,10,14,8,16,0,16],
  [8,16,8,0,6,0,0,9,0,11,11,11],
  [10,0,0,0,0,7,8,7,10,9,10,14,8,16,0,16],
  [10,0,3,0,0,3,0,14,2,16,8,16,10,14,10,9,8,7,0,7],
  [0,0,10,0,10,2,3,16],
  [2,8,0,6,0,2,2,0,8,0,10,2,10,6,8,8,2,8,0,10,0,14,2,16,8,16,10,14,10,10,8,8],
  [0,16,7,16,10,13,10,2,8,0,2,0,0,2,0,7,2,9,10,9],
];

export function shirtNumber(mesh:RigMesh,number:number,ink:RGB,outline:RGB,detailed:boolean){
  const digits=String(number);
  const unit=digits.length>2?.008:.0115;
  const draw=(index:number,path:number[],width:number,offset:number,c:RGB)=>{
    const at=(x:number,y:number):V3=>{
      const z=(x-5+15*(index-(digits.length-1)/2))*unit;
      const h=1.363-y*.012;
      // A impressão acompanha a curvatura das costas.
      return [-.163+Math.max(0,1.29-h)*.083+z*z*1.62-offset,h-.91,z];
    };
    for(let i=2;i<path.length;i+=2){
      const x=path[i-2],y=path[i-1],u=path[i],v=path[i+1];
      const len=Math.hypot(u-x,v-y),dx=(u-x)/len*width,dy=(v-y)/len*width;
      const a=at(x-dy-dx*.6,y+dx-dy*.6),b=at(x+dy-dx*.6,y-dx-dy*.6);
      const d=at(u-dy+dx*.6,v+dx+dy*.6),e=at(u+dy+dx*.6,v-dx+dy*.6);
      mesh.quad(a,b,e,d,c,true);
    }
  };
  for(let i=0;i<digits.length;i++){
    const path=figures[Number(digits[i])];
    if(!path)continue;
    if(detailed)draw(i,path,1.84,0,outline);
    draw(i,path,1.32,.003,ink);
  }
}

export function shirtDetails(mesh:RigMesh,point:(s:number,y:number,f:number)=>V3,kit:RGB,ink:RGB,close:boolean){
  const shadow=tint(kit,.64),shine=tint(kit,1.22);
  for(const side of [-1,1]){
    // Acabamento da gola, faixa do ombro e costuras laterais.
    mesh.beam(point(0,1.423,.151),point(side*.089,1.502,.073),.015,ink,.013,6);
    mesh.beam(point(side*.092,1.509,.009),point(side*.226,1.464,.006),.019,ink,.022,6);
    mesh.beam(point(side*.096,1.507,-.034),point(side*.229,1.456,-.044),.009,shine,.012,5);
    const sidePanel=(y:number,w:number,d:number,t:number)=>point(side*w*Math.cos(t),y,d*Math.sin(t));
    for(const [start,end,c] of [[-.37,.2,shadow],[.2,.32,ink],[.32,.48,shine]] as const){
      const rows=[[1.01,.196,.144],[1.115,.192,.143],[1.30,.23,.165],[1.39,.245,.158]];
      for(let i=1;i<rows.length;i++){
        const [y,w,d]=rows[i-1],[h,r,b]=rows[i];
        mesh.quad(sidePanel(y,w,d,start),sidePanel(y,w,d,end),sidePanel(h,r,b,end),sidePanel(h,r,b,start),c,true);
      }
    }
    if(close)for(const f of [-1,1]){
      mesh.beam(point(side*.026,1.077,.146*f),point(side*.109,1.12,.12*f),.003,shadow,.001,4);
      mesh.beam(point(side*.066,1.055,.136*f),point(side*.136,1.073,.104*f),.003,shine,.001,4);
    }
  }
  // Escudo em camadas, estrela, insígnia no peito e detalhe na nuca.
  const badge=(s:number,h:number,r:number,depth:number,c:RGB)=>{
    const p=(x:number,y:number)=>point(s+x*r,h+y*r,depth-x*r*.36);
    mesh.quad(p(-1,.95),p(1,.95),p(1,-.22),p(-1,-.22),c,true);
    mesh.triangle(p(-1,-.22),p(1,-.22),p(0,-1.09),c,true);
  };
  badge(.094,1.351,.044,.151,ink);
  badge(.094,1.351,.032,.154,shadow);
  badge(.094,1.351,.018,.157,color('#ffc746'));
  mesh.ellipsoid(point(.094,1.411,.143),[.008,.01,.01],color('#ffce64'),6,3);
  for(let j=0;j<3;j++){
    const x=-.133+.023*j,depth=.142+.008*j;
    mesh.quad(point(x,1.342,depth),point(x+.015,1.342,depth+.004),
      point(x+.022,1.356+j*.009,depth+.005),point(x+.007,1.356+j*.009,depth+.002),ink,true);
  }
  mesh.quad(point(-.046,1.465,-.124),point(.046,1.465,-.124),point(.04,1.436,-.139),point(-.04,1.436,-.139),ink,true);
}
