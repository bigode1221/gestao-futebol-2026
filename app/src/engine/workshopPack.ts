import { isBadgeLink } from './badgeLinks';
import { validShirtNumber } from './shirtNumbers';
import { ROLES, validFootProfile } from './roles';
import type {
  Club, Player,
  CommunityPackData,
  FaceRegion,
  MacroPosition,
  PackConfederation,
  PackDivision,
  RoleId,
} from './types';

// Public Workshop accepts only this bounded data format, never scripts or executables.
export const WORKSHOP_MAX_BYTES = 20 * 1024 * 1024;
export const WORKSHOP_MAX_CLUBS = 250;
export const WORKSHOP_CATEGORIES = ['Elencos', 'Ligas', 'Temporadas históricas', 'Fictícios', 'Outros'] as const;
export type WorkshopCategory = typeof WORKSHOP_CATEGORIES[number];
const regions = ['brasil', 'cone_sul', 'europa_ocidental', 'leste_europeu', 'africa', 'asia'];
const positions = ['GOL', 'DEF', 'MEI', 'ATA'];
const validDivisions: PackDivision[] = ['A', 'B', 'C', 'D', 'SEM_DIVISAO'];
const validConfederations: PackConfederation[] = ['CONMEBOL', 'UEFA', 'CONCACAF', 'AFC', 'CAF', 'OFC'];
const validBadgeStyles: Club['badgeStyle'][] = ['shield', 'stripes', 'diagonal', 'circle', 'chevron'];

export const byteLength = (s: string) => new TextEncoder().encode(s).length;
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const plain = (v: unknown, max: number, min = 1): v is string =>
  typeof v === 'string' && v.trim().length >= min && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
const integer = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const finiteNum = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const color = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
export const validVersion = (v: unknown): v is string =>
  typeof v === 'string' && /^(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})$/.test(v);
const safeImage = (v: unknown): v is string =>
  typeof v === 'string' && v.length <= 65536 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
const reject = (msg: string): never => {
  throw new Error(msg);
};

export function normalizeWorkshopPack(input: unknown): CommunityPackData {
  if (!isRecord(input) || !isRecord(input.meta) || !Array.isArray(input.clubs)) {
    reject('JSON inválido: informe meta e clubs.');
  }
  const obj = input as { meta: Record<string, unknown>; clubs: unknown[] };
  if (byteLength(JSON.stringify(obj)) > WORKSHOP_MAX_BYTES) {
    reject('O mod excede 20 MiB no Workshop online. Reduza as imagens.');
  }
  const m = obj.meta;
  if (!plain(m.name, 80) || !plain(m.author, 40) || !plain(m.description, 1500, 10) || !plain(m.leagueName, 80) || !validVersion(m.version)) {
    reject('Preencha nome, autor, descrição (10–1500), liga e versão X.Y.Z.');
  }
  if (obj.clubs.length < 4 || obj.clubs.length > WORKSHOP_MAX_CLUBS || obj.clubs.length % 2) {
    reject(`O Workshop aceita entre 4 e ${WORKSHOP_MAX_CLUBS} clubes, em número par.`);
  }

  const seen = new Set<string>();
  const clubs: CommunityPackData['clubs'] = obj.clubs.map((value, i) => {
    if (!isRecord(value)) return reject(`Clube ${i + 1}: formato inválido.`);
    const c = value;
    if (!plain(c.id, 80) || !/^[a-zA-Z0-9_-]+$/.test(c.id) || seen.has(c.id)) {
      return reject(`Clube ${i + 1}: ID inválido ou repetido.`);
    }
    seen.add(c.id);
    if (
      !plain(c.name, 80) ||
      !plain(c.shortName, 6) ||
      !plain(c.city, 80) ||
      !plain(c.stadium, 100) ||
      !plain(c.managerName, 80) ||
      !color(c.primaryColor) ||
      !color(c.secondaryColor) ||
      !integer(c.reputation, 40, 95) ||
      !integer(c.managerStars, 1, 5)
    ) {
      return reject(
        `Clube ${i + 1}: confira nome, sigla, cidade, estádio, técnico, cores #RRGGBB, reputação 40–95 e estrelas 1–5.`
      );
    }
    if (c.customBadgeUrl != null && !safeImage(c.customBadgeUrl) && !isBadgeLink(c.customBadgeUrl)) {
      return reject(
        `Clube ${i + 1}: escudos online precisam ser PNG/JPEG/WebP embutidos (até 64 KiB em Base64) ou links HTTPS públicos de até 2048 caracteres.`
      );
    }

    const club: CommunityPackData['clubs'][number] = {
      id: c.id,
      name: c.name.trim(),
      shortName: c.shortName.trim(),
      city: c.city.trim(),
      stadium: c.stadium.trim(),
      managerName: c.managerName.trim(),
      primaryColor: c.primaryColor,
      secondaryColor: c.secondaryColor,
      reputation: c.reputation,
      managerStars: c.managerStars as 1 | 2 | 3 | 4 | 5,
    };

    if (typeof c.stateUf === 'string' && /^[A-Za-z]{2}$/.test(c.stateUf.trim())) {
      club.stateUf = c.stateUf.trim().toUpperCase();
    }
    if (plain(c.country, 60)) {
      club.country = c.country.trim();
    }
    if (typeof c.confederation === 'string' && validConfederations.includes(c.confederation as PackConfederation)) {
      club.confederation = c.confederation as PackConfederation;
    }
    if (typeof c.division === 'string' && validDivisions.includes(c.division as PackDivision)) {
      club.division = c.division as PackDivision;
    }
    if (typeof c.badgeStyle === 'string' && validBadgeStyles.includes(c.badgeStyle as Club['badgeStyle'])) {
      club.badgeStyle = c.badgeStyle as Club['badgeStyle'];
    }
    if (integer(c.rankingPoints, 100, 30000)) {
      club.rankingPoints = c.rankingPoints;
    }
    if (finiteNum(c.budgetMillions, 0.2, 1500)) {
      club.budgetMillions = Math.round(c.budgetMillions * 10) / 10;
    }
    if (integer(c.ticketPrice, 10, 300)) {
      club.ticketPrice = c.ticketPrice;
    }
    if (plain(c.presidentName, 80)) {
      club.presidentName = c.presidentName.trim();
    }
    if (Array.isArray(c.rivalClubIds)) {
      const cleanRivals = c.rivalClubIds
        .filter((r): r is string => typeof r === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(r))
        .slice(0, 6);
      if (cleanRivals.length > 0) club.rivalClubIds = cleanRivals;
    }
    if (safeImage(c.customBadgeUrl) || isBadgeLink(c.customBadgeUrl)) {
      club.customBadgeUrl = c.customBadgeUrl;
    }

    if (c.players != null) {
      if (!Array.isArray(c.players) || c.players.length > 32) {
        return reject(`Clube ${i + 1}: máximo de 32 atletas personalizados.`);
      }
      if (c.players.length > 0 && c.players.length < 11) {
        return reject(`Clube ${i + 1}: envie 11 a 32 atletas ou deixe a lista vazia (elenco gerado pelo jogo).`);
      }
      club.players = c.players.map((v, j) => {
        if (!isRecord(v)) return reject(`Clube ${i + 1}, atleta ${j + 1}: inválido.`);
        if (
          !plain(v.name, 80) ||
          !plain(v.nationality, 60) ||
          !integer(v.age, 15, 50) ||
          !integer(v.overall, 35, 99) ||
          !positions.includes(String(v.macroPosition))
        ) {
          return reject(`Clube ${i + 1}, atleta ${j + 1}: confira nome, nacionalidade, idade 15–50, OVR 35–99 e setor.`);
        }
        if ((v.marketValue != null && !finiteNum(v.marketValue, 0.01, 3000)) || (v.passe != null && !integer(v.passe, 1, 20))) {
          return reject('Valor de mercado ou passe inválido.');
        }
        if (v.region != null && !regions.includes(String(v.region))) {
          return reject(`Clube ${i + 1}, atleta ${j + 1}: região inválida.`);
        }
        if (
          v.naturalRole != null &&
          (typeof v.naturalRole !== 'string' ||
            !Object.prototype.hasOwnProperty.call(ROLES, v.naturalRole) ||
            ROLES[v.naturalRole as RoleId].macroPosition !== v.macroPosition)
        ) {
          return reject(`Clube ${i + 1}, atleta ${j + 1}: função incompatível com o setor.`);
        }
        if (!validFootProfile(v)) return reject(`Clube ${i+1}, atleta ${j+1}. Confira o pé preferido, o pé fraco e o lado habitual.`);
        if (v.customPhotoUrl != null && !safeImage(v.customPhotoUrl)) {
          return reject(`Clube ${i + 1}, atleta ${j + 1}: foto precisa ser PNG/JPEG/WebP embutido, sem URL externa.`);
        }
        return {
          ...(v.preferredFoot ? {preferredFoot:v.preferredFoot as Player['preferredFoot']} : {}),
          ...(v.weakFoot ? {weakFoot:v.weakFoot as number} : {}),
          ...(v.preferredSide ? {preferredSide:v.preferredSide as Player['preferredSide']} : {}),
          name: v.name.trim(),
          nationality: v.nationality.trim(),
          age: v.age,
          overall: v.overall,
          ...(finiteNum(v.marketValue, 0.01, 3000) ? { marketValue: v.marketValue } : {}),
          ...(integer(v.passe, 1, 20) ? { passe: v.passe } : {}),
          macroPosition: v.macroPosition as MacroPosition,
          ...(validShirtNumber(v.shirtNumber) ? { shirtNumber: v.shirtNumber } : {}),
          ...(v.region ? { region: v.region as FaceRegion } : {}),
          ...(v.naturalRole ? { naturalRole: v.naturalRole as RoleId } : {}),
          ...(safeImage(v.customPhotoUrl) ? { customPhotoUrl: v.customPhotoUrl } : {}),
        };
      });
    }
    return club;
  });

  return {
    meta: {
      id: plain(m.id, 100) ? m.id : 'workshop-draft',
      name: String(m.name).trim(),
      author: String(m.author).trim(),
      description: String(m.description).trim(),
      leagueName: String(m.leagueName).trim(),
      version: String(m.version),
      clubCount: clubs.length,
      sourceLabel: 'Workshop da Comunidade',
    },
    clubs,
  };
}

// Authentic 16x16 raster PNG examples (<= 200 bytes) so creators see the exact embedded Base64 format accepted online.
export const EXAMPLE_BADGE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAPUlEQVR4nGNgoBb48evPf1IwVgMEdjZiYH5xLQw8asDwNQCXIURrxmUISZqxGUKyZmRD8KZ9UgwhSzOxAAD6DU0w+Lb8uQAAAABJRU5ErkJggg==';
export const EXAMPLE_PHOTO_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAPElEQVR4nGPgF9f6TwlmGLwGyElLoGCSDEDXjM8QDAMebOrCi4eAAfgMISkWiNFM3XQgsLORJDxqAMIAAC6DxspnkHYtAAAAAElFTkSuQmCC';

export function createWorkshopCreatorTemplate(): CommunityPackData {
  const samplePlayers: NonNullable<CommunityPackData['clubs'][number]['players']> = [
    { name: 'Lucas Mendes', age: 29, nationality: 'Brasil', region: 'brasil', macroPosition: 'GOL', naturalRole: 'gk_classic', shirtNumber: 1, overall: 78, customPhotoUrl: EXAMPLE_PHOTO_PNG },
    { name: 'Diego Alencar', age: 24, nationality: 'Brasil', region: 'brasil', macroPosition: 'GOL', naturalRole: 'gk_sweeper', shirtNumber: 12, overall: 74 },
    { name: 'Rodrigo Bastos', age: 30, nationality: 'Brasil', region: 'brasil', macroPosition: 'DEF', naturalRole: 'cb_classic', shirtNumber: 3, overall: 77 },
    { name: 'Mateo Rojas', age: 28, nationality: 'Argentina', region: 'cone_sul', macroPosition: 'DEF', naturalRole: 'cb_stopper', shirtNumber: 4, overall: 79 },
    { name: 'Henrique Prado', age: 25, nationality: 'Brasil', region: 'brasil', macroPosition: 'DEF', naturalRole: 'cb_ball_playing', shirtNumber: 14, overall: 77 },
    { name: 'Diogo Ferreira', age: 26, nationality: 'Portugal', region: 'europa_ocidental', macroPosition: 'DEF', naturalRole: 'fb_classic', shirtNumber: 2, overall: 76 },
    { name: 'Caio Ribeiro', age: 23, nationality: 'Brasil', region: 'brasil', macroPosition: 'DEF', naturalRole: 'wb_attack', shirtNumber: 6, overall: 76 },
    { name: 'Tomasz Kowalski', age: 27, nationality: 'Polônia', region: 'leste_europeu', macroPosition: 'DEF', naturalRole: 'ifb_inverted', shirtNumber: 16, overall: 75 },
    { name: 'Samuel Diallo', age: 26, nationality: 'Senegal', region: 'africa', macroPosition: 'MEI', naturalRole: 'dm_destroyer', shirtNumber: 5, overall: 78 },
    { name: 'Nicolás Aguirre', age: 29, nationality: 'Uruguai', region: 'cone_sul', macroPosition: 'MEI', naturalRole: 'dm_regista', shirtNumber: 8, overall: 79 },
    { name: 'Gabriel Costa', age: 24, nationality: 'Brasil', region: 'brasil', macroPosition: 'MEI', naturalRole: 'cm_box_to_box', shirtNumber: 15, overall: 77 },
    { name: 'Kenji Takahashi', age: 25, nationality: 'Japão', region: 'asia', macroPosition: 'MEI', naturalRole: 'am_playmaker', shirtNumber: 10, overall: 80 },
    { name: 'Luka Petrovic', age: 22, nationality: 'Sérvia', region: 'leste_europeu', macroPosition: 'MEI', naturalRole: 'cm_mezzala', shirtNumber: 18, overall: 75 },
    { name: 'Rafael Duarte', age: 28, nationality: 'Brasil', region: 'brasil', macroPosition: 'ATA', naturalRole: 'st_target', shirtNumber: 9, overall: 79 },
    { name: 'Santiago Vega', age: 24, nationality: 'Argentina', region: 'cone_sul', macroPosition: 'ATA', naturalRole: 'st_false9', shirtNumber: 19, overall: 78 },
    { name: 'André Cardoso', age: 21, nationality: 'Portugal', region: 'europa_ocidental', macroPosition: 'ATA', naturalRole: 'st_pressing', shirtNumber: 20, overall: 76 },
    { name: 'Kofi Mensah', age: 23, nationality: 'Gana', region: 'africa', macroPosition: 'ATA', naturalRole: 'wg_classic', shirtNumber: 7, overall: 76 },
    { name: 'Vitor Nogueira', age: 22, nationality: 'Brasil', region: 'brasil', macroPosition: 'ATA', naturalRole: 'wg_inverted', shirtNumber: 11, overall: 80 },
  ];

  return {
    meta: {
      id: 'brasil-piramide-modelo-v19',
      name: 'Modelo Completo — Pirâmide Brasil & Continentais',
      author: 'Seu Apelido',
      version: '1.0.0',
      leagueName: 'Brasileirão Pirâmide Completa',
      clubCount: 6,
      description:
        'Modelo completo com todos os campos suportados no Workshop: divisões brasileiras (A, B, C, D e SEM_DIVISAO), estado (stateUf), clubes estrangeiros (country + confederation para competições continentais), estilo de escudo, orçamento, presidente, rivais, escudo/foto Base64 ou HTTPS, número de camisa, 18 funções táticas e 6 regiões.',
      sourceLabel: 'Modelo Oficial do Workshop',
    },
    clubs: [
      {
        id: 'clube-alviverde-sp',
        name: 'Esmeralda Paulista FC (Exemplo Série A)',
        shortName: 'ESM',
        city: 'São Paulo',
        stateUf: 'SP',
        country: 'Brasil',
        confederation: 'CONMEBOL',
        division: 'A',
        stadium: 'Arena Esmeralda',
        primaryColor: '#10B981',
        secondaryColor: '#0F172A',
        badgeStyle: 'shield',
        reputation: 86,
        rankingPoints: 14800,
        budgetMillions: 62.5,
        ticketPrice: 95,
        presidentName: 'Roberto Silveira',
        rivalClubIds: ['clube-alvinegro-sp', 'clube-soberano-sp'],
        managerName: 'Marcos Silveira',
        managerStars: 5,
        customBadgeUrl: EXAMPLE_BADGE_PNG,
        players: samplePlayers,
      },
      {
        id: 'br-b-coritiba',
        name: 'Aurora Carioca SC (Exemplo Série B)',
        shortName: 'AUR',
        city: 'Rio de Janeiro',
        stateUf: 'RJ',
        country: 'Brasil',
        confederation: 'CONMEBOL',
        division: 'B',
        stadium: 'Estádio da Aurora',
        primaryColor: '#2563EB',
        secondaryColor: '#F8FAFC',
        badgeStyle: 'stripes',
        reputation: 73,
        rankingPoints: 7600,
        budgetMillions: 18.0,
        ticketPrice: 55,
        presidentName: 'Henrique Paiva',
        managerName: 'Eduardo Tavares',
        managerStars: 3,
      },
      {
        id: 'br-c-caxias',
        name: 'Serra Sulista EC (Exemplo Série C)',
        shortName: 'SER',
        city: 'Caxias do Sul',
        stateUf: 'RS',
        country: 'Brasil',
        confederation: 'CONMEBOL',
        division: 'C',
        stadium: 'Estádio da Serra',
        primaryColor: '#881337',
        secondaryColor: '#38BDF8',
        badgeStyle: 'diagonal',
        reputation: 63,
        rankingPoints: 4200,
        budgetMillions: 5.5,
        ticketPrice: 38,
        managerName: 'Paulo Nogueira',
        managerStars: 3,
      },
      {
        id: 'br-d-mg-1',
        name: 'Triângulo Mineiro AC (Exemplo Série D)',
        shortName: 'TRI',
        city: 'Uberlândia',
        stateUf: 'MG',
        country: 'Brasil',
        confederation: 'CONMEBOL',
        division: 'D',
        stadium: 'Arena do Cerrado',
        primaryColor: '#F59E0B',
        secondaryColor: '#1E293B',
        badgeStyle: 'chevron',
        reputation: 54,
        rankingPoints: 2100,
        budgetMillions: 2.0,
        ticketPrice: 25,
        managerName: 'Jair Nogueira',
        managerStars: 2,
      },
      {
        id: 'br-s-ba-1',
        name: 'Sertão Baiano FC (Exemplo Sem Divisão)',
        shortName: 'SBA',
        city: 'Feira de Santana',
        stateUf: 'BA',
        country: 'Brasil',
        confederation: 'CONMEBOL',
        division: 'SEM_DIVISAO',
        stadium: 'Estádio do Sertão',
        primaryColor: '#DC2626',
        secondaryColor: '#FFFFFF',
        badgeStyle: 'circle',
        reputation: 48,
        rankingPoints: 950,
        managerName: 'Cláudio Barreto',
        managerStars: 2,
      },
      {
        id: 'intl-conmebol-1',
        name: 'Atlético del Plata (Exemplo Continental / CONMEBOL)',
        shortName: 'ADP',
        city: 'Buenos Aires',
        stateUf: 'AR',
        country: 'Argentina',
        confederation: 'CONMEBOL',
        division: 'SEM_DIVISAO',
        stadium: 'Estádio Monumental del Sur',
        primaryColor: '#DC2626',
        secondaryColor: '#FFFFFF',
        badgeStyle: 'diagonal',
        reputation: 84,
        rankingPoints: 9600,
        managerName: 'Martín Gallardo',
        managerStars: 5,
      },
    ],
  };
}

export const WORKSHOP_ROLES_BY_SECTOR: Record<MacroPosition, { id: RoleId; name: string }[]> = {
  GOL: Object.values(ROLES).filter((r) => r.macroPosition === 'GOL').map((r) => ({ id: r.id, name: r.name })),
  DEF: Object.values(ROLES).filter((r) => r.macroPosition === 'DEF').map((r) => ({ id: r.id, name: r.name })),
  MEI: Object.values(ROLES).filter((r) => r.macroPosition === 'MEI').map((r) => ({ id: r.id, name: r.name })),
  ATA: Object.values(ROLES).filter((r) => r.macroPosition === 'ATA').map((r) => ({ id: r.id, name: r.name })),
};

export function buildWorkshopCreatorGuide(): string {
  const roleLines = (['GOL', 'DEF', 'MEI', 'ATA'] as const)
    .map((pos) => `${pos}: ${WORKSHOP_ROLES_BY_SECTOR[pos].map((r) => `${r.id} (${r.name})`).join(', ')}`)
    .join('\n');

  return [
    'GUIA DO CRIADOR DE MODS — GESTÃO DE FUTEBOL 26 (PIRÂMIDE BRASIL + CONTINENTAIS)',
    '==============================================================================',
    '',
    '1. REGRAS GERAIS DO ARQUIVO (.json)',
    `- Tamanho máximo no Workshop online: 20 MiB (também na importação local).`,
    `- Quantidade de clubes: entre 4 e ${WORKSHOP_MAX_CLUBS} clubes, SEMPRE em número par (ex.: 6, 20, 40, 60, 136, 208).`,
    '- Versão (meta.version): formato X.Y.Z sem zero à esquerda (ex.: 1.0.0, 2.1.0).',
    '- Campos raiz permitidos: somente "meta" e "clubs".',
    '- IDs dos clubes (clubs[].id): únicos, apenas letras, números, hífen ou underline (^[a-zA-Z0-9_-]+$).',
    '',
    '2. COMO O JOGO INTEGRA SEU MOD',
    '- Se o mod NÃO informar "division": todos os clubes disputam a liga principal do pacote.',
    '- Se o mod informar "division" ("A", "B", "C") e clubes estrangeiros ("country" != "Brasil"): o jogo organiza automaticamente as Séries A, B e C com acesso/rebaixamento e integra os clubes sul-americanos às competições continentais!',
    '',
    '3. TODOS OS CAMPOS DE CADA CLUBE (clubs[])',
    '- Obrigatórios:',
    '  * id (até 80), name (até 80), shortName (até 6), city (até 80), stadium (até 100), managerName (até 80)',
    '  * primaryColor e secondaryColor: hexadecimal #RRGGBB (ex.: "#10B981", "#FFFFFF")',
    '  * reputation: inteiro 40 a 95',
    '  * managerStars: inteiro 1 a 5',
    '- Opcionais:',
    '  * stateUf, country, confederation ("CONMEBOL"|"UEFA"|"CONCACAF"|"AFC"|"CAF"|"OFC"), division ("A"|"B"|"C"|"D"|"SEM_DIVISAO")',
    '  * badgeStyle ("shield"|"stripes"|"diagonal"|"circle"|"chevron"), rankingPoints (100–30000), budgetMillions (0.2–1500), ticketPrice (10–300)',
    '  * presidentName, rivalClubIds (até 6 IDs)',
    '  * customBadgeUrl: link HTTPS público ou Base64 PNG/JPEG/WebP (até 64 KiB)',
    '  * players: omita ou deixe [] para o jogo gerar elenco calibrado à divisão, OU informe de 11 a 32 atletas.',
    '',
    '4. TODOS OS CAMPOS DE CADA ATLETA (clubs[].players[])',
    '- name (até 80), nationality (até 60), age (inteiro 15 a 50), overall (inteiro 35 a 99)',
    '- macroPosition: "GOL", "DEF", "MEI" ou "ATA"',
    '- preferredFoot opcional (Direito, Esquerdo ou Ambidestro)',
    '- weakFoot opcional (domínio do pé fraco, inteiro de 1 a 20)',
    '- preferredSide opcional (Centro, Esquerda, Direita ou Ambos)',
    '- naturalRole (OPCIONAL, mas DEVE pertencer ao mesmo macroPosition!)',
    '- shirtNumber (OPCIONAL): número fixo da camisa (1 a 99)',
    '- region (OPCIONAL): "brasil", "cone_sul", "europa_ocidental", "leste_europeu", "africa", "asia"',
    '- passe (1 a 20) e marketValue (milhões de reais, 0.01 a 3000) opcionais.',
    '- customPhotoUrl (OPCIONAL): foto Base64 PNG/JPEG/WebP (até 64 KiB). Sem URL externa nem SVG.',
    '',
    '5. TODAS AS 18 FUNÇÕES TÁTICAS VÁLIDAS (naturalRole)',
    roleLines,
  ].join('\n');
}
