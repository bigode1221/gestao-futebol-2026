import type { FaceRegion, Player } from './types';

const REGION_PALETTES: Record<FaceRegion, { skins: string[]; hairs: string[]; bg: string }> = {
  brasil: {
    skins: ['#F2C6A0', '#D9A077', '#B87C52', '#8D5524', '#E5B58C'],
    hairs: ['#1B1411', '#2B1F19', '#3D2B1F', '#111111'],
    bg: '#132A2E',
  },
  cone_sul: {
    skins: ['#F6D0B1', '#EAC09E', '#D5A37B', '#F1C6A4'],
    hairs: ['#1E1612', '#3B281E', '#5A3E2B', '#111111'],
    bg: '#16253A',
  },
  europa_ocidental: {
    skins: ['#FAD7BD', '#F3C8A8', '#E8B896'],
    hairs: ['#2D1F17', '#5D4029', '#9A7443', '#1E1A18'],
    bg: '#1F233A',
  },
  leste_europeu: {
    skins: ['#FBE0CA', '#F5D3B8', '#ECC2A3'],
    hairs: ['#38281D', '#6B5035', '#B08D57', '#261E19'],
    bg: '#272038',
  },
  africa: {
    skins: ['#6E4124', '#54301A', '#854E2B', '#3E2212'],
    hairs: ['#0E0D0D', '#181515'],
    bg: '#2B2118',
  },
  asia: {
    skins: ['#F6D4B2', '#ECC39D', '#E4B88F'],
    hairs: ['#121214', '#1E1B1A'],
    bg: '#1A2B34',
  },
};

export function playerLook(player: Pick<Player, 'region'|'faceSeed'|'isNewgen'>) {
  const palette = REGION_PALETTES[player.region] ?? REGION_PALETTES.brasil;
  const seed = Math.abs(player.faceSeed || 17) >>> 0;
  return {
    seed,
    skin: palette.skins[seed % palette.skins.length],
    hair: palette.hairs[(seed >>> 2) % palette.hairs.length],
    hairStyle: (seed >>> 4) % 4,
    hasBeard: !player.isNewgen && (seed >>> 6) % 3 === 0,
    bg: palette.bg,
  };
}
