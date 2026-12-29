import { project, type V3 } from './mesh';

import { BALL_RADIUS } from './scale';

export function ballScreenRadius(height:number, depth:number, fov:number) {
  const physical = BALL_RADIUS * height / (2 * depth * Math.tan(fov * Math.PI / 360));
  // Apenas o realce em tela tem um mínimo. A esfera 3D conserva seus 11 cm.
  return { physical, radius: Math.max(1,physical) };
}

export function drawMatchBall(ctx:CanvasRenderingContext2D, matrix:Float32Array, at:V3,
  width:number, height:number, fov:number, trail?:V3) {
  const projected=project(matrix,at,width,height);
  if(!projected || projected.depth<.8)return;
  const {x,y,depth}=projected;
  const {radius:r}=ballScreenRadius(height,depth,fov);
  ctx.save();
  // A sombra já acompanha a luz no terreno em 3D.
  const air=Math.max(0,Math.min(1,(at[1]-.7)/1.8));
  if(air && trail){
    const prev=project(matrix,trail,width,height);
    if(prev){
      const dx=prev.x-x,dy=prev.y-y,d=Math.hypot(dx,dy);
      if(d>r){
        const length=Math.min(1,r*6/d);
        const X=x+length*dx,Y=y+length*dy;
        const fade=ctx.createLinearGradient(x,y,X,Y);
        fade.addColorStop(0,'#fffce3');fade.addColorStop(1,'#fffce300');
        ctx.globalAlpha=.48*air;ctx.lineWidth=r*1.18;ctx.strokeStyle=fade;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
      }
    }
  }
  // Dissolve o reforço de contraste à medida que a textura 3D ganha resolução.
  ctx.globalAlpha=Math.min(1,Math.max(0,(5.4-r)/2.25));
  ctx.translate(x,y);
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
  ctx.clip();ctx.lineWidth=Math.min(.85,r*.32);ctx.strokeStyle='#102220';ctx.stroke();
  const gloss=ctx.createRadialGradient(-.3*r,-.4*r,.08*r,0,0,r);
  gloss.addColorStop(0,'#ffffff');gloss.addColorStop(.63,'#fffef0');gloss.addColorStop(1,'#bdc9ca');
  ctx.fillStyle=gloss;ctx.fill();
  ctx.rotate((at[0]+.52*at[2])*2.5);
  ctx.fillStyle='#253445';
  ctx.beginPath();
  for(let j=0;j<5;j++)ctx.lineTo((.28+.35*Math.cos(j*1.257))*r,.35*Math.sin(j*1.257)*r);
  ctx.fill();
  ctx.restore();
}
