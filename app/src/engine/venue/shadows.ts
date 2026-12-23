import type { CampusLight } from '../fixtureTime';
import type { Mesh, V3 } from './mesh';
import { BALL_REST_Y, TURF_Y } from './scale';

// Deslocamento horizontal por metro de altura, comum a postes, bola e atletas.
export const lighting={
  day:{x:.59,z:.39,opacity:.39},
  dusk:{x:1.08,z:.69,opacity:.45},
  night:{x:.33,z:.24,opacity:.19},
};

// O canal verde negativo indica uma sombra com UV local no lote dinâmico.
function ellipse(mesh:Mesh,x:number,z:number,dx:number,dz:number,radius:number,opacity:number,y=.073){
  const scale=radius/Math.hypot(dx,dz);
  const vertex=(u:number,v:number)=>mesh.vertices.push(
    x+u*dx-v*dz*scale,y,z+u*dz+v*dx*scale,opacity,u-2,v
  );
  vertex(-1,-1);vertex(1,-1);vertex(1,1);
  vertex(-1,-1);vertex(1,1);vertex(-1,1);
}

export function castPart(mesh:Mesh,light:CampusLight,a:V3,b:V3,width:number){
  const {x,z,opacity}=lighting[light];
  const ax=a[0]+x*(a[1]-TURF_Y),az=a[2]+z*(a[1]-TURF_Y);
  const dx=b[0]+x*(b[1]-TURF_Y)-ax,dz=b[2]+z*(b[1]-TURF_Y)-az;
  const length=Math.hypot(dx,dz);
  const softness=.024*(a[1]+b[1]);
  const radius=width+softness;
  const scale=.5+radius/Math.max(.001,length);
  ellipse(mesh,ax+dx*.5,az+dz*.5,length<.001?radius:dx*scale,dz*scale,radius,opacity*width/(width+softness*.55));
}

export function groundShadow(mesh:Mesh,light:CampusLight,x:number,z:number,size:number,jump:number){
  if(light==='night'){
    // Luz cruzada dos refletores.
    ellipse(mesh,x-.36*size,z-.23*size,.88*size,.55*size,.38*size,.21);
  }
  ellipse(mesh,x,z,.47*size,0,.33*size,.32/(1+jump*4));
}

export function footShadow(mesh:Mesh,foot:V3,toe:V3,size:number){
  const h=Math.max(0,Math.min(foot[1],toe[1])-TURF_Y-.06*size);
  if(h>.28)return;
  ellipse(mesh,(foot[0]+toe[0])*.5,(foot[2]+toe[2])*.5,(toe[0]-foot[0])*1.28,
    (toe[2]-foot[2])*1.28,.118*size+h*.23,.57*(1-h/.28)**2,.078);
}

export function ballShadow(mesh:Mesh,light:CampusLight,ball:V3){
  const h=Math.max(0,ball[1]-BALL_REST_Y),{x,z,opacity}=lighting[light];
  const radius=.142+Math.min(.27,h*.065);
  ellipse(mesh,ball[0]+x*ball[1],ball[2]+z*ball[1],radius*1.17,0,radius,opacity*1.47/(1+h*.53),.08);
  // Oclusão de contato logo abaixo da bola.
  if(h<.7)ellipse(mesh,ball[0],ball[2],.163+h*.16,0,.14+h*.13,.76*(1-h/.7)**2,.082);
}
