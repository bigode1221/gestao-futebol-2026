import type { InPossessionInstructions, TacticSlot } from './types';
import type { Point } from './boxPlay';

type Moving=Point & {vx:number;vy:number};
type Defender=Moving & {strong?:number;loaded?:number;facing?:number;id:string;drive:number;read:number;unavailable:number};
type Lane={x:number;y:number;free:number;score:number};
type Situation={
    strong?:number;gap?:number;player:Moving;sign:number;speed:number;drive:number;dribble:number;balance:number;
    decisions:number;energy:number;slot:TacticSlot;ip:InPossessionInstructions;
    opponents:Defender[];friends:Moving[];hasCover:boolean;
};
export type CarryRoute={
    kind:'avanço'|'drible'|'proteção'; target:Point; marker?:string;
    free:number;covered:boolean;sprint:boolean;duration:number;weight:number;
};
export type CarryPlan=Pick<CarryRoute,'kind'|'target'|'marker'|'sprint'> & {start:number;until:number;foot?:1|-1};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const gap=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

function arrival(metres:number,initial:number,speed:number,drive:number){
    const time=(speed-initial)/drive;
    const accelerating=(speed+initial)*time/2;
    return metres<accelerating?(Math.sqrt(initial*initial+2*drive*metres)-initial)/drive
        :time+(metres-accelerating)/speed;
}

// O defensor mantém o embalo antes de reagir. Só depois consegue corrigir
// a corrida. O tempo disponível depende da aceleração de quem está com a bola.
function lane(p:Situation,slope:number,marker?:Defender):Lane|undefined {
    const a=p.player,dx=p.sign/Math.hypot(1,slope),dy=dx*slope;
    const initial=clamp(a.vx*dx+a.vy*dy,0,p.speed);
    const toLine=Math.min(((p.sign>0?104:1)-a.x)/dx,dy===0?Infinity:((dy>0?67:1)-a.y)/dy);
    if(toLine<2)return;
    let free=Math.min(14,toLine),margin=5;
    // Não confundir o espaço depois de um drible com uma passagem livre.
    // Um adversário isolado pode ser contornado. Outro na saída fecha a rota.
    for(let metres=2;metres<=free;metres+=2){
        const x=a.x+metres*dx,y=a.y+metres*dy;
        const t=arrival(metres,initial,p.speed,p.drive);
        for(const o of p.opponents){
            if(o===marker || o.unavailable>t)continue;
            const drift=Math.min(t,.95);
            const adj=Math.max(0,t-o.unavailable-clamp(.5-o.read*.015,.18,.46));
            const reach=Math.min(5.5,.32*o.drive*adj*adj);
            const space=Math.hypot(o.x+o.vx*drift-x,o.y+o.vy*drift-y)-reach;
            if(space<1.65){free=metres-2;break;}
            margin=Math.min(margin,space);
        }
        if(p.friends.some(f=>Math.hypot(f.x+f.vx*Math.min(t,.85)-x,f.y+f.vy*Math.min(t,.85)-y)<1.6))
            free=Math.min(free,metres-2);
    }
    let score=free*Math.abs(dx)+margin*.28+initial*.32;
    const cutsInside=p.slot.roleId==='wg_inverted'||p.slot.roleId==='ifb_inverted';
    const wide=p.slot.roleId==='wg_classic'||p.slot.roleId==='wb_attack';
    const inside=Math.abs(a.y-34)-Math.abs(a.y+dy*free-34);
    score+=inside*(cutsInside ? .45 : wide ? .015 : .13)*(marker ? .45 : 1);
    const order=p.slot.carrySide;
    if(order==='line'||order==='inside')score+=(order==='inside'?1:-1)*inside*.38;
    if(p.strong && Math.abs(slope)>.1) score+=Math.sign(slope)*p.strong*(p.gap??0)*.42;
    if(marker){
        const yaw=marker.facing??(p.sign>0?Math.PI:0);
        const side=Math.sign(Math.cos(yaw)*(a.y+dy*3-marker.y)-Math.sin(yaw)*(a.x+dx*3-marker.x));
        if(side&&side===marker.loaded)score+=.36;
        else if(side&&side===marker.strong)score-=.22;
        // Dar o toque para o lado oposto ao apoio e à velocidade do marcador.
        // Distância perpendicular à trajetória. Uma diagonal muito aberta
        // ainda pode passar perto do adversário antes de chegar à sua linha.
        const drift=clamp(gap(marker,a)/p.speed,.2,.5);
        const lateral=Math.abs((marker.y+marker.vy*drift-a.y)*dx-(marker.x+marker.vx*drift-a.x)*dy);
        score+=Math.min(3.5,lateral)*1.6;
        if(lateral<1.25)score-=7;
    }
    return {x:dx,y:dy,free,score};
}

export function readCarry(p:Situation):CarryRoute {
    const {player:a,sign,slot,ip}=p;
    const depth=sign===1?a.x:105-a.x;
    const close=p.opponents.filter(o=>o.unavailable<.45 && gap(o,a)<5.1)
        .sort((u,v)=>gap(u,a)-gap(v,a));
    const first=close.find(o=>{
        const forward=(o.x-a.x)*sign;
        const offset=Math.abs(o.y-a.y+o.vy*.3);
        return forward>.2 && offset<Math.min(2.65,1.05+forward*.52);
    });
    const covered=!!first && p.opponents.some(o=>o!==first && o.unavailable<.75 &&
        (o.x-a.x)*sign>-.8 && (o.x-a.x)*sign<8 && Math.abs(o.y+o.vy*.45-a.y)<4.3 && gap(o,first)<5.8);
    let path:Lane|undefined;
    for(const slope of [0,-.48,.48,-.95,.95]){
        const option=lane(p,slope,first);
        if(option && (!path||option.score>path.score))path=option;
    }
    const nearest=close[0],pressure=nearest?gap(nearest,a):Infinity;
    const hold=slot.individualInstruction==='ficar_atras'||slot.duty==='defender';
    const skilled=(p.dribble*.48+p.balance*.24+p.decisions*.14+p.speed*.32)/13;
    const exposed=depth<36 && !p.hasCover;
    const tight=pressure<2.25 && (a.vx*sign<3.2 || (nearest.vx-a.vx)*sign< -3);
    const contest=!!first && !covered && !tight && pressure>1.5 && !exposed && !hold && !!path &&
        path.free>=4 && skilled>.68 && ip.timeWasting!=='sempre';
    const flankPressure=!first && pressure<3.3 && Math.abs(nearest.y-a.y)>1.8 && a.vx*sign<2.5;
    if(!path || path.free<2 || !contest && (covered || flankPressure || tight ||
        first && pressure<3.5 || close.length>1 && pressure<3.3)){
        const distance=Math.max(.25,pressure);
        const x=nearest?a.x+(a.x-nearest.x)/distance:a.x;
        const y=nearest?a.y+(a.y-nearest.y)/distance:a.y;
        return {kind:'proteção',marker:nearest?.id,free:0,covered,sprint:false,
            target:{x:clamp(x,1,104),y:clamp(y,1,67)},duration:.5,weight:.16};
    }
    const free=first&&!contest?Math.min(path.free,pressure-1.5):path.free;
    const role=slot.roleId;
    const positive=/^(wg_|wb_attack|cm_box_to_box|cm_mezzala)/.test(role);
    const ambition=hold?.26:slot.duty==='atacar'||slot.individualInstruction==='subir_mais'?1.18:1;
    const style=positive?1.12:role==='cb_classic'||role==='dm_destroyer'?.75:1;
    const risk=exposed?.36:depth<36?.68:depth>83?.74:1;
    const willingness=ip.dribbling==='menos'?(contest?.16:.78):ip.dribbling==='enfrentar'?(contest?1.48:1.08):1;
    const fitness=.48+.52*p.energy/100;
    const pace=ip.tempo==='altissimo'?.78:ip.tempo==='elevado'?.9:1;
    const weight=(contest?3.3*skilled**2:.45+.49*free)*clamp(skilled,.55,1.28)*risk*
        ambition*style*willingness*fitness*pace*(ip.timeWasting==='sempre'?.15:1);
    const sprint=!hold && !exposed && free>=7 && p.energy>=38 && ip.timeWasting!=='sempre';
    const reach=ip.timeWasting==='sempre'?1:Math.min(free,hold||exposed?4:contest?6:11);
    const duration=clamp(reach/p.speed,.5,contest?1.2:1.85);
    return {kind:contest?'drible':'avanço',free,covered,sprint,weight,duration,marker:first?.id,
        target:{x:a.x+path.x*reach,y:a.y+path.y*reach}};
}

// Um passe que quebra uma linha merece sair antes de mais um toque.
// Aproximar o marcador pode abrir a opção que faltava para o passe seguinte.
export function carryWeight(route:CarryRoute,pass?:{
    progress:number;through:boolean;cross:boolean;free:boolean;area:boolean;
},continued=false){
    if(!pass)return route.weight;
    const opportunity=(pass.through||pass.area) ? .07 : pass.cross ? .26 :
        pass.free&&pass.progress>8?.32:pass.progress>4?.62:1;
    return route.weight*opportunity*(continued?.68:1);
}

// Direção e comprimento do toque acompanham a passada. A bola fica mais
// próxima do corpo na finta e no pé oposto à pressão durante a proteção.
export function carryTouch(a:Moving,plan:CarryPlan,time:number,marker?:Point):Point{
    const shield=plan.kind==='proteção',takeOn=plan.kind==='drible';
    const speed=Math.hypot(a.vx,a.vy);
    const dx=shield&&marker?a.x-marker.x:plan.target.x-a.x;
    const dy=shield&&marker?a.y-marker.y:plan.target.y-a.y;
    const length=Math.hypot(dx,dy)||1;
    const vx=dx/length+(shield?0:a.vx*.18),vy=dy/length+(shield?0:a.vy*.18);
    const step=.5-.5*Math.cos((time-plan.start)*Math.PI*3);
    const reach=shield?.38:takeOn?.45+.18*step:.48+Math.min(.58,speed*.085)*step;
    const ratio=reach/(Math.hypot(vx,vy)||1);
    const lateral=(plan.foot??0)*(shield?.16:.095)/length;
    return {x:clamp(a.x+vx*ratio-dy*lateral,.15,104.85),y:clamp(a.y+vy*ratio+dx*lateral,.15,67.85)};
}
