import {supportContact,encroached,firstStep,keeperOverLine,penaltyDecision,reboundDecision,type PenaltyCheck,type PenaltyDecision} from './penaltyLaw';
import {crossBlock,strideContact,glancingClearance,exposedPress} from './contactGeometry';
import {aerialPriority,cornerZone,cutbackExit,emergencyCover,keeperShield,shortCornerOption} from './areaDefence';
import {currentResponse,withResponse} from './scoreResponse';
import {coverDelay,readShortCorner} from './touchlineRead';
import {extendedArm, aerialReach, closingPenalty, foulLocation, goalProjection, inPenaltyArea, keeperCommitment, penaltyDuel} from './boxIncidents';
import {rollingDrag} from './stadiumStories';
import { linkBonus, startPairPeriod } from './partnerships';
import { wallPosition, freeKickPlan, restartCounts, throwHeight, throwVelocity, type RestartCounts, type ThrowMotion } from './restarts';
import { finishWindow, goalWindow, keeperPosition, keeperContact, blockContact, canSteerClearance, strikeInstability, tackleStep, type Intervention } from './boxPlay';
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
import {STEP_SECONDS,PHYSICAL_SECONDS,TICKS,elapsed,auditInstant} from './matchClock';
export const STEP=STEP_SECONDS, ACTIVE_SECONDS=PHYSICAL_SECONDS, FRAMES_PER_MINUTE=TICKS;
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
import {classifyContact,cautionRisk,pressureImpulse,firstTouchRisk,canCover,cautionGap,containInstead} from './sanctions';
import {activeCorner,awardCorner,cornerTouch,type CornerSource} from './cornerLedger';
type Flight = {
    lastContact?:CornerSource;
    redirected?:{side:Side;shooter:string;onTarget:boolean;assist?:string};
    keeperDive?:number;
    fromRestart?:Restart;
    shortExit?:boolean;
    switchAttempt?:boolean;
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
    pendingPenalty?: ReturnType<typeof snapshotKick>;
    keeperWarnings?:Record<string,boolean>;
    trap?:{attack:Side;start:number;flank:'left'|'centre'|'right';presser:string};
    lastTrap?:number;
    advantage?:{side:Side;start:number;at:V};
    origin?:{kind:'corner'|'free_kick'|'penalty'|'indirect';side:Side;time:number;routine?:string};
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
    playerFouls?:Record<string,number>;
    contactReport?:{crossBlocks:number;glances:number;body:number;advantage:number;recalled:number;inArea:number;arm:number;ordinary:number};
    secondTouchBan?:string;
    backPassBan?:Side;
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
    contacts?:{boxPass:number;boxCross:number;hurried:number;dives:number;blocks:number;challenges:number;late:number;inBox:number};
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
        outcome?:'offside'|'whistle'|'block'|'save'|'goal'|'miss';
        finishType?:FinishType;
        onTargetChance?:number;
        keeperId?:string;
    }>;
}
interface SideMetrics {
    traps:number;trapLosses:number;trapEscapes:number;trapSwitches:number;trapLoad:number;
    trapFirst?:number;trapLast?:number;
    passMetres: number;
    passCount: number;
    shortOpenAttempts: number;
    shortOpenCompleted: number;
    shotsInBox: number;
    shotThreat: number;
    highPresses: number;
    observedCorner?:NonNullable<TeamTactic['setPieces']['cornerRoutine']>;
    buildUpShort: number;
    shortExitsCompleted:number;switches:number;switchAttempts:number;exitLeft:number;exitRight:number;exitCentral:number;opportunities:number;entries:number;duels:number;crosses:number;blocked:number;pressureEffort:number;possessionCount:number;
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
    message?:'pressão'|'confiança'|'ataque'|'cobertura';
    exitDrill?:boolean;
    seekStriker?:boolean;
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
const met = (): SideMetrics => ({traps:0,trapLosses:0,trapEscapes:0,trapSwitches:0,trapLoad:0,shortExitsCompleted:0,switches:0,switchAttempts:0,exitLeft:0,exitRight:0,exitCentral:0,opportunities:0,entries:0,duels:0,crosses:0,blocked:0,pressureEffort:0,possessionCount:0, passMetres: 0, passCount: 0, shortOpenAttempts: 0, shortOpenCompleted: 0, shotsInBox: 0, shotThreat: 0, highPresses: 0, buildUpShort: 0, overlapsLeft: 0, overlapsRight: 0, counters: 0, secondBalls: 0, forwardPasses: 0, pressures: 0, recoveries: 0, distance: 0, left: 0, centre: 0, right: 0, lineSum: 0, lineSamples: 0, widthSum: 0, possessionSamples: 0 });
const attr=(q:Context,key:keyof Player['attributes'])=>effectiveAttribute(q.p,key,q.stam)*(['posicionamento','marcacao','decisoes','antecipacao','reflexos','concentracao'].includes(key)?(.75+.25*q.fit/100):1);
const blockLimit = (t: TeamTactic) => t.outOfPossession.engagementBlock === 'bloco_alto' ? 76 : t.outOfPossession.engagementBlock === 'bloco_baixo' ? 36 : 57;
const rate = (s: LiveMatchState, q: Context, action: Parameters<typeof rateAction>[4], modifier = 0) =>
    rateAction(s, q.a.side, q.p.id, q.slot.roleId, action, modifier);
export const emptyPlayerActions = (): PlayerActions =>
    ({ passes: 0, completed: 0, interceptions: 0, tackles: 0, shots: 0, xg: 0, metres: 0, sprints: 0 });
const actions = (z: SpatialState, id: string) => z.telemetry.players[id] ??= emptyPlayerActions();
const short = (p: Player) => p.name.split(' ').slice(-1)[0];
function event(s: LiveMatchState, type: MatchEvent['type'], side: Side, p: Player | undefined, text: string, at: V, assist?: string, details: Pick<MatchEvent,'finishType'|'reason'|'varOutcome'|'scoreAfter'|'origin'|'incident'|'ownGoalBy'>={}) { s.events.push({ ...details, extra:s.clock?.extra||undefined, minute: s.minute, type, teamId: sideId(s, side), playerId: p?.id, assistPlayerId: assist, text, zoneX: norm(at).x, zoneY: norm(at).y }); }
type AuditDetail = { kind?:AuditKind; trace?:ProbabilityTrace; actorId?:string; targetId?:string; defenderIds?:string[]; outcome?:string; rule?:string; previewOnly?:boolean };
function recordAudit(s:LiveMatchState,z:SpatialState,side:Side,kind:AuditKind,text:string,at:V,detail:AuditDetail={},roll:number|null=null,table?:DiceLog['actionTable'],actionRoll?:number,id?:number) {
    if (!s.auditEntries) return;
    const lookup=(id?:string)=>id ? s.homePlayers.find(p=>p.id===id)??s.awayPlayers.find(p=>p.id===id) : undefined;
    const actor=lookup(detail.actorId),target=lookup(detail.targetId),progress=local(at,side).x;
    s.auditEntries.push({id:id??++z.seq,...auditInstant(s),teamSide:side,kind,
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
import {applyPlan,planFor,actionName} from './conditionalPlan';
export function effectiveLiveTactic(s: LiveMatchState, side: Side): TeamTactic {
    let t = applyPlan(s,side);
    if(s.scoreResponses?.[side]&&planFor(s,side)==='none')t=withResponse(t,currentResponse(s,side));
    const order = s.bench?.[side]?.order;
    const timed = s.timedOrder?.[side];
    if (timed && elapsed(s)<=(timed.elapsedStart??timed.startedMinute)+10) {
        if (timed.kind === 'inverter_lado') {
            const exposed = side === 'home' ? s.matchPrep?.homeExposedFlank : s.matchPrep?.awayExposedFlank;
            const flipped: TeamTactic['inPossession']['focusPlay'] = exposed === 'right' ? 'esquerda' : exposed === 'left' ? 'direita' : 'equilibrado';
            t = { ...t, inPossession: { ...t.inPossession, switchPlay: true, width: 'larga', focusPlay: flipped } };
        } else if (timed.kind === 'lateral_construtor') {
            t = { ...t, inPossession: { ...t.inPossession, playOutFromBack: true, underlap: true, overlapLeft: false, overlapRight: false, passingDirectness: 'curto' } };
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
// Group message applies to the speaker's squad. A personal instruction takes
// precedence for the listener. Bench commitments are settled after the game.
export function intervalInstruction(s:LiveMatchState,side:Side,id:string):Context['message']{
    if(!s.lockerTalks?.length||s.minute<46||s.minute>55)return;
    const message=s.lockerTalks.find(m=>m.scope!=='grupo'&&m.listener===id)
      ??s.lockerTalks.find(m=>m.scope==='grupo'&&players(s,side).some(p=>p.id===m.listener));
    if(message&&message.topic!=='entrada'&&message.topic!=='descanso')return message.topic;
}
function sync(s: LiveMatchState, z: SpatialState): Context[] {
    const result: Context[] = [];
    replaceDismissedKeeper(s,'home');
    replaceDismissedKeeper(s,'away');
    for (const side of ['home', 'away'] as const) {
        if(s.scoreResponses?.[side]&&!currentResponse(s,side)){
            s.scoreResponses={...s.scoreResponses,[side]:undefined};
            event(s,'ai_tactic',side,undefined,'Placar mudou · encerra a orientação anterior',z.ball);
        }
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
            result.push({ a, p, slot, t, message:intervalInstruction(s,side,p.id),
              exitDrill:(side==='home'?s.matchPrep?.homeDrill:s.matchPrep?.awayDrill)==='saida_inversao',
              seekStriker:s.timedOrder?.[side]?.kind==='buscar_centroavante',previous:{x:a.x,y:a.y}, speedLimit:0, stam: stamina(s, side)[p.id] ?? p.stamina, fit:preparedRoleFit(calculateRoleAffinity(p, slot.roleId, slot.x),t.familiarity,side==='home'?s.homeManagerStars:s.awayManagerStars), movement:attackingProfile(p,slot) });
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
    return inPenaltyArea(p,side);
}
function endTrap(z:SpatialState,result:'loss'|'escape'|'switch'|'expired'){
    if(!z.trap)return;
    const m=z.telemetry[z.trap.attack];
    if(result==='loss')m.trapLosses++;
    if(result==='escape'||result==='switch')m.trapEscapes++;
    if(result==='switch')m.trapSwitches++;
    z.lastTrap=z.time;
    z.trap=undefined;
}
function gain(s: LiveMatchState, z: SpatialState, q: Context) {
    z.pendingPenalty=undefined;
    z.secondTouchBan=undefined;
    z.backPassBan=undefined;
    if(!z.ball.restart)cornerTouch(s,q.a.side);
    z.looseOffside = undefined; const b = z.ball; b.adjustment=undefined; b.inHands=false; if(z.trap){
    if(z.time-z.trap.start>6)endTrap(z,'expired');
    else if(q.a.side!==z.trap.attack)endTrap(z,'loss');
    else {
        const lane=local(q.a,q.a.side);
        const across=z.trap.flank==='right'?lane.y<33:z.trap.flank==='left'?lane.y>67:false;
        const free=!z.agents.some(a=>a.side!==q.a.side&&d(a,q.a)<3);
        if(across&&free)endTrap(z,'switch');
        else if(lane.x>43&&free)endTrap(z,'escape');
    }
} if (z.lastSide !== q.a.side) {
    z.origin=undefined;
    z.lastChange = z.time;
    z.telemetry[q.a.side].possessionCount++;
    z.telemetry[q.a.side].recoveries++;
    z.lastPass = null;
} z.lastSide = q.a.side; b.inHands = false; b.carrier = q.p.id; b.flight = null; b.restart = null; b.x = c(q.a.x + dir(q.a.side) * .65, .15, 104.85); b.y = q.a.y; z.hold = 0; s.phaseLabel = `${short(q.p)} controla a bola`; }
function contactReport(z:SpatialState){
    return z.contactReport??={crossBlocks:0,glances:0,body:0,advantage:0,recalled:0,inArea:0,arm:0,ordinary:0};
}
function contactsLog(z:SpatialState){
    return z.telemetry.contacts??={boxPass:0,boxCross:0,hurried:0,dives:0,blocks:0,challenges:0,late:0,inBox:0};
}
function counts(z:SpatialState) {
    return z.telemetry.restarts ??= restartCounts();
}
function restart(s: LiveMatchState, z: SpatialState, kind: Restart, side: Side, p: V,retake=false) {
    z.pendingPenalty=undefined;
    const last=activeCorner(s);
    if(last)last.closed=true;
    z.secondTouchBan=undefined;
    z.backPassBan=undefined;
    endTrap(z,'expired');
    if(s.clock)s.clock.window=Math.round(z.time/STEP);
    z.advantage=undefined;
    z.origin=undefined;
    if (kind==='throw') counts(z).outs++;
    if (kind==='free_kick') counts(z).frees++;
    if (kind==='penalty') {
        if(!retake)counts(z).penalties++;
        p={x:side==='home'?94:11,y:34};
    }
    // The match clock compresses 60 seconds into 18 seconds of active play.
    // Allow teammates to get free and the wall to form before the kick.
    const wait = kind==='free_kick' ? (freeKickPlan(p,dir(side))==='simple'?4:6)
        : kind==='kickoff' ? 1.5 : kind==='penalty' ? 2 : kind==='corner'?3.25:1;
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
    if (b.restart==='kickoff')
        return list.filter(q=>q.slot.macroHint!=='GOL').sort((a,b)=>
          (a.slot.y+Math.abs(a.slot.x-50))-(b.slot.y+Math.abs(b.slot.x-50)))[0]??list[0];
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
export function opponentReady(b:Pick<Ball,'restart'|'restartSide'|'x'|'y'>,p:V) {
    if (b.restart==='throw') return d(b,p)>=2;
    if (b.restart==='corner'){
        // Distância ao arco de 1 m, não à posição da bola dentro do arco.
        return Math.hypot(p.x-(b.x<52.5?0:105),p.y-(b.y<34?0:68))>=10.15;
    }
    if (b.restart==='drop_ball')return d(b,p)>=4;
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
            const radius=b.restart==='throw'?2.75:b.restart==='drop_ball'?4.8:b.restart==='corner'?11.2:10.2;
            choices.push({x:b.x+radius*Math.cos(a),y:b.y+radius*Math.sin(a)});
        }
        choices.push({x:edge+10.2*dir(b.restartSide),y:p.y});
    }
    return choices.filter(v=>v.x>=.5&&v.x<=104.5&&v.y>=.5&&v.y<=67.5&&opponentReady(b,v))
        .sort((a,b)=>d(p,a)-d(p,b))[0]??{x:52.5,y:34};
}

// O papel orienta a movimentação, mas não dá força ou velocidade a quem não tem.
export function attackingProfile(p: Player, slot: TacticSlot) {
    const a = p.attributes, skill = matchAttributes(a);
    const hold = slot.duty==='defender'||slot.individualInstruction === 'ficar_atras' || slot.roleId === 'st_false9';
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
export function penaltyReady(spot:V,p:V,keeper:boolean) {
    const direction=spot.x>52.5?1:-1;
    if(keeper)return p.x===(direction>0?105:0)&&Math.abs(p.y-34)<=3.66;
    return (p.x-spot.x)*direction<0 && !insideArea(p,direction>0?'away':'home') && d(p,spot)>=9.15;
}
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
            a.x=spot-direction*(same?9.35:9.25);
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
        && r.slot.duty!=='defender'&& r.slot.individualInstruction!=='ficar_atras' && d(r.a,b)<26);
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
function cornerCover(group:Context[], takerId:string|undefined, count:number){
    return group.filter(q=>q.slot.macroHint!=='GOL'&&q.p.id!==takerId)
        .sort((a,b)=>b.slot.y-a.slot.y).slice(0,count);
}

// Com três na proteção, dois dão profundidade e um fecha a primeira saída.
// A posição é um destino de corrida. Valem a mesma aceleração, o alcance e
// o custo de deslocamento do jogo corrido.
function restTriangle(side:Side,lb:V,opponents:Context[],ids:string[]){
    const lanes=opponents.filter(o=>o.slot.macroHint!=='GOL')
        .map(o=>local(o.a,side)).sort((a,b)=>a.x-b.x);
    const front=lanes[0]??{x:62,y:50};
    const line=c(Math.min(lb.x-10,front.x-3),32,53);
    const centre=c(front.y*.42+lb.y*.18+20,32,68);
    const outlet=lanes.find(p=>p.x>line+6&&p.x<lb.x-3)??front;
    const screen={x:c(outlet.x-1.8,line+5,Math.max(line+5,Math.min(lb.x-4,74))),
        y:c(outlet.y*.7+lb.y*.3,15,85)};
    return new Map(ids.map((id,i)=>[id,world(i===2?screen:{x:line,y:centre+(i===0?-12:12)},side)]));
}

// A saída de bola acontece depois da reorganização. O tempo da comemoração
// e do intervalo não é uma corrida dos atletas da posição do último lance.
function prepareKickoff(z:SpatialState,all:Context[],taker:Context|undefined){
    const b=z.ball;
    z.challenge=undefined;
    z.lastSide=b.restartSide;
    z.lastChange=z.time-5;
    z.duelAt=undefined;
    for(const q of all){
        const a=q.a,dirX=dir(a.side),own=a.side===b.restartSide;
        const base=phaseAnchor(q.slot,q.t,'base');
        const pos=world({...base,x:Math.min(own?46:43,base.x)},a.side);
        if(q===taker){pos.x=52.5-dirX*.45;pos.y=34;}
        if(!own&&d(pos,b)<9.2)pos.x=52.5-dirX*9.2;
        a.x=q.previous.x=pos.x;
        a.y=q.previous.y=pos.y;
        a.vx=a.vy=0;
        a.intervention=undefined;
        a.recoverUntil=undefined;
        a.marking=undefined;
        a.sprinting=false;
    }
}

function bookingDistance(z:SpatialState,q:Context,near:boolean){
    if(!z.yellow[q.p.id])return 0;
    const hard=q.t.outOfPossession.tackling==='duro'||q.slot.individualInstruction==='marcar_forte';
    return cautionGap(true,hard,attr(q,'decisoes'),near);
}

function move(s: LiveMatchState, z: SpatialState, all: Context[]) {
    const b = z.ball, pursuit = !b.carrier && !b.restart ? looseBallPoint(b,s.matchConditions?.wet?rollingDrag(s.homePitchQuality??0,true):4.8) : null, owner = teamOwner(z, all), carrier = all.find(q => q.p.id === b.carrier), taker = b.restart ? takerFor(z, all) : undefined;
    if(b.restart==='kickoff'){prepareKickoff(z,all,taker);return;}
    if(b.restart==='penalty'){preparePenalty(b,all,taker);return;}
    const rebound = b.flight?.rebound && pursuit;
    if(z.trap && z.time-z.trap.start>6)endTrap(z,'expired');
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
        const coached=(side==='home'?s.matchPrep?.homeDrill:s.matchPrep?.awayDrill)==='pressao_alta';
        const engagement = blockLimit(t)+(coached&&intensity>=2?5:0);
        const gkPress=!!op.preventShortGK&&!has&&(carrier?.slot.macroHint==='GOL'||b.restart==='goal_kick')&&lb.x>72;
        const call=group.some(q=>q.message==='pressão'&&q.stam>32&&q.slot.macroHint!=='GOL'&&d(q.a,b)<18);
        const pressing = (!!carrier && !has && !b.restart && (counter || gkPress || lb.x < engagement+(call?8:0)) && !(transition && t.inTransition.whenBallLost === 'reagrupar'));
        // Rank each presser once per step, before reserving the covering players.
        const candidates = !(pressing || gkPress || pursuit || (!has && lb.x < 20)) ? [] : group.filter(q => q.slot.macroHint !== 'GOL').map(q => ({
            q, score: d(q.a, b) + bookingDistance(z,q,lb.x<24)*2 - (attr(q,'antecipacao')-12)*.13 - (q.message==='pressão'&&q.stam>32?2:0)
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
        // The analyst identifies a flank. Only a real reception there triggers the run.
        const trapRuns=new Map<string,V>();
        if(!has && carrier && !b.restart && !b.inHands && lb.x>58){
            const read=s.touchlineRead?.[side];
            const exposed=read?.flank===undefined?(owner==='home'?s.matchPrep?.homeExposedFlank:s.matchPrep?.awayExposedFlank):read.flank;
            const confidence=read?.confidence??(owner==='home'?s.matchPrep?.awayReadOfHome:s.matchPrep?.homeReadOfAway);
            const lane=local(b,owner);
            const zone=lane.y<33?'left':lane.y>67?'right':'centre';
            const m=z.telemetry[owner];
            const front=group.filter(q=>['ATA','MEI'].includes(q.slot.macroHint)&&q.stam>32&&!recovering(q.a,z.time));
            const hunter=nearest(front,b);
            const stars=side==='home'?s.homeManagerStars:s.awayManagerStars;
            if(!z.trap && hunter && d(hunter.a,b)<14+12*(confidence??0) && exposed===zone && carrier.slot.macroHint==='DEF'
                && lane.x<=35 && intensity>0 && z.time-(z.lastTrap??-10)>5
                && m.trapEscapes-m.trapLosses-(read?.failures??0)<Math.max(2,6-(stars??3))){
                z.trap={attack:owner,flank:zone,start:z.time,presser:hunter.p.id};
                m.traps++;m.trapFirst??=s.minute;m.trapLast=s.minute;
                markPlay(s,owner,'trap',carrier.p.id,hunter.a,b);
            }
            if(z.trap?.attack===owner){
                const press=front.find(q=>q.p.id===z.trap?.presser)??hunter;
                const gk=opponents.find(o=>o.slot.macroHint==='GOL');
                const pivot=nearest(opponents.filter(o=>o.slot.macroHint==='MEI'&&o!==carrier),b);
                const close=nearest(front.filter(q=>q!==press),gk?.a??b);
                const screen=nearest(front.filter(q=>q!==press&&q!==close),pivot?.a??b);
                if(press){
                    const arc=c(d(press.a,b)*.24,0,3.5);
                    trapRuns.set(press.p.id,{x:b.x-dir(side)*.55,y:b.y+(b.y<34?arc:-arc)});
                    chasers.add(press.p.id);
                }
                for(const [q,route] of [[close,gk],[screen,pivot]] as const){
                    if(!q||!route||!press)continue;
                    if(z.time-z.trap.start<coverDelay(s.relationships,press.p.id,q.p.id,attr(q,'trabalhoEmEquipe')))continue;
                    trapRuns.set(q.p.id,{x:b.x*.4+route.a.x*.6,y:b.y*.4+route.a.y*.6});
                    chasers.delete(q.p.id);
                }
                z.telemetry[side].trapLoad+=trapRuns.size*STEP;
            }
        }
        let countedPressure=false;
        const kick = has && b.restart==='free_kick' ? freeKickPlan(b,dir(side)) : null;
        const wallPoint = !has && b.restart==='free_kick' && freeKickPlan(b,-dir(side))==='direct'
            ? wallPosition(b,-dir(side)) : null;
        const wall=wallPoint ? group.filter(o=>o.slot.macroHint!=='GOL')
            .sort((a,v)=>d(a.a,wallPoint)-d(v.a,wallPoint)).slice(0,3) : [];
        const support = has && b.restart==='throw'
            ? group.filter(o=>o!==taker && o.slot.macroHint!=='GOL').sort((a,v)=>d(a.a,b)-d(v.a,b)).slice(0,2) : [];
        const cornerPlan = b.restart === 'corner' && has ? t.setPieces.cornerRoutine ?? 'primeira_trave' : null;
        const cover = cornerPlan ? cornerCover(group,taker?.p.id,t.setPieces.cornerCover??2) : [];
        const liveCorner=!b.restart?activeCorner(s):undefined;
        const protection=liveCorner?.side===side?liveCorner.coverIds:undefined;
        if(protection && liveCorner && (lb.x<43 || b.inHands ||
           (carrier && has && !z.origin) || protection.includes(b.carrier??'')))delete liveCorner.coverIds;
        const triangle=protection && liveCorner?.coverIds ? restTriangle(side,lb,opponents,protection) : undefined;
        // No escanteio, o volante protege a zona central e o outro meia fica na sobra.
        const screens=b.restart==='corner'&&!has?group.filter(v=>v.slot.macroHint==='MEI')
            .sort((u,v)=>v.slot.y-u.slot.y).slice(0,2):[];
        const dropping=emergencyCover(group,!has&&lb.x<39,group.length<opponents.length);
        const cornerDrop=!has && b.flight?.fromRestart==='corner' && b.flight.kind==='cross' ? b.flight.destination : undefined;
        const aerialMarker=cornerDrop?group.filter(o=>o.slot.macroHint!=='GOL'&&!recovering(o.a,z.time))
          .map(o=>({o,cost:d(o.a,cornerDrop)-attr(o,'antecipacao')*.12-attr(o,'impulsao')*.08}))
          .sort((a,b)=>a.cost-b.cost)[0]?.o:undefined;
        const assignments=new Map<Context,V>();
        if(!has&&(b.restart==='corner'||cornerDrop)){
            const goal=side==='home'?0:105;
            const post=34+(b.y<34?-3.4:3.4);
            const spot=cornerDrop??{x:goal+dir(side)*7,y:34};
            if(!cornerDrop&&readShortCorner(s,side)){
                const marker=nearest(group.filter(o=>o.slot.macroHint==='MEI'&&!recovering(o.a,z.time)),b);
                if(marker)assignments.set(marker,{x:goal+dir(side)*9.1,y:b.y+(b.y<34?6:-6)});
            }
            const free=group.filter(o=>o.slot.macroHint!=='GOL'&&o!==aerialMarker&&o.slot.macroHint!=='ATA'&&!assignments.has(o));
            const threats=opponents.filter(o=>Math.abs(o.a.x-goal)<17&&Math.abs(o.a.y-34)<16)
              .sort((a,b)=>d(a.a,spot)-d(b.a,spot));
            for(const run of threats){
                const mark=nearest(free,run.a);
                if(!mark||free.length<=1)break;
                free.splice(free.indexOf(mark),1);
                assignments.set(mark,cornerZone(goal,spot,run.a,post));
            }
        }
        const cornerSupport = cornerPlan === 'curto' ? nearest(group.filter(q => q !== taker && q.slot.macroHint !== 'GOL' && !cover.includes(q)), b) : undefined;
        for (const q of group) {
            const a = q.a, anchor = phaseAnchor(q.slot, t, phase, lb);
            // On the turnover, anticipation controls the first step. Nearby
            // teammates stagger their support instead of standing on one line.
            if(!b.restart && transition && q.slot.macroHint!=='GOL' && !chasers.has(a.id)){
                const reaction=c(.55-.019*attr(q,'antecipacao')-.009*attr(q,'concentracao'),.08,.5);
                if(z.time-z.lastChange<reaction){
                    const prior=phaseAnchor(q.slot,t,has?'sem_bola':'com_bola',lb);
                    anchor.x=prior.x;anchor.y=prior.y;
                }
            }
            if(has&&!b.restart&&carrier&&q!==carrier&&q.slot.macroHint==='MEI'){
                const team=q.p.attributes.trabalhoEmEquipe??(q.p.attributes.lideranca+q.p.attributes.decisoes+q.p.attributes.posicionamento)/3;
                const overlap=group.find(v=>v!==q&&v.slot.slotIndex<q.slot.slotIndex&&d(v.a,a)<5);
                if(overlap)anchor.y+=Math.sign(a.y-overlap.a.y||dir(side))*dir(side)*team*.31;
                if(q.slot.roleId==='dm_destroyer'&&group.filter(v=>v.slot.macroHint==='DEF'&&local(v.a,side).x>lb.x).length>=2){
                    anchor.x=Math.min(anchor.x,Math.max(19,lb.x-14));anchor.y=50;
                }
            }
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
                else if (b.restart==='corner' && !has && q.slot.macroHint==='GOL')
                    target=world({x:2.1,y:lb.y<50?48.5:51.5},side);
                else if (screens.includes(q))
                    target=world(q===screens[0]?{x:6.5,y:lb.y<50?44:56}:{x:15,y:50},side);
                else if (b.restart==='corner' && !has && q.slot.macroHint==='DEF'){
                    const backs=group.filter(o=>o.slot.macroHint==='DEF').sort((u,v)=>u.slot.x-v.slot.x);
                    const rank=backs.indexOf(q);
                    target=world({x:rank===0||rank===backs.length-1?7:9,y:35+30*rank/Math.max(1,backs.length-1)},side);
                }
                else if (q === cornerSupport)
                    target = world({ x: 89, y: lb.y < 50 ? 9 : 91 }, side);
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
                       // No alto, o destinatário prepara o salto no ponto de
                       // queda. Perseguir a sombra da bola o tira da disputa.
                       : q===receiver && b.flight?.kind==='cross' && b.flight.z>0 && b.flight.destination &&
                         (b.flight.destination.x-b.x)*b.flight.vx+(b.flight.destination.y-b.y)*b.flight.vy>0
                         ? b.flight.destination
                       : q === receiver && b.flight?.through && b.flight.destination ? b.flight.destination
                    : q === receiver && d(a, b) < (b.flight?.simple && b.flight.precise ? 6 : 4) ? b : pursuit;
            }
            else if (chasers.has(q.p.id)) {
                const outside=b.y<34?-1:1;const approach=op.pressTrap==='fora'?-outside*1.8:op.pressTrap==='dentro'?outside*1.8:0;
                // Protect the shot lane when closing down a central dribble.
                target = nearBox && Math.abs(b.y-34)<12
                    ? { x: b.x-dir(side)*1.35, y:b.y+(34-b.y)*.14 }
                    : { x: b.x - dir(side) * .65, y: b.y+approach };
                const extra=bookingDistance(z,q,nearBox);
                if(extra){
                    target.x-=dir(side)*extra;
                    target.y+=(34-target.y)*extra*.06;
                }
                z.telemetry[side].pressureEffort+=STEP;
                if(!countedPressure){
                    z.telemetry[side].pressures += STEP;
                    if (lb.x >= 60) z.telemetry[side].highPresses += STEP;
                    countedPressure=true;
                }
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
            if (has && carrier && q !== carrier && !b.restart && q.slot.duty!=='defender' && q.slot.individualInstruction !== 'ficar_atras') {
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
                    if (stepOut && !assigned) {
                        target.x -= dir(side) * 1.6;
                        target.y = target.y * .7 + b.y * .3;
                    }
                    if (pivot && (!assigned || assigned===pivot) && marker === q && d(pivot.a, target) < 9) {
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
            if(q===dropping&&!assigned&&!chasers.has(a.id)&&!b.restart){
                const depth=c(lb.x-6,7,24);
                target=world({x:depth,y:c(50+(lb.y-50)*.44,37,63)},side);
            }
            const cornerAssignment=assignments.get(q);
            if(cornerAssignment)target=cornerAssignment;
            if (cornerDrop) {
                // O marcador mais próximo ataca a queda da bola. Os demais ficam na zona.
                const drop=cornerDrop;
                if(q.slot.macroHint==='GOL'){
                    const takeoff=3.8+attr(q,'alcance')*.1+(attr(q,'antecipacao')-12)*.08;
                    if(d(a,drop)<takeoff&&insideOwnBox(drop,side)&&Math.abs(drop.x-(side==='home'?0:105))<6.1)target=drop;
                }else if(q===aerialMarker){
                    // Atacar a descida ligeiramente antes de a bola chegar ao destinatário.
                    const delta=b.flight?Math.hypot(b.flight.vx,b.flight.vy):0;
                    const advance=c((attr(q,'antecipacao')-8)*.16,.15,1.2)/Math.max(1,delta);
                    target={x:drop.x-(b.flight?.vx??0)*advance,y:drop.y-(b.flight?.vy??0)*advance};
                }
            }
            if (q.slot.macroHint === 'GOL' && b.flight?.kind === 'shot' && b.flight.side !== side) {
                const gx = side === 'home' ? 1.5 : 103.5, travel = Math.max(0, (gx - b.x) / (b.flight.vx || .001));
                target = b.flight.keeperDive===undefined
                    ? { x: gx, y: c(b.y + b.flight.vy * travel, 29.7, 38.3) }
                    : {x:side==='home'?.35:104.65,y:34+b.flight.keeperDive*3.2};
            }
            if (b.inHands && !has && d(a,b)<5) {
                // Give the keeper room to release, even with a high press.
                target={x:b.x-dir(side)*6,y:a.y+(a.y<b.y?-3:3)};
            }
            if(q===carrier && q.slot.macroHint!=='GOL' &&
                (side==='home'?105-a.x:a.x)<4 && Math.abs(a.y-34)>4.2) {
                target={x:a.x-dir(side)*3.5,y:a.y+(34-a.y)*.34};
            }
            if(has && z.trap?.attack===side && (side==='home'?s.matchPrep?.homeDrill:s.matchPrep?.awayDrill)==='saida_inversao' &&
               q!==carrier && !b.restart && ['fb_classic','wb_attack','wg_classic','wg_inverted'].includes(q.slot.roleId) &&
               (q.a.y-34)*(b.y-34)<0)target.y=q.a.y<34?5:63;
            const supportRun=boxRuns?.get(q.p.id);
            if(supportRun)target=supportRun;
            if(!b.restart&&carrier&&carrier!==q&&q.slot.macroHint!=='GOL'&&!pursuit){
                const free=!chasers.has(a.id)&&!assigned;
                const canJoin=q.slot.individualInstruction!=='ficar_atras'&&q.slot.duty!=='defender';
                if(has&&canJoin&&q.message==='ataque'&&q.slot.macroHint==='MEI'&&lb.x>48&&lb.x<85){
                    target.x+=dir(side)*c((b.x-target.x)*dir(side)-5,0,4);
                }
                if(!has&&free&&q.message==='cobertura'&&q.slot.macroHint!=='ATA'&&Math.abs(b.y-34)>12&&d(a,b)<28){
                    target.y+=c(b.y-target.y,-4,4);
                }
                if(has&&lb.x<36&&s.timedOrder?.[side]?.kind==='lateral_construtor'&&canJoin&&
                    ['fb_classic','ifb_inverted','wb_attack'].includes(q.slot.roleId)&&(q.slot.x<50)===(lb.y<50)){
                    target=world({x:c(lb.x+9,22,43),y:q.slot.x<50?33:67},side);
                }
                if(has&&q.exitDrill&&z.trap?.attack===side&&Math.abs(q.slot.x-50)>19&&(q.slot.x<50)!==(lb.y<50)){
                    target.y=(q.slot.x<50)===(side==='home')?6:62;
                }
            }
            const guard=triangle?.get(q.p.id);
            if(guard && q!==carrier && q!==receiver && !assigned && !chasers.has(q.p.id)
                && d(a,b)>6 && (!pursuit || d(a,pursuit)>5))target=guard;
            target=trapRuns.get(a.id)??target;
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
            if (b.restart&&(!has||b.restart==='drop_ball'&&q!==taker)) target=retreat(b,opponentReady(b,a)?target:a);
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
        const tracking=!!a.marking && len>2 && Math.min(a.x,105-a.x)<24;
        const sprint = tracking || chasers.has(a.id) || a.id===b.flight?.target || a.id===taker?.p.id || len>13;
        const max = q.speedLimit = (down ? .18 : 1) * motion.topSpeed * (sprint?1:.77) * (q.p.id === b.carrier ? .68 + attr(q, 'drible') * .009 : 1);
        const contest = rebound && chasers.has(a.id);
        const cap = Math.min(max, len * (contest || tracking ? 3.2 : 1.35+attr(q,'posicionamento')*.035));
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
    return targets;
}

// A prancheta pode consultar o mesmo cálculo do próximo passo sem avançar a partida.
export function inspectMovement(match:LiveMatchState) {
    const copy=structuredClone(match);
    const z=copy.spatial??(copy.spatial=initSpatial(copy));
    const all=sync(copy,z);
    z.time+=STEP;
    const targets=move(copy,z,all);
    return all.map(({a,slot,stam})=>({
        id:a.id,role:slot.roleId,side:a.side,x:a.x,y:a.y,vx:a.vx,vy:a.vy,
        marking:a.marking,target:targets?.get(a.id),
        cost:(stamina(match,a.side)[a.id]??stam)-stam,
    }));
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
    const line = exempt ? Infinity : legalLine(q.a.side, from, all.filter(o => o.a.side !== q.a.side));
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
        if (start.x < 35) {
            if(length<=18){b.flight.shortExit=true;m.buildUpShort++;}
            m.opportunities++;
            if(finish.y<33)m.exitLeft++;else if(finish.y>67)m.exitRight++;else m.exitCentral++;
        }
        if(kind==='cross')m.crosses++;
        if(Math.abs(from.y-target.y)>=27&&(from.y-34)*(target.y-34)<0){b.flight.switchAttempt=true;m.switchAttempts++;}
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
        // The passer can misread a run behind him under pressure. Keep a
        // simple backwards outlet available when the lane is clear.
        const direction=(q.a.vx*(point.x-b.x)+q.a.vy*(point.y-b.y))/Math.max(.1,length);
        if(!restartKind&&direction<-.8&&length>12)
            score-=c((18-vision)*.075,0,1.1)*(underPressure?1:.45);
        if(!restartKind&&q.message==='confiança'&&underPressure&&!air&&length<=16&&space>2&&laneDistance>1.5)score+=.7;
        if(!restartKind&&q.exitDrill&&z.trap?.attack===q.a.side&&Math.abs(l.y-localB.y)>42&&space>3&&laneDistance>1.5)score+=1.3;
        if(q.seekStriker&&localB.x<55&&r.slot.roleId.startsWith('st_')&&progress>16&&space>1.5&&
            (laneDistance>1||air))score+=1.65;
        if(!restartKind&&r.slot.duty==='apoiar'&&length<17&&laneDistance>2)score+=.4;
        if(!restartKind&&r.slot.duty==='atacar'&&progress>8&&space>3)score+=.32;
        if (through) score += 1.14 + (vision - 12) * .14 + (ip.runPreference === 'profundidade' ? .65 : 0);
        if (pullback && space > 2.5 && laneDistance > 1.8) score += 1.1;
        if (!restartKind && inArea) {
            if (central && space > 2.5) score += .85;
            if (l.x > 82 && Math.abs(l.y - 50) > 26) score -= 3;
        }
        if (length <= 16 && laneDistance >= 3.5) score += .32;
        score += (vision-12)*.025*Math.max(0,progress/10) + (decision-12)*.065*(space/8-laneRisk);
        if(ip.switchPlay&&Math.abs(l.y-localB.y)>35&&space>5)score+=.9;
        const release=z.trap?.attack===q.a.side && space>4 && laneRisk<.55 && localB.x<45;
        if(release && Math.abs(l.y-localB.y)>32 && (l.y-50)*(localB.y-50)<0)
            score+=(ip.switchPlay?1.7:0)+attr(q,'decisoes')*.035;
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
        if (q.slot.individualInstruction === 'arriscar_passes' && space>1.5 && laneDistance>1)
            score += progress * .018 + laneRisk * .35;
        if (restartKind === 'corner') {
            const routine = t.setPieces.cornerRoutine ?? 'primeira_trave';
            if (routine === 'curto') score += length <= 19 ? shortCornerOption(space,laneDistance,decision)
                : central?1+(attr(r,'cabeceio')-12)*.1:-2;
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
function markPlay(s:LiveMatchState,side:Side,kind:'loss'|'shot'|'switch'|'trap',player:string,a:V,b:V){
    (s.marks??=[]).push({minute:s.minute,elapsed:elapsed(s),frame:Math.round((s.spatial?.time??0)/STEP-1)%FRAMES_PER_MINUTE+1,side,kind,player,
      path:[a.x,a.y,b.x,b.y].map(Math.round)});
}
function xgFor(q: Context, all: Context[], ball: V, penalty: boolean, pastBlock=false) {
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
    // Fechar o ângulo no primeiro pau não equivale a abandonar a baliza.
    const offAxis=keeper?segmentDistance(keeper.a,ball,goal).dist:0;
    const beaten=keeper&&(ball.x-keeper.a.x)*dir(q.a.side)>.75;
    const keeperBonus=(!keeper||beaten) ? .45 : c((offAxis-.8)*.044,0,.36);
    const sight = 1 - Math.exp(-angle * 1.8);
    return c((.43 * sight * Math.exp(-d(goal, ball) / 28) * (1 + keeperBonus)) /
        (1 + close * .42 + (pastBlock?0:inLane * .39)), .005, .58);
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
    const priorCorner=activeCorner(s);
    if(priorCorner){
        if(priorCorner.side!==side)priorCorner.counter=true;
        else if(z.origin?.kind==='corner')priorCorner.shot=true;
    }
    st.shots++;
    if (local(b, side).x >= 84.29 && Math.abs(local(b, side).y - 50) <= 29.65) z.telemetry[side].shotsInBox++;

    const lastCross = z.lastPass?.to === q.p.id && z.time - z.lastPass.time <= STEP && (z.lastPass.aerialHeight ?? 0) >= .4;
    const header=lastCross&&(z.lastPass?.aerialHeight??0)>=1.3;
    const window = goalWindow(b,dir(side));
    const keeper=all.find(o=>o.a.side!==side&&o.slot.macroHint==='GOL');
    const open = !!view?.clear;
    const empty = open && view.beaten;
    const pointBlank = open && !lastCross && window.distance <= 4;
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
    const setPieceShotBonus = (directFreeKick || (lastCross&&!!z.origin)) ? prepDrill.setPieceBonusPct * 0.5 : 0;
    const trailingOrDerby = s.isDerby || (side === 'home' ? s.homeGoals < s.awayGoals : s.awayGoals < s.homeGoals);
    const focusShotBonus = trainFocus === 'tecnico' ? 0.9 : trainFocus === 'mental' && trailingOrDerby ? 1.3 : 0;
    const range = Math.hypot(goalX - at.x, at.y - 34);
    const aimPenalty = penalty ? 0 : c((range - 12) * .6, -2, 9);
    // Com espaço para armar, o atleta consegue firmar o pé de apoio. O efeito
    // diminui com a aproximação do marcador e não se aplica a bolas aéreas.
    const spaceToStrike=all.reduce((gap,o)=>o.a.side===side||o.slot.macroHint==='GOL'?gap:Math.min(gap,d(o.a,at)),8);
    const plant=penalty||lastCross||directFreeKick?0:c((spaceToStrike-1)*2.3,0,7);
    const firstTime=z.lastPass?.to===q.p.id && z.time-z.lastPass.time<=STEP;
    const unstable=penalty||directFreeKick?0: strikeInstability(
        Math.hypot(q.a.vx,q.a.vy),3.4,attr(q,'equilibrio'),firstTime);
    const aerialPressure=lastCross?all.reduce((pressure,o)=>{
        if(o.a.side===side||o.slot.macroHint==='GOL')return pressure;
        const reach=1.5+attr(o,'impulsao')*.035;
        if(reach<(z.lastPass?.aerialHeight??0))return pressure;
        const margin=attr(o,'impulsao')+attr(o,'forca')-attr(q,'impulsao')-attr(q,'forca');
        return Math.max(pressure,c(1-d(o.a,q.a)/2.2,0,1)*c(13+margin*.6,5,24));
    },0):0;
    const closing=penalty||directFreeKick||empty||lastCross?0:all.reduce((cost,o)=>{
        const dx=(o.a.x-at.x)*dir(side);
        if(o.a.side===side||o.slot.macroHint==='GOL'||dx<0||dx>3.2)return cost;
        const gap=d(o.a,at);
        if(gap>3.2)return cost;
        const toward=((at.x-o.a.x)*o.a.vx+(at.y-o.a.y)*o.a.vy)/Math.max(.1,gap);
        return Math.max(cost,closingPenalty(gap,toward,attr(q,'equilibrio')));
    },0);
    const shotTrace = penalty ? probabilityTrace(88,[
        {label:'Precisão do cobrador',deltaPct:(attr(q,'finalizacao')-12)*.9},
        {label:'Compostura na marca',deltaPct:(attr(q,'compostura')-12)*.55},
        {label:'Treino de pênaltis',deltaPct:extraShotBonus},
        {label:'Energia na cobrança',deltaPct:(q.stam-80)*.055},
    ],64,97) : probabilityTrace(18, [
        {label:'Marcador fechando o chute pela frente',deltaPct:-closing},
        {label:'Disputa pelo alto',deltaPct:-aerialPressure},
        {label:'Batida em corrida ou de primeira',deltaPct:-unstable},
        {label:'Espaço para preparar o chute',deltaPct:plant},
        {label:'Distância da finalização',deltaPct:-aimPenalty},
        {label:'Compostura sob pressão',deltaPct:(attr(q,'compostura')-12)*.75},
        {label:'Técnica do cabeceio',deltaPct:header?(attr(q,'cabeceio')-attr(q,'finalizacao'))*1.4:0},
        {label:'Finalização base',deltaPct:q.p.attributes.finalizacao*1.55},
        ...attrMods(q,'finalizacao',1.55,'Finalização'),
        {label:'Falta direta: 60% Faltas + 40% Finalização',deltaPct:directFreeKick?(extraAttributes(q.p.attributes).faltas-q.p.attributes.finalizacao)*.6*1.55:0},
        {label:'Preparação & treino da semana',deltaPct:(lastCross&&z.origin||insideArea(at,other(side))?prepDrill.shotBonusPct:0)+setPieceShotBonus+focusShotBonus+extraShotBonus},
        {label:'Qualidade da oportunidade (xG)',deltaPct:quality*33},
        {label:'Ângulo e distância',deltaPct:open?Math.min(lastCross?10:26,window.angle*5+Math.max(0,7-window.distance)*3):0},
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
    const probability = penalty ? .76 : empty&&!lastCross ? .81 : c(quality*(lastCross?.78*(1-aerialPressure/100):directFreeKick?.62:1),.005,.74);
    st.xg += probability;
    actions(z,q.p.id).shots++;
    actions(z,q.p.id).xg += probability;
    const roll = rollD100(rng);
    const on = roll <= onPct;
    const aim=rng(), miss=on?0:rng();
    const high=!on && miss<.035 && Math.abs(goalX-b.x)>5;
    const placement=view?.lanes && !empty ? c(.38+(attr(q,'finalizacao')+attr(q,'compostura')-24)*.018,.19,.65) : 0;
    const aimOffset=penalty?(aim<.5?-1:1)*3.45*Math.sqrt(Math.abs(aim*2-1)):(aim-.5)*(empty?4.6:7.22);
    const onTarget=aimOffset*(1-placement)+((view?.target??34)-34)*placement;
    const crossingY = 34 + (on ? onTarget : high ? (aim-.5)*6 :
        (aim<.5?-1:1)*(miss<.105?3.68+miss:4.5+miss*8));
    const target = { x: goalX + dir(side) * 2, y: b.y + (crossingY - b.y) * (Math.abs(goalX - b.x) + 2) / Math.max(.1, Math.abs(goalX - b.x)) };
    launch(s, z, q, target, 'shot', undefined, 0, all);
    const f = z.ball.flight!;
    f.xg = probability;
    // A execução e o xG pré-chute consideram a linha de bloqueio. Uma vez que
    // a bola passou pelos defensores, eles não voltam a ajudar o goleiro.
    f.goalExposure = xgFor(q,all,at,penalty,true)*(lastCross?.78:1);
    const left=preferred==='Esquerdo' || preferred==='Ambidestro'&&localBForFoot(b,side)>50;
    f.foot=weak && !lastCross && view?.closing ? (left?1:-1) : (left?-1:1);
    const airHeight=z.lastPass?.to===q.p.id&&z.time-z.lastPass.time<=STEP?z.lastPass.aerialHeight:undefined;
    f.finishType=classifyFinish({penalty,directFreeKick,airHeight,distance:d(at,{x:goalX,y:34}),crossingY:34+onTarget,keeperAdvanced:!!keeper&&Math.abs(keeper.a.x-goalX)>4});
    if (lastCross) {
        f.z = Math.min(2.1,airHeight!);
        f.vz = f.finishType === 'cabeça' ? -.7 : 1.35;
    } else if(high){
        const t=Math.abs((goalX-b.x)/f.vx);
        f.vz=(2.37-f.z)/t+4.9*t;
    } else if(Math.abs(f.vx)>1){
        // Uma batida rasteira continua no piso. Na batida alta, a trajetória
        // até a linha depende do tempo de voo, com limite para o impulso.
        const lift=rng(), t=Math.abs((goalX-b.x)/f.vx);
        if(lift>.57 && t>.18)f.vz=Math.min(8,(lift-.57)*4.8/t+4.9*t);
    }
    if(penalty){
        if(z.pendingPenalty){
            const k=z.pendingPenalty.check,forward=f.vx*dir(side);
            k.backward=forward<0;
            k.wrongKicker=k.taker!==f.from;
            k.accidentalDouble=supportContact(!!s.matchConditions?.wet,attr(q,'equilibrio'),q.stam,f.foot,forward,f.vy*dir(side));
        }
        const studies=side==='home'?s.matchPrep?.awayStudiedTakers:s.matchPrep?.homeStudiedTakers;
        f.keeperDive=keeperCommitment(rng(),Math.sign(aimOffset),!!studies?.includes(q.p.id));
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
function snapshotKick(s:LiveMatchState,z:SpatialState,q:Context,all:Context[]){
    const side=q.a.side, attack=stats(s,side), m=z.telemetry[side], player=actions(z,q.p.id);
    const check:PenaltyCheck={side,taker:q.p.id,early:[]};
    for(const o of all){
        if(o===q)continue;
        const keeper=o.a.side!==side&&o.slot.macroHint==='GOL';
        const step=firstStep(attr(o,'antecipacao'),attr(o,'concentracao'),attr(o,'decisoes'),!!z.keeperWarnings?.[o.p.id]);
        if(keeper){
            check.keeper=o.p.id;
            o.a.x-=dir(side)*step;
            check.earlyKeeper=keeperOverLine(side,o.a.x+dir(side)*.24);
        }else if(d(o.a,z.ball)<14){
            o.a.x+=dir(side)*step;
            if(encroached(side,o.a))check.early.push({id:o.p.id,side:o.a.side,at:{x:o.a.x,y:o.a.y}});
        }
    }
    const ratings=[q.p.id,check.keeper].flatMap(id=>{
        if(!id)return [];
        const team=id===q.p.id?side:other(side);
        return [{id,team,value:(team==='home'?s.homeRatings:s.awayRatings)[id],last:z.ratingParticipation?.[id]}];
    });
    return {check,time:z.time,events:s.events.length,shots:attack.shots,onTarget:attack.shotsOnTarget,xg:attack.xg,
        inBox:m.shotsInBox,threat:m.shotThreat,attempts:player.shots,playerXg:player.xg,ratings};
}

function reviewPenalty(s:LiveMatchState,z:SpatialState,all:Context[],decision:PenaltyDecision){
    const snap=z.pendingPenalty;
    if(!snap||decision.restart==='play')return false;
    const {check:k}=snap,side=k.side,retake=decision.restart==='retake', reason=decision.reason!;
    const invader=k.early.find(p=>p.side===side);
    const at=decision.spot??(!retake&&invader&&k.affectsKeeper?invader.at:{x:side==='home'?94:11,y:34});
    const shooter=all.find(o=>o.p.id===k.taker);
    // Uma repetição invalida a tentativa. Uma falta na disputa do rebote
    // do ataque preserva a defesa e a finalização já válidas.
    if(retake||z.ball.flight?.kind==='shot'){
        Object.assign(stats(s,side),{shots:snap.shots,shotsOnTarget:snap.onTarget,xg:snap.xg});
        Object.assign(z.telemetry[side],{shotsInBox:snap.inBox,shotThreat:snap.threat});
        Object.assign(actions(z,k.taker),{shots:snap.attempts,xg:snap.playerXg});
        if(s.marks?.at(-1)?.kind==='shot')s.marks.pop();
        if(z.ball.flight?.kind!=='shot'&&z.telemetry.shots.at(-1)?.finishType==='pênalti')z.telemetry.shots.pop();
        for(const {id,team,value,last} of snap.ratings){
            const r=team==='home'?s.homeRatings:s.awayRatings;
            if(value===undefined)delete r[id];else r[id]=value;
            if(z.ratingParticipation){
                if(last===undefined)delete z.ratingParticipation[id];else z.ratingParticipation[id]=last;
            }
        }
        for(let i=s.events.length-1;i>=snap.events;i--)
            if(['save','chance'].includes(s.events[i].type))s.events.splice(i,1);
    }
    const title=retake?'REPETIR PÊNALTI':'TIRO LIVRE INDIRETO';
    const review=s.rules?.videoReview!==false;
    if(review)counts(z).reviews++;
    const keeper=all.find(o=>o.p.id===k.keeper);
    const first=keeper&&decision.warnKeeper&&!z.keeperWarnings?.[keeper.p.id];
    const detail=reason+(first?' · aviso ao goleiro':'');
    event(s,'buildup',side,shooter?.p,title+' · '+detail,at,undefined,
        {reason:detail,incident:{kind:'foul',tick:Math.round(snap.time/STEP),detail}});
    recordAudit(s,z,side,'restart',detail,at,{actorId:k.taker,outcome:title,rule:'Lei 14 · posição dos pés no instante do chute e interferência na jogada.'});
    z.impact=undefined;
    restart(s,z,retake?'penalty':'indirect',retake?side:other(side),at,true);
    s.activeBanner={id:++z.seq,kind:'chance',title:(review?'VAR · ':'')+title,subtitle:detail,accentColor:'#fbbf24'};
    z.bannerAt=z.time;
    if(keeper&&decision.warnKeeper)(z.keeperWarnings??={})[keeper.p.id]=true;
    const booked=decision.bookTaker?shooter:decision.warnKeeper&&!first?keeper:undefined;
    if(booked){
        const id=booked.p.id,team=booked.a.side;
        z.yellow[id]=(z.yellow[id]??0)+1;
        stats(s,team).yellowCards++;
        rate(s,booked,'yellow');
        event(s,'yellow',team,booked.p,'Amarelo para '+booked.p.name,at,undefined,{reason});
        if(z.yellow[id]>=2){
            sent(s,team).push(id);
            stats(s,team).redCards++;
            rate(s,booked,'red');
            event(s,'red',team,booked.p,'Expulso · '+booked.p.name,at,undefined,{reason:'Segundo cartão amarelo'});
        }
    }
    return true;
}

function decide(s: LiveMatchState, z: SpatialState, q: Context, all: Context[], rng: () => number, restartKind: Restart | null = null) {
    const b = z.ball, t = q.t, ip = t.inPossession, opp = nearest(all.filter(o => o.a.side !== q.a.side), b), pressure = opp ? d(opp.a, b) : 20;
    if(restartKind==='penalty'){
        z.lastPass=null;
        z.pendingPenalty=snapshotKick(s,z,q,all);
        shoot(s,z,q,all,rng,true);
        const k=z.pendingPenalty.check;
        if(k.wrongKicker||k.backward||k.illegalFeint)reviewPenalty(s,z,all,penaltyDecision(k,'miss'));
        return;
    }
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
    const distance = d(b, goal), quality = xgFor(q, all, b, false);
    const loc = local(b, q.a.side);
    const byline=!restartKind && Math.abs(goal.x-b.x)<4 && Math.abs(b.y-34)>4.2;
    const box = inArea && !byline && !decision?.assist && !!decision?.view.lanes && quality >= .13 && pressure >= 2.4 && q.slot.individualInstruction !== 'chutar_menos';
    const shotAllowed = restartKind!=='indirect' && (box || (restartKind === 'free_kick' && distance < 27) || (!restartKind && distance < (ip.finalThird === 'rematar_sempre' ? 34 : ip.finalThird === 'levar_area' ? 19 : 25) && q.slot.macroHint !== 'GOL'));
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
    if (!restartKind && !box) {
        const edge=distance>=16&&distance<25&&Math.abs(b.y-34)<13;
        const openLane=edge&&pressure>2.6&&all.every(o=>{
            if(o.a.side===q.a.side||o.slot.macroHint==='GOL')return true;
            const path=segmentDistance(o.a,b,goal);
            return path.t<=0||path.t>=1||path.dist>1.35;
        });
        if(openLane)shotWeight*=.9+(attr(q,'finalizacao')-12)*.025;
        else shotWeight*=quality < .135 ? .25 : .50;
    }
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
    const locPass = local(b, q.a.side);
    const isSetPiecePass = restartKind === 'corner' || (restartKind === 'free_kick' && opt.cross);
    const extraSpecList = (q.a.side === 'home' ? s.matchPrep?.homeExtraSpecialists : s.matchPrep?.awayExtraSpecialists) ?? [];
    const extraSpecFocus = q.a.side === 'home' ? s.matchPrep?.homeExtraFocus : s.matchPrep?.awayExtraFocus;
    const extraSetPieceBonus = isSetPiecePass && extraSpecList.includes(q.p.id) && (restartKind === 'corner' ? extraSpecFocus === 'escanteios' : extraSpecFocus === 'faltas') ? 3.5 : 0;
    const prepPassDelta = (locPass.x<35&&opt.length<30?myDrill.passBonusPct:0) + (isSetPiecePass ? myDrill.setPieceBonusPct + extraSetPieceBonus : 0) + (myFocus === 'tatico' ? 0.8 : myFocus === 'tecnico' ? 0.6 : 0);
    const buildUp=locPass.x<=50 && !opt.cross && opt.length<=32;
    const open=opt.receiverSpace>3 && opt.laneDistance>2 && pressure>2;
    // Um passe rápido fora da saída de bola depende do domínio e da pressão.
    const quickPass = !restartKind && !buildUp && z.hold <= .75 && q.slot.macroHint !== 'GOL';
    const touchCost = quickPass ? c(7 - attr(q, 'primeiroToque') * .3, 1, 6) + Math.max(0, 7 - pressure) * 1.85 : 0;
    const baseTrace = simple ? shortPassTrace(attr(q, skillKey), attr(q, 'decisoes'), q.stam,bonus) : probabilityTrace(92,[...linkModifier(bonus),{label:'Passe rápido e pressão',deltaPct:-touchCost},{label:'Gramado',deltaPct:opt.air?0:(s.homePitchQuality??0)*.55},{label:'Pé preferido',deltaPct:foot},{label:'Liderança do capitão',deltaPct:leadership},{label:'Familiaridade tática',deltaPct:(t.familiarity-75)*.07},{label:'Preparo semanal & bola parada',deltaPct:prepPassDelta},{label:'Decisões base',deltaPct:(q.p.attributes.decisoes-12)*.35},...attrMods(q,'decisoes',.35,'Decisões'),{label:'Afinidade da função direta',deltaPct:(q.fit-65)*.045},{label:'Moral direta',deltaPct:(q.p.morale-70)*.025},{label:'Mando',deltaPct:q.a.side==='home'?(s.homeAdvantageBonus-1)*15:0},{label:'Escanteio / falta lateral: 60% Escanteios + 40% Cruzamento',deltaPct:isSetPiecePass?(extraAttributes(q.p.attributes).escanteios-q.p.attributes.cruzamento)*.6*1.2:0},{label:'Atributo de execução base',deltaPct:(q.p.attributes[skillKey]-12)*1.2},...attrMods(q,skillKey,1.2,'Execução'),{label:'Distância',deltaPct:-Math.max(0,opt.length-18)*.36},{label:'Corredor de passe ocupado',deltaPct:-Math.max(0,3.5-opt.laneDistance)*1.85},{label:'Pressão dupla',deltaPct:-Math.max(0,pressers-1)*3},{label:'Passe aéreo',deltaPct:opt.air?-3:0},{label:'Pressão rival',deltaPct:-Math.max(0,5-pressure)*4.2},{label:'Ritmo tático',deltaPct:-tempo*1.3},{label:'Energia direta',deltaPct:-(100-q.stam)*.055}],52,98);
    // A linha livre já está no cálculo do passe simples. Evita somar o bônus de
    // espaço duas vezes, preservando a proteção da reposição do goleiro.
    const adjusted=buildUp && !simple ? probabilityTrace(baseTrace.basePct,[...baseTrace.modifiers,
        {label:'Saída de bola',deltaPct:open?7:3},
        {label:'Reposição curta do goleiro',deltaPct:skillKey==='jogoComPes' && opt.length<=25?6:0}
    ],52,skillKey==='jogoComPes'?99.5:98) : baseTrace;
    // A pressão não pode tornar uma saída curta mais precisa do que o
    // mesmo passe livre. Preservar perdas maiores já calculadas, sem somá-las.
    let passTrace=adjusted;
    if(buildUp && !simple && opt.length<=16 && !opt.air && !opt.through && !restartKind){
        const free=shortPassTrace(attr(q,skillKey),attr(q,'decisoes'),q.stam,bonus);
        const space=Math.min(pressure,opt.laneDistance,opt.receiverSpace);
        const ceiling=free.finalPct-Math.max(0,3.5-space)*1.5;
        if(adjusted.finalPct>ceiling){
            passTrace=probabilityTrace(adjusted.basePct,[...adjusted.modifiers,
                {label:'Limite do mesmo passe curto sem pressão',deltaPct:ceiling-adjusted.finalPct}]);
        }
    }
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
    const point = { x: accurate||restartKind==='throw'?c(aim.x,.3,104.7):aim.x, y: accurate || restartKind==='throw' ? c(aim.y,.3,67.7) : aim.y };
    const label = handDistribution(b,q,d(b,point)) ? 'reposição com a mão' : opt.through ? 'passe em profundidade' : opt.cross ? 'cruzamento' : opt.length > 27 ? 'lançamento' : opt.length < 13 ? 'passe curto' : 'passe';
    log(s, z, q.a.side, 'action', `${short(q.p)} → ${short(opt.receiver.p)}: ${label} | execução ${accurate ? 'precisa' : toMarker ? 'na linha do marcador' : 'imprecisa'}`, accuracy, exec, q.p.id, [], b, point, { action: 'Passe', actionTable: table, actionRoll: roll }, {kind:opt.cross?'cross':'pass',targetId:opt.receiver.p.id,trace:passTrace,outcome:accurate?'execução precisa':toMarker?'erro na direção do marcador':'desvio técnico perto do alvo',rule:'Precisão do passe; conclusão depende da recepção/interceptação.'});
    launch(s, z, q, point, opt.cross ? 'cross' : 'pass', opt.receiver, opt.air ? (opt.cross && ip.crossType === 'flutuados' ? 2 : opt.cross && ip.crossType === 'antecipados' ? 3 : 1) : 0, all, exemptRestart(restartKind),restartKind==='throw');
    if (b.flight) {
        b.flight.fromRestart=restartKind??undefined;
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
        if(restartKind==='corner'){
            const corner=s.cornerLog?.at(-1);
            if(corner?.side===q.a.side&&corner.takenAt===undefined){
                corner.takenAt=z.time;
                corner.routine=t.setPieces.cornerRoutine??'primeira_trave';
                if(t.setPieces.cornerCover===3){
                    const ids=cornerCover(all.filter(o=>o.a.side===q.a.side),q.p.id,3)
                        .sort((a,b)=>a.slot.x-b.slot.x);
                    // Os dois mais recuados ficam abertos. O terceiro protege o passe de saída.
                    if(ids.length===3){
                        const screen=ids.reduce((a,b)=>a.slot.y<b.slot.y?a:b);
                        corner.coverIds=[...ids.filter(r=>r!==screen),screen].map(r=>r.p.id);
                    }
                }
            }
            const destination=local(point,q.a.side);
            const sameFlank=(destination.y<50)===(local(b,q.a.side).y<50);
            const m=z.telemetry[q.a.side];
            const seen=d(b,point)<=19?'curto':destination.x>82?(sameFlank?'primeira_trave':'segunda_trave'):undefined;
            const kicked=s.cornerLog?.at(-1);
            if(kicked&&kicked.side===q.a.side)kicked.observed=seen;
            if(seen)m.observedCorner=seen;
        }
        if(restartKind==='corner'&&accurate&&(drill==='bola_parada'||extraSetPieceBonus>0)&&
          (!t.setPieces.cornerTakerId||t.setPieces.cornerTakerId===q.p.id)){
            const pattern=t.setPieces.cornerRoutine??'primeira_trave';
            const target=local(opt.point,q.a.side),near=(target.y<50)===(local(b,q.a.side).y<50);
            if(pattern==='curto'?opt.length<=19:opt.receiver.slot.macroHint==='ATA'&&target.x>82&&near===(pattern==='primeira_trave'))
                { b.flight.routine=pattern;if(z.origin)z.origin.routine=pattern; }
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
// A posição de impedimento é a do chute, não a do desvio.
function screenedKeeper(s:LiveMatchState,z:SpatialState,f:Flight,all:Context[],side:Side,keeper:Context|undefined,at:V){
    if(keeper && f.beyondAtKick?.length) {
        const screen=all.find(q=>{
            if(q.a.side!==side||!f.beyondAtKick!.includes(q.p.id)||d(q.a,keeper.a)>5)return false;
            const path=segmentDistance(q.a,f.origin,keeper.a);
            return path.t>0 && path.t<1 && path.dist<=.38;
        });
        if(screen){
            const logged=f.redirected?z.telemetry.shots.at(-1):undefined;
            if(logged&&logged.outcome==='block'&&logged.side===side)logged.outcome='offside';
            else z.telemetry.shots.push({...norm(f.origin),side,xg:f.xg??0,goal:false,outcome:'offside'});
            if(s.rules?.videoReview!==false){
                const detail='Impedimento · atacante obstruiu a visão do goleiro';
                counts(z).reviews++;
                event(s,'buildup',side,screen.p,'VAR · '+detail,at,undefined,{
                    incident:{kind:'offside',tick:Math.round(z.time/STEP),detail},reason:detail});
            }
            flagOffside(s,z,screen,'Visão do goleiro obstruída');
            return true;
        }
    }
    return false;
}
function shotEnd(s: LiveMatchState, z: SpatialState, f: Flight, all: Context[], rng: () => number, prev: V, at: V, height:number) {
    const surface=goalContact(at.y,height);
    const frame=surface==='post'||surface==='bar';
    const inside=surface==='inside'||(frame && Math.abs(at.y-34)<3.66 && height<2.33);
    const side = f.side, opp = other(side), shooter = players(s, side).find(p => p.id === f.from), keeper = all.find(q => q.a.side === opp && q.slot.macroHint === 'GOL');
    if(inside && screenedKeeper(s,z,f,all,side,keeper,at))return;
    const skill = keeper ? attr(keeper,'reflexos') : 5;
    const quality = f.goalExposure ?? f.xg ?? .1;
    // A probabilidade aqui é condicional: o chute já passou pelo bloqueio e acertou o alvo.
    // Evita saturar chances de perto antes de avaliar a reação do goleiro.
    const goalBase = f.finishType==='pênalti' ? 87 : 100*(1-Math.exp(-3.75*quality));
    const keeperSkill=goalBase*(1+(12-skill)*.025);
    const travel = segmentDistance(keeper?.a ?? at, prev, at).dist;
    const reach = 1.95 + (keeper ? attr(keeper,'alcance') : skill) * .13 + Math.min(1.2, f.age) * 1.25;
    const reachModifier = keeper ? 1 + c((travel - reach) * .23, -.18, 1.1) : 1;
    const hit=keeper && height<2.1 ? keeperContact(prev,at,keeper.previous,keeper.a) : undefined;
    // A shot through the keeper's body requires less lateral reach than a dive.
    const bodyFactor=hit&&keeper?keeperShield(d(hit.ball,hit.keeper),height,
        Math.max(0,f.age-STEP+STEP*hit.t),attr(keeper,'concentracao')):1;
    const studiedList = opp === 'home' ? (s.matchPrep?.homeStudiedTakers ?? []) : (s.matchPrep?.awayStudiedTakers ?? []);
    const keeperStudiedPenalty = f.finishType === 'pênalti' && studiedList.includes(f.from);
    const studiedMod = keeperStudiedPenalty ? 0.91 : 1;
    const beaten = !keeper || (keeper.a.x-f.origin.x)*dir(side)<-.75 || travel > reach;
    const goalTrace = keeper && f.keeperDive!==undefined ?
      traceStages(goalBase,[{label:keeperStudiedPenalty?'Canto, reflexos e estudo do cobrador':'Canto e reflexos do goleiro',
        value:penaltyDuel(at.y-34,f.keeperDive,skill,keeperStudiedPenalty)}],1,99)
      : !beaten && keeper ? traceStages(goalBase, [
        { label: 'Reflexos efetivos do goleiro', value: keeperSkill },
        { label: 'Posição e tempo de reação do goleiro', value: keeperSkill * reachModifier },
        ...(hit?[{label:'Chute no corpo do goleiro',value:keeperSkill*reachModifier*bodyFactor}]:[]),
        ...(keeperStudiedPenalty ? [{ label: 'Goleiro estudou o cobrador (garrafa de análise)', value: keeperSkill * reachModifier * bodyFactor * studiedMod }] : []),
    ], 2, 96) : probabilityTrace(100, [{ label: 'Gol vazio', deltaPct: 0 }]);
    const goalPct = goalTrace.finalPct;
    const roll = f.goalRoll ?? rollD100(rng);
    const goal = inside && (beaten && f.keeperDive===undefined || roll <= goalPct);
    const woodwork=frame&&!inside;
    if(f.finishType==='pênalti'&&z.pendingPenalty){
        const decision=penaltyDecision(z.pendingPenalty.check,goal?'goal':inside?'save':woodwork?'woodwork':'miss');
        if(reviewPenalty(s,z,all,decision))return;
    }
    z.impact={kind:goal?'net':inside?'catch':woodwork?surface:'out',height,
        shooter:f.from,power:Math.hypot(f.vx,f.vy),bigChance:quality>=.135};
    let review: LiveMatchState['activeBanner'] = null;
    if(goal){
        counts(z).goals++;
        const corner=activeCorner(s);
        if(corner&&corner.side===side&&z.origin?.kind==='corner')corner.goal=true;
    }
    if (goal || woodwork) {
        // Review only a measured incident. No extra roll is allowed to invent a foul.
        if(frame&&s.rules?.videoReview!==false){
            counts(z).reviews++;
            const incident={kind:'goal_line' as const,tick:Math.round(z.time/STEP),detail:goal?'Contato com a trave e bola dentro do gol':'Bola na trave sem cruzar a linha entre as traves'};
            const outcome=goal?'confirmado':'anulado';
            recordAudit(s,z,side,'goal',incident.detail,at,{actorId:f.from,outcome});
            review={id:++z.seq,kind:goal?'goal':'chance',title:goal?'VAR · GOL CONFIRMADO':'VAR · NÃO ENTROU',subtitle:incident.detail,accentColor:goal?'#34d399':'#fbbf24',review:outcome};
            event(s,'buildup',side,shooter,review.title,at,undefined,{varOutcome:outcome,reason:incident.detail,incident});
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
        event(s, 'goal', side, shooter, `GOOOL! ${shooter?.name ?? 'Atacante'}`, at, assist,{origin:z.origin?.side===side?z.origin.kind:undefined,reason:z.origin?.routine?'corner:'+z.origin.routine:undefined,finishType:f.finishType,scoreAfter:{home:s.homeGoals,away:s.awayGoals}});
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
        s.activeBanner=review;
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
    z.telemetry.shots.push({ ...norm(f.origin), finishType:f.finishType, side, xg: f.xg ?? quality, goal, outcome:goal?'goal':inside?'save':'miss',onTargetChance:inside?goalPct/100:undefined,keeperId:keeper?.p.id });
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
            kind:'loose',rebound:true,beyondAtKick:f.beyondAtKick,side,from:f.from,target:null,origin:{...at},offside:false,age:0,z:height,
            vx:-dir(side)*c(Math.abs(f.vx)*.47,5,13),
            vy:surface==='post'?Math.sign(at.y-34)*3.4:f.vy*.6,vz:surface==='bar'?-6:1.7,
        }};
        return;
    }
    if (inside && !goal && keeper) {
        const t = segmentDistance(keeper.a,prev,at).t;
        z.visualAt = hit?.ball??{x:prev.x+(at.x-prev.x)*t, y:prev.y+(at.y-prev.y)*t};
        // End the dive within arm's reach of the actual contact.
        if(hit){keeper.a.x=hit.keeper.x;keeper.a.y=hit.keeper.y}
        const dive = hit?0:Math.max(0, 1 - 1.1 / (travel || 1));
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
        const power=Math.hypot(f.vx,f.vy);
        const stretch=travel/Math.max(.1,reach);
        const handling=attr(keeper,'concentracao')*.55+skill*.45;
        const rushed=f.age<.58||all.some(o=>o.a.side!==opp && d(o.a,keeper.a)<2.2);
        // Uma defesa esticada ou acima do ombro deixa menos superfície de encaixe.
        const highOrWide=c((height-1.25)*8+Math.max(0,stretch-.3)*10,0,12);
        const holdChance=c(92-highOrWide-(rushed?13:0)-Math.max(0,power-11)*2.35-stretch*45+(handling-12)*2.2-(s.matchConditions?.wet?10:0),7,95);
        const catchRoll=rollD100(rng);
        recordAudit(s,z,opp,'save','Encaixe após defesa',at,{actorId:keeper.p.id,trace:probabilityTrace(holdChance,[]),outcome:catchRoll<=holdChance?'encaixe':'espalma'},catchRoll);
        if(catchRoll>holdChance){
            z.secondTouchBan=undefined;
            // Direção medida no contato. Uma diagonal pode cruzar o centro da
            // baliza entre a luva e a projeção do chute na linha.
            const outward=Math.sign(z.visualAt.y-34)||Math.sign(f.vy)||1;
            // A reação curta dificulta o encaixe. Um chute no corpo ainda
            // pode voltar à área, mesmo em uma defesa a curta distância.
            const wide=stretch>.36||Math.abs(z.visualAt.y-34)>1.15||Math.abs(f.vy)>6||(rushed&&travel>.55);
            contactsLog(z).dives++;
            z.impact.kind='rebound';
            keeper.a.intervention!.result='loose';
            const origin={x:c(z.visualAt.x,.15,104.85),y:z.visualAt.y};
            // Parry across the line only if the deflection clears the near post.
            const depth=Math.abs(origin.x-(opp==='home'?0:105));
            const clearance=Math.max(.3,3.9-Math.abs(origin.y-34));
            const backwards=Math.min(Math.max(2,power*.34),12*depth/clearance);
            z.ball={...origin,carrier:null,restart:null,restartSide:opp,wait:0,
                flight:{kind:'loose',beyondAtKick:f.beyondAtKick,lastContact:'save',rebound:true,side:opp,from:keeper.p.id,target:null,origin,
                  vx:dir(opp)*(wide?-backwards:c(power*.24,2,7)),
                  vy:outward*(wide?12:5+handling*.18),vz:1.1,z:height,age:0,offside:false}};
            z.lastPass=null;
            s.phaseLabel=wide?'Goleiro desvia para o lado':'Rebote na área';
        }
        else {
            gain(s,z,keeper);
            z.ball.inHands=true;
            s.phaseLabel='Goleiro segura a bola';
        }
    }
    else
        restart(s, z, 'goal_kick', opp, { x: side === 'home' ? 99.5 : 5.5, y: 34 });
}
function flagOffside(s: LiveMatchState, z: SpatialState, q: Context, cause='Participação no lance') {
    rate(s, q, 'offside');
    restart(s, z, 'indirect', other(q.a.side), { x: q.a.x, y: q.a.y });
    stats(s,q.a.side).offsides=(stats(s,q.a.side).offsides??0)+1;
    event(s, 'buildup', q.a.side, q.p, 'Impedimento', q.a);
    recordAudit(s,z,q.a.side,'offside','Impedimento',q.a,{actorId:q.p.id,outcome:'impedimento',rule:cause+' · posição no toque do companheiro.'});
}
function secondTouch(s:LiveMatchState,z:SpatialState,q:Context,all:Context[]){
    const snapshot=z.pendingPenalty;
    if(snapshot&&z.ball.flight?.kind!=='shot'){
        if(z.time-snapshot.time<=3&&snapshot.check.early.length){
            const move=(o:Context)=>({id:o.p.id,side:o.a.side,at:o.a});
            if(reviewPenalty(s,z,all,reboundDecision(snapshot.check,move(q),all.map(move))))return true;
        }
        z.pendingPenalty=undefined;
    }
    if(q.p.id!==z.secondTouchBan)return false;
    recordAudit(s,z,q.a.side,'restart','Dois toques na cobrança',q.a,{actorId:q.p.id,outcome:'indireta',rule:'Cobrador voltou a tocar antes de outro jogador.'});
    restart(s,z,'indirect',other(q.a.side),{x:q.a.x,y:q.a.y});
    return true;
}
function advanceFlight(s: LiveMatchState, z: SpatialState, all: Context[], rng: () => number) {
    const b = z.ball, f = b.flight;
    if (!f)
        return;
    const prev = { x: b.x, y: b.y };
    const oldZ = f.z, oldVz=f.vz;
    const flyingCross=f.kind==='cross'&&oldZ>0;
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
    // Não comprimir o último segmento do voo até o alvo. A bola pode
    // cruzar a cabeça do atacante e tocar o chão no mesmo passo de 250 ms.
    if (reachesTarget && f.destination && !flyingCross) {
        b.x = f.destination.x;
        b.y = f.destination.y;
    }
    const end = { x: b.x, y: b.y };
    let boundaryT = 1;
    let boundary: 'goal' | 'touch' | null = null;
    for (const [axis, lo, hi] of [['x', -.11, 105.11], ['y', -.11, 68.11]] as const) {
        const delta = end[axis] - prev[axis];
        if (delta !== 0 && (end[axis] < lo || end[axis] > hi)) {
            const t = ((end[axis] < lo ? lo : hi) - prev[axis]) / delta;
            if (t <= boundaryT) {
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
        const dt=STEP*boundaryT;
        const endZ = flyingCross?Math.max(0,oldZ+oldVz*dt-4.9*dt*dt):oldZ+(f.z-oldZ)*boundaryT;
        if ((f.kind === 'cross'||f.thrown) && oldZ > reach && endZ < reach) {
            const enter=flyingCross?(oldVz+Math.sqrt(oldVz**2+19.6*(oldZ-reach)))/(9.8*dt):(oldZ-reach)/(oldZ-endZ);
            t = Math.max(t,enter);
            dist = Math.hypot(q.a.x-prev.x-(limited.x-prev.x)*t, q.a.y-prev.y-(limited.y-prev.y)*t);
        }
        const height = flyingCross?Math.max(0,oldZ+oldVz*dt*t-4.9*(dt*t)**2):oldZ+(endZ-oldZ)*t;
        // A named receiver still has to reach the ball within this step.
        const reachPass=1.18+Math.min(.65,d(q.a,q.previous)*.48)+attr(q,'primeiroToque')*.019;
        const trackingBack=q.a.side!==f.side&&q.slot.macroHint!=='GOL'&&aimedPass&&insideOwnBox(q.a,q.a.side);
        const highBall=f.kind==='cross' && height>.7 && q.slot.macroHint!=='GOL';
        const radius = highBall?aerialReach(attr(q,'impulsao'),attr(q,'cabeceio'),Math.hypot(q.a.vx,q.a.vy),height):
            q.p.id === f.target ? (f.precise ? reachPass : Math.min(reachPass,1.38))
            : q.slot.macroHint === 'GOL' ? 1.55 : trackingBack?Math.min(1.30,.956+attr(q,'antecipacao')*.019):f.kind==='pass' && f.precise ? .7 : .95;
        return {q,t,dist,height,radius,reach,reachable:dist < radius && height <= reach + 1e-6};
    }).filter(v=>v.reachable).sort((a,b)=>a.t-b.t || a.dist-b.dist);
    // A disputa só pode trocar a prioridade entre atletas que alcançam a
    // mesma bola no mesmo instante. A bola continua a obedecer ao trajeto.
    if(f.kind==='cross'&&contacts.length>1&&contacts[0].height>.7){
        const first=contacts[0];
        let best=0,advantage=-Infinity;
        for(let i=0;i<contacts.length;i++){
            const v=contacts[i],q=v.q;
            if((v.t-first.t)*STEP*boundaryT>.07||v.height<.7||d(q.a,first.q.a)>2.2)continue;
            const keeper=q.slot.macroHint==='GOL'&&insideOwnBox(q.a,q.a.side);
            const value=aerialPriority(v.height,v.reach,v.dist,Math.hypot(q.a.vx,q.a.vy),
                attr(q,keeper?'alcance':'cabeceio'),attr(q,'antecipacao'),keeper)-(v.t-first.t)*.85;
            if(value>advantage){advantage=value;best=i;}
        }
        if(best>0)contacts.unshift(...contacts.splice(best,1));
    }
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
            const spot={x:prev.x+(limited.x-prev.x)*contact.t,y:prev.y+(limited.y-prev.y)*contact.t};
            if(extendedArm(contact.height,contact.dist,q.a.vy,spot.y-q.a.y)){
                const pen=inPenaltyArea(spot,q.a.side);
                const detail='Toque de braço aberto de '+short(q.p)+(pen?' na área':' fora da área');
                stats(s,q.a.side).fouls++;
                contactReport(z).arm++;
                rate(s,q,pen?'penalty':'foul');
                z.telemetry.shots.push({...norm(f.origin),finishType:f.finishType,side:f.side,xg:f.xg??0,goal:false,outcome:'block'});
                event(s,'buildup',q.a.side,q.p,detail,spot);
                if(pen&&s.rules?.videoReview!==false){
                    counts(z).reviews++;
                    event(s,'buildup',f.side,undefined,'VAR · '+detail,spot,undefined,{
                        incident:{kind:'foul',tick:Math.round(z.time/STEP),detail},reason:detail});
                }
                recordAudit(s,z,q.a.side,'foul',detail,spot,{actorId:q.p.id,outcome:pen?'pênalti':'tiro livre',rule:'Braço aberto além do tronco na trajetória do chute.'});
                restart(s,z,pen?'penalty':'free_kick',f.side,spot);
                return;
            }
            z.telemetry[f.side].blocked++;
            contactsLog(z).blocks++;
            cornerTouch(s,q.a.side);
            z.secondTouchBan=undefined;
            // Guardar o rumo anterior ao bloqueio enquanto a bola continuar solta.
            const before=goalProjection(prev,{vx:(end.x-prev.x)/STEP,vy:(end.y-prev.y)/STEP,
                vz:oldZ>0||f.z>0?f.vz+9.8*STEP:0,z:oldZ},f.side);
            f.redirected={side:f.side,shooter:f.from,onTarget:!!before&&goalContact(before.y,before.height)==='inside',
                assist:z.lastPass?.to===f.from&&z.lastPass.side===f.side&&z.time-z.lastPass.time<10?z.lastPass.from:undefined};
            f.lastContact='block';
            f.fromRestart=undefined;
            z.telemetry.shots.push({ ...norm(f.origin), finishType:f.finishType, side: f.side, xg: f.xg ?? 0, goal: false,outcome:'block' });
            rate(s, q, 'block');
            recordAudit(s,z,f.side,'shot','Finalização bloqueada',limited,{actorId:f.from,targetId:q.p.id,outcome:'bloqueado'});
            const deflection=blockContact(prev,limited,q.a,{x:f.vx,y:f.vy},contact.radius);
            b.x=deflection.x;
            b.y=deflection.y;
            f.destination = undefined;
            f.kind = 'loose';
            f.side = q.a.side;
            f.from = q.p.id;
            f.target = null;
            f.offside = false;
            f.rebound = true;
            f.age = 0;
            f.vx=deflection.vx;
            f.vy=deflection.vy;
            // O corte mantém a altura do contato e absorve parte da velocidade vertical.
            f.z = Math.max(0,oldZ+(f.z-oldZ)*contact.t*boundaryT);
            f.vz *= .45;
            z.lastPass = null;
            s.phaseLabel = 'Chute bloqueado';
            return;
        }
        if (f.beyondAtKick?.includes(q.p.id) || (q.p.id === f.target && f.offside)) {
            flagOffside(s, z, q);
            return;
        }
        const own=q.a.side===f.side;
        // Uma defesa após desvio de companheiro não é recuo deliberado.
        if(f.redirected && own && q.slot.macroHint==='GOL' && insideOwnBox(q.a,q.a.side)){
            const hit=keeperContact(prev,limited,q.previous,q.a);
            if(!hit || oldZ+(f.z-oldZ)*hit.t*boundaryT>2.1)continue;
            const projection=goalProjection(prev,{...f,z:oldZ},f.redirected.side);
            const shot=z.telemetry.shots.at(-1);
            if(f.redirected.onTarget && projection && goalContact(projection.y,projection.height)==='inside'
                && shot?.outcome==='block' && shot.side===f.redirected.side){
                shot.outcome='save';shot.keeperId=q.p.id;
                stats(s,shot.side).shotsOnTarget++;
                const actor=all.find(o=>o.p.id===f.redirected?.shooter);
                if(actor)rate(s,actor,'target');
                rate(s,q,'save');
                event(s,'save',q.a.side,q.p,short(q.p)+' defende após o desvio',hit.ball);
            }
            gain(s,z,q);
            b.inHands=true;
            b.x=hit.ball.x;b.y=hit.ball.y;
            q.a.x=hit.keeper.x;q.a.y=hit.keeper.y;
            q.a.intervention={kind:'save',result:'control',at:hit.ball,time:z.time};
            z.lastPass=null;
            s.phaseLabel=short(q.p)+' recolhe o desvio';
            recordAudit(s,z,q.a.side,'interception',s.phaseLabel,hit.ball,{actorId:q.p.id,outcome:'controle depois do bloqueio'});
            return;
        }
        if(!own&&f.kind==='cross'&&!f.fromRestart&&f.age<=.5&&q.slot.macroHint!=='GOL'){
            const at={x:prev.x+(limited.x-prev.x)*contact.t,y:prev.y+(limited.y-prev.y)*contact.t};
            const sign=dir(q.a.side);
            const deflection=d(f.origin,at)<=4.2&&crossBlock(speed,f.vx*sign,f.vy,q.a.vx*sign,at.y-34,contact.height,contact.dist);
            if(deflection){
                z.secondTouchBan=undefined;
                cornerTouch(s,q.a.side);
                contactReport(z).crossBlocks++;
                b.x=at.x;b.y=at.y;
                b.flight={kind:'loose',side:q.a.side,from:q.p.id,target:null,origin:at,beyondAtKick:f.beyondAtKick,
                    lastContact:'cross',vx:sign*deflection.forward,vy:deflection.lateral,vz:deflection.rise,
                    z:contact.height,age:0,offside:false,rebound:true};
                q.a.intervention={kind:'standing',result:'loose',at,time:z.time};
                z.lastPass=null;
                s.phaseLabel=short(q.p)+' trava o cruzamento';
                recordAudit(s,z,q.a.side,'interception',s.phaseLabel,at,{actorId:q.p.id,targetId:f.from,outcome:'desvio de cruzamento'});
                return;
            }
        }
        const safePass=f.kind==='pass' && f.precise && local(f.origin,f.side).x<=50;
        if (!own && f.kind==='pass') {
            if(f.checked?.includes(q.p.id)) continue;
            (f.checked??=[]).push(q.p.id);
        }
        // Quando os dois saltam ao mesmo tempo é uma disputa. Um cruzamento
        // livre continua com a probabilidade normal de recepção.
        const rival=f.kind==='cross'&&contact.height>.7?contacts.find(v=>v.q.a.side!==q.a.side
            && Math.abs(v.t-contact.t)*STEP<=.08 && d(v.q.a,q.a)<2.1)?.q:undefined;
        const jump=(v:Context)=>attr(v,'impulsao')+attr(v,'cabeceio')+attr(v,'forca')*.5;
        const claim=!own&&f.kind==='cross'&&q.slot.macroHint==='GOL'&&insideOwnBox(q.a,q.a.side);
        const base=claim?72:rival?66:own ? (f.precise && q.p.id===f.target ? (safePass?111:f.simple?105:101) : 94)
            : (safePass?23:f.kind==='pass'&&f.precise?31:45);
        const receptionBonus=own && aimedPass && !f.throwIn && f.target===q.p.id ? 2*linkBonus(s,f.side,f.from,q.p.id) : 0;
        const relationship=own&&aimedPass&&q.p.id===f.target&&speed>12
            ? s.relationships?.[[f.from,q.p.id].sort().join('|')]??0:0;
        const receptionTrace = probabilityTrace(base, [
            ...(claim?[{label:'Saída pelo alto do goleiro',deltaPct:(attr(q,'alcance')-12)*1.4+(attr(q,'concentracao')-12)-contact.dist*6}]:[]),
            ...(rival&&q.slot.macroHint!=='GOL'?[{label:'Salto disputado no cruzamento',
              deltaPct:c((jump(q)-jump(rival))*.75,-12,12)}]:[]),
            ...(relationship?[{label:'Comunicação da dupla em passe veloz',deltaPct:relationship*.24}]:[]),
            ...linkModifier(receptionBonus),
            {label:'Antecipação base',deltaPct:(q.p.attributes.antecipacao-12)*1.3}, ...attrMods(q,'antecipacao',1.3,'Antecipação'),
            {label:'Cobertura em transição',deltaPct:!own && z.time-z.lastChange<=5?MATCH_PREP_DRILLS[(q.a.side==='home'?s.matchPrep?.homeDrill:s.matchPrep?.awayDrill)??'nenhum'].defenseBonusPct:0},
            {label:'Controle / marcação base',deltaPct:((own ? (q.p.attributes.primeiroToque ?? q.p.attributes.drible) : q.p.attributes.marcacao)-12)*.65}, ...attrMods(q,own?'primeiroToque':'marcacao',.65,'Primeiro toque / marcação'),
            {label:'Passe / desarme base',deltaPct:(q.p.attributes[own?'passe':'desarme']-12)*.45}, ...attrMods(q,own?'passe':'desarme',.45,'Passe / desarme'),
            {label:'Velocidade da bola',deltaPct:-speed*(f.simple && f.precise ? .12 : .32) - (own ? Math.max(0,speed-20)*(2.65-attr(q,'primeiroToque')*.07) : 0)}, {label:'Bola aérea',deltaPct:f.z>0?-8:0},
        ], own?30:18, 99);
        const prob = receptionTrace.finalPct;
        const roll = rollD100(rng);
        const boxContact=!own && aimedPass && insideOwnBox(q.a,q.a.side) && q.slot.macroHint!=='GOL'
            && speed>7 && (Math.abs(q.a.y-34)>3.65 || f.kind==='cross' ||
                (q.a.vx*dir(q.a.side)<-3.8 && contact.dist>.98));
        if(boxContact)contactsLog(z)[f.kind==='cross'?'boxCross':'boxPass']++;
        const stretching=contact.dist>.65||q.a.vx*dir(q.a.side)<-2.3;
        const chased=boxContact&&all.some(o=>o.a.side!==q.a.side&&d(o.a,q.a)<4.6);
        const crowded=boxContact&&(f.kind==='cross'||chased||stretching);
        if(crowded&&Math.abs(roll-prob)<(stretching||f.kind==='cross'?46:26)){
            z.secondTouchBan=undefined;
            cornerTouch(s,q.a.side);
            contactsLog(z).hurried++;
            const at={x:prev.x+(limited.x-prev.x)*contact.t,y:prev.y+(limited.y-prev.y)*contact.t};
            const outward=at.y<34?-1:1;
            const forward=f.vx*dir(q.a.side);
            // A defender tracking back can only steer a fast pass away from the goalmouth.
            const retreat=q.a.vx*dir(q.a.side);
            const depth=Math.abs(at.x-(q.a.side==='home'?0:105));
            // Um zagueiro de frente para a bola pode atacar o cruzamento.
            // Na sobra, se teve tempo para se posicionar, também consegue afastar para a lateral.
            const positioned=canSteerClearance(retreat,contact.dist,prob-roll);
            const glance=z.origin?.kind==='corner'?undefined:glancingClearance({
                speed,depth,offset:at.y-34,forward,retreat,gap:contact.dist,height:contact.height,
                pressure:chased,cross:f.kind==='cross',margin:prob-roll
            });
            if(glance)contactReport(z).glances++;
            const canClear=(!glance&&positioned)||(z.origin?.kind==='corner'&&retreat>=-2.3&&
              (contact.height>1.05||contact.dist<.85||!chased));
            const exit=z.origin?.kind==='corner'&&activeCorner(s)?.observed==='curto'?
                cutbackExit(f.origin,at,dir(q.a.side),contact.dist,retreat):undefined;
            const clearBack=!canClear&&exit===undefined&&depth<15&&(retreat<-.4||chased||stretching);
            const normal=canClear?c(speed*.47+attr(q,contact.height>1?'cabeceio':'forca')*.36,8,17):exit!==undefined?speed*exit:clearBack?-c(speed*.59-retreat*.65+attr(q,'forca')*.22,6,16)
              :c(retreat+Math.min(0,forward)*.64,-14,2);
            b.x=at.x;b.y=at.y;
            b.flight={kind:'loose',side:q.a.side,from:q.p.id,target:null,origin:at,beyondAtKick:canClear?undefined:f.beyondAtKick,
              lastContact:f.kind==='cross'?'cross':'clearance',
              vx:dir(q.a.side)*(glance?.normal??Math.max(normal,-depth*speed*.48/Math.max(.2,4-Math.abs(at.y-34)))),
              vy:outward*(glance?.lateral??speed*(canClear?.64:.48)),
              vz:glance?.rise??(canClear?5.3:3.7),z:contact.height,age:0,offside:false,rebound:true};
            q.a.intervention={kind:'standing',result:'loose',at,time:z.time};
            s.phaseLabel=short(q.p)+(canClear?' afasta para o lado':' corta de raspão');z.lastPass=null;
            recordAudit(s,z,q.a.side,'interception',s.phaseLabel,at,{actorId:q.p.id,trace:receptionTrace,outcome:canClear?'corte':glance?'corte sem apoio':'desvio'},roll);
            return;
        }
        if (roll > prob && speed > 2) {
            // A missed interception normally leaves the ball untouched. A
            // glancing contact near the line changes direction and last touch.
            if (!own && aimedPass && roll-prob<=10 && contact.dist<.9 &&
                oldZ+(f.z-oldZ)*contact.t<.6 && Math.abs(q.a.y-34)>16 && q.slot.macroHint!=='GOL') {
                z.secondTouchBan=undefined;
                cornerTouch(s,q.a.side);
                b.x=prev.x+(limited.x-prev.x)*contact.t;
                b.y=prev.y+(limited.y-prev.y)*contact.t;
                const at={x:b.x,y:b.y};
                q.a.intervention={kind:'standing',result:'loose',at,time:z.time};
                b.flight={kind:'loose',side:q.a.side,from:q.p.id,target:null,origin:at,beyondAtKick:f.beyondAtKick,
                    lastContact:f.kind==='cross'?'cross':'clearance',vx:f.vx*.36,vy:(b.y<34?-1:1)*speed*.78,vz:1.2,z:0,age:0,offside:false};
                z.lastPass=null;
                s.phaseLabel=short(q.p)+' desvia a bola';
                recordAudit(s,z,q.a.side,'interception',s.phaseLabel,at,{actorId:q.p.id,trace:receptionTrace,outcome:'desvio'},roll);
                return;
            }
            recordAudit(s,z,q.a.side,own?'pass':'interception',short(q.p)+(own?': recepção':': interceptação'),prev,{actorId:q.p.id,targetId:f.from,trace:receptionTrace,outcome:'falhou'},roll);
            if (own && q.p.id === f.target) {
                if(secondTouch(s,z,q,all))return;
                z.secondTouchBan=undefined;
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
        if(secondTouch(s,z,q,all))return;
        recordAudit(s,z,q.a.side,own?'pass':'interception',short(q.p)+(own?': recepção':': interceptação'),prev,{actorId:q.p.id,targetId:f.from,trace:receptionTrace,outcome:own?'recebido':'interceptado',rule:speed<=2?'Bola lenta: controle mesmo se o dado falhar.':undefined},roll);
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
            if(!f.throwIn && (f.kind==='pass'||f.kind==='cross')){
                const m=z.telemetry[f.side],from=local(f.origin,f.side),arrive=local(q.a,f.side);
                if(f.shortExit)m.shortExitsCompleted++;
                if(from.x<66.67&&arrive.x>=66.67)m.entries++;
                if(f.switchAttempt&&Math.abs(f.origin.y-q.a.y)>=27&&(f.origin.y-34)*(q.a.y-34)<0 &&
                   !all.some(o=>o.a.side!==f.side&&d(o.a,q.a)<3)){
                    m.switches++;markPlay(s,f.side,'switch',f.from,f.origin,q.a);
                }
            }
            z.lastPass = { routine:f.routine,from: f.from, to: q.p.id, side: f.side, time: z.time, aerialHeight:f.kind==='cross'?contact.height:undefined };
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
        const aerial=own && f.kind==='cross' && (z.lastPass?.aerialHeight??0)>=.4;
        // A bola ainda está no alto no ponto de contato. O domínio no pé
        // só ocorre se o vencedor da disputa optar por controlar.
        if(aerial&&contact.height>=1.3&&q.slot.macroHint!=='GOL'&&!recovering(q.a,z.time)){
            const point={x:prev.x+(limited.x-prev.x)*contact.t,y:prev.y+(limited.y-prev.y)*contact.t};
            const view=readFinish(q,point,all);
            const range=10+(attr(q,'cabeceio')+attr(q,'impulsao'))*.16;
            if(insideArea(point,other(q.a.side))&&view.lanes>0&&view.distance<=range&&
               (view.clear||view.distance<=8)&&view.keeperGap>.92){
                q.a.intervention=undefined;
                b.x=point.x;b.y=point.y;
                shoot(s,z,q,all,rng,false,false,view);
                return;
            }
        }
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
        const height=oldZ+(f.z-oldZ)*boundaryT;
        const redirect=f.redirected?.side===other(defending)&&f.redirected.onTarget?f.redirected:undefined;
        const ownGoal=f.side===defending&&!redirect;
        const allowed=ownGoal?!f.fromRestart&&!f.throwIn:!f.throwIn&&!f.thrown&&f.fromRestart!=='indirect';
        if(allowed&&goalContact(limited.y,height)==='inside'){
            const attack=other(defending);
            if(f.redirected&&f.redirected.side===attack&&screenedKeeper(s,z,f,all,attack,
                all.find(q=>q.a.side===defending&&q.slot.macroHint==='GOL'),limited))return;
            const scorer=redirect?.shooter??f.from;
            const toucher=players(s,redirect?.side??f.side).find(p=>p.id===scorer);
            if(redirect){
                const shot=z.telemetry.shots.at(-1);
                if(shot?.outcome==='block'&&shot.side===attack){shot.outcome='goal';shot.goal=true;}
                stats(s,attack).shotsOnTarget++;
                const actor=all.find(o=>o.p.id===scorer);
                const provider=all.find(o=>o.p.id===redirect.assist);
                if(actor){rate(s,actor,'target');rate(s,actor,'goal');}
                if(provider)rate(s,provider,'assist');
            }
            for(const defender of all.filter(o=>o.a.side===defending)){
                rate(s,defender,'conceded');
                if(f.redirected&&defender.p.id===f.from)rate(s,defender,'failedBlock');
            }
            const name=toucher?.name??'Jogador';
            const description=ownGoal?'Gol contra de '+name:'Gol de '+name+(redirect?' após desvio':'');
            const corner=activeCorner(s);
            if(corner&&corner.side===attack&&z.origin?.kind==='corner')corner.goal=true;
            counts(z).goals++;
            if(attack==='home')s.homeGoals++;else s.awayGoals++;
            // An own goal has no scorer for the attacking team. A ricochet is not a second shot.
            event(s,'goal',attack,ownGoal?undefined:toucher,description,limited,redirect?.assist,{
                finishType:redirect?f.finishType:ownGoal?'gol contra':f.fromRestart==='corner'?'gol olímpico':f.kind==='cross'?'cruzamento direto':'desvio',
                ownGoalBy:ownGoal?f.from:undefined,reason:f.lastContact??f.kind,scoreAfter:{home:s.homeGoals,away:s.awayGoals},
                origin:z.origin?.side===attack?z.origin.kind:undefined
            });
            recordAudit(s,z,attack,'goal',description,limited,{actorId:scorer,outcome:ownGoal?'contra':'gol',rule:redirect?'Chute já ia ao gol antes do desvio.':'Último toque e cruzamento integral da linha.'});
            z.visualAt={...limited};
            z.impact={kind:'net',height,shooter:scorer,power:speed,bigChance:false};
            s.activeBanner={id:++z.seq,kind:'goal',title:ownGoal?'GOL CONTRA':'GOL',subtitle:name,accentColor:attack==='home'?s.homeColor:s.awayColor};
            restart(s,z,'kickoff',defending,{x:52.5,y:34});
            return;
        }
        if (f.side === defending) {
            awardCorner(s,other(defending),f.lastContact??'other',f.from);
            recordAudit(s,z,defending,'restart','Último toque antes do escanteio',limited,
                {actorId:f.from,outcome:'escanteio',rule:'Bola inteira fora após '+(f.lastContact??'toque da defesa')+'.'});
            restart(s, z, 'corner', other(defending), { x: limited.x < 52.5 ? .25 : 104.75, y: limited.y < 34 ? .25 : 67.75 });
        }
        else
            restart(s, z, 'goal_kick', defending, { x: defending === 'home' ? 5.5 : 99.5, y: 34 });
        return;
    }
    // A receiver can take the last step toward a ball arriving in space. Rivals contest the same point.
    if (aimedPass && f.z === 0 && !f.landedAt && (reachesTarget || speed < .5)) {
        if(flyingCross){
            // Sem contato, a bola conserva a velocidade horizontal ao quicar.
            f.destination=undefined;
            f.vx*=.72; f.vy*=.72;
            return;
        }
        if(!f.precise && speed>1 && !f.throwIn){
            f.destination=undefined;
            f.vx*=.72; f.vy*=.72;
            return;
        }
        f.landedAt = f.age;
        f.vx = f.vy = 0;
        f.destination = { x: b.x, y: b.y };
        return;
    }
    if (f.z === 0 && (aimedPass ? f.landedAt !== undefined && f.age - f.landedAt >= (f.precise ? .75 : .35) : Math.hypot(f.vx, f.vy) < .5)) {
        if (f.kind === 'shot') z.telemetry.shots.push({ ...norm(f.origin), finishType:f.finishType, side: f.side, xg: f.xg ?? 0, goal: false });
        if (f.kind === 'pass' || f.kind === 'cross') {
            const passer = all.find(v => v.p.id === f.from);
            if (passer) rate(s, passer, 'badPass');
            recordAudit(s, z, f.side, 'pass', 'Passe sem domínio', b, { actorId: f.from, targetId: f.target ?? undefined, outcome: 'bola solta na chegada' });
        }
        z.backPassBan=(f.throwIn||f.kind==='pass'&&!f.thrown)?f.side:undefined;
        z.looseOffside = f.beyondAtKick ?? (f.offside ? f.target ?? undefined : undefined);
        b.flight = null;
    }
}
function recovering(a:Agent, time:number) {
    return (a.recoverUntil??0)>time || (a.intervention?.kind==='slide' && time-a.intervention.time < .75);
}

function stopBreakaway(s:LiveMatchState,z:SpatialState,q:Context,all:Context[],from:V) {
    const b=z.ball, side=other(q.a.side);
    if (!inPenaltyArea(b,side)) return false;
    const g=all.find(o=>o.a.side===side && o.slot.macroHint==='GOL');
    if (!g) return false;
    const hit=keeperContact(from,b,g.previous,g.a);
    if (!hit || !inPenaltyArea(hit.ball,side)) return false;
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
    const defenders = all.filter(o => o.a.side !== q.a.side && (o.slot.macroHint !== 'GOL'||!inPenaltyArea(b,o.a.side)) && !recovering(o.a,z.time)
        && (o.p.id===pending?.defender || d(o.a,b)<2.3))
        .sort((a,bq)=>Number(bq.p.id===pending?.defender)-Number(a.p.id===pending?.defender) || d(a.a,b)-d(bq.a,b)).slice(0, 3);
    if (!defenders.length)
        return false;
    // Em dupla, o advertido protege a linha e o parceiro próximo assume
    // o contato. Uma disputa que já começou precisa chegar ao desfecho.
    if(!pending&&z.yellow[defenders[0].p.id]){
        const first=defenders[0], gap=d(first.a,b);
        const near=local(b,first.a.side).x<24&&Math.abs(b.y-34)<14;
        const extra=bookingDistance(z,first,near);
        const support=defenders.findIndex((v,i)=>i>0&&!z.yellow[v.p.id]&&d(v.a,b)<=gap+.55);
        const beaten=(first.a.x-q.a.x)*dir(q.a.side)<-.25;
        if(containInstead(gap,beaten,support>0,near,extra)){
            if(support<=0)return false;
            [defenders[0],defenders[support]]=[defenders[support],first];
        }
    }
    const def = defenders[0], op = def.t.outOfPossession;
    const intensity = op.pressingIntensity === 'extrema' ? .88 : op.pressingIntensity === 'alta' ? .65 : op.pressingIntensity === 'menor' ? .25 : .46;
    const insideBlock=local(b,def.a.side).x<=blockLimit(def.t)||d(def.a,b)<1.1;
    const defDrill = MATCH_PREP_DRILLS[(def.a.side === 'home' ? s.matchPrep?.homeDrill : s.matchPrep?.awayDrill) ?? 'nenhum'];
    // Uma disputa já iniciada ainda precisa resolver o contato, mesmo se a bola escapou.
    // O atacante que já chegou ao domínio pode contestar a saída. Se ainda
    // estiver longe, o defensor conserva o tempo necessário para o passe.
    const firstPress=local(b,q.a.side).x<34 && def.slot.macroHint==='ATA';
    if (!pending && z.hold < .75 && (d(def.a,b)>1.2 || local(b,q.a.side).x<34&&!firstPress))return false;
    const pressBase = intensity * STEP * 1.89 * 100 * (insideBlock ? 1 : .52);
    const inArea = local(b,def.a.side).x < 20 && Math.abs(b.y - 34) <= 24;
    const pressure = pressBase * (inArea && def.a.marking === q.p.id ? 1.16 : 1);
    const determination = pressure * (.85 + def.p.attributes.determinacao * .0125);
    // Avisado, o defensor passa a fechar o caminho em vez de dar o bote em
    // toda aproximação. A urgência da área e ordens de risco mudam a decisão.
    const warned=!!z.yellow[def.p.id];
    const hardOrder=op.tackling==='duro'||def.slot.individualInstruction==='marcar_forte';
    const restraint=warned?c((inArea?.64:.34)+(hardOrder?.32:0)+(12-attr(def,'decisoes'))*.022,.2,.96):1;
    const exposed=!inArea&&z.hold<=1?exposedPress(d(q.a,b),d(def.a,b),attr(def,'antecipacao')):0;
    const commitment=determination*restraint*(1+exposed);
    const pressChance = commitment * (s.pressEffect && s.pressEffectSide === def.a.side ? s.pressEffect.pressMult : 1);
    if (!pending) {
        const pressRoll = rng();
        if(s.auditEntries)recordAudit(s,z,def.a.side,'duel','Tentativa de iniciar desarme',b,{actorId:def.p.id,targetId:q.p.id,trace:traceStages(pressBase,[{label:'Pressão do marcador na área',value:pressure},{label:'Determinação',value:determination},{label:'Contenção do amarelado',value:determination*restraint},{label:'Bola exposta no domínio',value:commitment},{label:'Efeito de coletiva',value:pressChance}]),outcome:pressRoll*100<=pressChance?'duelo iniciado':'não iniciou',rule:'Sorteio contínuo em %.'},pressRoll*100);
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
    z.telemetry[q.a.side].duels++;
    z.telemetry[def.a.side].duels++;
    const atk = (attr(q,'drible') + attr(q,'forca') * .50 + attr(q,'equilibrio') * .20 + attr(q,'decisoes') * .6);
    const power = defenders.reduce((a, o, i) => a + (attr(o,'desarme') + attr(o,'antecipacao') * .6 + attr(o,'forca') * .5 + attr(o,'marcacao')*.2) * (i === 0 ? 1 : i === 1 ? .4 : .22), 0);
    const tackling = op.tackling === 'duro' ? 1.12 : op.tackling === 'cauteloso' ? .88 : 1;
    const defensiveLoc=local(b,def.a.side),force=def.t.forceYellowIds?.includes(def.p.id)&&disciplinary(def.p,s.competition).yellow===2&&!(z.yellow[def.p.id])&&defensiveLoc.x>30&&defensiveLoc.x<75;
    const closingSpeed=Math.hypot(q.a.vx-def.a.vx,q.a.vy-def.a.vy);
    const late = z.hold <= .75 && defensiveLoc.x > 17;
    const foulSteps=[{label:'Bote no primeiro toque',deltaPct:late?firstTouchRisk(closingSpeed,gap,!!pending,sliding):0},{label:'Forçar amarelo em zona segura',deltaPct:force?20:0},{label:'Função de desarme',deltaPct:['cb_stopper','dm_destroyer'].includes(def.slot.roleId)?2:0},{label:'Grito do banco',deltaPct:s.bench?.[def.a.side]?.shout==='Pilhar o time'&&benchEffect(s,def.a.side)>0?3:s.bench?.[def.a.side]?.shout==='Acalmar'&&benchEffect(s,def.a.side)>0?-3:0},{label:'Instrução de desarme',deltaPct:op.tackling==='duro'?10:op.tackling==='cauteloso'?-3:0},{label:'Marcação forte',deltaPct:def.slot.individualInstruction==='marcar_forte'?4:0},{label:'Agressividade',deltaPct:(def.p.attributes.agressividade-12)*.5},{label:'Temperamento',deltaPct:(10-def.p.hidden.temperamento)*.28},{label:'Energia do marcador',deltaPct:(100-def.stam)*.025},{label:'Buscar bola parada',deltaPct:q.t.inPossession.playForSetPieces&&d(q.a,b)<1.4?2:0}];
    if (sliding) foulSteps.push({label:'Carrinho em velocidade',deltaPct:3});
    if (!touch) foulSteps.push({label:'Carrinho atrasado',deltaPct:20});
    const attacking = local(b,q.a.side);
    const {spot,pen:penaltyArea,disputed}=foulLocation(b,q.a,def.a.side,!!touch);
    if (!penaltyArea && (pending || sliding || op.tackling==='duro') && freeKickPlan(b,dir(q.a.side))!=='simple')
        foulSteps.push({label:'Entrada forte ou atrasada perto da área',deltaPct:2});
    if (penaltyArea && !sliding) foulSteps.push({label:'Contenção dentro da área',deltaPct:-5.1});
    const sample=contactsLog(z);
    sample.challenges++;
    if(late)sample.late++;
    if(penaltyArea)sample.inBox++;
    const stride=penaltyArea||sliding||!touch?0:strideContact(def.previous,q.a,b,def.a,attr(def,'desarme'));
    if(!penaltyArea){
        if(stride>0)foulSteps.push({label:'Bote atravessa a passada ou exige esticar a perna',deltaPct:stride});
        foulSteps.push({label:'Velocidade relativa no bote',deltaPct:c(closingSpeed*1.75,0,13)});
        if(pending)foulSteps.push({label:'Bote após mudança de direção',deltaPct:5});
    }
    // Depois do primeiro amarelo o marcador prefere cercar, salvo ordem explícita de risco.
    if(warned&&!force){
        foulSteps.push({label:'Cuidado após advertência',deltaPct:hardOrder?-6:-14});
    }
    const contactBase=30.5;
    const foulRaw=contactBase+foulSteps.reduce((sum,m)=>sum+m.deltaPct,0), foulMult=s.pressEffect?(s.pressEffectSide===def.a.side?s.pressEffect.foulMult:s.pressEffect.rivalFoulMult):1;
    const inBox=penaltyArea;
    // In the area, contain the runner and avoid contact. Hard tackles still carry more risk.
    const caution=inBox?(op.tackling==='duro'?.23:.12):1;
    const foulTrace=probabilityTrace(contactBase,[...foulSteps,{label:'Cautela na área',deltaPct:foulRaw*foulMult*(caution-1)},{label:'Efeito de coletiva',deltaPct:foulRaw*(foulMult-1)}],inBox?1:2,(late?61:49)+Math.min(12,stride));
    const foulPct=foulTrace.finalPct, foulRoll=rollD100(rng);
    recordAudit(s,z,def.a.side,'foul',`${short(def.p)} disputa com ${short(q.p)}`,b,{actorId:def.p.id,targetId:q.p.id,trace:foulTrace,outcome:foulRoll<=foulPct?'falta':'sem falta'},foulRoll);
    if (foulRoll <= foulPct) {
        def.a.x=contact.x; def.a.y=contact.y;
        def.a.intervention={kind,result:'foul',time:z.time,at:{x:q.a.x,y:q.a.y}};
        z.visualAt=at;
        event(s,'buildup',def.a.side,def.p,`Falta de ${def.p.name} em ${q.p.name}`,spot);
        if(disputed&&s.rules?.videoReview!==false){
            const detail=penaltyArea?'Contato dentro da área · pênalti':'Contato fora da área · tiro livre';
            counts(z).reviews++;
            event(s,'buildup',q.a.side,q.p,'VAR · '+detail,spot,undefined,{
                incident:{kind:'foul',tick:Math.round(z.time/STEP),detail},reason:detail});
            recordAudit(s,z,def.a.side,'foul',detail,spot,{actorId:def.p.id,outcome:penaltyArea?'pênalti':'tiro livre',rule:'Posição do contato em relação à linha da área.'});
        }
        stats(s, def.a.side).fouls++;
        const report=contactReport(z);
        if(penaltyArea)report.inArea++;
        else if(stride>=6)report.body++;
        else report.ordinary++;
        const impact = foulRoll < 3 && d(q.a, def.a) < 1.6 && def.t.outOfPossession.tackling === 'duro';
        if (impact && !s.events.some(e => e.type === 'injury' && e.playerId === q.p.id)) {
            stamina(s, q.a.side)[q.p.id] = Math.max(0, q.stam - 7);
            event(s, 'injury', q.a.side, q.p, `${q.p.name} sente o contato · avaliação ao fim do jogo`, b);
        }
        const loc = attacking, pen = penaltyArea;
        rate(s, def, pen ? 'penalty' : 'foul', !pen && loc.x > 74 ? -.07 : 0);
        const psychology=def.a.side==='home'?s.homePsychLv:s.awayPsychLv;
        const tense=!!s.isDerby||s.minute>75;
        const impulse=pressureImpulse(def.p.hidden.temperamento,psychology,tense);
        const goal={x:q.a.side==='home'?105:0,y:34};
        const cover=all.filter(o=>{
            if(o===def||o.a.side!==def.a.side||o.slot.macroHint==='GOL')return false;
            const depth=Math.max(.01,d(b,goal));
            const dx=(goal.x-b.x)/depth,dy=(goal.y-b.y)/depth;
            const x=o.a.x-b.x,y=o.a.y-b.y;
            return !recovering(o.a,z.time)&&canCover(x*dx+y*dy,Math.abs(x*dy-y*dx),
               o.speedLimit,Math.hypot(q.a.vx,q.a.vy),depth);
        }).length;
        const severity=classifyContact({distance:d(b,goal),central:Math.abs(b.y-34)<6,
          advancing:q.a.vx*dir(q.a.side)>3.8&&Math.abs(q.a.vy)<Math.abs(q.a.vx)*.65,
          controlled:d(q.a,b)<1.2&&z.hold>=.75,cover,inArea:pen,
          attemptingBall:!!touch||sliding,sliding,closingSpeed,missedBall:!touch});
        const red=severity==='Força excessiva'||severity==='Impedir chance clara';
        // Faltas sem sanção obrigatória ainda podem ser punidas por insistência.
        const fouls=(z.playerFouls??={});
        const repeated=(fouls[def.p.id]=(fouls[def.p.id]??0)+1);
        const yellowChance=cautionRisk({severity,intent:!!force,hard:op.tackling==='duro',
          slide:sliding,restraint:hardOrder?1:restraint,count:repeated,impulse});
        recordAudit(s,z,def.a.side,'card',severity+' · cobertura '+cover,spot,{actorId:def.p.id,outcome:red?'vermelho':'sem vermelho',rule:'Gravidade da entrada, controle da bola, direção e cobertura com tempo de chegar.'});
        if (red) {
            sent(s, def.a.side).push(def.p.id);
            stats(s, def.a.side).redCards++;
            rate(s, def, 'red');
            const redReason = severity;
            s.activeBanner = { id: ++z.seq, kind: 'red', title: '🟥 CARTÃO VERMELHO!', subtitle: `${def.p.name} expulso · ${redReason}`, accentColor: '#EF4444' };
            z.bannerAt = z.time;
            event(s, 'red', def.a.side, def.p, `Vermelho direto: ${def.p.name}`, b,undefined,{reason:redReason});
        }
        else { const yellowRoll=yellowChance===1?0:rng();
            recordAudit(s,z,def.a.side,'card',warned&&!hardOrder&&!sliding&&severity==='Imprudência'?'Bote em pé com contenção':'Teste de amarelo',b,{actorId:def.p.id,trace:probabilityTrace(yellowChance*100,[]),outcome:yellowRoll<yellowChance?'amarelo':'sem amarelo',rule:yellowChance===1?'Advertência pela natureza do contato.':'Risco da entrada e reincidência.'},yellowChance===1?undefined:yellowRoll*100);
            if (yellowRoll < yellowChance) {
            const count = (z.yellow[def.p.id] ?? 0) + 1;
            z.yellow[def.p.id] = count;
            fouls[def.p.id]=0;
            stats(s, def.a.side).yellowCards++;
            rate(s, def, 'yellow');
            event(s, 'yellow', def.a.side, def.p, `Amarelo para ${def.p.name}`, b,undefined,{reason:severity!=='Imprudência'?severity:force?'Falta tática intencional':repeated>=3?'Faltas repetidas':'Entrada punível com advertência'});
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
        const clearRun=!all.some(o=>o!==def&&o.a.side===def.a.side&&d(o.a,b)<4.5);
        const booked=s.events.at(-1)?.type;
        if(!pen&&!disputed&&!impact&&clearRun&&booked!=='yellow'&&booked!=='red'&&loc.x>47&&q.a.vx*dir(q.a.side)>1){
            report.advantage++;
            z.duelAt=z.time;
            z.advantage={side:q.a.side,start:z.time,at:spot};
            event(s,'buildup',q.a.side,q.p,'Árbitro dá vantagem',b);
            return true;
        }
        restart(s, z, pen ? 'penalty' : 'free_kick', q.a.side, spot);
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
        const emergency=defensiveLoc.x<16 && Math.abs(b.y-34)>4.2 && (sliding||roll-pAtk<11||def.a.vx*dir(def.a.side)<-.6||touch.x*dir(def.a.side)<q.a.x*dir(def.a.side));
        const clearance = emergency||Math.abs(b.y-34)>16 && defensiveLoc.x<65 && roll-pAtk<13;
        const loose = clearance || (sliding && roll-pAtk<15);
        def.a.x=touch.x; def.a.y=touch.y;
        def.a.intervention={kind,result:loose?'loose':'control',time:z.time,at};
        recordAudit(s,z,def.a.side,'tackle',sliding?'Carrinho':'Bote em pé',at,{actorId:def.p.id,targetId:q.p.id,outcome:loose?'desvio':'domínio'});
        if (loose) {
            z.lastPass=null;
            launch(s,z,def,{x:b.x+dir(def.a.side)*2,y:b.y+(b.y<34?-2:2)},'loose',undefined,0,all);
            const rebound=z.ball.flight!;
            rebound.lastContact='tackle';
            if (clearance) {
                // Se o defensor chega de frente e mantém o apoio no duelo pela
                // curta, a saída natural é para a lateral, mesmo sob pressão.
                const shield=emergency&&z.origin?.kind==='corner'&&activeCorner(s)?.observed==='curto'
                    &&!sliding&&def.a.vx*dir(def.a.side)>-1.2&&Math.abs(b.y-34)>14;
                rebound.vx=dir(def.a.side)*(emergency&&!shield?-c(8+Math.abs(def.a.vx),8,14):5);
                rebound.vy=(b.y<34?-1:1)*(emergency&&!shield?6:10+attr(def,'forca')*.32);
                rebound.vz=emergency?3.3:2.8;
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
    // O atacante conservou o domínio. Dentro da área a janela de chute segue aberta.
    if(!penaltyArea)z.hold = 0;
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
import {applyChanges,replaceDismissedKeeper} from './substitutions';
import {matchSignal} from './matchAudio';
export function spatialFrame(s: LiveMatchState, z: SpatialState): MatchMicroStep { const b=z.ball; return { clockAtFrame:s.clock?{...s.clock}:undefined,minuteAtFrame:s.minute,scoreResponses:s.scoreResponses,autoChanges:s.autoChanges,changesDue:s.changesDue?.slice(),timedOrder:s.timedOrder?{...s.timedOrder}:undefined,bench:s.bench?{...s.bench}:undefined,ballAction:ballAction(z.ball), impact:z.impact, keeperHands:z.ball.inHands?z.ball.carrier??undefined:undefined, strike:b.flight?.kind==='shot' && b.flight.age===0 ? {id:b.flight.from,dx:b.flight.vx,dz:b.flight.vy,foot:b.flight.foot}:undefined, individualMetrics: Object.fromEntries(Object.entries(z.telemetry.players).map(([id, actions]) => [id, {...actions}])), tacticalMetrics: { home: { ...z.telemetry.home }, away: { ...z.telemetry.away } }, homeTactic: s.homeTactic, awayTactic: s.awayTactic, liveDisplayedRatings: s.liveDisplayedRatings, referee:z.referee?norm(z.referee):undefined, ballFromX: s.ballFromX, ballFromY: s.ballFromY, ballX: z.visualAt ? (z.impact?.kind==='rebound'||z.impact?.kind==='catch'?norm(z.visualAt).x:c(norm(z.visualAt).x, 0, 100)) : s.ballX, ballY: z.visualAt ? c(norm(z.visualAt).y, 0, 100) : s.ballY, ballCarrierId: z.visualAt ? null : s.ballCarrierId, ballCarrierName: s.ballCarrierName, passTrailKind: s.passTrailKind, phaseLabel: s.phaseLabel, dots: s.dots, throwMotion:z.throwMotion, ballHeight:z.impact?z.impact.height:z.throwMotion ? throwHeight(z.throwMotion.phase) : z.ball.flight?.z ?? 0, ballFlight: !!z.ball.flight, ballRestart: !!z.ball.restart, homeGoals: s.homeGoals, awayGoals: s.awayGoals, banner: s.activeBanner, activeDuel: s.activeDuel, duelSummary: { ...s.duelSummary }, homeStats: { ...s.homeStats }, awayStats: { ...s.awayStats }, eventCount: s.events.length, logSeq: z.seq, ownerTeamId: s.ballOwnerTeamId, attackStage: s.attackStage, isHighlight: z.ball.flight?.kind === 'shot' || !!z.visualAt }; }
export type LiveEdit = { frame: number; apply: (state: LiveMatchState) => LiveMatchState };

export function playSpatialMinute(s: LiveMatchState, record: boolean, edits: readonly LiveEdit[] = []) {
    let z = s.spatial ?? (s.spatial = initSpatial(s));
    for (const side of ['home', 'away'] as const) {
        const reason=planFor(s,side);
        const plan=reason==='none'?'':actionName[reason];
        const key = side === 'home' ? 'planHome' : 'planAway';
        if (plan !== z[key]) {
            if (plan||z[key])event(s,'ai_tactic',side,undefined,'Plano automático · '+actionName[reason],z.ball);
            z[key] = plan;
        }
    }
    const rng = createSeededRng(s.rngSeed + elapsed(s) * 997);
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
        if(z.origin&&z.time-z.origin.time>10)z.origin=undefined;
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
                        all.every(o=>o.a.side===b.restartSide||opponentReady(b,o.a)) &&
                        all.some(r=>r!==q && r.a.side===q.a.side && d(r.a,b)>=3 && d(r.a,b)<18);
                    z.throwMotion={id:q.p.id,inward:b.y<34?1:-1,phase:release?'release':b.readyAt===z.time?'lift':'ready'};
                    if (release) {
                        const spot={x:b.x,y:b.y};
                        gain(s,z,q);
                        Object.assign(b,spot);
                        decide(s,z,q,all,rng,'throw');
                        if(b.flight)z.secondTouchBan=q.p.id;
                    }
                }
            } else if (q && b.wait <= 0 && d(q.a,b)<1.5 &&
                all.every(o=>b.restart==='penalty'?
                    o===q||penaltyReady(b,o.a,o.a.side!==q.a.side&&o.slot.macroHint==='GOL'):
                    (b.restart!=='drop_ball'&&o.a.side===b.restartSide)||o===q||opponentReady(b,o.a))) {
                const kind = b.restart;
                const spot={x:b.x,y:b.y};
                gain(s, z, q);
                if(kind==='corner'||kind==='free_kick'||kind==='penalty'||kind==='indirect')z.origin={kind,side:q.a.side,time:z.time};
                b.x=spot.x;b.y=spot.y;
                if(kind!=='drop_ball'){
                    decide(s,z,q,all,rng,kind);
                    if(b.flight)z.secondTouchBan=q.p.id;
                }
            }
        }
        else if (!b.flight && !b.carrier) {
            const recoverer = nearest(all.filter(o=>!recovering(o.a,z.time)), b);
            if (recoverer && d(recoverer.a, b) <= 1.28) {
                rate(s, recoverer, 'intercept', -.04);
                const offside = Array.isArray(z.looseOffside) ? z.looseOffside.includes(recoverer.p.id) : z.looseOffside === recoverer.p.id;
                z.looseOffside = undefined;
                if (offside) flagOffside(s, z, recoverer);
                else if(!secondTouch(s,z,recoverer,all)){
                    const mayHandle=z.backPassBan!==recoverer.a.side;
                    z.telemetry[recoverer.a.side].secondBalls++;
                    const at = {x:b.x,y:b.y};
                    gain(s, z, recoverer);
                    b.x=at.x; b.y=at.y;
                    b.inHands=mayHandle&&recoverer.slot.macroHint==='GOL'&&insideOwnBox(at,recoverer.a.side);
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
                    if(z.hold>8){
                        awardCorner(s,other(q.a.side),'other',q.p.id);
                        recordAudit(s,z,q.a.side,'restart','Goleiro excedeu oito segundos',b,{actorId:q.p.id,outcome:'escanteio'});
                        restart(s,z,'corner',other(q.a.side),{x:q.a.side==='home'?.25:104.75,y:b.y<34?.25:67.75});
                    }else if(z.hold>=(q.t.inTransition.gkDistribution==='rapido'?.75:1.75)) decide(s,z,q,all,rng);
                } else if (depth>=88.5 && insideOwnBox(b,q.a.side) && !recovering(q.a,z.time) &&
                    all.some(o=>o.a.side!==q.a.side && d(o.a,b)<4.5)) {
                    // O bote e o alívio disputam o mesmo instante. Quem está
                    // perto pode chegar antes do chutão, sem atacar o goleiro com a bola nas mãos.
                    const contested=z.hold>=.5&&duel(s,z,q,all,rng);
                    if(!contested&&z.ball.carrier===before&&
                       (z.hold>=.5||q.slot.macroHint==='GOL'||!all.some(o=>o.a.side!==q.a.side&&d(o.a,b)<1.6))){
                        z.challenge=undefined;
                        decide(s,z,q,all,rng);
                    }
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
        const adv=z.advantage;
        if(adv){
            if(z.time-adv.start>2.5||z.ball.flight?.kind==='shot'||(z.ball.x-adv.at.x)*dir(adv.side)>6) z.advantage=undefined;
            else if(z.ball.carrier&&teamOwner(z,all)!==adv.side){
                // The frame depicts the whistle at the original foul, not
                // a completed tackle at a different location.
                for(const q of all)if(q.a.intervention?.time===z.time)q.a.intervention=undefined;
                z.visualAt=adv.at;
                contactReport(z).recalled++;
                event(s,'buildup',adv.side,undefined,'Sem vantagem, volta à falta',adv.at);
                restart(s,z,'free_kick',adv.side,adv.at);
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
        if(s.clock&&!z.ball.restart)delete s.clock.window;
        const pending=!!z.ball.restart&&!!s.changesDue?.length;
        const kickComplete=s.clock?.penaltyOnly&&z.ball.restart!=='penalty'&&z.ball.flight?.finishType!=='pênalti';
        const boundary=kickComplete || pending || sentOff || edits[nextEdit]?.frame===i+1 || i+1===FRAMES_PER_MINUTE;
        if (boundary) finishPairs((i+1-periodStart)/FRAMES_PER_MINUTE);
        if(pending)applyChanges(s);
        const scoreChanged=s.events.length>beforeEvents&&s.events.slice(beforeEvents).some(e=>e.type==='goal');
        if (sentOff||pending||scoreChanged) all = sync(s, z);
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
        if(kickComplete)break;
    }
    publish(s, z, all);
    s.possessionTicksHome = Math.round(z.possessionSeconds.home / STEP);
    s.possessionTicksAway = Math.round(z.possessionSeconds.away / STEP);
    const owner = teamOwner(z, all);
    s.momentumHistory = [...s.momentumHistory.slice(-44), dir(owner) * (20 + local(z.ball, owner).x * .65)];
}
export function finishPeriod(s:LiveMatchState) {
    const z=s.spatial,f=z?.ball.flight;
    if(z && f?.kind==='shot'){
      z.telemetry.shots.push({...norm(f.origin),side:f.side,xg:f.xg??0,goal:false,outcome:'whistle'});
      event(s,'chance',f.side,undefined,'Chute interrompido pelo apito',z.ball);
      z.ball.flight=null;
    }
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
