import {footScout,type ForceSide} from '../engine/footwork';
import type { Player, TeamTactic } from '../engine/types';
import { currentOrders } from '../engine/marking';

export interface MarkingOpponent {
  fixtureKey: string;
  tactic: TeamTactic;
  players: Player[];
  unavailable?: string[];
}

export function MarkingControl({ marker, tactic, opponent, live, sentOff, onUpdate }: {
  marker: Player;
  tactic: TeamTactic;
  opponent?: MarkingOpponent;
  live: boolean;
  sentOff: ReadonlySet<string>;
  onUpdate: (next: TeamTactic) => void;
}) {
  const orders = live ? { ...tactic.markingOrders } : currentOrders(tactic, opponent?.fixtureKey ?? '');
  const order = orders[marker.id];
  const active = new Set(tactic.slots.filter(s => s.macroHint !== 'GOL' && s.playerId && !sentOff.has(s.playerId)).map(s => s.playerId));
  const taken = new Set(Object.entries(orders).flatMap(([id, v]) =>
    id !== marker.id && active.has(id) && v.kind === 'specific' ? [v.targetId] : []));
  const targets = opponent?.tactic.slots.flatMap(slot => {
    const p = opponent.players.find(q => q.id === slot.playerId);
    if (!p || slot.macroHint === 'GOL' || opponent.unavailable?.includes(p.id)) return [];
    return [{ id: p.id, label: `#${p.shirtNumber ?? '—'} · ${slot.label} · ${p.name} · ${footScout(p,false)}` }];
  }) ?? [];
  const missing = order?.kind === 'specific' && !targets.some(p => p.id === order.targetId);
  const value = !order ? 'plan' : order.kind === 'nearest' || missing ? 'nearest' : 'target:' + order.targetId;
  const update = (choice: string) => {
    if (choice === 'plan') delete orders[marker.id];
    else if (choice === 'nearest') orders[marker.id] = { kind: 'nearest' };
    else {
      const id = choice.slice('target:'.length);
      if (!opponent || taken.has(id) || !targets.some(p => p.id === id)) return;
      // A benched player returning to the XI must not reclaim an assigned target.
      for (const [otherId, entry] of Object.entries(orders)) {
        if (entry.kind === 'specific' && entry.targetId === id) delete orders[otherId];
      }
      orders[marker.id] = { kind: 'specific', targetId: id, fixtureKey: opponent.fixtureKey };
    }
    onUpdate({ ...tactic, markingOrders: orders });
  };
  return <div className="border-b border-slate-800 py-2 text-[10.5px]">
    <label className="flex items-center gap-2 font-bold">
      <span className="uppercase text-emerald-300">Marcação</span>
      <select aria-label="Marcação" value={value} onChange={e => update(e.target.value)}
        className="flex-1 min-w-0 rounded border border-slate-700 px-1 py-1.5 bg-[#090D16] text-slate-100">
        <option value="plan">Seguir o plano</option>
        <option value="nearest">Mais próximo</option>
        {targets.length > 0 && <optgroup label={live ? 'Adversário específico' : 'Adversário específico · provável escalação'}>
          {targets.map(p => <option key={p.id} value={'target:' + p.id} disabled={taken.has(p.id)}>
            {p.label}{taken.has(p.id) ? ' · já marcado' : ''}
          </option>)}
        </optgroup>}
      </select>
    </label>
    {missing && <p role="status" className="mt-1 text-amber-300">Alvo indisponível. Marcar o mais próximo.</p>}
    {!missing&&order?.kind==='specific'&&<div className="mt-2">
      <label className="flex items-center justify-between gap-2">Orientar o rival
        <select aria-label="Orientar o rival" className="min-w-0 rounded p-1.5 bg-slate-900 text-white border border-slate-700" value={order.show??'auto'}
          onChange={e=>onUpdate({...tactic,markingOrders:{...orders,[marker.id]:{...order,show:e.target.value as ForceSide}}})}>
          <option value="auto">Automático</option><option value="weak">Induzir pé fraco</option>
          <option value="inside">Fechar o centro</option><option value="line">Fechar a linha</option>
        </select>
      </label>
      {order.show==='weak'&&<p className="mt-1 text-amber-200">{opponent?.players.find(p=>p.id===order.targetId)?.preferredFoot==='Ambidestro'?'Ambidestro. Priorize proteger o gol.':'Sem cobertura, o marcador evita abrir o centro.'}</p>}
    </div>}
    {!missing && order?.kind === 'specific' && <p className="mt-1 text-emerald-200">
      {targets.find(p => p.id === order.targetId)?.label} · só nesta partida
    </p>}
  </div>;
}
