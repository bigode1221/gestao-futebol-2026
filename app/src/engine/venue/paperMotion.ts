import {scissors,feintOffset,type Feint} from '../technique';
import type { Person } from './actors';
import { statureScale,type PlayerLook } from './athlete';
import type { CampusLight } from '../fixtureTime';
import { type Mesh,type V3,sub } from './mesh';
import { HEAD,EYES,MOUTH,joint,limbs,segment,setBone } from './rig';
import { paperCadence } from './locomotion';
import { castPart,groundShadow,footShadow } from './shadows';
import { TURF_Y as turf } from './scale';

const {sin,cos,PI,abs,min,max,hypot}=Math;
const turn=2*PI;
const clamp=(t:number)=>min(1,max(0,t));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const blend=(a:V3,b:V3,t:number):V3=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const mul=(a:V3,k:number):V3=>[k*a[0],k*a[1],k*a[2]];
const add=(a:V3,b:V3):V3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];

// Um ciclo por par de passadas. Na fase de apoio o pé recua na velocidade
// do gramado. O trote salta mais e a corrida mantém o tronco baixo.
export function paperStride(speed:number,step:number,size:number,freedom:number){
  const jog=ease((speed-1.57)/1.05),run=ease((speed-3.87)/1.8);
  const moving=ease((speed-.075)/.62)*freedom;
  const phase=step/turn-Math.floor(step/turn);
  const rate=max(.15,paperCadence(speed));
  const stance=min(.583-.238*jog-.143*run,.74*rate*size/max(.1,speed));
  const span=speed*stance/(rate*size)*moving;
  const swing=cos(step+.23)*moving;
  const bounce=moving*((.016-.058*jog+.014*run)*cos((2*phase-stance)*turn)-.016+.022*jog-.02*run);
  const roll=sin(step+.5)*moving*(.083-.023*jog+.02*run);
  return {phase,stance,span,moving,jog,run,swing,bounce,roll};
}

export function paperFoot(g:ReturnType<typeof paperStride>,side:number){
  const phase=(g.phase+(side>0?0:.5))%1;
  const swing=clamp((phase-g.stance)/(1-g.stance)),lift=sin(PI*swing);
  const push=ease((phase/g.stance-.72)/.28)*(1-ease(swing/.29));
  const heel=lift*lift*(1.48-.96*swing);
  const land=g.span*(.48-.065*g.jog-.03*g.run);
  const reach=phase<g.stance?land-g.span*phase/g.stance
    :land-g.span*(1-ease(swing))-min(.112,g.span*.35)*sin(swing*turn);
  const rise=g.moving*(heel*(.083+.093*g.jog+.087*g.run)+push*.057);
  const toe=g.moving*(.119*cos(phase*turn)*(1-g.jog)-.34*push-(.32+.30*g.jog+.17*g.run)*heel);
  return {reach,rise,toe};
}

// A simulação fornece alvos e tempo. A pose é calculada diretamente nesse
// instante, sem guardar o quadro anterior nem consultar o relógio do aparelho.
export function posePaper(p:Person,look:PlayerLook,ball:V3,pose:Float32Array,shadow:Mesh,
  light:CampusLight,camera:Float32Array|undefined,throwingArm:(t:number)=>V3){
  const s=statureScale(look),length=hypot(p.dx,p.dz);
  const fx=length?p.dx/length:1,fz=length?p.dz/length:0;
  const local=(u:number,y:number,v:number):V3=>[p.x+s*(v*fx-u*fz),turf+s*y,p.z+s*(v*fz+u*fx)];
  const shot=p.shot,kick=shot?0:p.kick??0,header=p.header??0,volley=p.volley??0;
  const effort=p.action?.strength??0;
  const slide=p.action?.kind==='slide'?effort:0,stand=p.action?.kind==='standing'?effort:0;
  const save=p.action?.kind==='save'?effort:0,smother=p.action?.kind==='smother'?effort:0;
  const tackleAge=p.action?.age??0;
  const pushOff=slide*ease(tackleAge/.34);
  const missed=p.action?.result==='miss'?stand+slide:0;
  const dive=save+smother;
  const diveSide=dive?max(-1,min(1,(p.action!.at.y-34-p.z)*fx-(p.action!.at.x-52.5-p.x)*fz)):0;
  const high=save*ease((ball[1]-turf-.35)/1.24);
  const official=p.team==='official';
  const ready=p.ready??0,lift=official?0:p.lift??0,jump=p.jump??0;
  const overhead=p.overhead?.strength??0,handling=p.handPhase!==undefined;
  const miss=p.gesture?.kind==='miss'?p.gesture.amount:0;
  const reach=p.action?hypot(p.action.at.x-52.5-p.x,p.action.at.y-34-p.z)/s:0;
  const weight=shot?.weight??min(1,abs(kick)*1.9);
  const move=p.technique,kind=move?.move,foot=move?.foot??1;
  const t=move?.age??0,u=clamp(t/(move?.duration??1));
  const feint=move&&move.height===undefined?sin(PI*u):0;
  const bike=scissors(kind),fish=kind==='peixinho';
  const air=bike||fish;
  const flight=air?ease((t+.48)/.47)*(1-ease(t/.44)):0;
  const landing=air?ease((t-.02)/.33)*(1-ease((t-.46)/.54)):0;
  const poseWeight=max(landing,flight);
  const stepOver=kind==='pedalada'||kind==='dupla pedalada';
  const swing=sin(PI*u*(kind==='dupla pedalada'?4:2));
  const fake=(stepOver||kind==='elástico'?swing:kind==='finta de corpo'?1.4*swing:feint)*feint*foot;
  const receive=p.receive,control=receive?.weight??0;
  const highTouch=!!receive&&receive.height>.62;
  const freedom=(1-control)*(1-poseWeight)*(1-.7*feint)*(1-weight)*(1-effort)*(1-header)*(1-overhead)*(1-.8*miss)*(handling?.17:1);
  const g=paperStride(p.speed,p.step,s,freedom);
  const sway=-.043*control*(receive?.foot??0)+g.roll*.43+.094*fake-.085*pushOff+.055*missed;
  const dip=.064*control+.302*slide+.122*stand+.255*dive-.635*high+.091*ready+.089*volley;
  const strikeHeight=move?.height??1.2;
  const hipH=mix(.478+g.bounce+jump-dip-(shot?.crouch??0)*weight-.07*feint,
    bike?max(.54,strikeHeight-.45):max(.28,strikeHeight-.27),flight)*(1-.68*landing);
  const lunge=stand*min(.195,reach*.28)+slide*min(.16,reach*.21)+.18*pushOff+.05*missed;
  const hip=local(sway-.18*dive*diveSide,hipH,lunge-.35*dive*(1-abs(diveSide)));
  const lean=(highTouch?-.105:.154)*control+g.moving*(.046+.089*g.jog+.121*g.run)+.142*stand-(.76+.25*sin(PI*slide))*slide+(1.19*dive-.83*high)*(1-.72*abs(diveSide))
    +(shot?.tilt??0)*weight-.18*kick-.132*lift+.104*ready-.23*miss+(kind==='testada no chão'?.36:.148)*header
    +(bike?-1:1)*(1.32*flight+1.47*landing)+feint*.09;
  const yaw=.29*control*(receive?.foot??0)*(.5-(receive?.pull??0))-g.swing*(.135+.047*g.jog+.065*g.run)+(shot?.twist??0)*weight-.27*slide+.32*pushOff+.21*stand+.4*fake+(kind==='meia-bicicleta'?foot*.73:0)*flight
    +(kind==='desvio de cabeça'?.56*foot*header:0);
  // Inclinação, rotação dos ombros e balanço lateral independentes.
  const right:V3=[-fz,0,fx],ahead:V3=[fx,0,fz];
  const axis=add(mul(ahead,cos(yaw)),mul(right,sin(yaw)));
  const side=add(mul(right,cos(yaw)),mul(ahead,-sin(yaw)));
  const front:V3=[axis[0]*cos(lean),-sin(lean),axis[2]*cos(lean)];
  const up:V3=[axis[0]*sin(lean),cos(lean),axis[2]*sin(lean)];
  const roll=g.roll+diveSide*dive*1.25;
  const vertical=add(mul(up,cos(roll)),mul(side,sin(roll)));
  const lateral=add(mul(side,cos(roll)),mul(up,-sin(roll)));
  const body=(u:number,y:number,v:number):V3=>add(hip,add(mul(vertical,y*s),add(mul(front,v*s),mul(lateral,u*s))));
  setBone(pose,0,hip,mul(front,s),mul(vertical,s),mul(lateral,s));

  // Cabeça de papel com contrapeso na arrancada, mergulho e aterrissagem.
  // A orientação relativa à câmera só suaviza o perfil. A bola define o olhar.
  const dx=ball[0]-p.x,dz=ball[2]-p.z;
  const distance=max(.1,hypot(dx,dz));
  const toward=(dz*fx-dx*fz)/distance;
  const profile=camera?(camera[3]*fz-camera[11]*fx)/max(.01,hypot(camera[3],camera[11])):0;
  const glance=.16*toward*(1-lift)*(1-dive)+(official?.19:p.keeper?.18:.79)*profile+.22*yaw;
  const gaze=add(mul(ahead,cos(glance)),mul(right,sin(glance)));
  const ear=add(mul(right,cos(glance)),mul(ahead,-sin(glance)));
  const nod=lean*.42-.22*max(0,-(camera?.[7]??0))+.034*g.moving*sin(2*p.step)+.29*header-.19*lift-.16*overhead;
  const face:V3=[gaze[0]*cos(nod),-sin(nod),gaze[2]*cos(nod)];
  const crown:V3=[gaze[0]*sin(nod),cos(nod),gaze[2]*sin(nod)];
  const head=body(-.12*dive,.851,.016-.057*g.run*g.moving);
  head[1]=max(head[1],turf+s*.435);
  if(fish){
    const meet=local(0,strikeHeight-.11,.798);
    for(let i=0;i<3;i++)head[i]=mix(head[i],meet[i],flight);
  }
  if(header){
    // A testa encosta na bola que já foi posicionada pelo motor do cabeceio.
    const meet=local(0,move?.height?max(.98,strikeHeight-.31):1.367+jump,.147);
    for(let i=0;i<3;i++)head[i]=mix(head[i],meet[i],header);
  }
  if(handling||p.grip||overhead){
    const pull=p.grip?1:overhead||ease(1.2-(p.handPhase??0));
    head[0]-=.105*s*fx*pull;head[2]-=.105*s*fz*pull;
  }
  const tilt=g.roll*.62+.19*slide+.18*miss-.26*fake+(kind==='meia-bicicleta'?.55*flight:0);
  const headUp=add(mul(crown,cos(tilt)),mul(ear,sin(tilt)));
  const headSide=add(mul(ear,cos(tilt)),mul(crown,-sin(tilt)));
  const x=mul(face,s),y=mul(headUp,s),z=mul(headSide,s);
  setBone(pose,HEAD,head,x,y,z);
  const blink=1-.935*ease((cos(p.step*.19+look.seed)-.994)/.006)*g.moving;
  setBone(pose,EYES,head,x,mul(y,blink),z);
  const open=max(.14+.14*g.moving*g.run,lift,miss,.68*effort,.7*header,p.gesture?.amount??0);
  setBone(pose,MOUTH,add(head,add(mul(x,.316),mul(y,-.21))),x,mul(y,open),z);

  groundShadow(shadow,light,p.x,p.z,s,jump);
  castPart(shadow,light,hip,body(0,.372,0),.291*s);
  castPart(shadow,light,head,add(head,mul(gaze,.018*s)),.389*s);
  for(const l of limbs){
    const sign=l.side,leg=paperFoot(g,sign);
    const striking=shot?shot.foot===sign:sign===foot;
    const strike=striking?kick:0;
    let forward=mix(leg.reach,striking?strike*.605:.013,weight);
    let rise=mix(leg.rise,abs(strike)*.278,weight);
    let toe=leg.toe+.32*max(0,strike);
    let width=sign*(.153+.048*ready);
    if(shot){
      // Preserva o apoio e a velocidade tangencial da finalização de cada pé.
      forward=mix(leg.reach,striking?shot.reach:shot.plant,weight);
      rise=mix(leg.rise,striking?shot.rise:shot.heel,weight);
      toe=mix(leg.toe,striking?shot.toe:-shot.heel*5,weight);
      width=mix(width,sign*.128*.91,weight);
    }
    if(receive){
      const active=sign===receive.foot&&!highTouch;
      // O pé livre vai ao encontro da bola e cede após o toque. O outro
      // sustenta a flexão dos joelhos durante a mudança de direção.
      forward=mix(forward,active?.305-.21*receive.pull:-.048,control);
      rise=mix(rise,active?.026+receive.height+.048*(1-receive.pull)**2:0,control);
      toe=mix(toe,active?.21-.24*receive.pull:0,control);
      width=mix(width,sign*(active?.15:.179),control);
    }
    if(volley&&striking){
      forward=mix(forward,.54+.16*sin(t*8),volley);
      rise=mix(rise,move?.height?max(.03,strikeHeight-.126):.58,volley);
      toe=mix(toe,.14,volley);
    }
    if(header){
      forward=mix(forward,sign*.182-.08,header);
      rise+=header*(sign>0?.11:.023);toe-=.38*header;
    }
    if(feint){
      const lead=(kind==='dupla pedalada'&&u>.5)?-foot:foot;
      if(stepOver&&sign===lead){
        const a=PI*(kind==='dupla pedalada'?u*2%1:u);
        forward=mix(forward,.25+.32*sin(a),feint);
        width=mix(width,-sign*.31*cos(a),feint);
        rise+=.24*sin(a)*feint;
      }else if(striking){
        const flick=kind==='lambreta'||kind==='chapéu';
        width=mix(width,.12*foot+feintOffset(kind as Feint,u,foot),feint);
        forward=mix(forward,kind==='lambreta'?-.31+.83*u:kind==='caneta'?.52:.36,feint);
        rise+=(flick?.37:.084)*feint;
        toe+=(flick?.87:-.22)*feint;
      }
      if(move?.exitFoot===sign && (stepOver||kind==='finta de corpo')){
        const push=ease((u-.56)/.25)*(1-ease((u-.81)/.19));
        forward=mix(forward,.41,push);
        width=mix(width,.19*sign,push);
        rise+=.048*push;
      }
    }
    if(air){
      const scissor=clamp((t+.32)/.56);
      const arc=sin(scissor*PI);
      const travel=fish?-.39: striking?.18+.34*(scissor-.5):-.37+.42*(1-scissor);
      forward=mix(forward,travel,flight);
      forward=mix(forward,fish?-.51:.51,landing);
      width=mix(width,sign*.13,poseWeight);
      rise=mix(rise,fish?.32+.17*arc:striking?max(.18,strikeHeight-.165)*arc:.21+.61*(1-scissor),flight);
      rise=mix(rise,.045,landing);
      toe=mix(toe,striking?.46:-.35,poseWeight);
    }
    if(effort){
      const missBy=p.action?.result==='miss'?.22:0;
      const target=max(.06,min(1.03,reach-.218-missBy));
      const active=sign===(p.action?.foot??1);
      const attack=dive?-.55-sign*.096:active?target+.12*pushOff:slide?.26-.34*pushOff:-.186;
      forward=mix(forward,attack,effort);
      width=mix(width,active&&!dive?sign*.02:sign*(slide?.235:.196),effort);
      rise=mix(rise,dive&&sign===1?.13:slide&&!active?.068:.013,effort);
      toe=mix(toe,dive?-.41:slide?.28:.077,effort);
    }
    // A ponta da chuteira encontra a posição gravada. No recuo o pé
    // varre para trás, sem transportar o quadril para o outro lado da bola.
    const hit=p.strikeTarget;
    if(shot&&hit){
      if(striking){
        const travel=(shot.reach-.18)*(hit.along<0?.50:1);
        forward=mix(leg.reach,hit.forward-.177*cos(toe)+travel*hit.along,weight);
        width=mix(sign*.153,hit.width+travel*hit.across,weight);
      }else{
        const x=(hit.plant[0]-p.x)/s,z=(hit.plant[2]-p.z)/s;
        const lock=hit.lock*ease((.95-hypot(x,z))/.24);
        forward=mix(forward,x*fx+z*fz-.177*cos(toe),lock);
        width=mix(width,z*fx-x*fz,lock);
      }
    }
    if(p.controlTarget&&sign===receive?.foot){
      forward+=(p.controlTarget.forward-.177*cos(toe)-.20)*control;
      width+=(p.controlTarget.width-sign*.15)*control;
    }
    if(effort&&!dive&&sign===(p.action?.foot??1)&&p.action?.result!=='miss'){
      const x=(p.action!.at.x-52.5-p.x)/s,z=(p.action!.at.y-34-p.z)/s;
      const k=max(0,1-.11/max(.01,hypot(x,z)));
      const lock=effort*ease(1-abs(tackleAge)/.24);
      forward=mix(forward,(x*fx+z*fz)*k-.177*cos(toe),lock);
      width=mix(width,(z*fx-x*fz)*k,lock);
    }
    const top=body(sign*.129,0,0);
    const height=.082+max(rise,-.2*sin(toe)-.009)+jump+.34*high;
    const ankle=local(width,height,forward);
    const end=local(width,height+.177*sin(toe),forward+.177*cos(toe));
    // Flexão do joelho no plano da passada, com limite para pernas curtas.
    const verticalGap=(top[1]-ankle[1])/s,horizontal=forward-lunge+.35*dive;
    const length=max(.01,hypot(verticalGap,horizontal));
    const bend=Math.sqrt(max(0,.232**2-length*length*.25))*(1-.75*effort);
    const knee=add(blend(top,ankle,.5),mul(ahead,s*verticalGap*bend/length));
    knee[1]=max(turf+.092*s,knee[1]+s*horizontal*bend/length);
    if(slide&&sign!==(p.action?.foot??1))knee[1]+=.097*s*slide;
    segment(pose,l.thigh,top,knee,s,fx,fz);
    joint(pose,l.knee,knee,s);segment(pose,l.shin,knee,ankle,s,fx,fz);
    segment(pose,l.boot,ankle,end,s,fx,fz);joint(pose,l.toe,end,s);
    castPart(shadow,light,top,knee,.136*s);castPart(shadow,light,knee,ankle,.097*s);
    footShadow(shadow,ankle,end,s);

    // Antebraços em oposição às pernas. O ombro fica fora da cabeça
    // mesmo com a guarda alta, o pedido de passe ou as mãos na comemoração.
    const shoulder=body(sign*.312,.349,0);
    const arm=-sign*g.swing*(.47+.225*g.jog+.18*g.run)-.17*g.moving;
    const lower=arm+.23+g.moving*(.21+.68*g.jog+.18*g.run);
    let elbow=body(sign*(.379+.045*g.moving),.349-.205*cos(arm),.205*sin(arm));
    let hand=body(sign*(.391+.032*g.moving),.349-.205*cos(arm)-.189*cos(lower),
      .205*sin(arm)+.189*sin(lower));
    function aim(e:V3,h:V3,w:number){
      elbow=blend(elbow,e,w);hand=blend(hand,h,w);
    }
    if(weight){
      const swing=shot?(striking?-shot.arm:shot.arm):sign*-.56*kick;
      const outward=striking?.48:.571;
      aim(body(sign*outward,.24,.15*sin(swing)),body(sign*(outward+.136),.177+.22*abs(swing),.352*sin(swing)),weight);
    }
    if(receive){
      const reach=receive.foot===sign?-.125:.145;
      aim(body(sign*.442,.216,reach),body(sign*.586,.138,reach*1.56),control);
    }
    if(air){
      const dir=fish?1:-1;
      aim(local(sign*.41,.64,dir*.45),local(sign*.53,.42,dir*.77),flight);
      aim(local(sign*.42,.28,dir*.32),local(sign*.52,.06,dir*.58),landing);
    }
    if(header)aim(body(sign*.485,.29,0),body(sign*.599,.178,-.138),header);
    if(ready)aim(body(sign*.455,.181,.098),body(sign*.513,.239,.279),ready);
    if(effort){
      if(dive){
        const depth=min(1.14,reach);
        const contact=p.action!.result!=='miss'&&hypot(ball[0]-p.x,ball[2]-p.z)<1.36;
        const gloveHeight=save?max(.192,min(1.99,(ball[1]-turf)/s)):.137;
        const handAt=contact?add(ball,mul(right,sign*.132)):
          local(sign*.135+diveSide*depth,gloveHeight,depth*(1-abs(diveSide)));
        const elbowAt=add(blend(shoulder,handAt,.52),mul(right,sign*.153*s));
        aim(elbowAt,handAt,dive);
      }else if(slide){
        aim(local(sign*.398,.314,-.143),local(sign*.45,sign>0?.108:.215,sign>0?-.345+.27*pushOff:.18),slide);
      }else{
        aim(local(sign*.459,.496,-.088),local(sign*.578,.439,sign>0?-.238:.251),stand);
      }
    }
    if(handling){
      const t=p.handPhase!,[u,h,v]=throwingArm(t);
      const release=ease((t+1.42)/.97);
      const far=local(-.134-.34*release,1.22-.16*release,.389-.19*release);
      const near=local(u-.04,h,v+.02);
      aim(local(sign*(.392+.146*release),sign>0?h-.297:.844,v*.43),sign>0?near:far,1);
    }
    if(p.grip)aim(add(blend(p.grip,shoulder,.47),mul(right,sign*.245*s)),add(p.grip,mul(right,sign*.132)),1);
    if(p.overhead){
      const {strength,reach,y}=p.overhead;
      aim(local(sign*.509,(y-turf-.395)/s,reach/s-.1),local(sign*.142/s,(y-turf-.04)/s,reach/s),strength);
    }
    if(p.gesture){
      const {kind,amount}=p.gesture;
      if(kind==='miss')aim(body(sign*.558,.584,.22),body(sign*.394,1.017,.181),amount);
      if(kind==='call'&&sign>0)aim(body(.54,.561,.078),body(.542+.08*sin(p.step),.931,.17),amount);
      if(kind==='appeal')aim(body(sign*.529,.249,.121),body(sign*.706,.414,.202),amount);
    }
    if(lift){
      const wave=sin(p.step*1.29+sign*.81)*.083;
      aim(body(sign*.537,.275+.237*lift,.121),body(sign*(.771-.207*lift+wave),.294+.601*lift,.246),lift);
    }
    // Braço de direção, mão no apito e sinal vertical têm poses distintas.
    const order=p.instruction;
    if(order==='brace')aim(body(sign*.38,.093,.16),body(sign*.132,.06,.32),1);
    if(order==='organize')aim(body(sign*.54,.42,.14),body(sign*.73,.54,.22),1);
    if(order==='advantage')aim(body(sign*.411,.38,.23),body(sign*.47,.49,.49),1);
    if(order==='whistle'&&sign<0)aim(body(-.46,.389,.276),body(-.079,.681,.329),1);
    if(sign===1){
      if(order==='point')aim(body(.347,.207,.196),body(.303,.04,.399),1);
      if(order==='direction'||order==='whistle')aim(body(.357,.41,.253),body(.322,.51,.555),1);
      if(order==='indirect')aim(body(.498,.714,.072),body(.488,1.115,.112),1);
      if(order==='wait')aim(body(.415,.371,.246),body(.38,.553,.427),1);
      if(order==='wall')aim(body(.444,.271,.211),body(.476,.146,.444),1);
    }
    if(p.pointing && (sign===1 || order==='advantage')){
      const reach:V3=[shoulder[0]+p.pointing*.555*s,shoulder[1]+.15*s,shoulder[2]+sign*.054*s];
      aim(add(blend(shoulder,reach,.5),mul(right,sign*.06*s)),reach,1);
    }
    if(official&&sign===1){
      if(p.flag){
        // A bandeira baixa aponta para o gramado e fica longe das pernas.
        if(p.flagRaised)aim(body(.547,.701,.092),body(.558,1.143,.16),1);
        else if(p.flagAngle!==undefined){
          const h=Math.sin(p.flagAngle),d=Math.cos(p.flagAngle);
          aim(body(.408,.349+.253*h,.24*d),body(.45,.35+.523*h,.506*d),1);
        }else aim(body(.438,.243,.108),body(.483,.27,.285),1);
      }else if(p.lift||p.card){
        aim(body(.53,.698,.102),body(.551,1.135,.166),p.card?1:p.lift!);
      }
    }
    segment(pose,l.arm,shoulder,elbow,s,fx,fz);
    segment(pose,l.forearm,elbow,hand,s,fx,fz);
    joint(pose,l.shoulder,shoulder,s);joint(pose,l.elbow,elbow,s);
    const direction=sub(elbow,hand);
    segment(pose,l.hand,hand,add(hand,mul(direction,s/max(.001,hypot(...direction)))),s,fx,fz);
    castPart(shadow,light,shoulder,elbow,.121*s);castPart(shadow,light,elbow,hand,.09*s);
  }
}
