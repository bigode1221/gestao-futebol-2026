import {updateDefaultCoachPlan} from './coachTactics';
import type { Club, CommunityPackData, FormationId, GameSave, ManagerProfile, StandingRow } from './types';
import {
  buildClubFromSeed,
  buildClubsFromCommunityPack,
  buildModSquad,
  createDefaultClubs,
  getPackDivisionClubs,
  packHasDivisions,
  type SeedClubConfig,
} from './database';
import { hashSeed } from './cutscene/scenes';
import { createInitialForeignClubs, type ForeignClub } from './internationalMarket';
import { calibrateClubWagesOnRollover, divisionFinanceScale, initializeDivisionClubEconomy } from './financeBalance';

export type DivisionId = 'A' | 'B' | 'C';

export const DIVISION_META: Record<DivisionId, { name: string; shortName: string; promoteCount: number; relegateCount: number }> = {
  A: { name: 'Brasileirão Série A', shortName: 'Série A', promoteCount: 0, relegateCount: 4 },
  B: { name: 'Brasileirão Série B', shortName: 'Série B', promoteCount: 4, relegateCount: 4 },
  C: { name: 'Brasileirão Série C', shortName: 'Série C', promoteCount: 4, relegateCount: 0 },
};

export interface WorldClub {
  id: string;
  name: string;
  shortName: string;
  city: string;
  stateUf: string;
  country: string;
  stadium: string;
  primaryColor: string;
  secondaryColor: string;
  badgeStyle: Club['badgeStyle'];
  customBadgeUrl?: string;
  division: DivisionId;
  reputation: number;
  budgetMillions: number;
  strengthOvr: number;
  managerName: string;
  managerStars: 1 | 2 | 3 | 4 | 5;
  managerStyle: ManagerProfile['style'];
  formation: FormationId;
  /** Optional custom players from a community mod for accurate promotion hydration */
  modPlayers?: CommunityPackData['clubs'][number]['players'];
  /** Lightweight preserved full club snapshot when relegated out of user's active division */
  dehydratedClub?: Club;
  snapshotYear?: number;
}

export interface WorldDivisionState {
  division: DivisionId;
  clubs: WorldClub[];
  standings: StandingRow[];
  roundsSimulated: number;
  lastChampionId?: string;
}

export interface WorldState {
  pyramidEnabled: boolean;
  userDivision: DivisionId;
  divisions: Record<DivisionId, WorldDivisionState>;
  foreignClubs: ForeignClub[];
  lastSeasonPromoted: Partial<Record<DivisionId, string[]>>;
  lastSeasonRelegated: Partial<Record<DivisionId, string[]>>;
}

export const SERIE_B_SEEDS: SeedClubConfig[] = [
  { id: 'sb-coritiba-sul', name: 'Atlético das Araucárias', shortName: 'ARA', city: 'Curitiba', stateUf: 'PR', division: 'B', stadium: 'Alto da Glória Sul', primaryColor: '#15803D', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 73, budgetMillions: 18, managerName: 'Mozart Santos', managerStars: 3, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'sb-goias-cerrado', name: 'Esmeralda do Cerrado', shortName: 'CER', city: 'Goiânia', stateUf: 'GO', division: 'B', stadium: 'Serra Dourada Arena', primaryColor: '#059669', secondaryColor: '#F8FAFC', badgeStyle: 'shield', reputation: 72, budgetMillions: 16, managerName: 'Vagner Mancini', managerStars: 3, managerStyle: 'Contra-Ataque', formation: '4-3-3' },
  { id: 'sb-sport-recife', name: 'Leão do Capibaribe', shortName: 'CAP', city: 'Recife', stateUf: 'PE', division: 'B', stadium: 'Ilha do Retiro Sul', primaryColor: '#DC2626', secondaryColor: '#111827', badgeStyle: 'stripes', reputation: 73, budgetMillions: 17, managerName: 'Mariano Soso', managerStars: 3, managerStyle: 'Gegenpress', formation: '4-3-3' },
  { id: 'sb-ceara-alvinegro', name: 'Vozão do Atlântico', shortName: 'VOZ', city: 'Fortaleza', stateUf: 'CE', division: 'B', stadium: 'Castelão do Norte', primaryColor: '#111827', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 72, budgetMillions: 16, managerName: 'Léo Condé', managerStars: 3, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'sb-america-mg', name: 'Coelho das Gerais', shortName: 'COE', city: 'Belo Horizonte', stateUf: 'MG', division: 'B', stadium: 'Arena Independência Sul', primaryColor: '#16A34A', secondaryColor: '#111827', badgeStyle: 'stripes', reputation: 72, budgetMillions: 17, managerName: 'Cauan de Almeida', managerStars: 3, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'sb-guarani-camp', name: 'Bugre de Campinas', shortName: 'BUG', city: 'Campinas', stateUf: 'SP', division: 'B', stadium: 'Brinco de Ouro Sul', primaryColor: '#15803D', secondaryColor: '#F8FAFC', badgeStyle: 'circle', reputation: 69, budgetMillions: 12, managerName: 'Allan Aal', managerStars: 3, managerStyle: 'Contra-Ataque', formation: '4-4-2' },
  { id: 'sb-ponte-camp', name: 'Macaca Paulista', shortName: 'MAC', city: 'Campinas', stateUf: 'SP', division: 'B', stadium: 'Majestoso Interior', primaryColor: '#111827', secondaryColor: '#F8FAFC', badgeStyle: 'diagonal', reputation: 69, budgetMillions: 12, managerName: 'Nelsinho Baptista', managerStars: 3, managerStyle: 'Retranca Organizada', formation: '4-4-2' },
  { id: 'sb-avai-floripa', name: 'Leão da Ilha', shortName: 'ILH', city: 'Florianópolis', stateUf: 'SC', division: 'B', stadium: 'Ressacada Sul', primaryColor: '#2563EB', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 70, budgetMillions: 13, managerName: 'Gilmar Dal Pozzo', managerStars: 3, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'sb-chapeco-oeste', name: 'Verdão do Oeste', shortName: 'OES', city: 'Chapecó', stateUf: 'SC', division: 'B', stadium: 'Arena Condá Sul', primaryColor: '#16A34A', secondaryColor: '#F8FAFC', badgeStyle: 'circle', reputation: 68, budgetMillions: 11, managerName: 'Umberto Louzer', managerStars: 3, managerStyle: 'Contra-Ataque', formation: '4-3-3' },
  { id: 'sb-paysandu-pa', name: 'Papão da Amazônia', shortName: 'PAP', city: 'Belém', stateUf: 'PA', division: 'B', stadium: 'Curuzu Arena', primaryColor: '#0284C7', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 69, budgetMillions: 12, managerName: 'Hélio dos Anjos', managerStars: 3, managerStyle: 'Gegenpress', formation: '4-3-3' },
  { id: 'sb-crb-maceio', name: 'Galo da Praia', shortName: 'PRA', city: 'Maceió', stateUf: 'AL', division: 'B', stadium: 'Rei Pelé Arena', primaryColor: '#DC2626', secondaryColor: '#F8FAFC', badgeStyle: 'shield', reputation: 69, budgetMillions: 12, managerName: 'Daniel Paulista', managerStars: 3, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'sb-novoriz-sp', name: 'Tigre do Interior', shortName: 'TIG', city: 'Novo Horizonte', stateUf: 'SP', division: 'B', stadium: 'Jorge Ismael Sul', primaryColor: '#EAB308', secondaryColor: '#111827', badgeStyle: 'chevron', reputation: 71, budgetMillions: 15, managerName: 'Eduardo Baptista', managerStars: 3, managerStyle: 'Gegenpress', formation: '3-5-2' },
  { id: 'sb-mirassol-sp', name: 'Leão Noroeste', shortName: 'NOR', city: 'Mirassol', stateUf: 'SP', division: 'B', stadium: 'Maião Arena', primaryColor: '#FACC15', secondaryColor: '#15803D', badgeStyle: 'shield', reputation: 71, budgetMillions: 16, managerName: 'Rafael Guanaes', managerStars: 3, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'sb-vila-go', name: 'Tigrão Goiano', shortName: 'TGO', city: 'Goiânia', stateUf: 'GO', division: 'B', stadium: 'OBA Arena', primaryColor: '#B91C1C', secondaryColor: '#F8FAFC', badgeStyle: 'shield', reputation: 69, budgetMillions: 12, managerName: 'Luizinho Lopes', managerStars: 3, managerStyle: 'Contra-Ataque', formation: '4-2-3-1' },
  { id: 'sb-operario-pr', name: 'Fantasma dos Campos', shortName: 'FAN', city: 'Ponta Grossa', stateUf: 'PR', division: 'B', stadium: 'Germano Krüger Sul', primaryColor: '#111827', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 68, budgetMillions: 11, managerName: 'Bruno Pivetti', managerStars: 3, managerStyle: 'Retranca Organizada', formation: '4-4-2' },
  { id: 'sb-botafogo-sp', name: 'Pantera da Mogiana', shortName: 'PAN', city: 'Ribeirão Preto', stateUf: 'SP', division: 'B', stadium: 'Santa Cruz Arena', primaryColor: '#DC2626', secondaryColor: '#111827', badgeStyle: 'stripes', reputation: 67, budgetMillions: 10, managerName: 'Paulo Gomes', managerStars: 2, managerStyle: 'Equilibrado', formation: '3-4-3' },
  { id: 'sb-ituano-sp', name: 'Galo de Itu', shortName: 'ITU', city: 'Itu', stateUf: 'SP', division: 'B', stadium: 'Novelli Júnior Sul', primaryColor: '#DC2626', secondaryColor: '#111827', badgeStyle: 'stripes', reputation: 66, budgetMillions: 9, managerName: 'Alberto Valentim', managerStars: 2, managerStyle: 'Contra-Ataque', formation: '4-2-3-1' },
  { id: 'sb-amazonas-am', name: 'Onça da Floresta', shortName: 'ONC', city: 'Manaus', stateUf: 'AM', division: 'B', stadium: 'Arena Amazônia Sul', primaryColor: '#EAB308', secondaryColor: '#111827', badgeStyle: 'circle', reputation: 67, budgetMillions: 11, managerName: 'Adilson Batista', managerStars: 3, managerStyle: 'Retranca Organizada', formation: '4-4-2' },
  { id: 'sb-brusque-sc', name: 'Quadricolor do Vale', shortName: 'QVA', city: 'Brusque', stateUf: 'SC', division: 'B', stadium: 'Augusto Bauer Sul', primaryColor: '#FACC15', secondaryColor: '#DC2626', badgeStyle: 'chevron', reputation: 66, budgetMillions: 9, managerName: 'Luizinho Vieira', managerStars: 2, managerStyle: 'Retranca Organizada', formation: '5-3-2' },
  { id: 'sb-santos-litoral', name: 'Peixe do Litoral', shortName: 'PXL', city: 'Santos', stateUf: 'SP', division: 'B', stadium: 'Vila do Porto', primaryColor: '#F8FAFC', secondaryColor: '#111827', badgeStyle: 'shield', reputation: 76, budgetMillions: 22, managerName: 'Fábio Carille', managerStars: 4, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
];

export const SERIE_C_SEEDS: SeedClubConfig[] = [
  { id: 'sc-remo-pa', name: 'Leão Azul do Norte', shortName: 'LAZ', city: 'Belém', stateUf: 'PA', division: 'C', stadium: 'Baenão Sul', primaryColor: '#1E3A8A', secondaryColor: '#F8FAFC', badgeStyle: 'shield', reputation: 64, budgetMillions: 7, managerName: 'Rodrigo Santana', managerStars: 2, managerStyle: 'Equilibrado', formation: '4-3-3' },
  { id: 'sc-nautico-pe', name: 'Timbu Alvirrubro', shortName: 'TIM', city: 'Recife', stateUf: 'PE', division: 'C', stadium: 'Aflitos Sul', primaryColor: '#DC2626', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 64, budgetMillions: 7, managerName: 'Mazola Júnior', managerStars: 2, managerStyle: 'Contra-Ataque', formation: '4-2-3-1' },
  { id: 'sc-figueira-sc', name: 'Furacão do Estreito', shortName: 'EST', city: 'Florianópolis', stateUf: 'SC', division: 'C', stadium: 'Orlando Scarpelli Sul', primaryColor: '#111827', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 63, budgetMillions: 6, managerName: 'João Burse', managerStars: 2, managerStyle: 'Equilibrado', formation: '4-4-2' },
  { id: 'sc-londrina-pr', name: 'Tubarão do Norte', shortName: 'TUB', city: 'Londrina', stateUf: 'PR', division: 'C', stadium: 'Café Arena', primaryColor: '#0284C7', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 63, budgetMillions: 6, managerName: 'Claudinei Oliveira', managerStars: 2, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'sc-abc-rn', name: 'Elefante Potiguar', shortName: 'POT', city: 'Natal', stateUf: 'RN', division: 'C', stadium: 'Frasqueirão Sul', primaryColor: '#111827', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 62, budgetMillions: 5.5, managerName: 'Roberto Fonseca', managerStars: 2, managerStyle: 'Retranca Organizada', formation: '4-4-2' },
  { id: 'sc-volta-rj', name: 'Esquadrão de Aço', shortName: 'ACO', city: 'Volta Redonda', stateUf: 'RJ', division: 'C', stadium: 'Raulino Sul', primaryColor: '#EAB308', secondaryColor: '#111827', badgeStyle: 'stripes', reputation: 63, budgetMillions: 6.5, managerName: 'Rogério Corrêa', managerStars: 3, managerStyle: 'Gegenpress', formation: '4-2-3-1' },
  { id: 'sc-athletic-mg', name: 'Esquadrão de São João', shortName: 'ESJ', city: 'São João del-Rei', stateUf: 'MG', division: 'C', stadium: 'Arena Tiradentes', primaryColor: '#111827', secondaryColor: '#F8FAFC', badgeStyle: 'diagonal', reputation: 63, budgetMillions: 7, managerName: 'Roger Silva', managerStars: 3, managerStyle: 'Posse de Bola', formation: '4-3-3' },
  { id: 'sc-ferroviaria-sp', name: 'Locomotiva de Araraquara', shortName: 'LOC', city: 'Araraquara', stateUf: 'SP', division: 'C', stadium: 'Fonte Luminosa Sul', primaryColor: '#7F1D1D', secondaryColor: '#F8FAFC', badgeStyle: 'shield', reputation: 63, budgetMillions: 6.5, managerName: 'Vinícius Bergantin', managerStars: 2, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'sc-saobernardo-sp', name: 'Tigre do ABC', shortName: 'ABC', city: 'São Bernardo', stateUf: 'SP', division: 'C', stadium: 'Primeiro de Maio Sul', primaryColor: '#FACC15', secondaryColor: '#111827', badgeStyle: 'chevron', reputation: 63, budgetMillions: 6.5, managerName: 'Ricardo Catalá', managerStars: 3, managerStyle: 'Gegenpress', formation: '3-5-2' },
  { id: 'sc-csa-al', name: 'Azulão do Mutange', shortName: 'AZU', city: 'Maceió', stateUf: 'AL', division: 'C', stadium: 'Arena Alagoas', primaryColor: '#1D4ED8', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 61, budgetMillions: 5, managerName: 'Higo Magalhães', managerStars: 2, managerStyle: 'Contra-Ataque', formation: '4-3-3' },
  { id: 'sc-botafogo-pb', name: 'Belo da Paraíba', shortName: 'BEL', city: 'João Pessoa', stateUf: 'PB', division: 'C', stadium: 'Almeidão Sul', primaryColor: '#111827', secondaryColor: '#F8FAFC', badgeStyle: 'stripes', reputation: 62, budgetMillions: 5.5, managerName: 'Evaristo Piza', managerStars: 2, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'sc-ypiranga-rs', name: 'Canarinho de Erechim', shortName: 'ERE', city: 'Erechim', stateUf: 'RS', division: 'C', stadium: 'Colosso da Lagoa Sul', primaryColor: '#EAB308', secondaryColor: '#15803D', badgeStyle: 'shield', reputation: 61, budgetMillions: 5, managerName: 'Thiago Carvalho', managerStars: 2, managerStyle: 'Contra-Ataque', formation: '4-4-2' },
  { id: 'sc-caxias-rs', name: 'Grená da Serra', shortName: 'SER', city: 'Caxias do Sul', stateUf: 'RS', division: 'C', stadium: 'Centenário Sul', primaryColor: '#881337', secondaryColor: '#38BDF8', badgeStyle: 'shield', reputation: 61, budgetMillions: 5, managerName: 'Luizinho Vieira', managerStars: 2, managerStyle: 'Retranca Organizada', formation: '4-4-2' },
  { id: 'sc-confianca-se', name: 'Dragão de Aracaju', shortName: 'ARA', city: 'Aracaju', stateUf: 'SE', division: 'C', stadium: 'Batistão Sul', primaryColor: '#1D4ED8', secondaryColor: '#F8FAFC', badgeStyle: 'circle', reputation: 60, budgetMillions: 4.5, managerName: 'Waguinho Dias', managerStars: 2, managerStyle: 'Contra-Ataque', formation: '4-3-3' },
  { id: 'sc-tombense-mg', name: 'Gavião Carcará', shortName: 'GAV', city: 'Tombos', stateUf: 'MG', division: 'C', stadium: 'Almeidão MG', primaryColor: '#DC2626', secondaryColor: '#F8FAFC', badgeStyle: 'diagonal', reputation: 61, budgetMillions: 5, managerName: 'Raul Cabral', managerStars: 2, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'sc-floresta-ce', name: 'Lobo da Vila', shortName: 'LOB', city: 'Fortaleza', stateUf: 'CE', division: 'C', stadium: 'Presidente Vargas Sul', primaryColor: '#15803D', secondaryColor: '#F8FAFC', badgeStyle: 'circle', reputation: 59, budgetMillions: 4.5, managerName: 'Marcelo Cabo', managerStars: 2, managerStyle: 'Retranca Organizada', formation: '5-3-2' },
  { id: 'sc-sampaio-ma', name: 'Bolívia Querida', shortName: 'BOL', city: 'São Luís', stateUf: 'MA', division: 'C', stadium: 'Castelão Maranhão', primaryColor: '#16A34A', secondaryColor: '#FACC15', badgeStyle: 'stripes', reputation: 60, budgetMillions: 4.8, managerName: 'Zé Augusto', managerStars: 2, managerStyle: 'Contra-Ataque', formation: '4-3-3' },
  { id: 'sc-aparecidense-go', name: 'Camaleão do Cerrado', shortName: 'CAM', city: 'Aparecida de Goiânia', stateUf: 'GO', division: 'C', stadium: 'Anníbal Batista Sul', primaryColor: '#1E40AF', secondaryColor: '#F8FAFC', badgeStyle: 'chevron', reputation: 58, budgetMillions: 4.2, managerName: 'Lúcio Flávio', managerStars: 2, managerStyle: 'Equilibrado', formation: '4-2-3-1' },
  { id: 'sc-ferroviario-ce', name: 'Tubarão da Barra', shortName: 'BAR', city: 'Fortaleza', stateUf: 'CE', division: 'C', stadium: 'Arena da Barra', primaryColor: '#DC2626', secondaryColor: '#111827', badgeStyle: 'stripes', reputation: 58, budgetMillions: 4.0, managerName: 'Paulinho Kobayashi', managerStars: 2, managerStyle: 'Gegenpress', formation: '4-3-3' },
  { id: 'sc-bairro-sp', name: 'União do Bairro FC', shortName: 'UBA', city: 'São Paulo', stateUf: 'SP', division: 'C', stadium: 'Campo da Várzea Arena', primaryColor: '#10B981', secondaryColor: '#0F172A', badgeStyle: 'shield', reputation: 57, budgetMillions: 4.5, managerName: 'Marcos Vinícius', managerStars: 2, managerStyle: 'Equilibrado', formation: '4-4-2' },
];

function emptyStanding(clubId: string): StandingRow {
  return { clubId, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, form: [] };
}

export function clubToWorldClub(club: Club, division: DivisionId, keepSnapshot = false, snapshotYear?: number): WorldClub {
  const avgOvr = Math.round(club.players.reduce((s, p) => s + p.overall, 0) / Math.max(1, club.players.length));
  let slimSnap: Club | undefined;
  if (keepSnapshot) {
    slimSnap = structuredClone(club);
    slimSnap.youthSub18 = [];
    slimSnap.youthSub20 = [];
    delete slimSnap.tacticalMemory;
    delete slimSnap.sectorHistory;
    if (slimSnap.commerce) slimSnap.commerce.shirtMonths = [];
  }
  return {
    id: club.id,
    name: club.name,
    shortName: club.shortName,
    city: club.city,
    stateUf: club.stateUf ?? 'BR',
    country: club.country,
    stadium: club.stadium,
    primaryColor: club.primaryColor,
    secondaryColor: club.secondaryColor,
    badgeStyle: club.badgeStyle,
    customBadgeUrl: club.customBadgeUrl,
    division,
    reputation: club.reputation,
    budgetMillions: club.budgetMillions,
    strengthOvr: avgOvr,
    managerName: club.manager.name,
    managerStars: club.manager.stars,
    managerStyle: club.manager.style,
    formation: club.tactic.formation,
    dehydratedClub: slimSnap,
    snapshotYear: keepSnapshot ? snapshotYear : undefined,
  };
}

function seedToWorldClub(seed: SeedClubConfig, division: DivisionId): WorldClub {
  return {
    id: seed.id,
    name: seed.name,
    shortName: seed.shortName,
    city: seed.city,
    stateUf: seed.stateUf ?? 'BR',
    country: seed.country ?? 'Brasil',
    stadium: seed.stadium,
    primaryColor: seed.primaryColor,
    secondaryColor: seed.secondaryColor,
    badgeStyle: seed.badgeStyle,
    division,
    reputation: seed.reputation,
    budgetMillions: seed.budgetMillions,
    strengthOvr: Math.max(58, Math.min(84, Math.round(seed.reputation - 3))),
    managerName: seed.managerName,
    managerStars: seed.managerStars,
    managerStyle: seed.managerStyle,
    formation: seed.formation,
  };
}

/** Hydrates a WorldClub into a full playable Club (restoring snapshot if previously played in user's division!). */
export function hydrateWorldClub(wc: WorldClub, seedIndex: number, year: number): Club {
  const ageDelta = wc.snapshotYear ? Math.max(0, year - wc.snapshotYear) : 0;
  if (wc.dehydratedClub && ageDelta <= 2) {
    const restored = structuredClone(wc.dehydratedClub);
    restored.division = wc.division;
    restored.reputation = wc.reputation;
    restored.budgetMillions = wc.budgetMillions;
    if (ageDelta > 0) {
      for (const p of restored.players) {
        p.age = Math.min(37, p.age + ageDelta);
        p.stats = { jogos: 0, gols: 0, assistencias: 0, cartoesAmarelos: 0, cartoesVermelhos: 0, notaAcumulada: 0 };
      }
    }
    updateDefaultCoachPlan(restored);
    calibrateClubWagesOnRollover(restored, wc.division);
    return restored;
  }
  const customPlayers = wc.modPlayers?.length
    ? buildModSquad({ id: wc.id, reputation: wc.reputation, players: wc.modPlayers }, seedIndex)
    : undefined;
  const club = buildClubFromSeed(
    {
      id: wc.id,
      name: wc.name,
      shortName: wc.shortName,
      city: wc.city,
      stateUf: wc.stateUf,
      country: wc.country,
      division: wc.division,
      stadium: wc.stadium,
      primaryColor: wc.primaryColor,
      secondaryColor: wc.secondaryColor,
      badgeStyle: wc.badgeStyle,
      reputation: wc.reputation,
      budgetMillions: wc.budgetMillions,
      managerName: wc.managerName,
      managerNationality: 'Brasil',
      managerStars: wc.managerStars,
      managerStyle: wc.managerStyle,
      formation: wc.formation,
    },
    seedIndex,
    year,
    customPlayers
  );
  club.customBadgeUrl = wc.customBadgeUrl;
  initializeDivisionClubEconomy(club, wc.division);
  return club;
}

function packClubToWorldClub(
  mc: CommunityPackData['clubs'][number],
  division: DivisionId,
  idx: number
): WorldClub {
  const styles: Club['badgeStyle'][] = ['shield', 'stripes', 'diagonal', 'circle', 'chevron'];
  const formations: FormationId[] = ['4-3-3', '4-2-3-1', '3-5-2', '4-4-2', '3-4-3', '5-3-2'];
  const mgrStyles: ManagerProfile['style'][] = ['Posse de Bola', 'Gegenpress', 'Contra-Ataque', 'Equilibrado', 'Retranca Organizada'];
  const rep = Math.max(40, Math.min(95, mc.reputation || 70));
  const avgOvr = mc.players?.length
    ? Math.round(mc.players.reduce((s, p) => s + p.overall, 0) / mc.players.length)
    : Math.max(54, Math.min(86, Math.round(rep - 3)));
  const budget = typeof mc.budgetMillions === 'number' && Number.isFinite(mc.budgetMillions)
    ? mc.budgetMillions
    : Math.max(1, Math.round(15 + (rep - 60) * 2.2));
  return {
    id: mc.id,
    name: mc.name,
    shortName: mc.shortName.toUpperCase(),
    city: mc.city,
    stateUf: mc.stateUf ?? 'BR',
    country: mc.country?.trim() || 'Brasil',
    stadium: mc.stadium,
    primaryColor: mc.primaryColor,
    secondaryColor: mc.secondaryColor,
    badgeStyle: mc.badgeStyle ?? styles[idx % styles.length],
    customBadgeUrl: mc.customBadgeUrl,
    division,
    reputation: rep,
    budgetMillions: budget,
    strengthOvr: avgOvr,
    managerName: mc.managerName,
    managerStars: mc.managerStars,
    managerStyle: mgrStyles[idx % mgrStyles.length],
    formation: formations[idx % formations.length],
    modPlayers: mc.players,
  };
}

/** Returns selectable clubs for StartScreen when choosing Série A, B, or C (supports multi-division mods!). */
export function getDivisionPreviewClubs(division: DivisionId, customPack?: CommunityPackData | null): Club[] {
  if (customPack && packHasDivisions(customPack)) {
    const divClubs = getPackDivisionClubs(customPack, division);
    if (divClubs.length >= 4 && divClubs.length % 2 === 0) {
      const clubs = buildClubsFromCommunityPack(customPack, new Set(divClubs.map((c) => c.id)));
      for (const c of clubs) c.division = division;
      return clubs;
    }
  }
  return createClubsForDivision(division, 2026);
}

/** Creates the initial full WorldState (3 divisions + foreign clubs). Adapts cleanly to single-division & multi-division mods! */
export function createInitialWorldState(params: {
  activeClubs: Club[];
  userDivision: DivisionId;
  seasonYear: number;
  isCustomMod?: boolean;
  customPack?: CommunityPackData | null;
}): WorldState {
  const { activeClubs, userDivision, seasonYear, isCustomMod, customPack } = params;
  const multiDivMod = Boolean(customPack && packHasDivisions(customPack));
  // Small custom packs (< 12 clubs) run in clean single-division mode preserving mod rules (PDF p.15)
  const pyramidEnabled = multiDivMod || !isCustomMod || activeClubs.length >= 16;

  for (const c of activeClubs) c.division = userDivision;

  const buildDivList = (div: DivisionId): WorldClub[] => {
    if (userDivision === div) return activeClubs.map((c) => clubToWorldClub(c, div));
    if (customPack && multiDivMod) {
      const packDiv = getPackDivisionClubs(customPack, div);
      if (packDiv.length >= 4 && packDiv.length % 2 === 0) {
        return packDiv.map((mc, idx) => packClubToWorldClub(mc, div, idx));
      }
    }
    if (div === 'A') return createDefaultClubs().map((c) => clubToWorldClub(c, 'A'));
    if (div === 'B') return SERIE_B_SEEDS.map((s) => seedToWorldClub(s, 'B'));
    return SERIE_C_SEEDS.map((s) => seedToWorldClub(s, 'C'));
  };

  const makeDiv = (division: DivisionId, clubs: WorldClub[]): WorldDivisionState => ({
    division,
    clubs,
    standings: clubs.map((c) => emptyStanding(c.id)),
    roundsSimulated: 0,
  });

  return {
    pyramidEnabled,
    userDivision,
    divisions: {
      A: makeDiv('A', buildDivList('A')),
      B: makeDiv('B', buildDivList('B')),
      C: makeDiv('C', buildDivList('C')),
    },
    foreignClubs: createInitialForeignClubs(seasonYear, customPack),
    lastSeasonPromoted: {},
    lastSeasonRelegated: {},
  };
}

/** Builds full Club array for a chosen starting division (used in createNewGameSave when starting in Série B or C). */
export function createClubsForDivision(division: DivisionId, year: number): Club[] {
  if (division === 'A') {
    const clubs = createDefaultClubs();
    for (const c of clubs) c.division = 'A';
    return clubs;
  }
  const seeds = division === 'B' ? SERIE_B_SEEDS : SERIE_C_SEEDS;
  const clubs = seeds.map((s, idx) => {
    const c = buildClubFromSeed(s, idx + (division === 'B' ? 30 : 60), year);
    initializeDivisionClubEconomy(c, division);
    return c;
  });
  for (const c of clubs) {
    c.rivalClubIds = clubs.filter(o => o.id !== c.id && o.city === c.city).map(o => o.id);
    if (!c.rivalClubIds.length) {
      const peer = clubs.find(o => o.id !== c.id && Math.abs(o.reputation - c.reputation) <= 2);
      if (peer) c.rivalClubIds = [peer.id];
    }
  }
  return clubs;
}

function sortStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.won !== a.won) return b.won - a.won;
    const gdA = a.goalsFor - a.goalsAgainst;
    const gdB = b.goalsFor - b.goalsAgainst;
    if (gdB !== gdA) return gdB - gdA;
    return b.goalsFor - a.goalsFor;
  });
}

/** Fast deterministic round simulator for background divisions (< 1.5ms/round on mobile). */
export function simulateBackgroundDivisionsUpToRound(save: GameSave, targetRound: number, userStandings: StandingRow[]): void {
  const world = save.world;
  if (!world) return;

  // Sync user's active division table & club metadata
  const activeDiv = world.divisions[world.userDivision];
  activeDiv.standings = userStandings;
  activeDiv.roundsSimulated = targetRound;
  activeDiv.clubs = save.clubs.map(c => clubToWorldClub(c, world.userDivision));

  if (!world.pyramidEnabled) return;

  for (const divId of ['A', 'B', 'C'] as DivisionId[]) {
    if (divId === world.userDivision) continue;
    const div = world.divisions[divId];
    const n = div.clubs.length;
    const maxRounds = (n - 1) * 2;
    const goal = Math.min(targetRound, maxRounds);
    if (div.roundsSimulated >= goal) continue;

    const rowMap = new Map(div.standings.map(r => [r.clubId, r]));
    for (const c of div.clubs) {
      if (!rowMap.has(c.id)) {
        const r = emptyStanding(c.id);
        div.standings.push(r);
        rowMap.set(c.id, r);
      }
    }

    const ids = div.clubs.map(c => c.id);
    const clubMap = new Map(div.clubs.map(c => [c.id, c]));

    for (let r = div.roundsSimulated + 1; r <= goal; r++) {
      // Deterministic Berger round-robin pairing
      const leg = r <= n - 1 ? 0 : 1;
      const step = (r - 1) % (n - 1);
      const rot = ids.slice(1);
      const shift = (rot.length - (step % rot.length)) % rot.length;
      const ordered = [ids[0], ...rot.slice(shift), ...rot.slice(0, shift)];

      for (let i = 0; i < n / 2; i++) {
        const a = ordered[i];
        const b = ordered[n - 1 - i];
        const flip = ((step + i) % 2 === 1) !== (leg === 1);
        const homeId = flip ? b : a;
        const awayId = flip ? a : b;
        const home = clubMap.get(homeId)!;
        const away = clubMap.get(awayId)!;
        const hRow = rowMap.get(homeId)!;
        const aRow = rowMap.get(awayId)!;

        const seed = hashSeed(`${save.id}|bg|${save.seasonYear}|${divId}|${r}|${homeId}|${awayId}`);
        const u1 = (seed % 1000) / 1000;
        const u2 = ((seed >>> 10) % 1000) / 1000;
        const diff = (home.strengthOvr - away.strengthOvr) * 0.055 + 0.28;
        const hLam = Math.max(0.45, Math.min(2.6, 1.25 + diff * 0.65));
        const aLam = Math.max(0.35, Math.min(2.3, 1.05 - diff * 0.55));
        const poisson = (lam: number, u: number) => {
          let p = Math.exp(-lam);
          let cum = p;
          let k = 0;
          while (u > cum && k < 5) {
            k++;
            p = (p * lam) / k;
            cum += p;
          }
          return k;
        };
        const hg = poisson(hLam, u1);
        const ag = poisson(aLam, u2);

        hRow.played++;
        aRow.played++;
        hRow.goalsFor += hg;
        hRow.goalsAgainst += ag;
        aRow.goalsFor += ag;
        aRow.goalsAgainst += hg;
        if (hg > ag) {
          hRow.won++;
          hRow.points += 3;
          hRow.form = [...hRow.form, 'V'].slice(-5) as ('V' | 'E' | 'D')[];
          aRow.lost++;
          aRow.form = [...aRow.form, 'D'].slice(-5) as ('V' | 'E' | 'D')[];
        } else if (ag > hg) {
          aRow.won++;
          aRow.points += 3;
          aRow.form = [...aRow.form, 'V'].slice(-5) as ('V' | 'E' | 'D')[];
          hRow.lost++;
          hRow.form = [...hRow.form, 'D'].slice(-5) as ('V' | 'E' | 'D')[];
        } else {
          hRow.drawn++;
          aRow.drawn++;
          hRow.points += 1;
          aRow.points += 1;
          hRow.form = [...hRow.form, 'E'].slice(-5) as ('V' | 'E' | 'D')[];
          aRow.form = [...aRow.form, 'E'].slice(-5) as ('V' | 'E' | 'D')[];
        }
      }
    }

    div.standings = sortStandings(div.standings);
    div.roundsSimulated = goal;
    if (goal >= maxRounds) {
      div.lastChampionId = div.standings[0]?.clubId;
    }
  }
}

/**
 * Executes real 4-up / 4-down promotion & relegation across Série A ↔ B ↔ C at season rollover!
 * Preserves the user's club intact when promoted or relegated and updates save.clubs cleanly.
 */
export function applyDivisionPromotionRelegation(
  save: GameSave,
  finalUserStandings: StandingRow[]
): {
  userMovedFrom?: DivisionId;
  userMovedTo?: DivisionId;
  promotedNames: string[];
  relegatedNames: string[];
} {
  const world = save.world;
  if (!world || !world.pyramidEnabled) return { promotedNames: [], relegatedNames: [] };

  // Ensure background divisions finished all rounds before deciding promotion/relegation
  const maxBgRounds = Math.max(
    38,
    ...(['A', 'B', 'C'] as DivisionId[]).map((d) => Math.max(0, (world.divisions[d].clubs.length - 1) * 2))
  );
  simulateBackgroundDivisionsUpToRound(save, maxBgRounds, finalUserStandings);

  const oldUserDiv = world.userDivision;
  const activeClubMap = new Map(save.clubs.map(c => [c.id, c]));

  // Snapshot active division clubs with compact dehydrated Club so recently relegated clubs keep their real state!
  world.divisions[oldUserDiv].clubs = save.clubs.map(c => clubToWorldClub(c, oldUserDiv, true, save.seasonYear));

  const getRankedClubs = (divId: DivisionId): WorldClub[] => {
    const div = world.divisions[divId];
    const map = new Map(div.clubs.map(c => [c.id, c]));
    return sortStandings(div.standings)
      .map(r => map.get(r.clubId))
      .filter((c): c is WorldClub => Boolean(c));
  };

  const rankA = getRankedClubs('A');
  const rankB = getRankedClubs('B');
  const rankC = getRankedClubs('C');

  const nSwapAB = Math.min(4, Math.floor(Math.min(rankA.length, rankB.length) / 5));
  const nSwapBC = Math.min(4, Math.floor(Math.min(rankB.length, rankC.length) / 5));

  const downA = rankA.slice(-nSwapAB);
  const upB = rankB.slice(0, nSwapAB);
  const downB = rankB.slice(-nSwapBC);
  const upC = rankC.slice(0, nSwapBC);

  // Adjust reputations & budgets gently on promotion/relegation
  const tune = (wc: WorldClub, newDiv: DivisionId, deltaRep: number): WorldClub => {
    const scale = divisionFinanceScale(newDiv);
    const nextRep = Math.max(54, Math.min(93, wc.reputation + deltaRep));
    const nextStr = Math.max(56, Math.min(86, wc.strengthOvr + Math.sign(deltaRep) * 2));
    const bonusBudget = deltaRep > 0 ? 6 * scale : 0;
    return {
      ...wc,
      division: newDiv,
      reputation: nextRep,
      strengthOvr: nextStr,
      budgetMillions: Math.round((wc.budgetMillions + bonusBudget) * 100) / 100,
    };
  };

  const nextA = [
    ...rankA.slice(0, rankA.length - nSwapAB).map(c => ({ ...c, division: 'A' as DivisionId })),
    ...upB.map(c => tune(c, 'A', +3)),
  ];
  const nextB = [
    ...downA.map(c => tune(c, 'B', -3)),
    ...rankB.slice(nSwapAB, rankB.length - nSwapBC).map(c => ({ ...c, division: 'B' as DivisionId })),
    ...upC.map(c => tune(c, 'B', +3)),
  ];
  const nextC = [
    ...downB.map(c => tune(c, 'C', -2)),
    ...rankC.slice(nSwapBC).map(c => ({ ...c, division: 'C' as DivisionId })),
  ];

  // Determine user's new division
  let newUserDiv: DivisionId = oldUserDiv;
  if (nextA.some(c => c.id === save.userClubId)) newUserDiv = 'A';
  else if (nextB.some(c => c.id === save.userClubId)) newUserDiv = 'B';
  else if (nextC.some(c => c.id === save.userClubId)) newUserDiv = 'C';

  world.userDivision = newUserDiv;
  world.lastSeasonPromoted = { B: upB.map(c => c.name), C: upC.map(c => c.name) };
  world.lastSeasonRelegated = { A: downA.map(c => c.name), B: downB.map(c => c.name) };

  const resetDiv = (division: DivisionId, clubs: WorldClub[]): WorldDivisionState => ({
    division,
    clubs,
    standings: clubs.map(c => emptyStanding(c.id)),
    roundsSimulated: 0,
    lastChampionId: world.divisions[division].lastChampionId,
  });

  world.divisions = {
    A: resetDiv('A', nextA),
    B: resetDiv('B', nextB),
    C: resetDiv('C', nextC),
  };

  // Rebuild save.clubs for the user's new active division, preserving existing active clubs intact!
  const targetList = world.divisions[newUserDiv].clubs;
  const divOrder: Record<DivisionId, number> = { A: 1, B: 2, C: 3 };
  save.clubs = targetList.map((wc, idx) => {
    const existing = activeClubMap.get(wc.id);
    if (existing) {
      const prevDiv = existing.division ?? oldUserDiv;
      existing.division = newUserDiv;
      existing.reputation = wc.reputation;
      existing.budgetMillions = wc.budgetMillions;
      if (divOrder[newUserDiv] > divOrder[prevDiv]) {
        calibrateClubWagesOnRollover(existing, newUserDiv, 'relegated');
      }
      return existing;
    }
    return hydrateWorldClub(wc, idx + save.seasonYear * 7, save.seasonYear);
  });

  // Refresh regional rivalries in the active division
  for (const c of save.clubs) {
    const cityRivals = save.clubs.filter(o => o.id !== c.id && o.city === c.city).map(o => o.id);
    if (cityRivals.length) c.rivalClubIds = cityRivals;
  }

  // Strip heavy dehydratedClub snapshots from active division to keep save compact!
  world.divisions[newUserDiv].clubs = world.divisions[newUserDiv].clubs.map(c => ({ ...c, dehydratedClub: undefined }));
  // Keep only compact snapshots for at most 4 recently relegated clubs (<= 2 years old) in adjacent divisions
  for (const divId of ['A', 'B', 'C'] as DivisionId[]) {
    if (divId === newUserDiv) continue;
    let kept = 0;
    world.divisions[divId].clubs = world.divisions[divId].clubs.map(c => {
      const freshEnough = !c.snapshotYear || save.seasonYear - c.snapshotYear <= 2;
      if (c.dehydratedClub && freshEnough && kept < 2) {
        kept++;
        return c;
      }
      return { ...c, dehydratedClub: undefined, snapshotYear: undefined };
    });
  }

  // Update league name to match user's current division!
  if (save.activePackMeta.isOfficialDefault) {
    save.leagueName = DIVISION_META[newUserDiv].name;
  }

  if (newUserDiv !== oldUserDiv) {
    const promoted = (oldUserDiv === 'C' && newUserDiv === 'B') || (oldUserDiv === 'B' && newUserDiv === 'A');
    const userClub = save.clubs.find(c => c.id === save.userClubId);
    if (promoted && save.careerMemory && !save.careerMemory.reputationTags.includes('Acesso Histórico')) {
      save.careerMemory.reputationTags.push('Acesso Histórico');
    }
    save.socialPosts.unshift({
      id: `div-move-${save.seasonYear}-${newUserDiv}`,
      accountId: 'acc-globobola',
      dateLabel: String(save.seasonYear),
      headline: promoted
        ? `ACESSO CONFIRMADO! ${userClub?.name ?? 'Seu clube'} sobe para a ${DIVISION_META[newUserDiv].name}!`
        : `REBAIXAMENTO: ${userClub?.name ?? 'Seu clube'} disputará a ${DIVISION_META[newUserDiv].name} em ${save.seasonYear}`,
      body: promoted
        ? `Receitas de TV, patrocínio e bilheteria sobem de patamar na nova divisão!`
        : `Nova temporada exigirá ajuste financeiro e planejamento de elenco para retornar à elite.`,
      hashtags: [promoted ? '#Acesso' : '#Reconstrução'],
      likes: 3200,
      reposts: 620,
      replies: 290,
      isBreaking: true,
    });
  }

  return {
    userMovedFrom: newUserDiv !== oldUserDiv ? oldUserDiv : undefined,
    userMovedTo: newUserDiv !== oldUserDiv ? newUserDiv : undefined,
    promotedNames: newUserDiv === 'A' ? upB.map(c => c.name) : upC.map(c => c.name),
    relegatedNames: newUserDiv === 'A' ? downA.map(c => c.name) : downB.map(c => c.name),
  };
}
