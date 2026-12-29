import type { GameSave, Fixture, Club, PressConferenceItem, Player } from '../types'
import { pressHash } from '../pressBank'
export const formats = {
  debut: 'Apresentação',
  pre: 'Pré-jogo',
  post: 'Pós-jogo',
  flash: 'À beira do campo',
  mixed: 'Zona mista',
  radio: 'Rádio local',
  tv: 'Mesa de TV',
  training: 'Saída do treino',
  crisis: 'Coletiva de crise',
  farewell: 'Fim de temporada',
  note: 'Nota oficial',
  exclusive: 'Entrevista exclusiva',
}
export type Format = keyof typeof formats
export type Action =
  | 'explain'
  | 'challenge'
  | 'support'
  | 'admit'
  | 'refuse'
  | 'correct'
  | 'blame'
  | 'expose'
  | 'deny'
  | 'double'
  | 'taunt'
  | 'joke'
  | 'start'
  | 'win'
  | 'price'
  | 'deliver'
  | 'submit'
  | 'minutes'
  | 'share'
  | 'youth'
  | 'reveal'
  | 'tactic'
  | 'priority'
  | 'visit'
  | 'quote'
  | 'listen'
  | 'attend'
export type Option = {
  line: string
  act: Action
  reply?: string
  warning?: string
  result?: string
  headline?: string
}
export type Evidence = {
  key: string
  day: string
  origin: string
  access: 'aberto' | 'trecho' | 'relato' | 'hipótese'
  public: string
  owner?: number
}
export type Lead = {
  id: string
  group: number
  event: string
  rank: number
  source: Evidence
  notes: string[]
  question: string
  options: Option[]
  family: string
  trap?: boolean
  comic?: boolean
  normal?: string
  person?: string
  name?: string
  rival?: string
  project?: string
  offer?: string
  reporter?: number
  reason?: string
  renew?: string
  callback?: string
  clue?: number
  absence?: { serial: number; variant: number; comicReturn?: boolean }
}
export type Question = Lead & {
  who: number
  token: string
  follow?: Action
  inspected?: boolean
  answerSource?: string
}
export type Turn = {
  key: string
  day: string
  topic: string
  question: string
  line: string
  act: Action
  by: number
  source: string
  reaction: string
  change: string
  person?: string
  name?: string
  news: string
  correction?: string
  decision?: string
  privateReply?: string
  event: string
  family: string
}
export type Session = {
  club: string
  stint: number
  format: Format
  day: string
  due: string
  opponent?: string
  match?: string
  max: number
  importance: boolean
  current?: Question
  turns: Turn[]
  followed?: boolean
  satire?: boolean
  delegate?: boolean
  start?: boolean
  closed?: string
  guest?: string
  guestName?: string
  duty?: string
}
export type RecordLine = Turn & {
  club: string
  season: number
  format: Format
  match?: string
  opponent?: string
  competition?: string
  resurface?: boolean
  repaired?: boolean
  stint?: number
}
export type Speech = {
  line: string
  subject: string
  listener: string
  name: string
  scope: 'grupo' | 'reservado' | 'capitão'
  fragment: string
  topic: 'pressão' | 'cobertura' | 'confiança' | 'descanso' | 'ataque' | 'entrada'
}
export type Whisper = {
  id: string
  club: string
  day: string
  speech?: Speech
  person: string
  name: string
  fact: string
  source?: Evidence
  full?: Evidence
  shown?: boolean
  resolved?: boolean
  fixture?: string
  kind: 'intervalo' | 'acordo' | 'minutos' | 'líder' | 'venda'
  chance: number
  expires: string
  witnesses: string[]
  reason: string
  investigation?: Evidence
  checked?: string
  publicName?: boolean
  originId?: string
}
export type Watch = {
  id: string
  target: string
  club: string
  day: string
  phase: 'visita' | 'parecer' | 'consulta' | 'oferta' | 'recusa' | 'assinatura' | 'desistência'
  name: string
  team: string
  decoy?: string
  source?: Evidence
  price?: number
  raised?: boolean
  closed?: boolean
  deadline?: string
}
export type Plan = {
  key: string
  title: string
  day: string
  phase: 'estudo' | 'pedido' | 'aprovado' | 'adiado' | 'vetado' | 'em obra' | 'entregue' | 'inaugurado'
  reason: string
  term: string
  priority: string
  public: boolean
  due?: string
  first?: string
  attendance?: number
  capacity?: number
  rem: number
  level: number
  step?: number
  seats?: number
  nair?: boolean
}
export type Vow = {
  key: string
  kind: Action
  person?: string
  name?: string
  project?: string
  target?: string
  amount?: number
  oldPrice?: number
  day: string
  due: string
  label: string
  status?: string
  scope?: string
  original?: string
  changed?: boolean
  completedVisits?: number
  match?: string
}
export type Memory = {
  id: string
  year: number
  day: string
  team: string
  coach: string
  rival: string
  opponent: string
  score: string
  us: number
  them: number
  competition: string
  notes: string
  hero?: string
  heroId?: string
  line?: string
  keyGame: boolean
  pen?: boolean
}
export type Desk = {
  version: 1
  attendance?: import('./attendance').Attendance
  club: string
  stint: number
  pace: 'completo' | 'essencial' | 'delegado'
  less: boolean
  large: boolean
  serial: number
  archive: RecordLine[]
  recent: { id: string; family: string; event: string; session: number; who: number; text: string }[]
  writers: Record<number, { trust: number; access: number; accuracy: number; asked: number }>
  rumors: Whisper[]
  observed: Watch[]
  projects: Plan[]
  vows: Vow[]
  memory: Memory[]
  log: { day: string; text: string; route?: string; id: string }[]
  handled: string[]
  usedJokes?: string[]
  mode?: 'restrito' | 'aberto'
  lastInvite?: string
  next?: string
  lastSat?: number
  lastTrap?: number
  lastAction?: string
}
export const desk = (s: GameSave): Desk =>
  (s.newsroom ??= {
    version: 1,
    club: s.userClubId,
    stint: 1,
    archive: [],
    writers: {},
    recent: [],
    rumors: [],
    observed: [],
    projects: [],
    vows: [],
    memory: [],
    log: [],
    handled: [],
    serial: 0,
    pace: 'completo',
    less: false,
    large: false,
  })
export const myClub = (s: GameSave) => s.clubs.find((c) => c.id === s.userClubId)!
export function author(d: Desk, i: number) {
  return (d.writers[i] ??= { trust: 50, access: 50, accuracy: 55 + ((i * 13) % 41), asked: 0 })
}
export const seed = (s: GameSave, key: string) =>
  pressHash(s.id + '/' + s.userClubId + '/' + (s.newsroom?.stint ?? 1) + '/' + key)
export const pct = (v: number) => Math.max(0, Math.min(100, Math.round(v)))
export const fixtureLabel = (f: Fixture) =>
  f.competition === 'league'
    ? 'Liga · ' + f.round + 'ª rodada'
    : f.competition === 'cup'
      ? 'Copa · ' + (f.cupStage ?? 'mata-mata')
      : 'Continental · ' + (f.continentalStage ?? 'torneio')
export const belongs = (c: Club, f: Fixture) => f.homeClubId === c.id || f.awayClubId === c.id
export const oppId = (c: Club, f: Fixture) => (f.homeClubId === c.id ? f.awayClubId : f.homeClubId)
export const fixtures = (s: GameSave) => [
  ...s.fixtures,
  ...(s.cupFixtures ?? []),
  ...(s.continentalFixtures ?? []),
]
export const dayBR = (day: string) => day.slice(0, 10).split('-').reverse().join('/')
export const sessionOpen = (s: GameSave, p: PressConferenceItem) =>
  !p.expired &&
  !p.answered &&
  (p.session
    ? p.session.club === s.userClubId &&
      p.session.stint === s.newsroom?.stint &&
      p.session.due >= s.currentDateIso
    : p.round === s.currentRound && p.seasonYear === s.seasonYear)
export const academy = (c: Club, p: Player) => p.academyClubId === c.id || p.promotedAtClub === c.id
export function note(s: GameSave, id: string, text: string, route?: string) {
  const d = desk(s)
  if (d.log.some((l) => l.id === id)) return
  d.log = [{ day: s.currentDateIso, text, route, id }, ...d.log].slice(0, 55)
}
export const recordOnce = (d: Desk, id: string) => {
  if (d.handled.includes(id)) return false
  d.handled = [id, ...d.handled].slice(0, 180)
  return true
}
export const roles = [
  'Promessas públicas',
  'Gestões e bairro',
  'Torcida ao vivo',
  'Família e formação',
  'Replay e substituições',
  'Reação no apito',
  'Preço popular',
  'Conselho e orçamento',
  'Ordem dos lances',
  'Critério de arbitragem',
  'Visitas dos olheiros',
  'Agentes e ofertas',
  'Outros campeonatos',
  'Previsões antigas',
  'Cronograma das obras',
  'Renda e ocupação',
  'Duelos e cobertura',
  'Escalação e minutos',
  'Dia a dia do CT',
  'Treinos abertos',
  'Entrevistas longas',
  'Provocações',
  'Relatos do corredor',
  'Versão do atleta',
]
export const special = ['S07', 'S21', 'S13', 'S01', 'S09', 'S29']
export type Example = {
  title: string
  by: string
  note: string
  q: string
  ref: string
  paths: [string, string, [string, string, string, string][]][]
}
