import type { Fixture, MarkingOrder, TacticSlot, TeamTactic } from './types';

export const markingKey = (f: Fixture) => [f.dateIso, f.id, f.homeClubId, f.awayClubId].join('|');

export function currentOrders(tactic: TeamTactic, key: string) {
  return Object.fromEntries(Object.entries(tactic.markingOrders ?? {})
    .filter(([, order]) => order.kind === 'nearest' || order.fixtureKey === key));
}

export function changeMarker(tactic: TeamTactic, from: string, to?: string): TeamTactic {
  const orders = { ...tactic.markingOrders };
  const order = orders[from];
  delete orders[from];
  if (to && order) orders[to] = order;
  return { ...tactic, markingOrders: orders };
}

type Point = { x: number; y: number };
type PlayerOnField = {
  a: Point & { id: string; marking?: string };
  slot: Pick<TacticSlot, 'macroHint' | 'roleId' | 'individualInstruction'>;
};
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// All positions are metres in world coordinates. A player can have just one
// assignment, including during handovers and the flight of a pass.
export function assignMarks<T extends PlayerOnField>(
  team: T[], opponents: T[], ball: Point, carrier: string | null, receiver: string | null,
  direction: number, orders: Record<string, MarkingOrder> | undefined,
) {
  const depth = (p: Point) => direction === 1 ? p.x : 105 - p.x;
  const ballDepth = depth(ball);
  const active = team.filter(q => q.slot.macroHint !== 'GOL');
  const rivals = opponents.filter(q => q.slot.macroHint !== 'GOL');
  const pairs = new Map<string, T>();
  const reserved = new Set<string>();
  const claim = (q: T, rival: T) => {
    pairs.set(q.a.id, rival);
    reserved.add(rival.a.id);
  };
  if (orders) {
    for (const q of active) {
      const order = orders[q.a.id];
      if (order?.kind !== 'specific') continue;
      const rival = rivals.find(o => o.a.id === order.targetId);
      if (rival && !reserved.has(rival.a.id)) claim(q, rival);
    }
    for (const q of active) {
      if (orders[q.a.id]?.kind !== 'nearest') continue;
      let best: T | undefined;
      let cost = Infinity;
      for (const o of rivals) {
        if (reserved.has(o.a.id)) continue;
        const score = distance(q.a, o.a) - (q.a.marking === o.a.id ? .6 : 0);
        if (score < cost) { best = o; cost = score; }
      }
      if (best) claim(q, best);
    }
  }

  const backs = active.filter(q => q.slot.macroHint === 'DEF' && !pairs.has(q.a.id));
  const threats = rivals.filter(o => {
    if (reserved.has(o.a.id)) return false;
    const x = depth(o.a);
    if (x <= 19 && ballDepth <= 30) return true;
    return x <= 45 && o.slot.macroHint === 'ATA' && backs.some(q => Math.abs(o.a.x - q.a.x) <= 5);
  });
  const danger = (q: T) => Math.hypot(depth(q.a), q.a.y - 34)
    - (q.a.id === carrier ? 20 : q.a.id === receiver ? 8 : 0);
  threats.sort((a,b) => danger(a) - danger(b));
  // Give the central lanes to the back line first. A holding midfielder
  // tracks the extra runner when the line is outnumbered.
  const support = active.filter(q => !pairs.has(q.a.id) && q.slot.roleId.startsWith('dm_'));
  const cost = (q: T, o: T) => distance(q.a, o.a) + Math.max(0, depth(q.a) - depth(o.a)) * .35
    - (q.a.marking === o.a.id ? 2 : 0);
  const markers: T[] = [];
  for (const rival of threats) {
    const pool = backs.length ? backs : support;
    if (!pool.length) break;
    let best = 0;
    for (let i = 1; i < pool.length; i++)
      if (cost(pool[i], rival) < cost(pool[best], rival)) best = i;
    markers.push(pool.splice(best, 1)[0]);
  }
  // Swap both assignments together when a crossing run makes it cheaper.
  for (let i = 0; i < markers.length; i++) {
    for (let j = i + 1; j < markers.length; j++) {
      const a = markers[i], b = markers[j], u = threats[i], v = threats[j];
      if (a.slot.macroHint === b.slot.macroHint && cost(a,v) + cost(b,u) < cost(a,u) + cost(b,v))
        [markers[i], markers[j]] = [b,a];
    }
    claim(markers[i], threats[i]);
  }
  return pairs;
}

export function coverPoint(marker: PlayerOnField, rival: Point, ball: Point, direction: number, marking: number) {
  const close = marker.slot.individualInstruction === 'marcar_forte';
  const dx = (direction === 1 ? 0 : 105) - rival.x, dy = 34 - rival.y;
  const length = Math.hypot(dx, dy) || 1;
  const gap = (close ? 1.05 : 1.65) + (20 - marking) * .045;
  const bias = close ? .32 : .75;
  const lane = Math.max(-bias, Math.min(bias, (ball.y - rival.y) * .12));
  return { x: rival.x + gap * dx / length, y: rival.y + gap * dy / length + lane };
}
