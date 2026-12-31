import type {Player, TacticSlot} from './types';
import type {Point} from './boxPlay';

export type Foot=1|-1;
export type ForceSide='auto'|'weak'|'inside'|'line';
export type Work='passe'|'domínio'|'drible'|'chute'|'cruzamento'|'bote'|'corte';
export type Feet=Pick<Player,'preferredFoot'|'weakFoot'>;
type Body=Point & {vx:number;vy:number; facing?:number;planted?:{foot:Foot;until:number}};
export const otherFoot=(f:Foot):Foot=>f===1?-1:1;
export const footName=(f:Foot)=>f===1?'direita':'esquerda';
export const dominant=(p:Feet):Foot|0=>p.preferredFoot==='Ambidestro'?0:p.preferredFoot==='Esquerdo'?-1:1;
const clamp=(v:number,min=-1,max=1)=>Math.max(min,Math.min(max,v));
export const gapFor=(p:Feet,f:Foot)=>!dominant(p)||dominant(p)===f?0:clamp((20-(p.weakFoot??11))/19,0);
export const direction=(a:Body,sign:number)=>a.facing??(Math.hypot(a.vx,a.vy)>.7?Math.atan2(a.vy,a.vx):sign===1?0:Math.PI);
export function bodyTurn(a:Body,sign:number,look:Point,tracking:boolean,dt:number){
    const yaw=direction(a,sign);
    const speed=Math.hypot(a.vx,a.vy);
    const desired=tracking?Math.atan2(look.y-a.y,look.x-a.x):speed>.7?Math.atan2(a.vy,a.vx):yaw;
    const delta=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
    const limit=dt*(speed>5?3.6:6);
    const next=yaw+clamp(delta,-limit,limit);
    a.facing=Math.atan2(Math.sin(next),Math.cos(next));
}
// A perna carregada varia com a passada. Perna anatômica é independente da câmera.
export function support(a:Body,p:Feet,sign:number,time:number):Foot|0{
    const speed=Math.hypot(a.vx,a.vy);
    if(a.planted&&a.planted.until>=time)return a.planted.foot;
    if(speed<.8)return 0;
    const yaw=direction(a,sign), lateral=a.vy*Math.cos(yaw)-a.vx*Math.sin(yaw);
    if(Math.abs(lateral)>1.6)return lateral>0?1:-1;
    const base=dominant(p)|| (Math.abs(lateral)>.05?(lateral>0?1:-1):0);
    return !base?0:Math.floor(time*3)%2?base:otherFoot(base);
}
export interface Contact {
    foot:Foot; support:Foot; cost:number; delay:number; lateral:number;
    surface:'interna'|'externa'|'peito'|'ponta';
}
type Choice={actor:Body;player:Feet;sign:number;ball:Point;target:Point;time:number;kind:Work;
    pressure?:number;rest?:boolean;incoming?:Point;plant?:Foot|0; awayFrom?:Point};
export function chooseContact(v:Choice):Contact{
    const {actor:a,player:p,sign,ball:b,target:t,kind}=v;
    const shot=kind==='chute',take=kind==='bote'||kind==='corte',carry=kind==='drible';
    const yaw=direction(a,sign),x=Math.cos(yaw),y=Math.sin(yaw);
    const side=(pt:Point)=>x*(pt.y-a.y)-y*(pt.x-a.x);
    const dx=t.x-b.x,dy=t.y-b.y,len=Math.hypot(dx,dy)||1;
    const turn=clamp((x*dy-y*dx)/len),back=clamp(-(x*dx+y*dy)/len,0);
    const inSide=v.incoming?(y*v.incoming.x-x*v.incoming.y)/(Math.hypot(v.incoming.x,v.incoming.y)||1):0;
    const lateral=clamp(side(b)/.45+.46*inSide);
    const plant=v.plant??support(a,p,sign,v.time);
    const pressure=clamp(1-(v.pressure??5)/4,0);
    const far=v.awayFrom?clamp(-side(v.awayFrom)/1.2):0;
    const pref=dominant(p);
    const goalSide=clamp((b.y-34)*sign/6);
    // O chute cruzado favorece abrir o quadril. No passe, o pé próximo
    // permite soltar na linha. A posição real da bola prevalece sobre ambos.
    const route=shot?-.29*goalSide+.23*turn:carry?.51*turn:kind==='cruzamento'?.38*goalSide:.39*turn;
    const bias=v.rest?0:clamp(lateral+(take?0:route+far*.38));
    const hard=shot?.55+.45*clamp(len/24,0):kind==='cruzamento'?.87:take?.28:carry?.4:clamp((len-8)/34,0)*.6;
    const timeFor=(f:Foot)=>v.rest?0:Math.max(0,-lateral*f)*(take?.145:.12)+(plant===f?(take?.108:.065):0)+back*.045;
    const value=(f:Foot)=>bias*f*.41-timeFor(f)*(take?4:1.9+pressure)
        -gapFor(p,f)*(take?.08:.32+.34*hard)+(pref===f?(v.rest?2:.075):0);
    const delta=value(1)-value(-1);
    const foot:Foot=Math.abs(delta)<1e-7?(pref||((v.rest?goalSide:turn)<0?-1:1)):delta>0?1:-1;
    const delay=timeFor(foot);
    const outside=foot*turn>.42&&!v.rest;
    const cost=gapFor(p,foot)*clamp(hard+.24*pressure+.12*back,0);
    return {foot,support:otherFoot(foot),cost,delay,lateral,
        surface:take?'ponta':outside?'externa':shot&&len>19?'peito':'interna'};
}
export function describe(c:Contact){
    return footName(c.foot)+' · '+c.surface+' · apoio '+footName(c.support)+(c.cost>0?' · pé menos hábil':'');
}
export function pressOffset(mode:ForceSide,runner:Feet,attackSign:number,y:number,cover:boolean,nearGoal:boolean){
    const outside=y<34?-1:1;
    const protect=-outside;
    const preferred=dominant(runner);
    const desired=mode==='inside'?protect:mode==='line'?outside:mode==='weak'&&preferred?preferred*attackSign:0;
    if(!desired)return mode==='weak'?protect:0;
    return desired===outside&&(nearGoal||!cover)?protect:desired;
}
export type FootRow={
    zones?:[number,number][]; side:'home'|'away'; uses:Record<Work,[number,number]>; accurate:[number,number];
    passes:[number,number];shotsXg:[number,number];adjustments:number;seconds:number;
    goals:[number,number]; assists:[number,number];wins:number;lost:number;recovered:number;
    routes:[number,number]; pressed:number;failed:number; forced:number;
};
export type FootReport=Record<string,FootRow>;
export function newRow(side:FootRow['side']):FootRow{
    return {side,uses:{passe:[0,0],domínio:[0,0],chute:[0,0],drible:[0,0],cruzamento:[0,0],bote:[0,0],corte:[0,0]},
        accurate:[0,0],passes:[0,0],shotsXg:[0,0],goals:[0,0],assists:[0,0],routes:[0,0],
        adjustments:0,seconds:0,wins:0,lost:0,recovered:0,pressed:0,failed:0,forced:0};
}
export const idx=(f:Foot)=>f===1?1:0;
export function penaltyFoot(p:Feet,history?:FootRow):Foot{
    return dominant(p)||((history?.uses.chute[0]??0)>(history?.uses.chute[1]??0)?-1:1);
}
export function fitAdvice(p:Feet,slot:TacticSlot){
    const wing=slot.x<50?-1:slot.x>50?1:0;
    if(!dominant(p))return 'Pode executar dos dois lados. Observe o espaço e a perna de apoio.';
    if(!wing)return 'Receber de perfil para soltar com a '+footName(dominant(p) as Foot)+'.';
    const inverted=slot.roleId==='wg_inverted'||slot.roleId==='ifb_inverted';
    if(wing===dominant(p))return inverted?'Pode entrar pelo meio, mas a linha favorece o pé forte.':'Passe na linha e cruzamento em corrida pelo pé forte.';
    return inverted?'Diagonal para dentro pelo pé forte. Peça cobertura na linha.':'A diagonal favorece o pé forte. Na linha, pode precisar de um ajuste.';
}
export function developFoot(p:Player){
    if(p.preferredFoot==='Ambidestro'||(p.weakFoot??11)>=20)return;
    p.footPractice=(p.footPractice??0)+1;
    const need=3+Math.floor((p.weakFoot??11)/4);
    if(p.footPractice>=need){ p.weakFoot=(p.weakFoot??11)+1; p.footPractice=0; }
}
export const nextFootLevel=(p:Player)=>p.preferredFoot==='Ambidestro'||(p.weakFoot??11)>=20?'Domínio bilateral':(p.footPractice??0)+'/'+(3+Math.floor((p.weakFoot??11)/4))+' sessões para evoluir';

// Corrige a saída em meia volta do arco para conservar o alvo no fim da corda.
export function bendKick(ball:{vx:number;vy:number;bend?:number},length:number,pick:Contact,angle:number){
    if(length<1)return;
    const turn=angle*pick.foot*(pick.surface==='externa'?1:-1);
    const c=Math.cos(turn*.5),s=Math.sin(turn*.5),{vx,vy}=ball;
    ball.vx=vx*c+vy*s; ball.vy=vy*c-vx*s;
    ball.bend=2*s/length;
}

// Distribuição do cadastro inicial em um único sorteio para geradores de uma chamada.
export const generateFoot=(v:number):Player['preferredFoot']=>v<.24?'Esquerdo':v<.924?'Direito':'Ambidestro';
export const trainingNames={
    pe_passe:'Pé secundário · domínio e passe',pe_saida:'Pé secundário · saída sob pressão',
    pe_chute:'Pé secundário · chute de primeira',pe_cruzamento:'Pé secundário · cruzamento',
    pe_bote:'Pé secundário · desarme',pe_goleiro:'Pé secundário · reposição'
};
export function routeTip(feet:FootReport|undefined,players:Player[]){
    if(!feet)return;
    let best='',count=0;
    for(const p of players){
        const r=feet[p.id];if(!r)continue;
        const [l,d]=r.routes,m=Math.max(l,d);
        if(l+d<4||m<=count||m/(l+d)<.7)continue;
        count=m;best=p.name+' saiu pela '+(l>d?'esquerda':'direita')+' em '+m+' de '+(l+d)+' dribles com saída lateral. Cubra esse lado sem abrir o centro.';
    }
    return best||undefined;
}
export function footScout(p:Feet,full:boolean){
    return (dominant(p)===0?'Ambidestro':(dominant(p)===1?'Destro':'Canhoto')+
        (full?' · outro pé '+(p.weakFoot??11)+'/20':''));
}
