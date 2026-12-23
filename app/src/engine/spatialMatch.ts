import {rollingDrag} from './stadiumStories';
import { linkBonus, startPairPeriod } from './partnerships';
import { wallPosition, freeKickPlan, restartCounts, throwHeight, throwVelocity, type RestartCounts, type ThrowMotion } from './restarts';
import { finishWindow, goalWindow, keeperPosition, keeperContact, tackleStep, type Intervention } from './boxPlay';
import { assignMarks, coverPoint } from './marking';
import { matchAttributes, movementProfile, preparedRoleFit } from './matchSkills';
import { rateAction, refreshLiveRatings } from './playerRatings';
import { classifyFinish, type FinishType } from './goalReplay';
import { extraAttributes, setPieceScore, disciplinary, shotChoiceTrace, benchEffect } from './phase2Match';
import { workloadFactor } from './fitness';
import { probabilityTrace, traceStages, type MatchAuditEntry, type ProbabilityTrace, type AuditKind } from './matchAudit';
import {effectiveAttribute} from './confidence';
import type { LiveMatchState, MatchMicroStep, PitchDotState } from './matchEngine';
import type { Player, PlayerActions, TacticSlot, TeamTactic, MatchEvent } from './types';
import { phaseAnchor, type TacticalPhase } from './tacticalShape';
import { ROLES, footGap, calculateRoleAffinity } from './roles';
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
    marking?: string;
    recoverUntil?: number;
    intervention?: Intervention;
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
    throwIn?: boolean;
    keeperRelease?: boolean;
    rebound?: boolean;
    goalRoll?: number;
    finishType?: FinishType;
    foot?: -1|1;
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
    thrower?: string;
    readyAt?: number;
    adjustment?: {target:V; until:number};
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
    impact?:MatchMicroStep['impact'];
    throwMotion?: ThrowMotion;
    bannerAt?: number;
    duelAt?: number;
    challenge?: { defender: string; carrier: string; slide: boolean };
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
    restarts?: RestartCounts;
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
    previous: V;
    speedLimit: number;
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
    for (const side of ['home', 'away'] as const) {
        const plan = tactic(s, side);
        if (!plan.markingOrders) continue;
        let updated: TeamTactic['markingOrders'];
        const opp = other(side);
        for (const [id, order] of Object.entries(plan.markingOrders)) {
            if (order.kind !== 'specific' || !plan.slots.some(v => v.playerId === id) || sent(s, side).includes(id)) continue;
            if (tactic(s, opp).slots.some(v => v.playerId === order.targetId && v.macroHint !== 'GOL')
                && !sent(s, opp).includes(order.targetId) && !z.removed.includes(order.targetId)) continue;
            const marker = players(s, side).find(p => p.id === id);
            const rival = players(s, opp).find(p => p.id === order.targetId);
            updated ??= { ...plan.markingOrders };
            updated[id] = { kind: 'nearest' };
            event(s, 'ai_tactic', side, marker, `${rival?.name ?? 'Alvo'} fora de campo. ${marker?.name ?? 'Marcador'} agora marca o mais próximo.`, z.ball);
        }
        // Earlier playback frames still reference the old tactic.
        if (updated) {
            const next = { ...plan, markingOrders: updated };
            if (side === 'home') s.homeTactic = next;
            else s.awayTactic = next;
        }
    }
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
            const a = prev ?? { ...(replaced ? { x: replaced.x, y: replaced.y } : world(phaseAnchor(slot, t, 'base'), side)), id: p.id, side, vx: 0, vy: 0, slot: slot.slotIndex, marking: undefined };
            a.slot = slot.slotIndex;
            result.push({ a, p, slot, t, previous:{x:a.x,y:a.y}, speedLimit:0, stam: stamina(s, side)[p.id] ?? p.stamina, fit:preparedRoleFit(calculateRoleAffinity(p, slot.roleId, slot.x),t.familiarity,side==='home'?s.homeManagerStars:s.awayManagerStars), movement:attackingProfile(p,slot) });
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
function snapshotIntervention(a:Agent,time:number) {
    return a.intervention ? {...a.intervention,time:time-a.intervention.time} : undefined;
}
export function spatialDots(s: LiveMatchState, z: SpatialState): PitchDotState[] { return z.agents.flatMap(a => { const slot = tactic(s, a.side).slots.find(v => v.playerId === a.id), p = players(s, a.side).find(v => v.id === a.id); if (!slot || !p || sent(s, a.side).includes(a.id))
    return []; return [{ intervention:snapshotIntervention(a,z.time), playerId: a.id, slotIndex: slot.slotIndex, shirtNumber: p.shirtNumber ?? 0, shortName: short(p), roleShort: ROLES[slot.roleId].shortName, team: a.side, ...norm(a), hasBall: z.ball.carrier === a.id, stamina: Math.round(stamina(s, a.side)[a.id] ?? p.stamina) }]; }); }
function insideOwnBox(p:V,side:Side){
    return (side==='home'?p.x:105-p.x)<=16.5 && Math.abs(p.y-34)<=20.16;
}
function gain(s: LiveMatchState, z: SpatialState, q: Context) { z.looseOffside = undefined; const b = z.ball; b.adjustment=undefined; b.inHands=false; if (z.lastSide !== q.a.side) {
    z.lastChange = z.time;
    z.telemetry[q.a.side].recoveries++;
    z.lastPass = null;
} z.lastSide = q.a.side; b.inHands = false; b.carrier = q.p.id; b.flight = null; b.restart = null; b.x = c(q.a.x + dir(q.a.side) * .65, .15, 104.85); b.y = q.a.y; z.hold = 0; s.phaseLabel = `${short(q.p)} controla a bola`; }
function counts(z:SpatialState) {
    return z.telemetry.restarts ??= restartCounts();
}
function restart(s: LiveMatchState, z: SpatialState, kind: Restart, side: Side, p: V) {
    if (kind==='throw') counts(z).outs++;
    if (kind==='free_kick') counts(z).frees++;
    if (kind==='penalty') {
        counts(z).penalties++;
        p={x:side==='home'?94:11,y:34};
    }
    // The match clock compresses 60 seconds into 18 seconds of active play.
    // Allow teammates to get free and the wall to form before the kick.
    const wait = kind==='free_kick' ? (freeKickPlan(p,dir(side))==='simple'?4:6)
        : kind==='kickoff' ? 1.5 : kind==='penalty' ? 2 : 1;
    z.looseOffside = undefined;
    z.ball = { ...p, carrier:null, flight:null, restart:kind, restartSide:side, wait };
    z.lastPass = null;
    z.hold = 0;
    s.phaseLabel = ({ kickoff: 'Saída de bola', throw: 'Lateral', corner: 'Escanteio', goal_kick: 'Tiro de meta', free_kick: 'Falta', penalty: 'Pênalti', indirect:'Tiro livre indireto', drop_ball:'Bola ao chão' })[kind]; recordAudit(s,z,side,'restart',s.phaseLabel,p,{outcome:s.phaseLabel,rule:'Reinício determinado pela regra de jogo.'}); if (kind !== 'kickoff')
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
    if (b.restart==='throw' && b.thrower) {
        const chosen=list.find(q=>q.p.id===b.thrower);
        if (chosen) return chosen;
    }
    const plan=b.restart==='free_kick' ? freeKickPlan(b,dir(b.restartSide)) : null;
    if (plan==='simple') {
        const defensive=local(b,b.restartSide).x<35;
        const nearby=list.filter(q=>defensive ? ['GOL','DEF'].includes(q.slot.macroHint) : q.slot.macroHint==='MEI');
        return nearest(nearby,b) ?? nearest(list.filter(q=>q.slot.macroHint!=='ATA'),b) ?? nearest(list,b);
    }
    const designated = b.restart === 'corner' || plan==='wide' ? 'cornerTakerId'
        : plan==='direct' ? 'freeKickTakerId' : b.restart === 'penalty' ? 'penaltyTakerId' : null;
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
    const lookAhead = Math.min(1.1, Math.max(f.rebound ? .60 : .40, flightTime));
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

// During the dead ball place the outfield lines outside the arc. Keep the keeper
// on the line and the taker behind the mark until the run-up is complete.
function preparePenalty(b:Ball,all:Context[],taker:Context|undefined){
    const direction=dir(b.restartSide), spot=direction>0?94:11;
    b.x=spot;b.y=34;
    for(const q of all){
        const a=q.a, same=a.side===b.restartSide;
        q.previous.x=a.x;q.previous.y=a.y;
        a.vx=a.vy=0;
        if(q===taker){
            a.x=spot-direction*(.55+Math.min(2.5,Math.max(0,b.wait-STEP)*2.5));a.y=34;
        } else if(!same&&q.slot.macroHint==='GOL'){
            a.x=direction>0?105:0; a.y=34;
        } else if(direction*(a.x-spot)>-9.5) {
            const row=q.slot.slotIndex;
            a.x=spot-direction*(same?11.2:9.8);
            a.y=34+(row-5.5)*2.6+(same?.6:0);
        }
    }
}
// Distribui o apoio sem afastar os jogadores encarregados da cobertura.
function boxSupport(group:Context[],carrier:Context,b:V){
    const side=carrier.a.side,sign=dir(side),wing=Math.sign(b.y-34)||1;
    const goalX=side==='home'?105:0;
    const targets=new Map<string,V>();
    const runners=group.filter(r=>r!==carrier && (r.slot.macroHint==='ATA'||r.slot.macroHint==='MEI')
        && r.slot.individualInstruction!=='ficar_atras' && d(r.a,b)<26);
    for(const [depth,lateral] of [[5.5,-wing*3.7],[11,wing*1.2],[16,-wing*3]]){
        const spot={x:goalX-sign*depth,y:34+lateral};
        if(d(spot,b)<3.2)continue;
        let best:Context|undefined,min=Infinity;
        for(const r of runners){
            if(targets.has(r.a.id))continue;
            const cost=d(r.a,spot)+(r.slot.macroHint==='ATA'&&depth>14?4:0);
            if(cost<min){min=cost;best=r;}
        }
        if(!best)break;
        const lane=segmentDistance(spot,b,{x:goalX,y:34});
        if(lane.t>0 && lane.dist<2.1)spot.y+=wing*2.5;
        // Antes do arremate, quem já está ao lado da bola contorna o corredor.
        const level=(best.a.x-b.x)*sign;
        if(level>0 && (best.a.y-b.y)*(spot.y-b.y)<0 && Math.abs(b.y-34)<6)
            spot.y=b.y+Math.sign(best.a.y-b.y)*3;
        targets.set(best.a.id,spot);
    }
    return targets;
}
function move(s: LiveMatchState, z: SpatialState, all: Context[]) {
    const b = z.ball, pursuit = !b.carrier && !b.restart ? looseBallPoint(b,s.matchConditions?.wet?rollingDrag(s.homePitchQuality??0,true):4.8) : null, owner = teamOwner(z, all), carrier = all.find(q => q.p.id === b.carrier), taker = b.restart ? takerFor(z, all) : undefined;
    if(b.restart==='penalty'){preparePenalty(b,all,taker);return;}
    const rebound = b.flight?.rebound && pursuit;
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
        const boxRuns=has && carrier && !b.restart && !b.inHands && lb.x>80 && Math.abs(b.y-34)<24
            ? boxSupport(group,carrier,b) : undefined;
        const runner = has && carrier ? selectRunner(group, carrier, offsideLineX, transition) : undefined;
        const op = t.outOfPossession;
        const intensity = op.pressingIntensity === 'extrema' ? 3 : op.pressingIntensity === 'alta' ? 2 : op.pressingIntensity === 'menor' ? 0 : 1;
        const counter = !has && transition && t.inTransition.whenBallLost === 'contra_pressao';
        // Low block engages close to own goal; high block engages farther away.
        const engagement = blockLimit(t);
        const gkPress=!!op.preventShortGK&&!has&&(carrier?.slot.macroHint==='GOL'||b.restart==='goal_kick')&&lb.x>72;
        const pressing = (!!carrier && !has && !b.restart && (counter || gkPress || lb.x < engagement) && !(transition && t.inTransition.whenBallLost === 'reagrupar'));
        // Rank each presser once per step, before reserving the covering players.
        const candidates = !(pressing || gkPress || pursuit || (!has && lb.x < 20)) ? [] : group.filter(q => q.slot.macroHint !== 'GOL').map(q => ({
            q, score: d(q.a, b) - (attr(q,'antecipacao')-12)*.13
                - (q.slot.roleId === 'cb_stopper' || q.slot.roleId === 'st_pressing' ? 2.5 : 0),
        })).sort((a, b) => a.score - b.score).map(entry => entry.q);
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
            const ready = rebound ? candidates.filter(q=>!recovering(q.a,z.time)) : candidates;
            const closest = nearest(ready, pursuit);
            if (rebound && closest) {
                // A second runner can contest the near end of the ricochet.
                const second=nearest(ready.filter(q=>q!==closest),b);
                if(second && d(second.a,b)<8) chasers.add(second.p.id);
            }
            if (closest && (!receiver || (closest !== receiver && d(receiver.a, pursuit) > d(closest.a, pursuit) + 3)))
                chasers.add(closest.p.id);
        }
        const marks = !has && !b.restart && b.flight?.kind !== 'shot'
            ? assignMarks(group, all.filter(o => o.a.side !== side), b, b.carrier, b.flight?.target ?? null, dir(side), t.markingOrders)
            : undefined;
        for (const q of group) q.a.marking = marks?.get(q.p.id)?.p.id;
        const nearBox = lb.x < 20 && Math.abs(b.y - 34) <= 24;
        if (marks?.size) {
            let pressureId: string | undefined;
            for (const [id, rival] of marks) {
                claimedMarks.add(rival.p.id);
                if (rival.p.id === b.carrier) pressureId = id;
                // On loose balls the nearest defender can still intercept.
                else if ((b.carrier || b.flight?.target) && rival.p.id !== b.flight?.target
                    && (nearBox || t.markingOrders?.[id] || marks.size >= 2)) chasers.delete(id);
            }
            if (pressureId && nearBox) {
                for (const q of group) chasers.delete(q.p.id);
                chasers.add(pressureId);
            } else if (carrier && (pressing || nearBox) && !group.some(q => chasers.has(q.p.id))) {
                const free = candidates.find(q => !marks.has(q.p.id) || q.p.id === pressureId);
                if (free && d(free.a, b) < (nearBox ? 12 : counter ? 16 : 24)) chasers.add(free.p.id);
            }
        }
        const kick = has && b.restart==='free_kick' ? freeKickPlan(b,dir(side)) : null;
        const wallPoint = !has && b.restart==='free_kick' && freeKickPlan(b,-dir(side))==='direct'
            ? wallPosition(b,-dir(side)) : null;
        const wall=wallPoint ? group.filter(o=>o.slot.macroHint!=='GOL')
            .sort((a,v)=>d(a.a,wallPoint)-d(v.a,wallPoint)).slice(0,3) : [];
        const support = has && b.restart==='throw'
            ? group.filter(o=>o!==taker && o.slot.macroHint!=='GOL').sort((a,v)=>d(a.a,b)-d(v.a,b)).slice(0,2) : [];
        const cornerPlan = b.restart === 'corner' && has ? t.setPieces.cornerRoutine ?? 'primeira_trave' : null;
        const cover = cornerPlan ? group.filter(q => q.slot.macroHint !== 'GOL' && q !== taker)
            .sort((a, b) => b.slot.y - a.slot.y).slice(0, t.setPieces.cornerCover ?? 2) : [];
        const cornerSupport = cornerPlan === 'curto' ? nearest(group.filter(q => q !== taker && q.slot.macroHint !== 'GOL' && !cover.includes(q)), b) : undefined;
        for (const q of group) {
            const a = q.a, anchor = phaseAnchor(q.slot, t, phase, lb);
            let target = world(anchor, side);
            if (b.restart) {
                if (taker?.p.id === q.p.id)
                    target = b.restart==='throw' ? {x:b.x,y:b.y} : { x: b.x - dir(side) * .45, y: b.y };
                else if (wallPoint && wall.includes(q)) {
                    const offset=(wall.indexOf(q)-1)*.91;
                    target={x:wallPoint.x-offset*wallPoint.dy,y:wallPoint.y+offset*wallPoint.dx};
                }
                else if (support.includes(q)) {
                    const run = support.indexOf(q)===0 ? 6 : -8;
                    target={x:c(b.x+dir(side)*run,2,103),y:b.y<34?6:62};
                }
                else if (kick==='wide' && q.slot.macroHint==='ATA')
                    target=world({x:90+q.slot.slotIndex%3*2,y:40+q.slot.slotIndex%3*10},side);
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
                else if (kick==='direct' && q.slot.macroHint === 'ATA')
                    target = world({ x: 88, y: 30 + q.slot.slotIndex * 4 }, side);
                else if (gkPress && chasers.has(q.p.id))
                    target = world({ x: 79, y: q.slot.x < 50 ? 29 : 71 }, side);
                else if (!has && d(target, b) < (b.restart==='throw'?2:9.15)) {
                    const dx = target.x - b.x, dy = target.y - b.y, len = Math.hypot(dx, dy) || 1;
                    const gap=b.restart==='throw'?2.2:9.5;
                    target = { x: b.x + dx / len * gap, y: b.y + dy / len * gap };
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
                target = rebound ? segmentDistance(a,b,pursuit).t < .45 && d(a,b)<3 ? b : pursuit
                       : q === receiver && b.flight?.through && b.flight.destination ? b.flight.destination
                    : q === receiver && d(a, b) < (b.flight?.simple && b.flight.precise ? 6 : 4) ? b : pursuit;
            }
            else if (chasers.has(q.p.id)) {
                const outside=b.y<34?-1:1;const approach=op.pressTrap==='fora'?-outside*1.8:op.pressTrap==='dentro'?outside*1.8:0;
                // Protect the shot lane when closing down a central dribble.
                target = nearBox && Math.abs(b.y-34)<12
                    ? { x: b.x-dir(side)*1.35, y:b.y+(34-b.y)*.14 }
                    : { x: b.x - dir(side) * .65, y: b.y+approach };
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
            const assigned = marks?.get(a.id);
            if (assigned && !chasers.has(a.id)) {
                const cover = coverPoint(q, assigned.a, b, dir(side), attr(q,'marcacao'));
                // Hold the line until the pass leaves the foot. Never drop the
                // whole defence to follow a runner already beyond the line.
                const freeToTrack = !!t.markingOrders?.[a.id] || b.flight?.target === assigned.p.id;
                if (nearBox || freeToTrack) {
                    if (!freeToTrack && (b.x - assigned.a.x) * dir(side) > 0)
                        cover.x = target.x + dir(side) * Math.max(0, (cover.x - target.x) * dir(side));
                    target = cover;
                } else {
                    // Outside the box, shade the assigned lane within the tactical block.
                    const strong = q.slot.individualInstruction === 'marcar_forte' || op.markingMode === 'individual';
                    const weight = strong ? .62 : .32;
                    target.x += c(cover.x - target.x, -4, 4) * weight;
                    target.y += (cover.y - target.y) * weight;
                }
            } else if (!has && q.slot.macroHint !== 'GOL' && !chasers.has(q.p.id) && !b.restart) {
                const mark = nearest(all.filter(o => o.a.side !== side && o.slot.macroHint !== 'GOL' && ((!marks?.size && op.markingMode!=='individual')||!claimedMarks.has(o.p.id))), target);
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
            if (q.slot.macroHint === 'GOL' && !has && !b.restart && lb.x < 33 && b.flight?.kind !== 'shot') {
                const direct = !!carrier && lb.x < 15 && Math.abs(b.y-34)<8
                    && !group.some(o=>o!==q && segmentDistance(o.a,b,{x:side==='home'?0:105,y:34}).dist<1.8);
                target = keeperPosition(b,dir(side),direct);
                if (pursuit && lb.x<15 && Math.abs(b.y-34)<16 && d(a,pursuit)<5
                    && all.every(o=>o.a.side===side || d(o.a,pursuit)>d(a,pursuit)+.35))
                    target = pursuit;
            }
            if (q.slot.macroHint === 'GOL' && b.flight?.kind === 'shot' && b.flight.side !== side) {
                const gx = side === 'home' ? 1.5 : 103.5, travel = Math.max(0, (gx - b.x) / (b.flight.vx || .001));
                target = { x: gx, y: c(b.y + b.flight.vy * travel, 29.7, 38.3) };
            }
            if (b.inHands && !has && d(a,b)<5) {
                // Give the keeper room to release, even with a high press.
                target={x:b.x-dir(side)*6,y:a.y+(a.y<b.y?-3:3)};
            }
            if(q===carrier && q.slot.macroHint!=='GOL' &&
                (side==='home'?105-a.x:a.x)<4 && Math.abs(a.y-34)>4.2) {
                target={x:a.x-dir(side)*3.5,y:a.y+(34-a.y)*.34};
            }
            const supportRun=boxRuns?.get(q.p.id);
            if(supportRun)target=supportRun;
            if(q===carrier && b.adjustment && z.time<=b.adjustment.until)target=b.adjustment.target;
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
        q.previous.x = a.x;
        q.previous.y = a.y;
        if (a.intervention && z.time - a.intervention.time >= 1) a.intervention = undefined;
        if(b.inHands && a.id===b.carrier){ a.vx=a.vy=0; continue; }
        const down = recovering(a,z.time);
        const shielding = z.challenge?.carrier === a.id && b.carrier === a.id;
        let dx = t.x - a.x, dy = t.y - a.y;
        for (const o of all) {
            if (o === q || Math.abs(a.x - o.a.x) >= 2.1 || Math.abs(a.y - o.a.y) >= 2.1)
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
        const max = q.speedLimit = (down ? .18 : 1) * motion.topSpeed * (sprint?1:.77) * (q.p.id === b.carrier ? .68 + attr(q, 'drible') * .009 : 1);
        const contest = rebound && chasers.has(a.id);
        const cap = Math.min(max, len * (contest ? 3.2 : 1.35+attr(q,'posicionamento')*.035));
        let vx = len > .02 ? dx / len * cap : 0, vy = len > .02 ? dy / len * cap : 0;
        const accel = (vx * a.vx + vy * a.vy < 0 || Math.hypot(vx, vy) < Math.hypot(a.vx, a.vy) ? motion.braking : motion.drive) * STEP *
            (contest ? 1 + attr(q,'antecipacao')*.018 : 1);
        const dv = Math.hypot(vx - a.vx, vy - a.vy);
        if (dv > accel) {
            vx = a.vx + (vx - a.vx) * accel / dv;
            vy = a.vy + (vy - a.vy) * accel / dv;
        }
        if (down) { vx *= .4; vy *= .4; }
        if (shielding) { vx *= .12; vy *= .12; }
        const prev = q.previous;
        a.vx = vx;
        a.vy = vy;
        a.x = c(a.x + vx * STEP, .5, 104.5);
        a.y = c(a.y + vy * STEP, .5, 67.5);
        if (q===taker && b.restart==='throw' && d(a,b)<1.05) {
            a.x=b.x; a.y=b.y; a.vx=a.vy=0;
        }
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
function launch(s: LiveMatchState, z: SpatialState, q: Context, target: V, kind: Flight['kind'], receiver: Context | undefined, height: number, all: Context[], exempt = false, throwIn = false) {
    const b = z.ball, from = { x: b.x, y: b.y }, length = Math.max(.2, d(from, target)), dx = (target.x - b.x) / length, dy = (target.y - b.y) / length;
    b.adjustment=undefined;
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
    const keeperRelease=b.inHands;
    b.inHands = false;
    b.carrier = null;
    // A posição é congelada no toque. Vale também para outro atacante que pegue um desvio.
    const line = exempt ? 100 : legalLine(q.a.side, from, all.filter(o => o.a.side !== q.a.side));
    const beyondAtKick = all.filter(o => o !== q && o.a.side === q.a.side && local(o.a, q.a.side).x > line + 1e-6).map(o => o.p.id);
    b.flight = { kind, throwIn, keeperRelease, side: q.a.side, from: q.p.id, target: receiver?.p.id ?? null, destination: { ...target }, origin: from, vx: dx * speed, vy: dy * speed, vz, z: initial, thrown, age: 0, beyondAtKick, offside: !!receiver && beyondAtKick.includes(receiver.p.id) };
    b.restart = null;
    z.hold = 0;
    s.ballFromX = norm(from).x;
    s.ballFromY = norm(from).y;
    s.passTrailKind = kind === 'shot' ? 'shot' : 'pass';
    if (!throwIn && (kind === 'pass' || kind === 'cross')) {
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
    const kick=restartKind==='free_kick' ? freeKickPlan(b,dir(q.a.side)) : null;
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
        const tolerance = inArea&&!restartKind ? 1e-6 : c((19 - attr(q, 'decisoes')) * .2, .16, 1.65);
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
        const cross = kick==='wide' ? l.x>78 && Math.abs(l.y-50)<26 : kick!=='simple' && restartKind!=='throw' && !through && !pullback && (restartKind === 'corner' ? t.setPieces.cornerRoutine !== 'curto' || length > 19 :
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
            if (b.inHands || restartKind==='goal_kick') {
                if (length < 25 && (laneDistance<1.7 || space<2.5)) score-=6;
                if (progress>24 && length>30) air=true;
            }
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
        if (kick==='simple') {
            score = Math.min(8,space)*.6 + Math.min(5,laneDistance)*1.2 - length*.19
                + Math.min(10,progress)*.08 - (r.slot.macroHint==='GOL'?2:0);
            air = length>28;
        } else if (kick==='wide' && cross) {
            score += 15 + attr(r,'cabeceio')*.2 - Math.abs(l.y-50)*.2;
            air = true;
        }
        if (restartKind==='throw') score += Math.min(6,space)*.55 - length*.13;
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
type Finish=ReturnType<typeof finishWindow>;
type Option=ReturnType<typeof passOptions>[number];

function readFinish(q:Context,b:V,all:Context[],delay=0) {
    const rivals=all.filter(o=>o.a.side!==q.a.side);
    const keeper=rivals.find(o=>o.slot.macroHint==='GOL');
    return finishWindow(b,dir(q.a.side),rivals.filter(o=>o!==keeper).map(o=>o.a),keeper?.a,
        delay,25+q.p.attributes.finalizacao*.3,c(.19-attr(q,'compostura')*.006,.07,.18));
}
function canFinish(q:Context,b:V,all:Context[]){
    return q.slot.macroHint!=='GOL' && insideArea(b,other(q.a.side)) && readFinish(q,b,all).clear;
}

// Só substitui uma chance clara por uma oportunidade melhor após a recepção.
// O valor previsto cai com o tempo do passe, a pressão e a chance de corte.
function boxDecision(q:Context,b:Ball,all:Context[],options:Option[],firstTime:boolean){
    const view=readFinish(q,b,all);
    const skill=(attr(q,'decisoes')+attr(q,'visao')+attr(q,'compostura'))/3;
    const shot=view.value*(1+(attr(q,'finalizacao')-12)*.017);
    let best:Option|undefined,pass=0,empty=false;
    for(const option of options){
        const {point,receiver:r,length,laneDistance,receiverSpace}=option;
        if(length>19 || option.air || laneDistance<1.25 || receiverSpace<1.5 ||
            r.slot.macroHint==='GOL' || !insideArea(point,other(q.a.side)))continue;
        const delay=length/16+c(.3-attr(r,'primeiroToque')*.012,.06,.26);
        const next=readFinish(r,point,all,delay);
        if(!next.clear)continue;
        const retention=c(laneDistance/2.5,.45,1)*c(receiverSpace/3,.48,1)*c(1-delay*.19,.55,.98);
        const value=next.value*retention*(1+(attr(r,'finalizacao')-12)*.017);
        if(value>pass){best=option;pass=value;empty=next.beaten;}
    }
    const margin=c(.29-(skill-10)*.012,.14,.4);
    const advantage=margin+(!empty && view.clear && !view.closing ? .22 : 0);
    const assist=best && !firstTime && !(view.clear && view.beaten)
        && pass>shot*(1+advantage)+.035 ? best : undefined;
    const keeper=all.find(o=>o.a.side!==q.a.side&&o.slot.macroHint==='GOL');
    const challenge=view.closing && keeper && view.keeperGap<2.6 && view.keeperGap>1.55;
    const offset=keeper?b.y-keeper.a.y:0;
    const canRound=challenge && Math.abs(offset)>.45 && attr(q,'drible')+attr(q,'equilibrio')>28;
    const canSet=!view.clear && view.angle>.3 && view.depth>4
        && (view.lanes<2 || view.distance>14.6 || Math.abs(b.y-34)>5)
        && !all.some(o=>o.a.side!==q.a.side && d(o.a,b)<2.3);
    let touch:V|undefined;
    if(!firstTime && !b.adjustment && !assist && (canRound||canSet)){
        const side=canRound ? Math.sign(offset) : Math.sign(34-b.y) || (q.p.preferredFoot==='Esquerdo'?-1:1);
        const target={x:q.a.x+dir(q.a.side)*(canRound?.75:1.1),y:b.y+side*(canRound?2.45:1.35)};
        if(all.every(o=>o.a.side===q.a.side || segmentDistance(o.a,q.a,target).dist>1.35))touch=target;
    }
    const lane=view.lanes===0?'fechado':view.target===34?'centro':view.target<34?'canto da linha norte':'canto da linha sul';
    const block=Number.isFinite(view.blockTime)?view.blockTime.toFixed(2)+' s':'sem bloqueio';
    const reason=assist?'Passe para chance superior':touch?canRound?'Contornar o goleiro':'Ajuste de corpo':
        view.clear?'Corredor livre para finalizar':'Comparação com o apoio';
    const rule=reason+'. Alvo '+lane+', '+block+'. Índice de chute '+shot.toFixed(2)+
        ', passe '+pass.toFixed(2)+(best?' para '+short(best.receiver.p):'')+'.';
    return {view,assist,touch,rule};
}

function shoot(s: LiveMatchState, z: SpatialState, q: Context, all: Context[], rng: () => number, penalty = false, directFreeKick=false, view?:Finish) {
    const b = z.ball, side = q.a.side, quality = xgFor(q, all, b, penalty);
    const at = { x: b.x, y: b.y }, goalX = side === 'home' ? 105 : 0;
    const st = stats(s, side);
    markPlay(s,side,'shot',q.p.id,b,{x:side==='home'?105:0,y:34});
    st.shots++;
    if (local(b, side).x >= 84.29 && Math.abs(local(b, side).y - 50) <= 29.65) z.telemetry[side].shotsInBox++;

    const lastCross = z.lastPass?.to === q.p.id && z.time - z.lastPass.time <= STEP && (z.lastPass.aerialHeight ?? 0) >= .4;
    const window = goalWindow(b,dir(side));
    const keeper=all.find(o=>o.a.side!==side&&o.slot.macroHint==='GOL');
    const open = !!view?.clear;
    const empty = open && view.beaten;
    const pointBlank = open && window.distance <= 4;
    const preferred = q.p.preferredFoot;
    const weak = !lastCross && preferred !== 'Ambidestro' && Math.abs(b.y-34)>1 &&
        (preferred === 'Esquerdo') !== (localBForFoot(b,side) > 50);
    // A clear, central chance favours an accomplished finisher. The keeper still reacts.
    const frontal=open && !lastCross && window.distance<=8.5 && Math.abs(b.y-34)<=2.5 &&
        !all.some(o=>o.a.side!==side && o.slot.macroHint!=='GOL' && d(o.a,b)<3.4);
    const cleanFloor=frontal ? c(69+(attr(q,'finalizacao')-12)*4-(weak?8*footGap(q.p):0),26,97) : 26;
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
        {label:'Ângulo e distância',deltaPct:open?Math.min(26,window.angle*5+Math.max(0,7-window.distance)*3):0},
        {label:'Ângulo fechado',deltaPct:open || penalty || directFreeKick ? 0 :
            -c((.55-window.angle)*14,0,6)},
        {label:'Equilíbrio',deltaPct:open?(attr(q,'equilibrio')-12)*.6:0},
        {label:'Pé de apoio e finalização',deltaPct:open&&weak?-8*footGap(q.p):0},
        {label:'Energia direta',deltaPct:(q.stam-80)*.08},
        {label:'Moral direta',deltaPct:(q.p.morale-70)*.03},
    ],pointBlank?(empty?98:88):frontal?cleanFloor:19,open?99:85);
    const onPct=shotTrace.finalPct;
    // Estimativa antes de bloqueios e defesas. A conversão ao chegar ao gol
    // usa a mesma qualidade de chance e a posição real do goleiro no lance.
    const sightlineThreat = penalty ? .76 : Math.min(.87, quality * onPct / 100 * 1.58);
    z.telemetry[side].shotThreat += sightlineThreat;
    // The on-target estimate precedes the live block, reaction and reach checks.
    const probability = penalty ? .76 : empty ? onPct*.0094 : Math.min(.82,sightlineThreat * 1.18);
    st.xg += probability;
    actions(z,q.p.id).shots++;
    actions(z,q.p.id).xg += probability;
    const roll = rollD100(rng);
    const on = roll <= onPct;
    const aim=rng(), miss=on?0:rng();
    const high=!on && miss<.035 && Math.abs(goalX-b.x)>5;
    const placement=view?.lanes && !empty ? c(.38+(attr(q,'finalizacao')+attr(q,'compostura')-24)*.018,.19,.65) : 0;
    const aimOffset=(aim-.5)*(empty?4.6:7.22);
    const onTarget=aimOffset*(1-placement)+((view?.target??34)-34)*placement;
    const crossingY = 34 + (on ? onTarget : high ? (aim-.5)*6 :
        (aim<.5?-1:1)*(miss<.105?3.68+miss:4.5+miss*8));
    const target = { x: goalX + dir(side) * 2, y: b.y + (crossingY - b.y) * (Math.abs(goalX - b.x) + 2) / Math.max(.1, Math.abs(goalX - b.x)) };
    launch(s, z, q, target, 'shot', undefined, 0, all);
    const f = z.ball.flight!;
    f.xg = probability;
    f.goalExposure = quality;
    const left=preferred==='Esquerdo' || preferred==='Ambidestro'&&localBForFoot(b,side)>50;
    f.foot=weak && !lastCross && view?.closing ? (left?1:-1) : (left?-1:1);
    const airHeight=z.lastPass?.to===q.p.id&&z.time-z.lastPass.time<=STEP?z.lastPass.aerialHeight:undefined;
    f.finishType=classifyFinish({penalty,directFreeKick,airHeight,distance:d(at,{x:goalX,y:34}),crossingY,keeperAdvanced:!!keeper&&Math.abs(keeper.a.x-goalX)>4});
    if (lastCross) {
        f.z = Math.min(2.1,airHeight!);
        f.vz = f.finishType === 'cabeça' ? -.7 : 1.35;
    } else     if(high){
        const t=Math.abs((goalX-b.x)/f.vx);
        f.vz=(2.37-f.z)/t+4.9*t;
    }
    f.goalRoll = rollD100(rng);
    s.phaseLabel = f.finishType === 'cabeça' ? `${short(q.p)} cabeceia!` : `${short(q.p)} finaliza!`;
    s.lastTickHighlight = true;
    log(s, z, side, 'shot', `${short(q.p)}: ${f.finishType==='cabeça'?'cabeçada':'chute'} ${on ? 'no alvo' : 'fora'} (${Math.round(onPct)}% no alvo)`, onPct, roll, q.p.id, [], at, target, {}, {trace:shotTrace,outcome:on?'no alvo':'fora'});
}
function linkModifier(bonus:number) {
    return bonus ? [{label:'Entrosamento da dupla',deltaPct:bonus}] : [];
}
export function shortPassTrace(skill: number, decisions: number, energy: number, bonus=0) {
    return probabilityTrace(93, [
        { label: 'Passe curto com linha livre', deltaPct: 0 },
        { label: 'Execução efetiva', deltaPct: (skill - 12) * .32 },
        { label: 'Decisões efetivas', deltaPct: (decisions - 12) * .18 },
        { label: 'Energia', deltaPct: -(100 - energy) * .041 },
        { label: 'Especialista em passe curto', deltaPct: Math.max(0,skill-15)*.95 },
        ...linkModifier(bonus),
    ], 88, 99);
}
function decide(s: LiveMatchState, z: SpatialState, q: Context, all: Context[], rng: () => number, restartKind: Restart | null = null) {
    const b = z.ball, t = q.t, ip = t.inPossession, opp = nearest(all.filter(o => o.a.side !== q.a.side), b), pressure = opp ? d(opp.a, b) : 20;
    const kick=restartKind==='free_kick' ? freeKickPlan(b,dir(q.a.side)) : null;
    if (kick==='direct') {
        counts(z).direct++;
        recordAudit(s,z,q.a.side,'restart','Falta direta',b,{actorId:q.p.id,outcome:'chute'});
        shoot(s,z,q,all,rng,false,true);
        s.phaseLabel='Falta direta · '+short(q.p)+' chuta a gol';
        return;
    }
    // Under pressure in our own box, release to a free outlet or clear wide.
    const urgent = !restartKind && !b.inHands && insideOwnBox(b,q.a.side) && pressure < 4.5;
    let options = passOptions(q, z, all, restartKind);
    if (urgent) {
        options = options.filter(o => o.laneDistance > 1.8 && o.receiverSpace > 3 &&
            (o.point.x-b.x)*dir(q.a.side)>2 && !insideOwnBox(o.point,q.a.side));
        if (!options.length) {
            const target={x:b.x+dir(q.a.side)*36,y:b.y<34?7:61};
            launch(s,z,q,target,'loose',undefined,2,all);
            z.lastPass=null;
            s.phaseLabel=short(q.p)+' afasta o perigo';
            recordAudit(s,z,q.a.side,'choice',s.phaseLabel,b,{actorId:q.p.id,outcome:'Corte'});
            return;
        }
    }
    const inArea = !restartKind && !b.inHands && q.slot.macroHint!=='GOL' && insideArea(b,other(q.a.side));
    const firstTime=z.lastPass?.to===q.a.id && z.lastPass.time===z.time && (z.lastPass.aerialHeight??0)>=.4;
    const decision=inArea?boxDecision(q,b,all,options,firstTime):undefined;
    if(decision?.touch){
        b.adjustment={target:decision.touch,until:z.time+2*STEP};
        s.phaseLabel=short(q.p)+(decision.view.closing?' tenta driblar o goleiro':' ajeita para finalizar');
        recordAudit(s,z,q.a.side,'choice',s.phaseLabel,b,{actorId:q.p.id,outcome:'Conduzir',rule:decision.rule});
        return;
    }
    if(decision?.view.clear && !decision.assist){
        recordAudit(s,z,q.a.side,'choice','Finalização imediata',b,{actorId:q.p.id,outcome:'Chute',rule:decision.rule});
        shoot(s,z,q,all,rng,false,false,decision.view);
        return;
    }
    if(decision?.assist)options=[decision.assist];
    const best = options[0];
    const goal = { x: q.a.side === 'home' ? 105 : 0, y: 34 };
    const distance = d(b, goal), quality = xgFor(q, all, b, restartKind === 'penalty');
    const loc = local(b, q.a.side);
    const byline=!restartKind && Math.abs(goal.x-b.x)<4 && Math.abs(b.y-34)>4.2;
    const box = inArea && !byline && !decision?.assist && !!decision?.view.lanes && quality >= .13 && pressure >= 2.4 && q.slot.individualInstruction !== 'chutar_menos';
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
    if (!restartKind && quality < .135 && pressure < 5 && distance > 8)
        shotWeight *= opp?.a.marking === q.p.id ? .60 : .78;
    if (ip.finalThird === 'rematar_sempre')
        shotWeight *= 2.0;
    if (ip.finalThird === 'levar_area' && distance > 14)
        shotWeight *= .32;
    if (q.slot.individualInstruction === 'chutar_menos')
        shotWeight *= .24;
    if (q.slot.roleId.startsWith('st_'))
        shotWeight *= 1.25;
    // Under pressure, prefer recycling possession to forcing a speculative effort.
    if (!restartKind && !box) shotWeight *= quality < .135 ? .12 : .42;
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
    if(best && (byline||b.inHands||urgent||decision?.assist)){carryWeight=0;shotWeight=0;}
    const shotChoice = shotChoiceTrace(shotWeight, passWeight, carryWeight, finalThird, box, boxFloor);
    if (finalThird) shotWeight *= 1.5;
    if (box) shotWeight = Math.max(shotWeight, (passWeight + carryWeight) * boxFloor / (100 - boxFloor));
    if (restartKind==='penalty') {
        shoot(s,z,q,all,rng,true);
        return;
    }
    if(b.inHands && (!best || pressure<3.5 || (best.laneDistance<2&&best.length<25))){
        launch(s,z,q,{x:52.5,y:34},'pass',undefined,2,all);
        z.ball.flight!.z=1.15;
        s.phaseLabel='Reposição longa do goleiro';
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
    recordAudit(s,z,q.a.side,'choice','Propensão de finalização',b,{actorId:q.p.id,trace:shotChoice,outcome:choice,rule:decision?.rule??'Chute ocupa o intervalo final da tabela cumulativa.'},roll,table,roll);
    if (choice === 'Chute') {
        log(s, z, q.a.side, 'action', `${short(q.p)} escolhe finalizar`, Math.round(shotWeight / total * 100), roll, q.p.id, [], b, goal, { action: 'Chute', actionTable: table, actionRoll: roll }, {kind:'choice',outcome:'Chute escolhido',rule:'Tabela cumulativa de pesos; não comparar dado com a chance isolada.'});
        shoot(s, z, q, all, rng,false,false,decision?.view);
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
    const candidates = options.slice(0, Math.min(options.length, kick ? 1 : ip.creativeFreedom === 'disciplinado' ? 1 : ip.creativeFreedom === 'expressivo' ? 4 : 3));
    const ws = candidates.map(v => Math.exp(c((v.score - best.score) * (1.6+attr(q,'decisoes')*.105), -12, 0)));
    const candidateTotal=ws.reduce((a,v)=>a+v,0), candidateRoll=rng();
    let pick=candidateRoll*candidateTotal,idx=0;
    while (idx < ws.length - 1 && (pick -= ws[idx]) > 0)
        idx++;
    const opt = candidates[idx];
    const distributedByHand=!!b.inHands;
    recordAudit(s,z,q.a.side,'choice',`${short(q.p)} escolhe ${short(opt.receiver.p)} como alvo`,b,{actorId:q.p.id,targetId:opt.receiver.p.id,trace:probabilityTrace(ws[idx]/candidateTotal*100,[]),outcome:'alvo escolhido',rule:'Sorteio contínuo ponderado entre opções contextuais (não é teste binário).'},candidateRoll*100,candidates.map((v,i)=>({label:v.receiver.p.name,weight:ws[i],pct:ws[i]/candidateTotal*100})));
    const skillKey = q.slot.macroHint === 'GOL' ? 'jogoComPes' : opt.cross ? 'cruzamento' : 'passe';
    const tempo = ['lento', 'normal', 'elevado', 'altissimo'].indexOf(ip.tempo);
    const bonus=restartKind==='throw'?0:linkBonus(s,q.a.side,q.p.id,opt.receiver.p.id);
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
    const baseTrace = simple ? shortPassTrace(attr(q, skillKey), attr(q, 'decisoes'), q.stam,bonus) : probabilityTrace(92,[...linkModifier(bonus),{label:'Passe rápido e pressão',deltaPct:-touchCost},{label:'Gramado',deltaPct:opt.air?0:(s.homePitchQuality??0)*.55},{label:'Pé preferido',deltaPct:foot},{label:'Liderança do capitão',deltaPct:leadership},{label:'Familiaridade tática',deltaPct:(t.familiarity-75)*.07},{label:'Preparo semanal & bola parada',deltaPct:prepPassDelta},{label:'Leitura rival da sua saída',deltaPct:rivalPatternPenalty},{label:'Decisões base',deltaPct:(q.p.attributes.decisoes-12)*.35},...attrMods(q,'decisoes',.35,'Decisões'),{label:'Afinidade da função direta',deltaPct:(q.fit-65)*.045},{label:'Moral direta',deltaPct:(q.p.morale-70)*.025},{label:'Mando',deltaPct:q.a.side==='home'?(s.homeAdvantageBonus-1)*15:0},{label:'Escanteio / falta lateral: 60% Escanteios + 40% Cruzamento',deltaPct:isSetPiecePass?(extraAttributes(q.p.attributes).escanteios-q.p.attributes.cruzamento)*.6*1.2:0},{label:'Atributo de execução base',deltaPct:(q.p.attributes[skillKey]-12)*1.2},...attrMods(q,skillKey,1.2,'Execução'),{label:'Distância',deltaPct:-Math.max(0,opt.length-18)*.36},{label:'Corredor de passe ocupado',deltaPct:-Math.max(0,3.5-opt.laneDistance)*1.85},{label:'Pressão dupla',deltaPct:-Math.max(0,pressers-1)*3},{label:'Passe aéreo',deltaPct:opt.air?-3:0},{label:'Pressão rival',deltaPct:-Math.max(0,4-pressure)*3},{label:'Ritmo tático',deltaPct:-tempo*1.3},{label:'Energia direta',deltaPct:-(100-q.stam)*.055}],52,98);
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
    const overhit = accurate ? 0 : scatterRoll*(1.8 + Math.min(10,Math.abs(dy)*opt.length*.38));
    const toMarker = !accurate && !!opt.lane && opt.laneDistance < 1 && !buildUp;
    const aim = toMarker ? opt.lane!.a : {
        x: opt.point.x - dy * lateral + (accurate ? 0 : dx * scatterRoll * 1.8),
        y: opt.point.y + dx * lateral + dy * overhit,
    };
    // Inaccurate balls can cross the touchline. The swept trajectory still
    // allows a defender or receiver to touch them first.
    const point = { x: c(aim.x, .3, 104.7), y: accurate || restartKind==='throw' ? c(aim.y,.3,67.7) : aim.y };
    const label = handDistribution(b,q,d(b,point)) ? 'reposição com a mão' : opt.through ? 'passe em profundidade' : opt.cross ? 'cruzamento' : opt.length > 27 ? 'lançamento' : opt.length < 13 ? 'passe curto' : 'passe';
    log(s, z, q.a.side, 'action', `${short(q.p)} → ${short(opt.receiver.p)}: ${label} | execução ${accurate ? 'precisa' : toMarker ? 'na linha do marcador' : 'imprecisa'}`, accuracy, exec, q.p.id, [], b, point, { action: 'Passe', actionTable: table, actionRoll: roll }, {kind:opt.cross?'cross':'pass',targetId:opt.receiver.p.id,trace:passTrace,outcome:accurate?'execução precisa':toMarker?'erro na direção do marcador':'desvio técnico perto do alvo',rule:'Precisão do passe; conclusão depende da recepção/interceptação.'});
    launch(s, z, q, point, opt.cross ? 'cross' : 'pass', opt.receiver, opt.air ? (opt.cross && ip.crossType === 'flutuados' ? 2 : opt.cross && ip.crossType === 'antecipados' ? 3 : 1) : 0, all, exemptRestart(restartKind),restartKind==='throw');
    if (b.flight) {
        b.flight.through = opt.through;
        b.flight.keeperOutlet=skillKey==='jogoComPes' && opt.length<=25 && open;
        if (restartKind==='throw') {
            Object.assign(b.flight,throwVelocity(b,point));
            counts(z).throws++;
            const team=stats(s,q.a.side);
            team.throwIns=(team.throwIns??0)+1;
        }
        if (kick) counts(z)[opt.cross?'wide':'simple']++;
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
    if (simple && restartKind !== 'throw') z.telemetry[q.a.side].shortOpenAttempts++;
    const routine = restartKind === 'corner' ? (t.setPieces.cornerRoutine ?? 'primeira_trave').replaceAll('_', ' ') : '';
    s.phaseLabel = routine ? `Escanteio · ${routine} · ${short(opt.receiver.p)}` : `${short(q.p)} ${label} para ${short(opt.receiver.p)}`;
    if (restartKind==='throw' || kick) {
        const name=restartKind==='throw'?'Lateral':opt.cross?'Falta cruzada':'Falta curta';
        s.phaseLabel=name+' · '+short(q.p)+' → '+short(opt.receiver.p);
        recordAudit(s,z,q.a.side,'restart',s.phaseLabel,b,{actorId:q.p.id,targetId:opt.receiver.p.id,outcome:name});
    }
    if (routine) recordAudit(s, z, q.a.side, 'restart', s.phaseLabel, b, { actorId: q.p.id, targetId: opt.receiver.p.id, outcome: routine });
}
// Height is measured from the resting centre of the ball, 11 cm above the grass.
export function goalContact(y:number,height:number) {
    const lateral=Math.abs(y-34), centre=height+.11;
    if (Math.hypot(Math.max(0,lateral-3.66),centre-2.44)<=.18 && lateral<=3.66) return 'bar';
    if (Math.hypot(lateral-3.66,Math.max(0,centre-2.44))<=.18) return 'post';
    return lateral<3.66 && centre<2.44?'inside':'out';
}
function shotEnd(s: LiveMatchState, z: SpatialState, f: Flight, all: Context[], rng: () => number, prev: V, at: V, height:number) {
    const surface=goalContact(at.y,height);
    const frame=surface==='post'||surface==='bar';
    const inside=surface==='inside'||(frame && Math.abs(at.y-34)<3.66 && height<2.33);
    const side = f.side, opp = other(side), shooter = players(s, side).find(p => p.id === f.from), keeper = all.find(q => q.a.side === opp && q.slot.macroHint === 'GOL');
    const skill = keeper ? attr(keeper,'reflexos') : 5;
    const quality = f.goalExposure ?? f.xg ?? .1;
    // A probabilidade aqui é condicional: o chute já passou pelo bloqueio e acertou o alvo.
    const goalBase = quality > .70 ? 87 : quality * 100 * (3.03 + c((quality - .06) * 3, 0, .52));
    const keeperSkill=goalBase*(1+(12-skill)*.025);
    const travel = segmentDistance(keeper?.a ?? at, prev, at).dist;
    const reach = 1.95 + (keeper ? attr(keeper,'alcance') : skill) * .13 + Math.min(1.2, f.age) * 1.25;
    const reachModifier = keeper ? 1 + c((travel - reach) * .23, -.18, 1.1) : 1;
    const studiedList = opp === 'home' ? (s.matchPrep?.homeStudiedTakers ?? []) : (s.matchPrep?.awayStudiedTakers ?? []);
    const keeperStudiedPenalty = f.finishType === 'pênalti' && studiedList.includes(f.from);
    const studiedMod = keeperStudiedPenalty ? 0.91 : 1;
    const beaten = !keeper || (keeper.a.x-f.origin.x)*dir(side)<-.75 || travel > reach;
    const goalTrace = !beaten && keeper ? traceStages(goalBase, [
        { label: 'Reflexos efetivos do goleiro', value: keeperSkill },
        { label: 'Posição e tempo de reação do goleiro', value: keeperSkill * reachModifier },
        ...(keeperStudiedPenalty ? [{ label: 'Goleiro estudou o cobrador (garrafa de análise)', value: keeperSkill * reachModifier * studiedMod }] : []),
    ], 2, 96) : probabilityTrace(100, [{ label: 'Gol vazio', deltaPct: 0 }]);
    const goalPct = goalTrace.finalPct;
    const roll = f.goalRoll ?? rollD100(rng);
    const goal = inside && (beaten || roll <= goalPct);
    const woodwork=frame&&!inside;
    z.impact={kind:goal?'net':inside?'catch':woodwork?surface:'out',height,
        shooter:f.from,power:Math.hypot(f.vx,f.vy),bigChance:quality>=.135};
    let review: LiveMatchState['activeBanner'] = null;
    if (goal) {
        counts(z).goals++;
        const reviewRoll=rollD100(rng);
        recordAudit(s,z,side,'goal','Sorteio de checagem VAR',at,{actorId:f.from,trace:probabilityTrace(10,[]),outcome:reviewRoll<=10?'checagem':'sem checagem'},reviewRoll);
        if (reviewRoll<=10) {
            counts(z).reviews++;
            const cancelRoll=rollD100(rng), cancel=cancelRoll<=9;
            const reason=cancel?'Falta na origem da jogada':'Sem falta na origem da jogada';
            const outcome=cancel?'anulado':'confirmado';
            recordAudit(s,z,side,'goal','VAR · Possível falta na origem',at,{actorId:f.from,trace:probabilityTrace(9,[]),outcome:'gol '+outcome,rule:'Revisão simulada de infração na origem.'},cancelRoll);
            const title=cancel?'VAR — GOL ANULADO':'VAR — GOL CONFIRMADO';
            review={id:++z.seq,kind:cancel?'chance':'goal',title,subtitle:reason,accentColor:cancel?'#fb7185':'#34d399',review:outcome};
            event(s,'buildup',side,shooter,title+' · '+reason,at,undefined,{varOutcome:outcome,reason});
            if (cancel) {
                counts(z).cancelled++;
                stats(s,side).shotsOnTarget++;
                z.telemetry.shots.push({...norm(f.origin),side,xg:f.xg??quality,goal:false});
                restart(s,z,'free_kick',opp,f.origin);
                z.visualAt={...at};
                s.activeBanner=review;
                z.bannerAt=z.time;
                return;
            }
        }
    }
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
        s.activeBanner = review ?? { id: ++z.seq, kind: 'goal', title: 'GOOOL!', subtitle: shooter?.name ?? '', accentColor: side === 'home' ? s.homeColor : s.awayColor };
    }
    else if (inside && keeper) {
        if(f.finishType==='pênalti')event(s,'chance',side,shooter,'Pênalti defendido',at,undefined,{finishType:f.finishType});
        event(s, 'save', opp, keeper.p, `${keeper.p.name} defende!`, at);
        rate(s, keeper, 'save', c(quality * .27, 0, .20));
        s.activeBanner = { id: ++z.seq, kind: 'save', title: 'DEFESA!', subtitle: keeper.p.name, accentColor: '#38BDF8' };
    }
    else if(woodwork) {
        const title=surface==='post'?'NA TRAVEEE!':'NO TRAVESSÃO!';
        event(s,'chance',side,shooter,title+' '+(shooter?.name??''),at);
        s.phaseLabel=title;
        s.activeBanner=null;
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
    else if(woodwork) recordAudit(s,z,side,'shot',s.phaseLabel,at,{actorId:f.from,outcome:surface==='bar'?'travessão':'trave'});
    else recordAudit(s,z,side,'shot','Finalização para fora',at,{actorId:f.from,outcome:'fora',rule:'Fora da baliza; sem teste de defesa.'});
    z.visualAt = { ...at };
    if (woodwork) {
        z.lastPass=null;
        z.ball={...at,carrier:null,restart:null,restartSide:opp,wait:0,flight:{
            kind:'loose',rebound:true,side,from:f.from,target:null,origin:{...at},offside:false,age:0,z:height,
            vx:-dir(side)*c(Math.abs(f.vx)*.47,5,13),
            vy:surface==='post'?Math.sign(at.y-34)*3.4:f.vy*.6,vz:surface==='bar'?-6:1.7,
        }};
        return;
    }
    if (inside && !goal && keeper) {
        const t = segmentDistance(keeper.a,prev,at).t;
        z.visualAt = {x:prev.x+(at.x-prev.x)*t, y:prev.y+(at.y-prev.y)*t};
        // End the dive within arm's reach of the actual contact.
        const dive = Math.max(0, 1 - 1.1 / (travel || 1));
        keeper.a.x += (z.visualAt.x-keeper.a.x)*dive;
        keeper.a.y += (z.visualAt.y-keeper.a.y)*dive;
        keeper.a.intervention = {kind:'save',result:'control',at:z.visualAt,time:z.time};
    }
    if (inside)
        z.bannerAt = z.time;
    if (goal) {
        restart(s, z, 'kickoff', opp, { x: 52.5, y: 34 });
        s.phaseLabel = 'GOL — saída do adversário';
    }
    else if (inside && keeper) {
        const cornerRoll=rng();
        recordAudit(s,z,opp,'save','Destino da defesa: escanteio',at,{actorId:keeper.p.id,trace:probabilityTrace(25,[]),outcome:cornerRoll<.25?'escanteio':'sem escanteio',rule:'Sorteio contínuo em %.'},cornerRoll*100);
        if (cornerRoll < .25) {
            z.impact.kind='corner';
            keeper.a.intervention!.result='loose';
            stats(s, side).corners++;
            restart(s, z, 'corner', side, { x: side === 'home' ? 104.7 : .3, y: at.y < 34 ? .3 : 67.7 });
        }
        else { const reboundRoll=rng();
        recordAudit(s,z,opp,'save','Destino da defesa: rebote',at,{actorId:keeper.p.id,trace:probabilityTrace(24,[]),outcome:reboundRoll<.24?'rebote':'segurou a bola',rule:'Sorteio contínuo em %, condicionado a não sair escanteio.'},reboundRoll*100);
        if (reboundRoll < .24) {
            z.impact.kind='rebound';
            keeper.a.intervention!.result='loose';
            // Parry across the face of goal towards the nearest flank.
            const away = Math.sign(at.y-34) || Math.sign(f.vy) || 1;
            z.ball = { ...z.visualAt, carrier: null, restart: null, restartSide: opp, wait: 0,
                flight: { kind:'loose', rebound:true, side:opp, from:keeper.p.id, target:null,
                    origin:{...z.visualAt}, vx:dir(opp)*5, vy:away*(5+rng()*5),
                    vz:1.1, z:height, age:0, offside:false } };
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
    const contacts = all.filter(q => !recovering(q.a,z.time) && !(q.p.id === f.from && f.age < .75)).map(q => {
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
            recordAudit(s,z,f.side,'shot','Finalização bloqueada',limited,{actorId:f.from,targetId:q.p.id,outcome:'bloqueado'});
            b.x = prev.x + (limited.x - prev.x) * contact.t;
            b.y = prev.y + (limited.y - prev.y) * contact.t;
            f.destination = undefined;
            f.kind = 'loose';
            f.side = q.a.side;
            f.from = q.p.id;
            f.target = null;
            f.offside = false;
            f.rebound = true;
            f.age = 0;
            f.vx *= -.28;
            f.vy = (rng() - .5) * 16;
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
        const receptionBonus=own && aimedPass && !f.throwIn && f.target===q.p.id ? 2*linkBonus(s,f.side,f.from,q.p.id) : 0;
        const receptionTrace = probabilityTrace(base, [
            ...linkModifier(receptionBonus),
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
            // A missed interception normally leaves the ball untouched. A
            // glancing contact near the line changes direction and last touch.
            if (!own && aimedPass && roll-prob<=10 && contact.dist<.9 &&
                oldZ+(f.z-oldZ)*contact.t<.6 && Math.abs(q.a.y-34)>16 && q.slot.macroHint!=='GOL') {
                b.x=prev.x+(limited.x-prev.x)*contact.t;
                b.y=prev.y+(limited.y-prev.y)*contact.t;
                const at={x:b.x,y:b.y};
                q.a.intervention={kind:'standing',result:'loose',at,time:z.time};
                b.flight={kind:'loose',side:q.a.side,from:q.p.id,target:null,origin:at,
                    vx:f.vx*.36,vy:(b.y<34?-1:1)*speed*.78,vz:1.2,z:0,age:0,offside:false};
                z.lastPass=null;
                s.phaseLabel=short(q.p)+' desvia a bola';
                recordAudit(s,z,q.a.side,'interception',s.phaseLabel,at,{actorId:q.p.id,outcome:'desvio'});
                return;
            }
            if (own && q.p.id === f.target) {
                const passer = all.find(v => v.p.id === f.from);
                if (!f.throwIn && f.precise) rate(s,q,'poorControl');
                else if (!f.throwIn && passer) rate(s,passer,'badPass');
                b.x = prev.x + (limited.x - prev.x) * contact.t;
                b.y = prev.y + (limited.y - prev.y) * contact.t;
                f.kind = 'loose';
                f.side = q.a.side;
                f.from = q.p.id;
                f.target = null;
                f.destination = undefined;
                f.vx *= .45;
                f.vy *= Math.abs(b.y-34)>20 ? .8 : .45;
                s.phaseLabel = 'Domínio escapou · bola solta';
                return;
            }
            continue;
        }
        if (own && (f.kind === 'pass' || f.kind === 'cross')) {
            // A throw-in may assist a goal, but is recorded separately from foot passes.
            if (!f.throwIn) {
                stats(s, f.side).passesCompleted++;
                actions(z, f.from).completed++;
                if (f.simple) z.telemetry[f.side].shortOpenCompleted++;
                const passer = all.find(v => v.p.id === f.from);
                if (passer) rate(s, passer, f.kind === 'cross' ? 'cross' : local(b, f.side).x - local(f.origin, f.side).x > 12 ? 'progressivePass' : 'pass');
                const key = `${f.from}|${q.p.id}`;
                z.telemetry.passes[key] = (z.telemetry.passes[key] ?? 0) + 1;
            }
            z.lastPass = { from: f.from, to: q.p.id, side: f.side, time: z.time, aerialHeight:f.kind==='cross'?Math.max(0,oldZ+(f.z-oldZ)*contact.t):undefined };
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
                if (passer && !f.throwIn && (f.kind === 'pass' || f.kind === 'cross')) rate(s, passer, local(f.origin, f.side).x < 29 ? 'dangerousLoss' : 'badPass');
                log(s,z,q.a.side,'duel',`${short(q.p)} intercepta`,prob,roll,q.p.id,[f.from],prev,limited,{}, {previewOnly:true});
            }
            z.lastPass = null;
        }
        gain(s, z, q);
        if (!own) {
            b.x = prev.x+(limited.x-prev.x)*contact.t;
            b.y = prev.y+(limited.y-prev.y)*contact.t;
            if(q.slot.macroHint==='GOL' && insideOwnBox(b,q.a.side)) b.inHands=true;
            if (b.inHands || oldZ + (f.z-oldZ)*contact.t < .6)
                q.a.intervention = {kind:q.slot.macroHint==='GOL'?'smother':'standing',result:'control',time:z.time,at:{x:b.x,y:b.y}};
        }
        // Uma recepção aérea de cruzamento na área pode virar conclusão de primeira.
        // Decide usa a mesma tabela auditada de ações e o mesmo RNG do restante da partida.
        const aerial=own && f.kind==='cross' && (z.lastPass?.aerialHeight??0)>=.4;
        if(q.slot.macroHint!=='GOL' && insideArea(b,other(q.a.side)) && !recovering(q.a,z.time) &&
           (aerial || (own||f.rebound) && canFinish(q,b,all) &&
            !all.some(o=>o.a.side!==q.a.side&&o.slot.macroHint==='GOL'&&d(o.a,b)<=.92))){
            q.a.intervention=undefined;
            decide(s,z,q,all,rng);
        }
        return;
    }
    if (boundary) {
        b.x = limited.x;
        b.y = limited.y;
        if (boundary === 'goal' && f.kind === 'shot') {
            const dt=STEP*boundaryT;
            const height=f.vz===0&&f.z===0?0:Math.max(0,oldZ+(f.vz+9.8*STEP)*dt-4.9*dt*dt);
            shotEnd(s, z, f, all, rng, prev, limited, height);
            return;
        }
        if (boundary === 'touch') {
            restart(s, z, 'throw', other(f.side), { x: c(limited.x, 1, 104), y: limited.y < 34 ? 0 : 68 });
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
function recovering(a:Agent, time:number) {
    return (a.recoverUntil??0)>time || (a.intervention?.kind==='slide' && time-a.intervention.time < .75);
}

function stopBreakaway(s:LiveMatchState,z:SpatialState,q:Context,all:Context[],from:V) {
    const b=z.ball, side=other(q.a.side);
    if (local(b,side).x>16 || Math.abs(b.y-34)>19) return false;
    const g=all.find(o=>o.a.side===side && o.slot.macroHint==='GOL');
    if (!g) return false;
    const hit=keeperContact(from,b,g.previous,g.a);
    if (!hit) return false;
    // A runner can release before a closing keeper, but never after contact.
    const gap = d(from,g.previous);
    if(gap>.92 && canFinish(q,from,all) && !recovering(q.a,z.time)) {
        const release = (q.previous.x-from.x)*dir(q.a.side)>0 || q.a.vx*dir(q.a.side)<-1 ? .22 : .095;
        const arrives=STEP*hit.t*(gap-.92)/Math.max(.01,gap-d(hit.ball,hit.keeper));
        if(arrives>release){
            b.x=from.x; b.y=from.y;
            q.a.x=q.previous.x; q.a.y=q.previous.y;
            return false;
        }
    }
    const at=hit.ball;
    q.a.x=q.previous.x+(q.a.x-q.previous.x)*hit.t;
    q.a.y=q.previous.y+(q.a.y-q.previous.y)*hit.t;
    g.a.x=hit.keeper.x; g.a.y=hit.keeper.y;
    g.a.intervention={kind:'smother',result:'control',at,time:z.time};
    gain(s,z,g);
    b.inHands=true;
    b.x=at.x; b.y=at.y;
    z.lastPass=null;
    s.phaseLabel=short(g.p)+' abafa a bola';
    recordAudit(s,z,side,'save',s.phaseLabel,at,{actorId:g.p.id,targetId:q.p.id,outcome:'saída nos pés'});
    return true;
}

function duel(s: LiveMatchState, z: SpatialState, q: Context, all: Context[], rng: () => number) {
    const b = z.ball;
    if (z.hold < .5 || (z.duelAt!==undefined && z.time-z.duelAt<1))
        return false;
    const pending=z.challenge;
    z.challenge=undefined;
    const defenders = all.filter(o => o.a.side !== q.a.side && o.slot.macroHint !== 'GOL' && !recovering(o.a,z.time)
        && (o.p.id===pending?.defender || d(o.a,b)<2.3))
        .sort((a,bq)=>Number(bq.p.id===pending?.defender)-Number(a.p.id===pending?.defender) || d(a.a,b)-d(bq.a,b)).slice(0, 3);
    if (!defenders.length)
        return false;
    const def = defenders[0], op = def.t.outOfPossession;
    const intensity = op.pressingIntensity === 'extrema' ? .88 : op.pressingIntensity === 'alta' ? .65 : op.pressingIntensity === 'menor' ? .25 : .46;
    const insideBlock=local(b,def.a.side).x<=blockLimit(def.t)||d(def.a,b)<1.1;
    const defDrill = MATCH_PREP_DRILLS[(def.a.side === 'home' ? s.matchPrep?.homeDrill : s.matchPrep?.awayDrill) ?? 'nenhum'];
    // Uma disputa já iniciada ainda precisa resolver o contato, mesmo se a bola escapou.
    if (!pending && z.hold < .75 && (d(def.a, b) > 1.2 || local(b,q.a.side).x < 34)) return false;
    const pressBase = intensity * STEP * 1.73 * 100 * (insideBlock ? 1 : .52);
    const inArea = local(b,def.a.side).x < 20 && Math.abs(b.y - 34) <= 24;
    const pressure = pressBase * (inArea && def.a.marking === q.p.id ? 1.16 : 1);
    const determination = pressure * (.85 + def.p.attributes.determinacao * .0125);
    const pressChance = determination * (s.pressEffect && s.pressEffectSide === def.a.side ? s.pressEffect.pressMult : 1);
    if (!pending) {
        const pressRoll = rng();
        if(s.auditEntries)recordAudit(s,z,def.a.side,'duel','Tentativa de iniciar desarme',b,{actorId:def.p.id,targetId:q.p.id,trace:traceStages(pressBase,[{label:'Pressão do marcador na área',value:pressure},{label:'Determinação',value:determination},{label:'Efeito de coletiva',value:pressChance}]),outcome:pressRoll*100<=pressChance?'duelo iniciado':'não iniciou',rule:'Sorteio contínuo em %.'},pressRoll*100);
        if (pressRoll*100>pressChance) return false;
    } else if (pending.defender!==def.p.id || pending.carrier!==q.p.id) return false;
    const gap=d(def.a,b);
    const sliding=pending?.slide ?? (gap>1.86 && Math.hypot(def.a.vx,def.a.vy)>4.1 && op.tackling!=='cauteloso'
        && Math.abs(q.a.vy-def.a.vy)>3);
    const touch=tackleStep(def.previous,pending?def.previous:def.a,b,def.speedLimit,sliding);
    const at={x:b.x,y:b.y};
    const kind=sliding?'slide':'standing';
    if (!touch && !pending) {
        // The marker needs another physical step. The carrier shields for
        // one tick and retains possession until the boot reaches the ball.
        z.challenge={defender:def.p.id,carrier:q.p.id,slide:sliding};
        s.phaseLabel=short(def.p)+(sliding?' prepara o carrinho':' se aproxima para o bote');
        return true;
    }
    // A late sliding challenge can clip the runner even after the ball escapes.
    const contact = touch ?? (sliding ? tackleStep(def.previous,def.previous,q.a,def.speedLimit,true) : null);
    if (!contact) {
        if (sliding) def.a.intervention={kind,result:'miss',time:z.time,at};
        recordAudit(s,z,def.a.side,'tackle','Bola fora do alcance',at,{actorId:def.p.id,outcome:'sem contato'});
        return false;
    }
    const atk = (attr(q,'drible') + attr(q,'forca') * .50 + attr(q,'equilibrio') * .20 + attr(q,'decisoes') * .6);
    const power = defenders.reduce((a, o, i) => a + (attr(o,'desarme') + attr(o,'antecipacao') * .6 + attr(o,'forca') * .5 + attr(o,'marcacao')*.2) * (i === 0 ? 1 : i === 1 ? .4 : .22), 0);
    const tackling = op.tackling === 'duro' ? 1.12 : op.tackling === 'cauteloso' ? .88 : 1;
    const defensiveLoc=local(b,def.a.side),force=def.t.forceYellowIds?.includes(def.p.id)&&disciplinary(def.p,s.competition).yellow===2&&!(z.yellow[def.p.id])&&defensiveLoc.x>30&&defensiveLoc.x<75;
    const late = z.hold <= .75 && defensiveLoc.x > 17;
    const foulSteps=[{label:'Bote no primeiro toque',deltaPct:late?12:0},{label:'Forçar amarelo em zona segura',deltaPct:force?20:0},{label:'Função de desarme',deltaPct:['cb_stopper','dm_destroyer'].includes(def.slot.roleId)?2:0},{label:'Grito do banco',deltaPct:s.bench?.[def.a.side]?.shout==='Pilhar o time'&&benchEffect(s,def.a.side)>0?3:s.bench?.[def.a.side]?.shout==='Acalmar'&&benchEffect(s,def.a.side)>0?-3:0},{label:'Instrução de desarme',deltaPct:op.tackling==='duro'?10:op.tackling==='cauteloso'?-3:0},{label:'Marcação forte',deltaPct:def.slot.individualInstruction==='marcar_forte'?4:0},{label:'Agressividade',deltaPct:(def.p.attributes.agressividade-12)*.5},{label:'Temperamento',deltaPct:(10-def.p.hidden.temperamento)*.28},{label:'Energia do marcador',deltaPct:(100-def.stam)*.025},{label:'Buscar bola parada',deltaPct:q.t.inPossession.playForSetPieces&&d(q.a,b)<1.4?2:0}];
    if (sliding) foulSteps.push({label:'Carrinho em velocidade',deltaPct:3});
    if (!touch) foulSteps.push({label:'Carrinho atrasado',deltaPct:20});
    const attacking = local(b,q.a.side);
    const penaltyArea = attacking.x>84.3 && Math.abs(attacking.y-50)<29.6;
    if (!penaltyArea && (pending || sliding || op.tackling==='duro') && freeKickPlan(b,dir(q.a.side))!=='simple')
        foulSteps.push({label:'Entrada forte ou atrasada perto da área',deltaPct:2});
    if (penaltyArea && !sliding) foulSteps.push({label:'Contenção dentro da área',deltaPct:-5.1});
    const foulRaw=23+foulSteps.reduce((sum,m)=>sum+m.deltaPct,0), foulMult=s.pressEffect?(s.pressEffectSide===def.a.side?s.pressEffect.foulMult:s.pressEffect.rivalFoulMult):1;
    const inBox=defensiveLoc.x<15.7&&Math.abs(defensiveLoc.y-50)<29.6;
    // In the area, contain the runner and avoid contact. Hard tackles still carry more risk.
    const caution=inBox?(op.tackling==='duro'?.27:.15):1;
    const foulTrace=probabilityTrace(23,[...foulSteps,{label:'Cautela na área',deltaPct:foulRaw*foulMult*(caution-1)},{label:'Efeito de coletiva',deltaPct:foulRaw*(foulMult-1)}],inBox?1:2,late?46:35);
    const foulPct=foulTrace.finalPct, foulRoll=rollD100(rng);
    recordAudit(s,z,def.a.side,'foul',`${short(def.p)} disputa com ${short(q.p)}`,b,{actorId:def.p.id,targetId:q.p.id,trace:foulTrace,outcome:foulRoll<=foulPct?'falta':'sem falta'},foulRoll);
    if (foulRoll <= foulPct) {
        def.a.x=contact.x; def.a.y=contact.y;
        def.a.intervention={kind,result:'foul',time:z.time,at:{x:q.a.x,y:q.a.y}};
        z.visualAt=at;
        event(s,'buildup',def.a.side,def.p,`Falta de ${def.p.name} em ${q.p.name}`,b);
        stats(s, def.a.side).fouls++;
        const impact = foulRoll < 3 && d(q.a, def.a) < 1.6 && def.t.outOfPossession.tackling === 'duro';
        if (impact && !s.events.some(e => e.type === 'injury' && e.playerId === q.p.id)) {
            stamina(s, q.a.side)[q.p.id] = Math.max(0, q.stam - 7);
            event(s, 'injury', q.a.side, q.p, `${q.p.name} sente o contato · avaliação ao fim do jogo`, b);
        }
        const loc = attacking, pen = penaltyArea;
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
    if (!touch) {
        def.a.intervention={kind,result:'miss',time:z.time,at};
        return false;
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
        q.a.recoverUntil=z.time+(sliding?1.1:.95);
        stats(s, def.a.side).tacklesWon++;
        actions(z, def.p.id).tackles++;
        // A defender stretching to win a close duel on the flank can only
        // poke the ball away. Let the trajectory decide whether it goes out.
        const clearance = Math.abs(b.y-34)>16 && defensiveLoc.x<65 && roll-pAtk<13;
        const loose = clearance || (sliding && roll-pAtk<15);
        def.a.x=touch.x; def.a.y=touch.y;
        def.a.intervention={kind,result:loose?'loose':'control',time:z.time,at};
        recordAudit(s,z,def.a.side,'tackle',sliding?'Carrinho':'Bote em pé',at,{actorId:def.p.id,targetId:q.p.id,outcome:loose?'desvio':'domínio'});
        if (loose) {
            z.lastPass=null;
            launch(s,z,def,{x:b.x+dir(def.a.side)*2,y:b.y+(b.y<34?-2:2)},'loose',undefined,0,all);
            const rebound=z.ball.flight!;
            if (clearance) {
                rebound.vx=dir(def.a.side)*5;
                rebound.vy=(b.y<34?-1:1)*(10+attr(def,'forca')*.32);
                rebound.vz=2.8;
            } else {
                rebound.vx*=.42;
                rebound.vy*=.42;
            }
        } else {
            gain(s, z, def);
            b.x=at.x; b.y=at.y;
        }
        s.phaseLabel = short(def.p)+(sliding?' dá o carrinho':' desarma em pé')+(loose?' · bola solta':'');
        return true;
    }
    def.a.recoverUntil=z.time+.65;
    def.a.intervention={kind,result:'miss',time:z.time,at};
    z.hold = 0;
    return false;
}
function publish(s: LiveMatchState, z: SpatialState, all: Context[]) { const b = z.ball, owner = teamOwner(z, all), p = all.find(q => q.p.id === b.carrier); const at = norm(b); s.ballX = c(at.x, 0, 100); s.ballY = c(at.y, 0, 100); s.ballOwnerTeamId = sideId(s, owner); s.ballCarrierId = b.carrier; s.ballCarrierName = p ? short(p.p) : ''; const prog = local(b, owner).x; s.attackStage = prog < 35 ? 0 : prog < 62 ? 1 : prog < 80 ? 2 : 3; s.dots = all.map(q => ({ intervention:snapshotIntervention(q.a,z.time), yellow: z.yellow[q.p.id]??0, playerId: q.p.id, slotIndex: q.slot.slotIndex, shirtNumber: q.p.shirtNumber ?? 0, shortName: short(q.p), roleShort: ROLES[q.slot.roleId].shortName, team: q.a.side, ...norm(q.a), hasBall: q.p.id === b.carrier, stamina: Math.round(q.stam) })); }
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
import {matchSignal} from './matchAudio';
export function spatialFrame(s: LiveMatchState, z: SpatialState): MatchMicroStep { const b=z.ball; return { ballAction:ballAction(z.ball), impact:z.impact, keeperHands:z.ball.inHands?z.ball.carrier??undefined:undefined, strike:b.flight?.kind==='shot' && b.flight.age===0 ? {id:b.flight.from,dx:b.flight.vx,dz:b.flight.vy,foot:b.flight.foot}:undefined, individualMetrics: Object.fromEntries(Object.entries(z.telemetry.players).map(([id, actions]) => [id, {...actions}])), tacticalMetrics: { home: { ...z.telemetry.home }, away: { ...z.telemetry.away } }, homeTactic: s.homeTactic, awayTactic: s.awayTactic, liveDisplayedRatings: s.liveDisplayedRatings, referee:z.referee?norm(z.referee):undefined, ballFromX: s.ballFromX, ballFromY: s.ballFromY, ballX: z.visualAt ? c(norm(z.visualAt).x, 0, 100) : s.ballX, ballY: z.visualAt ? c(norm(z.visualAt).y, 0, 100) : s.ballY, ballCarrierId: z.visualAt ? null : s.ballCarrierId, ballCarrierName: s.ballCarrierName, passTrailKind: s.passTrailKind, phaseLabel: s.phaseLabel, dots: s.dots, throwMotion:z.throwMotion, ballHeight:z.impact?z.impact.height:z.throwMotion ? throwHeight(z.throwMotion.phase) : z.ball.flight?.z ?? 0, ballFlight: !!z.ball.flight, ballRestart: !!z.ball.restart, homeGoals: s.homeGoals, awayGoals: s.awayGoals, banner: s.activeBanner, activeDuel: s.activeDuel, duelSummary: { ...s.duelSummary }, homeStats: { ...s.homeStats }, awayStats: { ...s.awayStats }, eventCount: s.events.length, logSeq: z.seq, ownerTeamId: s.ballOwnerTeamId, attackStage: s.attackStage, isHighlight: z.ball.flight?.kind === 'shot' || !!z.visualAt }; }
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
    z.visualAt = undefined; z.impact=undefined;
    s.activeDuel = null;
    s.lastTickHighlight = false;
    s.activeBanner = null;
    if (z.ball.carrier && !all.some(q => q.p.id === z.ball.carrier)) {
        z.ball.carrier = null;
        z.ball.inHands = false;
        z.ball.flight = { kind: 'loose', side: z.lastSide, from: '', target: null, origin: { x: z.ball.x, y: z.ball.y }, vx: 0, vy: 0, vz: 0, z: 0, age: 1, offside: false };
    }
    applyEdits(0);
    let periodStart=0;
    let finishPairs=startPairPeriod(s);
    if (record) {
        publish(s, z, all);
        s.microSteps.push(spatialFrame(s, z));
    }
    for (let i = 0; i < FRAMES_PER_MINUTE; i++) {
        z.time += STEP;
        z.throwMotion=undefined;
        z.visualAt = undefined; z.impact=undefined;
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
        if (z.challenge && (z.challenge.carrier!==b.carrier || !all.some(o=>o.p.id===z.challenge!.defender)))
            z.challenge=undefined;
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
            if (q && b.restart==='throw') {
                if (b.thrower!==q.p.id) b.readyAt=undefined;
                b.thrower=q.p.id;
                if (d(q.a,b)<.01) {
                    b.readyAt ??= z.time;
                    const release = b.wait<=0 && z.time-b.readyAt>=.5 &&
                        all.some(r=>r!==q && r.a.side===q.a.side && d(r.a,b)>=3 && d(r.a,b)<18);
                    z.throwMotion={id:q.p.id,inward:b.y<34?1:-1,phase:release?'release':b.readyAt===z.time?'lift':'ready'};
                    if (release) {
                        const spot={x:b.x,y:b.y};
                        gain(s,z,q);
                        Object.assign(b,spot);
                        decide(s,z,q,all,rng,'throw');
                    }
                }
            } else if (q && b.wait <= 0 && d(q.a,b)<1.5 &&
                all.every(o=>o.a.side===b.restartSide||opponentReady(b,o.a))) {
                const kind = b.restart;
                const spot={x:b.x,y:b.y};
                gain(s, z, q);
                b.x=spot.x;b.y=spot.y;
                if(kind!=='drop_ball')decide(s, z, q, all, rng, kind);
            }
        }
        else if (!b.flight && !b.carrier) {
            const recoverer = nearest(all.filter(o=>!recovering(o.a,z.time)), b);
            if (recoverer && d(recoverer.a, b) <= 1.28) {
                rate(s, recoverer, 'intercept', -.04);
                const offside = Array.isArray(z.looseOffside) ? z.looseOffside.includes(recoverer.p.id) : z.looseOffside === recoverer.p.id;
                z.looseOffside = undefined;
                if (offside) flagOffside(s, z, recoverer);
                else {
                    z.telemetry[recoverer.a.side].secondBalls++;
                    const at = {x:b.x,y:b.y};
                    gain(s, z, recoverer);
                    b.x=at.x; b.y=at.y;
                    b.inHands=recoverer.slot.macroHint==='GOL'&&insideOwnBox(at,recoverer.a.side);
                    recoverer.a.intervention={kind:recoverer.slot.macroHint==='GOL'?'smother':'standing',result:'control',time:z.time,at};
                }
            }
        }
        else if (b.flight)
            advanceFlight(s, z, all, rng);
        else if (b.carrier) {
            const q = all.find(v => v.p.id === b.carrier);
            if (q) {
                const from={x:b.x,y:b.y};
                z.hold += STEP;
                b.x = c(q.a.x + dir(q.a.side) * .65, .15, 104.85);
                b.y = q.a.y;
                const before = z.ball.carrier;
                const depth=q.a.side==='home'?105-b.x:b.x;
                const wide=Math.abs(b.y-34)>4.2;
                if (b.inHands) {
                    z.challenge=undefined;
                    if(z.hold>=(q.t.inTransition.gkDistribution==='rapido'?.75:1.75)) decide(s,z,q,all,rng);
                } else if (depth>=88.5 && insideOwnBox(b,q.a.side) && !recovering(q.a,z.time) &&
                    all.some(o=>o.a.side!==q.a.side && d(o.a,b)<4.5)) {
                    z.challenge=undefined;
                    decide(s,z,q,all,rng);
                } else if (depth<.2 && wide && q.a.vx*dir(q.a.side)>3.2 && q.slot.macroHint!=='GOL'){
                    z.visualAt={x:q.a.side==='home'?105:0,y:b.y};
                    restart(s,z,'goal_kick',other(q.a.side),{x:q.a.side==='home'?99.5:5.5,y:34});
                } else if (stopBreakaway(s,z,q,all,from)) {
                    z.challenge=undefined;
                } else if (!recovering(q.a,z.time) && ((!b.adjustment||z.time>=b.adjustment.until)&&canFinish(q,b,all)||(depth<3.6&&wide&&z.hold>=.5&&q.slot.macroHint!=='GOL'))) {
                    z.challenge=undefined;
                    decide(s,z,q,all,rng);
                } else if (!duel(s, z, q, all, rng) && z.ball.carrier === before) {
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
                    if (z.hold >= delay && (!b.adjustment || z.time>=b.adjustment.until) && !recovering(q.a,z.time))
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
        const sentOff=all.some(q => sent(s, q.a.side).includes(q.p.id));
        const boundary=sentOff || edits[nextEdit]?.frame===i+1 || i+1===FRAMES_PER_MINUTE;
        if (boundary) finishPairs((i+1-periodStart)/FRAMES_PER_MINUTE);
        if (sentOff) all = sync(s, z);
        if (s.events.length > beforeEvents && s.events.slice(beforeEvents).some(e => e.type === 'goal' || e.type === 'red'))
            refreshLiveRatings(s);
        if (i === FRAMES_PER_MINUTE - 1 && (s.minute % 10 === 0 || s.minute === 45))
            refreshLiveRatings(s);
        applyEdits(i + 1);
        if (boundary && i+1<FRAMES_PER_MINUTE) {
            periodStart=i+1;
            finishPairs=startPairPeriod(s);
        }
        if (record) {
            publish(s, z, all);
            const frame=spatialFrame(s,z);
            if(s.events.length>beforeEvents)frame.signal=matchSignal(s.events.slice(beforeEvents),z.ball.restart==='penalty',[...s.homePlayers,...s.awayPlayers]);
            s.microSteps.push(frame);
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
