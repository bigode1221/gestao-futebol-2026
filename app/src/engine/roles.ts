import { matchAttributes, matchReadiness } from './matchSkills';
import type { MacroPosition, Player, PlayerAttributes, RoleId } from './types';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortName: string;
  macroPosition: MacroPosition;
  inspiration?: string;
  description: string;
  weights: Partial<Record<keyof PlayerAttributes, number>>;
  modifiers: {
    attack: number;
    buildup: number;
    defense: number;
    pressing: number;
    width: number;
    riskFoul: number;
  };
}

export const ROLES: Record<RoleId, RoleDefinition> = {
  gk_classic: {
    id: 'gk_classic',
    name: 'Goleiro Clássico',
    shortName: 'GOL Clássico',
    macroPosition: 'GOL',
    description:
      'Seguro debaixo das traves, prioriza reflexos, posicionamento no gol e defesas seguras sem se aventurar fora da área.',
    weights: { reflexos: 0.42, posicionamento: 0.28, impulsao: 0.14, decisoes: 0.1, antecipacao: 0.06 },
    modifiers: { attack: 0.0, buildup: -0.1, defense: 0.35, pressing: -0.1, width: 0, riskFoul: -0.1 },
  },
  gk_sweeper: {
    id: 'gk_sweeper',
    name: 'Goleiro Líbero',
    shortName: 'GOL Líbero',
    macroPosition: 'GOL',
    description:
      'Joga adiantado para varrer lançamentos nas costas da linha alta e participa ativamente da saída de bola com os pés.',
    weights: { reflexos: 0.3, jogoComPes: 0.24, passe: 0.18, antecipacao: 0.16, velocidade: 0.12 },
    modifiers: { attack: 0.05, buildup: 0.32, defense: 0.22, pressing: 0.15, width: 0, riskFoul: 0.05 },
  },
  cb_classic: {
    id: 'cb_classic',
    name: 'Zagueiro Clássico',
    shortName: 'ZAG Clássico',
    macroPosition: 'DEF',
    description:
      'Rebatedor posicional: protege a área, vence duelos aéreos e joga simples — sem sair caçando nem forçar passes arriscados.',
    weights: { marcacao: 0.28, posicionamento: 0.26, forca: 0.2, impulsao: 0.16, desarme: 0.1 },
    modifiers: { attack: -0.05, buildup: -0.12, defense: 0.38, pressing: -0.15, width: 0, riskFoul: -0.12 },
  },
  cb_stopper: {
    id: 'cb_stopper',
    name: 'Zagueiro Caçador',
    shortName: 'ZAG Caçador',
    macroPosition: 'DEF',
    inspiration: 'Estilo Kannemann',
    description:
      'Agressivo na antecipação e no combate corpo a corpo: sai da linha para roubar a bola antes do atacante girar, assumindo mais faltas.',
    weights: { desarme: 0.26, agressividade: 0.22, antecipacao: 0.2, forca: 0.18, marcacao: 0.14 },
    modifiers: { attack: 0.02, buildup: 0.0, defense: 0.32, pressing: 0.32, width: 0, riskFoul: 0.35 },
  },
  cb_ball_playing: {
    id: 'cb_ball_playing',
    name: 'Zagueiro de Terno',
    shortName: 'ZAG de Terno',
    macroPosition: 'DEF',
    inspiration: 'Estilo Vitão',
    description:
      'Construtor elegante na zaga: conduz para atrair marcação e quebra linhas com passes verticais limpos desde a defesa.',
    weights: { passe: 0.24, jogoComPes: 0.22, visao: 0.16, marcacao: 0.2, decisoes: 0.18 },
    modifiers: { attack: 0.12, buildup: 0.38, defense: 0.22, pressing: 0.05, width: 0, riskFoul: -0.08 },
  },
  fb_classic: {
    id: 'fb_classic',
    name: 'Lateral Clássico',
    shortName: 'LAT Clássico',
    macroPosition: 'DEF',
    description:
      'Equilibrado pelo corredor: fecha bem a defesa e sobe na boa para dar opção e cruzamento sem deixar avenida atrás.',
    weights: { marcacao: 0.22, desarme: 0.2, resistencia: 0.2, velocidade: 0.18, cruzamento: 0.2 },
    modifiers: { attack: 0.15, buildup: 0.12, defense: 0.25, pressing: 0.1, width: 0.2, riskFoul: 0.0 },
  },
  wb_attack: {
    id: 'wb_attack',
    name: 'Ala Ofensivo',
    shortName: 'ALA Ofensivo',
    macroPosition: 'DEF',
    description:
      'Pisa fundo no ataque dando amplitude máxima e gerando cruzamentos constantes, exigindo cobertura na recomposição.',
    weights: { velocidade: 0.24, cruzamento: 0.24, resistencia: 0.22, drible: 0.16, desarme: 0.14 },
    modifiers: { attack: 0.34, buildup: 0.15, defense: 0.05, pressing: 0.2, width: 0.4, riskFoul: 0.05 },
  },
  ifb_inverted: {
    id: 'ifb_inverted',
    name: 'Lateral Invertido',
    shortName: 'LAT Invertido',
    macroPosition: 'DEF',
    description:
      'Fecha por dentro ao lado dos volantes quando o time tem a bola, criando superioridade no meio e bloqueando contra-ataques.',
    weights: { passe: 0.24, decisoes: 0.22, posicionamento: 0.2, desarme: 0.18, visao: 0.16 },
    modifiers: { attack: 0.1, buildup: 0.34, defense: 0.24, pressing: 0.16, width: -0.15, riskFoul: 0.0 },
  },
  dm_destroyer: {
    id: 'dm_destroyer',
    name: 'Volante Cão de Guarda',
    shortName: 'VOL Caçador',
    macroPosition: 'MEI',
    description:
      'Varre a frente da zaga, ganha segundas bolas e protege o bloco defensivo contra infiltrações pelo meio.',
    weights: { desarme: 0.28, marcacao: 0.22, agressividade: 0.18, posicionamento: 0.18, forca: 0.14 },
    modifiers: { attack: -0.05, buildup: 0.08, defense: 0.4, pressing: 0.3, width: 0, riskFoul: 0.28 },
  },
  dm_regista: {
    id: 'dm_regista',
    name: 'Regista / Armador Recuado',
    shortName: 'Regista',
    macroPosition: 'MEI',
    description:
      'Maestro de frente para o jogo: organiza a saída, dita o ritmo da posse e aciona pontas e atacantes com passes longos.',
    weights: { passe: 0.32, visao: 0.28, decisoes: 0.2, jogoComPes: 0.1, posicionamento: 0.1 },
    modifiers: { attack: 0.18, buildup: 0.44, defense: 0.1, pressing: 0.05, width: 0.1, riskFoul: -0.1 },
  },
  cm_box_to_box: {
    id: 'cm_box_to_box',
    name: 'Meia Box-to-Box',
    shortName: 'Box-to-Box',
    macroPosition: 'MEI',
    description:
      'Atua de área a área com pulmão inesgotável: ajuda na marcação, conduz transição e aparece na área para finalizar.',
    weights: { resistencia: 0.26, passe: 0.2, desarme: 0.18, velocidade: 0.18, finalizacao: 0.18 },
    modifiers: { attack: 0.24, buildup: 0.24, defense: 0.24, pressing: 0.28, width: 0.05, riskFoul: 0.08 },
  },
  am_playmaker: {
    id: 'am_playmaker',
    name: 'Meia Criativo (10)',
    shortName: 'Meia 10',
    macroPosition: 'MEI',
    description:
      'Flutua entrelinhas buscando o último passe decisivo, tabelinhas curtas e finalizações de média distância.',
    weights: { visao: 0.3, passe: 0.26, drible: 0.22, decisoes: 0.12, finalizacao: 0.1 },
    modifiers: { attack: 0.36, buildup: 0.38, defense: -0.05, pressing: 0.08, width: 0.05, riskFoul: -0.08 },
  },
  cm_mezzala: {
    id: 'cm_mezzala',
    name: 'Mezzala / Chegada',
    shortName: 'Mezzala',
    macroPosition: 'MEI',
    description:
      'Explora os meios-espaços ofensivos entre zagueiro e lateral rival, combinando dinâmica, drible e elemento surpresa.',
    weights: { drible: 0.24, passe: 0.22, velocidade: 0.2, resistencia: 0.18, finalizacao: 0.16 },
    modifiers: { attack: 0.32, buildup: 0.26, defense: 0.08, pressing: 0.22, width: 0.2, riskFoul: 0.02 },
  },
  st_target: {
    id: 'st_target',
    name: 'Centroavante Pivô',
    shortName: 'CA Pivô',
    macroPosition: 'ATA',
    description:
      'Referência na área: usa o corpo para fazer parede, domina o jogo aéreo e converte cruzamentos com frieza.',
    weights: { finalizacao: 0.3, forca: 0.24, impulsao: 0.22, posicionamento: 0.14, decisoes: 0.1 },
    modifiers: { attack: 0.4, buildup: 0.12, defense: -0.08, pressing: 0.02, width: -0.05, riskFoul: 0.08 },
  },
  st_false9: {
    id: 'st_false9',
    name: 'Falso 9',
    shortName: 'Falso 9',
    macroPosition: 'ATA',
    description:
      'Recua da zaga para armar no meio-campo, confunde os zagueiros rivais e abre corredores para os pontas infiltrarem.',
    weights: { passe: 0.26, visao: 0.24, drible: 0.22, decisoes: 0.14, finalizacao: 0.14 },
    modifiers: { attack: 0.28, buildup: 0.4, defense: 0.0, pressing: 0.15, width: 0.05, riskFoul: -0.05 },
  },
  st_pressing: {
    id: 'st_pressing',
    name: 'Atacante de Pressão',
    shortName: 'ATA Pressão',
    macroPosition: 'ATA',
    description:
      'Ataca as costas da defesa em velocidade e sufoca a saída de bola adversária o jogo inteiro.',
    weights: { finalizacao: 0.26, velocidade: 0.24, resistencia: 0.2, agressividade: 0.16, antecipacao: 0.14 },
    modifiers: { attack: 0.38, buildup: 0.1, defense: 0.12, pressing: 0.4, width: 0.1, riskFoul: 0.12 },
  },
  wg_classic: {
    id: 'wg_classic',
    name: 'Ponta Clássico',
    shortName: 'Ponta Clássico',
    macroPosition: 'ATA',
    description:
      'Espeta na linha lateral para dar amplitude, vence o lateral no 1x1 e alimenta a área com cruzamentos perigosos.',
    weights: { velocidade: 0.28, cruzamento: 0.26, drible: 0.26, resistencia: 0.1, passe: 0.1 },
    modifiers: { attack: 0.34, buildup: 0.18, defense: 0.02, pressing: 0.18, width: 0.42, riskFoul: 0.0 },
  },
  wg_inverted: {
    id: 'wg_inverted',
    name: 'Ponta Invertido',
    shortName: 'Ponta Invertido',
    macroPosition: 'ATA',
    description:
      'Corta da ponta para o centro no pé bom, gerando tabelas curtas, infiltrações diagonais e finalizações perigosas.',
    weights: { drible: 0.28, finalizacao: 0.26, velocidade: 0.22, visao: 0.14, passe: 0.1 },
    modifiers: { attack: 0.42, buildup: 0.22, defense: 0.0, pressing: 0.16, width: 0.15, riskFoul: 0.0 },
  },
};

export const ROLE_LIST: RoleDefinition[] = Object.values(ROLES);

export function getRolesForMacro(macro: MacroPosition): RoleDefinition[] {
  return ROLE_LIST.filter((r) => r.macroPosition === macro);
}

type Side = NonNullable<Player['preferredSide']>;
type Wing = 'Esquerda' | 'Direita';
const wideRoles: RoleId[] = ['fb_classic','wb_attack','ifb_inverted','wg_classic','wg_inverted'];
const inverted = (id:RoleId) => id === 'ifb_inverted' || id === 'wg_inverted';

function originWing(p:Player):Wing {
  if (p.preferredSide === 'Esquerda' || p.preferredSide === 'Direita') return p.preferredSide;
  const leftFoot = p.preferredFoot === 'Ambidestro' ? p.faceSeed % 2 === 0 : p.preferredFoot === 'Esquerdo';
  return leftFoot !== inverted(p.naturalRole) ? 'Esquerda' : 'Direita';
}

export function validFootProfile(p:{preferredFoot?:unknown; weakFoot?:unknown; preferredSide?:unknown}) {
  return (p.preferredFoot == null || ['Direito','Esquerdo','Ambidestro'].some(f=>f===p.preferredFoot))
    && (p.weakFoot == null || (typeof p.weakFoot==='number' && Number.isInteger(p.weakFoot) && p.weakFoot>=1 && p.weakFoot<=20))
    && (p.preferredSide == null || ['Centro','Ambos','Esquerda','Direita'].some(side=>side===p.preferredSide));
}

// No extra RNG draws when creating squads or opening an old career.
export function ensureFootProfile(p:Player):Player {
  const seed = Math.abs(p.faceSeed || 0);
  p.preferredFoot ??= seed % 4 === 0 ? 'Esquerdo' : 'Direito';
  p.weakFoot ??= p.preferredFoot === 'Ambidestro' ? 20 : 7 + seed % 9;
  p.preferredSide ??= !wideRoles.includes(p.naturalRole) ? 'Centro'
    : p.preferredFoot === 'Ambidestro' ? 'Ambos' : originWing(p);
  return p;
}

export function positionLabel(p:Player):string {
  const id = p.naturalRole;
  if (p.macroPosition === 'GOL') return 'GOL';
  if (p.preferredSide === 'Ambos' && wideRoles.includes(id)) return id.startsWith('wg_') ? 'ATA · PE/PD' : 'DEF · LE/LD';
  const left = originWing(p) === 'Esquerda';
  const pos = id.startsWith('cb_') ? 'ZAG' : id.startsWith('dm_') ? 'VOL'
    : id.startsWith('cm_') ? 'MC' : id.startsWith('am_') ? 'MAT'
    : id.startsWith('st_') ? 'CA' : id.startsWith('wg_') ? (left ? 'PE' : 'PD') : (left ? 'LE' : 'LD');
  return p.macroPosition + ' · ' + pos;
}

export const footGap = (p:Player) => p.preferredFoot === 'Ambidestro' ? 0
  : Math.max(0,Math.min(1,(20 - (p.weakFoot ?? 11))/19));

export function footLabel(p: Player):string {
  const side = p.preferredSide ?? (wideRoles.includes(p.naturalRole) ? originWing(p) : 'Centro');
  const foot = p.preferredFoot === 'Ambidestro' ? 'Ambidestro' :
    (p.preferredFoot === 'Direito' ? 'Destro · Pé esquerdo ' : 'Canhoto · Pé direito ') + (p.weakFoot ?? 11) + '/20';
  return foot + ' · ' + (side === 'Ambos' ? 'Ambos os lados' : side);
}

function wingFor(p:Player, role:RoleId, x?:number):Wing | undefined {
  if (!wideRoles.includes(role) || x === 50) return;
  return x == null ? originWing(p) : x < 50 ? 'Esquerda' : 'Direita';
}
function sideFit(p:Player, role:RoleId, side:Wing) {
  const habit:Side = p.preferredSide ?? (wideRoles.includes(p.naturalRole) ? originWing(p) : 'Centro');
  const familiar = habit === 'Ambos' || habit === side;
  const useLeft = (side === 'Esquerda') !== inverted(role);
  const strong = (p.preferredFoot === 'Esquerdo') === useLeft;
  const gap = footGap(p);
  const change = (strong ? 2 : -11) * gap + (familiar ? 1 : habit === 'Centro' ? 0 : -3 * gap);
  return {change, familiar, useLeft, strong};
}

function skill(p:Player, key:keyof PlayerAttributes) {
  return key === 'primeiroToque' ? matchAttributes(p.attributes).primeiroToque : p.attributes[key] ?? 10;
}

// The ball-playing centre-back needs first touch in addition to passing.
// Keep player generation weights unchanged for existing seeded competitions.
const fitWeights = (role:RoleId):RoleDefinition['weights'] => role === 'cb_ball_playing'
  ? {passe:.24,primeiroToque:.22,visao:.16,marcacao:.2,decisoes:.18} : ROLES[role].weights;

function attributeFit(p:Player, role:RoleId) {
  const weights=fitWeights(role);
  let score=0;
  for (const key of Object.keys(weights) as (keyof PlayerAttributes)[])
    score += skill(p,key) * weights[key]! * 5;
  return score;
}
const experience = (p:Player, role:RoleId) => Math.min(4,(p.roleExperience?.[role] ?? 0)*.04);

export function calculateRoleAffinity(p:Player, role:RoleId, x?:number,live=false):number {
  const macro=ROLES[role].macroPosition;
  const ability=attributeFit(p,role);
  let score:number;
  if (macro === p.macroPosition) {
    score=ability*1.08 + (p.naturalRole === role ? 7 : 0);
    if (role !== p.naturalRole && role.slice(0,2) === p.naturalRole.slice(0,2)) {
      // A classic centre-back shares the basic defensive work of both specialists.
      const source=Math.min(99,attributeFit(p,p.naturalRole)*1.08+7+experience(p,p.naturalRole));
      const transfer=role === 'cb_classic' ? .72 : role === 'cb_ball_playing' ? .08 : .26;
      score += Math.max(0,source-score)*transfer;
    }
  } else if (macro === 'GOL' || p.macroPosition === 'GOL') {
    score=ability*.28;
  } else {
    const neighbour=macro === 'MEI' || p.macroPosition === 'MEI';
    const suitability=Math.max(0,Math.min(1,(ability-50)/30));
    score=ability*((neighbour ? .86 : .65) + suitability*(neighbour ? .11 : .17));
  }
  const side=wingFor(p,role,x);
  return Math.max(15,Math.min(99,Math.round(Math.min(99,score+experience(p,role)) + (side ? (live ? (sideFit(p,role,side).familiar?1:-1) : sideFit(p,role,side).change) : 0))));
}

const skills:Partial<Record<keyof PlayerAttributes,string>> = {
  marcacao:'marcação',resistencia:'resistência',decisoes:'decisões',primeiroToque:'domínio',
  visao:'visão',jogoComPes:'jogo com os pés',impulsao:'impulsão',forca:'força',
  antecipacao:'antecipação',finalizacao:'finalização',
};
export function roleReason(p:Player,role:RoleId,x?:number):string {
  const notes:string[]=[];
  const side=wingFor(p,role,x);
  if (side) {
    const {strong,useLeft,familiar}=sideFit(p,role,side);
    const action=inverted(role)?'corta para dentro':'cruza';
    const foot=footGap(p)===0 ? 'os dois pés' : 'o pé ' + (useLeft?'esquerdo':'direito') + (strong?' (forte)':' (fraco)');
    notes.push(side + (familiar?' habitual':'') + ' · ' + action + ' com ' + foot);
  }
  if (p.macroPosition!==ROLES[role].macroPosition) notes.push('Improvisado em outro setor');
  if (role==='cb_classic' && p.naturalRole.startsWith('cb_') && p.naturalRole!==role) notes.push('Aproveita a experiência na zaga');
  const weights=fitWeights(role);
  const keys=Object.keys(weights) as (keyof PlayerAttributes)[];
  const need=(k:keyof PlayerAttributes)=>(20-skill(p,k))*weights[k]!;
  const weakest=keys.sort((a,b)=>need(b)-need(a))[0];
  if (skill(p,weakest)<20) notes.push('Melhorar ' + (skills[weakest]??weakest) + ' (' + skill(p,weakest) + '/20)');
  return notes.join(' · ');
}

export function getMacroLabel(macro: MacroPosition): string {
  switch (macro) {
    case 'GOL':
      return 'Goleiro';
    case 'DEF':
      return 'Defensor';
    case 'MEI':
      return 'Meio-Campista';
    case 'ATA':
      return 'Atacante';
  }
}

export function getMacroColor(macro: MacroPosition): string {
  switch (macro) {
    case 'GOL':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'DEF':
      return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
    case 'MEI':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    case 'ATA':
      return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  }
}

// The roster rating describes the player. Ability in this position and readiness
// for today's game can differ even for two players with the same rating.
export function roleReport(p:Player,role:RoleId,x:number){
 const affinity=calculateRoleAffinity(p,role,x);
 const readiness=matchReadiness(p);
 const experience=Math.min(100,Math.round(p.roleExperience?.[role]??0));
 const ability=Math.max(1,Math.min(99,Math.round(attributeFit(p,role))));
 return {affinity,readiness,experience,ability,overall:p.overall};
}
