// Exercícios de bola parada, sem iniciar uma partida completa.
import assert from 'node:assert/strict';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { createLiveMatch, type LiveMatchState, type MatchMicroStep } from '../src/engine/matchEngine';
import { playSpatialMinute, STEP, type LiveEdit } from '../src/engine/spatialMatch';
import { orientSpatial, type Period } from '../src/engine/pitchOrientation';
import { arrangeWall, wallContact, wallJump } from '../src/engine/officiating';
import { matchSignal } from '../src/engine/matchAudio';
import { broadcastCue, technicalTempo, restartFrameMs } from '../src/engine/matchTiming';
import { cameraMatrix, color, Mesh, project } from '../src/engine/venue/mesh';
import { broadcastCamera } from '../src/engine/venue/broadcast';
import { matchLooks, MatchActors, readMatchScene } from '../src/engine/venue/actors';
import { drawMarks } from '../src/engine/venue/officials';
import { penaltyDecision, reboundDecision, type PenaltyCheck } from '../src/engine/penaltyLaw';
import { GoalReplayArchive } from '../src/engine/goalReplay';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fx=save.fixtures[0],home=save.clubs.find(c=>c.id===fx.homeClubId)!,away=save.clubs.find(c=>c.id===fx.awayClubId)!;
const setup=(period:Period=1)=>{
    const m=createLiveMatch(fx,home,away,{userClubId:home.id,showEngineAuditLog:true});
    m.minute=period===1?12:63;
    m.clock={period,elapsed:m.minute,announced:0,lost:0,extra:0,eventCursor:0,first:0};
    m.rngSeed=7820-m.minute*997;
    orientSpatial(m.spatial!,period);
    return m;
};
const near=(x:number,y:number)=>assert(Math.abs(x-y)<1e-6,x+' ≠ '+y);
const xy=(p:Period,x:number,y:number)=>p===1?{x,y}:{x:105-x,y:68-y};
const phase=(frames:MatchMicroStep[],label:string)=>frames.findIndex(f=>f.officiating?.phase===label);
type Exercise='rápida'|'indireta'|'cartão'|'alta'|'rasteira'|'bloqueio'|'pênalti'|'repetição';
function clip(test:Exercise,period:Period=1,record=true) {
    const s=setup(period),z=s.spatial!,sign=period===1?1:-1;
    const penalty=test==='pênalti'||test==='repetição',quick=test==='rápida';
    const spot=xy(period,penalty?94:quick?47:82,34);
    const source=s.homeTactic.slots[10].playerId!;
    const keeper=s.awayTactic.slots[0].playerId!;
    s.homeTactic.setPieces.freeKickTakerId=source;
    s.homeTactic.setPieces.penaltyTakerId=source;
    for(const p of s.awayPlayers){
        p.attributes.antecipacao=16;p.attributes.impulsao=16;
        p.attributes.concentracao=16;p.attributes.decisoes=16;
        if(p.id===keeper&&test==='repetição'){
            p.attributes.antecipacao=20;p.attributes.concentracao=2;p.attributes.decisoes=2;
        }
    }
    let attempts=0,breach=false;
    const edits:LiveEdit[]=Array.from({length:72},(_,j)=>({frame:j+1,apply:m=>{
        if(j===0){
            z.referee={x:spot.x-5*sign,y:spot.y-8*sign};
            z.ball={...spot,carrier:null,flight:null,wait:.75,restartSide:'home',
                restart:penalty?'penalty':test==='indireta'?'indirect':'free_kick'};
            for(const a of z.agents){
                const place=a.id===keeper?xy(period,104.4,34):a.id===source?{x:spot.x-.5*sign,y:spot.y}:
                    xy(period,a.side==='away'?90:68,12+a.slot*4);
                Object.assign(a,place,{vx:0,vy:0});
            }
            const offender=z.agents.find(p=>p.side==='away'&&p.slot===4)!;
            m.events.push({minute:m.minute,type:'buildup',teamId:away.id,playerId:offender.id,text:'Falta de teste',zoneX:50,zoneY:50});
            if(test==='cartão')m.events.push({minute:m.minute,type:'yellow',teamId:away.id,playerId:offender.id,text:'Amarelo',zoneX:50,zoneY:50});
        }
        const c=z.control,f=z.ball.flight;
        if(test==='cartão' && !breach && c?.phase==='wall'){
            const a=z.agents.find(o=>o.id===c.wall[0].id)!;
            a.x=spot.x+sign*4;a.y=spot.y;breach=true;
        }
        if(c?.phase==='released' && c.since===z.time && f && (attempts===0||penalty&&c.kind==='penalty')){
            attempts++;
            if(penalty){
                assert.equal(f.finishType,'pênalti');
                const early=z.pendingPenalty!.check.earlyKeeper;
                assert.equal(!!early,test==='repetição'&&attempts===1);
                Object.assign(f,{vx:sign*24,vy:sign*.12,z:0,vz:0,goalRoll:attempts===1&&test==='repetição'?100:1});
                if(test==='repetição')m.awayPlayers.find(p=>p.id===keeper)!.attributes.antecipacao=4;
            }else if(['alta','rasteira','bloqueio'].includes(test)){
                assert.equal(f.kind,'shot');
                // Isolar a parede. Não permitir que um segundo defensor feche o rebote.
                for(const a of z.agents)if(a.side==='away'&&a.id!==keeper&&!c.wall.some(w=>w.id===a.id))
                    Object.assign(a,xy(period,70,12+a.slot*4),{vx:0,vy:0});
                Object.assign(f,{vx:sign*25,vy:0,vz:test==='alta'?9:test==='bloqueio'?4:0,z:0,goalRoll:1});
            }
        }
        return m;
    }}));
    playSpatialMinute(s,record,edits);
    assert(attempts>0,test+' sem cobrança');
    if(!record)return s;
    const frames=s.microSteps,release=phase(frames,'released'),whistle=phase(frames,'whistle');
    const before=frames.slice(0,release);
    const marker=phase(frames,'mark'),wall=phase(frames,'wall'),kick=frames[release];
    const signal=kick.officiating!;
    assert.equal(frames[1].signal?.whistle,penalty?'long':'short');
    assert(before.slice(1).every(f=>f.ballRestart && !f.strike && !f.ballFlight));
    if(quick){
        assert.equal(whistle,-1);assert.equal(wall,-1);assert.equal(release,4);
        assert(kick.ballFlight);
    }else{
        assert(marker>0&&whistle>marker&&phase(frames,'run')>whistle);
        assert.equal(before.filter(f=>!!f.signal).length,2);
        assert.equal(frames[whistle].signal?.whistle,'short');
        assert(release-whistle>=4);
        assert(signal.controlled);
        assert.equal(signal.taker,kick.strike?.id??signal.taker);
        assert(technicalTempo({ms:75,remaining:0},frames[marker],12,home.id).ms>=175);
        assert(restartFrameMs(frames[marker],'tecnico',190,true)<restartFrameMs(frames[marker],'tecnico',190,false));
        const look=matchLooks(s),scene=(cursor:number)=>readMatchScene(s,{frames,cursor},look);
        const ref=(t:number)=>scene(t).people.find(p=>p.id==='referee')!;
        assert.equal(ref(whistle).instruction,'whistle');
        assert.equal(ref(marker).instruction,'point');
        assert.equal(ref(phase(frames,'decision')).instruction,penalty?'point':test==='indireta'?'indirect':'direction');
        assert(Math.hypot(ref(whistle).x+52.5-spot.x,ref(whistle).z+34-spot.y)>4);
        const snap=structuredClone(frames[whistle-1]);
        const paused=scene(whistle-1);
        const actors=new MatchActors();
        const packet=actors.prepare(scene(whistle),color(s.homeColor),color(s.awayColor),look,new Mesh(),'day');
        assert(packet.athletes.every(a=>a.pose.every(Number.isFinite)));
        for(const aspect of [1.25,16/9]){
            const cam=broadcastCamera(paused.ball,aspect,0,null,0,{cue:frames[whistle-1].officiating!,official:ref(whistle-1)});
            const matrix=cameraMatrix(cam.eye,cam.target,aspect,cam.fov);
            for(const [x,y,z] of [paused.ball,[sign*52.5,2.44,3.66],[ref(whistle-1).x,2,ref(whistle-1).z],
                ...signal.wall.map(a=>[a.at.x-52.5,2,a.at.y-34])]){
                const pos=project(matrix,[x,y,z],2,2)!;
                assert(pos.x>0&&pos.x<2&&pos.y>0&&pos.y<2);
            }
        }
        assert.deepEqual(scene(whistle-1),paused);
        assert.deepEqual(snap,frames[whistle-1]);
        if(test==='cartão'){
            const i=phase(frames,'card');
            assert(i>0 && i<marker && breach);
            assert.equal(ref(i+2).card,'yellow');
            assert(before.some(f=>f.officiating?.message.includes('adiantada')));
        }
        if(test==='indireta'){
            assert(!kick.strike&&kick.ballFlight);
            assert.equal(ref(release).instruction,'indirect');
        }
        if(penalty){
            assert(phase(frames,'check')>0);
            near(frames[whistle].dots.find(p=>p.playerId===keeper)!.x,period===1?100:0);
            assert.equal(attempts,test==='repetição'?2:1);
            if(attempts===2){
                assert(z.keeperWarnings?.[keeper]);
                assert(frames.some(f=>f.officiating?.phase==='review'&&f.officiating.message.includes('Goleiro adiantado')));
                assert.equal(frames.filter(f=>f.officiating?.phase==='whistle'&&f.signal).length,2);
            }
            assert.equal(s.homeStats.shots,1);
            const possessions=z.telemetry.possessions!.counts.home;
            assert.equal(possessions.shots,1);
            assert.equal(possessions.withShot,1);
            assert.equal(possessions.restarts,1);
            assert.equal(possessions.withoutPass,1);
            const totals=z.telemetry.finishing!.counts.home;
            assert.equal(totals.shots,1);
            assert.equal(totals.directShots,1);
            assert.equal(totals.boxEntries,0);
            assert.equal(totals.windows.shot,0);
            const archive=new GoalReplayArchive();
            archive.ingest(s);
            assert.equal(archive.goals.length,1);
            assert(archive.goals[0].frames.some(f=>f.officiating?.phase==='whistle'));
        }else{
            assert(wall>marker&&wall<whistle);
            const line=new Mesh();drawMarks(line,frames[whistle].officiating);
            assert(line.vertices.length>0&&line.vertices.every(Number.isFinite));
            const keeperPose=scene(wall).people.find(p=>p.id===keeper)!;
            assert.equal(keeperPose.instruction,'organize');
            for(const member of signal.wall){
                const p=frames[whistle].dots.find(p=>p.playerId===member.id)!;
                assert(Math.hypot(p.x*1.05-spot.x,p.y*.68-spot.y)>=9.15);
            }
            const jumping=scene(release+1.45).people.filter(p=>p.instruction==='brace'&&(p.jump??0)>.1);
            assert(jumping.length>0);
            if(['alta','rasteira','bloqueio'].includes(test)){
                const after=frames[release+2];
                assert.equal(after.ballMotion!.vx*sign<0,test==='bloqueio',test+' · desvio');
                assert.equal(z.telemetry.shots[0]?.outcome==='block',test==='bloqueio');
                assert.equal(after.finishing!.home.directShots,1);
                assert.equal(after.finishing!.home.blockedShots,Number(test==='bloqueio'));
            }
        }
    }
    const ledger=structuredClone([s.homeStats,s.awayStats,s.clock,s.homeStamina,s.awayStamina,s.events]);
    for(const audible of [true,false]){
        const sounds:number[]=[];
        frames.slice(1,release+1).forEach((f,n)=>{
            if(audible&&f.signal)sounds.push(n+1);
            broadcastCue(frames,n+1,'tecnico',true);
        });
        assert.deepEqual(sounds,audible?(quick?[1]:[1,whistle]):[]);
    }
    assert.deepEqual([s.homeStats,s.awayStats,s.clock,s.homeStamina,s.awayStamina,s.events],ledger);
    console.log([test,period,signal.wall.length,whistle<0?'':(whistle-1)*STEP,(release-1)*STEP,attempts].join(','));
    return s;
}
console.log('lance,tempo,barreira,apito_autorizacao_s,primeira_cobranca_s,tentativas');
for(const test of ['rápida','indireta','cartão','alta','rasteira','bloqueio','pênalti','repetição'] as const){
    const period=['alta','indireta','cartão','repetição'].includes(test)?2:1;
    const s=clip(test,period);
    if(test==='cartão'||test==='pênalti'){
        const skipped=clip(test,period,false);
        assert.deepEqual(s.spatial,skipped.spatial);
        assert.deepEqual(s.clock,skipped.clock);
        assert.deepEqual(s.events,skipped.events);
    }
}


// O primeiro lance prossegue sem apito. No segundo, o adversário recupera
// antes de a vantagem se concretizar e a bola volta ao ponto original.
for(const recall of [false,true]){
    const m=setup(),z=m.spatial!;
    const p=z.agents.find(a=>a.slot===7&&a.side===(recall?'away':'home'))!;
    Object.assign(p,{x:recall?60:68,y:25});
    z.ball={x:p.x,y:p.y,restart:null,restartSide:p.side,wait:0,flight:null,carrier:p.id};
    z.advantage={side:'home',start:z.time,at:{x:59,y:25}};
    z.lastSide=p.side;z.hold=0;
    // A vantagem se resolve no segundo quadro. O restante do minuto pode
    // incluir outra disputa e uma falta independente em outro local.
    const before=m.awayStats.fouls;
    let afterDecision:number|undefined;
    playSpatialMinute(m,true,[{frame:2,apply:s=>{
        afterDecision=s.awayStats.fouls;
        return s;
    }}]);
    const frames=m.microSteps;
    assert.equal(frames[0].officiating?.phase,'advantage');
    assert.equal(readMatchScene(m,{frames,cursor:0}).people.find(p=>p.id==='referee')!.instruction,'advantage');
    assert(!frames[0].signal);
    if(recall){
        near(frames[1].ballX*1.05,59);near(frames[1].ballY*.68,25);
        assert.equal(frames[1].signal?.whistle,'short');
        assert(frames[1].officiating?.message.includes('Sem vantagem'));
        assert.equal(z.contactReport?.recalled,1);
    }else assert(!frames[1].signal&&!frames[1].officiating);
    assert.equal(afterDecision,before,'A vantagem não registra uma segunda falta');
    console.log([recall?'vantagem devolvida':'vantagem mantida',1,0,'','',''].join(','));
}
assert.equal(matchSignal(['Falta de teste','Árbitro dá vantagem'].map(text=>({type:'buildup',text,minute:1,zoneX:50,zoneY:50})),false,[]),undefined);
const candidates=Array.from({length:6},(_,i)=>({id:String(i),x:88,y:32+i,leap:17,focus:15,read:15}));
const line=arrangeWall('free_kick',{x:87,y:34},1,candidates);
assert.equal(line.length,5);
assert.equal(wallJump(line[0],.35),0);
assert(wallContact(line[0],.35,0,0));
assert(!wallContact(line[1],.35,0,0));
assert(wallContact(line[1],.35,1.95,0));
assert(!wallContact(line[1],.35,2.6,0));
assert(wallContact({...line[1],delay:.33},.35,0,0));
const invader={id:'9',side:'home' as const,at:{x:85,y:34}};
const check:PenaltyCheck={side:'home',taker:'10',early:[invader]};
assert.equal(penaltyDecision(check,'goal').restart,'play');
assert.equal(penaltyDecision({...check,earlyKeeper:true},'miss').restart,'play');
assert.equal(penaltyDecision({...check,earlyKeeper:true},'save').restart,'retake');
assert.equal(penaltyDecision({...check,accidentalDouble:true},'goal').restart,'retake');
assert.equal(penaltyDecision({...check,accidentalDouble:true},'miss').restart,'indirect');
assert.equal(reboundDecision(check,{...invader,at:{x:95,y:34}},[]).restart,'indirect');
assert.equal(reboundDecision(check,{...invader,at:{x:95,y:12}},[]).restart,'play');
assert.equal(penaltyDecision({...check,affectsKicker:true,affectsKeeper:true},'save').restart,'retake');
assert.equal(penaltyDecision({...check,illegalFeint:true},'goal').bookTaker,true);
const m=setup(),base=m.dots;
for(const [kind,angle] of [['throw',Math.PI/4],['goal_kick',0],['corner',-Math.PI/4]] as const){
    const f={dots:base,ballX:99,ballY:0,ballRestart:true,restartKind:kind,restartSide:'home'} as MatchMicroStep;
    const flags=readMatchScene(m,{frames:[f],cursor:0}).people.filter(p=>p.flagAngle!==undefined);
    assert.equal(flags.length,1);assert.equal(flags[0].flagAngle,angle);
}
console.error('OK fases, apitos, cartões, vantagem, barreira, desvio, pênaltis, rebote, assistentes, câmeras e replay.');

// Se o minuto virar durante o preparo, manter a decisão e o mesmo cobrador.
const split=setup(2);
playSpatialMinute(split,true,[{frame:68,apply:s=>{
    const z=s.spatial!;
    z.ball={x:23,y:34,carrier:null,flight:null,restart:'free_kick',restartSide:'home',wait:6};
    z.referee={x:27,y:38};
    return s;
}}]);
const firstHalf=split.microSteps.slice(68),taker=firstHalf[0].officiating!.taker;
assert.equal(firstHalf[0].signal?.whistle,'short');
assert(!firstHalf.at(-1)?.ballFlight);
const paused=structuredClone(split);
for(const m of [split,paused]){
    m.minute++;m.clock!.elapsed++;
    playSpatialMinute(m,true);
    const end=phase(m.microSteps,'released');
    assert(end>0 && m.microSteps[end].strike?.id===taker);
    assert.equal(m.microSteps.slice(0,end).filter(f=>f.signal).length,1);
    assert(!m.microSteps[0].signal);
}
assert.deepEqual(split.microSteps,paused.microSteps);
