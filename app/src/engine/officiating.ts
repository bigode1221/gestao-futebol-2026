import type { Point } from './boxPlay';
import type { Side } from './matchClock';
import type { Signal } from './matchAudio';
import { wallPosition, freeKickPlan } from './restarts';
import { attackDirection, fieldPoint, type Period } from './pitchOrientation';

export type ManagedKick='free_kick'|'indirect'|'penalty';
export type Phase='decision'|'review'|'card'|'treatment'|'mark'|'wall'|'check'|'clear'|'whistle'|'run'|'quick'|'released';
type Member={id:string;at:Point;lift:number;delay:number};
type Booking={at:Point;side:Side;slot:number};
export type Management={
    booked?:Booking;
    kind:ManagedKick;side:Side;spot:Point;taker:string;name:string;keeper?:string;
    phase:Phase;since:number;start:number;wall:Member[];correcting?:boolean;
    injury?:boolean;card?:Signal['card'];offender?:string;reason?:string;recall?:boolean;
    reviewed?:boolean;offside?:boolean;controlled:boolean;accounted:number;
};
export type FieldSignal={
    booked?:Booking;
    phase:Phase|'advantage';kind:ManagedKick;side:Side;age:number;spot:Point;
    taker?:string;keeper?:string;wall:Member[];card?:Signal['card'];offender?:string;
    controlled:boolean;offside?:boolean;message:string;reason?:string;
};
const clip=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
const metres=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export const managed=(kind?:string|null):kind is ManagedKick=>kind==='free_kick'||kind==='indirect'||kind==='penalty';

// A posição do último apoio define quando cada defensor sai do chão.
// O mesmo arco, em metros, é amostrado na colisão e no desenho entre quadros.
export function wallJump(member:Pick<Member,'lift'|'delay'>,age:number) {
    const t=Math.max(0,age-member.delay);
    return Math.max(0,t*(Math.sqrt(19.62*member.lift)-4.905*t));
}
export function wallContact(member:Member,age:number,height:number,gap:number) {
    const feet=wallJump(member,age);
    return gap<.47 && height+.22>=feet && height<=feet+1.87;
}
type Candidate=Point & {id:string;read:number;focus:number;leap:number};
export function arrangeWall(kind:ManagedKick,spot:Point,sign:number,candidates:Candidate[]):Member[] {
    if(kind==='penalty')return [];
    const depth=sign>0?105-spot.x:spot.x;
    const distance=Math.hypot(depth,spot.y-34);
    const direct=freeKickPlan(spot,sign)==='direct';
    if(depth<10 || !direct && (distance>30 || Math.abs(spot.y-34)>18))return [];
    const count=kind==='indirect'?2:!direct?2:distance<20&&Math.abs(spot.y-34)<7?5:distance<23?4:3;
    const center=wallPosition(spot,sign);
    const group=candidates.sort((a,b)=>metres(a,center)-metres(b,center)).slice(0,count);
    const across=(p:Point)=>p.y*center.dx-p.x*center.dy;
    return group.sort((a,b)=>across(a)-across(b)).map((p,i)=>{
        const offset=(i-(group.length-1)/2)*.91;
        const at={x:center.x-offset*center.dy,y:center.y+offset*center.dx};
        // Um defensor cobre o chute por baixo nas barreiras maiores.
        const stays=!direct || (i===0&&group.length>=4) || (p.focus<7 && p.read<9);
        const delay=clip(.11+(13-p.read)*.016+(12-p.focus)*.009,.02,.34);
        return {id:p.id,at,delay,lift:stays?0:clip(.19+p.leap*.014,.22,.47)};
    });
}

export function refereeExit(c:Management) {
    const sign=attackDirection(c.side,1), wing=c.spot.y>34?-1:1;
    return {x:clip(c.spot.x-sign*(c.kind==='penalty'?2:3.6),1,104),
        y:c.spot.y+wing*(c.kind==='penalty'?9:6.4)};
}
export function refereeTarget(c:Management) {
    const sign=attackDirection(c.side,1),p=c.spot;
    if(c.card && c.booked && ['decision','review','card'].includes(c.phase)){
        const a=c.booked.at;
        // Aproximação lateral, sem se colocar entre o infrator e o cobrador.
        const wing=a.y<3.5?1:a.y>64.5?-1:a.y>=p.y?1:-1;
        return {x:clip(a.x-sign*1.5,.4,104.6),y:a.y+wing*2.6};
    }
    if(c.phase==='wall'&&c.wall.length){
        const end=c.wall[p.y>34?0:c.wall.length-1].at;
        return {x:end.x-1.55*sign,y:end.y};
    }
    if(['decision','review','card','mark','treatment'].includes(c.phase))
        return {x:clip(p.x-sign*1.1,.3,104.7),y:p.y+(p.y>34?-1.6:1.6)};
    return refereeExit(c);
}
// Mesma distância de segurança no motor, na bola parada e na interpolação 3D.
export function clearKeeper(ref:Point,keeper:Point,radius=3.2){
    const dx=ref.x-keeper.x,dy=ref.y-keeper.y;
    if(dx*dx+dy*dy>=radius*radius)return;
    const distance=Math.hypot(dx,dy);
    const az=distance>.1?Math.atan2(dy,dx):keeper.x<52.5?0:Math.PI;
    ref.x=keeper.x+radius*Math.cos(az);
    ref.y=keeper.y+radius*Math.sin(az);
    if(ref.x<.3||ref.x>104.7||ref.y<.3||ref.y>67.7){
        ref.x=keeper.x+(keeper.x<52.5?radius:-radius);
        ref.y=keeper.y;
    }
}
export function refereeStep(from:Point,target:Point,step:number){
    const gap=metres(from,target);
    const factor=Math.min(1,6.8*step/Math.max(.01,gap));
    from.x+=(target.x-from.x)*factor;
    from.y+=(target.y-from.y)*factor;
}
export function runUp(c:Management,time:number){
    const t=c.phase==='run'?clip((time-c.since)/.75,0,1):c.controlled?0:1;
    const sign=attackDirection(c.side,1);
    return {x:clip(c.spot.x-sign*(.52+(1-t*t)*2.6),.5,104.5),
        y:clip(c.spot.y+sign*(1-t)*.55,.5,67.5)};
}

// Uma única transição por passo. Só o motor pode liberar a cobrança.
export function allowKick(c:Management,now:number,ref:Point,ready:boolean,near:boolean,target=refereeTarget(c)) {
    const age=now-c.since;
    const enter=(phase:Phase)=>{c.phase=phase;c.since=now;};
    const afterDecision=()=>enter(c.card?'card':c.injury?'treatment':c.controlled?'mark':'quick');
    const arrived=metres(ref,target)<.5;
    switch(c.phase){
        case 'decision':
            if(age>=.5 && (!c.card||arrived)) {if(c.reason)enter('review');else afterDecision();}
            break;
        case 'review':if(age>=1.25)afterDecision();break;
        case 'card':if(arrived&&age>=1.5)enter(c.injury?'treatment':'mark');break;
        case 'treatment':if(arrived&&age>=1.5)enter('mark');break;
        case 'quick':return near&&ready;
        case 'mark':if(arrived&&age>=.75)enter(c.wall.length?'wall':'check');break;
        case 'wall':if(arrived&&age>=1.25&&!c.correcting)enter('clear');break;
        case 'check':if(age>=1)enter('clear');break;
        case 'clear':if(ready&&arrived&&age>=.5)enter('whistle');break;
        case 'whistle':if(age>=.5&&ready)enter('run');break;
        case 'run':return age>=.75&&ready&&near;
    }
    return false;
}

function message(c:Management) {
    const n=c.wall.length;
    switch(c.phase){
        case 'decision':return c.recall?'Sem vantagem · volta à falta':c.offside?'Impedimento · tiro indireto':
            c.kind==='penalty'?'Pênalti · árbitro aponta a marca':c.kind==='indirect'?'Tiro livre indireto':'Falta · árbitro indica o sentido';
        case 'review':return (c.reviewed?'VAR · ':'')+(c.reason??'Revisão');
        case 'card':return 'Cartão · '+c.card?.name;
        case 'treatment':return 'Jogo parado · atendimento';
        case 'mark':return c.name+' · aguarde o apito';
        case 'wall':return c.correcting?'Barreira adiantada · recue para 9,15 m':'Barreira com '+n+' · goleiro orienta';
        case 'check':return c.kind==='penalty'?'Pênalti · conferindo a linha e a área':'Ajustando a distância';
        case 'clear':return c.name+' · aguardando autorização';
        case 'whistle':return 'Apito · '+c.name+' autorizado';
        case 'run':return c.name+' parte para a cobrança';
        case 'quick':return 'Cobrança rápida · '+c.name;
        case 'released':return c.kind==='indirect'?'Indireto · aguarda outro toque':'Bola em jogo';
    }
}
export function fieldSignal(c:Management,time:number,period:Period):FieldSignal {
    return {kind:c.kind,phase:c.phase,side:c.side,age:time-c.since,spot:fieldPoint(c.spot,period),
        booked:c.booked?{...c.booked,at:fieldPoint(c.booked.at,period)}:undefined,
        taker:c.taker,keeper:c.keeper,controlled:c.controlled,offside:c.offside,
        card:c.phase==='card'?c.card:undefined,offender:c.offender,message:message(c),
        reason:c.reason,wall:c.wall.map(w=>({...w,at:fieldPoint(w.at,period)}))};
}
