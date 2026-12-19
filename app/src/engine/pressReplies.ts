import type {PressConferenceItem,PressTone} from './types';
import {pressHash,type PressTopic} from './pressBank';

// Mesma numeração das perguntas em pressBank. A resposta vem antes do comentário do técnico.
const replies:Record<PressTopic,string[]>={
  geral:[
    'Guardem um pouco de voz pro segundo tempo.',
    'Intensidade pra roubar, paciência pra escolher o passe.',
    'Quero a gente com a bola no campo deles.',
    'A pressão diminui na hora em que a bola começa a rodar.',
    'No primeiro minuto já quero ver quem vai chegar na segunda bola.',
    'A saída é nossa. A altura da marcação depende deles.',
    'Ensaiamos uma jogada de escanteio até o roupeiro decorar.',
    'Dessa vez os reservas imitaram a saída deles no treino.',
    'Quero ouvir os onze se ajudando depois do primeiro erro.',
    'Quem perder a bola vai ser o primeiro a correr atrás.',
    'Repara na distância entre a defesa e o ataque quando a gente perde a bola.',
    'Já vi perna descansada tremer na marca do pênalti. A cabeça conta muito.',
    'Se eles saírem livres duas vezes pelo mesmo lado, eu mexo.',
    'Sim. No vídeo deu pra ver quem eles deixam livre no segundo pau.',
    'Cabeça fria e o pé firme. Cartão por reclamação me tira do sério.',
    'Faz. Tem hora que o capitão me economiza uma substituição.',
    'Que dê trabalho pro lateral que já correu uma hora.',
    'Vaga se disputa toda terça também.',
    'Enquanto eu falo com o time, meu auxiliar já revê o lance.',
    'Um grito de “costas!” na hora certa salva um gol.',
    'Quando o jogo acelerar demais, a bola precisa passar pelo nosso volante.',
    'Hoje eu aceito um gol de canela. Amanhã a gente revê o jogo inteiro.',
    'Se a bola começar a queimar, aproxima e troca três passes curtos.',
    'A perna de quem sair do banco e uma bola parada bem batida.',
    'Repetir a intensidade de domingo numa quarta à noite.',
    'Quero duas linhas juntas e uma saída pronta pra quando roubarmos.',
    'Vamos tentar tomar conta do meio logo de saída.',
    'Quero ver o ponta voltando pra cobrir o lateral sem eu precisar berrar.',
    'Tenho outra saída treinada com dois volantes. Dá pra mudar sem trocar ninguém.',
    'Ninguém precisa resolver o campeonato no primeiro chute.',
  ],
  casa:['Em casa a cobrança chega até no elevador.','Quero que a torcida empurre o time sem a gente atropelar o último passe.','Prometo gente na área quando a bola chegar na ponta.','Se vier vaia, o capitão já sabe como juntar o time.'],
  fora:['Já treinamos os sinais pra quando ninguém conseguir se ouvir.','Dá pra surpreender nas costas dos laterais.','Os primeiros dez minutos são pra fazer a arquibancada sentar.','Depende. Se estivermos na cara do gol aos 90, vou querer os três.'],
  classico:['A dividida acaba no apito. A próxima bola já tá rolando.','Muda até o humor do porteiro na segunda. Claro que pesa.','Sei quanto vale chegar no trabalho de camisa depois de ganhar esse jogo.','Favoritismo eu deixo pra mesa de debate.','Só o capitão vai falar com o juiz. Já avisei até o banco.','Ganhar esse jogo compra uma semana de paz na cidade.'],
  embalo:['Hoje o vídeo começou pelos erros da vitória.','Quem relaxar vai enxergar o jogo do meu lado.','A sequência dá confiança. O placar de hoje começa zerado.','Tem gente no banco louca pra pegar a vaga. Isso ajuda.'],
  crise:['Eu também cobraria se tivesse pago ingresso pra ver aquilo.','A cobrança é de porta fechada. Aqui fora respondo eu.','Dá pra reagir hoje, começando por parar de dar gol de presente.','A primeira mudança vai ser na marcação depois que perdemos a bola.','Primeiro a gente precisa voltar a ganhar as divididas.','Sim. Fui eu que pedi a palavra no vestiário depois da derrota.'],
  metas:['A diretoria tem a projeção de pontos. Eu tenho a escalação de hoje.','Ainda dá, mas já gastamos parte da margem de erro.','A gente divide a tabela em blocos de cinco jogos.','Eu passo a meta em pontos pro elenco e deixo a calculadora no escritório.','É uma chance de chegar na próxima rodada sem depender de ninguém.'],
  copa:['Mata-mata exige coragem pra atacar e juízo pra voltar.','Treinamos até a caminhada do meio-campo até a marca.','Se a coletiva valesse vaga eu tinha trazido meus melhores batedores.','Quero experiência pra escolher a hora e coragem pra chutar.','Quem entrar pensando na eliminação vai tocar tudo pra trás.'],
  destaque:['Se dois marcarem ele, sobra alguém. É esse passe que eu quero.','Já falei pra ele aproveitar a fase e desligar as notificações.','Ele puxou mais três pro treino de finalização ontem.','Ajuda, desde que a bola continue passando pelo resto do time.'],
  base:['Tem garoto pedindo passagem em todo treino.','Dou minutos ao garoto com um veterano do lado.','A base treina perto do principal por um motivo.','Confio. Idade não ganha dividida.'],
  desfalques:['O substituto treinou a semana com a linha titular.','O banco já sabia que a chance podia aparecer.','Muda uma função. A cobertura continua igual.','Que façam o próprio jogo, sem tentar imitar quem ficou fora.'],
  var:['Pedi pra correr atrás da bola enquanto o árbitro não apitar.','O vídeo do lance ficou na minha sala. O treino foi de futebol.','Eu cuido da reclamação. Eles cuidam do rebote.','Já perdemos gente demais por conversar com o juiz.'],
  tatica:['A linha sobe quando o homem da bola estiver pressionado.','Se aparecer espaço no primeiro passe, vamos acelerar.','Os três mais perto apertam e o resto fecha o meio.','Quando um lateral subir, o outro fica junto dos zagueiros.','Mudar quem acompanha o volante deles pode resolver mais que trocar o esquema.'],
  titulo:['A liderança pesa menos quando a bola tá no pé.','Pode sonhar. Eu mesmo já dei uma espiada na tabela.','Vou rodar quem precisar de descanso, mesmo lá em cima.'],
  z4:['A primeira meta é sair do intervalo sem ter dado presente.','Hoje até lateral perto da área vale uma jogada ensaiada.','Vamos começar ganhando uma segunda bola, depois outra.'],
  reforcos:['Cada novato tá treinando com um veterano do setor.','Quem entender a cobertura já pode jogar.','O treino ficou bem mais animado depois que chegaram.'],
  financas:['Antes de pedir contratação eu olho quem tá no Sub-20.','Com o campo novo dá pra repetir jogada sem desviar de buraco.','A mensalidade do sócio também paga a viagem da base.','Salário em dia deixa a conversa no vestiário bem mais curta.'],
};

// Contrapontos para que as quatro opções não repitam a mesma frase de abertura.
const angles:Record<PressTopic,[string,string,string]>={
  geral:['Fizemos o ensaio ontem e eu gostei do que vi.','A gente teve pouco tempo pra acertar os detalhes.','Eu pedi isso no treino e assumo o risco.'],
  casa:['O primeiro chute tem que ser nosso.','Em casa a ansiedade pode jogar contra.','Não quero ouvir vaia pro garoto na primeira bola errada.'],
  fora:['Adoro quando o estádio inteiro fica quieto depois de um gol nosso.','Um erro na saída e o estádio inteiro cresce.','Se a torcida deles quiser pegar no pé de alguém, eu fico de pé na área técnica.'],
  classico:['Eu quero ver nossa camisa na rua amanhã.','Clássico se perde num segundo de distração.','Se alguém tem que aguentar provocação, deixa comigo.'],
  embalo:['Dá pra esticar essa sequência.','A gente também teve sorte em alguns lances.','A sequência é do grupo, inclusive de quem mal aparece na foto.'],
  crise:['Eu sei como tirar esse time do buraco.','Eu também errei e já falei isso na frente do grupo.','Quem escolheu o esquema que deu errado tem nome e tá sentado aqui.'],
  metas:['Tem ponto aí que a gente vai buscar fora de casa.','A projeção ainda depende de muita coisa.','A meta foi acertada comigo. Não vou jogar isso no colo do elenco.'],
  copa:['Já sei até quem bate o quinto.','No mata-mata, cinco minutos ruins podem custar o ano.','Até a ordem dos pênaltis passa por mim.'],
  destaque:['Quando um cresce assim, abre espaço pros outros.','A fase é boa, mas ainda dá pra melhorar a tomada de decisão.','Não vou transformar um cara em salvador da pátria.'],
  base:['Tem garoto aqui que já joga como veterano.','Um bom treino não basta pra pular etapas.','Se o menino errar, olha pra mim antes de olhar pra ele.'],
  desfalques:['O reserva tá me dando uma bela dor de cabeça pro próximo jogo.','Perdemos entrosamento, isso é inegável.','Não vou exigir que um jogador faça o trabalho de dois.'],
  var:['Vamos tentar ganhar com margem até pra revisão.','Eu vi o replay cinco vezes e ainda tenho dúvida.','Reclamar no microfone é comigo. Quero os onze em campo.'],
  tatica:['A gente achou um espaço ali que dá pra explorar.','Se eles mudarem a saída, vamos ter que ler rápido.','Se sobrar espaço entre as linhas, é ajuste meu.'],
  titulo:['Se deixarem a gente encostar, vamos buscar a ponta.','Ainda tem muito confronto direto pela frente.','Deixa a conta do título comigo. O elenco só precisa pensar em hoje.'],
  z4:['Esse time tem bola pra sair dali.','A tabela tá feia e ninguém aqui fechou os olhos.','Tem família ouvindo cobrança até no mercado. Isso precisa parar.'],
  reforcos:['O nível do coletivo já subiu.','Ainda tem gente aprendendo o nome do companheiro.','Não vou pendurar o preço da contratação no pescoço de ninguém.'],
  financas:['Dá pra competir gastando melhor.','Eu também tenho que respeitar o caixa.','O jogador não tem que explicar o balanço do clube.'],
};
const finishes:Record<PressTone,string[]>={
  confiante:['Hoje vou cobrar vitória.','Pode anotar, vamos pra cima.','Esse é um jogo que a gente sabe ganhar.','Eu apostaria nesse grupo de olhos fechados.','Se fizer um, vou pedir o segundo.','Já avisei que quero a festa no nosso vestiário.'],
  humilde:['Ainda erramos isso mais do que eu gostaria.','No treino saiu. Vamos ver sob pressão.','Também tem um bom treinador do outro lado.','Pra dar certo, vai precisar dos onze.','Se eu ler o jogo errado, corrijo cedo.','Tenho muito respeito pelo que eles fazem com a bola.'],
  blindar:['Se der errado, a conta é minha.','Quem escolheu o time fui eu.','Podem cobrar de mim depois.','Nome de jogador eu não vou entregar pra virar manchete.','O resto fica entre nós no vestiário.','Deixa a molecada jogar em paz.'],
  provocar:['Se o rival quiser, mando o vídeo depois.','A prancheta deles deve estar pegando fogo agora.','O ônibus deles cabe inteiro na pequena área?','Já vi que do outro lado a entrevista é o ponto forte.','Se eles correrem tanto quanto falam, vai ser um jogaço.','Avisa o goleiro deles pra levar uma segunda luva.'],
};
const outbursts:Partial<Record<PressTopic,string>>={
  var:'Porra, se é pra desenhar linha torta eu trago meu sobrinho!',
  classico:'Favorito é o caralho. Manda esse recado pra eles!',
  crise:'Já me demitiram três vezes na rádio essa semana, porra!',
  financas:'Quer craque de graça? Tenta a porra do amigo secreto!',
  base:'Depois que o garoto estourar não vem dizer que sempre acreditou, caralho!',
  tatica:'E a escalação eu enfio onde? Tá aqui a porra da pista!',
  copa:'Quem gosta de morrer na praia que compre a porra de um guarda-sol!',
  desfalques:'Quer que eu escale quem, porra? O fisioterapeuta?',
};

export function pressReply(pc:PressConferenceItem,tone:PressTone,rude=false){
  const topic=pc.topic??'geral';
  const index=Number(pc.questionId?.split('-').pop())-1;
  const lead=replies[topic]?.[index]??'Eu entendo a cobrança.';
  const seed=pressHash(pc.id+pc.question+tone);
  const endings=rude?['Bota essa porra na capa amanhã!', 'Pra quem disse que eu ia amarelar, tá aqui a resposta, caralho!', 'A câmera tá pegando? Então aproxima essa merda!']:finishes[tone];
  const ending=(rude&&outbursts[topic])||endings[seed%endings.length];
  if(rude||tone==='provocar')return lead+' '+ending;
  const column=tone==='confiante'?0:tone==='humilde'?1:2;
  const angle=(angles[topic]??angles.geral)[column];
  return (index+column)%2===0?angle+' '+lead:lead+' '+ending;
}
