import type { Club, GameSave, MentoringGroup, Player, RoleId } from './types';
import { PERSONALITIES, resolvePersonality } from './personalities';
import { ROLES } from './roles';
import { hashSeed } from './cutscene/scenes';

export const MAX_MENTORING_GROUPS = 3;
export const MAX_MENTEES_PER_GROUP = 3;

export interface MentorshipLink {
  id: string;
  clubId: string;
  clubName: string;
  mentorId: string;
  mentorName: string;
  menteeId: string;
  menteeName: string;
  roleTaught: RoleId;
  startYear: number;
  sessions: number;
  healedPersonality?: string;
}

export interface MentoringSummary {
  groupId: string;
  mentorName: string;
  mentorPower: number;
  risk: 'positivo' | 'neutro' | 'toxico';
  effectivenessPct: number;
  roleFocus: RoleId;
  menteesCount: number;
  note: string;
}

function detRoll(key: string): number {
  return (hashSeed(key) % 10000) / 10000;
}

export function evaluateMentoringGroup(club: Club, group: MentoringGroup): MentoringSummary | null {
  const mentor = club.players.find(p => p.id === group.mentorId);
  if (!mentor) return null;
  const power = PERSONALITIES[mentor.personality]?.mentorPower ?? 4;
  const mentees = group.menteeIds.map(id => club.players.find(p => p.id === id)).filter((p): p is Player => Boolean(p));
  const count = mentees.length;
  // Veteran can only effectively guide a small group (1-2 = 100%, 3 = 82%)
  const sizeFactor = count <= 2 ? 1.0 : 0.82;
  const roleBonus = mentor.mentorRole ? 1.25 : 1.0;
  const psychBonus = 1 + ((club.facilities?.psychology?.level ?? 1) - 1) * 0.1;
  const effectivenessPct = Math.min(140, Math.round(sizeFactor * roleBonus * psychBonus * 100));
  const risk: MentoringSummary['risk'] = power >= 7 ? 'positivo' : power <= 3 ? 'toxico' : 'neutro';
  const roleFocus = group.focusRole ?? mentor.naturalRole;

  let note = `Transmite função ${ROLES[roleFocus].shortName} e hábitos mentais.`;
  if (risk === 'toxico') {
    note = `Alerta: personalidade "${mentor.personality}" pode prejudicar o profissionalismo dos jovens!`;
  } else if (mentor.mentorRole) {
    note = `Papel de mentor veterano ativo (+25% eficiência; aceita menos minutos sem perder confiança).`;
  } else if (count >= 3) {
    note = `Grupo no limite (${count}/3): eficiência dividida entre os jovens (${effectivenessPct}%).`;
  }

  return {
    groupId: group.id,
    mentorName: mentor.name,
    mentorPower: power,
    risk,
    effectivenessPct,
    roleFocus,
    menteesCount: count,
    note,
  };
}

/** Toggle veteran mentor role for players >= 30 who are mentoring youngsters. */
export function setVeteranMentorRole(save: GameSave, playerId: string, enabled: boolean): { save: GameSave; ok: boolean; message: string } {
  const next = structuredClone(save);
  const club = next.clubs.find(c => c.id === next.userClubId);
  const player = club?.players.find(p => p.id === playerId);
  if (!club || !player) return { save, ok: false, message: 'Atleta não encontrado.' };
  if (enabled && player.age < 30) {
    return { save, ok: false, message: 'O papel de Mentor Veterano exige atleta com 30 anos ou mais.' };
  }
  if (enabled && PERSONALITIES[player.personality].mentorPower < 6) {
    return { save, ok: false, message: `${player.name} (${player.personality}) não tem perfil de liderança para papel de mentor.` };
  }
  player.mentorRole = enabled;
  if (enabled && player.contract && player.contract.status === 'titular') {
    player.contract.status = 'rotacao';
  }
  if (enabled) {
    player.intimacy = Math.min(100, (player.intimacy ?? 70) + 4);
  }
  return {
    save: next,
    ok: true,
    message: enabled
      ? `${player.name} assumiu papel de Mentor Veterano: aceita menos minutos e impulsiona jovens em +25%.`
      : `${player.name} retornou ao papel regular de elenco.`,
  };
}

/** Processes mentoring progression for the user club (and lightweight AI club mentoring) after a league round. */
export function processMentoringRound(save: GameSave, userClub: Club): string[] {
  const logs: string[] = [];
  const psychLevel = userClub.facilities?.psychology?.level ?? 1;
  const psychBonus = psychLevel * 0.06;

  save.mentorshipLinks ??= [];

  for (const group of save.mentoringGroups) {
    const mentor = userClub.players.find(p => p.id === group.mentorId);
    if (!mentor) continue;
    const mentorPower = PERSONALITIES[mentor.personality]?.mentorPower ?? 4;
    const validMentees = group.menteeIds
      .slice(0, MAX_MENTEES_PER_GROUP)
      .map(id => userClub.players.find(p => p.id === id))
      .filter((p): p is Player => Boolean(p && p.id !== mentor.id));

    if (!validMentees.length) continue;
    const sizeScale = validMentees.length <= 2 ? 1.0 : 0.82;
    const roleBoost = mentor.mentorRole ? 1.25 : 1.0;
    const focusRole = group.focusRole ?? mentor.naturalRole;

    for (const mentee of validMentees) {
      const seedKey = `${save.id}|mentor|${save.seasonYear}|${save.currentRound}|${mentor.id}|${mentee.id}`;
      const r1 = detRoll(seedKey + '|1');
      const r2 = detRoll(seedKey + '|2');

      // Record / increment mentorship lineage link
      let link = save.mentorshipLinks.find(
        l => l.mentorId === mentor.id && l.menteeId === mentee.id && l.clubId === userClub.id
      );
      if (!link) {
        link = {
          id: `mlink-${userClub.id}-${mentor.id}-${mentee.id}`,
          clubId: userClub.id,
          clubName: userClub.name,
          mentorId: mentor.id,
          mentorName: mentor.name,
          menteeId: mentee.id,
          menteeName: mentee.name,
          roleTaught: focusRole,
          startYear: save.seasonYear,
          sessions: 0,
        };
        save.mentorshipLinks.unshift(link);
      }
      link.sessions += 1;
      mentee.mentorIds = Array.from(new Set([...(mentee.mentorIds ?? []), mentor.id])).slice(-4);

      // Role experience transfer when mentor and mentee share macro position or focus role
      const sameMacro = ROLES[focusRole].macroPosition === mentee.macroPosition;
      const expGain = (sameMacro ? 2.6 : 1.1) * sizeScale * roleBoost;
      mentee.roleExperience = {
        ...mentee.roleExperience,
        [focusRole]: Math.min(100, Number(((mentee.roleExperience?.[focusRole] ?? 0) + expGain).toFixed(1))),
      };

      const oldPersonality = mentee.personality;
      const oldCategory = PERSONALITIES[oldPersonality].category;

      if (mentorPower >= 7) {
        const chance = Math.min(0.88, (0.34 + psychBonus) * sizeScale * roleBoost);
        if (r1 < chance) {
          if (mentee.hidden.profissionalismo < mentor.hidden.profissionalismo) {
            mentee.hidden.profissionalismo = Math.min(20, mentee.hidden.profissionalismo + 1);
          }
          if (r2 < 0.48 && mentee.attributes.determinacao < mentor.attributes.determinacao) {
            mentee.attributes.determinacao = Math.min(20, mentee.attributes.determinacao + 1);
          }
          if (r2 >= 0.48 && r2 < 0.72 && (mentee.attributes.compostura ?? 11) < (mentor.attributes.compostura ?? 13)) {
            mentee.attributes.compostura = Math.min(20, (mentee.attributes.compostura ?? 11) + 1);
          }
          if (r2 >= 0.72 && mentee.attributes.lideranca < mentor.attributes.lideranca && mentee.age >= 18) {
            mentee.attributes.lideranca = Math.min(20, mentee.attributes.lideranca + 1);
          }
          mentee.personality = resolvePersonality(
            mentee.hidden,
            mentee.attributes.determinacao,
            mentee.attributes.lideranca,
            mentee.isNewgen
          );
          if (oldCategory === 'negativa' && PERSONALITIES[mentee.personality].category !== 'negativa') {
            link.healedPersonality = `${oldPersonality} → ${mentee.personality}`;
            logs.push(`🤝 Mentoria: ${mentor.name} transformou a postura de ${mentee.name} (${oldPersonality} → ${mentee.personality})!`);
          }
        }
      } else if (mentorPower <= 3 && r1 < 0.25) {
        // Toxic mentor warning has real consequence!
        mentee.hidden.profissionalismo = Math.max(2, mentee.hidden.profissionalismo - 1);
        mentee.personality = resolvePersonality(
          mentee.hidden,
          mentee.attributes.determinacao,
          mentee.attributes.lideranca,
          mentee.isNewgen
        );
        if (PERSONALITIES[mentee.personality].category === 'negativa' && oldCategory !== 'negativa') {
          logs.push(`⚠️ Mentoria negativa: influência de ${mentor.name} deixou ${mentee.name} com perfil "${mentee.personality}".`);
        }
      }
    }
  }

  // Keep mentorshipLinks bounded (top 40 most active/recent)
  if (save.mentorshipLinks.length > 40) {
    save.mentorshipLinks = save.mentorshipLinks.slice(0, 40);
  }

  // Lightweight AI club mentoring so AI prospects evolve coherently over 10 seasons
  if (save.currentRound % 3 === 0) {
    for (const club of save.clubs) {
      if (club.id === userClub.id) continue;
      const aiMentor = club.players
        .filter(p => p.age >= 27 && PERSONALITIES[p.personality].mentorPower >= 7)
        .sort((a, b) => PERSONALITIES[b.personality].mentorPower - PERSONALITIES[a.personality].mentorPower)[0];
      if (!aiMentor) continue;
      const aiMentees = club.players.filter(p => p.age <= 21 && p.id !== aiMentor.id).slice(0, 2);
      for (const m of aiMentees) {
        if (detRoll(`${save.id}|ai-m|${save.seasonYear}|${save.currentRound}|${m.id}`) < 0.45) {
          m.hidden.profissionalismo = Math.min(20, m.hidden.profissionalismo + 1);
          m.personality = resolvePersonality(m.hidden, m.attributes.determinacao, m.attributes.lideranca, m.isNewgen);
        }
      }
    }
  }

  return logs;
}

/** Resolves who wears the captain armband on the pitch respecting captainOrder when main captain is unavailable/subbed. */
export function resolveOnPitchCaptain(
  tactic: Club['tactic'],
  players: Player[],
  sentOff: string[]
): Player | null {
  const onPitchIds = new Set(
    tactic.slots.map(s => s.playerId).filter((id): id is string => Boolean(id && !sentOff.includes(id)))
  );
  const byId = new Map(players.map(p => [p.id, p]));
  const order = [
    tactic.setPieces.captainId,
    ...(tactic.setPieces.captainOrder ?? []),
  ].filter((id): id is string => Boolean(id));

  for (const id of order) {
    if (onPitchIds.has(id) && byId.has(id)) return byId.get(id)!;
  }

  // Fallback: highest leadership on pitch
  let best: Player | null = null;
  for (const id of onPitchIds) {
    const p = byId.get(id);
    if (!p) continue;
    if (!best || p.attributes.lideranca > best.attributes.lideranca) best = p;
  }
  return best;
}

/** Builds multi-generation leadership / mentoring chains ("Troca de geração", 3 generations). */
export function findGenerationalChains(save: GameSave, clubId: string): Array<string[]> {
  const links = (save.mentorshipLinks ?? []).filter(l => l.clubId === clubId && l.sessions >= 2);
  const chains: Array<string[]> = [];
  for (const first of links) {
    const second = links.find(l => l.mentorId === first.menteeId);
    if (second) {
      chains.push([first.mentorName, first.menteeName, second.menteeName]);
    }
  }
  return chains.slice(0, 5);
}
