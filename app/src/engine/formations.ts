import { phaseAnchor } from './tacticalShape';
import { calculateRoleAffinity } from './roles';
import type { FormationId, MacroPosition, Player, RoleId, TacticSlot, TeamTactic } from './types';

export interface FormationSlotTemplate {
  label: string;
  macroHint: MacroPosition;
  x: number;
  y: number;
  defaultRole: RoleId;
}

export const FORMATIONS: Record<FormationId, FormationSlotTemplate[]> = {
  '4-3-3': [
    { label: 'GOL', macroHint: 'GOL', x: 50, y: 90, defaultRole: 'gk_sweeper' },
    { label: 'DE', macroHint: 'DEF', x: 14, y: 66, defaultRole: 'fb_classic' },
    { label: 'ZCE', macroHint: 'DEF', x: 37, y: 72, defaultRole: 'cb_stopper' },
    { label: 'ZCD', macroHint: 'DEF', x: 63, y: 72, defaultRole: 'cb_ball_playing' },
    { label: 'DD', macroHint: 'DEF', x: 86, y: 66, defaultRole: 'wb_attack' },
    { label: 'VOL', macroHint: 'MEI', x: 50, y: 54, defaultRole: 'dm_destroyer' },
    { label: 'MCE', macroHint: 'MEI', x: 29, y: 39, defaultRole: 'cm_box_to_box' },
    { label: 'MCD', macroHint: 'MEI', x: 71, y: 39, defaultRole: 'cm_mezzala' },
    { label: 'PE', macroHint: 'ATA', x: 17, y: 20, defaultRole: 'wg_inverted' },
    { label: 'CA', macroHint: 'ATA', x: 50, y: 12, defaultRole: 'st_pressing' },
    { label: 'PD', macroHint: 'ATA', x: 83, y: 20, defaultRole: 'wg_classic' },
  ],
  '4-2-3-1': [
    { label: 'GOL', macroHint: 'GOL', x: 50, y: 90, defaultRole: 'gk_classic' },
    { label: 'DE', macroHint: 'DEF', x: 14, y: 67, defaultRole: 'fb_classic' },
    { label: 'ZCE', macroHint: 'DEF', x: 37, y: 72, defaultRole: 'cb_classic' },
    { label: 'ZCD', macroHint: 'DEF', x: 63, y: 72, defaultRole: 'cb_ball_playing' },
    { label: 'DD', macroHint: 'DEF', x: 86, y: 67, defaultRole: 'ifb_inverted' },
    { label: 'VOLE', macroHint: 'MEI', x: 36, y: 53, defaultRole: 'dm_destroyer' },
    { label: 'VOLD', macroHint: 'MEI', x: 64, y: 53, defaultRole: 'dm_regista' },
    { label: 'PE', macroHint: 'ATA', x: 17, y: 31, defaultRole: 'wg_inverted' },
    { label: 'MEI 10', macroHint: 'MEI', x: 50, y: 33, defaultRole: 'am_playmaker' },
    { label: 'PD', macroHint: 'ATA', x: 83, y: 31, defaultRole: 'wg_classic' },
    { label: 'CA', macroHint: 'ATA', x: 50, y: 12, defaultRole: 'st_target' },
  ],
  '3-5-2': [
    { label: 'GOL', macroHint: 'GOL', x: 50, y: 90, defaultRole: 'gk_sweeper' },
    { label: 'ZCE', macroHint: 'DEF', x: 26, y: 77, defaultRole: 'cb_stopper' },
    { label: 'ZC', macroHint: 'DEF', x: 50, y: 79, defaultRole: 'cb_ball_playing' },
    { label: 'ZCD', macroHint: 'DEF', x: 74, y: 77, defaultRole: 'cb_classic' },
    { label: 'ALAE', macroHint: 'DEF', x: 13, y: 53, defaultRole: 'wb_attack' },
    { label: 'VOL', macroHint: 'MEI', x: 50, y: 60, defaultRole: 'dm_regista' },
    { label: 'MCE', macroHint: 'MEI', x: 34, y: 45, defaultRole: 'cm_box_to_box' },
    { label: 'MCD', macroHint: 'MEI', x: 66, y: 45, defaultRole: 'cm_mezzala' },
    { label: 'ALAD', macroHint: 'DEF', x: 87, y: 53, defaultRole: 'wb_attack' },
    { label: 'ATAE', macroHint: 'ATA', x: 36, y: 18, defaultRole: 'st_false9' },
    { label: 'ATAD', macroHint: 'ATA', x: 64, y: 18, defaultRole: 'st_target' },
  ],
  '4-4-2': [
    { label: 'GOL', macroHint: 'GOL', x: 50, y: 90, defaultRole: 'gk_classic' },
    { label: 'DE', macroHint: 'DEF', x: 15, y: 74, defaultRole: 'fb_classic' },
    { label: 'ZCE', macroHint: 'DEF', x: 37, y: 78, defaultRole: 'cb_stopper' },
    { label: 'ZCD', macroHint: 'DEF', x: 63, y: 78, defaultRole: 'cb_classic' },
    { label: 'DD', macroHint: 'DEF', x: 85, y: 74, defaultRole: 'fb_classic' },
    { label: 'ME', macroHint: 'ATA', x: 16, y: 46, defaultRole: 'wg_classic' },
    { label: 'MCE', macroHint: 'MEI', x: 38, y: 52, defaultRole: 'dm_destroyer' },
    { label: 'MCD', macroHint: 'MEI', x: 62, y: 52, defaultRole: 'cm_box_to_box' },
    { label: 'MD', macroHint: 'ATA', x: 84, y: 46, defaultRole: 'wg_inverted' },
    { label: 'ATAE', macroHint: 'ATA', x: 36, y: 18, defaultRole: 'st_pressing' },
    { label: 'ATAD', macroHint: 'ATA', x: 64, y: 18, defaultRole: 'st_target' },
  ],
  '3-4-3': [
    { label: 'GOL', macroHint: 'GOL', x: 50, y: 90, defaultRole: 'gk_sweeper' },
    { label: 'ZCE', macroHint: 'DEF', x: 26, y: 77, defaultRole: 'cb_stopper' },
    { label: 'ZC', macroHint: 'DEF', x: 50, y: 79, defaultRole: 'cb_ball_playing' },
    { label: 'ZCD', macroHint: 'DEF', x: 74, y: 77, defaultRole: 'cb_classic' },
    { label: 'ALAE', macroHint: 'DEF', x: 14, y: 52, defaultRole: 'wb_attack' },
    { label: 'MCE', macroHint: 'MEI', x: 38, y: 54, defaultRole: 'dm_regista' },
    { label: 'MCD', macroHint: 'MEI', x: 62, y: 54, defaultRole: 'cm_box_to_box' },
    { label: 'ALAD', macroHint: 'DEF', x: 86, y: 52, defaultRole: 'wb_attack' },
    { label: 'PE', macroHint: 'ATA', x: 20, y: 24, defaultRole: 'wg_inverted' },
    { label: 'CA', macroHint: 'ATA', x: 50, y: 15, defaultRole: 'st_false9' },
    { label: 'PD', macroHint: 'ATA', x: 80, y: 24, defaultRole: 'wg_inverted' },
  ],
  '5-3-2': [
    { label: 'GOL', macroHint: 'GOL', x: 50, y: 90, defaultRole: 'gk_classic' },
    { label: 'DE', macroHint: 'DEF', x: 13, y: 69, defaultRole: 'fb_classic' },
    { label: 'ZCE', macroHint: 'DEF', x: 31, y: 77, defaultRole: 'cb_stopper' },
    { label: 'ZC', macroHint: 'DEF', x: 50, y: 79, defaultRole: 'cb_classic' },
    { label: 'ZCD', macroHint: 'DEF', x: 69, y: 77, defaultRole: 'cb_ball_playing' },
    { label: 'DD', macroHint: 'DEF', x: 87, y: 69, defaultRole: 'fb_classic' },
    { label: 'MCE', macroHint: 'MEI', x: 30, y: 50, defaultRole: 'cm_box_to_box' },
    { label: 'VOL', macroHint: 'MEI', x: 50, y: 56, defaultRole: 'dm_destroyer' },
    { label: 'MCD', macroHint: 'MEI', x: 70, y: 50, defaultRole: 'cm_mezzala' },
    { label: 'ATAE', macroHint: 'ATA', x: 37, y: 20, defaultRole: 'st_pressing' },
    { label: 'ATAD', macroHint: 'ATA', x: 63, y: 20, defaultRole: 'st_target' },
  ],
};

export function createDefaultTactic(formation: FormationId, players: Player[], name = 'Tática Principal'): TeamTactic {
  const template = FORMATIONS[formation];
  const slots: TacticSlot[] = template.map((t, idx) => ({
    slotIndex: idx,
    label: t.label,
    macroHint: t.macroHint,
    x: t.x,
    y: t.y,
    roleId: t.defaultRole,
    playerId: null,
  }));

  const assigned = autoAssignLineup(slots, players);
  const captain =
    [...players]
      .filter((p) => assigned.slots.some((s) => s.playerId === p.id))
      .sort((a, b) => b.attributes.lideranca - a.attributes.lideranca)[0] ?? players[0];
  const finisher =
    [...players]
      .filter((p) => assigned.slots.some((s) => s.playerId === p.id))
      .sort((a, b) => b.attributes.finalizacao - a.attributes.finalizacao)[0] ?? players[0];
  const passer =
    [...players]
      .filter((p) => assigned.slots.some((s) => s.playerId === p.id))
      .sort((a, b) => b.attributes.passe + b.attributes.cruzamento - (a.attributes.passe + a.attributes.cruzamento))[0] ??
    players[0];

  return {
    name,
    formation,
    mentality: 'equilibrada',
    familiarity: 78,
    slots: assigned.slots,
    benchIds: assigned.benchIds,
    inPossession: {
      width: 'normal',
      playOutFromBack: true,
      focusPlay: 'equilibrado',
      overlapLeft: false,
      overlapRight: false,
      underlap: false,
      passingDirectness: 'normal',
      tempo: 'normal',
      timeWasting: 'nunca',
      crossType: 'rasteiros',
      finalThird: 'equilibrado',
      playForSetPieces: false,
      dribbling: 'normal',
      creativeFreedom: 'equilibrado',
    },
    inTransition: {
      whenBallLost: 'contra_pressao',
      whenBallWon: 'contra_ataque',
      gkDistribution: 'curto_zagueiros',
    },
    outOfPossession: {
      defensiveLine: 'media',
      engagementBlock: 'bloco_medio',
      pressingIntensity: 'normal',
      tackling: 'normal',
    },
    setPieces: {
      captainId: captain?.id ?? null,
      penaltyTakerId: finisher?.id ?? null,
      freeKickTakerId: passer?.id ?? null,
      cornerTakerId: passer?.id ?? null,
      gamePlanProtectLead: false,
      gamePlanChaseGoal: false,
    },
  };
}

export function autoAssignLineup(
  slots: TacticSlot[],
  players: Player[]
): { slots: TacticSlot[]; benchIds: string[] } {
  const available=players.filter(p=>!p.injuryDays&&p.medical?.plan!=='poupar');
  const mapped=fitLineup(slots,available,p=>p.overall*.3+p.stamina*.08);
  return {slots:mapped,benchIds:benchFor(mapped,available)};
}

export function benchFor(slots: TacticSlot[], available: Player[]) {
  const starters = new Set(slots.map(s => s.playerId));
  return available.filter(p => !starters.has(p.id)).sort((a, b) => b.overall - a.overall).slice(0, 9).map(p => p.id);
}

/** Assigns the whole formation by maximizing affinity across slots. */
export function fitLineup(slots: TacticSlot[], players: Player[], preference: (p: Player) => number = () => 0): TacticSlot[] {
  const pool = [...new Map(players.map(p => [p.id, p])).values()];
  const size = 1 << slots.length;
  const scores = new Float64Array(size).fill(-Infinity);
  const choices: (number[] | undefined)[] = Array(size);
  scores[0] = 0;
  choices[0] = Array(slots.length).fill(-1);
  pool.forEach((p, index) => {
    const weights = slots.map(slot => {
      const keeper = slot.macroHint === 'GOL';
      return 1000 + (keeper ? (p.macroPosition === 'GOL' ? 650 : 350) : p.macroPosition === 'GOL' ? -450 : 0) + calculateRoleAffinity(p, slot.roleId)
        + (p.macroPosition === slot.macroHint ? 160 : 0) + (p.naturalRole === slot.roleId ? 54 : 0)
        + (/^(fb|wb|ifb)/.test(slot.roleId)&&/^(fb|wb|ifb)/.test(p.naturalRole)?80:0)
        + (Math.abs(slot.x-50)>25 && p.preferredFoot===(slot.x<50?'Esquerdo':'Direito')?24:0) + preference(p);
    });
    for (let mask = size - 1; mask >= 0; mask--) {
      const previous = choices[mask];
      if (!previous) continue;
      for (let i = 0; i < slots.length; i++) {
        const bit = 1 << i;
        if (mask & bit) continue;
        const next = mask | bit, score = scores[mask] + weights[i];
        if (score <= scores[next]) continue;
        scores[next] = score;
        choices[next] = previous.slice();
        choices[next]![i] = index;
      }
    }
  });
  let best = 0;
  for (let i = 1; i < size; i++) if (scores[i] > scores[best]) best = i;
  return slots.map((slot, i) => ({ ...slot, playerId: pool[choices[best]![i]]?.id ?? null }));
}

export function swapLineupSlots(tactic: TeamTactic, from: number, to: number, allowKeeper = false): TeamTactic {
  const a = tactic.slots.find(s => s.slotIndex === from), b = tactic.slots.find(s => s.slotIndex === to);
  if (!a || !b || a === b || (!a.playerId && !b.playerId) || (!allowKeeper && (a.macroHint === 'GOL') !== (b.macroHint === 'GOL'))) return tactic;
  return { ...tactic, slots: tactic.slots.map(s => s === a ? { ...s, playerId: b.playerId } : s === b ? { ...s, playerId: a.playerId } : s) };
}

export function mapTacticLineup(target: TeamTactic, current: TeamTactic, players: Player[]): TeamTactic {
  const ids = new Set(current.slots.map(s => s.playerId));
  return {
    ...target,
    slots: fitLineup(target.slots, players.filter(p => ids.has(p.id))),
    benchIds: current.benchIds,
  };
}

export function applyFormationChange(tactic: TeamTactic, formation: FormationId, players: Player[]): TeamTactic {
  if (formation === tactic.formation) return tactic;
  const slots: TacticSlot[] = FORMATIONS[formation].map((t, slotIndex) => ({
    slotIndex, label: t.label, macroHint: t.macroHint, x: t.x, y: t.y, roleId: t.defaultRole, playerId: null,
  }));
  const current = new Set(tactic.slots.map(s => s.playerId));
  return {
    ...tactic,
    formation,
    slots: fitLineup(slots, players.filter(p => current.has(p.id))),
    familiarity: Math.max(48, tactic.familiarity - 8),
  };
}

export function calculateTacticIntensity(tactic: TeamTactic): number {
  let score = 45;
  if (tactic.mentality === 'ofensiva') score += 10;
  if (tactic.mentality === 'muito_ofensiva') score += 18;
  if (tactic.mentality === 'defensiva') score -= 8;
  if (tactic.inPossession.tempo === 'elevado') score += 10;
  if (tactic.inPossession.tempo === 'altissimo') score += 18;
  if (tactic.inTransition.whenBallLost === 'contra_pressao') score += 14;
  if (tactic.outOfPossession.pressingIntensity === 'alta') score += 10;
  if (tactic.outOfPossession.pressingIntensity === 'extrema') score += 18;
  if (tactic.outOfPossession.defensiveLine === 'alta') score += 6;
  return Math.max(18, Math.min(98, score));
}

export interface SynergyAlert {
  level: 'good' | 'warn';
  text: string;
}

/**
 * Analisa sinergias e vulnerabilidades reais entre as funções dinâmicas escolhidas!
 */
export function analyzeTacticSynergy(tactic: TeamTactic): SynergyAlert[] {
  const alerts: SynergyAlert[] = [];
  const roles = tactic.slots.map((s) => s.roleId);
  const count = (id: RoleId) => roles.filter((r) => r === id).length;

  const hasSweeperGk = count('gk_sweeper') > 0;
  const hasDestroyer = count('dm_destroyer') > 0;
  const hasBallPlayingCb = count('cb_ball_playing');
  const hasStopperCb = count('cb_stopper');
  const attackWbs = count('wb_attack');
  const invertedFullbacks = count('ifb_inverted');
  const hasFalse9 = count('st_false9') > 0;
  const invertedWingers = count('wg_inverted');

  if (tactic.outOfPossession.defensiveLine === 'alta' && !hasSweeperGk) {
    alerts.push({
      level: 'warn',
      text: 'Linha Alta sem Goleiro Líbero deixa espaço perigoso para lançamentos nas costas da zaga.',
    });
  }
  if (attackWbs >= 2 && !hasDestroyer && count('cb_classic') + count('cb_stopper') + count('cb_ball_playing') <= 2) {
    alerts.push({
      level: 'warn',
      text: 'Dois Alas Ofensivos sem Volante Cão de Guarda expõem demais os contra-ataques adversários!',
    });
  }
  if (hasStopperCb >= 2) {
    alerts.push({
      level: 'warn',
      text: 'Com dois Zagueiros Caçadores, a linha avança mais. Um deles cobre o centro quando o outro sai para pressionar.',
    });
  }
  if (hasBallPlayingCb > 0 && tactic.inPossession.playOutFromBack) {
    alerts.push({
      level: 'good',
      text: 'Ótima sinergia: Zagueiro de Terno + Jogar a Partir da Defesa eleva a qualidade da construção.',
    });
  }
  if (hasFalse9 && invertedWingers >= 1) {
    alerts.push({
      level: 'good',
      text: 'O Falso 9 recua para receber e abre espaço para a diagonal do Ponta Invertido.',
    });
  }
  if (invertedFullbacks > 0 && attackWbs > 0) {
    alerts.push({
      level: 'good',
      text: 'Equilíbrio moderno (FM26): Lateral Invertido fecha por dentro enquanto o Ala Ofensivo dá amplitude.',
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      level: 'good',
      text: 'Distribuição equilibrada entre proteção defensiva e chegada ao ataque.',
    });
  }

  return alerts.slice(0, 3);
}

/**
 * Calcula posições visuais Com Posse vs Sem Posse para a Prancheta v2!
 */
export function getPhaseSlotCoords(
  slot: TacticSlot,
  phase: 'base' | 'com_bola' | 'sem_bola',
  tactic: TeamTactic
): { x: number; y: number } {
  const p = phaseAnchor(slot, tactic, phase);
  return { x: p.y, y: 100 - p.x };
}
