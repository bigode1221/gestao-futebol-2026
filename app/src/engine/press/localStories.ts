import type { GameSave, Fixture } from '../types'
import { calendarDays } from '../clubWeek'
import { desk, myClub, oppId, dayBR, fixtureLabel, seed, type Lead, type Action, type Format } from './model'

// Uma premissa discutível precisa de uma pista independente na prancheta.
const traps: Record<string, number> = {
  '094': 1,
  '002': 2,
  S01: 2,
  '023': 3,
  '037': 4,
  S13: 4,
  '027': 7,
  '056': 8,
  '061': 10,
  S21: 10,
  '080': 12,
  '097': 13,
  S11: 14,
  '019': 16,
  '116': 17,
  '103': 18,
  '003': 19,
  '021': 20,
}
export function addLocalStories(s: GameSave, fmt: Format, f: Fixture | undefined, out: Lead[]) {
  const d = desk(s),
    c = myClub(s),
    day = s.currentDateIso
  for (const row of out.slice()) {
    const clue = traps[row.id]
    if (clue) {
      row.clue = clue
      row.trap = true
    }
    if (row.id === '094') {
      row.question = 'Tirou ' + row.name + ' por indisciplina no treino?'
      row.options[0].line = 'Está suspenso nesta competição. O motivo está na súmula.'
      row.options[1] = {
        line: 'Eu tirei do time por castigo.',
        act: 'deny',
        reply: 'Então por que aparece na lista de suspensos?',
      }
    }
    if (row.id === '097')
      row.question =
        'O técnico do ' +
        (s.clubs.find((t) => t.id === row.rival)?.shortName ?? 'rival') +
        ' chamou seu time de pequeno. Vai responder?'
    if (row.id === '056') {
      row.question = 'Foi o presidente que garantiu ' + row.notes[0].split(' · ')[0] + '?'
      row.options[0].line = 'A ata diz “' + row.notes[0] + '”. Eu respondo pelo meu pedido.'
    }
    if (row.id === '027') {
      row.question =
        'O agente de ' +
        row.name +
        ' diz que você garantiu a próxima partida. Independentemente de estar apto?'
      row.options[0].line = 'Eu respeito o que foi conversado. Não existe garantia sem liberação.'
    }
    if (row.id === '116') row.notes = ['O microfone está aberto. Não houve acordo de sigilo.']
    if (row.id === '003') row.question = row.name + ' saiu do banco, fez gol e ganhou a vaga?'
    if (row.id === '043' && row.offer) {
      const v = d.observed.find((v) => v.id === row.offer)!
      const extra = (n: number, question: string, answer: string, lie: string) => {
        out.push({
          ...row,
          id: 'agente-' + n,
          rank: 105,
          clue: n,
          question,
          options: [
            { act: 'explain', line: answer },
            { act: 'deny', line: lie, reply: 'Seu diretor confirma essa versão?' },
            row.options[2],
          ],
        })
      }
      extra(
        5,
        'O senhor pediu ' + v.name + ' e aprovou o salário dele?',
        'A fase é ' + v.phase + '. Salário é com a direção.',
        'Já combinei salário e data de apresentação.',
      )
      if (v.phase === 'oferta' && v.price != null) {
        extra(
          6,
          'Oito milhões é o teto para fechar com ' + v.name + '?',
          'Oferta não é teto. Não vou abrir os valores.',
          'Acertamos tudo por oito.',
        )
        out.at(-1)!.notes = [
          ...row.notes,
          'Oferta preliminar de R$ ' + v.price + ' mi. O clube não publicou os valores.',
        ]
        out.at(-1)!.options.push({
          line: 'O que mandamos foi R$ ' + v.price + ' mi.',
          act: 'reveal',
          reply: 'Acabou de autorizar o empresário a divulgar o preço?',
        })
      }
      extra(
        14,
        'Três portais confirmam o acerto com ' + v.name + '. Pode anunciar?',
        'Todos citam o mesmo agente. Não há assinatura.',
        'Já pode anunciar o contrato.',
      )
      out.at(-1)!.notes = [...row.notes, 'As três matérias citam a mesma entrevista.']
    }
  }
  const past = d.memory.filter((g) => g.team === c.id)
  const foe = f ? oppId(c, f) : undefined
  const rival =
    s.clubs.find((t) => t.id === foe)?.shortName ??
    past.find((t) => t.rival === foe)?.opponent ??
    'o adversário'
  const post = f?.played && ['post', 'mixed', 'flash'].includes(fmt)
  const game = post ? past.find((g) => g.id === s.seasonYear + '/' + f!.id) : past[0]
  const place = f ? fixtureLabel(f) + ' · ' + rival + ' · ' + dayBR(f.dateIso) : dayBR(day)
  const event = post && game ? game.id : s.seasonYear + '/' + (f?.id ?? day)
  function story(
    group: number,
    family: string,
    question: string,
    fact: string,
    answer: string,
    other: string,
    act: Action,
    follow: string,
    rank = 41,
    clue?: number,
  ) {
    const anchor = event + '/' + family
    out.push({
      group,
      id: anchor,
      event,
      family,
      rank,
      question,
      notes: [fact],
      rival: foe,
      trap: !!clue,
      clue,
      source: {
        key: anchor,
        day: post ? f!.dateIso : day,
        origin: post ? 'Súmula e transmissão' : 'Arquivo do clube',
        access: 'aberto',
        public: fact,
      },
      options: [
        { line: answer, act: 'explain', reply: follow },
        { line: other, act, reply: follow },
        {
          line: [
            'Eu quero rever o lance antes de falar.',
            'O elenco vai ouvir minha avaliação primeiro.',
            'Prefiro esperar o parecer da comissão.',
          ][seed(s, anchor) % 3],
          act: 'refuse',
          reply: follow,
        },
      ],
    })
  }
  if (game) {
    const history =
      game.competition + ' · ' + dayBR(game.day) + ' · ' + game.score + ' contra ' + game.opponent
    const since = calendarDays(game.day, f && !post ? f.dateIso : day)
    if (!post && f) {
      story(
        2,
        'intervalo-dias',
        'Entre ' + game.opponent + ' e ' + rival + ' são ' + since + ' dias. O que dá pra treinar?',
        history + ' · ' + place,
        'Dá pra acertar distância entre setores sem repetir corrida.',
        'Quem pedir descanso perde a vaga.',
        'taunt',
        'Até o capitão?',
        62,
      )
      if (game.hero)
        story(
          1,
          'heroi',
          game.hero + ' marcou contra ' + game.opponent + '. Quem vai ajudá-lo contra ' + rival + '?',
          history + ' · ' + game.hero,
          'Precisamos dividir o último passe e a finalização.',
          'Ele vai ter que resolver sozinho de novo.',
          'blame',
          'Isso não isola quem fez o gol?',
          65,
        )
      story(
        1,
        'memoria',
        'Depois do ' +
          game.score +
          ' contra ' +
          game.opponent +
          ', o que você cobrou para enfrentar ' +
          rival +
          '?',
        history + ' · ' + game.notes,
        'Distância entre quem pressiona e quem dá cobertura.',
        'Cobrei que parem de arrumar desculpas.',
        'taunt',
        'Quem ficou devendo na sua avaliação?',
        55,
      )
    }
    if (post && f) {
      const stats = c.id === f.homeClubId ? f.homeStats : f.awayStats
      const sheet = history + ' · ' + game.notes
      if (stats) {
        const data =
          sheet +
          ' · ' +
          stats.possession +
          '% de posse · ' +
          stats.passesCompleted +
          '/' +
          stats.passesAttempted +
          ' passes · ' +
          stats.corners +
          ' escanteios · ' +
          stats.fouls +
          ' faltas'
        // O programa da noite transforma um número verificável em comentário.
        // Só entra se a estatística existir e a história ainda não tiver ido ao ar.
        const radio = (
          ok: boolean,
          key: string,
          line: string,
          answer: string,
          risk: string,
          again: string,
          family: string,
        ) => {
          if (!ok || d.less || d.usedJokes?.includes('radio-' + key)) return
          story(19, family, line, data, answer, risk, 'taunt', again, 70)
          const t = out.at(-1)!
          t.id = 'radio-' + key
          t.comic = true
          t.source.origin = 'Rádio local · mesa de pós-jogo'
          t.options[2] = {
            act: 'refuse',
            line: 'Eu fico com os números da súmula. A interpretação é de vocês.',
            reply: 'Qual dos números o senhor mostraria ao elenco?',
          }
        }
        radio(
          stats.possession >= 60,
          'cartorio',
          'Com ' + stats.possession + '% de posse, o clube já pode registrar a bola em cartório?',
          'Só se o cartório aceitar que a gente entrega ela de graça de vez em quando.',
          'O rival só veio reconhecer firma.',
          'O torcedor quer saber onde registra o resultado.',
          'posse',
        )
        radio(
          stats.possession < 45 && game.us >= game.them,
          'locacao',
          'O ' + rival + ' teve mais a bola. Vocês pagaram só pelas horas de uso?',
          'O aluguel da área estava incluído.',
          'Eles nem sabiam o que fazer com ela.',
          'O financeiro pode renovar esse contrato?',
          'posse',
        )
        radio(
          stats.shots > stats.shotsOnTarget * 3,
          'seguro',
          'Dos ' +
            stats.shots +
            ' chutes, ' +
            stats.shotsOnTarget +
            ' no alvo. O pessoal da arquibancada precisa de capacete?',
          'Precisa de um treino de finalização nosso. É mais barato.',
          'Quem senta atrás do gol conhece o risco.',
          'Na sua avaliação, o problema é a mira ou a seleção de chute?',
          '017',
        )
        radio(
          stats.corners >= 7,
          'esquina',
          stats.corners + ' escanteios. O setor da bandeirinha já pode eleger vereador?',
          'Primeira pauta da Câmara é levar a bola pra dentro da área.',
          'Pode eleger. Pra cobrar melhor basta aparecer.',
          'E o projeto pro segundo pau, sai quando?',
          'bola-parada',
        )
        radio(
          stats.fouls >= 13,
          'apito',
          'Foram ' + stats.fouls + ' faltas. O árbitro é o novo regente da banda do clube?',
          'A gente entrou fora do tempo. Tem que ensaiar mais.',
          'O maestro adora aparecer no solo.',
          'Vai mudar a altura da marcação?',
          'faltas',
        )
        radio(
          stats.passesAttempted > 0 && stats.passesCompleted / stats.passesAttempted < 0.75,
          'cep',
          'O correio devolveu ' +
            (stats.passesAttempted - stats.passesCompleted) +
            ' passes sem destinatário. Faltou CEP?',
          'Faltou olhar antes de mandar.',
          'Tem jogador nosso que mudou de endereço durante o jogo.',
          'Quem devia se apresentar pra receber?',
          'passe',
        )
        radio(
          game.us === game.them && game.us > 0 && !game.pen,
          'empate',
          'A mesa votou em quem merecia ganhar o ' + game.score + '. Deu empate de novo. Desempata?',
          'Deixa assim. Já tive trabalho suficiente no primeiro.',
          'É a primeira vez que vocês acertam um placar.',
          'O que mudaria se tivesse mais cinco minutos?',
          'recorte',
        )
        radio(
          game.us > game.them && game.them === 0,
          'porteiro',
          'O ' + rival + ' não fez gol. O goleiro pode cobrar adicional por fechar a loja sozinho?',
          'Divide com os outros dez que ajudaram a baixar a porta.',
          'Cobra do rival. Faltou cliente hoje.',
          'Qual dos dez mais ajudou lá atrás?',
          'defesa',
        )
        radio(
          !!game.hero && game.us > 0,
          'placa',
          'Tem enquete pra dar nome de rua a ' + game.hero + '. Se perder domingo, troca a placa?',
          'Deixa eu falar com ele antes que vocês mudem o endereço da família.',
          'Domingo ele que se vire com a prefeitura.',
          'A torcida está colocando peso demais nele?',
          'gol',
        )
        radio(
          stats.shots >= 15 && game.us < 2,
          'atacado',
          'Com ' + stats.shots + ' chutes e ' + game.us + ' gol, dá pra pedir desconto por atacado?',
          'Eu trocaria o volume por uma chance limpa.',
          'Até o banco faria mais.',
          'Vai abrir disputa pela posição?',
          '017',
        )
        radio(
          game.them > 0 && game.us > 0,
          'familia',
          'O placar foi ' +
            game.score +
            '. A promoção de ingresso família inclui consulta com cardiologista?',
          'Começa pelo técnico. Eu pago a primeira.',
          'A defesa devia bancar a consulta.',
          'Qual lance mais preocupou você?',
          'culpa',
        )
        radio(
          stats.passesCompleted >= 240,
          'milhas',
          stats.passesCompleted +
            ' passes contra ' +
            rival +
            '. A bola já pode trocar as milhas por uma viagem pro ataque?',
          'Só se aceitarem um voo direto pra área.',
          'Se depender desse meio, cancela no portão.',
          'Onde ficou a melhor conexão do jogo?',
          'passe',
        )
        story(
          0,
          'posse',
          stats.possession + '% de posse contra ' + rival + '. Onde daria pra ser mais vertical?',
          data,
          'Na retomada. A primeira opção pode ser por dentro.',
          'Com esses volantes fica difícil.',
          'blame',
          'Quem escolheu os volantes?',
          76,
        )
        if (stats.corners)
          story(
            2,
            'bola-parada',
            'Foram ' + stats.corners + ' escanteios contra ' + rival + '. Onde estava a segunda bola?',
            data,
            'Precisamos de alguém na sobra antes da cobrança.',
            'O cobrador que explique.',
            'blame',
            'Já conversou com ele?',
            74,
          )
        story(
          0,
          'passe',
          'Contra ' +
            rival +
            ' vocês acertaram ' +
            stats.passesCompleted +
            ' passes. Faltou acelerar ou esperar?',
          data,
          'O importante era achar o lado livre.',
          'O banco viu opção que quem estava em campo não enxergou.',
          'taunt',
          'Dá pra enxergar essa opção lá de baixo?',
          71,
        )
        if (stats.fouls > 8)
          story(
            15,
            'faltas',
            stats.fouls + ' faltas contra ' + rival + '. Por que tanto contato?',
            data,
            'O atraso no bote é problema nosso.',
            'O árbitro veio com serviço encomendado.',
            'blame',
            'Você tem prova dessa acusação?',
            73,
          )
      }
      if (game.them > 0)
        story(
          0,
          'culpa',
          'No gol do ' + rival + ', a culpa foi do goleiro ou do zagueiro?',
          sheet,
          'A marcação começa muito antes de chegar nos dois.',
          'Os dois falharam. Não dá pra defender.',
          'blame',
          'O capitão concorda com essa avaliação?',
          80,
          11,
        )
      if (!game.them)
        story(
          0,
          'defesa',
          'O ' + rival + ' saiu sem marcar. Quem leva o mérito?',
          sheet,
          'Até quem ficou na frente fechou a linha de passe.',
          'Eles é que foram inofensivos.',
          'taunt',
          'Vai repetir isso no reencontro?',
          80,
        )
      if (game.hero)
        story(
          0,
          'gol',
          'Quem abriu o espaço pro gol de ' + game.hero + ' contra ' + rival + '?',
          sheet,
          'Quem atacou a área sem receber também participou.',
          'Ali ele resolveu apesar do resto do time.',
          'blame',
          'Ele divide o mérito com quem?',
          82,
        )
      if (fmt === 'mixed' && game.hero) {
        story(
          19,
          'mista',
          game.hero + ' acabou de dizer “esse gol é do grupo”. Concorda?',
          sheet + ' · Entrevista na zona mista',
          'Concordo. O passe antes da assistência vale muito.',
          'É discurso de câmera. Ele sabe quem resolveu.',
          'taunt',
          'Já ouviu a entrevista toda?',
          150,
        )
        out.at(-1)!.person = game.heroId
      }
    }
  }
  const four = past.slice(0, 4)
  if (four.length === 4 && !four.some((g) => g.pen) && four.some((g) => g.us <= g.them)) {
    const wins = four.filter((g) => g.us > g.them).length
    story(
      1,
      'recorte',
      'Quatro jogos sem vencer, contando todos os torneios. É crise?',
      four.map((g) => g.competition + ' · ' + g.opponent + ' ' + g.score).join(' / '),
      wins ? 'Contando tudo, tivemos ' + wins + ' vitória(s).' : 'A sequência é essa. Eu respondo por ela.',
      wins ? 'São quatro sem ganhar mesmo.' : 'Ganhei pelo menos um desses quatro.',
      'deny',
      'Quer consultar os resultados?',
      84,
      9,
    )
  }
  const old = d.archive.find(
    (t) =>
      !t.resurface && !t.correction && t.season === s.seasonYear - 1 && t.club !== c.id && t.act === 'win',
  )
  if (old && f && !post) {
    story(
      18,
      'troca-clube',
      'Na temporada passada o senhor garantiu vitória com esta camisa. Mantém?',
      dayBR(old.day) + ' · ' + s.clubs.find((t) => t.id === old.club)?.name + ' · ' + old.line,
      'Eu estava em outro clube quando falei isso.',
      'Foi aqui mesmo.',
      'deny',
      'E o escudo na gravação?',
      85,
      15,
    )
    out.at(-1)!.callback = old.key
  }
  if (f && !post) {
    const title = place + ' · ' + c.tactic.formation
    story(
      2,
      'estrategia',
      'O ' + rival + ' vai ver pressão alta já no primeiro tiro de meta?',
      title,
      'Vamos ler a primeira saída antes de escolher a altura.',
      'Vamos subir pelo lado direito desde a primeira bola.',
      'tactic',
      'E se o rival inverter o jogo?',
      49,
    )
    story(
      2,
      'largura',
      'Quem ganha o corredor quando o ' + rival + ' fechar o centro?',
      title,
      'A amplitude pode vir de mais de uma posição.',
      'A saída será sempre pelo lateral direito.',
      'tactic',
      'O analista deles também está ouvindo. Mantém?',
      47,
    )
    story(
      2,
      'transicao',
      'Na primeira perda contra ' + rival + ', falta tática ou recomposição?',
      title,
      'Voltar por dentro pra tirar a primeira opção.',
      'Se passar, manda parar de qualquer jeito.',
      'taunt',
      'Até quem já tem cartão?',
      44,
    )
    story(
      2,
      'banco',
      'Qual detalhe contra ' + rival + ' pode fazer o banco decidir?',
      title,
      'O ritmo nas costas de quem já correu bastante.',
      'Espero não precisar de ninguém do banco.',
      'blame',
      'Que recado manda para os reservas?',
      43,
    )
    story(
      2,
      'capitao',
      'Se o ' + rival + ' mudar o desenho, quem ajusta o time lá dentro?',
      title,
      'Vou combinar os sinais com o capitão.',
      'Sem a minha instrução ninguém muda nada.',
      'taunt',
      'Não confia na leitura deles?',
      42,
    )
  }
}
