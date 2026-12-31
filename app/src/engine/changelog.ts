/** Histórico de releases distribuído dentro do APK e do bundle web.
 * Regra: acrescentar novas entradas no início, nunca apagar/editar as versões publicadas.
 * Não armazena dados de carreira, não depende de servidor, nem de localStorage.
 */
export type ReleaseNote={version:string;date:string;title:string;changes:readonly string[]};
export const CHANGELOG:readonly ReleaseNote[] = [
  {version:'0.44.0',date:'2026-12-31',title:'Passes, defesas e carreiras',changes:[
    'O jogador abre o corpo para devolver a bola e usa a perna para alcançar o passe. Uma bola fora do alcance segue o próprio caminho.',
    'Carrinhos, dribles e finalizações ganham mais tempo na câmera 3D. O goleiro acompanha o chute de frente.',
    'Em Meus saves, guarde até 10 carreiras neste navegador e use 10 slots manuais por carreira. A importação aceita arquivos JSON de até 64 MB.'
  ]},
  {version:'0.43.0',date:'2026-12-31',title:'O pé certo para cada lance',changes:[
    'Canhotos, destros e ambidestros escolhem a perna conforme o ângulo, a pressão e o apoio. No drible, atacar o lado do pé forte do zagueiro pode funcionar se ele estiver apoiado nessa perna.',
    'Na prancheta, peça a diagonal ou a linha de fundo. Na marcação, induza o rival a usar o pé menos hábil. Escolha cobradores e curvas de escanteio por lado.',
    'Treine o outro pé, filtre atletas no mercado e abra Desempenho por pé nas estatísticas da partida ou no relatório tático.'
  ]},
  {version:'0.42.0',date:'2026-12-31',title:'Chuva e novos movimentos no 3D',changes:[
    'A Vista próxima acompanha os passes com mais suavidade. Os jogadores amortecem a bola no domínio e ganharam novas animações de drible, desarme e finalização.',
    'A chuva aparece no 3D. O gramado molhado desacelera a bola e aumenta o risco de lesões.',
    'Use Tela limpa para acompanhar a partida em tela cheia. O árbitro se posiciona melhor e mostra o cartão ao infrator.',
    'Os atacantes priorizam chances claras na área. Agora é possível abrir o treino à imprensa para cumprir promessas.'
  ]},
  {version:'0.41.0',date:'2026-12-31',title:'Do primeiro toque à finalização',changes:[
    'O time troca de lado no intervalo. No 3D, acompanhe o árbitro, a barreira e o sinal para cobrar. Acelerar preparo encurta a espera na tela.',
    'A bola perde velocidade depois de um passe errado. Para ver a saída longa do goleiro, escolha Transição → Reposição do Goleiro → Ligação Direta / Pivô.',
    'O passador considera se o companheiro consegue escapar da marcação. O portador aproveita o espaço para avançar e prioriza o chute em chances claras.',
    'Compare passes por posse e finalizações por oportunidade nas estatísticas ao vivo e no relatório tático. No pós-jogo, veja também as conduções por setor.'
  ]},
  {version:'0.40.0',date:'2026-12-30',title:'O jogo visto do banco',changes:[
    'A velocidade Técnico abre tempo para ler uma saída pressionada, uma chance na área e um fim de jogo apertado. Você pode mudar o ritmo no rodapé.',
    'Escolha a tarefa de cada jogador na prancheta. O auxiliar acompanha perdas e escapes quando o rival fecha um lado da saída.',
    'O rival estuda jogos anteriores e pode ter visto o treino. Uma mudança particular de plano pode surpreendê-lo.',
    'As trocas aguardam a parada e podem ser agrupadas. O relógio inclui acréscimos e o relatório considera os períodos em campo.'
  ]},
  {version:'0.39.0',date:'2026-12-28',title:'A cadeira vazia',changes:[
    'Faltar a uma coletiva oficial sem delegar aumenta a pressão. Torcida e diretoria podem cobrar explicações e o presidente pode convocar uma reunião de emergência. Cada partida gera no máximo uma cobrança por ausência.',
    'A agenda mostra quais entrevistas são opcionais e avisa antes de deixar vencer um compromisso. Use Delegar para enviar o auxiliar. Conclua as coletivas para recuperar a confiança da imprensa.',
    'Ao voltar, confira em Consultar → Presenças quais jogos ficaram sem representante. Conteste versões erradas, responda às provocações e cumpra o que prometer diante das câmeras.'
  ]},
  {version:'0.38.0',date:'2026-12-28',title:'Coletivas na visão do técnico',changes:[
    'Em Social → Coletivas, veja a sala pelos olhos do técnico. Cada um dos 24 repórteres tem seu próprio visual e aparece no centro quando faz uma pergunta.',
    'Confira o placar, consulte a súmula e escolha sua resposta. Antes de confirmar a fala, você pode trocar a opção ou pedir a fonte ao repórter.',
    'Em Ensaiar, escolha uma história e toque em Ensaiar na sala para testar a entrevista sem afetar a carreira.'
  ]},
  {version:'0.37.0',date:'2026-12-28',title:'Arbitragem, imprensa e torcida em 3D',changes:[
    'O juiz e os bandeirinhas correm de frente para a direção em que se deslocam. O juiz para diante do jogador para mostrar o cartão.',
    'Árbitros, repórteres, fotógrafos, operadores de câmera e torcedores ganharam o mesmo estilo de recorte dos jogadores.',
    'Nas arquibancadas, a torcida aplaude, levanta os braços e exibe cachecóis nas cores dos clubes.'
  ]},
  {version:'0.36.0',date:'2026-12-28',title:'Jogadores em estilo de recorte no 3D',changes:[
    'No ao vivo e nos replays, os jogadores ganharam cabeças grandes, expressões e uniformes com número na frente e nas costas.',
    'A passada muda entre caminhada, trote e corrida. Braços, tronco e cabeça acompanham o ritmo e a direção da jogada.',
    'Confira os novos movimentos de chute, cabeçada, carrinho, desarme em pé, defesa e reposição, além das reações e comemorações.'
  ]},
  {version:'0.35.0',date:'2026-12-28',title:'O estádio do clube no Ao Vivo 3D',changes:[
    'Em Ver em 3D, veja as arquibancadas, a cobertura, o gramado e as melhorias do estádio do mandante com o visual da Infraestrutura.',
    'Escolha Auto HD, 4K em aparelhos compatíveis ou Leve na transmissão e nos replays. A Vista geral enquadra o campo e as arquibancadas.',
    'Nas câmeras distantes, o realce da bola mantém o lance visível.'
  ]},
  {version:'0.34.0',date:'2026-12-28',title:'O complexo do clube em 3D',changes:[
    'Em Clube → Infraestrutura, visite o estádio, os campos de treino e as instalações do clube com novas coberturas, jardins, sombras e reflexos.',
    'Escolha uma arquibancada e toque em Ver evolução para conferir os novos lugares em destaque antes de aprovar a obra.',
    'Use a câmera para esconder os menus. Toque na imagem para voltar. A opção 4K aumenta a resolução em aparelhos compatíveis.'
  ]},
  {version:'0.33.0',date:'2026-12-28',title:'A sala de imprensa',changes:[
    'Em Social → Coletivas, confira a súmula, responda às réplicas e acompanhe promessas, manchetes e pedidos de retratação. Cada repórter tem sua especialidade.',
    'Fale com o elenco no intervalo. Uma conversa pode ficar no vestiário, render um relato ou vazar pela metade.',
    'Olheiros, contatos de mercado e projetos de obra entram na pauta conforme as fontes disponíveis. Você pode pedir um parecer ao conselho antes de gastar.',
    'Experimente seis histórias satíricas em Ensaiar, sem afetar a carreira. Em Ajustes, escolha o ritmo, amplie o texto ou reduza a sátira.'
  ]},
  {version:'0.32.0',date:'2026-12-23',title:'Finalizações na área',changes:[
    'Com a bola dominada e caminho livre, o atacante busca o gol. O motor compara os dois cantos e o centro com o tempo de chegada dos defensores.',
    'Um companheiro livre em melhor posição pode receber o passe. Na saída do goleiro, o atacante pode adiantar a batida ou tentar o drible. Os apoios procuram o segundo pau, a marca do pênalti e o rebote.',
    'Na partida 3D e no replay, o jogador usa a perna escolhida para armar o chute, firma o pé de apoio e gira o corpo ao bater na bola.',
    'Os cantos e o som ambiente da torcida ficam desligados por enquanto. Os apitos continuam com volume ajustável no menu Som.'
  ]},
  {version:'0.31.0',date:'2026-12-23',title:'Mais movimento na partida 3D',changes:[
    'Cada jogador alterna entre caminhada, trote e corrida conforme a velocidade. A passada, os braços e a inclinação do corpo acompanham a aceleração.',
    'O gramado ganhou textura, faixas de corte e marcas de desgaste. As sombras acompanham os jogadores, a bola e a luz do estádio.',
    'A rede se deforma no ponto em que a bola bate e balança conforme a força da finalização.',
    'A câmera mostra mais detalhes dos atletas e da torcida de perto. O motor reaproveita os modelos e evita desenhar setores fora da tela.'
  ]},
  {version:'0.30.0',date:'2026-12-23',title:'Carreira completa e partida 3D',changes:[
    'Voltam o Jornal da Bola, a Caixa de entrada, o Diário, os Bastidores e os recursos de carreira até a versão 0.29.0.',
    'O estádio volta a ter fotógrafos, cabines, bandeirinhas e sombras. Campo, atletas e bola usam a mesma escala.',
    'Novas reações nas finalizações, defesas, rebotes, trave e rede. Cantos, apitos e cartões acompanham os lances.',
    'Transferências com observação e até três ofertas, orçamento com previsão, marcação individual e entrosamento.'
  ]},
  {version:'0.29.0',date:'2026-12-20',title:'Bola de pé em pé',changes:[
    'O time solta a bola mais cedo e busca apoios curtos. No ataque, o domínio e a pressão influenciam o passe rápido.',
    'Os atacantes começam a diagonal mais cedo e podem errar o tempo da arrancada.',
    'A distância pesa na mira do chute. A defesa do goleiro leva em conta o ângulo, o posicionamento e o tempo de reação.',
    'Desarmes e finalizações foram ajustados com base nas médias do Brasileirão de 2026.'
  ]},
  {version:'0.28.0',date:'2026-12-20',title:'Entre as linhas',changes:[
    'A defesa sobe com a bola. Quando um zagueiro sai para pressionar, o companheiro cobre o centro.',
    'O pivô disputa espaço com o marcador, o falso 9 recua e os mais rápidos atacam as costas da zaga em diagonal.',
    'Na área, o jogador procura o chute ou o passe para quem chega livre. Sem ângulo, pode rolar para trás.',
    'Os atacantes ajustam a corrida pela linha de impedimento. Vale a posição no toque, inclusive em rebotes de defesa.'
  ]},
  {version:'0.27.0',date:'2026-12-20',title:'Da saída de bola à final',changes:[
    'Menos desarmes seguidos, passes mais seguros no campo de defesa e rivais à distância nas cobranças.',
    'Ritmo mais natural, bola em escala no 3D e goleiros com as duas luvas na bola.',
    'A Copa Nacional reúne 126 times em nove fases. A Série A entra na quinta fase. A final é em jogo único.',
    'Coletivas e reuniões com diálogo sobre a cena. Propostas no mercado com rolagem em telas menores.'
  ]},
  {version:'0.26.0',date:'2026-12-20',title:'Da redação ao gramado',changes:[
    'O Jornal da Bola ganhou uma capa com escudos, placares, calendário, mercado e as tabelas das divisões.',
    'Em Social, a Caixa de entrada guarda pedidos, respostas, relatórios, propostas e coletivas por data. Busque por assunto ou remetente.',
    'No campo 2D, toque nas camisas da sua equipe para acompanhar notas, fôlego, cartões e desempenho dos atletas.',
    'Os jogadores recuperam mais energia entre jogos. Minutos, descanso, idade e resistência agora pesam na recuperação e no risco de lesão.'
  ]},
  {version:'0.25.0',date:'2026-12-20',title:'Bola no alto',changes:[
    'A bola mantém o tamanho de forma contínua na transmissão 3D. A sombra e o rastro ajudam a acompanhar cruzamentos e escanteios.',
    'Os atletas saltam para cabecear e os goleiros podem repor com a mão após segurar a bola. Os replays preservam os movimentos.',
    'Novos detalhes nos uniformes, luvas e arquibancadas. Técnicos, repórteres e fotógrafos acompanham o jogo de perto.'
  ]},
  {version:'0.24.0',date:'2026-12-20',title:'Da rua à arquibancada',changes:[
    'A cidade reage à campanha. No reencontro com o antigo dono da camisa, a torcida lembra a despedida e responde ao sucessor.',
    'Em Mais na partida ao vivo, ajuste o som do estádio. No relatório, toque nas perdas, inversões e finalizações para rever os lances.',
    'O capitão pode ajudar a resolver disputas. Repórteres retomam declarações públicas e cada diretoria valoriza uma tradição.',
    'Compras para a próxima janela, teto único de viagem e obras no Diário. Novos critérios para a base, setor popular e finais no Museu.',
    'Partidas de outros clubes agora consideram impedimentos e a qualidade dos chutes de longe. Defensores têm mais cautela dentro da área.'
  ]},
  {version:'0.23.0',date:'2026-12-20',title:'A vida do clube',changes:[
    'Em Início, abra Bastidores para combinar minutos, mediar conflitos, receber a torcida, acompanhar gerações e rever o filme da temporada.',
    'O Jornal da Bola cobre disputas, outras divisões, transferências e coletivas. O histórico registra os encontros entre jogadores e técnicos.',
    'Propostas com valor por data, preço mínimo, proteção de atletas e parceria entre clubes para empréstimos. O auxiliar pode cuidar do rodízio e das viagens.',
    'O relatório ao vivo permite rever lances táticos e acionar o olheiro. Quatro cenas novas mostram a premiação, a aposentadoria, o vestiário e os reencontros.'
  ]},
  {version:'0.22.0',date:'2026-12-19',title:'Diário da carreira e bastidores do clube',changes:[
    'O Diário reúne partidas, promessas e cenas por clube e data. Marque favoritas e reveja escolhas sem repetir seus efeitos.',
    'A página inicial aponta propostas, riscos e pendências do elenco. A agenda mostra saídas e visitas ao CT, e a preparação relembra promessas antes de escalar.',
    'Galeria com 40 cenas, busca e sequência opcional. Controles de pausa, reinício, legendas, volume e redução de clarões.',
    'A despedida leva em conta partidas continentais. A comemoração da Copa usa o resultado da final e o hotel respeita o caixa livre.'
  ]},
  {version:'0.21.0',date:'2026-12-19',title:'Consequências no campo e Mundo ampliado (Etapas 4 e 5)',changes:[
    'Análise inteligente de adversários (observações vs hipóteses, leitura rival de padrões repetidos, estudo de pênaltis pelo goleiro) e ensaios pré-jogo com tradeoffs ligados diretamente ao motor da partida.',
    'Ordens táticas ao vivo de 10 minutos com comparativo antes/depois no relatório pós-jogo e sessões extras de especialistas no CT com controle de carga.',
    'Mentoria expandida para até 3 grupos simultâneos, papel de Mentor Veterano, linhagens de gerações, ordem de capitães em campo e mentoria ativa nos clubes da IA.',
    'Torcida por setor ligada às arquibancadas, cálculo real de retorno (ROI) de obras, setor ocioso para popular, mosaico incompleto e financiamento de obra via treino de portões abertos.',
    'Memória completa da carreira: passagens, tags de reputação, Museu de Taças e Finais com destino dos elencos, rivalidades dinâmicas, projetos pessoais, Rever uma Escolha e Histórias Fixadas.',
    'Mundo ampliado: pirâmide nacional com Série A, B e C (60 clubes com acesso e rebaixamento 4×4), Libertadores Continental e Sul-Continental integradas ao calendário, mercado internacional com 35 clubes estrangeiros e cláusulas de mais-valia na revenda.',
    'Equilíbrio financeiro de longo prazo com premiação por mérito, diretrizes financeiras da IA, gerações da base, Centro de Excelência, ex-atletas virando comissão técnica e compactação de saves para celulares.',
  ]},
  {version:'0.20.1',date:'2026-12-19',title:'Cenas da carreira',changes:[
    'Novas cenas de hotel, assinatura e despedida. Cenários, personagens e legendas renovados nas cenas do técnico.',
  ]},
  {version:'0.17.8',date:'2026-12-15',title:'Transmissão de TV',changes:[
    'A câmera padrão do Ao Vivo 3D acompanha a bola e aproxima a imagem perto das duas áreas. As outras três câmeras continuam disponíveis no seletor.',
  ]},
  {version:'0.17.7',date:'2026-12-15',title:'Escala do campo 3D',changes:[
    'Jogadores e bola proporcionais ao gramado de 105 × 68 m. Ajustes de espaçamento evitam que os corpos se sobreponham nas disputas.',
  ]},
  {version:'0.17.6',date:'2026-12-15',title:'Jogadores e comemorações em 3D',changes:[
    'Novos uniformes, corrida e chute. Após um gol, o artilheiro corre com os companheiros para a torcida antes do replay.',
    'O jogador com a bola fica identificado só pelo número acima da cabeça.',
  ]},
  {version:'0.17.5',date:'2026-12-15',title:'Torcida em movimento',changes:[
    'No Ao Vivo 3D, as torcidas agitam bandeiras e exibem faixas. Quando sai gol, a torcida de quem marcou pula e levanta os cachecóis.',
  ]},
  {version:'0.17.4',date:'2026-12-15',title:'Estádio em anel',changes:[
    'Os cantos curvos ligam os quatro setores. A cobertura cresce com o nível do estádio e as obras do clube.',
  ]},
  {version:'0.17.3',date:'2026-12-15',title:'Novo ambiente 3D',changes:[
    'Campus com prédios distintos, jardins, quadras, parque e lago. Casas, torres e vegetação variam por clube.',
    'Arena com arquibancadas conforme a lotação, gramado com textura, sombras e luzes noturnas.',
  ]},
  {version:'0.17.2',date:'2026-12-15',title:'Meus saves',changes:[
    'Continue a carreira pelo menu inicial. Em Meus saves, escolha um clube pelo escudo ou restaure um ponto anterior.',
  ]},
  {version:'0.17.1',date:'2026-12-15',title:'Coletivas sem filtro',changes:[
    'Respostas por pergunta, ironia e a opção Sem filtro. A fala escolhida fica no histórico e na imprensa.',
    'O técnico reage enquanto escuta, toma um gole de whisky e gesticula ao responder.',
    'Cotovelos mais estáveis ao erguer a camisa e segurar objetos.',
  ]},
  {version:'0.17.0',date:'2026-12-15',title:'Ajustes do playtest e gestão de elenco',changes:[
    'Apague uma carreira com confirmação; checkpoints e auditorias associados também são removidos.',
    'Elencos com vaga recebem o terceiro goleiro e a base revela goleiros, destravando negociações sem baixar do mínimo de dois.',
    'Presets guardam a posição exata de cada jogador, inclusive titulares lesionados ou suspensos.',
    'Progressão individual reduzida e vinculada a minutos, idade e distância do potencial.',
    'Coletivas antigas expiram e deixam de bloquear a entrevista da rodada atual.',
    'Plantel com Sub-18 e Sub-20, promoção individual e mudança de categoria por idade.',
    'Cinco carreiras, saves compactados e avisos de desfalques antes do jogo.',
  ]},
  {version:'0.16.6',date:'2026-12-15',title:'Refino dos cabelos no estilo recorte de cartolina',changes:[
    'Cabelos das cutscenes redesenhados com encaixe limpo na cabeça e acima das sobrancelhas, silhueta única em cacheado/afro (sem bolhas internas), raspado acompanhando o contorno e têmporas naturais.',
  ]},
  {version:'0.16.5',date:'2026-12-15',title:'Cutscenes no estilo recorte de cartolina (South Park)',changes:[
    'Personagens das cutscenes redesenhados em estilo recorte de cartolina (olhos grandes ovais, boca animada falando, mão-luva, sapatos ovais e andar stop-motion 12 fps).',
    'Cenários atualizados com contorno nanquim, montanhas nevadas de cartolina, sala de coletiva com patrocinadores/garrafas/microfones coloridos e preservação dos escudos de mods e HUD lateral.',
  ]},
  {version:'0.16.4',date:'2026-12-15',title:'Proteção contra tela preta ao abrir Clube ou Partida',changes:[
    'Adicionado ErrorBoundary global e por aba, Suspense local e recarga automática para chunks desatualizados após atualização.',
    'Proteção no renderizador 3D (WebGL): libera contexto ao sair da tela, captura falhas de malha/frame com fallback 2D e compatibilidade sem roundRect.',
    'Checkpoint pré-jogo com timeout e proteção para nunca travar o botão Iniciar Partida.',
  ]},
  {version:'0.16.3',date:'2026-12-15',title:'Escudo customizado dos mods nas camisas, retratos e cutscenes',changes:[
    'Escudos personalizados de mods (customBadgeUrl) agora aparecem nas camisas, polos, agasalhos, ternos, retratos e cenários das cutscenes (apresentação, coletiva, presidência, corredor, torcida e CT).',
  ]},
  {version:'0.16.2',date:'2026-12-15',title:'HUD lateral nas reuniões com a diretoria',changes:[
    'Reunião de entrada/negociação com a diretoria (e reuniões de cobrança) agora usa o mesmo layout lateral da coletiva, deixando os personagens visíveis à esquerda sem tampar o palco.',
  ]},
  {version:'0.16.1',date:'2026-12-15',title:'Substituições na prancheta ao vivo e clareza em expulsões',changes:[
    'Prancheta ao vivo agora lista o banco de reservas com botão direto de Substituir e contador de trocas (0/5).',
    'Jogadores expulsos aparecem com banner em campo, selo vermelho no placar e marcação clara (🟥 Expulso) na prancheta e no painel de trocas.',
    'Com 10 em campo, agora é possível arrastar ou clicar em titulares para cobrir a vaga deixada pela expulsão.',
    'Escalação automática pré-jogo ganhou fallback para qualquer atleta apto, evitando iniciar partidas com menos de 11 jogadores.',
  ]},
  {version:'0.16.0',date:'2026-12-15',title:'Arena 3D e complexo esportivo',changes:[
    'Câmera 3D em WebGL com vista geral e acompanhamento da bola. O campo 2D continua disponível durante o jogo.',
    'Complexo e transmissão usam o mesmo estádio do save, com setores, iluminação, cobertura, hospitalidade e obras visíveis.',
    'Jogadores de uniforme monocromático por equipe, números, corridas, chutes e passes animados a partir do motor.',
    'Árbitro, bandeirinhas e cabine do VAR na arena.',
    'Cutscenes de recorte com textura, palcos e sombras retrabalhados. A comemoração usa os elementos do estádio do clube.',
  ]},
  {version:'0.15.0',date:'2026-12-15',title:'Carreira conectada e nova transmissão',changes:[
    'Folha mensal com provisionamento por dia de contrato, divisão dos empréstimos e previsão de caixa.',
    'Aceleração, agilidade, primeiro toque, compostura, alcance e estatísticas individuais no motor espacial.',
    'Plano efetivo na transmissão, rotinas de escanteio e câmera em perspectiva com atletas animados.',
    'Preparação por calendário, viagem, carga de treino, departamento médico e retorno gradual.',
    'Calibração de decisões, frequência de chutes, qualidade das chances e goleiros com medição reproduzível.',
  ]},
  {version:'0.14.0',date:'2026-12-15',title:'Partida ao vivo e gestão do elenco',changes:[
    'Inverta titulares com toque ou arraste. Mudanças de formação respeitam posição e função natural.',
    'Gritos de banco levam em conta a reação no placar e mostram o tempo de recarga e o motivo da resposta.',
    'Passes têm alvo em campo, menos erros sem pressão e disputas imediatas pela bola solta.',
    'Notas individuais ao vivo ajudam a decidir substituições e seguem o mesmo cálculo do pós-jogo.',
    'Salve as escalações Titular, Misto e Reserva e alterne na prancheta ou no pré-jogo.',
    'Personalize números fixos de camisa no Plantel.',
  ]},
  {version:'0.13.0',date:'2026-12-15',title:'Fase 3 — Imersão e visual (beta)',changes:[
    'Mini-campinho com projeções do motor para posse, transição e defesa, funções e instruções individuais.',
    'Coletivas com palco e HUD lateral, banco contextual de perguntas, novos jornalistas e veículos fictícios.',
    'Resumo pós-jogo com placar, público, renda, gols, cartões e abas de notas e auditoria.',
    'Replays dos gols válidos com frames reais, reprodução automática opcional e controles de velocidade; sem fotos externas.',
    'Validação de apresentação e desempenho em dispositivos físicos ainda necessária.'
  ]},
  {version:'0.12.0',date:'2026-12-15',title:'Fase 2 — Profundidade e gestão (beta)',changes:[
    'Capitão e batedores com atributos específicos; prioridade de finalização na área, arbitragem, disciplina e orientações do banco.',
    'Relatórios de olheiros por prazo, filtros de mercado e renovação de contratos em lote.',
    'Notas por ações, melhor em campo, bônus pré-jogo e efeitos progressivos de infraestrutura.',
    'Patrocínios por espaço, loja de camisas, sócio-torcedor, bilheteria por setor e tipo de partida, extrato e evolução do caixa.',
    'Checkpoints e slots de carreira em IndexedDB, exportação e importação de saves.',
    'Primeira integração beta da Fase 2; validação de interface e balanceamento em dispositivo ainda necessária.'
  ]},
  {version:'0.11.0',date:'2026-12-15',title:'Fase 1 — Core jogável',changes:[
    'Criação de treinador sem nome fixo, com validação antes de assumir o clube.',
    'Botão Salvar no HUD com gravação imediata e feedback.',
    'Simulação de rodada com fallback do Worker e uniformes de contraste automático.',
    'Auditoria beta das partidas: lances, probabilidades, modificadores, sorteios, filtros e exportação; últimas 15 partidas por carreira.',
    'Plantel com empréstimos recebidos e enviados, energia, nota média e recuperação física.',
    'Modo imersivo Android, com barras do sistema ocultas e áreas seguras.',
    'Histórico de atualizações disponível offline no menu inicial e em Mods.'
  ]},
  {version:'0.10.17',date:'2026-12-14',title:'Snapshot anterior identificado no ZIP (data do arquivo)',changes:[
    'Workshop de mods com catálogo online, conta de criador e guia de criação.',
    'Retratos e cutscenes 2D DNA, complexo esportivo 2.5D e motor espacial V10.',
    'Registro inicial reconstruído a partir do ZIP fornecido; não representa um histórico completo das versões anteriores.'
  ]}
];
export const GAME_VERSION=CHANGELOG[0].version;
