// Intervalo e lances isolados. Nenhuma partida completa.
import assert from 'node:assert/strict';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { createLiveMatch, stepMatchMinute, type LiveMatchState, type MatchMicroStep } from '../src/engine/matchEngine';
import { applyLiveTactic, playSpatialMinute, spatialFrame, type LiveEdit } from '../src/engine/spatialMatch';
import { framePeriod, heatCell, orientSpatial, pitchPeriod, tacticalPoint, type Period } from '../src/engine/pitchOrientation';
import { GoalReplayArchive } from '../src/engine/goalReplay';
import { readMatchScene } from '../src/engine/venue/actors';
import { broadcastCamera, chanceLevel } from '../src/engine/venue/broadcast';
import { cameraMatrix, project } from '../src/engine/venue/mesh';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=save.fixtures[0];
const home=save.clubs.find(c=>c.id===fixture.homeClubId)!,away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
const setup=()=>createLiveMatch(fixture,home,away,{userClubId:home.id});
const m=setup(), near=(a:number,b:number)=>assert(Math.abs(a-b)<1e-6,a+' ≠ '+b);
const teams=['home','away'] as const;
const identity=[m.homeClubId,m.awayClubId,m.homeColor,m.awayColor];
const keepers=teams.map(team=>m.dots.find(p=>p.team===team && p.slotIndex===0)!.playerId);

function checkEnds(label:string,frames:MatchMicroStep[],cursor:number,period:Period) {
    const frame=frames[cursor], scene=readMatchScene(m,{frames,cursor});
    assert.equal(framePeriod(frame,m),period);
    const fixed=cameraMatrix([8,88,62],[0,0,0],16/9,49);
    const opposite=cameraMatrix([-8,88,-62],[0,0,0],16/9,49);
    const tv=broadcastCamera(scene.ball,16/9,scene.time,null,scene.danger);
    assert(project(cameraMatrix(tv.eye,tv.target,16/9,tv.fov),scene.ball,1600,900));
    const values=teams.flatMap((team,i)=>{
        const sign=(period===1?1:-1)*(team==='home'?1:-1);
        const dot=frame.dots.find(p=>p.playerId===keepers[i])!;
        const actor=scene.people.find(p=>p.id===dot.playerId)!;
        assert(actor.keeper && actor.team===team && dot.team===team);
        assert((50-dot.x)*sign>0 && actor.x*sign<0);
        near((dot.x-50)*1.05,actor.x);
        const screen=(matrix:Float32Array)=>project(matrix,[actor.x,0,actor.z],1600,900)!.x;
        assert((screen(fixed)-800)*sign<0 && (screen(opposite)-800)*sign>0);
        const line=frame.dots.filter(p=>p.team===team).map(p=>(50-p.x)*1.05*sign).sort((a,b)=>b-a)[1];
        const flag=scene.people.find(p=>p.id===(sign>0?'assistant-south':'assistant-north'))!;
        near(-sign*flag.x,Math.max(0,line,sign*(50-frame.ballX)*1.05));
        return [dot.x.toFixed(1),actor.x.toFixed(1)];
    });
    assert.deepEqual([m.homeClubId,m.awayClubId,m.homeColor,m.awayColor],identity);
    console.log([label,period,...values].join(','));
}
console.log('instante,tempo,mandante_2D_pct,mandante_3D_m,visitante_2D_pct,visitante_3D_m');
checkEnds('início',[spatialFrame(m,m.spatial!)],0,1);
m.minute=44;m.rngSeed=577;
m.clock={period:1,elapsed:44,announced:1,lost:60,first:0,extra:0,eventCursor:0};
stepMatchMinute(m,home.id);
assert(!m.isHalftime);
checkEnds('45',m.microSteps,m.microSteps.length-1,1);
stepMatchMinute(m,home.id);
assert(m.isHalftime && m.clock.extra===1);
assert.equal(pitchPeriod(m),1);
const paused=m.microSteps;
checkEnds('45+1',paused,paused.length-1,1);
const resume=structuredClone(m), score=[m.homeGoals,m.awayGoals];
stepMatchMinute(m,home.id);
const kickoff=m.microSteps[0];
assert.equal(kickoff.ownerTeamId,away.id);
assert.deepEqual([kickoff.homeGoals,kickoff.awayGoals],score);
near(kickoff.ballX,50);near(kickoff.ballY,50);
checkEnds('46 saída',m.microSteps,0,2);
checkEnds('46 após saída',m.microSteps,1,2);
checkEnds('45+1 revisto',paused,paused.length-1,1);
stepMatchMinute(resume,home.id,{skipMicroSteps:true});
assert.deepEqual(resume.spatial,m.spatial);
assert.deepEqual(resume.dots,m.dots);
assert.equal(m.spatial?.pitchPeriod,2);
const ref=readMatchScene(m,null).people.find(p=>p.id==='referee')!;
near(ref.x,m.spatial!.referee!.x-52.5);
near(ref.z,m.spatial!.referee!.y-34);
assert.equal(heatCell(12,1),12);
assert.equal(heatCell(12,2),47);
const original=structuredClone(m.dots);
applyLiveTactic(m,'home',structuredClone(m.homeTactic));
for(const p of m.dots){
    const before=original.find(o=>o.playerId===p.playerId)!;
    near(before.x,p.x);near(before.y,p.y);
}
stepMatchMinute(m,home.id,{edits:[{frame:3,apply:s=>{
    assert.equal(s.spatial!.pitchPeriod,2);
    const id=keepers[0];
    const keeper=s.spatial!.agents.find(p=>p.id===id)!;
    assert(keeper.x>52.5);
    near(keeper.x,s.dots.find(p=>p.playerId===id)!.x*1.05);
    return applyLiveTactic(s,'away',structuredClone(s.awayTactic));
}}]});
checkEnds('47',m.microSteps,m.microSteps.length-1,2);
for(const team of teams){
    const slot={x:15,y:75}, before=tacticalPoint(slot,team,1),after=tacticalPoint(slot,team,2);
    near(before.x+after.x,100);near(before.y+after.y,100);
}

// Repetir a mesma sequência em cada sentido, sem depender da tática da IA.
const clips=setup(),archive=new GoalReplayArchive();
if(clips.rules)clips.rules={...clips.rules,videoReview:false};
function exercise(s:LiveMatchState,period:Period){
    s.minute=period===1?20:46;
    s.clock={period,elapsed:s.minute,announced:0,lost:0,extra:0,eventCursor:s.events.length,first:0};
    s.rngSeed=7348-s.minute*997;
    orientSpatial(s.spatial!,period);
    const sign=period===1?1:-1;
    const point=(x:number,y:number)=>period===1?{x,y}:{x:105-x,y:68-y};
    type Ball=NonNullable<LiveMatchState['spatial']>['ball'];
    const edits:LiveEdit[]=[];
    const cue=(frame:number,x:number,y:number,change:(b:Ball,from:string)=>void)=>{
        edits.push({frame,apply:state=>{
            const z=state.spatial!;
            if(frame===13||frame===18){
                const placed=frame===13?point(104.75,.25):point(65,0);
                near(z.ball.x,placed.x);near(z.ball.y,placed.y);
            }
            z.runOut=undefined;z.visualAt=undefined; z.impact=undefined;z.throwMotion=undefined;
            const b:Ball={...point(x,y),restart:null,restartSide:'home',carrier:null,wait:0,flight:null};
            z.ball=b;
            const from=z.agents.find(p=>p.side==='home'&&p.slot===9)!.id;
            change(b,from);
            return state;
        }});
    };
    cue(0,77,19,b=>{b.restart='free_kick';b.wait=6;});
    cue(4,94,34,b=>{b.restart='penalty';b.wait=2;});
    function flight(frame:number,x:number,y:number,vx:number,vy:number,kind:'goal'|'corner'|'throw'|'offside'){
        cue(frame,x,y,(b,from)=>{
            const z=s.spatial!;
            for(const a of z.agents)Object.assign(a,{x:52,y:12+a.slot*3,vx:0,vy:0});
            const side=kind==='corner'||kind==='throw'?'away':'home';
            const target=z.agents.find(a=>a.side==='home'&&a.slot===10)!;
            const offside=kind==='offside';
            if(offside)Object.assign(target,point(x+2,y));
            b.flight={kind:kind==='goal'?'shot':'pass',side,
                from:side==='home'?from:z.agents.find(a=>a.side===side&&a.slot===4)!.id,
                target:offside?target.id:null,origin:point(x,y),vx:sign*vx,vy:sign*vy,z:0,vz:0,age:0,
                offside,beyondAtKick:offside?[target.id]:[],goalRoll:1};
        });
    }
    flight(8,103,13,16,0,'corner');
    flight(13,65,1,0,-15,'throw');
    flight(18,81,25,14,0,'offside');
    flight(23,102,34,20,0,'goal');
    playSpatialMinute(s,true,edits);
    const frames=s.microSteps;
    const at=(i:number,x:number,y:number)=>{
        const pos=point(x,y);
        near(frames[i].ballX*1.05,pos.x);near(frames[i].ballY*.68,pos.y);
        assert(frames[i].ballRestart);
    };
    at(0,77,19);at(4,94,34);// Durante o primeiro segundo a câmera acompanha a bola além da linha (0.42).
    assert(frames[10].runOut && frames[10].restartKind==='corner' && (frames[10].ballX-50)*sign>50);
    assert(frames[15].runOut && frames[15].restartKind==='throw' && (frames[15].ballY-50)*sign< -50);

    assert.equal(frames[19].homeStats?.offsides,period);
    const linesman=readMatchScene(s,{frames,cursor:19}).people.find(p=>p.flagRaised);
    assert.equal(linesman?.id,period===1?'assistant-north':'assistant-south');
    assert.equal(frames[24].impact?.kind,'net');
    assert.equal(chanceLevel(frames[24]),1);
    assert.equal(frames[24].homeGoals,period);
    assert.equal(frames[24].awayGoals,0);
    const goal=s.events.find(e=>e.minute===s.minute && e.type==='goal')!;
    assert.equal(goal.teamId,home.id);
    assert((goal.zoneX-50)*sign>49);
    archive.ingest(s);
}
exercise(clips,1);exercise(clips,2);
assert.equal(archive.goals.length,2);
for(const [index,goal] of archive.goals.entries()){
    assert.equal(goal.teamSide,'home');
    assert(goal.frames.every(frame=>framePeriod(frame,clips)===index+1));
    const shot=readMatchScene(clips,{frames:goal.frames,cursor:goal.frames.length-1});
    assert.equal(shot.net?.side,index===0?1:-1);
    assert.equal(shot.danger,1);
}
console.error('OK intervalo, pausa, edição, câmeras, laterais, faltas, pênaltis, escanteios, impedimentos, assistentes e replays.');
