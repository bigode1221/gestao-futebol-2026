import {nextFootLevel} from '../engine/footwork';
import {marketClub} from '../engine/marketClubs';
import {hasRoom} from '../engine/transferMarket';
import { ambitious } from '../engine/transferMarket';
import { matchAttributes } from '../engine/matchSkills';
import { ClubPreparation } from './ClubPreparation';
import { getNextUserFixture } from '../engine/seasonEngine';
import type { MedicalCase } from '../engine/clubWeek';
import { ShirtNumbersDialog } from './ShirtNumbersDialog';
import { disciplinary } from '../engine/phase2Match';
import { energyTone,energyLabel,sentLoans,receivedLoans,averageRating,topAttributes } from '../engine/fitness';
import React, { useState } from 'react';
import { HeartPulse, ShieldAlert, Sparkles, Users } from 'lucide-react';
import { PERSONALITIES } from '../engine/personalities';
import {
  MAX_MENTEES_PER_GROUP,
  MAX_MENTORING_GROUPS,
  evaluateMentoringGroup,
  findGenerationalChains,
  setVeteranMentorRole,
} from '../engine/mentoring';
import { analyzeLoanDestinations } from '../engine/youthEcosystem';
import { togglePinnedStory } from '../engine/careerMemory';
import { calculateRoleAffinity, footLabel, positionLabel, roleReason, getMacroColor, getMacroLabel, ROLE_LIST, ROLES } from '../engine/roles';
import type { Club, GameSave, MacroPosition, MentoringGroup, Player, RoleId } from '../engine/types';
import { PlayerAvatar, REGION_LABELS } from './PlayerAvatar';

interface SquadViewProps {
  save: GameSave;
  club: Club;
  subTab: string;
  onPromote:(id:string,principal:boolean)=>void;
  onMedicalPlan: (id: string, plan: NonNullable<MedicalCase['plan']>) => void;
  onShirtNumber: (playerId: string, number: number) => void;
  onUpdateMentoring: (groups: MentoringGroup[]) => void;
  onUpdateSave?: (nextSave: GameSave) => void;
}

export const SquadView: React.FC<SquadViewProps> = ({ save, club, subTab, onPromote, onUpdateMentoring, onShirtNumber, onMedicalPlan, onUpdateSave }) => {
  const [numbering, setNumbering] = useState(false);
  const [macroFilter, setMacroFilter] = useState<'ALL' | MacroPosition>('ALL');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(club.players[0]?.id ?? '');
  const [selectedGroupIdx, setSelectedGroupIdx] = useState<number>(0);
  const [mentorMsg, setMentorMsg] = useState<string>('');
  const [showLoanAnalysis, setShowLoanAnalysis] = useState<boolean>(false);

  const filteredPlayers = club.players.filter((p) => macroFilter === 'ALL' || p.macroPosition === macroFilter);
  const loans=sentLoans(save,club.id), received=receivedLoans(club);
  const selectedLoan=loans.find(x=>x.player.id===selectedPlayerId);
  const selectedPlayer = club.players.find((p) => p.id === selectedPlayerId) ?? selectedLoan?.player ?? filteredPlayers[0] ?? club.players[0];
  const ownerName=(p:Player)=>marketClub(save,p.loan?.ownerId??'')?.name??'Clube de origem';

  if(subTab==='youthSub18'||subTab==='youthSub20'){
    const full=!hasRoom(save,club);
    return <section className="h-full overflow-auto bg-[#111929] rounded-xl px-3 text-xs">
      <header className="sticky top-0 bg-[#111929] py-2 font-bold text-emerald-300">
        Principal {club.players.length}/32 · {full?'Sem vaga após compromissos e retornos de empréstimo.':'A promoção libera o atleta para escalação.'}
      </header>
      {club[subTab]?.map(p=><div key={p.id} className="flex flex-wrap items-center gap-2 border-t border-slate-700 py-2">
        <div className="flex-1 min-w-40"><b>{p.shirtNumber && '#'+p.shirtNumber+' '}{p.name}</b> · {positionLabel(p)} · {ROLES[p.naturalRole].shortName} · {p.age} anos
        <p className="text-cyan-200">{footLabel(p)}</p><p className="text-slate-300">OVR {p.overall} · POT {p.potential} · ⚡ {Math.round(p.stamina)}% · Contrato até {p.contract?.until}</p></div>
        {subTab==='youthSub18'&&<button className="rounded bg-slate-700 p-2" onClick={()=>onPromote(p.id,false)}>Subir ao Sub-20</button>}
        <button disabled={full} className="rounded bg-emerald-700 p-2 disabled:opacity-40" onClick={()=>onPromote(p.id,true)}>Subir ao Principal</button>
      </div>)}
      {!club[subTab]?.length&&'Sem atletas nesta categoria.'}
    </section>;
  }
  // ABA 2: PERSONALIDADES & MENTORIA (Etapa 4: até 3 grupos, papel de mentor veterano, linhagens e alerta tóxico)
  if (subTab === 'personalidades') {
    const veterans = club.players
      .filter((p) => p.age >= 24 || !p.isNewgen)
      .sort((a, b) => PERSONALITIES[b.personality].mentorPower - PERSONALITIES[a.personality].mentorPower);
    const youth = club.players.filter((p) => p.isNewgen || p.age <= 22);
    const groups = save.mentoringGroups;
    const safeIdx = Math.min(selectedGroupIdx, Math.max(0, groups.length - 1));
    const activeGroup = groups[safeIdx];
    const activeSummary = activeGroup ? evaluateMentoringGroup(club, activeGroup) : null;
    const activeMentor = activeGroup ? club.players.find(p => p.id === activeGroup.mentorId) : undefined;
    const chains = findGenerationalChains(save, club.id);
    const clubLinks = (save.mentorshipLinks ?? []).filter(l => l.clubId === club.id).slice(0, 6);

    const updateActiveGroup = (patch: Partial<MentoringGroup>) => {
      if (!activeGroup) return;
      onUpdateMentoring(groups.map((g, i) => i === safeIdx ? { ...g, ...patch } : g));
    };

    const addGroup = () => {
      if (groups.length >= MAX_MENTORING_GROUPS) return;
      const usedMentors = new Set(groups.map(g => g.mentorId));
      const nextMentor = veterans.find(v => !usedMentors.has(v.id)) ?? veterans[0];
      if (!nextMentor) return;
      const nextList: MentoringGroup[] = [
        ...groups,
        {
          id: `mg-${Date.now()}`,
          name: `Grupo ${groups.length + 1}`,
          mentorId: nextMentor.id,
          menteeIds: [],
          focusRole: nextMentor.naturalRole,
        },
      ];
      onUpdateMentoring(nextList);
      setSelectedGroupIdx(nextList.length - 1);
    };

    const removeActiveGroup = () => {
      if (!activeGroup) return;
      const nextList = groups.filter((_, i) => i !== safeIdx);
      onUpdateMentoring(nextList);
      setSelectedGroupIdx(Math.max(0, safeIdx - 1));
    };

    const toggleMentee = (playerId: string) => {
      if (!activeGroup || playerId === activeGroup.mentorId) return;
      const exists = activeGroup.menteeIds.includes(playerId);
      const nextIds = exists
        ? activeGroup.menteeIds.filter((id) => id !== playerId)
        : [...activeGroup.menteeIds, playerId].slice(0, MAX_MENTEES_PER_GROUP);
      updateActiveGroup({ menteeIds: nextIds });
    };

    const setMentor = (mentorId: string) => {
      const m = club.players.find(p => p.id === mentorId);
      if (!activeGroup) {
        onUpdateMentoring([
          { id: 'mg-1', name: 'Grupo 1', mentorId, menteeIds: youth.slice(0, 2).map((y) => y.id), focusRole: m?.naturalRole },
        ]);
        return;
      }
      updateActiveGroup({ mentorId, focusRole: m?.naturalRole, menteeIds: activeGroup.menteeIds.filter(id => id !== mentorId) });
    };

    return (
      <div className="h-full grid grid-cols-12 gap-3 overflow-hidden">
        {/* Esquerda: Até 3 Grupos de Mentoria + Papel de Mentor Veterano */}
        <div className="col-span-6 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden gap-2">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="text-xs font-extrabold uppercase text-emerald-400 flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              Grupos de Mentoria ({groups.length}/{MAX_MENTORING_GROUPS})
            </div>
            <div className="flex gap-1">
              {groups.map((g, idx) => (
                <button
                  key={g.id}
                  onClick={() => setSelectedGroupIdx(idx)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${idx === safeIdx ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                >
                  G{idx + 1}
                </button>
              ))}
              {groups.length < MAX_MENTORING_GROUPS && (
                <button onClick={addGroup} className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-bold cursor-pointer">
                  + Grupo
                </button>
              )}
              {groups.length > 1 && (
                <button onClick={removeActiveGroup} className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 text-[10px] cursor-pointer">
                  ✕
                </button>
              )}
            </div>
          </div>

          {mentorMsg && <p className="text-[10px] text-emerald-300 bg-emerald-950/30 border border-emerald-500/40 rounded px-2 py-1">{mentorMsg}</p>}

          <div className="grid grid-cols-2 gap-2 shrink-0">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Mentor do Grupo</label>
              <select
                value={activeGroup?.mentorId ?? veterans[0]?.id ?? ''}
                onChange={(e) => setMentor(e.target.value)}
                className="w-full bg-[#090D16] border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-white"
              >
                {veterans.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.age}a) — {v.personality} ({PERSONALITIES[v.personality].mentorPower}/10)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Função Transmitida</label>
              <select
                value={activeGroup?.focusRole ?? activeMentor?.naturalRole ?? 'cm_box_to_box'}
                onChange={(e) => updateActiveGroup({ focusRole: e.target.value as RoleId })}
                className="w-full bg-[#090D16] border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-white"
              >
                {ROLE_LIST.map(r => (
                  <option key={r.id} value={r.id}>{r.shortName} ({r.macroPosition})</option>
                ))}
              </select>
            </div>
          </div>

          {activeSummary && (
            <div className={`rounded-lg p-2 border text-[10.5px] shrink-0 ${
              activeSummary.risk === 'toxico'
                ? 'bg-rose-950/40 border-rose-500/60 text-rose-200'
                : 'bg-[#090D16] border-slate-800 text-slate-300'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <b>Eficiência: {activeSummary.effectivenessPct}% · Poder {activeSummary.mentorPower}/10</b>
                {activeMentor && activeMentor.age >= 30 && onUpdateSave && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = setVeteranMentorRole(save, activeMentor.id, !activeMentor.mentorRole);
                      if (res.ok) onUpdateSave(res.save);
                      setMentorMsg(res.message);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      activeMentor.mentorRole ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {activeMentor.mentorRole ? '★ Mentor Veterano Ativo' : 'Acordar Papel Mentor (30+)'}
                  </button>
                )}
              </div>
              <p className="mt-0.5">{activeSummary.note}</p>
            </div>
          )}

          <div className="text-[10px] uppercase font-bold text-sky-400 shrink-0">
            Jovens no Grupo (máx {MAX_MENTEES_PER_GROUP} por mentor)
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {youth.map((y) => {
              const pInfo = PERSONALITIES[y.personality];
              const isSelected = activeGroup?.menteeIds.includes(y.id) ?? false;
              return (
                <button
                  key={y.id}
                  onClick={() => toggleMentee(y.id)}
                  className={`w-full p-2 rounded-lg border text-left flex items-center justify-between cursor-pointer transition ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-400'
                      : 'bg-[#0B111E] border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PlayerAvatar player={y} jerseyColor={club.primaryColor} size={28} facepackEnabled={save.facepackEnabled} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {y.name} <span className="text-[10px] text-slate-400">({y.age}a • {y.macroPosition})</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Prof: <span className="text-slate-200 font-bold">{y.hidden.profissionalismo}/20</span> • Det: <span className="text-sky-300 font-bold">{y.attributes.determinacao}</span> • POT <span className="text-emerald-400 font-bold">{y.potential}</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-bold shrink-0 ${
                      pInfo.category === 'positiva'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : pInfo.category === 'negativa'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {y.personality}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Direita: Linhagens / Troca de Geração + Guia de Personalidades */}
        <div className="col-span-6 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden gap-2">
          {(chains.length > 0 || clubLinks.length > 0) && (
            <div className="bg-[#090D16] border border-emerald-500/30 rounded-lg p-2.5 shrink-0 space-y-1 text-[10.5px]">
              <b className="text-emerald-300 uppercase text-[10px]">🌱 Linhagens & Troca de Geração no Clube</b>
              {chains.map((ch, i) => (
                <p key={i} className="text-amber-300 font-bold">3 gerações: {ch.join(' → ')}</p>
              ))}
              {clubLinks.slice(0, 4).map(l => (
                <p key={l.id} className="text-slate-300">
                  <b>{l.mentorName}</b> → <b>{l.menteeName}</b> ({ROLES[l.roleTaught].shortName} · {l.sessions} sessões)
                  {l.healedPersonality && <span className="text-emerald-300"> · ✨ {l.healedPersonality}</span>}
                </p>
              ))}
            </div>
          )}
          <div className="text-xs font-extrabold uppercase text-amber-400 flex items-center gap-1.5 shrink-0">
            <Sparkles className="w-4 h-4" />
            Sistema de Personalidades (Positivas & Negativas)
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {Object.values(PERSONALITIES).map((info) => (
              <div
                key={info.type}
                className="bg-[#0B111E] border border-slate-800/80 rounded-lg p-2 flex flex-col gap-0.5"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-extrabold ${
                      info.category === 'positiva'
                        ? 'text-emerald-400'
                        : info.category === 'negativa'
                        ? 'text-rose-400'
                        : 'text-slate-200'
                    }`}
                  >
                    {info.type}
                  </span>
                  <span className="text-[10px] text-slate-400">{info.shortEffect}</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">{info.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ABA 3: DEPTO MÉDICO
  if (subTab === 'medico') {
    const sortedByStamina = [...club.players].sort((a, b) => a.stamina - b.stamina);
    return (
      <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-3.5 flex flex-col overflow-hidden">
        <ClubPreparation club={club} fixture={getNextUserFixture(save)} onMedicalPlan={onMedicalPlan}/>
        <div className="text-xs font-extrabold uppercase text-rose-400 flex items-center gap-1.5 mb-2">
          <HeartPulse className="w-4 h-4" />
          Departamento Médico & Controle de Carga
        </div>
        <div className="text-[10px] mb-2 text-slate-300 flex flex-wrap gap-x-2"><span>{club.players.length} atletas</span><span>Idade média {club.players.length?(club.players.reduce((n,p)=>n+p.age,0)/club.players.length).toFixed(1):'—'}</span><span className={energyTone(club.players.length?club.players.reduce((n,p)=>n+p.stamina,0)/club.players.length:0)}>⚡ {Math.round(club.players.reduce((n,p)=>n+p.stamina,0)/Math.max(1,club.players.length))}</span><span>Dir. {save.boardConfidence}% · Torc. {save.fanConfidence}%</span><span>Caixa R$ {club.budgetMillions.toFixed(1)} mi</span></div>
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-xs">
            <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800 sticky top-0 bg-[#111929]">
              <tr>
                <th className="text-left py-1.5">Atleta</th>
                <th className="text-left py-1.5">Setor</th>
                <th className="text-center py-1.5">Condição</th>
                <th className="text-center py-1.5">Risco de Lesão</th>
                <th className="text-right py-1.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {sortedByStamina.map((p) => (
                <tr key={p.id} className="border-b border-slate-800/60">
                  <td className="py-1.5 font-bold text-slate-100">#{p.shirtNumber ?? '—'} {p.name}</td>
                  <td className="py-1.5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${getMacroColor(p.macroPosition)}`}>
                      {positionLabel(p)}
                    </span>
                  </td>
                  <td className={`py-1.5 text-center font-bold ${energyTone(p.stamina)}`}>⚡ {p.stamina}</td>
                  <td className="py-1.5 text-center">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        p.injuryRisk === 'Elevado'
                          ? 'bg-rose-500/20 text-rose-300'
                          : p.injuryRisk === 'Médio'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {p.injuryRisk}
                    </span>
                  </td>
                  <td className="py-1.5 text-right text-[11px] text-slate-300">
                    {p.injuryDays > 0 ? `Lesionado (${p.injuryDays}d)` : 'Apto'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ABA 1: ELENCO POR 4 MACRO-POSIÇÕES + FICHA DO ATLETA
  const abilities = selectedPlayer ? matchAttributes(selectedPlayer.attributes) : undefined;
  const currentSlot = club.tactic.slots.find(s=>s.playerId === selectedPlayer?.id);
  const bestRoles = selectedPlayer
    ? ROLE_LIST.map((r) => ({ role: r, affinity: calculateRoleAffinity(selectedPlayer, r.id, currentSlot?.x) }))
        .sort((a, b) => b.affinity - a.affinity)
        .slice(0, 4)
    : [];

  return (
    <div className="h-full grid grid-cols-12 gap-3 overflow-hidden">
      {numbering && <ShirtNumbersDialog players={club.players} onChange={onShirtNumber} onClose={() => setNumbering(false)}/>}
      {/* Esquerda (7 cols): Lista do Elenco */}
      <div className="col-span-7 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
        <div className="squad-filters flex items-center justify-between mb-2">
          <div className="flex gap-1">
            {(['ALL', 'GOL', 'DEF', 'MEI', 'ATA'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMacroFilter(m)}
                className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition ${
                  macroFilter === m
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-[#090D16] text-slate-300 border border-slate-800'
                }`}
              >
                {m === 'ALL' ? `Todos (${club.players.length})` : <><span className="hidden lg:inline">{getMacroLabel(m)}</span><span className="lg:hidden">{m}</span></>}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1"><span className="text-[9px] text-slate-400">⇄ {received.length}</span><button type="button" className="rounded bg-slate-800 border border-slate-600 px-2 py-1 text-[10px] font-bold" onClick={() => setNumbering(true)}>👕 Numeração</button></div>
        </div>

        <div className="text-[10px] mb-2 text-slate-300 flex flex-wrap gap-x-2"><span>{club.players.length} atletas</span><span>Idade média {club.players.length?(club.players.reduce((n,p)=>n+p.age,0)/club.players.length).toFixed(1):'—'}</span><span className={energyTone(club.players.length?club.players.reduce((n,p)=>n+p.stamina,0)/club.players.length:0)}>⚡ {Math.round(club.players.reduce((n,p)=>n+p.stamina,0)/Math.max(1,club.players.length))}</span><span>Dir. {save.boardConfidence}% · Torc. {save.fanConfidence}%</span><span>Caixa R$ {club.budgetMillions.toFixed(1)} mi</span></div>
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="squad-list w-full text-[11px]">
            <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-800 sticky top-0 bg-[#111929]">
              <tr>
                <th className="text-left py-1.5 pr-1">Atleta</th>
                <th className="text-left py-1.5 px-1">Origem</th>
                <th className="text-left py-1.5 px-1">Função</th>
                <th className="text-center py-1.5 px-1">Id</th>
                <th className="text-center py-1.5 px-1">Nota</th>
                <th className="text-center py-1.5 px-1">OVR</th>
                <th className="text-center py-1.5 px-1">Fís</th>
                <th className="text-center py-1.5 px-1">Int.</th>
                <th className="text-right py-1.5 pl-1">Personalidade</th>
              </tr>
            </thead>
            <tbody>
              {filteredPlayers.map((p) => {
                const isSel = selectedPlayer?.id === p.id;
                const pInfo = PERSONALITIES[p.personality];
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPlayerId(p.id)}
                    className={`border-b border-slate-800/50 cursor-pointer transition ${
                      isSel ? 'bg-emerald-500/15' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-1.5 font-bold text-white flex items-center gap-1.5">
                      <PlayerAvatar
                        player={p}
                        jerseyColor={club.primaryColor}
                        size={22}
                        facepackEnabled={save.facepackEnabled}
                      />
                      <div className="min-w-0"><span className="block font-bold">#{p.shirtNumber ?? '—'} {p.name} {(['league','cup'] as const).map(comp=>{const d=disciplinary(p,comp);return d.suspended?<small key={comp} className="text-rose-300"> 🟥 {comp==='league'?'Liga':'Copa'} {d.suspended}j</small>:d.yellow===2?<small key={comp} className="text-yellow-300"> 🟨 Pendurado {comp==='league'?'Liga':'Copa'}</small>:null;})}</span>{p.loan&&<span className="text-[9px] text-cyan-300" title={`${ownerName(p)} · até ${p.loan.until}`}>⇄ Emprestado</span>}<span className="block text-[9px] font-normal text-slate-400">{p.nationality} · {topAttributes(p)} · Pé {p.preferredFoot[0]} · R$ {p.marketValue} mi · R$ {p.wageWeekly.toFixed(1)} mil/sem.</span></div>
                      {p.isNewgen && (
                        <span className="text-[8px] px-1 rounded bg-purple-500/25 text-purple-300 font-extrabold">
                          BASE
                        </span>
                      )}
                    </td>
                    <td className="py-1.5">
                      <span className={`whitespace-nowrap text-[9px] px-1.5 py-0.5 rounded border font-bold ${getMacroColor(p.macroPosition)}`}>
                        {positionLabel(p)}
                      </span>
                    </td>
                    <td className="py-1.5 text-slate-300">{ROLES[p.naturalRole].shortName}</td>
                    <td className="py-1.5 text-center text-slate-400">{p.age}</td>
                    <td className="py-1.5 text-center text-sky-300 font-bold">{averageRating(p)}</td>
                    <td className="py-1.5 text-center font-black text-emerald-400">{p.overall}</td>
                    <td className={`py-1.5 text-center font-bold whitespace-nowrap ${energyTone(p.stamina)}`} title={energyLabel(p.stamina)}>⚡ {Math.round(p.stamina)}</td>
                    <td
                      className={`py-1.5 text-center font-bold ${
                        (p.intimacy ?? 72) >= 70
                          ? 'text-sky-300'
                          : (p.intimacy ?? 72) >= 45
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {p.intimacy ?? 72}
                    </td>
                    <td className="py-1.5 text-right">
                      <span
                        className={`text-[10px] font-bold ${
                          pInfo.category === 'positiva'
                            ? 'text-emerald-300'
                            : pInfo.category === 'negativa'
                            ? 'text-rose-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {p.personality}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <section className="mt-3 space-y-1"><h3 className="text-xs text-cyan-300 font-bold">Jogadores que emprestei ({loans.length})</h3>{!loans.length&&<p className="text-xs text-slate-400">Nenhum jogador emprestado para outros clubes no momento.</p>}{loans.map(({club:destination,player:p})=><button key={p.id} type="button" onClick={()=>setSelectedPlayerId(p.id)} className={`w-full flex items-center gap-2 text-left rounded p-2 text-xs border ${selectedPlayerId===p.id?'border-cyan-400 bg-slate-800':'border-slate-800 bg-[#090D16]'}`}><PlayerAvatar player={p} jerseyColor={destination.primaryColor} size={28} facepackEnabled={save.facepackEnabled}/><span className="min-w-0 flex-1"><b>{p.name} · {positionLabel(p)}</b><span className="block text-cyan-300">{destination.name} · até fim de {p.loan!.until}</span><span className="block text-[10px] text-slate-400">{topAttributes(p)} · {p.age}a · R$ {p.marketValue} mi · R$ {p.loan!.originalWage} mil/sem. ({Math.round((1-p.loan!.share)*100)}% pago por nós)</span></span><span className="shrink-0 text-right"><span className="block text-sky-300">Nota {averageRating(p)}</span><b>OVR {p.overall}</b><span className={`block ${energyTone(p.stamina)}`}>⚡ {Math.round(p.stamina)}</span></span></button>)}</section>
        </div>
      </div>

      {/* Direita (5 cols): Ficha Completa do Jogador */}
      {selectedPlayer && (
        <div className="col-span-5 bg-[#111929] border border-slate-800 rounded-xl p-3.5 flex flex-col gap-2.5 overflow-y-auto">
          <div className="flex items-center gap-3 pb-2.5 border-b border-slate-800">
            <PlayerAvatar
              player={selectedPlayer}
              jerseyColor={selectedLoan?.club.primaryColor??club.primaryColor}
              size={58}
              facepackEnabled={save.facepackEnabled}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-black text-white truncate">#{selectedPlayer.shirtNumber ?? '—'} {selectedPlayer.name}</h3>
                {selectedPlayer.isNewgen && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/25 text-purple-200 font-bold">
                    NEWGEN
                  </span>
                )}
                {selectedPlayer.mentorRole && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-200 font-bold">
                    MENTOR
                  </span>
                )}
                {onUpdateSave && (() => {
                  const pinKind = selectedLoan ? 'emprestado' : 'promessa';
                  const pinned = Boolean(save.careerMemory?.pinnedStories.some(s => s.targetId === selectedPlayer.id));
                  return (
                    <button
                      type="button"
                      onClick={() => onUpdateSave(togglePinnedStory(save, { kind: pinKind, targetId: selectedPlayer.id, title: selectedPlayer.name }))}
                      className={`ml-auto px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer ${pinned ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}
                    >
                      {pinned ? '📌 Seguindo' : '📌 Seguir'}
                    </button>
                  );
                })()}
              </div>
              {selectedPlayer.loan&&<p className="text-[10px] text-cyan-300">{selectedLoan?`Cedido a ${selectedLoan.club.name}`:`Recebido de ${ownerName(selectedPlayer)}`} · até fim de {selectedPlayer.loan.until}</p>}
              <div className="text-[11px] text-slate-400">
                {positionLabel(selectedPlayer)} • {selectedPlayer.age} anos • {selectedPlayer.nationality}{' '}
                ({REGION_LABELS[selectedPlayer.region]})
              </div>
              <div className="text-[10px] text-cyan-200">{footLabel(selectedPlayer)} · {nextFootLevel(selectedPlayer)}</div>
              {currentSlot && <div className="text-[10px] mt-1 text-slate-300">
                <strong className="text-emerald-300">{currentSlot.label} · {ROLES[currentSlot.roleId].shortName} · {calculateRoleAffinity(selectedPlayer,currentSlot.roleId,currentSlot.x)}%</strong>
                <p>{roleReason(selectedPlayer,currentSlot.roleId,currentSlot.x)}</p>
              </div>}
              <div className="flex items-center gap-2 mt-1 text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-extrabold">
                  OVR {selectedPlayer.overall} / POT {selectedPlayer.potential}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-semibold">
                  Valor R$ {selectedPlayer.marketValue}M
                </span>
              </div>
            </div>
          </div>

          {selectedPlayer.stats.actions && <section className="bg-[#0B111E] border border-slate-800 rounded-lg p-2.5 text-xs">
            <b>Produção na temporada</b>
            <div className="grid grid-cols-2 gap-1.5 mt-1 text-slate-300">
              <span>Passes {selectedPlayer.stats.actions.completed}/{selectedPlayer.stats.actions.passes}</span>
              <span>Interceptações {selectedPlayer.stats.actions.interceptions}</span>
              <span>Desarmes {selectedPlayer.stats.actions.tackles}</span>
              <span>Chutes {selectedPlayer.stats.actions.shots}</span>
              <span>Distância {(selectedPlayer.stats.actions.metres / 1000).toFixed(1)} km</span>
              <span>Sprints {selectedPlayer.stats.actions.sprints}</span>
            </div>
          </section>}
          {/* Personalidade */}
          <div className="bg-[#0B111E] border border-slate-800 rounded-lg p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-400 uppercase flex items-center gap-1">
                <ShieldAlert className="w-3 h-3 text-amber-400" />
                Personalidade
              </span>
              <span
                className={`font-extrabold ${
                  PERSONALITIES[selectedPlayer.personality].category === 'positiva'
                    ? 'text-emerald-400'
                    : PERSONALITIES[selectedPlayer.personality].category === 'negativa'
                    ? 'text-rose-400'
                    : 'text-slate-200'
                }`}
              >
                {selectedPlayer.personality}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {PERSONALITIES[selectedPlayer.personality].shortEffect}
              {ambitious(selectedPlayer)&&<strong className="block text-amber-300">Super Ambicioso · Pode pedir saída para um clube maior se tiver nível para disputar a posição.</strong>}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[10px]">{[['Confiança em campo',selectedPlayer.matchConfidence??selectedPlayer.morale],['Moral',selectedPlayer.morale],['Condição',selectedPlayer.stamina]].map(([label,value])=><div key={label} className="bg-[#090D16] rounded p-1.5"><div className="text-slate-400">{label}</div><b className={Number(value)<50?'text-rose-300':'text-emerald-300'}>{value}%</b></div>)}</div>
            {/* Intimidade com o Treinador */}
            <div className="mt-2 pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400 font-bold">Intimidade com Você (Relacionamento)</span>
                <span
                  className={`font-black ${
                    (selectedPlayer.intimacy ?? 72) >= 70
                      ? 'text-emerald-400'
                      : (selectedPlayer.intimacy ?? 72) >= 45
                      ? 'text-amber-300'
                      : 'text-rose-400'
                  }`}
                >
                  {selectedPlayer.intimacy ?? 72}%
                </span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full ${
                    (selectedPlayer.intimacy ?? 72) >= 70
                      ? 'bg-emerald-400'
                      : (selectedPlayer.intimacy ?? 72) >= 45
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${selectedPlayer.intimacy ?? 72}%` }}
                />
              </div>
            </div>
          </div>

          {/* Histórico de carreira do atleta (Etapa 4) */}
          {(selectedPlayer.careerHistory?.length ?? 0) > 0 && (
            <div className="bg-[#0B111E] border border-slate-800 rounded-lg p-2 text-[10px] space-y-1">
              <b className="text-sky-300 uppercase">Histórico de Temporadas</b>
              {selectedPlayer.careerHistory!.slice(-5).reverse().map((h, i) => (
                <div key={i} className="flex items-center justify-between text-slate-300 border-t border-slate-800/70 pt-0.5">
                  <span>{h.year} · <b>{h.clubName}</b>{h.managerName ? ` (${h.managerName.split(' ')[0]})` : ''}</span>
                  <span>{h.jogos}j · {h.gols}g · {h.assistencias}a · ★{h.avgRating}</span>
                </div>
              ))}
            </div>
          )}

          {/* Análise de destinos de empréstimo para jovens (Etapa 5 / PDF p.8) */}
          {selectedPlayer.age <= 22 && !selectedPlayer.loan && (
            <div className="bg-[#0B111E] border border-cyan-500/30 rounded-lg p-2 text-[10px] space-y-1">
              <button type="button" onClick={() => setShowLoanAnalysis(v => !v)} className="w-full flex items-center justify-between font-bold text-cyan-300 cursor-pointer">
                <span>⇄ Analisar Concorrência p/ Empréstimo (Sub-22)</span>
                <span>{showLoanAnalysis ? '▲' : '▼'}</span>
              </button>
              {showLoanAnalysis && analyzeLoanDestinations(save, club, selectedPlayer).map(opt => (
                <div key={opt.clubId} className="flex items-center justify-between border-t border-slate-800/70 pt-1 text-slate-300">
                  <span><b>{opt.clubName}</b> (Série {opt.division}) · {opt.competitorsBetter} melhor(es) na pos.</span>
                  <span className={opt.expectedRole === 'Titular imediato' ? 'text-emerald-300 font-bold' : 'text-amber-300'}>{opt.expectedRole} ({Math.round(opt.wageShare * 100)}% sal.)</span>
                </div>
              ))}
            </div>
          )}

          {/* Melhores Funções Dinâmicas */}
          <div>
            <div className="text-[10px] uppercase font-bold text-emerald-400 mb-1">
              Afinidade · {currentSlot ? 'na vaga '+currentSlot.label : 'lado de origem'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {bestRoles.map(({ role, affinity }) => (
                <div
                  key={role.id}
                  className="bg-[#0B111E] border border-slate-800 rounded px-2 py-1.5 flex items-center justify-between text-[11px]"
                >
                  <span className="text-slate-200 font-semibold truncate">{role.shortName}</span>
                  <span className="font-black text-emerald-400">{affinity}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Atributos principais (1–20 estilo FM) */}
          <div>
            <div className="text-[10px] uppercase font-bold text-sky-400 mb-1">Atributos (1–20)</div>
            <div className="grid grid-cols-3 gap-1 text-[10px]">
              {(
                [
                  ['Finalização', selectedPlayer.attributes.finalizacao],
                  ['Passe', selectedPlayer.attributes.passe],
                  ['Visão', selectedPlayer.attributes.visao],
                  ['Drible', selectedPlayer.attributes.drible],
                  ['Desarme', selectedPlayer.attributes.desarme],
                  ['Marcação', selectedPlayer.attributes.marcacao],
                  ['Jogo c/ Pés', selectedPlayer.attributes.jogoComPes],
                  ['Reflexos', selectedPlayer.attributes.reflexos],
                  ['Velocidade', selectedPlayer.attributes.velocidade],
                  ['Resistência', selectedPlayer.attributes.resistencia],
                  ['Força', selectedPlayer.attributes.forca],
                  ['Agressiv.', selectedPlayer.attributes.agressividade],
                  ['Decisões', selectedPlayer.attributes.decisoes],
                  ['Determin.', selectedPlayer.attributes.determinacao],
                  ['Liderança', selectedPlayer.attributes.lideranca],
                  ['Posicionamento', selectedPlayer.attributes.posicionamento],
                  ['Antecipação', selectedPlayer.attributes.antecipacao],
                  ['Aceleração', abilities!.acceleration],
                  ['Agilidade', abilities!.agilidade],
                  ['Primeiro toque', abilities!.primeiroToque],
                  ['Equilíbrio', abilities!.equilibrio],
                  ['Compostura', abilities!.compostura],
                  ['Concentração', abilities!.concentracao],
                  ['Cabeceio', abilities!.cabeceio],
                  ...(selectedPlayer.macroPosition === 'GOL' ? [['Alcance', abilities!.alcance] as const] : []),
                ] as const
              ).map(([label, val]) => (
                <div
                  key={label}
                  className="bg-[#090D16] border border-slate-800/80 rounded px-2 py-1 flex items-center justify-between"
                >
                  <span className="text-slate-400">{label}</span>
                  <span
                    className={`font-black ${
                      val >= 16 ? 'text-emerald-400' : val >= 12 ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
