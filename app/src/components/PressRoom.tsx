import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Mic, NotebookPen, Radio } from 'lucide-react'
import type { GameSave, PressTone, PressConferenceItem } from '../engine/types'
import { PRESS_REPORTERS as reporters } from '../engine/pressBank'
import { pressReply } from '../engine/pressReplies'
import {
  dayBR,
  desk,
  formats,
  fixtures,
  myClub,
  roles,
  type Desk,
  type Format,
  type Example,
  type Turn,
} from '../engine/press/model'
import {
  askSource,
  invite,
  openPress,
  pending,
  repair,
  respond,
  skipPress,
  warning,
} from '../engine/press/session'
import { investigate, trackWatch } from '../engine/press/events'
import rehearsals from '../engine/press/rehearsals.json'
import { buildCutsceneConfig } from '../engine/cutscene/scenes'
import { clubToBrandInfo } from './Avatar3D'
import { CutsceneStage } from './CutsceneStage'
import './press-room.css'
type Props = { save: GameSave; update: (s: GameSave) => void; legacy: (id: string, tone: PressTone) => void }
const tabs = ['Agenda', 'Bastidores', 'Arquivo', 'Repórteres', 'Ensaiar', 'Ajustes']
const trials = rehearsals as unknown as Example[]
const pressFormats: Format[] = ['exclusive', 'radio', 'tv', 'training', 'note', 'mixed', 'flash']
function Rehearse() {
  const [story, pick] = useState(0),
    [index, answer] = useState(-1),
    [result, finish] = useState(-1)
  const scene = trials[story],
    path = scene.paths[index],
    out = path?.[2][result]
  return (
    <div className="pr-grid pr-trials">
      <aside className="pr-col">
        <strong>Simulação · sem efeito na carreira</strong>
        {trials.map((t, i) => (
          <button
            key={t.title}
            aria-pressed={story === i}
            onClick={() => {
              pick(i)
              answer(-1)
              finish(-1)
            }}
          >
            {i + 1}. {t.title}
          </button>
        ))}
      </aside>
      <article key={story + '-' + index + '-' + result}>
        <small>{scene.by}</small>
        <p>{scene.note}</p>
        <h3>{scene.q}</h3>
        {!path ? (
          scene.paths.map(([line], i) => (
            <button className="pr-line" key={i} onClick={() => answer(i)}>
              {line}
            </button>
          ))
        ) : (
          <>
            <blockquote>{path[0]}</blockquote>
            <h3>{path[1]}</h3>
            {out ? (
              <>
                <blockquote>{out[0]}</blockquote>
                <small>Repercussão · {out[1]}</small>
                <h3>{out[2]}</h3>
                <p>{out[3]}</p>
              </>
            ) : (
              path[2].map(([line], i) => (
                <button className="pr-line" key={i} onClick={() => finish(i)}>
                  {line}
                </button>
              ))
            )}
            <div className="pr-row">
              {out && <button onClick={() => finish(-1)}>Trocar réplica</button>}
              <button
                onClick={() => {
                  answer(-1)
                  finish(-1)
                }}
              >
                Recomeçar
              </button>
            </div>
          </>
        )}
      </article>
    </div>
  )
}
function Recap({ t }: { t: Turn }) {
  return (
    <article>
      <small>
        {dayBR(t.day)} · {reporters[t.by].name} · {t.source}
      </small>
      <p>{t.question}</p>
      <blockquote>{t.line}</blockquote>
      {t.correction && <strong>Correção · {t.correction}</strong>}
      <p>
        {t.reaction} {t.change}
      </p>
      {t.privateReply && <em>Em particular · {t.privateReply}</em>}
    </article>
  )
}
function OnAir({
  save: s,
  pc,
  update,
  exit,
}: {
  save: GameSave
  pc: PressConferenceItem
  update: Props['update']
  exit: () => void
}) {
  const a = pc.session!,
    q = a.current!,
    r = reporters[q.who]
  const [selection, setSelection] = useState({ token: q.token, draft: -1, facts: false }),
    [flat, hide] = useState(false)
  const { draft, facts } = selection.token === q.token ? selection : { draft: -1, facts: false }
  const select = (draft: number) => setSelection({ token: q.token, draft, facts })
  const show = (facts: boolean) => setSelection({ token: q.token, draft, facts })
  const sheet =
    s.newsroom?.memory.find(
      (g) => g.team === s.userClubId && (g.id === q.event || g.id === pc.seasonYear + '/' + pc.fixtureId),
    ) ??
    s.newsroom?.memory.find((g) => g.team === s.userClubId && g.rival === a.opponent) ??
    s.newsroom?.memory.find((g) => g.team === s.userClubId)
  const op = q.options[draft],
    prev = a.turns.at(-1)
  const config =
    !flat && s.cutsceneMode !== 'desligadas'
      ? buildCutsceneConfig({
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
      : null
  const dialog = (
    <div
      key={q.token}
      ref={(node) => {
        if (node?.parentElement?.classList.contains('dialogue-panel')) node.parentElement.scrollTop = 0
      }}
      className={'pr-dialog pr ' + (s.newsroom?.large ? 'pr-big' : '')}
    >
      <div className="pr-row">
        <small>
          <Radio size={14} /> {q.follow ? 'RÉPLICA' : formats[a.format]} · {a.turns.length + 1}/{a.max}
        </small>
        <b>{r.name}</b>
        <span>{r.outlet.name}</span>
        <button className="pr-end" onClick={() => show(!facts)}>
          <NotebookPen size={14} /> {facts ? 'Voltar' : 'Consultar'}
        </button>
        {config && <button onClick={() => hide(true)}>Sem cena</button>}
        <button onClick={exit}>Pausar</button>
      </div>
      {prev && (
        <div className="pr-reaction" aria-live="polite">
          {prev.reaction} {prev.change}
        </div>
      )}
      <h3>{q.question}</h3>
      {facts ? (
        <article>
          <small>
            {q.source.origin} · {q.source.access} · {dayBR(q.source.day)}
          </small>
          <p>{q.source.public}</p>
          {q.answerSource ? (
            <blockquote>
              {r.name} · {q.answerSource}
            </blockquote>
          ) : (
            <button onClick={() => update(askSource(s, pc.id, q.token))}>Pedir a fonte ao repórter</button>
          )}
          {sheet && (
            <details open={!!q.clue && [2, 9, 11, 18].includes(q.clue)}>
              <summary>
                Súmula · {dayBR(sheet.day)} · {sheet.competition} · {sheet.score} contra {sheet.opponent}
              </summary>
              <p>{sheet.notes}</p>
            </details>
          )}
          <strong className="block mt-2">Minhas notas · particular</strong>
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
                Compromisso · {v.label} · {dayBR(v.due)}
              </p>
            ))}
          <button onClick={() => show(false)}>Voltar às respostas</button>
        </article>
      ) : op ? (
        <>
          <blockquote>{op.line}</blockquote>
          <div className="pr-row">
            <em>{warning(op)}</em>
            <button className="pr-end" onClick={() => select(-1)}>
              Trocar
            </button>
            <button className="pr-primary" onClick={() => update(respond(s, pc.id, q.token, draft))}>
              Confirmar fala
            </button>
          </div>
        </>
      ) : (
        <div className="pr-options">
          {q.options.map((o, i) => (
            <button key={i} onClick={() => select(i)}>
              {o.line}
              {warning(o) && <em>{warning(o)}</em>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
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
        onDone={exit}
        conversationMood={pc.contextKind === 'crise' ? 'pressured' : 'neutral'}
        conversation={dialog}
      />
    )
  return createPortal(
    <div className="pr-overlay" role="dialog" aria-label="Sala de imprensa" aria-modal="true">
      {dialog}
    </div>,
    document.body,
  )
}
export function PressRoom({ save: s, update, legacy }: Props) {
  const [tab, go] = useState(0),
    [search, filter] = useState(''),
    [paused, pause] = useState(false),
    [last, remember] = useState(() => pending(s).find((p) => p.session?.start)?.id ?? ''),
    [guest, bring] = useState(false),
    [fmt, choose] = useState<Format>('exclusive'),
    [error, tell] = useState('')
  const c = myClub(s),
    d = s.newsroom ?? desk({ ...s }),
    queue = pending(s),
    active = queue.find((p) => p.session?.start)
  const cap = c.players.find((p) => p.id === c.tactic.setPieces.captainId)
  const canJoin = cap && cap.intimacy >= 55 && cap.morale >= 45
  const clubName = (id?: string) =>
    s.clubs.find((c) => c.id === id)?.shortName ??
    s.world?.foreignClubs.find((c) => c.id === id)?.shortName ??
    ''
  const option = (opts: Partial<Desk>) => update({ ...s, newsroom: structuredClone({ ...d, ...opts }) })
  const close = (id: string, delegate = false) => {
    update(skipPress(s, id, delegate))
    remember(id)
    pause(false)
  }
  const start = (p: PressConferenceItem) => {
    remember(p.id)
    pause(false)
    tell('')
    if (!p.session?.start) update(openPress(s, p.id, guest && canJoin ? cap.id : undefined))
  }
  const recent = s.pressConferences.find((p) => p.id === last && p.answered)?.session
  const archive = d.archive.filter((t) =>
    [
      t.question,
      t.line,
      t.name,
      t.news,
      t.source,
      clubName(t.club),
      clubName(t.opponent),
      reporters[t.by].name,
      t.season,
      t.day,
      dayBR(t.day),
      t.match,
      t.competition,
      formats[t.format],
      d.vows.find((v) => v.key === t.key)?.label,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase()),
  )
  const ask = () => {
    const match = d.memory.find((g) => g.team === c.id)
    const f = ['mixed', 'flash'].includes(fmt)
      ? fixtures(s).find((f) => s.seasonYear + '/' + f.id === match?.id && f.played)
      : undefined
    if (['mixed', 'flash'].includes(fmt) && !f) {
      tell('Disponível depois da primeira partida.')
      return
    }
    const next = invite(s, fmt, f)
    if (s === next) tell('Sem pauta nova para este formato.')
    else {
      tell('Convite incluído na agenda.')
      update(next)
    }
  }
  if (active?.session?.current && !paused)
    return <OnAir key={active.id} save={s} pc={active} update={update} exit={() => pause(true)} />
  return (
    <section className={'pr pr-room ' + (d.large ? 'pr-big' : '')}>
      <nav className="pr-row">
        {tabs.map((t, i) => (
          <button key={t} aria-pressed={tab === i} onClick={() => go(i)}>
            {i === 0 && <Mic size={14} />}
            {t}
            {i === 0 ? ' ' + queue.length : ''}
          </button>
        ))}
        <small className="pr-end">{dayBR(s.currentDateIso)}</small>
      </nav>
      <div className="pr-scroll" key={tab}>
        {tab === 0 && (
          <>
            {recent && (
              <article>
                <div className="pr-row">
                  <strong>{recent.closed}</strong>
                  <button className="pr-end" onClick={() => remember('')}>
                    Fechar resumo
                  </button>
                </div>
                {[...recent.turns].reverse().map((t) => (
                  <Recap t={t} key={t.key} />
                ))}
              </article>
            )}
            <div className="pr-grid">
              <main className="pr-col">
                {queue.length === 0 && (
                  <article>Agenda livre. Convide um veículo ou avance até o próximo jogo.</article>
                )}
                {queue.map((p) => {
                  const a = p.session
                  return (
                    <article key={p.id}>
                      <div className="pr-row">
                        <strong>
                          {p.contextLabel} {clubName(a?.opponent)}
                        </strong>
                        {a && <small className="pr-end">Até {dayBR(a.due)}</small>}
                      </div>
                      <p>
                        {p.journalistName} · {p.outletName} {a && ' · até ' + a.max + ' falas'}
                      </p>
                      {a ? (
                        <div className="pr-row">
                          <button
                            className="pr-primary"
                            disabled={!!active && active.id !== p.id}
                            onClick={() => start(p)}
                          >
                            {a.start ? 'Retomar' : 'Entrar na coletiva'}
                          </button>
                          <button onClick={() => close(p.id, true)}>Delegar</button>
                          <button onClick={() => close(p.id)}>{a.start ? 'Encerrar' : 'Recusar'}</button>
                        </div>
                      ) : (
                        <>
                          <h3>{p.question}</h3>
                          {(['confiante', 'humilde', 'blindar', 'provocar'] as PressTone[]).map((t) => (
                            <button key={t} onClick={() => legacy(p.id, t)}>
                              {pressReply(p, t)}
                            </button>
                          ))}
                        </>
                      )}
                    </article>
                  )
                })}
              </main>
              <aside className="pr-col">
                <article>
                  <small>Assessoria</small>
                  {cap && (
                    <label>
                      <input
                        type="checkbox"
                        disabled={!canJoin || !!active}
                        checked={guest && !!canJoin}
                        onChange={(e) => bring(e.target.checked)}
                      />{' '}
                      {cap.name} {canJoin ? 'na mesa' : 'prefere não participar'}
                    </label>
                  )}
                  <div className="pr-row">
                    <select
                      aria-label="Escolher formato"
                      value={fmt}
                      onChange={(e) => {
                        choose(e.target.value as Format)
                        tell('')
                      }}
                    >
                      {pressFormats.map((t) => (
                        <option value={t} key={t}>
                          {formats[t]}
                        </option>
                      ))}
                    </select>
                    <button disabled={!!active || d.lastInvite === s.currentDateIso} onClick={ask}>
                      Convidar
                    </button>
                  </div>
                  <p>
                    {error ||
                      (d.lastInvite === s.currentDateIso ? 'Novo convite amanhã.' : 'Um convite por dia.')}
                  </p>
                </article>
                <article>
                  <small>Compromissos</small>
                  {!d.vows.some((v) => !v.status) && <p>Nenhuma cobrança pendente.</p>}
                  {d.vows
                    .filter((v) => !v.status)
                    .map((v) => (
                      <p key={v.key}>
                        {v.label} · {dayBR(v.due)}
                      </p>
                    ))}
                </article>
              </aside>
            </div>
          </>
        )}
        {tab === 1 && (
          <div className="pr-grid">
            <div className="pr-col">
              <strong>Acesso restrito · sua equipe</strong>
              {d.rumors.map((w) => (
                <article key={w.id}>
                  <small>
                    {w.name} · {dayBR(w.day)} · {w.speech?.scope ?? w.kind}
                  </small>
                  <p>{w.fact}</p>
                  <span>
                    {w.reason} · {w.witnesses.join(', ')}
                  </span>
                  {w.source ? (
                    <blockquote>
                      {w.source.origin} · {w.source.public}
                    </blockquote>
                  ) : (
                    <p>Sem fonte conhecida fora da sala.</p>
                  )}
                  {w.checked ? (
                    <p>{w.checked}</p>
                  ) : (
                    w.source &&
                    !w.resolved &&
                    w.expires >= s.currentDateIso && (
                      <div className="pr-row">
                        <button onClick={() => update(investigate(s, w.id, 'capitão'))}>Ouvir capitão</button>
                        <button onClick={() => update(investigate(s, w.id, 'reunião'))}>
                          Reunir e restringir acesso
                        </button>
                        <button onClick={() => update(investigate(s, w.id, 'nota'))}>
                          Publicar pedido de contexto
                        </button>
                      </div>
                    )
                  )}
                </article>
              ))}
              {d.observed.map((w) => (
                <article key={w.id}>
                  <small>
                    {w.phase} · {w.team} · {dayBR(w.day)}
                  </small>
                  <p>
                    {w.name} · {w.source?.public ?? 'Sem pista pública'}
                  </p>
                  {!w.closed && (
                    <button
                      onClick={() => {
                        const n = structuredClone(s)
                        trackWatch(n, w.club, w.target, 'desistência')
                        update(n)
                      }}
                    >
                      Encerrar interesse
                    </button>
                  )}
                </article>
              ))}
              {d.projects.map((w) => (
                <article key={w.key}>
                  <small>
                    {w.phase} · {w.title}
                  </small>
                  <p>
                    {w.reason} · {w.term} · {w.public ? 'Público' : 'Privado'}
                  </p>
                  {w.first && <p>Estreia · {w.attendance} presentes</p>}
                </article>
              ))}
              {!d.projects.length && !d.rumors.length && !d.observed.length && (
                <article>Conversas com atletas, observações e projetos vão aparecer aqui.</article>
              )}
            </div>
            <aside className="pr-col">
              <strong>Recados e cobranças</strong>
              {d.vows.map((v) => (
                <article key={v.key}>
                  <small>
                    {dayBR(v.day)} · {v.status ?? 'Em aberto'}
                  </small>
                  <p>{v.label}</p>
                </article>
              ))}
              {d.log.map((l) => (
                <article key={l.id}>
                  <small>{dayBR(l.day)}</small>
                  <p>{l.text}</p>
                </article>
              ))}
            </aside>
          </div>
        )}
        {tab === 2 && (
          <div className="pr-col">
            <input
              type="search"
              aria-label="Buscar no arquivo"
              placeholder="Buscar repórter, atleta, rival, frase ou temporada…"
              value={search}
              onChange={(e) => filter(e.target.value)}
            />
            {archive.map((t) => {
              const player = c.players.some((p) => p.id === t.person)
              return (
                <details key={t.key}>
                  <summary>
                    {dayBR(t.day)} · {clubName(t.club)} {clubName(t.opponent)} ·{' '}
                    {t.correction ? 'Retificada · ' : t.repaired ? 'Conversa realizada · ' : ''}
                    {t.news}
                  </summary>
                  <small>{t.competition}</small>
                  <Recap t={t} />
                  {d.vows
                    .filter((v) => v.key === t.key)
                    .map((v) => (
                      <p key={v.key}>
                        {v.label} · {v.status ?? 'Em aberto'}
                      </p>
                    ))}
                  {t.club === c.id &&
                    t.stint === d.stint &&
                    !t.correction &&
                    !t.repaired &&
                    ['deny', 'blame', 'double', 'expose', 'reveal', 'taunt'].includes(t.act) && (
                      <div className="pr-row">
                        <button onClick={() => update(repair(s, t.key, 'publicar'))}>
                          Publicar retratação
                        </button>
                        {player && (
                          <>
                            <button onClick={() => update(repair(s, t.key, 'pessoal'))}>
                              Falar em particular
                            </button>
                            <button onClick={() => update(repair(s, t.key, 'mediar'))}>Pedir mediação</button>
                          </>
                        )}
                      </div>
                    )}
                </details>
              )
            })}
            {s.pressConferences
              .filter((t) => !t.session && t.answered && t.quote)
              .map((t) => (
                <article key={t.id}>
                  {t.question}
                  <blockquote>{t.quote}</blockquote>
                </article>
              ))}
            {!archive.length && <p>Nenhuma fala encontrada nesta busca.</p>}
          </div>
        )}
        {tab === 3 && (
          <div className="pr-profiles">
            {reporters.map((r, i) => {
              const w = d.writers[i]
              return (
                <article key={i}>
                  <small>{r.outlet.name}</small>
                  <h3>{r.name}</h3>
                  <p>
                    {roles[i]} · {w?.asked ?? 0} respostas
                  </p>
                  <span>
                    Confiança {w?.trust ?? 50} · Acesso {w?.access ?? 50} · Precisão{' '}
                    {w?.accuracy ?? 55 + ((i * 13) % 41)}
                  </span>
                  {w && (
                    <button
                      className="pr-line"
                      onClick={() => {
                        filter(r.name)
                        go(2)
                      }}
                    >
                      Ver arquivo
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        )}
        {tab === 4 && <Rehearse />}
        {tab === 5 && (
          <div className="pr-grid">
            <article>
              <small>Ritmo de entrevistas</small>
              {(['completo', 'essencial', 'delegado'] as const).map((pace, i) => (
                <button
                  className="pr-line"
                  key={pace}
                  aria-pressed={d.pace === pace}
                  onClick={() => option({ pace })}
                >
                  {
                    [
                      'Completo · todas as pautas',
                      'Essencial · só grandes acontecimentos',
                      'Delegado · auxiliar atende a rotina',
                    ][i]
                  }
                </button>
              ))}
              <p>Vale para os próximos convites. O auxiliar não assume compromissos.</p>
            </article>
            <article>
              <small>Preferências</small>
              <label>
                <input
                  type="checkbox"
                  checked={d.large}
                  onChange={(e) => option({ large: e.target.checked })}
                />{' '}
                Texto ampliado
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={d.less}
                  onChange={(e) => option({ less: e.target.checked })}
                />{' '}
                Menos sátira nas próximas perguntas
              </label>
              <label>
                Acesso ao CT{' '}
                <select
                  value={d.mode ?? ''}
                  onChange={(e) => option({ mode: (e.target.value || undefined) as Desk['mode'] })}
                >
                  <option value="">Normal</option>
                  <option value="aberto">Aberto</option>
                  <option value="restrito">Restrito</option>
                </select>
              </label>
              <p>Abrir o CT aumenta a chance de relatos chegarem à imprensa.</p>
            </article>
          </div>
        )}
      </div>
    </section>
  )
}
