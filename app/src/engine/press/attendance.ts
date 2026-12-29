import type { Fixture, GameSave, PressConferenceItem } from '../types'
import { cupWinner } from '../nationalCup'
import { recordConfidence, checkCrisis } from '../confidence'
import { PRESS_REPORTERS } from '../pressBank'
import { bulletin, settle } from './events'
import {
  dayBR,
  desk,
  fixtureLabel,
  fixtures,
  formats,
  myClub,
  note,
  oppId,
  seed,
  sessionOpen,
  type Format,
  type Vow,
} from './model'

export const levels = [
  'Em dia',
  'Aviso da assessoria',
  'Desconfiança',
  'Cobrança pública',
  'Protestos',
  'Advertência formal',
  'Pressão máxima',
]
// Cada par é a perda da torcida e da diretoria na falta que levou a esse nível.
export const cost = [
  [0, 0],
  [0, 0],
  [1, 0],
  [2, 1],
  [3, 3],
  [4, 5],
  [5, 7],
] as const
export const official = (f?: Format) => !!f && ['debut', 'pre', 'post', 'crisis', 'farewell'].includes(f)
export type Result = 'Falta' | 'Auxiliar' | 'Técnico' | 'Parcial' | 'Cancelada'
type Entry = {
  id: string
  format: Format
  due: string
  scheduled: string
  day?: string
  result?: Result
  line?: string
  auto?: boolean
  reason?: string
  warning?: string
}
export type Round = {
  id: string
  club: string
  stint: number
  team: string
  year: number
  fixture?: string
  competition?: string
  label: string
  opponent?: string
  day: string
  time?: string
  score?: string
  result?: number
  derby?: boolean
  eliminated?: boolean
  entries: Entry[]
  closed?: boolean
  charged?: number
  sequence?: number
  recovered?: boolean
}
export type Attendance = {
  level: number
  serial: number
  asked: number
  history: Round[]
  ultimatum?: { start: string; left: number; meeting: boolean; reviewed?: boolean }
  lastReview?: string
  saga?: number
  story?: number
  lastVariant?: number
  lastComic?: number
}
export const state = (s: GameSave) =>
  (desk(s).attendance ??= { level: 0, serial: 0, asked: 0, history: [] } as Attendance)
export const attendanceOf = (s: GameSave) => s.newsroom?.attendance
export const pressure = (s: GameSave) => attendanceOf(s)?.level ?? 0
export const vowLabel = (v: Vow) =>
  v.kind === 'attend' ? (v.completedVisits ?? 0) + '/2 coletivas' : dayBR(v.due)
export const visitPromise = (s: GameSave) => s.newsroom?.vows.find((v) => v.kind === 'attend' && !v.status)
export const roundOf = (s: GameSave, p: PressConferenceItem) =>
  attendanceOf(s)?.history.find((h) => h.id === p.session?.duty)
export const lastGames = (s: GameSave) =>
  attendanceOf(s)
    ?.history.filter((h) => h.stint === s.newsroom?.stint && h.club === s.userClubId && h.score)
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, 8) ?? []
export function resetAttendance(s: GameSave) {
  const history = attendanceOf(s)?.history ?? []
  for (const h of history)
    if (!h.closed) {
      for (const e of h.entries) if (!e.result) e.result = 'Cancelada'
      h.closed = true
    }
  desk(s).attendance = { level: 0, serial: 0, asked: 0, history }
}
function updateScore(s: GameSave, h: Round, f: Fixture) {
  h.day = f.dateIso
  h.time = f.kickoffTime
  if (!f.played) return
  const home = f.homeClubId === s.userClubId
  const [us, them, ours, theirs] = home
    ? [f.homeGoals, f.awayGoals, f.penaltyHome, f.penaltyAway]
    : [f.awayGoals, f.homeGoals, f.penaltyAway, f.penaltyHome]
  const pens = ours != null && theirs != null
  h.score = us + ' × ' + them + (pens ? ' (pên. ' + ours + ' × ' + theirs + ')' : '')
  h.result = Math.sign(pens ? ours - theirs : us - them)
  h.eliminated =
    f.competition === 'cup'
      ? f.cupLeg !== 1 && cupWinner(f) !== s.userClubId
      : f.competition === 'continental' &&
        !!f.continentalStage &&
        f.continentalStage !== 'Grupos' &&
        h.result < 0
}
function group(s: GameSave, f?: Fixture, fallback?: string) {
  const d = desk(s),
    a = state(s)
  const id = [d.stint, s.userClubId, s.seasonYear, f ? f.competition + '/' + f.id : fallback].join('|')
  let h = a.history.find((g) => g.id === id)
  if (!h) {
    const rival = f && oppId(myClub(s), f)
    const name =
      rival &&
      (s.clubs.find((t) => t.id === rival)?.shortName ??
        s.world?.foreignClubs.find((t) => t.id === rival)?.shortName ??
        d.memory.find((m) => m.rival === rival)?.opponent ??
        rival)
    h = {
      id,
      club: s.userClubId,
      team: myClub(s).shortName,
      year: s.seasonYear,
      stint: d.stint,
      fixture: f?.id,
      competition: f?.competition,
      day: s.currentDateIso,
      label: f ? fixtureLabel(f) : 'Convocação',
      opponent: name,
      derby: f?.isDerby,
      entries: [],
    }
    a.history = [h, ...a.history].filter((r, i) => i < 128 || !r.closed)
  }
  if (f) updateScore(s, h, f)
  return h
}
export function registerDuty(s: GameSave, p: PressConferenceItem, f?: Fixture) {
  const x = p.session!
  if (!official(x.format)) return
  const h = group(s, f, p.id)
  x.duty = h.id
  if (!h.entries.some((e) => e.id === p.id))
    h.entries.push({ id: p.id, format: x.format, due: x.due, scheduled: x.day })
  return h
}
// Só os compromissos ainda acessíveis ao carregar uma carreira antiga são vinculados.
export function migrateAttendance(s: GameSave) {
  if (s.newsroom?.attendance || s.firedFromClubName) return
  state(s)
  const list = fixtures(s)
  for (const p of s.pressConferences) {
    const x = p.session
    if (!x || !official(x.format) || !sessionOpen(s, p) || p.seasonYear !== s.seasonYear) continue
    const match = list.find((f) => f.id === p.fixtureId && x.match === f.competition)
    if ((x.format === 'pre' || x.format === 'debut') && (!match || match.played)) continue
    const recent =
      x.format === 'crisis' || x.format === 'farewell'
        ? list.filter(
            (f) =>
              f.played &&
              f.dateIso === x.day &&
              (f.homeClubId === s.userClubId || f.awayClubId === s.userClubId),
          )[0]
        : undefined
    registerDuty(s, p, match ?? recent)
  }
}
export function finishMatchAgenda(s: GameSave, f: Fixture) {
  const h = group(s, f)
  if (!h.entries.length) h.closed = true
  else resolveGroup(s, h)
}
export function describe(h: Round) {
  return [dayBR(h.day), h.time, h.label, h.opponent && 'contra ' + h.opponent, h.score]
    .filter(Boolean)
    .join(' · ')
}
export function commitment(s: GameSave) {
  const u = attendanceOf(s)?.ultimatum
  return u
    ? 'O presidente exige representação em mais ' +
        u.left +
        (u.left === 1 ? ' partida oficial.' : ' partidas oficiais.') +
        ' Você ou o auxiliar precisam atender todas as coletivas convocadas.'
    : ''
}
export function nextCost(s: GameSave, items: PressConferenceItem[]) {
  const groups = new Set(
    items
      .filter((p) => p.session?.duty && !p.session.turns.length && !roundOf(s, p)?.charged)
      .map((p) => p.session!.duty),
  )
  let level = pressure(s),
    fans = 0,
    board = 0
  for (const _ of groups) {
    level = Math.min(6, level + 1)
    fans += cost[level][0]
    board += cost[level][1]
  }
  return { level, fans, board, count: groups.size }
}
export const penaltyText = (current: number) => {
  const n = Math.min(current + 1, 6),
    [fans, board] = cost[n]
  return 'Próxima falta · ' + levels[n] + (fans || board ? loss(fans, board) : ' · sem perda de confiança')
}
export const loss = (fans: number, board: number) =>
  (fans ? ' · Torcida −' + fans : '') + (board ? ' · Diretoria −' + board : '')
export function atRisk(s: GameSave, target: string, playing = false, season = false) {
  return s.pressConferences.filter((p) => {
    const x = p.session
    return !!x?.duty && sessionOpen(s, p) && (season || playing || x.due < target)
  })
}
const headlines = [
  ['Um microfone ficou ligado', 'Sala pronta, técnico ausente'],
  ['Assessoria sem resposta', 'Outra coletiva sem representante'],
  ['Torcida cobra explicações', 'Quem vai falar pelo clube?'],
  ['Organizada pede diálogo', 'O silêncio também entrou na súmula da torcida'],
  ['Presidência cobra presença', 'A paciência do conselho está no fim'],
  ['Presidente exige um representante', 'Conselho põe a comunicação na pauta de emergência'],
]
const stories = [
  [
    [
      'Rádio entrevista a cadeira vazia',
      'Depois de quatro perguntas sem resposta, o apresentador elogiou a firmeza da convidada.',
    ],
    [
      'TV divulga o mapa de calor da cadeira',
      'Noventa minutos no mesmo lugar. O comentarista chamou de disciplina tática.',
    ],
    [
      'A cadeira perde a titularidade?',
      'O roupeiro recebeu um pedido para deixar a cadeira no banco de reservas.',
    ],
    [
      'A cadeira passou 90 minutos sem sair do lugar. Com a sua volta, ela perdeu a titularidade?',
      'A cadeira fez um bom trabalho. Hoje eu vim disputar a vaga.',
    ],
  ],
  [
    ['Plantão do silêncio bate recorde', 'A rádio vendeu dois intervalos no minuto de silêncio da coletiva.'],
    [
      'Patrocinador exige mais silêncio',
      'O contrato cobre até três pausas para respirar. O quarto suspiro já conta como entrevista.',
    ],
    [
      'Plantão interrompido pela primeira resposta',
      'O locutor pede desculpas a quem ligou o rádio para não ouvir nada.',
    ],
    [
      'Nossa audiência se acostumou ao silêncio. A sua volta é uma quebra de contrato?',
      'Podem descontar os primeiros dez segundos do meu salário.',
    ],
  ],
  [
    [
      'Imprensa abre fila para pegar senha',
      'O primeiro repórter tirou a senha 001. O painel pediu que aguardasse a próxima temporada.',
    ],
    [
      'Senha de coletiva entra no mercado paralelo',
      'Uma senha para a primeira pergunta já vale dois ingressos e uma vaga no estacionamento.',
    ],
    ['Após a volta do técnico, painel chama o número zero', 'O primeiro da fila exige revisão no vídeo.'],
    [
      'Professor, guardei a senha 001 desde a última ausência. Ainda vale ou pego outra?',
      'Vale sim. Quem guardou a senha merece até uma réplica.',
    ],
  ],
]
export const satire = (a: Attendance) => stories[(a.saga ?? 0) % stories.length]
function mail(s: GameSave, key: string, subject: string, body: string, board = false) {
  const id = 'agenda/' + key
  note(s, id, body, 'coletivas')
  s.mailbox = [
    {
      id,
      source: id,
      day: s.currentDateIso,
      club: s.userClubId,
      category: board ? ('Diretoria' as const) : ('Comissão' as const),
      from: board ? myClub(s).presidentName : 'Assessoria de imprensa',
      subject,
      body,
    },
    ...(s.mailbox ?? []).filter((m) => m.id !== id),
  ]
}
function charge(s: GameSave, h: Round, e: Entry) {
  const d = desk(s),
    a = state(s)
  const n = (a.level = Math.min(6, a.level + 1))
  h.charged = n
  h.sequence = ++a.serial
  const [fans, board] = cost[n],
    where = formats[e.format] + ' · ' + describe(h)
  const key = 'ausência/' + h.id
  recordConfidence(s, key, 'Falta sem representante · ' + where, -board, -fans)
  const warning = [
    '',
    'Faltamos à coletiva. Avise o auxiliar antes do próximo prazo.',
    'A imprensa já pediu uma explicação.',
    'A direção quer saber por que ninguém falou.',
    'A organizada pede uma resposta pública.',
    'Advertência formal. Outra falta pode levar a uma reunião de emergência.',
    'O conselho exige que o clube seja representado.',
  ][n]
  e.warning = warning
  mail(s, key, levels[n] + ' · ' + formats[e.format], where + ' — ' + warning, n >= 3)
  const pair = headlines[n - 1],
    title = pair[seed(s, key) % 2]
  if (n === 1) note(s, key + '/setorista', title + ' · ' + where)
  else {
    let content = where + ' — ' + warning,
      headline = title
    const story = n === 2 ? 0 : n === 4 ? 1 : -1
    if (!d.less && story >= 0 && (a.story ?? -1) < story) {
      a.story = story
      ;[headline, content] = satire(a)[story]
      content = where + ' — ' + content + ' ' + warning
    }
    bulletin(s, key, headline, content, PRESS_REPORTERS[n === 2 ? 2 : n === 4 ? 4 : 18].outlet.id)
    bulletin(
      s,
      key + '/torcida',
      n >= 4 ? 'Organizada cobra a direção' : 'A arquibancada pergunta',
      n >= 4
        ? 'A gente encara a fila, a viagem e a chuva. Quem encara o microfone? ' + where
        : 'A sala ficou vazia de novo. Quem explica? ' + where,
      'acc-torcida',
    )
  }
  if (a.ultimatum && !a.ultimatum.reviewed && a.ultimatum.start !== h.id) {
    const u = a.ultimatum
    u.reviewed = true
    const games = lastGames(s).slice(0, 3)
    const points = games.reduce((v, g) => v + (g.result === 1 ? 3 : g.result === 0 ? 1 : 0), 0)
    const weak = games.length === 3 && points < 4
    const demand = (s.boardConfidence < 45 && weak) || s.boardProbation?.active
    checkCrisis(s)
    if (demand && !s.emergencyChallenge?.active && !s.needsBoardMeeting && !s.firedFromClubName)
      s.needsEmergencyMeeting = true
    a.lastReview =
      'Conselho · ' +
      points +
      ' pts em ' +
      games.length +
      ' jogos · Diretoria ' +
      s.boardConfidence +
      '% · ' +
      (s.needsEmergencyMeeting || s.emergencyChallenge?.active
        ? 'Permanência condicionada à meta esportiva.'
        : 'Cargo mantido sob observação.')
    mail(s, key + '/conselho', 'Revisão do cargo', a.lastReview, true)
    bulletin(s, key + '/decisão', 'Direção avalia o futuro do técnico', a.lastReview)
    u.left = 3
  } else if (n === 6 && !a.ultimatum) {
    a.ultimatum = { start: h.id, left: 3, meeting: true }
    mail(s, key + '/ultimato', 'Ultimato da presidência', commitment(s), true)
  }
  if (a.ultimatum && h.id !== a.ultimatum.start) a.ultimatum.left = 3
  checkCrisis(s)
}
function resolveGroup(s: GameSave, h: Round) {
  if (h.closed || h.entries.some((e) => !e.result) || (h.fixture && !h.score)) return
  h.closed = true
  const a = state(s)
  if (h.charged || h.stint !== desk(s).stint || !h.entries.some((e) => e.result && e.result !== 'Cancelada'))
    return
  if (h.entries.some((e) => e.result === 'Técnico') && a.level > 0) {
    h.recovered = true
    a.level--
    note(s, 'retorno/' + h.id, 'Coletiva concluída · pressão caiu para ' + a.level + '/6.')
    if (!a.level) {
      if (a.story != null) a.saga = (a.saga ?? 0) + 1
      a.story = undefined
      a.asked = a.serial
    }
  }
  const u = a.ultimatum
  if (u && u.start !== h.id && h.fixture && --u.left === 0) {
    delete a.ultimatum
    mail(
      s,
      'acordo/' + h.id,
      'Ultimato cumprido',
      'Três partidas com representação. A advertência está encerrada.',
      true,
    )
  }
}
export function closeDuty(s: GameSave, p: PressConferenceItem, result: Result, reason: string, auto = false) {
  const x = p.session!,
    h = roundOf(s, p),
    e = h?.entries.find((i) => i.id === p.id)
  if (!h || !e || e.result) return
  if (s.firedFromClubName || s.userClubId !== h.club || h.stint !== desk(s).stint) result = 'Cancelada'
  e.day = s.currentDateIso
  e.result = result
  e.reason = reason
  if (result === 'Auxiliar') {
    e.auto = auto
    e.line = 'Falo em nome da comissão. Decisões do técnico serão comunicadas por ele.'
  } else if (x.turns.length) e.line = x.turns.at(-1)!.line
  if (result === 'Falta' && !h.charged) charge(s, h, e)
  if (result !== 'Cancelada') {
    const v = visitPromise(s)
    if (v && !x.turns.some((t) => t.key === v.key)) {
      if (result === 'Técnico') {
        v.completedVisits = (v.completedVisits ?? 0) + 1
        if (v.completedVisits === 2) settle(s, v, true, 'Duas presenças pessoais')
      } else settle(s, v, false, 'Presença pessoal prometida · ' + result.toLowerCase())
    }
  }
  resolveGroup(s, h)
}
