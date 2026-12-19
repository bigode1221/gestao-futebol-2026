import { getNextUserFixture } from '../engine/seasonEngine';
import { importantFixture, bonusOptions } from '../engine/phase2Finance';
import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Heart,
  MessageCircle,
  Mic,
  Repeat2,
  Send,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { buildCutsceneConfig } from '../engine/cutscene/scenes';
import {pressReply} from '../engine/pressReplies';
import type { Club, GameSave, PlayerInboxMessage, PressTone, SocialPost } from '../engine/types';
import {
  getPressRepeatLevel,
  getPressToneCardInfo,
  PRESS_CONTEXT_BADGE,
} from '../engine/careerEvents';
import { Avatar3D, clubToBrandInfo } from './Avatar3D';
import { CutsceneStage } from './CutsceneStage';
import { PlayerAvatar } from './PlayerAvatar';

interface SocialInboxViewProps {
  save: GameSave;
  userClub: Club;
  subTab: string;
  onToggleFollow: (accountId: string) => void;
  onCreatePost: (text: string) => void;
  onRespondPlayerMessage: (
    msgId: string,
    promise: NonNullable<PlayerInboxMessage['chosenPromise']>
  ) => void;
  onAnswerPress: (pressId: string, tone: PressTone, rude?:boolean) => void;
  onUpdateSave?: (next: GameSave) => void;
}

export const SocialInboxView: React.FC<SocialInboxViewProps> = ({
  save,
  userClub,
  subTab,
  onToggleFollow,
  onCreatePost,
  onRespondPlayerMessage,
  onAnswerPress,
  onUpdateSave,
}) => {
  const [onlyFollowing, setOnlyFollowing] = useState(true);
  const [draft, setDraft] = useState('');
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [playedPressIds, setPlayedPressIds] = useState<string[]>([]);
  const [pressDraft,setPressDraft]=useState<{id:string;tone:PressTone;rude?:boolean}|null>(null);

  const pendingPress = useMemo(
    () => save.pressConferences.find((p) => !p.answered && !p.expired && p.round === save.currentRound && p.seasonYear === save.seasonYear) ?? null,
    [save.pressConferences]
  );

  const pressCutscene = useMemo(() => {
    if (subTab !== 'coletivas' || !pendingPress || playedPressIds.includes(pendingPress.id)) return null;
    return buildCutsceneConfig({
      id: 'press_arrival',
      mode: save.cutsceneMode ?? 'completas',
      seenCount: save.cutsceneSeen?.press_arrival ?? 0,
      seasonYear: save.seasonYear,
      round: save.currentRound,
      isImportantPress:
        pendingPress.contextKind === 'derby' ||
        pendingPress.contextKind === 'crise' ||
        save.currentRound === 1,
      boardConfidence: save.boardConfidence,
      saveId: save.id,
      context: {
        eventId: pendingPress.id,
        mood:
          pendingPress.contextKind === 'crise'
            ? 'pressured'
            : pendingPress.contextKind === 'favorito_casa'
            ? 'confident'
            : 'neutral',
      },
    });
  }, [
    subTab,
    pendingPress,
    playedPressIds,
    save.cutsceneMode,
    save.cutsceneSeen?.press_arrival,
    save.seasonYear,
    save.currentRound,
    save.boardConfidence,
    save.id,
  ]);

  const accountMap = new Map(save.socialAccounts.map((a) => [a.id, a]));
  const followingCount = save.socialAccounts.filter((a) => a.following).length;

  const visiblePosts: SocialPost[] = save.socialPosts.filter((post) => {
    if (subTab === 'noticias') return Boolean(post.headline);
    if (!onlyFollowing) return true;
    const acc = accountMap.get(post.accountId);
    if (!acc) return true; // posts do próprio treinador
    return acc.following;
  });

  const handlePublish = () => {
    if (!draft.trim()) return;
    onCreatePost(draft.trim());
    setDraft('');
  };

  // SUB-ABA NOVA: MENSAGENS & PEDIDOS DO VESTIÁRIO (INTIMIDADE & PROMESSAS!)
  if (subTab === 'mensagens') {
    const nextFx=getNextUserFixture(save);
    const sortedMsgs = [...save.playerMessages].sort((a, b) => Number(a.resolved) - Number(b.resolved));
    return (
      <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-3.5 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            Vestiário — Pedidos de Jogadores & Gestão de Intimidade
          </div>
          <span className="text-[10px] text-slate-400">
            Cumprir promessas sobe a Intimidade; quebrar ou escalar quem pediu descanso derruba a confiança!
          </span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {nextFx&&importantFixture(save,nextFx)&&<div className="border border-amber-700 rounded p-2 text-xs"><b>{userClub.presidentName}: Jogo importante!</b><p>O torcedor espera uma grande atuação. Bônus opcional, pago apenas se vencer ou avançar.</p><div className="flex flex-wrap gap-1">{bonusOptions(save).map((amount,i)=><button key={i} className={`rounded px-2 py-1 ${((save.bonuses?.[nextFx.id]??0)===amount)?'bg-emerald-700':'bg-slate-800'}`} onClick={()=>onUpdateSave?.({...save,bonuses:{...save.bonuses,[nextFx.id]:amount}})}>{['Sem bônus','Baixo','Médio','Alto'][i]} · R$ {amount} mi</button>)}</div></div>}
          {(save.scoutAssignments??[]).filter(r=>r.ready).slice(-5).map(r=><div key={r.playerId+r.kind} className="text-xs p-2 bg-slate-900 rounded"><b>Relatório de olheiro concluído</b><p>{save.clubs.find(c=>c.id===r.clubId)?.players.find(p=>p.id===r.playerId)?.name??'Atleta'} · {r.kind==='full'?'Completa':'Simples'} · consulte em Mercado.</p></div>)}
          {sortedMsgs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-xs gap-1">
              <CheckCircle2 className="w-8 h-8 text-emerald-400/70" />
              <div className="font-bold text-slate-200">Vestiário tranquilo no momento!</div>
              <div className="text-[11px]">
                Reservas em destaque e titulares desgastados podem pedir uma conversa aqui.
              </div>
            </div>
          ) : (
            sortedMsgs.map((msg) => {
              const player = userClub.players.find((p) => p.id === msg.playerId);
              const intim = player?.intimacy ?? 70;
              return (
                <div
                  key={msg.id}
                  className={`p-3 rounded-xl border ${
                    msg.resolved
                      ? 'bg-[#0B111E]/70 border-slate-800/80 opacity-80'
                      : 'bg-[#0D1729] border-amber-500/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {player && (
                        <PlayerAvatar
                          player={player}
                          jerseyColor={userClub.primaryColor}
                          size={40}
                          facepackEnabled={save.facepackEnabled}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black text-white">{msg.playerName}</span>
                          {player && (
                            <span className="text-[10px] text-slate-400">
                              {player.macroPosition} • OVR {player.overall} • Fôlego {Math.round(player.stamina)}% •{' '}
                              <strong className={intim >= 70 ? 'text-emerald-400' : intim >= 45 ? 'text-amber-300' : 'text-rose-400'}>
                                Intimidade {intim}%
                              </strong>
                            </span>
                          )}
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            Rodada {msg.roundCreated}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 mt-1 leading-relaxed italic">&ldquo;{msg.text}&rdquo;</p>
                      </div>
                    </div>

                    {msg.resolved && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black shrink-0">
                        {msg.outcome==='expired'?'Encerrado':msg.outcome==='kept'?'Promessa cumprida':msg.outcome==='broken'?'Promessa quebrada':
                          msg.chosenPromise==='play_next'?'Titularidade combinada':msg.chosenPromise==='rest_next'?'Descanso combinado':'Respondido ✓'}
                      </span>
                    )}
                  </div>

                  {!msg.resolved && (
                    <div className="mt-2.5 pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                      {msg.kind === 'play_time' ? (
                        <>
                          <button
                            onClick={() => onRespondPlayerMessage(msg.id, 'play_next')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black cursor-pointer"
                          >
                            ✅ Prometer Titularidade no Próx. Jogo (+14 intim. se cumprir / -22 se quebrar)
                          </button>
                          <button
                            onClick={() => onRespondPlayerMessage(msg.id, 'refused')}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] font-bold cursor-pointer"
                          >
                            🗣️ Explicar decisão tática (-6 intim.)
                          </button>
                          <button
                            onClick={() => onRespondPlayerMessage(msg.id, 'list_transfer')}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/50 text-rose-200 text-[11px] font-bold cursor-pointer"
                          >
                            💰 Liberar p/ Negociação (-10 intim.)
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => onRespondPlayerMessage(msg.id, 'rest_next')}
                            className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-black cursor-pointer"
                          >
                            🛌 Começar no banco (+10 intim. se poupar / -20 se escalar!)
                          </button>
                          <button
                            onClick={() => onRespondPlayerMessage(msg.id, 'refused')}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] font-bold cursor-pointer"
                          >
                            🔥 Preciso de você em campo (-8 intim.)
                          </button>
                          <button
                            onClick={() => onRespondPlayerMessage(msg.id, 'list_transfer')}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/50 text-rose-200 text-[11px] font-bold cursor-pointer"
                          >
                            💰 Liberar para o Mercado
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // SUB-ABA NOVA: COLETIVAS DE IMPRENSA COM PALCO 3D & JORNALISTAS!
  if (subTab === 'coletivas') {
    const sortedPress = [...save.pressConferences].sort((a, b) => Number(a.answered) - Number(b.answered));
    const latestAnswered = save.pressConferences.find((p) => p.answered && !p.expired);
    const pressMood: 'neutro' | 'feliz' | 'serio' | 'tenso' =
      latestAnswered?.chosenTone === 'provocar'
        ? 'tenso'
        : latestAnswered?.chosenTone === 'blindar'
        ? 'serio'
        : latestAnswered?.chosenTone === 'confiante'
        ? 'feliz'
        : 'neutro';

    return (
      <div className="h-full grid grid-cols-12 gap-2 overflow-hidden">
        {pressCutscene && pendingPress && (
          <CutsceneStage filmOptions={save.filmOptions} key={pendingPress.id} config={pressCutscene} coachAvatar={save.managerAvatar} coachName={save.managerName} brand={clubToBrandInfo(userClub)} soundEnabled={save.soundEnabled??true} onToggleSound={()=>onUpdateSave?.({...save,soundEnabled:!(save.soundEnabled??true)})} onDone={()=>{}} pressAction={pressDraft?.id===pendingPress.id?(pressDraft.rude?'rude':pressDraft.tone):undefined} conversationMood={pressDraft?.id===pendingPress.id?(pressDraft.tone==='provocar'?'pressured':pressDraft.tone==='confiante'?'confident':'neutral'):undefined} conversation={<div className="phase3-press-content space-y-2 text-white">
            <div className="flex items-center gap-2"><div className="phase3-reporter-icon">{save.socialAccounts.find(a=>a.id===pendingPress.portalAccountId)?.initials??'IM'}</div><div className="min-w-0"><b className="block text-sm">{pendingPress.journalistName}</b><span className="text-[11px] text-sky-300">{pendingPress.outletName??save.socialAccounts.find(a=>a.id===pendingPress.portalAccountId)?.name??'Imprensa'}</span></div></div><div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pendingPress.contextLabel}</div>
            <div className="text-sm leading-snug font-medium">“{pendingPress.question}”</div>
            {pressDraft?.id===pendingPress.id?<>
              <blockquote className="rounded-lg bg-white/10 p-3 text-sm">
                <b>{save.managerName} </b>“{pressReply(pendingPress,pressDraft.tone,pressDraft.rude)}”
              </blockquote>
              <div className="text-[11px] text-emerald-300">{getPressToneCardInfo(pressDraft.tone,pendingPress.contextKind??'equilibrado').gain}</div>
              <div className="text-[11px] text-rose-300">{pressDraft.rude?'Gesto obsceno ao vivo · Diretoria −8% · Rival motivado':getPressToneCardInfo(pressDraft.tone,pendingPress.contextKind??'equilibrado').risk}</div>
              <div className="flex gap-2">
                <button className="flex-1 rounded bg-slate-700 p-2 text-xs" onClick={()=>setPressDraft(null)}>Escolher outra resposta</button>
                <button className="flex-1 rounded bg-emerald-500 text-slate-950 font-bold p-2 text-xs" onClick={()=>{
                  setPlayedPressIds(prev=>[...prev,pendingPress.id]);
                  onAnswerPress(pendingPress.id,pressDraft.tone,pressDraft.rude);
                  setPressDraft(null);
                }}>Confirmar e encerrar coletiva</button>
              </div>
            </>:<div className="grid grid-cols-2 gap-1.5">
              {(['confiante','humilde','provocar','blindar'] as const).map(tone=>{
                const info=getPressToneCardInfo(tone,pendingPress.contextKind??'equilibrado');
                const reply=pressReply(pendingPress,tone);
                return <button key={tone} className="rounded-lg border border-slate-500 bg-slate-900/85 p-2 text-left text-xs" onClick={()=>setPressDraft({id:pendingPress.id,tone})}>
                  <b>{info.title}</b>{getPressRepeatLevel(save,tone)>0&&<span className="ml-2 text-amber-300">Repetido</span>}
                  <span className="block text-[11px] text-slate-200">{reply}</span>
                </button>;
              })}
              <button className="col-span-2 rounded-lg border border-rose-500/60 bg-rose-950/70 p-2 text-xs text-rose-100" onClick={()=>setPressDraft({id:pendingPress.id,tone:'provocar',rude:true})}>
                <b>Sem filtro</b> · Palavrão e dedo do meio · Diretoria −8%
              </button>
            </div>}
          </div>}/>
        )}
        {/* Bancada 3D da Sala de Imprensa */}
        <div className="col-span-5 bg-[#111929] border border-slate-800 rounded-xl p-2 flex flex-col items-center justify-between min-h-0 overflow-auto">
          <div className="w-full flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-purple-400 flex items-center gap-1">
              <Mic className="w-3.5 h-3.5" />
              Sala de Imprensa
            </span>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-black animate-pulse">
              AO VIVO
            </span>
          </div>

          <Avatar3D
            config={save.managerAvatar}
            clubBrand={clubToBrandInfo(userClub)}
            mood={pressMood}
            animation="talk"
            cameraFocus="bust"
            scenePreset="press"
            facingAngle={0.08}
            interactive={true}
            showControls={true}
            use3D={save.use3DAvatars}
            width={180}
            height={180}
          />

          <div className="w-full bg-[#090D16] border border-slate-800 rounded-lg p-2 text-center">
            <div className="text-xs font-extrabold text-white truncate">{save.managerName}</div>
            <div className="text-[10px] text-slate-400 truncate">
              Coletiva Oficial • {userClub.name}
            </div>
          </div>
        </div>

        {/* Perguntas dos Jornalistas */}
        <div className="col-span-7 bg-[#111929] border border-slate-800 rounded-xl p-2 flex flex-col min-h-0 overflow-hidden">
          <div className="flex items-center justify-between mb-2.5">
            <div className="text-xs font-black uppercase text-purple-400 flex items-center gap-1.5">
              <Mic className="w-4 h-4" />
              Perguntas da Imprensa & Repercussão no Twitter da Bola
            </div>
            <span className="text-[10px] text-slate-400">Toda fala tem bônus E risco — e entra em campo!</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {sortedPress.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Nenhuma coletiva agendada para esta rodada.
              </div>
            ) : (
              sortedPress.map((pc) => (
                <div
                  key={pc.id}
                  className={`p-3 rounded-xl border ${
                    pc.answered ? 'bg-[#0B111E]/75 border-slate-800' : 'bg-[#0E162A] border-purple-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] mb-1">
                    <span className="font-black text-purple-300 uppercase">{pc.contextLabel}</span>
                    <span className="text-slate-400 text-right">{pc.journalistName}{pc.outletName&&` · ${pc.outletName}`}</span>
                  </div>
                  <p className="text-xs text-white font-semibold leading-relaxed">&ldquo;{pc.question}&rdquo;</p>

                  {pc.quote&&<blockquote className="mt-1 text-sky-200">“{pc.quote}”</blockquote>}
                  {pc.expired ? <p className="text-amber-300">Ignorada / Expirada</p> : pc.answered ? (
                    <div className="mt-2 space-y-1">
                      <div className="text-[11px] text-emerald-300 font-bold">
                        ✅ Respondida no tom &ldquo;{pc.chosenTone}&rdquo; — Manchete publicada no Twitter da Bola!
                      </div>
                      {pc.summary && (
                        <div className="text-[10px] text-slate-300 bg-[#090D16] border border-slate-800 rounded-md px-2 py-1 leading-snug">
                          {pc.summary}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <button className="rounded bg-rose-950 p-2 text-xs text-rose-100" onClick={()=>{
                        if(window.confirm(pressReply(pc,'provocar',true)+' Mostrar o dedo do meio ao vivo? Diretoria −8%.'))onAnswerPress(pc.id,'provocar',true);
                      }}>Sem filtro · Palavrão e dedo do meio · Diretoria −8%</button>
                      {pc.contextKind && (
                        <div
                          className={`mt-1.5 px-2 py-1 rounded-md border text-[10px] leading-snug ${PRESS_CONTEXT_BADGE[pc.contextKind].cls}`}
                        >
                          <strong>{PRESS_CONTEXT_BADGE[pc.contextKind].label}</strong> —{' '}
                          {PRESS_CONTEXT_BADGE[pc.contextKind].hint}
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {(
                          [
                            ['confiante', 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-100'],
                            ['humilde', 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/40 text-sky-100'],
                            ['provocar', 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-100'],
                            ['blindar', 'bg-purple-500/15 hover:bg-purple-500/25 border-purple-500/40 text-purple-100'],
                          ] as const
                        ).map(([tone, cls]) => {
                          const info = getPressToneCardInfo(tone, pc.contextKind ?? 'equilibrado');
                          const rep = getPressRepeatLevel(save, tone);
                          return (
                            <button
                              key={tone}
                              onClick={() => onAnswerPress(pc.id, tone)}
                              className={`p-2 rounded-lg border text-left cursor-pointer transition ${cls}`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[11px] font-black">
                                <span>{info.title}</span>
                                {rep > 0 && (
                                  <span className="px-1 rounded bg-amber-400 text-slate-950 text-[8.5px] font-black">
                                    {rep === 1 ? '⚠️ REPETIDO' : '⚠️ MANJADO'}
                                  </span>
                                )}
                              </div>
                              <div className="text-[9px] text-emerald-300 mt-0.5 leading-snug">“{pressReply(pc,tone)}”</div>
                              <div className="text-[9px] text-emerald-300">✅ {info.gain}</div>
                              <div className="text-[9px] text-rose-300 mt-0.5 leading-snug">⚠️ {info.risk}</div>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (subTab === 'contas') {
    return (
      <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-3.5 flex flex-col overflow-hidden">
        <div className="text-xs font-extrabold uppercase text-sky-400 mb-2">
          Portais por País, Clubes & Analistas para Seguir
        </div>
        <div className="grid grid-cols-3 gap-2.5 overflow-y-auto flex-1 pr-1">
          {save.socialAccounts.map((acc) => (
            <div
              key={acc.id}
              className="bg-[#0B111E] border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black text-white shrink-0"
                    style={{ backgroundColor: acc.avatarBg }}
                  >
                    {acc.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                      {acc.name}
                      {acc.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {acc.handle} • {acc.country}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onToggleFollow(acc.id)}
                  className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                    acc.following
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-sky-500 text-slate-950'
                  }`}
                >
                  {acc.following ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                  {acc.following ? 'Seguindo' : 'Seguir'}
                </button>
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">{acc.bio}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full grid grid-cols-12 gap-3 overflow-hidden">
      {/* Coluna Esquerda (3 cols): Perfil do Técnico estilo Twitter do FM */}
      <div className="col-span-3 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col justify-between overflow-y-auto">
        <div className="space-y-3">
          <div className="flex flex-col items-center text-center pt-1">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center font-black text-sm text-white border-2 border-sky-400 shadow"
              style={{ backgroundColor: userClub.primaryColor }}
            >
              {userClub.shortName}
            </div>
            <div className="text-xs font-extrabold text-white mt-1.5">{save.managerName}</div>
            <div className="text-[11px] text-sky-400 font-semibold">{save.managerHandle}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Treinador • {userClub.name}</div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-center text-[10px] bg-[#090D16] p-2 rounded-lg border border-slate-800">
            <div>
              <div className="text-slate-400">Seguindo</div>
              <div className="text-sm font-black text-white">{followingCount}</div>
            </div>
            <div>
              <div className="text-slate-400">Posts no Feed</div>
              <div className="text-sm font-black text-sky-400">{save.socialPosts.length}</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase font-bold text-slate-400">Filtro do Feed</div>
            <div className="grid grid-cols-2 gap-1">
              <button
                onClick={() => setOnlyFollowing(true)}
                className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                  onlyFollowing ? 'bg-sky-500 text-slate-950' : 'bg-[#090D16] text-slate-300 border border-slate-800'
                }`}
              >
                Seguindo
              </button>
              <button
                onClick={() => setOnlyFollowing(false)}
                className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                  !onlyFollowing ? 'bg-sky-500 text-slate-950' : 'bg-[#090D16] text-slate-300 border border-slate-800'
                }`}
              >
                Mundo da Bola
              </button>
            </div>
          </div>
        </div>

        {/* Postar declaração rápida do técnico */}
        <div className="pt-2 border-t border-slate-800 space-y-1.5">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={2}
            placeholder="Mande um recado à torcida..."
            className="w-full bg-[#090D16] border border-slate-700 rounded-lg p-2 text-[11px] text-white resize-none focus:outline-none focus:border-sky-400"
          />
          <button
            onClick={handlePublish}
            className="w-full py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Send className="w-3 h-3" />
            Publicar Post
          </button>
        </div>
      </div>

      {/* Centro (6 cols): Feed Social Vivo */}
      <div className="col-span-6 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <span className="text-xs font-extrabold uppercase tracking-wider text-sky-400">
            {subTab === 'noticias' ? '📰 Manchetes dos Portais' : '🐦 Twitter da Bola — Timeline'}
          </span>
          <span className="text-[10px] text-slate-400">{visiblePosts.length} publicações</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 mt-2 pr-1">
          {visiblePosts.map((post) => {
            const acc = accountMap.get(post.accountId);
            const isUserPost = post.accountId === 'user-manager';
            const liked = likedIds.includes(post.id);

            return (
              <article
                key={post.id}
                className={`p-3 rounded-xl border transition ${
                  post.isBreaking
                    ? 'bg-[#0D1829] border-sky-500/40'
                    : 'bg-[#0B111E] border-slate-800/80'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0"
                    style={{ backgroundColor: isUserPost ? userClub.primaryColor : acc?.avatarBg ?? '#334155' }}
                  >
                    {isUserPost ? userClub.shortName.slice(0, 2) : acc?.initials ?? 'NB'}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="text-xs font-extrabold text-white truncate">
                          {isUserPost ? save.managerName : acc?.name ?? 'Portal'}
                        </span>
                        {(isUserPost || acc?.verified) && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                      </div>
                      <span className="text-[10px] text-slate-500 shrink-0">{post.dateLabel}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                      <span className="truncate">{isUserPost ? save.managerHandle : acc?.handle}</span>
                      {acc?.country && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 shrink-0">
                          {acc.country}
                        </span>
                      )}
                    </div>

                    {post.headline && (
                      <div className="text-xs font-extrabold text-emerald-300 mt-1">{post.headline}</div>
                    )}
                    <p className="text-[11px] text-slate-200 mt-1 leading-relaxed">{post.body}</p>

                    {post.hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {post.hashtags.map((tag) => (
                          <span key={tag} className="text-[10px] font-semibold text-sky-400">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-5 mt-2 pt-1.5 border-t border-slate-800/70 text-[10px] text-slate-400">
                      <button
                        onClick={() =>
                          setLikedIds((prev) =>
                            prev.includes(post.id) ? prev.filter((i) => i !== post.id) : [...prev, post.id]
                          )
                        }
                        className={`flex items-center gap-1 cursor-pointer ${liked ? 'text-rose-400 font-bold' : 'hover:text-rose-400'}`}
                      >
                        <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
                        {post.likes + (liked ? 1 : 0)}
                      </button>
                      <span className="flex items-center gap-1">
                        <Repeat2 className="w-3 h-3" />
                        {post.reposts}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="w-3 h-3" />
                        {post.replies}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Direita (3 cols): Portais e Pessoas para Seguir */}
      <div className="col-span-3 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
        <div className="text-[10px] uppercase font-extrabold text-slate-400 pb-2 border-b border-slate-800">
          Portais & Clubes a Seguir
        </div>
        <div className="flex-1 overflow-y-auto space-y-1.5 mt-2 pr-1">
          {save.socialAccounts.map((acc) => (
            <div
              key={acc.id}
              className="bg-[#0B111E] border border-slate-800/80 rounded-lg px-2 py-1.5 flex items-center justify-between gap-1.5"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-white truncate">{acc.name}</div>
                <div className="text-[9px] text-slate-400 truncate">{acc.country} • {acc.category}</div>
              </div>
              <button
                onClick={() => onToggleFollow(acc.id)}
                className={`px-2 py-0.5 rounded text-[9px] font-bold cursor-pointer shrink-0 ${
                  acc.following
                    ? 'bg-slate-800 text-emerald-300 border border-emerald-500/40'
                    : 'bg-sky-500 text-slate-950'
                }`}
              >
                {acc.following ? '✓' : '+'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
