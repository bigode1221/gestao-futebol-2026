// Terceira via e segunda réplica de cada pauta. O identificador é editorial,
// independente da ordem em que as escolhas aparecem na tela.
const alternatives = `
001 Eu quero rever o comportamento das duas linhas antes de explicar a troca.|A distância aumentou em que momento?
002 Vamos olhar o relógio da transmissão juntos.|Aos {b}, o que ainda dava pra consertar?
003 O próximo time sai no treino, não no placar eletrônico.|Ele precisa provar mais alguma coisa?
004 Vou deixar o goleiro contar qual foi a mais difícil.|O que o time deve a ele hoje?
005 A gente precisa ouvir quem ficou cercado na área.|Faltou alguém chegando por trás?
006 As conversas na roda dos pênaltis ficam na roda.|Alguém pediu pra mudar de posição?
007 Vou guardar o vídeo pra comissão. Eles também devem ter uma cópia.|Qual imagem daquela partida você apagaria?
008 Quero comparar a carga dos últimos cinco antes de mexer no preparo.|Quem ainda tinha fôlego pra sair com a bola?
009 Se eu explicar a marcação agora, facilito a vida dele no próximo encontro.|O problema foi no passe ou na disputa?
010 Vou esperar o próximo jogo fora antes de falar em fase.|O que dá pra repetir em casa?
011 A lembrança é minha. Hoje eu queria falar de quem entrou em campo.|Faltou dar alguma resposta à torcida daqui?
012 Essa resposta ele só recebe no apito inicial.|Qual dos dois teve que estudar mais?
013 A cobertura varia conforme o lado da bola. A combinação fica no treino.|E quem guarda a entrada da área?
014 Prefiro que o goleiro deles descubra junto com vocês.|Tem gente alta pra atacar o segundo?
015 Quem recebe de costas sabe quando esticar. Deixo essa decisão com ele.|Se o passe escapar, vai mudar a ordem?
016 As referências são internas. Posso falar do princípio depois do jogo.|O que acontece se dois saírem juntos?
017 Vou separar as batidas pressionadas das que saíram livres.|Que chance merecia um passe a mais?
018 Ele vai saber antes da imprensa.|Se estiver inteiro, falta o quê?
019 Posso ouvir o áudio desde o começo antes de aceitar esse nome?|Quem voltou pra cobrir na jogada seguinte?
020 O intervalo também é o momento de eles falarem sem câmera.|Alguém convenceu você a mudar o plano?
021 Quero que o capitão conte a parte dele, se quiser.|Você costuma ceder ao capitão no intervalo?
022 A comissão discutiu possibilidades. Os nomes ficam na sala.|O que o fez esperar pelo segundo tempo?
023 Antes de falar de desistência, toca o resto da frase.|A aproximação veio de qual setor?
024 A parte que vocês podem avaliar está no segundo tempo.|Que ajuste ficou mais visível na volta?
025 A conta é feita com ele, em particular.|Quem comunica ao atleta quando a contagem fica parada?
026 A decisão médica pertence ao jogador e ao clube.|Como distingue preservação de opção técnica?
027 Ele pode falar por si. Eu vou preservar a conversa.|Quem avisa se a condição mudar?
028 Uma negociação envolve mais gente do que esses dois nomes.|Houve espaço pra ele mudar de ideia?
029 A conversa com as lideranças é reservada.|E se o capitão discordar da solução?
030 Se ele quiser abrir os termos, vamos decidir juntos.|O compromisso continua de pé?
031 Vou responder à origem quando vocês identificarem a primeira publicação.|Se for uma fonte só, o relato perde valor?
032 Antes de comentar, preciso ver o arquivo sem a legenda.|Qual detalhe da imagem ajudaria a datar?
033 Não falo sobre pedidos feitos em particular.|O grupo pode discordar sem perder vaga?
034 Quero conferir se a correção chegou a quem ouviu a primeira versão.|Você aceita o mesmo espaço para a outra parte?
035 Sem número de camisa, não vou colocar nenhum dos dois nessa história.|Quem ficou de conferir o registro?
036 Primeiro vamos ouvir os envolvidos. Escalação é outra conversa.|Que critério separa disciplina de retaliação?
037 Quem estava na arquibancada não pode divulgar a lista de trabalho.|E o que a foto permite afirmar?
038 Pergunte à equipe de observação o que ela tem autorização pra divulgar.|Quantas visitas bastam para pedir um parecer?
039 Vou falar só de quem está no meu elenco.|Que característica procura sem citar nomes?
040 A análise chega primeiro a quem solicitou.|Um parecer favorável já libera uma conversa?
041 Quero comparar as funções antes de falar em disputa por vaga.|Um jogador da casa pode suprir essa função?
042 Não vou fazer avaliação pública de atleta de outro clube.|O que falta ver num segundo jogo?
043 O departamento de futebol divulga os passos autorizados.|Quem ainda precisa concordar pra fechar?
044 Não vou entrar em leilão pelo microfone.|Esse limite inclui os salários?
045 Prefiro guardar as alternativas até ouvir a diretoria.|Quem do elenco ganha espaço se não vier ninguém?
046 Vamos esperar o jurídico autorizar a apresentação.|Quem confirma a primeira data possível?
047 Ele merece treinar antes de carregar a cobrança de reforço.|Qual posição ficou mais disputada?
048 A primeira escalação dele depende do que mostrar no campo.|Qual parte da adaptação demora mais?
049 A versão dele pertence a ele.|Quem procurou quem depois da decisão?
050 Ele não precisa se justificar antes de cada dividida.|Qual comportamento tiraria a sua confiança?
051 Datas de contrato eu trato com o representante.|Já sabe como repor se a resposta for negativa?
052 Prefiro observar a volta antes de anunciar cortes.|O empréstimo serviu pra aprender qual função?
053 Deixei um recado particular pra ele.|Você treinaria o jogador de novo?
054 Até o dono da camisa merece um dia sem comparação.|O que esse nove faz diferente do anterior?
055 Antes de propor, quero ouvir quem não conseguiu entrar.|E se o conselho pedir uma alternativa mais barata?
056 Vou pedir a divulgação da ata antes de falar em nome dos conselheiros.|Quem ainda precisa autorizar o começo?
057 A prioridade depende do laudo e do orçamento disponível.|Qual problema o clube consegue adiar?
058 As datas de início e entrega cabem à engenharia.|Qual etapa precisa acontecer antes das máquinas?
059 O plano de formação vai ser discutido com o coordenador.|O que consegue oferecer sem gastar em prédio?
060 Quero ver o calendário das parcelas antes de escolher onde investir.|Qual compromisso vence antes da primeira parcela?
061 Esperem o comunicado de liberação antes de comprar ingresso.|Quantas etapas ainda faltam antes de abrir os portões?
062 A prestação de contas deve ser apresentada por quem contratou a obra.|Que mudança espera sentir no primeiro treino?
063 Vou avaliar a estrutura depois do primeiro uso.|O que o torcedor vai notar de imediato?
064 As comunicações internas estão registradas. Vou consultar as datas.|Quando recebeu o último cronograma?
065 Vou deixar a homenagem com o pessoal que entregou o projeto.|Tem alguém esquecido na lista?
066 Prefiro ouvir quem não conseguiu vir antes de explicar as ausências.|Faltou interesse ou faltou condição pra vir?
067 O preço merece uma discussão com quem compra o ingresso.|Qual setor serve de comparação?
068 Quero comparar os custos do jogo com o público antes de escolher.|O que a renda não mede nessa tarde?
069 A parte aberta será definida com a segurança e a comissão.|Até onde vai a parte pública do trabalho?
070 Eu escuto a arquibancada. A lista eu entrego no dia do jogo.|E se pedirem pra tirar quem você escolheu?
071 A bilheteria precisa ouvir os antigos sócios primeiro.|Qual foi o custo do acesso pra quem vai todo domingo?
072 Essa camisa tem uma história que cabe a cada torcedor contar.|O clube pretende homenagear quem saiu?
073 O conteúdo da conversa de hoje fica com a direção.|Qual é a cobrança mais urgente?
074 A meta é pública. A projeção interna fica entre nós.|Que resultado mudaria essa projeção?
075 Não vou discutir o prêmio de ninguém em público.|Dá pra separar motivação de remuneração?
076 É cedo pra dizer como a verba será distribuída.|Qual despesa vem antes da contratação?
077 Não discuto o salário de um atleta em função da idade.|Quem ajuda a formar o substituto?
078 Quero rever as contas com o financeiro antes de prometer campanha.|Uma venda mudaria a meta?
079 Prefiro aguardar a próxima avaliação física.|O que ele consegue fazer no treino de hoje?
080 Vou esperar o aval médico até pra discutir a convocação.|Se for liberado, aguenta o jogo todo?
081 A carga individual é reservada. O desenho pode continuar.|É possível descansar alguém sem perder o encaixe?
082 A convocação respeita o boletim que o clube autorizar.|Quando ele volta a disputar a posição?
083 O médico pode explicar o trabalho de prevenção.|O que mudou no processo de recuperação?
084 Sem autorização, não vou comentar o quadro de ninguém.|A família já foi informada da previsão?
085 Essa história merece ser contada por quem acompanhou a formação.|Ele ainda procura o primeiro treinador?
086 Quero ouvir a avaliação do garoto antes de chamar isso de oportunidade.|Que sequência seria justa?
087 Essa conversa começa com quem vai orientar o garoto.|O veterano pode recusar a tarefa?
088 A lista da próxima turma ainda precisa ser discutida.|Que critério pesa mais na promoção?
089 Antes de repetir a experiência, preciso ouvir como ele se sentiu.|Você muda a função ou o momento da entrada?
090 Quero vê-los em mais jogos antes de comparar com os titulares.|Quem procura quem primeiro com a bola?
091 Não vou julgar um lance hipotético.|Qual imagem define o critério pra você?
092 Preciso rever o momento em que o banco levantou.|Daria tempo de cancelar a troca?
093 A conversa sobre o cartão vai ser interna.|O banco percebeu o risco antes da falta?
094 Vamos consultar o registro da competição antes de falar em punição.|Quando ele está disponível de novo?
095 Quero ouvir a explicação da arbitragem antes de avaliar a revisão.|O que o segundo ângulo mostrou?
096 Prefiro avaliar o relatório completo quando sair.|O clube também pediria revisão se tivesse sido beneficiado?
097 Manda a entrevista sem o título e a gente conversa.|E se o elogio tiver virado provocação no corte?
098 Vou deixar a leitura da intenção com quem fez o elogio.|Ele está tirando a pressão do próprio elenco?
099 A resposta vem na primeira disputa do próximo encontro.|Qual erro dos dois lados você estudou mais?
100 Não vou fazer inventário do trabalho de outro treinador.|Que hábito encontrou pronto no vestiário?
101 Assuntos entre os dois bancos eu resolvo no túnel.|O cumprimento depende do resultado?
102 Minha história pessoal pode esperar o apito final.|O que você deve a quem esteve do outro lado?
103 Vamos conferir a classificação e o placar dos noventa separadamente.|O que teria evitado chegar às cobranças?
104 A lista fica guardada até a última conversa com o grupo.|E se alguém pedir pra sair da lista?
105 A escalação de cada competição será discutida no dia dela.|Que peso tem a viagem na decisão de rodar?
106 Vou passar a avaliação da viagem a quem organiza o roteiro.|Como recuperar uma sessão perdida na estrada?
107 A informação chega ao banco. Como vamos usar, fica com a comissão.|Quem tem autorização pra avisar o campo?
108 O regulamento define a divisão dos lugares. Vou aguardar o boletim.|O que se perde fora do estádio de costume?
109 Deixo a avaliação daquela campanha pra quem estava na direção.|Que decisão daquela época você evitaria hoje?
110 Contatos de trabalho ficam fora desta entrevista.|Seu elenco precisa de alguma garantia?
111 Vamos deixar que ele mostre a parte que é só dele.|O que ele ensinou a você?
112 Pra escolher uma, quero ouvir as gravações inteiras.|Quem mais sofreria se você repetisse aquela frase?
113 A equipe vai escolher quem fica no centro.|Quem ficou atrás da câmera o ano todo?
114 Os registros da construção vão durar mais que os contratos.|Você voltaria como convidado?
115 A nota tem uma assinatura. Eu respondo pelo que disser aqui.|Em que ponto sua leitura diverge?
116 Sem acordo de sigilo, eu encerro o assunto por aqui.|O que pode ser dito com o microfone ligado?
117 Prefiro ouvir a entrevista dele por inteiro primeiro.|Se a diferença permanecer, quem corrige?
118 Quero uma cópia antes de comentar esse documento.|Qual parte você consegue verificar agora?
119 Vou consultar o limite de público antes de convidar a família.|Quem garante o acesso dos menores?
120 Vou deixar a torcida escolher a frase que guardou.|E qual preferia que esquecessem?
`

const comicAlternatives = `
S01 Dá pra soltar a gravação sem o comentarista narrando de trás pra frente?|Se arrumar a ordem, ainda dá pra culpar a troca?
S02 Primeiro deixa o goleiro tomar banho. Ele vai querer votar também.|Se ele ganhar outra cama, cabe no ônibus?
S03 Prefiro rever o jogo sem a trilha de velório da emissora.|Pode deixar o som da torcida ou corta também?
S04 Vou conferir o que sumiu da gaveta quando voltar ao clube.|O lápis tem borracha ou as jogadas ficaram pra sempre?
S05 Guarda o microfone. A análise das finalizações vai ser no campo.|Se o gandula pedir teste, tem vaga no ataque?
S06 A instrução fica com o jogador. A senha, com meu sobrinho.|E quem entrega o pedido de desculpas ao lateral?
S07 Primeiro eu quero saber quem colocou a reunião na grade da rádio.|O assessor confirma que até o pedido de sigilo já vazou?
S08 Antes da entrevista com a porta eu quero ouvir o áudio.|Quanto da conversa dava pra entender lá de fora?
S09 Prefiro mostrar a ele a conta antes de aprovar a folha de ponto.|O editor vai cortar o aquecimento do anúncio?
S10 Meu assessor vai consultar a agenda de quem quer trabalhar.|Podemos registrar em ata que o senhor quer jogar bola?
S11 Quando acharem a primeira fonte me chamem de novo.|A gente pode publicar em primeira mão que não tem primeira mão?
S12 Quero conferir a correção antes de discutir o eletrodoméstico.|Se dobrar a duração, já passa do anúncio do patrocinador?
S13 O vendedor autorizou a divulgação do preço? O atleta não.|Se a foto não mostra o alvo, por que a torcida já montou a escalação?
S14 O cardápio do olheiro também é confidencial.|Dá pra liberar ao menos a nota fiscal?
S15 Vou esperar o correspondente pousar antes de dar outra notícia.|Quem vai pagar o excesso de bagagem das versões?
S16 Antes de responder, preciso descobrir qual ultimato está valendo.|Qual conta ainda não fecha nessa proposta?
S17 As homenagens ficam com o cerimonial. A escalação fica comigo.|Já existe data para a despedida das despedidas?
S18 A entrega da chave é com o roupeiro. A vaga ainda vamos discutir.|O clube vai apresentar de novo a comissão que já estava aqui?
S19 A maquete está pronta pra entrevista. O projeto precisa de parecer.|O conselho vota na obra ou só no tamanho da placa?
S20 Vou perguntar ao conselho quem ficou com a urna.|Posso anotar pelo menos que o torcedor será ouvido?
S21 O único lugar confirmado é o dela. A data oficial vem com a vistoria.|E o presidente pode esperar sentado onde?
S22 O laudo da drenagem sai antes da escala de salva-vidas.|O responsável pela obra trouxe galocha?
S23 Antes de fazer graça, quero ver a conta de quem veio em família.|Quantos ingressos cabem no orçamento de uma família?
S24 A doação precisa da autorização do dono do ingresso.|O museu vai cobrar entrada dele também?
S25 Vou ler a nota do clube quando acordar.|Deixa a diretoria cair na caixa postal?
S26 O cardápio eu não escolho. O orçamento preciso conferir.|O bandejão está dentro da meta de redução?
S27 O boletim sai quando o médico assinar. A previsão do tempo eu passo.|Tem avaliação marcada ou só coletiva marcada?
S28 Vou deixar o elenco dormir antes de discutir a utilidade da reunião.|A comissão também pode se formar por ausência?
S29 A conversa com a família dele vem antes da piada.|Vai rever o tempo que oferece aos meninos?
S30 Essa entrevista merece o treinador da base aqui na mesa.|Dá pra reservar um pedaço da placa pra ele?
S31 Primeiro vamos saber se o compacto dos erros cabe no intervalo.|A emissora pode incluir as suas decisões?
S32 Quero o parecer da arbitragem antes de votar no equipamento.|Quem revê a escolha da imagem que o público vê?
S33 O porteiro tem outro trabalho. Pergunte depois do apito.|Se empatar, quem busca o troféu?
S34 Eu ainda não li o contrato do assessor de brigas.|O outro banco sabe que a coletiva acabou?
S35 Vou procurar a mala com a programação dos treinos.|Perdeu mais horas no aeroporto ou no gramado?
S36 Deixa o auxiliar conferir as contas antes de ligar o rádio.|Quem avisa o banco quando muda o outro placar?
S37 Vou olhar o verso da placa antes de agradecer.|A chave ainda abre a sala da diretoria?
S38 O conteúdo das aulas fica entre quem estava na comissão.|Hoje você pagaria o aumento?
S39 Quero conferir a data no arquivo antes de autorizar a reprise.|E se o jogo mudou mas o discurso continua igual?
S40 Eu respondo depois de ler as letras miúdas da pastilha.|Se aceitar, a emissora ganha direito à prorrogação?
`
export const otherLines = new Map(
  (alternatives + comicAlternatives)
    .trim()
    .split(/\n+/)
    .map((text) => {
      const [id, ...words] = text.split(' ')
      const [line, follow] = words.join(' ').split('|')
      if (!line || !follow) throw Error('Réplica incompleta ' + id)
      return [id, { line, follow }] as const
    }),
)
