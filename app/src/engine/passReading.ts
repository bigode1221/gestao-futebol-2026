import { airTravelTime, groundPassSpeed, travelBall, type BallSurface } from './ballPhysics';
import type { Point } from './boxPlay';

const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
type Moving=Point & {vx:number;vy:number};
type Marker=Moving & {id:string;marking?:string;anticipation:number;drive:number;reach:number;strength:number;unavailable:number};
type Receiver=Moving & {id:string;pivot:boolean;aerial:boolean;touch:number;balance:number;strength:number;speed:number;drive:number};
export type PassReading={
    kind:'livre'|'infiltração'|'tabela'|'pivô'|'disputa aérea'|'pressionado'|'marcado'|'cercado'|'interceptável'|'fora de alcance';
    seconds:number;control:number;space:number;lane:number;marker?:string;reject:boolean;value:number;
};

// O passe planejado e a batida usam o mesmo impulso. A resistência do piso
// varia com a chuva, enquanto a força do toque é calibrada para a bola seca.
export function passImpulse(length:number,dryDrag:number,height:number,cross:boolean,thrown:boolean) {
    const high=cross && height>0;
    const duration=height===2?2.02:height===3?1.25:high?1.64:1.4;
    const speed=thrown?clamp(11+length*.32,12,21):height>0?clamp(length/duration,7,29):groundPassSpeed(length,dryDrag);
    const initial=thrown?1.68:height>0?.12:0;
    const arrival=high?(height===3?1.46:1.72):0;
    const time=airTravelTime(length,speed);
    const vz=thrown||high?Math.max(-3.8,4.9*time+(arrival-initial)/time)
        :height>0?Math.max(1.9,4.9*time-.12/time):0;
    return {speed,initial,vz};
}

export function leadPoint(ball:Point,r:Moving,drag:number,dryDrag:number) {
    const speed=Math.hypot(r.vx,r.vy);
    if(speed<1.65)return {x:r.x,y:r.y};
    // Um toque no pé basta se o jogador só está ajustando a posição.
    // Para a corrida, recalcular o tempo com a distância até o ponto futuro.
    const running=clamp((speed-1.65)/2,0,1);
    let point={x:r.x,y:r.y};
    for(let i=0;i<2;i++){
        const length=distance(ball,point),v=groundPassSpeed(length,dryDrag);
        const t=2*length/(v+Math.sqrt(Math.max(0,v*v-2*drag*length)));
        const lead=Math.min(t,1.45,length*.38/speed)*(.35+.58*running);
        point={x:clamp(r.x+r.vx*lead,1,104),y:clamp(r.y+r.vy*lead,1,67)};
    }
    return point;
}

type Pass={
    ball:Point;aim:Point;receiver:Receiver;markers:Marker[];support:Moving[];
    sign:number;through:boolean;height:number;cross:boolean;thrown:boolean;
    dryDrag:number;surface:BallSurface;arc?:{vx:number;vy:number;vz:number;z:number};
};

export function readPass(p:Pass):PassReading {
    const {ball,aim,receiver:r,markers}=p;
    const length=Math.max(.2,distance(ball,aim));
    const ux=(aim.x-ball.x)/length,uy=(aim.y-ball.y)/length;
    const {speed,initial,vz}=passImpulse(length,p.dryDrag,p.height,p.cross,p.thrown);
    const flight=p.arc??{vx:speed,vy:0,vz,z:initial};
    const arrival=travelBall(flight,p.surface,5,length);
    const seconds=arrival.time,air=arrival.z>.85;
    const pace=Math.hypot(r.vx,r.vy),forward=r.vx*p.sign;
    const along=r.vx*ux+r.vy*uy;
    const approaching=along<-1.6 && length<19;
    const run=pace>2.1 && (forward>1.1 || Math.abs(r.vy)>2.4);
    const control=clamp(.36-r.touch*.012+.007*Math.max(0,arrival.speed-10),.10,.36);
    const facing=pace<1.4?.5:clamp(.5-along/(2*pace),0,1);
    let space=Infinity,lane=Infinity,start=Infinity,close=0,behind=false,screened=false;
    let marker:Marker|undefined,cut:Marker|undefined;
    for(const o of markers){
        if(o.unavailable>seconds+control)continue;
        const now=distance(r,o);
        start=Math.min(start,now);
        const tracking=o.marking===r.id;
        const reaction=clamp(.42-.012*o.anticipation-(tracking?.08:0),.12,.40)+o.unavailable;
        const drift=Math.min(1.35,seconds)*.92;
        const dx=o.x+o.vx*drift-aim.x,dy=o.y+o.vy*drift-aim.y;
        const raw=Math.hypot(dx,dy);
        const adjust=Math.max(0,seconds+control*.6-reaction);
        const reach=Math.min(3.6,.5*o.drive*adjust*adjust*(tracking?.85:.51));
        const separation=Math.max(0,raw-reach);
        const outside=(o.x-r.x)*ux+(o.y-r.y)*uy;
        // A extrapolação não pode atravessar o corpo de quem protege a bola.
        const shielding=r.pivot && pace<3 && outside>.68*now && now<2.4 &&
            Math.abs((o.vx-r.vx)*uy-(o.vy-r.vy)*ux)<1.7;
        const atBack=shielding || (outside>.48*now && dx*ux+dy*uy>0);
        const gap=shielding?Math.max(.72,separation):separation;
        if(gap<2.1)close++;
        if(gap<space){space=gap;marker=o;behind=atBack;}
        if(shielding)continue;
        // Interseção no tempo, incluindo quem chega pelo lado e quem sai
        // da linha. A altura é verificada no cruzamento, não no destino.
        const ox=o.x-ball.x,oy=o.y-ball.y;
        const rx=ux*length-o.vx*drift,ry=uy*length-o.vy*drift;
        const fraction=(ox*rx+oy*ry)/Math.max(.01,rx*rx+ry*ry);
        if(fraction<.025||fraction>=1 || Math.abs(ox*ry-oy*rx)>length*7)continue;
        const at=travelBall(flight,p.surface,seconds,length*fraction);
        if(at.time<o.unavailable||at.z>o.reach)continue;
        const step=Math.min(1.35,at.time)*.92;
        const lateral=Math.hypot(ox+o.vx*step-at.distance*ux,oy+o.vy*step-at.distance*uy);
        const change=Math.max(0,at.time-reaction);
        const margin=Math.max(0,lateral-Math.min(1.45,.25*o.drive*change*change));
        if(margin<lane){lane=margin;cut=o;}
        if(margin<.86 && at.distance<length-1.1 && at.distance>.55)screened=true;
    }
    if(!Number.isFinite(space))space=15;
    const result=(kind:PassReading['kind'],value:number,reject=false):PassReading=>({
        kind,value,reject,space,lane,seconds,control,marker:(kind==='interceptável'?cut:marker)?.id
    });
    const advance=distance(r,aim);
    const reachable=Math.min(r.speed*seconds,Math.max(0,along)*seconds+.5*r.drive*seconds**2)+1.45;
    if(arrival.distance+.8<length || p.through && advance>reachable)return result('fora de alcance',-5,true);
    if(screened)return result('interceptável',-5,true);
    const free=space>2.15 && lane>1.35;
    // Não atribuir desmarque só por mirar à frente de um jogador vigiado.
    if(p.through && start<1.7 && pace<2.1)return result('marcado',-4,true);
    if(free && (p.through || run && space>start+.85))return result('infiltração',1.3);
    if(free && approaching)return result('tabela',.55);
    if(free)return result('livre',Math.min(.3,(space-2.15)*.09));
    if(air && p.cross && r.aerial && close<3)return result('disputa aérea',-.5);
    if(close>=2 && space<1.65)return result('cercado',-5,true);
    // O próprio passador pode receber a devolução. Um segundo apoio só
    // ajuda se conseguir oferecer uma saída sem um rival no meio.
    const outlet=(length<17 && lane>1.45) || p.support.some(a=>{
        const lead=Math.min(seconds,.8);
        const x=a.x+a.vx*lead-aim.x,y=a.y+a.vy*lead-aim.y;
        const d2=x*x+y*y;
        if(d2<9||d2>15*15)return false;
        return !markers.some(o=>{
            const u=o.x+o.vx*lead-aim.x,v=o.y+o.vy*lead-aim.y;
            const t=clamp((u*x+v*y)/d2,0,1);
            return t>.04 && Math.hypot(u-t*x,v-t*y)<1.2;
        });
    });
    if(behind && close===1 && outlet && lane>1.05 && r.pivot && pace<3 &&
       r.touch+r.balance+r.strength-(marker?.strength??12)>=24)return result('pivô',.4);
    if(approaching && outlet && behind && space>1 && lane>1.3 && r.touch+facing*4>=14)
        return result('tabela',.28);
    if(space<1.55 || (start<1.8&&space<2.15&&(!run||space<start+.6)) || lane<.83)
        return result('marcado',-4,true);
    const difficulty=clamp((14-r.touch)*.07+(1-facing)*.35+(outlet?0:.48),-.2,1.2);
    return result('pressionado',-1.15-difficulty);
}
