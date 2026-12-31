import { useState } from 'react'
import type { Player } from '../engine/types'
import type { Speech } from '../engine/press/model'
import { speechOptions } from '../engine/press/events'
import './press-room.css'
export function IntervalTalk({
  active,
  bench,
  captain,
  talks,
  send,
}: {
  active: Player[]
  bench: Player[]
  captain?: string
  talks: Speech[]
  send: (speech: Speech) => void
}) {
  const [opened, open] = useState(false)
  const [id, pick] = useState(captain)
  const [privateTalk, alone] = useState(false)
  const used = !!talks.find((t) => t.scope === 'grupo'),
    reserved = !!talks.find((t) => t.scope !== 'grupo')
  const players = [...active, ...bench],
    p = players.find((a) => a.id === id) ?? players[0]
  if (!p) return null
  const scope = privateTalk || used ? (p.id === captain ? 'capitão' : 'reservado') : 'grupo'
  const sub = bench.some((b) => b.id === p.id)
  return (
    <>
      <button
        className="absolute left-3 top-16 z-[42] rounded-lg bg-emerald-300 text-slate-950 px-3 py-2 text-xs font-black"
        onClick={() => {
          alone(used)
          open(true)
        }}
      >
        Vestiário · {talks.length}/2
      </button>
      {opened && (
        <div className="pr-overlay" role="dialog" aria-label="Conversa do intervalo">
          <div className="pr pr-dialog">
            <div className="pr-row">
              <small>Intervalo · vestiário</small>
              <button className="pr-end" onClick={() => open(false)}>
                Voltar ao campo
              </button>
            </div>
            {talks.map((t) => (
              <blockquote key={t.scope}>
                {t.scope} · {t.name} — {t.line}
              </blockquote>
            ))}
            {talks.length < 2 && (
              <>
                <p>
                  Escolha um recado ao grupo e uma conversa reservada. Uma testemunha pode repassar só parte
                  da frase. As orientações de campo valem nos primeiros dez minutos do segundo tempo. Os compromissos com reservas seguem até o fim do jogo.
                </p>
                <div className="pr-row">
                  <select aria-label="Destinatário" value={p.id} onChange={(e) => pick(e.target.value)}>
                    {players.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                        {x.id === captain ? ' · capitão' : bench.includes(x) ? ' · banco' : ''}
                      </option>
                    ))}
                  </select>
                  <button disabled={used} aria-pressed={scope === 'grupo'} onClick={() => alone(false)}>
                    Grupo
                  </button>
                  <button disabled={reserved} aria-pressed={scope !== 'grupo'} onClick={() => alone(true)}>
                    Reservado
                  </button>
                </div>
                {speechOptions(p, scope)
                  .filter((t) =>
                    sub
                      ? t.topic === 'entrada' || t.topic === 'descanso'
                      : t.topic !== 'entrada' && t.topic !== 'descanso',
                  )
                  .map((t) => (
                    <button
                      className="pr-line"
                      key={t.line}
                      onClick={() => {
                        send(t)
                        open(false)
                      }}
                    >
                      {t.line}
                    </button>
                  ))}
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
