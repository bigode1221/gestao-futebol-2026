import assert from 'node:assert/strict'
import { createNewGameSave, getNextUserFixture } from '../src/engine/seasonEngine'
import { migrateSave } from '../src/engine/storage'
import type { GameSave, PressConferenceItem } from '../src/engine/types'
import { addDays } from '../src/engine/clubWeek'
import { desk, belongs, myClub, type Desk } from '../src/engine/press/model'
import {
  atRisk,
  pressure,
  state,
  roundOf,
  visitPromise,
  nextCost,
  lastGames,
} from '../src/engine/press/attendance'
import { absenceLead, humourEffect } from '../src/engine/press/absenceQuestions'
import {
  openPress,
  pending,
  respond,
  skipPress,
  expireSessions,
  schedulePress,
  invite,
} from '../src/engine/press/session'
import { matchNews, updateSources } from '../src/engine/press/events'
import type { LiveMatchState } from '../src/engine/matchEngine'

const initial = createNewGameSave({
  managerName: 'Teste de presença',
  managerNationality: 'Brasil',
  userClubId: '',
})
initial.needsBoardMeeting = false
initial.id = 'presenca'
const club = myClub(initial)
const fresh = (pace: Desk['pace'] = 'completo') => {
  const s = structuredClone(initial)
  s.cupFixtures = []
  s.continentalFixtures = []
  s.fixtures = s.fixtures
    .filter((f) => belongs(club, f))
    .map((f, i) => ({ ...f, dateIso: addDays('2026-02-01', i * 6), isDerby: i % 7 === 0 }))
  s.currentDateIso = s.fixtures[0].dateIso
  s.pressConferences = []
  desk(s).pace = pace
  delete desk(s).attendance
  schedulePress(s, s.fixtures[0])
  return s
}
const reply = (s: GameSave, id: string, act?: string) => {
  const q = s.pressConferences.find((p) => p.id === id)!.session!.current!
  const index = q.options.findIndex((o) =>
    act ? act === o.act : ['challenge', 'support', 'explain', 'admit', 'correct'].includes(o.act),
  )
  if (act) assert(index >= 0, act)
  return respond(s, id, q.token, Math.max(0, index))
}
function attend(s: GameSave, id: string) {
  let n = openPress(s, id)
  while (n.pressConferences.find((p) => p.id === id)?.session?.current) n = reply(n, id)
  return n
}
type Choice = 'falta' | 'presente' | 'auxiliar' | 'vencer'
const handle = (s: GameSave, p: PressConferenceItem, action: Choice) =>
  action === 'presente'
    ? attend(s, p.id)
    : action === 'vencer'
      ? s
      : skipPress(s, p.id, action === 'auxiliar')
function play(s: GameSave, i: number, pre: Choice, post: Choice = pre, result = (i % 3) - 1) {
  const f = s.fixtures[i]
  s.currentDateIso = f.dateIso
  s.currentRound = i + 1
  const before = pending(s).find((p) => p.fixtureId === f.id && ['pre', 'debut'].includes(p.session!.format))
  if (before) s = handle(s, before, pre)
  const home = f.homeClubId === s.userClubId
  f.played = true
  f.homeGoals = home ? result + 1 : 1
  f.awayGoals = home ? 1 : result + 1
  const l = s.clubs.find((c) => c.id === f.homeClubId)!,
    r = s.clubs.find((c) => c.id === f.awayClubId)!
  matchNews(
    s,
    f,
    {
      homeShort: l.shortName,
      awayShort: r.shortName,
      homePlayers: l.players,
      awayPlayers: r.players,
    } as LiveMatchState,
    new Set(),
    new Set(),
  )
  s.currentRound = s.fixtures[i + 1]?.round ?? f.round
  schedulePress(s, s.fixtures[i + 1] ?? null, f)
  for (const p of pending(s)) if (roundOf(s, p)?.fixture === f.id) s = handle(s, p, post)
  if (post === 'vencer') {
    s.currentDateIso = addDays(f.dateIso, 4)
    expireSessions(s, s.fixtures[i + 1] ?? null)
  }
  return s
}

let s = fresh()
const original = structuredClone(s)
const first = pending(s)[0]
assert.equal(atRisk(s, first.session!.due).length, 0)
assert.equal(atRisk(s, first.session!.due, true).length, 1)
let open = openPress(s, first.id)
assert.equal(pressure(skipPress(open, first.id)), 1)
const partial = skipPress(reply(open, first.id), first.id)
assert.equal(pressure(partial), 0)
assert.equal(roundOf(partial, first)?.entries[0].result, 'Parcial')
assert.deepEqual(s, original)
const legacy = structuredClone(initial)
delete desk(legacy).attendance
for (const p of legacy.pressConferences) if (p.session) delete p.session.duty
const migrated = migrateSave(JSON.parse(JSON.stringify(legacy)))
assert.equal(pressure(migrated), 0)
assert(pending(migrated).some((p) => p.session?.duty))
const old = structuredClone(legacy)
old.currentDateIso = addDays(getNextUserFixture(old)!.dateIso, 5)
assert.equal(pressure(migrateSave(old)), 0)
for (let i = 0; i < 6; i++) {
  s = play(s, i, i % 2 ? 'vencer' : 'falta', i % 2 ? 'vencer' : 'falta')
  assert.equal(pressure(s), i + 1)
  assert.equal(state(s).serial, i + 1)
}
assert.equal(initial.fanConfidence - s.fanConfidence, 15)
assert.equal(initial.boardConfidence - s.boardConfidence, 16)
assert(state(s).ultimatum?.meeting)
assert.equal(s.mailbox!.filter((m) => m.subject === 'Ultimato da presidência').length, 1)
assert.equal(s.confidenceHistory!.filter((m) => m.id.startsWith('ausência/')).length, 5)
assert(s.socialPosts.some((p) => p.headline.includes('entrevista a cadeira')))
assert(s.socialPosts.some((p) => p.headline.includes('mapa de calor')))
const already = migrateSave(JSON.parse(JSON.stringify(s)))
expireSessions(already, getNextUserFixture(already))
assert.equal(state(already).serial, 6)
const broken = play(structuredClone(s), 6, 'falta')
assert(state(broken).ultimatum?.reviewed)
assert(!broken.firedFromClubName)
assert.equal(broken.mailbox!.filter((m) => m.subject === 'Ultimato da presidência').length, 1)
const weak = structuredClone(s)
weak.boardConfidence = 26
assert(play(weak, 6, 'falta').needsEmergencyMeeting)
for (let i = 6; i < 9; i++) s = play(s, i, 'auxiliar')
assert(!state(s).ultimatum)
assert.equal(pressure(s), 6)
for (let i = 9; i < 15; i++) s = play(s, i, 'presente')
assert.equal(pressure(s), 0)
assert.equal(lastGames(s).length, 8)

s = fresh()
for (let i = 0; i < 4; i++) s = play(s, i, 'auxiliar', i === 2 ? 'auxiliar' : 'falta')
const q = absenceLead(s)!
assert(q.trap && q.source.public.includes('Auxiliar'))
assert(!q.question.includes('undefined'))
const next = pending(s).find((p) => p.session?.format === 'pre')!
const returned = openPress(s, next.id)
assert(returned.pressConferences.find((p) => p.id === next.id)!.session!.current!.absence)
const denied = reply(returned, next.id, 'deny')
const insisted = reply(denied, next.id, 'double')
assert(insisted.boardConfidence < denied.boardConfidence)
assert(!absenceLead(insisted))
const pledge = reply(returned, next.id, 'attend')
const agreed = reply(pledge, next.id, 'explain')
assert(visitPromise(agreed))
const promised = structuredClone(agreed)
promised.currentDateIso = addDays(promised.currentDateIso, 12)
updateSources(promised)
assert(visitPromise(promised))
const delegated = play(structuredClone(agreed), 4, 'presente', 'auxiliar')
assert(
  desk(delegated)
    .vows.find((v) => v.kind === 'attend')
    ?.status?.startsWith('Descumprida'),
)
assert.equal(state(delegated).serial, 3)
const kept = play(play(agreed, 4, 'presente'), 5, 'presente')
assert(desk(kept).vows.some((v) => v.kind === 'attend' && v.status?.startsWith('Cumprida')))
const previous = state(kept).history.length
kept.userClubId = kept.clubs.find((c) => c.id !== kept.userClubId)!.id
schedulePress(kept, getNextUserFixture(kept))
assert.equal(pressure(kept), 0)
assert(state(kept).history.length >= previous)

s = fresh()
desk(s).less = true
for (let i = 0; i < 5; i++) s = play(s, i, 'falta', 'falta')
assert(!s.socialPosts.some((p) => /cadeira/i.test(p.headline)))
assert(!absenceLead(s)?.comic)
const radio = invite(s, 'radio'),
  optional = pending(radio).find((p) => p.session?.format === 'radio')!
assert.equal(pressure(skipPress(radio, optional.id)), 5)
const inviteNow = pending(s).find((p) => p.session?.format === 'pre')!
assert.equal(nextCost(s, [inviteNow, inviteNow]).count, 1)
const n = skipPress(s, inviteNow.id)
assert.equal(skipPress(n, inviteNow.id), n)
const decider = fresh()
const cup = decider.fixtures[0]
cup.competition = 'cup'
cup.cupStage = 'Final'
cup.cupLeg = 2
cup.penaltyHome = cup.homeClubId === club.id ? 3 : 5
cup.penaltyAway = 8 - cup.penaltyHome
decider.pressConferences = []
schedulePress(decider, cup)
const eliminated = play(decider, 0, 'auxiliar', 'auxiliar', 0)
assert.equal(humourEffect(eliminated).fans, -2)
assert(lastGames(eliminated)[0].score?.includes('pên.'))

// Um calendário completo por combinação, com o motor de pautas, súmulas e réplicas.
for (const cadence of ['completo', 'essencial', 'delegado'] as const) {
  for (const mode of ['presente', 'auxiliar', 'alternado', 'falta'] as const) {
    let sim = fresh(cadence)
    for (let i = 0; i < sim.fixtures.length; i++) {
      const policy = mode === 'alternado' ? (i % 2 ? 'presente' : 'falta') : mode
      sim = play(sim, i, policy)
      assert(state(sim).serial <= i + 1)
    }
    if (mode === 'presente' || mode === 'auxiliar') assert.equal(state(sim).serial, 0)
    if (mode === 'falta' && cadence === 'completo') assert.equal(state(sim).serial, sim.fixtures.length)
    if (cadence === 'delegado') assert(state(sim).history.some((h) => h.entries.some((e) => e.auto)))
    console.log(cadence, mode, sim.fixtures.length, 'partidas', state(sim).serial, 'cobranças')
  }
}
console.log('OK presença, atraso, delegação, arquivo, migração, reações, promessas e conselho')
