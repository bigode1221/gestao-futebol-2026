// Somente sequências curtas, sem simular partidas completas.
import assert from 'node:assert/strict';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { createLiveMatch } from '../src/engine/matchEngine';
import { playSpatialMinute, finishPeriod, ACTIVE_SECONDS } from '../src/engine/spatialMatch';
import { buildPostMatchTacticalReport } from '../src/engine/tacticalIntel';
import { orientSpatial } from '../src/engine/pitchOrientation';
import * as metrics from '../src/engine/possessionMetrics';
import { checkPossessions } from './possession-check';

console.log('exercicio,lado,posses,sem_passe,reinicios,tentados,certos,tentados_por_posse,certos_por_posse,sob_pressao,certos_sob_pressao,tempo_fisico_s,avanco_m,conducoes,conducao_m,com_chute,chutes,disputas,tempo_disputa_s,rebotes,rebotes_recuperados');
function print(name:string,side:string,t:ReturnType<typeof metrics.possessionSummary>){
    const fmt=(v:number|null)=>v===null?'sem amostra':Number(v.toFixed(3));
    console.log([name,side,t.possessions,t.withoutPass,t.restarts,t.attempts,t.completed,
        fmt(t.attemptsPerPossession.value),fmt(t.completedPerPossession.value),t.pressured,t.pressuredCompleted,
        t.seconds,fmt(t.progress),t.carries,fmt(t.metres),t.withShot,t.shots,
        t.disputes,t.disputedSeconds,t.rebounds,t.recoveredRebounds].join(','));
}
const log=metrics.createPossessionLog(),first=log.counts;
assert.equal(metrics.possessionSummary(first.home).attemptsPerPossession.value,null);
assert.equal(metrics.possessionSummary(first.away).accuracyUnderPressure.value,null);
assert(metrics.control(log,'home',42,true));
metrics.advance(log,1,false);
metrics.attempt(log,true);
metrics.advance(log,.5,false);
metrics.complete(log,'home');
assert(!metrics.control(log,'home',50));
metrics.attempt(log,false);
metrics.advance(log,.75,false);
// Desvio, disputa em dois passos e recuperação do mesmo time.
metrics.advance(log,.25,true);
metrics.advance(log,.5,true);
metrics.complete(log,'home');
assert(!metrics.control(log,'home',55));
metrics.advance(log,.5,false);
metrics.shoot(log);
metrics.advance(log,.25,false);
metrics.advance(log,.25,true);
assert(!metrics.control(log,'home',60));
metrics.shoot(log);
metrics.advance(log,.25,false);
assert.equal(log.counts,first);
assert(metrics.control(log,'away',61));
const snapshot=log.counts,seq=snapshot.home;
assert.deepEqual([seq.possessions,seq.attempts,seq.completed,seq.pressuredCompleted,seq.progress],[1,2,1,1,18]);
assert.deepEqual([seq.shots,seq.withShot,seq.seconds,seq.disputes,seq.disputedSeconds,seq.rebounds,seq.recoveredRebounds],
    [2,1,3.25,2,1,1,1]);
assert.equal(metrics.possessionSummary(seq).accuracyUnderPressure.value,100);
print('desvio e rebote','home',metrics.possessionSummary(seq));
metrics.control(log,'away',54);
metrics.attempt(log,true);
metrics.advance(log,.75,false);
metrics.stop(log);
metrics.stop(log);
assert.equal(log.counts.away.progress,7);
assert.equal(log.counts.away.completed,0);
assert.equal(snapshot.away.possessions,0);
assert.equal(first.home.possessions,0);
metrics.control(log,'home',48,true);
metrics.control(log,'home',45);
metrics.stop(log);
const t=metrics.possessionSummary(log.counts.home);
assert.equal(t.withoutPass,1);
assert.equal(t.completedPerPossession.value,.5);
assert.equal(t.attemptsPerPossession.value,1);
assert.equal(t.shotShare.value,50);
assert.equal(t.progressPerPossession.value,7.5);
const combined=metrics.possessionSummary(metrics.combinePossessions([log.counts.home,log.counts.away]));
assert.equal(combined.completedPerPossession.value,1/3);
assert.equal(combined.accuracyUnderPressure.value,50);
print('duas posses com uma sem passe','home',t);
print('passe perdido','away',metrics.possessionSummary(log.counts.away));
print('média ponderada','total',combined);

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fx=save.fixtures[0],club=(id:string)=>save.clubs.find(c=>c.id===id)!;
function setup(){
    return createLiveMatch(fx,club(fx.homeClubId),club(fx.awayClubId),{userClubId:fx.homeClubId,showEngineAuditLog:true});
}
function exercise(name:'saída'|'invertida'|'lateral'|'pressão'){
    const m=setup(),z=m.spatial!;
    m.minute=name==='invertida'?46:1;
    m.rngSeed=71-m.minute*997;
    if(name==='invertida')orientSpatial(z,2);
    if(name==='lateral'){
        m.minute=8;
        z.ball={x:47,y:0,carrier:null,flight:null,restart:'throw',restartSide:'home',wait:.5};
        for(const a of z.agents)Object.assign(a,{x:43+a.slot,y:a.side==='away'?28:8,vx:0,vy:0});
    }
    if(name==='pressão'){
        m.minute=18;
        const a=z.agents.find(a=>a.side==='home'&&a.slot===10)!;
        for(const p of z.agents)Object.assign(p,{x:63-p.slot,y:13+4*p.slot,vx:0,vy:0});
        Object.assign(a,{x:96.35,y:39});
        Object.assign(z.agents.find(a=>a.side==='away'&&a.slot===0)!,{x:99.4,y:39});
        Object.assign(z.agents.find(a=>a.side==='home'&&a.slot===7)!,{x:96.4,y:32.5});
        z.ball={x:97,y:39,carrier:a.id,flight:null,restart:null,restartSide:'home',wait:0};
        z.hold=2;m.rngSeed=7-m.minute*997;
    }
    const skipped=structuredClone(m);
    playSpatialMinute(m,true);
    playSpatialMinute(skipped,false);
    assert.deepEqual(z.telemetry.possessions,skipped.spatial!.telemetry.possessions);
    assert.equal(z.time,ACTIVE_SECONDS);
    const frames=m.microSteps;
    assert.equal(frames[0].possessions!.home.possessions,0);
    if(name==='lateral'){
        assert((m.homeStats.throwIns??0)>0);
        const release=frames.find(f=>f.throwMotion?.phase==='release')!;
        assert.equal(release.homeStats!.passesAttempted,0);
    }
    finishPeriod(m);
    finishPeriod(skipped);
    const ended=structuredClone(z.telemetry.possessions);
    finishPeriod(m);
    assert.deepEqual(z.telemetry.possessions,ended);
    assert.deepEqual(z.telemetry.possessions,skipped.spatial!.telemetry.possessions);
    assert.deepEqual(frames.at(-1)!.possessions,ended!.counts);
    const report=buildPostMatchTacticalReport(m,m.homeClubId);
    assert.deepEqual(report.possessions,ended!.counts);
    assert.deepEqual(report.finishing,z.telemetry.finishing!.counts);
    const data=checkPossessions(m);
    if(name==='pressão')assert(data.home.pressured>0);
    else assert(data.home.restarts>0 && data.total.seconds+data.total.disputedSeconds<ACTIVE_SECONDS);
    for(const side of ['home','away'] as const){
        print('motor · '+name,side,data[side]);
        let last=0;
        for(const f of frames){
            const c=f.possessions![side],stats=side==='home'?f.homeStats!:f.awayStats!;
            assert(c.possessions>=last && c.attempts<=stats.passesAttempted && c.completed<=stats.passesCompleted);
            last=c.possessions;
        }
    }
    return data;
}
const kickoff=exercise('saída'),inverted=exercise('invertida');
assert(Math.abs(kickoff.total.progress-inverted.total.progress)<1e-6);
assert.equal(kickoff.total.completed,inverted.total.completed);
assert(kickoff.total.carries>0);
exercise('pressão');
exercise('lateral');

const old=setup();
Reflect.deleteProperty(old.spatial!.telemetry,'possessions');
old.spatial!.time=12;
playSpatialMinute(old,false);
assert(old.spatial!.telemetry.possessions?.counts.partial);
