import assert from 'node:assert/strict'
import { createNewGameSave } from '../src/engine/seasonEngine'
import type { GameSave, Fixture, MatchEvent } from '../src/engine/types'
import type { LiveMatchState } from '../src/engine/matchEngine'
import { desk, myClub, belongs, oppId } from '../src/engine/press/model'
import { schedulePress, respond, openPress, pending } from '../src/engine/press/session'
import { matchNews } from '../src/engine/press/events'
import { addDays } from '../src/engine/clubWeek'

// Calendário controlado. Exercita 380 súmulas no motor editorial sem depender
// do tempo de renderização ou simular a física de cada partida.
let s = createNewGameSave({ managerName: 'Década QA', managerNationality: 'Brasil', userClubId: '' })
s.id = 'dez-temporadas'
s.needsBoardMeeting = false
s.pressConferences = []
const club = myClub(s)
const calendar = s.fixtures.filter((f) => belongs(club, f))
s.cupFixtures = []
s.continentalFixtures = []
let post = 0,
  pre = 0,
  count = 0,
  comics = 0,
  follow = 0,
  peak = 0,
  missed = 0
const seen: string[] = []
const interview = (save: GameSave, id: string) => {
  let n = openPress(save, id)
  let pc = n.pressConferences.find((t) => t.id === id)!
  const fmt = pc.session!.format
  if (!pc.session?.current) return n
  if (fmt === 'post') post++
  else pre++
  while (pc.session?.current) {
    const q = pc.session.current
    if (!q.follow) {
      assert(!seen.includes(q.question), q.question)
      seen.unshift(q.question)
      seen.splice(40)
      if (desk(n).less) assert(!q.comic)
      if (q.comic) comics++
      count++
    } else follow++
    assert(!q.question.includes('undefined'))
    const choice = q.options.findIndex((a) => ['explain', 'admit', 'support', 'correct'].includes(a.act))
    const next = respond(n, id, q.token, Math.max(0, choice))
    assert.notEqual(next, n)
    n = next
    pc = n.pressConferences.find((t) => t.id === id)!
  }
  assert(pc.answered)
  return n
}
for (let year = 2026; year < 2036; year++) {
  s.seasonYear = year
  s.cutsceneMode = year % 2 ? 'desligadas' : 'completas'
  desk(s).less = year % 2 === 1
  s.fixtures = calendar.map((f, i) => ({
    ...f,
    id: year + '-liga-' + i,
    dateIso: addDays(year + '-02-01', i * 6),
    played: false,
    events: [],
  }))
  for (let i = 0; i < s.fixtures.length; i++) {
    const f = s.fixtures[i]
    s.currentDateIso = f.dateIso
    s.currentRound = f.round
    const rival = s.clubs.find((c) => c.id === oppId(club, f))!
    const home = club.id === f.homeClubId
    schedulePress(s, f)
    const before = pending(s).find((t) => ['pre', 'debut'].includes(t.session!.format))
    if (before) s = interview(s, before.id)
    const a = club.players[i % club.players.length],
      b = club.players[(i + 1) % club.players.length]
    const events = [
      { type: 'goal', teamId: club.id, minute: 18, playerId: a.id },
      { type: 'sub', teamId: club.id, minute: 58, playerId: b.id, substitution: { outId: a.id } },
    ]
    if (i % 2)
      events.push({ type: 'goal', teamId: rival.id, minute: i % 3 ? 69 : 48, playerId: rival.players[0].id })
    const stats = {
      shots: 5 + i,
      shotsOnTarget: 2 + (i % 7),
      possession: 36 + i,
      corners: 2 + (i % 11),
      fouls: 8 + (i % 9),
      passesCompleted: 172 + i * 4,
      passesAttempted: 320 + i * 6,
    }
    Object.assign(f, {
      played: true,
      homeGoals: home ? 1 : i % 2,
      awayGoals: home ? i % 2 : 1,
      events,
      homeStats: stats,
      awayStats: stats,
    })
    matchNews(
      s,
      f,
      {
        homeShort: home ? club.shortName : rival.shortName,
        awayShort: home ? rival.shortName : club.shortName,
        homePlayers: club.players,
        awayPlayers: rival.players,
      } as LiveMatchState,
      new Set([a.id]),
      new Set([a.id, b.id]),
    )
    schedulePress(s, s.fixtures[i + 1] ?? null, f)
    const after = pending(s).find((t) => t.session?.format === 'post')
    if (after) s = interview(s, after.id)
    else missed++
    peak = Math.max(peak, JSON.stringify(desk(s)).length)
  }
  assert(desk(s).archive.length <= 200 && desk(s).memory.length <= 165 && s.pressConferences.length <= 22)
}
console.log({
  seasons: 10,
  fixtures: calendar.length * 10,
  pre,
  post,
  questions: count,
  follow,
  comics,
  peak,
  missed,
})
assert(post >= calendar.length * 9 && pre >= calendar.length * 8)
assert(comics && follow && peak < 540000)
