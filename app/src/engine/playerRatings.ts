import type { LiveMatchState } from './matchEngine';
import type { Side } from './phase2Match';
import type { Player, RoleId } from './types';

export const STARTING_RATING = 6.5;

type RatingRole = 'keeper' | 'centreBack' | 'fullBack' | 'midfielder' | 'forward';
type RatingAction = 'save' | 'tackle' | 'intercept' | 'clearance' | 'block' | 'failedBlock' | 'cross' | 'assist' | 'keyPass' |
  'goal' | 'conceded' | 'pass' | 'progressivePass' | 'poorControl' | 'badPass' | 'dangerousLoss' | 'beaten' | 'foul' |
  'penalty' | 'target' | 'miss' | 'bigMiss' | 'dribble' | 'offside' | 'yellow' | 'red';
export type RatingSnapshot = { values: Record<string, number>; previous: Record<string, number>; minute: number };

export function ratingRole(role: RoleId): RatingRole {
  if (role.startsWith('gk_')) return 'keeper';
  if (role.startsWith('cb_')) return 'centreBack';
  if (role === 'fb_classic' || role === 'wb_attack' || role === 'ifb_inverted') return 'fullBack';
  return role.startsWith('st_') || role.startsWith('wg_') ? 'forward' : 'midfielder';
}

const weights: Record<RatingAction, [number, number, number, number, number]> = {
  save: [.25, 0, 0, 0, 0], tackle: [.05, .20, .16, .16, .08], intercept: [.04, .18, .16, .16, .09],
  clearance: [.06, .15, .12, .08, .06], block: [.18, .22, .17, .12, .09], failedBlock: [-.18, -.22, -.17, -.12, -.09], cross: [.02, .04, .22, .13, .16],
  assist: [.55, .55, .55, .55, .55], keyPass: [.07, .12, .18, .30, .22],
  goal: [.85, .80, .80, .75, .85], conceded: [-.30, -.18, -.12, 0, 0],
  pass: [.018, .004, .004, .009, .005], progressivePass: [.027, .012, .035, .029, .019],
  poorControl: [-.07, -.06, -.06, -.06, -.06],
  badPass: [-.07, -.044, -.08, -.08, -.06], dangerousLoss: [-.19, -.19, -.17, -.18, -.12],
  beaten: [0, -.15, -.14, -.06, -.025], foul: [-.08, -.11, -.09, -.12, -.07],
  penalty: [-.70, -.70, -.70, -.70, -.70], target: [.10, .14, .14, .15, .18],
  miss: [-.05, -.06, -.06, -.06, -.08], bigMiss: [-.23, -.22, -.23, -.25, -.28],
  dribble: [.02, .05, .10, .10, .14], offside: [-.10, -.10, -.10, -.10, -.10],
  yellow: [-.25, -.25, -.25, -.25, -.25], red: [-1.25, -1.25, -1.25, -1.25, -1.25],
};
const roles: RatingRole[] = ['keeper', 'centreBack', 'fullBack', 'midfielder', 'forward'];

export function rateAction(s: LiveMatchState, side: Side, id: string, role: RoleId, action: RatingAction, modifier = 0) {
  const r = side === 'home' ? s.homeRatings : s.awayRatings;
  const delta = weights[action][roles.indexOf(ratingRole(role))] + modifier;
  if (!delta) return;
  r[id] = (r[id] ?? STARTING_RATING) + delta;
  if (s.spatial) {
    s.spatial.ratingParticipation ??= {};
    s.spatial.ratingParticipation[id] = s.spatial.playerSeconds?.[id] ?? 0;
    if (action === 'conceded') {
      s.spatial.ratingConceded ??= {};
      s.spatial.ratingConceded[id] = true;
    }
  }
}

export function calculateRating(s: LiveMatchState, side: Side, p: Player) {
  const r = (side === 'home' ? s.homeRatings : s.awayRatings)[p.id] ?? STARTING_RATING;
  if (!s.spatial) {
    const against = side === 'home' ? s.awayGoals : s.homeGoals;
    const defensive = p.macroPosition === 'GOL' || p.macroPosition === 'DEF';
    const teamEffect = defensive ? against ? -Math.min(1.2, against * .18) : .45 : 0;
    const cards = s.events.reduce((penalty, e) => e.playerId !== p.id ? penalty
      : penalty + (e.type === 'red' ? 1.25 : e.type === 'yellow' ? .25 : 0), 0);
    return Math.round(Math.min(10, Math.max(3, r + teamEffect - cards)) * 10) / 10;
  }
  const played = s.spatial.playerSeconds?.[p.id] ?? 0;
  const idle = played - (s.spatial?.ratingParticipation?.[p.id] ?? 0);
  const quiet = idle >= 10 * 18 && Math.abs(r - STARTING_RATING) < .055 ? -.10 : 0;
  const clean = !s.spatial?.ratingConceded?.[p.id]
    ? (p.macroPosition === 'GOL' ? .30 : p.macroPosition === 'DEF' ? .18 : 0) * Math.min(1, played / (90 * 18)) : 0;
  return Math.round(Math.min(10, Math.max(3, r + quiet + clean)) * 10) / 10;
}

export function refreshLiveRatings(s: LiveMatchState) {
  const current = s.liveDisplayedRatings;
  const values = Object.fromEntries((['home', 'away'] as const).flatMap(side =>
    (side === 'home' ? s.homePlayers : s.awayPlayers).map(p => [p.id, calculateRating(s, side, p)])));
  s.liveDisplayedRatings = { values, previous: current?.values ?? values, minute: s.minute };
}
