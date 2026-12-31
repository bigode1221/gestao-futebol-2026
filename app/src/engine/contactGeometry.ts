import type {Point} from './boxPlay';

const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
type Motion=Point & {vx:number;vy:number};

// Medir a passada atravessada antes de chegar à bola. Uma aproximação
// frontal com a bola descoberta não passa pelo corpo de quem conduz.
export function strideContact(start:Point,carrier:Motion,ball:Point,defender:Motion,skill:number){
  const dx=ball.x-start.x,dy=ball.y-start.y;
  const length=Math.hypot(dx,dy);
  if(length<.25)return 0;
  const t=clamp(((carrier.x-start.x)*dx+(carrier.y-start.y)*dy)/(length*length),0,1);
  const reach=Math.hypot(carrier.x-start.x-dx*t,carrier.y-start.y-dy*t);
  const crossing=clamp((.86-reach)/.62,0,1)*clamp((1-t)*length/.42,0,1);
  const lateral=Math.abs((defender.vx-carrier.vx)*dy-(defender.vy-carrier.vy)*dx)/length;
  const speed=Math.max(0,((defender.vx-carrier.vx)*dx+(defender.vy-carrier.vy)*dy)/length);
  const lunge=clamp((speed+lateral*.65-1)/5,0,1);
  const stretched=clamp((length-1)/1.3,0,1);
  return clamp((crossing*(9+7*lunge)+stretched*(3+6*lunge))*(1+(12-skill)*.028),0,20);
}

// O zagueiro pode controlar a direção se vier de frente e tiver apoio.
// Em corrida para a própria meta ou esticado, o impulso do cruzamento
// continua na bola. O cálculo devolve velocidades, nunca um reinício.
export function glancingClearance(x:{
  depth:number;offset:number;forward:number;speed:number;retreat:number;
  gap:number;height:number;pressure:boolean;cross:boolean;margin:number;
}){
  if(x.depth>15||x.speed<8||x.depth<0||x.forward>2.4||Math.abs(x.offset)<2.2)return;
  const body=clamp((x.gap-.42)/.55,0,1);
  const turning=clamp((-x.retreat+.4)/3.6,0,1);
  const hurried=clamp((12-x.margin)/26,0,1);
  const reach=body*.44+turning*.36+hurried*.32+(x.pressure?.19:0)+(x.height>1?.1:0);
  if(reach<(x.cross?.65:.85))return;
  const speed=clamp(x.speed*.67+Math.max(0,-x.retreat)*.58,6,19);
  const toLine=clamp((x.cross?.46:.37)+turning*.26+body*.12-x.forward/x.speed*.17,.25,.91);
  const lateral=Math.sqrt(1-toLine*toLine)*speed;
  const safeX=x.depth*lateral/Math.max(.18,4-Math.abs(x.offset));
  return {normal:-Math.min(speed*toLine,safeX),lateral,rise:clamp(1.7+x.height*1.8,1.7,5.3)};
}

// No primeiro toque ruim a bola se afasta do pé. Só o marcador em
// condições de alcançá-la pode antecipar a disputa.
export function exposedPress(control:number,markerGap:number,anticipation:number){
  return clamp((control-.48)/.52,0,1)*clamp((2-markerGap)/.8,0,1)*clamp(.12+(anticipation-10)*.012,.06,.24);
}

// Uma saída para cruzar pode bater na perna ou no tronco do marcador
// já no primeiro passo. Um toque fino conserva parte do impulso inicial.
export function crossBlock(speed:number,along:number,across:number,drift:number,
    offset:number,height:number,gap:number){
  if(speed<10||Math.abs(offset)<13||height>1.65||gap>.56||across*Math.sign(offset)>=0)return;
  const thin=clamp(gap/.56,0,1);
  const outward=Math.sign(offset);
  return {
    forward:clamp(along*.46+drift*.54-speed*.34*thin,-speed*.76,speed*.5),
    lateral:outward*speed*(.53-.21*thin),
    rise:clamp(.8+height*1.8,1,3.6)
  };
}
