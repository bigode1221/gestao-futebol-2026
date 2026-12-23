import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch} from '../src/engine/matchEngine';
import {attackingProfile, initSpatial, playSpatialMinute} from '../src/engine/spatialMatch';
import {phaseAnchor} from '../src/engine/tacticalShape';

const save=createNewGameSave({managerName:'Tática',managerNationality:'Brasil',userClubId:''});
const fixture=save.fixtures[0];
const home=save.clubs.find(c=>c.id===fixture.homeClubId)!;
const away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
const tactic=structuredClone(home.tactic);
tactic.mentality='equilibrada';
const centre=tactic.slots.find(s=>s.roleId.startsWith('cb_'))!;
const forward=tactic.slots.find(s=>s.roleId.startsWith('st_'))!;
const player=structuredClone(home.players.find(p=>p.id===forward.playerId)!);
const at=(slot:typeof centre,x=50)=>phaseAnchor(slot,tactic,'sem_bola',{x,y:50}).x*1.05;
tactic.outOfPossession.defensiveLine='media';
tactic.outOfPossession.engagementBlock='bloco_medio';
assert(at(centre)>32 && at(centre)<37);
assert(at(forward)-at(centre)>23 && at(forward)-at(centre)<30);
assert(at(centre,30)<at(centre) && at(centre,30)>15);
const back=at(centre);
tactic.outOfPossession.defensiveLine='alta';
assert(at(centre)>back);
tactic.outOfPossession.defensiveLine='baixa';
assert(at(centre)<back);
forward.roleId='st_target';
forward.individualInstruction='padrao';
Object.assign(player.attributes,{forca:8,equilibrio:9,impulsao:9,cabeceio:8,velocidade:10,acceleration:9,posicionamento:16,antecipacao:16});
assert.deepEqual(attackingProfile(player,forward),{pivot:false,aerial:false,run:0});
Object.assign(player.attributes,{forca:18,equilibrio:16,impulsao:17,cabeceio:17});
assert.deepEqual(attackingProfile(player,forward),{pivot:true,aerial:true,run:0});
Object.assign(player.attributes,{forca:10,velocidade:18,acceleration:17});
assert(attackingProfile(player,forward).run>0 && !attackingProfile(player,forward).pivot);
forward.roleId='st_false9';
assert.equal(attackingProfile(player,forward).run,0);
forward.roleId='st_pressing';
forward.individualInstruction='ficar_atras';
assert.equal(attackingProfile(player,forward).run,0);

for (const side of ['home','away'] as const) {
    const x=(m:number)=>side==='home'?m:105-m;
    const setup=()=>{
        const m=createLiveMatch(fixture,structuredClone(home),structuredClone(away),{userClubId:save.userClubId});
        const z=m.spatial=initSpatial(m);
        const team=side==='home'?m.homeTactic:m.awayTactic;
        const slots=team.slots;
        const attacker=z.agents.find(a=>a.id===slots.find(s=>s.roleId.startsWith('st_'))!.playerId)!;
        const passer=z.agents.find(a=>a.id===slots.find(s=>s.macroHint==='MEI')!.playerId)!;
        const opponents=z.agents.filter(a=>a.side!==side);
        z.lastSide=side;
        for(const a of z.agents) Object.assign(a,{x:x(a.side===side?32:69), y:4+a.slot*5.5});
        Object.assign(opponents[0],{x:x(102),y:34});
        Object.assign(opponents[2],{x:x(78),y:22});
        Object.assign(passer,{x:x(62),y:36});
        Object.assign(attacker,{x:x(76),y:34});
        z.ball={...z.ball,carrier:passer.id,x:passer.x,y:passer.y,restart:null};
        return {m,z,team,attacker,passer,opponents};
    };
    {
        const {m,z,attacker,opponents}=setup();
        Object.assign(attacker,{x:x(93),y:42});
        Object.assign(opponents[2],{x:x(95),y:40});
        z.ball={...z.ball,carrier:attacker.id,x:attacker.x,y:42};
        playSpatialMinute(m,true);
        const release=m.microSteps.findIndex(s=>s.ballFlight);
        assert(release>0 && release<=5,'Chute ou passe em até 1,25 s');
        for (const f of m.microSteps.slice(1,release+1))
            assert(f.dots.find(p=>p.playerId===attacker.id)!.y*.68<=42.1,'Não abrir para a bandeirinha');
    }
    {
        // Um companheiro que estava adiantado recolhe um desvio, mesmo sem ser o alvo.
        const {m,z,attacker,passer,opponents}=setup();
        Object.assign(attacker,{x:x(81),y:34});
        Object.assign(opponents[2],{x:x(88),y:29});
        z.ball={...z.ball,carrier:null,x:x(79),y:34,flight:{
            side,kind:'pass',target:null,from:passer.id,origin:{x:x(62),y:34},
            vx:side==='home'?15:-15,vy:0,z:0,vz:0,age:1,offside:false,beyondAtKick:[attacker.id],
        }};
        playSpatialMinute(m,true);
        assert(m.microSteps[1].ballRestart);
        assert(m.events.some(e=>e.text==='Impedimento' && e.playerId===attacker.id));
    }
    for (const has of [true,false]) {
        const {m,z,attacker,opponents}=setup();
        Object.assign(attacker,{x:x(90),y:31});
        if (!has) {
            const rival=opponents[6];
            z.ball={...z.ball,carrier:rival.id,x:rival.x,y:rival.y};
            z.lastSide=rival.side;
        }
        playSpatialMinute(m,true);
        const p=m.microSteps[3].dots.find(o=>o.playerId===attacker.id)!;
        assert(x(p.x*1.05)<89.5,'Voltar para receber em condição legal');
    }
    {
        const {m,z,team,attacker,passer}=setup();
        const p=(side==='home'?m.homePlayers:m.awayPlayers).find(o=>o.id===attacker.id)!;
        Object.assign(p.attributes,{velocidade:19,acceleration:19,posicionamento:18,antecipacao:18});
        team.inPossession.runPreference='profundidade';
        team.inPossession.creativeFreedom='disciplinado';
        const slot=team.slots.find(o=>o.playerId===attacker.id)!;
        slot.roleId='st_pressing';
        slot.individualInstruction='padrao';
        z.hold=3;
        const touches:string[]=[];
        playSpatialMinute(m,true,[{frame:1,apply:state=>{
            const flight=state.spatial!.ball.flight!;
            assert.equal(flight.from,passer.id);
            assert.equal(flight.target,attacker.id);
            assert(flight.through && x(flight.destination!.x)>78 && !flight.offside);
            touches.push(flight.target!);
            return state;
        }}]);
        assert.equal(touches.length,1);
        assert(m.microSteps.slice(2,12).some(f=>f.ballCarrierId===attacker.id &&
            x(f.dots.find(p=>p.playerId===attacker.id)!.x*1.05)>78),'Receber nas costas da zaga');
    }
}
console.log('OK · linhas, perfis, decisões na área, recomposição e infiltração nas duas direções');
