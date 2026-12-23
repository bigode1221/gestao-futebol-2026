import { validShirtNumber } from './shirtNumbers';
import { ROLES, validFootProfile } from './roles';
import type { CommunityPackData, FaceRegion, MacroPosition, RoleId, Player } from './types';

// Public Workshop accepts only this bounded data format, never scripts or executables.
export const WORKSHOP_MAX_BYTES = 512 * 1024;
export const WORKSHOP_MAX_CLUBS = 40;
export const WORKSHOP_CATEGORIES = ['Elencos', 'Ligas', 'Temporadas históricas', 'Fictícios', 'Outros'] as const;
export type WorkshopCategory = typeof WORKSHOP_CATEGORIES[number];
const regions = ['brasil','cone_sul','europa_ocidental','leste_europeu','africa','asia'];
const positions = ['GOL','DEF','MEI','ATA'];
export const byteLength = (s: string) => new TextEncoder().encode(s).length;
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const plain = (v: unknown, max: number, min = 1): v is string => typeof v === 'string' && v.trim().length >= min && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
const integer = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const color = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
export const validVersion = (v: unknown): v is string => typeof v === 'string' && /^(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})$/.test(v);
const safeImage = (v: unknown): v is string => typeof v === 'string' && v.length <= 65536 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
const reject = (msg: string): never => { throw new Error(msg); };

export function normalizeWorkshopPack(input: unknown): CommunityPackData {
  if (!isRecord(input) || !isRecord(input.meta) || !Array.isArray(input.clubs)) reject('JSON inválido: informe meta e clubs.');
  const obj = input as {meta: Record<string,unknown>; clubs: unknown[]};
  if (byteLength(JSON.stringify(obj)) > WORKSHOP_MAX_BYTES) reject('O mod excede 512 KiB. Reduza as imagens e o arquivo.');
  const m = obj.meta;
  if (!plain(m.name,80) || !plain(m.author,40) || !plain(m.description,1500,10) || !plain(m.leagueName,80) || !validVersion(m.version)) reject('Preencha nome, autor, descrição (10–1500), liga e versão X.Y.Z.');
  if (obj.clubs.length < 4 || obj.clubs.length > WORKSHOP_MAX_CLUBS || obj.clubs.length % 2) reject('O Workshop aceita entre 4 e 40 clubes, em número par.');
  const seen = new Set<string>();
  const clubs: CommunityPackData['clubs'] = obj.clubs.map((value,i) => {
    if (!isRecord(value)) return reject(`Clube ${i+1}: formato inválido.`);
    const c = value;
    if (!plain(c.id,80) || !/^[a-zA-Z0-9_-]+$/.test(c.id) || seen.has(c.id)) return reject(`Clube ${i+1}: ID inválido ou repetido.`);
    seen.add(c.id);
    if (!plain(c.name,80) || !plain(c.shortName,6) || !plain(c.city,80) || !plain(c.stadium,100) || !plain(c.managerName,80) || !color(c.primaryColor) || !color(c.secondaryColor) || !integer(c.reputation,50,95) || !integer(c.managerStars,1,5)) return reject(`Clube ${i+1}: confira nome, sigla, cidade, estádio, técnico, cores #RRGGBB, reputação 50–95 e estrelas 1–5.`);
    if (c.customBadgeUrl != null && !safeImage(c.customBadgeUrl)) return reject(`Clube ${i+1}: escudos online precisam ser PNG/JPEG/WebP embutidos (até 64 KiB em Base64); URLs externas não são aceitas no Workshop.`);
    const club: CommunityPackData['clubs'][number] = {id:c.id,name:c.name.trim(),shortName:c.shortName.trim(),city:c.city.trim(),stadium:c.stadium.trim(),managerName:c.managerName.trim(),primaryColor:c.primaryColor,secondaryColor:c.secondaryColor,reputation:c.reputation,managerStars:c.managerStars as 1|2|3|4|5};
    if (safeImage(c.customBadgeUrl)) club.customBadgeUrl=c.customBadgeUrl;
    if (c.players != null) {
      if (!Array.isArray(c.players) || c.players.length > 22) return reject(`Clube ${i+1}: máximo de 22 atletas personalizados.`);
      if (c.players.length > 0 && c.players.length < 11) return reject(`Clube ${i+1}: envie 11 a 22 atletas ou deixe a lista vazia (elenco gerado pelo jogo).`);
      club.players = c.players.map((v,j) => {
        if (!isRecord(v)) return reject(`Clube ${i+1}, atleta ${j+1}: inválido.`);
        if (!plain(v.name,80) || !plain(v.nationality,60) || !integer(v.age,15,50) || !integer(v.overall,35,99) || !positions.includes(String(v.macroPosition))) return reject(`Clube ${i+1}, atleta ${j+1}: confira nome, nacionalidade, idade 15–50, OVR 35–99 e setor.`);
        if (v.region != null && !regions.includes(String(v.region))) return reject(`Clube ${i+1}, atleta ${j+1}: região inválida.`);
        if (v.naturalRole != null && (typeof v.naturalRole !== 'string' || !Object.prototype.hasOwnProperty.call(ROLES,v.naturalRole) || ROLES[v.naturalRole as RoleId].macroPosition !== v.macroPosition)) return reject(`Clube ${i+1}, atleta ${j+1}: função incompatível com o setor.`);
        if (!validFootProfile(v)) return reject(`Clube ${i+1}, atleta ${j+1}: confira o pé preferido, o pé fraco (1 a 20) e o lado habitual.`);
        if (v.customPhotoUrl != null && !safeImage(v.customPhotoUrl)) return reject(`Clube ${i+1}, atleta ${j+1}: foto precisa ser PNG/JPEG/WebP embutido, sem URL externa.`);
        return {
          ...(v.preferredFoot ? {preferredFoot:v.preferredFoot as Player['preferredFoot']} : {}),
          ...(v.weakFoot ? {weakFoot:v.weakFoot as number} : {}),
          ...(v.preferredSide ? {preferredSide:v.preferredSide as Player['preferredSide']} : {}),
          name:v.name.trim(),nationality:v.nationality.trim(),age:v.age,overall:v.overall,macroPosition:v.macroPosition as MacroPosition,...(validShirtNumber(v.shirtNumber)?{shirtNumber:v.shirtNumber}:{}),...(v.region?{region:v.region as FaceRegion}:{}),...(v.naturalRole?{naturalRole:v.naturalRole as RoleId}:{}),...(safeImage(v.customPhotoUrl)?{customPhotoUrl:v.customPhotoUrl}:{})};
      });
    }
    return club;
  });
  return {meta:{id:plain(m.id,100)?m.id:'workshop-draft',name:String(m.name).trim(),author:String(m.author).trim(),description:String(m.description).trim(),leagueName:String(m.leagueName).trim(),version:String(m.version),clubCount:clubs.length,sourceLabel:'Workshop da Comunidade'},clubs};
}

// Authentic 16x16 raster PNG examples (<= 200 bytes) so creators see the exact embedded Base64 format accepted online.
export const EXAMPLE_BADGE_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAPUlEQVR4nGNgoBb48evPf1IwVgMEdjZiYH5xLQw8asDwNQCXIURrxmUISZqxGUKyZmRD8KZ9UgwhSzOxAAD6DU0w+Lb8uQAAAABJRU5ErkJggg==';
export const EXAMPLE_PHOTO_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAPElEQVR4nGPgF9f6TwlmGLwGyElLoGCSDEDXjM8QDAMebOrCi4eAAfgMISkWiNFM3XQgsLORJDxqAMIAAC6DxspnkHYtAAAAAElFTkSuQmCC';

export function createWorkshopCreatorTemplate(): CommunityPackData {
  const samplePlayers: NonNullable<CommunityPackData['clubs'][number]['players']> = [
    { name: 'Lucas Mendes', age: 29, nationality: 'Brasil', region: 'brasil', macroPosition: 'GOL', naturalRole: 'gk_classic', overall: 77, customPhotoUrl: EXAMPLE_PHOTO_PNG },
    { name: 'Diego Alencar', age: 24, nationality: 'Brasil', region: 'brasil', macroPosition: 'GOL', naturalRole: 'gk_sweeper', overall: 74 },
    { name: 'Rodrigo Bastos', age: 30, nationality: 'Brasil', region: 'brasil', macroPosition: 'DEF', naturalRole: 'cb_classic', overall: 76 },
    { name: 'Mateo Rojas', age: 28, nationality: 'Argentina', region: 'cone_sul', macroPosition: 'DEF', naturalRole: 'cb_stopper', overall: 78 },
    { name: 'Henrique Prado', age: 25, nationality: 'Brasil', region: 'brasil', macroPosition: 'DEF', naturalRole: 'cb_ball_playing', overall: 77 },
    { name: 'Diogo Ferreira', age: 26, nationality: 'Portugal', region: 'europa_ocidental', macroPosition: 'DEF', naturalRole: 'fb_classic', overall: 75 },
    { name: 'Caio Ribeiro', age: 23, nationality: 'Brasil', region: 'brasil', macroPosition: 'DEF', naturalRole: 'wb_attack', overall: 76 },
    { name: 'Tomasz Kowalski', age: 27, nationality: 'Polônia', region: 'leste_europeu', macroPosition: 'DEF', naturalRole: 'ifb_inverted', overall: 75 },
    { name: 'Samuel Diallo', age: 26, nationality: 'Senegal', region: 'africa', macroPosition: 'MEI', naturalRole: 'dm_destroyer', overall: 77 },
    { name: 'Nicolás Aguirre', age: 29, nationality: 'Uruguai', region: 'cone_sul', macroPosition: 'MEI', naturalRole: 'dm_regista', overall: 78 },
    { name: 'Gabriel Costa', age: 24, nationality: 'Brasil', region: 'brasil', macroPosition: 'MEI', naturalRole: 'cm_box_to_box', overall: 76 },
    { name: 'Kenji Takahashi', age: 25, nationality: 'Japão', region: 'asia', macroPosition: 'MEI', naturalRole: 'am_playmaker', overall: 79 },
    { name: 'Luka Petrovic', age: 22, nationality: 'Sérvia', region: 'leste_europeu', macroPosition: 'MEI', naturalRole: 'cm_mezzala', overall: 75 },
    { name: 'Rafael Duarte', age: 28, nationality: 'Brasil', region: 'brasil', macroPosition: 'ATA', naturalRole: 'st_target', overall: 78 },
    { name: 'Santiago Vega', age: 24, nationality: 'Argentina', region: 'cone_sul', macroPosition: 'ATA', naturalRole: 'st_false9', overall: 77 },
    { name: 'André Cardoso', age: 21, nationality: 'Portugal', region: 'europa_ocidental', macroPosition: 'ATA', naturalRole: 'st_pressing', overall: 76 },
    { name: 'Kofi Mensah', age: 23, nationality: 'Gana', region: 'africa', macroPosition: 'ATA', naturalRole: 'wg_classic', overall: 75 },
    { name: 'Vitor Nogueira', age: 22, nationality: 'Brasil', region: 'brasil', macroPosition: 'ATA', naturalRole: 'wg_inverted', overall: 79 },
  ];

  return {
    meta: {
      id: 'minha-liga-modelo-v1',
      name: 'Modelo Completo — Minha Liga 2027',
      author: 'Seu Apelido',
      version: '1.0.0',
      leagueName: 'Liga Modelo da Comunidade',
      clubCount: 4,
      description: 'Modelo pronto para editar no Workshop. Clube 1 traz exemplo de escudo Base64 (customBadgeUrl), foto Base64 (customPhotoUrl), todas as 18 funções táticas e as 6 regiões. Clubes 2 a 4 omitem players/imagens para mostrar a geração automática pelo motor.',
      sourceLabel: 'Modelo Oficial do Workshop',
    },
    clubs: [
      {
        id: 'esmeralda-fc',
        name: 'Esmeralda FC (Exemplo Completo)',
        shortName: 'ESM',
        city: 'Curitiba',
        stadium: 'Arena Esmeralda',
        primaryColor: '#10B981',
        secondaryColor: '#0F172A',
        reputation: 78,
        managerName: 'Marcos Silveira',
        managerStars: 4,
        customBadgeUrl: EXAMPLE_BADGE_PNG,
        players: samplePlayers,
      },
      {
        id: 'aurora-sc',
        name: 'Aurora SC (Elenco Automático)',
        shortName: 'AUR',
        city: 'Belo Horizonte',
        stadium: 'Estádio da Aurora',
        primaryColor: '#2563EB',
        secondaryColor: '#F8FAFC',
        reputation: 74,
        managerName: 'Eduardo Tavares',
        managerStars: 3,
      },
      {
        id: 'atlantica-ec',
        name: 'Atlântica EC (Elenco Automático)',
        shortName: 'ATL',
        city: 'Salvador',
        stadium: 'Arena Atlântica',
        primaryColor: '#DC2626',
        secondaryColor: '#111827',
        reputation: 70,
        managerName: 'Paulo Nogueira',
        managerStars: 3,
      },
      {
        id: 'serra-azul-ac',
        name: 'Serra Azul AC (Elenco Automático)',
        shortName: 'SER',
        city: 'Porto Alegre',
        stadium: 'Estádio da Serra',
        primaryColor: '#F59E0B',
        secondaryColor: '#1E293B',
        reputation: 66,
        managerName: 'Jair Nogueira',
        managerStars: 2,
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
    'GUIA DO CRIADOR DE MODS — GESTÃO DE FUTEBOL 26 (WORKSHOP V10)',
    '=============================================================',
    '',
    '1. REGRAS GERAIS DO ARQUIVO (.json)',
    '- Tamanho máximo no Workshop online: 512 KiB (local até 2 MiB).',
    '- Quantidade de clubes: entre 4 e 40 clubes, SEMPRE em número par (ex.: 4, 8, 12, 16, 20).',
    '- Versão (meta.version): formato X.Y.Z sem zero à esquerda (ex.: 1.0.0, 1.2.0).',
    '- Campos raiz permitidos: somente "meta" e "clubs".',
    '- IDs dos clubes (clubs[].id): únicos, apenas letras, números, hífen ou underline (^[a-zA-Z0-9_-]+$).',
    '- Não use prefixo "workshop-" nem o ID oficial no meta.id.',
    '',
    '2. CAMPOS DE CADA CLUBE',
    '- id (até 80), name (até 80), shortName (até 6), city (até 80), stadium (até 100), managerName (até 80)',
    '- primaryColor e secondaryColor: cor hexadecimal #RRGGBB (ex.: "#10B981", "#FFFFFF")',
    '- reputation: número inteiro de 50 a 95',
    '- managerStars: número inteiro de 1 a 5',
    '- customBadgeUrl (OPCIONAL): escudo embutido em Base64 PNG/JPEG/WebP (até 64 KiB):',
    '  "data:image/png;base64,..." (ou image/jpeg, image/webp). NÃO aceita link https:// nem SVG.',
    '  Se omitir, o jogo desenha o escudo com primaryColor e secondaryColor.',
    '- players (OPCIONAL): omita ou deixe [] para o jogo gerar o elenco completo, OU informe de 11 a 22 atletas.',
    '',
    '3. CAMPOS DE CADA ATLETA (clubs[].players[])',
    '- name (até 80), nationality (até 60), age (inteiro 15 a 50), overall (inteiro 35 a 99)',
    '- macroPosition: "GOL", "DEF", "MEI" ou "ATA"',
    '- preferredFoot opcional (Direito, Esquerdo ou Ambidestro)',
    '- weakFoot opcional (domínio do pé fraco, inteiro de 1 a 20)',
    '- preferredSide opcional (Centro, Esquerda, Direita ou Ambos)',
    '- naturalRole (OPCIONAL, mas DEVE pertencer ao mesmo macroPosition!)',
    '- region (OPCIONAL, para retratos 2D): "brasil", "cone_sul", "europa_ocidental", "leste_europeu", "africa", "asia"',
    '- customPhotoUrl (OPCIONAL): foto Base64 PNG/JPEG/WebP (até 64 KiB). Sem URL externa nem SVG.',
    '',
    '4. TODAS AS 18 FUNÇÕES TÁTICAS VÁLIDAS (naturalRole)',
    roleLines,
    '',
    '5. APROVAÇÃO NO WORKSHOP',
    '- Mods somente com dados JSON (sem imagens embutidas) entram no catálogo na hora.',
    '- Mods com escudos/fotos embutidos enviados por contas novas passam por revisão.',
    '',
    '6. PROMPT PRONTO PARA COLAR EM UMA IA',
    '"Gere um JSON válido para o Workshop do Gestão de Futebol 26 seguindo exatamente o guia acima: somente chaves meta e clubs, número par de clubes (4–40), cores #RRGGBB, reputation 50–95, managerStars 1–5, 11–22 players por clube (ou omita players), age 15–50, overall 35–99, e use EXCLUSIVAMENTE os IDs de naturalRole compatíveis com cada macroPosition listados no item 4. Não use URLs externas em imagens."',
  ].join('\n');
}
