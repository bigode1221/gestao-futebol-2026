import { addDays, calendarDays, canBeSelected } from './clubWeek';
import { suspended } from './phase2Match';
import {life} from './clubLife';
import {pressReply} from './pressReplies';
import { nextPressQuestion } from './pressBank';
import { buildReputationClubOffers } from './careerMemory';
import type {
  Club,
  ClubOffer,
  Fixture,
  GameSave,
  ManagerExperienceLevel,
  PersonalityType,
  PlayerInboxMessage,
  PressConferenceItem,
  PressContextKind,
  PressMatchEffect,
  PressTone,
  SeasonGoalType,
  SeasonObjective,
  SocialPost,
} from './types';

export function getBargainingPower(level: ManagerExperienceLevel): {
  pct: number;
  stars: 2 | 3 | 5;
  label: string;
  desc: string;
} {
  switch (level) {
    case 'amador':
      return {
        pct: 22,
        stars: 2,
        label: 'Técnico Amador (2★)',
        desc: 'Quase nenhum poder de barganha — a diretoria espera que você aceite as metas e prove valor em campo.',
      };
    case 'regional':
      return {
        pct: 58,
        stars: 3,
        label: 'Técnico Regional (3★)',
        desc: 'Margem moderada para negociar ajustes leves no orçamento ou foco na base.',
      };
    case 'profissional':
      return {
        pct: 92,
        stars: 5,
        label: 'Técnico Profissional (5★)',
        desc: 'Alto prestígio no mercado — consegue exigir verba extra, prazos maiores e impor sua filosofia.',
      };
  }
}

export function getDefaultSeasonObjective(club: Club): SeasonObjective {
  let goalType: SeasonGoalType = 'permanencia';
  const div = club.division ?? 'A';
  let label = div === 'A' ? 'Garantir permanência na elite (Top 16)' : div === 'B' ? 'Garantir permanência na Série B (Top 16)' : 'Consolidar campanha na Série C (Top 14)';
  let targetMaxRank = div === 'C' ? 14 : 16;

  if (div === 'A') {
    if (club.reputation >= 85) {
      goalType = 'titulo';
      label = 'Brigar pelo Título (Top 2)';
      targetMaxRank = 2;
    } else if (club.reputation >= 81) {
      goalType = 'g4';
      label = 'Classificar no G4 Continental';
      targetMaxRank = 4;
    } else if (club.reputation >= 75) {
      goalType = 'metade_superior';
      label = 'Terminar na Metade Superior (Top 10)';
      targetMaxRank = 10;
    }
  } else if (div === 'B') {
    if (club.reputation >= 73) {
      goalType = 'g4';
      label = 'Brigar pelo Acesso à Série A (Top 4)';
      targetMaxRank = 4;
    } else if (club.reputation >= 69) {
      goalType = 'metade_superior';
      label = 'Campanha segura na Série B (Top 10)';
      targetMaxRank = 10;
    }
  } else {
    if (club.reputation >= 63) {
      goalType = 'g4';
      label = 'Brigar pelo Acesso à Série B (Top 4)';
      targetMaxRank = 4;
    } else if (club.reputation >= 60) {
      goalType = 'metade_superior';
      label = 'Metade superior na Série C (Top 10)';
      targetMaxRank = 10;
    }
  }

  return {
    goalType,
    label,
    targetMaxRank,
    youthFocusPromised: false,
    agreedBudgetMillions: club.budgetMillions,
    negotiated: false,
  };
}

// Um pedido nasce de uma partida específica e chega só no dia seguinte.
// Não recriar eventos com base no histórico ao carregar um save antigo.
export function schedulePlayerRequest(save: GameSave, club: Club, played: Fixture, next: Fixture) {
  const dateIso = addDays(played.dateIso, 1);
  if (dateIso > next.dateIso || dateIso <= save.currentDateIso) return;
  const recent = (days: number, kind?: PlayerInboxMessage['kind'], id?: string) =>
    save.playerMessages.some(m => m.dateIso && calendarDays(m.dateIso, dateIso) < days &&
      (!kind || m.kind === kind) && (!id || m.playerId === id));
  if (recent(7) || save.playerMessages.some(m => !m.resolved)) return;

  const starters = new Set(club.tactic.slots.map(s => s.playerId));
  const candidates = club.players.filter(p => canBeSelected(p) && !suspended(p, next.competition)
    && !recent(60, undefined, p.id) && !save.playerMessages.some(m => m.playerId === p.id && isPromise(m)));
  const shortRest = calendarDays(played.dateIso, next.dateIso) <= 4;
  const tired = shortRest && !recent(21, 'rest_or_leave') && candidates
    .filter(p => starters.has(p.id) && played.ratings?.[p.id] != null && p.stamina < 65)
    .sort((a,b) => a.stamina - b.stamina)[0];
  const subs = new Set(played.events.filter(e => e.type === 'sub' && e.teamId === club.id).map(e => e.playerId));
  const standout = !recent(21, 'play_time') && candidates
    .filter(p => !starters.has(p.id) && subs.has(p.id) && (played.ratings?.[p.id] ?? 0) >= 7.3)
    .sort((a,b) => played.ratings![b.id] - played.ratings![a.id])[0];
  const player = tired || standout;
  if (!player) return;

  save.pendingPlayerRequest = {
    id: `request-${save.seasonYear}-${played.id}-${player.id}`,
    fixtureId: next.id, dateIso, roundCreated: next.round, resolved: false,
    playerId: player.id, playerName: player.name,
    kind: tired ? 'rest_or_leave' : 'play_time',
    text: tired
      ? 'Professor, terminei o jogo no limite e o intervalo é curto. Posso começar no banco na próxima partida?'
      : `Professor, entrei bem e tirei ${played.ratings![player.id].toFixed(1).replace('.', ',')}. Posso começar jogando na próxima partida?`,
  };
}

function isPromise(m: PlayerInboxMessage) {
  return m.chosenPromise === 'play_next' || m.chosenPromise === 'rest_next';
}

export function deliverPlayerRequest(save: GameSave, next: Fixture): boolean {
  const m = save.pendingPlayerRequest;
  if (!m || !m.dateIso || m.dateIso > save.currentDateIso) return false;
  delete save.pendingPlayerRequest;
  const player = save.clubs.find(c => c.id === save.userClubId)?.players.find(p => p.id === m.playerId);
  if (m.fixtureId !== next.id || !player || !canBeSelected(player) || suspended(player, next.competition)) return false;
  const active = save.playerMessages.filter(old => !old.resolved || isPromise(old));
  const history = save.playerMessages.filter(old => old.resolved && !isPromise(old)).slice(0, 14);
  save.playerMessages = [m, ...active, ...history];
  return true;
}

export function evaluatePlayerPromisesPostMatch(
  save: GameSave,
  userClub: Club,
  starterIdsPlayed: Set<string>,
  eligible: Set<string>,
  fixtureId: string,
): string[] {
  const feedbackLogs: string[] = [];

  for (const msg of save.playerMessages) {
    if (!msg.resolved && (!msg.fixtureId || msg.fixtureId === fixtureId)) {
      msg.resolved = true;
      msg.outcome = 'expired';
    }
    if (!msg.resolved || !isPromise(msg)) continue;
    if (!msg.fixtureId && msg.roundCreated < save.currentRound - 1) {
      // Nos saves anteriores, pedidos antigos já não eram cobrados.
      msg.outcome = 'expired';
      delete msg.chosenPromise;
      continue;
    }
    const player = userClub.players.find(p => p.id === msg.playerId);
    if (!player) {
      msg.outcome = 'expired';
      delete msg.chosenPromise;
      continue;
    }
    if (!eligible.has(msg.playerId) && !starterIdsPlayed.has(msg.playerId)) continue;
    msg.outcome = starterIdsPlayed.has(msg.playerId) === (msg.chosenPromise === 'play_next') ? 'kept' : 'broken';

    if (msg.chosenPromise === 'play_next') {
      if (starterIdsPlayed.has(player.id)) {
        player.intimacy = Math.min(100, player.intimacy + 14);
        player.morale = Math.min(99, player.morale + 10);
        feedbackLogs.push(`✅ ${player.name} ficou muito satisfeito por você cumprir a promessa de escalá-lo (+14 intimidade).`);
      } else {
        player.intimacy = Math.max(5, player.intimacy - 22);
        player.morale = Math.max(20, player.morale - 16);
        feedbackLogs.push(`⚠️ ${player.name} ficou revoltado por você não escalá-lo após prometer (-22 intimidade)!`);
      }
      msg.chosenPromise = undefined;
    } else if (msg.chosenPromise === 'rest_next') {
      if (!starterIdsPlayed.has(player.id)) {
        player.intimacy = Math.min(100, player.intimacy + 10);
        player.morale = Math.min(99, player.morale + 6);
        feedbackLogs.push(`✅ ${player.name} agradeceu por ser poupado como combinado (+10 intimidade).`);
      } else {
        // Exatamente o que o usuário pediu: se escalar no próximo jogo quando pediu liberação/descanso, diminui intimidade!
        player.intimacy = Math.max(5, player.intimacy - 20);
        player.morale = Math.max(20, player.morale - 14);
        feedbackLogs.push(`⚠️ ${player.name} perdeu confiança após você escalá-lo mesmo ele pedindo descanso/liberação (-20 intimidade)!`);
      }
      msg.chosenPromise = undefined;
    }
  }

  return feedbackLogs;
}

const HOT_PERSONALITIES: PersonalityType[] = ['Decidido', 'Líder Carismático', 'Líder Natural', 'Temperamental'];
const COMPETITIVE_PERSONALITIES: PersonalityType[] = [
  'Decidido',
  'Perfeccionista',
  'Líder Carismático',
  'Líder Natural',
  'Profissional Exemplar',
];
const DISCIPLINED_PERSONALITIES: PersonalityType[] = ['Cidadão Modelo', 'Profissional Exemplar', 'Perfeccionista'];
const SALTY_PERSONALITIES: PersonalityType[] = ['Temperamental', 'Líder Carismático'];
const LAZY_PERSONALITIES: PersonalityType[] = ['Preguiçoso', 'Indiferente'];

function userRecentResults(save: GameSave, n: number): Array<'V' | 'E' | 'D'> {
  const played = save.fixtures
    .filter(
      (f) => f.played && (f.homeClubId === save.userClubId || f.awayClubId === save.userClubId)
    )
    .sort((a, b) => a.round - b.round)
    .slice(-n);
  return played.map((f) => {
    const mine = f.homeClubId === save.userClubId ? f.homeGoals : f.awayGoals;
    const theirs = f.homeClubId === save.userClubId ? f.awayGoals : f.homeGoals;
    return mine > theirs ? 'V' : mine === theirs ? 'E' : 'D';
  });
}

export function getPressContextKind(
  save: GameSave,
  userClub: Club,
  opp: Club,
  isDerby: boolean
): PressContextKind {
  if (isDerby) return 'derby';
  const last2 = userRecentResults(save, 2);
  if (
    save.boardConfidence < 45 ||
    save.fanConfidence < 40 ||
    Boolean(save.boardProbation?.active) ||
    (last2.length === 2 && last2.every((r) => r === 'D'))
  ) {
    return 'crise';
  }
  const fx = [...(save.cupFixtures??[]),...save.fixtures].find(
    (f) =>
      f.round === save.currentRound &&
      !f.played &&
      ((f.homeClubId === userClub.id && f.awayClubId === opp.id)||(f.awayClubId === userClub.id && f.homeClubId === opp.id))
  );
  const isHome = fx ? fx.homeClubId === userClub.id : true;
  const repGap = userClub.reputation - opp.reputation;
  if (!isHome && (repGap <= -4 || (opp.manager.stars >= 4 && opp.manager.stars > userClub.manager.stars))) {
    return 'zebra_fora';
  }
  if (isHome && repGap >= 4) return 'favorito_casa';
  return 'equilibrado';
}

export const PRESS_CONTEXT_BADGE: Record<PressContextKind, { label: string; cls: string; hint: string }> = {
  derby: {
    label: '🔥 Clássico',
    cls: 'bg-rose-500/20 border-rose-500/60 text-rose-200',
    hint: 'A torcida cobra sangue nos olhos: Provocar rende mais, Humilde irrita a arquibancada.',
  },
  crise: {
    label: '🚨 Momento de Crise',
    cls: 'bg-orange-500/20 border-orange-500/60 text-orange-200',
    hint: 'Imprensa pressiona forte: Blindar salva o moral, Provocar tem risco de bumerangue 50% maior.',
  },
  zebra_fora: {
    label: '✈️ Zebra Fora de Casa',
    cls: 'bg-sky-500/20 border-sky-500/60 text-sky-200',
    hint: 'Rival gigante: Humilde vira arma tática; Confiante pode ser ironizado se der zebra.',
  },
  favorito_casa: {
    label: '🏟️ Favorito em Casa',
    cls: 'bg-emerald-500/20 border-emerald-500/60 text-emerald-200',
    hint: 'Risco de salto alto: Confiante pode acomodar os preguiçosos; Humilde demais irrita a torcida.',
  },
  equilibrado: {
    label: '⚔️ Duelo Equilibrado',
    cls: 'bg-slate-500/20 border-slate-500/60 text-slate-200',
    hint: 'Disputa aberta: escolha o tom que combina com a personalidade do seu elenco.',
  },
};

export function getPressRepeatLevel(save: GameSave, tone: PressTone): 0 | 1 | 2 {
  const recent = save.recentPressTones ?? [];
  let n = 0;
  for (let i = recent.length - 1; i >= 0 && recent[i] === tone; i--) n++;
  return Math.min(2, n) as 0 | 1 | 2;
}

export function getPressToneCardInfo(
  tone: PressTone,
  ctx: PressContextKind
): { title: string; gain: string; risk: string } {
  switch (tone) {
    case 'provocar':
      return {
        title: '🔥 Provocar Rival',
        gain: `+${ctx === 'derby' ? 7 : 5}% Torcida • Decididos/Líderes +5 Moral • Ataque +6%`,
        risk: `-3% Diretoria • Rival mordido (+25% faltas) • Perdeu/empatou = bumerangue${ctx === 'crise' ? ' x1.5!' : '!'}`,
      };
    case 'confiante':
      return {
        title: '💪 Confiante',
        gain: '+3% Torcida • Competitivos +4 Moral • Ataque +4%',
        risk:
          ctx === 'favorito_casa'
            ? 'Preguiçosos -4 Moral • Defesa -3% • Perder em casa cobra caro'
            : ctx === 'zebra_fora'
            ? '-2% Torcida (ironia) • Defesa -3% • Perder cobra caro'
            : 'Defesa -3% • Perder em casa cobra -5% Torcida / -4% Diretoria',
      };
    case 'humilde':
      return {
        title: '🤝 Humilde',
        gain: '+3% Diretoria • Disciplinados +4 Moral • Defesa +5% e -15% faltas',
        risk:
          ctx === 'derby' || ctx === 'favorito_casa'
            ? '-5% Torcida (discurso covarde!) • Temperamentais -3 Moral'
            : '-3% Torcida • Temperamentais -3 Moral',
      };
    case 'blindar':
      return {
        title: '🛡️ Blindar Elenco',
        gain: `+${ctx === 'crise' ? 8 : 6} Moral geral • +4 Intimidade • Equipe estável`,
        risk: '-4% Diretoria (passa pano) • Se perder, paga a conta: -5% Diretoria',
      };
  }
}

export function generatePressConference(
  save: GameSave,
  userClub: Club,
  nextOpponent: Club | null,
  isDerby: boolean
): PressConferenceItem | null {
  if (!nextOpponent) return null;
  const nextFixture=[...(save.cupFixtures??[]),...(save.continentalFixtures??[]),...save.fixtures].find(f=>!f.played&&f.round===save.currentRound&&((f.homeClubId===userClub.id&&f.awayClubId===nextOpponent.id)||(f.awayClubId===userClub.id&&f.homeClubId===nextOpponent.id)));
  const alreadyThisRound=save.pressConferences.some(p=>nextFixture&&p.fixtureId?p.fixtureId===nextFixture.id&&p.seasonYear===save.seasonYear:p.round===save.currentRound&&(p.seasonYear===save.seasonYear||(!p.seasonYear&&!p.answered)));
  if(alreadyThisRound)return null;
  const ctx=getPressContextKind(save,userClub,nextOpponent,isDerby);
  const opp=nextOpponent;
  const selection=nextPressQuestion(save,userClub,opp,isDerby);
  const stint=save.careerMemory?.stints.find(st=>st.clubId===opp.id);
  if(nextFixture?.homeClubId===opp.id&&nextFixture.continentalStage!=='Final'&&stint?.exitReason==='dismissed'&&stint.dismissalGoal){
    selection.question='Na sua saída do '+opp.shortName+', a meta era “'+stint.dismissalGoal+'”. O que muda ao voltar como visitante?';
  }
  const quotes=save.life?.quotes??[];
  const earlier=quotes.find(q=>!q.used&&q.club===userClub.id&&(q.year<save.seasonYear||save.currentRound-q.round>=5));
  const rookie=userClub.players.find(p=>p.stats.jogos===1&&(p.academyClubId??p.promotedAtClub)===userClub.id);
  const returning=nextOpponent.players.find(p=>p.formerClubIds?.includes(userClub.id));
  const follow=earlier&&!stint?.dismissalGoal&&(rookie||returning||isDerby||save.currentRound%5===0);
  if(earlier&&follow){
    selection.journalistName=earlier.by;selection.portalAccountId=earlier.account;selection.outletName=earlier.outlet;
    const intro='Em '+earlier.day.split('-').reverse().join('/')+', você disse “'+earlier.quote+'”. ';
    const angle=earlier.by.length%3;
    selection.question=intro+(rookie?'Depois da estreia de '+rookie.name+', como dar sequência à base?':returning?'Como o grupo se prepara para reencontrar '+returning.name+'?':
      angle===0?'Que ajuste de campo traduz essa ideia contra o '+opp.shortName+'?':angle===1?'O que a torcida pode cobrar hoje?':'O que mudou na sua avaliação do elenco?');
  }
  const labels: Record<PressContextKind, string> = {
    derby: `🔥 Coletiva Pré-Clássico vs ${opp.name}`,
    crise: `🚨 Coletiva em Momento de Crise vs ${opp.name}`,
    zebra_fora: `✈️ Coletiva Pré-Jogo Fora vs ${opp.name}`,
    favorito_casa: `🏟️ Coletiva de Favorito vs ${opp.name}`,
    equilibrado: `🎙️ Coletiva da Rodada ${save.currentRound} vs ${opp.name}`,
  };

  return {
    id: `press-${save.seasonYear}-${nextFixture?.id??save.currentRound}-${userClub.id}`,
    fixtureId:nextFixture?.id,seasonYear:save.seasonYear,
    ...selection,followUp:follow?earlier?.day:undefined,
    round:save.currentRound,
    contextLabel:labels[ctx],contextKind:ctx,
    answered: false,
  };
}

export function resolvePressConferenceAnswer(
  save: GameSave,
  pressId: string,
  tone: PressTone,
  rude=false
): { nextSave: GameSave; post: SocialPost | null } {
  const nextSave = structuredClone(save);
  const press = nextSave.pressConferences.find((p) => p.id === pressId);
  const userClub = nextSave.clubs.find((c) => c.id === nextSave.userClubId);
  if (!press || !userClub || press.answered) return { nextSave, post: null };

  const ctx: PressContextKind = press.contextKind ?? 'equilibrado';
  const repeat = getPressRepeatLevel(save, tone);
  const scale = repeat === 0 ? 1 : repeat === 1 ? 0.5 : 0;

  press.answered = true;
  press.chosenTone = tone;

  press.rude = rude && tone==='provocar';
  const quote = press.quote = pressReply(press,tone,press.rude);
  const w=life(nextSave);
  const old=w.quotes?.find(q=>q.day===press.followUp&&q.by===press.journalistName&&q.club===userClub.id);
  if(old)old.used=true;
  if(quote)w.quotes=[{by:press.journalistName,account:press.portalAccountId,outlet:press.outletName??'Coletiva',quote,club:userClub.id,day:save.currentDateIso,round:save.currentRound,year:save.seasonYear},...w.quotes??[]].slice(0,15);
  let fan = 0;
  let board = 0;
  let moraleAll = 0;
  let intimAll = 0;
  let moraleOf: (p: Club['players'][number]) => number = () => 0;
  let effect: PressMatchEffect = {
    round: save.currentRound,
    tone,
    contextKind: ctx,
    label: '',
    atkMult: 1,
    defMult: 1,
    pressMult: 1,
    foulMult: 1,
    rivalAtkMult: 1,
    rivalFoulMult: 1,
    shield: false,
    boomerangMult: 1,
  };
  const lerp = (m: number) => 1 + (m - 1) * scale;

  if (tone === 'confiante') {
    fan = Math.round(3 * scale);
    if (ctx === 'zebra_fora') fan -= 2;
    moraleOf = (p) =>
      (COMPETITIVE_PERSONALITIES.includes(p.personality) ? Math.round(4 * scale) : 0) -
      (ctx === 'favorito_casa' && LAZY_PERSONALITIES.includes(p.personality) ? 4 : 0);
    effect = {
      ...effect,
      atkMult: lerp(1.04),
      defMult: 0.97,
      label: '💪 Postura Confiante: Ataque +4% • Defesa -3%',
    };
  } else if (tone === 'humilde') {
    board = Math.round(3 * scale);
    fan = ctx === 'derby' || ctx === 'favorito_casa' ? -5 : ctx === 'zebra_fora' ? -1 : -3;
    moraleOf = (p) =>
      (DISCIPLINED_PERSONALITIES.includes(p.personality) ? Math.round(4 * scale) : 0) -
      (SALTY_PERSONALITIES.includes(p.personality) ? 3 : 0);
    effect = {
      ...effect,
      defMult: lerp(1.05),
      foulMult: lerp(0.85),
      shield: scale > 0,
      label: '🤝 Postura Tática: Defesa +5% • -15% faltas • Escudo contra crise',
    };
  } else if (tone === 'provocar') {
    fan = Math.round((ctx === 'derby' ? 7 : 5) * scale);
    board = press.rude ? -8 : -3;
    moraleOf = (p) =>
      (HOT_PERSONALITIES.includes(p.personality) ? Math.round(5 * scale) : 0) -
      (p.personality === 'Inconstante' ? 3 : 0);
    effect = {
      ...effect,
      atkMult: lerp(1.06),
      pressMult: lerp(1.06),
      rivalAtkMult: 1.05,
      rivalFoulMult: 1.25,
      boomerangMult: ctx === 'crise' ? 1.5 : 1,
      label: '🔥 Clima Quente: Ataque +6% • Rival mordido (+5% raça, +25% faltas)',
    };
  } else {
    board = -4;
    fan = ctx === 'crise' ? -2 : 0;
    moraleAll = Math.round((ctx === 'crise' ? 8 : 6) * Math.max(scale, 0));
    intimAll = Math.round(4 * scale);
    effect = {
      ...effect,
      atkMult: lerp(1.02),
      defMult: lerp(1.03),
      label: '🛡️ Grupo Blindado: Estabilidade mental +3% • Ataque +2%',
    };
  }

  // ANTI-SPAM: "Discurso Manjado" — repetir o mesmo tom derruba bônus e gera crítica!
  let repeatNote = '';
  if (repeat === 1) {
    fan -= 2;
    repeatNote = ' ⚠️ Discurso repetitivo (bônus pela metade, -2% Torcida).';
  } else if (repeat === 2) {
    fan -= 3;
    moraleAll -= 3;
    repeatNote = ' ⚠️ Discurso manjado! Sem bônus e elenco ignorou (-3 Moral).';
  }

  nextSave.fanConfidence = Math.min(100, Math.max(0, nextSave.fanConfidence + fan));
  nextSave.boardConfidence = Math.min(100, Math.max(0, nextSave.boardConfidence + board));
  for (const p of userClub.players) {
    const delta = moraleAll + moraleOf(p);
    p.morale = Math.min(99, Math.max(25, p.morale + delta));
    if (intimAll > 0) p.intimacy = Math.min(100, (p.intimacy ?? 70) + intimAll);
  }

  nextSave.activePressEffect = effect;
  nextSave.recentPressTones = [...(nextSave.recentPressTones ?? []), tone].slice(-3);

  const fmt = (n: number, label: string) => (n === 0 ? null : `${label} ${n > 0 ? '+' : ''}${n}%`);
  press.summary =
    [fmt(fan, 'Torcida'), fmt(board, 'Diretoria'), moraleAll !== 0 ? `Moral ${moraleAll > 0 ? '+' : ''}${moraleAll}` : null]
      .filter(Boolean)
      .join(' • ') + ` • ${effect.label}${repeatNote}`;

  const post: SocialPost = {
    id: `press-post-${Date.now()}`,
    accountId: press.portalAccountId,
    dateLabel: `Rodada ${save.currentRound}`,
    headline: press.rude ? `${save.managerName} mostra o dedo do meio ao vivo e irrita a diretoria` :
      `${save.managerName} sobre ${userClub.shortName} — “${quote.split(/[.!?]/)[0]}”`,
    body: `“${quote}” — ${press.journalistName}, ${press.outletName??"Coletiva"}.`,
    hashtags: [`#${userClub.shortName}`, '#Coletiva', tone === 'provocar' ? '#ClimaQuente' : '#Bastidores'],
    likes: 1850 + Math.floor(Math.random() * 2600),
    reposts: 420 + Math.floor(Math.random() * 750),
    replies: 210 + Math.floor(Math.random() * 420),
    isBreaking: tone === 'provocar',
    relatedClubIds: [userClub.id],
  };

  nextSave.socialPosts = [post, ...nextSave.socialPosts].slice(0, 65);
  return { nextSave, post };
}

/**
 * EFEITO BUMERANGUE / PROFETA: avalia o resultado da partida contra o que o técnico disse na coletiva.
 * Muta `nextSave` e consome `activePressEffect`.
 */
export function evaluatePressPostMatch(
  nextSave: GameSave,
  userClub: Club,
  outcome: 'win' | 'draw' | 'loss',
  wasHome: boolean,
  round: number
): void {
  const eff = nextSave.activePressEffect;
  if (!eff) return;
  nextSave.activePressEffect = null;

  const clampPct = (v: number) => Math.min(100, Math.max(0, v));
  const addPost = (accountId: string, headline: string, body: string, breaking = true) => {
    nextSave.socialPosts.unshift({
      id: `press-after-${round}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      accountId,
      dateLabel: `Rodada ${round}`,
      headline,
      body,
      hashtags: [`#${userClub.shortName}`, '#Coletiva'],
      likes: 2400 + Math.floor(Math.random() * 1800),
      reposts: 520,
      replies: 310,
      isBreaking: breaking,
    });
  };

  if (eff.tone === 'provocar') {
    if (outcome === 'win') {
      nextSave.fanConfidence = clampPct(nextSave.fanConfidence + 6);
      nextSave.boardConfidence = clampPct(nextSave.boardConfidence + 4);
      addPost(
        'acc-torcida',
        `PROFETA! ${nextSave.managerName} provocou e entregou em campo!`,
        `Depois da coletiva quente, o ${userClub.name} calou o adversário e a arquibancada explode de orgulho! 🔥`
      );
    } else {
      const b = eff.boomerangMult;
      const fanLoss = Math.round((outcome === 'loss' ? 10 : 6) * b);
      const boardLoss = Math.round((outcome === 'loss' ? 8 : 5) * b);
      nextSave.fanConfidence = clampPct(nextSave.fanConfidence - fanLoss);
      nextSave.boardConfidence = clampPct(nextSave.boardConfidence - boardLoss);
      for (const p of userClub.players) p.morale = Math.max(25, p.morale - 7);
      addPost(
        'acc-lancetotal',
        `FALOU DEMAIS? ${nextSave.managerName} provoca e ${outcome === 'loss' ? 'perde' : 'só empata'}!`,
        `Depois das declarações ousadas na coletiva, o ${userClub.name} não correspondeu em campo: -${fanLoss}% Torcida, -${boardLoss}% Diretoria e vestiário abalado (-7 Moral).`
      );
    }
  } else if (eff.tone === 'confiante') {
    if (outcome === 'win') {
      nextSave.boardConfidence = clampPct(nextSave.boardConfidence + 2);
    } else if (outcome === 'loss' && (wasHome || eff.contextKind === 'favorito_casa')) {
      nextSave.fanConfidence = clampPct(nextSave.fanConfidence - 5);
      nextSave.boardConfidence = clampPct(nextSave.boardConfidence - 4);
      addPost(
        'acc-lancetotal',
        `SALTO ALTO? ${nextSave.managerName} cravou confiança e ${userClub.shortName} tropeça!`,
        `A imprensa cobra pés no chão após a derrota depois do discurso confiante (-5% Torcida, -4% Diretoria).`,
        false
      );
    } else if (outcome === 'draw') {
      nextSave.fanConfidence = clampPct(nextSave.fanConfidence - 2);
    }
  } else if (eff.tone === 'humilde') {
    if (outcome === 'loss' && eff.shield) {
      nextSave.boardConfidence = clampPct(nextSave.boardConfidence + 3);
    }
  } else if (eff.tone === 'blindar' && outcome === 'loss') {
    nextSave.boardConfidence = clampPct(nextSave.boardConfidence - 5);
    for (const p of userClub.players) p.intimacy = Math.min(100, (p.intimacy ?? 70) + 2);
    addPost(
      'acc-lancetotal',
      `${nextSave.managerName} assume a culpa e blinda o elenco do ${userClub.shortName}`,
      `Após a derrota, o técnico bancou a pressão sozinho: diretoria cobra (-5%), mas o vestiário fechou ainda mais com ele (+2 Intimidade).`,
      false
    );
  }
}

export function generateClubOffers(save: GameSave, mode: 'promotion' | 'rebuild'): ClubOffer[] {
  if (save.careerMemory) return buildReputationClubOffers(save, mode);
  const userClub = save.clubs.find((c) => c.id === save.userClubId);
  const myRep = userClub?.reputation ?? 75;

  const candidates = save.clubs
    .filter((c) => c.id !== save.userClubId)
    .filter((c) => (mode === 'promotion' ? c.reputation >= myRep + 2 : c.reputation <= myRep))
    .sort((a, b) => (mode === 'promotion' ? b.reputation - a.reputation : b.reputation - a.reputation))
    .slice(0, 3);

  const pool = candidates.length > 0 ? candidates : save.clubs.filter((c) => c.id !== save.userClubId).slice(0, 3);

  return pool.map((c) => ({
    clubId: c.id,
    clubName: c.name,
    reputation: c.reputation,
    budgetMillions: c.budgetMillions,
    reason:
      mode === 'promotion'
        ? `Impressionados com sua campanha de destaque, querem você para liderar um projeto maior!`
        : `Oportunidade imediata para reconstruir sua carreira e dar a volta por cima na temporada.`,
  }));
}
