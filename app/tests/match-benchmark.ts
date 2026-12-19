import { createNewGameSave } from '../src/engine/seasonEngine';
import { simulateFullMatchFast } from '../src/engine/matchEngine';

const [count = 200, first = 0] = process.argv.slice(2, 4).map(Number);
const cpuOnly = process.argv[4] === 'cpu';
const save = createNewGameSave({ managerName: 'Medição', managerNationality: 'Brasil', userClubId: '' });
const clubs = new Map(save.clubs.map(c => [c.id, c]));
for (let seed = first; seed < first + count; seed++) {
  const fixture = save.fixtures[(seed * 37) % save.fixtures.length];
  const home = clubs.get(fixture.homeClubId)!, away = clubs.get(fixture.awayClubId)!;
  const state = simulateFullMatchFast({ ...fixture, id: `${fixture.id}-benchmark-${seed}` }, home, away, {
    userClubId: cpuOnly ? undefined : home.id, showEngineAuditLog: false,
  });
  const { homeStats: h, awayStats: a } = state;
  const log = (side: 'home' | 'away') => state.spatial?.telemetry[side];
  console.log(JSON.stringify({
    seed, fixture: fixture.id, home: state.homeGoals, away: state.awayGoals, homePoss: h.possession,
    shots: h.shots + a.shots, onTarget: h.shotsOnTarget + a.shotsOnTarget,
    xg: h.xg + a.xg, attempts: h.passesAttempted + a.passesAttempted, passes: h.passesCompleted + a.passesCompleted,
    shortAttempts: (log('home')?.shortOpenAttempts ?? 0) + (log('away')?.shortOpenAttempts ?? 0),
    shortCompleted: (log('home')?.shortOpenCompleted ?? 0) + (log('away')?.shortOpenCompleted ?? 0),
    offsides: (h.offsides ?? 0) + (a.offsides ?? 0), fouls: h.fouls + a.fouls, cards: h.yellowCards + a.yellowCards + h.redCards + a.redCards,
  }));
}
