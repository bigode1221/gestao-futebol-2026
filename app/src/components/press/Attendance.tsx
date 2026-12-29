import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CalendarClock, Mic, UserCheck, TriangleAlert } from 'lucide-react'
import type { GameSave, PressConferenceItem } from '../../engine/types'
import {
  attendanceOf,
  commitment,
  describe,
  levels,
  loss,
  nextCost,
  penaltyText,
  pressure,
  roundOf,
  visitPromise,
} from '../../engine/press/attendance'
import { dayBR, formats } from '../../engine/press/model'
import './attendance.css'

export function History({
  save,
  archive = false,
  expanded = false,
}: {
  save: GameSave
  archive?: boolean
  expanded?: boolean
}) {
  const list = (attendanceOf(save)?.history ?? []).filter(
    (h) => h.entries.length && (archive || h.stint === save.newsroom?.stint),
  )
  return (
    <details className="duty-log" open={expanded}>
      <summary>
        Presenças · {list.length} {list.length === 1 ? 'registro' : 'registros'}
      </summary>
      {!list.length && <p>O histórico começa no primeiro compromisso oficial desta versão.</p>}
      {list.slice(0, archive ? undefined : 10).map((h) => (
        <div key={h.id}>
          <b>
            {h.team} · {describe(h)}
          </b>
          {h.entries.map((e) => (
            <p key={e.id}>
              {formats[e.format]} · {e.result ?? 'Pendente'}
              {e.auto ? ' (automático)' : ''} · {e.day ? dayBR(e.day) : 'até ' + dayBR(e.due)}
              {e.line && <span>“{e.line}”</span>}
              {e.warning && <span>Recado · {e.warning}</span>}
            </p>
          ))}
          {h.charged ? (
            <small>Uma cobrança · {levels[h.charged]}</small>
          ) : h.recovered ? (
            <small>Pressão reduzida em 1 nível</small>
          ) : null}
        </div>
      ))}
    </details>
  )
}

export function Pressure({ save }: { save: GameSave }) {
  const n = pressure(save),
    a = attendanceOf(save)
  return (
    <article className="duty-card">
      <div className="duty-line">
        <strong>Pressão da imprensa</strong>
        <b>
          {n}/6 · {levels[n]}
        </b>
      </div>
      <div className="duty-meter" aria-hidden>
        {levels.slice(1).map((l, i) => (
          <i key={l} className={n > i ? 'on' : ''} />
        ))}
      </div>
      <p>{penaltyText(n)}</p>
      {a?.ultimatum && (
        <p>
          <b>{commitment(save)}</b>
        </p>
      )}
      {a?.lastReview && <p>{a.lastReview}</p>}
      <details>
        <summary>Como reduzir a pressão</summary>
        <p>
          Conclua uma coletiva oficial sem faltar às demais do mesmo jogo. A pressão cai um nível ao fechar a
          agenda. Só recusar perguntas ou encerrar antes do fim não recupera pressão.
        </p>
        <p>
          O auxiliar cobre a ausência. Se você prometeu comparecer pessoalmente, delegar quebra a promessa.
          Cada jogo gera no máximo uma cobrança por falta.
        </p>
      </details>
      <History save={save} />
    </article>
  )
}

export type Guard = { items: PressConferenceItem[]; proceed: (save: GameSave) => void }
function Popup({ children, back }: { children: ReactNode; back?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return createPortal(
    <dialog
      className="duty-alert"
      aria-labelledby="duty-title"
      ref={ref}
      onCancel={(event) => {
        event.preventDefault()
        back?.()
      }}
    >
      {children}
    </dialog>,
    document.body,
  )
}
type PromptProps = {
  save: GameSave
  items: PressConferenceItem[]
  onAttend: () => void
  onDelegate: () => void
  onSkip: () => void
  onBack: () => void
  direct?: boolean
}
export function Deadline({ save, items, onAttend, onDelegate, onSkip, onBack, direct }: PromptProps) {
  const { level, fans, board, count } = nextCost(save, items)
  const partial = items.some((p) => p.session?.turns.length)
  return (
    <Popup back={onBack}>
      <small>
        <CalendarClock size={16} /> ASSESSORIA DE IMPRENSA
      </small>
      <h2 id="duty-title">{direct ? 'Deixar a sala sem representante?' : 'Coletivas que podem vencer'}</h2>
      <ul>
        {items.map((p) => (
          <li key={p.id}>
            <b>
              {p.contextLabel} {roundOf(save, p)?.opponent}
            </b>{' '}
            · até {dayBR(p.session!.due)}
            {p.session?.turns.length ? ' · parcial' : ''}
          </li>
        ))}
      </ul>
      {count > 0 ? (
        <p>
          <TriangleAlert size={16} /> Sem representante · {count} {count === 1 ? 'cobrança' : 'cobranças'} ·
          pressão {pressure(save)} → {level}/6
          {fans || board ? loss(fans, board) : ' · apenas aviso'}
          {level === 6 &&
            (attendanceOf(save)?.ultimatum ? ' · risco de revisão do cargo' : ' · reunião de emergência')}
        </p>
      ) : (
        <p>
          {partial ? 'Participação parcial. Sem nova falta.' : 'A falta deste jogo já foi contabilizada.'}
        </p>
      )}
      {visitPromise(save) &&
        items.some((p) => !p.session?.turns.some((t) => t.key === visitPromise(save)?.key)) && (
          <p>
            Você prometeu comparecer pessoalmente. Faltar, delegar ou ficar pela metade quebra a promessa ·
            Torcida −5 · Diretoria −3.
          </p>
        )}
      <div>
        <button onClick={onAttend}>
          <Mic size={15} />
          Atender
        </button>
        <button onClick={onDelegate}>
          <UserCheck size={15} />
          {direct ? 'Delegar' : 'Delegar pendentes'}
        </button>
        <button onClick={onSkip}>{direct ? 'Confirmar falta' : 'Avançar mesmo assim'}</button>
        <button onClick={onBack}>Voltar</button>
      </div>
    </Popup>
  )
}
export function PresidentNotice({ save, onAccept }: { save: GameSave; onAccept: () => void }) {
  return (
    <Popup>
      <small>REUNIÃO DE EMERGÊNCIA · PRESIDÊNCIA</small>
      <h2 id="duty-title">Chega de cadeiras vazias</h2>
      <p>
        “{save.managerName}, a torcida merece uma explicação. {commitment(save)}”
      </p>
      <p>
        Outra falta leva seu caso ao conselho. A diretoria vai avaliar a confiança no trabalho e os últimos
        resultados.
      </p>
      <div>
        <button onClick={onAccept}>Entendi o ultimato</button>
      </div>
    </Popup>
  )
}
