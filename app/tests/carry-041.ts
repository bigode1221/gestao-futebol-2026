// Exercícios isolados com sementes fixas. Medimos só até o portador soltar ou perder a bola.
import assert from 'node:assert/strict';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { createLiveMatch } from '../src/engine/matchEngine';
import { orientSpatial } from '../src/engine/pitchOrientation';
import { playSpatialMinute, STEP } from '../src/engine/spatialMatch';
import { readCarry, carryTouch, type CarryPlan } from '../src/engine/carryReading';
import * as metrics from '../src/engine/carryMetrics';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fx=save.fixtures[0],home=save.clubs.find(c=>c.id===fx.homeClubId)!,away=save.clubs.find(c=>c.id===fx.awayClubId)!;
const scenarios=['livre','invertido','atrair','isolado','contrapé','cobertura','driblar menos','infiltração','cansado','atrás'] as const;
type Scenario=typeof scenarios[number];

function exercise(variant:Scenario,seed=1){
    const m=createLiveMatch(fx,home,away,{userClubId:home.id,showEngineAuditLog:true});
    // Isolar o drible contra o mesmo bloco médio do exercício original.
    // O treinador do Pantanal agora usa um bloco baixo por padrão.
    Object.assign(m.awayTactic.outOfPossession,{defensiveLine:'media',engagementBlock:'bloco_medio',pressingIntensity:'normal'});
    const z=m.spatial!,team=m.homeTactic,period=variant==='invertido'?2:1;
    m.minute=period===2?60:14;
    m.rngSeed=seed-m.minute*997;
    Object.assign(team.inPossession,{creativeFreedom:'equilibrado',passingDirectness:'normal',
        runPreference:'equilibrado',dribbling:variant==='driblar menos'?'menos':'normal',tempo:'normal',timeWasting:'nunca'});
    const player=(slot:number,side='home')=>z.agents.find(p=>p.side===side&&p.slot===slot)!;
    const q=player(6),r=player(10),back=player(5),o=player(3,'away');
    for(const a of z.agents)Object.assign(a,{x:a.side==='home'?2:99,y:3+a.slot*5,vx:0,vy:0});
    Object.assign(q,{x:48,y:24,vx:2});Object.assign(back,{x:44,y:36});
    const slot=team.slots.find(t=>t.playerId===q.id)!;
    slot.macroHint='MEI';slot.roleId='cm_box_to_box';slot.duty='apoiar';
    slot.individualInstruction=variant==='atrás'?'ficar_atras':'padrao';
    const p=m.homePlayers.find(p=>p.id===q.id)!;
    Object.assign(p.attributes,{drible:16,decisoes:15,primeiroToque:16,equilibrio:16,
        posicionamento:15,velocidade:17,acceleration:16,agilidade:16});
    m.homeStamina[q.id]=variant==='cansado'?25:98;
    if(['isolado','cobertura','driblar menos'].includes(variant))Object.assign(o,{x:52.1,y:24.6,vx:-1});
    if(variant==='cobertura')Object.assign(player(4,'away'),{x:54.2,y:22,vx:-1});
    if(variant==='contrapé')Object.assign(o,{x:53,y:24.7,vx:-.7,vy:-3.9});
    if(variant==='infiltração')Object.assign(r,{x:64,y:27,vx:4,vy:3});
    if(variant==='atrair')Object.assign(o,{x:60,y:25.5,vx:-2});
    z.lastSide='home';z.lastChange=-20;z.hold=3;
    z.ball={x:48.65,y:24,carrier:q.id,restart:null,restartSide:'home',flight:null,wait:0};
    orientSpatial(z,period);
    const initial=q.x;
    let choice='',end='',pct=0,progress=0,seconds=0,peak=0;
    let totals:ReturnType<typeof metrics.carrySummary>|undefined;
    const touches:number[]=[];
    const snapshot=structuredClone(m);
    playSpatialMinute(m,true,Array.from({length:18},(_,i)=>({frame:i+1,apply:s=>{
        if(totals)return s;
        const b=z.ball;
        if(!i){
            const table=s.auditEntries!.find(e=>e.actionTable)!;
            pct=table.actionTable!.find(k=>k.label==='Conduzir')?.pct??0;
            choice=b.carry?.kind??'passe';
            if(choice==='drible')assert(b.carry?.marker===o.id);
        }
        if(q.id===b.carrier){
            peak=Math.max(peak,Math.hypot(q.vx,q.vy));
            if(i)touches.push(Math.hypot(b.x-q.x,b.y-q.y));
        }else{
            seconds=(i+1)*STEP;
            progress=(q.x-initial)*(period===1?1:-1);
            end=b.flight?.target===back.id?'apoio':b.flight?.target===r.id?'atacante':b.carrier===o.id?'desarme':'outra saída';
            totals=metrics.carrySummary(z.telemetry,'home','MEI');
            assert.equal(totals.possessions,1);
            if(totals.carries){
                assert.equal(totals.carries,1);
                assert(Math.abs(totals.progress-progress)<1e-6);
                assert.equal(z.telemetry.carries!.players[q.id].metres,totals.metres);
                assert(totals.metres>=Math.abs(progress)-1e-6);
            }
            assert(!b.carry);
        }
        return s;
    }})));
    assert(totals,variant);
    if(variant==='livre'){
        assert(touches.length>=4 && Math.max(...touches)<1.1 && Math.max(...touches)-Math.min(...touches)>.25);
        assert.equal(totals.takeOns,0);
        assert(peak>5.2 && progress>=8 && totals.carries===1);
        assert.equal(end,'apoio');
        playSpatialMinute(snapshot,false);
        assert.deepEqual(snapshot.spatial!.telemetry.carries,z.telemetry.carries);
    }
    console.log([variant,period,choice,pct,end,seconds,progress.toFixed(2),totals.carries,totals.metres.toFixed(2),
        totals.progress.toFixed(2),totals.takeOns,totals.beaten,totals.losses].join(','));
    return {choice,pct,end,seconds,progress,peak,totals};
}
console.log('lance,tempo,escolha,peso_conduzir_pct,desfecho,segundos,avanço_total_m,conduções,metros_conduzidos,progressão_m,dribles_tentados,marcadores_superados,perdas');
// A escolha da finta também usa a sequência aleatória. Cobrir o drible
// bem-sucedido e o desarme na mesma posição, além do rival no contrapé.
const [open,reverse,draw,one,turn,double,less,run,tired,hold]=scenarios.map(v=>exercise(v,v==='contrapé'?2:1));
// A semente 38 agora pode acabar em passe. A 80 mantém o caso de perda
// por desarme após o primeiro toque, contra o mesmo marcador.
const tackled=exercise('isolado',80);
assert.equal(tackled.choice,'drible');
assert.equal(tackled.totals.takeOns,1);
assert.equal(tackled.totals.losses,1);
assert.equal(open.choice,'avanço');
assert.equal(reverse.choice,open.choice);
assert(Math.abs(reverse.progress-open.progress)<1e-6);
assert.equal(draw.choice,'avanço');
assert(draw.seconds<open.seconds && draw.progress>2 && draw.end==='apoio');
assert.equal(one.choice,'drible');
assert.equal(one.totals.takeOns,1);assert.equal(one.totals.beaten,1);assert.equal(one.totals.losses,0);
assert.equal(turn.totals.beaten,1);assert.equal(turn.totals.losses,0);
assert.equal(double.end,'apoio');assert.equal(double.totals.takeOns,0);
assert.equal(less.choice,'passe');assert(less.pct<one.pct);
assert.equal(run.end,'atacante');assert(run.seconds===STEP);
assert(tired.peak<open.peak && tired.progress<open.progress);
assert(hold.pct<open.pct && hold.choice==='passe');

// Testar a geometria sem sorteio, inclusive o risco do último defensor.
const base:Parameters<typeof readCarry>[0]={
    player:{x:48,y:24,vx:3,vy:0},sign:1,speed:6,drive:5,dribble:16,balance:16,decisions:15,energy:98,
    slot:{...home.tactic.slots[6],individualInstruction:'padrao',roleId:'cm_box_to_box',duty:'apoiar'},
    ip:{...home.tactic.inPossession,timeWasting:'nunca',dribbling:'normal'},opponents:[],friends:[],hasCover:true
};
const def={x:51.7,y:24.6,vx:0,vy:0,read:12,drive:4.6,unavailable:0,id:'2'};
const high=readCarry({...base,opponents:[def]});
assert.equal(high.kind,'drible');assert(high.target.y<24);
assert(high.weight>readCarry({...base,balance:5,dribble:8,opponents:[def]}).weight);
assert(high.weight<readCarry({...base,ip:{...base.ip,dribbling:'enfrentar'},opponents:[def]}).weight);
assert.equal(readCarry({...base,opponents:[{...def,unavailable:4}]}).kind,'avanço');
assert.notEqual(readCarry({...base,player:{...base.player,x:24},hasCover:false,opponents:[{...def,x:27.7}]}).kind,'drible');
const atLine=readCarry({...base,player:{...base.player,y:1},opponents:[{...def,y:1.4}]});
assert(atLine.target.y>=1);
const shield=readCarry({...base,opponents:[def,{...def,x:54,y:22,id:'3'}]});
assert.equal(shield.kind,'proteção');
const plan:CarryPlan={...shield,start:0,until:.5};
assert(carryTouch(base.player,plan,.25,def).x<base.player.x);

// O mesmo domínio pode ter vários toques. Uma sobra sem controle não abre
// nova posse nem atribui perda antes de sabermos quem recuperou.
const t={home:{possessionCount:0},away:{possessionCount:0}};
assert.equal(metrics.carrySummary(t,'home','DEF').perPossession,null);
metrics.startCarry(t,'home','4','DEF',plan);
metrics.advanceCarry(t,{x:12,y:10},{x:10,y:11},1,[]);
assert.equal(metrics.carrySummary(t,'home','DEF').metres,0);
metrics.release(t);
const dribble:CarryPlan={...high,start:0,until:1};
metrics.startCarry(t,'home','9','ATA',dribble);
metrics.advanceCarry(t,{x:30,y:3},{x:33,y:7},1,[]);
metrics.release(t,true);
metrics.control(t,'home','7');
assert.equal(metrics.carrySummary(t,'home','ATA').losses,0);
metrics.startCarry(t,'home','7','MEI',dribble);
metrics.release(t,true);
metrics.control(t,'away','2');
assert.equal(metrics.carrySummary(t,'home','MEI').losses,1);
metrics.interrupt(t,'home');
metrics.control(t,'home','4');
assert.deepEqual(metrics.carrySummary(t,'home','ATA').perPossession,{carries:.5,metres:2.5,progress:1.5,losses:0});
assert.equal(metrics.carrySummary(t,'home','DEF').shields,1);

// Em uma saída nos pés, a distância deve terminar no contato com o goleiro.
const m=createLiveMatch(fx,home,away,{userClubId:home.id,showEngineAuditLog:true});
const z=m.spatial!,a=z.agents.find(a=>a.side==='home'&&a.slot===10)!,g=z.agents.find(a=>a.side==='away'&&a.slot===0)!;
m.minute=30;
for(const p of z.agents)Object.assign(p,{x:50,y:3+p.slot*5,vx:0,vy:0});
Object.assign(a,{x:91,y:34,vx:5});Object.assign(g,{x:92.43,y:34,vx:-3});
const breakaway={kind:'avanço' as const,target:{x:100,y:34},sprint:true,start:z.time-.5,until:z.time+1};
z.ball={x:91.65,y:34,carrier:a.id,flight:null,restart:null,restartSide:'home',wait:0,carry:breakaway};
z.lastSide='home';z.lastChange=-20;z.hold=2;
metrics.startCarry(z.telemetry,'home',a.id,'ATA',breakaway);
metrics.advanceCarry(z.telemetry,{x:88,y:34},a,1,z.agents);
playSpatialMinute(m,true,[{frame:1,apply:s=>{
    const observed=metrics.carrySummary(z.telemetry,'home','ATA');
    assert(z.ball.inHands && z.ball.carrier===g.id && a.x>91 && a.x<92);
    assert(Math.abs(observed.metres-(a.x-88))<1e-6);
    assert.equal(observed.losses,1);
    return s;
}}]);
