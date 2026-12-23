import {marketClub} from '../engine/marketClubs';
import { CareerWeek } from './CareerWeek';
import {fixtureKickoff} from '../engine/fixtureTime';
import React, {useState} from 'react';
import { MatchAuditHistory } from './MatchAuditView';
import { BETA_ENGINE_AUDIT_ENABLED } from '../engine/matchAudit';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  Flame,
  HeartPulse,
  Lock,
  Newspaper,
  Play,
  Rocket,
  Shield,
  Star,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { getBargainingPower } from '../engine/careerEvents';
import { getRivalScoutReport } from '../engine/facilities';
import { calculateStandings, formatBrDate } from '../engine/seasonEngine';
import type { Club, Fixture, GameSave } from '../engine/types';
import { Avatar3D, clubToBrandInfo } from './Avatar3D';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';

interface DashboardViewProps {
  save: GameSave;
  userClub: Club;
  subTab: string;
  nextFixture: Fixture | null;
  onAdvance: (date:string)=>void;
  onUpdate: (save:GameSave)=>void;
  onGoToMatch: () => void;
  onQuickSimulateMatch: () => void;
  onNavigate: (section: string, subTab?: string) => void;
  onStartNextSeason?: () => void;
  onOpenClubOffers?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  save,
  userClub,
  subTab,
  nextFixture,
  onGoToMatch, onAdvance, onUpdate,
  onQuickSimulateMatch,
  onNavigate,
  onStartNextSeason,
  onOpenClubOffers,
}) => {
  const [auditFixture,setAuditFixture]=useState<string|null>(null);
  const standings = calculateStandings(save.clubs, save.fixtures);
  const clubMap = new Map(save.clubs.map((c) => [c.id, c]));

  const oppClub = nextFixture
    ? clubMap.get(nextFixture.homeClubId === userClub.id ? nextFixture.awayClubId : nextFixture.homeClubId) ?? null
    : null;
  const isHome = nextFixture?.homeClubId === userClub.id;

  const userRank = standings.findIndex((r) => r.clubId === userClub.id) + 1;

  const highRiskPlayers = userClub.players
    .filter((p) => p.injuryDays > 0 || p.injuryRisk === 'Elevado' || p.stamina < 80)
    .sort((a, b) => a.stamina - b.stamina)
    .slice(0, 5);

  const topScorer = [...userClub.players].sort((a, b) => b.stats.gols - a.stats.gols || b.overall - a.overall)[0];
  const topAssists = [...userClub.players].sort(
    (a, b) => b.stats.assistencias - a.stats.assistencias || b.attributes.passe - a.attributes.passe
  )[0];
  const bestRating = [...userClub.players].sort((a, b) => {
    const rA = a.stats.jogos > 0 ? a.stats.notaAcumulada / a.stats.jogos : a.overall / 12;
    const rB = b.stats.jogos > 0 ? b.stats.notaAcumulada / b.stats.jogos : b.overall / 12;
    return rB - rA;
  })[0];

  if (subTab === 'perfil') {
    const userRow = standings.find((r) => r.clubId === userClub.id);
    const power = getBargainingPower(save.managerLevel);
    return (
      <div className="h-full grid grid-cols-12 gap-3 overflow-hidden">
        <div className="col-span-5 bg-[#111929] border border-slate-800 rounded-xl p-4 flex flex-col gap-3 overflow-y-auto">
          <div className="flex items-center gap-3">
            <Avatar3D
              config={save.managerAvatar}
              clubBrand={clubToBrandInfo(userClub)}
              mood="feliz"
              animation="idle"
              cameraFocus="bust"
              scenePreset="studio"
              interactive={true}
              showControls={true}
              use3D={save.use3DAvatars}
              width={158}
              height={172}
            />
            <div className="min-w-0">
              <div className="text-base font-extrabold text-white truncate">{save.managerName}</div>
              <div className="text-xs text-emerald-400 font-semibold">{save.managerHandle}</div>
              <div className="text-[11px] text-amber-300 font-bold mt-0.5">
                {power.label} • Barganha {power.pct}%
              </div>
              <div className="text-[11px] text-slate-400">
                Técnico do {userClub.name} • {save.managerNationality}
              </div>
            </div>
          </div>

          {/* Confiança Diretoria & Torcida */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-[#090D16] border border-slate-800 rounded-lg p-2.5">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Diretoria</span>
                <span className={save.boardConfidence < 40 ? 'text-rose-400 font-black' : 'text-emerald-400 font-black'}>
                  {save.boardConfidence}%
                </span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full ${save.boardConfidence < 40 ? 'bg-rose-500' : 'bg-emerald-400'}`}
                  style={{ width: `${save.boardConfidence}%` }}
                />
              </div>
            </div>
            <div className="bg-[#090D16] border border-slate-800 rounded-lg p-2.5">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Torcida</span>
                <span className={save.fanConfidence < 40 ? 'text-rose-400 font-black' : 'text-sky-400 font-black'}>
                  {save.fanConfidence}%
                </span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full ${save.fanConfidence < 40 ? 'bg-rose-500' : 'bg-sky-400'}`}
                  style={{ width: `${save.fanConfidence}%` }}
                />
              </div>
            </div>
          </div>

          {(save.confidenceHistory??[]).length>0&&<div className="bg-[#090D16] border border-slate-800 rounded-lg p-2"><div className="text-[10px] font-bold text-slate-300 mb-1">Histórico de confiança</div>{save.confidenceHistory!.slice(0,6).map(e=><div key={e.id} className="text-[10px] py-1 border-b border-slate-800 flex items-center justify-between gap-2"><span className="text-slate-300">R{e.round} · {e.reason}</span><span className="shrink-0">Dir <b className={e.board<0?'text-rose-300':'text-emerald-300'}>{e.board>0?'+':''}{e.board}</b> · Tor <b className={e.fans<0?'text-rose-300':'text-emerald-300'}>{e.fans>0?'+':''}{e.fans}</b></span></div>)}</div>}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-[#090D16] border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">Posição Atual</div>
              <div className="text-lg font-black text-emerald-400">{userRank}º lugar</div>
            </div>
            <div className="bg-[#090D16] border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">Retrospecto</div>
              <div className="text-sm font-bold text-white mt-1">
                {userRow?.won ?? 0}V • {userRow?.drawn ?? 0}E • {userRow?.lost ?? 0}D
              </div>
            </div>
            <div className="bg-[#090D16] border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">Caixa do Clube</div>
              <div className="text-sm font-bold text-amber-300 mt-1">R$ {userClub.budgetMillions}M</div>
            </div>
            <div className="bg-[#090D16] border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">Familiaridade Tática</div>
              <div className="text-sm font-bold text-sky-300 mt-1">{userClub.tactic.familiarity}%</div>
            </div>
          </div>
        </div>

        <div className="col-span-7 bg-[#111929] border border-slate-800 rounded-xl p-4 overflow-y-auto space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Visão da Diretoria & Acordo da Temporada {save.seasonYear}
          </div>
          <div className="bg-[#090D16] border border-slate-800 rounded-lg p-3 flex items-center justify-between">
            <div>
              <div className="font-bold text-white text-xs">Objetivo Acordado na {save.leagueName}</div>
              <div className="text-[11px] text-emerald-300 font-semibold mt-0.5">{save.seasonObjective.label}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Presidente: {userClub.presidentName} • Meta máxima: Top {save.seasonObjective.targetMaxRank}
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                userRank <= save.seasonObjective.targetMaxRank
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {userRank <= save.seasonObjective.targetMaxRank ? 'Dentro da Meta ✓' : 'Abaixo da Meta'}
            </span>
          </div>
          {save.boardProbation?.active && (
            <div className="bg-amber-950/45 border border-amber-500/60 rounded-lg p-3 text-xs text-amber-100">
              <div className="font-black uppercase text-amber-300 flex items-center gap-1.5">
                <Lock className="w-4 h-4" />
                Período de Provação Ativo (Atrito na Reunião)
              </div>
              <div className="mt-1 text-[11px] leading-snug">
                Obras de infraestrutura congeladas até a Rodada 5. Some{' '}
                <strong className="text-emerald-300">{save.boardProbation.targetPoints} pontos</strong> para liberar
                antes e recuperar <strong>+12% de Confiança</strong>! Progresso:{' '}
                <strong className="text-amber-300">
                  {save.boardProbation.pointsEarned}/{save.boardProbation.targetPoints} pts
                </strong>{' '}
                em {save.boardProbation.matchesPlayed}/{save.boardProbation.matchesTotal} jogos.
              </div>
            </div>
          )}
          {save.emergencyChallenge?.active && (
            <div className="bg-rose-950/50 border border-rose-500/60 rounded-lg p-3 text-xs text-rose-200">
              <div className="font-black uppercase text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Desafio de Emergência Ativo ({save.emergencyChallenge.source})
              </div>
              <div className="mt-1">
                {save.emergencyChallenge.description} Progresso:{' '}
                <strong className="text-amber-300">
                  {save.emergencyChallenge.pointsEarned}/{save.emergencyChallenge.targetPoints} pts
                </strong>{' '}
                em {save.emergencyChallenge.matchesPlayed}/{save.emergencyChallenge.matchesTotal} jogos.
              </div>
            </div>
          )}
          <div className="bg-[#090D16] border border-slate-800 rounded-lg p-3 flex items-center justify-between text-xs">
            <div>
              <div className="font-bold text-white">Desenvolver Jovens da Base (Newgens)</div>
              <div className="text-[11px] text-slate-400">
                {save.seasonObjective.youthFocusPromised
                  ? 'Compromisso oficial firmado com a diretoria! Use Mentoria e Categorias de Base.'
                  : 'Manter grupos de mentoria ativos com líderes do elenco (Cidadão Modelo / Profissional Exemplar).'}
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-bold">
              {save.mentoringGroups.length} grupo(s)
            </span>
          </div>
        </div>
      </div>
    );
  }

  const bid = save.incomingBids?.[0];
  const week = nextFixture && <>
    {bid && <button className="mb-2 rounded-lg px-3 py-2 text-xs text-amber-200 bg-amber-950/50 border border-amber-700 text-left font-bold" onClick={()=>onNavigate('transferencias','propostas')}>
      {marketClub(save,bid.buyerId)?.name} quer {userClub.players.find(p=>p.id===bid.playerId)?.name} · Até {formatBrDate(bid.expires)} · Ver proposta →
    </button>}
    <CareerWeek key={save.currentDateIso} save={save} club={userClub} fixture={nextFixture} advance={onAdvance} update={onUpdate}/></>;
  if (subTab === 'agenda') {
    if(auditFixture)return <MatchAuditHistory saveId={save.id} year={save.seasonYear} fixtureId={auditFixture} onClose={()=>setAuditFixture(null)}/>;
    const clubFixtures = [...save.fixtures,...save.cupFixtures].filter(
      (f) => f.homeClubId === userClub.id || f.awayClubId === userClub.id
    ).sort((a,b)=>a.dateIso.localeCompare(b.dateIso));
    return (
      <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-3.5 flex flex-col overflow-hidden">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2 flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5" />
          Agenda do {userClub.name} — {save.leagueName} {save.seasonYear}
        </div>
        {week}
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {clubFixtures.map((f) => {
            const home = clubMap.get(f.homeClubId);
            const away = clubMap.get(f.awayClubId);
            if (!home || !away) return null;
            const isNext = nextFixture?.id === f.id;
            return (
              <div
                key={f.id}
                className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between ${
                  isNext
                    ? 'bg-emerald-500/15 border-emerald-500/50'
                    : 'bg-[#0B111E] border-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-2 w-44 text-[10px] text-slate-400">
                  <span className="font-bold text-slate-300">{f.competition==='cup'?'Copa':'Rod '+f.round}</span>
                  <span>{formatBrDate(f.dateIso)} · {fixtureKickoff(f)}</span>
                </div>
                <div className="flex items-center gap-2 flex-1 justify-center">
                  <span className={`font-bold ${home.id === userClub.id ? 'text-emerald-300' : 'text-slate-200'}`}>
                    {home.name}
                  </span>
                  <ClubBadge club={home} size={20} />
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-black min-w-[46px] text-center">
                    {f.played ? `${f.homeGoals} - ${f.awayGoals}` : 'vs'}
                  </span>
                  <ClubBadge club={away} size={20} />
                  <span className={`font-bold ${away.id === userClub.id ? 'text-emerald-300' : 'text-slate-200'}`}>
                    {away.name}
                  </span>
                </div>
                <div className="w-24 text-right text-[10px]">
                  {isNext ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 font-extrabold">PRÓXIMO</span>
                  ) : f.played ? (
                    BETA_ENGINE_AUDIT_ENABLED ? <button className="text-amber-300 underline" onClick={()=>setAuditFixture(f.id)}>Log (%)</button> : <span className="text-slate-400">Encerrado</span>
                  ) : (
                    <span className="text-slate-500">Agendado</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Visão Geral (Dashboard estilo FM26/27 idêntico à referência em paisagem!)
  return (
    <div className="h-full flex flex-col overflow-y-auto">
    {week}
    <div className="flex-1 min-h-[490px] grid grid-cols-12 grid-rows-12 gap-2.5">
      {/* Esquerda (4 cols, 7 rows): Classificação */}
      <div className="col-span-4 row-span-7 bg-[#111929] border border-slate-800/90 rounded-xl p-2.5 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-1.5">
          <button
            onClick={() => onNavigate('competicoes', 'tabela')}
            className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 hover:underline cursor-pointer"
          >
            Classificação ›
          </button>
          <span className="text-[10px] text-slate-400">Rodada {save.currentRound}</span>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <table className="w-full table-fixed text-[10.5px]">
            <thead className="text-[9.5px] text-slate-500 border-b border-slate-800 sticky top-0 bg-[#111929]">
              <tr>
                <th className="text-left py-1 w-4">#</th>
                <th className="text-left py-1">Clube</th>
                <th className="text-center py-1 w-5">J</th>
                <th className="text-center py-1 w-6">SG</th>
                <th className="text-right py-1 w-7">PTS</th>
              </tr>
            </thead>
            <tbody>
              {standings.slice(0, 10).map((row, idx) => {
                const club = clubMap.get(row.clubId);
                if (!club) return null;
                const isUser = club.id === userClub.id;
                const gd = row.goalsFor - row.goalsAgainst;
                return (
                  <tr
                    key={row.clubId}
                    className={`border-b border-slate-800/50 ${
                      isUser ? 'bg-emerald-500/15 text-emerald-200 font-bold' : 'text-slate-300'
                    }`}
                  >
                    <td className="py-1 font-bold text-[10px]">
                      <span
                        className={`inline-block w-4 text-center rounded ${
                          idx < 4 ? 'text-emerald-400' : idx >= 16 ? 'text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <ClubBadge club={club} size={16} />
                        <span className="truncate">{club.name}</span>
                      </div>
                    </td>
                    <td className="text-center py-1 text-slate-400">{row.played}</td>
                    <td className="text-center py-1 text-slate-400">{gd > 0 ? `+${gd}` : gd}</td>
                    <td className="text-right py-1 font-extrabold text-white">{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Centro (5 cols, 7 rows): Próximo Jogo (Hero Card igual ao FM!) */}
      <div className="col-span-5 row-span-7 bg-gradient-to-b from-[#132338] via-[#0F1A2C] to-[#0B1220] border border-slate-700/80 rounded-xl p-3 flex flex-col justify-between relative overflow-y-auto">
        <div
          className="absolute inset-x-0 top-0 h-1"
          style={{ background: `linear-gradient(90deg, ${userClub.primaryColor}, ${oppClub?.primaryColor ?? '#10B981'})` }}
        />

        <div className="flex items-center justify-between text-[10px] gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-extrabold uppercase tracking-wider text-emerald-400 truncate">
              {nextFixture?.competition === 'cup'
                ? `🏆 COPA • ${nextFixture.cupStage}`
                : `PRÓXIMO JOGO • ROD ${nextFixture?.round ?? save.currentRound}`}
            </span>
            {nextFixture?.isDerby && (
              <span className="px-1.5 py-0.2 rounded bg-rose-500/25 border border-rose-500/50 text-rose-300 text-[9px] font-black inline-flex items-center gap-0.5 shrink-0">
                <Flame className="w-2.5 h-2.5" />
                CLÁSSICO
              </span>
            )}
          </div>
          <span className="text-slate-300 font-semibold shrink-0">
            {nextFixture ? `${formatBrDate(nextFixture.dateIso)} · ${fixtureKickoff(nextFixture)}` : 'Fim da Temporada'}
          </span>
        </div>

        {save.boardProbation?.active && !save.emergencyChallenge?.active && (
          <div
            onClick={() => onNavigate('clube', 'estrutura')}
            className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/60 text-[10px] font-extrabold text-amber-200 flex items-center justify-between gap-1 cursor-pointer hover:bg-amber-500/25 transition"
          >
            <span className="truncate flex items-center gap-1">
              <Lock className="w-3 h-3 text-amber-400 shrink-0" />
              Provação: {save.boardProbation.pointsEarned}/{save.boardProbation.targetPoints} pts (Obras travadas)
            </span>
            <span className="shrink-0">
              {save.boardProbation.matchesPlayed}/{save.boardProbation.matchesTotal}j
            </span>
          </div>
        )}

        {save.emergencyChallenge?.active && (
          <div className="px-2 py-1 rounded-lg bg-rose-500/20 border border-rose-500/60 text-[10px] font-extrabold text-rose-200 flex items-center justify-between">
            <span className="truncate">
              🚨 Emergência: {save.emergencyChallenge.pointsEarned}/{save.emergencyChallenge.targetPoints} pts
            </span>
            <span className="shrink-0">
              ({save.emergencyChallenge.matchesPlayed}/{save.emergencyChallenge.matchesTotal} jogos)
            </span>
          </div>
        )}

        {nextFixture && oppClub ? (
          <>
            <div className="flex items-center justify-between gap-1 py-0.5">
              <div className="flex flex-col items-center gap-0.5 flex-1 min-w-0 text-center">
                <ClubBadge club={isHome ? userClub : oppClub} size={40} />
                <div className="text-[11px] font-extrabold text-white leading-tight truncate w-full">
                  {(isHome ? userClub : oppClub).name}
                </div>
                <span className="text-[9px] text-slate-400">Mandante</span>
              </div>

              <div className="flex flex-col items-center shrink-0 px-1">
                <div className="text-base font-black tracking-widest text-slate-200">VS</div>
                <div className="text-[9px] text-slate-400 text-center max-w-[90px] truncate mt-0.5">
                  {(isHome ? userClub : oppClub).stadium}
                </div>
              </div>

              <div className="flex flex-col items-center gap-0.5 flex-1 min-w-0 text-center">
                <ClubBadge club={isHome ? oppClub : userClub} size={40} />
                <div className="text-[11px] font-extrabold text-white leading-tight truncate w-full">
                  {(isHome ? oppClub : userClub).name}
                </div>
                <span className="text-[9px] text-slate-400">Visitante</span>
              </div>
            </div>

            {/* Análise do Técnico Adversário + Retrato 3D Único (Anti-Clone!) + Dossiê Sala de Scout */}
            <div className="bg-[#090D16]/85 border border-slate-800 rounded-lg px-2 py-1.5 flex items-center gap-2">
              {oppClub.manager.avatar && (
                <Avatar3D
                  config={oppClub.manager.avatar}
                  clubBrand={clubToBrandInfo(oppClub)}
                  mood="serio"
                  animation="idle"
                  cameraFocus="face"
                  scenePreset="studio"
                  interactive={false}
                  use3D={save.use3DAvatars}
                  width={54}
                  height={56}
                  className="shrink-0"
                />
              )}
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center justify-between gap-1">
                  <div className="text-[11px] font-bold text-white flex items-center gap-1.5 truncate">
                    <span className="truncate">{oppClub.manager.name}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-400 text-[10px] bg-amber-500/15 px-1.5 py-0.2 rounded shrink-0">
                      {oppClub.manager.stars}
                      <Star className="w-2.5 h-2.5 fill-current" />
                    </span>
                  </div>
                  <span className="text-[9px] text-sky-400 font-bold shrink-0">
                    🔭 Scout Nv.{userClub.facilities?.scoutingLab.level ?? 1}
                  </span>
                </div>
                <div className="text-[9.5px] text-slate-300 leading-snug line-clamp-2">
                  {getRivalScoutReport(oppClub, userClub.facilities?.scoutingLab.level ?? 1).slice(-1)[0]}
                </div>
              </div>
            </div>

            <div className="flex gap-1">
              <button
                onClick={() => onNavigate('taticas', 'campinho')}
                className="px-1.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-100 flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition"
              >
                <Shield className="w-3 h-3 text-amber-400" />
                Tática
              </button>
              <button
                onClick={onQuickSimulateMatch}
                className="px-1.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 text-[10px] font-extrabold flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition"
                title="Revisar e confirmar a simulação sem acompanhar a partida"
              >
                <Zap className="w-3 h-3 fill-current" />
                Simular
              </button>
              <button
                onClick={onGoToMatch}
                className="flex-1 min-w-0 py-1.5 px-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10.5px] font-black uppercase tracking-wide flex items-center justify-center gap-1 whitespace-nowrap shadow-lg shadow-emerald-950/60 cursor-pointer transition"
              >
                <Play className="w-3 h-3 fill-current shrink-0" />
                {save.currentDateIso<nextFixture.dateIso?'Avançar':'Preparar jogo'}
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-3 space-y-2.5">
            <div className="text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              Temporada {save.seasonYear} concluída! ({userRank}º lugar)
            </div>
            {onStartNextSeason && (
              <button
                onClick={onStartNextSeason}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Rocket className="w-4 h-4" />
                Iniciar Temporada {save.seasonYear + 1} (Nova Reunião & Base)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Direita (3 cols, 7 rows): Confiança + Propostas + Destaques do Elenco */}
      <div className="col-span-3 row-span-7 bg-[#111929] border border-slate-800/90 rounded-xl p-2.5 flex flex-col justify-between overflow-hidden gap-1.5">
        {/* Confiança Diretoria & Torcida */}
        <div className="grid grid-cols-2 gap-1.5 shrink-0">
          <div
            onClick={() => onNavigate('inicio', 'perfil')}
            className="bg-[#090D16] border border-slate-800 rounded-lg px-1.5 py-1 cursor-pointer"
          >
            <div className="flex justify-between gap-1 text-[9px] text-slate-400 font-bold">
              <span>Dir.</span>
              <span className={save.boardConfidence < 40 ? 'text-rose-400' : 'text-emerald-400'}>
                {save.boardConfidence}%
              </span>
            </div>
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden mt-0.5">
              <div
                className={`h-full ${save.boardConfidence < 40 ? 'bg-rose-500' : 'bg-emerald-400'}`}
                style={{ width: `${save.boardConfidence}%` }}
              />
            </div>
          </div>
          <div
            onClick={() => onNavigate('inicio', 'perfil')}
            className="bg-[#090D16] border border-slate-800 rounded-lg px-1.5 py-1 cursor-pointer"
          >
            <div className="flex justify-between gap-1 text-[9px] text-slate-400 font-bold">
              <span>Torc.</span>
              <span className={save.fanConfidence < 40 ? 'text-rose-400' : 'text-sky-400'}>{save.fanConfidence}%</span>
            </div>
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden mt-0.5">
              <div
                className={`h-full ${save.fanConfidence < 40 ? 'bg-rose-500' : 'bg-sky-400'}`}
                style={{ width: `${save.fanConfidence}%` }}
              />
            </div>
          </div>
        </div>

        {save.pendingClubOffers.length > 0 && onOpenClubOffers && (
          <button
            onClick={onOpenClubOffers}
            className="w-full py-1 px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-300 text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer shrink-0"
          >
            <Briefcase className="w-3 h-3" />
            {save.pendingClubOffers.length} Proposta(s) de Clube!
          </button>
        )}

        <div className="flex items-center justify-between shrink-0">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-400 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Dados do Elenco
          </span>
        </div>

        <div className="space-y-1 flex-1 overflow-y-auto">
          {[
            {
              label: 'Artilheiro',
              player: topScorer,
              stat: `${topScorer?.stats.gols ?? 0} gols`,
              accent: 'text-emerald-400',
            },
            {
              label: 'Melhor Nota',
              player: bestRating,
              stat:
                bestRating && bestRating.stats.jogos > 0
                  ? (bestRating.stats.notaAcumulada / bestRating.stats.jogos).toFixed(2)
                  : `OVR ${bestRating?.overall ?? 0}`,
              accent: 'text-amber-300',
            },
            {
              label: 'Assistências',
              player: topAssists,
              stat: `${topAssists?.stats.assistencias ?? 0} assist.`,
              accent: 'text-sky-300',
            },
          ].map((item) => (
            <div
              key={item.label}
              onClick={() => onNavigate('plantel', 'elenco')}
              className="bg-[#0B111E] border border-slate-800/80 hover:border-slate-600 rounded-lg px-2 py-1.5 flex items-center gap-1.5 cursor-pointer transition"
            >
              {item.player && (
                <PlayerAvatar
                  player={item.player}
                  jerseyColor={userClub.primaryColor}
                  size={28}
                  facepackEnabled={save.facepackEnabled}
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[8.5px] uppercase tracking-wider text-slate-400 font-bold leading-none">
                  {item.label}
                </div>
                <div className="text-[11px] font-bold text-white truncate leading-tight mt-0.5">
                  {item.player?.name ?? '—'}
                </div>
                <div className={`text-[10px] font-extrabold leading-none ${item.accent}`}>{item.stat}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rodapé Esquerda (7 cols, 5 rows): Últimas Notícias / Twitter da Bola */}
      <div className="col-span-7 row-span-5 bg-[#111929] border border-slate-800/90 rounded-xl p-2.5 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-1.5">
          <button
            onClick={() => onNavigate('social', 'feed')}
            className="text-[11px] font-extrabold uppercase tracking-wider text-purple-400 hover:underline flex items-center gap-1.5 cursor-pointer"
          >
            <Newspaper className="w-3.5 h-3.5" />
            Twitter da Bola & Notícias ›
          </button>
          <span className="text-[10px] text-slate-400">
            Seguindo {save.socialAccounts.filter((a) => a.following).length} páginas
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 flex-1 overflow-y-auto">
          {save.socialPosts.slice(0, 4).map((post) => {
            const acc = save.socialAccounts.find((a) => a.id === post.accountId);
            return (
              <div
                key={post.id}
                onClick={() => onNavigate('social', 'feed')}
                className="bg-[#0B111E] border border-slate-800/80 hover:border-purple-500/40 rounded-lg p-2 cursor-pointer transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-200 truncate">
                      {acc?.name ?? 'Portal'}{' '}
                      <span className="text-slate-500 font-normal">{acc?.handle}</span>
                    </span>
                    <span className="text-slate-500 shrink-0 ml-1">{post.dateLabel}</span>
                  </div>
                  {post.headline && (
                    <div className="text-[11px] font-bold text-emerald-300 mt-0.5 line-clamp-1">{post.headline}</div>
                  )}
                  <p className="text-[10px] text-slate-300 mt-0.5 line-clamp-2 leading-snug">{post.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rodapé Direita (5 cols, 5 rows): Depto. Médico */}
      <div className="col-span-5 row-span-5 bg-[#111929] border border-slate-800/90 rounded-xl p-2.5 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-1.5">
          <button
            onClick={() => onNavigate('plantel', 'medico')}
            className="text-[11px] font-extrabold uppercase tracking-wider text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <HeartPulse className="w-3.5 h-3.5" />
            Depto. Médico ›
          </button>
          <span className="text-[10px] text-slate-400">
            Lesões: {userClub.players.filter((p) => p.injuryDays > 0).length} • Em risco:{' '}
            {userClub.players.filter((p) => p.injuryRisk === 'Elevado').length}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          {highRiskPlayers.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-emerald-400 font-semibold">
              ✅ Todo o elenco está fisicamente pronto!
            </div>
          ) : (
            highRiskPlayers.map((p) => (
              <div
                key={p.id}
                className="bg-[#0B111E] border border-slate-800/80 rounded px-2.5 py-1.5 flex items-center justify-between text-[11px]"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-100 truncate">{p.name}</div>
                  <div className="text-[10px] text-slate-400">Condição física: {Math.round(p.stamina)}%</div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    p.injuryDays > 0
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {p.injuryDays > 0 ? `${p.injuryDays}d fora` : 'Risco Elevado'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
    </div>
  );
};
