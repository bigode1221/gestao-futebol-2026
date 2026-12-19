import {drawClubCrestOnCanvas} from '../../characterTextures';
import type {ClubBrandInfo} from '../../characterTextures';

export type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
export const clamp = (x:number)=>Math.max(0,Math.min(1,x));
export function ease(t:number){
  const x=clamp(t);
  return x*x*(3-2*x);
}
export function random(seed:number){
  let n=seed;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
export function gradient(c:Ctx,x:number,y:number,u:number,v:number,...colors:string[]){
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
export function rect(c:Ctx,x:number,y:number,w:number,h:number,p:Paint,r=0){
  c.fillStyle=p;
  if(!r)c.fillRect(x,y,w,h);
  else {c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
}
export function spot(c:Ctx,x:number,y:number,r:number,p:Paint,ry=r){
  c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fillStyle=p;c.fill();
}
export function glow(c:Ctx,x:number,y:number,r:number,color:string,alpha:number,ry=r){
  c.save();c.translate(x,y);c.scale(1,ry/r);
  c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  rect(c,-r,-r,2*r,2*r,g);c.restore();
}
export function path(c:Ctx,d:string,p:Paint,w=0){
  const shape=new Path2D(d);
  if(w){c.lineWidth=w;c.strokeStyle=p;c.stroke(shape);}
  else {c.fillStyle=p;c.fill(shape);}
}
export function label(c:Ctx,s:string,x:number,y:number,size:number,color:Paint,width=900,style='700',font='Arial, sans-serif',align:CanvasTextAlign='center'){
  c.fillStyle=color;c.font=style+' '+size+'px '+font;c.textAlign=align;c.fillText(s,x,y,width);
}
export function badge(c:Ctx,club:ClubBrandInfo,x:number,y:number,size:number){
  drawClubCrestOnCanvas(c,x,y,size,club);
}
export function zoom(c:Ctx,s:number,x=480,y=260){
  c.translate(x*(1-s),y*(1-s));c.scale(s,s);
}

// Reuse static architecture, spectators and textures at the screen's resolution.
export function layer(c:Ctx,paint:(ctx:Ctx)=>void){
  const buffer=document.createElement('canvas');
  buffer.width=c.canvas.width;buffer.height=c.canvas.height;
  const b=buffer.getContext('2d')!;
  b.scale(buffer.width/960,buffer.height/540);
  paint(b);
  return ()=>c.drawImage(buffer,0,0,960,540);
}

export function flag(c:Ctx,club:ClubBrandInfo,x:number,y:number,w:number,tilt:number,t:number,length=w*1.55){
  c.save();c.translate(x,y);c.rotate(tilt+.055*Math.sin(t*3+x));
  c.scale(w/120,w/120);
  rect(c,-2,0,4,length*120/w,'#121626');rect(c,-2,0,1,length*120/w,'#ffffff70');
  const wave=(u:number)=>Math.sin(u*.062-t*4+x)*(.7+u*.08)+u*.065;
  function band(y:number,h:number,color:Paint){
    c.beginPath();
    for(let i=0;i<=120;i+=3)c.lineTo(i,wave(i)+y);
    for(let i=120;i>=0;i-=3)c.lineTo(i,wave(i)+y+h);
    c.closePath();c.fillStyle=color;c.fill();
  }
  band(0,70,club.primaryColor);
  for(const [y,h] of [[20,30],[5,2],[63,2]])band(y,h,club.secondaryColor);
  if(w>55)badge(c,club,57,35+wave(57),38);
  const folds=c.createLinearGradient(0,0,120,0);
  for(let i=0;i<=20;i++){
    const a=.18+.17*Math.cos(i*6*.062-t*4+x);
    folds.addColorStop(i/20,'rgba(2,4,20,'+a+')');
  }
  band(0,70,folds);
  c.restore();
}

// Shared 960 × 540 grade. Leave the lower part clear during interactive dialogue.
export function filmShade(c:Ctx,fade:number,captions=true){
  const shade=c.createRadialGradient(480,246,178,480,246,577);
  shade.addColorStop(0,'#01071700');shade.addColorStop(1,'#010515aa');
  rect(c,0,0,960,540,shade);
  rect(c,0,0,960,93,gradient(c,0,0,0,93,'#01040bae','#02060c00'));
  if(captions)rect(c,0,387,960,153,gradient(c,0,387,0,540,'#01051100','#030715ac','#020512f5'));
  if(fade>0){
    c.save();c.globalAlpha=clamp(fade);
    rect(c,0,0,960,540,'#030611');c.restore();
  }
}
