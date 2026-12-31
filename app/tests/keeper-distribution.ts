// Exercícios isolados. Não avançar a rodada nem simular partidas completas.
import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch} from '../src/engine/matchEngine';
import {playSpatialMinute} from '../src/engine/spatialMatch';
import {orientSpatial} from '../src/engine/pitchOrientation';
import {migrateSave} from '../src/engine/storage';
import {transitionManagerToClub} from '../src/engine/careerMemory';
import {createDefaultTactic} from '../src/engine/formations';
import type {TeamTactic} from '../src/engine/types';

type Order=TeamTactic['inTransition']['gkDistribution'];
const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fx=save.fixtures[0],home=save.clubs.find(c=>c.id===fx.homeClubId)!,away=save.clubs.find(c=>c.id===fx.awayClubId)!;
const orders=new Set<Order>();
for(const c of save.clubs){
    const t=c.tactic,style=c.manager.style;
    orders.add(t.inTransition.gkDistribution);
    assert.deepEqual(t.inTransition,c.savedTactics![0].inTransition);
    if(style==='Gegenpress'){
        assert(t.outOfPossession.preventShortGK);
        assert.equal(t.outOfPossession.engagementBlock,'bloco_alto');
    }
    if(style==='Posse de Bola')assert.equal(t.inPossession.passingDirectness,'curto');
    if(style==='Retranca Organizada'){
        assert.equal(t.inTransition.gkDistribution,'longo');
        assert.equal(t.outOfPossession.engagementBlock,'bloco_baixo');
    }
}
assert.equal(orders.size,5);
const old=structuredClone(save);
const user=old.clubs.find(c=>c.id===old.userClubId)!;
const rival=old.clubs.find(c=>c.id===away.id)!;
for(const club of [user,rival]){
    const t=createDefaultTactic(club.tactic.formation,club.players,club.tactic.name);
    t.inTransition.gkDistribution='curto_zagueiros';
    club.tactic=t;
    club.savedTactics![0]=structuredClone(t);
}
const custom=old.clubs.find(c=>c.manager.style==='Gegenpress')!;
custom.tactic.inTransition.gkDistribution='laterais';
const migrated=migrateSave(old);
assert.deepEqual(migrated.clubs.find(c=>c.id===user.id)!.tactic,user.tactic);
assert.deepEqual(migrated.clubs.find(c=>c.id===custom.id)!.tactic,custom.tactic);
const opponent=migrated.clubs.find(c=>c.id===rival.id)!;
assert.equal(opponent.tactic.inTransition.gkDistribution,'longo');
assert.deepEqual(opponent.tactic.inTransition,opponent.savedTactics![0].inTransition);
assert.equal(rival.tactic.inTransition.gkDistribution,'curto_zagueiros');
assert.deepEqual(migrateSave(migrated).clubs.map(c=>c.tactic),migrated.clubs.map(c=>c.tactic));
user.assistant.stars=4;
user.assistant.specialty='Defesa';
const takeover=transitionManagerToClub(old,away.id,{bringAssistant:false}).save;
const former=takeover.clubs.find(c=>c.id===user.id)!;
assert.equal(former.manager.style,'Retranca Organizada');
assert.equal(former.tactic.inTransition.gkDistribution,'longo');
assert.deepEqual(former.savedTactics,user.savedTactics);

console.log('ordem,pressão,origem,tempo,alvo,tipo,impulso_vertical,leitura');
type Pressure='livre'|'esq'|'dir'|'ambos'|'lateral'|'recuo'|'corrida'|'sem pivô'|'sem apoio';
function test(order:Order,press:Pressure,mode:'meta'|'mão'|'pés'='meta',period:1|2=1){
    const m=createLiveMatch(fx,home,away,{userClubId:home.id,showEngineAuditLog:true}),z=m.spatial!;
    m.minute=period===1?18:58;
    m.rngSeed=7-m.minute*997;
    m.homeTactic.inTransition.gkDistribution=order;
    m.awayTactic.outOfPossession.preventShortGK=false;
    const team=z.agents.filter(a=>a.side==='home');
    const opp=z.agents.filter(a=>a.side==='away');
    const g=team[0],left=team[2],right=team[3],pivot=team.find(a=>m.homeTactic.slots[a.slot].roleId.startsWith('st_'))!;
    for(const a of z.agents)Object.assign(a,{x:(a.side==='home'?82:95)+a.slot*.35,y:4+a.slot*5.9,vx:0,vy:0});
    const place=(p:typeof g,x:number,y:number,vx=0)=>Object.assign(p,{x,y,vx});
    place(g,5,34);
    place(left,14.5,22.5);
    place(right,14.5,45.5);
    if(press!=='sem pivô' && press!=='sem apoio')place(pivot,52,34);
    if(['esq','ambos','lateral','sem apoio'].includes(press))place(opp[8],16.9,22.5);
    if(['dir','ambos','lateral','sem apoio'].includes(press))place(opp[9],16.9,45.5);
    if(press==='lateral')place(team[1],22,7);
    if(press==='corrida'||press==='recuo'){
        const vx=press==='corrida'?-6:5;
        place(opp[8],22.4,22.5,vx);
        place(opp[9],22.4,45.5,vx);
    }
    z.ball={x:5.5,y:34,carrier:mode==='meta'?null:g.id,flight:null,wait:0,restart:mode==='meta'?'goal_kick':null,
        restartSide:'home',inHands:mode==='mão',goalKickRun:mode==='meta'?g.id:undefined};
    z.hold=2;z.lastSide='home';z.lastChange=-20;
    orientSpatial(z,period);
    playSpatialMinute(m,true);
    const frame=m.microSteps[1],line=m.auditEntries!.find(a=>a.outcome==='alvo escolhido'||a.outcome==='Corte')!;
    assert(frame.ballFlight && frame.ballMotion && line.rule);
    assert.equal(!!frame.goalKick,mode==='meta');
    const target=line.targetId===left.id?'esquerda':line.targetId===right.id?'direita':line.targetId===pivot.id?'pivô':
        line.targetId===team[1].id?'lateral':'corte';
    const type=frame.goalKick?.type??(frame.ballMotion.vz>6?'longo':'curto');
    if(type==='longo')assert(frame.ballMotion.vz>6);
    console.log([order,press,mode,period,target,type,frame.ballMotion.vz.toFixed(1),line.rule].join(','));
    return {target,type};
}
assert.equal(test('adaptativa','livre').type,'curto');
assert.equal(test('adaptativa','esq').target,'direita');
assert.equal(test('adaptativa','dir').target,'esquerda');
assert.deepEqual(test('adaptativa','ambos'),{type:'longo',target:'pivô'});
assert.deepEqual(test('adaptativa','lateral'),{type:'elevado',target:'lateral'});
assert.equal(test('adaptativa','recuo').type,'curto');
assert.equal(test('adaptativa','corrida').type,'longo');
assert.equal(test('longo','livre').target,'pivô');
assert.equal(test('longo','sem pivô').type,'curto');
assert.equal(test('curto_zagueiros','ambos','meta',2).type,'longo');
assert.deepEqual(test('curto_zagueiros','sem apoio'),{type:'longo',target:'corte'});
for(const mode of ['mão','pés'] as const){
    assert.equal(test('curto_zagueiros','livre',mode).type,'curto');
    assert.equal(test('curto_zagueiros','ambos',mode).target,'pivô');
}

// Sem posicionar os atletas manualmente, conferir o efeito da ordem adversária.
function automatic(press:boolean){
    const m=createLiveMatch(fx,home,away,{userClubId:home.id}),z=m.spatial!;
    m.minute=17;m.rngSeed=7-m.minute*997;
    z.ball={x:5.5,y:34,flight:null,wait:1,carrier:null,restart:'goal_kick',restartSide:'home'};
    Object.assign(m.awayTactic.outOfPossession,{preventShortGK:press,pressingIntensity:'alta'});
    playSpatialMinute(m,true);
    const frame=m.microSteps.find(f=>f.goalKick)!;
    const front=frame.dots.filter(a=>a.team==='away').sort((a,b)=>a.x-b.x).slice(0,2);
    if(press){
        assert(front.every(a=>a.x*1.05>=16.5 && a.x*1.05<20));
        assert(front[0].y<50 && front[1].y>50 || front[0].y>50 && front[1].y<50);
    }
    return frame.goalKick!.type;
}
assert.equal(automatic(false),'curto');
assert.notEqual(automatic(true),'curto');
