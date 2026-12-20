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
  if (!cpuOnly) {
    const {players} = state.spatial!.telemetry;
    const sum = (key: 'tackles'|'shots'|'passes'|'completed') =>
      Object.values(players).reduce((total, p) => total + p[key], 0);
    if (!state.finished || state.minute !== 90 || sum('tackles') !== h.tacklesWon + a.tacklesWon ||
        sum('shots') !== h.shots + a.shots || sum('passes') !== h.passesAttempted + a.passesAttempted ||
        sum('completed') !== h.passesCompleted + a.passesCompleted) {
      throw new Error(`Partida incompleta ou totais divergentes na simulação ${seed}`);
    }
  }
  const log = (side: 'home' | 'away') => state.spatial?.telemetry[side];
  console.log(JSON.stringify({
    seed, fixture: fixture.id, minute: state.minute, complete: state.finished,
    homeId: home.id, awayId: away.id, tackles: h.tacklesWon + a.tacklesWon,
    home: state.homeGoals, away: state.awayGoals, homePoss: h.possession,
    shots: h.shots + a.shots, onTarget: h.shotsOnTarget + a.shotsOnTarget,
    xg: h.xg + a.xg, attempts: h.passesAttempted + a.passesAttempted, passes: h.passesCompleted + a.passesCompleted,
    shortAttempts: (log('home')?.shortOpenAttempts ?? 0) + (log('away')?.shortOpenAttempts ?? 0),
    shortCompleted: (log('home')?.shortOpenCompleted ?? 0) + (log('away')?.shortOpenCompleted ?? 0),
    offsides: (h.offsides ?? 0) + (a.offsides ?? 0), fouls: h.fouls + a.fouls, cards: h.yellowCards + a.yellowCards + h.redCards + a.redCards,
  }));
}
