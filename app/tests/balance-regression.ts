import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {createLiveMatch,simulateFullMatchFast,type LiveMatchState} from '../src/engine/matchEngine';
import {FRAMES_PER_MINUTE,playSpatialMinute,shortPassTrace} from '../src/engine/spatialMatch';
import {linkBonus,nearbyPairs,pairKey,startPairPeriod} from '../src/engine/partnerships';
import {createDefaultTactic} from '../src/engine/formations';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const f=save.fixtures[0],home=save.clubs.find(c=>c.id===f.homeClubId)!,away=save.clubs.find(c=>c.id===f.awayClubId)!;
for(const club of [home,away]){
  club.tactic=createDefaultTactic('4-2-3-1',club.players);
  club.partnerships={};
  for(const [a,b] of nearbyPairs(club.tactic)){
    for(const slot of [a,b]){
      const p=club.players.find(p=>p.id===slot.playerId)!;
      p.naturalRole=slot.roleId;
      for(const k of Object.keys(p.attributes) as (keyof typeof p.attributes)[])p.attributes[k]=18;
    }
    club.partnerships[pairKey(a,b)]={matches:6,minutes:500,scored:8,conceded:4,ratingMinutes:3650};
  }
}
const match=()=>createLiveMatch(f,home,away,{userClubId:home.id,showEngineAuditLog:true});
const m=match();
startPairPeriod(m);
for(const side of ['home','away'] as const) {
  const t=side==='home'?m.homeTactic:m.awayTactic;
  const [a,b]=nearbyPairs(t)[0],first=a.playerId!,second=b.playerId!;
  assert.equal(linkBonus(m,side,first,second),2);
  assert.equal(linkBonus(m,side,second,first),2);
  assert.equal(linkBonus(m,side,first,t.slots[0].playerId!),0);
  const role=a.roleId;
  a.roleId=role==='cb_classic'?'cb_ball_playing':'cb_classic';
  startPairPeriod(m);assert.equal(linkBonus(m,side,first,second),0);
  a.roleId=role;
  a.playerId=t.benchIds[0];startPairPeriod(m);
  assert.equal(linkBonus(m,side,a.playerId,second),0);
  a.playerId=first;startPairPeriod(m);assert.equal(linkBonus(m,side,first,second),2);
  (side==='home'?m.homeSentOff:m.awaySentOff).push(first);
  startPairPeriod(m);assert.equal(linkBonus(m,side,first,second),0);
}
assert.equal(shortPassTrace(20,20,100,2).finalPct,99);
assert.equal(shortPassTrace(12,12,100,1).finalPct,94);
const cpu=simulateFullMatchFast(f,home,away);
assert(cpu.activeLinks!.home.length && cpu.activeLinks!.away.length);
const cold=simulateFullMatchFast(f,{...home,partnerships:undefined},{...away,partnerships:undefined});
assert.deepEqual(cold.activeLinks,{home:[],away:[]});

// Same positions, fitness, teammates and seeds. Only the tested attribute changes.
function sample(drill:'livre'|'pressão'|'frontal'|'difícil',skill:number) {
  const s=match();
  s.rngSeed=35171;
  s.pairHistory=undefined;
  const pass=drill==='livre'||drill==='pressão';
  const id=s.homeTactic.slots[pass?5:10].playerId!,target=s.homeTactic.slots[6].playerId!;
  const actor=s.homePlayers.find(p=>p.id===id)!;
  actor.attributes[pass?'passe':'finalizacao']=skill;
  actor.preferredFoot='Ambidestro';
  s.homeTactic.inPossession.finalThird='rematar_sempre';
  const place=(state:LiveMatchState)=>{
    const z=state.spatial!;
    const x=pass?33:drill==='frontal'?97:87, y=drill==='difícil'?44:34;
    for(const q of z.agents) {
      q.vx=q.vy=0;q.intervention=undefined;
      q.x=q.side==='home'?(pass?x-.65:10):78;q.y=34;
      if(q.id===id){q.x=x-.65;q.y=y;}
      if(pass && q.id===target){q.x=x+11;q.y=35;}
      if(q.id===s.awayTactic.slots[0].playerId)q.x=104;
      if(drill==='pressão' && q.id===s.awayTactic.slots[2].playerId){q.x=x;q.y=36.8;}
    }
    z.ball={x,y,carrier:id,flight:null,restart:null,restartSide:'home',wait:0};
    z.lastSide='home';z.hold=4;z.challenge=undefined;z.lastPass=null;
    state.homeStamina[id]=100;
    return state;
  };
  for(let minute=1;minute<=14;minute++){
    s.minute=minute;
    playSpatialMinute(s,false,Array.from({length:FRAMES_PER_MINUTE},(_,frame)=>({frame,apply:place})));
  }
  const events=s.auditEntries!.filter(e=>e.actorId===id && (pass?e.kind==='pass' && e.targetId===target:e.kind==='shot' && e.summary.includes(': chute ')));
  assert(events.length>=100,drill+' '+events.length);
  const errors=events.filter(e=>e.outcome!==(pass?'execução precisa':'no alvo')).length;
  const pct=events.reduce((v,e)=>v+e.finalPct!,0)/events.length;
  console.log(JSON.stringify({drill,skill,n:events.length,errors,pct}));
  return pct;
}
for(const drill of ['livre','pressão','frontal','difícil'] as const) {
  const normal=sample(drill,11),expert=sample(drill,19);
  assert(expert>normal,drill);
  if(drill==='livre'||drill==='frontal')assert(expert>=95,drill);
}

const live=simulateFullMatchFast(f,home,away,{userClubId:home.id,showEngineAuditLog:true});
for(const side of ['home','away'] as const){
  const entries=live.auditEntries!.filter(e=>e.teamSide===side);
  const links=entries.filter(e=>e.modifiers.some(v=>v.label==='Entrosamento da dupla'));
  assert(links.some(e=>e.summary.includes(' | execução ')),side);
  assert(links.some(e=>e.summary.includes(': recepção')),side);
  console.log(JSON.stringify({side,links:links.length,
    inaccurate:entries.filter(e=>e.summary.includes(' | execução ') && e.outcome!=='execução precisa').length,
    intercepted:entries.filter(e=>e.outcome==='interceptado').length,
    badControl:entries.filter(e=>e.summary.includes(': recepção') && e.outcome==='falhou').length}));
}

// Replay the same fast ball to a midfielder. Only the pair history changes.
// An accurate pass followed by a failed touch belongs to the receiver.
function firstTouches(warm:boolean){
  const game=match();
  const from=game.homeTactic.slots[5].playerId!,to=game.homeTactic.slots[6].playerId!;
  const target=game.homePlayers.find(p=>p.id===to)!;
  target.attributes.primeiroToque=11;
  if(!warm)game.pairHistory=undefined;
  const launch=(s:LiveMatchState)=>{
    const z=s.spatial!;
    for(const a of z.agents){
      a.x=a.id===to?39:15;a.y=34;a.vx=a.vy=0;
    }
    z.referee={x:70,y:30};
    z.ball={x:35,y:34,carrier:null,restart:null,restartSide:'home',wait:0,
      flight:{kind:'pass',side:'home',from,target:to,origin:{x:25,y:34},destination:{x:40,y:34},
        precise:true,vx:29,vy:0,vz:0,z:0,age:.4,offside:false}};
    return s;
  };
  const before=game.homeRatings[to];
  for(let i=1;i<=4;i++){
    game.minute=i;
    playSpatialMinute(game,false,Array.from({length:FRAMES_PER_MINUTE},(_,frame)=>({frame,apply:launch})));
  }
  const touches=game.auditEntries!.filter(e=>e.actorId===to && e.summary.includes(': recepção'));
  assert.equal(touches.length,4*FRAMES_PER_MINUTE);
  const losses=touches.filter(e=>e.outcome==='falhou').length;
  assert(Math.abs(before-game.homeRatings[to]-.06*losses)<1e-6);
  return {rolls:touches.map(e=>e.roll),losses};
}
const withoutHistory=firstTouches(false),strong=firstTouches(true);
assert.deepEqual(strong.rolls,withoutHistory.rolls);
assert(strong.losses<withoutHistory.losses);
console.log(JSON.stringify({touches:strong.rolls.length,withoutHistory:withoutHistory.losses,strong:strong.losses}));
