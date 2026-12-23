import { PERSONALITIES } from './personalities';
import { calculateRoleAffinity, ROLES } from './roles';
import type { Player, TeamTactic } from './types';

export type ZoneThird = 'def' | 'mid' | 'att' | 'box';
export type PitchLane = 'E' | 'C' | 'D';

export interface DuelSetup {
  attackers: Player[];
  defenders: Player[];
  doubleTeam: boolean;
  boxTrap: boolean;
  zone: ZoneThird;
  lane: PitchLane;
}

export interface DiceLog {
  id: number;
  minute: number;
  kind: 'duel' | 'action' | 'shot' | 'save' | 'foul';
  teamSide: 'home' | 'away';
  text: string;
  pAtk: number; // 0..100
  probabilityLabel?: string; // live engine: probability of the logged action
  roll: number; // 1..100
  winnerId: string;
  loserIds: string[];
  actionTable?: Array<{ label: string; weight: number; pct: number }>;
  actionRoll?: number;
  action?: string;
  doubleTeam?: boolean;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

/**
 * RNG determinístico mulberry32 (substitui Math.random solto e permite telemetria/testes reproduzíveis).
 */
export function createSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollD100(rng: () => number): number {
  return Math.min(100, Math.max(1, Math.floor(rng() * 100) + 1));
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lastName(p: Player): string {
  return p.name.split(' ').slice(-1)[0];
}

export function getZoneFromBall(ballX: number, ballY: number, atkIsHome: boolean): { zone: ZoneThird; lane: PitchLane } {
  const prog = atkIsHome ? ballX : 100 - ballX;
  const zone: ZoneThird = prog >= 80 ? 'box' : prog >= 62 ? 'att' : prog >= 35 ? 'mid' : 'def';
  const lane: PitchLane = ballY < 34 ? 'E' : ballY > 66 ? 'D' : 'C';
  return { zone, lane };
}

/**
 * Monta quem enfrenta quem no ponto da bola com base na tática real em campo:
 * - Se tiver 5 zagueiros ou bloco baixo, 2 ou 3 defensores chegam juntos (DOBRA / CAIXA).
 * - Se tiver overlap/underlap naquele lado, o atacante ganha 1 apoiador (2x2).
 */
export function buildDuelSetup(params: {
  carrier: Player;
  ballX: number;
  ballY: number;
  atkIsHome: boolean;
  atkTactic: TeamTactic;
  defTactic: TeamTactic;
  atkPlayers: Player[];
  defPlayers: Player[];
  atkSentOff: string[];
  defSentOff: string[];
  atkDotCoords: Map<string, { x: number; y: number }>;
  defDotCoords: Map<string, { x: number; y: number }>;
}): DuelSetup {
  const {
    carrier,
    ballX,
    ballY,
    atkIsHome,
    atkTactic,
    defTactic,
    atkPlayers,
    defPlayers,
    atkSentOff,
    defSentOff,
    atkDotCoords,
    defDotCoords,
  } = params;

  const { zone, lane } = getZoneFromBall(ballX, ballY, atkIsHome);
  const defMap = new Map(defPlayers.map((p) => [p.id, p]));
  const atkMap = new Map(atkPlayers.map((p) => [p.id, p]));

  // Raio de cobertura defensiva ajustado por bloco/linha/pressing
  let radius = 15.5;
  if (defTactic.outOfPossession.engagementBlock === 'bloco_baixo') radius += 4.5;
  else if (defTactic.outOfPossession.engagementBlock === 'bloco_alto') radius -= 2.5;
  if (defTactic.outOfPossession.pressingIntensity === 'extrema') radius += 3.5;
  else if (defTactic.outOfPossession.pressingIntensity === 'alta') radius += 1.5;

  const defCandidates: Array<{ player: Player; dist: number }> = [];
  for (const slot of defTactic.slots) {
    if (!slot.playerId || defSentOff.includes(slot.playerId)) continue;
    if (slot.macroHint === 'GOL') continue;
    const p = defMap.get(slot.playerId);
    if (!p) continue;
    const pt = defDotCoords.get(p.id);
    const dist = pt ? Math.hypot(pt.x - ballX, pt.y - ballY) : 28;
    defCandidates.push({ player: p, dist });
  }
  defCandidates.sort((a, b) => a.dist - b.dist);

  const inRadius = defCandidates.filter((c) => c.dist <= radius).slice(0, 3).map((c) => c.player);
  const defenders =
    inRadius.length > 0
      ? inRadius
      : defCandidates.slice(0, 1).map((c) => c.player);

  // Apoio ofensivo (overlap/underlap ou foco no lado)
  const attackers: Player[] = [carrier];
  const hasOverlapSupport =
    (lane === 'E' && atkTactic.inPossession.overlapLeft) ||
    (lane === 'D' && atkTactic.inPossession.overlapRight) ||
    (lane === 'C' && atkTactic.inPossession.underlap);

  if (hasOverlapSupport || atkTactic.inPossession.focusPlay === (lane === 'E' ? 'esquerda' : lane === 'D' ? 'direita' : 'meio')) {
    let bestHelper: Player | null = null;
    let bestDist = Infinity;
    for (const slot of atkTactic.slots) {
      if (!slot.playerId || slot.playerId === carrier.id || atkSentOff.includes(slot.playerId)) continue;
      if (slot.macroHint === 'GOL') continue;
      const p = atkMap.get(slot.playerId);
      if (!p) continue;
      const pt = atkDotCoords.get(p.id);
      const dist = pt ? Math.hypot(pt.x - ballX, pt.y - ballY) : 40;
      if (dist < 22 && dist < bestDist) {
        bestDist = dist;
        bestHelper = p;
      }
    }
    if (bestHelper) attackers.push(bestHelper);
  }

  return {
    attackers,
    defenders,
    doubleTeam: defenders.length >= 2 && attackers.length < defenders.length,
    boxTrap: defenders.length >= 3,
    zone,
    lane,
  };
}

export interface ActionChoice {
  action: 'Cruzamento' | 'Passe curto' | 'Passe longo' | 'Drible' | 'Chute' | 'Perda de bola' | 'Falta sofrida';
  table: Array<{ label: string; weight: number; pct: number }>;
  roll: number;
}

/**
 * Segunda rolagem: quem vence o duelo rola na tabela ponderada por função, zona e instruções.
 * Ex.: lateral apoiador (wb_attack) na ponta tem peso alto em Cruzamento; camisa 10 em Passe/Drible; atacante em Chute.
 */
export function rollActionDecision(params: {
  carrier: Player;
  carrierTactic: TeamTactic;
  zone: ZoneThird;
  lane: PitchLane;
  stamina: number;
  rng: () => number;
}): ActionChoice {
  const { carrier, carrierTactic, zone, lane, stamina, rng } = params;
  const slot = carrierTactic.slots.find((s) => s.playerId === carrier.id);
  const roleId = slot?.roleId ?? carrier.naturalRole;
  const ind = slot?.individualInstruction ?? 'padrao';
  const ip = carrierTactic.inPossession;

  const isWide = lane === 'E' || lane === 'D';
  const isBoxOrAtt = zone === 'box' || zone === 'att';

  let wCross = isWide && isBoxOrAtt ? 2.8 : isWide ? 1.1 : 0.3;
  let wShort = 2.6;
  let wLong = 0.8;
  let wDribble = 1.4;
  let wShot = zone === 'box' ? 3.4 : zone === 'att' ? 1.5 : 0.25;
  let wTurnover = 1.0;
  let wFoul = 0.55;

  // Influência da Função Dinâmica
  if (roleId === 'wb_attack' || roleId === 'wg_classic') wCross += 2.0;
  if (roleId === 'wg_inverted' || roleId === 'am_playmaker' || roleId === 'cm_mezzala') {
    wDribble += 1.0;
    wShot += zone === 'att' ? 1.0 : 0.3;
  }
  if (roleId === 'dm_regista' || roleId === 'cb_ball_playing') {
    wLong += 1.4;
    wShort += 0.9;
  }
  if (roleId === 'st_target' || roleId === 'st_pressing') wShot += 1.4;
  if (roleId === 'st_false9') {
    wShort += 1.3;
    wDribble += 0.7;
  }

  // Influência das Instruções Individuais & Tática Coletiva
  if (ip.width === 'larga' && isWide) wCross += 1.0;
  if (ip.width === 'estreita') wCross = Math.max(0.2, wCross - 0.9);
  if (ip.passingDirectness === 'muito_curto' || ip.passingDirectness === 'curto') {
    wShort += 1.4;
    wLong = Math.max(0.2, wLong - 0.4);
  } else if (ip.passingDirectness === 'direto' || ip.passingDirectness === 'muito_direto') {
    wLong += 1.6;
    wShort = Math.max(0.6, wShort - 0.9);
  }
  if (ip.finalThird === 'rematar_sempre' && isBoxOrAtt) wShot += 1.5;
  if (ip.finalThird === 'levar_area' && zone === 'att') {
    wShort += 1.0;
    wShot = Math.max(0.2, wShot - 0.7);
  }
  if (ip.dribbling === 'enfrentar') wDribble += 1.1;
  if (ind === 'arriscar_passes') {
    wLong += 0.8;
    wTurnover += 0.45;
  }
  if (ind === 'chutar_menos') wShot = Math.max(0.15, wShot * 0.45);
  if (ind === 'subir_mais' && isWide) wCross += 0.8;

  // Fôlego baixo aumenta erro; técnica diminui erro
  const techFactor = (carrier.attributes.passe + carrier.attributes.drible) / 40;
  wTurnover = Math.max(0.35, wTurnover + (stamina < 65 ? 0.9 : 0) - techFactor * 0.35);
  if (ip.tempo === 'lento') wTurnover = Math.max(0.3, wTurnover - 0.25);
  if (carrier.attributes.drible >= 14) wFoul += 0.35;

  const raw: Array<{ label: ActionChoice['action']; weight: number }> = [
    { label: 'Cruzamento', weight: Number(wCross.toFixed(2)) },
    { label: 'Passe curto', weight: Number(wShort.toFixed(2)) },
    { label: 'Passe longo', weight: Number(wLong.toFixed(2)) },
    { label: 'Drible', weight: Number(wDribble.toFixed(2)) },
    { label: 'Chute', weight: Number(wShot.toFixed(2)) },
    { label: 'Perda de bola', weight: Number(wTurnover.toFixed(2)) },
    { label: 'Falta sofrida', weight: Number(wFoul.toFixed(2)) },
  ];

  const total = raw.reduce((acc, item) => acc + item.weight, 0) || 1;
  const table = raw.map((item) => ({
    label: item.label,
    weight: item.weight,
    pct: Math.max(1, Math.round((item.weight / total) * 100)),
  }));

  const roll = rollD100(rng);
  let acc = 0;
  let picked: ActionChoice['action'] = 'Passe curto';
  const target = (roll / 100) * total;
  for (const item of raw) {
    acc += item.weight;
    if (target <= acc) {
      picked = item.label;
      break;
    }
  }

  return { action: picked, table, roll };
}

export interface ResolvedDuelAndAction {
  attackerWon: boolean;
  pAtkPct: number;
  duelRoll: number;
  actionChoice: ActionChoice | null;
  duelLog: DiceLog;
  actionLog: DiceLog | null;
}

export function resolveDuelAndAction(params: {
  minute: number;
  logIdBase: number;
  teamSide: 'home' | 'away';
  setup: DuelSetup;
  atkTactic: TeamTactic;
  defTactic: TeamTactic;
  atkStamina: Record<string, number>;
  defStamina: Record<string, number>;
  ballX: number;
  ballY: number;
  targetX: number;
  targetY: number;
  rng: () => number;
}): ResolvedDuelAndAction {
  const {
    minute,
    logIdBase,
    teamSide,
    setup,
    atkTactic,
    defTactic,
    atkStamina,
    defStamina,
    ballX,
    ballY,
    targetX,
    targetY,
    rng,
  } = params;

  const carrier = setup.attackers[0];
  const primaryDef = setup.defenders[0];

  const playerDuelPower = (p: Player, tactic: TeamTactic, stamMap: Record<string, number>, isAtk: boolean): number => {
    const slot = tactic.slots.find((s) => s.playerId === p.id);
    const aff = slot ? calculateRoleAffinity(p, slot.roleId, slot.x) / 100 : 0.85;
    const stam = (stamMap[p.id] ?? p.stamina) / 100;
    const stamMult = 0.75 + 0.25 * stam;
    const moraleMult = 0.92 + 0.16 * (p.morale / 100);
    const ind = slot?.individualInstruction ?? 'padrao';

    let attr = 12;
    if (isAtk) {
      attr =
        setup.zone === 'box'
          ? (p.attributes.forca + p.attributes.impulsao + p.attributes.finalizacao) / 3
          : setup.lane !== 'C'
          ? (p.attributes.drible * 1.15 + p.attributes.velocidade) / 2.15
          : (p.attributes.passe + p.attributes.visao + p.attributes.drible) / 3;
    } else {
      attr =
        setup.zone === 'box'
          ? (p.attributes.forca + p.attributes.marcacao + p.attributes.desarme * 0.6) / 2.6
          : (p.attributes.desarme + p.attributes.antecipacao + p.attributes.velocidade * 0.7) / 2.7;
    }

    const indMult = isAtk
      ? ind === 'subir_mais' || ind === 'arriscar_passes'
        ? 1.07
        : 1.0
      : ind === 'marcar_forte' || ind === 'ficar_atras'
      ? 1.08
      : 1.0;

    const roleEdge = slot ? 1 + (isAtk ? ROLES[slot.roleId].modifiers.attack : ROLES[slot.roleId].modifiers.defense) * 0.2 : 1;
    const persEdge = PERSONALITIES[p.personality].bigMatchBonus;
    return attr * aff * stamMult * moraleMult * indMult * roleEdge * (0.95 + persEdge * 0.05);
  };

  let atkTotal = playerDuelPower(carrier, atkTactic, atkStamina, true);
  if (setup.attackers.length >= 2) {
    atkTotal += playerDuelPower(setup.attackers[1], atkTactic, atkStamina, true) * 0.42;
  }

  let defTotal = playerDuelPower(primaryDef, defTactic, defStamina, false);
  if (setup.defenders.length >= 2) {
    defTotal += playerDuelPower(setup.defenders[1], defTactic, defStamina, false) * 0.45;
  }
  if (setup.defenders.length >= 3) {
    defTotal += playerDuelPower(setup.defenders[2], defTactic, defStamina, false) * 0.25;
  }
  if (defTactic.outOfPossession.tackling === 'duro') defTotal *= 1.08;
  if (defTactic.outOfPossession.tackling === 'cauteloso') defTotal *= 0.94;

  let pAtk = atkTotal / Math.max(1, atkTotal + defTotal);
  if (setup.boxTrap) pAtk -= 0.08;
  pAtk = clamp(pAtk, 0.12, 0.88);
  const pAtkPct = Math.round(pAtk * 100);
  const duelRoll = rollD100(rng);
  const attackerWon = duelRoll <= pAtkPct;

  const defNames =
    setup.defenders.length >= 2
      ? `${lastName(primaryDef)} + ${lastName(setup.defenders[1])}${setup.defenders.length >= 3 ? ' (Caixa!)' : ' (Dobra!)'}`
      : lastName(primaryDef);

  const duelLog: DiceLog = {
    id: logIdBase,
    minute,
    kind: 'duel',
    teamSide,
    text: `⚔️ ${lastName(carrier)} (${pAtkPct}%) x ${defNames} (${100 - pAtkPct}%) → rolou ${duelRoll} → ${
      attackerWon ? `${lastName(carrier)} vence!` : `${lastName(primaryDef)} desarma!`
    }`,
    pAtk: pAtkPct,
    roll: duelRoll,
    winnerId: attackerWon ? carrier.id : primaryDef.id,
    loserIds: attackerWon ? setup.defenders.map((d) => d.id) : [carrier.id],
    doubleTeam: setup.doubleTeam,
    from: { x: ballX, y: ballY },
    to: { x: targetX, y: targetY },
  };

  if (!attackerWon) {
    return {
      attackerWon: false,
      pAtkPct,
      duelRoll,
      actionChoice: null,
      duelLog,
      actionLog: null,
    };
  }

  const actionChoice = rollActionDecision({
    carrier,
    carrierTactic: atkTactic,
    zone: setup.zone,
    lane: setup.lane,
    stamina: atkStamina[carrier.id] ?? carrier.stamina,
    rng,
  });

  const actionLog: DiceLog = {
    id: logIdBase + 1,
    minute,
    kind: actionChoice.action === 'Chute' ? 'shot' : actionChoice.action === 'Falta sofrida' ? 'foul' : 'action',
    teamSide,
    text: `🎲 Ação (${lastName(carrier)}): rolou ${actionChoice.roll}/100 → ${actionChoice.action}`,
    pAtk: pAtkPct,
    roll: actionChoice.roll,
    winnerId: carrier.id,
    loserIds: [],
    actionTable: actionChoice.table,
    actionRoll: actionChoice.roll,
    action: actionChoice.action,
    from: { x: ballX, y: ballY },
    to: { x: targetX, y: targetY },
  };

  return {
    attackerWon: true,
    pAtkPct,
    duelRoll,
    actionChoice,
    duelLog,
    actionLog,
  };
}
