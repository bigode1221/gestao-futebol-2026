export type SpeedMode = 'real' | 'normal' | 'rapido' | 'ultra';

export const MATCH_TIMING: Record<
  SpeedMode,
  {
    label: string;
    shortLabel: string;
    msPerMinute: number;
    transitionMs: number;
    slowMoMultiplier: number;
  }
> = {
  real: {
    label: 'Tempo real',
    shortLabel: 'Real',
    msPerMinute: 18000,
    transitionMs: 120,
    slowMoMultiplier: 1,
  },
  normal: {
    label: 'Cadenciado',
    shortLabel: '0.5x',
    msPerMinute: 10800, // 18 segundos ativos, com câmera mais lenta nos lances decisivos.
    transitionMs: 100,
    slowMoMultiplier: 1.5,
  },
  rapido: {
    label: 'Dinâmico',
    shortLabel: '1x',
    msPerMinute: 5400,
    transitionMs: 50,
    slowMoMultiplier: 1.4,
  },
  ultra: {
    label: 'Ultra',
    shortLabel: 'Ultra',
    msPerMinute: 180,
    transitionMs: 140,
    slowMoMultiplier: 1.0,
  },
};

export function computeTickDelayMs(
  mode: SpeedMode,
  isHighlightOrShot: boolean
): number {
  const cfg = MATCH_TIMING[mode];
  return isHighlightOrShot
    ? Math.round(cfg.msPerMinute * cfg.slowMoMultiplier)
    : cfg.msPerMinute;
}
