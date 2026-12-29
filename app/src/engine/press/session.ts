import type { GameSave, PressConferenceItem, Fixture, PressTone } from '../types'
import { PRESS_REPORTERS, rememberPressQuestion } from '../pressBank'
import { addDays } from '../clubWeek'
import { checkCrisis, recordConfidence } from '../confidence'
import { commerce, gameType } from '../phase2Finance'
import {
  desk,
  seed,
  myClub,
  dayBR,
  sessionOpen,
  author,
  formats,
  recordOnce,
  note,
  pct,
  fixtureLabel,
  fixtures,
  oppId,
  type Session,
  type Format,
  type Question,
  type Lead,
  type Option,
  type Turn,
  type Vow,
  type Action,
} from './model'
import { bulletin, projectData, nextHome } from './events'
import { leads } from './facts'
import { registerDuty, resetAttendance, closeDuty, finishMatchAgenda, state, official } from './attendance'
import { absenceLead, absenceReply, rememberAbsence, humourEffect } from './absenceQuestions'
// A resposta só edita o clube do técnico e os dados de imprensa. Uma cópia
// do universo inteiro a cada toque é cara em aparelhos com pouca memória.
function editPress(s: GameSave): GameSave {
  return {
    ...s,
    ...structuredClone({ newsroom: s.newsroom, pressConferences: s.pressConferences, life: s.life }),
    clubs: s.clubs.map((c) =>
      c.id === s.userClubId
        ? {
            ...c,
            players: c.players.map((p) => ({ ...p })),
            tacticalMemory: structuredClone(c.tacticalMemory),
          }
        : c,
    ),
  }
}
const bounds: Record<Format, number> = {
  pre: 2,
  post: 4,
  debut: 4,
  crisis: 5,
  flash: 1,
  mixed: 1,
  training: 1,
  tv: 4,
  radio: 3,
  exclusive: 4,
  farewell: 6,
  note: 2,
}
const commitments: Action[] = [
  'win',
  'deliver',
  'price',
  'start',
  'minutes',
  'submit',
  'visit',
  'youth',
  'attend',
]
const errors: Action[] = ['blame', 'double', 'deny', 'expose', 'reveal']
const toneOf = (act: Action): PressTone =>
  errors.includes(act) || act === 'taunt'
    ? 'provocar'
    : act === 'refuse' || act === 'support'
      ? 'blindar'
      : act === 'admit' || act === 'correct'
        ? 'humilde'
        : 'confiante'
export const warning = (op: Option) =>
  op.warning ??
  (commitments.includes(op.act)
    ? 'Compromisso público'
    : op.act === 'reveal' || op.act === 'expose'
      ? 'Cita informação reservada'
      : op.act === 'blame'
        ? 'Acusação pública'
        : op.act === 'tactic'
          ? 'Expõe o plano ao rival'
          : '')
export const pending = (s: GameSave) => s.pressConferences.filter((p) => sessionOpen(s, p))
function finish(pc: PressConferenceItem, reason: string) {
  const a = pc.session!
  a.closed = reason
  delete a.current
  pc.answered = true
  pc.summary = a.turns.at(-1)?.change ?? reason
  if (!a.turns.length) pc.expired = true
}
export function expireSessions(s: GameSave, next: Fixture | null, played?: Fixture, seasonEnd = false) {
  for (const p of s.pressConferences) {
    const a = p.session
    if (!a || p.answered) continue
    const pre = a.format === 'pre' || a.format === 'debut'
    if (
      seasonEnd ||
      !sessionOpen(s, p) ||
      p.seasonYear !== s.seasonYear ||
      (pre && next?.id !== p.fixtureId) ||
      (played && p.fixtureId !== played.id) ||
      s.firedFromClubName
    ) {
      const stillUpcoming =
        pre &&
        !seasonEnd &&
        next?.id !== p.fixtureId &&
        !fixtures(s).some((f) => f.id === p.fixtureId && f.competition === a.match && f.played)
      const cancel =
        p.seasonYear !== s.seasonYear || stillUpcoming || a.club !== s.userClubId || !!s.firedFromClubName
      const reason = cancel ? 'Agenda cancelada' : 'Prazo encerrado'
      closeDuty(s, p, cancel ? 'Cancelada' : a.turns.length ? 'Parcial' : 'Falta', reason)
      finish(p, reason)
    }
  }
}
function journalist(s: GameSave, l: Lead, pc: PressConferenceItem) {
  if (l.reporter != null) return l.reporter
  const d = desk(s)
  const pools = [
    [2, 4, 17, 5],
    [0, 13, 20, 1],
    [16, 17, 19],
    [22, 23, 18],
    [23, 22, 18],
    [4, 5, 22],
    [10, 11, 19],
    [10, 11, 12],
    [11, 23, 1],
    [1, 7, 14],
    [14, 15, 6],
    [6, 2, 15],
    [7, 0, 1],
    [18, 19, 5],
    [3, 17, 18],
    [8, 9, 4],
    [21, 12, 2],
    [12, 13, 21],
    [20, 1, 13],
    [20, 2, 5],
  ]
  const top = pools[l.group]
  const booked = pending(s)
    .filter((t) => t.id !== pc.id)
    .map((t) => t.session?.current?.who)
  const score = (i: number) =>
    (seed(s, l.event + l.id + i) % 20) +
    (d.writers[i]?.access ?? 50) * 0.2 +
    (l.trap ? 100 - (d.writers[i]?.accuracy ?? 55 + ((i * 13) % 41)) : 0) * 0.18 -
    (d.recent.slice(0, 4).some((a) => a.who === i) ? 50 : 0) -
    (booked.includes(i) ? 25 : 0)
  return [...top].sort((a, b) => score(b) - score(a))[0]
}
function attach(s: GameSave, pc: PressConferenceItem, l: Lead, follow?: Action) {
  const a = pc.session!,
    who = journalist(s, l, pc),
    r = PRESS_REPORTERS[who]
  const token = [pc.id, a.turns.length, l.event, l.id, follow ?? ''].join('/')
  const options = l.options
    .map((op, i) => ({ op, sort: seed(s, token + '/' + i) }))
    .sort((a, b) => a.sort - b.sort)
    .map((x) => x.op)
  a.current = { ...l, who, token, options, follow }
  pc.questionId = l.id
  pc.question = l.question
  pc.journalistName = r.name
  pc.outletName = r.outlet.name
  pc.portalAccountId = r.outlet.id
}
function choose(s: GameSave, pc: PressConferenceItem) {
  const a = pc.session!,
    d = desk(s),
    f = fixtures(s).find((x) => x.id === pc.fixtureId && x.competition === a.match)
  if (!a.turns.length && official(a.format)) {
    const lead = absenceLead(s)
    if (lead) {
      attach(s, pc, lead)
      return true
    }
  }
  const pool = leads(s, a.format, f)
  const stamp = d.serial + (a.start ? 0 : 1)
  const used = d.recent.filter((t) => stamp - t.session < 6)
  const existing = pending(s)
    .filter((p) => p.id !== pc.id && p.session?.start)
    .map((p) => p.session?.current)
  const valid = pool.filter((l) => {
    if (l.comic && d.usedJokes?.includes(l.id)) return false
    if (l.offer && d.archive.some((t) => t.event === l.event)) return false
    if (a.turns.some((x) => x.family === l.family || (x.event === l.event && x.topic === l.id))) return false
    if (
      d.recent.some(
        (x) => x.text === l.question || x.id === l.id || (x.event === l.event && x.family === l.family),
      )
    )
      return false
    if (existing.some((q) => q?.id === l.id) || used.some((x) => x.family === l.family)) return false
    if (l.comic && (d.less || a.satire || stamp - (d.lastSat ?? -4) < 4)) return false
    if (
      l.trap &&
      (a.turns.some((t) => t.decision === 'checagem') || (stamp - (d.lastTrap ?? -3) < 3 && l.rank < 110))
    )
      return false
    return true
  })
  const score = (l: Lead) =>
    l.rank +
    (seed(s, pc.id + l.id + l.event) % 29) +
    (l.comic && !a.satire ? 22 : 0) +
    (l.callback && stamp % 5 === 0 ? 60 : 0) -
    (a.turns.some((t) => t.event === l.event) ? 30 : 0)
  const selected = valid.sort((x, y) => score(y) - score(x))[0]
  if (!selected) return false
  attach(s, pc, selected)
  return true
}
function create(s: GameSave, format: Format, f?: Fixture, important = false, linked?: Fixture) {
  const d = desk(s),
    c = myClub(s),
    day = s.currentDateIso
  const pre = format === 'pre' || format === 'debut',
    post = ['post', 'mixed', 'flash'].includes(format)
  const id = ['sala', c.id, d.stint, s.seasonYear, f?.competition ?? 'clube', f?.id ?? day, format].join('/')
  if (s.pressConferences.some((p) => p.id === id) || s.firedFromClubName) return
  const session: Session = {
    format,
    club: c.id,
    stint: d.stint,
    day,
    due: pre && f ? f.dateIso : addDays(day, post ? 3 : 6),
    max: bounds[format],
    importance: important,
    match: f?.competition,
    opponent: f ? oppId(c, f) : undefined,
    turns: [],
  }
  const title = f ? fixtureLabel(f) : dayBR(day)
  const pc: PressConferenceItem = {
    id,
    fixtureId: f?.id,
    seasonYear: s.seasonYear,
    round: f?.round ?? s.currentRound,
    question: '',
    journalistName: '',
    portalAccountId: '',
    contextLabel: formats[format] + ' · ' + title,
    contextKind: f?.isDerby ? 'derby' : format === 'crisis' ? 'crise' : 'equilibrado',
    answered: false,
    session,
  }
  if (format === 'pre' && important) session.max = 3
  if (!choose(s, pc)) return
  if (!important && d.pace !== 'completo' && !['note', 'exclusive'].includes(format)) {
    if (d.pace === 'delegado') {
      registerDuty(s, pc, linked ?? f)
      closeDuty(s, pc, 'Auxiliar', 'Delegação automática', true)
      note(s, id, 'O auxiliar atendeu a imprensa sem assumir compromissos · ' + title)
    }
    return
  }
  registerDuty(s, pc, linked ?? f)
  s.pressConferences = [pc, ...s.pressConferences].filter((p, i) => i < 22 || !p.answered)
  rememberPressQuestion(s, pc.questionId)
  return pc
}
export function schedulePress(s: GameSave, next: Fixture | null, played?: Fixture) {
  const d = desk(s)
  if (d.club !== s.userClubId) {
    for (const p of s.pressConferences)
      if (!p.answered) {
        if (p.session) finish(p, 'Fim da passagem')
        else p.expired = p.answered = true
      }
    for (const v of d.vows) if (!v.status) v.status = 'Encerrada · mudança de clube'
    d.club = s.userClubId
    d.stint++
    resetAttendance(s)
    d.observed = []
    d.rumors = []
    d.projects = []
    d.log = []
    d.lastInvite = undefined
    d.mode = undefined
    d.recent = []
    d.lastTrap = undefined
    d.lastSat = undefined
    s.activePressEffect = null
  }
  expireSessions(s, next, played)
  if (s.firedFromClubName) return
  const crisis = s.boardConfidence < 40 || s.fanConfidence < 38 || s.boardProbation?.active
  const first =
    (d.memory.every((g) => g.team !== s.userClubId) && s.currentRound === 1) ||
    (d.stint > 1 && !s.pressConferences.some((p) => p.session?.stint === d.stint))
  if (
    next &&
    !s.pressConferences.some(
      (p) =>
        p.seasonYear === s.seasonYear &&
        p.fixtureId === next.id &&
        (!p.session || (p.session.stint === d.stint && ['pre', 'debut'].includes(p.session.format))),
    )
  ) {
    create(
      s,
      first ? 'debut' : 'pre',
      next,
      !!(first || crisis || next.isDerby || next.competition !== 'league' || d.vows.some((v) => !v.status)),
    )
  }
  if (played)
    create(
      s,
      'post',
      played,
      !!(
        crisis ||
        played.isDerby ||
        played.competition !== 'league' ||
        d.vows.some((v) => v.status && d.log.some((x) => x.id === v.key && x.day === s.currentDateIso)) ||
        d.rumors.some((r) => r.fixture === played.id && r.source)
      ),
    )
  if (!next && played) create(s, 'farewell', undefined, true, played)
  if (crisis && !pending(s).some((p) => p.session?.format === 'crisis'))
    create(s, 'crisis', undefined, true, played)
  else if (played && seed(s, played.id) % 4 === 0 && next) {
    const format = (['tv', 'radio', 'training', 'flash', 'mixed'] as Format[])[seed(s, played.id + '/ar') % 5]
    create(s, format, format === 'flash' || format === 'mixed' ? played : undefined)
  }
  if (played) finishMatchAgenda(s, played)
  s.pressConferences.sort(
    (x, y) =>
      Number(x.answered) - Number(y.answered) ||
      Number(x.session?.format === 'pre') - Number(y.session?.format === 'pre'),
  )
}
export function invite(s: GameSave, fmt: Format, f?: Fixture) {
  const n = editPress(s),
    d = desk(n)
  if (d.lastInvite === s.currentDateIso || pending(s).some((p) => p.session?.start)) return s
  const p = create(n, fmt, f, true)
  if (!p) return s
  d.lastInvite = n.currentDateIso
  return n
}
export function openPress(s: GameSave, id: string, guest?: string) {
  const n = editPress(s),
    p = n.pressConferences.find((x) => x.id === id)
  if (!p?.session || !sessionOpen(n, p) || p.session.start || pending(s).some((x) => x.session?.start))
    return s
  const a = p.session,
    d = desk(n)
  if (!choose(n, p)) {
    closeDuty(n, p, 'Cancelada', 'Sem novidades nesta pauta')
    finish(p, 'Sem novidades nesta pauta')
    return n
  }
  d.serial++
  a.start = true
  const player = myClub(n).players.find((t) => t.id === guest && t.intimacy >= 55 && t.morale >= 45)
  if (player) {
    a.guest = player.id
    a.guestName = player.name
  }
  return n
}
export function askSource(s: GameSave, id: string, token: string) {
  const pc = s.pressConferences.find((p) => p.id === id)
  if (
    !pc?.session?.start ||
    pc.session.current?.token !== token ||
    pc.session.current.inspected ||
    !sessionOpen(s, pc)
  )
    return s
  const n = editPress(s),
    q = n.pressConferences.find((p) => p.id === id)!.session!.current!,
    d = desk(n)
  const r = author(d, q.who),
    source = q.source
  q.inspected = true
  const disclose = source.access === 'aberto' || source.access === 'trecho' || r.trust + r.accuracy >= 125
  q.answerSource = !disclose
    ? 'É um relato. Não tenho confirmação independente e não vou identificar quem me contou.'
    : source.access === 'trecho'
      ? 'É só este trecho. Não tenho como confirmar o restante. ' + source.public
      : source.access === 'aberto'
        ? 'Minha referência é esta. ' + source.public
        : 'Foi o que chegou à redação. ' + source.public + ' Ainda estamos apurando.'
  if (q.absence)
    q.answerSource =
      'A escala de representantes e os avisos estão no registro de Presenças. Podemos conferir cada data juntos.'
  if (q.clue === 14) q.answerSource = 'As outras matérias citam a primeira entrevista. Temos uma fonte.'
  if (q.clue === 13) q.answerSource = 'A gravação diz “jogaram em espaço pequeno”. Posso reformular.'
  if (q.clue === 2) q.answerSource = 'A produção trouxe o replay. É melhor conferir os minutos na súmula.'
  return n
}
export function skipPress(s: GameSave, id: string, delegate = false) {
  const n = editPress(s),
    p = n.pressConferences.find((x) => x.id === id)
  if (!p?.session || !sessionOpen(n, p)) return s
  p.session.delegate = delegate
  const partial = p.session.turns.length > 0
  const reason = delegate
    ? 'Auxiliar sem autorização para revelar ou prometer'
    : partial
      ? 'Participação parcial'
      : p.session.duty
        ? 'Falta sem representante'
        : 'Convite recusado'
  closeDuty(n, p, delegate ? 'Auxiliar' : partial ? 'Parcial' : 'Falta', reason)
  finish(p, reason)
  if (delegate) note(n, p.id, 'O auxiliar encerrou a pauta sem assumir compromissos.')
  return n
}
function promise(s: GameSave, q: Question, op: Option, a: Session, key: string) {
  const d = desk(s),
    c = myClub(s),
    project = q.project ?? 'north',
    gate = nextHome(s, c),
    data = projectData(c, project)
  const player = c.players.find((x) => x.id === q.person)
  const kind = op.act
  const v: Vow = {
    key,
    day: s.currentDateIso,
    due: addDays(s.currentDateIso, 7),
    kind,
    label: '',
    person: q.person,
    name: player?.name,
  }
  if (kind === 'attend') {
    v.label = 'Comparecer pessoalmente às próximas duas coletivas oficiais'
    v.completedVisits = 0
  } else if (kind === 'win') {
    const game = fixtures(s)
      .filter((x) => !x.played && (x.homeClubId === c.id || x.awayClubId === c.id))
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso))[0]
    if (!game) return 'Sem jogo pendente para vincular a previsão.'
    v.target = game.id
    v.match = game.competition
    v.due = game.dateIso
    v.label = 'Vitória · ' + fixtureLabel(game)
  } else if (kind === 'deliver' || kind === 'price') {
    if (!gate) return 'Falta confirmar o mando.'
    v.project = project
    v.amount = data.level + 1
    v.target = gate.id
    v.match = gate.competition
    v.due = gate.dateIso
    v.label =
      kind === 'deliver'
        ? data.title + ' no próximo mando'
        : 'Meia entrada na Geral na estreia de ' + data.title
    v.oldPrice = commerce(c).prices[gameType(gate, s.clubs.length)].Geral
  } else if (kind === 'submit') {
    v.label = 'Levar ' + data.title + ' ao conselho'
    v.project = project
  } else if (kind === 'visit') v.label = 'Realizar treino aberto'
  else if (kind === 'youth') v.label = 'Usar a base no próximo jogo'
  else if (player) {
    v.label =
      player.name + ' · ' + (kind === 'minutes' ? '45 minutos' : 'titular') + ' na próxima partida elegível'
    if (kind === 'minutes' && player.minutesDeal && !player.minutesDeal.outcome) {
      v.original = 'minutesDeal'
      v.label = player.name + ' · honrar o acordo de minutos nos jogos elegíveis'
    } else
      v.original = s.playerMessages.find(
        (m) => m.playerId === player.id && m.chosenPromise === 'play_next' && !m.outcome,
      )?.id
  } else return 'Declaração registrada.'
  if (d.vows.some((u) => !u.status && u.label === v.label)) return 'Compromisso reafirmado · ' + v.label
  d.vows = [v, ...d.vows.filter((v) => !v.status), ...d.vows.filter((v) => v.status).slice(0, 35)]
  return v.label
}
function reply(q: Question, op: Option, who: number): Lead {
  if (q.absence) return absenceReply(q, op, who)
  const risk = errors.includes(op.act) || op.act === 'taunt'
  const safe = q.options.find((x) => ['explain', 'support', 'admit', 'correct'].includes(x.act))
  const claim = commitments.includes(op.act)
  const disagreement = op.act === 'refuse'
  let question = op.reply ?? 'Se a gente recuperar a gravação mais tarde, vai sustentar essa resposta?'
  let options: Option[] = risk
    ? [
        { line: 'Deixa eu corrigir. ' + (safe?.line ?? 'Eu não devia ter dito isso.'), act: 'correct' },
        { line: 'Pode publicar exatamente o que eu falei. Eu sustento.', act: 'double' },
        { line: 'Não vou piorar isso falando por outra pessoa.', act: 'refuse' },
      ]
    : claim
      ? [
          { line: 'Podem guardar o trecho. É um compromisso meu.', act: 'explain' },
          { line: 'Corrigindo agora, essa é a intenção. Não posso dar garantia.', act: 'correct' },
          { line: 'Se não acontecer, a culpa vai ser da direção.', act: 'blame' },
        ]
      : [
          {
            line:
              disagreement && safe
                ? safe.line
                : 'Se houver cobrança, ela começa comigo. Não vou empurrar a conta.',
            act: disagreement && safe ? safe.act : 'admit',
          },
          { line: 'Quem quiser discordar vai ter de explicar isso na minha frente.', act: 'taunt' },
          { line: 'Vou ouvir os envolvidos antes de continuar.', act: 'refuse' },
        ]
  if (q.group === 3 && !risk && q.person && !q.comic) {
    question = 'E quem era o jogador? Você pode contar o que disse a ele?'
    options = [
      { line: 'O nome fica no vestiário. O ajuste era meu.', act: 'support' },
      { line: 'Vou contar exatamente com quem foi.', act: 'expose', warning: 'Revela o destinatário' },
      { line: 'Não vou responder sobre isso.', act: 'refuse' },
    ]
  }
  if (!risk && !claim && op.act !== 'refuse' && q.comic) {
    const scene: Record<string, [string, string, string]> = {
      S01: [
        'E o que eu faço com os catorze minutos de debate vendidos?',
        'Passa o lance na ordem certa. Se sobrar tempo, anuncia o relógio.',
        'Dobra a velocidade. Ninguém aí presta atenção mesmo.',
      ],
      S07: [
        'O homem que aluga a mesa também recebeu. Vamos ouvir a versão dele?',
        'Desde que ele traga a mesa. Ainda falta na sala.',
        'O último que entrou na lista é o culpado.',
      ],
      S09: [
        'O patrocinador quer somar o aquecimento no vídeo. O que entra na conta?',
        'No vídeo entra a marca dele. Na súmula, só o tempo em campo.',
        'Pode dobrar os minutos na edição.',
      ],
      S13: [
        'O agente quer que eu chame o jogador de caro. Facilita a renovação. Posso citar o senhor?',
        'Pode citar que o amendoim subiu. Sobre atleta, nada.',
        'Cita o presidente. A conta é dele.',
      ],
      S21: [
        'Dona Nair já quer trazer a família no próximo mando. A senhora pode comprar passagem?',
        'Primeiro o clube confirma a liberação. Por enquanto, guardem o dinheiro.',
        'Pode comprar. Eu garanto a entrega no próximo mando.',
      ],
      S29: [
        'A mãe dele perguntou se deu tempo de o filho sujar o uniforme.',
        'Eu devia ter dado mais tempo. Ela merecia conseguir ver o filho em campo.',
        'Pelo menos economizou sabão.',
      ],
    }
    const pick = scene[q.id]
    if (pick) {
      question = pick[0]
      options = [
        { line: pick[1], act: 'support' },
        { line: pick[2], act: q.id === 'S21' ? 'deliver' : q.id === 'S29' ? 'blame' : 'taunt' },
        options[2],
      ]
    }
  }
  return { ...q, question, options, reporter: who }
}
export function respond(s: GameSave, id: string, token: string, choice: number) {
  const original = s.pressConferences.find((x) => x.id === id)
  if (
    !original?.session?.start ||
    !sessionOpen(s, original) ||
    original.session.current?.token !== token ||
    !Number.isInteger(choice) ||
    !original.session.current.options[choice]
  )
    return s
  const n = editPress(s),
    d = desk(n),
    c = myClub(n),
    pc = n.pressConferences.find((x) => x.id === id)!,
    a = pc.session!,
    q = a.current!,
    op = q.options[choice]
  const key = pc.id + '/' + a.turns.length
  if (!recordOnce(d, key)) return s
  const prior = a.turns.at(-1),
    act = op.act,
    writer = author(d, q.who),
    r = PRESS_REPORTERS[q.who]
  const p = c.players.find((p) => p.id === q.person)
  const w = d.rumors.find((x) => x.id === q.event)
  const review = d.archive.find((x) => x.key === q.callback)
  if (review) review.resurface = true
  if (q.id === 'S39') recordOnce(d, 'gravacao')
  if (q.id === 'S21') {
    const plan = d.projects.find((p) => p.key === q.project)
    if (plan) plan.nair = true
  }
  if (w) w.shown = true
  if (q.event.endsWith('/integra')) {
    const original = d.rumors.find((w) => w.id + '/integra' === q.event)
    if (original) original.resolved = true
  }
  const effects: string[] = []
  let board = 0,
    fans = 0,
    personal = 0,
    cred = 0
  let reaction = 'O repórter confere as anotações.',
    news = op.headline ?? '“' + op.line + '”',
    priv = ''
  if (q.absence && !q.follow) rememberAbsence(n, q)
  if (q.absence && act === 'joke') {
    const outcome = humourEffect(n)
    fans = outcome.fans
    reaction = outcome.reaction
    news = outcome.news
  } else if (commitments.includes(act)) {
    effects.push(promise(n, q, op, a, key))
    fans = 2
    reaction = 'A rádio guarda a gravação. A promessa entra na agenda.'
  } else
    switch (act) {
      case 'deny':
      case 'blame':
      case 'double': {
        const known = q.source.access === 'aberto' || q.source.access === 'trecho'
        if (act === 'blame' || act === 'double') {
          board = act === 'double' ? -5 : -6
          fans = -2
          personal = p ? -4 : 0
        } else {
          personal = p ? -6 : 0
          board = known ? -4 : 0
          fans = known ? -3 : 0
        }
        cred = known ? -6 : -1
        reaction = known
          ? 'A redação separa a prova para conferir sua versão.'
          : 'A versão segue contestada. A fonte ainda não apresentou prova pública.'
        if (p) priv = 'Quero falar em particular. Não foi isso que combinamos.'
        if (board <= -5)
          note(n, key + '/diretor', 'A direção pede uma correção pública da declaração.', 'coletivas')
        break
      }
      case 'reveal': {
        const v = d.observed.find((v) => v.id === q.offer && !v.closed)
        if (v) {
          v.source = {
            key,
            day: n.currentDateIso,
            origin: 'Declaração do técnico',
            access: 'aberto',
            public: 'Alvo confirmado · ' + v.name,
          }
          if (!v.raised && !n.signedSales?.some((x) => x.playerId === v.target)) {
            v.raised = true
            effects.push('O vendedor ganhou poder na próxima conversa · pedido até 5% maior')
          }
          v.deadline = addDays(n.currentDateIso, 12)
          note(n, key + '/scout', 'O agente de ' + v.name + ' já usa a sua declaração no mercado.', 'mercado')
        }
        board = -4
        reaction = 'O setorista publica o nome que a foto não mostrava.'
        break
      }
      case 'expose':
        if (w?.kind === 'minutos' && p?.minutesDeal && !p.minutesDeal.outcome)
          effects.push(promise(n, q, { ...op, act: 'minutes' }, a, key))
        personal = -7
        board = -3
        priv = 'Era uma conversa nossa. Agora todo mundo sabe.'
        reaction = 'A sala consegue a confirmação que procurava.'
        if (w) w.publicName = true
        break
      case 'correct': {
        const edited = d.archive.find((x) => x.key === prior?.key)
        if (q.follow && prior && edited) {
          edited.correction = prior.correction = op.line
          const v = d.vows.find((x) => x.key === prior.key)
          if (v && !v.status) v.status = 'Retificada na mesma entrevista'
          if (errors.includes(prior.act)) {
            board = 2
            personal = 2
          }
        }
        cred = 2
        fans = -1
        news = 'Correção ao vivo · ' + op.line
        reaction = 'A correção acompanha o trecho original.'
        break
      }
      case 'taunt':
        fans = pc.contextKind === 'derby' ? 4 : 1
        board = -2
        personal = p ? -3 : 0
        cred = -2
        reaction = q.comic
          ? 'A mesa ri. O assessor pede o microfone.'
          : 'O trecho vai para a abertura do programa.'
        if (p) priv = 'Eu preferia ouvir isso de você antes de ligar a TV.'
        break
      case 'refuse':
        writer.access = pct(writer.access - 2)
        if (
          q.source.access === 'aberto' &&
          d.archive.slice(0, 5).filter((x) => x.act === 'refuse').length >= 2
        ) {
          cred = -2
          fans = -1
          effects.push('Terceira recusa recente diante de fatos públicos')
        }
        reaction = 'O assessor encerra o assunto sem dar outra pista.'
        break
      case 'tactic':
        if (pc.fixtureId && !['post', 'flash', 'mixed'].includes(a.format)) {
          c.tacticalMemory ??= { recentPatterns: [], penaltyBook: {} }
          c.tacticalMemory.openTrainingLeakDate = a.due
          c.tacticalMemory.openTrainingLeakLevel = Math.max(0.2, c.tacticalMemory.openTrainingLeakLevel ?? 0)
          reaction = 'O analista adversário anota a saída anunciada.'
          board = -1
        } else reaction = 'O trecho fica no arquivo tático.'
        break
      default:
        cred = q.trap ? 4 : 1
        fans = q.trap ? 2 : act === 'admit' ? 1 : 0
        if (p && [3, 4, 13, 14].includes(q.group)) {
          personal = 3
          priv = 'Obrigado por não me deixar sozinho nessa.'
        }
        if (q.trap) writer.accuracy = pct(writer.accuracy + 1)
        if (act === 'explain' || act === 'admit') writer.access = pct(writer.access + 1)
        reaction = q.comic
          ? 'Até o assessor disfarça o riso.'
          : q.trap
            ? 'O jornalista pede à produção que confira a premissa.'
            : 'A próxima pergunta vem do outro lado da sala.'
    }
  if (q.absence) {
    if (act === 'blame') {
      reaction = 'O assessor abre o histórico dos avisos e pede que você corrija a acusação.'
      const proof = state(n).history.find((h) => h.stint === d.stint && h.entries.some((e) => e.warning))
      const warning = proof?.entries.find((e) => e.warning)?.warning
      if (warning) {
        note(n, key + '/assessor', 'Assessoria · “Enviei este aviso. Por que a culpa é nossa?” ' + warning)
        bulletin(
          n,
          key + '/avisos',
          'Assessoria rebate o técnico',
          'Mensagem enviada pela assessoria · ' + warning,
        )
      }
    }
    if (act === 'challenge') {
      reaction = 'O repórter consulta o registro e corrige a pergunta no ar.'
      news = 'Redação retifica a versão sobre as ausências'
    }
    if (act === 'double') {
      reaction = 'O registro desmente a versão. A diretoria pede uma retratação pública.'
      bulletin(n, key + '/contradição', 'Versão do técnico entra em crise', q.source.public)
    }
  }
  if (act === 'taunt' && pc.contextKind === 'derby' && a.opponent && ['pre', 'debut'].includes(a.format)) {
    n.activePressEffect = {
      round: n.currentRound,
      tone: 'provocar',
      contextKind: 'derby',
      label: 'Provocação no clássico · rival mobilizado',
      atkMult: 1,
      defMult: 1,
      pressMult: 1,
      foulMult: 1,
      rivalAtkMult: 1.025,
      rivalFoulMult: 1.02,
      shield: false,
      boomerangMult: 1,
    }
    effects.push('Rival motivado para o clássico')
    bulletin(
      n,
      key + '/rival',
      'O outro banco responde',
      '“Imprimi a frase e colei no vestiário. Economizei a palestra.”',
    )
  }
  if (q.id === 'S07') reaction = 'A assessoria apaga o grupo “SIGILO ABSOLUTO”. O print chega antes.'
  if (q.id === 'S21') reaction = 'Dona Nair continua sentada. O presidente pega o microfone de pé.'
  if (q.id === 'S01' && act !== 'blame' && act !== 'double')
    reaction = 'A emissora inverte o replay. Agora a conta fecha.'
  if ((q.id === 'S29' || q.id === 'familia-base') && act === 'blame')
    priv = 'Minha mãe guardou esses segundos. Precisava rir de mim?'
  if (a.guestName && act === 'support' && c.players.some((p) => p.id === a.guest))
    reaction = a.guestName + ' concorda e pede a palavra em defesa do grupo.'
  if (!q.follow) {
    d.recent = [
      { id: q.id, text: q.question, event: q.event, family: q.family, who: q.who, session: d.serial },
      ...d.recent,
    ].slice(0, 40)
    if (q.comic) {
      a.satire = true
      d.usedJokes = [...(d.usedJokes ?? []), q.id]
      d.lastSat = d.serial
    }
    if (q.trap) d.lastTrap = d.serial
    rememberPressQuestion(n, q.id)
  }
  writer.trust = pct(writer.trust + cred)
  writer.asked++
  if (p && personal) {
    const adjusted = personal < 0 && p.hidden.temperamento >= 15 ? personal - 1 : personal
    p.intimacy = pct(p.intimacy + adjusted)
    p.morale = Math.max(25, Math.min(99, p.morale + Math.round(adjusted / 2)))
    effects.push(p.name + ' · vínculo ' + signed(adjusted))
    if (priv) note(n, key + '/jogador', p.name + ' · “' + priv + '”', 'elenco')
  }
  if (board || fans) recordConfidence(n, 'fala/' + key, 'Coletiva · ' + op.line, board, fans)
  if (board) effects.push('Diretoria ' + signed(board))
  if (fans) effects.push('Torcida ' + signed(fans))
  if (cred) effects.push('Credibilidade ' + signed(cred))
  const turn: Turn = {
    key,
    day: n.currentDateIso,
    by: q.who,
    source: q.source.origin,
    question: q.question,
    line: op.line,
    topic: q.id,
    act,
    reaction,
    change: effects.join(' · ') || 'Sem mudança pública',
    news,
    person: q.person,
    name: q.name,
    privateReply: priv,
    decision: q.trap ? 'checagem' : undefined,
    event: q.event,
    family: q.family,
  }
  a.turns.push(turn)
  d.archive = [
    {
      ...turn,
      stint: d.stint,
      club: c.id,
      season: s.seasonYear,
      format: a.format,
      match: pc.fixtureId,
      opponent: a.opponent,
      competition: pc.contextLabel,
    },
    ...d.archive,
  ].filter(
    (x, i, all) =>
      i < 105 ||
      x.correction ||
      commitments.includes(x.act) ||
      errors.includes(x.act) ||
      x.format === 'farewell' ||
      all.findIndex((t) => t.season === x.season) === i,
  )
  // Preserve ao menos uma manchete por temporada entre as últimas vinte.
  if (d.archive.length > 200) {
    const keep = new Set<number>()
    const older = d.archive.slice(170).filter((t) => {
      if (keep.has(t.season)) return false
      keep.add(t.season)
      return keep.size <= 20
    })
    d.archive = d.archive
      .slice(0, 200 - older.length)
      .concat(older.filter((t) => d.archive.indexOf(t) >= 200 - older.length))
  }
  pc.quote = op.line
  pc.summary = turn.change
  pc.chosenTone = toneOf(act)
  if (n.life)
    n.life.quotes = [
      {
        by: r.name,
        account: r.outlet.id,
        outlet: r.outlet.name,
        quote: op.line,
        club: c.id,
        day: n.currentDateIso,
        round: s.currentRound,
        year: s.seasonYear,
      },
      ...(n.life.quotes ?? []),
    ].slice(0, 30)
  bulletin(
    n,
    key,
    n.managerName + ' · ' + news,
    r.name + ' · ' + r.outlet.name + ' — ' + q.question + '\n' + n.managerName + ' — “' + op.line + '”',
    r.outlet.id,
  )
  if (a.turns.length >= a.max) finish(pc, 'Entrevista concluída')
  else if (
    !a.followed &&
    !q.follow &&
    (q.absence ||
      q.trap ||
      q.comic ||
      errors.includes(act) ||
      commitments.includes(act) ||
      act === 'taunt' ||
      writer.trust < 42 ||
      a.turns.length === 2)
  ) {
    a.followed = true
    const next = reply(q, op, q.who)
    // A réplica pertence a esta declaração, mesmo quando o repórter volta ao mesmo assunto.
    if (d.archive.slice(0, 40).some((t) => t.question === next.question)) {
      next.question = 'Você disse “' + op.line + '”. ' + next.question
    }
    if (q.group === 3 && p)
      for (const opt of next.options) if (opt.act === 'expose') opt.line = 'Foi com ' + p.name + '.'
    attach(n, pc, next, act)
  } else if (!choose(n, pc)) finish(pc, 'Pauta encerrada')
  if (pc.answered) {
    closeDuty(n, pc, a.turns.every((t) => t.act === 'refuse') ? 'Parcial' : 'Técnico', 'Coletiva concluída')
    n.cutsceneSeen = { ...n.cutsceneSeen, press_arrival: (n.cutsceneSeen?.press_arrival ?? 0) + 1 }
  }
  checkCrisis(n)
  return n
}
function signed(x: number) {
  return (x > 0 ? '+' : '') + x
}
export function repair(s: GameSave, key: string, how: 'pessoal' | 'publicar' | 'mediar') {
  const n = editPress(s),
    d = desk(n),
    line = d.archive.find((l) => l.key === key),
    c = myClub(n)
  if (
    !line ||
    line.repaired ||
    line.stint !== d.stint ||
    line.club !== c.id ||
    line.correction ||
    ![...errors, 'taunt'].includes(line.act)
  )
    return s
  const p = c.players.find((x) => x.id === line.person)
  if (how !== 'publicar' && !p) return s
  line.repaired = true
  if (how === 'publicar') {
    line.correction = 'Falei sem o cuidado necessário. Retiro o que disse e assumo a responsabilidade.'
    bulletin(
      n,
      'corrigir/' + key,
      'Retratação · ' + line.line,
      line.correction,
      PRESS_REPORTERS[line.by].outlet.id,
    )
    recordConfidence(n, 'correcao/' + key, 'Direito de resposta', 2, 1)
  } else if (p) {
    const cap = c.players.find((x) => x.id === c.tactic.setPieces.captainId)
    const accepted = how === 'pessoal' || (cap && cap.intimacy >= 50 && cap.id !== p.id)
    if (accepted) p.intimacy = pct(p.intimacy + 3)
    note(
      n,
      'reparo/' + key,
      p.name + ' · ' + (accepted ? 'Aceitou conversar. Vínculo +3.' : 'Mediação recusada.'),
    )
  }
  return n
}
