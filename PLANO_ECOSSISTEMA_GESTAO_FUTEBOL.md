# Plano do ecossistema de Gestão de Futebol 26

**Proposta para aprovação. Base v0.14.0.**

O técnico vive um ciclo completo. Observa o rival e o elenco, monta o plano, treina, acompanha a partida, corrige o que viu e usa os números para decidir o próximo treino, a rotação e o mercado. A diretoria define os recursos disponíveis para essas decisões.

## 1. O jogador em campo

O OVR resume o atleta para comparar e recrutar. O motor calcula cada ação a partir dos atributos relevantes, da condição no momento e dos jogadores envolvidos. A ficha mostra a adequação a cada função e separa qualidade técnica, física, mental e familiaridade tática. A nota da partida mede o que aconteceu naquele jogo.

| Atributo | Onde aparece em campo |
| --- | --- |
| Velocidade, aceleração, agilidade e resistência | Velocidade de ponta, primeiros metros, capacidade de mudar de direção e repetição de arrancadas. Uma corrida começa da posição e da velocidade atuais e depende da distância e do desgaste. |
| Técnica, passe, visão e decisões | Visão encontra linhas de passe. Decisão escolhe entre as opções. Técnica e passe determinam a execução conforme distância, pressão, pé, corpo e movimento do receptor. |
| Primeiro toque, drible, equilíbrio e força | Dominar orientado, proteger a bola, escapar da pressão ou perder a disputa. |
| Posicionamento, antecipação, marcação e desarme | Cobertura, reação à bola solta, controle do espaço e momento do bote. |
| Finalização, compostura, impulsão e cabeceio | Execução do chute e do jogo aéreo conforme posição, equilíbrio e oposição. |
| Reflexos, alcance, posicionamento e jogo com os pés | Defesa, saída em cruzamentos, cobertura da profundidade e participação na construção. |
| Trabalho em equipe, concentração, liderança e personalidade | Coordenação do bloco, consistência nas ações e reação à pressão. Confiança e moral variam dentro de limites e aparecem no relatório da comissão. |

Atributos que já existem serão reaproveitados. Atributos novos terão valores iniciais derivados do perfil dos atletas dos saves antigos. A comissão mostra a diferença entre intensidade de trabalho, energia atual, ritmo de jogo e condição médica. Idade, minutos, treino e potencial influenciam evolução e declínio ao longo das temporadas.

**Exemplo de um lance.** O meia tem passe 16, visão 15 e decisões 12. A tática pede atacar a profundidade. Ele vê o ponta arrancar, mas precisa decidir se solta a bola antes que o volante feche o corredor. O zagueiro começa mais perto do ponto de chegada e pode vencer um ponta mais veloz pela antecipação. Se o ponta chega primeiro, o domínio ainda depende da velocidade da bola, do primeiro toque e da pressão. O replay mostra a sequência e a aba de análise explica os fatores decisivos.

## 2. Tática que o técnico consegue reconhecer

Cada configuração terá uma consequência de posicionamento, uma consequência de decisão e pelo menos uma métrica que permita verificar o efeito. As instruções guiam escolhas quando elas são viáveis. Um atleta que recebe cercado pode precisar usar o apoio mais próximo mesmo em uma equipe de jogo direto.

| Decisão do técnico | Comportamento esperado e leitura ao vivo |
| --- | --- |
| Formação, função e tarefa | Mostrar o desenho com e sem bola. Um lateral que apoia sobe quando há cobertura, o volante protege o espaço e o ponta ajusta sua largura. Exibir as posições médias e as corridas de apoio. |
| Linha defensiva e altura do bloco | Medir separadamente a posição da defesa e onde a pressão começa. Exibir altura média, espaço entre linhas e bolas sofridas nas costas. |
| Saída curta, jogo direto e largura | Mudar apoios, distâncias de passe, lado da circulação e procura por profundidade. Exibir comprimento médio, origem dos ataques e perdas na saída. |
| Ritmo, intensidade e gatilhos de pressão | Alterar o tempo de decisão e quando os jogadores saltam para pressionar. Exibir recuperações, desgaste e saídas adversárias sob pressão. |
| Transição após recuperar ou perder | Contra-atacar, manter a posse, pressionar a perda ou recompor. Exibir tempo até a recuperação e chances criadas ou sofridas logo após a perda. |
| Bola parada | Escolher batedor, alvos, segunda bola e cobertura. Identificar a rotina na prancheta e registrar como a jogada terminou. |

O painel destaca **plano atual**, **ordem temporária**, **alterações do técnico** e **alertas do auxiliar**. As instruções individuais têm precedência nos comportamentos sob responsabilidade daquele atleta. Ordens temporárias e gatilhos por placar aparecem com seus efeitos e duração. Gatilhos automáticos são optativos. O adversário ajusta sua própria equipe de acordo com o espaço que encontra, a qualidade dos seus jogadores, o placar e a condição física.

O campo pausa para a decisão do técnico e mostra o efeito a partir dali. O modo rápido usa as mesmas regras e resultados com a mesma semente e as mesmas decisões. Em testes, mudaremos uma instrução por vez e verificaremos se a métrica correspondente se move na direção esperada.

## 3. Partida, estatísticas e calibração

A partida passa por saída, progressão, ataque ao último terço, finalização, recuperação e reorganização. O motor primeiro avalia se a jogada cria espaço e uma chance. Depois resolve a execução do chute e a defesa. A frequência de finalizações, a qualidade das chances e a reação do goleiro serão calibradas em conjunto.

- **Pré-jogo** apresenta formação provável, padrão de saída, ameaças e desfalques. O olheiro indica a confiança da leitura do adversário.
- **Ao vivo** mostra placar, formações efetivas, energia, notas e explicação curta dos lances importantes. O painel de análise reúne finalizações, xG, mapa de chutes, rede de passes, recuperações e dados por jogador. xG representa a probabilidade estimada de gol dadas as condições do chute.
- **Pós-jogo** mostra o que o plano produziu, onde o rival encontrou espaço e quais mudanças tiveram efeito. Os mesmos eventos alimentam o replay, a nota, os números da temporada e a observação do mercado.

A v0.14.0 registrou 4,45 gols por jogo em uma amostra de 20 partidas, ante 7,05 na v0.13.0. A primeira calibração terá pelo menos 200 jogos comparáveis, com equipes de forças diferentes, jogos em casa e fora e vários estilos. A meta inicial proposta para a liga é **2,4 a 2,8 gols por partida**, acompanhada da distribuição de placares, empates, goleadas, volume e qualidade dos chutes, passes e posse. Placares fora da média continuam possíveis. A amostra de validação será separada dos jogos usados para acertar os parâmetros.

## 4. Semana do clube e efeitos ligados ao campo

| Sistema | O que o técnico ou gestor decide | Efeito que deve aparecer |
| --- | --- | --- |
| Calendário e preparação | Priorizar jogos, viajar, poupar titulares e escolher carga de treino | Descanso disponível, treinamento encaixado entre jogos e risco por acúmulo de minutos |
| Comissão e treino | Treinar saída, pressão, finalização, bola parada ou recuperação | Familiaridade e evolução ao longo do tempo, com custo de carga, tempo e salários |
| Médico, preparação física e retorno | Usar previsão de retorno, limitar minutos e escolher quando reintegrar | Disponibilidade, recuperação por dias de calendário, condição para jogar e risco de recaída. Lesões de contato e musculares têm contextos diferentes. |
| Estádio, gramado e torcida | Ajustar ingresso, investir no gramado e na infraestrutura | Público e bilheteria coerentes. Gramado afeta rolagem e domínio. Torcida afeta ambiente e receitas. Obra e manutenção afetam o caixa. |
| Elenco e vestiário | Definir capitão, rodar titulares, gerir promessas, minutos e disciplina | Confiança, liderança e coesão com causas visíveis. Suspensões e perda de condição afetam a escalação. |
| Olheiros, mercado e base | Recrutar por função, negociar, emprestar e promover jovens | Um relatório parcial pode esconder pontos fracos. Acompanhamento revela atributos e encaixe. O atleta precisa de minutos e treino para se desenvolver. |
| Diretoria e finanças | Gerir objetivos e confiar o orçamento a salários, reforços ou estrutura | Fluxo de caixa, espaço na folha e metas. As receitas, os custos e os efeitos de cada investimento podem ser acompanhados no extrato. |
| Competições e rivais | Definir prioridade entre liga e copa e preparar o próximo adversário | Elencos da IA fazem rotação, contratam conforme carências e orçamento e carregam desgaste, suspensões e resultados entre partidas. |

**Exemplo ao longo da temporada.** O clube joga fora pela copa na quarta e recebe o líder no domingo. O auxiliar sugere baixar a carga e o médico prevê risco elevado no lateral. O técnico decide poupar o jogador e treinar a recomposição com o reserva. No domingo, a equipe sofre menos bolas nas costas, mas perde profundidade por aquele lado. O relatório ajuda a decidir se vale treinar o reserva em outra função ou buscar um lateral no mercado. O orçamento mostra quanto cabe na folha e quando cai a próxima cobrança.

## 5. Folha, receitas e economia de longo prazo

Hoje a folha é debitada ao concluir uma rodada da liga. A proposta é fechar pelo calendário, inclusive em meses com pausa, Copa ou virada de temporada. A folha será provisionada por dia e descontada numa única cobrança mensal. Admissões, saídas e cotas de empréstimo entram pelos dias de vínculo. O save antigo migra a partir da data vigente, com controle de fechamento já feito para evitar cobranças repetidas.

Mostrar **caixa atual**, **folha acumulada**, **próximo débito** e **saldo projetado com compromissos**. Manter o equivalente contratual inicial para medir o efeito real da mudança e depois calibrar o equilíbrio anual entre salários, bilheteria, patrocínios, premiações, manutenção e transferências. O teste simula vários perfis de clubes por temporadas completas e verifica se decisões prudentes conseguem sustentar o clube.

## 6. Ordem de entregas e critérios para aprovação

1. **Base do simulador e folha mensal.** Registrar os números atuais do motor, separar resultado da apresentação, criar testes repetíveis e migrar a economia por calendário. Entrega com previsão de caixa e verificação de calendário, empréstimos, virada de mês e saves antigos.
2. **Prancheta, atuação e atributos.** Ligar funções, instruções e atributos às ações. Entrega com testes de efeitos táticos, cenários de corrida, passe, duelo e finalização, além da revisão visual em celular.
3. **Realismo e inteligência do adversário.** Calibrar placares, volume de chances, distribuição de resultados e estilos. Entrega com comparação entre antes e depois e testes que mostram quando uma tática funciona e quando fica exposta.
4. **Semana de preparação.** Integrar treino, análise do rival, recuperação, clínica, estádio, gramado e calendário. Entrega com um fluxo testado de preparação até o pós-jogo e reflexo nos dias seguintes.
5. **Carreira de várias temporadas.** Integrar diretoria, economia, janela de mercado, base, vestiário e planejamento dos outros clubes. Entrega com simulação de longo prazo, compatibilidade de saves e teste do APK em aparelho quando disponível.

**Para aprovar.** A visão completa é de uma carreira interligada. A primeira entrega é a base mensurável com a folha mensal. As seguintes conectam as decisões que o técnico toma a cada semana, a execução em campo e a evolução do clube.
