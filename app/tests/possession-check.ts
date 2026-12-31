import assert from 'node:assert/strict';
import type { LiveMatchState } from '../src/engine/matchEngine';
import { combinePossessions, possessionSummary } from '../src/engine/possessionMetrics';

// Conferir apenas após o apito. A relação de atletas inclui quem já saiu.
export function checkPossessions(m:LiveMatchState){
    const z=m.spatial!,t=z.telemetry,log=t.possessions!;
    assert(!log.active && !log.counts.partial);
    function check(side:'home'|'away'){
        const stats=side==='home'?m.homeStats:m.awayStats;
        const players=side==='home'?m.homePlayers:m.awayPlayers;
        const v=possessionSummary(log.counts[side]);
        let attempts=0,completed=0,shots=0,carries=0,metres=0;
        for(const {id} of players){
            const p=t.players[id],run=t.carries?.players[id];
            attempts+=p?.passes??0;
            completed+=p?.completed??0;
            shots+=p?.shots??0;
            carries+=run?.carries??0;
            metres+=run?.metres??0;
        }
        assert.deepEqual([v.attempts,v.completed,v.shots],[stats.passesAttempted,stats.passesCompleted,stats.shots]);
        assert.deepEqual([v.attempts,v.completed,v.shots,v.carries],[attempts,completed,shots,carries]);
        assert(Math.abs(v.metres-metres)<1e-6);
        assert.equal(v.possessions,t[side].possessionCount);
        assert.equal(v.attemptsPerPossession.value,v.possessions?attempts/v.possessions:null);
        assert.equal(v.completedPerPossession.value,v.possessions?completed/v.possessions:null);
        assert(v.withoutPass<=v.possessions && v.withShot<=Math.min(v.possessions,shots));
        assert(v.pressuredCompleted<=Math.min(completed,v.pressured) && v.pressured<=attempts);
        assert(v.recoveredRebounds<=v.rebounds && v.rebounds<=v.disputes);
        return v;
    }
    const home=check('home'),away=check('away');
    const total=possessionSummary(combinePossessions([log.counts.home,log.counts.away]));
    assert(total.seconds+total.disputedSeconds<=z.time);
    return {home,away,total};
}
