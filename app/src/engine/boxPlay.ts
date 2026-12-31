// Coordinates are in metres. A positive direction always points towards the opponent.
export type Point = { x: number; y: number };
export type Intervention = {
  foot?:-1|1;
  kind: 'standing' | 'slide' | 'smother' | 'save';
  result: 'control' | 'loose' | 'miss' | 'foul';
  at: Point;
  time: number;
};
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function goalWindow(ball: Point, direction: number) {
  const depth = Math.max(.01, direction > 0 ? 105 - ball.x : ball.x);
  const offset = ball.y - 34;
  const angle = Math.atan2(3.66 - offset, depth) - Math.atan2(-3.66 - offset, depth);
  return { depth, angle, distance: Math.hypot(depth, offset) };
}

type MovingPoint = Point & {vx?:number;vy?:number;reaction?:number;drive?:number};

// Durante o passe, o goleiro conserva o embalo inicial e recupera a linha
// de defesa do novo ângulo. A aceleração limita quanto ele consegue cobrir.
function keeperAtShot(keeper:MovingPoint,ball:Point,direction:number,delay:number) {
  if(delay<=0)return keeper;
  const vx=keeper.vx??0,vy=keeper.vy??0;
  const reaction=keeper.reaction??.25,drive=keeper.drive??4.6;
  const time=Math.max(0,delay-reaction);
  const drift=Math.min(delay,reaction+time*.5);
  const x=keeper.x+vx*drift,y=keeper.y+vy*drift;
  const target=keeperPosition(ball,-direction,true);
  const reach=Math.min(5*time,drive*time*time*.5);
  const fraction=Math.min(1,reach/Math.max(.01,Math.hypot(target.x-x,target.y-y)));
  return {x:clamp(x+(target.x-x)*fraction,0,105),y:clamp(y+(target.y-y)*fraction,0,68)};
}

// Simula o tempo até a bola cruzar cada defensor. Os três alvos ficam
// dentro das traves. A saída do goleiro influencia a mira, não o bloqueio.
export function finishWindow(ball:Point,direction:number,defenders:readonly MovingPoint[],
    keeper?:MovingPoint,delay=0,speed=28,release=.11) {
  const {depth,angle,distance}=goalWindow(ball,direction);
  const lateral=Math.abs(ball.y-34);
  const position=keeper && keeperAtShot(keeper,ball,direction,delay);
  const kx=position?.x??ball.x-direction*5,ky=position?.y??34;
  const ahead=(kx-ball.x)*direction;
  const keeperGap=Math.hypot(ahead,ky-ball.y);
  // Ao projetar um passe curto, o goleiro ainda pode voltar ao centro.
  const fraction=clamp(ahead/depth,0,1);
  const awayFromLine=Math.abs(ky-ball.y-(34-ball.y)*fraction);
  // Se o goleiro teve tempo de se reposicionar, considerar também o
  // alcance lateral até o chute do receptor cruzar a sua linha.
  const reachOnPass=delay>0?Math.min(1.35,(release+Math.max(0,ahead)/speed)*3.1):0;
  const exposed=clamp((awayFromLine-3.66*fraction-reachOnPass)/2.2,0,1);
  const beaten=!keeper || ahead<-.75 || keeperGap>3.1 && exposed===1;
  let lanes=0,widest=0,contested=false,blockTime=Infinity,target=34,best=-Infinity;
  for(const y of [34,31.28,36.72]){
    const dx=direction*depth,dy=y-ball.y,length=Math.hypot(dx,dy);
    let room=4;
    for(const p of defenders){
      const vx=p.vx??0,vy=p.vy??0;
      const lead=Math.min(delay,.65);
      // O zagueiro pode corrigir a passada enquanto a bola viaja e o
      // companheiro domina. Para o chute imediato essa folga é zero.
      const reaction=Math.max(0,delay-(p.reaction??.28));
      const cover=Math.min(2.8,(p.drive??4.5)*.5*reaction*reaction);
      const x=p.x+vx*lead-ball.x,z=p.y+vy*lead-ball.y;
      // Disputa no pé da bola só conta se chegar antes do arremate.
      if(Math.hypot(x+vx*release,z+vy*release)<1.22+cover)contested=true;
      // Um marcador atrás pode disputar a posse, mas não cortar a trajetória.
      if(x*direction<=.05 || x*direction>depth+.5)continue;
      const along=(x*dx+z*dy)/length;
      if(along<=0 || along>length+.4)continue;
      const time=release+along/speed;
      const travel=Math.min(.48,time);
      const offset=Math.abs((x+vx*travel)*dy-(z+vy*travel)*dx)/length;
      const margin=offset-.92-Math.max(0,time-.18)*1.2-cover;
      room=Math.min(room,margin);
      if(margin<=0)blockTime=Math.min(blockTime,time);
    }
    if(room<=0)continue;
    lanes++;
    widest=Math.max(widest,room);
    const reach=beaten?0:Math.abs(ky-ball.y-dy*fraction);
    const score=Math.min(1.4,room)+reach*.56-(y===34?0:.13);
    if(score>best){best=score;target=y;}
  }
  const frontal=distance<=14.6 && angle>=.47 && (lateral<=3.66 || depth>=lateral*1.1);
  const useful=depth<=16.5 && (frontal && (!contested || distance<=9) ||
    beaten && angle>=.39 && (lateral<=3.66 || depth>=lateral));
  const clean=useful && widest>=.32 && (lanes>=2 || distance<=10 || beaten);
  // A linha da área não interrompe um mano a mano. Mais longe, antecipar
  // a batida só se o goleiro abandonou o gol ou vem encurtando o espaço.
  const advancing=!!keeper && depth-ahead>4.6 && ahead>0 && keeperGap<10.5 &&
      ((keeper.vx??0)*direction<-.6 || keeperGap<6);
  const oneOnOne=!beaten && !contested && lanes===3 && widest>=.55 &&
      lateral<=Math.min(7,depth*.7) && angle>=.365 &&
      (depth<=16.5 && distance<=17.3 || advancing && distance<=19);
  const openGoal=beaten && !contested && distance<=25 && angle>=.26 &&
      (lateral<=3.66 || lateral<depth*.75) && lanes>=1 && widest>=.55;
  const clear=clean || oneOnOne || openGoal;
  const closing=!beaten && ahead>0 && keeperGap<3.1;
  // Índice para comparar decisões. A execução do chute e a defesa são
  // resolvidas depois, inclusive quando há um canto livre.
  const keeperFactor=beaten?1.75:(closing?.64:1)*(1+.75*exposed);
  const value=(1-Math.exp(-angle*1.85))*Math.exp(-distance/28)
    *[.24,.63,.88,1][lanes]*keeperFactor;
  return {clear,clean,oneOnOne,beaten,closing,contested,exposed,lanes,target,blockTime,depth,angle,distance,value,keeperGap};
}

export function clearFinish(ball:Point,direction:number,opponents:readonly MovingPoint[],breakaway=false) {
  const view=finishWindow(ball,direction,opponents);
  return view.clear && (breakaway || view.distance<=10 && view.angle>=.58);
}

export function keeperPosition(ball: Point, direction: number, breakaway: boolean) {
  const x = direction > 0 ? 0 : 105;
  const depth = Math.abs(ball.x-x), lateral = ball.y-34;
  const angle = Math.atan2(lateral, Math.max(.2, depth));
  const step = breakaway && depth > 1.5 ? clamp(depth*.38, .85, 4.6) : clamp(depth*.09, .7, 2.2);
  return { x:x+direction*step, y:34+clamp(Math.sin(angle)*3.36, -3.24, 3.24) };
}

export function keeperContact(previousBall: Point, ball: Point, previousKeeper: Point, keeper: Point) {
  const x=previousBall.x-previousKeeper.x, y=previousBall.y-previousKeeper.y;
  const dx=ball.x-keeper.x-x, dy=ball.y-keeper.y-y;
  const t=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy || 1),0,1);
  if (Math.hypot(x+t*dx,y+t*dy) > .92) return;
  return {
    t,
    ball: {x:previousBall.x+t*(ball.x-previousBall.x), y:previousBall.y+t*(ball.y-previousBall.y)},
    keeper: {x:previousKeeper.x+t*(keeper.x-previousKeeper.x), y:previousKeeper.y+t*(keeper.y-previousKeeper.y)},
  };
}

export function tackleStep(start: Point, now: Point, ball: Point, speed: number, slide: boolean) {
  const dx=ball.x-now.x, dy=ball.y-now.y, gap=Math.hypot(dx,dy);
  const reach=slide ? 1.04 : .89;
  const step=Math.max(0,gap-reach);
  const x=now.x + dx*step/(gap||1), y=now.y + dy*step/(gap||1);
  // One step, including the distance already travelled in this simulation tick.
  if (Math.hypot(x-start.x,y-start.y)>speed*.25+.001) return null;
  return {x,y};
}

// In a pitch snapshot 'time' is the age of the contact in seconds. Start
// winding up in the preceding frame, then ease back into the running cycle.
export function interventionPose(current: Intervention | undefined, next: Intervention | undefined, fraction: number) {
  const incoming = next?.time === 0 && next !== current;
  const action = incoming ? next : current;
  if (!action) return;
  const age = incoming ? (fraction - 1)*.25 : action.time + fraction*.25;
  const duration = action.kind === 'standing' ? .38 : .83;
  const t = clamp(age < 0 ? 1 + age/.25 : 1 - age/duration, 0, 1);
  if (!t) return;
  return { ...action, age, strength:t*t*(3-2*t) };
}

// Primeiro contato do chute com a zona alcançada pelo defensor. No ponto
// mais próximo da trajetória, a normal já seria perpendicular à velocidade.
export function blockContact(from:Point,to:Point,body:Point,velocity:Point,radius:number){
  const dx=to.x-from.x,dy=to.y-from.y;
  const ox=from.x-body.x,oy=from.y-body.y;
  const length2=dx*dx+dy*dy,proj=ox*dx+oy*dy;
  const det=proj*proj-length2*(ox*ox+oy*oy-radius*radius);
  const t=length2>1e-9?clamp((-proj-Math.sqrt(Math.max(0,det)))/length2,0,1):0;
  const x=from.x+dx*t,y=from.y+dy*t;
  const nx=x-body.x,ny=y-body.y,len=Math.hypot(nx,ny);
  const speed=Math.hypot(velocity.x,velocity.y)||1;
  const ux=len>.03?nx/len:-velocity.x/speed,uy=len>.03?ny/len:-velocity.y/speed;
  const impact=Math.min(0,velocity.x*ux+velocity.y*uy);
  return {x,y,vx:(velocity.x-1.55*impact*ux)*.58,vy:(velocity.y-1.55*impact*uy)*.58};
}

// Afastar de primeira exige menos controle que dominar. Um contato perto
// do corpo permite cortar para fora da área mesmo recuando devagar.
// A margem vem do teste de antecipação já feito para esta interceptação.
export function canSteerClearance(forwardSpeed:number,gap:number,margin:number){
  const room=1.08-Math.max(0,-forwardSpeed)*.08;
  return forwardSpeed>=-2.3 && gap<room && margin>=-12;
}

// Custo em pontos percentuais da batida sem apoio. Chutes preparados em
// equilíbrio mantêm a precisão. O bloqueio continua dependente da trajetória.
export function strikeInstability(speed:number,space:number,balance:number,firstTime:boolean){
  const running=clamp((speed-1.8)*1.6,0,8);
  const closing=clamp((3.4-space)*2.9,0,8);
  const adjustment=clamp(1-(balance-12)*.035,.72,1.32);
  return Math.min(15,(running+closing+(firstTime?3:0))*adjustment);
}
