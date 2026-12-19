import { STARTING_RATING, type RatingSnapshot } from '../engine/playerRatings';

export function ratingTone(value: number) {
  if (value >= 7.5) return 'text-emerald-200 bg-emerald-900';
  if (value >= 6.6) return 'text-emerald-300 bg-emerald-950';
  if (value >= 6.5) return 'text-slate-100 bg-slate-800';
  if (value >= 6.4) return 'text-slate-400 bg-slate-800';
  if (value >= 6) return 'text-amber-200 bg-amber-950';
  return 'text-rose-200 bg-rose-950';
}

export function RatingBadge({ ratings, playerId, trend = false }: { ratings?: RatingSnapshot; playerId: string; trend?: boolean }) {
  const value = ratings?.values[playerId] ?? STARTING_RATING;
  const previous = ratings?.previous[playerId] ?? STARTING_RATING;
  const direction = trend ? value > previous ? '▲' : value < previous ? '▼' : '' : '';
  return <span className={`rounded px-1 font-bold whitespace-nowrap ${ratingTone(value)}`} aria-label={`Nota ${value.toFixed(1)}`}>
    {value.toFixed(1)}{direction && <span className="ml-0.5 text-[8px]" aria-label={direction === '▲' ? 'Subiu' : 'Caiu'}>{direction}</span>}
  </span>;
}
