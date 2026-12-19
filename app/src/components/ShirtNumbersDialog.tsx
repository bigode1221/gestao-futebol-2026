import { useState } from 'react';
import { validShirtNumber } from '../engine/shirtNumbers';
import type { Player } from '../engine/types';

export function ShirtNumbersDialog({ players, onChange, onClose }: {
  players: Player[]; onChange: (playerId: string, number: number) => void; onClose: () => void;
}) {
  const [feedback, setFeedback] = useState('');
  const [pending, setPending] = useState<{ player: Player; other: Player; number: number } | null>(null);
  return <div className="shirt-dialog-backdrop" onClick={onClose}>
    <section className="shirt-dialog" role="dialog" aria-modal="true" aria-label="Numeração das camisas" onClick={e => e.stopPropagation()}>
      <header><b>Numeração das camisas</b><button type="button" onClick={onClose}>Fechar</button></header>
      <div className="shirt-dialog-list">
        {players.map(p => <form key={`${p.id}:${p.shirtNumber}`} onSubmit={e => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const number = Number(data.get('number'));
          if (!validShirtNumber(number) || p.shirtNumber === number) return;
          const other = players.find(q => q.id !== p.id && q.shirtNumber === number);
          if (other) setPending({ player: p, other, number });
          else {
            onChange(p.id, number);
            setFeedback(`${p.name} usa agora a camisa #${number}.`);
          }
        }}>
          <label htmlFor={`shirt-${p.id}`}><b>{p.name}</b><small>{p.macroPosition}</small></label>
          <input id={`shirt-${p.id}`} name="number" type="number" inputMode="numeric" min={1} max={99} required defaultValue={p.shirtNumber}/>
          <button type="submit" disabled={!!pending}>Salvar</button>
        </form>)}
      </div>
      {pending ? <footer><span>#{pending.number} pertence a {pending.other.name}. Inverter as camisas?</span>
        <button type="button" onClick={() => {
          onChange(pending.player.id, pending.number);
          setFeedback(`${pending.player.name} e ${pending.other.name} trocaram de camisa.`);
          setPending(null);
        }}>Inverter</button>
        <button type="button" onClick={() => setPending(null)}>Cancelar</button>
      </footer> : <p className="shirt-dialog-feedback" role="status">{feedback || 'Escolha um número entre 1 e 99.'}</p>}
    </section>
  </div>;
}
