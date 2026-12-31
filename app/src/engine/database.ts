import {applyCoachStyle} from './coachTactics';
import { ensureFootProfile, validFootProfile } from './roles';
import { ensureAcademyShirtNumbers, ensureClubShirtNumbers } from './shirtNumbers';
import { generateUniqueCharacterDNA } from './characterDNA';
import { createInitialFacilities } from './facilities';
import { benchFor, createDefaultTactic } from './formations';
import { resolvePersonality } from './personalities';
import { ROLES } from './roles';
import type {
  AvatarConfig,
  Club,
  CommunityPackData,
  CommunityPackMeta,
  FaceRegion,
  FormationId,
  HiddenMentalAttributes,
  MacroPosition,
  ManagerProfile,
  Player,
  PlayerAttributes,
  RoleId,
} from './types';

const PRESIDENT_NAMES = [
  'Roberto Vasconcelos', 'Antônio Carlos Peixoto', 'Maurício Guedes', 'Eduardo Sampaio',
  'Sérgio Cavalcanti', 'Marcelo Nogueira', 'Henrique Medeiros', 'Paulo Henrique Rocha',
  'Cláudio Monteiro', 'Luiz Gustavo Farias', 'Ricardo Bastos', 'Carlos Eduardo Prado',
  'Fábio Albuquerque', 'Nelson Rezende', 'João Batista Lima', 'Gilberto Duarte',
  'Marcos Vinícius Leal', 'Augusto Ribeiro', 'Renato Azevedo', 'Jorge Mendes Filho',
];

const ASSISTANT_NAMES = [
  'Leandro Silva', 'Thiago Moura', 'Diego Castilho', 'Bruno Lacerda', 'Gustavo Paiva',
  'Rodrigo Campos', 'André Luiz', 'Matheus Braga', 'Filipe Teixeira', 'César Martins',
];

function makePresidentAvatar(idx: number, accentColor: string, usedDNAs: AvatarConfig[] = []): AvatarConfig {
  const dna = generateUniqueCharacterDNA({
    role: 'president',
    seed: (idx + 1) * 313 + 71,
    accentColor,
    usedDNAs,
  });
  usedDNAs.push(dna);
  return dna;
}

function createSavedTactics(formation: FormationId, players: Player[], style:ManagerProfile['style']) {
  const main = createDefaultTactic(formation, players, `Principal (${formation})`);
  applyCoachStyle(main,style,players);
  const defend = createDefaultTactic('5-3-2', players, 'Segurar Placar (5-3-2)');
  defend.mentality = 'defensiva';
  defend.inPossession.tempo = 'lento';
  defend.inPossession.timeWasting = 'as_vezes';
  defend.outOfPossession.defensiveLine = 'baixa';
  defend.outOfPossession.engagementBlock = 'bloco_baixo';

  const attack = createDefaultTactic('3-4-3', players, 'Tudo ou Nada (3-4-3)');
  attack.mentality = 'muito_ofensiva';
  attack.inPossession.tempo = 'altissimo';
  attack.inPossession.width = 'larga';
  attack.outOfPossession.defensiveLine = 'alta';
  attack.outOfPossession.pressingIntensity = 'extrema';

  return [main, defend, attack];
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const FIRST_NAMES: Record<FaceRegion, string[]> = {
  brasil: [
    'Lucas', 'Matheus', 'Gabriel', 'Pedro', 'Rafael', 'Bruno', 'Caio', 'Kauã', 'Vitor', 'Igor',
    'Thiago', 'Diego', 'Danilo', 'Murilo', 'Vinícius', 'Breno', 'Gustavo', 'Rodrigo', 'Felipe', 'Enzo',
    'Luan', 'Heitor', 'Ruan', 'Davi', 'Arthur', 'Samuel', 'Yuri', 'Renan', 'Kauan', 'Júnior',
  ],
  cone_sul: [
    'Facundo', 'Lautaro', 'Nicolás', 'Martín', 'Mateo', 'Agustín', 'Tomás', 'Santiago', 'Franco', 'Nahuel',
    'Joaquín', 'Gonzalo', 'Emiliano', 'Rodrigo', 'Ignacio', 'Bautista', 'Ezequiel', 'Julián',
  ],
  europa_ocidental: [
    'Marco', 'Luca', 'Matteo', 'Álvaro', 'Hugo', 'Diogo', 'João', 'Tiago', 'Léo', 'Jules',
    'Noah', 'Liam', 'Oliver', 'Florian', 'Kilian', 'Lorenzo',
  ],
  leste_europeu: [
    'Luka', 'Nikola', 'Stefan', 'Marko', 'Ivan', 'Milos', 'Tomasz', 'Jakub', 'Artem', 'Viktor',
  ],
  africa: [
    'Moussa', 'Ibrahim', 'Kofi', 'Samuel', 'Youssef', 'Amadou', 'Sadio', 'Sekou', 'Pape', 'Ismaël',
  ],
  asia: [
    'Kenji', 'Haruto', 'Takumi', 'Min-Jae', 'Ji-Hoon', 'Daichi', 'Riku', 'Seung-Ho',
  ],
};

const LAST_NAMES: Record<FaceRegion, string[]> = {
  brasil: [
    'Silva', 'Santos', 'Oliveira', 'Souza', 'Pereira', 'Costa', 'Almeida', 'Ferreira', 'Ribeiro', 'Rocha',
    'Carvalho', 'Gomes', 'Martins', 'Araújo', 'Barbosa', 'Teixeira', 'Mendes', 'Moreira', 'Cardoso', 'Nunes',
    'Cavalcanti', 'Nascimento', 'Monteiro', 'Batista', 'Farias', 'Lopes', 'Dias', 'Campos', 'Vieira', 'Correia',
  ],
  cone_sul: [
    'Fernández', 'González', 'Rodríguez', 'Gómez', 'Romero', 'Sosa', 'Torres', 'Álvarez', 'Benítez', 'Acosta',
    'Medina', 'Herrera', 'Pereyra', 'Rojas', 'Suárez', 'Molina', 'Castro', 'Vega',
  ],
  europa_ocidental: [
    'Rossi', 'Conti', 'Bianchi', 'Moreau', 'Laurent', 'Navarro', 'Ramos', 'Mendes', 'Sousa', 'Silva',
    'Weber', 'Keller', 'Vidal', 'Ferrer', 'Galli', 'Marchetti',
  ],
  leste_europeu: [
    'Petrović', 'Kovačević', 'Novak', 'Jovanović', 'Kowalski', 'Zieliński', 'Horvat', 'Vuković', 'Popović',
  ],
  africa: [
    'Diallo', 'Traoré', 'Mensah', 'Kouyaté', 'Camara', 'Osei', 'Ndiaye', 'Keita', 'Sarr', 'Touré',
  ],
  asia: [
    'Tanaka', 'Sato', 'Nakamura', 'Kim', 'Park', 'Lee', 'Kobayashi', 'Watanabe',
  ],
};

const NATIONALITIES: Record<FaceRegion, string[]> = {
  brasil: ['Brasil'],
  cone_sul: ['Argentina', 'Uruguai', 'Colômbia', 'Paraguai', 'Chile'],
  europa_ocidental: ['Portugal', 'Espanha', 'Itália', 'França', 'Alemanha'],
  leste_europeu: ['Croácia', 'Sérvia', 'Polônia'],
  africa: ['Senegal', 'Nigéria', 'Gana', 'Costa do Marfim'],
  asia: ['Japão', 'Coreia do Sul'],
};

export interface SeedClubConfig {
  id: string;
  name: string;
  shortName: string;
  city: string;
  country?: string;
  stateUf?: string;
  division?: 'A' | 'B' | 'C';
  stadium: string;
  primaryColor: string;
  secondaryColor: string;
  badgeStyle: Club['badgeStyle'];
  reputation: number;
  budgetMillions: number;
  managerName: string;
  managerNationality?: string;
  managerStars: 1 | 2 | 3 | 4 | 5;
  managerStyle: ManagerProfile['style'];
  formation: FormationId;
}

const DEFAULT_CLUB_SEEDS: SeedClubConfig[] = [
  {
    id: 'clube-rubro-rio',
    name: 'Atlético Guanabara',
    shortName: 'GUA',
    city: 'Rio de Janeiro',
    stadium: 'Arena Baía Azul',
    primaryColor: '#DC2626',
    secondaryColor: '#111827',
    badgeStyle: 'stripes',
    reputation: 88,
    budgetMillions: 95,
    managerName: 'Eduardo Vasconcelos',
    managerNationality: 'Brasil',
    managerStars: 5,
    managerStyle: 'Posse de Bola',
    formation: '4-3-3',
  },
  {
    id: 'clube-alviverde-sp',
    name: 'Palestra Paulista',
    shortName: 'PAL',
    city: 'São Paulo',
    stadium: 'Parque das Palmeiras',
    primaryColor: '#15803D',
    secondaryColor: '#F8FAFC',
    badgeStyle: 'circle',
    reputation: 89,
    budgetMillions: 92,
    managerName: 'Henrique Tavares',
    managerNationality: 'Portugal',
    managerStars: 5,
    managerStyle: 'Gegenpress',
    formation: '4-2-3-1',
  },
  {
    id: 'clube-colorado-sul',
    name: 'Sport Club Pampa',
    shortName: 'PAM',
    city: 'Porto Alegre',
    stadium: 'Estádio Beira-Lago',
    primaryColor: '#B91C1C',
    secondaryColor: '#FFFFFF',
    badgeStyle: 'circle',
    reputation: 83,
    budgetMillions: 64,
    managerName: 'Martín Salgado',
    managerNationality: 'Argentina',
    managerStars: 4,
    managerStyle: 'Gegenpress',
    formation: '4-2-3-1',
  },
  {
    id: 'clube-tricolor-sul',
    name: 'Grêmio Fronteira',
    shortName: 'FRO',
    city: 'Porto Alegre',
    stadium: 'Arena do Sul',
    primaryColor: '#0284C7',
    secondaryColor: '#0F172A',
    badgeStyle: 'stripes',
    reputation: 82,
    budgetMillions: 60,
    managerName: 'Renato Silveira',
    managerNationality: 'Brasil',
    managerStars: 4,
    managerStyle: 'Contra-Ataque',
    formation: '4-3-3',
  },
  {
    id: 'clube-galo-mg',
    name: 'Mineiro Real FC',
    shortName: 'MRE',
    city: 'Belo Horizonte',
    stadium: 'Arena das Gerais',
    primaryColor: '#1E293B',
    secondaryColor: '#F8FAFC',
    badgeStyle: 'stripes',
    reputation: 84,
    budgetMillions: 70,
    managerName: 'Gabriel Montoya',
    managerNationality: 'Argentina',
    managerStars: 5,
    managerStyle: 'Posse de Bola',
    formation: '3-4-3',
  },
  {
    id: 'clube-celeste-mg',
    name: 'Estrela Celeste EC',
    shortName: 'CEL',
    city: 'Belo Horizonte',
    stadium: 'Estádio Horizonte',
    primaryColor: '#1D4ED8',
    secondaryColor: '#EFF6FF',
    badgeStyle: 'shield',
    reputation: 81,
    budgetMillions: 58,
    managerName: 'Fernando Alcântara',
    managerNationality: 'Brasil',
    managerStars: 4,
    managerStyle: 'Equilibrado',
    formation: '4-2-3-1',
  },
  {
    id: 'clube-alvinegro-sp',
    name: 'Metropolitano Paulista',
    shortName: 'MET',
    city: 'São Paulo',
    stadium: 'Arena Leste',
    primaryColor: '#334155',
    secondaryColor: '#F8FAFC',
    badgeStyle: 'diagonal',
    reputation: 82,
    budgetMillions: 55,
    managerName: 'Ramón Echeverría',
    managerNationality: 'Argentina',
    managerStars: 4,
    managerStyle: 'Contra-Ataque',
    formation: '4-4-2',
  },
  {
    id: 'clube-soberano-sp',
    name: 'Tricolor Bandeirante',
    shortName: 'BAN',
    city: 'São Paulo',
    stadium: 'Estádio Morumbisul',
    primaryColor: '#991B1B',
    secondaryColor: '#F8FAFC',
    badgeStyle: 'shield',
    reputation: 83,
    budgetMillions: 62,
    managerName: 'Luis Fernando Ortiz',
    managerNationality: 'Uruguai',
    managerStars: 4,
    managerStyle: 'Equilibrado',
    formation: '3-5-2',
  },
  {
    id: 'clube-estrela-rio',
    name: 'Estrela Solitária FC',
    shortName: 'EST',
    city: 'Rio de Janeiro',
    stadium: 'Estádio Engenho Novo',
    primaryColor: '#0F172A',
    secondaryColor: '#E2E8F0',
    badgeStyle: 'shield',
    reputation: 85,
    budgetMillions: 76,
    managerName: 'Tiago Nogueira',
    managerNationality: 'Portugal',
    managerStars: 5,
    managerStyle: 'Gegenpress',
    formation: '4-2-3-1',
  },
  {
    id: 'clube-laranjeiras-rio',
    name: 'Laranjeiras Atlético',
    shortName: 'LAR',
    city: 'Rio de Janeiro',
    stadium: 'Estádio das Laranjeiras',
    primaryColor: '#7F1D1D',
    secondaryColor: '#15803D',
    badgeStyle: 'stripes',
    reputation: 79,
    budgetMillions: 46,
    managerName: 'Marcelo Prado',
    managerNationality: 'Brasil',
    managerStars: 3,
    managerStyle: 'Posse de Bola',
    formation: '4-3-3',
  },
  {
    id: 'clube-colina-rio',
    name: 'Cruzmaltino da Colina',
    shortName: 'COL',
    city: 'Rio de Janeiro',
    stadium: 'Caldeirão da Colina',
    primaryColor: '#1E293B',
    secondaryColor: '#FFFFFF',
    badgeStyle: 'diagonal',
    reputation: 77,
    budgetMillions: 38,
    managerName: 'Rafael Queiroz',
    managerNationality: 'Brasil',
    managerStars: 3,
    managerStyle: 'Contra-Ataque',
    formation: '4-3-3',
  },
  {
    id: 'clube-bahia-ne',
    name: 'Esquadrão Baiano',
    shortName: 'BAI',
    city: 'Salvador',
    stadium: 'Arena Todos os Santos',
    primaryColor: '#2563EB',
    secondaryColor: '#EF4444',
    badgeStyle: 'circle',
    reputation: 78,
    budgetMillions: 52,
    managerName: 'Rogério Sampaio',
    managerNationality: 'Brasil',
    managerStars: 4,
    managerStyle: 'Posse de Bola',
    formation: '4-3-3',
  },
  {
    id: 'clube-fortaleza-ne',
    name: 'Leão do Pici EC',
    shortName: 'PIC',
    city: 'Fortaleza',
    stadium: 'Arena Castelão Sul',
    primaryColor: '#1E40AF',
    secondaryColor: '#DC2626',
    badgeStyle: 'chevron',
    reputation: 80,
    budgetMillions: 48,
    managerName: 'Juan Pablo Morales',
    managerNationality: 'Argentina',
    managerStars: 5,
    managerStyle: 'Contra-Ataque',
    formation: '3-5-2',
  },
  {
    id: 'clube-furacao-pr',
    name: 'Furacão Araucária',
    shortName: 'ARA',
    city: 'Curitiba',
    stadium: 'Arena dos Pinheiros',
    primaryColor: '#991B1B',
    secondaryColor: '#18181B',
    badgeStyle: 'diagonal',
    reputation: 78,
    budgetMillions: 45,
    managerName: 'César Augusto',
    managerNationality: 'Brasil',
    managerStars: 3,
    managerStyle: 'Equilibrado',
    formation: '4-2-3-1',
  },
  {
    id: 'clube-massa-sp',
    name: 'Bragança Energia FC',
    shortName: 'BRA',
    city: 'Bragança Paulista',
    stadium: 'Estádio Nabi Norte',
    primaryColor: '#E11D48',
    secondaryColor: '#F8FAFC',
    badgeStyle: 'chevron',
    reputation: 76,
    budgetMillions: 50,
    managerName: 'Pedro Caixinha Jr.',
    managerNationality: 'Portugal',
    managerStars: 3,
    managerStyle: 'Gegenpress',
    formation: '4-3-3',
  },
  {
    id: 'clube-peixe-sp',
    name: 'Litoral Alvinegro',
    shortName: 'LIT',
    city: 'Santos',
    stadium: 'Vila do Porto',
    primaryColor: '#475569',
    secondaryColor: '#FFFFFF',
    badgeStyle: 'shield',
    reputation: 77,
    budgetMillions: 36,
    managerName: 'Fábio Rezende',
    managerNationality: 'Brasil',
    managerStars: 3,
    managerStyle: 'Equilibrado',
    formation: '4-2-3-1',
  },
  {
    id: 'clube-leao-ne',
    name: 'Recife Rubro EC',
    shortName: 'REC',
    city: 'Recife',
    stadium: 'Ilha do Sol',
    primaryColor: '#B91C1C',
    secondaryColor: '#FACC15',
    badgeStyle: 'stripes',
    reputation: 72,
    budgetMillions: 22,
    managerName: 'Cláudio Barreto',
    managerNationality: 'Brasil',
    managerStars: 2,
    managerStyle: 'Retranca Organizada',
    formation: '5-3-2',
  },
  {
    id: 'clube-serra-rs',
    name: 'Serra Gaúcha EC',
    shortName: 'SER',
    city: 'Caxias do Sul',
    stadium: 'Estádio da Neblina',
    primaryColor: '#16A34A',
    secondaryColor: '#FFFFFF',
    badgeStyle: 'stripes',
    reputation: 70,
    budgetMillions: 18,
    managerName: 'Jair Nogueira',
    managerNationality: 'Brasil',
    managerStars: 2,
    managerStyle: 'Retranca Organizada',
    formation: '5-3-2',
  },
  {
    id: 'clube-cerrado-go',
    name: 'Cerrado Esmeralda',
    shortName: 'CER',
    city: 'Goiânia',
    stadium: 'Arena Planalto',
    primaryColor: '#059669',
    secondaryColor: '#ECFDF5',
    badgeStyle: 'shield',
    reputation: 69,
    budgetMillions: 16,
    managerName: 'Mário Teixeira',
    managerNationality: 'Brasil',
    managerStars: 2,
    managerStyle: 'Contra-Ataque',
    formation: '4-4-2',
  },
  {
    id: 'clube-pantanal-mt',
    name: 'Dourado Pantanal FC',
    shortName: 'PAN',
    city: 'Cuiabá',
    stadium: 'Arena Pantanal Sul',
    primaryColor: '#CA8A04',
    secondaryColor: '#14532D',
    badgeStyle: 'chevron',
    reputation: 68,
    budgetMillions: 15,
    managerName: 'Sérgio Amaral',
    managerNationality: 'Brasil',
    managerStars: 2,
    managerStyle: 'Retranca Organizada',
    formation: '5-3-2',
  },
];

export const OFFICIAL_DEFAULT_PACK_META: CommunityPackMeta = {
  id: 'official-fictional-br-2026',
  name: 'Base Oficial Fictícia — Série A Nacional',
  author: 'Gestão de Futebol (Oficial)',
  version: '1.0.0',
  leagueName: 'Série A Nacional',
  clubCount: DEFAULT_CLUB_SEEDS.length,
  description:
    'Base 100% fictícia e balanceada pronta para jogar offline/online com 20 clubes, 440 jogadores, 18 funções dinâmicas, técnicos de 2★ a 5★ e jovens da base.',
  isOfficialDefault: true,
  sourceLabel: 'Embutido no App (Oficial)',
};

function pick<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function generateAttributesForRole(roleId: RoleId, targetOverall: number, rand: () => number): PlayerAttributes {
  // targetOverall: 55..90 -> base attr 8..18
  const base = ((targetOverall - 45) / 45) * 10 + 7;
  const role = ROLES[roleId];

  const makeAttr = (key: keyof PlayerAttributes): number => {
    const w = role.weights[key] ?? 0;
    const boost = w > 0 ? 1.8 + w * 9 : role.macroPosition === 'GOL' && key !== 'reflexos' && key !== 'jogoComPes' ? -4 : -1.2;
    const noise = (rand() - 0.5) * 4.2;
    return clamp(base + boost + noise, 3, 20);
  };

  return {
    finalizacao: makeAttr('finalizacao'),
    passe: makeAttr('passe'),
    visao: makeAttr('visao'),
    drible: makeAttr('drible'),
    desarme: makeAttr('desarme'),
    marcacao: makeAttr('marcacao'),
    cruzamento: makeAttr('cruzamento'),
    reflexos: role.macroPosition === 'GOL' ? clamp(base + 3 + (rand() - 0.5) * 3, 8, 20) : clamp(3 + rand() * 4, 2, 8),
    jogoComPes: makeAttr('jogoComPes'),
    velocidade: makeAttr('velocidade'),
    resistencia: makeAttr('resistencia'),
    forca: makeAttr('forca'),
    impulsao: makeAttr('impulsao'),
    posicionamento: makeAttr('posicionamento'),
    antecipacao: makeAttr('antecipacao'),
    decisoes: makeAttr('decisoes'),
    agressividade: makeAttr('agressividade'),
    determinacao: clamp(base + (rand() - 0.4) * 7, 5, 20),
    lideranca: clamp(base - 1 + (rand() - 0.45) * 9, 4, 20),
  };
}

function generateHiddenMentals(isNewgen: boolean, rand: () => number): HiddenMentalAttributes {
  if (!isNewgen) {
    // Atletas "reais"/adultos nunca recebem personalidades extremas negativas
    return {
      profissionalismo: clamp(10 + rand() * 10, 9, 20),
      ambicao: clamp(10 + rand() * 10, 9, 20),
      lealdade: clamp(9 + rand() * 11, 8, 20),
      pressao: clamp(10 + rand() * 10, 9, 20),
      temperamento: clamp(9 + rand() * 11, 8, 20),
    };
  }
  // Newgens da base podem vir tanto como joias Cidadão Modelo quanto desafios (Preguiçoso, Mercenário, Temperamental...)
  return {
    profissionalismo: clamp(2 + rand() * 18, 1, 20),
    ambicao: clamp(5 + rand() * 15, 4, 20),
    lealdade: clamp(2 + rand() * 18, 1, 20),
    pressao: clamp(3 + rand() * 17, 2, 20),
    temperamento: clamp(2 + rand() * 18, 2, 20),
  };
}

function chooseRegion(rand: () => number): FaceRegion {
  const r = rand();
  if (r < 0.66) return 'brasil';
  if (r < 0.84) return 'cone_sul';
  if (r < 0.91) return 'europa_ocidental';
  if (r < 0.95) return 'africa';
  if (r < 0.98) return 'leste_europeu';
  return 'asia';
}

const SQUAD_BLUEPRINT: Array<{ macro: MacroPosition; roles: RoleId[]; isYouth?: boolean }> = [
  { macro: 'GOL', roles: ['gk_sweeper', 'gk_classic'] },
  { macro: 'GOL', roles: ['gk_classic', 'gk_sweeper'] },
  { macro: 'GOL', roles: ['gk_sweeper'], isYouth: true },
  { macro: 'DEF', roles: ['cb_stopper'] }, // Zagueiro Caçador
  { macro: 'DEF', roles: ['cb_ball_playing'] }, // Zagueiro de Terno
  { macro: 'DEF', roles: ['cb_classic'] }, // Zagueiro Clássico
  { macro: 'DEF', roles: ['cb_stopper', 'cb_ball_playing'], isYouth: true },
  { macro: 'DEF', roles: ['fb_classic', 'ifb_inverted'] },
  { macro: 'DEF', roles: ['wb_attack'] },
  { macro: 'DEF', roles: ['fb_classic', 'wb_attack'], isYouth: true },
  { macro: 'MEI', roles: ['dm_destroyer'] },
  { macro: 'MEI', roles: ['dm_regista'] },
  { macro: 'MEI', roles: ['cm_box_to_box'] },
  { macro: 'MEI', roles: ['cm_mezzala'] },
  { macro: 'MEI', roles: ['am_playmaker'] },
  { macro: 'MEI', roles: ['cm_box_to_box', 'am_playmaker'], isYouth: true },
  { macro: 'MEI', roles: ['dm_destroyer', 'cm_mezzala'], isYouth: true },
  { macro: 'ATA', roles: ['wg_inverted'] },
  { macro: 'ATA', roles: ['wg_classic'] },
  { macro: 'ATA', roles: ['st_target'] },
  { macro: 'ATA', roles: ['st_pressing', 'st_false9'] },
  { macro: 'ATA', roles: ['wg_inverted', 'st_false9'], isYouth: true },
];

function initialMarketValue(overall:number, age:number) {
  return Number(
    Math.max(0.6, Math.pow(Math.max(1, overall - 52) / 9, 2.2) * (age < 23 ? 1.45 : age > 31 ? 0.55 : 1)).toFixed(1)
  );
}

export function generateSquad(clubId: string, reputation: number, seedOffset: number): Player[] {
  const rand = seededRandom(seedOffset * 7919 + 1337);
  const baseOverall = Math.round(58 + (reputation / 100) * 26); // ~75 a 82 para topo, 68 a 74 para baixo

  return SQUAD_BLUEPRINT.map((slot, idx) => {
    const isNewgen = Boolean(slot.isYouth) || idx >= 18 && rand() > 0.65;
    const region = isNewgen && rand() < 0.78 ? 'brasil' : chooseRegion(rand);
    const first = pick(FIRST_NAMES[region], rand);
    const last = pick(LAST_NAMES[region], rand);
    const nationality = pick(NATIONALITIES[region], rand);
    const naturalRole = pick(slot.roles, rand);
    const age = idx === 2 ? 19 + Math.floor(rand()*4) : isNewgen ? clamp(17 + rand() * 3, 17, 20) : clamp(21 + rand() * 13, 21, 35);

    const overallDelta = isNewgen ? -7 + rand() * 6 : (rand() - 0.45) * 9;
    const overall = clamp(baseOverall + overallDelta, 56, 89);
    const potential = isNewgen
      ? clamp(overall + 8 + rand() * 14, overall + 4, 94)
      : clamp(overall + (age < 25 ? rand() * 6 : 0), overall, 91);

    const attributes = generateAttributesForRole(naturalRole, overall, rand);
    // Garantir ao menos 1 líder/profissional exemplar no elenco
    if (idx === 3 || idx === 11) {
      attributes.lideranca = Math.max(attributes.lideranca, 17);
      attributes.determinacao = Math.max(attributes.determinacao, 16);
    }

    const hidden = generateHiddenMentals(isNewgen, rand);
    if (idx === 3) {
      hidden.profissionalismo = 19;
      hidden.ambicao = 17;
      hidden.lealdade = 17;
      hidden.pressao = 17;
      hidden.temperamento = 17;
    }

    const personality = resolvePersonality(hidden, attributes.determinacao, attributes.lideranca, isNewgen);
    const stamina = clamp(82 + rand() * 17, 74, 100);
    const morale = clamp(68 + rand() * 26, 55, 96);
    const marketValue = initialMarketValue(overall,age);
    const wageWeekly = Math.max(8, Math.round(marketValue * 8.5));

    return ensureFootProfile({
      id: `${clubId}-p-${idx + 1}`,
      name: `${first} ${last}`,
      age,
      nationality,
      region,
      macroPosition: slot.macro,
      preferredFoot: rand() < 0.24 ? 'Esquerdo' : rand() < 0.9 ? 'Direito' : 'Ambidestro',
      naturalRole,
      attributes,
      hidden,
      personality,
      isNewgen,
      faceSeed: Math.floor(rand() * 999999),
      overall,
      potential,
      stamina,
      morale,
      intimacy: clamp(64 + rand() * 24, 55, 88),
      injuryDays: 0,
      injuryRisk: stamina < 80 ? 'Elevado' : stamina < 88 ? 'Médio' : 'Baixo',
      wageWeekly,
      marketValue,
      stats: {
        jogos: 0,
        gols: 0,
        assistencias: 0,
        cartoesAmarelos: 0,
        cartoesVermelhos: 0,
        notaAcumulada: 0,
      },
    });
  });
}

// Initial squads only. Once a career starts, player development and transfers determine strength.
const starterTargets = [84,83,82,82,81,81,80,80,79,79,79,78,78,78,77,77,76,76,75,75];
function balanceLeague(clubs:Club[], tier:number):Club[] {
  if (clubs.length !== starterTargets.length) return clubs;
  const ranking = [...clubs].sort((a,b)=>b.reputation-a.reputation);
  for (const [rank,club] of ranking.entries()) {
    const target = starterTargets[rank] - tier*5;
    const starters = new Set(club.tactic.slots.map(s=>s.playerId));
    const bestFirst = (a:Player,b:Player)=>b.overall-a.overall || b.potential-a.potential;
    const xi = club.players.filter(p=>starters.has(p.id)).sort(bestFirst);
    const subs = club.players.filter(p=>!starters.has(p.id)).sort(bestFirst);
    const star = rank < 4 ? (tier===0?92-rank*2:90-rank-5*tier) - target : 4;
    const offsets = [star, 2, 1, 1, 0, 0, -1, -1, -2, -2, -2];
    // Distribute the cost of an exceptional player across the XI.
    for (let i=0;i<star-4;i++) offsets[10-i]--;
    const reserveOffsets = [3,2,1,1,0,-1,-1,-2,-3];
    const update = (p:Player,overall:number)=>{
      const growth=p.potential-p.overall;
      const delta=overall-p.overall;
      p.overall=overall;
      p.potential=clamp(overall+Math.min(p.age<=23?16:5,Math.max(0,growth)),overall,94);
      for(const key of Object.keys(p.attributes) as (keyof PlayerAttributes)[]) {
        if (key==='reflexos' && p.macroPosition!=='GOL') continue;
        p.attributes[key]=clamp(p.attributes[key]!+delta/4.5,3,20);
      }
      p.personality=resolvePersonality(p.hidden,p.attributes.determinacao,p.attributes.lideranca,p.isNewgen);
      p.marketValue=initialMarketValue(overall,p.age);
      p.wageWeekly=Math.max(8,Math.round(p.marketValue*8.5));
    };
    xi.forEach((p,i)=>update(p,target+offsets[i]));
    subs.forEach((p,i)=>update(p,target-4+(reserveOffsets[i]??-4)));
    for (const tactic of club.savedTactics ?? []) tactic.benchIds=benchFor(tactic.slots,club.players);
    club.tactic.benchIds=benchFor(club.tactic.slots,club.players);
  }
  return clubs;
}

export function createDefaultClubs(): Club[] {
  const usedDNAs: AvatarConfig[] = [];
  const clubs = DEFAULT_CLUB_SEEDS.map((cfg, index) => {
    const players = generateSquad(cfg.id, cfg.reputation, index + 1);
    const savedTactics = createSavedTactics(cfg.formation, players, cfg.managerStyle);
    const tactic = savedTactics[0];
    const presAvatar = makePresidentAvatar(index, cfg.primaryColor, usedDNAs);
    const mgrAvatar = generateUniqueCharacterDNA({
      role: 'manager',
      seed: (index + 1) * 547 + 19,
      accentColor: cfg.primaryColor,
      usedDNAs,
    });
    usedDNAs.push(mgrAvatar);
    const asstAvatar = generateUniqueCharacterDNA({
      role: 'assistant',
      seed: (index + 1) * 823 + 37,
      accentColor: cfg.primaryColor,
      usedDNAs,
    });
    usedDNAs.push(asstAvatar);

    const manager: ManagerProfile = {
      id: `mgr-${cfg.id}`,
      name: cfg.managerName,
      nationality: cfg.managerNationality ?? 'Brasil',
      stars: cfg.managerStars,
      style: cfg.managerStyle,
      preferredFormation: cfg.formation,
      adaptability: cfg.managerStars * 4,
      avatar: mgrAvatar,
    };

    const assistantStars = (Math.max(2, Math.min(5, cfg.managerStars - (index % 2))) as 2 | 3 | 4 | 5);
    const specialties: Array<'Tática' | 'Defesa' | 'Ataque' | 'Transição'> = ['Tática', 'Defesa', 'Ataque', 'Transição'];

    return {
      id: cfg.id,
      name: cfg.name,
      shortName: cfg.shortName,
      city: cfg.city,
      country: 'Brasil',
      stadium: cfg.stadium,
      primaryColor: cfg.primaryColor,
      secondaryColor: cfg.secondaryColor,
      badgeStyle: cfg.badgeStyle,
      reputation: cfg.reputation,
      budgetMillions: cfg.budgetMillions,
      ticketPrice: Math.round(45 + (cfg.reputation - 65) * 1.4),
      facilities: createInitialFacilities(cfg.reputation, cfg.budgetMillions),
      trainingFocus: 'balanceado' as const,
      assistant: {
        name: ASSISTANT_NAMES[index % ASSISTANT_NAMES.length],
        stars: assistantStars,
        specialty: specialties[index % specialties.length],
        avatar: asstAvatar,
      },
      rivalClubIds: [] as string[],
      presidentName: PRESIDENT_NAMES[index % PRESIDENT_NAMES.length],
      presidentAvatar: presAvatar,
      manager,
      players,
      tactic,
      savedTactics,
      activeTacticIndex: 0,
    };
  });

  // Mapear rivalidades regionais / clássicos (mesma cidade!)
  for (const c of clubs) {
    c.rivalClubIds = clubs.filter((o) => o.id !== c.id && o.city === c.city).map((o) => o.id);
    if (c.rivalClubIds.length === 0) {
      // Rivalidade interestadual por proximidade de reputação
      const peer = clubs.find((o) => o.id !== c.id && Math.abs(o.reputation - c.reputation) <= 2);
      if (peer) c.rivalClubIds = [peer.id];
    }
  }

  return balanceLeague(clubs.map(c => initializeAcademy(c, 2026)), 0);
}

const nationalTiers = new Map([
  ['national-br-B',1], ['serie-b-brasil-2027',1], ['national-br-C',2], ['national-br-D',3],
]);

export function isBrazilianPackClub(club: CommunityPackData['clubs'][number]): boolean {
  return (club.country ?? 'Brasil').trim().toLowerCase() === 'brasil';
}

export function packHasDivisions(pack?: CommunityPackData | null): boolean {
  if (!pack) return false;
  return pack.clubs.some(
    (c) => isBrazilianPackClub(c) && (c.division === 'A' || c.division === 'B' || c.division === 'C')
  );
}

export function getPackDivisionClubs(
  pack: CommunityPackData,
  division: 'A' | 'B' | 'C'
): CommunityPackData['clubs'] {
  return pack.clubs.filter((c) => isBrazilianPackClub(c) && c.division === division);
}

export function getPackForeignClubs(pack: CommunityPackData): CommunityPackData['clubs'] {
  return pack.clubs.filter((c) => !isBrazilianPackClub(c));
}

export function buildModSquad(
  c: Pick<CommunityPackData['clubs'][number], 'players' | 'id' | 'reputation'>,
  idx: number
): Player[] {
  const basePlayers = generateSquad(c.id || `mod-club-${idx + 1}`, c.reputation || 75, idx + 101);

  // Se o pack trouxe jogadores customizados, sobrepõe mantendo atributos coerentes (até 32 atletas)
  if (c.players && c.players.length > 0) {
    const rand = seededRandom((idx + 1) * 9973);
    const extra = generateSquad(c.id || `mod-club-${idx + 1}`, c.reputation || 75, idx + 501);
    while (basePlayers.length < Math.min(32, c.players.length)) {
      const i = basePlayers.length;
      basePlayers.push({ ...extra[i % extra.length], id: `${basePlayers[0].id}-extra-${i}` });
    }
    c.players.slice(0, basePlayers.length).forEach((cp, pIdx) => {
      const target = basePlayers[pIdx];
      const roleId: RoleId =
        cp.naturalRole ??
        (cp.macroPosition === 'GOL'
          ? 'gk_classic'
          : cp.macroPosition === 'DEF'
          ? 'cb_ball_playing'
          : cp.macroPosition === 'MEI'
          ? 'cm_box_to_box'
          : 'st_pressing');
      const attrs = generateAttributesForRole(roleId, cp.overall, rand);
      if (typeof cp.passe === 'number' && Number.isInteger(cp.passe) && cp.passe >= 1 && cp.passe <= 20) {
        attrs.passe = cp.passe;
      }
      const marketValue = cp.marketValue;
      basePlayers[pIdx] = ensureFootProfile({
        ...target,
        ...(typeof marketValue === 'number' && marketValue >= 0.01 && marketValue <= 3000
          ? { marketValue, wageWeekly: Math.max(1, Math.round(marketValue * 2)) }
          : {}),
        name: cp.name,
        shirtNumber: cp.shirtNumber,
        age: cp.age,
        nationality: cp.nationality || 'Brasil',
        region: cp.region ?? target.region,
        macroPosition: cp.macroPosition,
        naturalRole: roleId,
        preferredFoot: cp.preferredFoot ?? target.preferredFoot,
        weakFoot: cp.weakFoot,
        preferredSide: cp.preferredSide,
        overall: cp.overall,
        potential: Math.max(cp.overall, target.potential),
        attributes: attrs,
        customPhotoUrl: cp.customPhotoUrl,
        isNewgen: false,
        personality: resolvePersonality(
          generateHiddenMentals(false, rand),
          attrs.determinacao,
          attrs.lideranca,
          false
        ),
      });
    });
  }

  return basePlayers;
}

export function buildClubsFromCommunityPack(pack: CommunityPackData, activeIds?: Set<string>): Club[] {
  const styles: Club['badgeStyle'][] = ['shield', 'stripes', 'diagonal', 'circle', 'chevron'];
  const formations: FormationId[] = ['4-3-3', '4-2-3-1', '3-5-2', '4-4-2', '3-4-3', '5-3-2'];
  const mgrStyles: ManagerProfile['style'][] = [
    'Posse de Bola',
    'Gegenpress',
    'Contra-Ataque',
    'Equilibrado',
    'Retranca Organizada',
  ];

  const tier = pack.clubs.length === 20 ? nationalTiers.get(pack.meta.id) : undefined;
  const clubs = pack.clubs
    .map((c, idx) => ({ c, idx }))
    .filter(({ c }) => !activeIds || activeIds.has(c.id))
    .map(({ c, idx }): Club => {
      const basePlayers = buildModSquad(c, idx + (pack.meta.id==='sa-market'?950:tier===2?200:tier===3?300:0));
    if (tier===1 && c.players?.length) {
      const rand=seededRandom(7919*(idx+1));
      const specialize=(p:Player,role:RoleId)=>{
        p.naturalRole=role;
        p.attributes=generateAttributesForRole(role,p.overall,rand);
      };
      const defenders=basePlayers.filter(p=>p.macroPosition==='DEF');
      if (defenders.length>=4 && defenders.every(p=>p.naturalRole==='cb_classic')) {
        for (const p of defenders.slice(-2)) specialize(p,'fb_classic');
      }
      const creators=basePlayers.filter(p=>p.naturalRole==='am_playmaker');
      for (const p of creators.slice(1,3)) specialize(p,'cm_box_to_box');
    }

      const formation = formations[idx % formations.length];
      const stars = c.managerStars ?? 3;
      const savedTactics = createSavedTactics(formation, basePlayers, mgrStyles[idx % mgrStyles.length]);
      const rep = clamp(c.reputation || 75, 40, 95);
      const defaultBudget = Math.max(1, Math.round(15 + (rep - 60) * 2.2));
      const budget = typeof c.budgetMillions === 'number' && Number.isFinite(c.budgetMillions) ? c.budgetMillions : defaultBudget;
      const ticketPrice =
        typeof c.ticketPrice === 'number' && Number.isFinite(c.ticketPrice)
          ? c.ticketPrice
          : Math.max(15, Math.round(45 + (rep - 65) * 1.4));
      const division = c.division === 'A' || c.division === 'B' || c.division === 'C' ? c.division : undefined;
      return {
        id: c.id || `mod-club-${idx + 1}`,
        name: c.name,
        shortName: (c.shortName || c.name.slice(0, 3)).toUpperCase(),
        city: c.city || 'Cidade',
        stateUf: c.stateUf,
        country: c.country?.trim() || 'Brasil',
        division,
        stadium: c.stadium || `Estádio ${c.name}`,
        primaryColor: c.primaryColor || '#2563EB',
        secondaryColor: c.secondaryColor || '#F8FAFC',
        badgeStyle: c.badgeStyle ?? styles[idx % styles.length],
        customBadgeUrl: c.customBadgeUrl,
        reputation: rep,
        budgetMillions: budget,
        ticketPrice,
        facilities: createInitialFacilities(rep, budget),
        trainingFocus: 'balanceado' as const,
        assistant: {
          name: ASSISTANT_NAMES[idx % ASSISTANT_NAMES.length],
          stars: Math.max(2, Math.min(5, stars)) as 2 | 3 | 4 | 5,
          specialty: 'Tática' as const,
          avatar: generateUniqueCharacterDNA({
            role: 'assistant',
            seed: (idx + 1) * 829 + 41,
            accentColor: c.primaryColor || '#2563EB',
            usedDNAs: [],
          }),
        },
        rivalClubIds: c.rivalClubIds ?? [],
        presidentName: c.presidentName ?? PRESIDENT_NAMES[idx % PRESIDENT_NAMES.length],
        presidentAvatar: makePresidentAvatar(idx, c.primaryColor || '#2563EB'),
        manager: {
          id: `mgr-${c.id || idx}`,
          name: c.managerName || 'Técnico Convidado',
          nationality: c.country?.trim() || 'Brasil',
          stars,
          style: mgrStyles[idx % mgrStyles.length],
          preferredFormation: formation,
          adaptability: stars * 4,
          avatar: generateUniqueCharacterDNA({
            role: 'manager',
            seed: (idx + 1) * 563 + 23,
            accentColor: c.primaryColor || '#2563EB',
            usedDNAs: [],
          }),
        },
        players: basePlayers,
        tactic: savedTactics[0],
        savedTactics,
        activeTacticIndex: 0,
      };
    })
    .map((c) => initializeAcademy(c, 2026));

  for (const club of clubs) {
    if (!club.rivalClubIds.length) {
      club.rivalClubIds = clubs.filter((o) => o.id !== club.id && o.city === club.city).map((o) => o.id);
    }
  }
  return tier ? balanceLeague(clubs,tier) : clubs;
}

export function validateCommunityPack(raw: unknown): { ok: true; data: CommunityPackData } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Arquivo JSON inválido.' };
  }
  const obj = raw as Partial<CommunityPackData>;
  if (!obj.meta || !obj.meta.name || !obj.meta.leagueName) {
    return { ok: false, error: 'O pacote precisa conter o bloco "meta" com "name" e "leagueName".' };
  }
  if (!Array.isArray(obj.clubs) || obj.clubs.length < 4 || obj.clubs.length % 2 !== 0) {
    return {
      ok: false,
      error: 'O pacote precisa ter uma lista "clubs" com número par de clubes (mínimo 4 clubes).',
    };
  }
  for (const club of obj.clubs) {
    if (club.players != null && (!Array.isArray(club.players) || club.players.some(p=>!p || !validFootProfile(p)))) {
      return {ok:false,error:'Confira o pé preferido, o pé fraco (1 a 20) e o lado habitual dos jogadores.'};
    }
    if (!club.id || !club.name || !club.shortName) {
      return { ok: false, error: 'Cada clube deve possuir "id", "name" e "shortName".' };
    }
  }
  return {
    ok: true,
    data: {
      meta: {
        id: obj.meta.id || `pack-${Date.now()}`,
        name: obj.meta.name,
        author: obj.meta.author || 'Comunidade',
        version: obj.meta.version || '1.0.0',
        leagueName: obj.meta.leagueName,
        clubCount: obj.clubs.length,
        description: obj.meta.description || 'Pacote criado pela comunidade.',
        sourceLabel: obj.meta.sourceLabel || 'Importado pela Comunidade',
      },
      clubs: obj.clubs,
    },
  };
}

export function createCommunityPackTemplate(): CommunityPackData {
  return {
    meta: {
      id: 'exemplo-pack-comunidade-v1',
      name: 'Exemplo — Liga Sul-Americana Customizada',
      author: 'Criador da Comunidade',
      version: '1.0.0',
      leagueName: 'Liga Continental Custom',
      clubCount: 6,
      description: 'Modelo aberto de database (.json) para criadores da comunidade compartilharem seus próprios campeonatos.',
      sourceLabel: 'Modelo Aberto JSON',
    },
    clubs: DEFAULT_CLUB_SEEDS.slice(0, 6).map((c) => ({
      id: c.id,
      name: c.name,
      shortName: c.shortName,
      city: c.city,
      stadium: c.stadium,
      primaryColor: c.primaryColor,
      secondaryColor: c.secondaryColor,
      reputation: c.reputation,
      managerName: c.managerName,
      managerStars: c.managerStars,
      players: [
        { name: 'Exemplo Goleiro', age: 25, nationality: 'Brasil', region: 'brasil', macroPosition: 'GOL', naturalRole: 'gk_sweeper', overall: 80 },
        { name: 'Exemplo Caçador', age: 28, nationality: 'Argentina', region: 'cone_sul', macroPosition: 'DEF', naturalRole: 'cb_stopper', overall: 81 },
        { name: 'Exemplo De Terno', age: 24, nationality: 'Brasil', region: 'brasil', macroPosition: 'DEF', naturalRole: 'cb_ball_playing', overall: 82 },
      ],
    })),
  };
}

export function initializeAcademy(club: Club, year: number) {
  const seed = Array.from(club.id).reduce((n,c)=>(n*31+c.charCodeAt(0))%1000003,year);
  const rand = seededRandom(seed);
  const count = club.players.filter(p=>p.macroPosition==='GOL').length;
  for(let i=count;i<3 && club.players.length<32;i++){
    const keeper=generateSquad(club.id,club.reputation,seed+i)[2];
    keeper.id=club.id+'-keeper-'+year+'-'+i;
    club.players.push(keeper);
  }
  for(const p of club.players)if(p.isNewgen&&!p.academyClubId){p.academyClubId=club.id;p.academyCohortYear=year;}
  function academy(older:boolean){
    const group=older?'sub20':'sub18';
    const pool=generateSquad(club.id+'-'+group,club.reputation,seed+(older?10:20));
    return [0,1,3,4,7,8,10,12,14,17,18,19].map((index,i)=>{
      const p=pool[index];
      p.age=older?18+i%3:15+i%4;
      p.isNewgen=true;p.academyClubId=club.id;p.academyCohortYear=year+(older?-1:0);
      p.overall=clamp(33+club.reputation*.3+club.facilities.youthAcademy.level+(older?5:0)+rand()*7,46,73);
      p.potential=clamp(p.overall+6+rand()*19,p.overall,94);
      p.attributes=generateAttributesForRole(p.naturalRole,p.overall,rand);
      p.contract={until:year+21-p.age,status:'promessa'};
      p.wageWeekly=3;
      p.marketValue=Number((p.overall/40).toFixed(1));
      return p;
    });
  }
  club.youthSub18 ??= academy(false);
  club.youthSub20 ??= academy(true);
  ensureAcademyShirtNumbers(club);
  return ensureClubShirtNumbers(club);
}

export function buildClubFromSeed(cfg: SeedClubConfig, seedIndex: number, year: number, customPlayers?: Player[]): Club {
  const players = customPlayers?.length ? customPlayers : generateSquad(cfg.id, cfg.reputation, seedIndex + 101);
  const savedTactics = createSavedTactics(cfg.formation, players, cfg.managerStyle);
  const tactic = savedTactics[0];
  const usedDNAs: AvatarConfig[] = [];
  const presAvatar = makePresidentAvatar(seedIndex, cfg.primaryColor, usedDNAs);
  const mgrAvatar = generateUniqueCharacterDNA({
    role: 'manager',
    seed: (seedIndex + 1) * 547 + 19,
    accentColor: cfg.primaryColor,
    usedDNAs,
  });
  usedDNAs.push(mgrAvatar);
  const asstAvatar = generateUniqueCharacterDNA({
    role: 'assistant',
    seed: (seedIndex + 1) * 823 + 37,
    accentColor: cfg.primaryColor,
    usedDNAs,
  });
  const specialties: Array<'Tática' | 'Defesa' | 'Ataque' | 'Transição'> = ['Tática', 'Defesa', 'Ataque', 'Transição'];
  const club: Club = {
    id: cfg.id,
    name: cfg.name,
    shortName: cfg.shortName,
    city: cfg.city,
    country: cfg.country ?? 'Brasil',
    stateUf: cfg.stateUf,
    division: cfg.division,
    stadium: cfg.stadium,
    primaryColor: cfg.primaryColor,
    secondaryColor: cfg.secondaryColor,
    badgeStyle: cfg.badgeStyle,
    reputation: cfg.reputation,
    budgetMillions: cfg.budgetMillions,
    ticketPrice: Math.max(20, Math.round(45 + (cfg.reputation - 65) * 1.2)),
    facilities: createInitialFacilities(cfg.reputation, cfg.budgetMillions),
    trainingFocus: 'balanceado',
    assistant: {
      name: ASSISTANT_NAMES[seedIndex % ASSISTANT_NAMES.length],
      stars: Math.max(2, Math.min(5, cfg.managerStars)) as 2 | 3 | 4 | 5,
      specialty: specialties[seedIndex % specialties.length],
      avatar: asstAvatar,
    },
    rivalClubIds: [],
    presidentName: PRESIDENT_NAMES[seedIndex % PRESIDENT_NAMES.length],
    presidentAvatar: presAvatar,
    manager: {
      id: `mgr-${cfg.id}`,
      name: cfg.managerName,
      nationality: cfg.managerNationality ?? 'Brasil',
      stars: cfg.managerStars,
      style: cfg.managerStyle,
      preferredFormation: cfg.formation,
      adaptability: cfg.managerStars * 4,
      avatar: mgrAvatar,
    },
    players,
    tactic,
    savedTactics,
    activeTacticIndex: 0,
  };
  return initializeAcademy(club, year);
}
