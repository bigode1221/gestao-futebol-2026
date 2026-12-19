import { mergePressAccounts, PRESS_REPORTERS, pressHash } from './pressBank';
import type { Club, Fixture, SocialAccount, SocialPost } from './types';

export function createInitialSocialAccounts(clubs: Club[]): SocialAccount[] {
  const portals: SocialAccount[] = [
    {
      id: 'acc-globobola',
      handle: '@GloboBolaBR',
      name: 'Globo Bola',
      country: 'Brasil',
      category: 'Portal',
      avatarBg: '#16A34A',
      initials: 'GB',
      verified: true,
      following: true,
      bio: 'Cobertura em tempo real da Série A Nacional, bastidores e mercado da bola.',
    },
    {
      id: 'acc-lancetotal',
      handle: '@LanceTotalBR',
      name: 'Lance Total',
      country: 'Brasil',
      category: 'Portal',
      avatarBg: '#EA580C',
      initials: 'LT',
      verified: true,
      following: true,
      bio: 'Análises táticas, notas das partidas e repercussão da torcida.',
    },
    {
      id: 'acc-marcabola',
      handle: '@MarcaBolaES',
      name: 'Diário MarcaBola',
      country: 'Espanha',
      category: 'Portal',
      avatarBg: '#DC2626',
      initials: 'MB',
      verified: true,
      following: true,
      bio: 'El diario de todas las ligas. Radar europeu e transferências internacionais.',
    },
    {
      id: 'acc-gazzetta',
      handle: '@GazzettaCalcioIT',
      name: 'La Gazzetta do Calcio',
      country: 'Itália',
      category: 'Portal',
      avatarBg: '#EC4899',
      initials: 'GC',
      verified: true,
      following: true,
      bio: 'Tática, catenaccio moderno e bastidores da Europa e América do Sul.',
    },
    {
      id: 'acc-skyfoot',
      handle: '@SkyFutebolUK',
      name: 'Sky Futebol News',
      country: 'Inglaterra',
      category: 'Portal',
      avatarBg: '#2563EB',
      initials: 'SF',
      verified: true,
      following: true,
      bio: 'Breaking news, Deadline Day e estatísticas avançadas (xG).',
    },
    {
      id: 'acc-lequipe',
      handle: '@LEquipeFootFR',
      name: "L'Équipe Foot",
      country: 'França',
      category: 'Portal',
      avatarBg: '#1E293B',
      initials: 'LE',
      verified: true,
      following: false,
      bio: 'Notas rigorosas de 1 a 10 e olheiros pelas maiores joias da base.',
    },
    {
      id: 'acc-ole',
      handle: '@DiarioOleAR',
      name: 'Diário Olé Sul',
      country: 'Argentina',
      category: 'Portal',
      avatarBg: '#15803D',
      initials: 'OS',
      verified: true,
      following: true,
      bio: 'Paixão sul-americana, Libertadores e os zagueiros caçadores do continente.',
    },
    {
      id: 'acc-analista',
      handle: '@PranchetaTatica',
      name: 'Prancheta & Dados',
      country: 'Brasil',
      category: 'Analista',
      avatarBg: '#7C3AED',
      initials: 'PD',
      verified: true,
      following: true,
      bio: 'Mapas de calor, funções modernas e leitura dos treinadores 5★.',
    },
    {
      id: 'acc-torcida',
      handle: '@VozDaArquibancada',
      name: 'Voz da Arquibancada',
      country: 'Brasil',
      category: 'Torcida',
      avatarBg: '#0891B2',
      initials: 'VA',
      verified: false,
      following: true,
      bio: 'O termômetro real da torcida após cada rodada. Sem filtro!',
    },
  ];

  const clubAccounts: SocialAccount[] = clubs.slice(0, 8).map((c, idx) => ({
    id: `acc-club-${c.id}`,
    handle: `@${c.shortName}Oficial`,
    name: c.name,
    country: c.country,
    category: 'Clube',
    avatarBg: c.primaryColor,
    initials: c.shortName.slice(0, 2),
    verified: true,
    following: idx < 4,
    bio: `Perfil oficial do ${c.name} • ${c.stadium}.`,
  }));

  return mergePressAccounts([...portals, ...clubAccounts]);
}

export function createInitialSocialPosts(userClub: Club, managerName: string, leagueName: string): SocialPost[] {
  return [
    {
      id: 'post-init-1',
      accountId: 'acc-globobola',
      dateLabel: 'Agora há pouco',
      headline: `OFICIAL: ${userClub.name} apresenta ${managerName} como novo comandante!`,
      body: `A diretoria do ${userClub.name} aposta em um projeto moderno para a temporada da ${leagueName}. A torcida já especula quais funções dinâmicas ${managerName} vai adotar na estreia.`,
      hashtags: [`#${userClub.shortName}`, '#MercadoDaBola', '#NovoTécnico'],
      likes: 4820,
      reposts: 1120,
      replies: 643,
      isBreaking: true,
      relatedClubIds: [userClub.id],
    },
    {
      id: 'post-init-2',
      accountId: 'acc-analista',
      dateLabel: 'Há 2 horas',
      headline: 'Raio-X tático: o papel dos Zagueiros de Terno e Goleiros Líbero nesta temporada',
      body: `Com técnicos 5★ dominando a leitura de jogo no segundo tempo, depender só de um esquema fixo não basta mais. Quem usar bem as funções e instruções de transição vai sobrar na ${leagueName}.`,
      hashtags: ['#TáticaModerna', '#Prancheta', '#GestaoDeFutebol'],
      likes: 1940,
      reposts: 412,
      replies: 128,
    },
    {
      id: 'post-init-3',
      accountId: 'acc-torcida',
      dateLabel: 'Há 3 horas',
      body: `Tomara que o mister ${managerName} coloque o time pra jogar pra frente no ${userClub.stadium}! Quero ver pressão alta e a garotada da base recebendo chance! 🔥⚽`,
      hashtags: [`#Vamos${userClub.shortName}`, '#Torcida'],
      likes: 932,
      reposts: 88,
      replies: 71,
      relatedClubIds: [userClub.id],
    },
    {
      id: 'post-init-4',
      accountId: 'acc-skyfoot',
      dateLabel: 'Há 5 horas',
      headline: 'Olheiros europeus de olho nos novos talentos (Newgens) da América do Sul',
      body: `Clubes da Europa enviaram observadores para acompanhar a abertura da ${leagueName}. Personalidades como "Cidadão Modelo" e "Decidido" estão no topo da lista de prioridades.`,
      hashtags: ['#Scouting', '#Newgens', '#Europa'],
      likes: 3150,
      reposts: 620,
      replies: 215,
    },
  ];
}

export function generatePostMatchSocialPosts(
  fixture: Fixture,
  clubs: Club[],
  userClubId: string,
  dateLabel: string
): SocialPost[] {
  const home = clubs.find((c) => c.id === fixture.homeClubId);
  const away = clubs.find((c) => c.id === fixture.awayClubId);
  if (!home || !away) return [];

  const tag = `#${home.shortName}x${away.shortName}`;
  const isUserHome = home.id === userClubId;
  const userClub = isUserHome ? home : away;
  const oppClub = isUserHome ? away : home;
  const userGoals = isUserHome ? fixture.homeGoals : fixture.awayGoals;
  const oppGoals = isUserHome ? fixture.awayGoals : fixture.homeGoals;
  const won = userGoals > oppGoals;
  const draw = userGoals === oppGoals;

  const aiEvents = fixture.events.filter((e) => e.type === 'ai_tactic');
  const posts: SocialPost[] = [];
  const reporter=PRESS_REPORTERS[pressHash(fixture.id)%PRESS_REPORTERS.length];
  const analyst=PRESS_REPORTERS[(pressHash(fixture.id)+9)%PRESS_REPORTERS.length];

  posts.push({
    id: `post-res-${fixture.id}`,
    accountId: reporter.outlet.id,
    dateLabel,
    headline: `${home.name} ${fixture.homeGoals} x ${fixture.awayGoals} ${away.name} — Rodada ${fixture.round}`,
    body: `${reporter.name} — `+(won
      ? `Grande atuação do ${userClub.name}! Com controle de jogo e leitura tática afiada, a equipe superou o ${oppClub.name} (técnico ${oppClub.manager.stars}★) e soma 3 pontos fundamentais.`
      : draw
      ? `Duelo equilibrado e intenso! ${home.name} e ${away.name} ficaram no ${fixture.homeGoals} a ${fixture.awayGoals} em confronto cheio de disputas no meio-campo.`
      : `Tropeço duro do ${userClub.name} diante do ${oppClub.name}. ${oppClub.manager.name} (${oppClub.manager.stars}★) levou a melhor no duelo tático da rodada.`),
    hashtags: [tag, `#${userClub.shortName}`, `#Rodada${fixture.round}`],
    likes: 2100 + Math.floor(Math.random() * 4500),
    reposts: 400 + Math.floor(Math.random() * 900),
    replies: 190 + Math.floor(Math.random() * 500),
    isBreaking: true,
    relatedClubIds: [home.id, away.id],
  });

  if (aiEvents.length > 0) {
    posts.push({
      id: `post-tac-${fixture.id}`,
      accountId: analyst.outlet.id,
      dateLabel,
      headline: `Xadrez à beira do campo: ajustes de ${oppClub.manager.name} (${oppClub.manager.stars}★)`,
      body: `${analyst.name} — ${aiEvents[0].text} — Esse tipo de leitura de jogo mostra na prática a diferença de enfrentar um treinador ${oppClub.manager.stars} estrelas!`,
      hashtags: [tag, '#AnáliseTática', '#IATécnicos'],
      likes: 1100 + Math.floor(Math.random() * 1900),
      reposts: 210 + Math.floor(Math.random() * 400),
      replies: 85 + Math.floor(Math.random() * 180),
      relatedClubIds: [home.id, away.id],
    });
  }

  posts.push({
    id: `post-fan-${fixture.id}`,
    accountId: 'acc-torcida',
    dateLabel,
    body: won
      ? `QUE VITÓRIA GIGANTE! A prancheta funcionou redondinha hoje, time compacto e letal! Segue o trabalho mister! 🔥🙌`
      : draw
      ? `Jogo pegado demais hoje... dava pra ter buscado a vitória se ajustasse a pressão no segundo tempo, mas o ponto ${isUserHome ? 'em casa' : 'fora de casa'} mantém o time na briga.`
      : `Precisamos mexer nesse esquema urgente! Tomamos pressão no segundo tempo e faltou reação nas funções de meio-campo. Acorda elenco! 😤`,
    hashtags: [tag, `#${userClub.shortName}`],
    likes: 640 + Math.floor(Math.random() * 1600),
    reposts: 95 + Math.floor(Math.random() * 320),
    replies: 140 + Math.floor(Math.random() * 350),
    relatedClubIds: [userClub.id],
  });

  return posts;
}
