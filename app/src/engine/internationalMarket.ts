import {ensureFootProfile} from './roles';
import {generateFoot} from './footwork';
import {trackWatch} from './press/events';
import {publish} from './clubLife';
import { settlePayroll } from './payroll';
import type { Club, CommunityPackData, FaceRegion, FormationId, GameSave, MacroPosition, ManagerProfile, Player, RoleId } from './types';
import { buildClubFromSeed, getPackForeignClubs, type SeedClubConfig } from './database';
import { hashSeed } from './cutscene/scenes';
import { resolvePersonality } from './personalities';
import { availableCash, hasRoom, repairTactics, windowOpen, type IncomingBid } from './transferMarket';
import { recordMoney } from './phase2Finance';
import { ensureClubShirtNumbers } from './shirtNumbers';
import { addDays, calendarDays } from './clubWeek';
import { registerSellOnClause, settleSellOnClauseOnResale } from './financeBalance';
import { logCareerDecision } from './careerMemory';

export type ForeignRegion = 'Europa' | 'América do Sul' | 'Mercados Emergentes';

export interface ForeignPlayer {
  weakFoot?:number; preferredSide?:Player['preferredSide']; footPractice?:number;
  id: string;
  name: string;
  age: number;
  nationality: string;
  region: FaceRegion;
  macroPosition: MacroPosition;
  naturalRole: RoleId;
  preferredFoot: 'Direito' | 'Esquerdo' | 'Ambidestro';
  overall: number;
  potential: number;
  marketValue: number;
  wageWeekly: number;
  faceSeed: number;
  scouted?: boolean;
  /** Tracks origin if bought from a Brazilian club */
  originClubId?: string;
}

export interface ForeignClub {
  id: string;
  name: string;
  shortName: string;
  city: string;
  country: string;
  marketRegion: ForeignRegion;
  stadium: string;
  primaryColor: string;
  secondaryColor: string;
  badgeStyle: Club['badgeStyle'];
  customBadgeUrl?: string;
  reputation: number;
  budgetMillions: number;
  salaryMotivation?: boolean;
  managerName: string;
  managerStars: 1 | 2 | 3 | 4 | 5;
  managerStyle: ManagerProfile['style'];
  formation: FormationId;
  players: ForeignPlayer[];
}

const FOREIGN_CLUB_SEEDS: Array<Omit<ForeignClub, 'players'>> = [
  // América do Sul (11 clubes — disputam Libertadores / Sul-Continental e negociam no mercado!)
  { id: 'for-arg-river', name: 'Atlético del Plata', shortName: 'ADP', city: 'Buenos Aires', country: 'Argentina', marketRegion: 'América do Sul', stadium: 'Monumental del Sur', primaryColor: '#DC2626', secondaryColor: '#F8FAFC', badgeStyle: 'diagonal', reputation: 86, budgetMillions: 52, managerName: 'Marcelo Gallardo Jr.', managerStars: 4, managerStyle: 'Posse de Bola', formation: '4-2-3-1' },
  { id: 'for-arg-boca', name: 'Deportivo La Boca', shortName: 'DLB', city: 'Buenos Aires', country: 'Argentina', marketRegion: 'América do Sul', stadium: 'Estadio del Puerto', primaryColor: '#1D4ED8', secondaryColor: '#FACC15', badgeStyle: 'stripes', reputation: 85, budgetMillions: 48, managerName: 'Diego Martínez', managerStars: 4, managerStyle: 'Gegenpress', formation: '4-4-2' },
  { id: 'for-arg-avell', name: 'Academia Avellaneda', shortName: 'AVE', city: 'Avellaneda', country: 'Argentina', marketRegion: 'América do Sul', stadium: 'Cilindro Celeste', primaryColor: '#38BDF8', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 82, budgetMillions: 34, managerName: 'Gustavo Costas', managerStars: 3, managerStyle: 'Contra-Ataque', formation: '3-4-3' },
  { id: 'for-uru-mont', name: 'Nacional Oriental', shortName: 'NOR', city: 'Montevidéu', country: 'Uruguai', marketRegion: 'América do Sul', stadium: 'Parque Central Sul', primaryColor: '#1E3A8A', secondaryColor: '#DC2626', badgeStyle: 'shield', reputation: 80, budgetMillions: 26, managerName: 'Álvaro Recoba', managerStars: 3, managerStyle: 'Equilibrado', formation: '4-3-3' },
  { id: 'for-uru-auro', name: 'Aurinegro Montevidéu', shortName: 'AUR', city: 'Montevidéu', country: 'Uruguai', marketRegion: 'América do Sul', stadium: 'Arena do Século', primaryColor: '#EAB308', secondaryColor: '#111827', badgeStyle: 'stripes', reputation: 81, budgetMillions: 28, managerName: 'Diego Aguirre', managerStars: 4, managerStyle: 'Contra-Ataque', formation: '4-2-3-1' },
  { id: 'for-col-med', name: 'Atlético Paisa', shortName: 'PAI', city: 'Medellín', country: 'Colômbia', marketRegion: 'América do Sul', stadium: 'Estadio da Montanha', primaryColor: '#15803D', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 79, budgetMillions: 25, managerName: 'Alberto Gamero', managerStars: 3, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'for-ecu-qui', name: 'Liga de Quito Sul', shortName: 'LQS', city: 'Quito', country: 'Equador', marketRegion: 'América do Sul', stadium: 'Casa Branca 2850m', primaryColor: '#F8FAFC', secondaryColor: '#1E40AF', badgeStyle: 'chevron', reputation: 81, budgetMillions: 27, managerName: 'Luis Zubeldía', managerStars: 4, managerStyle: 'Gegenpress', formation: '4-2-3-1' },
  { id: 'for-ecu-val', name: 'Independiente del Valle Sul', shortName: 'IDV', city: 'Sangolquí', country: 'Equador', marketRegion: 'América do Sul', stadium: 'Arena Andina', primaryColor: '#1E3A8A', secondaryColor: '#EC4899', badgeStyle: 'circle', reputation: 80, budgetMillions: 31, managerName: 'Javier Gandolfi', managerStars: 4, managerStyle: 'Posse de Bola', formation: '3-5-2' },
  { id: 'for-par-asu', name: 'Olímpico Paraguaio', shortName: 'OLP', city: 'Assunção', country: 'Paraguai', marketRegion: 'América do Sul', stadium: 'Defensores do Sul', primaryColor: '#111827', secondaryColor: '#F8FAFC', badgeStyle: 'diagonal', reputation: 78, budgetMillions: 22, managerName: 'Martín Palermo', managerStars: 3, managerStyle: 'Retranca Organizada', formation: '4-4-2' },
  { id: 'for-chi-san', name: 'Albo de Santiago', shortName: 'ALB', city: 'Santiago', country: 'Chile', marketRegion: 'América do Sul', stadium: 'Arena Cordilheira', primaryColor: '#F8FAFC', secondaryColor: '#111827', badgeStyle: 'shield', reputation: 78, budgetMillions: 24, managerName: 'Jorge Almirón', managerStars: 3, managerStyle: 'Equilibrado', formation: '4-3-3' },
  { id: 'for-per-lim', name: 'Alianza Pacífico', shortName: 'ALP', city: 'Lima', country: 'Peru', marketRegion: 'América do Sul', stadium: 'Estadio do Pacífico', primaryColor: '#1E3A8A', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 75, budgetMillions: 18, managerName: 'Néstor Gorosito', managerStars: 3, managerStyle: 'Retranca Organizada', formation: '5-3-2' },
  // América do Sul — Faixa Sul-Continental (11 clubes distintos, sem sobreposição com a Libertadores!)
  { id: 'for-arg-ros', name: 'Canalla de Rosário', shortName: 'ROS', city: 'Rosário', country: 'Argentina', marketRegion: 'América do Sul', stadium: 'Gigante do Paraná', primaryColor: '#1D4ED8', secondaryColor: '#FACC15', badgeStyle: 'stripes', reputation: 77, budgetMillions: 22, managerName: 'Miguel Russo', managerStars: 3, managerStyle: 'Contra-Ataque', formation: '4-4-2' },
  { id: 'for-arg-lpl', name: 'Estudantes de La Plata', shortName: 'ELP', city: 'La Plata', country: 'Argentina', marketRegion: 'América do Sul', stadium: 'Estadio Uno Sul', primaryColor: '#DC2626', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 78, budgetMillions: 24, managerName: 'Eduardo Domínguez', managerStars: 4, managerStyle: 'Gegenpress', formation: '4-2-3-1' },
  { id: 'for-arg-vel', name: 'Fortín de Liniers', shortName: 'FOR', city: 'Buenos Aires', country: 'Argentina', marketRegion: 'América do Sul', stadium: 'José Amalfitani Sul', primaryColor: '#F8FAFC', secondaryColor: '#1D4ED8', badgeStyle: 'chevron', reputation: 77, budgetMillions: 23, managerName: 'Gustavo Quinteros', managerStars: 3, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'for-uru-def', name: 'Violeta de Montevidéu', shortName: 'VIO', city: 'Montevidéu', country: 'Uruguai', marketRegion: 'América do Sul', stadium: 'Franzini Sul', primaryColor: '#7E22CE', secondaryColor: '#F8FAFC', badgeStyle: 'shield', reputation: 74, budgetMillions: 15, managerName: 'Álvaro Navarro', managerStars: 3, managerStyle: 'Equilibrado', formation: '4-4-2' },
  { id: 'for-col-bar', name: 'Tubarão do Caribe', shortName: 'CAR', city: 'Barranquilla', country: 'Colômbia', marketRegion: 'América do Sul', stadium: 'Metropolitano Norte', primaryColor: '#DC2626', secondaryColor: '#1D4ED8', badgeStyle: 'stripes', reputation: 76, budgetMillions: 20, managerName: 'Arturo Reyes', managerStars: 3, managerStyle: 'Contra-Ataque', formation: '4-2-3-1' },
  { id: 'for-col-bog', name: 'Azul de Bogotá', shortName: 'BOG', city: 'Bogotá', country: 'Colômbia', marketRegion: 'América do Sul', stadium: 'El Campín Sul', primaryColor: '#1E40AF', secondaryColor: '#F8FAFC', badgeStyle: 'circle', reputation: 76, budgetMillions: 21, managerName: 'David González', managerStars: 3, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'for-ecu-gua', name: 'Ídolo de Guayaquil', shortName: 'GUA', city: 'Guayaquil', country: 'Equador', marketRegion: 'América do Sul', stadium: 'Monumental da Costa', primaryColor: '#FACC15', secondaryColor: '#111827', badgeStyle: 'shield', reputation: 76, budgetMillions: 19, managerName: 'Segundo Castillo', managerStars: 3, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'for-par-cer', name: 'Ciclone do Bairro', shortName: 'CIC', city: 'Assunção', country: 'Paraguai', marketRegion: 'América do Sul', stadium: 'Nueva Olla Sul', primaryColor: '#B91C1C', secondaryColor: '#1D4ED8', badgeStyle: 'stripes', reputation: 76, budgetMillions: 19, managerName: 'Manolo Jiménez', managerStars: 3, managerStyle: 'Gegenpress', formation: '4-4-2' },
  { id: 'for-par-lib', name: 'Alvinegro do Paraguai', shortName: 'LIB', city: 'Assunção', country: 'Paraguai', marketRegion: 'América do Sul', stadium: 'La Huerta Sul', primaryColor: '#111827', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 75, budgetMillions: 18, managerName: 'Daniel Garnero', managerStars: 3, managerStyle: 'Equilibrado', formation: '4-3-3' },
  { id: 'for-chi-cat', name: 'Cruzados dos Andes', shortName: 'CRU', city: 'Santiago', country: 'Chile', marketRegion: 'América do Sul', stadium: 'San Carlos Sul', primaryColor: '#F8FAFC', secondaryColor: '#1D4ED8', badgeStyle: 'diagonal', reputation: 75, budgetMillions: 17, managerName: 'Tiago Nunes Sul', managerStars: 3, managerStyle: 'Posse de Bola', formation: '4-2-3-1' },
  { id: 'for-bol-lap', name: 'Celeste de La Paz', shortName: 'LPZ', city: 'La Paz', country: 'Bolívia', marketRegion: 'América do Sul', stadium: 'Siles 3600m', primaryColor: '#38BDF8', secondaryColor: '#F8FAFC', badgeStyle: 'circle', reputation: 74, budgetMillions: 16, managerName: 'Flavio Robatto', managerStars: 3, managerStyle: 'Gegenpress', formation: '4-3-3' },

  // Europa Elite & Média (10 clubes — compradores de joias e destino de Super Ambiciosos)
  { id: 'for-esp-mad', name: 'Real Castela CF', shortName: 'CAS', city: 'Madri', country: 'Espanha', marketRegion: 'Europa', stadium: 'Estadio Imperial', primaryColor: '#F8FAFC', secondaryColor: '#CA8A04', badgeStyle: 'circle', reputation: 95, budgetMillions: 220, managerName: 'Carlo Benítez', managerStars: 5, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'for-esp-cat', name: 'FC Catalunha', shortName: 'CAT', city: 'Barcelona', country: 'Espanha', marketRegion: 'Europa', stadium: 'Arena Mediterrâneo', primaryColor: '#1D4ED8', secondaryColor: '#B91C1C', badgeStyle: 'stripes', reputation: 93, budgetMillions: 175, managerName: 'Xavi Guardiola', managerStars: 5, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'for-ing-lon', name: 'Thames United FC', shortName: 'THU', city: 'Londres', country: 'Inglaterra', marketRegion: 'Europa', stadium: 'Thames Park', primaryColor: '#B91C1C', secondaryColor: '#F8FAFC', badgeStyle: 'shield', reputation: 92, budgetMillions: 210, managerName: 'Mikel Sterling', managerStars: 5, managerStyle: 'Gegenpress', formation: '4-2-3-1' },
  { id: 'for-ing-man', name: 'Northern City FC', shortName: 'NCY', city: 'Manchester', country: 'Inglaterra', marketRegion: 'Europa', stadium: 'Skyline Arena', primaryColor: '#38BDF8', secondaryColor: '#0F172A', badgeStyle: 'circle', reputation: 94, budgetMillions: 240, managerName: 'Pep Ribas', managerStars: 5, managerStyle: 'Posse de Bola', formation: '3-4-3' },
  { id: 'for-ita-mil', name: 'Internazionale Milano Sul', shortName: 'IMS', city: 'Milão', country: 'Itália', marketRegion: 'Europa', stadium: 'San Siro Arena', primaryColor: '#1E40AF', secondaryColor: '#111827', badgeStyle: 'stripes', reputation: 90, budgetMillions: 145, managerName: 'Simone Conti', managerStars: 5, managerStyle: 'Contra-Ataque', formation: '3-5-2' },
  { id: 'for-fra-par', name: 'Olympique Seine', shortName: 'OSE', city: 'Paris', country: 'França', marketRegion: 'Europa', stadium: 'Parc de la Seine', primaryColor: '#1E3A8A', secondaryColor: '#DC2626', badgeStyle: 'circle', reputation: 91, budgetMillions: 205, managerName: 'Luis Moreau', managerStars: 5, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'for-ale-mun', name: 'FC Baviera', shortName: 'BAV', city: 'Munique', country: 'Alemanha', marketRegion: 'Europa', stadium: 'Alpen Arena', primaryColor: '#DC2626', secondaryColor: '#F8FAFC', badgeStyle: 'circle', reputation: 92, budgetMillions: 185, managerName: 'Julian Weber', managerStars: 5, managerStyle: 'Gegenpress', formation: '4-2-3-1' },
  { id: 'for-por-lis', name: 'Águias de Lisboa', shortName: 'AGL', city: 'Lisboa', country: 'Portugal', marketRegion: 'Europa', stadium: 'Estádio da Luz Atlântica', primaryColor: '#DC2626', secondaryColor: '#F8FAFC', badgeStyle: 'shield', reputation: 86, budgetMillions: 95, managerName: 'Rúben Fonseca', managerStars: 4, managerStyle: 'Gegenpress', formation: '4-3-3' },
  { id: 'for-por-por', name: 'Dragões do Douro', shortName: 'DDR', city: 'Porto', country: 'Portugal', marketRegion: 'Europa', stadium: 'Arena do Douro', primaryColor: '#1D4ED8', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 85, budgetMillions: 88, managerName: 'Sérgio Teixeira', managerStars: 4, managerStyle: 'Contra-Ataque', formation: '4-4-2' },
  { id: 'for-hol-ams', name: 'Amsterdã SC', shortName: 'AMS', city: 'Amsterdã', country: 'Holanda', marketRegion: 'Europa', stadium: 'Johan Arena', primaryColor: '#F8FAFC', secondaryColor: '#DC2626', badgeStyle: 'stripes', reputation: 84, budgetMillions: 82, managerName: 'Erik Van Dijk', managerStars: 4, managerStyle: 'Posse de Bola', formation: '4-3-3' },

  // Mercados Emergentes (3 clubes — foco em salários altos para atletas motivados por salário!)
  { id: 'for-ara-riy', name: 'Al-Nujum Riyadh', shortName: 'ANR', city: 'Riad', country: 'Arábia Saudita', marketRegion: 'Mercados Emergentes', stadium: 'Desert Dome', primaryColor: '#15803D', secondaryColor: '#FACC15', badgeStyle: 'chevron', reputation: 80, budgetMillions: 260, salaryMotivation: true, managerName: 'Jorge Mendes Costa', managerStars: 4, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'for-eua-mia', name: 'Inter Atlântico FC', shortName: 'IAT', city: 'Miami', country: 'EUA', marketRegion: 'Mercados Emergentes', stadium: 'Ocean View Park', primaryColor: '#EC4899', secondaryColor: '#111827', badgeStyle: 'circle', reputation: 79, budgetMillions: 120, salaryMotivation: true, managerName: 'Gerardo Navarro', managerStars: 4, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'for-mex-cdm', name: 'Águilas del Valle', shortName: 'AGV', city: 'Cidade do México', country: 'México', marketRegion: 'Mercados Emergentes', stadium: 'Coloso Azteca Sul', primaryColor: '#FACC15', secondaryColor: '#1E3A8A', badgeStyle: 'shield', reputation: 81, budgetMillions: 92, salaryMotivation: true, managerName: 'André Jardineiro', managerStars: 4, managerStyle: 'Gegenpress', formation: '4-2-3-1' },
];

const REGION_BY_COUNTRY: Record<string, FaceRegion> = {
  Argentina: 'cone_sul', Uruguai: 'cone_sul', Colômbia: 'cone_sul', Equador: 'cone_sul',
  Paraguai: 'cone_sul', Chile: 'cone_sul', Peru: 'cone_sul', Bolívia: 'cone_sul', México: 'cone_sul',
  Espanha: 'europa_ocidental', Inglaterra: 'europa_ocidental', Itália: 'europa_ocidental',
  França: 'europa_ocidental', Alemanha: 'europa_ocidental', Portugal: 'europa_ocidental',
  Holanda: 'europa_ocidental', EUA: 'europa_ocidental', 'Arábia Saudita': 'asia',
};

const NAMES_POOL: Record<FaceRegion, [string[], string[]]> = {
  cone_sul: [
    ['Facundo', 'Lautaro', 'Nicolás', 'Martín', 'Mateo', 'Agustín', 'Santiago', 'Franco', 'Nahuel', 'Joaquín', 'Gonzalo', 'Julián', 'Tomás', 'Ignacio'],
    ['Fernández', 'González', 'Rodríguez', 'Romero', 'Sosa', 'Álvarez', 'Benítez', 'Acosta', 'Medina', 'Herrera', 'Rojas', 'Suárez', 'Molina', 'Vega'],
  ],
  europa_ocidental: [
    ['Marco', 'Luca', 'Matteo', 'Álvaro', 'Hugo', 'Diogo', 'Tiago', 'Léo', 'Jules', 'Noah', 'Liam', 'Oliver', 'Florian', 'Lorenzo'],
    ['Rossi', 'Conti', 'Bianchi', 'Moreau', 'Laurent', 'Navarro', 'Ramos', 'Sousa', 'Weber', 'Keller', 'Vidal', 'Ferrer', 'Galli', 'Silva'],
  ],
  brasil: [['Lucas', 'Pedro', 'Gabriel', 'Rafael'], ['Silva', 'Santos', 'Costa', 'Mendes']],
  leste_europeu: [['Luka', 'Nikola', 'Stefan', 'Marko'], ['Petrović', 'Novak', 'Horvat', 'Kovačević']],
  africa: [['Moussa', 'Ibrahim', 'Kofi', 'Sadio'], ['Diallo', 'Traoré', 'Mensah', 'Sarr']],
  asia: [['Salem', 'Fahad', 'Kenji', 'Min-Jae'], ['Al-Dawsari', 'Al-Harbi', 'Tanaka', 'Kim']],
};

const FOREIGN_ROSTER_TEMPLATE: Array<{ macro: MacroPosition; role: RoleId }> = [
  { macro: 'GOL', role: 'gk_classic' },
  { macro: 'GOL', role: 'gk_sweeper' },
  { macro: 'DEF', role: 'cb_classic' },
  { macro: 'DEF', role: 'cb_ball_playing' },
  { macro: 'DEF', role: 'fb_classic' },
  { macro: 'DEF', role: 'wb_attack' },
  { macro: 'MEI', role: 'dm_destroyer' },
  { macro: 'MEI', role: 'dm_regista' },
  { macro: 'MEI', role: 'cm_box_to_box' },
  { macro: 'MEI', role: 'am_playmaker' },
  { macro: 'ATA', role: 'wg_inverted' },
  { macro: 'ATA', role: 'wg_classic' },
  { macro: 'ATA', role: 'st_pressing' },
  { macro: 'ATA', role: 'st_target' },
];

const money = (n: number) => Math.round(n * 100) / 100;

function seeded(seed: number): () => number {
  let x = (seed >>> 0) || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function buildForeignClubFromSeed(
  seed: Omit<ForeignClub, 'players'>,
  seasonYear: number,
  clubIdx: number,
  modPlayers?: CommunityPackData['clubs'][number]['players']
): ForeignClub {
  const rand = seeded(hashSeed(`${seed.id}|${seasonYear}|${clubIdx}`));
  const region = REGION_BY_COUNTRY[seed.country] ?? 'cone_sul';
  const [firsts, lasts] = NAMES_POOL[region];
  const valMult = seed.marketRegion === 'Europa' ? 1.35 : seed.marketRegion === 'Mercados Emergentes' ? 1.15 : 0.92;
  const players: ForeignPlayer[] =
    modPlayers && modPlayers.length > 0
      ? modPlayers.slice(0, 18).map((mp, i) => {
          const roleId: RoleId =
            mp.naturalRole ??
            (mp.macroPosition === 'GOL'
              ? 'gk_classic'
              : mp.macroPosition === 'DEF'
              ? 'cb_ball_playing'
              : mp.macroPosition === 'MEI'
              ? 'cm_box_to_box'
              : 'st_pressing');
          const overall = Math.max(45, Math.min(95, mp.overall));
          const potential = Math.max(overall, Math.min(95, overall + (mp.age <= 22 ? Math.round(5 + rand() * 8) : Math.round(rand() * 3))));
          const marketValue =
            typeof mp.marketValue === 'number' && mp.marketValue >= 0.01
              ? mp.marketValue
              : Math.max(0.8, Number((Math.pow(Math.max(1, overall - 55), 1.82) * 0.045 * valMult * (mp.age <= 24 ? 1.2 : mp.age >= 31 ? 0.65 : 1)).toFixed(1)));
          const wageWeekly = Math.max(6, Math.round(Math.pow(Math.max(1, overall - 54), 1.65) * 0.25 * (seed.salaryMotivation ? 1.55 : valMult)));
          return {
            id: `${seed.id}-p${i + 1}`,
            name: mp.name,
            age: mp.age,
            nationality: mp.nationality || seed.country,
            region: mp.region ?? region,
            macroPosition: mp.macroPosition,
            naturalRole: roleId,
            preferredFoot: generateFoot(rand()),
            overall,
            potential,
            marketValue,
            wageWeekly,
            faceSeed: Math.floor(rand() * 999999),
          };
        })
      : FOREIGN_ROSTER_TEMPLATE.map((slot, i) => {
          const age = i % 4 === 0 ? 19 + Math.floor(rand() * 4) : 23 + Math.floor(rand() * 10);
          const baseOvr = Math.round(seed.reputation - 6 + (rand() - 0.35) * 9);
          const overall = Math.max(64, Math.min(91, baseOvr));
          const potential = Math.max(overall, Math.min(95, overall + (age <= 22 ? Math.round(5 + rand() * 8) : Math.round(rand() * 3))));
          const marketValue = Math.max(0.8, Number((Math.pow(Math.max(1, overall - 55), 1.82) * 0.045 * valMult * (age <= 24 ? 1.2 : age >= 31 ? 0.65 : 1)).toFixed(1)));
          const wageWeekly = Math.max(8, Math.round(Math.pow(Math.max(1, overall - 54), 1.65) * 0.25 * (seed.salaryMotivation ? 1.55 : valMult)));
          return {
            id: `${seed.id}-p${i + 1}`,
            name: `${firsts[Math.floor(rand() * firsts.length)]} ${lasts[Math.floor(rand() * lasts.length)]}`,
            age,
            nationality: seed.country,
            region,
            macroPosition: slot.macro,
            naturalRole: slot.role,
            preferredFoot: generateFoot(rand()),
            overall,
            potential,
            marketValue,
            wageWeekly,
            faceSeed: Math.floor(rand() * 999999),
          };
        });
  return { ...seed, players };
}

export function createInitialForeignClubs(seasonYear: number, customPack?: CommunityPackData | null): ForeignClub[] {
  const defaults = FOREIGN_CLUB_SEEDS.map((seed, clubIdx) => buildForeignClubFromSeed(seed, seasonYear, clubIdx));
  if (!customPack) return defaults;

  const modForeign = getPackForeignClubs(customPack);
  if (!modForeign.length) return defaults;

  const badgeCycle: Club['badgeStyle'][] = ['shield', 'stripes', 'diagonal', 'circle', 'chevron'];
  const formations: FormationId[] = ['4-3-3', '4-2-3-1', '4-4-2', '3-5-2', '3-4-3'];
  const mgrStyles: ManagerProfile['style'][] = ['Posse de Bola', 'Gegenpress', 'Contra-Ataque', 'Equilibrado'];

  const modConmebol: ForeignClub[] = [];
  const modEurope: ForeignClub[] = [];
  const modEmerging: ForeignClub[] = [];

  modForeign.forEach((mc, idx) => {
    const country = mc.country?.trim() || 'Argentina';
    const marketRegion: ForeignRegion =
      mc.confederation === 'UEFA'
        ? 'Europa'
        : mc.confederation === 'CONMEBOL' || ['Argentina', 'Uruguai', 'Paraguai', 'Chile', 'Equador', 'Colômbia', 'Peru', 'Bolívia', 'Venezuela'].includes(country)
        ? 'América do Sul'
        : 'Mercados Emergentes';
    const seed: Omit<ForeignClub, 'players'> = {
      id: mc.id,
      name: mc.name,
      shortName: mc.shortName.toUpperCase(),
      city: mc.city,
      country,
      marketRegion,
      stadium: mc.stadium,
      primaryColor: mc.primaryColor,
      secondaryColor: mc.secondaryColor,
      badgeStyle: mc.badgeStyle ?? badgeCycle[idx % badgeCycle.length],
      customBadgeUrl: mc.customBadgeUrl,
      reputation: Math.max(55, Math.min(95, mc.reputation)),
      budgetMillions: mc.budgetMillions ?? Math.max(12, Math.round(18 + (mc.reputation - 68) * 2.2)),
      salaryMotivation: marketRegion === 'Mercados Emergentes',
      managerName: mc.managerName,
      managerStars: mc.managerStars,
      managerStyle: mgrStyles[idx % mgrStyles.length],
      formation: formations[idx % formations.length],
    };
    const built = buildForeignClubFromSeed(seed, seasonYear, 100 + idx, mc.players);
    if (marketRegion === 'América do Sul') modConmebol.push(built);
    else if (marketRegion === 'Europa') modEurope.push(built);
    else modEmerging.push(built);
  });

  const mergeRegion = (region: ForeignRegion, modList: ForeignClub[]) => {
    const base = defaults.filter((c) => c.marketRegion === region);
    if (!modList.length) return base;
    if (modList.length >= base.length) return modList;
    const usedIds = new Set(modList.map((c) => c.id));
    const filler = base.filter((c) => !usedIds.has(c.id));
    return [...modList, ...filler.slice(-(base.length - modList.length))];
  };

  return [
    ...mergeRegion('América do Sul', modConmebol),
    ...mergeRegion('Europa', modEurope),
    ...mergeRegion('Mercados Emergentes', modEmerging),
  ];
}

/** Hydrates a ForeignPlayer into a full playable Player object when signed or playing a live Continental match. */
export function hydrateForeignPlayer(fp: ForeignPlayer, seasonYear: number): Player {
  const rand = seeded(hashSeed(fp.id + '|' + fp.faceSeed));
  const baseAttr = Math.max(6, Math.min(18, Math.round(((fp.overall - 45) / 45) * 11 + 6)));
  const r = (delta = 0) => Math.max(4, Math.min(20, Math.round(baseAttr + delta + (rand() - 0.5) * 4)));
  const m = fp.macroPosition;
  const attributes = {
    finalizacao: r(m === 'ATA' ? 3 : m === 'MEI' ? 1 : -2),
    passe: r(m === 'MEI' ? 3 : 0),
    visao: r(m === 'MEI' ? 3 : 0),
    drible: r(m === 'ATA' || m === 'MEI' ? 2 : -1),
    desarme: r(m === 'DEF' ? 3 : m === 'MEI' ? 1 : -3),
    marcacao: r(m === 'DEF' ? 3 : -2),
    cruzamento: r(m === 'DEF' || m === 'ATA' ? 1 : 0),
    reflexos: m === 'GOL' ? Math.min(20, r(4)) : 5,
    jogoComPes: r(m === 'GOL' ? 1 : 0),
    velocidade: r(m === 'ATA' ? 2 : 0),
    resistencia: r(1),
    forca: r(m === 'DEF' ? 2 : 0),
    impulsao: r(m === 'DEF' || m === 'GOL' ? 2 : 0),
    posicionamento: r(1),
    antecipacao: r(1),
    decisoes: r(1),
    agressividade: r(),
    determinacao: r(1),
    lideranca: r(),
  };
  const hidden = {
    profissionalismo: Math.max(7, Math.min(19, Math.round(10 + rand() * 8))),
    ambicao: Math.max(8, Math.min(20, Math.round(11 + rand() * 8))),
    lealdade: Math.max(5, Math.min(18, Math.round(8 + rand() * 9))),
    pressao: Math.max(7, Math.min(19, Math.round(10 + rand() * 8))),
    temperamento: Math.max(6, Math.min(18, Math.round(9 + rand() * 8))),
  };
  const personality = resolvePersonality(hidden, attributes.determinacao, attributes.lideranca, false);
  return ensureFootProfile({
    id: fp.id,
    name: fp.name,
    age: fp.age,
    nationality: fp.nationality,
    region: fp.region,
    macroPosition: fp.macroPosition,
    preferredFoot: fp.preferredFoot,weakFoot:fp.weakFoot,preferredSide:fp.preferredSide,footPractice:fp.footPractice,
    naturalRole: fp.naturalRole,
    attributes,
    hidden,
    personality,
    isNewgen: false,
    faceSeed: fp.faceSeed,
    overall: fp.overall,
    potential: fp.potential,
    stamina: 94,
    morale: 78,
    intimacy: 70,
    injuryDays: 0,
    injuryRisk: 'Baixo',
    wageWeekly: fp.wageWeekly,
    contract: { until: seasonYear + 3, status: 'titular' },
    marketValue: fp.marketValue,
    scouted: Boolean(fp.scouted),
    stats: { jogos: 0, gols: 0, assistencias: 0, cartoesAmarelos: 0, cartoesVermelhos: 0, notaAcumulada: 0 },
  });
}

const FOREIGN_MATCH_CACHE = new Map<string, Club>();

/** Hydrates a ForeignClub into a full playable Club for Continental matches (cached per season for mobile speed!). */
export function hydrateForeignClubForMatch(fc: ForeignClub, seasonYear: number): Club {
  const cacheKey = `${fc.id}|${seasonYear}|${fc.players.length}|${fc.players[0]?.id ?? ''}`;
  const cached = FOREIGN_MATCH_CACHE.get(cacheKey);
  if (cached) return cached;

  const fullPlayers = fc.players.map(fp => hydrateForeignPlayer(fp, seasonYear));
  const extrasNeeded = Math.max(0, 18 - fullPlayers.length);
  const seedCfg: SeedClubConfig = {
    id: fc.id,
    name: fc.name,
    shortName: fc.shortName,
    city: fc.city,
    country: fc.country,
    stadium: fc.stadium,
    primaryColor: fc.primaryColor,
    secondaryColor: fc.secondaryColor,
    badgeStyle: fc.badgeStyle,
    reputation: fc.reputation,
    budgetMillions: fc.budgetMillions,
    managerName: fc.managerName,
    managerNationality: fc.country,
    managerStars: fc.managerStars,
    managerStyle: fc.managerStyle,
    formation: fc.formation,
  };
  const base = buildClubFromSeed(seedCfg, hashSeed(fc.id) % 40, seasonYear);
  base.customBadgeUrl = fc.customBadgeUrl;
  base.players = [...fullPlayers, ...base.players.slice(0, extrasNeeded)];
  base.youthSub18 = [];
  base.youthSub20 = [];
  repairTactics(base);
  ensureClubShirtNumbers(base);

  if (FOREIGN_MATCH_CACHE.size > 48) FOREIGN_MATCH_CACHE.clear();
  FOREIGN_MATCH_CACHE.set(cacheKey, base);
  return base;
}

/** Evaluates "Super Ambicioso" salto esportivo toward a foreign club (PDF p.11). */
export function foreignCareerLeap(p: Player, from: Club, to: ForeignClub): {
  isLeap: boolean;
  chance: number;
  reason: string;
} {
  const peers = to.players.filter(x => x.macroPosition === p.macroPosition);
  const best = Math.max(0, ...peers.map(x => x.overall));
  const avg = to.players.reduce((s, x) => s + x.overall, 0) / Math.max(1, to.players.length);

  // Salary-motivated market (Arabia/MLS/Mexico)
  if (to.salaryMotivation) {
    const moneyDriven = p.personality === 'Mercenário' || p.age >= 29;
    const chance = moneyDriven ? 0.62 : 0.16;
    return {
      isLeap: moneyDriven,
      chance,
      reason: moneyDriven
        ? `Proposta salarial muito acima do mercado nacional (${to.country}).`
        : `Destino financeiro em ${to.country}; atleta prefere projeto esportivo competitivo.`,
    };
  }

  // Must actually have level to compete for minutes in destination (PDF p.11!)
  if (p.overall < avg - 3 || p.overall < best - 4) {
    return {
      isLeap: false,
      chance: 0.08,
      reason: `Sem espaço real para disputar posição em ${to.name} (${to.country}); prefere seguir jogando aqui.`,
    };
  }

  const repGap = to.reputation - from.reputation;
  if (repGap < 4) {
    return { isLeap: false, chance: 0.15, reason: `Clube de nível esportivo semelhante (${to.country}).` };
  }

  const superAmb = p.hidden.ambicao >= 17;
  const starter = from.tactic.slots.some(sl => sl.playerId === p.id);
  const chance = Math.max(
    0.05,
    Math.min(0.92, (superAmb ? 0.85 : 0.35) + (to.marketRegion === 'Europa' ? 0.12 : 0) - (starter ? 0.08 : 0) - (p.hidden.lealdade >= 15 ? 0.14 : 0) - (p.intimacy >= 82 ? 0.09 : 0))
  );
  return {
    isLeap: true,
    chance,
    reason: `Salto esportivo para ${to.name} (${to.country}) com espaço real para disputar titularidade.`,
  };
}

/** Generates an international IncomingBid for a user club star (European, South American, or Emerging). */
export function tryGenerateForeignIncomingBid(save: GameSave, userClub: Club): IncomingBid | null {
  const foreigns = save.world?.foreignClubs;
  if (!foreigns?.length) return null;
  const today = save.currentDateIso;
  const key = `${save.id}|forbid|${today}`;
  const roll = (hashSeed(key) % 1000) / 1000;
  if (roll > 0.38) return null;

  const buyers = [...foreigns].sort((a, b) => hashSeed(key + a.id) - hashSeed(key + b.id));
  for (const buyer of buyers) {
    const candidates = userClub.players
      .filter(p => !(p.marketRule?.club===userClub.id&&p.marketRule.locked) && !p.loan && p.overall >= 72 && !save.signedSales?.some(s => s.playerId === p.id) &&
        !save.bidHistory?.some(h => h.playerId === p.id && calendarDays(h.date, today) < 75))
      .sort((a, b) => (b.overall + (b.age <= 23 ? 5 : 0)) - (a.overall + (a.age <= 23 ? 5 : 0)));

    for (const p of candidates.slice(0, 4)) {
      if (!hasRoom(save,buyer) || availableCash(save,buyer) < p.marketValue * 1.15) continue;
      if (buyer.marketRegion === 'Europa' && p.overall < 76 && p.potential < 84) continue;
      const leap = foreignCareerLeap(p, userClub, buyer);
      if (!leap.isLeap && !p.transferListed) continue;
      const interested = (hashSeed(key + p.id) % 100) / 100 < leap.chance;
      return {
        id: `forbid-${today}-${buyer.id}-${p.id}`,
        playerId: p.id,
        sellerId: userClub.id,
        buyerId: buyer.id,
        buyerName: `${buyer.name} (${buyer.country})`,
        isForeign: true,
        sellOnOptionPct: p.age <= 24 ? 20 : undefined,
        created: today,
        expires: addDays(today, 6),
        value: money(p.marketValue * (buyer.marketRegion === 'Europa' ? 1.12 : buyer.salaryMotivation ? 1.2 : 1.0)),
        urgent: buyer.players.filter(fp => fp.macroPosition === p.macroPosition).length <= 2,
        interested,
        reason: leap.reason,
      };
    }
  }
  return null;
}

/** User scouts a foreign player (immediate lightweight check costing R$ 0.12M, accuracy improves with Scouting Lab). */
export function scoutForeignPlayer(save: GameSave, foreignClubId: string, playerId: string): { save: GameSave; ok: boolean; message: string } {
  const next = structuredClone(save);
  const club = next.clubs.find(c => c.id === next.userClubId);
  const fc = next.world?.foreignClubs.find(c => c.id === foreignClubId);
  const fp = fc?.players.find(p => p.id === playerId);
  if (!club || !fc || !fp) return { save, ok: false, message: 'Atleta estrangeiro indisponível.' };
  if (fp.scouted) return { save, ok: false, message: 'Atleta já observado.' };
  const cost = 0.12;
  if (availableCash(next, club) < cost) return { save, ok: false, message: 'Caixa livre insuficiente (R$ 0,12M).' };
  fp.scouted = true;
  trackWatch(next,foreignClubId,playerId,'visita');
  trackWatch(next,foreignClubId,playerId,'parecer');
  recordMoney(next, club, `Olheiro internacional: ${fp.name} (${fc.shortName})`, -cost, 'manutencao', `for-scout-${fp.id}`);
  return { save: next, ok: true, message: `Relatório internacional concluído para ${fp.name} (OVR ${fp.overall} / POT ${fp.potential}).` };
}

/** User signs a player from a ForeignClub during open transfer window. */
export function foreignAskingPrice(s:GameSave,club:string,target:string,value:number){
 const exposed=s.newsroom?.observed.some(w=>w.club===club&&w.target===target&&!w.closed&&w.raised)
 return money(money(value*1.10)*(exposed?1.05:1))
}

export function signForeignPlayer(
  save: GameSave,
  foreignClubId: string,
  playerId: string,
  offerM: number
): { save: GameSave; ok: boolean; message: string } {
  const userClub = save.clubs.find(c => c.id === save.userClubId);
  const fc = save.world?.foreignClubs.find(c => c.id === foreignClubId);
  const fp = fc?.players.find(p => p.id === playerId);
  if (!userClub || !fc || !fp) return { save, ok: false, message: 'Atleta estrangeiro indisponível.' };
  if (!windowOpen(save)) return { save, ok: false, message: 'Janela de transferências fechada.' };
  if (!hasRoom(save, userClub)) return { save, ok: false, message: 'Elenco cheio (32 atletas).' };
  if (!Number.isFinite(offerM) || offerM <= 0) return { save, ok: false, message: 'Valor de proposta inválido.' };
  offerM = money(offerM);
  if (fp.macroPosition === 'GOL' && fc.players.filter(p => p.macroPosition === 'GOL').length <= 1)
    return { save, ok: false, message: 'O clube não libera seu único goleiro.' };
  if (fc.players.length <= 12) return { save, ok: false, message: `${fc.name} não aceita liberar por falta de reposição.` };
  if (fc.reputation >= userClub.reputation + 10 && fp.age <= 28) {
    return { save, ok: false, message: `${fp.name} prefere continuar atuando em ${fc.country} no momento.` };
  }
  const asking = foreignAskingPrice(save,foreignClubId,playerId,fp.marketValue);
  if (offerM < asking) {
    return { save, ok: false, message: `${fc.name} pede pelo menos R$ ${asking}M para liberar ${fp.name}.` };
  }
  if (availableCash(save, userClub) < offerM) {
    return { save, ok: false, message: 'Caixa livre insuficiente para esta contratação internacional.' };
  }

  const next = structuredClone(save);
  const nextUser = next.clubs.find(c => c.id === next.userClubId)!;
  const nextFc = next.world!.foreignClubs.find(c => c.id === foreignClubId)!;
  const nextFp = nextFc.players.find(p => p.id === playerId)!;

  settlePayroll(next);
  if (availableCash(next,nextUser) < offerM) return {save,ok:false,message:'Caixa insuficiente após fechar a folha.'};
  settleSellOnClauseOnResale(next,playerId,offerM,nextUser.name);
  nextFc.players = nextFc.players.filter(p => p.id !== playerId);
  nextFc.budgetMillions = money(nextFc.budgetMillions + offerM);

  const player = hydrateForeignPlayer(nextFp, next.seasonYear);
  player.scouted = true;
  player.formerClubIds = [nextFc.id];
  nextUser.players.push(player);
  ensureClubShirtNumbers(nextUser);
  repairTactics(nextUser);

  recordMoney(next, nextUser, `Contratação internacional: ${player.name} (${nextFc.shortName})`, -offerM, 'transferencia', `for-buy-${next.seasonYear}-${player.id}`);
  logCareerDecision(next, {
    kind: 'contratacao_impacto',
    title: `Reforço internacional: ${player.name}`,
    clubId: nextUser.id,
    playerId: player.id,
    playerName: player.name,
    shirtNumber: player.shirtNumber,
    amountM: -offerM,
    buyerOrTargetName: `${nextFc.name} (${nextFc.country})`,
    summary: `Contratado do ${nextFc.name} por R$ ${offerM}M (OVR ${player.overall}).`,
  });
  next.socialPosts.unshift({
    id: `post-for-buy-${next.seasonYear}-${player.id}`,
    accountId: 'acc-globobola',
    dateLabel: next.currentDateIso,
    headline: `REFORÇO INTERNACIONAL! ${nextUser.name} contrata ${player.name} (${player.nationality})`,
    body: `Negócio fechado com o ${nextFc.name} (${nextFc.country}) por R$ ${offerM}M.`,
    hashtags: [`#${nextUser.shortName}`, '#MercadoInternacional'],
    likes: 1920,
    reposts: 340,
    replies: 120,
  });

  publish(next,'new'+player.id+next.seasonYear,'Internacional',nextUser.id,player.name+' reforça o '+nextUser.shortName,'O atleta deixa o '+nextFc.name+' por R$ '+offerM.toFixed(2).replace('.',',')+' mi.');
  trackWatch(next,foreignClubId,playerId,'assinatura');
  return { save: next, ok: true, message: `${player.name} contratado do ${nextFc.name} por R$ ${offerM}M!` };
}

/** Processes annual foreign club roster evolution AND realistic international AI sales & resales (triggering sell-on clauses!). */
export function rolloverForeignClubs(save: GameSave): void {
  const foreigns = save.world?.foreignClubs;
  if (!foreigns?.length) return;

  // 1. Occasionally a foreign club resells a previously acquired gem to a richer European club -> triggers SellOnClause!
  for (const fc of foreigns) {
    if (fc.marketRegion === 'Europa' && fc.reputation >= 92) continue;
    for (const fp of [...fc.players]) {
      const hasClause = save.sellOnClauses?.some(c => c.playerId === fp.id);
      const shouldResell = (hasClause && fp.overall >= 76 && (hashSeed(`${save.id}|resell|${save.seasonYear}|${fp.id}`) % 100) < 35)
        || (fp.originClubId && fp.age <= 26 && (hashSeed(`${save.id}|resell2|${save.seasonYear}|${fp.id}`) % 100) < 22);
      if (!shouldResell) continue;
      const richer = foreigns.find(b => b.id !== fc.id && b.reputation >= fc.reputation + 4 && hasRoom(save,b) && availableCash(save,b) >= money(fp.marketValue * 1.48));
      if (!richer) continue;
      const resaleFee = money(fp.marketValue * 1.48);
      settleSellOnClauseOnResale(save, fp.id, resaleFee, `${richer.name} (${richer.country})`);
      fc.players = fc.players.filter(x => x.id !== fp.id);
      fc.budgetMillions = money(fc.budgetMillions + resaleFee);
      richer.budgetMillions = money(richer.budgetMillions - resaleFee);
      richer.players.push({ ...fp, marketValue: resaleFee });
      publish(save,'resale'+fp.id+save.seasonYear,'Internacional',richer.id,richer.shortName+' acerta com '+fp.name,fc.name+' recebeu R$ '+resaleFee.toFixed(2).replace('.',',')+' mi. O destino do jogador é '+richer.country+'.');
      break;
    }
  }

  // 2. Age foreign players, retire older veterans, and replenish squads coherently
  for (const fc of foreigns) {
    const region = REGION_BY_COUNTRY[fc.country] ?? 'cone_sul';
    const [firsts, lasts] = NAMES_POOL[region];
    const rand = seeded(hashSeed(`${fc.id}|roll|${save.seasonYear}`));
    fc.players = fc.players
      .map(fp => {
        const age = fp.age + 1;
        let ovr = fp.overall;
        if (age <= 23 && ovr < fp.potential && rand() < 0.65) ovr++;
        else if (age >= 33 && rand() < 0.55) ovr = Math.max(60, ovr - 1);
        const mv = Math.max(0.5, Number((fp.marketValue * (age <= 24 ? 1.07 : age >= 32 ? 0.82 : 1.0)).toFixed(1)));
        return { ...fp, age, overall: ovr, marketValue: mv };
      })
      .filter(fp => fp.age <= 37);

    // Repor a posição perdida, inclusive quando já há atacantes de sobra.
    const missing = [...FOREIGN_ROSTER_TEMPLATE];
    for (const player of fc.players) {
      const index = missing.findIndex(slot => slot.macro === player.macroPosition);
      if (index >= 0) missing.splice(index, 1);
    }
    for (const slot of missing) {
      if (!hasRoom(save,fc)) break;
      const overall = Math.max(64, Math.min(89, Math.round(fc.reputation - 8 + rand() * 8)));
      fc.players.push({
        id: `${fc.id}-ng-${save.seasonYear}-${fc.players.length + 1}`,
        name: `${firsts[Math.floor(rand() * firsts.length)]} ${lasts[Math.floor(rand() * lasts.length)]}`,
        age: 18 + Math.floor(rand() * 4),
        nationality: fc.country,
        region,
        macroPosition: slot.macro,
        naturalRole: slot.role,
        preferredFoot: generateFoot(rand()),
        overall,
        potential: Math.min(94, overall + Math.round(6 + rand() * 8)),
        marketValue: Number((Math.max(1.2, (overall - 58) * 0.65)).toFixed(1)),
        wageWeekly: Math.max(8, Math.round((overall - 55) * 2.2)),
        faceSeed: Math.floor(rand() * 999999),
      });
    }
  }

  // 3. Occasional European purchase of a standout AI Brazilian star (keeps league dynamic over 10 seasons!)
  const euroBuyers = foreigns.filter(f => f.marketRegion === 'Europa' && f.budgetMillions >= 45);
  let exportsDone = 0;
  for (const club of save.clubs) {
    if (exportsDone >= 2 || club.id === save.userClubId || club.players.length <= 19) continue;
    const star = club.players
      .filter(p => !p.loan && !save.signedSales?.some(a=>a.playerId===p.id) && p.age <= 24 && p.overall >= 79 && p.macroPosition !== 'GOL')
      .sort((a, b) => b.overall - a.overall)[0];
    if (!star) continue;
    const buyer = euroBuyers[hashSeed(`${save.id}|exp|${save.seasonYear}|${star.id}`) % euroBuyers.length];
    if (!buyer || !hasRoom(save,buyer) || availableCash(save,buyer) < money(star.marketValue * 1.22)) continue;
    const fee = money(star.marketValue * 1.22);
    settleSellOnClauseOnResale(save, star.id, fee, `${buyer.name} (${buyer.country})`);
    club.players = club.players.filter(p => p.id !== star.id);
    club.budgetMillions = money(club.budgetMillions + fee);
    buyer.budgetMillions = money(buyer.budgetMillions - fee);
    buyer.players.push({
      id: star.id,
      name: star.name,
      age: star.age,
      nationality: star.nationality,
      region: star.region,
      macroPosition: star.macroPosition,
      naturalRole: star.naturalRole,
      preferredFoot: star.preferredFoot,weakFoot:star.weakFoot,preferredSide:star.preferredSide,footPractice:star.footPractice,
      overall: star.overall,
      potential: star.potential,
      marketValue: fee,
      wageWeekly: Math.round(star.wageWeekly * 1.4),
      faceSeed: star.faceSeed,
      originClubId: club.id,
    });
    registerSellOnClause(save, { player: star, originalSellerId: club.id, buyerId: buyer.id, originalFeeM: fee, pct: 15 });
    repairTactics(club);
    publish(save,'export'+star.id+save.seasonYear,'Internacional',club.id,star.name+' troca '+club.shortName+' por '+buyer.shortName,buyer.name+' ('+buyer.country+') pagou R$ '+fee.toFixed(2).replace('.',',')+' mi.');
    exportsDone++;
  }
}
