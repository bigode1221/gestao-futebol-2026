import type { GameSave, Fixture, Player } from '../types'
import { index, wording } from './catalog'
import {
  academy,
  belongs,
  dayBR,
  desk,
  fixtureLabel,
  fixtures,
  myClub,
  oppId,
  seed,
  type Lead,
  type Action,
  type Format,
  type Evidence,
} from './model'
import { workForecast } from './events'
import { suspended } from '../phase2Match'
import { addLocalStories } from './localStories'
import { calendarDays } from '../clubWeek'
import { resolveContinentalClub } from '../continentalEngine'
import { PRESS_REPORTERS } from '../pressBank'

type Context = {
  id: string
  name: string
  player?: string
  w?: string
  a?: string | number
  b?: string | number
  r?: string
  s?: string
  x?: string
  safe?: Action
  bad?: Action
  proof?: Evidence
  notes?: string[]
  project?: string
  offer?: string
  family?: string
  trap?: boolean
  reporter?: number
  callback?: string
}
// Capture a public snapshot before the next deadline. Never feed a private
// diary, hidden player attribute, scouting verdict or future score to wording.
import {visitDays} from './training'
export function leads(s: GameSave, fmt: Format, f?: Fixture): Lead[] {
  const d = desk(s),
    c = myClub(s),
    day = s.currentDateIso,
    all = fixtures(s)
  const post = ['post', 'flash', 'mixed'].includes(fmt)
  const foe = f ? oppId(c, f) : '',
    op = foe ? (s.clubs.find((t) => t.id === foe) ?? resolveContinentalClub(s, foe)) : undefined
  const rival = op?.shortName ?? 'adversário'
  const last = d.memory.find((x) => x.team === c.id && (!post || !f || x.id === s.seasonYear + '/' + f.id))
  const home = f?.homeClubId === c.id
  const matchId = f ? s.seasonYear + '/' + f.id : 'agenda/' + s.seasonYear + '/' + s.currentRound
  const upcoming = all
    .filter((x) => belongs(c, x) && !x.played)
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso))
  const prior = d.memory.find((x) => x.team === c.id && x.rival === foe && x.id !== matchId)
  const base: Context = { id: matchId, name: '', r: rival }
  const out: Lead[] = []
  const add = (
    ids: string,
    rank: number,
    title: string,
    info: Context = base,
    origin = 'Agenda do clube',
  ) => {
    for (const key of ids.split(' ')) {
      const id = key.padStart(3, '0'),
        story = index.get(id)!
      const comic = id.startsWith('S')
      if (comic && d.less && id !== 'S29') continue
      const proof: Evidence = info.proof ?? { key: info.id, origin, access: 'aberto', public: title, day }
      if (proof.day > day) continue
      const vars: Record<string, string> = { r: info.r ?? rival }
      if (info.name) vars.p = info.name
      for (const k of ['a', 'b', 'w', 's', 'x'] as const) if (info[k] != null) vars[k] = String(info[k])
      const { question, options, group } = wording(id, vars, info.bad, info.safe, d.less)
      if ([question, ...options.map((o) => o.line + (o.reply ?? ''))].some((x) => /\{\w+\}/.test(x))) continue
      const family = info.family ?? story.ref
      const l: Lead = {
        id,
        group,
        event: info.id,
        rank,
        source: proof,
        notes: info.notes ?? [title],
        question,
        options,
        family,
        comic: comic && !d.less,
        trap: info.trap,
        project: info.project,
        offer: info.offer,
        reporter: proof.owner ?? info.reporter,
        callback: info.callback,
        name: info.name || undefined,
        person: info.player,
        rival: foe,
      }
      if (id === 'S29' && d.less) {
        l.id = 'familia-base'
        l.question =
          'A família de ' + info.name + ' quase perdeu a entrada dele. Por que dar tão pouco tempo?'
        options[0] = {
          line: 'A escolha do momento foi minha. Ele merece tempo para mostrar o que sabe.',
          act: 'admit',
          reply: 'Que critério vai usar da próxima vez?',
        }
        options[1] = {
          line: 'Os minutos foram proporcionais ao que ele merece.',
          act: 'blame',
          reply: 'Você conversou com o garoto?',
        }
      }
      if(id==='119'){
        if(!visitDays(s).length)continue
        options[1].act='visit'
        options[1].line='Vou abrir o treino à torcida em até sete dias.'
      }
      if(id==='069' && visitDays(s).length)
        options.push({act:'visit',line:'A imprensa poderá acompanhar um treino em até sete dias.',reply:'Quando podemos ir ao CT?'})
      if (id === '015' || id === '016' || id === 'S06' || id === 'S27') options[1].act = 'blame'
      if (['023', '024', '028', 'S01'].includes(id)) options[1].act = 'blame'
      if (id === '097')
        l.notes = [
          'Declaração completa do adversário · “Eles jogaram em espaço pequeno, com passes rápidos.”',
        ]
      out.push(l)
    }
  }
  const own = (p: Player): Context => ({ ...base, player: p.id, name: p.name })
  const staff = c.players.find((p) => p.id === c.tactic.setPieces.captainId)
  const boy = c.players
    .filter((p) => academy(c, p))
    .sort((a, b) => (b.lastMinutes ?? 0) - (a.lastMinutes ?? 0))[0]
  const stand = c.sectorHistory?.[0]
  const tab = s.careerMemory
  const snap = f
    ? fixtureLabel(f) + ' · ' + dayBR(f.dateIso) + ' · ' + c.shortName + ' x ' + rival
    : dayBR(day) + ' · ' + c.name
  if (fmt === 'debut') {
    const target = s.seasonObjective?.label ?? 'a campanha'
    const entry = (
      id: string,
      q: string,
      ok: string,
      bad: string,
      act: Action,
      answer: string,
      follow: string,
      priority: number,
    ) => {
      add('100', priority, snap + ' · ' + target)
      const v = out.at(-1)!
      v.id = v.family = 'entrada-' + id
      v.question = q
      v.reporter = id === 'meta' ? 0 : undefined
      v.options = [
        { line: ok, act: 'explain', reply: follow },
        { line: bad, act, reply: 'A torcida pode gravar isso pra cobrar depois?' },
        { line: answer, act: 'support', reply: follow },
      ]
    }
    entry(
      'meta',
      'Chegou ao ' + c.shortName + ' com a meta “' + target + '”. O que dá para garantir já na estreia?',
      'Posso garantir trabalho. A primeira cobrança tem que ser em mim.',
      'A estreia vai ter três pontos. Eu garanto a vitória.',
      'win',
      'Antes de prometer resultado, vou ouvir o capitão.',
      'Se o resultado demorar, quem responde?',
      125,
    )
    entry(
      'estilo',
      'No papel é um ' +
        c.tactic.formation +
        '. O que o torcedor vai reconhecer como seu contra ' +
        rival +
        '?',
      'Quando a gente perder a bola, ninguém assiste ao lance de camarote.',
      'Que eles se preparem. Vamos sair sempre pela direita.',
      'tactic',
      'Primeiro vou preservar o que essa equipe já faz bem.',
      'É o desenho que manda ou a característica do elenco?',
      88,
    )
    entry(
      'bairro',
      'Se o conselho bancar uma ideia sua, o dinheiro vai pro estádio ou pro campo?',
      'Quero ouvir quem frequenta a Geral antes de decidir.',
      'Vou levar a ampliação da Norte ao conselho em sete dias.',
      'submit',
      'Meu primeiro investimento é dar condição de treino à base.',
      'O torcedor vai participar da decisão?',
      80,
    )
    out.at(-1)!.project = 'north'
  }
  if (f && !post && !f.played) {
    add('13 14 15 16 S06', 40, snap + ' · ' + c.tactic.formation, { ...base, bad: 'tactic' })
    const backup = c.players.find(
      (p) => p.lastMinutes && p.lastMinutes < 40 && !p.injuryDays && !suspended(p, f.competition),
    )
    if (backup)
      add('18 70', 52, snap + ' · ' + backup.name + ' vem ganhando minutos', { ...own(backup), bad: 'start' })
    if (f.isDerby || c.rivalClubIds.includes(foe)) {
      add('97 98 101 102 S33 S34', 81, 'Clássico · ' + snap, { ...base, trap: true }, 'Rádio local')
      if (prior)
        add('99', 88, 'Último clássico · ' + prior.score + ' em ' + dayBR(prior.day), {
          ...base,
          id: prior.id,
          notes: [prior.notes],
        })
    }
    if (f.competition !== 'league') {
      if (f.continentalStage !== 'Grupos' && f.cupLeg !== 1) add('104', 74, snap)
      if (f.continentalStage === 'Final') add('108', 90, snap)
      if (f.continentalStage === 'Grupos') add('107 S36', 56, snap)
    } else if (s.cupFixtures.some((x) => !x.played && x.round <= f.round + 1 && belongs(c, x)))
      add('105', 73, snap + ' · Copa pela frente')
    if (!home && f.continentalStage !== 'Final') add('106 S35', 52, 'Viagem · ' + snap)
    if (prior) {
      const title =
        'Em ' +
        dayBR(prior.day) +
        ' · ' +
        prior.competition +
        ' · ' +
        c.shortName +
        ' ' +
        prior.score +
        ' ' +
        rival
      add(
        '7 S03',
        88,
        title,
        { ...base, id: prior.id, s: prior.score, notes: [title, prior.notes], reporter: 13 },
        'Arquivo de jogos',
      )
      if (!home) add('11', 73, title, { ...base, id: prior.id })
    }
    const ex = op?.players.find((p) => p.formerClubIds?.includes(c.id))
    if (ex) add('53 72', 78, 'Reencontro · ' + ex.name + ' defende ' + rival, { ...base, name: ex.name })
    if (tab?.formerAssistants.some((a) => a.currentClubId === foe && a.originClubId === c.id))
      add('12 111 S04 S38', 102, 'Reencontro com o antigo auxiliar · ' + rival)
    const old = tab?.stints.find((t) => t.clubId === foe && t.exitReason === 'dismissed')
    if (old && f.homeClubId === foe)
      add('109', 108, 'Volta ao ex-clube · ' + (old.dismissalGoal ?? old.clubName), { ...base, reporter: 20 })
    for (const p of c.players.filter((p) => p.injuryDays > 0).slice(0, 2))
      add(
        '80 82 84 S27',
        65,
        'Ausência · ' + p.name,
        { ...own(p), bad: 'start', notes: ['Sem liberação confirmada. Prazo estimado é informação médica.'] },
        'Treino observado',
      )
    const banned = c.players.find((p) => suspended(p, f.competition))
    if (banned)
      add(
        '94',
        80,
        'Suspensão · ' + banned.name + ' · ' + fixtureLabel(f),
        { ...own(banned), trap: true },
        'Súmula',
      )
  }
  if (post && f && last) {
    const score = c.shortName + ' ' + last.score + ' ' + rival + ' · ' + last.competition
    const valid = f.events.filter((e) => e.type === 'goal' && e.varOutcome !== 'anulado')
    const subs = f.events.filter((e) => e.type === 'sub' && e.teamId === c.id && e.substitution)
    const a = home ? f.homeStats : f.awayStats,
      b = home ? f.awayStats : f.homeStats
    const data = { ...base, s: last.score, notes: [score, last.notes] }
    add('1', 76, score, data, 'Súmula')
    const switched = f.pitchReport?.changed[home?'home':'away']
    if(switched){
      const fact='Ajuste aos '+switched+'′ com o gramado pesado'
      out.push({id:'chuva-plano',group:1,rank:98,event:matchId,family:'chuva-plano',
        source:{key:matchId,origin:'Análise da partida',public:fact,day,access:'aberto'},
        notes:[score,fact],rival:foe,
        question:'Aos '+switched+' minutos, com o gramado pesado, o time ajustou a saída. O que você buscava?',
        options:[
          {act:'explain',line:'Queríamos evitar o passe preso na água e disputar a segunda bola.'},
          {act:'support',line:'Os jogadores leram bem o campo. Precisávamos preservar as pernas.'},
          {act:'admit',line:'A decisão foi minha. Podíamos ter adaptado a saída mais cedo.'}
        ]})
    }
    if (a) {
      add(
        '17',
        82,
        score + ' · ' + a.shots + ' chutes',
        { ...data, a: a.shots, b: a.shotsOnTarget, reporter: 16 },
        'Scout público',
      )
      if (!a.shotsOnTarget) add('S05', 100, score + ' · Nenhum chute no alvo', { ...data, a: a.shots, b: 0 })
    }
    const saves = f.events.filter((e) => e.type === 'save' && e.teamId === c.id).length
    if (saves >= 3) add('4 S02', 85, score + ' · ' + saves + ' defesas', { ...data, a: saves })
    if (f.events.filter((e) => e.type === 'red' && e.teamId === foe).length >= 2 && last.us <= last.them)
      add('5', 101, score, data)
    if (last.pen) {
      add('6', 90, score, data)
      if (last.us === last.them)
        add('103', 102, score, { ...data, bad: 'deny', trap: true }, 'Súmula · pênaltis')
    }
    let h = 0,
      t = 0
    for (const e of valid) {
      if (e.teamId === c.id) h++
      else t++
      if (h === t && e.teamId === foe) {
        const change = subs.find((u) => u.minute > e.minute) ?? subs.find((u) => u.minute < e.minute)
        const p = c.players.find((x) => x.id === change?.substitution?.outId)
        if (change && p) {
          add(
            change.minute > e.minute ? '2 S01' : '2',
            125,
            score + ' · Debate da TV',
            {
              ...data,
              a: e.minute,
              b: change.minute,
              name: p.name,
              player: p.id,
              notes: [e.minute + '′ empate · ' + change.minute + '′ saiu ' + p.name, last.notes],
              bad: 'deny',
              trap: true,
              reporter: 16,
            },
            'Replay com relógio',
          )
          if (change.minute < e.minute) {
            const row = out.at(-1)!
            row.options[0] = {
              act: 'deny',
              line: 'O empate aconteceu antes de eu mexer.',
              reply: 'O relógio confirma a troca primeiro. Quer conferir?',
            }
            row.options[1] = {
              act: 'admit',
              line:
                'Mexi aos ' +
                change.minute +
                ' e o empate veio aos ' +
                e.minute +
                '. A ordem é essa. A causa eu preciso rever.',
              reply: 'O que você revê na cobertura?',
            }
          }
        }
      }
      const p = c.players.find((x) => x.id === e.playerId)
      if (p && subs.some((u) => u.playerId === p.id && u.minute <= e.minute))
        add('3', 96, score + ' · ' + p.name + ' saiu do banco e marcou aos ' + e.minute + '′', {
          ...own(p),
          bad: 'start',
        })
      if (p && academy(c, p))
        add('85 S30', 98, score + ' · Gol da base', { ...own(p), safe: 'support', bad: 'blame' })
      if (
        p &&
        e.assistPlayerId &&
        academy(c, p) &&
        c.players.some((x) => x.id === e.assistPlayerId && academy(c, x))
      )
        add('90', 99, score + ' · Dupla da base', own(p))
      if (
        !p &&
        e.playerId &&
        all.some(
          (g) =>
            g.played &&
            g.id !== f.id &&
            belongs(c, g) &&
            g.events.some(
              (z) => z.type === 'goal' && z.varOutcome !== 'anulado' && z.playerId === e.playerId,
            ),
        )
      ) {
        const other = op?.players.find((x) => x.id === e.playerId)
        if (other)
          add('9', 95, score + ' · ' + other.name + ' voltou a marcar', { ...data, name: other.name })
      }
    }
    if (!home && last.us > last.them) add('10', 74, score, data)
    if (f.events.some((e) => e.varOutcome || /\bVAR\b/.test(e.text)))
      add(
        '91 95 96 S31 S32',
        84,
        score + ' · Revisão de arbitragem',
        { ...data, bad: 'blame', trap: true },
        'Súmula',
      )
    if (f.events.some((e) => e.varOutcome === 'anulado'))
      add('92', 97, score + ' · Gol anulado', { ...data, trap: true })
    const red = f.events.find((e) => e.type === 'red' && e.teamId === c.id)
    if (red)
      add('93', 95, score + ' · Expulsão aos ' + red.minute + '′', {
        ...data,
        bad: 'blame',
        player: red.playerId,
      })
    if (a && b && last.us < last.them) add('112', 66, score, data)
    if (valid.some((e) => e.teamId === c.id) && last.us > last.them) add('20', 53, score, data)
    if (subs.length) add('22', 62, score, data)
    if (staff && staff.lastMinutes) add('117', 55, score + ' · Zona mista com ' + staff.name, own(staff))
    if (stand?.fixtureId === f.id)
      add(
        '68',
        68,
        score + ' · ' + (f.attendance ?? 0).toLocaleString('pt-BR') + ' presentes',
        data,
        'Borderô',
      )
  }
  const games = d.memory.filter((x) => x.team === c.id).slice(0, 5)
  const late = games.filter((g) =>
    all.some(
      (y) =>
        g.year === s.seasonYear &&
        g.id === s.seasonYear + '/' + y.id &&
        y.events.some(
          (e) => e.type === 'goal' && e.teamId !== c.id && e.varOutcome !== 'anulado' && e.minute >= 85,
        ),
    ),
  )
  if (games.length === 5 && late.length >= 2)
    add('8', 86, 'Gols sofridos depois dos 85′', {
      ...base,
      a: late.length,
      notes: late.map((g) => g.opponent + ' · ' + g.score),
    })
  for (const w of d.rumors) {
    if (!w.source || w.resolved || w.expires < day || w.club !== c.id) continue
    const p = c.players.find((p) => p.id === w.person)
    if (!p) continue
    const proof = w.shown && w.full && w.full.day <= day ? w.full : w.source
    const info: Context = {
      ...own(p),
      id: w.id,
      x: proof.public,
      proof,
      bad: 'deny',
      trap: true,
      family: 'sigilo/' + w.kind,
      notes: [w.fact, 'Quem ouviu · ' + w.witnesses.join(', '), w.reason],
    }
    if (
      w.investigation &&
      w.investigation.day <= day &&
      !d.archive.some((t) => t.event === w.id + '/apurar')
    ) {
      add('36 S07', 141, 'Apuração interna', {
        ...info,
        family: 'apurar',
        id: w.id + '/apurar',
        proof: w.investigation,
        bad: 'blame',
        notes: ['O roteiro e o áudio têm origens distintas. A autoria do vazamento é desconhecida.'],
      })
    }
    if (w.shown) {
      if (proof !== w.source && !d.archive.some((t) => t.event === w.id + '/integra'))
        add('118 34 S12', 118, proof.public, {
          ...info,
          family: 'gravação',
          id: w.id + '/integra',
          safe: 'admit',
        })
      continue
    }
    if (w.speech) {
      const t = w.speech
      if (t.fragment === 'Fecha a porta!' && proof.access === 'trecho')
        add('24 S08', 138, proof.public, { ...info, bad: 'blame' })
      else if (t.topic === 'cobertura') {
        const decoy = c.players.find((p) => p.id !== w.person && p.macroPosition === 'ATA' && p.lastMinutes)
        add('19', 140, proof.public, { ...info, name: decoy?.name ?? w.name, safe: 'explain' })
        if (decoy)
          out.at(-1)!.options[0].line = 'Era recomposição. Vocês erraram o jogador. O nome fica lá dentro.'
      } else if (t.topic === 'ataque') add('23', 140, proof.public, info)
      else if (t.topic === 'pressão' && t.scope === 'capitão') add('21', 131, proof.public, info)
      else add('24', 122, proof.public, info)
      add('31 33 S11', 90, proof.public, info)
    } else if (w.kind === 'minutos' && p.minutesDeal) {
      const m = p.minutesDeal
      info.notes!.unshift(
        m.earned +
          '/' +
          m.target +
          ' min · ' +
          m.remaining +
          ' jogos elegíveis restantes · ' +
          (m.outcome ?? 'em andamento'),
      )
      add(m.outcome === 'quebrada' ? '30' : '25 S09', 132, proof.public, info)
      for (const l of out.filter((l) => l.event === w.id && l.id === '025'))
        l.options.push({
          line: 'Combinamos ' + m.target + ' minutos. Já cumpriu ' + m.earned + '.',
          act: 'expose',
          reply: 'O jogador autorizou a divulgação da meta?',
        })
      for (const l of out.filter((l) => l.event === w.id && l.id === 'S09'))
        l.options[1] = {
          act: 'expose',
          line:
            m.earned +
            ' em campo, ' +
            Math.max(0, m.target - m.earned) +
            ' de aquecimento. Fechou ' +
            m.target +
            '.',
          reply: 'Então você confirma o número do acordo?',
        }
    } else
      add(
        w.kind === 'líder'
          ? '29 S10'
          : w.kind === 'venda'
            ? '28'
            : w.fact.startsWith('Descanso')
              ? '26 27'
              : '27 30',
        125,
        proof.public,
        info,
      )
  }
  for (const v of d.observed) {
    if (!v.source || v.source.day > day || calendarDays(v.day, day) > 20) continue
    const identified = v.source.access !== 'trecho'
    const info: Context = {
      id: v.source.key,
      name: identified ? v.name : (v.decoy ?? ''),
      r: v.team,
      offer: v.id,
      proof: v.source,
      notes: [
        'Alvo reservado · ' + v.name + ' · ' + v.team,
        'Fase · ' + v.phase,
        'A observação não confirma uma oferta.',
      ],
      bad: 'deny',
      trap: true,
      family: 'mercado/' + v.phase,
    }
    const p = c.players.find((p) => p.id === v.target)
    if (!identified) {
      add('37 S13 39 S14', 120, v.source.public, info)
      if (v.phase === 'parecer') add('38 40', 116, v.source.public, info)
      for (const l of out.filter((x) => x.offer === v.id))
        l.options.push({
          line: 'Quer o nome? O alvo era ' + v.name + '.',
          act: 'reveal',
          warning: 'Revela o alvo da missão',
          reply: 'O titular da posição já ouviu isso de você?',
        })
    } else if (v.phase === 'assinatura')
      add(p ? (p.stats.jogos ? '47' : '47 48') : '46', 96, v.source.public, {
        ...info,
        player: p?.id,
        bad: p ? 'taunt' : 'deny',
      })
    else if (v.phase === 'desistência' || v.phase === 'recusa') add('45 S15', 100, v.source.public, info)
    else if (v.phase === 'consulta' || v.phase === 'oferta') add('43 44 S16 41 42', 95, v.source.public, info)
    else add('41 42', 91, v.source.public, info)
  }
  for (const w of d.projects.filter((w) => w.public)) {
    const { ticks, f: gate } = workForecast(s, c, w)
    const info: Context = {
      ...base,
      w: w.title,
      id: [w.key, w.level, w.phase, w.day].join('/'),
      project: w.key,
      reporter: 14,
      notes: [w.title + ' · ' + w.phase, w.reason + ' · ' + w.term],
      bad: 'blame',
    }
    const text = w.title + ' · ' + w.phase
    if (w.rem) {
      info.a = w.rem
      info.b = ticks
      info.notes!.push(
        w.rem +
          ' rodadas de Liga restantes. Antes do próximo mando passam ' +
          ticks +
          '. Copa e Continental não adiantam a obra.',
      )
      if (gate)
        add(
          w.key === 'north' ? '61 S21' : '61',
          106,
          text,
          { ...info, bad: 'deliver', trap: true },
          'Cronograma do clube',
        )
      add('64', 74, text, info)
      if (w.key === 'pitch') add('62 S22', 85, text, info)
      if (fmt === 'farewell') add('114', 101, text, info)
      for (const l of out.filter((l) => l.project === w.key && w.key === 'north' && l.family === '061'))
        l.options.push({
          line: 'Garanto meia entrada na Geral na estreia da obra.',
          act: 'price',
          reply: 'A bilheteria aprovou esse desconto?',
        })
    } else if (w.phase === 'entregue') add('63 65', 97, text, info)
    else if (w.phase === 'inaugurado') {
      if (w.capacity && w.attendance != null && w.attendance < w.capacity)
        add('66', 80, text + ' · ' + w.attendance + '/' + w.capacity, info)
    } else add('56 58 S19', 94, text, { ...info, bad: 'deny' }, 'Pauta do conselho')
  }
  if (stand?.mosaicIncomplete)
    add(
      '67 S23',
      90,
      'Setor popular · ' + stand.popularOccupancyPct + '%',
      { ...base, id: stand.fixtureId },
      'Borderô',
    )
  if (
    (c.sectorHistory?.slice(0, 3).filter((x) => x.sectors.some((t) => t.sector === 'Geral' && t.soldOut))
      .length ?? 0) >= 3 &&
    !c.campus?.north?.remaining &&
    (c.campus?.north?.level ?? 0) < 3
  )
    add('55', 86, 'Geral esgotada por três jogos', { ...base, project: 'north', safe: 'submit' })
  if (tab?.seasonArchives.some((x) => x.division !== c.division))
    add('71 S24', 60, 'Mudança de divisão · ' + c.shortName)
  if (s.boardProbation?.active || s.boardConfidence < 40 || fmt === 'crisis')
    add('73 78 S25 S26', 93, 'Pressão da diretoria', { ...base, bad: 'blame', reporter: 7 })
  if (s.boardProbation?.facilitiesFrozen) add('59', 102, 'Novas obras bloqueadas', { ...base, bad: 'blame' })
  if (
    s.financeHistory.some(
      (e) => e.category === 'transferencia' && e.amountM > 0 && e.round >= s.currentRound - 2,
    )
  )
    add('60', 67, 'Mercado · Saída de jogador')
  if (s.financeHistory.some((e) => e.category === 'patrocinio' && e.round >= s.currentRound - 1))
    add('76', 65, 'Patrocínio do ' + c.shortName, { ...base, bad: 'blame' })
  if (s.financeHistory.some((e) => e.category === 'bicho')) add('75', 58, 'Política de prêmios')
  if (c.players.some((p) => p.age >= 31)) add('77', 44, 'Experiência no elenco')
  if (s.currentRound >= 4 && upcoming.length)
    add('74', 57, s.seasonObjective?.label ?? snap, { ...base, bad: 'win' })
  if (s.boardProbation?.active) add('115', 83, 'Cobrança por resultados', { ...base, bad: 'blame' })
  const listed = c.players.find((p) => p.transferListed)
  if (listed) add('28 49', 77, listed.name + ' · disponível no mercado', own(listed))
  const outgoing = s.signedSales?.find((x) => x.sellerId === c.id)
  const leaving = c.players.find((p) => p.id === outgoing?.playerId)
  if (leaving) add('50 S17', 86, 'Transferência agendada · ' + leaving.name, own(leaving))
  if (c.players.some((p) => p.contract?.until === s.seasonYear))
    add('51', 62, 'Fim de contrato nesta temporada')
  if (s.clubs.some((t) => t.players.some((p) => p.loan?.ownerId === c.id)))
    add('52 S18', 51, 'Atletas cedidos')
  if (
    s.shirtArchive?.some((x) => x.clubId === c.id && x.number === 9) &&
    c.players.some((x) => x.shirtNumber === 9)
  )
    add('54', 66, 'Sucessão da camisa 9')
  if (c.players.some((p) => p.medical && !p.injuryDays)) add('79', 68, 'Retorno aos treinos')
  if (c.facilities.hospital.level > 1 && c.players.some((p) => p.injuryDays))
    add('83', 65, 'Hospital · nível ' + c.facilities.hospital.level)
  if (boy) {
    add('86 88 89', 58, 'Base · ' + boy.name, { ...own(boy), bad: 'youth' })
    if (boy.lastMinutes && boy.lastMinutes <= 3)
      add('S29', 103, 'Entrada nos minutos finais · ' + boy.name, {
        ...own(boy),
        bad: 'blame',
        safe: 'admit',
      })
    if (s.mentoringGroups?.length) add('87', 58, 'Mentoria · ' + c.shortName, own(boy))
  }
  if (c.players.some((p) => p.trainingLoad && p.trainingLoad > 0))
    add('69', 40, 'Treino no CT', { ...base, bad: 'tactic' })
  if (games.length > 2) add('81 S28', 46, 'Calendário · ' + snap)
  if (c.players.some((p, i) => c.players.slice(i + 1).some((t) => t.name === p.name)))
    add('35', 68, 'Homônimos no elenco', { ...base, trap: true })
  if (fmt === 'debut' || fmt === 'radio') add('100', 52, 'Trabalho herdado · ' + c.shortName)
  if (fmt === 'radio' || fmt === 'exclusive' || fmt === 'training' || fmt === 'tv') {
    add('57 S20 110 116 S40 119', 75, 'Pergunta de ouvinte · ' + c.city, { ...base, trap: true })
    if (d.archive.length)
      add('32 118', 60, 'Arquivo do programa · ' + dayBR(d.archive[0].day), {
        ...base,
        notes: [d.archive[0].line],
        trap: true,
      })
    if (d.archive.length >= 4 && !d.handled.includes('gravacao'))
      add('S39', 82, 'Resposta reaproveitada · ' + d.archive.at(-1)?.line, base, 'Arquivo da rádio')
  }
  if (fmt === 'farewell') add('112 113 120 S37', 85, 'Retrospectiva · ' + s.seasonYear)
  const earlier = d.archive.find(
    (x) =>
      !x.resurface &&
      x.club === c.id &&
      ((x.opponent === foe && !!foe) || x.season < s.seasonYear) &&
      calendarDays(x.day, day) >= 7,
  )
  if (earlier && f && !post) {
    add(
      '118',
      89,
      dayBR(earlier.day) + ' · “' + earlier.line + '”',
      {
        ...base,
        id: 'arquivo/' + earlier.key,
        reporter: earlier.by,
        callback: earlier.key,
        notes: [earlier.question, earlier.line, earlier.change],
      },
      'Gravação · ' + PRESS_REPORTERS[earlier.by].name,
    )
    const l = out.at(-1)!
    l.question =
      'Em ' +
      dayBR(earlier.day) +
      ' você disse “' +
      earlier.line +
      '”. Contra ' +
      rival +
      ', mantém a avaliação?'
    l.options[0] = { line: 'Hoje eu faria diferente. O contexto daquela resposta era outro.', act: 'admit' }
    l.options[1] = {
      line: 'Nunca disse isso. Esse corte é inventado.',
      act: 'deny',
      reply: 'Temos a entrevista completa. Quer corrigir?',
    }
  }
  const vow = d.vows.find(
    (v) =>
      v.status &&
      /^(Cumprida|Descumprida)/.test(v.status) &&
      !d.archive.some((x) => x.event === 'balanço/' + v.key),
  )
  if (vow) {
    add(
      '34',
      104,
      vow.label + ' · ' + vow.status,
      { ...base, id: 'balanço/' + vow.key, notes: [vow.label, vow.status!] },
      'Arquivo de promessas',
    )
    const l = out.at(-1)!
    l.question = 'Você falou em “' + vow.label + '”. O que diria agora a quem guardou a gravação?'
    l.options[0] = {
      line: vow.status!.startsWith('Cumprida')
        ? 'Podem cobrar sempre. Fico feliz por entregar.'
        : 'Eu assumi esse compromisso e devo uma explicação.',
      act: 'admit',
    }
    l.options[1] = { line: 'Essa garantia nunca saiu da minha boca.', act: 'deny' }
  }
  addLocalStories(s, fmt, f, out)
  return out
}
