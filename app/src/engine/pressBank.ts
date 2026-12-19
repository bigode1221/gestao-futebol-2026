import type { Club, GameSave, SocialAccount } from './types';
export type PressTopic='geral'|'casa'|'fora'|'classico'|'embalo'|'crise'|'metas'|'copa'|'destaque'|'base'|'desfalques'|'var'|'tatica'|'financas'|'titulo'|'z4'|'reforcos';
const bank:Record<PressTopic,readonly string[]>={
 geral:[
 'Qual mensagem você deixa para a torcida antes de enfrentar {rival}?',
 'O que será mais importante para competir contra {rival}: paciência ou intensidade?',
 'O torcedor pode esperar uma equipe protagonista nesta rodada?',
 'Como você pretende administrar a pressão pelo resultado?',
 'Que postura o elenco precisa demonstrar desde o primeiro minuto?',
 'A prioridade é impor o seu jogo ou se adaptar ao adversário?',
 'Como transformar o trabalho da semana em resultado no gramado?',
 'O que diferencia sua preparação para esta partida das anteriores?',
 'Que resposta espera do vestiário diante dos desafios desta rodada?',
 'Qual é a identidade que deseja mostrar ao público neste confronto?',
 'Quais são os sinais de evolução coletiva que você procura a cada jogo?',
 'A preparação mental é tão importante quanto a preparação física?',
 'Como decidir entre preservar a estratégia e fazer ajustes durante a partida?',
 'O trabalho de vídeo mudou sua leitura do adversário?',
 'O que pede aos jogadores quando o jogo fica muito disputado?',
 'A liderança dentro do grupo faz diferença em momentos de equilíbrio?',
 'O que você espera de quem entrar durante o segundo tempo?',
 'Como fazer o elenco manter a competitividade durante toda a temporada?',
 'Qual é o papel da comissão técnica na reação a um resultado inesperado?',
 'Que importância você dá aos detalhes de comunicação dentro de campo?',
 'Como orientar a equipe para não deixar escapar o controle da partida?',
 'O resultado é suficiente ou a qualidade do desempenho também precisa aparecer?',
 'Como lidar com os momentos de instabilidade que surgem durante um jogo?',
 'O que pode ser determinante nos minutos finais contra {rival}?',
 'Qual o maior desafio para manter a regularidade de {clube}?',
 'Como quer que seu time reaja quando for obrigado a defender por mais tempo?',
 'Você prefere controlar o jogo desde o início ou construir a vantagem aos poucos?',
 'O que o elenco precisa demonstrar para fortalecer a identidade coletiva?',
 'Qual deve ser a atitude quando a estratégia inicial não funciona?',
 'Como evitar que a expectativa pela vitória prejudique as decisões em campo?',
 ],
 casa:[
 'O mando de campo aumenta a obrigação de vitória contra {rival}?',
 'Como aproveitar o apoio da arquibancada sem deixar a ansiedade dominar?',
 'A torcida de {clube} espera uma equipe ofensiva em casa. O que você promete?',
 'É possível manter a concentração quando o estádio cobra uma vitória?',
 ],
 fora:[
 'Como seu grupo encara o ambiente hostil fora de casa?',
 'Você acredita que {clube} pode surpreender {rival} longe de seus torcedores?',
 'O adversário terá o mando de campo. Como neutralizar essa vantagem?',
 'Um ponto fora de casa seria motivo de satisfação ou de cobrança?',
 ],
 classico:[
 'Clássico contra {rival}: como controlar as emoções sem perder intensidade?',
 'A rivalidade pesa na preparação ou é só mais uma partida?',
 'A torcida quer ganhar este clássico acima de tudo. Qual é a sua mensagem?',
 'Há quem diga que {rival} chega melhor. Você aceita esse favoritismo?',
 'Como evitar que o clima de clássico vire uma sequência de faltas e cartões?',
 'O que significaria vencer este rival para o projeto de {clube}?',
 ],
 embalo:[
 'A sequência positiva elevou as expectativas. Como manter os pés no chão?',
 'O elenco vem confiante. Você teme acomodação diante de {rival}?',
 'As vitórias recentes mudaram o patamar da equipe ou ainda há muito a provar?',
 'Como preservar a fome de vitória depois de bons resultados?',
 ],
 crise:[
 'A pressão aumentou nas últimas semanas. O que diz a quem duvida do trabalho?',
 'Como proteger os jogadores das cobranças sem deixar de exigir reação?',
 'A torcida quer respostas imediatas. Você vê condições de reagir nesta rodada?',
 'Seu grupo está sob pressão. É hora de mudar a postura ou confiar no processo?',
 'O que deve mudar para recuperar a confiança de quem acompanha {clube}?',
 'Você se sente capaz de liderar o vestiário nesta fase difícil?',
 ],
 metas:[
 'Como conciliar a posição atual com a meta combinada com a diretoria?',
 'A tabela começa a pesar nas decisões. O objetivo do campeonato continua realista?',
 'É possível pensar na classificação sem transformar cada rodada numa final?',
 'Como lidar com a expectativa sobre a meta da temporada?',
 'Que peso o próximo confronto tem para o planejamento?',
 ],
 copa:[
 'No mata-mata da Copa, qual deve ser a postura do seu elenco?',
 'Como preparar a equipe para um jogo que pode terminar nos pênaltis?',
 'A chance de avançar na Copa muda o peso desta coletiva?',
 'Em uma decisão, experiência ou coragem deve falar mais alto?',
 'A possibilidade de eliminação afeta a liberdade dos seus jogadores?',
 ],
 destaque:[
 'O último jogo teve um destaque individual. Como evitar depender de um só atleta?',
 'Um jogador vem chamando atenção pelas atuações. Como administrar as expectativas?',
 'A boa fase de um atleta pode elevar o nível de todo o vestiário?',
 'O protagonismo individual ajuda ou aumenta a pressão sobre o grupo?',
 ],
 base:[
 'Os jovens do elenco podem ganhar mais espaço nas próximas rodadas?',
 'Como equilibrar a formação de talentos com a necessidade de resultados?',
 'O trabalho com os jovens é parte do seu planejamento para {clube}?',
 'Você confia que os atletas mais novos estão preparados para partidas difíceis?',
 ],
 desfalques:[
 'Com jogadores indisponíveis, como manter o nível competitivo contra {rival}?',
 'Lesões ou suspensões exigem mudanças. O banco está pronto para responder?',
 'Os desfalques obrigam a mudar o plano ou a confiar na estrutura treinada?',
 'O que espera dos jogadores que podem assumir novas responsabilidades?',
 ],
 var:[
 'Depois dos lances de arbitragem do jogo anterior, como manter a cabeça no futebol?',
 'As decisões da arbitragem geraram debate. Como evitar que isso afete o elenco?',
 'Você prefere blindar o grupo ou cobrar mais atenção nos lances decisivos?',
 'Qual mensagem passa aos jogadores depois de uma partida marcada por decisões disciplinares?',
 ],
 tatica:[
 'Como a altura da linha defensiva influencia a preparação contra {rival}?',
 'O controle da posse ou a velocidade das transições pode decidir a partida?',
 'O que espera da reação do time imediatamente após perder a bola?',
 'Como equilibrar amplitude ofensiva e proteção contra contra-ataques?',
 'Os ajustes individuais são tão importantes quanto a formação escolhida?',
 ],
 titulo:[
 'Com a equipe perto das primeiras posições, como administrar a pressão pela liderança?',
 'O torcedor começa a olhar para o topo da tabela. Como lidar com a expectativa?',
 'A disputa pelas primeiras colocações exige mudar a gestão do elenco?',
 ],
 z4:[
 'Na parte de baixo da tabela, como evitar que a pressão atrapalhe o jogo?',
 'A luta pela permanência exige mais pragmatismo nesta rodada?',
 'Como recuperar a confiança do elenco em uma disputa contra o rebaixamento?',
 ],
 reforcos:[
 'Como integrar os novos reforços sem perder a identidade do grupo?',
 'Os recém-chegados precisam de tempo ou já estão prontos para assumir responsabilidades?',
 'A chegada de reforços aumenta a concorrência pelas vagas. Como gerenciar isso?',
 ],
 financas:[
 'Como conciliar ambição esportiva e responsabilidade financeira em {clube}?',
 'A diretoria investe na estrutura. Como transformar esse trabalho em desempenho?',
 'Que papel a relação com sócios e torcedores tem no crescimento do clube?',
 'A gestão fora do campo afeta a confiança do seu elenco?',
 ],
};
export const PRESS_QUESTIONS=Object.entries(bank).flatMap(([topic,questions])=>questions.map((text,i)=>({id:`${topic}-${i+1}`,topic:topic as PressTopic,text})));
const outlets=[
 ['Placar da Praça','PP','Portal'],['Rádio Gol de Várzea','GV','Portal'],['Linha de Fundo TV','LF','Portal'],['Jornal Arquibancada Sul','AS','Portal'],['Central do Apito','CA','Portal'],['Radar do Futebol','RF','Portal'],['Bola na Rede Brasil','BR','Portal'],['Diário dos Estádios','DE','Portal'],['Prancheta Nacional','PN','Analista'],['Papo de Setorista','PS','Portal'],['Rádio Futebol em Foco','FF','Portal'],['Voz do Vestiário','VV','Portal'],
] as const;
const reporters=[['Lívia Barreto','Rafael Mendes'],['Bruno Valença','Paula Nascimento'],['Marina Furtado','Diego Azevedo'],['Clara Tavares','Renato Silveira'],['Felipe Motta','Júlia Farias'],['Ana Lacerda','Caio Duarte'],['Beatriz Monteiro','Igor Batista'],['Luana Peixoto','Gustavo Reis'],['Nina Sampaio','Vitor Nogueira'],['Gabriela Coutinho','Lucas Paes'],['Helena Pires','Eduardo Campos'],['Sofia Amaral','Daniel Teixeira']];
export const PRESS_OUTLETS:SocialAccount[]=outlets.map(([name,initials,category],i)=>({id:`acc-press3-${i+1}`,name,initials,category,handle:`@${initials}Futebol${i+1}`,country:'Brasil',avatarBg:['#0369a1','#7c3aed','#047857','#b45309'][i%4],verified:true,following:true,bio:'Veículo fictício brasileiro · notícias, entrevistas e análise de futebol.'}));
export const PRESS_REPORTERS=reporters.flatMap((names,i)=>names.map(name=>({name,outlet:PRESS_OUTLETS[i]})));
export const pressHash=(s:string)=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;};
export function mergePressAccounts(existing:SocialAccount[]=[]){const ids=new Set(existing.map(x=>x.id));return [...existing,...PRESS_OUTLETS.filter(x=>!ids.has(x.id))];}
export function pressTopics(save:GameSave,club:Club,rival:Club,isDerby:boolean):PressTopic[]{
 const all=[...save.fixtures,...(save.cupFixtures??[])];const mine=all.filter(f=>f.homeClubId===club.id||f.awayClubId===club.id);
 const next=mine.filter(f=>!f.played&&f.round===save.currentRound).sort((a,b)=>Number(b.competition==='cup')-Number(a.competition==='cup')).find(f=>f.homeClubId===rival.id||f.awayClubId===rival.id);
 const past=mine.filter(f=>f.played).sort((a,b)=>a.dateIso.localeCompare(b.dateIso)||a.round-b.round);const last=past.at(-1);const last2=past.slice(-2).map(f=>(f.homeClubId===club.id?1:-1)*(f.homeGoals-f.awayGoals));
 const topics:PressTopic[]=[];
 if(isDerby||club.rivalClubIds?.includes(rival.id))topics.push('classico');
 if(next?.competition==='cup')topics.push('copa');
 if(last?.events.some(e=>e.type==='red'||/\bVAR\b/i.test(e.text)))topics.push('var');
 if(club.players.some(p=>p.injuryDays>0||(p.discipline?.[next?.competition??'league']?.suspended??0)>0))topics.push('desfalques');
 if(save.boardConfidence<45||save.fanConfidence<40||save.boardProbation?.active||(last2.length===2&&last2.every(x=>x<0)))topics.push('crise');
 if(last2.length===2&&last2.every(x=>x>0))topics.push('embalo');
 if(last?.mvpId&&club.players.some(p=>p.id===last.mvpId)||last?.events.some(e=>e.type==='goal'&&e.teamId===club.id))topics.push('destaque');
 if(save.currentRound>=Math.max(5,save.clubs.length-1)&&save.seasonObjective)topics.push('metas');
 if(save.currentRound>=6){const rows=new Map(save.clubs.map(c=>[c.id,{points:0,gd:0,gf:0}]));for(const f of save.fixtures.filter(x=>x.played)){const h=rows.get(f.homeClubId),a=rows.get(f.awayClubId);if(!h||!a)continue;h.points+=f.homeGoals>f.awayGoals?3:f.homeGoals===f.awayGoals?1:0;a.points+=f.awayGoals>f.homeGoals?3:f.homeGoals===f.awayGoals?1:0;h.gd+=f.homeGoals-f.awayGoals;a.gd+=f.awayGoals-f.homeGoals;h.gf+=f.homeGoals;a.gf+=f.awayGoals;}const rank=[...rows].sort(([,a],[,b])=>b.points-a.points||b.gd-a.gd||b.gf-a.gf).findIndex(([id])=>id===club.id)+1;if(rank>0&&rank<=4)topics.push('titulo');if(rank>save.clubs.length-4)topics.push('z4');}
 if(save.financeHistory?.some(e=>e.category==='transferencia'&&e.amountM<0&&e.round>=save.currentRound-2&&/compra|contrata|aquisição/i.test(e.label)))topics.push('reforcos');
 if(club.players.some(p=>p.age<=21))topics.push('base');
 if(save.financeHistory?.length||club.facilities.stadium.level>1)topics.push('financas');
 if(next)topics.push(next.homeClubId===club.id?'casa':'fora');topics.push('tatica');return topics;
}
export function selectPressQuestion(topics:PressTopic[],recent:readonly string[],seed:string){
 const available=PRESS_QUESTIONS.filter(q=>!recent.includes(q.id));
 const context=available.filter(q=>topics.includes(q.topic));const neutral=available.filter(q=>q.topic==='geral');
 // Never substitute a false context. Prefer important topics, rotating among all relevant ones.
 const h=pressHash(seed);const priority=topics.filter(t=>['classico','copa','var','desfalques','crise','embalo'].includes(t));
 const important=context.filter(q=>priority.includes(q.topic));
 const pool=important.length&&h%4!==0?important:context.length?context:neutral.length?neutral:PRESS_QUESTIONS.filter(q=>q.topic==='geral'||topics.includes(q.topic));
 const unseen=pool.filter(q=>!recent.includes(q.id));const choices=unseen.length?unseen:[...pool].sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id)).slice(0,1);
 return choices[h%choices.length];
}
export function nextPressQuestion(save:GameSave,club:Club,rival:Club,isDerby:boolean){
 const seed=`${save.id}:${save.seasonYear}:${save.currentRound}:${club.id}:${rival.id}`;
 const recent=save.recentPressQuestionIds??[];const q=selectPressQuestion(pressTopics(save,club,rival,isDerby),recent,seed);
 const names=PRESS_REPORTERS.filter(r=>!save.pressConferences.slice(0,5).some(p=>p.journalistName===r.name));const reporter=names[pressHash(seed+':rep')%names.length];
 return {questionId:q.id,question:q.text.replaceAll('{rival}',rival.name).replaceAll('{clube}',club.name),topic:q.topic,journalistName:reporter.name,portalAccountId:reporter.outlet.id,outletName:reporter.outlet.name};
}
export function rememberPressQuestion(save:GameSave,id?:string){if(id)save.recentPressQuestionIds=[...(save.recentPressQuestionIds??[]).filter(x=>x!==id),id].slice(-24);}
