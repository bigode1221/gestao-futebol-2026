import type { GameSave } from '../types'
import { desk, formats, seed, dayBR, type Lead, type Question, type Option } from './model'
import { attendanceOf, satire, describe, lastGames, visitPromise, type Round } from './attendance'
import { bulletin } from './events'

// Cada dupla de perguntas tem uma condição verificável e dois especialistas.
type Situation = {
  ok: boolean
  writers: [number, number]
  lines: [string, string]
  correction?: string
  extra?: string
}
const post = (h: Round) => h.entries.find((e) => e.format === 'post')
const hasMiss = (h: Round) => post(h)?.result === 'Falta'
const evidence = (h: Round) =>
  describe(h) +
  ' — ' +
  h.entries
    .filter((e) => e.result && e.result !== 'Cancelada')
    .map((e) => formats[e.format] + ' · ' + e.result)
    .join(', ')
export function absenceLead(s: GameSave): Lead | undefined {
  const d = desk(s),
    a = attendanceOf(s)
  if (!a || a.level < 3 || a.asked === a.serial) return
  const misses = a.history.filter((h) => h.charged && h.stint === d.stint)
  const h = misses.find((h) => h.sequence === a.serial) ?? misses[0]
  if (!h) return
  const missed = h.entries.find((e) => e.warning) ?? h.entries.find((e) => e.result === 'Falta')!
  const games = lastGames(s)
  const recent = games.filter((g) => post(g)?.result && post(g)?.result !== 'Cancelada')
  const three = recent.slice(0, 3)
  const delegate = three.find((g) => post(g)?.result === 'Auxiliar')
  const mixed = three.length === 3 && three.filter(hasMiss).length === 2 && !!delegate
  const absentWins = recent.filter((g) => hasMiss(g) && g.result === 1)
  const defeats = recent.filter((g) => g.result === -1 && hasMiss(g))
  const wins = recent.filter((g) => g.result === 1 && post(g)?.result === 'Técnico')
  const derby = recent.find((g) => g.derby && post(g)?.result === 'Auxiliar')
  const assistant = derby ?? recent.find((g) => post(g)?.result === 'Auxiliar')
  const project = d.vows.find(
    (v) =>
      v.project &&
      v.day <= (missed.day ?? h.day) &&
      v.due >= (missed.day ?? h.day) &&
      d.archive.some((t) => t.stint === d.stint && t.key === v.key && !t.correction),
  )
  const leak = d.rumors.find(
    (x) =>
      x.kind === 'intervalo' && x.source && x.fixture === h.fixture && h.fixture && missed.format === 'post',
  )
  const spot =
    formats[missed.format].toLowerCase() +
    (h.opponent ? ' contra ' + h.opponent : ' de ' + dayBR(missed.scheduled))
  const when = dayBR(missed.scheduled)
  const exclusive = defeats.length >= 2 && wins.length >= 2
  const options: Situation[] = [
    {
      ok: mixed,
      writers: [2, 5],
      lines: [
        'Três pós-jogos sem ninguém do clube dar a cara. A gente precisa ir até o estacionamento?',
        'Ninguém representou o clube nos três últimos pós-jogos da lista. O senhor escolhe quando falar?',
      ],
      correction:
        'O auxiliar falou contra ' + delegate?.opponent + '. As outras duas ausências foram nossas.',
    },
    {
      ok: exclusive,
      writers: [16, 17],
      lines: [
        'Em duas vitórias o senhor veio. Depois de duas derrotas, sala vazia. Quem escolhe os dias de falar?',
        'Dois pós-jogos ganhos com o senhor aqui e dois perdidos sem ninguém. A agenda depende do placar?',
      ],
    },
    {
      ok: !!project,
      writers: [14, 15],
      lines: [
        'A obra tinha um compromisso público. No dia da sua ausência, quem deveria explicar o andamento?',
        'A torcida guardou sua declaração sobre a obra. Como ela confere o prazo se o clube some?',
      ],
      extra: project?.label,
    },
    {
      ok: !!leak,
      writers: [22, 23],
      lines: [
        'Circulou um relato sobre o intervalo. O silêncio depois do jogo teve relação com isso?',
        'A ausência no pós-jogo virou pista de briga no vestiário. Existe alguma prova dessa ligação?',
      ],
      extra: leak?.source?.public,
      correction: 'Faltamos à entrevista. Isso não confirma nem o relato nem uma briga.',
    },
    {
      ok: !!absentWins.length,
      writers: [8, 9],
      lines: [
        'O time ganhou de ' +
          absentWins[0]?.opponent +
          ' e ninguém falou. O que precisa acontecer para o senhor aparecer?',
        'Até na vitória sobre ' +
          absentWins[0]?.opponent +
          ' a sala ficou vazia. Nem os jogadores mereciam uma palavra?',
      ],
    },
    {
      ok: !!assistant,
      writers: [18, 19],
      lines: [
        'Seu auxiliar falou contra ' +
          assistant?.opponent +
          '. O senhor acompanhou a repercussão da resposta dele?',
        'O auxiliar representou o clube contra ' +
          assistant?.opponent +
          '. Por que essa solução não foi usada nas faltas?',
      ],
      extra: assistant && 'Auxiliar · “' + post(assistant)?.line + '”',
    },
    {
      ok: ['debut', 'pre'].includes(missed.format),
      writers: [0, 1],
      lines: [
        'Sua ausência no ' + spot + ' foi um protesto contra o resultado daquela partida?',
        'O senhor viu o placar e resolveu faltar à entrevista de ' + when + ' antes do jogo. Foi isso?',
      ],
      correction: 'Essa entrevista era antes do jogo. Faltamos, mas o placar ainda não existia.',
    },
    {
      ok: a.level >= 5,
      writers: [7, 13],
      lines: [
        'A presidência já cobrou presença. O senhor vai aceitar que o auxiliar responda quando precisar?',
        'Depois da advertência, o que o senhor pode garantir a quem vem ouvir o clube?',
      ],
    },
    {
      ok: !!defeats.length,
      writers: [10, 11],
      lines: [
        'Depois da derrota contra ' + defeats[0]?.opponent + ', quem explicou à torcida o que deu errado?',
        'A derrota para ' +
          defeats[0]?.opponent +
          ' ficou sem coletiva. Falar depois de perder é pedir demais?',
      ],
    },
    {
      ok: a.level >= 4,
      writers: [6, 12],
      lines: [
        'A organizada cobra uma resposta. Quem decidiu deixar o microfone vazio no ' + spot + '?',
        'O torcedor viaja para ver o time e cobra uma explicação. Quem responde pelo ' + spot + '?',
      ],
    },
    {
      ok: true,
      writers: [3, 20],
      lines: [
        'A assessoria registrou a falta no ' + spot + '. O clube esqueceu de indicar um representante?',
        'A agenda marcava ' + spot + '. O que impediu até o auxiliar de vir?',
      ],
    },
    {
      ok: true,
      writers: [4, 21],
      lines: [
        'Quem ficou esperando no ' + spot + ' quer saber se a próxima entrevista vai acontecer.',
        'No ' + spot + ', a lista de representantes ficou em branco. De quem era essa responsabilidade?',
      ],
    },
  ]
  const eligible = options.map((v, i) => ({ ...v, i })).filter((v) => v.ok)
  const priority = eligible.filter((v) => v.i < 4)
  const picks = priority.length ? priority : eligible
  const pick =
    priority[0] ??
    (a.serial % 3 === 0 || assistant?.derby ? picks[0] : picks[seed(s, 'pauta/' + a.serial) % picks.length])
  let side = seed(s, 'cadeira/' + a.serial) % 2
  if (a.lastVariant === pick.i * 2 + side) side = 1 - side
  const variant = pick.i * 2 + side
  const comic = !d.less && a.story === 1 && a.lastComic !== a.serial && !priority.length
  const correct =
    (!comic && pick.correction) ||
    [
      'A falta foi minha. A torcida merecia ouvir o clube naquele dia.',
      'Era minha responsabilidade combinar a cobertura com o auxiliar.',
      'Eu devia ter garantido alguém na sala. Não vou culpar a assessoria.',
    ][variant % 3]
  const lines: Option[] = [
    { line: correct, act: !comic && pick.correction ? 'challenge' : 'admit' },
    { line: 'Conferi a escala. O auxiliar cobriu todas as minhas ausências.', act: 'deny' },
    { line: 'A assessoria nem me avisou. A cobrança tem que ir para eles.', act: 'blame' },
  ]
  if (!visitPromise(s))
    lines.push({
      line: 'Nas próximas duas coletivas oficiais eu venho pessoalmente.',
      act: 'attend',
      warning: 'Presença pessoal · delegar quebra a promessa',
    })
  if (comic) lines.splice(2, 1, { line: satire(a)[3][1], act: 'joke' })
  const source = [evidence(h), ...recent.filter((g) => g.id !== h.id).map(evidence), pick.extra]
    .filter(Boolean)
    .join(' • ')
  return {
    id: 'presença-' + variant,
    event: 'faltas/' + d.stint + '/' + a.serial,
    group: 0,
    rank: 200,
    family: 'presenças',
    reporter: pick.writers[side],
    question: comic ? satire(a)[3][0] : pick.lines[side],
    source: {
      origin: 'Agenda da assessoria',
      key: h.id,
      day: missed.day ?? h.day,
      access: 'aberto',
      public: source,
    },
    notes: [
      'Confira as datas em Presenças. Cada registro separa o pré do pós-jogo.',
      ...(missed.warning ? ['Recado da assessoria · ' + missed.warning] : []),
    ],
    options: lines,
    trap: !comic && !!pick.correction,
    comic,
    absence: { serial: a.serial, variant, comicReturn: comic },
  }
}
const replies = [
  'A produção achou a lista. O senhor quer corrigir a versão antes de entrar no jornal?',
  'O aviso da assessoria está salvo. O senhor quer rever o que disse?',
  'Se eu abrir a agenda agora, vou encontrar a mesma versão?',
  'A ata tem pelo menos uma falta sem representante. O senhor contesta o documento?',
  'Estamos ao vivo. Podemos publicar essa frase como uma garantia?',
  'Se o auxiliar vier no seu lugar, o senhor admite que quebrou o combinado?',
  'São duas presenças pessoais. Posso anotar as duas?',
  'Se o time perder, a promessa continua valendo?',
  'E quem vai avisar a torcida quando o senhor não puder vir?',
  'O clube vai publicar a lista dos representantes?',
  'Vai olhar nos olhos de quem ficou esperando na última falta?',
  'Quem assume o microfone quando o senhor estiver ocupado?',
]
export function absenceReply(q: Question, op: Option, who: number): Lead {
  const bad = op.act === 'deny' || op.act === 'blame',
    pledged = op.act === 'attend'
  const next = replies[(bad ? 0 : pledged ? 4 : 8) + ((q.absence!.variant + q.absence!.serial) % 4)]
  const options: Option[] = bad
    ? [
        {
          line: 'Corrijo aqui. Houve falta sem representante. A responsabilidade foi minha.',
          act: 'correct',
        },
        { line: 'Pode publicar. Não retiro uma palavra.', act: 'double' },
        { line: 'Não vou prolongar esse assunto.', act: 'refuse' },
      ]
    : pledged
      ? [
          { line: 'Pode anotar as duas. Eu mesmo estarei aqui.', act: 'explain' },
          { line: 'Retiro a garantia. Vou organizar a escala com o auxiliar.', act: 'correct' },
          { line: 'Sem mais comentários.', act: 'refuse' },
        ]
      : [
          { line: 'A escala passa por mim. Posso combinar a cobertura com o auxiliar.', act: 'explain' },
          { line: 'A torcida merece uma explicação. Eu devia ter organizado isso antes.', act: 'admit' },
          { line: 'Por hoje, fico com a resposta anterior.', act: 'refuse' },
        ]
  return { ...q, question: next, options, reporter: who, trap: false, comic: false }
}
export function rememberAbsence(s: GameSave, q: Question) {
  const a = attendanceOf(s)!,
    b = q.absence!
  a.asked = b.serial
  a.lastVariant = b.variant
  if (b.comicReturn) {
    a.story = 2
    a.lastComic = b.serial
    bulletin(s, 'cadeira/' + q.event, satire(a)[2][0], satire(a)[2][1])
  }
}
export function humourEffect(s: GameSave) {
  const g = lastGames(s)[0]
  if (g?.eliminated)
    return {
      fans: -2,
      news: 'Piada depois da eliminação irrita a arquibancada',
      reaction: 'A organizada pede respeito a quem viajou.',
    }
  if (g?.result === 1)
    return {
      fans: 1,
      news: 'Vitória e bom humor na sala de imprensa',
      reaction: 'A rádio entra na brincadeira. A tensão diminui.',
    }
  return { fans: 0, news: 'Técnico entra na brincadeira', reaction: 'A redação ri, mas a cobrança continua.' }
}
