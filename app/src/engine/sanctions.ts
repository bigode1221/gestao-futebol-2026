// Uma chance clara exige progressão para o gol, controle e ausência de cobertura.
// Os limiares de distância e velocidade são aproximações do motor.
export function classifyContact(x:{
  distance:number; central:boolean; advancing:boolean; controlled:boolean; cover:number;
  inArea:boolean; attemptingBall:boolean; sliding:boolean; closingSpeed:number; missedBall:boolean;
}){
  const denial=x.central&&x.advancing&&x.controlled&&x.distance<=23&&x.cover===0;
  const promising=x.advancing&&x.controlled&&x.distance<30&&x.cover<=1;
  const excessive=x.sliding&&x.missedBall&&x.closingSpeed>=10;
  const reckless=x.sliding&&(x.missedBall||x.closingSpeed>=9.5);
  if(excessive)return 'Força excessiva';
  if(denial)return x.inArea&&x.attemptingBall?'Chance clara · disputa na área':'Impedir chance clara';
  if(reckless)return 'Entrada temerária';
  if(promising&&!(x.inArea&&x.attemptingBall))return 'Interromper ataque promissor';
  return 'Imprudência';
}

// Num bote em pé, a contenção também reduz a intensidade do choque.
// Preservar faltas repetidas, nervosismo, ordens de risco e cartões obrigatórios.
export function cautionRisk(contact:{
  severity:ReturnType<typeof classifyContact>; intent:boolean; hard:boolean;
  slide:boolean; restraint:number; count:number; impulse:number;
}){
  if(contact.severity!=='Imprudência')return 1;
  if(contact.intent)return .85;
  // O advertido já reduz a frequência e a intensidade dos botes. Uma
  // infração consumada mantém o risco próprio da entrada e da reincidência.
  const strength=contact.hard||contact.slide?1:contact.restraint;
  const base=contact.hard?.27:.15;
  return Math.min(.90,base*strength+(contact.slide?.072:0)+Math.max(0,contact.count-1)*.032+contact.impulse);
}

// O primeiro toque por si só não significa atraso. Na aproximação controlada
// o jogador ainda pode frear. A velocidade relativa já entra no risco geral.
export function firstTouchRisk(speed:number,gap:number,pending:boolean,sliding:boolean){
  return Math.min(12,Math.max(0,speed-1)*.9+Math.max(0,gap-.9)*3+(pending?4:0)+(sliding?3:0));
}
export function pressureImpulse(temperament:number,psychology:number,tense:boolean){
  return tense?Math.max(0,12-temperament)*.009*Math.max(.3,1-psychology*.12):0;
}

// Distância até a faixa da corrida e tempo disponível antes da batida.
// Um defensor já ultrapassado precisa conseguir recuperar a diferença.
export function canCover(progress:number,lateral:number,speed:number,runner:number,depth:number){
  if(progress>=depth||depth<=0)return false;
  const time=Math.min(2,Math.max(0,(depth-6)/Math.max(1,runner)));
  if(progress<0){
    return Math.hypot(progress,lateral)<=1.5+Math.max(0,speed-runner)*time;
  }
  const arrival=Math.min(time,(progress+1.5)/Math.max(1,runner));
  return lateral<=1.5+speed*arrival;
}

// Distância extra para manter o corpo na linha do chute depois do amarelo.
// Um companheiro em condições de disputar pode assumir a primeira pressão.
export function cautionGap(warned:boolean,hard:boolean,decisions:number,nearBox:boolean){
  if(!warned||hard)return 0;
  return Math.max(.35,Math.min(1.4,(nearBox?.56:.92)+(decisions-12)*.045));
}

export function containInstead(gap:number,beaten:boolean,support:boolean,urgent:boolean,extra:number){
  if(!extra||gap<.9)return false;
  return support||(!urgent&&beaten&&gap>1.1)||gap>(urgent?2.25:2.05)-extra*.44;
}
