import assert from 'node:assert/strict'
import { createNewGameSave, getNextUserFixture } from '../src/engine/seasonEngine'
import { migrateSave } from '../src/engine/storage'
import { addDays } from '../src/engine/clubWeek'
import type { Fixture, GameSave, MatchEvent } from '../src/engine/types'
import type { LiveMatchState } from '../src/engine/matchEngine'
import { PRESS_REPORTERS } from '../src/engine/pressBank'
import { catalog, wording } from '../src/engine/press/catalog'
import trials from '../src/engine/press/rehearsals.json'
import { leads } from '../src/engine/press/facts'
import {
  trackWatch,
  confidential,
  speechOptions,
  investigate,
  propose,
  syncWorks,
  workForecast,
  evaluateWorkAtGates,
  matchNews,
  updateSources,
} from '../src/engine/press/events'
import { desk, myClub, oppId, type Example } from '../src/engine/press/model'
import {
  askSource,
  pending,
  openPress,
  skipPress,
  expireSessions,
  respond,
  invite,
  schedulePress,
  repair,
} from '../src/engine/press/session'
import { quoteDeal } from '../src/engine/transferMarket'

assert.equal(PRESS_REPORTERS.length, 24)
assert.equal(new Set(catalog.map((c) => c.id)).size, 160)
assert.equal(catalog.filter((c) => c.id.startsWith('S')).length, 40)
const answers = new Set<string>(),
  replies = new Set<string>()
for (const copy of catalog) {
  const { options, question } = wording(copy.id, {
    p: 'Teste',
    a: '12',
    b: '17',
    r: 'ABC',
    s: '1x1',
    w: 'Arena',
    x: 'Relato',
  })
  assert(question && !JSON.stringify({ options, question }).includes('{p}'))
  assert(options.length >= 3 && options.every((o) => o.line && o.reply))
  for (const o of options) {
    answers.add(o.line)
    replies.add(o.reply!)
  }
  assert(new Set(options.map((o) => o.line)).size === 3)
  assert(new Set(options.map((o) => o.reply)).size >= 2)
  assert(!JSON.stringify({ options, question }).match(/\{\w+\}/))
}
assert.equal(answers.size, 480)
assert.equal(replies.size, 320)
assert.equal((trials as unknown as Example[]).flatMap((t) => t.paths.flatMap((p) => p[2])).length, 36)
const base = createNewGameSave({ managerName: 'Teste', managerNationality: 'Brasil', userClubId: '' })
base.needsBoardMeeting = false
base.id = 'teste-redacao'
const first = getNextUserFixture(base)!
const c = myClub(base),
  r = base.clubs.find((t) => t.id === oppId(c, first))!
const [p, b] = c.players
const fresh = () => structuredClone(base)
const pc = pending(base)[0]
let s = openPress(base, pc.id)
const current = (s: GameSave) => pending(s).find((x) => x.session?.start)!.session!.current!
const q = current(s)
const ask = askSource(s, pc.id, q.token)
assert(current(ask).answerSource)
assert.equal(ask, askSource(ask, pc.id, q.token))
assert.equal(desk(ask).archive.length, 0)
assert(!pc.session?.start)
const choice = q.options.findIndex((o) => o.act === 'win')
assert(choice >= 0)
const after = respond(s, pc.id, q.token, choice)
assert.equal(respond(after, pc.id, q.token, choice), after)
assert.equal(desk(after).vows.length, 1)
assert(!desk(s).vows.length)
const loaded = migrateSave(JSON.parse(JSON.stringify(after)))
assert.deepEqual(JSON.parse(JSON.stringify(current(loaded))), JSON.parse(JSON.stringify(current(after))))
assert.equal(current(loaded).follow, 'win')
let corrected = respond(
  loaded,
  pc.id,
  current(loaded).token,
  current(loaded).options.findIndex((o) => o.act === 'correct'),
)
assert.match(desk(corrected).vows[0].status!, /Retificada/)
assert(desk(corrected).archive[1].correction)
const old = fresh()
delete old.newsroom
delete old.pressConferences[0].session
const restored = migrateSave(old)
assert.equal(pending(restored).length, 1)
assert.equal(restored.pressConferences[0].id, pc.id)
const match = {
  homePlayers: c.players,
  awayPlayers: r.players,
  homeShort: c.shortName,
  awayShort: r.shortName,
} as LiveMatchState
const fixture = (minute: number) => ({
  ...first,
  homeClubId: c.id,
  awayClubId: r.id,
  homeGoals: 1,
  awayGoals: 1,
  played: true,
  events: [
    { type: 'goal', minute: 9, teamId: c.id, playerId: p.id },
    { type: 'goal', minute: 30, teamId: r.id, varOutcome: 'anulado' },
    { type: 'goal', minute, teamId: r.id },
    { type: 'sub', minute: 63, playerId: b.id, teamId: c.id, substitution: { outId: p.id } },
  ] as MatchEvent[],
})
for (const minute of [57, 71]) {
  const f = fixture(minute)
  s = fresh()
  s.currentDateIso = f.dateIso
  matchNews(s, f, match, new Set([p.id]), new Set([p.id, b.id]))
  const pool = leads(s, 'post', f)
  const order = pool.find((t) => t.id === '002')!
  assert.equal(order.options[0].act, minute < 63 ? 'explain' : 'deny')
  assert.equal(
    pool.some((l) => l.id === 'S01'),
    minute < 63,
  )
  assert(!desk(s).memory[0].notes.includes('30′'))
  assert(!desk(s).rumors.length)
  assert(!pool.some((t) => t.id === '019'))
  assert(!pool.some((t) => t.id === '003'))
  f.penaltyHome = 3
  f.penaltyAway = 4
  matchNews(s, f, match, new Set([p.id]), new Set([p.id, b.id]))
  assert(leads(s, 'post', f).some((t) => t.id === '103'))
  desk(s).less = true
  assert(!leads(s, 'post', f).some((t) => t.comic || t.id.startsWith('S')))
}
s = fresh()
const spoken = speechOptions(p, 'grupo')[0]
const privateCases = new Set<string>()
let investigated = false
for (let i = 0; i < 350 && privateCases.size < 3; i++) {
  desk(s).rumors = []
  confidential(s, p, 'teste' + i, 'intervalo', spoken.line, spoken, first.id)
  const w = desk(s).rumors[0],
    a = w.source?.access ?? 'privado'
  privateCases.add(a)
  const items = leads(s, 'pre', first).filter((l) => l.event === w.id)
  if (!w.source) {
    assert(!items.length)
    const visible = leads(s, 'pre', first).map((l) => l.question)
    w.fact = 'outra fala'
    assert.deepEqual(
      visible,
      leads(s, 'pre', first).map((l) => l.question),
    )
  } else {
    assert(items.length > 0)
    assert(!items.some((l) => l.question.includes(spoken.line)))
    if (a === 'relato') assert(!items.some((l) => l.question.includes(spoken.fragment)))
    if (a === 'trecho') {
      assert(!w.source.public.includes(p.name))
      const n = investigate(s, w.id, 'reunião')
      assert.notEqual(desk(n).rumors[0].investigation?.key, w.source.key)
      n.currentDateIso = addDays(n.currentDateIso, 1)
      updateSources(n)
      assert(leads(n, 'pre', first).some((l) => l.id === 'S07'))
      investigated = true
    }
  }
}
assert.equal(privateCases.size, 3)
assert(investigated)
s = fresh()
const target = r.players[0]
for (let i = 0; i < 80; i++) {
  s.id = 'missao' + i
  desk(s).observed = []
  trackWatch(s, r.id, target.id, 'visita')
  if (desk(s).observed[0].source) break
}
const v = desk(s).observed[0]
const photo = leads(s, 'pre', first).filter((l) => l.offer === v.id)
assert(photo.some((t) => t.id === '037'))
assert(!photo.some((t) => t.question.includes(target.name)))
assert(!v.source!.public.includes(target.name))
assert(!photo.some((t) => t.id === '047'))
const value = quoteDeal(s, 'buy', r.id, target.id)!.minimum
let onAir = openPress(s, pc.id)
const live = current(onAir)
const leak = photo.find((t) => t.id === '037')!
Object.assign(live, leak, { who: 10 })
onAir = respond(
  onAir,
  pc.id,
  live.token,
  live.options.findIndex((o) => o.act === 'reveal'),
)
assert(quoteDeal(onAir, 'buy', r.id, target.id)!.minimum > value)
assert.equal(quoteDeal(s, 'buy', r.id, target.id)!.minimum, value)
const key = desk(onAir).archive[0].key
const fixed = repair(onAir, key, 'publicar')
assert.equal(repair(fixed, key, 'publicar'), fixed)
trackWatch(onAir, r.id, target.id, 'assinatura')
assert.equal(quoteDeal(onAir, 'buy', r.id, target.id)!.minimum, value)
s = propose(base, 'north', false, 'Urgente', 'Torcida', 'Nesta temporada')
assert.equal(myClub(s).budgetMillions, c.budgetMillions)
assert(!leads(s, 'pre', first).some((t) => t.project === 'north'))
s = propose(s, 'north', true, 'Urgente', 'Torcida', 'Nesta temporada')
assert(leads(s, 'pre', first).some((t) => t.id === '056'))
s.boardConfidence = 21
syncWorks(s, addDays(s.currentDateIso, 3))
assert.equal(desk(s).projects[0].phase, 'vetado')
myClub(s).campus = { north: { level: 0, remaining: 2 } }
syncWorks(s)
const g = fixture(57)
s.fixtures = [{ ...g, played: false, homeClubId: r.id, awayClubId: c.id }]
s.cupFixtures = [{ ...g, id: 'copa', competition: 'cup', played: false, dateIso: addDays(g.dateIso, 3) }]
s.continentalFixtures = []
assert.equal(workForecast(s, myClub(s), desk(s).projects[0]).ticks, 1)
assert(!workForecast(s, myClub(s), desk(s).projects[0]).ready)
assert(leads(s, 'pre', s.cupFixtures[0]).some((t) => t.id === 'S21'))
myClub(s).campus!.north = { level: 1, remaining: 0 }
syncWorks(s)
evaluateWorkAtGates(s, { ...g, continentalStage: 'Final' })
assert.equal(desk(s).projects[0].phase, 'entregue')
evaluateWorkAtGates(s, { ...g, attendance: 3000, stadiumCapacity: 12000 })
assert.equal(desk(s).projects[0].phase, 'inaugurado')
assert(leads(s, 'radio').some((t) => t.id === '066'))
// Uma declaração sobre o pacto privado acompanha o relógio do pacto,
// sem cobrar o atleta em uma partida em que não podia jogar.
s = fresh()
myClub(s).players[0].minutesDeal = { club: c.id, target: 90, earned: 55, remaining: 2 }
confidential(s, myClub(s).players[0], 'minutos-90', 'minutos', '90 minutos')
const rumor = desk(s).rumors[0]
rumor.source = {
  key: rumor.id,
  origin: 'Representante',
  access: 'relato',
  public: p.name + ' tem um acordo',
  day: s.currentDateIso,
}
const privateLead = leads(s, 'pre', first).find((l) => l.id === '025')!
assert(privateLead && !privateLead.question.includes('90'))
s = openPress(s, pc.id)
Object.assign(current(s), privateLead, { who: 23 })
s = respond(
  s,
  pc.id,
  current(s).token,
  current(s).options.findIndex((o) => o.act === 'expose'),
)
assert.equal(desk(s).vows[0].original, 'minutesDeal')
const before = s.boardConfidence
matchNews(s, fixture(61), match, new Set(), new Set())
assert(!desk(s).vows[0].status)
myClub(s).players[0].minutesDeal!.outcome = 'quebrada'
updateSources(s)
assert.match(desk(s).vows[0].status!, /^Descumprida/)
assert.equal(s.boardConfidence, before)
const tally = s.socialPosts.length
updateSources(s)
assert.equal(s.socialPosts.length, tally)
// Dobrar a aposta diante da prova pode provocar uma reunião de emergência.
s = fresh()
s.currentRound = 5
s.boardConfidence = 35
s = openPress(s, pc.id)
Object.assign(current(s), leak, { who: 10 })
s = respond(
  s,
  pc.id,
  current(s).token,
  current(s).options.findIndex((o) => o.act === 'deny'),
)
assert.equal(current(s).follow, 'deny')
const recant = respond(
  s,
  pc.id,
  current(s).token,
  current(s).options.findIndex((o) => o.act === 'correct'),
)
const insist = respond(
  s,
  pc.id,
  current(s).token,
  current(s).options.findIndex((o) => o.act === 'double'),
)
assert(insist.needsEmergencyMeeting && !recant.needsEmergencyMeeting)
assert(insist.boardConfidence < recant.boardConfidence)
s = fresh()
const session = desk(s).stint
s.userClubId = r.id
schedulePress(s, getNextUserFixture(s))
assert.equal(desk(s).stint, session + 1)
assert(!pending(s).some((t) => t.session?.club === c.id))
s = fresh()
// Faltar, delegar e recusar uma pergunta são decisões diferentes.
{
  let skipped = fresh()
  const status = (state: GameSave) => ({
    board: state.boardConfidence,
    fans: state.fanConfidence,
    writers: desk(state).writers,
    vows: desk(state).vows,
    archive: desk(state).archive,
  })
  const initial = structuredClone(status(skipped))
  for (let i = 0; i < 6; i++) {
    const item = pending(skipped)[0]
    if (i % 2) {
      skipped.currentDateIso = addDays(item.session!.due, 1)
      expireSessions(skipped, null)
    } else {
      skipped = skipPress(skipped, item.id)
    }
    assert(skipped.pressConferences.find((p) => p.id === item.id)?.expired)
    assert.deepEqual(status(skipped), initial)
    skipped.currentDateIso = addDays(skipped.currentDateIso, 1)
    skipped = invite(skipped, 'radio')
  }
  const paused = skipPress(after, pc.id)
  assert.deepEqual(desk(paused).vows, desk(after).vows)
  assert.equal(desk(paused).archive.length, 1)

  const refusal = openPress(fresh(), pc.id)
  const question = current(refusal)
  question.options[0] = { line: 'Sem comentários.', act: 'refuse' }
  question.source.access = 'aberto'
  const refuse = () => respond(refusal, pc.id, question.token, 0)
  const once = refuse()
  assert.equal(desk(once).writers[question.who].access, 48)
  assert.equal(once.fanConfidence, refusal.fanConfidence)
  const record = desk(once).archive[0]
  desk(refusal).archive = [record, { ...record, key: 'anterior' }]
  const third = refuse()
  assert.equal(desk(third).writers[question.who].trust, 48)
  assert.equal(third.fanConfidence, refusal.fanConfidence - 1)
  assert.equal(third.boardConfidence, refusal.boardConfidence)
}
desk(s).pace = 'delegado'
s = skipPress(s, pc.id, true)
assert(!desk(s).vows.length)
assert.equal(pending(s).length, 0)
assert.equal(invite(invite(s, 'radio'), 'tv').pressConferences.filter((t) => !t.answered).length, 1)
console.log(
  'OK · 160 pautas · 36 desfechos · súmula · fontes · memória · assinatura · conselho · migração · delegação',
)
