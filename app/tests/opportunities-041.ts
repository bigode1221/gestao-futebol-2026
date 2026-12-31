// Somente exercícios determinísticos. Não inicia uma partida completa.
import assert from 'node:assert/strict';
import {buildPostMatchTacticalReport} from '../src/engine/tacticalIntel';
import {finishWindow} from '../src/engine/boxPlay';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch} from '../src/engine/matchEngine';
import {playSpatialMinute,finishPeriod} from '../src/engine/spatialMatch';
import {orientSpatial} from '../src/engine/pitchOrientation';
import * as metrics from '../src/engine/opportunityMetrics';
const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fx=save.fixtures[0],club=(id:string)=>save.clubs.find(c=>c.id===id)!;
function setup(test:string){
 const m=createLiveMatch(fx,club(fx.homeClubId),club(fx.awayClubId),{userClubId:fx.homeClubId,showEngineAuditLog:true});
 const z=m.spatial!;
 const player=(n:number,home=true)=>z.agents.find(a=>a.slot===n&&(a.side==='home')===home)!;
 const q=player(10),r=player(7),g=player(0,false);
 const point=(depth:number,y:number)=>({x:105-depth,y:34+y,vx:0,vy:0});
 for(const a of z.agents)Object.assign(a,point(42+a.slot,4*a.slot-21));
 const pass=test==='vantagem'||test==='perda',empty=test==='fora';
 const at=pass?point(8,5):empty?point(17.6,1):point(12,0);
 Object.assign(q,at,{x:at.x-.65});Object.assign(g,pass?point(5.6,5):empty?point(20,5):point(2,0));
 Object.assign(r,pass?point(8.6,-1.5):point(13,6));
 z.ball={x:at.x,y:at.y,carrier:q.id,flight:null,restart:null,restartSide:'home',wait:0};
 z.lastSide='home';z.lastChange=-20;z.hold=2;z.lastPass=null;
 m.minute=18;m.rngSeed=7-m.minute*997;
 return m;
}
const result=(log:metrics.OpportunityLog)=>metrics.opportunitySummary(log.counts.home);
function print(name:string,t:ReturnType<typeof result>){
    const rate=(r:typeof t.withShot)=>r.value===null?'sem amostra':r.value.toFixed(1);
    console.log([name,t.thirdEntries,t.boxEntries,t.thirdShots,t.boxShots,t.withShot.denominator,
        t.windows.shot,t.clearWithShot.denominator,t.clear.shot,t.rebounds,t.blockedShots,t.directShots,
        t.windows.closed,t.windows.betterPass,t.windows.lost,t.windows.declined,t.windows.interrupted,
        rate(t.thirdPer100),rate(t.boxPer100),rate(t.withShot),rate(t.abandoned)].join(','));
}
console.log('lance,entradas_terço,entradas_área,chutes_terço,chutes_área,janelas,janelas_com_chute,claras,claras_com_chute,rebotes,bloqueados,cobranças_diretas,caminho_fechado,passe_vantajoso,perda,decisão_sem_chute,interrupção,por_100_terço,por_100_área,janelas_com_chute_pct,claras_abandonadas_pct');
const at={x:94,y:34},gk={x:104,y:34};
const clear=finishWindow(at,1,[],gk);
const common=finishWindow({x:83,y:34},1,[],gk);
const closed=finishWindow(at,1,[{x:96,y:34}],gk);
assert(metrics.available(common)&&!common.clear);
assert(!metrics.available(closed));
const log=metrics.createOpportunityLog();
assert.equal(result(log).withShot.value,null);
assert.equal(result(log).abandoned.value,null);
assert.equal(result(log).thirdPer100.value,null);
print('sem domínio',result(log));
metrics.control(log,'home','8',{x:69,y:34});
metrics.control(log,'home','8',{x:70,y:34});
metrics.control(log,'home','8',{x:83,y:34},common);
metrics.control(log,'home','8',{x:88.5,y:34},common);
for(let i=0;i<8;i++)metrics.control(log,'home','8',at,clear);
const paused=structuredClone(log),before=log.counts;
assert.equal(result(log).withShot.denominator,0);
metrics.shoot(log,'home',false);
metrics.block(log,'home');
assert.equal(result(log).clearWithShot.denominator,1);
assert.equal(before.home.shots,0);
assert.equal(before.home.boxEntries,1);
assert.equal(result(log).thirdEntries,1);
print('janela contínua e chute bloqueado',result(log));
metrics.control(log,'home','9',at,clear);
metrics.shoot(log,'home',false);
assert.deepEqual(result(log).boxPer100,{numerator:2,denominator:1,value:200});
assert.equal(result(log).rebounds,1);
assert.equal(result(log).windows.shot,2);
print('mesma entrada após rebote',result(log));
metrics.control(log,'away','4',at);
metrics.control(log,'home','7',at,clear);
assert.equal(log.counts.home.rebounds,1);
assert.equal(log.counts.home.boxEntries,2);
metrics.control(log,'home','7',{x:85,y:34},common);
metrics.control(log,'home','7',at,clear);
assert.equal(log.counts.home.boxEntries,3);
assert.equal(log.counts.home.thirdEntries,2);
metrics.stop(log);
const variants=['bloqueio antes do chute','decisão sem chute','perda no duelo','fim do tempo','passe lateral','passe para fora'] as const;
for(const [i,name] of variants.entries()){
    const scene=structuredClone(paused);
    if(i===0)metrics.control(scene,'home','8',at,closed);
    if(i===1){
        metrics.keep(scene);
        metrics.control(scene,'home','8',{x:97,y:53});
    }
    if(i===2)metrics.control(scene,'away','2',at);
    if(i===3){
        const m=setup('frontal');
        m.spatial!.telemetry.finishing=scene;
        finishPeriod(m);finishPeriod(m);
    }
    if(i===4){
        metrics.pass(scene,'11',false);
        metrics.control(scene,'home','11',{x:90,y:52});
    }
    if(i===5){
        metrics.pass(scene,'11',true);
        metrics.stop(scene,'away');
    }
    const t=result(scene);
    assert.equal(t.withShot.denominator,1);
    assert.equal(t.clear[(['closed','declined','lost','interrupted','declined','lost'] as const)[i]],1);
    assert.equal(t.abandoned.value,i===1||i===4?100:0);
    print(name,t);
}
const other=metrics.createOpportunityLog();
metrics.control(other,'away','9',{x:16.5,y:13.84},clear);
metrics.shoot(other,'away',false);
assert.equal(other.counts.away.boxShots,1);
metrics.shoot(other,'home',true);
metrics.cancelDirectShot(other,'home');
metrics.shoot(other,'home',true);
assert.equal(result(other).directShots,1);
assert.equal(result(other).shots,1);
assert.equal(result(other).boxPer100.value,null);
assert.equal(result(other).withShot.value,null);
print('cobrança repetida',result(other));
const teams=metrics.combineFinishing([other.counts.away,other.counts.home,log.counts.home]);
assert.equal(teams.shots,4);
assert.equal(teams.windows.shot,3);
assert.equal(metrics.opportunitySummary(teams).withShot.value,75);
assert.equal(teams.clear.interrupted,1);

for(const name of ['frontal','fora','vantagem','perda','invertido']){
    const m=setup(name),z=m.spatial!;
    if(name==='invertido'){
        m.minute=60;m.rngSeed=7-m.minute*997;
        orientSpatial(z,2);
    }
    const skipped=structuredClone(m);
    const edit={frame:1,apply:(s:typeof m)=>{
        const z=s.spatial!,b=z.ball,f=b.flight!;
        if(name==='vantagem'||name==='perda'){
            // Fixar a trajetória depois da escolha, variando só a recepção.
            assert.equal(f.kind,'pass');
            const p=name==='perda'?z.agents.find(a=>a.side==='away'&&a.slot===3)!:
                z.agents.find(a=>a.id===f.target)!;
            if(name==='perda')Object.assign(p,{x:b.x,y:b.y-1.4,vx:0,vy:0});
            Object.assign(f,{vx:(p.x-b.x)/.48,vy:(p.y-b.y)/.48,precise:name==='vantagem'});
        }else assert.equal(f.kind,'shot');
        return s;
    }};
    playSpatialMinute(m,true,[edit]);
    playSpatialMinute(skipped,false,[edit]);
    assert.deepEqual(skipped.spatial!.telemetry.finishing,z.telemetry.finishing);
    const report=buildPostMatchTacticalReport(m,m.homeClubId);
    assert.deepEqual(report.finishing,z.telemetry.finishing!.counts);
    for(const frame of m.microSteps){
        assert.equal(frame.finishing!.home.shots,frame.homeStats!.shots);
        assert.equal(frame.finishing!.away.shots,frame.awayStats!.shots);
    }
    const first=m.microSteps[0].finishing!.home;
    assert.equal(first.shots,0);
    assert.equal(first.thirdEntries,1);
    assert.equal(first.boxEntries,name==='fora'?0:1);
    const stats=(i:number)=>metrics.opportunitySummary(m.microSteps[i].finishing!.home);
    const t=stats(name==='perda'?2:name==='vantagem'?3:1);
    if(name==='vantagem'){
        assert.equal(stats(1).clear.betterPass,0);
        assert.equal(t.clear.betterPass,1);
        assert.equal(t.clearWithShot.denominator,2);
        assert.equal(t.withShot.value,50);
        assert.equal(t.boxEntries,1);
    }else if(name==='perda'){
        assert.equal(t.clear.betterPass,0);assert.equal(t.clear.lost,1);
        assert.equal(t.shots,0);
    }else{
        assert.equal(t.clear.shot,1);assert.equal(t.windows.shot,1);
        assert.equal(t.boxShots,name==='fora'?0:1);
        assert.equal(t.thirdShots,1);
    }
    assert.equal(t.abandoned.value,0);
    print('motor · '+name,t);
}

// Impacto na trave e finalização do companheiro na sequência.
const m=setup('frontal'),z=m.spatial!;
playSpatialMinute(m,true,[{frame:1,apply:s=>{
    // Trave com o goleiro fora do lance.
    const b=z.ball;
    const y=34+3.72;
    const g=z.agents.find(a=>a.side==='away'&&a.slot===0)!;
    Object.assign(g,{x:91,y:25});
    Object.assign(b.flight!,{bend:undefined,vx:29,vy:(y-b.y)/(105.11-b.x)*29,vz:0,z:0});
    return s;
}},{frame:3,apply:s=>{
    const b=z.ball;
    assert(b.flight?.rebound);
    const a=z.agents.find(a=>a.side==='home'&&a.slot===7)!;
    Object.assign(a,{x:b.x-3.1,y:b.y+.8,vx:0,vy:0});
    return s;
}}]);

const rebound=m.microSteps[7].finishing!.home;
assert.equal(m.microSteps[3].finishing!.home.rebounds,0);
assert.equal(m.microSteps[4].finishing!.home.rebounds,1);
assert.equal(m.microSteps[6].finishing!.home.windows.shot,1);
assert.equal(rebound.boxEntries,1);
assert.equal(rebound.boxShots,2);
assert.equal(rebound.windows.shot,2);
assert.equal(rebound.rebounds,1);
finishPeriod(m);
const sequence=z.telemetry.possessions!.counts.home;
assert.equal(sequence.recoveredRebounds,1);
assert.equal(sequence.shots,2);
assert.equal(sequence.withShot,1);
print('motor · trave e sobra',metrics.opportunitySummary(rebound));
