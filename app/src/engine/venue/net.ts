import {FIELD_LENGTH,GOAL_WIDTH,TURF_Y} from './scale';
import {color, Mesh, type V3} from './mesh';

export type NetHit={side:number; z:number; y:number; speed:number; age:number};

// The ball pushes a local pocket into the net. The four edges are tied
// to the frame, and a smaller wave travels outwards and decays.
export function netDepth(hit:NetHit,y:number,z:number){
  const r=Math.hypot((z-hit.z)*.7,y-hit.y);
  const t=hit.age-.19-.085*r;
  if(t<=0 || y<=TURF_Y || y>=1.75 || Math.abs(z)>=3.66) return 0;
  const edge=Math.min(1,(y-TURF_Y)*4,(1.75-y)*4,(3.66-Math.abs(z))*2);
  const power=Math.max(.36,Math.min(1,(hit.speed-17)/13));
  return edge*power*Math.exp(-.64*r*r-3.7*t)*Math.sin(13*t);
}

export function drawGoalNets(mesh:Mesh,hit?:NetHit){
  const cord=color('#c3d5ca');
  for(const side of [-1,1]){
    const active=hit?.side===side?hit:undefined;
    const at=(i:number,j:number):V3=>{
      const z=(i-7)*GOAL_WIDTH/14,y=TURF_Y+j*(1.75-TURF_Y)/5;
      return [side*(FIELD_LENGTH/2+2+(active?netDepth(active,y,z):0)),y,z];
    };
    const line=(a:V3,b:V3)=>mesh.beam(a,b,.014,cord,.014,4);
    for(let i=0;i<=14;i++){
      if(!active)line(at(i,0),at(i,5));
      else for(let j=0;j<5;j++)line(at(i,j),at(i,j+1));
    }
    for(let j=0;j<5;j++){
      if(!active)line(at(0,j),at(14,j));
      else for(let i=0;i<14;i++)line(at(i,j),at(i+1,j));
    }
  }
}
