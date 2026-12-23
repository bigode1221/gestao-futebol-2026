import assert from 'node:assert/strict';
import { assignMarks, changeMarker, coverPoint, currentOrders, markingKey } from '../src/engine/marking';
import { createLiveMatch } from '../src/engine/matchEngine';
import { applyLiveTactic, playSpatialMinute } from '../src/engine/spatialMatch';
import { createNewGameSave } from '../src/engine/seasonEngine';
import type { MarkingOrder, TacticSlot } from '../src/engine/types';

const player = (id: string, x: number, y: number, macroHint: TacticSlot['macroHint'], roleId: TacticSlot['roleId']) =>
  ({ a: { id, x, y, marking: undefined as string | undefined }, slot: { macroHint, roleId } });
for (const dir of [1, -1]) {
  const x = (n: number) => dir === 1 ? n : 105 - n;
  const backs = [24,34,44].map((y,i) => player('d'+i,x(10),y,'DEF','cb_classic'));
  const rivals = [24,34,44].map((y,i) => player('a'+i,x(12),y,'ATA','st_target'));
  const ball = { x: x(13), y: 34 };
  const three = (orders?: Record<string,MarkingOrder>) => assignMarks(backs,rivals,ball,'a1',null,dir,orders);
  const first = three();
  assert.deepEqual([...first.values()].map(q => q.a.id).sort(), ['a0','a1','a2']);
  assert.equal(first.get('d1')?.a.id,'a1');
  const point = coverPoint(backs[0], rivals[0].a, ball, dir, 15);
  assert.ok((point.x-rivals[0].a.x)*dir < 0 && point.y > rivals[0].a.y);
  const tight = coverPoint({...backs[0], slot: {...backs[0].slot, individualInstruction:'marcar_forte'}}, rivals[0].a, ball, dir, 15);
  assert.ok(Math.abs(tight.x - rivals[0].a.x) < Math.abs(point.x - rivals[0].a.x));
  const manual = three({ d0: { kind:'specific', targetId:'a2', fixtureKey:'match' }, d2:{kind:'nearest'} });
  assert.equal(manual.get('d0')?.a.id,'a2');
  assert.equal(manual.get('d2')?.a.id,'a1');
  assert.equal(new Set(manual.values()).size,3);

  const short = backs.slice(0,2);
  const two = assignMarks(short,rivals,ball,null,'a0',dir,undefined);
  assert.deepEqual([...two.values()].map(q=>q.a.id).sort(),['a0','a1']);
  const dm = player('dm',x(17),40,'MEI','dm_destroyer');
  const keeper = player('gk',x(3),34,'GOL','gk_classic');
  const support = assignMarks([...short,dm,keeper],rivals,ball,null,'a0',dir,undefined);
  assert.equal(support.get('dm')?.a.id,'a2');
  assert.ok(!support.has('gk'));
  let switches = 0;
  for (let step=0;step<=20;step++) {
    rivals[0].a.y = 24+step;
    rivals[2].a.y = 44-step;
    const next = assignMarks(backs,rivals,ball,null,'a1',dir,undefined);
    assert.equal(new Set(next.values()).size,3);
    for (const q of backs) {
      const target = next.get(q.a.id)!.a.id;
      if (q.a.marking && target !== q.a.marking) switches++;
      q.a.marking = target;
    }
  }
  assert.equal(switches,2);
  assert.equal(backs[0].a.marking,'a2');
}

const save = createNewGameSave({ managerName:'Teste', managerNationality:'Brasil', userClubId:'' });
const f = save.fixtures[0], home = save.clubs.find(c=>c.id===f.homeClubId)!, away = save.clubs.find(c=>c.id===f.awayClubId)!;
const marker = home.tactic.slots[2].playerId!, target = away.tactic.slots[9].playerId!;
const specific = { kind:'specific', targetId:target, fixtureKey:markingKey(f) } as const;
home.tactic.markingOrders = { [marker]:specific };
assert.deepEqual(currentOrders(home.tactic, markingKey({...f,dateIso:'2099-05-05'})),{});
const transferred = changeMarker(home.tactic,marker,'sub');
assert.equal(transferred.markingOrders?.sub,specific);
assert.deepEqual(changeMarker(home.tactic,marker).markingOrders,{});
for (const reason of ['red','sub']) {
  const match = createLiveMatch(f,home,away,{userClubId:home.id});
  assert.deepEqual(match.homeTactic.markingOrders?.[marker], specific);
  if (reason==='red') match.awaySentOff.push(target);
  else match.awayTactic.slots.find(q=>q.playerId===target)!.playerId = match.awayTactic.benchIds[0];
  playSpatialMinute(match,false);
  playSpatialMinute(match,false);
  assert.equal(match.homeTactic.markingOrders?.[marker]?.kind,'nearest');
  assert.equal(match.events.filter(e=>e.text.includes('agora marca o mais próximo')).length,1);
  assert.deepEqual(home.tactic.markingOrders[marker], specific);
}
const live = createLiveMatch(f,home,away,{userClubId:home.id});
const nearest = { ...live.homeTactic, markingOrders:{ [marker]:{kind:'nearest'} as const } };
applyLiveTactic(live,'home',nearest);
assert.equal(live.homeTactic.markingOrders?.[marker]?.kind,'nearest');
applyLiveTactic(live,'home',{...nearest, markingOrders:undefined});
const defence = live.homeTactic.slots.filter(s=>s.macroHint==='DEF').slice(0,3);
const attack = live.awayTactic.slots.filter(s=>s.macroHint!=='GOL').slice(-3);
const z=live.spatial!;
for (const a of z.agents) {
  const i = defence.findIndex(s=>s.playerId===a.id), j = attack.findIndex(s=>s.playerId===a.id);
  a.x = i>=0 ? 8 : j>=0 ? 12 : 45;
  a.y = i>=0 ? 24+i*10 : j>=0 ? 24+j*10 : a.y;
}
z.ball = { x:11.35,y:34, carrier:attack[1].playerId, flight:null, restart:null, restartSide:'away',wait:0 };
z.lastSide = 'away';
let checked = false;
playSpatialMinute(live,true,[{frame:1,apply(s) {
  const agents = defence.map(slot=>s.spatial!.agents.find(a=>a.id===slot.playerId)!);
  assert.deepEqual(agents.map(a=>a.marking), attack.map(slot=>slot.playerId));
  assert.ok(agents[1].vx>0,'Portador deve sofrer pressão');
  checked = true;
  return s;
}}]);
assert.ok(checked);
console.log('OK: 3x3, cruzamentos, 2x3, volante, cobertura, pressão, ordens, troca, expulsão e tática ao vivo.');

// Replay a fixed 8-second 3v3 drill. Reset only the runners and carrier so
// each version sees the same movements without a random pass or turnover.
for (const cutback of [false, true]) {
  const state = createLiveMatch(f, home, away, {userClubId:home.id});
  delete state.homeTactic.markingOrders;
  const defenders = state.homeTactic.slots.filter(s=>s.macroHint==='DEF').slice(0,3);
  const runners = state.awayTactic.slots.filter(s=>s.macroHint!=='GOL').slice(-3);
  state.homeTactic.slots = defenders;
  state.awayTactic.slots = runners;
  const pitch = state.spatial!;
  defenders.forEach((slot,i) => {
    const q = pitch.agents.find(a=>a.id===slot.playerId)!;
    q.x = 10;
    q.y = 22+i*12;
  });
  const free = [0,0,0];
  const gaps: number[] = [];
  playSpatialMinute(state,false,Array.from({length:33},(_,frame)=>({frame,apply(s) {
    const line = pitch.agents.filter(a=>a.side==='home');
    const rivals = runners.map((slot,j) => {
      const q = pitch.agents.find(a=>a.id===slot.playerId)!;
      q.x = 12 + (cutback && frame>=16 && j===1 ? 4 : 0);
      q.y = cutback ? 22+j*12 : 34+(j-1)*(12-Math.min(frame,24));
      q.vx = q.vy = 0;
      return q;
    });
    const carrier = rivals[cutback && frame<16 ? 0 : 1];
    pitch.lastSide = 'away';
    pitch.hold = 0;
    pitch.ball = {...pitch.ball, x:carrier.x-.65, y:carrier.y, carrier:carrier.id, flight:null, restart:null};
    if (frame) {
      assert.equal(new Set(line.map(a=>a.marking).filter(Boolean)).size,3);
      rivals.forEach((r,j) => {
        const gap = Math.min(...line.map(a=>Math.hypot(r.x-a.x,r.y-a.y)));
        gaps.push(gap);
        if (gap>3.5) free[j]+=.25;
      });
    }
    return s;
  }})));
  const mean = gaps.reduce((a,b)=>a+b,0)/gaps.length;
  console.log({ drill:cutback?'passe para trás':'cruzamento de corridas', free, mean });
  assert.ok(mean < 3 && Math.max(...free) <= 3);
}
