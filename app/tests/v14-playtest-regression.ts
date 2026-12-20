import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { applyFormationChange, createDefaultTactic, mapTacticLineup, swapLineupSlots } from '../src/engine/formations';
import { createLiveMatch, simulateFullMatchFast, stepMatchMinute } from '../src/engine/matchEngine';
import { benchAvailability, finalRating, orient, settleDiscipline } from '../src/engine/phase2Match';
import { createNewGameSave, getNextUserFixture } from '../src/engine/seasonEngine';
import { applyLiveTactic, shortPassTrace, spatialDots } from '../src/engine/spatialMatch';
import { updateLineupPreset } from '../src/engine/lineupPresets';
import { changeShirtNumber, ensureClubShirtNumbers, validShirtNumber } from '../src/engine/shirtNumbers';
import { rateAction, refreshLiveRatings, STARTING_RATING } from '../src/engine/playerRatings';
import { migrateSave } from '../src/engine/storage';
import { CHANGELOG, GAME_VERSION } from '../src/engine/changelog';
import type { TeamTactic, RoleId } from '../src/engine/types';

const save = createNewGameSave({ managerName: 'QA V14', managerNationality: 'Brasil', userClubId: '' });
const fixture = getNextUserFixture(save)!;
const home = structuredClone(save.clubs.find(c => c.id === fixture.homeClubId)!);
const away = save.clubs.find(c => c.id === fixture.awayClubId)!;
home.tactic = createDefaultTactic('4-3-3', home.players);
const ids = (t: TeamTactic) => t.slots.map(s => s.playerId).filter(Boolean).sort();
const player = (id: string | null) => home.players.find(p => p.id === id)!;
const playmaker = player(home.tactic.slots[6].playerId);
const volante = player(home.tactic.slots[5].playerId);
Object.assign(playmaker, { naturalRole: 'am_playmaker', macroPosition: 'MEI' });
Object.assign(volante, { naturalRole: 'dm_destroyer', macroPosition: 'MEI' });

const state = () => createLiveMatch(fixture, home, away, { userClubId: home.id });
const live = state();
assert.equal(live.liveDisplayedRatings!.values[playmaker.id], 6.5);
stepMatchMinute(live, home.id);
const favourite = player(live.homeTactic.slots[2].playerId);
const before = { stamina: live.homeStamina[favourite.id], time: live.spatial!.playerSeconds![favourite.id], pos: live.dots.find(d => d.playerId === favourite.id)! };
live.spatial!.yellow[favourite.id] = 1;
const swapped = swapLineupSlots(live.homeTactic, 2, 3);
assert.equal(swapped.slots[3].playerId, favourite.id);
assert.equal(swapLineupSlots(live.homeTactic, 0, 2), live.homeTactic);
assert.equal(swapLineupSlots(live.homeTactic, 0, 2, true).slots[0].playerId, favourite.id);
assert.equal(swapped.slots[2].roleId, live.homeTactic.slots[2].roleId);
applyLiveTactic(live, 'home', swapped);
assert.equal(live.homeSubsUsed, 0);
assert.equal(live.homeStamina[favourite.id], before.stamina);
assert.equal(live.spatial!.yellow[favourite.id], 1);
assert.equal(live.spatial!.playerSeconds![favourite.id], before.time);
assert.equal(live.spatial!.agents.find(a => a.id === favourite.id)!.slot, 3);
assert.equal(live.dots.find(d => d.playerId === favourite.id)!.x, before.pos.x);
const newFormation = applyFormationChange(live.homeTactic, '4-2-3-1', live.homePlayers);
assert.deepEqual(ids(newFormation), ids(swapped));
assert.equal(newFormation.slots.find(s => s.label === 'MEI 10')!.playerId, playmaker.id);
assert.equal(newFormation.slots.find(s => s.roleId === 'dm_destroyer')!.playerId, volante.id);
applyLiveTactic(live, 'home', newFormation);
assert.equal(live.dots.find(d => d.playerId === favourite.id)!.shirtNumber, before.pos.shirtNumber);

const original = state(), edited = state();
stepMatchMinute(original, home.id);
stepMatchMinute(edited, home.id, { edits: [{ frame: 24, apply: s =>
  applyLiveTactic(s, 'home', swapLineupSlots(s.homeTactic, 2, 3)) }] });
assert.deepEqual(edited.microSteps.slice(0, 24), original.microSteps.slice(0, 24));
assert.equal(edited.microSteps[24].dots.find(d => d.playerId === favourite.id)!.slotIndex, 3);
assert.equal(edited.microSteps[24].homeGoals, original.microSteps[24].homeGoals);
assert.equal(edited.microSteps[24].dots.find(d => d.playerId === favourite.id)!.stamina,
  original.microSteps[24].dots.find(d => d.playerId === favourite.id)!.stamina);

let shout = state();
shout.minute = 70; shout.homeGoals = 3; shout.awayGoals = 5;
shout.events.push({ minute: 67, teamId: home.id, type: 'goal', zoneX: 99, zoneY: 50, text: 'Gol' });
shout = orient(shout, 'home', 'shout', 'Incentivar');
assert.equal(shout.bench!.home!.delta, 9);
assert.equal(shout.auditEntries!.at(-1)!.benchReason, 'positivo');
assert.deepEqual(benchAvailability(shout, 'home'), { remaining: 12, used: 1 });
shout.minute = 74;
shout = orient(shout, 'home', 'shout', 'Incentivar');
assert.match(shout.bench!.home!.feedback!, /cooldown de 12 min/);
assert.equal(shout.auditEntries!.at(-1)!.benchReason, 'cooldown');
assert.deepEqual(benchAvailability(shout, 'home'), { remaining: 8, used: 1 });
shout.minute = 82;
shout = orient(shout, 'home', 'shout', 'Elogiar');
assert.equal(shout.auditEntries!.at(-1)!.benchReason, 'contexto');
assert.match(shout.bench!.home!.feedback!, /perdendo/);
for (const [mine, theirs] of [[0, 0], [0, 2], [1, 3], [3, 5]]) {
  const s = Object.assign(state(), { homeGoals: mine, awayGoals: theirs, minute: 60 });
  assert(orient(s, 'home', 'shout', 'Incentivar').bench!.home!.delta > 0);
}

assert.equal(shortPassTrace(5, 5, 0).finalPct, 88);
assert.equal(shortPassTrace(20, 20, 100).finalPct, 95);
const ball = state();
const spatial = ball.spatial!;
for (const a of spatial.agents) Object.assign(a, { x: a.side === 'home' ? 18 : 85, y: 12 + a.slot * 4, vx: 0, vy: 0 });
const closest = spatial.agents.find(a => a.side === 'home' && a.slot === 6)!;
const other = spatial.agents.find(a => a.side === 'away' && a.slot === 5)!;
Object.assign(closest, { x: 49, y: 34 });
Object.assign(other, { x: 60, y: 34 });
Object.assign(spatial.ball, { x: 52.5, y: 34, carrier: null, restart: null, flight: null });
stepMatchMinute(ball, home.id);
assert(ball.microSteps[1].dots.find(d => d.playerId === closest.id)!.x > 49 / 105 * 100);
assert(ball.microSteps[1].dots.find(d => d.playerId === other.id)!.x < 60 / 105 * 100);
assert.equal(ball.microSteps.find(f => f.ballCarrierId)?.ballCarrierId, closest.id);

const notes = state();
for (let i = 1; i <= 10; i++) {
  stepMatchMinute(notes, home.id);
  if (i === 10) assert.equal(notes.liveDisplayedRatings!.minute, 10);
  for (let j = 1; j < notes.microSteps.length; j++) {
    const previous = notes.microSteps[j - 1], current = notes.microSteps[j];
    if (previous.liveDisplayedRatings === current.liveDisplayedRatings) continue;
    const fresh = notes.events.slice(previous.eventCount, current.eventCount);
    assert(fresh.some(e => e.type === 'goal' || e.type === 'red') || i === 10 && j === notes.microSteps.length - 1);
  }
}
const weightCases = [
  ['gk_classic', 'save', .25], ['cb_classic', 'tackle', .20], ['fb_classic', 'cross', .22],
  ['am_playmaker', 'keyPass', .30], ['st_pressing', 'goal', .85],
] as const;
for (let i = 0; i < weightCases.length; i++) {
  const [role, action, delta] = weightCases[i], p = notes.homePlayers[i];
  notes.homeRatings[p.id] = STARTING_RATING;
  rateAction(notes, 'home', p.id, role as RoleId, action);
  assert(Math.abs(notes.homeRatings[p.id] - STARTING_RATING - delta) < .0001);
}
const reserve = notes.homePlayers.find(p => !notes.initialHomeIds!.includes(p.id) && !notes.spatial!.playerSeconds?.[p.id] && !weightCases.some((_, index) => notes.homePlayers[index].id === p.id))!;
assert.equal(notes.homeRatings[reserve.id], STARTING_RATING);
refreshLiveRatings(notes);
assert.equal(notes.liveDisplayedRatings!.values[reserve.id], 6.5);

const formation = home.tactic.formation;
const titular = updateLineupPreset(home, 'titular', 'apply', 'league').club;
const misto = updateLineupPreset(titular, 'misto', 'apply', 'league').club;
const reserva = updateLineupPreset(misto, 'reserva', 'apply', 'league').club;
assert.equal(reserva.tactic.formation, formation);
assert.equal(reserva.tactic.inPossession, home.tactic.inPossession);
const overlap = (t: TeamTactic) => ids(t).filter(id => titular.savedLineups!.titular!.includes(id!)).length;
assert(overlap(misto.tactic) >= 5 && overlap(misto.tactic) <= 7);
assert(overlap(reserva.tactic) < overlap(misto.tactic));
assert.equal(player(reserva.tactic.slots[0].playerId).macroPosition, 'GOL');
assert.deepEqual(ids(mapTacticLineup(createDefaultTactic('3-5-2', home.players), reserva.tactic, home.players)), ids(reserva.tactic));
const custom = updateLineupPreset({ ...reserva, tactic: swapLineupSlots(reserva.tactic, 1, 2) }, 'misto', 'save', 'league').club;
assert.deepEqual(custom.savedLineups!.misto!.slice().sort(), ids(reserva.tactic));
const changed = structuredClone(custom);
const hurt = changed.players.find(p => p.id === custom.savedLineups!.misto![1])!;
const banned = changed.players.find(p => p.id === custom.savedLineups!.misto![2])!;
hurt.injuryDays = 10;
settleDiscipline(banned, 'league', 3, false, false);
const recovered = updateLineupPreset(changed, 'misto', 'apply', 'league');
assert.equal(ids(recovered.club.tactic).length, 11);
assert(!ids(recovered.club.tactic).includes(hurt.id));
assert(!ids(recovered.club.tactic).includes(banned.id));
assert.match(recovered.message, /^2 atleta/);

const old = structuredClone(save);
old.clubs[0].players.forEach(p => delete p.shirtNumber);
old.clubs[0].players[0].shirtNumber = 42;
old.clubs[0].players[1].shirtNumber = 42;
const migrated = migrateSave(old);
assert.equal(migrated.clubs[0].players[0].shirtNumber, 42);
for (const club of migrated.clubs) {
  const numbers = club.players.map(p => p.shirtNumber);
  assert(numbers.every(validShirtNumber));
  assert.equal(new Set(numbers).size, numbers.length);
  assert.deepEqual(ensureClubShirtNumbers(structuredClone(club)).players.map(p => p.shirtNumber), numbers);
}
const numberA = favourite.shirtNumber!, numberB = playmaker.shirtNumber!;
const numbered = changeShirtNumber(home, favourite.id, numberB);
assert.equal(numbered.players.find(p => p.id === playmaker.id)!.shirtNumber, numberA);
const numberedMatch = createLiveMatch(fixture, numbered, away);
assert.equal(spatialDots(numberedMatch, numberedMatch.spatial!).find(dot => dot.playerId === favourite.id)!.shirtNumber, numberB);

let unmarked = 0, clean = 0, goals = 0, attempted = 0, completed = 0;
const sample = save.fixtures.slice(0, 8);
for (const f of sample) {
  const h = save.clubs.find(c => c.id === f.homeClubId)!, a = save.clubs.find(c => c.id === f.awayClubId)!;
  const m = simulateFullMatchFast(f, h, a, { userClubId: h.id });
  assert.equal(m.liveDisplayedRatings!.minute, 90);
  for (const p of m.homePlayers) assert.equal(m.liveDisplayedRatings!.values[p.id], finalRating(m, 'home', p));
  assert.equal(m.homeStats.possession + m.awayStats.possession, 100);
  assert(m.homeStats.possession > 23 && m.homeStats.possession < 77);
  assert(m.auditEntries!.filter(e => e.kind === 'pass' && e.summary.includes(' | execução ')).every(e =>
    e.targetId && [...h.players, ...a.players].some(p => p.id === e.targetId)));
  for (const side of ['home', 'away'] as const) {
    unmarked += m.spatial!.telemetry[side].shortOpenAttempts;
    clean += m.spatial!.telemetry[side].shortOpenCompleted;
  }
  goals += m.homeGoals + m.awayGoals;
  attempted += m.homeStats.passesAttempted + m.awayStats.passesAttempted;
  completed += m.homeStats.passesCompleted + m.awayStats.passesCompleted;
}
assert(unmarked > 200);
assert(clean / unmarked >= .86 && clean / unmarked <= .97, `Passes curtos livres: ${clean}/${unmarked}`);
assert(completed / attempted > .68, `Passes totais: ${completed}/${attempted}`);
assert(goals / sample.length >= 1.5 && goals / sample.length <= 4.5, `Gols: ${goals}/${sample.length}`);
assert.equal(GAME_VERSION, '0.26.0');
assert.deepEqual(CHANGELOG.slice(-4).map(x => x.version), ['0.13.0', '0.12.0', '0.11.0', '0.10.17']);
assert.equal(createHash('sha256').update(JSON.stringify(CHANGELOG.slice(-4))).digest('hex'),
  'fd6bdc175f1bb0947717e4e8e736a263e6240ce41172b2b20275db02668c07a8');
console.log(JSON.stringify({ checks: 'OK', matches: sample.length, shortOpen: [clean, unmarked], passes: [completed, attempted], goals }));
