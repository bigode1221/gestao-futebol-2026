import type { Club, MacroPosition } from './types';

const preferred: Record<MacroPosition, number[]> = {
  GOL: [1, 12, 23, 31],
  DEF: [2, 3, 4, 6, 13, 14, 16, 22, 26],
  MEI: [5, 8, 10, 7, 15, 18, 20, 21, 25],
  ATA: [9, 11, 17, 19, 27, 29, 30],
};
const numbers = Array.from({ length: 99 }, (_, i) => i + 1);
export const validShirtNumber = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 99;

export function ensureClubShirtNumbers<T extends Pick<Club, 'players'>>(club: T): T {
  const taken = new Set<number>();
  for (const player of club.players) {
    if (validShirtNumber(player.shirtNumber) && !taken.has(player.shirtNumber)) taken.add(player.shirtNumber);
    else delete player.shirtNumber;
  }
  const unnumbered = club.players.filter(p => p.shirtNumber === undefined)
    .sort((a, b) => b.overall - a.overall || a.id.localeCompare(b.id));
  for (const player of unnumbered) {
    const number = [...preferred[player.macroPosition], ...numbers].find(n => !taken.has(n));
    if (number === undefined) break;
    player.shirtNumber = number;
    taken.add(number);
  }
  return club;
}

// Each age group has its own numbering. A promoted player may need a new number.
export function ensureAcademyShirtNumbers(club:Club) {
  for (const players of [club.youthSub18,club.youthSub20])
    if (players) ensureClubShirtNumbers({players});
}

export function changeShirtNumber(club: Club, playerId: string, number: number): Club {
  const player = club.players.find(p => p.id === playerId);
  if (!player || !validShirtNumber(number)) return club;
  const next = { ...club, players: club.players.map(p => {
    if (p.id === playerId) return { ...p, shirtNumber: number };
    if (p.shirtNumber === number) return { ...p, shirtNumber: player.shirtNumber };
    return { ...p };
  }) };
  return ensureClubShirtNumbers(next);
}
