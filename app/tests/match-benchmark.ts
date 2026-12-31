import {checkPossessions} from './possession-check';
import {combineFinishing, opportunitySummary} from '../src/engine/opportunityMetrics';
import { finalRating } from '../src/engine/phase2Match';
import { commitPartnerships } from '../src/engine/partnerships';
import { readFileSync } from 'node:fs';
import type { TeamTactic } from '../src/engine/types';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { simulateFullMatchFast } from '../src/engine/matchEngine';

const [count = 200, first = 0] = process.argv.slice(2, 4).map(Number);
const cpuOnly = process.argv[4] === 'cpu';
const save = createNewGameSave({ managerName: 'Medição', managerNationality: 'Brasil', userClubId: '' });
const clubs = new Map(save.clubs.map(c => [c.id, c]));
// Optional fixture for comparisons where the automatic starting XI itself changed.
if (process.argv[5] && !process.argv[5].startsWith('--')) {
  const tactics:Record<string,TeamTactic> = JSON.parse(readFileSync(process.argv[5],'utf8'));
  for (const club of save.clubs) {
    const tactic=tactics[club.id];
    if (!tactic || tactic.slots.length!==11 || tactic.slots.some(s=>!club.players.some(p=>p.id===s.playerId)))
      throw new Error('Escalação incompatível com o clube '+club.id);
    club.tactic=tactic;
  }
}
// Warm only the partnerships. Freeze the same XI, morale and fitness as in the cold sample.
const warm=process.argv.includes('--pairs');
if(warm) {
  for(const fixture of save.fixtures.slice(0,80)) {
    const home=clubs.get(fixture.homeClubId)!, away=clubs.get(fixture.awayClubId)!;
    const m=simulateFullMatchFast({...fixture,id:fixture.id+'-history'},home,away,{showEngineAuditLog:false});
    for(const side of ['home','away'] as const) {
      const club=side==='home'?home:away;
      commitPartnerships(club,m,side,Object.fromEntries(club.players.map(p=>[p.id,finalRating(m,side,p)])));
    }
  }
}
for (let seed = first; seed < first + count; seed++) {
  const fixture = save.fixtures[(seed * 37) % save.fixtures.length];
  const home = clubs.get(fixture.homeClubId)!, away = clubs.get(fixture.awayClubId)!;
  const state = simulateFullMatchFast({ ...fixture, id: `${fixture.id}-benchmark-${seed}` }, home, away, {
    userClubId: cpuOnly ? undefined : home.id, showEngineAuditLog: warm && !cpuOnly,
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
  const finishing=state.spatial?.telemetry.finishing?.counts;
  if(finishing && !finishing.partial && (finishing.home.shots!==h.shots || finishing.away.shots!==a.shots))
    throw new Error('Finalizações divergentes na simulação '+seed);
  const log = (side: 'home' | 'away') => state.spatial?.telemetry[side];
  console.log(JSON.stringify({
    ...(warm && {links:cpuOnly?(state.activeLinks?.home.length??0)+(state.activeLinks?.away.length??0):
      state.auditEntries?.filter(e=>e.modifiers.some(v=>v.label==='Entrosamento da dupla')).length}),
    ...(!cpuOnly && {metrics:state.spatial?.telemetry.restarts}),
    possessions:state.spatial && checkPossessions(state),
    finishing:finishing && {
      home:opportunitySummary(finishing.home),away:opportunitySummary(finishing.away),
      total:opportunitySummary(combineFinishing([finishing.home,finishing.away])),
    },
    seed, fixture: fixture.id, home: state.homeGoals, away: state.awayGoals, homePoss: h.possession,
    tackles: h.tacklesWon + a.tacklesWon, corners: h.corners + a.corners,
    shots: h.shots + a.shots, onTarget: h.shotsOnTarget + a.shotsOnTarget,
    xg: h.xg + a.xg, attempts: h.passesAttempted + a.passesAttempted, passes: h.passesCompleted + a.passesCompleted,
    shortAttempts: (log('home')?.shortOpenAttempts ?? 0) + (log('away')?.shortOpenAttempts ?? 0),
    shortCompleted: (log('home')?.shortOpenCompleted ?? 0) + (log('away')?.shortOpenCompleted ?? 0),
    offsides: (h.offsides ?? 0) + (a.offsides ?? 0), fouls: h.fouls + a.fouls, cards: h.yellowCards + a.yellowCards + h.redCards + a.redCards,
  }));
}
