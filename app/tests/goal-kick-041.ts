import { orientSpatial } from '../src/engine/pitchOrientation';
// Exercícios isolados de tiro de meta, sem avançar partidas ou carreiras.
import assert from 'node:assert/strict';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { createLiveMatch, type LiveMatchState, type MatchMicroStep } from '../src/engine/matchEngine';
import { createSeededRng,rollD100 } from '../src/engine/playChain';
import { playSpatialMinute, STEP } from '../src/engine/spatialMatch';
import { goalKickArc, goalKickType } from '../src/engine/goalKick';
import { GRAVITY, descendingTime, travelBall } from '../src/engine/ballPhysics';
import { sampleBall } from '../src/engine/ballPlayback';
import { GoalReplayArchive } from '../src/engine/goalReplay';
import { MatchActors, matchLooks, readMatchScene } from '../src/engine/venue/actors';
import { broadcastCamera, type Tracking } from '../src/engine/venue/broadcast';
import { cameraMatrix, color, Mesh, project } from '../src/engine/venue/mesh';
import { BALL_REST_Y, TURF_Y } from '../src/engine/venue/scale';
import { ballShadow } from '../src/engine/venue/shadows';
import { limbs } from '../src/engine/venue/rig';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=save.fixtures[0];
const home=save.clubs.find(c=>c.id===fixture.homeClubId)!, away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
const near=(a:number,b:number,epsilon=1e-6)=>assert(Math.abs(a-b)<epsilon,a+' ≠ '+b);
type Side='home'|'away';
type Distribution=LiveMatchState['homeTactic']['inTransition']['gkDistribution'];
type Exercise='normal'|'erro'|'pressao'|'disputa';
const start={x:5.5,y:34},end={x:67,y:34};
const weak=goalKickArc(start,end,'longo',4,4), strong=goalKickArc(start,end,'longo',18,18);
assert(weak.destination.x<strong.destination.x);
near(strong.destination.x,end.x);
assert.equal(goalKickType('curto_zagueiros',19,16,5,5),'curto');
assert.equal(goalKickType('curto_zagueiros',19,16,.4,5),'elevado');

function check3D(m:LiveMatchState,frames:MatchMicroStep[],i:number) {
    const hit=frames[i].goalKick!, looks=matchLooks(m);
    const scene=(cursor:number)=>readMatchScene(m,{frames,cursor},looks);
    const actors=new MatchActors();
    const foot=(cursor:number,sign:number)=>{
        const frame=actors.prepare(scene(cursor),color(m.homeColor),color(m.awayColor),looks,new Mesh(),'day');
        const pose=frame.athletes.find(a=>a.appearance.look===looks.get(hit.id))!.pose;
        const offset=limbs.find(l=>l.side===sign)!.toe*16+12;
        return Array.from(pose.slice(offset,offset+3));
    };
    const gap=(a:number[],b:number[])=>Math.hypot(...a.map((n,k)=>n-b[k]));
    assert(gap(foot(i,hit.foot),scene(i).ball)<.19,'A chuteira precisa chegar à bola');
    assert(gap(foot(i-.24,-hit.foot),foot(i+.24,-hit.foot))<.015,'O pé de apoio deslizou');
    assert(scene(i).people.find(p=>p.id===hit.id)?.shot);
    assert(!frames[i].strike && frames[i].passTrailKind==='pass');
    const archive=new GoalReplayArchive();
    m.marks=[{kind:'switch',player:hit.id,frame:i+13,side:'home',minute:m.minute,path:[]}];
    archive.ingest(m);
    const replay=archive.tactical[0].frames;
    assert.deepEqual(replay[i].goalKick,hit);
    let tracking:Tracking|null=null;
    for(let cursor=i;cursor<=i+12;cursor+=.5){
        const ball=scene(cursor).ball;
        const j=Math.floor(cursor);
        if (!frames[j].ballFlight) break;
        const point=sampleBall(frames[j],frames[j+1],m,cursor-j);
        // Durante o amortecimento o 3D encontra a chuteira (também ver reception-042).
        const incoming=frames[j+1].reception&&cursor>j;
        if(incoming){
            const arrival=scene(j+1).ball;
            const diff=Math.hypot(ball[0]-point.x*1.05+52.5,ball[2]-point.y*.68+34);
            const expected=Math.hypot(arrival[0]-frames[j+1].ballX*1.05+52.5,arrival[2]-frames[j+1].ballY*.68+34);
            near(diff,expected*(cursor-j));
        }else{
            near(ball[0],point.x*1.05-52.5);
            near(ball[1],point.height+BALL_REST_Y);
            near(ball[2],point.y*.68-34);
        }
        near(gap(ball,readMatchScene(m,{frames:replay,cursor},looks).ball),0);
        const camera=broadcastCamera(ball,1.8,cursor*STEP,tracking);
        tracking=camera.state;
        const q=project(cameraMatrix(camera.eye,camera.target,1.8,camera.fov),ball,2,2);
        assert(q && q.x>0 && q.y>0 && q.x<2 && q.y<2,'Bola fora do enquadramento');
        const shadow=new Mesh();
        ballShadow(shadow,'day',ball);
        assert(shadow.vertices.length);
        for(let k=1;k<shadow.vertices.length;k+=6)assert(Math.abs(shadow.vertices[k]-TURF_Y)<.05);
    }
}

function kick(side:Side,period:1|2,order:Distribution,exercise:Exercise) {
    const m=createLiveMatch(fixture,home,away,{userClubId:home.id});
    const z=m.spatial!, sign=(side==='home'?1:-1)*(period===1?1:-1);
    const us=side==='home'?m.homeTactic:m.awayTactic;
    us.inTransition.gkDistribution=order;
    const id=us.slots.find(s=>s.macroHint==='GOL')!.playerId!;
    const keeper=[...m.homePlayers,...m.awayPlayers].find(p=>p.id===id)!;
    keeper.preferredFoot=period===2?'Esquerdo':'Direito';
    m.minute=period===1?4:58;
    m.clock={period,elapsed:m.minute,extra:0,announced:0,lost:0,first:0,eventCursor:0};
    orientSpatial(z,period);
    // Escolher só os dados de execução. Não simular partidas para achar um exemplo.
    for(let seed=1;seed<10000;seed++){
        const rng=createSeededRng(seed);
        rng(); rng();
        const accuracy=rollD100(rng);
        rng(); rng();
        if((exercise==='erro'?accuracy===100:accuracy<24) && rollD100(rng)<18){
            m.rngSeed=seed-m.minute*997;
            break;
        }
    }
    const spot={x:sign>0?5.5:99.5,y:34};
    z.ball={...spot,carrier:null,restart:'goal_kick',restartSide:side,wait:1,flight:null};
    let release=-1, precise=false, target='',presser='',reach=0;
    playSpatialMinute(m,true,Array.from({length:28},(_,frame)=>({frame,apply:state=>{
        const f=z.ball.flight;
        if(f?.goalKick && f.age===0 && release===-1){
            release=frame;
            assert.equal(f.from,id);
            assert.equal(f.offside,false);
            assert.equal(f.foot,period===1?1:-1);
            assert(f.vx*sign>0);
            assert(f.destination && f.target);
            precise=!!f.precise;
            target=f.target;
            reach=Math.hypot(f.destination.x-spot.x,f.destination.y-spot.y);
            const rival=z.agents.find(a=>a.side!==side && a.slot===6)!;
            if(exercise==='erro'){
                // Ninguém intervém no erro. O voo e o primeiro quique ficam observáveis.
                for(const a of z.agents)a.recoverUntil=100;
            } else if(exercise==='pressao'){
                presser=rival.id;
                Object.assign(rival,{x:spot.x+f.vx*.8,y:spot.y+f.vy*.8,vx:0,vy:0});
            } else if(exercise==='disputa'){
                for(const a of z.agents)if(a.id===target || a.id===rival.id){
                    Object.assign(a,{...f.destination,y:f.destination.y+(a.id===target?-.38:.38),vx:0,vy:0});
                }
            }
        }
        return state;
    }})));
    const frames=m.microSteps;
    assert(release>2,'Cobrança ausente');
    const launch=frames[release], v=launch.ballMotion!, type=launch.goalKick!.type;
    const prior=frames.slice(0,release);
    for(const frame of prior){
        near(frame.ballX*1.05,spot.x);near(frame.ballY*.68,34);near(frame.ballHeight!,0);
    }
    const gap=(f:MatchMicroStep)=>(spot.x-f.dots.find(p=>p.playerId===id)!.x*1.05)*sign;
    assert(Math.max(...prior.map(gap))>1.5 && gap(launch)>.1 && gap(launch)<.86);
    for(const p of launch.dots.filter(p=>p.team!==side)){
        assert((sign>0?p.x*1.05:105-p.x*1.05)>16.5||Math.abs(p.y*.68-34)>20.16);
    }
    const contact=frames.findIndex((f,i)=>i>release&&(f.aerialTouch||!f.ballFlight));
    assert(contact>release);
    const first=frames[contact];
    const peak=v.vz**2/(2*GRAVITY);
    assert.equal(precise,exercise!=='erro');
    let bounceSpeed:number|null=null;
    let distance=Math.hypot(first.ballX*1.05-spot.x,first.ballY*.68-spot.y);
    if(order==='curto_zagueiros'){
        assert.equal(type,'curto');
        near(v.vz,0);
        assert.equal(first.ballCarrierId,target);
    } else {
        assert.equal(type,order==='laterais'?'elevado':'longo');
        assert(peak>2 && v.vz>0 && launch.ballHeight===0);
        const flight=descendingTime(v.z,v.vz);
        const top=release+v.vz/GRAVITY/STEP;
        const frame=Math.floor(top);
        near(sampleBall(frames[frame],frames[frame+1],m,top-frame).height,peak);
        const j=release+Math.floor(flight/STEP);
        if(exercise==='erro'){
            const bounce=travelBall(v,v,flight);
            near(bounce.z,0);
            assert(bounce.vz>0 && bounce.speed<Math.hypot(v.vx,v.vy));
            bounceSpeed=bounce.speed;
            distance=bounce.distance;
            near(frames[j+1].ballMotion!.vx,travelBall(v,v,(j+1-release)*STEP).vx);
            assert(frames[j+1].ballMotion!.vz>0);
            assert(frames[j+1].ballMotion!.vx*sign>0);
        }
        if(exercise==='pressao'){
            const high=frames[release+3];
            const marker=high.dots.find(p=>p.playerId===presser)!;
            assert.notEqual(first.ballCarrierId,presser);
            assert(high.ballHeight!>2.4 && !high.ballCarrierId);
            assert(Math.hypot((high.ballX-marker.x)*1.05,(high.ballY-marker.y)*.68)<4);
            assert.equal(first.aerialTouch?.id,target);
        }
        if(first.aerialTouch){
            assert(!first.ballCarrierId && first.ballHeight!>.55);
            assert(frames[contact+1].ballFlight);
        }
        if(exercise==='disputa')assert(first.aerialTouch?.rival,'Disputa aérea ausente');
    }
    check3D(m,frames,release);
    console.log(JSON.stringify({side,period,order,exercise,type,reach,distance,peak,bounceSpeed,
        contact:bounceSpeed?'quique':first.aerialTouch?.kind??first.phaseLabel,
        time:bounceSpeed?descendingTime(v.z,v.vz):(contact-release)*STEP,height:first.ballHeight}));
}
kick('home',1,'curto_zagueiros','normal');
kick('away',2,'laterais','normal');
kick('home',1,'longo','pressao');
kick('away',1,'longo','erro');
kick('home',2,'longo','erro');
kick('away',2,'longo','disputa');
