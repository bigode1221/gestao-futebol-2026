import {fitAdvice,footScout} from '../engine/footwork';
import {resolveOnPitchCaptain} from '../engine/mentoring';
import { Link2 } from 'lucide-react';
import { describePair, nearbyPairs } from '../engine/partnerships';
import { PartnershipInfo, PartnershipLines, pairId } from './Partnerships';
import { MarkingControl, type MarkingOpponent } from './MarkingControl';
import { LineupPresetBar, type LineupPresetHandler } from './LineupPresetBar';
import { RatingBadge } from './RatingBadge';
import type { RatingSnapshot } from '../engine/playerRatings';
import { TacticalMiniPitch } from './TacticalMiniPitch';
import { setPieceScore, setPieceSkills, disciplinary, suspended } from '../engine/phase2Match';
import React, { useRef, useState } from 'react';
import { RefreshCw, Sparkles, ArrowLeftRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  analyzeTacticSynergy,
  applyFormationChange,
  autoAssignLineup,
  calculateTacticIntensity,
  getPhaseSlotCoords,
  swapLineupSlots,
} from '../engine/formations';
import { roleReport, calculateRoleAffinity, footLabel, positionLabel, roleReason, getMacroColor, ROLE_LIST, ROLES } from '../engine/roles';
import type { Club, FormationId, IndividualInstruction, Mentality, Player, RoleId, TeamTactic } from '../engine/types';

interface TacticsViewProps {
  opponent?: MarkingOpponent;
  club: Club;
  competition?: 'league'|'cup'|'continental';
  subTab: string;
  onUpdateTactic: (tactic: TeamTactic) => void;
  onSwitchTacticPreset?: (index: number) => void;
  onLineupPreset?: LineupPresetHandler;
  ratings?: RatingSnapshot;
  live?: boolean;
  livePlanStatus?: string;
  liveBench?: Player[];
  liveSentOffIds?: ReadonlySet<string>;
  liveSentOffPlayers?: Player[];
  liveSubsUsed?: number;
  liveSubsMax?: number;
  liveStamina?: Record<string, number>;
  canFillEmptyFromBench?: boolean;
  onLiveSubstitute?: (slotIdx: number, subInId: string) => void;
}

const INDIVIDUAL_INSTRUCTIONS: Array<{ id: IndividualInstruction; label: string }> = [
  { id: 'padrao', label: 'Padrão da Função' },
  { id: 'subir_mais', label: '↑ Subir Mais ao Ataque' },
  { id: 'ficar_atras', label: '↓ Ficar Atrás (Proteção)' },
  { id: 'arriscar_passes', label: '🎯 Arriscar Mais Passes' },
  { id: 'marcar_forte', label: '🛡️ Marcar Mais Forte' },
  { id: 'chutar_menos', label: '🤝 Chutar Menos / Servir' },
];

const MENTALITIES: { id: Mentality; label: string; color: string }[] = [
  { id: 'muito_defensiva', label: 'Muito Defensiva', color: 'bg-sky-700' },
  { id: 'defensiva', label: 'Defensiva', color: 'bg-sky-600' },
  { id: 'equilibrada', label: 'Equilibrada', color: 'bg-slate-600' },
  { id: 'positiva', label: 'Positiva', color: 'bg-emerald-600' },
  { id: 'ofensiva', label: 'Ofensiva', color: 'bg-amber-600' },
  { id: 'muito_ofensiva', label: 'Muito Ofensiva', color: 'bg-rose-600' },
];

const FORMATIONS_LIST: FormationId[] = ['4-3-3', '4-2-3-1', '3-5-2', '4-4-2', '3-4-3', '5-3-2'];

export const TacticsView: React.FC<TacticsViewProps> = ({
  club,
  opponent,
  competition='league',
  subTab,
  onUpdateTactic,
  onSwitchTacticPreset,
  onLineupPreset,
  ratings,
  live = false,
  livePlanStatus,
  liveBench = [],
  liveSentOffIds,
  liveSentOffPlayers = [],
  liveSubsUsed = 0,
  liveSubsMax = 5,
  liveStamina,
  canFillEmptyFromBench = false,
  onLiveSubstitute,
}) => {
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(2); // Começa no Zagueiro para já mostrar Caçador / de Terno!
  const [showPairs,setShowPairs]=useState(true);
  const [openPair,setOpenPair]=useState<string|null>(null);
  const pairPanel=useRef<HTMLDivElement>(null);
  const roleHeader = useRef<HTMLDivElement>(null);
  const [sourceSlot, setSourceSlot] = useState<number | null>(null);
  const [dragTarget, setDragTarget] = useState<number | null>(null);
  const [keeperSwap, setKeeperSwap] = useState<[number, number] | null>(null);
  const drag = useRef<{ pointer: number; slot: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [pitchPhase, setPitchPhase] = useState<'base' | 'com_bola' | 'sem_bola'>('base');
  const tactic = club.tactic;
  const savedPresets = club.savedTactics ?? [tactic];
  const activePresetIdx = club.activeTacticIndex ?? 0;
  const playerMap = new Map(club.players.map((p) => [p.id, p]));
  const sentOffIds = liveSentOffIds ?? new Set<string>();
  const sentOffMap = new Map(liveSentOffPlayers.map((p) => [p.id, p]));
  const getSentOffPlayer = (slot: TeamTactic['slots'][number]) =>
    slot.playerId && sentOffIds.has(slot.playerId) ? sentOffMap.get(slot.playerId) ?? null : null;
  const isSlotExpelled = (slot: TeamTactic['slots'][number]) =>
    Boolean(
      (slot.playerId && sentOffIds.has(slot.playerId)) ||
      (!slot.playerId && live && sentOffIds.size > 0 && !canFillEmptyFromBench)
    );
  const staminaOf = (p: Player) => Math.round(liveStamina?.[p.id] ?? p.stamina);
  const intensity = calculateTacticIntensity(tactic);
  const synergyAlerts = analyzeTacticSynergy(tactic);

  const selectedSlot = tactic.slots[selectedSlotIdx] ?? tactic.slots[0];
  const selectedPlayer = selectedSlot?.playerId ? playerMap.get(selectedSlot.playerId) ?? null : null;
  const selectedExpelledPlayer = selectedSlot ? getSentOffPlayer(selectedSlot) : null;
  const selectedSlotExpelled = selectedSlot ? isSlotExpelled(selectedSlot) : false;

  const updateInPossession = (patch: Partial<TeamTactic['inPossession']>) => {
    onUpdateTactic({ ...tactic, inPossession: { ...tactic.inPossession, ...patch } });
  };

  const updateInTransition = (patch: Partial<TeamTactic['inTransition']>) => {
    onUpdateTactic({ ...tactic, inTransition: { ...tactic.inTransition, ...patch } });
  };

  const updateOutOfPossession = (patch: Partial<TeamTactic['outOfPossession']>) => {
    onUpdateTactic({ ...tactic, outOfPossession: { ...tactic.outOfPossession, ...patch } });
  };

  const updateSetPieces = (patch: Partial<TeamTactic['setPieces']>) => {
    onUpdateTactic({ ...tactic, setPieces: { ...tactic.setPieces, ...patch } });
  };

  const swap = (from: number, to: number, confirmed = false) => {
    const a = tactic.slots[from], b = tactic.slots[to];
    const aActive = Boolean(a?.playerId && playerMap.has(a.playerId));
    const bActive = Boolean(b?.playerId && playerMap.has(b.playerId));
    if (!a || !b || from === to || (!aActive && !bActive)) return;
    if (!confirmed && (a.macroHint === 'GOL') !== (b.macroHint === 'GOL')) {
      setKeeperSwap([from, to]);
      return;
    }
    onUpdateTactic(swapLineupSlots(tactic, from, to, confirmed));
    setSelectedSlotIdx(to);
    if (!openPair?.split('-').includes(String(b.slotIndex))) setOpenPair(null);
    setSourceSlot(null);
  };

  const tapSlot = (idx: number) => {
    if (suppressClick.current) { suppressClick.current = false; return; }
    setSelectedSlotIdx(idx);
    if (!openPair?.split('-').includes(String(tactic.slots[idx].slotIndex))) setOpenPair(null);
    const id = tactic.slots[idx]?.playerId;
    const hasActive = Boolean(id && playerMap.has(id));
    if (sourceSlot === null) {
      if (hasActive) setSourceSlot(idx);
    } else if (sourceSlot === idx) {
      setSourceSlot(null);
    } else {
      swap(sourceSlot, idx);
    }
  };

  const slotAt = (x: number, y: number) => {
    const slot = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-tactic-slot]');
    return slot ? Number(slot.dataset.tacticSlot) : null;
  };

  const handleAssignPlayerToSlot = (playerId: string) => {
    if(!club.players.some(p=>p.id===playerId))return;
    const nextSlots = tactic.slots.map((s) => ({ ...s }));
    const oldHolderIdx = nextSlots.findIndex((s) => s.playerId === playerId);

    if (oldHolderIdx !== -1) {
      if (oldHolderIdx === selectedSlotIdx) return;
      // Troca direta entre dois titulares ou move titular para vaga vazia/expulsa
      setSourceSlot(oldHolderIdx);
      swap(oldHolderIdx, selectedSlotIdx);
      return;
    } else {
      // Entra do banco/elenco (pré-jogo)
      nextSlots[selectedSlotIdx].playerId = playerId;
    }

    const activeIds = new Set(nextSlots.map((s) => s.playerId).filter(Boolean));
    const benchIds = club.players
      .filter((p) => !activeIds.has(p.id) && p.injuryDays === 0&&p.medical?.plan!=='poupar'&&!suspended(p,competition))
      .sort((a, b) => b.overall - a.overall)
      .slice(0, 9)
      .map((p) => p.id);

    onUpdateTactic({ ...tactic, slots: nextSlots, benchIds });
  };

  const handleChangeRole = (roleId: RoleId) => {
    roleHeader.current?.scrollIntoView({block:'nearest'});
    const nextSlots = tactic.slots.map((s, idx) => (idx === selectedSlotIdx ? { ...s, roleId } : s));
    onUpdateTactic({ ...tactic, slots: nextSlots });
  };

  const profile=selectedPlayer&&roleReport(selectedPlayer,selectedSlot.roleId,selectedSlot.x);
  const handleChangeIndividual = (individualInstruction: IndividualInstruction) => {
    const nextSlots = tactic.slots.map((s, idx) =>
      idx === selectedSlotIdx ? { ...s, individualInstruction } : s
    );
    onUpdateTactic({ ...tactic, slots: nextSlots });
  };

  // Barra superior resumida de tática (slots salvos + formação + mentalidade + familiaridade + intensidade)
  const renderTacticHeader = () => (
    <div className="shrink-0 space-y-1"><div className="tactics-toolbar bg-[#111929] border border-slate-800 rounded-xl px-2 py-1.5 flex items-center justify-between gap-1.5 shrink-0">
      <div className="flex items-center gap-1.5 shrink-0">
        {savedPresets.length > 1 && onSwitchTacticPreset && (
          <div className="flex items-center bg-[#090D16] border border-slate-700 rounded-lg p-0.5">
            {savedPresets.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => onSwitchTacticPreset(idx)}
                className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold whitespace-nowrap cursor-pointer ${
                  idx === activePresetIdx
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
                title={preset.name}
              >
                {idx === 0 ? 'T1' : idx === 1 ? 'T2' : 'T3'}
              </button>
            ))}
          </div>
        )}
        <select
          value={tactic.formation}
          aria-label="Formação"
          onChange={(e) => {
            setSourceSlot(null);
            setKeeperSwap(null);
            onUpdateTactic(applyFormationChange(tactic, e.target.value as FormationId, club.players));
          }}
          className="bg-[#090D16] border border-emerald-500/50 rounded px-1.5 py-1 text-[11px] font-black text-emerald-300"
        >
          {FORMATIONS_LIST.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <select
          aria-label="Mentalidade da equipe"
          value={tactic.mentality}
          onChange={(e) => onUpdateTactic({ ...tactic, mentality: e.target.value as Mentality })}
          className="bg-[#090D16] border border-slate-700 rounded px-1.5 py-1 text-[11px] font-bold text-slate-100"
        >
          {MENTALITIES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2 text-[10px] shrink-0">
        <div className="w-16">
          <div className="flex justify-between text-slate-400">
            <abbr title="Familiaridade tática">Fam</abbr>
            <span className="text-emerald-400 font-bold">{Math.round(tactic.familiarity)}%</span>
          </div>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
            <div className="h-full bg-emerald-400" style={{ width: `${tactic.familiarity}%` }} />
          </div>
        </div>
        <div className="w-16">
          <div className="flex justify-between text-slate-400">
            <abbr title="Intensidade">Int</abbr>
            <span className={intensity > 75 ? 'text-rose-400 font-bold' : 'text-amber-300 font-bold'}>
              {intensity}%
            </span>
          </div>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
            <div
              className={`h-full ${intensity > 75 ? 'bg-rose-500' : 'bg-amber-400'}`}
              style={{ width: `${intensity}%` }}
            />
          </div>
        </div>
        {!live && !onLineupPreset && <button
          onClick={() => {
            const assigned = autoAssignLineup(tactic.slots, club.players.filter(p => !suspended(p, competition)));
            onUpdateTactic({ ...tactic, slots: assigned.slots, benchIds: assigned.benchIds });
          }}
          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10.5px] font-bold text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
          title="Escolher melhor 11 por afinidade de função"
        >
          <RefreshCw className="w-3 h-3 text-emerald-400 shrink-0" />
          Auto-11
        </button>}
      </div>
    </div>
    {onLineupPreset && <LineupPresetBar active={club.activeLineupPreset} onChange={(preset, action) => {
      setSourceSlot(null);
      setKeeperSwap(null);
      return onLineupPreset(preset, action);
    }}/>}
    </div>
  );

  const blocked=(p:Club['players'][number])=>live?'':p.injuryDays>0?'LES':p.medical?.plan==='poupar'?'POUP':suspended(p,competition)?'SUSP':'';
  const unavailable=club.players.filter(p=>blocked(p)&&tactic.slots.some(s=>s.playerId===p.id));
  // ABA 1: CAMPINHO & FUNÇÕES DINÂMICAS
  if (subTab === 'campinho') {
    const pairs=showPairs ? nearbyPairs(tactic,[...sentOffIds]).flatMap(([a,b])=>{
      const first=playerMap.get(a.playerId!),second=playerMap.get(b.playerId!);
      return first && second ? [describePair(club,a,b,first,second)] : [];
    }) : [];
    const selectedPair=pairs.find(p=>pairId(p)===openPair);
    const allowedRoles =
      selectedSlot.macroHint === 'GOL'
        ? ROLE_LIST.filter((r) => r.macroPosition === 'GOL')
        : ROLE_LIST.filter((r) => r.macroPosition !== 'GOL');

    return (
      <div className="tactics-screen h-full flex flex-col gap-2.5 overflow-hidden">
        {renderTacticHeader()}

        {unavailable.length>0&&<p className="text-[10px] text-rose-300 font-bold">{unavailable.length} indisponível(is) · Toque na posição para escolher substituto.</p>}
        <div className="tactics-lineup flex-1 grid grid-cols-12 gap-2.5 overflow-hidden">
          {/* Esquerda (5 cols): Campinho Interativo 2D com Toggle Com Bola / Sem Bola + Sinergias */}
          <div className="tactics-pitch-column col-span-5 flex flex-col gap-1.5 overflow-hidden">
            <div className="flex items-center justify-between bg-[#111929] border border-slate-800 rounded-lg px-2 py-1 shrink-0">
              <button type="button" aria-label="Mostrar linhas de entrosamento" aria-pressed={showPairs}
                className={`flex items-center gap-1 text-[10px] font-bold px-1 py-1 rounded ${showPairs?'text-emerald-300 bg-emerald-400/10':'text-slate-400'}`}
                onClick={()=>{setShowPairs(v=>!v);setOpenPair(null);}}>
                <Link2 size={14}/> Duplas
              </button>
              <div className="flex gap-1">
                {([
                  ['base', 'Base'],
                  ['com_bola', 'Com Bola'],
                  ['sem_bola', 'Sem Bola'],
                ] as const).map(([ph, label]) => (
                  <button
                    key={ph}
                    onClick={() => setPitchPhase(ph)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                      pitchPhase === ph
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[#090D16] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="tactics-pitch flex-1 fm-pitch-vertical rounded-xl border-2 border-emerald-700/60 relative overflow-hidden shadow-inner">
              {/* Linhas do campo */}
              <div className="absolute inset-3 border border-white/25 rounded pointer-events-none" />
              <div className="absolute inset-x-3 top-1/2 h-px bg-white/25 pointer-events-none" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border border-white/25 pointer-events-none" />
              <div className="absolute left-1/2 top-3 -translate-x-1/2 w-32 h-11 border-b border-x border-white/25 pointer-events-none" />
              <div className="absolute left-1/2 bottom-3 -translate-x-1/2 w-32 h-11 border-t border-x border-white/25 pointer-events-none" />

              {showPairs && <PartnershipLines pairs={pairs} phase={pitchPhase} tactic={tactic} live={live}
                selected={selectedPair} focus={sourceSlot===null?null:tactic.slots[sourceSlot]?.slotIndex??null}
                onSelect={pair=>{
                  setSourceSlot(null);
                  if(selectedPair===pair){setOpenPair(null);return;}
                  const target=selectedSlot===pair.b ? pair.b : pair.a;
                  setSelectedSlotIdx(tactic.slots.indexOf(target));
                  setOpenPair(pairId(pair));
                  requestAnimationFrame(()=>pairPanel.current?.scrollIntoView({block:'nearest'}));
                }}/>}
              {tactic.slots.map((slot, idx) => {
                const p = slot.playerId ? playerMap.get(slot.playerId) : null;
                const expelledPlayer = getSentOffPlayer(slot);
                const expelled = isSlotExpelled(slot);
                const aff = p ? calculateRoleAffinity(p, slot.roleId, slot.x) : 0;
                const isSelected = idx === selectedSlotIdx;
                const role = ROLES[slot.roleId];
                const coords = getPhaseSlotCoords(slot, pitchPhase, tactic);
                const ringColor = expelled
                  ? 'border-rose-500'
                  : aff >= 80
                  ? 'border-emerald-400'
                  : aff >= 65
                  ? 'border-amber-400'
                  : 'border-rose-400';

                return (
                  <button
                    key={slot.slotIndex}
                    type="button"
                    aria-label={
                      p
                        ? `${slot.label} · camisa ${p.shirtNumber ?? '—'} · ${p.name} · ${positionLabel(p)} · ${aff}%`
                        : expelled
                        ? `${slot.label} · expulso${expelledPlayer ? ` · ${expelledPlayer.name}` : ''}`
                        : `${slot.label} · vazio`
                    }
                    aria-pressed={sourceSlot === idx}
                    data-tactic-slot={idx}
                    onClick={() => tapSlot(idx)}
                    onPointerDown={e => {
                      suppressClick.current = false;
                      if (!p || e.button !== 0) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      drag.current = { pointer: e.pointerId, slot: idx, x: e.clientX, y: e.clientY, moved: false };
                    }}
                    onPointerMove={e => {
                      const current = drag.current;
                      if (!current || current.pointer !== e.pointerId || current.slot !== idx) return;
                      if (!current.moved && Math.hypot(e.clientX - current.x, e.clientY - current.y) < 8) return;
                      if (!current.moved) {
                        current.moved = true;
                        setSourceSlot(idx);
                      }
                      const target = slotAt(e.clientX, e.clientY);
                      setDragTarget(target === idx ? null : target);
                    }}
                    onPointerUp={e => {
                      const current = drag.current;
                      if (!current || current.pointer !== e.pointerId) return;
                      drag.current = null;
                      setDragTarget(null);
                      if (!current.moved) return;
                      suppressClick.current = true;
                      const target = slotAt(e.clientX, e.clientY);
                      if (target !== null && target !== idx) swap(idx, target);
                      else setSourceSlot(null);
                    }}
                    onPointerCancel={() => { drag.current = null; setDragTarget(null); setSourceSlot(null); }}
                    style={{ left: `${coords.x}%`, top: `${Math.min(85, Math.max(14, coords.y))}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer touch-none select-none transition-all duration-300 group ${
                      isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex flex-col items-center justify-center border-2 shadow-lg ${
                        dragTarget === idx ? 'ring-2 ring-emerald-300' : sourceSlot === idx ? 'ring-2 ring-amber-300 border-amber-200' : isSelected ? 'ring-2 ring-white border-emerald-300' : ringColor
                      } ${expelled ? 'border-dashed' : ''}`}
                      style={{ backgroundColor: expelled ? '#4c0519' : club.primaryColor }}
                    >
                      <span className="text-[9px] font-black text-white leading-none">{p?.shirtNumber ? `#${p.shirtNumber}` : expelled ? '🟥' : '--'}</span>
                      <span className="text-[8px] font-bold text-white/90 leading-none">{p && blocked(p)?<b className="bg-red-700 text-white rounded px-1">{blocked(p)}</b>:live && p ? <RatingBadge ratings={ratings} playerId={p.id}/> : expelled ? '-1' : `${aff}%`}</span>
                    </div>
                    <div className={`mt-0.5 px-1 py-0.5 rounded border text-center max-w-[82px] ${expelled ? 'bg-rose-950/95 border-rose-500/80' : 'bg-[#090D16]/90 border-slate-700/80'}`}>
                      <div className={`text-[8.5px] font-extrabold truncate leading-none ${expelled ? 'text-rose-200' : 'text-white'}`}>
                        {p
                          ? positionLabel(p).split(' · ').at(-1)+' '+p.name.split(' ').slice(-1)[0]+(disciplinary(p,competition).suspended?' 🟥':disciplinary(p,competition).yellow===2?' 🟨':'')
                          : expelled
                          ? (expelledPlayer ? `🟥 ${expelledPlayer.name.split(' ').slice(-1)[0]}` : '🟥 Expulso')
                          : 'Vazio'}
                      </div>
                      {!live && <div className="text-[7.5px] text-emerald-300 font-semibold truncate leading-tight mt-0.5">{role.shortName}</div>}
                    </div>
                  </button>
                );
              })}
            </div>

            {keeperSwap ? <div className="flex items-center gap-1 text-[10px] text-amber-200 shrink-0">
              <span>Inverter o goleiro?</span>
              <button className="rounded bg-amber-800 px-2 py-1" onClick={() => { swap(...keeperSwap, true); setKeeperSwap(null); }}>Confirmar</button>
              <button className="rounded bg-slate-800 px-2 py-1" onClick={() => { setKeeperSwap(null); setSourceSlot(null); }}>Cancelar</button>
            </div> : <div role="status" className="text-[10px] text-amber-200 shrink-0">
              {sourceSlot !== null ? 'Toque em outro titular para inverter posição' : showPairs?'Toque na linha para ver a dupla · Arraste para trocar':'Toque ou arraste para trocar posições'}
            </div>}
            {/* Alertas de Sinergia em Tempo Real */}
            <div className="bg-[#111929] border border-slate-800 rounded-lg px-2 py-1.5 space-y-1 shrink-0">
              {synergyAlerts.slice(0, 2).map((al, i) => (
                <div
                  key={i}
                  className={`text-[9.5px] leading-tight flex items-start gap-1.5 font-semibold ${
                    al.level === 'warn' ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
                  {al.level === 'warn' ? (
                    <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3 shrink-0 mt-0.5" />
                  )}
                  <span>{al.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Centro (4 cols): Seletor de Função Dinâmica + Instrução Individual */}
          <div className="tactics-choice-column col-span-4 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
            {selectedPair && <div ref={pairPanel}>
              <PartnershipInfo pair={selectedPair} close={()=>setOpenPair(null)}/>
            </div>}
            <div ref={roleHeader} className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div>
                <div className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Função Dinâmica — Setor {selectedSlot.label}
                </div>
                <div className="text-xs font-extrabold text-white mt-0.5">
                  {selectedPlayer
                    ? `#${selectedPlayer.shirtNumber ?? '—'} ${selectedPlayer.name}`
                    : selectedSlotExpelled
                    ? `🟥 ${selectedExpelledPlayer ? `${selectedExpelledPlayer.name} (Expulso)` : 'Vaga aberta por expulsão'}`
                    : 'Sem atleta escalado'}
                  {selectedPlayer && (
                    <span className="ml-1.5 text-[10px] font-semibold text-slate-400">
                      ({positionLabel(selectedPlayer)} • OVR {selectedPlayer.overall}{live ? ` • ⚡ ${staminaOf(selectedPlayer)}%` : ''})
                    </span>
                  )}
                </div>
                {selectedSlotExpelled && (
                  <p className="text-[10px] text-rose-300 mt-1 leading-snug">
                    Jogador expulso não pode ser substituído. Arraste ou clique em um titular à direita para cobrir este setor, ou troque a formação.
                  </p>
                )}
              </div>
              {selectedPlayer && (
                <div className="text-right">
                  <div className="text-[9px] text-slate-400">Afinidade</div>
                  <div className="text-sm font-black text-emerald-400">
                    {calculateRoleAffinity(selectedPlayer, selectedSlot.roleId, selectedSlot.x)}%
                  </div>
                </div>
              )}
            </div>

            {selectedPlayer && <div className="mt-1 text-[10px] leading-snug" data-role-preview>
              <div className="text-slate-300">{footLabel(selectedPlayer)}</div>
              <p className="text-sky-200">{fitAdvice(selectedPlayer,selectedSlot)}</p>
              <div className="font-bold text-emerald-300">{ROLES[selectedSlot.roleId].name}</div>
              {profile&&<div className="text-slate-200">Geral {profile.overall} · Atributos da função {profile.ability} · Prontidão {profile.readiness}% · Experiência {profile.experience}%</div>}
              <div className="text-slate-300">{roleReason(selectedPlayer, selectedSlot.roleId, selectedSlot.x)}</div>
            </div>}
            {selectedSlot.macroHint!=='GOL'&&<label className="flex items-center gap-2 text-xs mt-2">Com bola
              <select className="flex-1 min-w-0 rounded p-1 bg-slate-900 text-white" aria-label="Saída com bola"
               value={selectedSlot.carrySide??'auto'} onChange={e=>onUpdateTactic({...tactic,slots:tactic.slots.map((s,i)=>i===selectedSlotIdx?{...s,carrySide:e.target.value as typeof s.carrySide}:s)})}>
                <option value="auto">Automático</option><option value="line">Buscar a linha</option><option value="inside">Cortar para dentro</option>
              </select>
            </label>}
            {selectedSlot.macroHint!=='GOL'&&<label className="flex items-center gap-2 text-xs mt-2">Tarefa
              <select className="rounded bg-slate-900 text-white p-1 flex-1" value={selectedSlot.duty??''} onChange={e=>{
                const duty=e.target.value as 'defender'|'apoiar'|'atacar'|'';
                onUpdateTactic({...tactic,slots:tactic.slots.map((s,i)=>i===selectedSlotIdx?{...s,duty:duty||undefined}:s)});
              }}>
              <option value="">Da função</option><option value="defender">Defender</option>
              <option value="apoiar">Apoiar</option><option value="atacar">Atacar</option>
              </select></label>}
            {/* Instrução Individual (Prancheta v2) */}
            {selectedSlot.macroHint !== 'GOL' && (
              <div className="mt-2 pb-2 border-b border-slate-800/80 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase text-amber-300 shrink-0">Instrução:</span>
                <select
                  aria-label={'Instrução individual de '+(selectedPlayer?.name??selectedSlot.label)}
                  value={selectedSlot.individualInstruction ?? 'padrao'}
                  onChange={(e) => handleChangeIndividual(e.target.value as IndividualInstruction)}
                  className="flex-1 bg-[#090D16] border border-slate-700 rounded px-2 py-1 text-[10.5px] font-bold text-slate-100"
                >
                  {INDIVIDUAL_INSTRUCTIONS.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedPlayer && !selectedSlotExpelled && selectedSlot.macroHint !== 'GOL' && (
              <MarkingControl marker={selectedPlayer} tactic={tactic} live={live}
                opponent={opponent} sentOff={sentOffIds} onUpdate={onUpdateTactic} />
            )}
            <div className="mt-2 flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
              {allowedRoles.map((role) => {
                const isCurrent = selectedSlot.roleId === role.id;
                const aff = selectedPlayer ? calculateRoleAffinity(selectedPlayer, role.id, selectedSlot.x) : 0;
                return (
                  <button
                    key={role.id}
                    data-role={role.id}
                    aria-pressed={isCurrent}
                    onClick={() => handleChangeRole(role.id)}
                    className={`w-full text-left p-2 rounded-lg border transition cursor-pointer ${
                      isCurrent
                        ? 'bg-emerald-500/15 border-emerald-400'
                        : 'bg-[#0B111E] border-slate-800/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-white leading-tight">{role.name}</span>
                      <span
                        className={`text-xs font-black shrink-0 ${
                          aff >= 80 ? 'text-emerald-400' : aff >= 65 ? 'text-amber-300' : 'text-rose-400'
                        }`}
                      >
                        {aff}%
                      </span>
                    </div>
                    {role.inspiration && (
                      <span className="inline-block mt-1 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                        {role.inspiration}
                      </span>
                    )}
                    <p className="text-[10px] text-slate-400 mt-1 leading-snug">{role.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Direita (3 cols): Trocar / Substituir Atleta no Slot */}
          <div className="tactics-choice-column col-span-3 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
            <div className="text-[10px] uppercase font-bold text-sky-400 pb-2 border-b border-slate-800 flex items-center justify-between gap-1">
              <span className="flex items-center gap-1">
                <ArrowLeftRight className="w-3 h-3" />
                {live && onLiveSubstitute ? 'Substituir / Trocar' : 'Escalar / Trocar Atleta'}
              </span>
              {live && onLiveSubstitute && (
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded font-black ${
                    liveSubsUsed >= liveSubsMax
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  Trocas {liveSubsUsed}/{liveSubsMax}
                </span>
              )}
            </div>
            <div className="mt-2 flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
              {live && onLiveSubstitute && (
                <div className="space-y-1 pb-2 border-b border-slate-800">
                  <div className="text-[9.5px] uppercase font-extrabold text-emerald-400 flex items-center justify-between">
                    <span>Banco · Substituir</span>
                    <span className="text-slate-400 font-semibold">{liveBench.length} disp.</span>
                  </div>
                  {selectedSlotExpelled ? (
                    <div className="rounded-lg border border-rose-500/50 bg-rose-950/40 px-2 py-1.5 text-[10px] text-rose-200 leading-snug">
                      🟥 Vaga de jogador expulso — não é permitido substituir. Selecione outro titular no campo para trocar, ou clique em um titular abaixo para cobrir este setor.
                    </div>
                  ) : liveSubsUsed >= liveSubsMax ? (
                    <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-2 py-1.5 text-[10px] text-amber-200">
                      Limite de {liveSubsMax} substituições atingido.
                    </div>
                  ) : !selectedPlayer && !canFillEmptyFromBench ? (
                    <div className="rounded-lg border border-slate-700 bg-[#0B111E] px-2 py-1.5 text-[10px] text-slate-300">
                      Selecione um titular no campo para substituir.
                    </div>
                  ) : liveBench.length === 0 ? (
                    <div className="rounded-lg border border-slate-700 bg-[#0B111E] px-2 py-1.5 text-[10px] text-slate-400">
                      Sem reservas disponíveis no banco.
                    </div>
                  ) : (
                    <>
                      <div className="text-[9.5px] text-slate-300">
                        {selectedPlayer
                          ? `Entrar no lugar de ${selectedPlayer.name.split(' ').slice(-1)[0]} (${selectedSlot.label}):`
                          : `Preencher vaga ${selectedSlot.label}:`}
                      </div>
                      {[...liveBench]
                        .sort((a, b) => calculateRoleAffinity(b, selectedSlot.roleId, selectedSlot.x) - calculateRoleAffinity(a, selectedSlot.roleId, selectedSlot.x))
                        .map((p) => {
                          const aff = calculateRoleAffinity(p, selectedSlot.roleId, selectedSlot.x);
                          const stam = staminaOf(p);
                          return (
                            <button
                              key={p.id}
                              data-candidate={p.id}
                              type="button"
                              onClick={() => onLiveSubstitute(selectedSlotIdx, p.id)}
                              className="w-full px-2 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/25 hover:bg-emerald-500/20 hover:border-emerald-400 text-left flex items-center justify-between gap-1.5 cursor-pointer transition"
                            >
                              <div className="min-w-0 flex-1 overflow-hidden">
                                <div className="text-[10.5px] font-bold text-white flex items-center gap-1 min-w-0">
                                  <span className="truncate">#{p.shirtNumber ?? '—'} {p.name}</span>
                                  <span className="text-[8px] px-1 rounded bg-emerald-500/25 text-emerald-300 font-extrabold shrink-0">BANCO</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                  <span className={`whitespace-nowrap text-[8.5px] px-1 rounded border font-bold ${getMacroColor(p.macroPosition)}`}>
                                    {positionLabel(p)}
                                  </span>
                                  <span className="text-[9.5px] text-slate-300">OVR {p.overall}</span>
                                  <span className="text-[9.5px] text-emerald-300 font-bold">⚡{stam}%</span>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className={`text-[10.5px] font-black leading-none ${aff >= 80 ? 'text-emerald-400' : aff >= 65 ? 'text-amber-300' : 'text-rose-400'}`}>
                                  {aff}%
                                </div>
                                <div className="text-[8.5px] font-extrabold text-emerald-300 mt-0.5">Substituir</div>
                              </div>
                            </button>
                          );
                        })}
                    </>
                  )}
                </div>
              )}

              <div className="space-y-1">
                {live && onLiveSubstitute && (
                  <div className="text-[9.5px] uppercase font-extrabold text-sky-300">
                    {selectedSlotExpelled || !selectedPlayer ? 'Em campo · Mover para este setor' : 'Em campo · Trocar posição'}
                  </div>
                )}
                {[...club.players]
                  .sort((a, b) => calculateRoleAffinity(b, selectedSlot.roleId, selectedSlot.x) - calculateRoleAffinity(a, selectedSlot.roleId, selectedSlot.x))
                  .map((p) => {
                    const aff = calculateRoleAffinity(p, selectedSlot.roleId, selectedSlot.x);
                    const isInSlot = selectedSlot.playerId === p.id;
                    const isStarterElsewhere = !isInSlot && tactic.slots.some((s) => s.playerId === p.id);
                    const stam = staminaOf(p);
                    return (
                      <button
                        key={p.id}
                        data-candidate={p.id}
                        type="button"
                        onClick={() => handleAssignPlayerToSlot(p.id)}
                        className={`w-full px-2 py-1.5 rounded-lg border text-left flex items-center justify-between gap-1.5 cursor-pointer transition ${
                          isInSlot
                            ? 'bg-emerald-500/20 border-emerald-400'
                            : 'bg-[#0B111E] border-slate-800/80 hover:border-slate-600'
                        }`}
                      >
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <div className="text-[10.5px] font-bold text-white flex items-center gap-1 min-w-0">
                            <span className="truncate">#{p.shirtNumber ?? '—'} {p.name}</span>
                            {blocked(p)&&<b className="text-rose-300">{blocked(p)}</b>}
                            {isStarterElsewhere && (
                              <span className="text-[8px] px-1 rounded bg-slate-700 text-slate-300 shrink-0">TIT</span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1 mt-0.5">
                            <span className={`whitespace-nowrap text-[8.5px] px-1 rounded border font-bold ${getMacroColor(p.macroPosition)}`}>
                              {positionLabel(p)}
                            </span>
                            <span className="text-[9.5px] text-slate-400">OVR {p.overall}</span>
                            <span className={`text-[9.5px] ${live && stam < 65 ? 'text-rose-400 font-bold' : 'text-slate-500'}`}>
                              {live ? `⚡${stam}%` : `${stam}%`}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-black shrink-0 ${
                            aff >= 80 ? 'text-emerald-400' : aff >= 65 ? 'text-amber-300' : 'text-rose-400'
                          }`}
                        >
                          {aff}%
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ABA 2: COM POSSE DE BOLA (inspirada diretamente na imagem 4 do FM!)
  if (subTab === 'posse') {
    const ip = tactic.inPossession;
    return (
      <div className="tactics-screen h-full flex flex-col gap-2.5 overflow-hidden">
        {renderTacticHeader()}
        <TacticalMiniPitch club={club} tab={subTab}>
        <div className="tactics-options flex-1 grid grid-cols-12 gap-2.5 overflow-y-auto">
          {/* Coluna 1: Largura + Ritmo + Passe */}
          <div className="col-span-4 bg-[#111929] border border-slate-800 rounded-xl p-3 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              Largura & Cadência
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-300 mb-1">Largura Atacante</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['estreita', 'normal', 'larga'] as const).map((w) => (
                  <button
                    key={w}
                    onClick={() => updateInPossession({ width: w })}
                    className={`py-1.5 rounded text-xs font-bold capitalize cursor-pointer ${
                      ip.width === w
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[#090D16] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-300 mb-1">Caráter Direto dos Passes</div>
              <div className="grid grid-cols-5 gap-1">
                {([
                  ['muito_curto', 'Curto+'],
                  ['curto', 'Curto'],
                  ['normal', 'Médio'],
                  ['direto', 'Direto'],
                  ['muito_direto', 'Longo'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateInPossession({ passingDirectness: val })}
                    className={`py-1.5 px-0.5 rounded text-[9.5px] font-bold whitespace-nowrap cursor-pointer ${
                      ip.passingDirectness === val
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[#090D16] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-300 mb-1">Ritmo de Jogo</div>
              <div className="grid grid-cols-4 gap-1">
                {([
                  ['lento', 'Lento'],
                  ['normal', 'Normal'],
                  ['elevado', 'Elevado'],
                  ['altissimo', 'Altíssimo'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateInPossession({ tempo: val })}
                    className={`py-1.5 rounded text-[10px] font-bold cursor-pointer ${
                      ip.tempo === val
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[#090D16] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-300 mb-1">Perder Tempo (Cera)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  ['nunca', 'Nunca'],
                  ['as_vezes', 'Às vezes'],
                  ['sempre', 'Sempre'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateInPossession({ timeWasting: val })}
                    className={`py-1.5 rounded text-xs font-bold cursor-pointer ${
                      ip.timeWasting === val
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-[#090D16] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Coluna 2: Jogo de Aproximação (Visual de zonas estilo FM!) */}
          <div className="col-span-4 bg-[#111929] border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              Jogo de Aproximação & Zonas
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-lg p-2.5 space-y-2">
              <div className="text-[10px] text-center text-slate-400 uppercase font-bold">Foco da Construção</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  ['esquerda', 'Pela Esquerda'],
                  ['meio', 'Pelo Meio'],
                  ['direita', 'Pela Direita'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() =>
                      updateInPossession({ focusPlay: ip.focusPlay === val ? 'equilibrado' : val })
                    }
                    className={`py-3 rounded text-[11px] font-extrabold border cursor-pointer transition ${
                      ip.focusPlay === val
                        ? 'bg-emerald-600/80 border-emerald-300 text-white'
                        : 'bg-rose-950/35 border-rose-800/40 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => updateInPossession({ playOutFromBack: !ip.playOutFromBack })}
                className={`w-full py-2 rounded text-xs font-extrabold border cursor-pointer transition ${
                  ip.playOutFromBack
                    ? 'bg-emerald-600/80 border-emerald-300 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                {ip.playOutFromBack ? '✓ ' : ''}Jogar a Partir da Defesa
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              <button
                onClick={() => updateInPossession({ overlapLeft: !ip.overlapLeft })}
                className={`p-1.5 rounded border text-[9.5px] font-bold cursor-pointer ${
                  ip.overlapLeft
                    ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                    : 'bg-[#090D16] border-slate-800 text-slate-400'
                }`}
              >
                Sobrep. Esq.
              </button>
              <button
                onClick={() => updateInPossession({ underlap: !ip.underlap })}
                className={`p-1.5 rounded border text-[9.5px] font-bold cursor-pointer ${
                  ip.underlap
                    ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                    : 'bg-[#090D16] border-slate-800 text-slate-400'
                }`}
              >
                Sobrep. Int.
              </button>
              <button
                onClick={() => updateInPossession({ overlapRight: !ip.overlapRight })}
                className={`p-1.5 rounded border text-[9.5px] font-bold cursor-pointer ${
                  ip.overlapRight
                    ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                    : 'bg-[#090D16] border-slate-800 text-slate-400'
                }`}
              >
                Sobrep. Dir.
              </button>
            </div>
            {ip.underlap&&(ip.overlapLeft||ip.overlapRight)&&<p className="text-[11px] leading-snug text-amber-200">
              A sobreposição por fora tem prioridade {ip.overlapLeft&&ip.overlapRight?'nos dois lados':ip.overlapLeft?'pela esquerda':'pela direita'}.
            </p>}
          </div>

          {/* Coluna 3: Último Terço, Finta e Liberdade Criativa */}
          <div className="col-span-4 bg-[#111929] border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              Último Terço & Criatividade
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-300 mb-1">Tipo de Cruzamento</div>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  ['rasteiros', 'Cruz. Rasteiros'],
                  ['antecipados', 'Antecipados'],
                  ['variados', 'Variados'],
                  ['flutuados', 'Flutuados'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateInPossession({ crossType: val })}
                    className={`py-1.5 rounded text-[11px] font-bold cursor-pointer ${
                      ip.crossType === val
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[#090D16] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-300 mb-1">Finalização</div>
              <div className="grid grid-cols-3 gap-1">
                {([
                  ['levar_area', 'Levar à Área'],
                  ['equilibrado', 'Equilibrado'],
                  ['rematar_sempre', 'Chutar Sempre'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateInPossession({ finalThird: val })}
                    className={`py-1.5 rounded text-[10px] font-bold cursor-pointer ${
                      ip.finalThird === val
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[#090D16] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-300 mb-1">Finta / Drible</div>
              <div className="grid grid-cols-3 gap-1">
                {([
                  ['menos', 'Driblar Menos'],
                  ['normal', 'Normal'],
                  ['enfrentar', 'Enfrentar Defesa'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateInPossession({ dribbling: val })}
                    className={`py-1.5 rounded text-[10px] font-bold cursor-pointer ${
                      ip.dribbling === val
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[#090D16] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-300 mb-1">Liberdade Criativa</div>
              <div className="grid grid-cols-3 gap-1">
                {([
                  ['disciplinado', 'Disciplinado'],
                  ['equilibrado', 'Normal'],
                  ['expressivo', 'Mais Expressivo'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateInPossession({ creativeFreedom: val })}
                    className={`py-1.5 rounded text-[10px] font-bold cursor-pointer ${
                      ip.creativeFreedom === val
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[#090D16] text-slate-300 border border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5 border-t border-slate-700 pt-2 text-[11px]"><label className="block">Movimentação sem bola<select value={ip.runPreference??'equilibrado'} onChange={e=>updateInPossession({runPreference:e.target.value as NonNullable<typeof ip.runPreference>})} className="w-full rounded bg-slate-800 p-1.5"><option value="equilibrado">Equilibrada</option><option value="aproximar">Aproximar para receber</option><option value="profundidade">Atacar profundidade</option></select></label><label className="flex items-center gap-2"><input type="checkbox" checked={!!ip.switchPlay} onChange={e=>updateInPossession({switchPlay:e.target.checked})}/> Inverter o jogo quando livre</label><label className="block">Proteção contra contra-ataques<select value={ip.restDefense??'equilibrada'} onChange={e=>updateInPossession({restDefense:e.target.value as NonNullable<typeof ip.restDefense>})} className="w-full rounded bg-slate-800 p-1.5"><option value="equilibrada">Equilibrada</option><option value="protegida">Proteger com zaga e volantes</option><option value="agressiva">Mais meias à frente</option></select></label></div>
          </div>
        </div>
        </TacticalMiniPitch>
      </div>
    );
  }

  // ABA 3: EM TRANSIÇÃO
  if (subTab === 'transicao') {
    const tr = tactic.inTransition;
    return (
      <div className="tactics-screen h-full flex flex-col gap-2.5 overflow-hidden">
        {renderTacticHeader()}
        <TacticalMiniPitch club={club} tab={subTab}>
        <div className="tactics-options flex-1 grid grid-cols-3 gap-3">
          <div className="bg-[#111929] border border-slate-800 rounded-xl p-4 space-y-2.5">
            <div className="text-xs font-extrabold uppercase text-amber-400">Quando Perde a Posse</div>
            {([
              ['contra_pressao', 'Contra-Pressão (Gegenpress)', 'Morde imediatamente para recuperar alto. Gasta mais físico.'],
              ['equilibrado', 'Equilibrado', 'Avalia o momento entre pressionar ou recuar.'],
              ['reagrupar', 'Reagrupar', 'Recua rapidamente para recompor o bloco defensivo.'],
            ] as const).map(([val, title, desc]) => (
              <button
                key={val}
                onClick={() => updateInTransition({ whenBallLost: val })}
                className={`w-full text-left p-3 rounded-lg border cursor-pointer transition ${
                  tr.whenBallLost === val
                    ? 'bg-emerald-500/15 border-emerald-400'
                    : 'bg-[#090D16] border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold text-white">{title}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{desc}</div>
              </button>
            ))}
          </div>

          <div className="bg-[#111929] border border-slate-800 rounded-xl p-4 space-y-2.5">
            <div className="text-xs font-extrabold uppercase text-emerald-400">Quando Recupera a Posse</div>
            {([
              ['contra_ataque', 'Contra-Ataque Rápido', 'Acelera verticalmente buscando espaços antes da defesa rival se montar.'],
              ['equilibrado', 'Equilibrado', 'Escolhe entre acelerar ou tocar conforme a brecha.'],
              ['manter_posse', 'Manter Formato & Posse', 'Cadencia e valoriza a bola evitando perdas bobas.'],
            ] as const).map(([val, title, desc]) => (
              <button
                key={val}
                onClick={() => updateInTransition({ whenBallWon: val })}
                className={`w-full text-left p-3 rounded-lg border cursor-pointer transition ${
                  tr.whenBallWon === val
                    ? 'bg-emerald-500/15 border-emerald-400'
                    : 'bg-[#090D16] border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold text-white">{title}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{desc}</div>
              </button>
            ))}
          </div>

          <div className="bg-[#111929] border border-slate-800 rounded-xl p-4 space-y-2.5">
            <div className="text-xs font-extrabold uppercase text-sky-400">Reposição do Goleiro</div>
            <p className="text-[11px] leading-relaxed text-slate-300">A instrução dá preferência a uma saída. Se o rival fechar o passe, o goleiro pode trocar de lado ou bater longo.</p>
            {([
              ['adaptativa', 'Ler a pressão', 'Sai curto com espaço. Sob pressão, procura o lado livre ou o ataque.'],
              ['curto_zagueiros', 'Distribuir aos Zagueiros', 'Prioriza o passe curto pelo chão quando o zagueiro está livre.'],
              ['laterais', 'Distribuir aos Laterais', 'Escapa da pressão central pelos corredores.'],
              ['rapido', 'Reposição Rápida', 'Lança transições instantâneas após defesa.'],
              ['longo', 'Ligação Direta / Pivô', 'Prioriza a bola alta no pivô e a disputa da segunda bola.'],
            ] as const).map(([val, title, desc]) => (
              <button
                key={val}
                onClick={() => updateInTransition({ gkDistribution: val })}
                className={`w-full text-left p-2.5 rounded-lg border cursor-pointer transition ${
                  tr.gkDistribution === val
                    ? 'bg-emerald-500/15 border-emerald-400'
                    : 'bg-[#090D16] border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold text-white">{title}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{desc}</div>
              </button>
            ))}
          </div>
        </div>
        </TacticalMiniPitch>
      </div>
    );
  }

  // ABA 4: SEM POSSE DE BOLA
  if (subTab === 'sem_posse') {
    const oop = tactic.outOfPossession;
    return (
      <div className="tactics-screen h-full flex flex-col gap-2.5 overflow-hidden">
        {renderTacticHeader()}
        <TacticalMiniPitch club={club} tab={subTab}>
        <div className="tactics-options flex-1 grid grid-cols-2 gap-3 overflow-y-auto">
          <div className="bg-[#111929] border border-slate-800 rounded-xl p-4 space-y-4">
            <div>
              <div className="text-xs font-extrabold uppercase text-sky-400 mb-2">Altura da Linha Defensiva</div>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ['baixa', 'Linha Baixa'],
                  ['media', 'Linha Média'],
                  ['alta', 'Linha Alta'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateOutOfPossession({ defensiveLine: val })}
                    className={`py-2.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      oop.defensiveLine === val
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-[#090D16] text-slate-300 border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Atenção: técnicos adversários 5★ costumam explorar bolas nas costas se você usar Linha Alta sem Goleiro Líbero!
              </p>
            </div>

            <div>
              <div className="text-xs font-extrabold uppercase text-sky-400 mb-2">Bloco de Marcação</div>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ['bloco_baixo', 'Bloco Baixo'],
                  ['bloco_medio', 'Bloco Médio'],
                  ['bloco_alto', 'Bloco Alto'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateOutOfPossession({ engagementBlock: val })}
                    className={`py-2.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      oop.engagementBlock === val
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-[#090D16] text-slate-300 border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#111929] border border-slate-800 rounded-xl p-4 space-y-4">
            <div>
              <div className="text-xs font-extrabold uppercase text-amber-400 mb-2">Frequência de Pressão</div>
              <div className="grid grid-cols-4 gap-1.5">
                {([
                  ['menor', 'Menor'],
                  ['normal', 'Normal'],
                  ['alta', 'Alta'],
                  ['extrema', 'Extrema'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateOutOfPossession({ pressingIntensity: val })}
                    className={`py-2.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      oop.pressingIntensity === val
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : 'bg-[#090D16] text-slate-300 border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-extrabold uppercase text-rose-400 mb-2">Abordagem de Desarme</div>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ['cauteloso', 'Ficar em Pé (Menos Faltas)'],
                  ['normal', 'Normal'],
                  ['duro', 'Desarme Duro (+ Cartões)'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => updateOutOfPossession({ tackling: val })}
                    className={`py-2.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      oop.tackling === val
                        ? 'bg-rose-700 text-white border-rose-300'
                        : 'bg-[#090D16] text-slate-300 border-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2 border-t border-slate-700 pt-2 text-[11px]"><label className="block">Direção da pressão<select className="w-full bg-slate-800 p-1.5 rounded" value={oop.pressTrap??'equilibrado'} onChange={e=>updateOutOfPossession({pressTrap:e.target.value as NonNullable<typeof oop.pressTrap>})}><option value="equilibrado">Equilibrada</option><option value="fora">Forçar para fora</option><option value="dentro">Forçar para dentro</option></select></label><label className="block">Marcação<select className="w-full bg-slate-800 p-1.5 rounded" value={oop.markingMode??'zonal'} onChange={e=>updateOutOfPossession({markingMode:e.target.value as NonNullable<typeof oop.markingMode>})}><option value="zonal">Zonal</option><option value="individual">Individual por proximidade</option></select></label><label className="flex gap-2 items-center"><input type="checkbox" checked={!!oop.preventShortGK} onChange={e=>updateOutOfPossession({preventShortGK:e.target.checked})}/> Impedir saída curta do goleiro</label><label className="flex gap-2 items-center"><input type="checkbox" checked={!!oop.offsideTrap} onChange={e=>updateOutOfPossession({offsideTrap:e.target.checked})}/> Usar linha de impedimento</label></div>
          </div>
        </div>
        </TacticalMiniPitch>
      </div>
    );
  }

  // Mostrar o responsável em campo inclusive quando o titular já saiu.
  const sp = tactic.setPieces;
  const onField = tactic.slots.flatMap(slot => {
    const p = slot.playerId && !sentOffIds.has(slot.playerId) && playerMap.get(slot.playerId);
    return p ? [p] : [];
  });
  const captains = sp.captainOrder ?? [];
  const captain = resolveOnPitchCaptain(tactic,club.players,[...sentOffIds]);
  return (
    <div className="tactics-screen h-full flex flex-col gap-2.5 overflow-hidden">
      {renderTacticHeader()}
      <div className="tactics-options tactics-dead-ball flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-3">
        <div className="bg-[#111929] border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="text-xs font-extrabold uppercase text-emerald-400">Capitão & Batedores Oficiais</div>
          {[
            { label: 'Capitão da Equipe', key: 'captainId' as const },
            { label: 'Batedor de Pênaltis', key: 'penaltyTakerId' as const },
            { label: 'Batedor de Faltas', key: 'freeKickTakerId' as const },
            { label: 'Batedor de Escanteios', key: 'cornerTakerId' as const },
          ].map(({key,label}) => {
            const preferred = sp[key] ?? '';
            const available = onField.find(p=>p.id===preferred);
            const automatic = key==='captainId' ? captain : [...onField].sort((a,b)=>setPieceScore(b,key)-setPieceScore(a,key))[0];
            const current = available ?? automatic;
            const options = [...(live ? onField : club.players)].sort((a,b)=>setPieceScore(b,key)-setPieceScore(a,key));
            const skills = current && setPieceSkills(current,key);
            return <div key={key} className="grid grid-cols-[2fr_3fr] items-center gap-x-2 gap-y-1">
              <span className="text-xs text-slate-300 font-semibold">{label}</span>
              <select aria-label={label}
                value={options.some(p=>p.id===preferred)?preferred:''}
                onChange={e=>updateSetPieces({[key]: e.target.value, ...(key==='captainId' && {
                  captainOrder:captains.filter(id=>id!==e.target.value)
                })})}
                className="bg-[#090D16] border border-slate-700 rounded px-2 py-1.5 text-xs text-white"
              >
                <option value="">Automático{automatic?' · '+automatic.name:''}</option>
                {options.map(p=><option key={p.id} value={p.id}>
                  #{p.shirtNumber ?? '—'} {p.name} · {positionLabel(p)} · {setPieceSkills(p,key).join(' ')}
                </option>)}
              </select>
              {current&&skills&&<div className="col-span-2 text-[11px] text-slate-400">
                <span className="text-emerald-300">{available?'':'Em campo · '}{current.name}</span>
                {' · '}{skills[0]} {skills[1]} · {skills[2]} {skills[3]}
              </div>}
            </div>;
          })}
          <details className="border-t border-slate-800 pt-2 text-xs">
            <summary className="cursor-pointer text-emerald-300 font-bold">Escanteios por lado e efeito</summary>
            {(['left','right'] as const).map(side=>{
              const config=sp.cornerFeet?.[side]??{};
              const label=side==='left'?'Esquerda':'Direita';
              const set=(key:string,id:string)=>updateSetPieces({cornerFeet:{...sp.cornerFeet,[side]:{...config,[key]:id||undefined}}});
              const taker=onField.find(p=>p.id===config.first)??onField.find(p=>p.id===config.backup)??onField.find(p=>p.id===sp.cornerTakerId);
              return <div key={side} className="space-y-1.5 mt-3"><b>{label}</b>
                {(['first','backup'] as const).map(k=><label key={k} className="flex gap-1 items-center">{k==='first'?'Cobrador':'Reserva'}
                  <select value={config[k]??''} aria-label={label+(k==='first'?' cobrador':' reserva')} onChange={e=>set(k,e.target.value)} className="bg-slate-900 p-1.5 rounded text-white flex-1 min-w-0">
                    <option value="">Usar geral</option>
                    {(live?onField:club.players).filter(p=>p.id!==config[k==='first'?'backup':'first']).map(p=><option key={p.id} value={p.id}>{p.name} · {footScout(p,false)}</option>)}
                  </select>
                </label>)}
                <label className="flex gap-2 items-center">Curva
                  <select aria-label={label+' curva'} value={config.swing??'auto'} onChange={e=>set('swing',e.target.value)} className="flex-1 bg-slate-900 p-1.5 rounded text-white">
                    <option value="auto">Natural</option><option value="in">Fechada</option><option value="out">Aberta</option>
                  </select>
                </label>
                {taker&&<p className="text-slate-400 text-[10px]">{taker.name} · {taker.preferredFoot==='Ambidestro'?'usa os dois pés':(side==='left')===(taker.preferredFoot==='Direito')?'fecha de chapa':'abre de chapa'}. A curva oposta exige a parte externa ou a outra perna.</p>}
              </div>
            })}
          </details>
          <div className="border-t border-slate-800 pt-2.5 space-y-2">
            <div className="text-[10px] font-bold uppercase text-sky-400">Ordem da Braçadeira (2º e 3º Capitães)</div>
            {[0, 1].map((idx) => {
              const currentOrder = captains;
              const val = currentOrder[idx] ?? '';
              return (
                <div key={idx} className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-400">{idx + 2}º Capitão (assume se o titular sair)</span>
                  <select
                    aria-label={`${idx + 2}º capitão`}
                    value={val}
                    onChange={(e) => {
                      const nextOrder = [currentOrder[0] ?? '', currentOrder[1] ?? ''];
                      nextOrder[idx] = e.target.value;
                      updateSetPieces({ captainOrder: nextOrder.filter(Boolean) });
                    }}
                    className="bg-[#090D16] border border-slate-700 rounded px-2 py-1 text-xs text-white w-52"
                  >
                    <option value="">Automático (maior liderança)</option>
                    {[...club.players]
                      .filter(p => p.id !== sp.captainId && p.id !== currentOrder[1-idx])
                      .sort((a, b) => setPieceScore(b, 'captainId') - setPieceScore(a, 'captainId'))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.macroPosition} · Lid {p.attributes.lideranca})
                        </option>
                      ))}
                  </select>
                </div>
              );
            })}
          </div>
        </div>

        <section className="bg-[#111929] border border-slate-800 rounded-xl p-4 space-y-2 text-xs">
          <h3 className="font-bold text-emerald-300">Rotina de escanteio</h3>
          <label className="flex justify-between items-center gap-2">Entrega
            <select className="rounded bg-slate-950 px-2 py-1" value={sp.cornerRoutine ?? 'primeira_trave'}
              onChange={e => updateSetPieces({cornerRoutine:e.target.value as NonNullable<typeof sp.cornerRoutine>})}>
              <option value="primeira_trave">Primeira trave</option>
              <option value="segunda_trave">Segunda trave</option>
              <option value="curto">Curto com apoio</option>
            </select>
          </label>
          <label className="flex justify-between items-center gap-2">Proteção na sobra
            <select className="rounded bg-slate-950 px-2 py-1" value={sp.cornerCover ?? 2}
              onChange={e => updateSetPieces({cornerCover:Number(e.target.value) as 2|3})}>
              <option value="2">2 jogadores</option><option value="3">3 jogadores</option>
            </select>
          </label>
          <p className="text-slate-400">{sp.cornerRoutine==='curto'
            ? 'Um jogador se aproxima do cobrador. O apoio curto também pode atrair um marcador.'
            : 'Os atacantes procuram a '+(sp.cornerRoutine==='segunda_trave'?'segunda':'primeira')+' trave. O cobrador ainda pode escolher outro alvo.'}
            {sp.cornerCover===3?' Dois protegem em profundidade e o terceiro tenta fechar o primeiro passe de saída.':' Dois aguardam atrás na cobrança e seguem o plano normal depois do passe.'}</p>
        </section>
        </div>

        <div className="bg-[#111929] border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="text-xs font-extrabold uppercase text-amber-400">Planos de Jogo Automáticos</div>
          {livePlanStatus&&<p role="status" className="bg-emerald-950/60 rounded px-3 py-2 text-xs text-emerald-200">{livePlanStatus}</p>}
          <div className="grid grid-cols-2 gap-3 text-xs text-slate-200">
            <label>A partir do minuto
              <select className="block mt-1 p-2 w-full bg-[#090D16] rounded-lg" value={sp.planFrom??75}
                onChange={e=>updateSetPieces({planFrom:Number(e.target.value)})}>
                {Array.from({length:90},(_,i)=><option key={i} value={i+1}>{i+1}′</option>)}
              </select>
            </label>
            <label>Placar de referência
              <select className="block mt-1 p-2 w-full bg-[#090D16] rounded-lg" value={sp.planScore??'agregado'}
                onChange={e=>updateSetPieces({planScore:e.target.value as typeof sp.planScore})}>
                <option value="agregado">Agregado se houver</option><option value="jogo">Só esta partida</option>
              </select>
            </label>
            <label>Diferença mínima
              <select className="block mt-1 p-2 w-full bg-[#090D16] rounded-lg" value={sp.planMargin??1}
                onChange={e=>updateSetPieces({planMargin:Number(e.target.value) as 1|2|3})}>
                <option value={1}>1 gol</option><option value={2}>2 gols</option><option value={3}>3 gols</option>
              </select>
            </label>
            <label>Jogadores em campo
              <select className="block mt-1 p-2 w-full bg-[#090D16] rounded-lg" value={sp.planNumbers??'qualquer'}
                onChange={e=>updateSetPieces({planNumbers:e.target.value as typeof sp.planNumbers})}>
                <option value="qualquer">Qualquer situação</option><option value="iguais">Mesmo número</option>
                <option value="mais">Com mais jogadores</option><option value="menos">Com menos jogadores</option>
              </select>
            </label>
          </div>
          <p className="text-[11px] text-slate-400">O time volta ao plano base quando as condições deixam de valer.{sp.gamePlanChaseGoal&&sp.chaseDraw?' No empate, a diferença mínima não se aplica.':''}</p>
          {club.players.filter(p=>disciplinary(p,competition).yellow===2).map(p=><label key={p.id} className="block text-xs"><input type="checkbox" checked={tactic.forceYellowIds?.includes(p.id)??false} onChange={e=>onUpdateTactic({...tactic,forceYellowIds:e.target.checked?[...(tactic.forceYellowIds??[]),p.id]:(tactic.forceYellowIds??[]).filter(id=>id!==p.id)})}/> Forçar amarelo: {p.name} (pendurado)</label>)}
          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#090D16] border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={sp.gamePlanProtectLead}
              onChange={(e) => updateSetPieces({ gamePlanProtectLead: e.target.checked })}
              className="mt-0.5 accent-emerald-500"
            />
            <div>
              <div className="text-xs font-bold text-white">Proteger vantagem</div>
              <div className="text-[11px] text-slate-400">
                Reduz o ritmo, mantém a posse e reagrupa na perda da bola.
              </div>
            </div>
          </label>
          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#090D16] border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={sp.gamePlanChaseGoal}
              onChange={(e) => updateSetPieces({ gamePlanChaseGoal: e.target.checked })}
              className="mt-0.5 accent-emerald-500"
            />
            <div>
              <div className="text-xs font-bold text-white">Buscar gol em desvantagem</div>
              <div className="text-[11px] text-slate-400">
                Adota postura ofensiva, ritmo elevado e pressão alta.
              </div>
            </div>
          </label>
          {sp.gamePlanChaseGoal&&<label className="flex items-center gap-2 text-xs text-slate-200">
            <input type="checkbox" checked={sp.chaseDraw??false} onChange={e=>updateSetPieces({chaseDraw:e.target.checked})}/>
            Buscar a vitória também com o placar empatado
          </label>}
        </div>
      </div>
    </div>
  );
};
