// Somente lances isolados. --trace registra posição e velocidade a cada passo.
import assert from 'node:assert/strict';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { createLiveMatch, type LiveMatchState, type MatchMicroStep } from '../src/engine/matchEngine';
import { createSeededRng, rollD100 } from '../src/engine/playChain';
import { playSpatialMinute, STEP } from '../src/engine/spatialMatch';
import { rollingDrag } from '../src/engine/stadiumStories';
import { groundPassSpeed, missedControl, travelBall, descendingTime } from '../src/engine/ballPhysics';
import { sampleBall } from '../src/engine/ballPlayback';
import { readMatchScene } from '../src/engine/venue/actors';
import { BALL_REST_Y } from '../src/engine/venue/scale';
import { GoalReplayArchive } from '../src/engine/goalReplay';

function near(a:number,b:number) { assert(Math.abs(a-b)<1e-7, a+' ≠ '+b); }
const dry = {drag:rollingDrag(0,false),wet:false};
const wet = {drag:rollingDrag(0,true),wet:true};
const ground = {vx:14,vy:0,vz:0,z:0};
const falling = {vx:14,vy:2,vz:-4,z:.54};
const touchdown = descendingTime(falling.z,falling.vz);
assert(touchdown>0 && touchdown<STEP);
assert(groundPassSpeed(5,dry.drag)<groundPassSpeed(20,dry.drag));
for (const surface of [dry,wet]) {
    const at = travelBall(falling,surface,touchdown);
    near(at.z,0);
    assert(at.vz>0 && at.speed<Math.hypot(falling.vx,falling.vy));
    const rising = travelBall(falling,surface,STEP);
    assert(rising.z>0 && rising.z<falling.z);
    // Invariância à divisão do passo, inclusive quando o quique ocorre no meio.
    const split = travelBall(at,surface,STEP-touchdown);
    near(split.dx+at.dx,rising.dx);
    near(split.dy+at.dy,rising.dy);
    near(split.vx,rising.vx);
    near(split.z,rising.z);
    const encounter = travelBall(falling,surface,STEP,rising.distance*.8);
    near(travelBall(falling,surface,encounter.time).z,encounter.z);
    const rest = travelBall(falling,surface,10);
    near(rest.z,0); near(rest.vz,0); near(rest.speed,0);
    near(travelBall(ground,surface,10).distance,14**2/(2*surface.drag));
    const reverse = travelBall({...ground,vx:-.1},surface,STEP);
    near(reverse.vx,0); near(reverse.dx,-(.1**2)/(2*surface.drag));
}
assert(travelBall(falling,wet,STEP).z<travelBall(falling,dry,STEP).z);
assert(missedControl(ground,{vx:0,vy:0},6,0).vx>missedControl(ground,{vx:0,vy:0},18,0).vx);
near(missedControl(ground,{vx:0,vy:0},12,-.7).vy,-missedControl(ground,{vx:0,vy:0},12,.7).vy);

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=save.fixtures[0];
const club=(id:string)=>save.clubs.find(c=>c.id===id)!;
const home=club(fixture.homeClubId), away=club(fixture.awayClubId);
function setup(precise=true, rainy=false) {
    const m=createLiveMatch(fixture,home,away,{userClubId:home.id});
    const z=m.spatial!;
    m.homePitchQuality=0;
    m.matchConditions!.wet=rainy;
    m.rngSeed=7;
    for (const a of z.agents) a.recoverUntil=100;
    z.ball={x:25,y:12,carrier:null,restart:null,restartSide:'home',wait:0,flight:{
        side:'home',kind:'pass',from:z.agents[2].id,target:z.agents[3].id,
        origin:{x:25,y:12},destination:{x:30,y:12},...ground,age:0,precise,offside:false}};
    return m;
}
function clip(m:LiveMatchState,label:string,steps:number) {
    playSpatialMinute(m,true);
    const frames=m.microSteps.slice(0,steps+1);
    if(process.argv.includes('--trace')) {
        for (const [i,f] of frames.entries()) {
            const v=f.ballMotion;
            console.log(JSON.stringify({label,t:i*STEP,x:f.ballX*1.05,y:f.ballY*.68,z:f.ballHeight,
                vx:v?.vx??0,vy:v?.vy??0,vz:v?.vz??0,carrier:f.ballCarrierId,restart:f.ballRestart}));
        }
    }
    return frames;
}
function roll(vx:number,precise:boolean,rainy:boolean) {
    const m=setup(precise,rainy), drag=rainy?wet.drag:dry.drag;
    m.spatial!.ball.flight!.vx=vx;
    const frames=clip(m,'passe-'+vx+'-'+precise+'-'+rainy,Math.ceil(vx/drag/STEP)+1);
    for (const [i,f] of frames.entries()) {
        const dt=Math.min(i*STEP,vx/drag);
        near(f.ballX*1.05,25+vx*dt-.5*drag*dt**2);
        near(f.ballY*.68,12);
        near(f.ballMotion?.vx??0,Math.max(0,vx-drag*i*STEP));
        assert(!f.ballCarrierId && !f.ballRestart);
    }
    assert(!frames.at(-1)!.ballFlight);
    assert.equal(frames.at(-1)!.homeStats!.passesCompleted,0);
    return frames;
}
const strong=roll(14,true,false);
assert.deepEqual(strong.map(f=>f.ballX),roll(14,false,false).map(f=>f.ballX));
assert(strong[1].ballX*1.05<30 && strong[2].ballX*1.05>30);
assert(roll(6,false,false).at(-1)!.ballX*1.05<30); // Para antes da mira.
assert(roll(14,true,true).at(-1)!.ballX<strong.at(-1)!.ballX);

const out=setup();
Object.assign(out.spatial!.ball.flight!,{vx:0,vy:-14,destination:{x:25,y:9}});
const line=clip(out,'lateral',5);
assert(!line[4].ballRestart && line[5].ballRestart);
assert(line[5].runOut && line[5].ballY<-.11/.68);
near(out.microSteps[10].ballY,0);
assert.equal(line[5].ownerTeamId,away.id);
assert.equal(line[5].phaseLabel,'Lateral');

// Com a mesma trajetória, variar apenas a execução do primeiro toque.
function contact(roll:number, opponent=false) {
    const m=setup(), z=m.spatial!;
    const id=opponent?m.awayTactic.slots[3].playerId!:z.ball.flight!.target!;
    const receiver=z.agents.find(a=>a.id===id)!;
    Object.assign(receiver,{x:27,y:12,vx:0,vy:0,recoverUntil:undefined});
    const base=(m.clock?.elapsed??m.minute)*997;
    while (rollD100(createSeededRng(m.rngSeed+base))!==roll) m.rngSeed++;
    if(opponent) z.ball.flight!.kind='shot';
    const frames=clip(m,opponent?'bloqueio':roll===100?'dominio-ruim':'controle',2);
    if(opponent) {
        assert.equal(frames[1].phaseLabel,'Chute bloqueado');
        assert(frames[1].ballMotion!.vx<0 && frames[2].ballX<frames[1].ballX);
    } else if(roll===100) {
        assert.match(frames[1].phaseLabel,/Domínio escapou/);
        assert(!frames[1].ballCarrierId && frames[1].ballMotion!.vx>0 && frames[1].ballMotion!.vx<14);
        assert(frames[2].ballX>frames[1].ballX);
    } else {
        assert.equal(frames[1].ballCarrierId,id);
        assert.equal(frames[1].homeStats!.passesCompleted,1);
        assert(!frames[1].ballMotion);
    }
}
contact(1);
contact(100);
contact(1,true);

// Mesmo marcado como preciso, um passe fora do alcance não pode mudar
// de rumo na última amostra para encontrar o destinatário.
for(const precise of [true,false]){
    const m=setup(precise),z=m.spatial!;
    const receiver=z.agents.find(p=>p.id===z.ball.flight!.target)!;
    Object.assign(receiver,{x:26.45,y:13.42,vx:0,vy:0,recoverUntil:undefined});
    const frames=clip(m,'fora-do-alcance',1);
    assert(!frames[1].ballCarrierId&&frames[1].ballFlight);
    near(frames[1].ballX*1.05,25+travelBall(ground,dry,STEP).dx);
    near(frames[1].ballY*.68,12);
}

const m=setup();
Object.assign(m.spatial!.ball.flight!,falling);
const frames=clip(m,'quique',8);
const archive=new GoalReplayArchive();
// O arquivo compacto usa a mesma fila para um lance tático e para um gol.
m.microSteps=frames;
m.marks=[{kind:'switch',side:'home',player:m.homeTactic.slots[2].playerId!,minute:m.minute,frame:5,path:[]}];
archive.ingest(m);
const replay=archive.tactical[0].frames;
assert.equal(frames.length,replay.length);
function compare(sequence:MatchMicroStep[],cursor:number) {
    const i=Math.floor(cursor);
    const expected=travelBall(falling,dry,STEP*cursor);
    const point=sampleBall(sequence[i],sequence[i+1],m,cursor-i);
    near(point.x*1.05,25+expected.dx); near(point.y*.68,12+expected.dy); near(point.height,expected.z);
    const ball=readMatchScene(m,{frames:sequence,cursor}).ball;
    near(ball[0],point.x*1.05-52.5); near(ball[1],BALL_REST_Y+point.height); near(ball[2],point.y*.68-34);
}
for (const sequence of [frames,replay]) {
    for (const cursor of [0,.1,touchdown/STEP,.78,1.6,2.55,4.45,7.25,.78]) compare(sequence,cursor);
}
console.log('OK 2A · rolagem, alvo, pisos, quique, lateral, domínio, bloqueio, 2D, 3D e replay.');
