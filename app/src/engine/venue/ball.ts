import { project, type V3 } from './mesh';

// Raio em pixels CSS. A projeção da esfera tende suavemente ao mínimo legível.
export function ballScreenRadius(height:number, depth:number, fov:number) {
  const physical = .11 * height / (2 * depth * Math.tan(fov * Math.PI / 360));
  // Esfera de 22 cm. Só reforça o contraste perto do limite de um pixel.
  const minimum = 1.05;
  return { physical, radius: (physical ** 4 + minimum ** 4) ** .25 };
}

export function drawMatchBall(ctx:CanvasRenderingContext2D, matrix:Float32Array, at:V3,
  width:number, height:number, fov:number, trail?:V3) {
  const projected=project(matrix,at,width,height);
  if(!projected || projected.depth<.8)return;
  const {x,y,depth}=projected;
  const {physical,radius:r}=ballScreenRadius(height,depth,fov);
  ctx.save();
  // Rastro curto na própria direção de voo e sombra no ponto de queda.
  const air=Math.max(0,Math.min(1,(at[1]-.7)/1.8));
  const ground=air && project(matrix,[at[0],.08,at[2]],width,height);
  if(ground){
    const spread=Math.min(1,Math.hypot(ground.x-x,ground.y-y)/(4*r));
    ctx.beginPath();
    ctx.ellipse(ground.x,ground.y,1.56*r,.65*r,0,0,Math.PI*2);
    ctx.globalAlpha=air*spread*.36;
    ctx.fillStyle='#09291c';ctx.fill();
    const prev=trail&&project(matrix,trail,width,height);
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
  ctx.globalAlpha=Math.min(1,Math.max(0,(5.4-physical)/2.25));
  ctx.translate(x,y);
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
  ctx.lineWidth=Math.min(.85,r*.32);ctx.strokeStyle='#102220';ctx.stroke();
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
