import { canBeSelected } from './clubWeek';
import { benchFor, fitLineup } from './formations';
import { suspended } from './phase2Match';
import type { Club, Fixture, LineupPreset } from './types';

export const LINEUP_PRESETS: Record<LineupPreset, string> = {
  titular: 'Titular', misto: 'Misto', reserva: 'Reserva',
};

export function updateLineupPreset(club: Club, preset: LineupPreset, action: 'apply' | 'save' | 'auto', competition: Fixture['competition']) {
  const savedLineups = { ...club.savedLineups };
  const slots = club.tactic.slots;
  const eligible = club.players.filter(p => canBeSelected(p) && !suspended(p, competition));
  const ids = (mapped: typeof slots) => mapped.flatMap(s => s.playerId ? [s.playerId] : []);
  if (action === 'save') {
    savedLineups[preset] = slots.map(s => s.playerId ?? null);
    return { club: { ...club, savedLineups, activeLineupPreset: preset }, message: 'Escalação salva.' };
  }
  const saved = action === 'apply' ? savedLineups[preset] : undefined;
  const first = saved ? slots : fitLineup(slots, eligible, p => p.overall * .4 + p.stamina * .06);
  const validFirst = new Set(eligible.map(p => p.id));
  const firstIds = new Set((savedLineups.titular ?? ids(first)).filter((id): id is string => typeof id === 'string' && validFirst.has(id)));
  const reserve = (p: Club['players'][number]) => p.stamina * .43 + p.overall * .12 - (firstIds.has(p.id) ? 55 : 0);
  let mapped = first;
  if (saved) {
    const byId = new Map(eligible.map(p => [p.id, p]));
    const used = new Set<string>();
    mapped = slots.map((slot, index) => {
      const id = saved[index]; const player = typeof id === 'string' ? byId.get(id) : undefined;
      if (!player || used.has(player.id)) return { ...slot, playerId: null };
      used.add(player.id); return { ...slot, playerId: player.id };
    });
    // Preserve the saved assignments. Replace only players who left or cannot play today.
    const vacancies=mapped.filter((slot,index)=>!slot.playerId&&saved[index]);
    if(vacancies.length){
      const available=eligible.filter(p=>!used.has(p.id));
      const fill=fitLineup(vacancies,available,p=>p.overall*.4+p.stamina*.06);
      mapped=mapped.map(slot=>fill.find(s=>s.slotIndex===slot.slotIndex)??slot);
    }
  } else if (preset === 'reserva') {
    mapped = fitLineup(slots, eligible, reserve);
  } else if (preset === 'misto') {
    const firstTeam = fitLineup(slots, eligible, p => (firstIds.has(p.id) ? 65 : 0) + p.overall * .25 + p.stamina * .25);
    const rotation = fitLineup(slots, eligible, p => reserve(p) + (p.age <= 21 ? 6 : 0));
    const byId = new Map(eligible.map(p => [p.id, p]));
    const compulsory = firstTeam.filter((s, i) => s.playerId && firstIds.has(s.playerId) &&
      (!rotation[i].playerId || firstIds.has(rotation[i].playerId!)));
    const optional = firstTeam.filter(s => s.playerId && firstIds.has(s.playerId) && !compulsory.includes(s))
      .sort((a, b) => byId.get(b.playerId!)!.stamina - byId.get(a.playerId!)!.stamina);
    const keep = [...compulsory, ...optional.slice(0, Math.max(0, 5 - compulsory.length))];
    const held = new Set(ids(keep));
    const open = slots.filter(s => !keep.some(k => k.slotIndex === s.slotIndex));
    const fill = fitLineup(open, eligible.filter(p => !held.has(p.id)), p => reserve(p) + (p.age <= 21 ? 6 : 0));
    mapped = [...keep, ...fill].sort((a, b) => a.slotIndex - b.slotIndex);
  }
  if (!saved) savedLineups[preset] = mapped.map(s => s.playerId ?? null);
  const tactic = { ...club.tactic, slots: mapped, benchIds: benchFor(mapped, eligible) };
  const missing = saved?.filter((id): id is string => typeof id === 'string' && !validFirst.has(id)).length ?? 0;
  return {
    club: { ...club, tactic, savedLineups, activeLineupPreset: preset },
    message: missing ? `${missing} atleta(s) fora do elenco ou indisponível(is). Confira os substitutos disponíveis.` : '',
  };
}
