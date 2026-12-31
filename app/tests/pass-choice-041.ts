// Exercícios isolados. Mesmo portador, mesma tática e mesma sequência de dados.
import assert from 'node:assert/strict';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { createLiveMatch } from '../src/engine/matchEngine';
import { orientSpatial, type Period } from '../src/engine/pitchOrientation';
import { playSpatialMinute } from '../src/engine/spatialMatch';
import { leadPoint, readPass } from '../src/engine/passReading';
import { rollingDrag } from '../src/engine/stadiumStories';
import { groundPassSpeed, travelBall } from '../src/engine/ballPhysics';

const dryDrag=rollingDrag(0,false);
const surface={drag:dryDrag,wet:false};
const ball={x:50,y:34}, receiver={
    id:'9',x:64,y:34,vx:0,vy:0,pivot:false,aerial:false,touch:15,strength:16,
    balance:16,speed:7,drive:5
};
const defender={id:'4',x:65.05,y:34,vx:0,vy:0,anticipation:14,drive:4,reach:1.94,strength:14,unavailable:0};
type Input=Parameters<typeof readPass>[0];
function scan(r:Partial<typeof receiver>,markers:Input['markers'],patch:Partial<Input>={}){
    const target={...receiver,...r};
    const aim=leadPoint(ball,target,surface.drag,dryDrag);
    return readPass({ball,aim,receiver:target,markers,support:[],sign:1,through:false,
        height:0,cross:false,thrown:false,dryDrag,surface,...patch});
}
const run={vx:4,vy:-4.5};
assert.equal(scan({},[]).kind,'livre');
assert.equal(scan({},[defender]).kind,'marcado');
assert.equal(scan({},[{...defender,x:64,y:35.1}]).reject,true);
assert.equal(scan({},[defender,{...defender,id:'5',x:64,y:35.2}]).kind,'cercado');
assert.equal(scan({pivot:true},[defender]).kind,'pivô');
assert.equal(scan({pivot:true,touch:5,balance:5},[defender]).reject,true);
assert.equal(scan({pivot:true},[{...defender,x:62.8}]).reject,true);
assert.equal(scan(run,[defender]).kind,'infiltração');
assert.equal(scan(run,[{...defender,...run,marking:'9'}]).reject,true);
assert.equal(scan({vx:-3.6},[defender]).kind,'tabela');
assert.equal(scan({},[{...defender,x:57,y:31,vy:5.4}]).kind,'interceptável');
assert.equal(scan({},[{...defender,x:57,y:31,vy:-5.4}]).kind,'livre');
assert.equal(scan({},[{...defender,x:57,y:34,unavailable:2}]).kind,'livre');
assert.equal(scan({},[{...defender,x:57,y:34}],{height:2,cross:true}).reject,false);
assert.equal(scan({},[],{through:true,aim:{x:78,y:34}}).kind,'fora de alcance');
const wet={drag:rollingDrag(0,true),wet:true};
for(const pitch of [surface,wet]){
    const result=scan({},[],{surface:pitch});
    const v=groundPassSpeed(14,dryDrag);
    const pass=travelBall({vx:v,vy:0,z:0,vz:0},pitch,result.seconds);
    assert(Math.abs(pass.dx-14)<1e-6);
}
assert(scan({},[],{surface:wet}).seconds>scan({},[]).seconds);

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fx=save.fixtures[0],home=save.clubs.find(c=>c.id===fx.homeClubId)!,away=save.clubs.find(c=>c.id===fx.awayClubId)!;
const cases=['parado','corrida','acompanhado','livre','corte','pivô','sem apoio','proteção','tabela'] as const;
function exercise(variant:typeof cases[number],period:Period){
    const m=createLiveMatch(fx,home,away,{userClubId:home.id,showEngineAuditLog:true});
    const z=m.spatial!,team=m.homeTactic;
    m.minute=period===1?14:60;
    m.rngSeed=7-m.minute*997;
    team.inPossession.creativeFreedom='disciplinado';
    team.inPossession.passingDirectness='direto';
    team.inPossession.runPreference='profundidade';
    const player=(slot:number,side='home')=>z.agents.find(p=>p.side===side&&p.slot===slot)!;
    const q=player(6),r=player(10),back=player(5),o=player(3,'away');
    for(const a of z.agents)Object.assign(a,{x:a.side==='home'?2:99,y:3+a.slot*5,vx:0,vy:0});
    Object.assign(q,{x:70,y:34});Object.assign(r,{x:85,y:34});Object.assign(o,{x:86.1,y:34.2});
    const noSupport=variant==='sem apoio'||variant==='proteção';
    if(!noSupport)Object.assign(back,{x:61,y:28});
    if(variant==='proteção')Object.assign(player(7,'away'),{x:71,y:37.05});
    if(variant==='pivô'){
        const slot=team.slots.find(t=>t.playerId===r.id)!;
        slot.roleId='st_target';slot.duty='atacar';
    }
    const athlete=m.homePlayers.find(p=>p.id===r.id)!;
    Object.assign(athlete.attributes,{forca:variant==='pivô'?19:9,primeiroToque:16,equilibrio:16,
        posicionamento:17,velocidade:18,acceleration:17,antecipacao:16});
    if(variant==='livre')o.y=48;
    if(variant==='tabela')r.vx=-4.4;
    if(variant==='corrida'||variant==='acompanhado')Object.assign(r,{vx:4,vy:-5});
    if(variant==='acompanhado')Object.assign(o,{vx:4,vy:-5});
    if(variant==='corte')Object.assign(o,{x:79,y:31,vx:0,vy:5});
    z.lastSide='home';z.lastChange=-20;z.hold=3;
    z.ball={x:70.65,y:34,carrier:q.id,restart:null,restartSide:'home',flight:null,wait:0};
    orientSpatial(z,period);
    const expectsSupport=['parado','acompanhado','corte'].includes(variant);
    const target=expectsSupport?back.id:r.id;
    let label='',choice='',x=0,y=0;
    playSpatialMinute(m,true,[{frame:1,apply:s=>{
        const f=z.ball.flight;
        if(noSupport){
            assert(!f && z.ball.carrier===q.id);
            assert.equal(s.passTrailKind,'dribble');
            choice=s.phaseLabel.includes('protege')?'proteção':'condução';
            assert.equal(choice,variant==='proteção'?'proteção':'condução');
            if(variant==='proteção')assert(z.ball.adjustment && z.ball.adjustment.target.y<q.y);
        }else{
            assert(f?.destination && f.from===q.id && !f.offside,variant);
            assert.equal(f.target,target,variant);
            choice=expectsSupport?'apoio':'atacante';
            x=f.destination.x;y=f.destination.y;
            label=s.auditEntries!.find(e=>e.outcome==='alvo escolhido')!.rule!;
            if(variant==='corrida'){
                assert(f.through && label.includes('infiltração'));
                assert((x-r.x)*(period===1?1:-1)>2);
            }
            if(variant==='tabela')assert(label.includes('tabela'));
            if(variant==='pivô')assert(label.includes('pivô'));
        }
        return s;
    }}]);
    const touch=noSupport?undefined:m.microSteps.slice(2,11).find(f=>f.ballCarrierId===target||f.strike?.id===target);
    if(!noSupport)assert(touch,variant+' sem recepção');
    const next=touch?.strike?'finalização imediata':touch?'domínio':'posse mantida';
    console.log([variant,period,choice,x?x.toFixed(2):'',y?y.toFixed(2):'',next,label].join(','));
}
console.log('lance,tempo,escolha,mira_x_m,mira_y_m,continuação,leitura');
for(const variant of cases)exercise(variant,1);
for(const variant of ['corrida','acompanhado'] as const)exercise(variant,2);
