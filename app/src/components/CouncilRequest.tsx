import { useState } from 'react'
import type { GameSave } from '../engine/types'
import { propose } from '../engine/press/events'
import { dayBR } from '../engine/press/model'
export function CouncilRequest({
  save,
  project,
  update,
}: {
  save: GameSave
  project: string
  update: (s: GameSave) => void
}) {
  const existing = save.newsroom?.projects.find((p) => p.key === project)
  const [priority, setPriority] = useState(existing?.priority ?? 'Planejada')
  const [reason, setReason] = useState(existing?.reason ?? 'Melhorar a estrutura')
  const [term, setTerm] = useState(existing?.term ?? 'Nesta temporada')
  const send = (submit: boolean) => update(propose(save, project, submit, priority, reason, term))
  if (existing && ['pedido', 'aprovado'].includes(existing.phase))
    return (
      <p className="cg-effect">
        Conselho ·{' '}
        {existing.phase === 'pedido'
          ? 'Decisão em ' + dayBR(existing.due!)
          : 'Pedido aprovado. Início manual.'}
      </p>
    )
  return (
    <details className="bg-slate-900 p-2 rounded text-[11px]">
      <summary className="text-emerald-300 cursor-pointer">
        Conselho · {existing?.phase ?? 'Estudar projeto'}
      </summary>
      <div className="grid gap-1 mt-1">
        <select
          aria-label="Prioridade"
          className="bg-slate-800 p-1"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          {['Planejada', 'Urgente', 'Longo prazo'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Objetivo"
          className="bg-slate-800 p-1"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        >
          {[
            'Melhorar a estrutura',
            'Atender à torcida',
            'Gerar receita',
            'Formar talentos',
            'Proteger o elenco',
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Prazo"
          className="bg-slate-800 p-1"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        >
          {['Nesta temporada', 'Na próxima temporada', 'Sem data'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <span>Sem gasto. O pedido é público e vai a voto em três dias.</span>
        <button className="bg-slate-700 rounded p-2" onClick={() => send(false)}>
          Guardar estudo privado
        </button>
        <button className="bg-emerald-800 rounded p-2" onClick={() => send(true)}>
          Enviar pedido
        </button>
      </div>
    </details>
  )
}
