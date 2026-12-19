import type { CampusLight } from '../fixtureTime';
import type { LiveMatchState, MatchMicroStep, PitchDotState } from '../matchEngine';
import { playerLook } from '../playerLook';
import { Mesh, color, tint, type RGB, type V3 } from './mesh';

type Playback = { frames: MatchMicroStep[]; cursor: number };
type PlayerLook = ReturnType<typeof playerLook> & { stature: number; boot: string };
type Person = {
  id: string; x:number; z:number; dx:number; dz:number; speed:number; step:number;
  team: PitchDotState['team'] | 'official';
  carrier?:boolean; kick?:number; number?:number; flag?:boolean; flagRaised?:boolean;
  name?:string; lift?:number; jump?:number; keeper?:boolean;
};
const actorPhase=(id:string)=>[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)%11;
const dark = color('#20282e');
const lerp = (a:number,b:number,t:number)=>a+(b-a)*t;
const turf=.04, ballRadius=.11;
const hairSize=(style:number)=>[.043,.066,.086,.107][style]??.06;
const pitchX=(n:number)=>(n-50)*1.05;
const pitchZ=(n:number)=>(n-50)*.68;
const angleSize=(dx:number,dz:number)=>Math.hypot(dx,dz);
const clock = (ms:number) => Math.max(0,ms);

export function matchLooks(match:Pick<LiveMatchState,'homePlayers'|'awayPlayers'>) {
  const looks = new Map<string, PlayerLook>();
  for (const p of [...match.homePlayers,...match.awayPlayers]) {
    const look = playerLook(p);
    looks.set(p.id, {
      ...look,
      // Altura visual em metros, estável entre partidas e replays.
      stature: (p.macroPosition==='GOL'?184+look.seed%15:
        p.macroPosition==='DEF'?173+look.seed%23:166+look.seed%28)/100,
      boot:['#252d34','#3d4c43','#c6ba84','#919da6'][look.seed%4],
    });
  }
  return looks;
}

function visibleFrames(match:LiveMatchState, playback:Playback|null) {
  const frames=playback?.frames??[], last=frames.length-1;
  const cursor=Math.max(0,Math.min(last,playback?.cursor??0)), i=Math.floor(cursor);
  const a=frames[i], b=frames[Math.min(last,i+1)]??a, prev=frames[Math.max(0,i-1)]??a;
  return {a,b,prev,f:cursor-i,time:(match.minute-1)*18+cursor*.25,i};
}
function touchPosition(a:MatchMicroStep|undefined,b:MatchMicroStep|undefined,match:LiveMatchState,f:number){
  const x=a?.ballX??match.ballX,z=a?.ballY??match.ballY;
  const nextX=b?.ballX??x,nextZ=b?.ballY??z;
  const shift=b?.ballRestart&&Math.hypot(pitchX(nextX)-pitchX(x),pitchZ(nextZ)-pitchZ(z))>12;
  const t=shift?0:f;
  return [pitchX(lerp(x,nextX,t)),turf+ballRadius+lerp(a?.ballHeight??0,b?.ballHeight??0,t),pitchZ(lerp(z,nextZ,t))] as V3;
}
function movingAngle(x:number,z:number, dx:number,dz:number, point:V3, team:Person['team']):[number,number]{
  if(Math.hypot(dx,dz)>.10)return [dx,dz];
  const tx=point[0]-x,tz=point[2]-z;
  if(Math.hypot(tx,tz)>1.2)return [tx,tz];
  return [team==='away'?-1:1,0];
}
// Corrige apenas a pose interpolada. O portador fica ancorado na jogada.
function separateBodies(people:Person[]){
  for(let pass=0;pass<5;pass++){
    let moved=false;
    for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++){
      const a=people[i],b=people[j];
      const gap=a.team===b.team?1.18:.76;
      const dx=b.x-a.x,dz=b.z-a.z;
      if(Math.abs(dx)>=gap||Math.abs(dz)>=gap)continue;
      const distance=Math.hypot(dx,dz);
      if(distance>=gap-.001)continue;
      const deficit=gap-distance;
      const x=distance>1e-6?dx/distance*deficit:deficit;
      const z=distance>1e-6?dz/distance*deficit:0;
      const share=a.carrier?0:b.carrier?1:.5;
      a.x-=share*x;a.z-=share*z;
      b.x+=(1-share)*x;b.z+=(1-share)*z;
      moved=true;
    }
    if(!moved)break;
  }
}
export function readMatchScene(match:LiveMatchState, playback:Playback|null) {
  const {a,b,prev,f,time,i}=visibleFrames(match,playback), frames=playback?.frames??[];
  const current=a?.dots??match.dots;
  const next = new Map((b?.dots??current).map(p=>[p.playerId,p]));
  const last = new Map((prev?.dots??current).map(p=>[p.playerId,p]));
  const carrier=a?a.ballCarrierId:match.ballCarrierId;
  const ball=touchPosition(a,b,match,f);
  // O contato ocorre no início da interpolação que põe a bola em voo.
  let kicker='',kick=0,aimX=0,aimZ=0;
  for(let n=Math.max(1,i-2);n<=Math.min(i+3,frames.length-1);n++){
    const frame=frames[n],before=frames[n-1];
    if(!before.ballCarrierId||frame.ballCarrierId||frame.ballRestart||!frame.ballFlight)continue;
    const t=i+f-(n-1);
    if(t < -1.8||t>2.6)continue;
    kicker=before.ballCarrierId;
    const points=[[-1.8,0],[-.6,-.92],[0,.55],[.65,1],[2.6,0]];
    for(let j=1;j<points.length;j++){
      const [l,from]=points[j-1],[r,to]=points[j];
      if(t<=r){kick=lerp(from,to,(t-l)/(r-l));break;}
    }
    if(frame.passTrailKind!=='shot')kick*=.72;
    aimX=pitchX(frame.ballX)-pitchX(before.ballX);
    aimZ=pitchZ(frame.ballY)-pitchZ(before.ballY);
    break;
  }
  const people:Person[]=current.map(p=>{
    const n=next.get(p.playerId)??p, v=last.get(p.playerId)??p;
    const x=pitchX(lerp(p.x,n.x,f)),z=pitchZ(lerp(p.y,n.y,f));
    const dx=pitchX(n.x)-pitchX(v.x),dz=pitchZ(n.y)-pitchZ(v.y);
    const speed=angleSize(pitchX(n.x)-pitchX(p.x),pitchZ(n.y)-pitchZ(p.y))*4||angleSize(dx,dz)*2;
    const striking=kicker===p.playerId;
    const [fx,fz]=movingAngle(x,z,striking?aimX:dx,striking?aimZ:dz,ball,p.team);
    return {id:p.playerId,x,z,dx:fx,dz:fz,speed,step:clock(time)*4.5+actorPhase(p.playerId),team:p.team,carrier:carrier===p.playerId,kick:kicker===p.playerId?kick:0,number:p.shirtNumber,name:p.shortName,keeper:p.slotIndex===0};
  });
  separateBodies(people);
  const owner=people.find(p=>p.carrier);
  if(owner&&!a?.ballRestart&&ball[1]<.4&&Math.hypot(ball[0]-owner.x,ball[2]-owner.z)<.45){
    const scale=(.47+.13*Math.sin(owner.step)**2+.29*Math.max(0,owner.kick??0))/Math.max(.01,Math.hypot(owner.dx,owner.dz));
    ball[0]=owner.x+owner.dx*scale;ball[2]=owner.z+owner.dz*scale;
  }
  const ref=a?.referee, rn=b?.referee??ref;
  people.push({id:'referee',x:ref&&rn?pitchX(lerp(ref.x,rn.x,f)):ball[0]-5,z:ref&&rn?pitchZ(lerp(ref.y,rn.y,f)):ball[2]+5,
    dx:1,dz:.3,speed:ref&&rn?angleSize(pitchX(rn.x)-pitchX(ref.x),pitchZ(rn.y)-pitchZ(ref.y))*4:0,step:clock(time)*5,team:'official'});
  const linesmanX=(team:'home'|'away',dots:PitchDotState[],atBall:number)=>{
    const values=dots.filter(q=>q.team===team).map(q=>pitchX(q.x)).sort((x,y)=>team==='home'?x-y:y-x);
    const line=values[1]??values[0]??0;
    return team==='home'?Math.min(0,line,atBall):Math.max(0,line,atBall);
  };
  const eventEnd=a?.eventCount??match.events.length;
  const lastEvent=match.events[eventEnd-1];
  const flag=!!a?.ballRestart&&!!lastEvent&&/impedimento/i.test(lastEvent.text);
  for(const team of ['home','away'] as const){
    const north=team==='away', x0=linesmanX(team,current,pitchX(a?.ballX??match.ballX));
    const x1=linesmanX(team,b?.dots??current,pitchX(b?.ballX??match.ballX));
    const x=lerp(x0,x1,f);
    people.push({
      id:north?'assistant-north':'assistant-south',x,z:north?-34.65:34.65,
      dx:Math.abs(x1-x0)>.15?Math.sign(x1-x0):0,dz:north?1:-1,
      speed:Math.abs(x1-x0)*4,step:clock(time)*4.7+(north?0:.9),team:'official',
      flag:true,flagRaised:flag&&(north?ball[0]>=0:ball[0]<0),
    });
  }
  return { people, ball, reviewing: (a?.banner??match.activeBanner)?.title?.includes('VAR')??false, carrier };
}

const digits = ['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abfgcd'];
const glyphs:[string,number,number,number,number][] = [
  ['a',0,.12,.074,.015],['g',0,.057,.074,.015],['d',0,0,.074,.015],
  ['f',0,.066,.016,.055],['b',.058,.066,.016,.055],['e',0,.009,.016,.051],['c',.058,.009,.016,.051],
];

const fallback:PlayerLook={seed:0,bg:'#132a2e',skin:'#c19070',hair:'#3a2c24',hairStyle:0,hasBeard:false,stature:1.80,boot:'#25282e'};

// Um retângulo com queda radial por sombra. G negativo seleciona o material no shader.
function shadow(mesh:Mesh,x:number,z:number,dx:number,dz:number,radius:number,opacity:number,y:number){
  const scale=radius/Math.hypot(dx,dz);
  const vertex=(u:number,v:number)=>mesh.vertices.push(
    x+u*dx-v*dz*scale,y,z+u*dz+v*dx*scale,opacity,u-2,v
  );
  vertex(-1,-1);vertex(1,-1);vertex(1,1);
  vertex(-1,-1);vertex(1,1);vertex(-1,1);
}

export function drawAthlete(mesh:Mesh,p:Person,kit:RGB,look:PlayerLook=fallback,light:CampusLight='day',detail=true){
  const depth=angleSize(p.dx,p.dz)||1, facing=p.dx/depth, forward=p.dz/depth;
  const hairHeight=hairSize(look.hairStyle);
  const size=look.stature/Math.max(1.859,1.796+hairHeight);
  const kick=p.kick??0,lift=p.lift??0;
  const gait=Math.min(1,p.speed/5.3),step=p.step;
  const bounce=(.038*Math.cos(2*step)-.035)*gait;
  const lean=.18*gait-.13*kick-.06*lift;
  const point=(side:number,y:number,ahead:number):V3=>{
    side*=.91;
    const reach=ahead+Math.max(0,y-.92)*lean;
    return [p.x+(reach*facing-side*forward)*size,turf+(y+bounce+(p.jump??0))*size,p.z+(reach*forward+side*facing)*size];
  };
  const tone=color(look.skin),hair=color(look.hair),boot=color(look.boot);
  const ink=kit[0]*.22+kit[1]*.70+kit[2]*.08>.52?dark:color('#f3eee5');
  const shorts=tint(kit,.56),trim=tint(kit,1.20);
  const stretch=(light==='night'?.45:light==='dusk'?1.68:1)*size;
  const height=p.jump??0;
  const dx=.57*stretch,dz=.38*stretch;
  shadow(mesh,p.x+dx*(1+height),p.z+dz*(1+height),dx*1.58,dz*1.58,.39*size,light==='night'?.27:.43,.073);
  shadow(mesh,p.x,p.z,.48*size,0,.34*size,.59/(1+height*3),.079);
  // Perfis locais acompanham a orientação e a inclinação do atleta.
  const sides=detail?16:10,segments=detail?10:7;
  const circle=Array.from({length:sides},(_,i)=>{
    const angle=i*2*Math.PI/sides;
    return {s:Math.sin(angle),c:Math.cos(angle)};
  });
  const shades=circle.map(({s,c})=>.90-.19*(c*facing-s*forward)-.13*(c*forward+s*facing));
  const profile=(rows:[number,number,number,number,RGB][])=>{
    let prev:V3[]=[];
    for(const [y,w,d,offset,material] of rows){
      const row=circle.map(({s,c})=>point(w*s,y,offset+d*c));
      if(prev.length)mesh.smoothBand(prev,row,shades,material);
      prev=row;
    }
  };
  profile([
    [.82,.195,.132,0,shorts],[.98,.185,.137,0,shorts],[1.015,.19,.137,0,trim],
    [1.11,.185,.138,0,kit],[1.30,.223,.157,.004,kit],[1.39,.24,.152,0,kit],
    [1.455,.224,.126,0,kit],[1.49,.17,.105,0,trim],[1.51,.10,.09,0,kit],
    [1.531,.081,.08,0,ink],[1.63,.076,.075,0,tone]
  ]);
  const jaw=look.hasBeard?hair:tint(tone,.88);
  profile([
    [1.548,.034,.039,.064,jaw],[1.574,.091,.098,.048,jaw],
    [1.623,.123,.129,.03,jaw],[1.694,.137,.145,.018,tone],
    [1.762,.134,.14,.015,tone],[1.811,.11,.119,.008,tone],
    [1.848,.05,.055,.005,hair],[1.852,0,0,.005,hair]
  ]);
  // Linha do cabelo desce até a nuca, deixando a testa livre.
  const hairline=circle.map(({s,c})=>point(.152*s,1.726+.074*c,.008+.158*c));
  const crown=circle.map(({s,c})=>point(.148*s,1.80+hairHeight*.18,.009+.15*c));
  mesh.smoothBand(hairline,crown,shades,hair);
  mesh.smoothBand(crown,circle.map(({s,c})=>point(.105*s,1.81+hairHeight*.68,.009+.102*c)),shades,hair);
  profile([[1.81+hairHeight*.68,.105,.102,.009,hair],[1.824+hairHeight*.78,0,0,.01,hair]]);
  mesh.ellipsoid(point(0,1.68,.162),[.021*size,.03*size,.023*size],tone,6,3);
  mesh.beam(point(-.037,1.619,.154),point(.037,1.619,.154),.007*size,tint(tone,.53));
  mesh.beam(point(.107,1.39,.128),point(.107,1.33,.144),.033*size,ink,.019*size,5);
  if(p.number){
    const numeral=p.number.toString();
    const mark=(side:number,y:number)=>{
      const u=(side-(numeral.length===1?.037:.088))*1.34;
      return point(u,1.13+(y-1.15)*1.56,-.158-(y-1.15)*.083+Math.abs(u)*.24);
    };

    for(let i=0;i<numeral.length;i++){
      const code=digits[Number(numeral[i])]??'';
      for(const [id,x,y,w,h] of glyphs){
        if(!code.includes(id))continue;
        const base=.102*i+x;
        mesh.quad(mark(base,1.15+y),mark(base+w,1.15+y),mark(base+w,1.15+y+h),mark(base,1.15+y+h),ink,true);
      }
    }
  }
  if(look.hasBeard)mesh.ellipsoid(point(0,1.59,.082),[.119*size,.064*size,.086*size],hair,7,3);
  for(const side of [-1,1]){
    const phase=step+(side<0?Math.PI:0),stride=Math.sin(phase)*gait;
    const strike=side===1?kick:0,weight=Math.min(1,Math.abs(kick)*2);
    const recovery=Math.max(0,Math.cos(phase))*gait;
    const reach=lerp(stride*.43-.12*recovery,side===1?strike*.74:.04,weight);
    const rise=lerp(.33*recovery**2+.09*stride**2,Math.abs(strike)**2*.48,weight);
    const ankle=.082-bounce+rise+.21*(p.jump??0);
    // Resolve o joelho para manter os dois segmentos da perna com comprimento constante.
    const dy=.91-ankle,len=Math.hypot(reach,dy)||1;
    const bend=Math.sqrt(Math.max(0,.425**2-len**2/4))/len;
    const kneeY=.91-dy/2+reach*bend,kneeZ=reach/2+dy*bend;
    const hip=point(side*.105,.91,0),knee=point(side*.117,kneeY,kneeZ);
    const foot=point(side*.128,ankle,reach);
    const between=(a:V3,b:V3,f:number):V3=>[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)];
    const hem=between(hip,knee,.62),sock=between(knee,foot,.22);
    mesh.limb(hip,hem,.112*size,.102*size,shorts,segments);
    mesh.beam(between(hip,hem,.88),hem,.106*size,trim,.104*size,5);
    mesh.limb(hem,knee,.091*size,.07*size,tone,segments);
    mesh.limb(knee,sock,.071*size,.077*size,tone,segments);
    const calf=between(sock,foot,.21);
    mesh.limb(sock,calf,.079*size,.084*size,kit,segments);
    mesh.limb(calf,foot,.084*size,.044*size,kit,segments);
    mesh.limb(sock,between(sock,foot,.11),.084*size,.085*size,ink,segments);
    if(detail)mesh.ellipsoid(knee,[.072*size,.075*size,.072*size],tone,8,4);
    const toe=point(side*.135,ankle-.016-.09*rise+.09*Math.max(0,strike),reach+.177);
    mesh.limb(foot,toe,.072*size,.055*size,boot,segments);
    if(detail)mesh.ellipsoid(toe,[.056*size,.052*size,.056*size],boot,8,4);
    mesh.beam([foot[0],foot[1]-.057*size,foot[2]],[toe[0],toe[1]-.045*size,toe[2]],.023*size,dark);
    const up=p.flagRaised&&side===1?1:lift;
    const pump=-stride*.217-side*kick*.125;
    const shoulder=point(side*.214,1.414,-stride*.04);
    const elbow=point(side*(.293+.095*weight+.18*Math.sin(up*2.6)),1.126+.085*gait+up*.5,pump);
    const hand=point(side*(.306+.175*weight+.45*Math.sin(up*2.6)),.86+.286*gait+pump*.79+up*(1.06-.31*gait),.087+.145*gait+pump);
    const cuff=between(shoulder,elbow,.59);
    mesh.beam(point(side*.095,1.515,0),point(side*.226,1.462,0),.022*size,ink,.027*size,4);
    mesh.ellipsoid(shoulder,[.094*size,.095*size,.095*size],kit,segments,4);
    mesh.limb(shoulder,cuff,.094*size,.083*size,kit,segments);
    mesh.beam(cuff,between(cuff,elbow,.22),.085*size,ink,.083*size,5);
    mesh.limb(between(cuff,elbow,.22),elbow,.068*size,.056*size,tone,segments);
    mesh.limb(elbow,hand,.061*size,.042*size,tone,segments);
    mesh.ellipsoid(hand,[.064*size,.076*size,.06*size],p.keeper?color('#f5f1dd'):tone,detail?10:7,detail?6:4);
    if(p.flag&&side===1){
      const top:V3=[hand[0],hand[1]+.56,hand[2]];
      mesh.beam(hand,top,.029,color('#677179'));
      const direction=point(.66,1.95,.03)[0]-p.x;
      mesh.triangle(top,[top[0]+(.22+direction*.4),top[1]-.05,top[2]+.29],[top[0],top[1]-.31,top[2]],color('#ffce2d'),true);
    }
    mesh.ellipsoid(point(side*.052,1.708,.154),[.014*size,.011*size,.014*size],dark,6,3);
    if(detail){
      mesh.ellipsoid(point(side*.143,1.678,.004),[.021*size,.034*size,.022*size],tone,7,4);
      mesh.beam(point(side*.028,1.738,.157),point(side*.082,1.732,.139),.008*size,hair);
      mesh.ellipsoid(elbow,[.06*size,.061*size,.06*size],tone,7,4);
    }
  }
}

export function actorMesh(scene:ReturnType<typeof readMatchScene>,home:RGB,away:RGB,looks:Map<string,PlayerLook>,mesh=new Mesh(),light:CampusLight='day') {
  for(const p of scene.people)drawAthlete(mesh,p,p.keeper?(p.team==='home'?color('#35ba84'):color('#f2892c')):p.team==='home'?home:p.team==='away'?away:color('#d6e462'),looks.get(p.id),light,
    !!p.carrier || (p.x-scene.ball[0])**2+(p.z-scene.ball[2])**2<144);
  const blur=Math.min(1,Math.max(0,scene.ball[1]-.15)*.5);
  shadow(mesh,scene.ball[0],scene.ball[2],.23+blur*.13,0,.18+blur*.13,.85-blur*.55,.082);
  mesh.ellipsoid(scene.ball,[ballRadius,ballRadius,ballRadius],color('#fbf9e9'),12,8);
  for(const [x,y,z] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
    const patch=(a:number):V3=>[scene.ball[0]+.107*x+.037*(y*Math.cos(a)+z*Math.sin(a)),
      scene.ball[1]+.107*y+.037*(z*Math.cos(a)+x*Math.sin(a)),scene.ball[2]+.107*z+.037*(x*Math.cos(a)+y*Math.sin(a))];
    const center:V3=[scene.ball[0]+.112*x,scene.ball[1]+.112*y,scene.ball[2]+.112*z];
    for(let j=0;j<5;j++)mesh.triangle(center,patch(j*Math.PI*.4),patch((j+1)*Math.PI*.4),dark);
  }
  if(scene.reviewing){
    mesh.box(-5.08,2.63,35.44,10.16,.35,.23,color('#ffbb46'));
    mesh.box(4.15,2.91,35.62,.42,.31,.43,color('#f5a324'));
  }
  return mesh.floats();
}

export type GoalRun={goal:import('../goalReplay').GoalReplay;elapsed:number};

// Plano curto dos últimos metros até o alambrado. Só altera a cena de apresentação.
export function celebrate(scene:ReturnType<typeof readMatchScene>,run:GoalRun,aspect:number){
  const {goal,elapsed:t}=run,away=goal.teamSide==='away';
  const dots=goal.frames[goal.frames.length-1]?.dots??[];
  const team=dots.filter(p=>p.team===goal.teamSide);
  const scorer=team.find(p=>p.playerId===goal.scorerId)??team.find(p=>p.slotIndex!==0);
  if(!scorer)return null;
  const distance=(p:PitchDotState)=>Math.hypot(p.x-scorer.x,p.y-scorer.y);
  const mates=team.filter(p=>p!==scorer&&p.slotIndex!==0).sort((a,b)=>
    Number(b.playerId===goal.assisterId)-Number(a.playerId===goal.assisterId)||distance(a)-distance(b));
  const center=away?(scorer.y>50?14:-14):Math.max(-39,Math.min(39,pitchX(scorer.x)));
  const place=(u:number,h:number,d:number):V3=>away?[54-d,h,center+u]:[center+u,h,-35+d];
  const path=(time:number)=>{
    const r=Math.max(0,2.55-time);
    return 7.6*(r<.55?r*r/1.1:r-.275);
  };
  scene.people=[scorer,...mates.slice(0,4)].map((p,i)=>{
    const delay=[0,.19,.31,.44,.53][i],time=t-delay;
    const side=[0,-1,1,-2,2][i],d=path(time);
    const [x,,z]=place(side*(1.15+d*.065),0,d+(i===0?0:.85+Math.abs(side)*.25));
    const speed=7.6*Math.min(1,Math.max(0,(2.55-time)/.55));
    const arrival=Math.max(0,time-2.38);
    const turn=-side*.14+.14*Math.sin(time*3);
    return {id:p.playerId,team:p.team,number:p.shirtNumber,x,z,speed,step:time*13.5,
      dx:away?1:turn,dz:away?turn:-1,
      lift:time<1.92?Math.min(.51,Math.max(0,time*1.2)):Math.min(1,.51+(time-1.92)*.82)-.11*Math.sin(arrival*7)**2,
      jump:.41*Math.abs(Math.sin(arrival*5.7))};
  });
  scene.ball=[0,turf+ballRadius,0];scene.reviewing=false;
  const d=path(t),zoom=Math.max(1,1.3/aspect);
  return {eye:place(zoom*(3.4-t*1.16),3.05,d+zoom*(14.5-t*1.42)),target:place(0,1.46,d),fov:38};
}
