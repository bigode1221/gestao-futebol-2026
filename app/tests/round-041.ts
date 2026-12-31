// Apenas uma rodada do motor ao vivo. O arquivo de referência deve conter
// os dez confrontos salvos, com os dois times, as sementes e a energia.
// Após agrupar com esbuild para Node, use tests/round-041.jsonl como entrada,
// uma pasta de saída existente e o modo check (só escalações) ou run (dez jogos).
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {preparedClub} from '../src/engine/clubWeek';
import {createLiveMatch,stepMatchMinute,type MatchMicroStep} from '../src/engine/matchEngine';
import {activeStamina} from '../src/engine/matchClock';
import {broadcastCue,technicalTempo,restartFrameMs} from '../src/engine/matchTiming';
import {GoalReplayArchive,REPLAY_FRAME_MS} from '../src/engine/goalReplay';
import {combineFinishing,opportunitySummary} from '../src/engine/opportunityMetrics';
import {checkPossessions} from './possession-check';
import {buildPostMatchTacticalReport} from '../src/engine/tacticalIntel';
import {FRAMES_PER_MINUTE} from '../src/engine/spatialMatch';
type Reference={fixture:string;seed:number;homeId:string;awayId:string;eleven:string[][];kickoff:number[][]};
const [file,out,mode]=process.argv.slice(2);
assert(file&&out&&['check','run'].includes(mode),'Informe referência, pasta de saída e check ou run');
const refs:Reference[]=readFileSync(file,'utf8').trim().split('\n').map(s=>JSON.parse(s));
assert.equal(refs.length,10);
assert.equal(new Set(refs.map(r=>r.seed)).size,10);
assert.equal(new Set(refs.flatMap(r=>[r.homeId,r.awayId])).size,20);
const save=createNewGameSave({managerName:'Medição',managerNationality:'Brasil',userClubId:''});
const states=refs.map(ref=>{
    const {fixture,seed,homeId,awayId}=ref;
    const f=save.fixtures[seed*37%save.fixtures.length];
    assert.deepEqual([f.id,f.homeClubId,f.awayClubId],[fixture,homeId,awayId]);
    const team=(id:string)=>({...preparedClub(save.clubs.find(c=>c.id===id)!,save.fixtures[0].dateIso),preparationThrough:f.dateIso});
    const home=team(homeId),away=team(awayId);
    const s=createLiveMatch({...f,id:f.id+'-benchmark-'+seed},home,away,{showEngineAuditLog:true});
    const eleven=[s.initialHomeIds!,s.initialAwayIds!];
    const kickoff=eleven.map((ids,i)=>ids.map(id=>(i?s.awayStamina:s.homeStamina)[id]));
    assert.equal(new Set(eleven.flat()).size,22);
    assert.deepEqual(eleven,ref.eleven);
    assert.deepEqual(kickoff,ref.kickoff);
    s.auditEntries=[];
    return {s,basis:{seed,fixture,homeId,awayId,eleven,kickoff,homeName:home.name,awayName:away.name,rng:s.rngSeed}};
});
console.log('Conferidos os 10 confrontos, os mandos, as sementes e a energia dos 220 titulares.');
if(mode==='check')process.exit(0);

// Estimativa pela sequência de quadros, sem pausas manuais nem custo da GPU.
function pace3d(frames:MatchMicroStep[],homeId:string,minute:number,pace:{ms:number;remaining:number}){
    let ms=0;
    for(let i=0;i<frames.length;i++){
        const at=frames[i];
        const cues=broadcastCue(frames,i,'tecnico',true);
        if(cues)ms+=cues.reduce((n,c)=>n+c.ms,0);
        if(i+1===frames.length)break;
        Object.assign(pace,technicalTempo(pace,at,minute,homeId));
        const frameMs=restartFrameMs(at,'tecnico',frames[i+1].goalKick?Math.max(235,pace.ms):pace.ms,false);
        ms+=frameMs*(cues && (at.impact||at.keeperHands||at.signal||at.strike) ? .02 : 1);
    }
    return ms/1000;
}
const failures:string[]=[];
for(const {s,basis} of states){
    const name=join(out,String(basis.seed));
    writeFileSync(name+'.start',JSON.stringify(basis),{flag:'wx'});
    const checkpoints=[],archive=new GoalReplayArchive(),pace={ms:75,remaining:0};
    const choices:Record<string,number>={},targets:Record<string,number>={};
    const add=(t:Record<string,number>,k:string)=>{t[k]=(t[k]??0)+1};
    const kicks={longo:0,curto:0,elevado:0};
    let time=0,frames=0,whistles=0,badCoordinates=0,wrongEnd=0,missing=0;
    const periods=new Set<number>(),before=Date.now();
    while(!s.finished && !s.needsPenalties){
        stepMatchMinute(s,null,{skipMicroSteps:false});
        const steps=s.microSteps;
        if(s.minute===46)Object.assign(pace,{ms:75,remaining:0});
        time+=pace3d(steps,s.homeClubId,s.minute,pace);
        archive.ingest(s);
        for(const f of steps.slice(1)){
            frames++;
            if(!f.finishing||!f.possessions)missing++;
            if(f.signal?.whistle)whistles++;
            if(f.goalKick)kicks[f.goalKick.type]++;
            const p=f.clockAtFrame?.period;
            if(p!==undefined)periods.add(p);
            if(p!==(s.minute>45?2:1))wrongEnd++;
            if(![f.ballX,f.ballY,f.ballHeight??0].every(Number.isFinite) ||
               f.dots.some(a=>!Number.isFinite(a.x+a.y)))badCoordinates++;
        }
        for(const e of s.auditEntries??[]){
            if(e.kind!=='choice')continue;
            if(e.outcome==='alvo escolhido')add(targets,e.rule?.split(' · ')[1]??'reposição');
            else add(choices,e.outcome);
        }
        s.auditEntries=[];
        if(s.isHalftime||s.minute===75||s.finished){
            const energy=(['home','away'] as const).map(side=>{
                const a=activeStamina(s,side);
                return a.reduce((n,x)=>n+x,0)/a.length;
            });
            checkpoints.push({minute:s.minute,score:[s.homeGoals,s.awayGoals],energy});
        }
        if((s.clock?.elapsed??0)>175)throw Error('Relógio não encerrou');
    }
    const {homeStats:h,awayStats:a}=s,t=s.spatial!.telemetry,fin=t.finishing!.counts;
    const goals=archive.goals.length;
    const replay=archive.goals.reduce((sum,g)=>sum+(g.frames.length-1)*REPLAY_FRAME_MS/.75/1000,0);
    const finishing={home:opportunitySummary(fin.home),away:opportunitySummary(fin.away),
        total:opportunitySummary(combineFinishing([fin.home,fin.away]))};
    const base={...basis,home:s.homeGoals,away:s.awayGoals,checkpoints,duration:s.clock!.elapsed,
        homeStats:h,awayStats:a,replay,time,frames,whistles,wrongEnd,missing,badCoordinates,goals,
        corners:h.corners+a.corners,fouls:h.fouls+a.fouls,red:h.redCards+a.redCards,shots:h.shots+a.shots,
        onTarget:h.shotsOnTarget+a.shots,attempts:h.passesAttempted+a.passesAttempted,passes:h.passesCompleted+a.passesCompleted,
        xg:h.xg+a.xg,fatigue:[...s.initialHomeIds!.map(id=>s.homeStamina[id]),...s.initialAwayIds!.map(id=>s.awayStamina[id])].reduce((x,y)=>x+y,0)/22,
        choices,targets,kicks,finishing,carry:{home:t.carries?.home,away:t.carries?.away},possessionCounts:t.possessions?.counts,
        shotMap:t.shots,events:s.events.filter(e=>['red','goal','halftime','fulltime'].includes(e.type))};
    writeFileSync(name+'.json',JSON.stringify(base));
    // Permite conferir a mesma partida novamente sem voltar a simular.
    writeFileSync(name+'.state',JSON.stringify(s));
    try{
        const possessions=checkPossessions(s);
        assert(s.finished && s.minute===90 && s.clock!.elapsed>=90);
        assert.deepEqual(checkpoints.map(v=>v.minute),[45,75,90]);
        assert.equal(frames,s.clock!.elapsed*FRAMES_PER_MINUTE);
        assert.deepEqual([...periods],[1,2]);
        assert.equal(badCoordinates+missing+wrongEnd,0);
        assert.equal(goals,s.homeGoals+s.awayGoals);
        assert.equal(s.events.filter(e=>e.type==='goal').length,goals);
        assert.equal(s.events.filter(e=>e.type==='red').length,base.red);
        assert.equal(s.cornerLog?.length??0,base.corners);
        assert.equal(t.shots.length,base.shots);
        assert.equal(fin.home.shots,h.shots);
        assert.equal(fin.away.shots,a.shots);
        assert.equal(finishing.total.shots,possessions.total.shots);
        assert.equal(Object.values(t.players).reduce((n,p)=>n+p.tackles,0),h.tacklesWon+a.tacklesWon);
        for(const id of [s.homeClubId,s.awayClubId]){
            const report=buildPostMatchTacticalReport(s,id);
            assert.deepEqual(report.possessions,t.possessions?.counts);
            assert.deepEqual(report.finishing,fin);
        }
        writeFileSync(name+'.json',JSON.stringify({...base,possessions,verified:true}));
    }catch(e){failures.push(basis.fixture);console.error(basis.fixture,e)}
    console.log(basis.fixture,s.homeGoals,s.awayGoals,Math.round((Date.now()-before)/1000)+'s');
    s.microSteps=[];
}
assert.deepEqual(failures,[]);
