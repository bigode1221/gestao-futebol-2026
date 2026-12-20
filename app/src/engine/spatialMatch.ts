import {rollingDrag} from './stadiumStories';
import { matchAttributes, movementProfile } from './matchSkills';
import { rateAction, refreshLiveRatings } from './playerRatings';
import { classifyFinish, type FinishType } from './goalReplay';
import { extraAttributes, setPieceScore, disciplinary, shotChoiceTrace, benchEffect } from './phase2Match';
import { workloadFactor } from './fitness';
import { probabilityTrace, traceStages, type MatchAuditEntry, type ProbabilityTrace, type AuditKind } from './matchAudit';
import {effectiveAttribute} from './confidence';
import type { LiveMatchState, MatchMicroStep, PitchDotState } from './matchEngine';
import type { Player, PlayerActions, TacticSlot, TeamTactic, MatchEvent } from './types';
import { phaseAnchor, type TacticalPhase } from './tacticalShape';
import { ROLES, calculateRoleAffinity } from './roles';
import { createSeededRng, rollD100, type DiceLog } from './playChain';
import { MATCH_PREP_DRILLS } from './tacticalIntel';
import { resolveOnPitchCaptain } from './mentoring';
export const FIELD = { length: 105, width: 68 };
export const STEP = .25, ACTIVE_SECONDS = 18, FRAMES_PER_MINUTE = ACTIVE_SECONDS / STEP;
type Side = 'home' | 'away';
type V = {
    x: number;
    y: number;
};
type Agent = V & {
    id: string;
    side: Side;
    vx: number;
    vy: number;
    slot: number;
    sprinting?: boolean;
};
type Restart = 'kickoff' | 'throw' | 'corner' | 'goal_kick' | 'free_kick' | 'penalty' | 'indirect' | 'drop_ball';
type Flight = {
    keeperOutlet?: boolean;
    checked?: string[];
    thrown?: boolean;
    routine?: string;
    kind: 'pass' | 'cross' | 'shot' | 'loose';
    side: Side;
    from: string;
    target: string | null;
    destination?: V;
    origin: V;
    vx: number;
    vy: number;
    vz: number;
    z: number;
    age: number;
    offside: boolean;
    beyondAtKick?: string[];
    through?: boolean;
    goalRoll?: number;
    finishType?: FinishType;
    xg?: number;
    goalExposure?: number;
    simple?: boolean;
    precise?: boolean;
    landedAt?: number;
};
type Ball = V & {
    inHands?: boolean;
    carrier: string | null;
    flight: Flight | null;
    restart: Restart | null;
    restartSide: Side;
    wait: number;
};
export interface SpatialState {
    agents: Agent[];
    ball: Ball;
    time: number;
    lastSide: Side;
    lastChange: number;
    hold: number;
    lastPass: {
        routine?: string;
        from: string;
        to: string;
        side: Side;
        time: number;
        aerialHeight?: number;
    } | null;
    seq: number;
    visualAt?: V;
    visualHeight?: number;
    bannerAt?: number;
    duelAt?: number;
    possessionSeconds: {
        home: number;
        away: number;
    };
    yellow: Record<string, number>;
    referee?: V;
    lastRefContact?: number;
    removed: string[];
    looseOffside?: string | string[];
    playerSeconds?: Record<string,number>;
    ratingParticipation?: Record<string, number>;
    ratingConceded?: Record<string, boolean>;
    planHome?: string;
    planAway?: string;
    changes?: Partial<Record<Side, {
        minute: number;
        baseline: SideMetrics;
    }>>;
    telemetry: SpatialTelemetry;
}
export interface SpatialTelemetry {
    home: SideMetrics;
    away: SideMetrics;
    heat: Record<string, number[]>;
    players: Record<string, PlayerActions>;
    passes: Record<string, number>;
    shots: Array<{
        x: number;
        y: number;
        side: Side;
        xg: number;
        goal: boolean;
    }>;
}
interface SideMetrics {
    passMetres: number;
    passCount: number;
    shortOpenAttempts: number;
    shortOpenCompleted: number;
    shotsInBox: number;
    shotThreat: number;
    highPresses: number;
    buildUpShort: number;
    overlapsLeft: number;
    overlapsRight: number;
    counters: number;
    secondBalls: number;
    forwardPasses: number;
    pressures: number;
    recoveries: number;
    distance: number;
    left: number;
    centre: number;
    right: number;
    lineSum: number;
    lineSamples: number;
    widthSum: number;
    possessionSamples: number;
}
export type TacticalMetrics = Record<Side, SideMetrics>;
type Context = {
    a: Agent;
    p: Player;
    slot: TacticSlot;
    t: TeamTactic;
    stam: number;
    fit:number;
    movement: ReturnType<typeof attackingProfile>;
};
const c = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const d = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y);
const other = (s: Side): Side => s === 'home' ? 'away' : 'home';
const dir = (s: Side) => s === 'home' ? 1 : -1;
const norm = (p: V) => ({ x: p.x / 105 * 100, y: p.y / 68 * 100 });
const local = (p: V, s: Side) => s === 'home' ? norm(p) : { x: 100 - p.x / 105 * 100, y: 100 - p.y / 68 * 100 };
const world = (p: V, s: Side) => s === 'home' ? { x: p.x * 1.05, y: p.y * .68 } : { x: (100 - p.x) * 1.05, y: (100 - p.y) * .68 };
const localBForFoot=(p:V,s:Side)=>local(p,s).y;
const sideId = (s: LiveMatchState, k: Side) => k === 'home' ? s.homeClubId : s.awayClubId;
const stats = (s: LiveMatchState, k: Side) => k === 'home' ? s.homeStats : s.awayStats;
const stamina = (s: LiveMatchState, k: Side) => k === 'home' ? s.homeStamina : s.awayStamina;
const tactic = (s: LiveMatchState, k: Side) => k === 'home' ? s.homeTactic : s.awayTactic;
const sent = (s: LiveMatchState, k: Side) => k === 'home' ? s.homeSentOff : s.awaySentOff;
const players = (s: LiveMatchState, k: Side) => k === 'home' ? s.homePlayers : s.awayPlayers;
const met = (): SideMetrics => ({ passMetres: 0, passCount: 0, shortOpenAttempts: 0, shortOpenCompleted: 0, shotsInBox: 0, shotThreat: 0, highPresses: 0, buildUpShort: 0, overlapsLeft: 0, overlapsRight: 0, counters: 0, secondBalls: 0, forwardPasses: 0, pressures: 0, recoveries: 0, distance: 0, left: 0, centre: 0, right: 0, lineSum: 0, lineSamples: 0, widthSum: 0, possessionSamples: 0 });
const attr=(q:Context,key:keyof Player['attributes'])=>effectiveAttribute(q.p,key,q.stam)*(['posicionamento','marcacao','decisoes','antecipacao','reflexos','concentracao'].includes(key)?(.75+.25*q.fit/100):1);
const blockLimit = (t: TeamTactic) => t.outOfPossession.engagementBlock === 'bloco_alto' ? 76 : t.outOfPossession.engagementBlock === 'bloco_baixo' ? 36 : 57;
const rate = (s: LiveMatchState, q: Context, action: Parameters<typeof rateAction>[4], modifier = 0) =>
    rateAction(s, q.a.side, q.p.id, q.slot.roleId, action, modifier);
export const emptyPlayerActions = (): PlayerActions =>
    ({ passes: 0, completed: 0, interceptions: 0, tackles: 0, shots: 0, xg: 0, metres: 0, sprints: 0 });
const actions = (z: SpatialState, id: string) => z.telemetry.players[id] ??= emptyPlayerActions();
const short = (p: Player) => p.name.split(' ').slice(-1)[0];
function event(s: LiveMatchState, type: MatchEvent['type'], side: Side, p: Player | undefined, text: string, at: V, assist?: string, details: Pick<MatchEvent,'finishType'|'reason'|'varOutcome'|'scoreAfter'>={}) { s.events.push({ ...details, minute: s.minute, type, teamId: sideId(s, side), playerId: p?.id, assistPlayerId: assist, text, zoneX: norm(at).x, zoneY: norm(at).y }); }
type AuditDetail = { kind?:AuditKind; trace?:ProbabilityTrace; actorId?:string; targetId?:string; defenderIds?:string[]; outcome?:string; rule?:string; previewOnly?:boolean };
function recordAudit(s:LiveMatchState,z:SpatialState,side:Side,kind:AuditKind,text:string,at:V,detail:AuditDetail={},roll:number|null=null,table?:DiceLog['actionTable'],actionRoll?:number,id?:number) {
    if (!s.auditEntries) return;
    const time=Math.max(0,Math.min(5399,Math.floor(z.time/ACTIVE_SECONDS*60)));
    const lookup=(id?:string)=>id ? s.homePlayers.find(p=>p.id===id)??s.awayPlayers.find(p=>p.id===id) : undefined;
    const actor=lookup(detail.actorId),target=lookup(detail.targetId),progress=local(at,side).x;
    s.auditEntries.push({id:id??++z.seq,minute:Math.floor(time/60),second:time%60,teamSide:side,kind,
        actorId:detail.actorId,actorName:actor?.name,targetId:detail.targetId,targetName:target?.name,
        defenders:(detail.defenderIds??[]).map(id=>({id,name:lookup(id)?.name??id})),zone:progress>=84?'Grande área':progress>=62?'Último terço':progress>=35?'Meio-campo':'Defesa',
        basePct:detail.trace?.basePct??null,modifiers:detail.trace?.modifiers??[],finalPct:detail.trace?.finalPct??null,roll,
        actionTable:table,actionRoll,outcome:detail.outcome??text,summary:text,rule:detail.rule});
}
function log(s: LiveMatchState, z: SpatialState, side: Side, kind: DiceLog['kind'], text: string, p: number, roll: number, winner: string, losers: string[], from: V, to: V, extra: Partial<DiceLog> = {}, audit: AuditDetail = {}) {
    const id=++z.seq;
    s.diceLogs.unshift({ id, minute: s.minute, kind, teamSide: side, text, pAtk: Math.round(p), roll, winnerId: winner, loserIds: losers, from: norm(from), to: norm(to), probabilityLabel: kind === 'action' ? 'Execução / escolha' : kind === 'shot' ? 'Chance' : kind === 'save' ? 'Chance de gol' : kind === 'foul' ? 'Chance de falta' : 'Chance do agente', ...extra });
    if (s.diceLogs.length > 60) s.diceLogs.length = 60; // somente prévia; nunca corta auditEntries.
    if(!audit.previewOnly)recordAudit(s,z,side,audit.kind??(kind==='action'?'choice':kind),text,from,{actorId:winner,defenderIds:losers,trace:probabilityTrace(p,[]),...audit},roll,extra.actionTable,extra.actionRoll,id);
}
function attrStages(q:Context,key:keyof Player['attributes']) {
    const raw=q.p.attributes[key]??matchAttributes(q.p.attributes)[key as keyof ReturnType<typeof matchAttributes>]??12, fit=['posicionamento','marcacao','decisoes','antecipacao','reflexos'].includes(key)?(.75+.25*q.fit/100):1;
    return {raw,mental:effectiveAttribute(q.p,key,100),fitness:effectiveAttribute(q.p,key,q.stam),final:effectiveAttribute(q.p,key,q.stam)*fit};
}
function attrMods(q:Context,key:keyof Player['attributes'],factor:number,label:string){
    const a=attrStages(q,key);return [{label:`${label}: confiança/moral`,deltaPct:(a.mental-a.raw)*factor},{label:`${label}: energia ${Math.round(q.stam)}%`,deltaPct:(a.fitness-a.mental)*factor},{label:`${label}: afinidade da função`,deltaPct:(a.final-a.fitness)*factor}];
}
export function effectiveLiveTactic(s: LiveMatchState, side: Side): TeamTactic {
    let t = tactic(s, side);
    const order = s.bench?.[side]?.order;
    const timed = s.timedOrder?.[side];
    const diff = (s.homeGoals - s.awayGoals) * (side === 'home' ? 1 : -1);
    if (s.minute >= 75 && diff > 0 && t.setPieces.gamePlanProtectLead)
        t = { ...t, mentality: 'defensiva', inPossession: { ...t.inPossession, tempo: 'lento', timeWasting: 'as_vezes' }, inTransition: { ...t.inTransition, whenBallLost: 'reagrupar', whenBallWon: 'manter_posse' } };
    if (s.minute >= 75 && diff < 0 && t.setPieces.gamePlanChaseGoal)
        t = { ...t, mentality: 'ofensiva', inPossession: { ...t.inPossession, tempo: 'elevado' }, outOfPossession: { ...t.outOfPossession, pressingIntensity: 'alta' } };
    if (timed && s.minute <= timed.expiresMinute) {
        if (timed.kind === 'inverter_lado') {
            const exposed = side === 'home' ? s.matchPrep?.homeExposedFlank : s.matchPrep?.awayExposedFlank;
            const flipped: TeamTactic['inPossession']['focusPlay'] = exposed === 'right' ? 'esquerda' : exposed === 'left' ? 'direita' : 'equilibrado';
            t = { ...t, inPossession: { ...t.inPossession, switchPlay: true, width: 'larga', focusPlay: flipped } };
        } else if (timed.kind === 'lateral_construtor') {
            t = { ...t, inPossession: { ...t.inPossession, playOutFromBack: true, underlap: true, passingDirectness: 'curto' } };
        } else if (timed.kind === 'buscar_centroavante') {
            t = { ...t, inPossession: { ...t.inPossession, passingDirectness: 'direto', runPreference: 'profundidade', focusPlay: 'meio' } };
        }
    }
    if (order === 'Fechar a casinha') return { ...t, mentality: 'muito_defensiva', outOfPossession: { ...t.outOfPossession, defensiveLine: 'baixa', engagementBlock: 'bloco_baixo' }, inTransition: { ...t.inTransition, whenBallLost: 'reagrupar' } };
    if (order === 'Fazer cera') return { ...t, inPossession: { ...t.inPossession, timeWasting: 'sempre', tempo: 'lento' } };
    if (order === 'Ligação direta') return { ...t, inPossession: { ...t.inPossession, passingDirectness: 'direto' }, inTransition: { ...t.inTransition, gkDistribution: 'longo' } };
    if (order === 'Chuveirinho') return { ...t, inPossession: { ...t.inPossession, width: 'larga', overlapLeft: true, overlapRight: true, crossType: 'antecipados', runPreference: 'profundidade' } };
    return t;
}
function sync(s: LiveMatchState, z: SpatialState): Context[] {
    const result: Context[] = [];
    const currentIds = new Set([...s.homeTactic.slots, ...s.awayTactic.slots].map(v => v.playerId));
    for (const a of z.agents) {
        if (!currentIds.has(a.id) && !z.removed.includes(a.id))
            z.removed.push(a.id);
    }
    const old = new Map(z.agents.map(a => [a.id, a]));
    for (const side of ['home', 'away'] as const) {
        const t = effectiveLiveTactic(s, side), pm = new Map(players(s, side).map(p => [p.id, p]));
        for (const slot of t.slots) {
            if (!slot.playerId || sent(s, side).includes(slot.playerId) || z.removed.includes(slot.playerId))
                continue;
            const p = pm.get(slot.playerId);
            if (!p)
                continue;
            const prev = old.get(p.id), replaced = z.agents.find(a => a.side === side && a.slot === slot.slotIndex && !t.slots.some(v => v.playerId === a.id));
            const a = prev ?? { ...(replaced ? { x: replaced.x, y: replaced.y } : world(phaseAnchor(slot, t, 'base'), side)), id: p.id, side, vx: 0, vy: 0, slot: slot.slotIndex };
            a.slot = slot.slotIndex;
            result.push({ a, p, slot, t, stam: stamina(s, side)[p.id] ?? p.stamina, fit:calculateRoleAffinity(p,slot.roleId), movement:attackingProfile(p,slot) });
        }
    }
    z.agents = result.map(q => q.a);
    return result;
}
export function initSpatial(s: LiveMatchState): SpatialState {
    const z: SpatialState = { agents: [], ball: { x: 52.5, y: 34, carrier: null, flight: null, restart: 'kickoff', restartSide: 'home', wait: .75 }, time: 0, lastSide: 'home', lastChange: -20, hold: 0, lastPass: null, seq: 0, possessionSeconds: { home: 0, away: 0 }, yellow: {}, removed: [], telemetry: { home: met(), away: met(), heat: {}, players: {}, passes: {}, shots: [] } };
    sync(s, z);
    return z;
}
export function spatialDots(s: LiveMatchState, z: SpatialState): PitchDotState[] { return z.agents.flatMap(a => { const slot = tactic(s, a.side).slots.find(v => v.playerId === a.id), p = players(s, a.side).find(v => v.id === a.id); if (!slot || !p || sent(s, a.side).includes(a.id))
    return []; return [{ playerId: a.id, slotIndex: slot.slotIndex, shirtNumber: p.shirtNumber ?? 0, shortName: short(p), roleShort: ROLES[slot.roleId].shortName, team: a.side, ...norm(a), hasBall: z.ball.carrier === a.id, stamina: Math.round(stamina(s, a.side)[a.id] ?? p.stamina) }]; }); }
function gain(s: LiveMatchState, z: SpatialState, q: Context) { z.looseOffside = undefined; const b = z.ball; if (z.lastSide !== q.a.side) {
    z.lastChange = z.time;
    z.telemetry[q.a.side].recoveries++;
    z.lastPass = null;
} z.lastSide = q.a.side; b.inHands = false; b.carrier = q.p.id; b.flight = null; b.restart = null; b.x = c(q.a.x + dir(q.a.side) * .65, .15, 104.85); b.y = q.a.y; z.hold = 0; s.phaseLabel = `${short(q.p)} controla a bola`; }
function restart(s: LiveMatchState, z: SpatialState, kind: Restart, side: Side, p: V) { z.looseOffside = undefined; z.ball = { ...p, carrier: null, flight: null, restart: kind, restartSide: side, wait: kind === 'kickoff' ? 1.5 : kind === 'penalty' ? 2 : 1 }; z.lastPass = null; z.hold = 0; s.phaseLabel = ({ kickoff: 'Saída de bola', throw: 'Lateral', corner: 'Escanteio', goal_kick: 'Tiro de meta', free_kick: 'Falta', penalty: 'Pênalti', indirect:'Tiro livre indireto', drop_ball:'Bola ao chão' })[kind]; recordAudit(s,z,side,'restart',s.phaseLabel,p,{outcome:s.phaseLabel,rule:'Reinício determinado pela regra de jogo.'}); if (kind !== 'kickoff')
    event(s, 'buildup', side, undefined, `${s.phaseLabel} para ${side === 'home' ? s.homeShort : s.awayShort}`, p); }
function nearest(list: Context[], p: V) { let best: Context | undefined, dd = Infinity; for (const q of list) {
    const x = d(q.a, p);
    if (x < dd) {
        dd = x;
        best = q;
    }
} return best; }
function takerFor(z: SpatialState, all: Context[]) {
    const b = z.ball, list = all.filter(q => q.a.side === b.restartSide);
    const designated = b.restart === 'corner' ? 'cornerTakerId' : b.restart === 'free_kick' ? 'freeKickTakerId' : b.restart === 'penalty' ? 'penaltyTakerId' : null;
    if (designated) {
        const p = list.find(q => q.p.id === q.t.setPieces[designated]);
        if (p)
            return p;
    }
    if (b.restart === 'goal_kick')
        return list.find(q => q.slot.macroHint === 'GOL') ?? nearest(list, b);
    if(designated)return [...list].sort((a,b)=>setPieceScore(b.p,designated)-setPieceScore(a.p,designated))[0];
    return nearest(list.filter(q => q.slot.macroHint !== 'GOL'), b) ?? nearest(list, b);
}
function teamOwner(z: SpatialState, all: Context[]): Side { return all.find(q => q.p.id === z.ball.carrier)?.a.side ?? z.ball.flight?.side ?? (z.ball.restart ? z.ball.restartSide : z.lastSide); }
function looseBallPoint(ball: Ball,drag:number): V | null {
    const f = ball.flight;
    if (!f) return ball;
    if (f.kind === 'shot') return null;
    const speed = Math.hypot(f.vx, f.vy);
    const flightTime = f.z > 0 ? (f.vz + Math.sqrt(f.vz ** 2 + 19.6 * f.z)) / 9.8 : 0;
    const lookAhead = Math.min(1.1, Math.max(.40, flightTime));
    const travel = Math.min(lookAhead, speed / drag);
    const scale = speed > .1 ? Math.max(0, travel - (flightTime ? .35 : drag) * travel ** 2 / (2 * speed)) : 0;
    const x = ball.x + f.vx * scale, y = ball.y + f.vy * scale;
    if (f.destination && d(ball, f.destination) < Math.hypot(f.vx * scale, f.vy * scale)) return f.destination;
    return { x: c(x, .5, 104.5), y: c(y, .5, 67.5) };
}
// Medidas em metros. A equipe pode sair jogando dentro da área, o adversário só entra depois do toque.
function insideArea(p: V, side: Side) {
    return (side==='home'?p.x:105-p.x)<=16.5 && Math.abs(p.y-34)<=20.16;
}
function opponentReady(b:Ball,p:V) {
    if (b.restart==='goal_kick') return !insideArea(p,b.restartSide);
    if (b.restart==='free_kick'||b.restart==='indirect')
        return d(p,b)>=9.15 && (!insideArea(b,b.restartSide)||!insideArea(p,b.restartSide));
    return true;
}
function retreat(b:Ball,p:V):V {
    if (opponentReady(b,p)) return p;
    const edge=b.restartSide==='home'?17.6:87.4;
    const choices=[{x:edge,y:p.y},{x:p.x,y:12.7},{x:p.x,y:55.3}];
    if (b.restart!=='goal_kick') {
        const start=Math.atan2(p.y-b.y,p.x-b.x);
        for(let i=0;i<16;i++){
            const a=start+i*Math.PI/8;
            choices.push({x:b.x+10.2*Math.cos(a),y:b.y+10.2*Math.sin(a)});
        }
        choices.push({x:edge+10.2*dir(b.restartSide),y:p.y});
    }
    return choices.filter(v=>v.x>=.5&&v.x<=104.5&&v.y>=.5&&v.y<=67.5&&opponentReady(b,v))
        .sort((a,b)=>d(p,a)-d(p,b))[0]??{x:52.5,y:34};
}

// O papel orienta a movimentação, mas não dá força ou velocidade a quem não tem.
export function attackingProfile(p: Player, slot: TacticSlot) {
    const a = p.attributes, skill = matchAttributes(a);
    const hold = slot.individualInstruction === 'ficar_atras' || slot.roleId === 'st_false9';
    const aerial = (a.impulsao + skill.cabeceio) / 2 >= 14;
    const pivot = !hold && slot.roleId.startsWith('st_') && a.forca >= 14 &&
        a.forca + skill.equilibrio + a.posicionamento + skill.cabeceio >= 56;
    const pace = (a.velocidade + skill.acceleration) / 2;
    const reading = (a.antecipacao + a.posicionamento) / 2;
    const canRun = !hold && (slot.macroHint === 'ATA' || slot.roleId === 'cm_box_to_box')
        && pace >= 15 && reading >= 12 && pace + reading >= 29;
    return { pivot, aerial, run: canRun ? pace + reading : 0 };
}

// Linha no instante do toque, em porcentagem do campo no sentido do ataque.
function legalLine(side: Side, ball: V, opponents: Context[]) {
    let first = 0, second = 0;
    for (const o of opponents) {
        const x = local(o.a, side).x;
        if (x >= first) { second = first; first = x; }
        else if (x > second) second = x;
    }
    return Math.max(50, local(ball, side).x, second);
}

function selectRunner(team: Context[], passer: Context, line: number, counter: boolean) {
    const side = passer.a.side, loc = local(passer.a, side), ip = passer.t.inPossession;
    if (loc.x < 32 || loc.x > 78 || line > 88 || line < loc.x + 4 || ip.runPreference === 'aproximar' ||
        passer.slot.macroHint === 'GOL' || (counter && passer.t.inTransition.whenBallWon === 'manter_posse')) return;
    let best: Context | undefined, score = -Infinity;
    for (const r of team) {
        if (!r.movement.run || r === passer || r.a.side !== side || r.stam < 32) continue;
        const at = local(r.a, side);
        if (at.x < loc.x + 2 || at.x < line - 14 || Math.abs(r.a.y - passer.a.y) > 28) continue;
        const value = r.movement.run - Math.abs(line - at.x) * .4 - Math.abs(r.a.y - 34) * .16 +
            (r.slot.roleId === 'wg_inverted' ? 2 : 0) - (r.movement.pivot && r.slot.roleId === 'st_target' ? 4 : 0);
        if (value > score) { best = r; score = value; }
    }
    return best;
}

function move(s: LiveMatchState, z: SpatialState, all: Context[]) {
    const b = z.ball, pursuit = !b.carrier && !b.restart ? looseBallPoint(b,s.matchConditions?.wet?rollingDrag(s.homePitchQuality??0,true):4.8) : null, owner = teamOwner(z, all), carrier = all.find(q => q.p.id === b.carrier), taker = b.restart ? takerFor(z, all) : undefined;
    const targets = new Map<string, V>(), chasers = new Set<string>(), claimedMarks=new Set<string>();
    for (const side of ['home', 'away'] as const) {
        const group = all.filter(q => q.a.side === side), t = group[0]?.t;
        if (!t)
            continue;
        const has = owner === side, transition = z.time - z.lastChange < 4.5;
        const phase: TacticalPhase = has ? (transition ? 'recuperacao' : 'com_bola') : (transition ? 'perda' : 'sem_bola');
        const lb = local(b, side);
        const opponents = all.filter(o => o.a.side !== side);
        const offsideLineX = legalLine(side, b, opponents);
        const runner = has && carrier ? selectRunner(group, carrier, offsideLineX, transition) : undefined;
        const op = t.outOfPossession;
        const intensity = op.pressingIntensity === 'extrema' ? 3 : op.pressingIntensity === 'alta' ? 2 : op.pressingIntensity === 'menor' ? 0 : 1;
        const counter = !has && transition && t.inTransition.whenBallLost === 'contra_pressao';
        // Low block engages close to own goal; high block engages farther away.
        const engagement = blockLimit(t);
        const gkPress=!!op.preventShortGK&&!has&&(carrier?.slot.macroHint==='GOL'||b.restart==='goal_kick')&&lb.x>72;
        const pressing = (!!carrier && !has && !b.restart && (counter || gkPress || lb.x < engagement) && !(transition && t.inTransition.whenBallLost === 'reagrupar'));
        const candidates = group.filter(q => q.slot.macroHint !== 'GOL').sort((a, bq) => (d(a.a, b) - (attr(a,'antecipacao')-12)*.13 - (a.slot.roleId === 'cb_stopper' || a.slot.roleId === 'st_pressing' ? 2.5 : 0)) - (d(bq.a, b) - (attr(bq,'antecipacao')-12)*.13 - (bq.slot.roleId === 'cb_stopper' || bq.slot.roleId === 'st_pressing' ? 2.5 : 0)));
        const count = counter||gkPress ? Math.max(2, intensity) : intensity;
        if (gkPress && b.restart === 'goal_kick') {
            for (const q of candidates.slice(0, 2)) chasers.add(q.p.id);
        }
        if (pressing && count === 0 && candidates[0] && d(candidates[0].a, b) < 4)
            chasers.add(candidates[0].p.id);
        // Um zagueiro dá o bote, outro protege o corredor central.
        let stepOut: Context | undefined;
        if (pressing && count > 0) {
            let remaining = count;
            for (const q of candidates) {
                const centre = q.slot.roleId.startsWith('cb_');
                if (d(q.a, b) >= (counter ? 16 : 24)) continue;
                if (centre && (stepOut || (remaining < count && lb.x > 25))) continue;
                if (centre) stepOut = q;
                chasers.add(q.p.id);
                if (--remaining === 0) break;
            }
        }
        const centres = group.filter(o => o.slot.roleId.startsWith('cb_') && !chasers.has(o.p.id));
        const pivot = !has && carrier && lb.x < 42 && !op.offsideTrap
            ? opponents.find(o => o !== carrier && o.movement.pivot && Math.abs(o.a.y - 34) < 13 &&
                local(o.a, side).x >= 7 && local(o.a, side).x <= 30) : undefined;
        const marker = pivot && nearest(centres, pivot.a);
        const receiver = pursuit ? group.find(q => q.p.id === b.flight?.target) : undefined;
        if (pursuit) {
            const closest = nearest(candidates, pursuit);
            if (closest && (!receiver || (closest !== receiver && d(receiver.a, pursuit) > d(closest.a, pursuit) + 3)))
                chasers.add(closest.p.id);
        }
        const cornerPlan = b.restart === 'corner' && has ? t.setPieces.cornerRoutine ?? 'primeira_trave' : null;
        const cover = cornerPlan ? group.filter(q => q.slot.macroHint !== 'GOL' && q !== taker)
            .sort((a, b) => b.slot.y - a.slot.y).slice(0, t.setPieces.cornerCover ?? 2) : [];
        const cornerSupport = cornerPlan === 'curto' ? nearest(group.filter(q => q !== taker && q.slot.macroHint !== 'GOL' && !cover.includes(q)), b) : undefined;
        for (const q of group) {
            const a = q.a, anchor = phaseAnchor(q.slot, t, phase, lb);
            let target = world(anchor, side);
            if (b.restart) {
                if (taker?.p.id === q.p.id)
                    target = { x: b.x - dir(side) * .45, y: b.y };
                else if (b.restart==='goal_kick' && has && q.slot.macroHint==='DEF') {
                    const centre=q.slot.roleId.startsWith('cb_');
                    target=world({x:centre?12:24,y:centre?(q.slot.x<50?31:69):(q.slot.x<50?10:90)},side);
                }
                else if (b.restart === 'kickoff') {
                    const base = phaseAnchor(q.slot, t, 'base');
                    target = world({ ...base, x: Math.min(47, base.x) }, side);
                }
                else if (q === cornerSupport)
                    target = world({ x: 94, y: lb.y < 50 ? 10 : 90 }, side);
                else if (cover.includes(q))
                    target = world({ x: 52, y: 33 + cover.indexOf(q) * 17 }, side);
                else if (cornerPlan && q.slot.macroHint === 'ATA') {
                    const near = cornerPlan !== 'segunda_trave';
                    const sameSide = lb.y < 50 ? 1 : -1;
                    target = world({ x: 93 - q.slot.slotIndex % 3 * 2, y: 50 + sameSide * (near ? -13 : 13) + (q.slot.x - 50) * .22 }, side);
                }
                else if (b.restart === 'free_kick' && q.slot.macroHint === 'ATA' && has)
                    target = world({ x: 88, y: 30 + q.slot.slotIndex * 4 }, side);
                else if (gkPress && chasers.has(q.p.id))
                    target = world({ x: 79, y: q.slot.x < 50 ? 29 : 71 }, side);
                else if (!has && d(target, b) < 9.15) {
                    const dx = target.x - b.x, dy = target.y - b.y, len = Math.hypot(dx, dy) || 1;
                    target = { x: b.x + dx / len * 9.5, y: b.y + dy / len * 9.5 };
                }
            }
            else if (q.p.id === b.carrier) {
                const inArea = insideArea(b, other(side));
                const nearGoal = lb.x > 76 && Math.abs(a.y - 34) < 23;
                const margin = inArea ? 1.3 : nearGoal ? 3.5 : 6;
                const ahead = { x: c(a.x + dir(side) * margin, 2, 103),
                    y: a.y + c((34 - a.y) * (nearGoal ? .32 : .11), -margin, margin) };
                const opp = nearest(opponents, ahead);
                if (!nearGoal && opp && d(opp.a, a) < 5)
                    ahead.y = c(a.y + (a.y > opp.a.y ? 4 : -4), 2, 66);
                target = ahead;
                if (!nearGoal && t.inPossession.playForSetPieces && opp && d(opp.a, a) < 4 && Math.abs(a.y - 34) > 18)
                    target = { x: c(a.x + dir(side) * 2, 1, 104), y: c(a.y + (a.y < 34 ? -2 : 2), 1, 67) };
                if (t.inPossession.timeWasting === 'sempre')
                    target = { x: a.x + dir(side) * .7, y: a.y };
            }
            else if (pursuit && (q === receiver || chasers.has(q.p.id))) {
                target = q === receiver && b.flight?.through && b.flight.destination ? b.flight.destination
                    : q === receiver && d(a, b) < (b.flight?.simple && b.flight.precise ? 6 : 4) ? b : pursuit;
            }
            else if (chasers.has(q.p.id)) {
                const outside=b.y<34?-1:1;const approach=op.pressTrap==='fora'?-outside*1.8:op.pressTrap==='dentro'?outside*1.8:0;
                target = { x: b.x - dir(side) * .65, y: b.y+approach };
                z.telemetry[side].pressures += STEP;
                if (lb.x >= 60) z.telemetry[side].highPresses += STEP;
            }
            else if (has && carrier && q.slot.macroHint !== 'GOL' && d(a, carrier.a) < 23) {
                if (q.slot.roleId === 'st_false9' || q.slot.roleId === 'am_playmaker' || q.slot.roleId === 'dm_regista') {
                    target.x = target.x * .55 + (carrier.a.x - dir(side) * 5) * .45;
                    target.y = target.y * .7 + (carrier.a.y + (a.y < carrier.a.y ? -8 : 8)) * .3;
                }
                else if (t.inPossession.passingDirectness === 'muito_curto' || t.inPossession.passingDirectness === 'curto') {
                    target.x = target.x * .75 + carrier.a.x * .25;
                    target.y = target.y * .8 + carrier.a.y * .2;
                }
            }
            if (has && carrier && q !== carrier && !b.restart && q.slot.individualInstruction !== 'ficar_atras') {
                const role = q.slot.roleId, lane = q.slot.x < 45 ? -1 : q.slot.x > 55 ? 1 : lb.y < 50 ? 1 : -1;
                if (q === runner) {
                    // Deslocamento diagonal para o intervalo entre lateral e zagueiro.
                    target = world({ x: offsideLineX + 1, y: 50 + lane * (role === 'wg_classic' ? 23 : 12) }, side);
                } else if (role.startsWith('st_') && role !== 'st_false9') {
                    const gap = q.movement.pivot ? .6 : t.inPossession.runPreference === 'aproximar' ? 8 : 4;
                    const depth = Math.min(offsideLineX - gap, Math.max(lb.x + 7, local(target,side).x), 93);
                    target = world({ x: depth, y: 50 + (q.slot.x - 50) * .58 + lane * (lb.x > 70 ? 4 : 2) }, side);
                } else if (role === 'wg_inverted' && lb.x > 72 && (lb.y - 50) * lane < 0) {
                    target = world({ x: Math.min(91, lb.x + 9), y: 50 + lane * 11 }, side);
                }
            }
            if (!has && q.slot.macroHint !== 'GOL' && !chasers.has(q.p.id) && !b.restart) {
                const mark = nearest(all.filter(o => o.a.side !== side && o.slot.macroHint !== 'GOL' && (op.markingMode!=='individual'||!claimedMarks.has(o.p.id))), target);
                if (mark && d(mark.a, target) < (q.slot.individualInstruction === 'marcar_forte'||op.markingMode==='individual' ? 12 : 7)) {
                    const w = (q.slot.individualInstruction === 'marcar_forte'||op.markingMode==='individual' ? .62 : .25)*(.7+attr(q,'marcacao')*.025);
                    claimedMarks.add(mark.p.id);
                    target = { x: target.x * (1 - w) + (mark.a.x - dir(side) * (1.5+(20-attr(q,'posicionamento'))*.065)) * w, y: target.y * (1 - w) + mark.a.y * w };
                }
            }
            // Cobertura dos espaços deixados pelos laterais e por quem saiu para pressionar.
            if(!b.restart&&q.p.id!==b.carrier&&!chasers.has(q.p.id)&&b.flight?.target!==q.p.id){
                const fullbacks=group.filter(v=>['wb_attack','fb_classic'].includes(v.slot.roleId)&&local(v.a,side).x>local(q.a,side).x+18);
                if(has&&q.slot.roleId==='dm_destroyer'&&fullbacks.length){const near=fullbacks.sort((a,b)=>Math.abs(a.a.y-q.a.y)-Math.abs(b.a.y-q.a.y))[0];target.y=target.y*.78+near.a.y*.22;target.x-=dir(side)*2;}
                if (!has && q.slot.roleId.startsWith('cb_')) {
                    if (stepOut) {
                        target.x -= dir(side) * 1.6;
                        target.y = target.y * .7 + b.y * .3;
                    }
                    if (pivot && marker === q && d(pivot.a, target) < 9) {
                        // Só o marcador do pivô acompanha o recuo, sem arrastar a linha inteira.
                        const drop = c((target.x - pivot.a.x) * dir(side) + 1.5, 0, 2.8);
                        target.x -= dir(side) * drop;
                        target.y = target.y * .65 + pivot.a.y * .35;
                    }
                }
                if(!has&&op.offsideTrap&&q.slot.macroHint==='DEF'&&op.defensiveLine!=='baixa'&&carrier&&lb.x>43&&group.some(v=>chasers.has(v.p.id))){target.x+=dir(side)*(1+3*(attr(q,'antecipacao')+attr(q,'posicionamento'))/40)*(t.familiarity/100);}
            }
            if (q.slot.roleId === 'gk_sweeper' && !has && !b.carrier && !b.restart && local(b, side).x < 22 && d(a, b) < 14 && b.flight?.kind !== 'shot')
                target = { x: b.x, y: b.y };
            if (q.slot.macroHint === 'GOL' && b.flight?.kind === 'shot' && b.flight.side !== side) {
                const gx = side === 'home' ? 1.5 : 103.5, travel = Math.max(0, (gx - b.x) / (b.flight.vx || .001));
                target = { x: gx, y: c(b.y + b.flight.vy * travel, 29.7, 38.3) };
            }
            if (b.inHands && b.carrier === q.p.id)
                target = { x: side === 'home' ? 7 : 98, y: c(a.y, 24, 44) };
            const openPlay = !b.restart || b.restart === 'free_kick' || b.restart === 'indirect';
            if (openPlay && (has || q.slot.macroHint === 'ATA') && q.slot.macroHint !== 'GOL' &&
                q !== carrier && q !== receiver && q !== taker && !chasers.has(q.p.id)) {
                const pace = Math.max(0, dir(side) * a.vx);
                // Na preparação do passe o corredor começa a arrancada. Uma saída
                // mal sincronizada ou uma subida da zaga ainda pode gerar impedimento.
                const breaking = q === runner && z.hold >= STEP && z.hold <= 1.25 && carrier && attr(carrier, 'visao') >= 11;
                const buffer = breaking ? -1 + (attr(q, 'antecipacao') - 12) * .12
                    : (q === runner ? .45 : .85) + (20 - attr(q,'antecipacao')) * .045;
                const stop = offsideLineX - buffer - Math.max(0, pace * pace / 11 - 1);
                if (local(target, side).x > stop)
                    target.x = world({ x: stop, y: 50 }, side).x;
            }
            target={x:c(target.x,.5,104.5),y:c(target.y,.5,67.5)};
            if (b.restart&&!has) target=retreat(b,opponentReady(b,a)?target:a);
            targets.set(q.p.id,target);
        }
    }
    for (const q of all) {
        const a = q.a, t = targets.get(q.p.id) ?? a;
        let dx = t.x - a.x, dy = t.y - a.y;
        for (const o of all) {
            if (o === q)
                continue;
            const dd = d(a, o.a);
            if (dd < 2.1 && dd > .001) {
                const w = (2.1 - dd) * .65;
                dx += (a.x - o.a.x) / dd * w;
                dy += (a.y - o.a.y) / dd * w;
            }
        }
        const len = Math.hypot(dx, dy);
        const motion = movementProfile(q.p.attributes.velocidade, q.p.attributes.acceleration ?? q.p.attributes.velocidade, q.p.attributes.agilidade ?? q.p.attributes.drible, q.stam);
        const sprint = chasers.has(a.id) || a.id===b.flight?.target || a.id===taker?.p.id || len>13;
        const max = motion.topSpeed * (sprint?1:.77) * (q.p.id === b.carrier ? .68 + attr(q, 'drible') * .009 : 1);
        const cap = Math.min(max, len * (1.35+attr(q,'posicionamento')*.035));
        let vx = len > .02 ? dx / len * cap : 0, vy = len > .02 ? dy / len * cap : 0;
        const accel = (vx * a.vx + vy * a.vy < 0 || Math.hypot(vx, vy) < Math.hypot(a.vx, a.vy) ? motion.braking : motion.drive) * STEP;
        const dv = Math.hypot(vx - a.vx, vy - a.vy);
        if (dv > accel) {
            vx = a.vx + (vx - a.vx) * accel / dv;
            vy = a.vy + (vy - a.vy) * accel / dv;
        }
        const prev = { x: a.x, y: a.y };
        a.vx = vx;
        a.vy = vy;
        a.x = c(a.x + vx * STEP, .5, 104.5);
        a.y = c(a.y + vy * STEP, .5, 67.5);
        const distance = d(a, prev);
        z.telemetry[a.side].distance += distance;
        const info = actions(z, a.id);
        info.metres += distance;
        const sprinting = Math.hypot(vx, vy) >= 5.2;
        if (sprinting && !a.sprinting) info.sprints++;
        a.sprinting = sprinting;
        const drain = (.00165 * distance + .008 * STEP + (chasers.has(a.id) ? .023 * STEP : 0) + (max>0&&Math.hypot(vx,vy)>max*.84?.009*STEP:0)) * (1.4 - q.p.attributes.resistencia / 35) * workloadFactor(q.t,q.slot.roleId,q.p.macroPosition)*(s.bench?.[q.a.side]?.shout==='Pilhar o time'&&s.minute <= s.bench[q.a.side]!.until && s.bench[q.a.side]!.delta > 0 ? 1.15 : 1) * (s.minute > 75 ? 1 - (a.side === 'home' ? s.homeGymLv : s.awayGymLv) * .035 : 1);
        stamina(s, a.side)[a.id] = Math.max(0, q.stam - .84 * drain);
        q.stam = stamina(s, a.side)[a.id];
    }
}
function exemptRestart(kind: Restart | null) {
    return kind === 'throw' || kind === 'corner' || kind === 'goal_kick';
}
function handDistribution(b:Ball, q:Context, length:number) {
    return !!b.inHands && length <= 32 && (q.t.inTransition.gkDistribution !== 'longo' || length <= 23);
}
function launch(s: LiveMatchState, z: SpatialState, q: Context, target: V, kind: Flight['kind'], receiver: Context | undefined, height: number, all: Context[], exempt = false) {
    const b = z.ball, from = { x: b.x, y: b.y }, length = Math.max(.2, d(from, target)), dx = (target.x - b.x) / length, dy = (target.y - b.y) / length;
    const thrown = kind === 'pass' && handDistribution(b,q,length);
    const highCross = kind === 'cross' && height > 0;
    const duration = height === 2 ? 2.02 : height === 3 ? 1.25 : highCross ? 1.64 : 1.4;
    const speed = kind === 'shot' ? 25 + q.p.attributes.finalizacao * .3
        : thrown ? c(11 + length * .32, 12, 21)
        : height > 0 ? c(length / duration, 7, 29)
        : c(Math.sqrt(2 * 4.8 * length + (length <= 18 ? 15 ** 2 : 12 ** 2)), 10, 27);
    // No cruzamento, a bola chega ao alvo ainda no ar. O arrasto é aplicado a cada STEP.
    const initial = thrown ? 1.68 : height > 0 ? .12 : 0;
    const arrival = highCross ? (height === 3 ? 1.46 : 1.72) : 0;
    const travel = length / speed;
    const flightTime = travel + .175 * travel * Math.max(0, travel - STEP) / speed;
    const vz = thrown || highCross
        ? Math.max(-3.8, 4.9 * flightTime + (arrival - initial) / flightTime)
        : height > 0 ? Math.max(1.9, 4.9 * travel - .12 / travel) : 0;
    b.inHands = false;
    b.carrier = null;
    // A posição é congelada no toque. Vale também para outro atacante que pegue um desvio.
    const line = exempt ? 100 : legalLine(q.a.side, from, all.filter(o => o.a.side !== q.a.side));
    const beyondAtKick = all.filter(o => o !== q && o.a.side === q.a.side && local(o.a, q.a.side).x > line + 1e-6).map(o => o.p.id);
    b.flight = { kind, side: q.a.side, from: q.p.id, target: receiver?.p.id ?? null, destination: { ...target }, origin: from, vx: dx * speed, vy: dy * speed, vz, z: initial, thrown, age: 0, beyondAtKick, offside: !!receiver && beyondAtKick.includes(receiver.p.id) };
    b.restart = null;
    z.hold = 0;
    s.ballFromX = norm(from).x;
    s.ballFromY = norm(from).y;
    s.passTrailKind = kind === 'shot' ? 'shot' : 'pass';
    if (kind === 'pass' || kind === 'cross') {
        const st = stats(s, q.a.side), m = z.telemetry[q.a.side];
        st.passesAttempted++;
        actions(z, q.p.id).passes++;
        m.passCount++;
        m.passMetres += length;
        const start = local(from, q.a.side), finish = local(target, q.a.side);
        if (start.x < 35 && length <= 18) m.buildUpShort++;
        if (finish.x - start.x > 8) {
            m.forwardPasses++;
            if (z.time - z.lastChange < 4.5) m.counters++;
            if (receiver && ['fb_classic', 'wb_attack'].includes(receiver.slot.roleId) && start.x > 43) {
                if (finish.y < 24) m.overlapsLeft++;
                if (finish.y > 76) m.overlapsRight++;
            }
        }
        const ly = local(target, q.a.side).y;
        if (ly < 33)
            m.left++;
        else if (ly > 67)
            m.right++;
        else
            m.centre++;
    }
}
function segmentDistance(p: V, a: V, b: V) { const dx = b.x - a.x, dy = b.y - a.y; const t = c(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return { dist: d(p, { x: a.x + dx * t, y: a.y + dy * t }), t }; }
function passOptions(q: Context, z: SpatialState, all: Context[], restartKind: Restart | null) {
    const b = z.ball, t = q.t, ip = t.inPossession, localB = local(b, q.a.side);
    const direct = ['muito_curto', 'curto', 'normal', 'direto', 'muito_direto'].indexOf(ip.passingDirectness);
    const desired = [8, 12, 16, 27, 40][Math.max(0, direct)];
    const opponents = all.filter(o => o.a.side !== q.a.side);
    const line = legalLine(q.a.side, b, opponents);
    const runner = !restartKind && selectRunner(all, q, line, z.time - z.lastChange < 4.5);
    const keeper = opponents.find(o => o.slot.macroHint === 'GOL');
    const inArea = insideArea(b, other(q.a.side));
    const pressure = nearest(opponents, b);
    const underPressure = pressure ? d(pressure.a, b) < 5 : false;
    const opts: Array<{
        receiver: Context;
        point: V;
        score: number;
        length: number;
        cross: boolean;
        through: boolean;
        air: boolean;
        lane: Context | undefined;
        laneDistance: number;
        receiverSpace: number;
    }> = [];
    for (const r of all) {
        if (r.a.side !== q.a.side || r.p.id === q.p.id)
            continue;
        const raw = d(q.a, r.a);
        if (raw < 2.8 || raw > 62)
            continue;
        const at = local(r.a, q.a.side);
        const tolerance = c((19 - attr(q, 'decisoes')) * .2, .16, 1.65);
        if (!exemptRestart(restartKind) && at.x > line + tolerance)
            continue;
        const lead = c(raw / 35, .12, .55) * (direct >= 3 ? 1.3 : .75);
        const point = { x: c(r.a.x + r.a.vx * lead, 1, 104), y: c(r.a.y + r.a.vy * lead, 1, 67) };
        let through = false;
        if (r === runner && line - at.x < 4 && raw >= 8 && raw < 34 && !underPressure) {
            const depth = Math.min(92, at.x + c(raw * .33, 4.5, 9));
            const runTo = world({ x: depth, y: 50 + (at.y - 50) * .78 }, q.a.side);
            const clear = opponents.every(o => segmentDistance(o.a, b, runTo).dist > 1.45);
            if (clear && depth > line + 1 && (!keeper || d(keeper.a, runTo) > d(r.a, runTo) + 1)) {
                through = true;
                Object.assign(point, runTo);
            }
        }
        const l = local(point, q.a.side), length = d(b, point), progress = l.x - localB.x;
        const wide = localB.y < 26 || localB.y > 74;
        const central = l.x > 79 && Math.abs(l.y - 50) < 19;
        const pullback = !restartKind && central && progress <= 0 && localB.x > 84 && Math.abs(l.y - 50) < Math.abs(localB.y - 50);
        const cross = !through && !pullback && (restartKind === 'corner' ? t.setPieces.cornerRoutine !== 'curto' || length > 19 :
            wide && localB.x > (ip.crossType === 'antecipados' ? 52 : 64) && l.x > 74 && l.y > 24 && l.y < 76 && length > 10);
        let air = restartKind === 'throw' || (restartKind === 'corner' && cross) || (!through && !pullback &&
            (cross ? ip.crossType === 'variados' ? r.movement.aerial && length >= 13 : ip.crossType !== 'rasteiros' : length > 30 && direct >= 3));
        const nearestOpp = nearest(opponents, point);
        const space = nearestOpp ? d(nearestOpp.a, point) : 12;
        let laneRisk = 0, laneDistance = Infinity, lane: Context | undefined;
        for (const o of opponents) {
            const seg = segmentDistance(o.a, b, point);
            if (seg.t > .04 && (seg.t < .97 || d(o.a, point) < 3.5)) {
                laneRisk = Math.max(laneRisk, c((3.8 - seg.dist) / 3.8, 0, 1) * (air ? .45 : 1));
                if (seg.dist < laneDistance) {
                    lane = o;
                    laneDistance = seg.dist;
                }
            }
        }
        const vision=attr(q,'visao'),decision=attr(q,'decisoes');
        const preference = 1 - Math.min(1, Math.abs(length - desired) / (desired + 10));
        let score = 1.4 + preference * 1.6 + progress * (direct >= 3 ? .055 : .035) + c(space, 0, 12) * .10 - laneRisk * (underPressure ? 2.3 : 1.7);
        if (!restartKind && localB.x > 66 && progress < 0 && !pullback)
            score -= Math.min(4, 1.45 + Math.abs(progress) * .13);
        if (through) score += 1.14 + (vision - 12) * .14 + (ip.runPreference === 'profundidade' ? .65 : 0);
        if (pullback && space > 2.5 && laneDistance > 1.8) score += 1.1;
        if (!restartKind && inArea) {
            if (central && space > 2.5) score += .85;
            if (l.x > 82 && Math.abs(l.y - 50) > 26) score -= 3;
        }
        if (length <= 16 && laneDistance >= 3.5) score += .32;
        score += (vision-12)*.025*Math.max(0,progress/10) + (decision-12)*.065*(space/8-laneRisk);
        if(ip.switchPlay&&Math.abs(l.y-localB.y)>35&&space>5)score+=.9;
        if(ip.runPreference==='profundidade'&&progress>12&&space>3)score+=.45;
        if(ip.runPreference==='aproximar'&&length<18)score+=.45;
        if (direct <= 1 && length > 24)
            score -= 1.3;
        if (direct >= 3 && progress > 15)
            score += .7;
        if (ip.focusPlay === 'esquerda')
            score += (50 - l.y) * .022;
        else if (ip.focusPlay === 'direita')
            score += (l.y - 50) * .022;
        else if (ip.focusPlay === 'meio')
            score += (50 - Math.abs(l.y - 50)) * .016;
        if (ip.playOutFromBack && localB.x < 35 && length < 23 && r.slot.macroHint !== 'ATA')
            score += .7;
        if (r.slot.roleId === 'dm_regista' || r.slot.roleId === 'am_playmaker')
            score += .3;
        if (r.slot.roleId === 'st_false9' && l.x > 50)
            score += .35;
        if (r.slot.macroHint === 'GOL')
            score -= localB.x < 45 ? .4 : 3;
        if (z.time - z.lastChange < 5 && t.inTransition.whenBallWon === 'contra_ataque')
            score += progress * .045;
        if (z.time - z.lastChange < 5 && t.inTransition.whenBallWon === 'manter_posse')
            score += length < 18 ? .7 : -.5;
        if (q.slot.individualInstruction === 'arriscar_passes')
            score += progress * .018 + laneRisk * .35;
        if (restartKind === 'corner') {
            const routine = t.setPieces.cornerRoutine ?? 'primeira_trave';
            if (routine === 'curto') score += length <= 19 ? 8 : -2;
            else {
                const desiredY = 50 + (localB.y < 50 ? 1 : -1) * (routine === 'primeira_trave' ? -15 : 15);
                score += l.x > 82 ? 3.2 - Math.abs(l.y - desiredY) * .095 + (attr(r,'cabeceio') - 10) * .12 : -3;
            }
        }
        if (cross) {
            score += ['wg_classic', 'wb_attack'].includes(q.slot.roleId) ? 1.0 : .1;
            if (ip.crossType === 'antecipados' && localB.x < 82)
                score += .65;
            if (ip.crossType === 'flutuados' && r.movement.aerial)
                score += .6;
        }
        if (localB.x<=50 && !cross) {
            const risk = Math.max(0,4.5-space)*.62 + laneRisk*(air?.4:1.65);
            score -= risk * (localB.x<32?1.4:1);
            if (r.slot.macroHint==='GOL') score-=1.3+risk;
            if (length<25 && progress>0 && space>4) score+=.45;
        }
        if (q.slot.macroHint === 'GOL' || restartKind === 'goal_kick') {
            const dist = t.inTransition.gkDistribution;
            // Em vez de jogar diretamente no marcador, compara também a chegada dele.
            const closing=opponents.reduce((min,o)=>Math.min(min,d({x:o.a.x+o.a.vx*.65,y:o.a.y+o.a.vy*.65},point)),Infinity);
            score-=Math.max(0,5.5-closing)*1.35;
            if (dist!=='longo' && length<=25 && space>4 && laneDistance>2.5) score+=1.7;
            if (dist === 'curto_zagueiros')
                score += r.slot.roleId.startsWith('cb_') && length < 25 ? 3 : -.6;
            if (dist === 'laterais')
                score += l.y < 25 || l.y > 75 ? 2 : -.5;
            if (dist === 'longo') {
                score += length > 32 && progress > 22 ? 3 : -1;
                air = length > 25;
            }
            if (dist === 'rapido')
                score += progress * .035;
        }
        if (restartKind === 'throw' && length > 22)
            continue;
        opts.push({ receiver: r, point, score, length, cross, through, air, lane, laneDistance, receiverSpace: space });
    }
    return opts.sort((a, b) => b.score - a.score);
}
function markPlay(s:LiveMatchState,side:Side,kind:'loss'|'shot'|'switch',player:string,a:V,b:V){
    (s.marks??=[]).push({minute:s.minute,frame:s.microSteps.length,side,kind,player,
      path:[a.x,a.y,b.x,b.y].map(Math.round)});
}
function xgFor(q: Context, all: Context[], ball: V, penalty: boolean) {
    if (penalty) return .76;
    const goal = { x: q.a.side === 'home' ? 105 : 0, y: 34 };
    const goalDepth = Math.abs(goal.x - ball.x);
    const angle = Math.abs(Math.atan2(goal.y + 3.66 - ball.y, Math.max(.2, goalDepth))
        - Math.atan2(goal.y - 3.66 - ball.y, Math.max(.2, goalDepth)));
    const rival = all.filter(o => o.a.side !== q.a.side);
    const bodies = rival.filter(o => o.slot.macroHint !== 'GOL');
    const close = bodies.filter(o => d(o.a, ball) < 3.4).length;
    const inLane = bodies.filter(o => {
        const lane = segmentDistance(o.a, ball, goal);
        return lane.t > .10 && lane.t < .93 && lane.dist < 1.45;
    }).length;
    const keeper = rival.find(o => o.slot.macroHint === 'GOL');
    const keeperBonus = keeper ? c(Math.abs(keeper.a.y - goal.y) * .015 + Math.max(0, Math.abs(keeper.a.x - goal.x) - 4) * .018, 0, .36) : .45;
    const sight = 1 - Math.exp(-angle * 1.8);
    return c((.43 * sight * Math.exp(-d(goal, ball) / 28) * (1 + keeperBonus)) /
        (1 + close * .42 + inLane * .39), .005, .58);
}
function shoot(s: LiveMatchState, z: SpatialState, q: Context, all: Context[], rng: () => number, penalty = false, directFreeKick=false) {
    const b = z.ball, side = q.a.side, quality = xgFor(q, all, b, penalty);
    const at = { x: b.x, y: b.y }, goalX = side === 'home' ? 105 : 0;
    const st = stats(s, side);
    markPlay(s,side,'shot',q.p.id,b,{x:side==='home'?105:0,y:34});
    st.shots++;
    if (local(b, side).x >= 84.29 && Math.abs(local(b, side).y - 50) <= 29.65) z.telemetry[side].shotsInBox++;

    const lastCross = z.lastPass?.to === q.p.id && z.time - z.lastPass.time <= STEP && (z.lastPass.aerialHeight ?? 0) >= .4;
    const prepDrill = MATCH_PREP_DRILLS[(side === 'home' ? s.matchPrep?.homeDrill : s.matchPrep?.awayDrill) ?? 'nenhum'];
    const trainFocus = (side === 'home' ? s.matchPrep?.homeTrainingFocus : s.matchPrep?.awayTrainingFocus) ?? 'balanceado';
    const extraList = (side === 'home' ? s.matchPrep?.homeExtraSpecialists : s.matchPrep?.awayExtraSpecialists) ?? [];
    const extraFocus = side === 'home' ? s.matchPrep?.homeExtraFocus : s.matchPrep?.awayExtraFocus;
    const extraShotBonus = extraList.includes(q.p.id) && (
      (directFreeKick && extraFocus === 'faltas') ||
      (penalty && extraFocus === 'penaltis') ||
      (!penalty && !directFreeKick && extraFocus === 'finalizacao')
    ) ? 3.2 : 0;
    const setPieceShotBonus = (directFreeKick || lastCross) ? prepDrill.setPieceBonusPct * 0.5 : 0;
    const trailingOrDerby = s.isDerby || (side === 'home' ? s.homeGoals < s.awayGoals : s.awayGoals < s.homeGoals);
    const focusShotBonus = trainFocus === 'tecnico' ? 0.9 : trainFocus === 'mental' && trailingOrDerby ? 1.3 : 0;
    const range = Math.hypot(goalX - at.x, at.y - 34);
    const aimPenalty = penalty ? 0 : c((range - 12) * .6, -2, 9);
    const shotTrace = probabilityTrace(penalty ? 68 : 16, [
        {label:'Distância da finalização',deltaPct:-aimPenalty},
        {label:'Compostura sob pressão',deltaPct:(attr(q,'compostura')-12)*.75},
        {label:'Técnica do cabeceio',deltaPct:lastCross?(attr(q,'cabeceio')-attr(q,'finalizacao'))*1.4:0},
        {label:'Finalização base',deltaPct:q.p.attributes.finalizacao*1.55},
        ...attrMods(q,'finalizacao',1.55,'Finalização'),
        {label:'Falta direta: 60% Faltas + 40% Finalização',deltaPct:directFreeKick?(extraAttributes(q.p.attributes).faltas-q.p.attributes.finalizacao)*.6*1.55:0},
        {label:'Preparação & treino da semana',deltaPct:prepDrill.shotBonusPct+setPieceShotBonus+focusShotBonus+extraShotBonus},
        {label:'Qualidade da oportunidade (xG)',deltaPct:quality*33},
        {label:'Energia direta',deltaPct:(q.stam-80)*.08},
        {label:'Moral direta',deltaPct:(q.p.morale-70)*.03},
    ],19,85);
    const onPct=shotTrace.finalPct;
    // Estimativa antes de bloqueios e defesas. A conversão ao chegar ao gol
    // usa a mesma qualidade de chance e a posição real do goleiro no lance.
    const sightlineThreat = penalty ? .76 : Math.min(.87, quality * onPct / 100 * 1.58);
    z.telemetry[side].shotThreat += sightlineThreat;
    // The on-target estimate precedes the live block, reaction and reach checks.
    const probability = penalty ? .76 : Math.min(.82,sightlineThreat * 1.18);
    st.xg += probability;
    actions(z,q.p.id).shots++;
    actions(z,q.p.id).xg += probability;
    const roll = rollD100(rng);
    const on = roll <= onPct;
    const crossingY = on ? 34 + (rng() - .5) * 6.6 : 34 + (rng() < .5 ? -1 : 1) * (4.5 + rng() * 8);
    const target = { x: goalX + dir(side) * 2, y: b.y + (crossingY - b.y) * (Math.abs(goalX - b.x) + 2) / Math.max(.1, Math.abs(goalX - b.x)) };
    launch(s, z, q, target, 'shot', undefined, 0, all);
    const f = z.ball.flight!;
    f.xg = probability;
    f.goalExposure = quality;
    const airHeight=z.lastPass?.to===q.p.id&&z.time-z.lastPass.time<=STEP?z.lastPass.aerialHeight:undefined;
    const keeper=all.find(o=>o.a.side!==side&&o.slot.macroHint==='GOL');
    f.finishType=classifyFinish({penalty,directFreeKick,airHeight,distance:d(at,{x:goalX,y:34}),crossingY,keeperAdvanced:!!keeper&&Math.abs(keeper.a.x-goalX)>4});
    if (lastCross) {
        f.z = Math.min(2.1,airHeight!);
        f.vz = f.finishType === 'cabeça' ? -.7 : 1.35;
    }
    f.goalRoll = rollD100(rng);
    s.phaseLabel = f.finishType === 'cabeça' ? `${short(q.p)} cabeceia!` : `${short(q.p)} finaliza!`;
    s.lastTickHighlight = true;
    log(s, z, side, 'shot', `${short(q.p)}: ${f.finishType==='cabeça'?'cabeçada':'chute'} ${on ? 'no alvo' : 'fora'} (${Math.round(onPct)}% no alvo)`, onPct, roll, q.p.id, [], at, target, {}, {trace:shotTrace,outcome:on?'no alvo':'fora'});
}
export function shortPassTrace(skill: number, decisions: number, energy: number) {
    return probabilityTrace(93, [
        { label: 'Passe curto com linha livre', deltaPct: 0 },
        { label: 'Execução efetiva', deltaPct: (skill - 12) * .32 },
        { label: 'Decisões efetivas', deltaPct: (decisions - 12) * .18 },
        { label: 'Energia', deltaPct: -(100 - energy) * .041 },
    ], 88, 95);
}
function decide(s: LiveMatchState, z: SpatialState, q: Context, all: Context[], rng: () => number, restartKind: Restart | null = null) {
    const b = z.ball, t = q.t, ip = t.inPossession, opp = nearest(all.filter(o => o.a.side !== q.a.side), b), pressure = opp ? d(opp.a, b) : 20;
    const options = passOptions(q, z, all, restartKind);
    const best = options[0];
    const goal = { x: q.a.side === 'home' ? 105 : 0, y: 34 };
    const distance = d(b, goal), quality = xgFor(q, all, b, restartKind === 'penalty');
    const loc = local(b, q.a.side), inArea = !restartKind && insideArea(b, other(q.a.side));
    const box = inArea && quality >= .13 && pressure >= 2.4 && q.slot.individualInstruction !== 'chutar_menos';
    const shotAllowed = restartKind!=='indirect' && (box || restartKind === 'penalty' || (restartKind === 'free_kick' && distance < 27) || (!restartKind && distance < (ip.finalThird === 'rematar_sempre' ? 34 : ip.finalThird === 'levar_area' ? 19 : 25) && q.slot.macroHint !== 'GOL'));
    let shotWeight = shotAllowed ? (quality * 5.6 + .045)*(.8+attr(q,'finalizacao')*.017) : 0;
    // Prefer another pass when shooting from range or into a closing defender.
    if (!restartKind && !box && best && distance > 13)
        shotWeight *= c(1.14 - (distance-13)*.075 - (pressure<2.5?.24:0),.34,1);
    if (!restartKind && !box && best) {
        // Sem ângulo ou com o corredor fechado, procura o apoio para construir outra chance.
        const blocked = pressure < 2.5 || quality < .075;
        shotWeight *= blocked ? .55 : .98;
    }
    if (ip.finalThird === 'rematar_sempre')
        shotWeight *= 2.0;
    if (ip.finalThird === 'levar_area' && distance > 14)
        shotWeight *= .32;
    if (q.slot.individualInstruction === 'chutar_menos')
        shotWeight *= .24;
    if (q.slot.roleId.startsWith('st_'))
        shotWeight *= 1.25;
    let passWeight = best ? Math.max(.2, best.score) * .95 : 0;
    let carryWeight = restartKind || b.inHands ? 0 : (ip.dribbling === 'menos' ? .30 : ip.dribbling === 'enfrentar' ? 1.65 : .85) * (pressure < 3 ? .65 : 1.25) * (attr(q,'drible') / 12);
    if (q.slot.macroHint==='GOL' || (inArea && (best || shotAllowed))) carryWeight=0;
    else if (loc.x<=50 && pressure<5) carryWeight*=.25;
    else if (best && ip.dribbling !== 'enfrentar') carryWeight *= pressure < 4 ? .38 : .62;
    if (ip.creativeFreedom === 'expressivo')
        carryWeight *= 1.25;
    if (ip.creativeFreedom === 'disciplinado')
        carryWeight *= .8;
    const finalThird = loc.x >= 66.67 && !restartKind;
    const boxFloor = box && quality > .2 && distance < 13 ? 76 : ip.finalThird === 'rematar_sempre' ? 57 : ip.finalThird === 'levar_area' ? 36 : 43;
    const shotChoice = shotChoiceTrace(shotWeight, passWeight, carryWeight, finalThird, box, boxFloor);
    if (finalThird) shotWeight *= 1.5;
    if (box) shotWeight = Math.max(shotWeight, (passWeight + carryWeight) * boxFloor / (100 - boxFloor));
    let immediateShot=restartKind==='penalty';
    if (immediateShot) {
        shoot(s, z, q, all, rng, restartKind === 'penalty',restartKind==='free_kick');
        return;
    }
    const weights = [{ label: 'Passe', weight: passWeight }, { label: 'Conduzir', weight: carryWeight }, { label: 'Chute', weight: shotWeight }];
    const total = weights.reduce((a, v) => a + v.weight, 0);
    if (total <= 0) {
        z.hold = 0;
        return;
    }
    const roll = rollD100(rng), r = roll / 100 * total;
    const choice = r <= passWeight ? 'Passe' : r <= passWeight + carryWeight ? 'Conduzir' : 'Chute';
    let cumulative = 0;
    const table = weights.filter(v => v.weight > 0).map(v => { const before = Math.round(cumulative / total * 100); cumulative += v.weight; return { ...v, pct: Math.round(cumulative / total * 100) - before }; });
    recordAudit(s,z,q.a.side,'choice','Propensão de finalização',b,{actorId:q.p.id,trace:shotChoice,outcome:choice,rule:'Chute ocupa o intervalo final da tabela cumulativa.'},roll,table,roll);
    if (choice === 'Chute') {
        log(s, z, q.a.side, 'action', `${short(q.p)} escolhe finalizar`, Math.round(shotWeight / total * 100), roll, q.p.id, [], b, goal, { action: 'Chute', actionTable: table, actionRoll: roll }, {kind:'choice',outcome:'Chute escolhido',rule:'Tabela cumulativa de pesos; não comparar dado com a chance isolada.'});
        shoot(s, z, q, all, rng,false,restartKind==='free_kick');
        return;
    }
    if (choice === 'Conduzir' || !best) {
        log(s, z, q.a.side, 'action', `${short(q.p)} escolhe conduzir`, Math.round(carryWeight / total * 100), roll, q.p.id, [], b, b, { action: 'Conduzir', actionTable: table, actionRoll: roll }, {kind:'dribble',outcome:'Condução escolhida',rule:'Tabela cumulativa de pesos; não é um teste de sucesso do drible.'});
        s.phaseLabel = `${short(q.p)} conduz`;
        s.passTrailKind = 'dribble';
        z.hold = 0;
        return;
    }
    recordAudit(s,z,q.a.side,'choice',`${short(q.p)} escolhe passar`,b,{actorId:q.p.id,trace:probabilityTrace(passWeight/total*100,[]),outcome:'Passe escolhido',rule:'Tabela cumulativa de pesos; não é teste binário.'},roll,table,roll);
    // Candidate selection is contextual and reproducible, not a random pitch coordinate.
    const candidates = options.slice(0, Math.min(options.length, ip.creativeFreedom === 'disciplinado' ? 1 : ip.creativeFreedom === 'expressivo' ? 4 : 3));
    const ws = candidates.map(v => Math.exp(c((v.score - best.score) * (1.6+attr(q,'decisoes')*.105), -12, 0)));
    const candidateTotal=ws.reduce((a,v)=>a+v,0), candidateRoll=rng();
    let pick=candidateRoll*candidateTotal,idx=0;
    while (idx < ws.length - 1 && (pick -= ws[idx]) > 0)
        idx++;
    const opt = candidates[idx];
    recordAudit(s,z,q.a.side,'choice',`${short(q.p)} escolhe ${short(opt.receiver.p)} como alvo`,b,{actorId:q.p.id,targetId:opt.receiver.p.id,trace:probabilityTrace(ws[idx]/candidateTotal*100,[]),outcome:'alvo escolhido',rule:'Sorteio contínuo ponderado entre opções contextuais (não é teste binário).'},candidateRoll*100,candidates.map((v,i)=>({label:v.receiver.p.name,weight:ws[i],pct:ws[i]/candidateTotal*100})));
    const skillKey = q.slot.macroHint === 'GOL' ? 'jogoComPes' : opt.cross ? 'cruzamento' : 'passe';
    const tempo = ['lento', 'normal', 'elevado', 'altissimo'].indexOf(ip.tempo);
    const activeCap = resolveOnPitchCaptain(t, players(s, q.a.side), sent(s, q.a.side));
    const leadership = activeCap ? (setPieceScore(activeCap,'captainId') - 10) * .18 : 0;
    const foot= q.p.preferredFoot==='Ambidestro'?0:opt.cross&&((localBForFoot(q.a,q.a.side)<50)===(q.p.preferredFoot==='Esquerdo'))?1.2:0;
    const simple = opt.length <= 16 && !opt.through && !opt.cross && !opt.air && opt.laneDistance >= 3.5 && opt.receiverSpace >= 3.5 && pressure >= 3.5;
    const pressers = all.filter(o => o.a.side !== q.a.side && d(o.a, b) < 4).length;
    const myDrill = MATCH_PREP_DRILLS[(q.a.side === 'home' ? s.matchPrep?.homeDrill : s.matchPrep?.awayDrill) ?? 'nenhum'];
    const myFocus = (q.a.side === 'home' ? s.matchPrep?.homeTrainingFocus : s.matchPrep?.awayTrainingFocus) ?? 'balanceado';
    const rivalRead = q.a.side === 'home' ? (s.matchPrep?.awayReadOfHome ?? 0) : (s.matchPrep?.homeReadOfAway ?? 0);
    const exposedFlank = q.a.side === 'home' ? s.matchPrep?.homeExposedFlank : s.matchPrep?.awayExposedFlank;
    const timedActive = s.timedOrder?.[q.a.side];
    const invertedLive = Boolean(timedActive && s.minute <= timedActive.expiresMinute && timedActive.kind === 'inverter_lado');
    const locPass = local(b, q.a.side);
    const inExposedZone = exposedFlank
      ? (exposedFlank === 'left' ? locPass.y < 36 : exposedFlank === 'right' ? locPass.y > 64 : locPass.y >= 34 && locPass.y <= 66)
      : true;
    const rivalPatternPenalty = !invertedLive && rivalRead > 0 && locPass.x < 55 && inExposedZone ? -rivalRead * 4.5 : 0;
    const isSetPiecePass = restartKind === 'corner' || (restartKind === 'free_kick' && opt.cross);
    const extraSpecList = (q.a.side === 'home' ? s.matchPrep?.homeExtraSpecialists : s.matchPrep?.awayExtraSpecialists) ?? [];
    const extraSpecFocus = q.a.side === 'home' ? s.matchPrep?.homeExtraFocus : s.matchPrep?.awayExtraFocus;
    const extraSetPieceBonus = isSetPiecePass && extraSpecList.includes(q.p.id) && (restartKind === 'corner' ? extraSpecFocus === 'escanteios' : extraSpecFocus === 'faltas') ? 3.5 : 0;
    const prepPassDelta = myDrill.passBonusPct + (isSetPiecePass ? myDrill.setPieceBonusPct + extraSetPieceBonus : 0) + (myFocus === 'tatico' ? 0.8 : myFocus === 'tecnico' ? 0.6 : 0) + (invertedLive && opt.length > 22 ? 2.5 : 0);
    const buildUp=locPass.x<=50 && !opt.cross && opt.length<=32;
    const open=opt.receiverSpace>3 && opt.laneDistance>2 && pressure>2;
    // Um passe rápido fora da saída de bola depende do domínio e da pressão.
    const quickPass = !restartKind && !buildUp && z.hold <= .75 && q.slot.macroHint !== 'GOL';
    const touchCost = quickPass ? c(7 - attr(q, 'primeiroToque') * .3, 1, 6) + Math.max(0, 7 - pressure) * 1.85 : 0;
    const baseTrace = simple ? shortPassTrace(attr(q, skillKey), attr(q, 'decisoes'), q.stam) : probabilityTrace(92,[{label:'Passe rápido e pressão',deltaPct:-touchCost},{label:'Gramado',deltaPct:opt.air?0:(s.homePitchQuality??0)*.55},{label:'Pé preferido',deltaPct:foot},{label:'Liderança do capitão',deltaPct:leadership},{label:'Familiaridade tática',deltaPct:(t.familiarity-75)*.07},{label:'Preparo semanal & bola parada',deltaPct:prepPassDelta},{label:'Leitura rival da sua saída',deltaPct:rivalPatternPenalty},{label:'Decisões base',deltaPct:(q.p.attributes.decisoes-12)*.35},...attrMods(q,'decisoes',.35,'Decisões'),{label:'Afinidade da função direta',deltaPct:(q.fit-65)*.045},{label:'Moral direta',deltaPct:(q.p.morale-70)*.025},{label:'Mando',deltaPct:q.a.side==='home'?(s.homeAdvantageBonus-1)*15:0},{label:'Escanteio / falta lateral: 60% Escanteios + 40% Cruzamento',deltaPct:isSetPiecePass?(extraAttributes(q.p.attributes).escanteios-q.p.attributes.cruzamento)*.6*1.2:0},{label:'Atributo de execução base',deltaPct:(q.p.attributes[skillKey]-12)*1.2},...attrMods(q,skillKey,1.2,'Execução'),{label:'Distância',deltaPct:-Math.max(0,opt.length-18)*.36},{label:'Corredor de passe ocupado',deltaPct:-Math.max(0,3.5-opt.laneDistance)*1.85},{label:'Pressão dupla',deltaPct:-Math.max(0,pressers-1)*3},{label:'Passe aéreo',deltaPct:opt.air?-3:0},{label:'Pressão rival',deltaPct:-Math.max(0,4-pressure)*3},{label:'Ritmo tático',deltaPct:-tempo*1.3},{label:'Energia direta',deltaPct:-(100-q.stam)*.055}],52,98);
    // A linha livre já está no cálculo do passe simples. Evita somar o bônus de
    // espaço duas vezes, preservando a proteção da reposição do goleiro.
    const passTrace=buildUp && (!simple || skillKey==='jogoComPes') ? probabilityTrace(baseTrace.basePct,[...baseTrace.modifiers,
        {label:'Saída de bola',deltaPct:open?7:3},
        {label:'Reposição curta do goleiro',deltaPct:skillKey==='jogoComPes' && opt.length<=25?6:0}
    ],52,skillKey==='jogoComPes'?99.5:98) : baseTrace;
    const accuracy = passTrace.finalPct;
    const exec = rollD100(rng);
    const accurate = exec <= accuracy;
    const scatterRoll = rng(), angleRoll = rng();
    const dx = (opt.point.x - b.x) / opt.length, dy = (opt.point.y - b.y) / opt.length;
    const lateral = (angleRoll < .5 ? -1 : 1) * (accurate ? .15 + scatterRoll * .35 : 2 + 3 * scatterRoll);
    const toMarker = !accurate && !!opt.lane && opt.laneDistance < 1 && !buildUp;
    const aim = toMarker ? opt.lane!.a : {
        x: opt.point.x - dy * lateral + (accurate ? 0 : dx * scatterRoll * 1.8),
        y: opt.point.y + dx * lateral + (accurate ? 0 : dy * scatterRoll * 1.8),
    };
    const point = { x: c(aim.x, .3, 104.7), y: c(aim.y, .3, 67.7) };
    const label = handDistribution(b,q,d(b,point)) ? 'reposição com a mão' : opt.through ? 'passe em profundidade' : opt.cross ? 'cruzamento' : opt.length > 27 ? 'lançamento' : opt.length < 13 ? 'passe curto' : 'passe';
    log(s, z, q.a.side, 'action', `${short(q.p)} → ${short(opt.receiver.p)}: ${label} | execução ${accurate ? 'precisa' : toMarker ? 'na linha do marcador' : 'imprecisa'}`, accuracy, exec, q.p.id, [], b, point, { action: 'Passe', actionTable: table, actionRoll: roll }, {kind:opt.cross?'cross':'pass',targetId:opt.receiver.p.id,trace:passTrace,outcome:accurate?'execução precisa':toMarker?'erro na direção do marcador':'desvio técnico perto do alvo',rule:'Precisão do passe; conclusão depende da recepção/interceptação.'});
    launch(s, z, q, point, opt.cross ? 'cross' : 'pass', opt.receiver, opt.air ? (opt.cross && ip.crossType === 'flutuados' ? 2 : opt.cross && ip.crossType === 'antecipados' ? 3 : 1) : 0, all, exemptRestart(restartKind));
    if (b.flight) {
        b.flight.through = opt.through;
        b.flight.keeperOutlet=skillKey==='jogoComPes' && opt.length<=25 && open;
        b.flight.simple = simple;
        b.flight.precise = accurate;
        const drill=q.a.side==='home'?s.matchPrep?.homeDrill:s.matchPrep?.awayDrill;
        if(restartKind==='corner'&&accurate&&(drill==='bola_parada'||extraSetPieceBonus>0)&&
          (!t.setPieces.cornerTakerId||t.setPieces.cornerTakerId===q.p.id)){
            const pattern=t.setPieces.cornerRoutine??'primeira_trave';
            const target=local(opt.point,q.a.side),near=(target.y<50)===(local(b,q.a.side).y<50);
            if(pattern==='curto'?opt.length<=19:opt.receiver.slot.macroHint==='ATA'&&target.x>82&&near===(pattern==='primeira_trave'))
                b.flight.routine=pattern;
        }
    }
    if (simple) z.telemetry[q.a.side].shortOpenAttempts++;
    const routine = restartKind === 'corner' ? (t.setPieces.cornerRoutine ?? 'primeira_trave').replaceAll('_', ' ') : '';
    s.phaseLabel = routine ? `Escanteio · ${routine} · ${short(opt.receiver.p)}` : `${short(q.p)} ${label} para ${short(opt.receiver.p)}`;
    if (routine) recordAudit(s, z, q.a.side, 'restart', s.phaseLabel, b, { actorId: q.p.id, targetId: opt.receiver.p.id, outcome: routine });
}
function shotEnd(s: LiveMatchState, z: SpatialState, f: Flight, all: Context[], rng: () => number, at: V, inside: boolean) {
    const side = f.side, opp = other(side), shooter = players(s, side).find(p => p.id === f.from), keeper = all.find(q => q.a.side === opp && q.slot.macroHint === 'GOL');
    const skill = keeper ? attr(keeper,'reflexos') : 5;
    const quality = f.goalExposure ?? f.xg ?? .1;
    // A probabilidade aqui é condicional: o chute já passou pelo bloqueio e acertou o alvo.
    const goalBase = quality > .70 ? 87 : quality * 100 * (3.03 + c((quality - .06) * 3, 0, .52));
    const keeperSkill=goalBase*(1+(12-skill)*.025);
    const travel = segmentDistance(keeper?.a ?? at, f.origin, at).dist;
    const reach = 1.95 + (keeper ? attr(keeper,'alcance') : skill) * .13 + Math.min(1.2, f.age) * 1.25;
    const reachModifier = keeper ? 1 + c((travel - reach) * .23, -.18, 1.1) : 1;
    const studiedList = opp === 'home' ? (s.matchPrep?.homeStudiedTakers ?? []) : (s.matchPrep?.awayStudiedTakers ?? []);
    const keeperStudiedPenalty = f.finishType === 'pênalti' && studiedList.includes(f.from);
    const studiedMod = keeperStudiedPenalty ? 0.91 : 1;
    const goalTrace = keeper ? traceStages(goalBase, [
        { label: 'Reflexos efetivos do goleiro', value: keeperSkill },
        { label: 'Posição e tempo de reação do goleiro', value: keeperSkill * reachModifier },
        ...(keeperStudiedPenalty ? [{ label: 'Goleiro estudou o cobrador (garrafa de análise)', value: keeperSkill * reachModifier * studiedMod }] : []),
    ], 2, 96) : probabilityTrace(100, [{ label: 'Gol vazio', deltaPct: 0 }]);
    const goalPct = goalTrace.finalPct;
    const roll = f.goalRoll ?? rollD100(rng);
    const goal = inside && roll <= goalPct;
    if(goal){const reviewRoll=rollD100(rng);recordAudit(s,z,side,'goal','Sorteio de checagem VAR',at,{actorId:f.from,trace:probabilityTrace(5,[]),outcome:reviewRoll<=5?'checagem':'sem checagem'},reviewRoll);if(reviewRoll<=5){const cancelRoll=rollD100(rng),cancel=cancelRoll<=18;recordAudit(s,z,side,'goal','VAR: possível falta na origem',at,{actorId:f.from,trace:probabilityTrace(18,[]),outcome:cancel?'gol anulado':'gol confirmado',rule:'Modelo beta de revisão de infração não detectada.'},cancelRoll);event(s,'buildup',side,shooter,cancel?'VAR: GOL ANULADO':'VAR: GOL CONFIRMADO',at,undefined,{varOutcome:cancel?'anulado':'confirmado',reason:'Possível falta na origem (modelo beta de revisão)'});if(cancel){stats(s,side).shotsOnTarget++;restart(s,z,'free_kick',opp,f.origin);s.activeBanner={id:++z.seq,kind:'chance',title:'VAR — GOL ANULADO',subtitle:'Falta na origem (revisão)',accentColor:'#fb7185'};z.bannerAt=z.time;return;}}}

    if (inside)
        stats(s, side).shotsOnTarget++;
    if (goal) {
        if (side === 'home')
            s.homeGoals++;
        else
            s.awayGoals++;
        const assist = z.lastPass?.to === f.from && z.lastPass.side === side && z.time - z.lastPass.time < 10 ? z.lastPass.from : undefined;
        event(s, 'goal', side, shooter, `GOOOL! ${shooter?.name ?? 'Atacante'}`, at, assist,{reason:assist&&z.lastPass?.routine?'corner:'+z.lastPass.routine:undefined,finishType:f.finishType,scoreAfter:{home:s.homeGoals,away:s.awayGoals}});
        const scorer = all.find(q => q.p.id === f.from);
        const provider = all.find(q => q.p.id === assist);
        if (scorer) rate(s, scorer, 'goal');
        if (provider) rate(s, provider, 'assist');
        for (const defender of all.filter(q => q.a.side === opp)) {
            rate(s, defender, 'conceded', defender === keeper && quality < .09 ? -.15 : 0);
        }
        s.activeBanner = { id: ++z.seq, kind: 'goal', title: s.events.slice(-2).some(e=>e.text==='VAR: GOL CONFIRMADO')?'VAR — GOL CONFIRMADO':'GOOOL!', subtitle: shooter?.name ?? '', accentColor: side === 'home' ? s.homeColor : s.awayColor };
    }
    else if (inside && keeper) {
        if(f.finishType==='pênalti')event(s,'chance',side,shooter,'Pênalti defendido',at,undefined,{finishType:f.finishType});
        event(s, 'save', opp, keeper.p, `${keeper.p.name} defende!`, at);
        rate(s, keeper, 'save', c(quality * .27, 0, .20));
        s.activeBanner = { id: ++z.seq, kind: 'save', title: 'DEFESA!', subtitle: keeper.p.name, accentColor: '#38BDF8' };
    }
    else
        event(s, 'chance', side, shooter, `${shooter?.name ?? 'Atacante'} finaliza para fora`, at, undefined,{finishType:f.finishType});
    if (!goal) {
        const shooterOnPitch = all.find(q => q.p.id === f.from);
        if (shooterOnPitch) {
            if (inside) rate(s, shooterOnPitch, 'target');
            if (quality >= .16 || !inside) rate(s, shooterOnPitch, quality >= .16 ? 'bigMiss' : 'miss');
        }
        const creator = all.find(q => q.p.id === z.lastPass?.from);
        if (creator && z.lastPass?.to === f.from && z.time - z.lastPass.time < 10 && quality >= .09) rate(s, creator, 'keyPass');
    }
    z.telemetry.shots.push({ ...norm(f.origin), side, xg: f.xg ?? quality, goal });
    if (z.telemetry.shots.length > 200)
        z.telemetry.shots.shift();
    if (inside)
        log(s, z, side, goal ? 'shot' : 'save', goal ? 'Gol confirmado' : 'Defesa do goleiro', goalPct, roll, goal ? f.from : keeper?.p.id ?? '', [], f.origin, at, {}, {kind:goal?'goal':'save',actorId:f.from,targetId:keeper?.p.id,trace:goalTrace,outcome:goal?'gol':'defesa',rule:'Dado ≤ chance de gol após reação do goleiro.'});
    else recordAudit(s,z,side,'shot','Finalização para fora',at,{actorId:f.from,outcome:'fora',rule:'Fora da baliza; sem teste de defesa.'});
    z.visualHeight = f.z;
    z.visualAt = inside && !goal && keeper ? { x: keeper.a.x, y: keeper.a.y } : { ...at };
    if (inside)
        z.bannerAt = z.time;
    if (goal) {
        restart(s, z, 'kickoff', opp, { x: 52.5, y: 34 });
        s.phaseLabel = 'GOL — saída do adversário';
    }
    else if (inside && keeper) {
        const cornerRoll=rng();
        recordAudit(s,z,opp,'save','Destino da defesa: escanteio',at,{actorId:keeper.p.id,trace:probabilityTrace(27,[]),outcome:cornerRoll<.27?'escanteio':'sem escanteio',rule:'Sorteio contínuo em %.'},cornerRoll*100);
        if (cornerRoll < .27) {
            stats(s, side).corners++;
            restart(s, z, 'corner', side, { x: side === 'home' ? 104.7 : .3, y: at.y < 34 ? .3 : 67.7 });
        }
        else { const reboundRoll=rng();
        recordAudit(s,z,opp,'save','Destino da defesa: rebote',at,{actorId:keeper.p.id,trace:probabilityTrace(24,[]),outcome:reboundRoll<.24?'rebote':'segurou a bola',rule:'Sorteio contínuo em %, condicionado a não sair escanteio.'},reboundRoll*100);
        if (reboundRoll < .24) {
            z.ball = { x: keeper.a.x, y: keeper.a.y, carrier: null, restart: null, restartSide: opp, wait: 0, flight: { kind: 'loose', side: opp, from: keeper.p.id, target: null, origin: { ...keeper.a }, vx: dir(opp) * 8, vy: (rng() - .5) * 9, vz: 0, z: 0, age: 0, offside: false, beyondAtKick: f.beyondAtKick } };
            z.lastPass = null;
            s.phaseLabel = 'Rebote do goleiro!';
        }
        else {
            gain(s, z, keeper);
            z.ball.inHands = true;
            s.phaseLabel = 'Goleiro segura a bola';
        }
        }
    }
    else
        restart(s, z, 'goal_kick', opp, { x: side === 'home' ? 99.5 : 5.5, y: 34 });
}
function flagOffside(s: LiveMatchState, z: SpatialState, q: Context) {
    rate(s, q, 'offside');
    restart(s, z, 'indirect', other(q.a.side), { x: q.a.x, y: q.a.y });
    stats(s,q.a.side).offsides=(stats(s,q.a.side).offsides??0)+1;
    event(s, 'buildup', q.a.side, q.p, 'Impedimento', q.a);
    recordAudit(s,z,q.a.side,'offside','Impedimento',q.a,{actorId:q.p.id,outcome:'impedimento',rule:'Regra posicional; sem sorteio.'});
}
function advanceFlight(s: LiveMatchState, z: SpatialState, all: Context[], rng: () => number) {
    const b = z.ball, f = b.flight;
    if (!f)
        return;
    const prev = { x: b.x, y: b.y };
    const oldZ = f.z;
    f.age += STEP;
    b.x += f.vx * STEP;
    b.y += f.vy * STEP;
    if (f.z > 0 || f.vz > 0) {
        f.z = Math.max(0, f.z + f.vz * STEP - 4.9 * STEP * STEP);
        f.vz -= 9.8 * STEP;
        if (f.z === 0)
            f.vz = 0;
    }
    const speed = Math.hypot(f.vx, f.vy);
    const factor = Math.max(0, 1 - (f.z > 0 ? .35 : rollingDrag(s.homePitchQuality??0,!!s.matchConditions?.wet)) * STEP / Math.max(.01, speed));
    f.vx *= factor;
    f.vy *= factor;
    // Swept segment: a fast ball cannot jump through a nearby player between ticks.
    const aimedPass = f.kind === 'pass' || f.kind === 'cross';
    const reachesTarget = aimedPass && f.destination && f.z === 0 &&
        !f.landedAt && d(prev, f.destination) <= d(prev, b) + .001;
    if (reachesTarget && f.destination) {
        b.x = f.destination.x;
        b.y = f.destination.y;
    }
    const end = { x: b.x, y: b.y };
    let boundaryT = 1;
    let boundary: 'goal' | 'touch' | null = null;
    for (const [axis, lo, hi] of [['x', 0, 105], ['y', 0, 68]] as const) {
        const delta = end[axis] - prev[axis];
        if (delta !== 0 && (end[axis] < lo || end[axis] > hi)) {
            const t = ((end[axis] < lo ? lo : hi) - prev[axis]) / delta;
            if (t < boundaryT) {
                boundaryT = c(t, 0, 1);
                boundary = axis === 'x' ? 'goal' : 'touch';
            }
        }
    }
    const limited = { x: prev.x + (end.x - prev.x) * boundaryT, y: prev.y + (end.y - prev.y) * boundaryT };
    if(z.referee&&f.kind!=='loose'&&f.z<.8&&segmentDistance(z.referee,prev,limited).dist<.8&&z.time-(z.lastRefContact??-100)>4){z.lastRefContact=z.time;const refRoll=rng()*100;recordAudit(s,z,f.side,'restart','Bola perto do árbitro',prev,{actorId:f.from,trace:probabilityTrace(1,[]),outcome:refRoll<1?'bola ao chão':'segue o jogo',rule:'Árbitro no corredor da bola.'},refRoll);if(refRoll<1){event(s,'buildup',f.side,undefined,'A bola tocou no árbitro — bola ao chão!',prev);restart(s,z,'drop_ball',f.side,prev);return;}}
    const contacts = all.filter(q => !(q.p.id === f.from && f.age < .75)).map(q => {
        let {dist,t} = segmentDistance(q.a, prev, limited);
        const reach = q.slot.macroHint === 'GOL' ? 2.35 : 1.5 + attr(q,'impulsao') * .035;
        // Na descida a bola pode entrar no alcance ainda dentro deste mesmo passo.
        const endZ = oldZ + (f.z - oldZ) * boundaryT;
        if ((f.kind === 'cross'||f.thrown) && oldZ > reach && endZ < reach) {
            t = Math.max(t, (oldZ - reach) / (oldZ - endZ));
            dist = Math.hypot(q.a.x-prev.x-(limited.x-prev.x)*t, q.a.y-prev.y-(limited.y-prev.y)*t);
        }
        const height = oldZ + (endZ-oldZ)*t;
        const radius = q.p.id === f.target ? (f.keeperOutlet&&f.precise?2.85:f.simple && f.precise ? 2.65 : f.precise ? 2.05 : 1.48)
            : q.slot.macroHint === 'GOL' ? 1.55 : f.kind==='pass' && f.precise ? .7 : .95;
        return {q,t,dist,height,reachable:dist < radius && height <= reach + 1e-6};
    }).filter(v=>v.reachable).sort((a,b)=>a.t-b.t || a.dist-b.dist);
    for (const contact of contacts) {
        const q = contact.q;
        if (f.kind === 'shot') {
            if (q.slot.macroHint === 'GOL')
                continue;
            if (q.a.side === f.side)
                continue;
            const probability = c(25 + attr(q,'antecipacao') * 2, 30, 78), roll = rollD100(rng);
            const blockTrace=probabilityTrace(25,[{label:'Antecipação base',deltaPct:q.p.attributes.antecipacao*2},...attrMods(q,'antecipacao',2,'Antecipação')],30,78);
            log(s,z,q.a.side,'duel',`${short(q.p)} ${roll<=probability?'bloqueia':'tenta bloquear'} o chute`,probability,roll,q.p.id,[f.from],prev,limited,{}, {trace:blockTrace,kind:'duel',targetId:f.from,outcome:roll<=probability?'bloqueado':'não bloqueado'});
            if (roll > probability) continue;
            z.telemetry.shots.push({ ...norm(f.origin), side: f.side, xg: f.xg ?? 0, goal: false });
            rate(s, q, 'block');
            b.x = prev.x + (limited.x - prev.x) * contact.t;
            b.y = prev.y + (limited.y - prev.y) * contact.t;
            f.destination = undefined;
            f.kind = 'loose';
            f.side = q.a.side;
            f.from = q.p.id;
            f.target = null;
            f.offside = false;
            f.vx *= -.35;
            f.vy = (rng() - .5) * 8;
            f.z = 0;
            f.vz = 0;
            z.lastPass = null;
            s.phaseLabel = 'Chute bloqueado';
            return;
        }
        if (f.beyondAtKick?.includes(q.p.id) || (q.p.id === f.target && f.offside)) {
            flagOffside(s, z, q);
            return;
        }
        const own=q.a.side===f.side;
        const safePass=f.kind==='pass' && f.precise && local(f.origin,f.side).x<=50;
        if (!own && f.kind==='pass') {
            if(f.checked?.includes(q.p.id)) continue;
            (f.checked??=[]).push(q.p.id);
        }
        const base=own ? (f.precise && q.p.id===f.target ? (safePass?111:f.simple?105:101) : 94)
            : (safePass?23:f.kind==='pass'&&f.precise?31:45);
        const receptionTrace = probabilityTrace(base, [
            {label:'Antecipação base',deltaPct:(q.p.attributes.antecipacao-12)*1.3}, ...attrMods(q,'antecipacao',1.3,'Antecipação'),
            {label:'Preparo defensivo / estudo rival',deltaPct:!own ? MATCH_PREP_DRILLS[(q.a.side==='home'?s.matchPrep?.homeDrill:s.matchPrep?.awayDrill)??'nenhum'].defenseBonusPct + ((q.a.side==='home'?s.matchPrep?.homeReadOfAway:s.matchPrep?.awayReadOfHome)??0)*2.5 : 0},
            {label:'Controle / marcação base',deltaPct:((own ? (q.p.attributes.primeiroToque ?? q.p.attributes.drible) : q.p.attributes.marcacao)-12)*.65}, ...attrMods(q,own?'primeiroToque':'marcacao',.65,'Primeiro toque / marcação'),
            {label:'Passe / desarme base',deltaPct:(q.p.attributes[own?'passe':'desarme']-12)*.45}, ...attrMods(q,own?'passe':'desarme',.45,'Passe / desarme'),
            {label:'Velocidade da bola',deltaPct:-speed*(f.simple && f.precise ? .12 : .32)}, {label:'Bola aérea',deltaPct:f.z>0?-8:0},
        ], own?30:18, 99);
        const prob = receptionTrace.finalPct;
        const roll = rollD100(rng);
        recordAudit(s,z,q.a.side,own?'pass':'interception',`${short(q.p)}: ${own?'recepção':'interceptação'}`,prev,{actorId:q.p.id,targetId:f.from,trace:receptionTrace,outcome:roll<=prob||speed<=2?(own?'recebido':'interceptado'):'falhou',rule:speed<=2?'Bola lenta: controle mesmo se o dado falhar.':undefined},roll);
        if (roll > prob && speed > 2) {
            if (own && q.p.id === f.target) {
                const passer = all.find(v => v.p.id === f.from);
                if (passer) rate(s, passer, 'badPass');
                b.x = prev.x + (limited.x - prev.x) * contact.t;
                b.y = prev.y + (limited.y - prev.y) * contact.t;
                f.kind = 'loose';
                f.target = null;
                f.destination = undefined;
                f.vx *= .45;
                f.vy *= .45;
                s.phaseLabel = 'Domínio escapou · bola solta';
                return;
            }
            continue;
        }
        if (own && (f.kind === 'pass' || f.kind === 'cross')) {
            if(Math.abs(f.origin.y-limited.y)>=28&&
                 !all.some(o=>o.a.side!==f.side&&d(o.a,limited)<3))
                markPlay(s,f.side,'switch',q.p.id,f.origin,limited);
            stats(s, f.side).passesCompleted++;
            actions(z, f.from).completed++;
            if (f.simple) z.telemetry[f.side].shortOpenCompleted++;
            const passer = all.find(v => v.p.id === f.from);
            if (passer) rate(s, passer, f.kind === 'cross' ? 'cross' : local(b, f.side).x - local(f.origin, f.side).x > 12 ? 'progressivePass' : 'pass');
            const key = `${f.from}|${q.p.id}`;
            z.telemetry.passes[key] = (z.telemetry.passes[key] ?? 0) + 1;
            z.lastPass = { routine:f.target===q.p.id?f.routine:undefined, from: f.from, to: q.p.id, side: f.side, time: z.time, aerialHeight:f.kind==='cross'?contact.height:undefined };
        }
        else {
            if (!own) {

                if((f.kind==='pass'||f.kind==='cross')&&local(f.origin,f.side).x<=33.34)
                    markPlay(s,f.side,'loss',f.from,f.origin,limited);
                // Dominar uma sobra ou recolher um passe errado no destino não é cortar a linha de passe.
                const cutLane=f.kind==='pass' && f.destination && d(f.origin,q.a)+1.5<d(f.origin,f.destination);
                if(cutLane) actions(z,q.p.id).interceptions++;
                else z.telemetry[q.a.side].secondBalls++;
                rate(s, q, f.kind === 'loose' && oldZ > .65 ? 'clearance' : 'intercept');
                const passer = all.find(v => v.p.id === f.from);
                if (passer && (f.kind === 'pass' || f.kind === 'cross')) rate(s, passer, local(f.origin, f.side).x < 29 ? 'dangerousLoss' : 'badPass');
                log(s,z,q.a.side,'duel',`${short(q.p)} intercepta`,prob,roll,q.p.id,[f.from],prev,limited,{}, {previewOnly:true});
            }
            z.lastPass = null;
        }
        gain(s, z, q);
        if (!own && q.slot.macroHint === 'GOL' && local(q.a,q.a.side).x <= 15.71 && Math.abs(q.a.y - 34) <= 20.16) {
            b.inHands = true;
            s.phaseLabel = 'Goleiro segura a bola';
        }
        // Uma recepção aérea de cruzamento na área pode virar conclusão de primeira.
        // Decide usa a mesma tabela auditada de ações e o mesmo RNG do restante da partida.
        const loc=local(q.a,q.a.side);
        if(own&&f.kind==='cross'&&q.slot.macroHint!=='GOL'&&(z.lastPass?.aerialHeight??0)>=.4&&loc.x>=84.29&&Math.abs(loc.y-50)<=29.65)decide(s,z,q,all,rng);
        return;
    }
    if (boundary) {
        b.x = limited.x;
        b.y = limited.y;
        if (boundary === 'goal' && f.kind === 'shot') {
            f.z = oldZ + (f.z - oldZ) * boundaryT;
            shotEnd(s, z, f, all, rng, limited, Math.abs(limited.y - 34) <= 3.66 && f.z < 2.44);
            return;
        }
        if (boundary === 'touch') {
            restart(s, z, 'throw', other(f.side), { x: c(limited.x, 1, 104), y: limited.y < 34 ? .25 : 67.75 });
            return;
        }
        const defending: Side = limited.x < 52.5 ? 'home' : 'away';
        if (f.side === defending) {
            stats(s, other(defending)).corners++;
            restart(s, z, 'corner', other(defending), { x: limited.x < 52.5 ? .25 : 104.75, y: limited.y < 34 ? .25 : 67.75 });
        }
        else
            restart(s, z, 'goal_kick', defending, { x: defending === 'home' ? 5.5 : 99.5, y: 34 });
        return;
    }
    // A receiver can take the last step toward a ball arriving in space. Rivals contest the same point.
    if (aimedPass && f.z === 0 && !f.landedAt && (reachesTarget || speed < .5)) {
        f.landedAt = f.age;
        f.vx = f.vy = 0;
        f.destination = { x: b.x, y: b.y };
        return;
    }
    if (f.z === 0 && (aimedPass ? f.landedAt !== undefined && f.age - f.landedAt >= (f.precise ? .75 : .35) : Math.hypot(f.vx, f.vy) < .5)) {
        if (f.kind === 'shot') z.telemetry.shots.push({ ...norm(f.origin), side: f.side, xg: f.xg ?? 0, goal: false });
        if (f.kind === 'pass' || f.kind === 'cross') {
            const passer = all.find(v => v.p.id === f.from);
            if (passer) rate(s, passer, 'badPass');
            recordAudit(s, z, f.side, 'pass', 'Passe sem domínio', b, { actorId: f.from, targetId: f.target ?? undefined, outcome: 'bola solta na chegada' });
        }
        z.looseOffside = f.beyondAtKick ?? (f.offside ? f.target ?? undefined : undefined);
        b.flight = null;
    }
}
function duel(s: LiveMatchState, z: SpatialState, q: Context, all: Context[], rng: () => number) {
    const b = z.ball;
    if (z.hold < .5 || (z.duelAt!==undefined && z.time-z.duelAt<1))
        return false;
    const defenders = all.filter(o => o.a.side !== q.a.side && o.slot.macroHint !== 'GOL' && d(o.a,b)<1.65).sort((a, bq) => d(a.a, b) - d(bq.a, b)).slice(0, 3);
    if (!defenders.length)
        return false;
    const def = defenders[0], op = def.t.outOfPossession;
    const intensity = op.pressingIntensity === 'extrema' ? .88 : op.pressingIntensity === 'alta' ? .65 : op.pressingIntensity === 'menor' ? .25 : .46;
    const insideBlock=local(b,def.a.side).x<=blockLimit(def.t)||d(def.a,b)<1.1;
    const defDrill = MATCH_PREP_DRILLS[(def.a.side === 'home' ? s.matchPrep?.homeDrill : s.matchPrep?.awayDrill) ?? 'nenhum'];
    // No primeiro toque, só chega à disputa quem já está perto do domínio.
    if (z.hold < .75 && (d(def.a, b) > 1.2 || local(b,q.a.side).x < 34)) return false;
    const pressBase=intensity*STEP*1.73*100*(insideBlock?1:.52), determination=pressBase*(.85+def.p.attributes.determinacao*.0125), pressChance=determination*(s.pressEffect&&s.pressEffectSide===def.a.side?s.pressEffect.pressMult:1)*(1+defDrill.pressBonusPct/100), pressRoll=rng();
    if(s.auditEntries)recordAudit(s,z,def.a.side,'duel','Tentativa de iniciar desarme',b,{actorId:def.p.id,targetId:q.p.id,trace:traceStages(pressBase,[{label:'Determinação',value:determination},{label:'Efeito de coletiva',value:pressChance}]),outcome:pressRoll*100<=pressChance?'duelo iniciado':'não iniciou',rule:'Sorteio contínuo em %.'},pressRoll*100);
    if (pressRoll*100>pressChance) return false;
    const atk = (attr(q,'drible') + attr(q,'forca') * .50 + attr(q,'equilibrio') * .20 + attr(q,'decisoes') * .6);
    const power = defenders.reduce((a, o, i) => a + (attr(o,'desarme') + attr(o,'antecipacao') * .6 + attr(o,'forca') * .5 + attr(o,'marcacao')*.2) * (i === 0 ? 1 : i === 1 ? .4 : .22), 0);
    const tackling = op.tackling === 'duro' ? 1.12 : op.tackling === 'cauteloso' ? .88 : 1;
    const defensiveLoc=local(b,def.a.side),force=def.t.forceYellowIds?.includes(def.p.id)&&disciplinary(def.p,s.competition).yellow===2&&!(z.yellow[def.p.id])&&defensiveLoc.x>30&&defensiveLoc.x<75;
    const late = z.hold <= .75 && defensiveLoc.x > 17;
    const foulSteps=[{label:'Bote no primeiro toque',deltaPct:late?12:0},{label:'Forçar amarelo em zona segura',deltaPct:force?20:0},{label:'Função de desarme',deltaPct:['cb_stopper','dm_destroyer'].includes(def.slot.roleId)?2:0},{label:'Grito do banco',deltaPct:s.bench?.[def.a.side]?.shout==='Pilhar o time'&&benchEffect(s,def.a.side)>0?3:s.bench?.[def.a.side]?.shout==='Acalmar'&&benchEffect(s,def.a.side)>0?-3:0},{label:'Instrução de desarme',deltaPct:op.tackling==='duro'?10:op.tackling==='cauteloso'?-3:0},{label:'Marcação forte',deltaPct:def.slot.individualInstruction==='marcar_forte'?4:0},{label:'Agressividade',deltaPct:(def.p.attributes.agressividade-12)*.5},{label:'Temperamento',deltaPct:(10-def.p.hidden.temperamento)*.28},{label:'Energia do marcador',deltaPct:(100-def.stam)*.025},{label:'Buscar bola parada',deltaPct:q.t.inPossession.playForSetPieces&&d(q.a,b)<1.4?2:0}];
    const foulRaw=23+foulSteps.reduce((sum,m)=>sum+m.deltaPct,0), foulMult=s.pressEffect?(s.pressEffectSide===def.a.side?s.pressEffect.foulMult:s.pressEffect.rivalFoulMult):1;
    const inBox=defensiveLoc.x<15.7&&Math.abs(defensiveLoc.y-50)<29.6;
    // In the area, contain the runner and avoid contact. Hard tackles still carry more risk.
    const caution=inBox?(op.tackling==='duro'?.27:.15):1;
    const foulTrace=probabilityTrace(23,[...foulSteps,{label:'Cautela na área',deltaPct:foulRaw*foulMult*(caution-1)},{label:'Efeito de coletiva',deltaPct:foulRaw*(foulMult-1)}],inBox?1:2,late?46:35);
    const foulPct=foulTrace.finalPct, foulRoll=rollD100(rng);
    recordAudit(s,z,def.a.side,'foul',`${short(def.p)} disputa com ${short(q.p)}`,b,{actorId:def.p.id,targetId:q.p.id,trace:foulTrace,outcome:foulRoll<=foulPct?'falta':'sem falta'},foulRoll);
    if (foulRoll <= foulPct) {
        event(s,'buildup',def.a.side,def.p,`Falta de ${def.p.name} em ${q.p.name}`,b);
        stats(s, def.a.side).fouls++;
        const impact = foulRoll < 3 && d(q.a, def.a) < 1.6 && def.t.outOfPossession.tackling === 'duro';
        if (impact && !s.events.some(e => e.type === 'injury' && e.playerId === q.p.id)) {
            stamina(s, q.a.side)[q.p.id] = Math.max(0, q.stam - 7);
            event(s, 'injury', q.a.side, q.p, `${q.p.name} sente o contato · avaliação ao fim do jogo`, b);
        }
        const loc = local(b, q.a.side), pen = loc.x > 84.3 && Math.abs(loc.y - 50) < 29.6;
        rate(s, def, pen ? 'penalty' : 'foul', !pen && loc.x > 74 ? -.07 : 0);
        const yellowChance = force?.85:op.tackling === 'duro' ? .42 : .24;
        const redChance=pen&&all.filter(o=>o.a.side===def.a.side&&o.slot.macroHint!=='GOL'&&local(o.a,q.a.side).x>loc.x).length<=1?.065:op.tackling==='duro'?.025:.004, redRoll=rng();
        recordAudit(s,z,def.a.side,'card','Teste de vermelho direto',b,{actorId:def.p.id,trace:probabilityTrace(redChance*100,[]),outcome:redRoll<redChance?'vermelho':'sem vermelho',rule:'Sorteio contínuo em %; comparação estrita <.'},redRoll*100);
        if (redRoll < redChance) {
            sent(s, def.a.side).push(def.p.id);
            stats(s, def.a.side).redCards++;
            rate(s, def, 'red');
            const redReason = pen ? 'Entrada grave na área' : 'Entrada violenta (vermelho direto)';
            s.activeBanner = { id: ++z.seq, kind: 'red', title: '🟥 CARTÃO VERMELHO!', subtitle: `${def.p.name} expulso · ${redReason}`, accentColor: '#EF4444' };
            z.bannerAt = z.time;
            event(s, 'red', def.a.side, def.p, `Vermelho direto: ${def.p.name}`, b,undefined,{reason:redReason});
        }
        else { const yellowRoll=rng();
            recordAudit(s,z,def.a.side,'card','Teste de amarelo',b,{actorId:def.p.id,trace:probabilityTrace(yellowChance*100,[]),outcome:yellowRoll<yellowChance?'amarelo':'sem amarelo',rule:'Sorteio contínuo em %; comparação estrita <.'},yellowRoll*100);
            if (yellowRoll < yellowChance) {
            const count = (z.yellow[def.p.id] ?? 0) + 1;
            z.yellow[def.p.id] = count;
            stats(s, def.a.side).yellowCards++;
            rate(s, def, 'yellow');
            event(s, 'yellow', def.a.side, def.p, `Amarelo para ${def.p.name}`, b,undefined,{reason:force?'Falta tática intencional':op.tackling==='duro'?'Entrada dura':'Falta punível com advertência'});
            if (count >= 2) {
                sent(s, def.a.side).push(def.p.id);
                stats(s, def.a.side).redCards++;
                rate(s, def, 'red');
                s.activeBanner = { id: ++z.seq, kind: 'red', title: '🟥 EXPULSO (2º AMARELO)!', subtitle: `${def.p.name} deixa o campo`, accentColor: '#EF4444' };
                z.bannerAt = z.time;
                event(s, 'red', def.a.side, def.p, `Expulso: ${def.p.name}`, b,undefined,{reason:'Segundo cartão amarelo'});
            }
        }
        } // fim do teste de amarelo; a falta foi auditada antes dos cartões.
        log(s,z,q.a.side,'foul',`Falta de ${short(def.p)} em ${short(q.p)}`,foulPct,foulRoll,q.p.id,[def.p.id],b,b,{}, {previewOnly:true});
        restart(s, z, pen ? 'penalty' : 'free_kick', q.a.side, pen ? world({ x: 89.52, y: 50 }, q.a.side) : { x: b.x, y: b.y });
        return true;
    }
    const pe = s.pressEffect, attackEffect = pe && s.pressEffectSide === q.a.side ? pe.atkMult : pe && s.pressEffectSide === def.a.side ? pe.rivalAtkMult : 1, defEffect = pe && s.pressEffectSide === def.a.side ? pe.defMult : 1;
    const chance=(a:number,p:number)=>a/(a+p)*100;
    const sumAtk=(stage:'raw'|'mental'|'fitness'|'final')=>attrStages(q,'drible')[stage]+attrStages(q,'forca')[stage]*.50+attrStages(q,'equilibrio')[stage]*.20+attrStages(q,'decisoes')[stage]*.6;
    const sumDef=(stage:'raw'|'mental'|'fitness'|'final',count:number)=>defenders.slice(0,count).reduce((a,o,i)=>a+(attrStages(o,'desarme')[stage]+attrStages(o,'antecipacao')[stage]*.6+attrStages(o,'forca')[stage]*.5+attrStages(o,'marcacao')[stage]*.2)*(i===0?1:i===1?.4:.22),0);
    const n=defenders.length;
    const duelTrace=traceStages(chance(sumAtk('raw'),sumDef('raw',1)),[{label:`Marcação ${n}×1`,value:chance(sumAtk('raw'),sumDef('raw',n))},{label:'Confiança / moral',value:chance(sumAtk('mental'),sumDef('mental',n))},{label:`Energia atacante ${Math.round(q.stam)}% / defensores`,value:chance(sumAtk('fitness'),sumDef('fitness',n))},{label:'Afinidade das funções',value:chance(atk,power)},{label:'Instrução de desarme',value:chance(atk,power*tackling)},{label:'Efeitos de coletiva',value:chance(atk*attackEffect,power*tackling*defEffect)},{label:'Gritos e ordens do banco',value:chance(atk*attackEffect,power*tackling*defEffect)+benchEffect(s,q.a.side)-benchEffect(s,def.a.side)},{label:'Bicho prometido',value:chance(atk*attackEffect,power*tackling*defEffect)+benchEffect(s,q.a.side)-benchEffect(s,def.a.side)+(s.bonusSide===q.a.side?(s.bonusPct??0):s.bonusSide===def.a.side?-(s.bonusPct??0):0)}],14,84);
    const pAtk=duelTrace.finalPct, roll=rollD100(rng), won=roll<=pAtk;
    const winner = won ? q : def;
    stats(s, winner.a.side).duelsWon++;
    if (won) {
        rate(s, q, 'dribble');
        rate(s, def, 'beaten');
    } else {
        rate(s, def, 'tackle');
        if (local(b, q.a.side).x < 34) rate(s, q, 'dangerousLoss');
    }
    const lane = local(b, q.a.side), zone = lane.x > 80 ? 'box' : lane.y < 30 || lane.y > 70 ? 'flank' : 'mid';
    const key = `${zone}${winner.a.side === 'home' ? 'Home' : 'Away'}Won` as keyof LiveMatchState['duelSummary'];
    s.duelSummary[key]++;
    log(s, z, q.a.side, 'duel', `${short(q.p)} × ${defenders.map(o => short(o.p)).join(' + ')}: ${short(winner.p)} vence`, pAtk, roll, winner.p.id, won ? defenders.map(o => o.p.id) : [q.p.id], b, b, { doubleTeam: defenders.length >= 2 }, {kind:'duel',actorId:q.p.id,defenderIds:defenders.map(o=>o.p.id),trace:duelTrace,outcome:won?'atacante venceu':'desarmado'});
    z.duelAt = z.time;
    s.activeDuel = { attackerIds: [q.p.id], defenderIds: defenders.map(o => o.p.id), doubleTeam: defenders.length >= 2, boxTrap: defenders.length >= 3 };
    if (!won) {
        stats(s, def.a.side).tacklesWon++;
        actions(z, def.p.id).tackles++;
        gain(s, z, def);
        s.phaseLabel = `${short(def.p)} desarma ${short(q.p)}`;
        return true;
    }
    z.hold = 0;
    return false;
}
function publish(s: LiveMatchState, z: SpatialState, all: Context[]) { const b = z.ball, owner = teamOwner(z, all), p = all.find(q => q.p.id === b.carrier); const at = norm(b); s.ballX = c(at.x, 0, 100); s.ballY = c(at.y, 0, 100); s.ballOwnerTeamId = sideId(s, owner); s.ballCarrierId = b.carrier; s.ballCarrierName = p ? short(p.p) : ''; const prog = local(b, owner).x; s.attackStage = prog < 35 ? 0 : prog < 62 ? 1 : prog < 80 ? 2 : 3; s.dots = all.map(q => ({ yellow: z.yellow[q.p.id]??0, playerId: q.p.id, slotIndex: q.slot.slotIndex, shirtNumber: q.p.shirtNumber ?? 0, shortName: short(q.p), roleShort: ROLES[q.slot.roleId].shortName, team: q.a.side, ...norm(q.a), hasBall: q.p.id === b.carrier, stamina: Math.round(q.stam) })); }
function ballAction(b: Ball): MatchMicroStep['ballAction'] {
    if (b.inHands && b.carrier) return { kind: 'hold', playerId: b.carrier };
    const f = b.flight;
    if (!f) return;
    if (f.kind === 'cross' && f.z > 0) return { kind:'cross', playerId:f.from };
    if (f.age !== 0) return;
    if (f.thrown) return { kind:'throw', playerId:f.from };
    if (f.finishType === 'cabeça') return { kind:'header', playerId:f.from };
    if (f.finishType === 'voleio') return { kind:'volley', playerId:f.from };
}
export function spatialFrame(s: LiveMatchState, z: SpatialState): MatchMicroStep { return { individualMetrics: Object.fromEntries(Object.entries(z.telemetry.players).map(([id, actions]) => [id, {...actions}])), tacticalMetrics: { home: { ...z.telemetry.home }, away: { ...z.telemetry.away } }, homeTactic: s.homeTactic, awayTactic: s.awayTactic, liveDisplayedRatings: s.liveDisplayedRatings, referee:z.referee?norm(z.referee):undefined, ballFromX: s.ballFromX, ballFromY: s.ballFromY, ballX: z.visualAt ? c(norm(z.visualAt).x, 0, 100) : s.ballX, ballY: z.visualAt ? c(norm(z.visualAt).y, 0, 100) : s.ballY, ballCarrierId: z.visualAt ? null : s.ballCarrierId, ballCarrierName: s.ballCarrierName, passTrailKind: s.passTrailKind, phaseLabel: s.phaseLabel, dots: s.dots, ballAction: ballAction(z.ball), ballHeight: z.ball.inHands ? 1.08 : z.visualAt ? z.visualHeight ?? 0 : z.ball.flight?.z ?? 0, ballFlight: !!z.ball.flight, ballRestart: !!z.ball.restart, homeGoals: s.homeGoals, awayGoals: s.awayGoals, banner: s.activeBanner, activeDuel: s.activeDuel, duelSummary: { ...s.duelSummary }, homeStats: { ...s.homeStats }, awayStats: { ...s.awayStats }, eventCount: s.events.length, logSeq: z.seq, ownerTeamId: s.ballOwnerTeamId, attackStage: s.attackStage, isHighlight: z.ball.flight?.kind === 'shot' || (z.ball.flight?.kind === 'cross' && z.ball.flight.z > 0) || !!z.visualAt }; }
export type LiveEdit = { frame: number; apply: (state: LiveMatchState) => LiveMatchState };

export function playSpatialMinute(s: LiveMatchState, record: boolean, edits: readonly LiveEdit[] = []) {
    let z = s.spatial ?? (s.spatial = initSpatial(s));
    for (const side of ['home', 'away'] as const) {
        const t = tactic(s, side), diff = (s.homeGoals - s.awayGoals) * dir(side);
        const plan = s.minute < 75 ? '' : diff > 0 && t.setPieces.gamePlanProtectLead ? 'Proteger vantagem'
            : diff < 0 && t.setPieces.gamePlanChaseGoal ? 'Buscar gol' : '';
        const key = side === 'home' ? 'planHome' : 'planAway';
        if (plan !== z[key]) {
            z[key] = plan;
            if (plan)
                event(s, 'ai_tactic', side, undefined, `Plano automático: ${plan}`, z.ball);
        }
    }
    const rng = createSeededRng(s.rngSeed + s.minute * 997);
    let all = sync(s, z);
    let nextEdit = 0;
    const applyEdits = (frame: number) => {
        if (edits[nextEdit]?.frame !== frame) return;
        while (edits[nextEdit]?.frame === frame) {
            Object.assign(s, edits[nextEdit++].apply(s));
        }
        z = s.spatial!;
        all = sync(s, z);
        if (z.ball.carrier && !all.some(q => q.p.id === z.ball.carrier)) {
            z.ball.carrier = null;
            z.ball.inHands = false;
            z.ball.flight = null;
        }
    };
    s.microSteps = [];
    z.visualAt = undefined;
    s.activeDuel = null;
    s.lastTickHighlight = false;
    s.activeBanner = null;
    if (z.ball.carrier && !all.some(q => q.p.id === z.ball.carrier)) {
        z.ball.carrier = null;
        z.ball.inHands = false;
        z.ball.flight = { kind: 'loose', side: z.lastSide, from: '', target: null, origin: { x: z.ball.x, y: z.ball.y }, vx: 0, vy: 0, vz: 0, z: 0, age: 1, offside: false };
    }
    applyEdits(0);
    if (record) {
        publish(s, z, all);
        s.microSteps.push(spatialFrame(s, z));
    }
    for (let i = 0; i < FRAMES_PER_MINUTE; i++) {
        z.time += STEP;
        z.visualAt = undefined;
        if (z.duelAt !== undefined && z.time - z.duelAt > 1) {
            s.activeDuel = null;
            z.duelAt = undefined;
        }
        if (z.bannerAt !== undefined && z.time - z.bannerAt > 3) {
            s.activeBanner = null;
            z.bannerAt = undefined;
        }
        const beforeEvents = s.events.length;
        const b = z.ball;
        move(s, z, all);
        const refTarget={x:c(b.x-7*dir(teamOwner(z,all)),4,101),y:c(b.y+(b.y<34?9:-9),4,64)};
        z.referee??={x:48,y:42};z.referee.x+=(refTarget.x-z.referee.x)*.08;z.referee.y+=(refTarget.y-z.referee.y)*.08;
        // Same clock as playerSeconds. Count an interval only once per cohort.
        const academy=s.userAcademy;
        if(academy){
            const counts:Record<number,number>={};
            for(const q of all){const year=academy[q.p.id];if(year&&(counts[year]=(counts[year]??0)+1)===2){
                const shared=s.sharedSeconds??={};shared[year]=(shared[year]??0)+STEP;
            }}
        }
        z.playerSeconds??={};for(const q of all)z.playerSeconds[q.p.id]=(z.playerSeconds[q.p.id]??0)+STEP;
        if (b.restart) {
            b.wait -= STEP;
            const q = takerFor(z, all);
            if (q && b.wait <= 0 && d(q.a,b)<1.5 &&
                all.every(o=>o.a.side===b.restartSide||opponentReady(b,o.a))) {
                const spot={x:b.x,y:b.y};
                const kind = b.restart;
                gain(s, z, q);
                b.x=spot.x;b.y=spot.y;
                if(kind!=='drop_ball')decide(s, z, q, all, rng, kind);
            }
        }
        else if (!b.flight && !b.carrier) {
            const recoverer = nearest(all, b);
            if (recoverer && d(recoverer.a, b) <= 1.28) {
                rate(s, recoverer, 'intercept', -.04);
                const offside = Array.isArray(z.looseOffside) ? z.looseOffside.includes(recoverer.p.id) : z.looseOffside === recoverer.p.id;
                z.looseOffside = undefined;
                if (offside) flagOffside(s, z, recoverer);
                else { z.telemetry[recoverer.a.side].secondBalls++; gain(s, z, recoverer); }
            }
        }
        else if (b.flight)
            advanceFlight(s, z, all, rng);
        else if (b.carrier) {
            const q = all.find(v => v.p.id === b.carrier);
            if (q) {
                z.hold += STEP;
                b.x = c(q.a.x + dir(q.a.side) * .65, .15, 104.85);
                b.y = q.a.y;
                const before = z.ball.carrier;
                if ((b.inHands || !duel(s, z, q, all, rng)) && z.ball.carrier === before) {
                    const tempo = ['lento', 'normal', 'elevado', 'altissimo'].indexOf(q.t.inPossession.tempo);
                    // Tempo de domínio em segundos. A velocidade da simulação e a
                    // duração da partida são independentes da decisão de passar.
                    let delay = [1.03, .61, .43, .31][Math.max(0, tempo)];
                    if (q.slot.macroHint === 'GOL')
                        delay = q.t.inTransition.gkDistribution === 'rapido' ? .65 : 1.7;
                    if (q.t.inPossession.timeWasting === 'sempre')
                        delay += 1.2;
                    else if (q.t.inPossession.timeWasting === 'as_vezes' && s.minute >= 65)
                        delay += .5;
                    delay*=1.15-attr(q,'decisoes')*.012+ (100-q.stam)*.002;
                    const shout = s.bench?.[q.a.side];
                    if (shout && s.minute <= shout.until && shout.delta > 0 && shout.shout === 'Incentivar')
                        delay *= 1 - shout.delta * .012;
                    if (!b.inHands && local(b,q.a.side).x<=50 && all.some(o=>o.a.side!==q.a.side && d(o.a,b)<4.6))
                        delay=Math.min(delay, q.slot.macroHint==='GOL'?.48:.44);
                    if (insideArea(b, other(q.a.side)))
                        delay = Math.min(delay, 1.03 - attr(q, 'decisoes') * .024);
                    if (z.hold >= delay)
                        decide(s, z, q, all, rng);
                }
            }
        }
        if (z.ball.carrier || z.ball.flight && z.ball.flight.kind !== 'loose')
            z.possessionSeconds[teamOwner(z, all)] += STEP;
        const total = z.possessionSeconds.home + z.possessionSeconds.away;
        if (total > 0) {
            s.homeStats.possession = Math.round(100 * z.possessionSeconds.home / total);
            s.awayStats.possession = 100 - s.homeStats.possession;
        }
        if (z.telemetry.shots.length > 200)
            z.telemetry.shots.splice(0, z.telemetry.shots.length - 200);
        if (i % 4 === 0) {
            for (const q of all) {
                const n = norm(q.a), cell = Math.min(5, Math.floor(n.y / 100 * 6)) * 10 + Math.min(9, Math.floor(n.x / 100 * 10));
                const heat = z.telemetry.heat[q.p.id] ?? (z.telemetry.heat[q.p.id] = Array(60).fill(0));
                heat[cell]++;
            }
            for (const side of ['home', 'away'] as const) {
                const group = all.filter(q => q.a.side === side), def = group.filter(q => q.slot.macroHint === 'DEF'), m = z.telemetry[side];
                if (def.length && teamOwner(z, all) !== side) {
                    m.lineSum += def.reduce((a, q) => a + local(q.a, side).x, 0) / def.length;
                    m.lineSamples++;
                }
                if (teamOwner(z, all) === side && group.length) {
                    const ys = group.map(q => q.a.y);
                    m.widthSum += Math.max(...ys) - Math.min(...ys);
                    m.possessionSamples++;
                }
            }
        }
        if (all.some(q => sent(s, q.a.side).includes(q.p.id)))
            all = sync(s, z);
        if (s.events.length > beforeEvents && s.events.slice(beforeEvents).some(e => e.type === 'goal' || e.type === 'red'))
            refreshLiveRatings(s);
        if (i === FRAMES_PER_MINUTE - 1 && (s.minute % 10 === 0 || s.minute === 45))
            refreshLiveRatings(s);
        applyEdits(i + 1);
        if (record) {
            publish(s, z, all);
            s.microSteps.push(spatialFrame(s, z));
        }
    }
    publish(s, z, all);
    s.possessionTicksHome = Math.round(z.possessionSeconds.home / STEP);
    s.possessionTicksAway = Math.round(z.possessionSeconds.away / STEP);
    const owner = teamOwner(z, all);
    s.momentumHistory = [...s.momentumHistory.slice(-44), dir(owner) * (20 + local(z.ball, owner).x * .65)];
}
export function secondHalf(s: LiveMatchState) { const z = s.spatial ?? (s.spatial = initSpatial(s)); restart(s, z, 'kickoff', 'away', { x: 52.5, y: 34 }); }
export function recordTacticChange(s: LiveMatchState, side: Side) { const z = s.spatial; if (!z)
    return; z.changes ??= {}; if (z.changes[side]?.minute !== s.minute)
    z.changes[side] = { minute: s.minute, baseline: { ...z.telemetry[side] } }; }


export function applyLiveTactic(s: LiveMatchState, side: Side, next: TeamTactic): LiveMatchState {
    const old = tactic(s, side), unavailable = new Set(sent(s, side));
    const active = (plan: TeamTactic) => plan.slots.flatMap(slot =>
        slot.playerId && !unavailable.has(slot.playerId) ? [slot.playerId] : []).sort();
    const before = active(old), after = active(next);
    if (before.length !== after.length || before.some((id, index) => id !== after[index])) return s;
    recordTacticChange(s, side);
    const fixed = { ...next, benchIds: old.benchIds };
    if (side === 'home') s.homeTactic = fixed;
    else s.awayTactic = fixed;
    if (s.spatial) publish(s, s.spatial, sync(s, s.spatial));
    s.events.push({ minute: s.minute, type: 'ai_tactic', teamId: sideId(s, side),
        text: old.formation !== next.formation ? `Nova formação: ${next.formation}.` : 'Ajuste tático aplicado.',
        zoneX: s.ballX, zoneY: s.ballY });
    return s;
}
