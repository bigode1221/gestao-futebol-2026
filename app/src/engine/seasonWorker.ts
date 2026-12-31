import {userMatchOptions} from './userMatch';
import { advanceCareerToDate, commitRoundAndAdvance } from './seasonEngine';
import { simulateFullMatchFast, type LiveMatchState } from './matchEngine';
import { createAuditArchive, type MatchAuditArchive } from './matchAudit';
import { resolveContinentalClub } from './continentalEngine';
import type { GameSave, Fixture } from './types';
export type SeasonTask={save:GameSave;until:string}|{save:GameSave;match:LiveMatchState}|{save:GameSave;fixture:Fixture};
export type SeasonTaskResult={save:GameSave; audit:MatchAuditArchive|null};
export function resolveSeasonTaskWithAudit(task:SeasonTask):SeasonTaskResult {
  if ('until' in task) return { save: advanceCareerToDate(task.save, task.until), audit: null };
  const {save}=task; let match:LiveMatchState;
  if('match' in task)match=task.match;
  else {
    const f=task.fixture;
    const h=save.clubs.find(c=>c.id===f.homeClubId) ?? resolveContinentalClub(save, f.homeClubId);
    const a=save.clubs.find(c=>c.id===f.awayClubId) ?? resolveContinentalClub(save, f.awayClubId);
    if(!h||!a)throw Error('Clube indisponível');
    match=simulateFullMatchFast(f,h,a,userMatchOptions(save,f));
  }
  const fixture=[...save.fixtures,...save.cupFixtures,...(save.continentalFixtures??[])].find(f=>f.id===match.fixtureId);
  const next=commitRoundAndAdvance(save,match);
  return {save:next,audit:next!==save&&fixture?createAuditArchive(save,fixture,match):null};
}
export function resolveSeasonTask(task:SeasonTask):GameSave{return resolveSeasonTaskWithAudit(task).save;}
