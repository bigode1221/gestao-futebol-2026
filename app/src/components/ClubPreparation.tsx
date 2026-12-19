import type { Club, Fixture } from '../engine/types';
import { preparedClub, restDays, travelLoad, type WeekIntensity, type MedicalCase } from '../engine/clubWeek';
import { matchReadiness } from '../engine/matchSkills';
import { formatBrDate } from '../engine/seasonEngine';
import { projectState } from '../engine/clubCampus';

export function ClubPreparation({ club, fixture, opponent, compact = false, onIntensity, onMedicalPlan }: {
  club: Club; fixture?: Fixture | null; opponent?: Club; compact?: boolean; onIntensity?: (value: WeekIntensity) => void; onMedicalPlan?: (id: string, plan: NonNullable<MedicalCase['plan']>) => void;
}) {
  const projected = fixture ? preparedClub(club, fixture.dateIso) : club;
  const isAway = !!fixture && fixture.awayClubId === club.id;
  const travel = isAway && opponent ? travelLoad(club, opponent) : 0;
  const rest = fixture ? restDays(club, fixture.dateIso) : null;
  const stadiumClub = isAway && opponent ? opponent : club;
  const starters = new Set(projected.tactic.slots.map(s => s.playerId));
  const squad = projected.players.filter(p => starters.has(p.id));
  const readiness = Math.round(squad.reduce((sum, p) => sum + matchReadiness({ ...p, stamina: Math.max(0, p.stamina-travel) }), 0) / Math.max(1,squad.length));
  const care = projected.players.filter(p => p.medical || p.injuryDays > 0);
  return <section className="rounded-lg border border-slate-700 bg-[#111929] p-2 space-y-2 text-xs" aria-label="Preparação, condição e departamento médico">
    <div className="flex gap-2 flex-wrap items-center">
      <b className="text-emerald-300">Condição para jogar {readiness}%</b>
      {rest !== null && <span>Intervalo {rest} dias</span>}
      <span>Gramado {projectState(stadiumClub,'pitch').level}/3</span>
      {isAway && <span>{travel ? 'Viagem fora da cidade' : 'Jogo na mesma cidade'}</span>}
    </div>
    {onIntensity && <label className="flex justify-between items-center gap-2">Carga de treino
      <select className="bg-slate-950 rounded px-2 py-1" value={club.weekIntensity ?? 'equilibrada'} onChange={e => onIntensity(e.target.value as WeekIntensity)}>
        <option value="leve">Leve · recuperação</option>
        <option value="equilibrada">Equilibrada</option>
        <option value="intensa">Intensa · mais desgaste</option>
      </select>
    </label>}
    <div><b>Departamento médico</b>
      {care.length ? <ul className="mt-1 space-y-1">{care.slice(0, compact ? 3 : care.length).map(p =>
        <li key={p.id}><span className="text-slate-200">{p.name}</span> · {p.injuryDays > 0
          ? p.medical ? `${p.injuryName ?? 'Lesão'} · previsão ${formatBrDate(p.medical.expected)}` : `${p.injuryDays} dias de recuperação`
          : `Retorno até ${formatBrDate(p.medical!.limitedUntil)}`}
        {!p.injuryDays && p.medical && onMedicalPlan && <select aria-label={`Retorno de ${p.name}`} className="ml-2 rounded bg-slate-950 px-1 py-0.5"
          value={p.medical.plan ?? 'gradual'} onChange={e=>onMedicalPlan(p.id,e.target.value as NonNullable<MedicalCase['plan']>)}>
          <option value="gradual">Retorno gradual</option><option value="poupar">Poupar</option><option value="liberado">Liberar</option>
        </select>}</li>)}</ul>
        : <p className="text-slate-300">Elenco liberado.</p>}
    </div>
  </section>;
}
