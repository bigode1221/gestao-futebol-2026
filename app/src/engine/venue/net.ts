import type { Frustum } from './visibility';
import { BAR_CENTRE_Y, FIELD_LENGTH, GOAL_WIDTH, POST_CENTRE, POST_RADIUS, TURF_Y } from './scale';
import { color, Mesh, type V3 } from './mesh';

export type NetHit={side:number; z:number; y:number; speed:number; age:number};
const columns=28,rows=7,depth=8,top=1.75;
const cord=color('#d1ded7');

// Onda que se propaga a partir do ponto de contato. As quatro bordas ficam presas.
export function netDepth(hit:NetHit,y:number,z:number){
  if(y<=TURF_Y || y>=top || Math.abs(z)>=GOAL_WIDTH/2)return 0;
  const r=Math.hypot((z-hit.z)*.77,(y-hit.y)*1.08);
  const t=hit.age-.18-.118*r;
  if(t<=0)return 0;
  const edge=Math.min(1,(y-TURF_Y)*5,(top-y)*5,(GOAL_WIDTH/2-Math.abs(z))*3.5);
  const power=Math.max(.38,Math.min(1,(hit.speed-15)/15));
  const pocket=Math.exp(-.57*r*r-3.15*t)*Math.sin(13.8*t);
  const ripple=Math.exp(-.21*r*r-2.7*t)*Math.sin(19*t);
  return edge*power*(1.08*pocket+.16*ripple);
}

// Duas fitas cruzadas por fio mantêm a espessura aparente também de perfil.
function thread(mesh:Mesh,a:V3,b:V3,axis:0|1|2){
  for(let i=0;i<3;i++){
    if(i===axis)continue;
    const p:V3=[...a],q:V3=[...b],r:V3=[...b],s:V3=[...a];
    p[i]-=.011;q[i]-=.011;r[i]+=.011;s[i]+=.011;
    mesh.quad(p,q,r,s,cord,true);
  }
}

export function goalCanopy(mesh:Mesh,side:number){
  const post=side*(FIELD_LENGTH/2-POST_RADIUS),back=side*(FIELD_LENGTH/2+2);
  const at=(t:number,u:number,v:number):V3=>[
    post+(back-post)*t,TURF_Y+(BAR_CENTRE_Y+(top-BAR_CENTRE_Y)*t-TURF_Y)*v,
    u*(POST_CENTRE-POST_RADIUS*t),
  ];
  for(const wing of [-1,1]){
    for(let i=0;i<=rows;i++)thread(mesh,at(0,wing,i/rows),at(1,wing,i/rows),0);
    for(let i=1;i<depth;i++)thread(mesh,at(i/depth,wing,0),at(i/depth,wing,1),1);
  }
  for(let i=1;i<columns;i++)thread(mesh,at(0,i*2/columns-1,1),at(1,i*2/columns-1,1),0);
  for(let i=1;i<depth;i++)thread(mesh,at(i/depth,-1,1),at(i/depth,1,1),2);
}

export function drawGoalNets(mesh:Mesh,hit?:NetHit,view?:Frustum){
  for(const side of [-1,1]){
    const back=FIELD_LENGTH/2+2;
    if(view&&!view.intersects(side*back,1,0,1.2,1.1,3.8))continue;
    const active=hit?.side===side?hit:undefined;
    const at=(i:number,j:number):V3=>{
      const z=(i/columns-.5)*GOAL_WIDTH,y=TURF_Y+j*(top-TURF_Y)/rows;
      return [side*(back+(active?netDepth(active,y,z):0)),y,z];
    };
    if(!active){
      for(let i=0;i<=columns;i++)thread(mesh,at(i,0),at(i,rows),1);
      for(let j=0;j<rows;j++)thread(mesh,at(0,j),at(columns,j),2);
      continue;
    }
    const row:V3[]=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const p=at(i,j);
      if(j>0)thread(mesh,row[i],p,1);
      if(i>0&&j<rows)thread(mesh,row[i-1],p,2);
      row[i]=p;
    }
  }
}
