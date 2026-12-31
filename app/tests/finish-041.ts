// Uma mesma escolha inicial para todas as variações. Só observamos o primeiro toque.
import assert from 'node:assert/strict';
import {finishWindow} from '../src/engine/boxPlay';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch} from '../src/engine/matchEngine';
import {playSpatialMinute} from '../src/engine/spatialMatch';
import {orientSpatial} from '../src/engine/pitchOrientation';
const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fx=save.fixtures[0],club=(id:string)=>save.clubs.find(c=>c.id===id)!;
type Pos=[number,number,number?,number?];
type Case=[string,Pos,Pos,Pos,Pos?];
const cases:Case[]=[
 ['frontal',[12,0],[2,0],[13,6]],
 ['entrada',[16.3,0],[2,0],[17,6]],
 ['aberto',[17.6,1],[20,5],[18,-6]],
 ['ombro',[13,0],[1.5,0],[14,-7],[14.45,.5]],
 ['diagonal',[12.3,6.2],[2,0],[13,12]],
 ['saída',[10,1],[7.2,0,1.8],[11,7]],
 ['meia-lua',[17.5,0],[8,1,3],[18,-5]],
 ['curto',[8,0],[5.5,0],[8.7,4.3]],
 ['companheiro',[8,5],[5.6,5],[8.6,-1.5]],
 ['mesmo nível',[8,2],[5.6,2],[8.6,-2.5]],
 ['bloqueio',[11,0],[1.5,0],[11.8,-6],[6.8,0]],
 ['ângulo',[2,10],[1,4],[9,0]],
 ['corte',[8,5],[5.6,5],[8.6,-1.5],[8.2,1.7]],
 ['impedido',[8,5],[5.6,5],[4,-1.5]],
 ['abafada',[6,0],[5.6,0],[7,6]],
 ['gol vazio',[6,0],[9,2],[7,-4]],
];
function drill([name,ball,keeper,support,marker]:Case,side:'home'|'away',period:1|2){
 const m=createLiveMatch(fx,club(fx.homeClubId),club(fx.awayClubId),{userClubId:fx.homeClubId,showEngineAuditLog:true});
 const z=m.spatial!,home=side==='home',sign=home?1:-1;
 const player=(n:number,ours=true)=>z.agents.find(a=>a.slot===n&&(a.side===side)===ours)!;
 const q=player(10),r=player(7),g=player(0,false);
 const point=([depth,y,v=0,w=0]:Pos)=>({x:home?105-depth:depth,y:34+sign*y,vx:-v*sign,vy:w*sign});
 for(const a of z.agents)Object.assign(a,point([42+a.slot,4*a.slot-21]));
 Object.assign(q,point([ball[0]+.65,ball[1],ball[2],ball[3]]));Object.assign(g,point(keeper));Object.assign(r,point(support));
 if(marker)Object.assign(player(2,false),point(marker));
 const at=point(ball);
 z.ball={x:at.x,y:at.y,carrier:q.id,flight:null,restart:null,restartSide:side,wait:0};
 z.lastSide=side;z.lastChange=-20;z.hold=2;z.lastPass=null;
 m.minute=period===1?18:60;m.rngSeed=7-m.minute*997;
 orientSpatial(z,period);
 const pass=['companheiro','bloqueio','ângulo'].includes(name);
 const expected=name==='abafada'?'abafada':pass?'passe':'chute';
 let checked=false;
 playSpatialMinute(m,true,[{frame:1,apply:s=>{
    const b=z.ball,f=b.flight;
    const decision=f?.kind==='shot'?'chute':f?.kind==='pass'?'passe':b.inHands?'abafada':'outra ação';
    assert.equal(decision,expected,[name,side,period,s.phaseLabel].join(' '));
    const outcome=pass?'Passe escolhido':'Chute';
    const rule=s.auditEntries!.find(e=>e.actorId===q.id && e.outcome===outcome)?.rule;
    if(pass){
        assert(f && f.from===q.id && f.target===r.id && !f.offside);
        assert(rule?.includes('Passe para chance superior') && rule.includes('s de domínio'));
    }else if(name==='abafada'){
        assert.equal(b.carrier,g.id);
        assert(!f);
    }else{
        assert(f && f.from===q.id && !f.target);
        assert(rule && (rule.includes('Gol aberto')||rule.includes('Mano a mano')||rule.includes('Corredor livre')));
        assert.equal(z.telemetry.home.passCount+z.telemetry.away.passCount,0);
        assert.equal((home?s.homeStats:s.awayStats).shots,1);
        if(name==='aberto')assert((f.xg??0)<.81,'A prioridade de chutar não aumenta o xG de longa distância');
    }
    const label=rule??s.phaseLabel;
    console.log([name,side,period,ball[0],decision,'"'+label.replaceAll('"','""')+'"'].join(','));
    checked=true;
    return s;
 }}]);
 assert(checked);
 if(expected==='chute')assert.equal(m.microSteps[1].strike?.id,q.id);
}

console.log('lance,equipe,tempo,distância_da_linha_m,decisão,leitura');
for(const c of cases)drill(c,'home',1);
for(const c of cases.filter(([name])=>['entrada','mesmo nível','companheiro','saída'].includes(name))){
    drill(c,'away',1);
    drill(c,'home',2);
}

// A chance de quem recebe tem que sobreviver à viagem e ao domínio.
for(const sign of [1,-1]){
    const point=(depth:number,offset=0)=>({x:sign===1?105-depth:depth,y:34+offset});
    const ball=point(10),keeper=point(2);
    const marker={...point(6,3),drive:4.5,reaction:.25};
    assert(finishWindow(ball,sign,[marker],keeper).clear);
    assert(!finishWindow(ball,sign,[marker],keeper,1.4).clear);
    const late={...point(8,5),drive:5,reaction:.18};
    assert(finishWindow(ball,sign,[],late).beaten);
    assert(!finishWindow(ball,sign,[],late,1.25).beaten);
    assert(!finishWindow(point(18),sign,[],keeper).clear);
    assert(!finishWindow(point(18),sign,[point(13)],point(20)).clear);
    assert(!finishWindow(point(16,11),sign,[],keeper).clear);
}
