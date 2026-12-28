import { otherLines } from './alternatives'
import type { Action, Option } from './model'
import { script } from './questions'
const jokes = `
01 A mesa concluiu que a troca aos {b} causou o gol aos {a}. Inverte o replay ou o senhor assume?|Se eu puder voltar no tempo, peço aumento antes de assinar.|Meu volante atrasou até a própria saída.|Temos catorze minutos de debate vendidos. O que eu faço com eles?
04 O goleiro merece uma cama pelo tanto que trabalhou. E o prêmio pra quem dormiu?|Pode entregar pra mim. Demorei a acordar.|Divide entre os zagueiros.|Quer entregar o prêmio pessoalmente?
07 Se a gente cortar os gols deles da reprise o jogo melhora. Autoriza?|Deixa inteiro. Eu já sofri ao vivo.|Corta também a parte em que minha defesa passeia.|Seu zagueiro pediu a fita. Pode mandar?
12 Ele levou o caderno de jogadas. Ficou com uma cópia ou vai espiar o banco deles?|Fiquei com o lápis. Já é um começo.|Ele deve até o caderno pra mim.|As anotações eram de quem?
17 O gandula conseguiu dar entrevista atrás do gol. Quer usar o espaço dele pra finalizar alguma coisa?|Quero. De preferência antes do intervalo da rádio.|Se botar o gandula de 9 já melhora.|Posso mostrar ao centroavante?
16 Se um papel manda subir e outro manda ficar, o terceiro é a senha do aplicativo?|É o pedido de desculpas do treinador.|É o desenho pra quem ainda não aprendeu a ler o jogo.|O lateral entendeu qual deles?
36 O soco na mesa da reunião contra vazamentos vai ser no horário de Brasília? Vazou o roteiro.|Manda a cópia. A minha só tem o bom dia.|Vou demitir o primeiro que aparecer.|O homem que aluga a mesa também recebeu. Devo avisá-lo?
24 O grito no corredor era pra fechar a defesa ou a porta? Quem deixava entrar mais gente?|É melhor conferir de onde veio o som.|Precisava fechar a boca de quem vazou.|O roupeiro quer dar uma versão. Vai ouvir?
25 O aquecimento do {p} vai pro banco de horas ou vocês pagam em escanteio?|Não vale. Vale o tempo que ele joga.|De uniforme e suado, pra mim contou.|Ele sabe dessa nova regra?
29 Pra acabar com as reuniões o senhor aceita marcar só mais uma?|Pode ser no campo, com uma bola.|Se coubesse mais reclamação eu alugava um salão.|O capitão concordou com essa pauta?
31 Nosso portal citou a rádio que citou o portal. Se o senhor citar os dois, já são três fontes?|Deixa eu sair dessa roda antes que sobre pra mim.|Pode publicar que é tudo armação.|Inclusive de quem começou a história?
34 Dois segundos de retratação no sorteio da fritadeira bastam?|Dá pra ler mais devagar e sortear outra?|Quero o programa inteiro fora do ar.|Vai aceitar o direito de resposta?
37 O olheiro foi visto na tribuna. Quem o clube vai acertar primeiro, {p} ou o vendedor de amendoim?|O amendoim. A foto só prova a visita.|Não tinha ninguém nosso lá.|O agente pediu pra chamar o jogador de caro. Ajuda na renovação, diz ele. Aceita?
38 No caderno do olheiro é um 9 de área ou café com pão a nove reais?|Só mostro o recibo. O relatório é privado.|A gente nem foi a esse jogo.|Posso ampliar a credencial?
45 O plantão já acumulou milhas pra buscar {p}. Além do acordo, falta o quê?|O repórter conseguir voltar pra casa.|O agente parar de inventar leilão.|O agente tá na linha. Repete?
44 O ultimato do empresário é o último mesmo ou vale até o próximo ultimato?|Minha calculadora ainda funciona sem contagem regressiva.|Manda a conta que a gente cobre.|Posso imprimir esse cheque?
50 Quantas despedidas cabem antes da saída de {p}? Na quinta ele ganha outra placa?|Na próxima a gente entrega o plástico-bolha pra viagem.|Já despedi antes de todo mundo.|Ele ainda precisa jogar. Como fica?
52 O reforço que voltou já tinha a chave do armário. Facilitou a negociação?|Economizamos uma cópia da chave.|É o que a diretoria chama de contratação.|O jogador vai ser apresentado de novo?
058 A maquete já tem iluminação e estacionamento. Quando {w} alcança a maquete?|Vamos aprovar a obra em tamanho natural primeiro.|Com o presidente atual, fica só no papel.|Qual foi a última decisão do conselho?
057 Se o torcedor escolher a cor da placa ele já votou na obra também?|Não. E ainda falta escolher quem paga a tinta.|É o máximo que o conselho deixa a torcida fazer.|Vai propor uma votação de verdade?
061 Dona Nair sentou na única cadeira da cerimônia. A Norte lotou. O presidente espera a próxima etapa?|Hoje o presidente preside em pé. Faltam {a} rodadas de Liga.|Até o próximo mando todo mundo senta lá dentro.|Dá pra comprar passagem contando com o setor?
062 Se chover, a gente transmite o jogo do gramado ou da piscina?|Por enquanto eu traria guarda-chuva. A obra continua.|Foi dinheiro pelo ralo. Só a água ficou.|Vai chamar a engenharia pra explicar a drenagem?
067 A família voltou ao estádio. Conheceu a única que conseguiu pagar?|O preço é problema nosso. Vamos encarar a conta.|É só vender o carro pra vir a pé.|Você pagaria os quatro ingressos?
071 Um torcedor quer doar ao museu o último ingresso que conseguiu pagar. Aceita?|Convido ele pra discutir o próximo preço.|Deixa o passado no museu.|Ele precisa comprar ingresso pra entrar?
073 O senhor prefere continuar prestigiado ou dormir tranquilo hoje?|Se der pra escolher, tira meu celular da tomada.|A diretoria tem medo de me ligar.|E se ligar agora?
078 A austeridade começa depois do jantar de gala ou já vale pra quem não foi convidado?|Por mim a reunião era no bandejão.|Lá dentro todo mundo gasta sem prestar conta.|O senhor viu as notas?
080 O próximo boletim reavalia o jogador ou a possibilidade de outro boletim?|Quero uma data segura antes de virar meteorologista.|Pode escrever que {p} começa o próximo em que estiver apto.|Esse prazo é médico ou seu?
081 Se um jogador dormir na palestra sobre descanso, leva multa ou diploma?|O diploma vai pro primeiro que encerrar a palestra.|Quem dorme já tem vaga nesse banco.|Vai repetir isso pro elenco?
086 Dá pra avisar a mãe do garoto antes da estreia? Se ela abrir o portão pode perder a carreira inteira.|Quem precisa de mais tempo pra aprender sou eu.|Se não tocou na bola também não errou passe.|Vai manter a propaganda da base?
085 A placa da formação tem o nome do banco e do isotônico. O formador tá no verso?|Vamos chamar quem ensinou o menino a jogar.|Se não estivesse comigo ninguém saberia quem ele é.|E a comissão da base?
091 Cada lado publicou os erros contra si. Vamos juntar os dois e lançar o jogo inteiro?|Boa ideia. Inclui meus erros que dá prorrogação.|Podem cortar a parte em que eles fingem reclamar.|Quer comparar os dois lados?
095 O senhor pediu pressa e depois outro ângulo. Em qual câmera mudou de convicção?|Na que me fez perceber que eu também erro.|A câmera não corrige má intenção.|Está acusando alguém?
097 Se ninguém aceitar o favoritismo, posso deixar o troféu na portaria?|Guarda com o porteiro. Quem ganhar busca.|Pode entregar agora que eles não dão trabalho.|Gravado. E se perder?
101 Precisa terceirizar a rivalidade ou vocês conseguem brigar sem assessor?|Prefiro resolver num campo com duas traves.|Tem gente ali que eu não cumprimento nem por contrato.|Ele tá chegando. Quer falar pessoalmente?
106 A conexão no aeroporto conta como descanso? Treinaram bola parada na esteira das malas?|A bola eu achei. Ainda procuro o sono.|Quem marcou a viagem devia ir no bagageiro.|Quem aprovou o roteiro?
107 O auxiliar trouxe calculadora e radinho. Qual dá uma notícia melhor?|O que tiver pilha até o fim.|A gente não precisa nem entrar pra ganhar.|E se a outra conta mudar?
113 A placa é pelos serviços prestados ou é pra devolver a chave do CT?|Enquanto abrir a porta eu entro.|O conselho não sabe nem trocar uma fechadura.|E se mudarem o segredo?
111 Qual parte o senhor se arrepende de ter ensinado ao antigo auxiliar?|A pedir aumento. Agora ele tá melhor que eu.|Ele não aprendeu foi nada.|Vai manter se ele ganhar?
115 Posso usar sua resposta de março? A minha pergunta também é a mesma.|Deixa eu conferir se em março eu tava certo.|O problema é que essa rádio não trabalha.|Posso dar o play ou o senhor dubla ao vivo?
116 A última pergunta tem patrocínio de pastilha pra garganta. Aceita mais uma ou rompe contrato?|Manda a pastilha primeiro.|Vocês já falaram besteira demais por hoje.|Isso vale pra emissora inteira?
`
type Copy = {
  id: string
  group: number
  ref: string
  ask: string
  answer: string
  risk: string
  insist: string
}
const entries = (lines: string, comic: boolean): Copy[] =>
  lines
    .trim()
    .split('\n')
    .map((line, i) => {
      const [first, answer, risk, insist] = line.split('|')
      const ref = first.split(' ')[0].padStart(3, '0')
      if (!insist || !answer || !risk) throw Error('Pauta incompleta ' + ref)
      return {
        id: comic ? 'S' + String(i + 1).padStart(2, '0') : ref,
        group: Math.floor(i / (comic ? 2 : 6)),
        ref,
        ask: first.slice(first.indexOf(' ') + 1),
        answer,
        risk,
        insist,
      }
    })
export const catalog = [...entries(script, false), ...entries(jokes, true)]
export const index = new Map(catalog.map((row) => [row.id, row]))
export function wording(
  id: string,
  vars: Record<string, string>,
  act: Action = 'taunt',
  safe: Action = 'explain',
  less = false,
) {
  const orig = index.get(id)!
  const row = less ? index.get(orig.ref)! : orig
  const fill = (x: string) => x.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '{' + k + '}')
  const alt = otherLines.get(row.id)!
  const group = orig.group
  const options: Option[] = [
    { line: fill(row.answer), act: safe, reply: fill(alt.follow) },
    { line: fill(row.risk), act, reply: fill(row.insist) },
    { line: fill(alt.line), act: 'refuse', reply: fill(row.insist) },
  ]
  return { question: fill(row.ask), options, group }
}
