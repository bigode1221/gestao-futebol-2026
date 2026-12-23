// Os seis planos do volume da câmera em coordenadas do mundo.
export class Frustum {
  private planes=new Float32Array(24);

  constructor(readonly matrix:Float32Array){
    const m=matrix;
    for(let i=0;i<6;i++){
      const row=i>>1, sign=i%2?-1:1;
      for(let k=0;k<4;k++)this.planes[4*i+k]=m[4*k+3]+sign*m[4*k+row];
    }
  }

  intersects(x:number,y:number,z:number,rx:number,ry:number,rz:number){
    const p=this.planes;
    for(let i=0;i<24;i+=4){
      const a=p[i],b=p[i+1],c=p[i+2];
      if(a*x+b*y+c*z+p[i+3]+Math.abs(a)*rx+Math.abs(b)*ry+Math.abs(c)*rz<0)return false;
    }
    return true;
  }
}

type Sector={first:number;count:number;x:number;y:number;z:number;rx:number;ry:number;rz:number};

// Agrupa triângulos inteiros só na carga do estádio. Os limites incluem os
// vértices reais de peças que atravessam mais de uma célula da grade.
export function partitionWorld(vertices:Float32Array){
  const cells=new Map<number,number[]>();
  for(let i=0;i<vertices.length;i+=18){
    const x=(vertices[i]+vertices[i+6]+vertices[i+12])/3;
    const z=(vertices[i+2]+vertices[i+8]+vertices[i+14])/3;
    const large=Math.max(Math.abs(vertices[i]-x),Math.abs(vertices[i+2]-z),
      Math.abs(vertices[i+6]-x),Math.abs(vertices[i+8]-z),
      Math.abs(vertices[i+12]-x),Math.abs(vertices[i+14]-z))>18;
    const key=large?Infinity:Math.floor(z/24)*1024+Math.floor(x/24);
    let cell=cells.get(key);
    if(!cell)cells.set(key,cell=[]);
    cell.push(i);
  }
  const data=new Float32Array(vertices.length);
  let cursor=0;
  const sectors:Sector[]=[];
  for(const key of [...cells.keys()].sort((a,b)=>a-b)){
    const first=cursor/6;
    let left=Infinity,low=Infinity,back=Infinity,right=-Infinity,high=-Infinity,front=-Infinity;
    for(const start of cells.get(key)!){
      for(let i=start;i<start+18;i+=6){
        const x=vertices[i],y=vertices[i+1],z=vertices[i+2],tag=vertices[i+3];
        // O shader vira os torcedores para a câmera e anima os saltos.
        const sprite=tag<0&&tag!==-5, radius=sprite?.93:0;
        left=Math.min(left,x-radius);right=Math.max(right,x+radius);
        back=Math.min(back,z-radius);front=Math.max(front,z+radius);
        low=Math.min(low,y-(sprite?.11:0));high=Math.max(high,y+(sprite?3:tag>2?.5:0));
        for(let k=0;k<6;k++)data[cursor++]=vertices[i+k];
      }
    }
    sectors.push({first,count:cursor/6-first,x:(left+right)/2,y:(low+high)/2,z:(back+front)/2,
      rx:(right-left)/2,ry:(high-low)/2,rz:(front-back)/2});
  }
  return {data,sectors};
}

// Combina setores vizinhos no mesmo drawArrays, sem reenviar a geometria.
export function drawVisible(sectors:Sector[],view:Frustum,draw:(first:number,count:number)=>void){
  let first=0,count=0;
  for(const s of sectors){
    if(view.intersects(s.x,s.y,s.z,s.rx,s.ry,s.rz)){
      if(!count)first=s.first;
      count+=s.count;
    }else if(count){
      draw(first,count);
      count=0;
    }
  }
  if(count)draw(first,count);
}
