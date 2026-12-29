import { Mesh, type RGB, type V3 } from './mesh';

// Tronco, dez articulações por lado e três controles de expressão. 24 matrizes cabem no WebGL 1.
export const HEAD=21, EYES=22, MOUTH=23;
export const BONE_COUNT=24;
export const STRIDE=10;
export const limbs=[
  {side:-1,thigh:1,shin:2,boot:3,arm:4,forearm:5,knee:6,toe:7,shoulder:8,elbow:9,hand:10},
  {side:1,thigh:11,shin:12,boot:13,arm:14,forearm:15,knee:16,toe:17,shoulder:18,elbow:19,hand:20}
];

export function setBone(pose:Float32Array,index:number,at:V3,x:V3,y:V3,z:V3){
  const i=16*index;
  pose[i]=x[0];pose[i+1]=x[1];pose[i+2]=x[2];
  pose[i+4]=y[0];pose[i+5]=y[1];pose[i+6]=y[2];
  pose[i+8]=z[0];pose[i+9]=z[1];pose[i+10]=z[2];
  pose[i+12]=at[0];pose[i+13]=at[1];pose[i+14]=at[2];pose[i+15]=1;
}

export function joint(pose:Float32Array,index:number,at:V3,size:number){
  setBone(pose,index,at,[size,0,0],[0,size,0],[0,0,size]);
}

// Y local vai de 0 a 1. Só esse eixo muda de comprimento na animação.
// O eixo lateral acompanha o uniforme, inclusive na sola da chuteira.
export function segment(pose:Float32Array,index:number,a:V3,b:V3,size:number,fx:number,fz:number){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const length=Math.hypot(dx,dy,dz);
  if(length<1e-6){setBone(pose,index,a,[size,0,0],[0,0,0],[0,0,size]);return;}
  const u=dx/length,v=dy/length,w=dz/length;
  let x=v*fx,y=-w*fz-u*fx,z=v*fz;
  let d=Math.hypot(x,y,z);
  if(d<.001){x=-w;y=0;z=u;d=Math.hypot(x,z);}
  x*=size/d;y*=size/d;z*=size/d;
  setBone(pose,index,a,[x,y,z],[dx,dy,dz],[y*w-z*v,z*u-x*w,x*v-y*u]);
}

// O modelo fica no espaço local de cada osso. Iluminação por vértice
// nas faixas arredondadas e por face nos detalhes pequenos.
export class RigMesh extends Mesh {
  bone=0;
  private data:Float32Array;
  private cursor=0;
  constructor(estimatedTriangles:number){
    super();
    this.data=new Float32Array(estimatedTriangles*3*STRIDE);
  }
  override floats(){return this.data.subarray(0,this.cursor);}

  private vertex(p:V3,c:RGB,nx:number,ny:number,nz:number){
    const i=this.cursor;
    if(i===this.data.length){
      const larger=new Float32Array(i*2);
      larger.set(this.data);
      this.data=larger;
    }
    const v=this.data;
    v[i]=p[0];v[i+1]=p[1];v[i+2]=p[2];
    v[i+3]=c[0];v[i+4]=c[1];v[i+5]=c[2];
    v[i+6]=this.bone;v[i+7]=nx;v[i+8]=ny;v[i+9]=nz;
    this.cursor+=STRIDE;
  }
  override triangle(a:V3,b:V3,c:V3,rgb:RGB,unlit=false){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    const length=Math.sqrt(x*x+y*y+z*z);
    if(length<1e-10)return; // Triângulos de área zero nos polos das esferas.
    const scale=unlit?0:1/length;
    this.vertex(a,rgb,x*scale,y*scale,z*scale);
    this.vertex(b,rgb,x*scale,y*scale,z*scale);
    this.vertex(c,rgb,x*scale,y*scale,z*scale);
  }
  // Normais contínuas nas articulações, no cabelo e nos traços do rosto.
  override ellipsoid(at:V3,r:V3,c:RGB,sides=8,rows=5){
    const ring=(row:number)=>{
      const lat=row*Math.PI/rows,rad=Math.sin(lat),y=Math.cos(lat);
      return Array.from({length:sides},(_,i)=>{
        const angle=i*2*Math.PI/sides,x=rad*Math.cos(angle),z=rad*Math.sin(angle);
        const p:V3=[at[0]+r[0]*x,at[1]+r[1]*y,at[2]+r[2]*z];
        return {p,x:x/r[0],y:y/r[1],z:z/r[2]};
      });
    };
    let a=ring(0);
    const put=(v:typeof a[number])=>this.vertex(v.p,c,v.x,v.y,v.z);
    for(let row=1;row<=rows;row++){
      const b=ring(row);
      for(let i=0;i<sides;i++){
        const j=(i+1)%sides;
        if(row>1){put(a[i]);put(a[j]);put(b[j]);}
        if(row<rows){put(a[i]);put(b[j]);put(b[i]);}
      }
      a=b;
    }
  }
  // Faz a média das inclinações dos anéis adjacentes. A luz acompanha
  // as curvas do rosto e do uniforme sem marcar cada faixa horizontal.
  surface(rings:V3[][],colors:RGB[]){
    for(let i=1;i<rings.length;i++){
      this.band(rings[i-1],rings[i],colors[i],rings[Math.max(0,i-2)],rings[Math.min(rings.length-1,i+1)]);
    }
  }
  override smoothBand(a:V3[],b:V3[],_shades:number[],rgb:RGB){
    this.band(a,b,rgb,a,b);
  }
  private band(a:V3[],b:V3[],rgb:RGB,before:V3[],after:V3[]){
    // Os perfis do tronco começam na frente. Mesh.limb começa em -Z.
    let x=this.bone?0:1,z=this.bone?-1:0;
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length,angle=j*2*Math.PI/a.length;
      const nx=this.bone?-Math.sin(angle):Math.cos(angle);
      const nz=this.bone?-Math.cos(angle):Math.sin(angle);
      // Inclinação do perfil entre anéis, inclusive nos ombros e no queixo.
      const slope=(from:V3,to:V3,u:number,v:number)=>((from[0]-to[0])*u+(from[2]-to[2])*v)
        /Math.max(.005,to[1]-from[1]);
      const y=slope(before[i],b[i],x,z),ny=slope(before[j],b[j],nx,nz);
      const top=slope(a[i],after[i],x,z),next=slope(a[j],after[j],nx,nz);
      if(b[i][0]!==b[j][0]||b[i][2]!==b[j][2]){
        this.vertex(a[i],rgb,x,y,z);this.vertex(b[i],rgb,x,top,z);this.vertex(b[j],rgb,nx,next,nz);
      }
      if(a[i][0]!==a[j][0]||a[i][2]!==a[j][2]){
        this.vertex(a[i],rgb,x,y,z);this.vertex(b[j],rgb,nx,next,nz);this.vertex(a[j],rgb,nx,ny,nz);
      }
      x=nx;z=nz;
    }
  }
}

// Caminho de compatibilidade para WebGL sem suporte ao shader de ossos.
// Também permite verificar a pose e as dimensões fora do navegador.
export function bakePose(output:number[]|Float32Array,data:Float32Array,pose:Float32Array,offset=output.length){
  for(let i=0;i<data.length;i+=STRIDE){
    const j=data[i+6]*16;
    const x=data[i],y=data[i+1],z=data[i+2],nx=data[i+7],ny=data[i+8],nz=data[i+9];
    const a=pose[j]*nx+pose[j+4]*ny+pose[j+8]*nz;
    const b=pose[j+1]*nx+pose[j+5]*ny+pose[j+9]*nz;
    const c=pose[j+2]*nx+pose[j+6]*ny+pose[j+10]*nz;
    const length=Math.sqrt(a*a+b*b+c*c);
    const light=length>.0001?.86+.23*(-.52*a+.87*b-.34*c)/length:1;
    for(let k=0;k<3;k++){
      output[offset+k]=pose[j+k]*x+pose[j+k+4]*y+pose[j+k+8]*z+pose[j+k+12];
      output[offset+3+k]=data[i+3+k]*light;
    }
    offset+=6;
  }
  return offset;
}
