import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  ClipboardList,
  Mic,
  Pause,
  Radio,
  Volume2,
  VolumeX,
  X,
  MessageCircle,
  Video,
  VideoOff,
} from 'lucide-react'
import type { GameSave, PressConferenceItem } from '../../engine/types'
import { PRESS_REPORTERS as reporters } from '../../engine/pressBank'
import { dayBR, fixtures, formats, myClub, type Example } from '../../engine/press/model'
import { askSource, respond, warning } from '../../engine/press/session'
import { resolveContinentalClub } from '../../engine/continentalEngine'
import { buildCutsceneConfig } from '../../engine/cutscene/scenes'
import { playCutsceneSound } from '../../engine/cutscene/audio'
import { clubToBrandInfo } from '../Avatar3D'
import { CutsceneStage } from '../CutsceneStage'
import { ClubBadge } from '../ClubBadge'
import { PressAudience } from './PressAudience'
import { History } from './Attendance'
import { vowLabel } from '../../engine/press/attendance'
import './interview.css'

const fontLicenses = [
  new URL('./inter-OFL.txt', import.meta.url).href,
  new URL('./manrope-OFL.txt', import.meta.url).href,
]

type Controls = { save: GameSave; update: (s: GameSave) => void; exit: () => void }
type Live = Controls & { pc: PressConferenceItem; intro: boolean }

function Score({ save: s, pc }: { save: GameSave; pc: PressConferenceItem }) {
  const a = pc.session!
  const f = fixtures(s).find((f) => f.id === pc.fixtureId && f.competition === a.match)
  const home = f && resolveContinentalClub(s, f.homeClubId),
    away = f && resolveContinentalClub(s, f.awayClubId)
  if (!f || !home || !away || a.format === 'debut')
    return (
      <span className="pov-score">
        <ClubBadge club={myClub(s)} size={22} />
        {formats[a.format]}
      </span>
    )
  const penalties = f.penaltyHome != null && f.penaltyAway != null
  return (
    <span className="pov-score" title={formats[a.format] + ' · ' + home.name + ' × ' + away.name}>
      <ClubBadge club={home} size={22} />
      <b>{home.shortName}</b>
      {f.played ? (
        <strong>
          {penalties && <small>({f.penaltyHome}) </small>}
          {f.homeGoals} <i>–</i> {f.awayGoals}
          {penalties && <small> ({f.penaltyAway})</small>}
        </strong>
      ) : (
        <i>×</i>
      )}
      <b>{away.shortName}</b>
      <ClubBadge club={away} size={22} />
    </span>
  )
}
function Sources({ save: s, pc, update }: Pick<Live, 'save' | 'pc' | 'update'>) {
  const a = pc.session!,
    q = a.current!,
    prev = a.turns.at(-1)
  const sheet =
    s.newsroom?.memory.find(
      (g) => g.team === s.userClubId && (g.id === q.event || g.id === pc.seasonYear + '/' + pc.fixtureId),
    ) ??
    s.newsroom?.memory.find((g) => g.team === s.userClubId && g.rival === a.opponent) ??
    s.newsroom?.memory.find((g) => g.team === s.userClubId)
  return (
    <>
      <strong>
        {q.source.origin} · {q.source.access} · {dayBR(q.source.day)}
      </strong>
      {q.absence ? (
        <details>
          <summary>Registros citados pelo repórter</summary>
          {q.source.public.split(' • ').map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </details>
      ) : (
        <p>{q.source.public}</p>
      )}
      {q.answerSource ? (
        <blockquote>
          {reporters[q.who].name} · {q.answerSource}
        </blockquote>
      ) : (
        <button onClick={() => update(askSource(s, pc.id, q.token))}>Pedir a fonte ao repórter</button>
      )}
      <History save={s} expanded={!!q.absence} />
      {sheet && (
        <details open={!!q.clue && [2, 9, 11, 18].includes(q.clue)}>
          <summary>
            Súmula · {dayBR(sheet.day)} · {sheet.competition} · {sheet.score} contra {sheet.opponent}
          </summary>
          <p>{sheet.notes}</p>
        </details>
      )}
      <h4>Minhas notas · particular</h4>
      {q.notes
        .filter((line) => line !== q.source.public || q.notes.length === 1)
        .map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      {prev && <blockquote>Sua última fala · {prev.line}</blockquote>}
      {s.newsroom?.vows
        .filter((v) => !v.status)
        .map((v) => (
          <p key={v.key}>
            Compromisso · {v.label} · {vowLabel(v)}
          </p>
        ))}
    </>
  )
}

type InterviewProps = Controls & {
  token: string
  who: number
  question: string
  step: number
  max: number
  follow: boolean
  options: { line: string; warning?: string }[]
  confirm: (i: number) => void
  caption: string
  score: ReactNode
  sources: ReactNode
  reaction?: ReactNode
}

function Interview({
  save,
  update,
  exit,
  token,
  who,
  question,
  step,
  max,
  follow,
  options,
  confirm,
  caption,
  score,
  sources,
  reaction,
}: InterviewProps) {
  const [flat, hide] = useState(false)
  const [selection, setSelection] = useState({ token, draft: -1, notes: false, feedback: false })
  const { draft, notes, feedback } =
    selection.token === token ? selection : { draft: -1, notes: false, feedback: false }
  const choose = (i: number) => setSelection({ token, draft: i, notes: false, feedback: false })
  const consult = (show: boolean) => setSelection({ token, draft, notes: show, feedback: false })
  const reporter = reporters[who],
    op = options[draft],
    sound = save.soundEnabled !== false
  const dialog = useRef<HTMLDialogElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  useLayoutEffect(() => {
    const node = scroller.current!
    node.scrollTop = 0
    if (!notes && !feedback) node.focus({ preventScroll: true })
    else dialog.current?.querySelector<HTMLElement>('.pov-copy')?.focus({ preventScroll: true })
  }, [token, notes, feedback, draft])
  const close = () => (notes || feedback ? consult(false) : op ? choose(-1) : exit())
  const toggleSound = () => {
    if (!sound) playCutsceneSound('flash', true, save.filmOptions?.volume)
    update({ ...save, soundEnabled: !sound })
  }
  const short = question.length > 114 || options.length > 3 || options.some((o) => o.line.length > 76)
  return createPortal(
    <dialog
      ref={dialog}
      className={'pov' + (short ? ' pov-compact' : '') + (save.newsroom?.large ? ' pov-large' : '')}
      aria-label="Sala de imprensa"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      {fontLicenses.map((href) => (
        <link key={href} rel="license" href={href} />
      ))}
      {!flat && <PressAudience who={who} token={token} animate={save.cutsceneMode !== 'desligadas'} />}
      <div className="pov-shade" />
      <header inert={notes || feedback}>
        <div className="pov-broadcast">
          <span>
            <Radio size={16} />
            {caption}
          </span>
          {score}
        </div>
        <div className="pov-tools">
          {reaction && (
            <button
              className="pov-reaction"
              aria-label="Reação à última fala"
              title="Reação à última fala"
              onClick={() => setSelection({ token, draft, notes: false, feedback: true })}
            >
              <MessageCircle size={17} />
              <span>Reação</span>
            </button>
          )}
          <button aria-label="Consultar" onClick={() => consult(true)}>
            <ClipboardList size={17} />
            <span>Consultar</span>
          </button>
          <button
            className="pov-icon"
            aria-label={sound ? 'Desligar som' : 'Ligar som'}
            onClick={toggleSound}
          >
            {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>
          <button className="pov-icon" aria-label="Pausar" onClick={exit}>
            <Pause size={16} fill="currentColor" />
          </button>
        </div>
      </header>
      <div
        inert={notes || feedback}
        className={'pov-scroll' + (flat ? ' pov-flat' : '')}
        ref={scroller}
        tabIndex={-1}
        key={token}
      >
        <section className="pov-content">
          <div className="pov-reporter">
            <b>
              <Mic size={14} />
              {reporter.name}
            </b>
            <span>{reporter.outlet.name}</span>
            <div className="pov-wave" aria-hidden="true">
              {[5, 11, 6, 14, 24, 13, 20, 8, 15, 6, 5, 16, 9, 4].map((h, i) => (
                <i key={i} style={{ height: h }} />
              ))}
            </div>
          </div>
          <h3 aria-live="polite">{question}</h3>
          <div className="pov-divider">
            {follow ? 'Réplica · ' : ''}
            {op ? 'Revise sua resposta' : 'Escolha sua resposta'}
            <span />
            <div aria-hidden="true">
              {Array.from({ length: max }, (_, i) => (
                <i key={i} className={step > i ? 'pov-lit' : ''} />
              ))}
            </div>
            <b>
              {step} <em>/ {max}</em>
            </b>
          </div>
          {op ? (
            <div className="pov-confirm">
              <p>
                {op.line}
                {op.warning && <small>{op.warning}</small>}
              </p>
              <button onClick={() => choose(-1)}>Trocar</button>
              <button
                className="pov-primary"
                onClick={() => {
                  playCutsceneSound('flash', sound, save.filmOptions?.volume)
                  confirm(draft)
                }}
              >
                Confirmar fala
              </button>
            </div>
          ) : (
            <div className="pov-options" style={{ '--columns': options.length } as React.CSSProperties}>
              {options.map((o, i) => (
                <button key={i} onClick={() => choose(i)}>
                  <b>{String.fromCharCode(65 + i)}</b>
                  <span>
                    {o.line}
                    {o.warning && <small>{o.warning}</small>}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
      {(notes || feedback) && (
        <aside
          className="pov-notes"
          role="dialog"
          aria-label={notes ? 'Consulta' : 'Reação'}
          aria-modal="true"
        >
          <article>
            <div className="pov-notes-title">
              <h2>{notes ? 'Consulta' : 'Reação à última fala'}</h2>
              {notes && (
                <button onClick={() => hide(!flat)}>
                  {flat ? <Video size={16} /> : <VideoOff size={16} />}
                  {flat ? 'Ver cena' : 'Sem cena'}
                </button>
              )}
              <button className="pov-icon" aria-label="Fechar" onClick={close}>
                <X size={19} />
              </button>
            </div>
            <div className="pov-copy" tabIndex={0}>
              {notes ? (
                <>
                  <h3>{question}</h3>
                  {sources}
                </>
              ) : (
                reaction
              )}
            </div>
            <button className="pov-primary" onClick={close}>
              Voltar às respostas
            </button>
          </article>
        </aside>
      )}
    </dialog>,
    document.body,
  )
}

export function OnAir({ save: s, pc, update, exit, intro }: Live) {
  const a = pc.session!,
    q = a.current!,
    prev = a.turns.at(-1)
  const [arriving, setArriving] = useState(intro && a.turns.length === 0 && s.cutsceneMode !== 'desligadas')
  if (arriving) {
    const config = buildCutsceneConfig({
      id: 'press_arrival',
      mode: s.cutsceneMode ?? 'completas',
      seenCount: s.cutsceneSeen?.press_arrival ?? 0,
      seasonYear: s.seasonYear,
      round: s.currentRound,
      isImportantPress: a.importance,
      boardConfidence: s.boardConfidence,
      saveId: s.id,
      context: { eventId: pc.id, mood: pc.contextKind === 'crise' ? 'pressured' : 'neutral' },
    })
    if (config)
      return (
        <CutsceneStage
          filmOptions={s.filmOptions}
          config={config}
          coachAvatar={s.managerAvatar}
          coachName={s.managerName}
          brand={clubToBrandInfo(myClub(s))}
          soundEnabled={s.soundEnabled ?? true}
          onToggleSound={() => update({ ...s, soundEnabled: !(s.soundEnabled ?? true) })}
          onDone={() => setArriving(false)}
        />
      )
  }
  return (
    <Interview
      save={s}
      update={update}
      exit={exit}
      token={q.token}
      who={q.who}
      question={q.question}
      follow={!!q.follow}
      step={a.turns.length + 1}
      max={a.max}
      caption={a.format === 'note' ? 'NOTA' : 'AO VIVO'}
      score={<Score save={s} pc={pc} />}
      reaction={
        prev && (
          <>
            <blockquote>{prev.line}</blockquote>
            <h4>{reporters[prev.by].name}</h4>
            <p>{prev.reaction}</p>
            <p>{prev.change}</p>
          </>
        )
      }
      sources={<Sources save={s} pc={pc} update={update} />}
      options={q.options.map((o) => ({ line: o.line, warning: warning(o) }))}
      confirm={(i) => update(respond(s, pc.id, q.token, i))}
    />
  )
}
export function TrialInterview({
  scene,
  index,
  answer,
  finish,
  ...controls
}: Controls & { scene: Example; index: number; answer: (i: number) => void; finish: (i: number) => void }) {
  const path = scene.paths[index]
  return (
    <Interview
      {...controls}
      token={scene.title + index}
      who={reporters.findIndex((r) => r.name === scene.by.split(' · ')[0])}
      question={path ? path[1] : scene.q}
      follow={!!path}
      step={path ? 2 : 1}
      max={2}
      caption="ENSAIO"
      score={<span className="pov-score">Sem efeito na carreira</span>}
      sources={
        <>
          <strong>{scene.title}</strong>
          <p>{scene.note}</p>
          {path && <blockquote>Sua última fala · {path[0]}</blockquote>}
        </>
      }
      options={(path ? path[2] : scene.paths).map(([line]) => ({ line }))}
      confirm={(i) => {
        if (path) {
          finish(i)
          controls.exit()
        } else answer(i)
      }}
    />
  )
}
