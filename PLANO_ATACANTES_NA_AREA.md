# Atacantes na área

**Objetivo** — Com a bola dominada, bom ângulo e um canto livre, o atacante deve finalizar antes que a defesa se recupere. O passe se justifica se criar uma chance claramente melhor.

## Diagnóstico da 0.31.0

A 12 m do gol, com o goleiro à frente e um apoio mais distante e aberto, o atacante chutou em 144 de 144 tentativas. Ao colocar um zagueiro 3 m atrás da bola, ele passou 87 vezes. O resultado foi idêntico ao do cenário com um zagueiro entre a bola e o centro do gol.

| Posição inicial | Chutes | Passes |
|---|---:|---:|
| A 8 m, marcador atrás | 144 | 0 |
| A 12 m, isolado | 144 | 0 |
| A 12 m, marcador atrás | 57 | 87 |
| A 12 m, defensor adiantado e 6 m ao lado do eixo do gol | 66 | 78 |
| A 12 m, centro bloqueado | 57 | 87 |
| A 12 m da linha de gol e 6 m fora do eixo | 57 | 87 |
| Perto da linha de fundo, sem ângulo e com apoio central | 0 | 144 |

O [diagnóstico](app/tests/diagnostico-area.ts) de referência usou o motor da 0.31.0, semente 219 e 72 tentativas em cada sentido por situação. Os números medem a primeira escolha em lances montados. Não estimam a frequência em partidas completas nem a conversão em gols.

## Resultado na 0.32.0

O motor calcula quanto tempo a bola leva para passar por cada defensor em direção ao centro e a dois alvos perto das traves. Um marcador pelas costas só pesa na disputa se conseguir chegar à bola antes da batida. Na recepção e na condução, o jogador compara a finalização com a oportunidade que o companheiro terá depois do passe. Considera impedimento, distância, tempo de domínio, risco de corte e deslocamento do goleiro.

O atacante pode adiantar a batida, contornar o goleiro ou ajeitar a bola uma vez. Os apoios procuram o segundo pau, a marca do pênalti e a sobra. O registro da escolha mostra alvo, tempo de bloqueio quando houver e índices de chute e passe. Esses índices servem para comparar alternativas. A execução e a defesa têm cálculos próprios.

| Situação nos dois sentidos do campo | Chutes | Passes | Ajustes |
|---|---:|---:|---:|
| A 8 m, marcador atrás | 144 | 0 | 0 |
| A 12 m, isolado | 144 | 0 | 0 |
| A 12 m, marcador atrás | 144 | 0 | 0 |
| A 12 m, defensor fora da linha | 144 | 0 | 0 |
| A 12 m, centro bloqueado | 0 | 0 | 144 |
| A 12 m da linha de gol e 6 m fora do eixo | 144 | 0 | 0 |
| Linha de fundo sem ângulo e com apoio central | 0 | 144 | 0 |

O teste também cobre a chegada do zagueiro em velocidade, saída do goleiro, passe com gol aberto, impedimento, rebote e cruzamento. Na animação, mede as posições das duas chuteiras antes, durante e depois do contato.

## Mesmas 25 partidas por versão

Foram usados os confrontos de índice `(37 × i) % total` e sementes `10007 + 35171 × i`, com `i` de 0 a 24, no motor da partida do usuário.

| Indicador | 0.31.0 | 0.32.0 |
|---|---:|---:|
| Passes com caminho central livre | 467 de 645 | 316 de 754 |
| Chutes com caminho central livre | 178 de 645 | 438 de 754 |
| Chutes totais | 387 | 674 |
| Chutes bloqueados | 88 (22,7%) | 111 (16,5%) |
| Passes tentados para um colega com gol aberto pela posição do goleiro | 0 | 4 |
| Gols por partida | 1,20 | 2,68 |
| xG por chute | 0,106 | 0,101 |

Para comparar as versões, o recorte de caminho central livre conta passes e chutes em jogo corrido até 16,5 m da linha de gol, a menos de 6,5 m do eixo, com profundidade maior que 55% do desvio lateral e sem defensor de linha a menos de 1,15 m na direção do centro. Inclui lances pressionados ou de ângulo reduzido. O indicador de gol aberto considera passes de até 20 m de profundidade para um colega nesse recorte quando o goleiro está mais de 0,7 m atrás do receptor ou mais de 5 m fora do eixo. Ele mede tentativas. A amostra não permite prever a média de uma temporada.

Na [comparação ao vivo e avanço rápido](app/tests/paridade-finalizacao.ts) da primeira partida, o placar foi 1 × 0 nos dois modos. Os 2.599 registros de escolha e finalização coincidiram. A versão também pausa o som da torcida e preserva os apitos.
