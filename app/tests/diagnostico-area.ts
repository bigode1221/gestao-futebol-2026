// Cenários controlados para comparar a decisão, sem simular a conversão do chute.
import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch,type LiveMatchState} from '../src/engine/matchEngine';
import {FRAMES_PER_MINUTE,playSpatialMinute} from '../src/engine/spatialMatch';

import {finishWindow} from '../src/engine/boxPlay';
import {readMatchScene,matchLooks,MatchActors} from '../src/engine/venue/actors';
import {limbs} from '../src/engine/venue/rig';
import {color,Mesh} from '../src/engine/venue/mesh';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=save.fixtures[0];
const club=(id:string)=>save.clubs.find(c=>c.id===id)!;
const scenarios=[
  {name:'8 m, marcador atrás',depth:8,offset:0,marker:[11,0]},
  {name:'12 m, isolado',depth:12,offset:0},
  {name:'12 m, marcador atrás',depth:12,offset:0,marker:[15,0]},
  {name:'12 m, defensor fora da linha',depth:12,offset:0,marker:[7,6]},
  {name:'12 m, centro bloqueado',depth:12,offset:0,marker:[7,0]},
  {name:'12 m, 6 m fora do eixo',depth:12,offset:6},
  {name:'Linha de fundo, apoio central',depth:2,offset:11},
];

const report=scenarios.map(({name,depth,offset,marker})=>{
  const totals={chute:0,passe:0,ajuste:0,outro:0};
  for(const side of ['home','away'] as const){
    const match=createLiveMatch(fixture,club(fixture.homeClubId),club(fixture.awayClubId),{userClubId:fixture.homeClubId});
    const home=side==='home',x=(d:number)=>home?105-d:d;
    const ours=(home?match.homeTactic:match.awayTactic).slots;
    const rivals=(home?match.awayTactic:match.homeTactic).slots;
    const striker=ours[10].playerId!,support=ours[7].playerId!;
    const setup=(m:LiveMatchState)=>{
      const z=m.spatial!;
      for(const a of z.agents){
        // As distâncias são medidas a partir da linha de gol. As duas equipes
        // recebem a mesma situação em sentidos opostos, com bola dominada.
        const [distance,lateral]=a.id===striker?[depth+.65,offset]:
          a.id===rivals[0].playerId?[1.5,0]:
          a.id===support?(depth===2?[9,0]:[15,-8]):
          marker&&a.id===rivals[2].playerId?marker:[36+a.slot,2*a.slot-10];
        a.x=x(distance);a.y=34+lateral;a.vx=a.vy=0;
        a.intervention=a.recoverUntil=a.marking=undefined;
      }
      z.ball={x:x(depth),y:34+offset,carrier:striker,flight:null,restart:null,restartSide:side,wait:0};
      z.lastSide=side;z.hold=1;z.lastPass=null;z.challenge=undefined;
      return m;
    };
    match.minute=1;
    match.rngSeed=219;
    // O motor registra a escolha antes de recolocar os atletas para a tentativa seguinte.
    playSpatialMinute(match,false,Array.from({length:FRAMES_PER_MINUTE},(_,frame)=>({frame,apply:setup})));
    const choices=match.auditEntries!.filter(e=>e.actorId===striker&&e.kind==='choice'
      && (e.summary==='Finalização imediata'||e.summary==='Propensão de finalização'||e.outcome==='Conduzir'));
    assert(choices.length<=FRAMES_PER_MINUTE);
    totals.chute+=choices.filter(e=>e.outcome==='Chute').length;
    totals.passe+=choices.filter(e=>e.outcome==='Passe').length;
    totals.ajuste+=choices.filter(e=>e.outcome==='Conduzir').length;
    totals.outro+=FRAMES_PER_MINUTE-choices.length;
  }
  return {cenario:name,...totals};
});
console.table(report);
assert.equal(report[0].chute,144);
for(const r of report.slice(1,4))assert(r.chute>=137,r.cenario);
assert(report[4].chute<report[2].chute,'O bloqueio frontal deve mudar a escolha');
assert.equal(report.at(-1)!.passe,144);

for(const side of ['home','away'] as const){
  const home=side==='home',sign=home?1:-1;
  const point=(depth:number,offset=0)=>({x:home?105-depth:depth,y:34+offset});
  const g=point(1.5);
  const marker=point(8,2);
  assert(finishWindow(point(12),sign,[marker],g).clear);
  const closing=finishWindow(point(12),sign,[{...marker,vy:-8}],g);
  assert(!closing.clear && closing.blockTime<.3);
  assert(finishWindow(point(6),sign,[],point(8)).beaten);
  assert(finishWindow(point(6),sign,[],point(4)).closing);

  for(const kind of ['abafada','assistência','impedimento','rebote','cruzamento','chute'] as const){
    const m=createLiveMatch(fixture,club(fixture.homeClubId),club(fixture.awayClubId),{userClubId:fixture.homeClubId});
    const ours=(home?m.homeTactic:m.awayTactic).slots;
    const rivals=(home?m.awayTactic:m.homeTactic).slots;
    const id=ours[10].playerId!,support=ours[7].playerId!,keeper=rivals[0].playerId!;
    const foot=home?1:-1;
    (home?m.homePlayers:m.awayPlayers).find(p=>p.id===id)!.preferredFoot=home?'Destro':'Esquerdo';
    const square=kind==='assistência'||kind==='impedimento';
    const ball=point(8,square?5:0);
    const setup=(state:LiveMatchState)=>{
      const z=state.spatial!;
      for(const a of z.agents){
        const pos=a.id===id?point(8.65,square?5:0):
          a.id===keeper?(square?point(5.6,5):kind==='abafada'?point(7.6):g):
          a.id===support&&square?point(kind==='assistência'?8.6:4,-1.5):point(32+a.slot,a.slot);
        Object.assign(a,pos,{vx:0,vy:0,intervention:undefined,recoverUntil:undefined});
      }
      z.ball={...ball,carrier:id,flight:null,restart:null,restartSide:side,wait:0};
      z.lastSide=side;z.hold=1;z.lastPass=null;z.challenge=undefined;
      if(kind==='rebote'||kind==='cruzamento'){
        const cross=kind==='cruzamento',origin=point(8.65,2);
        z.ball={...z.ball,...origin,carrier:null,flight:{
          kind:cross?'cross':'loose',side:cross?side:home?'away':'home',origin,
          from:cross?support:keeper,target:cross?id:null,offside:false,
          vx:0,vy:-10,z:cross?1.7:0,vz:0,age:.5,rebound:!cross,precise:cross,
        }};
      }
      return state;
    };
    m.minute=1;m.rngSeed=219;
    playSpatialMinute(m,true,Array.from({length:8},(_,i)=>({frame:8*i,apply:setup})));
    const frames=m.microSteps;
    const starts=frames.filter((_,i)=>i%8===1&&i<64);
    if(kind==='abafada'){
      assert(starts.every(f=>f.keeperHands===keeper));
    }else if(kind==='assistência'){
      const passes=m.auditEntries!.filter(e=>e.actorId===id&&e.targetId===support&&e.outcome==='alvo escolhido');
      assert(passes.length>=starts.length);
      assert(starts.every(f=>f.ballFlight&&!f.strike));
      assert(m.auditEntries!.some(e=>e.rule?.includes('Passe para chance superior')));
    }else if(kind==='rebote'||kind==='cruzamento'){
      // A bola só pode ser finalizada se houver domínio.
      assert(starts.some(f=>f.strike?.id===id && (kind==='rebote'||f.ballAction?.kind==='header')),side+' '+kind);
    }else{
      assert(starts.every(f=>f.strike?.id===id),side+' '+kind);
    }
    if(kind!=='chute')continue;
    const looks=matchLooks(m),actors=new MatchActors();
    const strike=limbs.find(l=>l.side===foot)!,plant=limbs.find(l=>l.side!==foot)!;
    assert.equal(frames[1].strike?.foot,foot);
    const at=(cursor:number)=>{
      const scene=readMatchScene(m,{frames,cursor},looks);
      scene.people=scene.people.filter(p=>p.id===id);
      const {pose}=actors.prepare(scene,color('#ff0000'),color('#0000ff'),looks,new Mesh(),'day').athletes[0];
      const joint=(bone:number)=>Array.from(pose.slice(16*bone+12,16*bone+15));
      return {ball:scene.ball,boot:joint(plant.boot),toe:joint(strike.toe)};
    };
    const back=at(.45),contact=at(1),through=at(1.35);
    for(let i=0;i<3;i++){
      assert(Math.abs(back.boot[i]-through.boot[i])<.005,'Pé de apoio deslizou');
    }
    const gap=Math.hypot(...contact.ball.map((v,i)=>v-contact.toe[i]));
    assert(gap>=.10&&gap<.17,'Chuteira fora da bola');
    assert((contact.toe[0]-back.toe[0])*sign>.65 && (through.toe[0]-contact.toe[0])*sign>.45);
    assert(through.toe[1]>contact.toe[1]+.25);
  }
}
console.log('OK nas duas áreas, incluindo a posição das chuteiras no contato.');
