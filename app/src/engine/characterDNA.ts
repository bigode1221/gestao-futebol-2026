import type {
  AvatarConfig,
  BeardStyle3D,
  CharacterGender,
  Club,
  EyebrowStyleId,
  EyeColorId,
  EyeStyleId,
  FacialMorphs,
  GlassesStyle3D,
  HairStyle3D,
  OutfitStyle3D,
  ShirtColorId,
  SuitPaletteId,
} from './types';

export interface NormalizedCharacterDNA {
  gender: CharacterGender;
  age: number;
  skinColor: string;
  eyeColor: EyeColorId;
  eyeStyle: EyeStyleId;
  eyebrowStyle: EyebrowStyleId;
  hairStyle3D: HairStyle3D;
  hairColor: string;
  greyHairPct: number;
  beardStyle3D: BeardStyle3D;
  glassesStyle3D: GlassesStyle3D;
  outfitStyle3D: OutfitStyle3D;
  suitPalette: SuitPaletteId;
  shirtColor: ShirtColorId;
  accentColor: string;
  faceMorphs: FacialMorphs;
  dnaSeed: number;
}

export const SKIN_TONES: Array<{ hex: string; label: string }> = [
  { hex: '#F7D8C4', label: 'Muito Clara' },
  { hex: '#ECC1A1', label: 'Clara' },
  { hex: '#DDA882', label: 'Média Clara' },
  { hex: '#CA8E65', label: 'Morena Clara' },
  { hex: '#B1734B', label: 'Parda' },
  { hex: '#945935', label: 'Morena Escura' },
  { hex: '#734224', label: 'Negra Clara' },
  { hex: '#4F2B17', label: 'Negra Profunda' },
];

export const HAIR_COLORS: Array<{ hex: string; label: string }> = [
  { hex: '#141212', label: 'Preto' },
  { hex: '#2D1E16', label: 'Castanho Escuro' },
  { hex: '#523624', label: 'Castanho' },
  { hex: '#7B5435', label: 'Castanho Claro' },
  { hex: '#A47D47', label: 'Loiro Escuro' },
  { hex: '#C9A465', label: 'Loiro' },
  { hex: '#8A331E', label: 'Ruivo' },
  { hex: '#5D4C42', label: 'Grisalho Escuro' },
  { hex: '#9CA3AF', label: 'Grisalho' },
  { hex: '#E2E8F0', label: 'Branco' },
];

export const EYE_COLORS: Array<{ id: EyeColorId; label: string; outer: string; inner: string }> = [
  { id: 'castanho', label: 'Castanho', outer: '#3D2314', inner: '#6F4225' },
  { id: 'mel', label: 'Mel', outer: '#5B3E1B', inner: '#B28435' },
  { id: 'verde', label: 'Verde', outer: '#1E4A36', inner: '#4FA374' },
  { id: 'azul', label: 'Azul', outer: '#1D426E', inner: '#5FA4E8' },
  { id: 'preto', label: 'Escuro', outer: '#161414', inner: '#2E2623' },
  { id: 'cinza', label: 'Cinza', outer: '#475569', inner: '#94A3B8' },
];

export const EYE_STYLES: Array<{ id: EyeStyleId; label: string }> = [
  { id: 'firme', label: 'Firme / Reto' },
  { id: 'fechado', label: 'Focado / Cerrado' },
  { id: 'profundo', label: 'Olhar Profundo' },
  { id: 'padrao', label: 'Natural' },
  { id: 'amendoado', label: 'Amendoado' },
  { id: 'grande', label: 'Aberto / Expressivo' },
];

export const EYEBROW_STYLES: Array<{ id: EyebrowStyleId; label: string }> = [
  { id: 'reta', label: 'Reta Masculina' },
  { id: 'grossa', label: 'Espessa / Forte' },
  { id: 'franzida', label: 'Intensa / Tática' },
  { id: 'natural', label: 'Natural Suave' },
  { id: 'arqueada', label: 'Arqueada' },
  { id: 'fina', label: 'Fina / Aparada' },
];

export const HAIR_STYLES: Array<{ id: HairStyle3D; label: string; group: 'Masc' | 'Fem' | 'Unissex' }> = [
  { id: 'degrade_baixo', label: 'Degradê Baixo', group: 'Masc' },
  { id: 'degrade_alto', label: 'Degradê Alto', group: 'Masc' },
  { id: 'topete', label: 'Topete Clássico', group: 'Masc' },
  { id: 'social_lateral', label: 'Social Lateral', group: 'Masc' },
  { id: 'slickback', label: 'Penteado p/ Trás', group: 'Unissex' },
  { id: 'curto_moderno', label: 'Curto Texturizado', group: 'Unissex' },
  { id: 'cacheado', label: 'Cacheado Curto', group: 'Unissex' },
  { id: 'afro', label: 'Afro Volumoso', group: 'Unissex' },
  { id: 'trancas', label: 'Tranças / Dreads', group: 'Unissex' },
  { id: 'raspado', label: 'Raspado Militar', group: 'Masc' },
  { id: 'calvo_entradas', label: 'Entradas Discretas', group: 'Masc' },
  { id: 'calvo_laterais', label: 'Calvo c/ Laterais', group: 'Masc' },
  { id: 'careca', label: 'Careca Total', group: 'Unissex' },
  { id: 'medio_ondulado', label: 'Médio Ondulado', group: 'Unissex' },
  { id: 'coque', label: 'Coque Moderno', group: 'Unissex' },
  { id: 'chanel', label: 'Chanel Executivo', group: 'Fem' },
  { id: 'longo_liso', label: 'Longo Liso', group: 'Fem' },
  { id: 'longo_ondulado', label: 'Longo Ondulado', group: 'Fem' },
  { id: 'rabo_cavalo', label: 'Rabo de Cavalo', group: 'Fem' },
  { id: 'preso_executivo', label: 'Preso Executivo', group: 'Fem' },
];

export const BEARD_STYLES: Array<{ id: BeardStyle3D; label: string }> = [
  { id: 'sem', label: 'Sem Barba' },
  { id: 'por_fazer', label: 'Por Fazer (3 dias)' },
  { id: 'curta', label: 'Curta Aparada' },
  { id: 'cheia', label: 'Barba Cheia' },
  { id: 'lenhador', label: 'Lenhador Longa' },
  { id: 'cavanhaque', label: 'Cavanhaque' },
  { id: 'cavanhaque_aberto', label: 'Cavan. Aberto' },
  { id: 'bigode', label: 'Bigode Clássico' },
  { id: 'costeleta', label: 'Costeleta Marcada' },
  { id: 'grisalha_cheia', label: 'Cheia Grisalha' },
];

export const GLASSES_STYLES: Array<{ id: GlassesStyle3D; label: string }> = [
  { id: 'sem', label: 'Sem Óculos' },
  { id: 'metal_prata', label: 'Fino Prata' },
  { id: 'metal_dourado', label: 'Fino Dourado' },
  { id: 'executivo_preto', label: 'Executivo Preto' },
  { id: 'tartaruga', label: 'Tartaruga Clássico' },
  { id: 'redondo', label: 'Redondo Intelectual' },
  { id: 'esportivo', label: 'Esportivo Escuro' },
  { id: 'aviador', label: 'Aviador' },
];

export const OUTFIT_STYLES: Array<{ id: OutfitStyle3D; label: string; desc: string }> = [
  { id: 'terno_italiano', label: 'Terno Executivo', desc: 'Paletó, gravata nas cores do clube + broche' },
  { id: 'terno_aberto', label: 'Terno Moderno', desc: 'Paletó aberto sem gravata (estilo europeu)' },
  { id: 'social_colete', label: 'Social c/ Colete', desc: 'Camisa social + colete elegante' },
  { id: 'polo_clube', label: 'Polo Oficial', desc: 'Cores oficiais + Escudo do clube no peito' },
  { id: 'agasalho_clube', label: 'Agasalho Oficial', desc: 'Zíper, faixas esportivas + Escudo do clube' },
  { id: 'corta_vento', label: 'Corta-Vento', desc: 'Jaqueta de campo com capuz + Escudo do clube' },
];

export const SUIT_PALETTES: Array<{ id: SuitPaletteId; label: string; main: string; trim: string }> = [
  { id: 'preto', label: 'Preto', main: '#161A22', trim: '#2A303C' },
  { id: 'grafite', label: 'Grafite', main: '#333C4A', trim: '#4A5568' },
  { id: 'marinho', label: 'Marinho', main: '#172848', trim: '#28406E' },
  { id: 'cinza', label: 'Cinza Claro', main: '#647080', trim: '#8290A2' },
  { id: 'vinho', label: 'Bordô', main: '#4A1824', trim: '#6B2435' },
  { id: 'clube', label: 'Cor Clube', main: '__CLUB__', trim: '__CLUB_SEC__' },
];

export const SHIRT_COLORS: Array<{ id: ShirtColorId; label: string; hex: string }> = [
  { id: 'branca', label: 'Branca', hex: '#F4F7FB' },
  { id: 'azul_clara', label: 'Azul Clara', hex: '#CFE4FA' },
  { id: 'preta', label: 'Preta', hex: '#181C24' },
];

export const DEFAULT_FACIAL_MORPHS: FacialMorphs = {
  jawWidth: 0.1,
  chinHeight: 0,
  cheekbones: 0.1,
  noseWidth: 0,
  noseLength: 0,
  eyeTilt: 0,
  lipFullness: 0,
  browHeavy: 0.15,
  shoulderBuild: 0.15,
};

export const FACE_PRESETS: Array<{ label: string; morphs: FacialMorphs }> = [
  {
    label: 'Atlético',
    morphs: { jawWidth: 0.25, chinHeight: 0.1, cheekbones: 0.25, noseWidth: 0, noseLength: 0.05, eyeTilt: 0.05, lipFullness: 0, browHeavy: 0.2, shoulderBuild: 0.35 },
  },
  {
    label: 'Fino',
    morphs: { jawWidth: -0.45, chinHeight: 0.2, cheekbones: 0.3, noseWidth: -0.2, noseLength: 0.15, eyeTilt: 0, lipFullness: -0.1, browHeavy: -0.1, shoulderBuild: -0.35 },
  },
  {
    label: 'Forte / Quadrado',
    morphs: { jawWidth: 0.65, chinHeight: -0.15, cheekbones: 0.35, noseWidth: 0.3, noseLength: -0.1, eyeTilt: -0.1, lipFullness: 0.15, browHeavy: 0.5, shoulderBuild: 0.65 },
  },
  {
    label: 'Clássico',
    morphs: { jawWidth: 0.05, chinHeight: 0, cheekbones: 0.05, noseWidth: 0.05, noseLength: 0.1, eyeTilt: 0, lipFullness: 0.05, browHeavy: 0.1, shoulderBuild: 0.05 },
  },
];

export function normalizeAvatarConfig(raw?: Partial<AvatarConfig> | null): NormalizedCharacterDNA {
  const r = raw ?? {};
  const gender: CharacterGender = r.gender ?? 'male';
  const legacyHairMap: Record<NonNullable<AvatarConfig['hairStyle']>, HairStyle3D> = {
    curto: 'degrade_baixo',
    topete: 'topete',
    lateral: 'social_lateral',
    cacheado: 'cacheado',
    careca: 'careca',
  };
  const legacyBeardMap: Record<NonNullable<AvatarConfig['beardStyle']>, BeardStyle3D> = {
    sem: 'sem',
    por_fazer: 'por_fazer',
    cheia: 'cheia',
    cavanhaque: 'cavanhaque',
  };
  const legacyGlassesMap: Record<NonNullable<AvatarConfig['glasses']>, GlassesStyle3D> = {
    sem: 'sem',
    classico: 'metal_prata',
    esportivo: 'esportivo',
  };
  const legacyOutfitMap: Record<NonNullable<AvatarConfig['outfit']>, OutfitStyle3D> = {
    terno: 'terno_italiano',
    polo: 'polo_clube',
    agasalho: 'agasalho_clube',
  };

  return {
    gender,
    age: Math.max(25, Math.min(70, r.age ?? 38)),
    skinColor: r.skinColor || '#DDA882',
    eyeColor: r.eyeColor ?? 'castanho',
    eyeStyle: r.eyeStyle ?? (gender === 'female' ? 'amendoado' : 'firme'),
    eyebrowStyle: r.eyebrowStyle ?? (gender === 'female' ? 'arqueada' : 'reta'),
    hairStyle3D: r.hairStyle3D ?? legacyHairMap[r.hairStyle ?? 'topete'] ?? 'topete',
    hairColor: r.hairColor || '#2D1E16',
    greyHairPct: Math.max(0, Math.min(100, r.greyHairPct ?? 0)),
    beardStyle3D: gender === 'female' ? 'sem' : r.beardStyle3D ?? legacyBeardMap[r.beardStyle ?? 'por_fazer'] ?? 'sem',
    glassesStyle3D: r.glassesStyle3D ?? legacyGlassesMap[r.glasses ?? 'sem'] ?? 'sem',
    outfitStyle3D: r.outfitStyle3D ?? legacyOutfitMap[r.outfit ?? 'terno'] ?? 'terno_italiano',
    suitPalette: r.suitPalette ?? 'marinho',
    shirtColor: r.shirtColor ?? 'branca',
    accentColor: r.accentColor || '#10B981',
    faceMorphs: { ...DEFAULT_FACIAL_MORPHS, ...(r.faceMorphs ?? {}) },
    dnaSeed: r.dnaSeed ?? 101,
  };
}

export function createAvatarConfigFromDNA(dna: NormalizedCharacterDNA): AvatarConfig {
  return {
    ...dna,
    hairStyle: dna.hairStyle3D === 'careca' ? 'careca' : dna.hairStyle3D === 'cacheado' ? 'cacheado' : dna.hairStyle3D === 'topete' ? 'topete' : 'curto',
    beardStyle: dna.beardStyle3D === 'sem' ? 'sem' : dna.beardStyle3D === 'por_fazer' ? 'por_fazer' : dna.beardStyle3D.includes('cavanhaque') ? 'cavanhaque' : 'cheia',
    glasses: dna.glassesStyle3D === 'sem' ? 'sem' : dna.glassesStyle3D === 'esportivo' ? 'esportivo' : 'classico',
    outfit: dna.outfitStyle3D.includes('terno') || dna.outfitStyle3D === 'social_colete' ? 'terno' : dna.outfitStyle3D === 'polo_clube' ? 'polo' : 'agasalho',
  };
}

export function getVisualSignature(raw: Partial<AvatarConfig>): string {
  const d = normalizeAvatarConfig(raw);
  return `${d.gender}|${d.skinColor}|${d.hairStyle3D}|${d.hairColor}|${d.beardStyle3D}|${d.glassesStyle3D}`;
}

/**
 * Mede distância visual (0 = clone idêntico, 10+ = totalmente distinto).
 * Garante que nenhum dirigente nem técnico rival pareça um "irmão gêmeo" do jogador ou de outro clube!
 */
export function visualDistance(aRaw: Partial<AvatarConfig>, bRaw: Partial<AvatarConfig>): number {
  const a = normalizeAvatarConfig(aRaw);
  const b = normalizeAvatarConfig(bRaw);
  let dist = 0;
  if (a.gender !== b.gender) dist += 6;
  if (a.skinColor !== b.skinColor) dist += 2;
  if (a.hairStyle3D !== b.hairStyle3D) dist += 3;
  if (a.hairColor !== b.hairColor) dist += 2;
  if (a.beardStyle3D !== b.beardStyle3D) dist += 2;
  if (a.glassesStyle3D !== b.glassesStyle3D) dist += 1.5;
  if (a.eyeStyle !== b.eyeStyle) dist += 0.8;
  if (a.eyebrowStyle !== b.eyebrowStyle) dist += 0.8;
  if (Math.abs(a.age - b.age) >= 12) dist += 1.5;
  return dist;
}

function seededRng(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateUniqueCharacterDNA(params: {
  role: 'president' | 'manager' | 'assistant' | 'ultras';
  seed: number;
  accentColor: string;
  usedDNAs: AvatarConfig[];
  forceGender?: CharacterGender;
}): AvatarConfig {
  const { role, seed, accentColor, usedDNAs, forceGender } = params;

  const maleHairs = HAIR_STYLES.filter((h) => h.group !== 'Fem').map((h) => h.id);
  const femaleHairs = HAIR_STYLES.filter((h) => h.group !== 'Masc').map((h) => h.id);

  for (let attempt = 0; attempt < 48; attempt++) {
    const rng = seededRng(seed * 97 + attempt * 7919 + 13);
    const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];

    const gender: CharacterGender =
      forceGender ?? (role === 'president' ? (rng() < 0.22 ? 'female' : 'male') : role === 'manager' ? (rng() < 0.12 ? 'female' : 'male') : 'male');

    const age =
      role === 'president'
        ? 47 + Math.floor(rng() * 21)
        : role === 'manager'
        ? 33 + Math.floor(rng() * 30)
        : role === 'assistant'
        ? 30 + Math.floor(rng() * 20)
        : 27 + Math.floor(rng() * 17);

    const skinColor = pick(SKIN_TONES).hex;
    const eyeColor = pick(EYE_COLORS).id;
    const eyeStyle: EyeStyleId =
      gender === 'female'
        ? pick(['amendoado', 'padrao', 'grande', 'firme'])
        : pick(['firme', 'firme', 'fechado', 'profundo', 'padrao', 'grande']);
    const eyebrowStyle: EyebrowStyleId =
      gender === 'female'
        ? pick(['arqueada', 'natural', 'fina'])
        : pick(['reta', 'reta', 'grossa', 'franzida', 'natural']);
    const hairPool = gender === 'female' ? femaleHairs : maleHairs;
    const hairStyle3D = pick(hairPool);
    const hairColor =
      age >= 56 && rng() < 0.55
        ? pick(['#5D4C42', '#9CA3AF', '#E2E8F0'])
        : pick(HAIR_COLORS.slice(0, 7)).hex;
    const greyHairPct = age >= 55 ? 45 + Math.floor(rng() * 45) : age >= 44 ? Math.floor(rng() * 30) : 0;

    const beardStyle3D: BeardStyle3D =
      gender === 'female'
        ? 'sem'
        : role === 'president'
        ? pick(['sem', 'sem', 'por_fazer', 'curta', 'bigode', 'grisalha_cheia'])
        : pick(BEARD_STYLES).id;

    const glassesStyle3D: GlassesStyle3D =
      role === 'president'
        ? rng() < 0.52
          ? pick(['metal_prata', 'metal_dourado', 'executivo_preto', 'tartaruga', 'redondo'])
          : 'sem'
        : role === 'ultras'
        ? rng() < 0.35
          ? pick(['esportivo', 'aviador'])
          : 'sem'
        : rng() < 0.3
        ? pick(['metal_prata', 'executivo_preto', 'tartaruga', 'redondo'])
        : 'sem';

    const outfitStyle3D: OutfitStyle3D =
      role === 'president'
        ? pick(['terno_italiano', 'terno_italiano', 'terno_aberto', 'social_colete'])
        : role === 'manager'
        ? pick(['terno_italiano', 'terno_aberto', 'social_colete', 'polo_clube', 'agasalho_clube', 'corta_vento'])
        : role === 'assistant'
        ? pick(['polo_clube', 'agasalho_clube', 'corta_vento'])
        : pick(['corta_vento', 'agasalho_clube', 'polo_clube']);

    const suitPalette: SuitPaletteId =
      role === 'president'
        ? pick(['preto', 'grafite', 'marinho', 'cinza', 'vinho'])
        : pick(['preto', 'grafite', 'marinho', 'clube']);

    const shirtColor: ShirtColorId = pick(['branca', 'branca', 'azul_clara', 'preta']);

    const morph = () => Number(((rng() - 0.5) * 1.3).toFixed(2));
    const faceMorphs: FacialMorphs = {
      jawWidth: morph(),
      chinHeight: morph(),
      cheekbones: morph(),
      noseWidth: morph(),
      noseLength: morph(),
      eyeTilt: Number(((rng() - 0.5) * 0.9).toFixed(2)),
      lipFullness: morph(),
      browHeavy: morph(),
      shoulderBuild: Number(((rng() - 0.5) * 1.1).toFixed(2)),
    };

    const candidate = createAvatarConfigFromDNA({
      gender,
      age,
      skinColor,
      eyeColor,
      eyeStyle,
      eyebrowStyle,
      hairStyle3D,
      hairColor,
      greyHairPct,
      beardStyle3D,
      glassesStyle3D,
      outfitStyle3D,
      suitPalette,
      shirtColor,
      accentColor,
      faceMorphs,
      dnaSeed: seed + attempt * 31,
    });

    // Checagem matemática Anti-Clone: distância >= 5 de TODOS os personagens existentes!
    const isTooClose = usedDNAs.some((existing) => visualDistance(existing, candidate) < 5);
    if (!isTooClose || attempt === 47) {
      return candidate;
    }
  }

  return createAvatarConfigFromDNA(normalizeAvatarConfig({ accentColor }));
}

/**
 * Garante unicidade absoluta (Anti-Clone) em toda a liga:
 * - Reserva o DNA do técnico do jogador
 * - Garante que nenhum dos 20 Presidentes, 20 Técnicos Rivais ou Auxiliar seja parecido com você ou entre si!
 */
export function enforceAntiCloneAcrossClubs(clubs: Club[], userClubId: string, userAvatar: AvatarConfig): Club[] {
  const used: AvatarConfig[] = [userAvatar];

  return clubs.map((club, idx) => {
    // 1. Presidente único
    let presAvatar = club.presidentAvatar;
    if (!presAvatar?.hairStyle3D || used.some((u) => visualDistance(u, presAvatar) < 5)) {
      presAvatar = generateUniqueCharacterDNA({
        role: 'president',
        seed: (idx + 1) * 1009,
        accentColor: club.primaryColor,
        usedDNAs: used,
      });
    }
    used.push(presAvatar);

    // 2. Técnico (do usuário recebe userAvatar; dos rivais recebe DNA único anti-clone!)
    let mgrAvatar = club.id === userClubId ? userAvatar : club.manager.avatar;
    if (club.id !== userClubId && (!mgrAvatar?.hairStyle3D || used.some((u) => visualDistance(u, mgrAvatar!) < 5))) {
      mgrAvatar = generateUniqueCharacterDNA({
        role: 'manager',
        seed: (idx + 1) * 3037,
        accentColor: club.primaryColor,
        usedDNAs: used,
      });
    }
    if (club.id !== userClubId && mgrAvatar) used.push(mgrAvatar);

    // 3. Auxiliar Técnico único
    let asstAvatar = club.assistant.avatar;
    if (!asstAvatar?.hairStyle3D || used.some((u) => visualDistance(u, asstAvatar!) < 5)) {
      asstAvatar = generateUniqueCharacterDNA({
        role: 'assistant',
        seed: (idx + 1) * 5077,
        accentColor: club.primaryColor,
        usedDNAs: used,
      });
    }
    used.push(asstAvatar);

    return {
      ...club,
      presidentAvatar: presAvatar,
      manager: { ...club.manager, avatar: mgrAvatar },
      assistant: { ...club.assistant, avatar: asstAvatar },
    };
  });
}
