import {activeStamina,elapsed,auditInstant} from './matchClock';
import { matchAttributes } from './matchSkills';
import type { Player, PlayerAttributes, Fixture } from './types';
import type { LiveMatchState } from './matchEngine';
import type { LiveTimedOrder } from './tacticalIntel';
import { probabilityTrace, type MatchAuditEntry } from './matchAudit';
export type Side = 'home'|'away';
export type SetPieceKey = 'captainId'|'penaltyTakerId'|'freeKickTakerId'|'cornerTakerId';
export { calculateRating as finalRating } from './playerRatings';
export function extraAttributes(a:PlayerAttributes){return {...matchAttributes(a),trabalhoEmEquipe:a.trabalhoEmEquipe??Math.round((a.lideranca+a.decisoes+a.posicionamento)/3),faltas:a.faltas??Math.round(.65*a.finalizacao+.35*a.passe),escanteios:a.escanteios??Math.round(.65*a.cruzamento+.35*a.passe)};}
export function setPieceSkills(p:Player,key:SetPieceKey):[string,number,string,number]{const a=p.attributes,e=extraAttributes(a);switch(key){case 'captainId':return ['Liderança',a.lideranca,'Trabalho em equipe',e.trabalhoEmEquipe];case 'freeKickTakerId':return ['Faltas',e.faltas,'Finalização',a.finalizacao];case 'cornerTakerId':return ['Escanteios',e.escanteios,'Cruzamento',a.cruzamento];default:return ['Finalização',a.finalizacao,'Decisões',a.decisoes];}}
export function setPieceScore(p:Player,key:SetPieceKey){const [,a,,b]=setPieceSkills(p,key);return .6*a+.4*b;}
export function disciplinary(p:Player,competition:Fixture['competition']){return p.discipline?.[competition]??{yellow:0,suspended:0};}
export function suspended(p:Player,competition:Fixture['competition']){return disciplinary(p,competition).suspended>0;}
export function settleDiscipline(p:Player,competition:Fixture['competition'],yellow:number,red:boolean,direct:boolean){const old=disciplinary(p,competition);let count=old.yellow+(red&&!direct?0:yellow),ban=Math.max(0,old.suspended-1);if(count>=3){count-=3;ban++;}if(red)ban+=direct?2:1;p.discipline={...p.discipline,[competition]:{yellow:count,suspended:ban}};}
export function shotChoiceTrace(shot:number,pass:number,carry:number,third:boolean,box:boolean, minimum = 75){const base=shot/(shot+pass+carry||1)*100;const after=shot*(third?1.5:1)/(shot*(third?1.5:1)+pass+carry||1)*100;return probabilityTrace(base,[{label:'Último terço: peso de chute ×1,5',deltaPct:after-base},{label:`Área com ângulo e espaço: mínimo ${minimum}%`,deltaPct:box?Math.max(0,minimum-after):0}]);}
export const SHOUTS=['Incentivar','Cobrar mais','Pilhar o time','Concentração','Elogiar','Acalmar'] as const;
export const ORDERS=['Fechar a casinha','Fazer cera','Ligação direta','Chuveirinho'] as const;
export const TIMED_ORDERS: Array<{ kind: LiveTimedOrder['kind']; label: string; desc: string }> = [
  { kind: 'inverter_lado', label: 'Atrair e inverter (10 min)', desc: 'Foge do encaixe rival e vira a bola para o lado livre.' },
  { kind: 'lateral_construtor', label: 'Lateral por dentro (10 min)', desc: 'Cria superioridade na saída com lateral invertido.' },
  { kind: 'buscar_centroavante', label: 'Ligação no centroavante (10 min)', desc: 'Salta a pressão rival acionando o pivô em profundidade.' },
];
export type Shout=typeof SHOUTS[number];export type Order=typeof ORDERS[number];
export type BenchState = {
  last?: number;
  count: number;
  until: number;
  delta: number;
  shout?: Shout;
  order?: Order;
  orderDelta?: number;
  feedback?: string;
};
export function benchEffect(s: LiveMatchState, side: Side) {
  const b = s.bench?.[side];
  return (b && s.minute <= b.until ? b.delta : 0) + (b?.orderDelta ?? 0);
}

export function benchAvailability(s: LiveMatchState, side: Side) {
  const b = s.bench?.[side];
  return { remaining: b?.last === undefined ? 0 : Math.max(0, 12 - (s.minute - b.last)), used: b?.count ?? 0 };
}

export function shoutContext(s: LiveMatchState, side: Side, shout: Shout) {
  const home = side === 'home', club = home ? s.homeClubId : s.awayClubId;
  const own = home ? s.homeStats : s.awayStats, rival = home ? s.awayStats : s.homeStats;
  const diff = (s.homeGoals - s.awayGoals) * (home ? 1 : -1);
  const goals = s.events.filter(e => e.type === 'goal' && s.minute - e.minute <= 15).slice(-3);
  const latest = goals.at(-1);
  const comeback = diff <= 0 && (latest?.teamId === club || goals.filter(e => e.teamId === club).length >= 2);
  const conceded = !!latest && latest.teamId !== club && s.minute - latest.minute <= 8;
  const dominates = own.possession >= 55 && (own.xg > rival.xg + .25 || own.shotsOnTarget > rival.shotsOnTarget + 1);
  switch (shout) {
    case 'Incentivar':
      if (diff >= 3) return { delta: -5, text: 'Incentivar já goleando pareceu exagerado.' };
      if (comeback) return { delta: 9, text: 'O elenco ganhou confiança para buscar a reação.' };
      return diff <= 0 ? { delta: 4, text: 'O elenco reagiu bem ao incentivo e acelerou o ritmo.' }
        : { delta: diff === 1 && s.minute >= 75 ? 2 : 1, text: 'O incentivo ajudou a manter o ritmo.' };
    case 'Cobrar mais':
      if (diff >= 2) return { delta: -5, text: 'A cobrança soou excessiva com a vantagem confortável.' };
      return diff < 0 || (diff === 0 && s.minute >= 30) ? { delta: 4, text: 'O elenco respondeu à cobrança.' }
        : { delta: 0, text: 'O elenco manteve o ritmo com a cobrança.' };
    case 'Pilhar o time':
      if (diff >= 3) return { delta: -5, text: 'A vantagem já era confortável. O elenco rejeitou a pressão extra.' };
      return { delta: s.isDerby || Math.abs(diff) <= 2 || comeback ? 5 : 2, text: 'O time entrou mais forte nas disputas, com mais desgaste e risco de falta.' };
    case 'Concentração':
      if (diff <= -3 && !comeback && !conceded) return { delta: -5, text: 'O time precisava reagir à desvantagem e recebeu mal o pedido de concentração.' };
      return { delta: (diff >= 0 && diff <= 2) || conceded ? 4 : 1, text: 'O elenco redobrou a atenção nas disputas.' };
    case 'Elogiar':
      if (diff < 0) return { delta: -5, text: 'Elogiar perdendo o placar confundiu o elenco.' };
      return diff >= 1 || dominates ? { delta: 4, text: 'O elogio aumentou a confiança do elenco.' }
        : { delta: 0, text: 'O time aceitou o elogio e manteve o ritmo.' };
    case 'Acalmar':
      if (diff < 0 && s.minute >= 75) return { delta: -5, text: 'Pedir calma na reta final da derrota tirou a urgência do time.' };
      return diff >= 1 || own.yellowCards >= 2 || (diff === 0 && (!home || own.possession < 45))
        ? { delta: 4, text: 'O time se acalmou e passou a disputar com menos risco de falta.' }
        : { delta: 0, text: 'O elenco ouviu o pedido de calma e manteve o ritmo.' };
  }
}

export function orient(s: LiveMatchState, side: Side, kind: 'shout' | 'order', name: Shout | Order, visible = s): LiveMatchState {
  const diff = (visible.homeGoals - visible.awayGoals) * (side === 'home' ? 1 : -1);
  const b = { ...(s.bench?.[side] ?? { count: 0, until: 0, delta: 0 }) };
  let delta = 0, text: string, reason: NonNullable<MatchAuditEntry['benchReason']>;
  if (kind === 'shout') {
    const { remaining, used } = benchAvailability({ ...visible, bench: s.bench }, side);
    if (used >= 5 || remaining > 0) {
      delta = -8;
      reason = used >= 5 ? 'limite' : 'cooldown';
      text = used >= 5 ? 'Você já usou os 5 gritos. A insistência irritou o elenco.'
        : 'Você gritou há pouco tempo (cooldown de 12 min). O elenco começou a ignorar os gritos repetidos.';
    } else {
      const result = shoutContext(visible, side, name as Shout);
      delta = result.delta;
      text = result.text;
      reason = delta < 0 ? 'contexto' : delta > 0 ? 'positivo' : 'neutro';
      b.last = visible.minute;
      b.count++;
    }
    b.until = s.minute + 10;
    b.delta = delta;
    b.shout = name as Shout;
    if (delta) text += ` (${delta > 0 ? '+' : ''}${delta} p.p.${delta > 0 ? ' por 10 min' : ''})`;
  } else {
    b.order = b.order === name ? undefined : name as Order;
    b.orderDelta = b.order === 'Fazer cera' && (diff <= 0 || visible.minute < 60) ? -6 : 0;
    delta = b.orderDelta;
    reason = 'ordem';
    text = !b.order ? `${name} · cancelada.` : delta < 0 ? 'Fazer cera agora tirou a intensidade do time. (-6 p.p.)' : `${name} · ativa.`;
  }
  b.feedback = text;
  const teamId = side === 'home' ? s.homeClubId : s.awayClubId;
  const next: LiveMatchState = { ...s, bench: { ...s.bench, [side]: b }, events: [...s.events, {
    minute: s.minute, type: 'ai_tactic', teamId, text, zoneX: 50, zoneY: 50,
  }] };
  if (s.auditEntries && s.spatial) {
    const id = s.spatial.seq + 1;
    next.spatial = { ...s.spatial, seq: id };
    next.auditEntries = [...s.auditEntries, {
      id, ...auditInstant(s), teamSide: side, kind: 'choice', defenders: [], zone: 'Banco',
      basePct: null, modifiers: [], finalPct: null, roll: null, outcome: text, benchReason: reason,
      summary: `${name} · ${reason} · ${delta} p.p. nos duelos`, rule: 'Decisão do treinador, sem sorteio.',
    }];
  }
  return next;
}

/** Issues a 10-minute tactical adjustment with before/after telemetry tracking for the post-match report. */
export function orientTimedOrder(s: LiveMatchState, side: Side, kind: LiveTimedOrder['kind']): LiveMatchState {
  const def = TIMED_ORDERS.find(o => o.kind === kind);
  if (!def) return s;
  const st = side === 'home' ? s.homeStats : s.awayStats;
  const tel = s.spatial?.telemetry[side];
  const stamMap = side === 'home' ? s.homeStamina : s.awayStamina;
  const stamVals = activeStamina(s,side);
  const avgStam = stamVals.length ? stamVals.reduce((a, b) => a + b, 0) / stamVals.length : 80;
  const exposed = side === 'home' ? s.matchPrep?.homeExposedFlank : s.matchPrep?.awayExposedFlank;
  const weakSide = exposed === 'right' ? (tel?.left ?? 0) : exposed === 'left' ? (tel?.right ?? 0) : Math.min(tel?.left ?? 0, tel?.right ?? 0);

  const order: LiveTimedOrder = {
    kind,
    label: def.label,
    startedMinute: s.minute,startedExtra:s.clock?.extra,elapsedStart:elapsed(s),
    expiresMinute: Math.min(90, s.minute + 10),
    beforeBuildUpErrors: (s.marks??[]).filter(x=>x.side===side&&x.kind==='loss'&&x.minute>s.minute-10).length,
    beforeChances: (s.marks??[]).filter(x=>x.side===side&&x.kind==='shot'&&x.minute>s.minute-10).length,
    beforeWeakSideReceptions: weakSide,
    beforeAvgStamina: avgStam,
  };
  const teamId = side === 'home' ? s.homeClubId : s.awayClubId;
  const text = `Ordem do banco · ${def.label}.`;
  const next: LiveMatchState = {
    ...s,
    timedOrder: { ...s.timedOrder, [side]: order },
    events: [...s.events, { minute: s.minute, type: 'ai_tactic', teamId, text, zoneX: 50, zoneY: 50 }],
  };
  if (s.auditEntries && s.spatial) {
    const id = s.spatial.seq + 1;
    next.spatial = { ...s.spatial, seq: id };
    next.auditEntries = [...s.auditEntries, {
      id, ...auditInstant(s), teamSide: side, kind: 'choice', defenders: [], zone: 'Banco',
      basePct: null, modifiers: [], finalPct: null, roll: null, outcome: text, benchReason: 'ordem',
      summary: text, rule: 'Ajuste tático temporário (10 min); efeito medido no relatório pós-jogo.',
    }];
  }
  return next;
}
export function playedIds(s:LiveMatchState,side:Side){const ids=side==='home'?s.initialHomeIds:s.initialAwayIds;const clubId=side==='home'?s.homeClubId:s.awayClubId;return new Set(s.spatial?.playerSeconds?Object.keys(s.spatial.playerSeconds).filter(id=>(s.spatial!.playerSeconds![id]??0)>0):[...(ids??[]),...s.events.filter(e=>e.type==='sub'&&e.teamId===clubId).flatMap(e=>e.playerId?[e.playerId]:[])]);}
