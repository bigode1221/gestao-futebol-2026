import { MatchAuditHistory } from './MatchAuditView';
import { BETA_ENGINE_AUDIT_ENABLED } from '../engine/matchAudit';
import {fixtureKickoff} from '../engine/fixtureTime';
import React, { useState } from 'react';
import { Award, Calendar, Globe2, Star, Trophy } from 'lucide-react';
import { calculateStandings, formatBrDate } from '../engine/seasonEngine';
import { DIVISION_META, type DivisionId } from '../engine/worldDivisions';
import { calculateContinentalGroupTable, type ContinentalTier, type GroupName } from '../engine/continentalEngine';
import type { Club, GameSave } from '../engine/types';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';

interface CompetitionsViewProps {
  save: GameSave;
  userClub: Club;
  subTab: string;
}

export const CompetitionsView: React.FC<CompetitionsViewProps> = ({ save, userClub, subTab }) => {
  const [selectedRound, setSelectedRound] = useState<number>(save.currentRound);
  const [selectedDiv, setSelectedDiv] = useState<DivisionId>(save.world?.userDivision ?? userClub.division ?? 'A');
  const [contTier, setContTier] = useState<ContinentalTier>('libertadores');
  const standings = calculateStandings(save.clubs, save.fixtures);
  const clubMap = new Map(save.clubs.map((c) => [c.id, c]));
  const maxRound = (save.clubs.length - 1) * 2;

  if(subTab==='auditoria')return <MatchAuditHistory saveId={save.id}/>;

  // SUB-ABA ETAPA 5: COMPETIÇÕES CONTINENTAIS (LIBERTADORES + SUL-CONTINENTAL)
  if (subTab === 'continental') {
    const cont = save.continentalState;
    if (!cont) {
      return (
        <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-6 flex flex-col items-center justify-center text-center gap-2">
          <Globe2 className="w-8 h-8 text-sky-400" />
          <b className="text-sm text-white">Competições Continentais indisponíveis neste formato</b>
          <p className="text-xs text-slate-400 max-w-md">
            O torneio continental exige pelo menos 16 clubes na liga nacional. Packs personalizados menores mantêm liga e Copa Nacional.
          </p>
        </div>
      );
    }
    const tour = contTier === 'libertadores' ? cont.libertadores : cont.sulAmericana;
    const partMap = new Map(tour.participants.map(p => [p.clubId, p]));
    const fixtures = (save.continentalFixtures ?? []).filter(f => f.continentalTier === contTier);
    const champ = tour.championClubId ? partMap.get(tour.championClubId) : null;
    const groups: GroupName[] = ['A', 'B', 'C', 'D'];
    const knockStages: Array<'Quartas' | 'Semifinal' | 'Final'> = ['Quartas', 'Semifinal', 'Final'];

    return (
      <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setContTier('libertadores')}
              className={`px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer ${contTier === 'libertadores' ? 'bg-amber-400 text-slate-950' : 'bg-[#090D16] text-slate-300 border border-slate-700'}`}
            >
              🏆 Libertadores Continental
            </button>
            <button
              onClick={() => setContTier('sul_americana')}
              className={`px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer ${contTier === 'sul_americana' ? 'bg-sky-400 text-slate-950' : 'bg-[#090D16] text-slate-300 border border-slate-700'}`}
            >
              🌎 Sul-Continental
            </button>
          </div>
          <div className="flex items-center gap-2 text-[10px]">
            {cont.cascadeApplied && <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">Cascata ativa (Campeão da Copa no G4 → G5)</span>}
            {champ ? (
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-300 font-black">
                🏆 Campeão: {champ.name} ({champ.country})
              </span>
            ) : (
              <span className="text-slate-400">Grupos (Rod 3, 6, 9, 13, 17, 21) → Mata-mata (Rod 25, 29, 34)</span>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {groups.map(g => {
              const rows = calculateContinentalGroupTable(tour.participants, save.continentalFixtures ?? [], contTier, g);
              return (
                <div key={g} className="bg-[#0B111E] border border-slate-800 rounded-xl p-2.5">
                  <div className="text-[10px] font-black uppercase text-emerald-400 mb-1.5 flex items-center justify-between">
                    <span>Grupo {g}</span>
                    <span className="text-slate-500">Top 2 avançam às Quartas</span>
                  </div>
                  <table className="w-full text-[11px]">
                    <thead className="text-[9.5px] text-slate-500 border-b border-slate-800">
                      <tr>
                        <th className="text-left py-1">#</th>
                        <th className="text-left py-1">Clube</th>
                        <th className="text-center py-1">J</th>
                        <th className="text-center py-1">SG</th>
                        <th className="text-right py-1">PTS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, idx) => {
                        const meta = partMap.get(r.clubId);
                        if (!meta) return null;
                        const isUser = r.clubId === userClub.id;
                        const gd = r.goalsFor - r.goalsAgainst;
                        return (
                          <tr key={r.clubId} className={`border-b border-slate-800/50 ${isUser ? 'bg-emerald-500/15 text-emerald-200 font-bold' : 'text-slate-300'}`}>
                            <td className={`py-1 font-black ${idx < 2 ? 'text-emerald-400' : 'text-slate-500'}`}>{idx + 1}</td>
                            <td className="py-1 truncate">
                              {meta.name} <span className="text-[9px] text-slate-500">({meta.country.slice(0, 3).toUpperCase()})</span>
                            </td>
                            <td className="text-center py-1 text-slate-400">{r.played}</td>
                            <td className="text-center py-1 text-slate-400">{gd > 0 ? `+${gd}` : gd}</td>
                            <td className="text-right py-1 font-black text-white">{r.points}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {knockStages.map(stage => {
              const stageFx = fixtures.filter(f => f.continentalStage === stage);
              return (
                <div key={stage} className="bg-[#0B111E] border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-black uppercase text-amber-400 border-b border-slate-800 pb-1 flex justify-between">
                    <span>{stage}</span>
                    <span className="text-slate-500">{stage === 'Quartas' ? 'Rod 25' : stage === 'Semifinal' ? 'Rod 29' : 'Rod 34'}</span>
                  </div>
                  {stageFx.length === 0 ? (
                    <p className="text-[10px] text-slate-500 py-3 text-center">Aguardando fase anterior...</p>
                  ) : stageFx.map(f => {
                    const h = partMap.get(f.homeClubId);
                    const a = partMap.get(f.awayClubId);
                    const isUser = f.homeClubId === userClub.id || f.awayClubId === userClub.id;
                    return (
                      <div key={f.id} className={`p-2 rounded border text-[11px] space-y-0.5 ${isUser ? 'bg-emerald-500/15 border-emerald-500/50' : 'bg-[#111929] border-slate-800'}`}>
                        <div className="text-[9px] text-slate-400">{formatBrDate(f.dateIso)}</div>
                        <div className="flex justify-between">
                          <span className="truncate">{h?.shortName ?? f.homeClubId}</span>
                          <b>{f.played ? f.homeGoals : '-'}{f.penaltyHome !== undefined ? ` (${f.penaltyHome})` : ''}</b>
                        </div>
                        <div className="flex justify-between">
                          <span className="truncate">{a?.shortName ?? f.awayClubId}</span>
                          <b>{f.played ? f.awayGoals : '-'}{f.penaltyAway !== undefined ? ` (${f.penaltyAway})` : ''}</b>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // SUB-ABA NOVA: COPA NACIONAL (CHAVEAMENTO MATA-MATA + PÊNALTIS!)
  if (subTab === 'copa') {
    const stages: Array<'Oitavas' | 'Quartas' | 'Semifinal' | 'Final'> = [
      'Oitavas',
      'Quartas',
      'Semifinal',
      'Final',
    ];
    const champion = save.cupChampionClubId ? clubMap.get(save.cupChampionClubId) : null;

    return (
      <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-3.5 flex flex-col overflow-hidden gap-2.5">
        <div className="flex items-center justify-between shrink-0">
          <div className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5">
            <Trophy className="w-4 h-4" />
            Copa Nacional {save.seasonYear} — Mata-Mata em Jogo Único (Empate vai aos Pênaltis!)
          </div>
          {champion ? (
            <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-black">
              🏆 CAMPEÃO: {champion.name}
            </span>
          ) : (
            <span className="text-[10px] text-slate-400">
              Fases disputadas nas Rodadas 4 (Oitavas), 8 (Quartas), 12 (Semi) e 16 (Final)
            </span>
          )}
        </div>

        <div className="flex-1 grid grid-cols-4 gap-2.5 overflow-y-auto pr-1">
          {stages.map((stage) => {
            const list = save.cupFixtures.filter((f) => f.cupStage === stage);
            return (
              <div
                key={stage}
                className="bg-[#0B111E] border border-slate-800 rounded-xl p-2.5 flex flex-col gap-2"
              >
                <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                  <span>{stage}</span>
                  <span className="text-slate-500">
                    {stage === 'Oitavas'
                      ? 'Rod 4'
                      : stage === 'Quartas'
                      ? 'Rod 8'
                      : stage === 'Semifinal'
                      ? 'Rod 12'
                      : 'Rod 16'}
                  </span>
                </div>

                {list.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-[10px] text-slate-500 text-center py-6">
                    Aguardando classificados da fase anterior...
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {list.map((f) => {
                      const home = clubMap.get(f.homeClubId);
                      const away = clubMap.get(f.awayClubId);
                      if (!home || !away) return null;
                      const isUser = home.id === userClub.id || away.id === userClub.id;
                      const homeWon =
                        f.played &&
                        (f.homeGoals > f.awayGoals ||
                          (f.homeGoals === f.awayGoals && (f.penaltyHome ?? 0) > (f.penaltyAway ?? 0)));
                      const awayWon = f.played && !homeWon;

                      return (
                        <div
                          key={f.id}
                          className={`p-2 rounded-lg border text-[11px] space-y-1 ${
                            isUser ? 'bg-emerald-500/15 border-emerald-500/60' : 'bg-[#111929] border-slate-800'
                          }`}
                        >
                          <div className="text-[9px] text-slate-400">{formatBrDate(f.dateIso)} · {fixtureKickoff(f)}</div>
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <ClubBadge club={home} size={16} />
                              <span className={`truncate ${homeWon ? 'font-black text-emerald-300' : 'text-slate-200'}`}>
                                {home.shortName}
                              </span>
                            </div>
                            <span className="font-black text-white">
                              {f.played ? f.homeGoals : '-'}
                              {f.penaltyHome !== undefined && (
                                <span className="text-[9px] text-amber-300 ml-0.5">({f.penaltyHome})</span>
                              )}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <ClubBadge club={away} size={16} />
                              <span className={`truncate ${awayWon ? 'font-black text-emerald-300' : 'text-slate-200'}`}>
                                {away.shortName}
                              </span>
                            </div>
                            <span className="font-black text-white">
                              {f.played ? f.awayGoals : '-'}
                              {f.penaltyAway !== undefined && (
                                <span className="text-[9px] text-amber-300 ml-0.5">({f.penaltyAway})</span>
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (subTab === 'rodadas') {
    const roundFixtures = save.fixtures.filter((f) => f.round === selectedRound);
    return (
      <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-3.5 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs font-extrabold uppercase text-emerald-400 flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            Jogos da Rodada {selectedRound} — {roundFixtures[0] ? formatBrDate(roundFixtures[0].dateIso) : ''}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSelectedRound((r) => Math.max(1, r - 1))}
              className="px-2.5 py-1 rounded bg-slate-800 text-xs font-bold text-white cursor-pointer"
            >
              ‹ Ant
            </button>
            <select
              value={selectedRound}
              onChange={(e) => setSelectedRound(Number(e.target.value))}
              className="bg-[#090D16] border border-slate-700 rounded px-2 py-1 text-xs text-white"
            >
              {Array.from({ length: maxRound }, (_, i) => i + 1).map((r) => (
                <option key={r} value={r}>
                  Rodada {r}
                </option>
              ))}
            </select>
            <button
              onClick={() => setSelectedRound((r) => Math.min(maxRound, r + 1))}
              className="px-2.5 py-1 rounded bg-slate-800 text-xs font-bold text-white cursor-pointer"
            >
              Próx ›
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 overflow-y-auto flex-1 pr-1">
          {roundFixtures.map((f) => {
            const home = clubMap.get(f.homeClubId);
            const away = clubMap.get(f.awayClubId);
            if (!home || !away) return null;
            const isUserMatch = home.id === userClub.id || away.id === userClub.id;
            return (
              <div
                key={f.id}
                className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${
                  isUserMatch ? 'bg-emerald-500/15 border-emerald-500/50' : 'bg-[#0B111E] border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 flex-1 justify-end min-w-0">
                  <span className="font-bold text-slate-100 truncate">{home.name}</span>
                  <ClubBadge club={home} size={22} />
                </div>
                <div className="px-3 font-black text-sm text-white shrink-0">
                  {f.played ? `${f.homeGoals} - ${f.awayGoals}` : fixtureKickoff(f)}
                </div>
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <ClubBadge club={away} size={22} />
                  <span className="font-bold text-slate-100 truncate">{away.name}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (subTab === 'artilharia') {
    const allPlayers = save.clubs.flatMap((c) => c.players.map((p) => ({ player: p, club: c })));
    const topScorers = [...allPlayers]
      .sort((a, b) => b.player.stats.gols - a.player.stats.gols || b.player.overall - a.player.overall)
      .slice(0, 15);
    const topRated=[...allPlayers].filter(x=>x.player.stats.jogos>0).sort((a,b)=>b.player.stats.notaAcumulada/b.player.stats.jogos-a.player.stats.notaAcumulada/a.player.stats.jogos).slice(0,15);
    const topAssisters = [...allPlayers]
      .sort((a, b) => b.player.stats.assistencias - a.player.stats.assistencias || b.player.attributes.passe - a.player.attributes.passe)
      .slice(0, 15);

    return (
      <div className="h-full grid grid-cols-3 gap-3 overflow-hidden">
        <div className="bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
          <div className="text-xs font-extrabold uppercase text-emerald-400 flex items-center gap-1.5 mb-2">
            <Award className="w-4 h-4" />
            Artilharia da {save.leagueName}
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {topScorers.map(({ player, club }, idx) => (
              <div
                key={player.id}
                className="bg-[#0B111E] border border-slate-800/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-black text-slate-500 w-5">{idx + 1}º</span>
                  <PlayerAvatar
                    player={player}
                    jerseyColor={club.primaryColor}
                    size={24}
                    facepackEnabled={save.facepackEnabled}
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{player.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{club.name}</div>
                  </div>
                </div>
                <span className="font-black text-emerald-400 text-sm">{player.stats.gols}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
          <div className="text-xs font-extrabold uppercase text-sky-400 flex items-center gap-1.5 mb-2">
            <Award className="w-4 h-4" />
            Líderes em Assistências
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {topAssisters.map(({ player, club }, idx) => (
              <div
                key={player.id}
                className="bg-[#0B111E] border border-slate-800/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-black text-slate-500 w-5">{idx + 1}º</span>
                  <PlayerAvatar
                    player={player}
                    jerseyColor={club.primaryColor}
                    size={24}
                    facepackEnabled={save.facepackEnabled}
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{player.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{club.name}</div>
                  </div>
                </div>
                <span className="font-black text-sky-400 text-sm">{player.stats.assistencias}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-[#111929] rounded-xl p-2 flex flex-col overflow-hidden"><b className="text-xs text-amber-300">Melhores notas médias</b><div className="overflow-auto flex-1 space-y-1">{topRated.map(({player,club},i)=><div key={player.id} className="flex items-center gap-1 p-1 bg-slate-900 rounded text-xs"><span>{i+1}º</span><PlayerAvatar player={player} jerseyColor={club.primaryColor} size={20} facepackEnabled={save.facepackEnabled}/><span className="flex-1 truncate">{player.name}</span><b className="text-amber-300">{(player.stats.notaAcumulada/player.stats.jogos).toFixed(1)}</b></div>)}</div></div>
      </div>
    );
  }

  // Classificação Completa (com pirâmide Série A / B / C)
  const userDiv: DivisionId = save.world?.userDivision ?? userClub.division ?? 'A';
  const showPyramid = Boolean(save.world?.pyramidEnabled);
  const viewingUserDiv = !showPyramid || selectedDiv === userDiv;
  const bgDiv = !viewingUserDiv ? save.world?.divisions[selectedDiv] : undefined;
  const bgClubMap = bgDiv ? new Map(bgDiv.clubs.map(c => [c.id, c])) : null;
  const activeMeta = DIVISION_META[viewingUserDiv ? userDiv : selectedDiv];

  return (
    <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-3.5 flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="text-xs font-extrabold uppercase text-emerald-400 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" />
            {viewingUserDiv ? save.leagueName : activeMeta.name} {save.seasonYear}
          </div>
          {showPyramid && (
            <div className="flex items-center gap-1">
              {(['A', 'B', 'C'] as DivisionId[]).map(d => (
                <button
                  key={d}
                  onClick={() => setSelectedDiv(d)}
                  className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                    selectedDiv === d ? 'bg-emerald-500 text-slate-950' : 'bg-[#090D16] text-slate-300 border border-slate-700'
                  }`}
                >
                  Série {d}{d === userDiv ? ' ★' : ''}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="text-emerald-400 font-bold">
            ■ {(viewingUserDiv ? userDiv : selectedDiv) === 'A' ? 'G4 Libertadores' : 'G4 Acesso'}
          </span>
          {(viewingUserDiv ? userDiv : selectedDiv) !== 'C' && (
            <span className="text-rose-400 font-bold">■ Z4 Rebaixamento</span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {viewingUserDiv ? (
          <table className="w-full text-xs">
            <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800 sticky top-0 bg-[#111929]">
              <tr>
                <th className="text-left py-1.5 w-8">#</th>
                <th className="text-left py-1.5">Clube</th>
                <th className="text-left py-1.5">Técnico (IA)</th>
                <th className="text-center py-1.5 w-8">J</th>
                <th className="text-center py-1.5 w-8">V</th>
                <th className="text-center py-1.5 w-8">E</th>
                <th className="text-center py-1.5 w-8">D</th>
                <th className="text-center py-1.5 w-10">GP</th>
                <th className="text-center py-1.5 w-10">GC</th>
                <th className="text-center py-1.5 w-10">SG</th>
                <th className="text-center py-1.5 w-24">Forma</th>
                <th className="text-right py-1.5 w-12">PTS</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row, idx) => {
                const club = clubMap.get(row.clubId);
                if (!club) return null;
                const gd = row.goalsFor - row.goalsAgainst;
                const isUser = club.id === userClub.id;
                const inReleg = userDiv !== 'C' && idx >= standings.length - 4;
                return (
                  <tr
                    key={row.clubId}
                    className={`border-b border-slate-800/50 ${
                      isUser ? 'bg-emerald-500/15 font-bold text-white' : 'text-slate-300'
                    }`}
                  >
                    <td className="py-1.5 font-black">
                      <span className={idx < 4 ? 'text-emerald-400' : inReleg ? 'text-rose-400' : 'text-slate-400'}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-1.5">
                      <div className="flex items-center gap-2">
                        <ClubBadge club={club} size={20} />
                        <span>{club.name}</span>
                      </div>
                    </td>
                    <td className="py-1.5 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        {club.manager.name}
                        <span className="text-amber-400 font-bold inline-flex items-center">
                          {club.manager.stars}
                          <Star className="w-2.5 h-2.5 fill-current" />
                        </span>
                      </span>
                    </td>
                    <td className="text-center py-1.5">{row.played}</td>
                    <td className="text-center py-1.5 text-emerald-300">{row.won}</td>
                    <td className="text-center py-1.5 text-slate-400">{row.drawn}</td>
                    <td className="text-center py-1.5 text-rose-300">{row.lost}</td>
                    <td className="text-center py-1.5">{row.goalsFor}</td>
                    <td className="text-center py-1.5">{row.goalsAgainst}</td>
                    <td className="text-center py-1.5">{gd > 0 ? `+${gd}` : gd}</td>
                    <td className="py-1.5">
                      <div className="flex items-center justify-center gap-0.5">
                        {row.form.map((f, fIdx) => (
                          <span
                            key={fIdx}
                            className={`w-4 h-4 rounded text-[9px] font-black flex items-center justify-center ${
                              f === 'V'
                                ? 'bg-emerald-500/30 text-emerald-300'
                                : f === 'E'
                                ? 'bg-amber-500/25 text-amber-300'
                                : 'bg-rose-500/30 text-rose-300'
                            }`}
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="text-right py-1.5 font-black text-white">{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-xs">
            <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800 sticky top-0 bg-[#111929]">
              <tr>
                <th className="text-left py-1.5 w-8">#</th>
                <th className="text-left py-1.5">Clube</th>
                <th className="text-left py-1.5">Técnico</th>
                <th className="text-center py-1.5 w-8">J</th>
                <th className="text-center py-1.5 w-8">V</th>
                <th className="text-center py-1.5 w-8">E</th>
                <th className="text-center py-1.5 w-8">D</th>
                <th className="text-center py-1.5 w-10">SG</th>
                <th className="text-right py-1.5 w-12">PTS</th>
              </tr>
            </thead>
            <tbody>
              {(bgDiv?.standings ?? []).map((row, idx) => {
                const wc = bgClubMap?.get(row.clubId);
                if (!wc) return null;
                const gd = row.goalsFor - row.goalsAgainst;
                const inReleg = selectedDiv !== 'C' && idx >= (bgDiv?.standings.length ?? 20) - 4;
                return (
                  <tr key={row.clubId} className="border-b border-slate-800/50 text-slate-300">
                    <td className="py-1.5 font-black">
                      <span className={idx < 4 ? 'text-emerald-400' : inReleg ? 'text-rose-400' : 'text-slate-400'}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-1.5 font-bold text-slate-100">
                      {wc.name} <span className="text-[10px] text-slate-500">({wc.stateUf})</span>
                    </td>
                    <td className="py-1.5 text-[11px] text-slate-400">{wc.managerName} ({wc.managerStars}★)</td>
                    <td className="text-center py-1.5">{row.played}</td>
                    <td className="text-center py-1.5 text-emerald-300">{row.won}</td>
                    <td className="text-center py-1.5 text-slate-400">{row.drawn}</td>
                    <td className="text-center py-1.5 text-rose-300">{row.lost}</td>
                    <td className="text-center py-1.5">{gd > 0 ? `+${gd}` : gd}</td>
                    <td className="text-right py-1.5 font-black text-white">{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
