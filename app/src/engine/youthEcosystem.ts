import {ensureFootProfile} from './roles';
import {generateFoot} from './footwork';
import {retirement} from './clubLife';
import type { Club, GameSave, MacroPosition, Player, PlayerAttributes, RoleId } from './types';
import { hashSeed } from './cutscene/scenes';
import { resolvePersonality } from './personalities';
import { ensureClubShirtNumbers } from './shirtNumbers';
import { availableCash, contractOf, repairTactics } from './transferMarket';
import { recordMoney } from './phase2Finance';
import { createAvatarConfigFromDNA, normalizeAvatarConfig } from './characterDNA';

export type AcademyFocus = 'equilibrado' | 'tecnico_posse' | 'fisico_transicao' | 'defensivo_tatico';

export const ACADEMY_FOCUS_INFO: Record<AcademyFocus, { label: string; desc: string; boostAttrs: (keyof PlayerAttributes)[] }> = {
  equilibrado: {
    label: 'Formação Completa (Equilibrada)',
    desc: 'Revela perfis variados em todos os setores conforme a necessidade do elenco.',
    boostAttrs: ['decisoes', 'trabalhoEmEquipe'],
  },
  tecnico_posse: {
    label: 'Escola Técnica & Posse',
    desc: 'Prioriza passe, visão, primeiro toque e meias construtores / zagueiros de saída.',
    boostAttrs: ['passe', 'visao', 'primeiroToque', 'drible'],
  },
  fisico_transicao: {
    label: 'Velocidade & Transição',
    desc: 'Prioriza velocidade, aceleração, resistência e pontas / atacantes móveis.',
    boostAttrs: ['velocidade', 'acceleration', 'resistencia', 'finalizacao'],
  },
  defensivo_tatico: {
    label: 'Organização & Marcação',
    desc: 'Prioriza posicionamento, antecipação, desarme e volantes/defensores sólidos.',
    boostAttrs: ['posicionamento', 'antecipacao', 'desarme', 'marcacao'],
  },
};

export interface AcademyCohortStats {
  cohortYear: number;
  clubId: string;
  clubName: string;
  intakeCount: number;
  promotedCount: number;
  totalMinutes: number;
  totalGoals: number;
  salesRevenueM: number;
  sellOnRevenueM: number;
  titlesCount: number;
  notableNames: string[];
}

export interface RetiredStaffCandidate {
  id: string;
  originPlayerId: string;
  name: string;
  nationality: string;
  retiredYear: number;
  formerClubName: string;
  stars: 2 | 3 | 4 | 5;
  specialty: 'Tática' | 'Defesa' | 'Ataque' | 'Transição';
  feeM: number;
}

export interface LoanDestinationOption {
  clubId: string;
  clubName: string;
  division: 'A' | 'B' | 'C';
  competitorsBetter: number;
  competitorsTotal: number;
  expectedRole: 'Titular imediato' | 'Disputa posição' | 'Reserva';
  wageShare: number;
  fitScore: number;
}

const FIRST_NAMES = [
  'Cauã', 'João Pedro', 'Breno', 'Vitor Hugo', 'Enzo', 'Thales', 'Matheus', 'Ryan', 'Henrique',
  'Davi', 'Lucas', 'Gabriel', 'Pedro Henrique', 'Guilherme', 'Igor', 'Rafael', 'Kauan', 'Murilo',
  'Luan', 'Yuri', 'Vinícius', 'Tiago', 'Eduardo', 'Bernardo',
];
const LAST_NAMES = [
  'Moura', 'Teixeira', 'Silveira', 'Queiroz', 'Ramos', 'Lacerda', 'Duarte', 'Ferreira', 'Pinto',
  'Andrade', 'Nogueira', 'Rocha', 'Cardoso', 'Cavalcanti', 'Borges', 'Mendes', 'Araújo', 'Ribeiro',
  'Santana', 'Fonseca', 'Rezende', 'Correia', 'Barros', 'Monteiro',
];

function seededRand(seed: number): () => number {
  let x = (seed >>> 0) || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function pickRoleForMacro(macro: MacroPosition, focus: AcademyFocus, rand: () => number): RoleId {
  if (macro === 'GOL') return focus === 'tecnico_posse' ? 'gk_sweeper' : 'gk_classic';
  if (macro === 'DEF') {
    const pool: RoleId[] =
      focus === 'tecnico_posse' ? ['cb_ball_playing', 'ifb_inverted', 'wb_attack']
        : focus === 'fisico_transicao' ? ['wb_attack', 'fb_classic', 'cb_stopper']
          : ['cb_classic', 'cb_stopper', 'fb_classic'];
    return pool[Math.floor(rand() * pool.length)];
  }
  if (macro === 'MEI') {
    const pool: RoleId[] =
      focus === 'tecnico_posse' ? ['am_playmaker', 'dm_regista', 'cm_mezzala']
        : focus === 'defensivo_tatico' ? ['dm_destroyer', 'cm_box_to_box', 'dm_regista']
          : ['cm_box_to_box', 'am_playmaker', 'cm_mezzala'];
    return pool[Math.floor(rand() * pool.length)];
  }
  const pool: RoleId[] =
    focus === 'tecnico_posse' ? ['st_false9', 'wg_inverted', 'st_pressing']
      : focus === 'fisico_transicao' ? ['wg_inverted', 'wg_classic', 'st_pressing']
        : ['st_target', 'wg_classic', 'st_pressing'];
  return pool[Math.floor(rand() * pool.length)];
}

/** Generates balanced, academy-focus-shaped youth intake calibrated to club & league positional gaps. */
export function generateBalancedYouthIntake(
  club: Club,
  seasonYear: number,
  neededPositions?: MacroPosition[]
): Player[] {
  const lv = club.facilities.youthAcademy.level;
  const excellence = Boolean(club.youthExcellenceCenter);
  const focus: AcademyFocus = club.academyFocus ?? 'equilibrado';
  const focusInfo = ACADEMY_FOCUS_INFO[focus];
  const rand = seededRand(hashSeed(`${club.id}|youth|${seasonYear}|${lv}|${focus}`));

  // Decide positional slots: always at least 1 of each sector + optional extra for weak position
  const baseMacros: MacroPosition[] = ['GOL', 'DEF', 'MEI', 'ATA'];
  if (neededPositions?.length) {
    for (const pos of neededPositions.slice(0, excellence ? 2 : 1)) {
      baseMacros.push(pos);
    }
  } else if (excellence || lv >= 4) {
    const counts: Record<MacroPosition, number> = { GOL: 0, DEF: 0, MEI: 0, ATA: 0 };
    for (const p of club.players) counts[p.macroPosition]++;
    const rarest = (['DEF', 'MEI', 'ATA'] as MacroPosition[]).sort((a, b) => counts[a] - counts[b])[0];
    baseMacros.push(rarest);
  }

  const divOffset = club.division === 'C' ? -5 : club.division === 'B' ? -2 : 0;

  return baseMacros.map((macro, idx) => {
    const role = pickRoleForMacro(macro, focus, rand);
    const gemRoll = rand();
    const isGem = gemRoll < (0.08 + lv * 0.04 + (excellence ? 0.08 : 0));
    const overall = Math.min(76, Math.max(50, Math.round(54 + lv * 2.6 + divOffset + (isGem ? 4 : 0) + rand() * 5)));
    const potential = Math.min(
      96,
      Math.max(overall + 8, Math.round(69 + lv * 3.8 + (excellence ? 3 : 0) + (isGem ? 6 : 0) + divOffset * 0.6 + rand() * 9))
    );
    const baseAttr = Math.round(((overall - 44) / 46) * 10 + 6);
    const r = (extra = 0) => Math.max(4, Math.min(20, Math.round(baseAttr + extra + (rand() - 0.45) * 5)));

    const attributes: PlayerAttributes = {
      finalizacao: r(macro === 'ATA' ? 2 : 0),
      passe: r(macro === 'MEI' ? 2 : 0),
      visao: r(macro === 'MEI' ? 2 : 0),
      drible: r(macro === 'ATA' ? 1 : 0),
      desarme: r(macro === 'DEF' ? 2 : 0),
      marcacao: r(macro === 'DEF' ? 2 : 0),
      cruzamento: r(),
      reflexos: macro === 'GOL' ? Math.min(20, r(4)) : 5,
      jogoComPes: r(macro === 'GOL' && focus === 'tecnico_posse' ? 2 : 0),
      velocidade: Math.min(20, r(2)),
      resistencia: r(1),
      forca: Math.max(5, r(-1)),
      impulsao: r(macro === 'GOL' || macro === 'DEF' ? 1 : 0),
      posicionamento: r(1),
      antecipacao: r(1),
      decisoes: r(),
      agressividade: r(),
      determinacao: Math.min(20, Math.round(8 + lv * 1.8 + (excellence ? 2 : 0) + rand() * 6)),
      lideranca: Math.min(18, Math.round(6 + rand() * 9)),
    };

    for (const k of focusInfo.boostAttrs) {
      attributes[k] = Math.min(20, (attributes[k] ?? 10) + 2);
    }

    const posBoost = lv * 2 + (excellence ? 2 : 0);
    const hidden = {
      profissionalismo: Math.min(20, Math.max(3, Math.floor(rand() * 14) + posBoost)),
      ambicao: Math.min(20, Math.max(5, Math.floor(rand() * 14) + Math.floor(posBoost * 0.7))),
      lealdade: Math.min(20, Math.max(4, Math.floor(rand() * 14) + lv + 1)),
      pressao: Math.min(20, Math.max(4, Math.floor(rand() * 14) + lv)),
      temperamento: Math.min(20, Math.max(4, Math.floor(rand() * 14) + lv)),
    };

    const personality = resolvePersonality(hidden, attributes.determinacao, attributes.lideranca, true);
    const region = rand() < 0.78 ? 'brasil' : rand() < 0.92 ? 'cone_sul' : 'africa';
    const first = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];

    return ensureFootProfile({
      id: `${club.id}-ng-${seasonYear}-${idx + 1}-${Math.floor(rand() * 900 + 100)}`,
      name: `${first} ${last}`,
      age: 16 + Math.floor(rand() * 2),
      nationality: region === 'brasil' ? 'Brasil' : region === 'cone_sul' ? 'Uruguai' : 'Angola',
      region,
      macroPosition: macro,
      preferredFoot: generateFoot(rand()),
      naturalRole: role,
      attributes,
      hidden,
      personality,
      isNewgen: true,
      academyClubId: club.id,
      academyCohortYear: seasonYear,
      faceSeed: Math.floor(rand() * 999999),
      overall,
      potential,
      stamina: 95,
      morale: 85,
      intimacy: 74,
      injuryDays: 0,
      injuryRisk: 'Baixo',
      wageWeekly: club.division === 'C' ? 2 : club.division === 'B' ? 3 : 4,
      contract: { until: seasonYear + 3, status: 'promessa' },
      marketValue: Number((0.9 + lv * 0.5 + (isGem ? 1.4 : 0)).toFixed(1)),
      stats: { jogos: 0, gols: 0, assistencias: 0, cartoesAmarelos: 0, cartoesVermelhos: 0, notaAcumulada: 0 },
    });
  });
}

/** Toggle Centro de Excelência da Base (PDF p.15: improves gem reveal chance with permanent maintenance). */
export function activateYouthExcellenceCenter(save: GameSave): { save: GameSave; ok: boolean; message: string } {
  const next = structuredClone(save);
  const club = next.clubs.find(c => c.id === next.userClubId);
  if (!club) return { save, ok: false, message: 'Clube indisponível.' };
  if (club.youthExcellenceCenter) return { save, ok: false, message: 'Centro de Excelência já está ativo.' };
  if (club.facilities.youthAcademy.level < 2) {
    return { save, ok: false, message: 'Requer Categorias de Base Nível 2 ou superior.' };
  }
  const cost = 6.0;
  if (availableCash(next, club) < cost) {
    return { save, ok: false, message: `Caixa livre insuficiente (custa R$ ${cost}M + R$ 0,16M/sem de manutenção).` };
  }
  club.youthExcellenceCenter = true;
  recordMoney(next, club, 'Implantação: Centro de Excelência da Base', -cost, 'obra', `youth-exc-${next.seasonYear}`);
  return {
    save: next,
    ok: true,
    message: 'Centro de Excelência inaugurado! +1 vaga de joia por fornada, +POT médio e manutenção de R$ 0,16M/sem.',
  };
}

/** Runs annual retirements, veteran->staff transitions, demographic balancing & cohort tracking across all clubs. */
export function runSeasonYouthAndRetirementCycle(save: GameSave, userClub: Club | undefined): {
  retiredCount: number;
  promotedTotal: number;
  newStaffCount: number;
} {
  save.academyCohorts ??= [];
  save.staffMarket ??= [];
  let retiredCount = 0;
  let promotedTotal = 0;
  let newStaffCount = 0;

  // 1. Update cohort cumulative minutes/goals for current season BEFORE stats reset
  for (const club of save.clubs) {
    for (const p of club.players) {
      if (!p.academyClubId || !p.academyCohortYear) continue;
      let cohort = save.academyCohorts.find(
        c => c.clubId === p.academyClubId && c.cohortYear === p.academyCohortYear
      );
      if (!cohort) {
        const origin = save.clubs.find(x => x.id === p.academyClubId);
        cohort = {
          cohortYear: p.academyCohortYear,
          clubId: p.academyClubId,
          clubName: origin?.name ?? club.name,
          intakeCount: 4,
          promotedCount: 1,
          totalMinutes: 0,
          totalGoals: 0,
          salesRevenueM: 0,
          sellOnRevenueM: 0,
          titlesCount: 0,
          notableNames: [p.name],
        };
        save.academyCohorts.unshift(cohort);
      }
      cohort.totalMinutes += p.stats.minutes ?? 0;
      cohort.totalGoals += p.stats.gols;
      if (!cohort.notableNames.includes(p.name) && cohort.notableNames.length < 5) {
        cohort.notableNames.push(p.name);
      }
    }
  }

  // 2. Process retirements across all clubs with positional safety & veteran -> staff transition
  for (const club of save.clubs) {
    const retiredHere: Player[] = [];
    const remaining: Player[] = [];
    const gkTotal = club.players.filter(p => p.macroPosition === 'GOL').length;
    let gkRetired = 0;

    for (const p of club.players) {
      const retireProb =
        p.age >= 39 ? 0.92
          : p.age === 38 ? 0.72
            : p.age === 37 ? 0.52
              : p.age === 36 ? 0.34
                : p.age === 35 ? 0.18
                  : p.age === 34 ? 0.08
                    : 0;
      const roll = (hashSeed(`${save.id}|retire|${save.seasonYear}|${p.id}`) % 1000) / 1000;
      const canRetire =
        retireProb > 0 &&
        club.players.length - retiredHere.length > 17 &&
        (p.macroPosition !== 'GOL' || gkTotal - gkRetired > 2) &&
        !save.signedSales?.some(s => s.playerId === p.id);

      if (canRetire && roll < retireProb) {
        retiredHere.push(p);
        if (p.macroPosition === 'GOL') gkRetired++;
        retiredCount++;

        // Veteran -> Staff pipeline (PDF p.15: retired veterans compete for staff spots by profile!)
        if ((p.attributes.lideranca >= 13 || p.hidden.profissionalismo >= 14) && save.staffMarket.length < 18) {
          const specialty: RetiredStaffCandidate['specialty'] =
            p.macroPosition === 'DEF' || p.macroPosition === 'GOL' ? 'Defesa'
              : p.macroPosition === 'ATA' ? 'Ataque'
                : p.attributes.visao >= 14 ? 'Tática' : 'Transição';
          const stars = Math.max(2, Math.min(5, Math.round((p.attributes.lideranca + p.hidden.profissionalismo) / 8))) as 2 | 3 | 4 | 5;
          save.staffMarket.unshift({
            id: `staff-${save.seasonYear}-${p.id}`,
            originPlayerId: p.id,
            name: p.name,
            nationality: p.nationality,
            retiredYear: save.seasonYear,
            formerClubName: club.name,
            stars,
            specialty,
            feeM: Number((stars * 1.4).toFixed(1)),
          });
          newStaffCount++;
        }
      } else {
        remaining.push(p);
      }
    }

    if (retiredHere.length) {
      club.players = remaining;
      repairTactics(club);
      if (club.id === userClub?.id) {
        retirement(save,club,retiredHere);
        save.socialPosts.unshift({
          id: `retire-${save.seasonYear}-${club.id}`,
          accountId: 'acc-globobola',
          dateLabel: String(save.seasonYear),
          headline: `APOSENTADORIA: ${retiredHere.map(r => r.name).join(', ')} encerra(m) carreira no ${club.shortName}`,
          body: `Ciclo encerrado nos gramados. Ex-atletas com perfil de liderança podem surgir em Clube → Staff como candidatos à comissão técnica.`,
          hashtags: [`#${club.shortName}`, '#Aposentadoria'],
          likes: 1240,
          reposts: 185,
          replies: 74,
        });
      }
    }
  }

  save.staffMarket = save.staffMarket.slice(0, 14);

  // 3. Graduating U-20 & balanced new U-18 intake per club matching positional retirements
  for (const club of save.clubs) {
    const younger = club.youthSub18 ?? [];
    const older = club.youthSub20 ?? [];
    for (const p of [...younger, ...older]) {
      p.age++;
      p.seasonGrowth = 0;
      p.academyClubId ??= club.id;
      p.academyCohortYear ??= save.seasonYear - 2;
      p.contract = { status: 'promessa', until: save.seasonYear + Math.max(1, 22 - p.age) };
    }

    const up = younger.filter(p => p.age >= 19);
    const graduating = older.filter(p => p.age >= 21).sort((a, b) => b.overall - a.overall);
    const promotedNames: string[] = [];
    const releasedNames: string[] = [];

    for (const p of graduating) {
      const peers = club.players.filter(q => q.macroPosition === p.macroPosition);
      const avgPeer = peers.reduce((sum, q) => sum + q.overall, 0) / Math.max(1, peers.length);
      const minPosNeeded = p.macroPosition === 'GOL' ? 3 : p.macroPosition === 'ATA' ? 4 : 6;
      const needsSlot = peers.length < minPosNeeded;
      if (club.players.length < 32 && (p.overall >= avgPeer - 7 || needsSlot || p.potential >= 80)) {
        p.promotedAtClub=club.id;
        club.players.push(p);
        promotedNames.push(p.name);
        promotedTotal++;
      } else {
        delete p.contract;
        (save.freeAgents ??= []).push(p);
        releasedNames.push(p.name);
      }
    }

    // Identify missing macro positions for balanced intake
    const posTargets: Record<MacroPosition, number> = { GOL: 3, DEF: 7, MEI: 7, ATA: 5 };
    const missing = (['GOL', 'DEF', 'MEI', 'ATA'] as MacroPosition[])
      .filter(pos => club.players.filter(p => p.macroPosition === pos).length < posTargets[pos]);

    const newIntake = generateBalancedYouthIntake(club, save.seasonYear, missing);
    club.youthSub20 = [...older.filter(p => p.age < 21), ...up].slice(0, 10);
    club.youthSub18 = [...younger.filter(p => p.age < 19), ...newIntake].slice(0, 10);

    if (!club.youthSub20.some(p => p.macroPosition === 'GOL')) {
      const keeper = generateBalancedYouthIntake(club, save.seasonYear)[0];
      keeper.id += '-sub20';
      keeper.age = 18;
      club.youthSub20.push(keeper);
    }

    // Ensure minimum 2 GKs & 18 players in first team for AI clubs over 10+ seasons
    if (club.id !== userClub?.id) {
      while (club.players.filter(p => p.macroPosition === 'GOL').length < 2 && club.players.length < 32) {
        const subGk: Player = club.youthSub20.find(p => p.macroPosition === 'GOL') ?? generateBalancedYouthIntake(club, save.seasonYear)[0];
        club.youthSub20 = club.youthSub20.filter((p: Player) => p.id !== subGk.id);
        subGk.contract = contractOf(subGk, save.seasonYear);
        club.players.push(subGk);
      }
      while (club.players.length < 18 && club.youthSub20.length > 0) {
        const best: Player = [...club.youthSub20].sort((a, b) => b.overall - a.overall)[0];
        club.youthSub20 = club.youthSub20.filter((p: Player) => p.id !== best.id);
        best.contract = contractOf(best, save.seasonYear);
        club.players.push(best);
      }
    }

    // Track cohort record for user club
    if (club.id === userClub?.id) {
      save.academyCohorts.unshift({
        cohortYear: save.seasonYear,
        clubId: club.id,
        clubName: club.name,
        intakeCount: newIntake.length,
        promotedCount: promotedNames.length,
        totalMinutes: 0,
        totalGoals: 0,
        salesRevenueM: 0,
        sellOnRevenueM: 0,
        titlesCount: 0,
        notableNames: newIntake.slice(0, 3).map(p => p.name),
      });
      save.socialPosts.unshift({
        id: 'academy-' + save.seasonYear,
        accountId: 'acc-globobola',
        dateLabel: String(save.seasonYear),
        headline: `Nova fornada ${save.seasonYear} (${ACADEMY_FOCUS_INFO[club.academyFocus ?? 'equilibrado'].label})`,
        body: `${newIntake.length} novos no Sub-18 · ${up.length} subiram ao Sub-20 · Promovidos: ${promotedNames.join(', ') || 'nenhum'} · Dispensados: ${releasedNames.length}.`,
        hashtags: ['#Base'],
        likes: 0,
        reposts: 0,
        replies: 0,
      });
    }

    ensureClubShirtNumbers(club);
  }

  // Keep freeAgents pool healthy and bounded (max 36 for mobile performance!)
  if (save.freeAgents && save.freeAgents.length > 36) {
    save.freeAgents = [...save.freeAgents]
      .sort((a, b) => (b.overall + (b.age <= 24 ? 5 : 0)) - (a.overall + (a.age <= 24 ? 5 : 0)))
      .slice(0, 36);
  }
  save.academyCohorts = save.academyCohorts.slice(0, 16);

  return { retiredCount, promotedTotal, newStaffCount };
}

/** Hire a retired veteran from staffMarket as your new Assistant Coach (PDF p.15). */
export function hireRetiredVeteranAsAssistant(save: GameSave, staffId: string): { save: GameSave; ok: boolean; message: string } {
  const candidate = save.staffMarket?.find(s => s.id === staffId);
  const club = save.clubs.find(c => c.id === save.userClubId);
  if (!candidate || !club) return { save, ok: false, message: 'Candidato indisponível.' };
  if (availableCash(save, club) < candidate.feeM) {
    return { save, ok: false, message: `Caixa insuficiente (R$ ${candidate.feeM}M).` };
  }
  const next = structuredClone(save);
  const nextClub = next.clubs.find(c => c.id === next.userClubId)!;
  recordMoney(next, nextClub, `Contratação de Auxiliar: ${candidate.name}`, -candidate.feeM, 'obra', `hire-staff-${candidate.id}`);
  nextClub.assistant = {
    name: candidate.name,
    stars: candidate.stars,
    specialty: candidate.specialty,
    avatar: createAvatarConfigFromDNA(normalizeAvatarConfig({
      skinColor: '#DDA882', hairStyle: 'curto', hairColor: '#3B2F2F',
      beardStyle: 'por_fazer', glasses: 'sem', outfit: 'agasalho', accentColor: nextClub.primaryColor,
    })),
  };
  next.staffMarket = next.staffMarket?.filter(s => s.id !== staffId);
  return { save: next, ok: true, message: `${candidate.name} (${candidate.stars}★ · ${candidate.specialty}) assumiu como seu Auxiliar Técnico!` };
}

/** Analyzes best loan destinations for a young player comparing positional competition (PDF p.8). */
export function analyzeLoanDestinations(save: GameSave, userClub: Club, player: Player): LoanDestinationOption[] {
  const options: LoanDestinationOption[] = [];
  for (const club of save.clubs) {
    if (club.id === userClub.id || club.players.length >= 31) continue;
    const peers = club.players.filter(p => p.macroPosition === player.macroPosition);
    const better = peers.filter(p => p.overall > player.overall + 1).length;
    const expectedRole: LoanDestinationOption['expectedRole'] =
      better === 0 ? 'Titular imediato' : better <= 1 ? 'Disputa posição' : 'Reserva';
    const wageShare = better === 0 ? 0.8 : better <= 1 ? 0.65 : 0.5;
    const fitScore = Math.max(10, 100 - better * 28 - Math.max(0, club.reputation - userClub.reputation) * 2);
    options.push({
      clubId: club.id,
      clubName: club.name,
      division: club.division ?? save.world?.userDivision ?? 'A',
      competitorsBetter: better,
      competitorsTotal: peers.length,
      expectedRole,
      wageShare,
      fitScore,
    });
  }
  return options.sort((a, b) => b.fitScore - a.fitScore).slice(0, 6);
}
