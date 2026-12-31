export type MacroPosition = 'GOL' | 'DEF' | 'MEI' | 'ATA';

export type FaceRegion =
  | 'brasil'
  | 'cone_sul'
  | 'europa_ocidental'
  | 'leste_europeu'
  | 'africa'
  | 'asia';

export type RoleId =
  | 'gk_classic'
  | 'gk_sweeper'
  | 'cb_classic'
  | 'cb_stopper'
  | 'cb_ball_playing'
  | 'fb_classic'
  | 'wb_attack'
  | 'ifb_inverted'
  | 'dm_destroyer'
  | 'dm_regista'
  | 'cm_box_to_box'
  | 'am_playmaker'
  | 'cm_mezzala'
  | 'st_target'
  | 'st_false9'
  | 'st_pressing'
  | 'wg_classic'
  | 'wg_inverted';

export type PersonalityType =
  | 'Cidadão Modelo'
  | 'Profissional Exemplar'
  | 'Perfeccionista'
  | 'Decidido'
  | 'Líder Carismático'
  | 'Líder Natural'
  | 'Equilibrado'
  | 'Preguiçoso'
  | 'Indiferente'
  | 'Mercenário'
  | 'Temperamental'
  | 'Inconstante';

export type ManagerExperienceLevel = 'amador' | 'regional' | 'profissional';

export type CharacterGender = 'male' | 'female';

export type HairStyle3D =
  | 'degrade_baixo'
  | 'degrade_alto'
  | 'topete'
  | 'social_lateral'
  | 'slickback'
  | 'cacheado'
  | 'afro'
  | 'trancas'
  | 'raspado'
  | 'calvo_entradas'
  | 'calvo_laterais'
  | 'careca'
  | 'medio_ondulado'
  | 'coque'
  | 'chanel'
  | 'longo_liso'
  | 'longo_ondulado'
  | 'rabo_cavalo'
  | 'preso_executivo'
  | 'curto_moderno';

export type BeardStyle3D =
  | 'sem'
  | 'por_fazer'
  | 'curta'
  | 'cheia'
  | 'lenhador'
  | 'cavanhaque'
  | 'cavanhaque_aberto'
  | 'bigode'
  | 'costeleta'
  | 'grisalha_cheia';

export type GlassesStyle3D =
  | 'sem'
  | 'metal_prata'
  | 'metal_dourado'
  | 'executivo_preto'
  | 'tartaruga'
  | 'redondo'
  | 'esportivo'
  | 'aviador';

export type OutfitStyle3D =
  | 'terno_italiano'
  | 'terno_aberto'
  | 'social_colete'
  | 'polo_clube'
  | 'agasalho_clube'
  | 'corta_vento';

export type SuitPaletteId = 'preto' | 'grafite' | 'marinho' | 'cinza' | 'vinho' | 'clube';
export type ShirtColorId = 'branca' | 'azul_clara' | 'preta';
export type EyeColorId = 'castanho' | 'mel' | 'verde' | 'azul' | 'preto' | 'cinza';
export type EyeStyleId = 'firme' | 'fechado' | 'profundo' | 'padrao' | 'amendoado' | 'grande';
export type EyebrowStyleId = 'reta' | 'grossa' | 'franzida' | 'natural' | 'arqueada' | 'fina';

export interface FacialMorphs {
  jawWidth: number;      // -1..1
  chinHeight: number;    // -1..1
  cheekbones: number;    // -1..1
  noseWidth: number;     // -1..1
  noseLength: number;    // -1..1
  eyeTilt: number;       // -1..1
  lipFullness: number;   // -1..1
  browHeavy: number;     // -1..1
  shoulderBuild: number; // -1..1
}

export interface AvatarConfig {
  // v0.4 Modular 3D CharacterDNA
  gender?: CharacterGender;
  age?: number; // 25..70
  eyeColor?: EyeColorId;
  eyeStyle?: EyeStyleId;
  eyebrowStyle?: EyebrowStyleId;
  hairStyle3D?: HairStyle3D;
  greyHairPct?: number; // 0..100
  beardStyle3D?: BeardStyle3D;
  glassesStyle3D?: GlassesStyle3D;
  outfitStyle3D?: OutfitStyle3D;
  suitPalette?: SuitPaletteId;
  shirtColor?: ShirtColorId;
  faceMorphs?: FacialMorphs;
  dnaSeed?: number;

  // Campos legados preservados para compatibilidade 100% com saves v0.1–v0.3
  modelId?: string;
  suitTint?: 'original' | 'clube' | 'grafite' | 'marinho' | 'preto';
  skinColor: string;
  hairStyle: 'curto' | 'topete' | 'lateral' | 'cacheado' | 'careca';
  hairColor: string;
  beardStyle: 'sem' | 'por_fazer' | 'cheia' | 'cavanhaque';
  glasses: 'sem' | 'classico' | 'esportivo';
  outfit: 'terno' | 'polo' | 'agasalho';
  accentColor: string;
}

export interface PlayerAttributes {
  finalizacao: number;
  passe: number;
  visao: number;
  drible: number;
  desarme: number;
  marcacao: number;
  cruzamento: number;
  reflexos: number;
  jogoComPes: number;
  velocidade: number;
  resistencia: number;
  forca: number;
  impulsao: number;
  posicionamento: number;
  antecipacao: number;
  decisoes: number;
  agressividade: number;
  determinacao: number;
  lideranca: number;
  trabalhoEmEquipe?: number;
  faltas?: number;
  escanteios?: number;
  acceleration?: number;
  agilidade?: number;
  primeiroToque?: number;
  equilibrio?: number;
  compostura?: number;
  concentracao?: number;
  alcance?: number;
  cabeceio?: number;
}

export interface HiddenMentalAttributes {
  profissionalismo: number;
  ambicao: number;
  lealdade: number;
  pressao: number;
  temperamento: number;
}

export interface PlayerActions {
  passes: number;
  completed: number;
  interceptions: number;
  tackles: number;
  shots: number;
  xg: number;
  metres: number;
  sprints: number;
}

export interface PlayerSeasonStats {
  actions?: PlayerActions;
  jogos: number;
  gols: number;
  assistencias: number;
  cartoesAmarelos: number;
  cartoesVermelhos: number;
  notaAcumulada: number;
  minutes?: number;
  starts?: number;
}

export interface Player {
  marketRule?:{club:string;locked?:boolean;floor?:number};
  minutesDeal?:import('./clubLife').MinuteDeal;
  lastMinutes?:number;
  id: string;
  shirtNumber?: number;
  matchSharpness?: number;
  trainingLoad?: number;
  recentMinutes?: number;
  developmentCredit?: number;
  seasonGrowth?: number;
  overallDevelopmentCredit?: number;
  medical?: import('./clubWeek').MedicalCase;
  name: string;
  age: number;
  nationality: string;
  region: FaceRegion;
  macroPosition: MacroPosition;
  weakFoot?: number; // 1–20
  footPractice?:number;
  preferredSide?: 'Esquerda' | 'Direita' | 'Centro' | 'Ambos';
  preferredFoot: 'Direito' | 'Esquerdo' | 'Ambidestro';
  naturalRole: RoleId;
  trainingFocusRole?: RoleId;
  attributes: PlayerAttributes;
  hidden: HiddenMentalAttributes;
  personality: PersonalityType;
  isNewgen: boolean;
  faceSeed: number;
  customPhotoUrl?: string;
  overall: number;
  potential: number;
  stamina: number;
  morale: number;
  matchConfidence?: number; // autoconfianca esportiva; distinta de moral e intimidade
  intimacy: number; // 0..100 relacionamento com o treinador
  injuryDays: number;
  injuryName?: string;
  injuryRisk: 'Baixo' | 'Médio' | 'Elevado';
  wageWeekly: number; // milhares de reais por semana
  contract?: import('./transferMarket').Contract;
  loan?: import('./transferMarket').Loan;
  marketValue: number;
  scouted?: boolean;
  discipline?: Partial<Record<Fixture["competition"],{yellow:number;suspended:number}>>;
  transferListed?: boolean;
  form?: number[];
  roleExperience?: Partial<Record<RoleId,number>>;
  /** Etapa 4/5: papel de mentor veterano, histórico de carreira e rastreio de base */
  mentorRole?: boolean;
  mentorIds?: string[];
  promotedAtClub?: string;
  academyClubId?: string;
  academyCohortYear?: number;
  formerClubIds?: string[];
  farewellMood?: 'good' | 'neutral' | 'tense';
  careerHistory?: Array<{
    year: number;
    clubId: string;
    clubName: string;
    jogos: number;
    gols: number;
    assistencias: number;
    avgRating: number;
    shirtNumber?:number;
    partners?:string[];
    managerName?: string;
  }>;
  stats: PlayerSeasonStats;
}

export type FormationId = '4-3-3' | '4-2-3-1' | '3-5-2' | '4-4-2' | '3-4-3' | '5-3-2';

export type Mentality =
  | 'muito_defensiva'
  | 'defensiva'
  | 'equilibrada'
  | 'positiva'
  | 'ofensiva'
  | 'muito_ofensiva';

export type IndividualInstruction =
  | 'padrao'
  | 'subir_mais'
  | 'ficar_atras'
  | 'arriscar_passes'
  | 'marcar_forte'
  | 'chutar_menos';

export interface TacticSlot {
  carrySide?:'auto'|'inside'|'line';
  duty?:'defender'|'apoiar'|'atacar';
  slotIndex: number;
  label: string;
  macroHint: MacroPosition;
  x: number;
  y: number;
  roleId: RoleId;
  playerId: string | null;
  individualInstruction?: IndividualInstruction;
}

export interface InPossessionInstructions {
  width: 'estreita' | 'normal' | 'larga';
  playOutFromBack: boolean;
  focusPlay: 'esquerda' | 'meio' | 'direita' | 'equilibrado';
  overlapLeft: boolean;
  overlapRight: boolean;
  underlap: boolean;
  passingDirectness: 'muito_curto' | 'curto' | 'normal' | 'direto' | 'muito_direto';
  tempo: 'lento' | 'normal' | 'elevado' | 'altissimo';
  timeWasting: 'nunca' | 'as_vezes' | 'sempre';
  crossType: 'rasteiros' | 'variados' | 'antecipados' | 'flutuados';
  finalThird: 'levar_area' | 'equilibrado' | 'rematar_sempre';
  playForSetPieces: boolean;
  dribbling: 'menos' | 'normal' | 'enfrentar';
  creativeFreedom: 'disciplinado' | 'equilibrado' | 'expressivo';
  runPreference?: 'equilibrado'|'aproximar'|'profundidade';
  switchPlay?: boolean;
  restDefense?: 'equilibrada'|'protegida'|'agressiva';
}

export interface InTransitionInstructions {
  whenBallLost: 'contra_pressao' | 'equilibrado' | 'reagrupar';
  whenBallWon: 'contra_ataque' | 'equilibrado' | 'manter_posse';
  gkDistribution: 'adaptativa' | 'curto_zagueiros' | 'laterais' | 'rapido' | 'longo';
}

export interface OutOfPossessionInstructions {
  defensiveLine: 'baixa' | 'media' | 'alta';
  engagementBlock: 'bloco_baixo' | 'bloco_medio' | 'bloco_alto';
  pressingIntensity: 'menor' | 'normal' | 'alta' | 'extrema';
  tackling: 'cauteloso' | 'normal' | 'duro';
  pressTrap?: 'equilibrado'|'fora'|'dentro';
  preventShortGK?: boolean;
  offsideTrap?: boolean;
  markingMode?: 'zonal'|'individual';
}

export interface SetPiecesConfig {
  captainId: string | null;
  captainOrder?: string[];
  penaltyTakerId: string | null;
  freeKickTakerId: string | null;
  cornerTakerId: string | null;
  cornerFeet?:Partial<Record<'left'|'right',{first?:string;backup?:string;swing?:'auto'|'in'|'out'}>>;
  cornerRoutine?: 'primeira_trave' | 'segunda_trave' | 'curto';
  cornerCover?: 2 | 3;
  planFrom?:number;
  planScore?:'jogo'|'agregado';
  planNumbers?:'qualquer'|'mais'|'menos'|'iguais';
  planMargin?:1|2|3;
  chaseDraw?:boolean;
  gamePlanProtectLead: boolean;
  gamePlanChaseGoal: boolean;
}

export type MarkingOrder = { kind: "nearest" } | { kind: "specific"; targetId: string; fixtureKey: string; show?:import('./footwork').ForceSide };

export interface TeamTactic {
  markingOrders?: Record<string, MarkingOrder>;
  name: string;
  formation: FormationId;
  mentality: Mentality;
  familiarity: number;
  slots: TacticSlot[];
  benchIds: string[];
  inPossession: InPossessionInstructions;
  inTransition: InTransitionInstructions;
  outOfPossession: OutOfPossessionInstructions;
  setPieces: SetPiecesConfig;
  forceYellowIds?: string[];
}

export interface ManagerProfile {
  id: string;
  name: string;
  nationality: string;
  stars: 1 | 2 | 3 | 4 | 5;
  style: 'Posse de Bola' | 'Contra-Ataque' | 'Gegenpress' | 'Equilibrado' | 'Retranca Organizada';
  preferredFormation: FormationId;
  adaptability: number;
  avatar?: AvatarConfig;
}

export type FacilityKey =
  | 'stadium'
  | 'hospital'
  | 'training'
  | 'gym'
  | 'psychology'
  | 'youthAcademy'
  | 'scoutingLab';

export interface FacilityState {
  level: number; // 1..5
  upgradingRoundsLeft: number; // 0 = não está em obra
}

export type ClubFacilities = Record<FacilityKey, FacilityState>;

export type TrainingFocus = 'balanceado' | 'tatico' | 'tecnico' | 'fisico' | 'mental';

export interface AssistantCoach {
  name: string;
  stars: 1 | 2 | 3 | 4 | 5;
  specialty: 'Tática' | 'Defesa' | 'Ataque' | 'Transição';
  avatar?: AvatarConfig;
}

export type LineupPreset = 'titular' | 'misto' | 'reserva';

export interface Club {
  rainPlan?:string;
  pitchCare?:{date:string;wear:number[]};
  delegation?:import('./clubLife').Delegation;
  flight?:string;
  partnerships?: Record<string,import('./partnerships').PairHistory>;
  id: string;
  name: string;
  shortName: string;
  city: string;
  country: string;
  stadium: string;
  primaryColor: string;
  secondaryColor: string;
  badgeStyle: 'shield' | 'stripes' | 'diagonal' | 'circle' | 'chevron';
  customBadgeUrl?: string;
  reputation: number;
  budgetMillions: number;
  commerce?: import("./phase2Finance").Commerce;
  autoRenew?: boolean;
  ticketPrice: number; // R$ 20..260
  facilities: ClubFacilities;
  campus?: import('./clubCampus').CampusDevelopment;
  trainingFocus: TrainingFocus;
  sleepLoss?: {date:string;ids:string[]};
  easeShortWeeks?: boolean;
  recoveryUntil?: string;
  weekIntensity?: import('./clubWeek').WeekIntensity;
  preparationThrough?: string;
  lastMatchIso?: string;
  assistant: AssistantCoach;
  rivalClubIds: string[];
  presidentName: string;
  presidentAvatar: AvatarConfig;
  manager: ManagerProfile;
  players: Player[];
  restAfterPromotion?: string;
  trainingGuests?: {guest:string; date:string}[];
  tactic: TeamTactic;
  savedTactics?: TeamTactic[];
  activeTacticIndex?: number;
  youthSub18?: Player[];
  youthSub20?: Player[];
  savedLineups?: Partial<Record<LineupPreset, (string | null)[]>>;
  activeLineupPreset?: LineupPreset;
  /** Etapa 4/5: divisão, preparo tático, memória tática, setores, diretiva IA e base */
  division?: 'A' | 'B' | 'C';
  marketDivision?:string;
  stateUf?: string;
  lastDrill?:{kind:import('./tacticalIntel').MatchPrepDrill;day:string;coach:string};
  matchPrepDrill?: import('./tacticalIntel').MatchPrepDrill;
  extraSpecialistSession?: import('./tacticalIntel').ExtraSpecialistSession;
  tacticalMemory?: import('./tacticalIntel').ClubTacticalMemory;
  standMemory?:import('./stadiumStories').StandMemory;
  trainingVisit?:import('./press/training').TrainingVisit;
  lastTrainingVisit?:import('./press/training').TrainingVisit;
  lastOpenTraining?: {year:number;round:number};
  sponsoredStands?: Partial<Record<import('./clubCampus').StadiumProjectKey,number>>;
  openIdleSectorForPopular?: boolean;
  sectorHistory?: Array<{
    fixtureId: string;
    dateIso: string;
    occupancyPct: number;
    popularOccupancyPct: number;
    mosaicIncomplete: boolean;
    sectors: Array<{
      sector: string;
      occupancyPct: number;
      unmetDemand: number;
      soldOut: boolean;
      revenueM: number;
      price: number;
    }>;
  }>;
  academyFocus?: import('./youthEcosystem').AcademyFocus;
  youthExcellenceCenter?: boolean;
  aiDirective?: import('./financeBalance').AIFinancialDirective;
}

export interface MatchEvent {
  minute: number;
  extra?:number;
  ownGoalBy?:string;
  origin?:'corner'|'free_kick'|'penalty'|'indirect';
  incident?:{kind:'goal_line'|'offside'|'foul';tick:number;detail:string};
  type:
    | 'kickoff'
    | 'goal'
    | 'chance'
    | 'save'
    | 'yellow'
    | 'red'
    | 'sub'
    | 'ai_tactic'
    | 'duel'
    | 'injury'
    | 'halftime'
    | 'fulltime'
    | 'buildup';
  teamId?: string;
  playerId?: string;
  assistPlayerId?: string;
  finishType?: import('./goalReplay').FinishType;
  reason?: string;
  varOutcome?: 'confirmado'|'anulado';
  scoreAfter?: {home:number;away:number};
  substitution?: {window?:number;interval?:boolean;outId:string;scoreDiff:number;staminaOut:number;staminaIn:number};
  text: string;
  zoneX: number;
  zoneY: number;
}

export interface MatchTeamStats {
  throwIns?: number;
  possession: number;
  shots: number;
  shotsOnTarget: number;
  xg: number;
  passesCompleted: number;
  passesAttempted: number;
  tacklesWon: number;
  fouls: number;
  corners: number;
  yellowCards: number;
  redCards: number;
  duelsWon: number;
  offsides?: number;
}

export interface Fixture {
  pitchReport?:import('./weather').PitchReport;
  rules?: import('./matchRules').MatchRules;
  settled?: boolean;
  id: string;
  competition: 'league' | 'cup' | 'continental';
  cupStage?: import('./nationalCup').CupStage;
  cupLeg?: 1 | 2;
  priorHome?: number;
  priorAway?: number;
  continentalTier?: 'libertadores' | 'sul_americana';
  continentalStage?: 'Grupos' | 'Quartas' | 'Semifinal' | 'Final';
  groupName?: 'A' | 'B' | 'C' | 'D';
  round: number;
  dateIso: string;
  /** Local simulated kickoff (HH:mm); legacy saves are migrated deterministically. */
  kickoffTime?: string;
  homeClubId: string;
  awayClubId: string;
  isDerby?: boolean;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  penaltyHome?: number;
  penaltyAway?: number;
  attendance?: number;
  stadiumCapacity?: number;
  ticketRevenueM?: number;
  sectorSummary?: Array<{ sector: string; occupancyPct: number; unmetDemand: number; revenueM: number }>;
  events: MatchEvent[];
  ratings?: Record<string,number>;
  mvpId?: string;
  homeStats?: MatchTeamStats;
  awayStats?: MatchTeamStats;
}

export interface StandingRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  form: ('V' | 'E' | 'D')[];
}

export interface SocialAccount {
  id: string;
  handle: string;
  name: string;
  country: string;
  category: 'Portal' | 'Clube' | 'Torcida' | 'Competição' | 'Analista';
  avatarBg: string;
  initials: string;
  verified: boolean;
  following: boolean;
  bio: string;
}

export interface SocialPost {
  id: string;
  accountId: string;
  dateLabel: string;
  headline?: string;
  body: string;
  hashtags: string[];
  likes: number;
  reposts: number;
  replies: number;
  isBreaking?: boolean;
  relatedClubIds?: string[];
}

export interface MentoringGroup {
  id: string;
  name: string;
  mentorId: string;
  menteeIds: string[];
  focusRole?: RoleId;
}

export type SeasonGoalType = 'titulo' | 'g4' | 'metade_superior' | 'permanencia';

export interface SeasonObjective {
  goalType: SeasonGoalType;
  label: string;
  targetMaxRank: number;
  youthFocusPromised: boolean;
  agreedBudgetMillions: number;
  negotiated: boolean;
}

export interface EmergencyChallenge {
  active: boolean;
  source: 'Torcida Organizada' | 'Diretoria';
  targetPoints: number;
  matchesTotal: number;
  matchesPlayed: number;
  pointsEarned: number;
  description: string;
}

export interface BoardProbation {
  active: boolean;
  matchesTotal: number;
  matchesPlayed: number;
  pointsEarned: number;
  targetPoints: number;
  facilitiesFrozen: boolean;
}

export interface PlayerInboxMessage {
  id: string;
  playerId: string;
  playerName: string;
  kind: 'play_time' | 'rest_or_leave' | 'praise_response';
  roundCreated: number;
  dateIso?: string;
  fixtureId?: string;
  outcome?: 'expired' | 'kept' | 'broken';
  text: string;
  resolved: boolean;
  chosenPromise?: 'play_next' | 'rest_next' | 'list_transfer' | 'refused';
}

export type PressTone = 'confiante' | 'humilde' | 'provocar' | 'blindar';
export type PressContextKind = 'derby' | 'crise' | 'zebra_fora' | 'favorito_casa' | 'equilibrado';

export interface PressMatchEffect {
  round: number;
  tone: PressTone;
  contextKind: PressContextKind;
  label: string;
  atkMult: number;
  defMult: number;
  pressMult: number;
  foulMult: number;
  rivalAtkMult: number;
  rivalFoulMult: number;
  shield: boolean;
  boomerangMult: number;
}

export interface PressConferenceItem {
  session?: import("./press/model").Session;
  followUp?:string;
  questionId?: string;
  topic?: import('./pressBank').PressTopic;
  outletName?: string;
  fixtureId?: string;
  seasonYear?: number;
  id: string;
  portalAccountId: string;
  journalistName: string;
  round: number;
  contextLabel: string;
  contextKind?: PressContextKind;
  question: string;
  answered: boolean;
  expired?: boolean;
  chosenTone?: PressTone;
  quote?: string;
  rude?: boolean;
  summary?: string;
}

export interface ClubOffer {
  clubId: string;
  clubName: string;
  reputation: number;
  budgetMillions: number;
  reason: string;
}

export interface FinanceLedgerItem {
  id: string;
  round: number;
  dateIso?: string;
  label: string;
  amountM: number; // positivo receita, negativo despesa
  category: 'direitos' | 'bilheteria' | 'manutencao' | 'obra' | 'transferencia' | 'premio' | 'salarios' | 'patrocinio' | 'loja' | 'socios' | 'bicho';
}

export interface CommunityPackMeta {
  id: string;
  name: string;
  author: string;
  version: string;
  leagueName: string;
  clubCount: number;
  description: string;
  isOfficialDefault?: boolean;
  sourceLabel: string;
}

export type PackDivision = 'A' | 'B' | 'C' | 'D' | 'SEM_DIVISAO';
export type PackConfederation = 'CONMEBOL' | 'UEFA' | 'CONCACAF' | 'AFC' | 'CAF' | 'OFC';

export interface CommunityPackData {
  meta: CommunityPackMeta;
  clubs: Array<{
    id: string;
    name: string;
    shortName: string;
    city: string;
    stateUf?: string;
    country?: string;
    confederation?: PackConfederation;
    division?: PackDivision;
    stadium: string;
    primaryColor: string;
    secondaryColor: string;
    badgeStyle?: Club['badgeStyle'];
    reputation: number;
    rankingPoints?: number;
    budgetMillions?: number;
    ticketPrice?: number;
    presidentName?: string;
    rivalClubIds?: string[];
    managerName: string;
    managerStars: 1 | 2 | 3 | 4 | 5;
    customBadgeUrl?: string;
    players?: Array<{
      name: string;
      age: number;
      nationality: string;
      region?: FaceRegion;
      macroPosition: MacroPosition;
      naturalRole?: RoleId;
      preferredFoot?: Player['preferredFoot'];
      weakFoot?: number;
      preferredSide?: Player['preferredSide'];
      shirtNumber?: number;
      overall: number;
      marketValue?: number;
      passe?: number;
      customPhotoUrl?: string;
    }>;
  }>;
}

export interface GameSave {
  newsroom?: import("./press/model").Desk;
  life?:import('./clubLife').Life;
  schemaVersion?: number;
  id: string;
  createdAt: string;
  updatedAt: string;
  managerName: string;
  managerHandle: string;
  managerNationality: string;
  managerLevel: ManagerExperienceLevel;
  managerAvatar: AvatarConfig;
  use3DAvatars: boolean;
  userClubId: string;
  leagueName: string;
  seasonYear: number;
  currentDateIso: string;
  currentRound: number;
  boardConfidence: number; // 0..100
  fanConfidence: number; // 0..100
  confidenceHistory?: import('./confidence').ConfidenceEntry[];
  lastEmergency?:{clubId:string;year:number;round:number};
  seasonObjective: SeasonObjective;
  needsBoardMeeting: boolean;
  needsEmergencyMeeting: boolean;
  emergencyChallenge: EmergencyChallenge | null;
  boardProbation?: BoardProbation | null;
  recentPressTones?: PressTone[];
  recentPressQuestionIds?: string[];
  autoGoalReplay?: boolean;
  activePressEffect?: PressMatchEffect | null;
  cutsceneSeen?: Record<string, number>;
  cutsceneMode?: 'completas' | 'reduzidas' | 'desligadas';
  soundEnabled?: boolean;
  showEngineAuditLog?: boolean; // ausente em saves antigos = beta ativo
  firedFromClubName: string | null;
  pendingClubOffers: ClubOffer[];
  mailbox?: import('./mail').Letter[];
  playerMessages: PlayerInboxMessage[];
  pendingPlayerRequest?: PlayerInboxMessage;
  pauseForRequests?: boolean;
  pressConferences: PressConferenceItem[];
  financeHistory: FinanceLedgerItem[];
  payroll?: import('./payroll').Payroll;
  cashHistory?: {month:string;balance:number;clubId:string}[];
  bonuses?: Record<string,number>;
  scoutAssignments?: import("./phase2Market").ScoutAssignment[];
  cupFixtures: Fixture[];
  cupEntries?: string[];
  cupChampionClubId?: string | null;
  youthIntakeDoneSeason?: number;
  activePackMeta: CommunityPackMeta;
  marketClubs?:Club[];
  excludeLeagueBuyers?:boolean;
  excludeRivals?:boolean;
  watchlist?:{playerId:string;clubId:string;priority:boolean}[];
  clubs: Club[];
  shirtArchive?: import('./marketStories').ShirtRecord[];
  legacySeen?:string[];
  voluntaryExit?:boolean;
  marketSceneIds?: string[];
  clubStoryLog?: {stamp:string;seen:string[]};
  travelScenes?: { season:number; clubId:string; seen:string[] };
  ctVisits?: {clubId:string; guest:string; date:string}[];
  matchDiary?:import('./diary').MatchPage[];
  moments?:import('./moments').Moment[];
  filmOptions?:import('./moments').FilmOptions;
  stories?: import('./careerScenes').CareerScene[];
  trip?: import('./careerScenes').Trip;
  hotelPreference?: 'central'|'reserved'|'partner';
  hotelLimit?:number;
  incomingBids?: import('./transferMarket').IncomingBid[];
  signedSales?: import('./transferMarket').SignedSale[];
  bidHistory?: {playerId:string;buyerId:string;date:string;result:string}[];
  installments?: import('./transferMarket').Installment[];
  scoutReports?: import('./transferMarket').ScoutReport[];
  freeAgents?: Player[];
  fixtures: Fixture[];
  socialAccounts: SocialAccount[];
  socialPosts: SocialPost[];
  mentoringGroups: MentoringGroup[];
  facepackEnabled: boolean;
  /** Etapa 4: memória de carreira, mentoria, relatórios pós-jogo */
  careerMemory?: import('./careerMemory').CareerMemory;
  mentorshipLinks?: import('./mentoring').MentorshipLink[];
  lastMatchReport?: import('./tacticalIntel').PostMatchTacticalReport;
  /** Etapa 5: cláusulas de revenda, gerações da base, staff retirado, mundo (divisões/continental/internacional) */
  sellOnClauses?: import('./financeBalance').SellOnClause[];
  academyCohorts?: import('./youthEcosystem').AcademyCohortStats[];
  staffMarket?: import('./youthEcosystem').RetiredStaffCandidate[];
  continentalFixtures?: Fixture[];
  continentalState?: import('./continentalEngine').ContinentalSeasonState;
  world?: import('./worldDivisions').WorldState;
}
