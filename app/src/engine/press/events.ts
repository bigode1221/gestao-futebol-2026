import type { Club, GameSave, Fixture, Player } from '../types'
import type { LiveMatchState } from '../matchEngine'
import {
  desk,
  recordOnce,
  seed,
  myClub,
  note,
  pct,
  academy,
  fixtureLabel,
  fixtures,
  belongs,
  oppId,
  type Watch,
  type Whisper,
  type Speech,
  type Plan,
  type Vow,
  type Evidence,
} from './model'
import { recordConfidence } from '../confidence'
import { addDays } from '../clubWeek'
import { PROJECTS } from '../clubCampus'
import { FACILITY_DEFS } from '../facilities'
import { marketClub } from '../marketClubs'
import { commerce, gameType } from '../phase2Finance'

export function bulletin(
  s: GameSave,
  key: string,
  headline: string,
  body: string,
  accountId = 'acc-globobola',
  day = s.currentDateIso,
) {
  const id = 'imprensa/' + key
  if (s.socialPosts.some((p) => p.id === id)) return
  const value = seed(s, id)
  s.socialPosts = [
    {
      id,
      accountId,
      dateLabel: day,
      headline,
      body,
      hashtags: ['#Coletiva'],
      likes: 200 + (value % 5043),
      reposts: 40 + (value % 417),
      replies: 11 + (value % 323),
      relatedClubIds: [s.userClubId],
    },
    ...s.socialPosts,
  ].slice(0, 60)
  const w = s.life
  if (w && !w.paper.some((p) => p.id === id))
    w.paper = [
      { id, title: headline, body, day, club: s.userClubId, beat: 'Coletiva' as const },
      ...w.paper,
    ].slice(0, 56)
}
export function trackWatch(s: GameSave, club: string, target: string, phase: Watch['phase'], price?: number) {
  const d = desk(s),
    team = marketClub(s, club) ?? s.world?.foreignClubs.find((c) => c.id === club)
  const p = team?.players.find((p) => p.id === target)
  let v = d.observed.find((o) => o.target === target && o.club === club && !o.closed)
  if (!v) {
    if (!p || phase === 'parecer' || phase === 'assinatura') return
    const decoy =
      team?.players.find((t) => t.id !== target && 'macroPosition' in t && t.macroPosition === 'ATA') ??
      team?.players.find((t) => t.id !== target)
    const id = ['alvo', club, target, s.currentDateIso, phase].join('/')
    v = {
      id,
      target,
      club,
      day: s.currentDateIso,
      name: p.name,
      decoy: decoy?.name,
      team: team!.shortName,
      phase,
    }
    d.observed = [v, ...d.observed.filter((o) => o.target !== target)].slice(0, 44)
  }
  if (['oferta', 'consulta', 'recusa'].includes(v.phase) && (phase === 'parecer' || phase === 'visita'))
    return
  v.phase = phase
  v.day = s.currentDateIso
  v.price = price ?? v.price
  v.closed = ['assinatura', 'desistência'].includes(phase)
  const seen = seed(s, v.id + phase) % 100
  const visit = phase === 'visita',
    report = phase === 'parecer'
  if ((visit || report) && v.source?.access === 'aberto') return
  if (visit || report) {
    // Uma foto revela a presença do observador, não o nome procurado.
    if (seen < (visit ? 47 : 16))
      v.source ??= {
        key: v.id + '/tribuna',
        day: v.day,
        access: 'trecho',
        origin: 'Foto da tribuna',
        owner: 10,
        public: 'O observador do clube foi visto em um jogo do ' + v.team + '. A foto não identifica o alvo.',
      }
  } else if (v.closed || seen < 55 || v.source?.access === 'aberto') {
    v.source = {
      key: v.id + '/' + phase,
      day: v.day,
      access: v.closed ? 'aberto' : 'relato',
      origin: v.closed ? 'Comunicado do clube' : 'Representante do atleta',
      owner: 11,
      public: v.name + ' · ' + v.team + ' · ' + phase,
    }
  }
  if (v.source?.day === v.day && !v.closed)
    note(s, v.source.key, 'Assessoria · ' + v.source.public, 'mercado')
}
export function speechOptions(p: Player, scope: Speech['scope']): Speech[] {
  const options: [Speech['topic'], string, string][] = [
    [
      'cobertura',
      'Se ele não voltar, eu tiro. ' + p.name + ', fecha esse corredor com o ponta.',
      'Se ele não voltar, eu tiro.',
    ],
    ['confiança', 'A conta é minha. Quero a bola no chão, mesmo se a gente errar.', 'A conta é minha.'],
    [
      'ataque',
      'Ele pode ficar até amanhã aí que a bola não chega. Aproximem do ataque!',
      'Ele pode ficar até amanhã aí…',
    ],
    ['cobertura', 'Fecha a porta! A defesa tá dando mais espaço que esse corredor.', 'Fecha a porta!'],
    ['pressão', 'Vamos testar teu plano por dez minutos. Sobe a marcação.', 'Vamos testar teu plano.'],
    ['descanso', 'Vou segurar você. Quero todo mundo inteiro no próximo jogo.', 'Vou segurar você.'],
    ['entrada', 'Se a gente abrir dois e ainda der pra trocar, você entra.', 'Você entra.'],
  ]
  return options.map(([topic, line, fragment]) => ({
    topic,
    line,
    fragment,
    subject: p.id,
    listener: p.id,
    name: p.name,
    scope,
  }))
}
export function confidential(
  s: GameSave,
  p: Player,
  key: string,
  kind: Whisper['kind'],
  fact: string,
  speech?: Speech,
  fixture?: string,
  day = s.currentDateIso,
) {
  const d = desk(s),
    id = d.stint + '/' + key
  if (d.rumors.some((x) => x.id === id) || !recordOnce(d, 'priv/' + id)) return
  const group = speech?.scope === 'grupo',
    angry =
      p.morale < 50 || p.intimacy < 45 || (!!p.minutesDeal?.outcome && p.minutesDeal.outcome === 'quebrada')
  const chance = Math.min(
    50,
    (angry ? 25 : group ? 10 : 3) + (d.mode === 'aberto' ? 8 : d.mode === 'restrito' ? -3 : 0),
  )
  const audible = group && seed(s, 'porta' + id) % 3 === 0
  const source = audible
    ? 'Microfone no corredor'
    : speech
      ? 'Relato de quem estava na sala'
      : 'Representante ouvido pelo setorista'
  const leak = seed(s, 'relato' + id) % 100 < chance
  const reported =
    kind === 'minutos'
      ? 'O agente diz que há um acordo de minutos e contesta o prazo.'
      : kind === 'líder'
        ? 'O capitão teria intermediado uma conversa.'
        : kind === 'venda'
          ? 'O agente diz que houve uma reunião sobre saída.'
          : 'Segundo o agente, o jogador recebeu uma resposta sobre a escalação.'
  const w: Whisper = {
    id,
    club: s.userClubId,
    day,
    person: p.id,
    name: p.name,
    fact,
    kind,
    speech,
    fixture,
    originId: key,
    chance,
    witnesses: [s.managerName, p.name, ...(group ? ['Grupo no intervalo'] : [])],
    reason: angry ? 'Atrito com o atleta' : group ? 'Conversa diante do grupo' : 'Conversa reservada',
    expires: addDays(day, 10),
  }
  if (leak) {
    const owner = seed(s, 'autor' + id) % 2 ? 22 : 23
    w.source = {
      key: id,
      origin: source,
      day,
      owner,
      access: audible ? 'trecho' : 'relato',
      public: audible
        ? '“' + speech!.fragment + '”'
        : speech
          ? 'Uma testemunha relata uma conversa sobre ' + speech.topic + ' no intervalo.'
          : p.name + ' · ' + reported,
    }
    if (audible)
      w.full = {
        key: id + '/integra',
        origin: 'Gravação do corredor',
        access: 'trecho',
        day: addDays(day, 1 + (seed(s, id) % 4)),
        public: speech!.line,
        owner,
      }
    note(s, id, 'Assessoria · ' + source + ' · ' + w.source.public)
  }
  d.rumors = [
    w,
    ...d.rumors.filter((r) => r.expires >= day && !r.resolved),
    ...d.rumors.filter((r) => r.expires < day || r.resolved).slice(0, 12),
  ]
}
export function projectData(c: Club, key: string) {
  if (Object.hasOwn(PROJECTS, key)) {
    const k = key as keyof typeof PROJECTS,
      info = PROJECTS[k],
      st = c.campus?.[k]
    return {
      title: info.name,
      rem: st?.remaining ?? 0,
      level: st?.level ?? 0,
      cost: info.cost[st?.level ?? 0] ?? 0,
      seats: ['north', 'south'].includes(k) ? 2000 : ['east', 'west'].includes(k) ? 2500 : 0,
    }
  }
  const k = key as keyof typeof FACILITY_DEFS,
    state = c.facilities[k]
  return {
    title: FACILITY_DEFS[k].name,
    rem: state.upgradingRoundsLeft,
    level: state.level,
    cost: FACILITY_DEFS[k].upgradeCostsM[state.level - 1] ?? 0,
    seats: 0,
  }
}
export function propose(
  s: GameSave,
  key: string,
  submit: boolean,
  priority: string,
  reason: string,
  term: string,
) {
  const next = structuredClone(s),
    d = desk(next),
    data = projectData(myClub(next), key)
  if (
    !data.cost ||
    data.rem ||
    d.projects.some((p) => p.key === key && ['pedido', 'aprovado'].includes(p.phase))
  )
    return s
  const plan: Plan = {
    key,
    ...data,
    day: s.currentDateIso,
    phase: submit ? 'pedido' : 'estudo',
    public: submit,
    priority,
    reason,
    term,
    due: submit ? addDays(s.currentDateIso, 3) : undefined,
  }
  d.projects = [plan, ...d.projects.filter((p) => p.key !== key)]
  if (submit) {
    bulletin(
      next,
      'projeto/' + d.stint + key + plan.day,
      plan.title + ' chega ao conselho',
      priority + ' · ' + reason + ' · ' + term + '. Ainda sem autorização de início.',
    )
    for (const v of d.vows)
      if (!v.status && v.kind === 'submit' && v.project === key) settle(next, v, true, 'Pedido protocolado')
  }
  note(
    next,
    'plan/' + key + plan.day + submit,
    plan.title +
      ' · ' +
      (submit ? 'O conselho vai deliberar em três dias.' : 'Estudo reservado. Nenhum gasto.'),
    'estrutura',
  )
  return next
}
export function syncWorks(s: GameSave, day = s.currentDateIso) {
  const d = desk(s),
    c = myClub(s)
  for (const key of [...Object.keys(PROJECTS), ...Object.keys(FACILITY_DEFS)]) {
    const data = projectData(c, key)
    let w = d.projects.find((p) => p.key === key)
    if (!w && !data.rem) continue
    if (data.rem) {
      if (!w) {
        w = {
          ...data,
          key,
          day,
          public: true,
          phase: 'em obra',
          priority: 'Estrutura',
          reason: 'Investimento confirmado',
          term: 'Cronograma do clube',
        }
        d.projects.push(w)
      }
      if (w.phase !== 'em obra') {
        if (w.phase === 'inaugurado' || w.phase === 'entregue') delete w.nair
        w.phase = 'em obra'
        w.public = true
        w.day = day
        delete w.first
      }
      w.level = data.level
      w.rem = data.rem
      w.step = data.level + 1
    } else if (w && w.rem && data.level > w.level) {
      w.phase = 'entregue'
      w.level = data.level
      w.rem = 0
      w.day = day
      note(s, 'entrega/' + key + day, w.title + ' entregue. Conferir a primeira utilização.', 'estrutura')
    } else if (w && w.phase === 'pedido' && w.due && day >= w.due) {
      w.phase =
        s.boardProbation?.facilitiesFrozen || s.boardConfidence < 30
          ? 'vetado'
          : c.budgetMillions < data.cost
            ? 'adiado'
            : 'aprovado'
      w.day = day
      note(
        s,
        'voto/' + key + day,
        w.title + ' · Pedido ' + w.phase + '. O início da obra ainda depende de você.',
        'estrutura',
      )
      bulletin(
        s,
        'voto/' + key + day,
        w.title + ' · Pedido ' + w.phase,
        'Decisão do conselho. Ainda sem gasto ou início automático.',
      )
    }
  }
}
export function nextHome(s: GameSave, c: Club) {
  return fixtures(s)
    .filter((f) => !f.played && f.homeClubId === c.id && f.continentalStage !== 'Final')
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso))[0]
}
export function workForecast(s: GameSave, c: Club, w: Plan) {
  const f = nextHome(s, c)
  const ticks = s.fixtures.filter((g) => !g.played && belongs(c, g) && f && g.dateIso < f.dateIso).length
  return { f, ticks, ready: ticks >= w.rem }
}
export function settle(s: GameSave, v: Vow, ok: boolean, why: string, alreadyScored = false) {
  if (v.status) return
  v.status = (ok ? 'Cumprida' : 'Descumprida') + ' · ' + why
  if (!alreadyScored) recordConfidence(s, 'palavra/' + v.key, v.label + ' · ' + why, ok ? 1 : -3, ok ? 3 : -5)
  const person = myClub(s).players.find((p) => p.id === v.person)
  if (person && !alreadyScored) person.intimacy = pct(person.intimacy + (ok ? 3 : -5))
  note(s, v.key, v.label + ' · ' + v.status)
  bulletin(s, 'voto/' + v.key, v.label, v.status)
}
export function evaluateWorkAtGates(s: GameSave, f: Fixture) {
  const c = myClub(s),
    d = desk(s)
  if (f.homeClubId !== c.id || f.continentalStage === 'Final') return
  const price = commerce(c).prices[gameType(f, s.clubs.length)].Geral
  for (const v of d.vows.filter((v) => !v.status && ['deliver', 'price'].includes(v.kind))) {
    const level = v.project ? projectData(c, v.project).level : 0
    if (v.kind === 'deliver' && v.target === f.id && v.match === f.competition)
      settle(s, v, level >= (v.amount ?? 1), 'Etapa liberada na abertura · nível ' + level)
    if (v.kind === 'price' && (!v.project || level >= (v.amount ?? 0)))
      settle(s, v, price <= (v.oldPrice ?? 0) / 2, 'Ingresso popular a R$ ' + price)
  }
  for (const w of d.projects.filter((w) => w.phase === 'entregue')) {
    w.phase = 'inaugurado'
    w.first = f.id
    w.day = f.dateIso
    w.attendance = f.attendance
    w.capacity = f.stadiumCapacity
    if (w.nair)
      bulletin(
        s,
        'nair' + w.key + f.id,
        'Dona Nair volta à Norte',
        '“Hoje eu trouxe um banquinho pro presidente. Vai que lota de novo.”',
      )
  }
}
export function matchNews(
  s: GameSave,
  f: Fixture,
  m: LiveMatchState,
  starters: Set<string>,
  eligible: Set<string>,
) {
  const d = desk(s),
    c = myClub(s),
    home = c.id === f.homeClubId
  const us = home ? f.homeGoals : f.awayGoals,
    them = home ? f.awayGoals : f.homeGoals
  const result =
    us - them || ((home ? f.penaltyHome : f.penaltyAway) ?? 0) - ((home ? f.penaltyAway : f.penaltyHome) ?? 0)
  const played = new Set([
    ...starters,
    ...f.events.filter((e) => e.teamId === c.id && e.type === 'sub').map((e) => e.playerId),
  ])
  const id = s.seasonYear + '/' + f.id
  const hero = f.events
    .filter((e) => e.type === 'goal' && e.varOutcome !== 'anulado' && e.teamId === c.id)
    .at(-1)
  const page = s.matchDiary?.find((p) => p.id === c.id + '/' + id)
  const names = [...m.homePlayers, ...m.awayPlayers]
  const noteText = f.events
    .filter(
      (e) =>
        (e.type === 'goal' && e.varOutcome !== 'anulado') ||
        e.type === 'red' ||
        (e.type === 'sub' && e.teamId === c.id),
    )
    .map(
      (e) =>
        e.minute +
        '′ ' +
        ({ goal: 'Gol', red: 'Vermelho', sub: 'Entrou' } as Record<string, string>)[e.type] +
        ' ' +
        (names.find((p) => p.id === e.playerId)?.name ?? '') +
        (e.teamId === c.id ? '' : ' (rival)'),
    )
    .join(' · ')
  const a = {
    id,
    year: s.seasonYear,
    day: f.dateIso,
    team: c.id,
    coach: s.managerName,
    rival: oppId(c, f),
    opponent: page?.opponent ?? (home ? m.awayShort : m.homeShort),
    us,
    them,
    score: page?.score ?? us + ' × ' + them,
    competition: fixtureLabel(f),
    notes: noteText || 'Sem gols, expulsões ou trocas registradas.',
    heroId: hero?.playerId,
    hero: names.find((p) => p.id === hero?.playerId)?.name,
    keyGame: !!f.isDerby || !!f.cupStage || !!f.continentalStage || Math.abs(result) >= 3,
    pen: f.penaltyHome != null,
  }
  const list = [a, ...d.memory.filter((x) => x.id !== id)]
  d.memory = list
    .filter(
      (x, i) => i < 48 || x.keyGame || list.findIndex((y) => y.rival === x.rival && y.team === x.team) === i,
    )
    .slice(0, 165)
  for (const talk of m.lockerTalks ?? []) {
    const p = c.players.find((p) => p.id === talk.subject)
    if (!p) continue
    confidential(s, p, 'fala/' + id + '/' + talk.scope, 'intervalo', talk.line, talk, f.id, f.dateIso)
    if (talk.topic === 'entrada') {
      const opened = f.events.some(
        (e) =>
          e.minute > 45 &&
          e.minute < 90 &&
          e.type === 'goal' &&
          e.varOutcome !== 'anulado' &&
          e.scoreAfter &&
          (home ? 1 : -1) * (e.scoreAfter.home - e.scoreAfter.away) >= 2,
      )
      if (
        opened &&
        eligible.has(p.id) &&
        f.events.filter((e) => e.type === 'sub' && e.teamId === c.id).length < 5
      )
        p.intimacy = pct(p.intimacy + (played.has(p.id) ? 4 : -5))
    }
  }
  for (const v of d.vows.filter((v) => !v.status)) {
    if (v.kind === 'win' && v.target === f.id && v.match === f.competition) settle(s, v, result > 0, a.score)
    if (v.kind === 'youth')
      settle(
        s,
        v,
        c.players.some((p) => played.has(p.id) && academy(c, p)),
        'Participação da base',
      )
    if (v.kind === 'start' || v.kind === 'minutes') {
      const p = c.players.find((p) => p.id === v.person)
      if (!p) {
        v.status = 'Encerrada · saiu do clube'
        continue
      }
      if (!eligible.has(p.id) && !played.has(p.id)) continue
      if (v.kind === 'minutes' && v.original === 'minutesDeal') {
        if (p.minutesDeal?.outcome)
          settle(s, v, p.minutesDeal.outcome === 'cumprida', 'Meta privada verificada', true)
        continue
      }
      const minutes = (m.spatial?.playerSeconds?.[p.id] ?? 0) / 18
      const linked = v.original && s.playerMessages.some((u) => u.id === v.original && !!u.outcome)
      settle(
        s,
        v,
        v.kind === 'start' ? starters.has(p.id) : minutes >= 45,
        v.kind === 'start' ? 'Onze inicial' : Math.floor(minutes) + ' min',
        !!linked,
      )
    }
  }
  syncWorks(s, f.dateIso)
}
import {holdVisit} from './training'
export function updateSources(s: GameSave) {
  holdVisit(s,s.currentDateIso)
  const d = desk(s),
    c = myClub(s)
  syncWorks(s)
  for (const v of d.vows.filter((v) => !v.status && v.original === 'minutesDeal')) {
    const player = c.players.find((p) => p.id === v.person),
      result = player?.minutesDeal?.outcome
    if (result) settle(s, v, result === 'cumprida', 'Acordo de minutos conferido', true)
  }
  for (const w of d.rumors) {
    if (w.investigation && w.investigation.day <= s.currentDateIso && recordOnce(d, 'ata/' + w.id))
      bulletin(s, 'ata/' + w.id, 'Vazou o roteiro da reunião de sigilo', w.investigation.public)
    if (
      w.full &&
      w.source &&
      !w.resolved &&
      w.shown &&
      w.full.day <= s.currentDateIso &&
      recordOnce(d, 'full/' + w.id)
    ) {
      const line = d.archive.find(
        (t) => t.event === w.id && ['deny', 'double'].includes(t.act) && !t.correction,
      )
      bulletin(s, 'audio/' + w.id, 'Rádio divulga a gravação completa', w.full.public)
      if (line) recordConfidence(s, 'audio/' + w.id, 'A gravação contradiz a negativa', -3, -4)
    }
  }
  for (const v of d.vows)
    if (
      !v.status &&
      v.due < s.currentDateIso &&
      !['start', 'minutes', 'win', 'deliver', 'price', 'youth', 'attend'].includes(v.kind)
    )
      settle(s, v, false, 'Prazo encerrado')
  for (const w of d.observed.filter((o) => !o.closed)) {
    if (
      c.players.some((p) => p.id === w.target) ||
      s.signedSales?.some((p) => p.playerId === w.target && p.buyerId === c.id)
    )
      trackWatch(s, w.club, w.target, 'assinatura')
    else if (w.deadline && w.deadline < s.currentDateIso) trackWatch(s, w.club, w.target, 'desistência')
  }
}
export function observePressEvents(prev: GameSave, s: GameSave) {
  if (s.id !== prev.id || s.userClubId !== prev.userClubId || s.seasonYear !== prev.seasonYear) return
  const c = myClub(s),
    old = myClub(prev)
  if (!old || !c) return
  const changed = s.newsroom !== prev.newsroom
  if (!changed) s.newsroom = structuredClone(prev.newsroom)
  if (s.life && s.life === prev.life) s.life = { ...s.life }
  for (const p of c.players) {
    const prior = old.players.find((a) => a.id === p.id)
    const deal = p.minutesDeal
    if (
      deal &&
      !deal.outcome &&
      deal.club === c.id &&
      (!prior?.minutesDeal ||
        prior.minutesDeal.target !== deal.target ||
        prior.minutesDeal.outcome ||
        prior.minutesDeal.extended !== deal.extended)
    )
      confidential(
        s,
        p,
        'min/' + s.currentDateIso + '/' + p.id + '/' + deal.target + '/' + deal.extended,
        'minutos',
        deal.target + ' minutos em jogos elegíveis. Suspensões e lesões não consomem o prazo.',
      )
  }
  for (const msg of s.playerMessages)
    if (msg.chosenPromise && !prev.playerMessages.find((m) => m.id === msg.id)?.chosenPromise) {
      const p = c.players.find((a) => a.id === msg.playerId)
      if (p)
        confidential(
          s,
          p,
          msg.id,
          msg.chosenPromise === 'list_transfer' ? 'venda' : 'acordo',
          {
            play_next: 'Titularidade no próximo jogo elegível',
            rest_next: 'Descanso no próximo jogo elegível',
            list_transfer: 'Liberado para negociação',
            refused: 'Pedido recusado',
          }[msg.chosenPromise],
          undefined,
          msg.fixtureId,
        )
    }
  if (
    c.lastOpenTraining &&
    (old.lastOpenTraining?.year !== c.lastOpenTraining.year ||
      old.lastOpenTraining.round !== c.lastOpenTraining.round)
  ) {
    for (const v of desk(s).vows)
      if (!v.status && v.kind === 'visit' && v.scope!=='media')
        settle(s, v, s.currentDateIso <= v.due, 'Treino aberto para a torcida')
  }
  const talk = s.life?.talk
  if (talk && talk.club === c.id && !talk.result && talk.date !== prev.life?.talk?.date) {
    const p = c.players.find((p) => p.id === talk.a)
    if (p)
      confidential(
        s,
        p,
        'lider/' + talk.date,
        'líder',
        'Mediação de ' +
          talk.leader +
          ' · ' +
          (talk.plan === 'shared' ? 'Os dois precisam jogar' : 'Só um titular'),
      )
  }
  updateSources(s)
}

// A investigação tem uma trilha própria. Mesmo com a ata em mãos, ninguém
// pode atribuir o áudio a uma pessoa sem outra evidência.
export function investigate(s: GameSave, key: string, method: 'capitão' | 'reunião' | 'nota') {
  const n = structuredClone(s),
    d = desk(n),
    w = d.rumors.find((r) => r.id === key),
    c = myClub(n)
  if (!w?.source || w.checked || w.resolved || w.expires < n.currentDateIso) return s
  const captain = c.players.find((p) => p.id === c.tactic.setPieces.captainId)
  w.checked = method
  if (method === 'capitão') {
    const heard =
      captain && (w.witnesses.includes(captain.name) || w.speech?.scope === 'grupo' || w.kind === 'líder')
    w.checked = heard
      ? 'Capitão · “Eu ouvi a conversa. Posso confirmar o contexto, não a origem do vazamento.”'
      : 'O capitão não presenciou a conversa.'
    if (captain && heard) captain.intimacy = pct(captain.intimacy + 1)
  } else if (method === 'reunião') {
    w.checked = 'Reunião de sigilo marcada. A lista de distribuição incluiu a rádio por engano.'
    w.investigation = {
      key: w.id + '/roteiro',
      day: addDays(n.currentDateIso, 1),
      origin: 'Roteiro enviado à rádio',
      owner: 22,
      public: '9h12 · cobrar silêncio. 9h13 · bater na mesa. 9h14 · recolher as cópias.',
      access: 'trecho',
    }
    w.expires = addDays(n.currentDateIso, 10)
    d.mode = 'restrito'
  } else {
    w.checked = 'O clube preservou os nomes e pediu a publicação do contexto.'
    bulletin(
      n,
      'resposta/' + w.id,
      'Clube pede a versão completa',
      'Nenhum atleta será acusado com base em fragmentos ou relatos de terceiros.',
    )
    w.resolved = !w.full
  }
  note(n, 'apurar/' + key, w.checked)
  return n
}
