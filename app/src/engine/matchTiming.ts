export type SpeedMode = 'normal' | 'rapido' | 'ultra';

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
  normal: {
    label: '0.5x Cadenciado',
    shortLabel: '0.5x',
    msPerMinute: 7200, // 18 segundos ativos condensados em 7,2 s de apresentação.
    transitionMs: 100,
    slowMoMultiplier: 1.5,
  },
  rapido: {
    label: '1x Dinâmico',
    shortLabel: '1x',
    msPerMinute: 3600,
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
