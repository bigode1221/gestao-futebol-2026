import {availableCash} from '../engine/transferMarket';
import {getDefaultSeasonObjective} from '../engine/careerEvents';
import {commitment} from '../engine/press/attendance';
import {crisisSource} from '../engine/confidence';
import React, { useMemo, useState } from 'react';
import { AlertTriangle, Briefcase, CheckCircle2, Handshake, ShieldAlert, Star } from 'lucide-react';
import { getBargainingPower } from '../engine/careerEvents';
import { generateUniqueCharacterDNA } from '../engine/characterDNA';
import type { Club, ClubOffer, EmergencyChallenge, GameSave, SeasonObjective } from '../engine/types';
import { Avatar3D, clubToBrandInfo } from './Avatar3D';
import { CutsceneStage } from './CutsceneStage';
import type { CutsceneStageConfig } from '../engine/cutscene/scenes';
import { ClubBadge } from './ClubBadge';

export interface BoardMeetingResult {
  objective: SeasonObjective;
  budgetDeltaM: number;
  boardConfidenceDelta: number;
  fanConfidenceDelta: number;
  moraleDelta: number;
  ruptureTriggered: boolean;
  activateProbation: boolean;
  firedOnRenewal?: boolean;
}

interface BoardMeetingModalProps {
  save: GameSave;
  userClub: Club;
  onComplete: (result: BoardMeetingResult) => void;
  scene?: CutsceneStageConfig | null;
  onToggleSound?: () => void;
}

export const BoardMeetingModal: React.FC<BoardMeetingModalProps> = ({ save, userClub, onComplete, scene, onToggleSound }) => {
  const power = getBargainingPower(save.managerLevel);
  const baseObjective = useMemo(() => structuredClone(save.seasonObjective), [save.seasonObjective]);
  const [patience, setPatience] = useState<number>(
    save.managerLevel === 'profissional' ? 90 : save.managerLevel === 'regional' ? 75 : 60
  );
  const [objective, setObjective] = useState<SeasonObjective>(() => structuredClone(save.seasonObjective));
  const [budgetDelta, setBudgetDelta] = useState<number>(0);
  const [confDelta, setConfDelta] = useState<number>(0);
  const [budgetTries, setBudgetTries] = useState<number>(0);
  const [higherPromised, setHigherPromised] = useState<boolean>(false);
  const [easeTried, setEaseTried] = useState<boolean>(false);
  const [youthTried, setYouthTried] = useState<boolean>(false);
  const [ruptured, setRuptured] = useState<boolean>(false);
  const [firedOnRenewal, setFiredOnRenewal] = useState<boolean>(false);
  const [mood, setMood] = useState<'neutro' | 'feliz' | 'serio' | 'tenso'>('neutro');
  const [dialogue, setDialogue] = useState<string>(
    save.seasonYear === 2026
      ? `Bem-vindo ao ${userClub.name}, ${save.managerName}! O que acha da nossa proposta para esta temporada?`
      : `${save.managerName}, vamos acertar a meta e o orçamento de ${save.seasonYear}?`
  );

  const canFireOnRenewal = save.seasonYear > 2026 && save.boardConfidence < 45;

  const patienceStage =
    patience <= 0
      ? { label: 'Ruptura na Mesa!', cls: 'bg-rose-500/25 border-rose-500 text-rose-300' }
      : patience <= 34
      ? { label: 'Fio da Navalha', cls: 'bg-orange-500/20 border-orange-400 text-orange-300' }
      : patience <= 59
      ? { label: 'Alerta Amarelo', cls: 'bg-amber-500/20 border-amber-400 text-amber-300' }
      : { label: 'Clima Profissional', cls: 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300' };

  const applyRejection = (patienceLoss: number, stage2Message: string) => {
    const nextPatience = Math.max(0, patience - patienceLoss);
    setPatience(nextPatience);

    if (nextPatience === 0) {
      setRuptured(true);
      setMood('tenso');
      if (canFireOnRenewal) {
        setFiredOnRenewal(true);
        setConfDelta((c) => Math.min(c - 10, -20));
        setDialogue(
          `Chega, ${save.managerName}! Você já veio da última temporada com a confiança em baixa (${save.boardConfidence}%) e ainda quer impor condições? Encerramos seu ciclo no ${userClub.name} hoje.`
        );
        return;
      }

      // Estágio 4: Ruptura sem perder o emprego — diretoria impõe termos + corte de -15% + Provação de 5 jogos!
      const rawCut = Math.max(2, Math.round(userClub.budgetMillions * 0.15));
      const safeCut = Math.min(rawCut, Math.max(0, Math.floor(userClub.budgetMillions - 4)));
      setObjective({
        ...baseObjective,
        agreedBudgetMillions: Number((userClub.budgetMillions - safeCut).toFixed(2)),
        negotiated: true,
      });
      setBudgetDelta(-safeCut);
      setConfDelta((c) => Math.min(c - 8, -18));
      setDialogue(
        `Basta, ${save.managerName}! Encerro esta reunião agora. Você assume o ${userClub.name}, mas nos MEUS termos: meta "${baseObjective.label}", corte punitivo de -R$ ${safeCut}M no caixa e obras congeladas nas 5 primeiras rodadas (Período de Provação). Prove seu valor em campo!`
      );
      return;
    }

    if (nextPatience <= 34) {
      // Estágio 3: Alerta Vermelho — retira qualquer bônus extra ganho na mesa!
      setMood('tenso');
      setConfDelta((c) => c - 8);
      if (budgetDelta > 0) {
        setBudgetDelta(0);
        setObjective((o) => ({ ...o, agreedBudgetMillions: userClub.budgetMillions }));
        setDialogue(
          `Você esticou demais a corda, ${save.managerName}! Retiro o bônus extra de caixa que tinha cedido. Minha paciência está em ${nextPatience}% — mais uma insistência e eu encerro a reunião à força com corte de verba!`
        );
      } else {
        setDialogue(
          `Minha paciência está no limite (${nextPatience}%)! Não vou ceder mais nada — mais uma recusa e encerro a reunião impondo corte de orçamento e período de provação. Vai assinar ou continuar testando o conselho?`
        );
      }
      return;
    }

    // Estágio 2: Alerta Amarelo (1ª recusa)
    setMood('serio');
    setConfDelta((c) => c - 6);
    setDialogue(stage2Message);
  };

  const handlePromiseHigherGoal = () => {
    if (ruptured || higherPromised || objective.goalType === 'titulo') return;
    const nextGoal: SeasonObjective =
      objective.goalType === 'g4'
        ? { ...objective, goalType: 'titulo', label: 'Brigar pelo Título (Top 2)', targetMaxRank: 2 }
        : objective.goalType === 'metade_superior'
        ? { ...objective, goalType: 'g4', label: 'Classificar no G4 Continental', targetMaxRank: 4 }
        : { ...objective, goalType: 'metade_superior', label: 'Terminar na Metade Superior (Top 10)', targetMaxRank: 10 };

    const extra = Math.max(4, Math.round(userClub.budgetMillions * 0.2));
    const newDelta = budgetDelta + extra;
    setHigherPromised(true);
    setObjective({ ...nextGoal, agreedBudgetMillions: Number((userClub.budgetMillions + newDelta).toFixed(2)), negotiated: true });
    setBudgetDelta(newDelta);
    setConfDelta((c) => c + 4);
    setPatience((p) => Math.min(100, p + 8));
    setMood('feliz');
    setDialogue(
      `Gostei da coragem! Se você garante "${nextGoal.label}", liberamos +R$ ${extra}M extras no caixa agora mesmo (total R$ ${Number(
        (userClub.budgetMillions + newDelta).toFixed(1)
      )}M). Fechado?`
    );
  };

  const handleAskMoreBudgetSameGoal = () => {
    if (ruptured) return;
    const nextTries = budgetTries + 1;
    setBudgetTries(nextTries);
    const successChance = power.pct / 100 - budgetTries * 0.28;
    if (Math.random() < successChance && patience >= 40) {
      const extra = Math.max(3, Math.round(userClub.budgetMillions * 0.12));
      const newDelta = budgetDelta + extra;
      setBudgetDelta(newDelta);
      setObjective((o) => ({
        ...o,
        agreedBudgetMillions: Number((userClub.budgetMillions + newDelta).toFixed(2)),
        negotiated: true,
      }));
      setPatience((p) => Math.max(18, p - 22));
      setMood('serio');
      setDialogue(
        `Pelo seu peso como ${power.label}, vamos esticar a corda: +R$ ${extra}M no caixa mantendo a meta. Mas não abuse da boa vontade do conselho!`
      );
    } else {
      applyRejection(
        34,
        save.managerLevel === 'amador'
          ? `Com todo respeito, ${save.managerName}, você ainda é Amador (22% de barganha). Prove trabalho em campo antes de pedir aumento de verba! (-6% Diretoria)`
          : `Não podemos abrir o cofre sem contrapartida esportiva. Nossa paciência está caindo — prefere fechar o acordo atual? (-6% Diretoria)`
      );
    }
  };

  const handleAskEasierGoal = () => {
    if (ruptured || easeTried || objective.goalType === 'permanencia') return;
    setEaseTried(true);
    const successChance = Math.min(0.92, Math.max(0.28, (power.pct + 10) / 100));
    if (Math.random() < successChance && patience >= 38) {
      const softerGoal: SeasonObjective =
        objective.goalType === 'titulo'
          ? { ...objective, goalType: 'g4', label: 'Classificar no G4 Continental', targetMaxRank: 4 }
          : objective.goalType === 'g4'
          ? { ...objective, goalType: 'metade_superior', label: 'Terminar na Metade Superior (Top 10)', targetMaxRank: 10 }
          : { ...objective, goalType: 'permanencia', label: 'Garantir permanência na elite (Top 16)', targetMaxRank: 16 };
      const tradeCut = Math.min(
        Math.max(2, Math.round(userClub.budgetMillions * 0.1)),
        Math.max(0, Math.floor(userClub.budgetMillions + budgetDelta - 4))
      );
      const newDelta = budgetDelta - tradeCut;
      setBudgetDelta(newDelta);
      setObjective({
        ...softerGoal,
        agreedBudgetMillions: Number((userClub.budgetMillions + newDelta).toFixed(2)),
        negotiated: true,
      });
      setPatience((p) => Math.max(20, p - 20));
      setMood('serio');
      setDialogue(
        `Tudo bem, vamos reduzir a pressão para "${softerGoal.label}", mas em troca recolhemos R$ ${tradeCut}M do caixa para conter custos. Combinado?`
      );
    } else {
      applyRejection(
        32,
        `O ${userClub.name} tem camisa pesada demais para abaixar a meta assim! A diretoria não aceita diminuir a cobrança. (-6% Diretoria)`
      );
    }
  };

  const handleProposeYouthProject = () => {
    if (ruptured || youthTried || objective.youthFocusPromised) return;
    setYouthTried(true);
    const chance = save.managerLevel === 'amador' ? 0.52 : 0.85;
    if (Math.random() >= chance || patience < 30) {
      applyRejection(
        28,
        `A diretoria exige resultados práticos no profissional antes de aliviar a meta em nome da base. (-6% Diretoria)`
      );
      return;
    }
    setObjective((o) => ({
      ...o,
      youthFocusPromised: true,
      targetMaxRank: Math.min(16, o.targetMaxRank + 2),
      negotiated: true,
    }));
    setConfDelta((c) => c + 2);
    setMood('feliz');
    setDialogue(
      `Excelente visão! Aceitamos aliviar +2 posições na cobrança imediata em troca de você desenvolver e dar espaço aos jovens da Base (Newgens).`
    );
  };

  const finalBudgetDisplay = Number((userClub.budgetMillions + budgetDelta).toFixed(1));
  const previewBoardConf = Math.max(20, Math.min(100, save.boardConfidence + confDelta));

  const sign=()=>onComplete({
    objective:{...objective,negotiated:true},budgetDeltaM:budgetDelta,boardConfidenceDelta:confDelta,
    fanConfidenceDelta:ruptured&&!firedOnRenewal?-8:0,moraleDelta:ruptured&&!firedOnRenewal?-4:0,
    ruptureTriggered:ruptured,activateProbation:ruptured&&!firedOnRenewal,firedOnRenewal,
  });
  const content = scene?<div className="dialogue-board">
    <div className="dialogue-by"><ClubBadge club={userClub} size={24}/><b>{userClub.presidentName}</b>
      <span>Presidente · {save.seasonYear}</span>
      <small title={patienceStage.label}>Paciência <b style={{color:patience<35?'#ff8e93':undefined}}>{patience}%</b></small>
    </div>
    <p className="dialogue-quote" aria-live="polite">{dialogue}</p>
    <div className="dialogue-metrics">
      <span>Meta <b>{objective.label}{objective.youthFocusPromised?' + base':''}</b></span>
      <span>Caixa <b>R$ {finalBudgetDisplay.toLocaleString('pt-BR')} mi</b></span>
      <span>Confiança <b>{previewBoardConf}%</b></span>
    </div>
    {ruptured?<p className="dialogue-warning">{firedOnRenewal?'A diretoria encerrou a negociação.':
      'Acordo sob pressão · Torcida −8% · Moral −4 · Obras suspensas por 5 rodadas · Meta de 8 pontos'}</p>:
    <div className="dialogue-options">
      <button onClick={handlePromiseHigherGoal} disabled={higherPromised||objective.goalType==='titulo'}>Subir a meta<small>+20% no caixa</small></button>
      <button onClick={handleAskMoreBudgetSameGoal} disabled={budgetTries>=3}>Pedir mais verba<small>Barganha de {power.pct}% · {3-budgetTries} tentativas</small></button>
      <button onClick={handleAskEasierGoal} disabled={easeTried||objective.goalType==='permanencia'}>Reduzir a meta<small>−10% no caixa</small></button>
      <button onClick={handleProposeYouthProject} disabled={youthTried||objective.youthFocusPromised}>Apostar na base<small>Priorizar os jovens</small></button>
    </div>}
    <button className="dialogue-confirm" onClick={sign}>{firedOnRenewal?'Encerrar ciclo e ver propostas':ruptured?'Assinar sob pressão':'Assinar acordo e iniciar temporada'} <span aria-hidden>→</span></button>
  </div>:(
    <div className="fixed inset-0 z-50 bg-[#050811]/92 flex items-center justify-center p-2.5">
      <div
        className={`w-full max-w-4xl max-h-[96vh] overflow-y-auto bg-[#0F172A]/90 border rounded-xl flex flex-col ${
          ruptured ? 'border-rose-500/80' : patience <= 34 ? 'border-orange-500/70' : 'border-slate-700'
        }`}
      >
        {/* Topo da Sala de Reunião */}
        <div className="px-3 py-2 bg-[#090D16] border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <ClubBadge club={userClub} size={26} />
            <div className="min-w-0">
              <div className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5 truncate">
                <Handshake className="w-3.5 h-3.5 shrink-0" />
                Sala da Presidência — Temporada {save.seasonYear}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                Presidente {userClub.presidentName} • Barganha: <strong className="text-amber-300">{power.label} ({power.pct}%)</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[10px] shrink-0">
            <span className={`px-2 py-0.5 rounded-md border font-black uppercase text-[9px] ${patienceStage.cls}`}>
              {patienceStage.label}
            </span>
            <div className="w-28">
              <div className="flex justify-between">
                <span className="text-slate-400">Paciência</span>
                <span
                  className={
                    patience === 0
                      ? 'text-rose-400 font-black'
                      : patience <= 34
                      ? 'text-orange-400 font-bold'
                      : patience <= 59
                      ? 'text-amber-300 font-bold'
                      : 'text-emerald-400 font-bold'
                  }
                >
                  {patience}%
                </span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                <div
                  className={`h-full transition-all ${
                    patience <= 34 ? 'bg-rose-500' : patience <= 59 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${patience}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Palco + Balão de Diálogo + Negociação */}
        <div className="p-3 grid grid-cols-12 gap-3 items-center">
          {!scene&&<div className="col-span-3 flex flex-col items-center gap-1">
            <Avatar3D
              config={userClub.presidentAvatar}
              clubBrand={clubToBrandInfo(userClub)}
              mood={mood}
              animation="talk"
              cameraFocus="bust"
              scenePreset="boardroom"
              facingAngle={0.28}
              interactive={false}
              use3D={false}
              width={165}
              height={176}
            />
            <div className="text-center">
              <div className="text-xs font-extrabold text-white">{userClub.presidentName}</div>
              <div className="text-[9.5px] text-amber-400 font-semibold">Presidente do Clube</div>
            </div>
          </div>}

          <div className="col-span-6 space-y-2">
            <div
              className={`bg-[#090D16] border rounded-xl p-2.5 text-[11.5px] text-slate-100 leading-snug shadow-inner ${
                ruptured ? 'border-rose-500/70' : patience <= 34 ? 'border-orange-500/60' : 'border-emerald-500/40'
              }`}
            >
              <span className="text-amber-300 font-bold">{userClub.presidentName}: </span>&ldquo;{dialogue}&rdquo;
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-xs">
              <div className="bg-[#0B111E] border border-slate-800 rounded-lg p-2">
                <div className="text-[9px] uppercase text-slate-400 font-bold">Meta em Mesa</div>
                <div className="font-extrabold text-emerald-300 text-[10.5px] leading-tight mt-0.5">{objective.label}</div>
                {objective.youthFocusPromised && (
                  <div className="text-[9px] text-sky-300 mt-0.5">+ Foco na Base</div>
                )}
              </div>
              <div className="bg-[#0B111E] border border-slate-800 rounded-lg p-2">
                <div className="text-[9px] uppercase text-slate-400 font-bold">Caixa Final</div>
                <div className="font-black text-amber-300 text-xs mt-0.5">
                  R$ {finalBudgetDisplay}M
                  {budgetDelta !== 0 && (
                    <span className={`text-[9.5px] ml-1 ${budgetDelta > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      ({budgetDelta > 0 ? `+${budgetDelta}M` : `${budgetDelta}M`})
                    </span>
                  )}
                </div>
              </div>
              <div className="bg-[#0B111E] border border-slate-800 rounded-lg p-2">
                <div className="text-[9px] uppercase text-slate-400 font-bold">Conf. Diretoria</div>
                <div className="font-black text-xs mt-0.5 flex items-center gap-1">
                  <span className={previewBoardConf < 55 ? 'text-rose-400' : 'text-emerald-400'}>{previewBoardConf}%</span>
                  {confDelta !== 0 && (
                    <span className={`text-[9.5px] ${confDelta > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      ({confDelta > 0 ? `+${confDelta}%` : `${confDelta}%`})
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Banner de consequências reais quando ocorre Ruptura (Paciência = 0%) */}
            {ruptured && !firedOnRenewal && (
              <div className="bg-rose-950/60 border border-rose-500/70 rounded-lg px-2.5 py-1.5 text-[10px] text-rose-200 space-y-0.5">
                <div className="font-black uppercase text-rose-300 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Malefícios da Ruptura Ativados:
                </div>
                <div className="leading-snug">
                  💸 Corte de <strong>R$ {Math.abs(budgetDelta)}M</strong> no caixa • 📉 <strong>{confDelta}%</strong> Diretoria • 📰 Vazamento no <em>Twitter da Bola</em> (<strong>-8% Torcida</strong> / <strong>-4 Moral</strong>) • 🔒 <strong>Obras congeladas por 5 rodadas</strong> (meta de redenção: 8 pts).
                </div>
              </div>
            )}

            {firedOnRenewal && (
              <div className="bg-rose-950/70 border border-rose-500 rounded-lg px-2.5 py-1.5 text-[10.5px] text-rose-200 font-bold">
                🚫 Renovação rompida pela diretoria! Seu ciclo no {userClub.name} terminou — escolha um novo clube no mercado.
              </div>
            )}

            {/* Botões de Negociação (bloqueados se houve ruptura!) */}
            {!ruptured && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={handlePromiseHigherGoal}
                  disabled={higherPromised || objective.goalType === 'titulo'}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-[10.5px] font-bold text-amber-300 text-left cursor-pointer"
                >
                  🔥 Prometer meta maior (+20% Caixa)
                </button>
                <button
                  onClick={handleAskMoreBudgetSameGoal}
                  disabled={budgetTries >= 3}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-[10.5px] font-bold text-sky-300 text-left cursor-pointer"
                >
                  💰 Pedir +verba (Barganha {power.pct}%)
                </button>
                <button
                  onClick={handleAskEasierGoal}
                  disabled={easeTried || objective.goalType === 'permanencia'}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-[10.5px] font-bold text-teal-300 text-left cursor-pointer"
                >
                  🛡️ Pedir alívio na meta (-10% Caixa)
                </button>
                <button
                  onClick={handleProposeYouthProject}
                  disabled={youthTried || objective.youthFocusPromised}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-[10.5px] font-bold text-purple-300 text-left cursor-pointer"
                >
                  🌱 Propor Projeto de Base (Newgens)
                </button>
              </div>
            )}

            <button
              onClick={sign}
              className={`w-full py-2 px-3 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                firedOnRenewal
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : ruptured
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {firedOnRenewal ? (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  Encerrar Ciclo & Ver Propostas no Mercado
                </>
              ) : ruptured ? (
                <>
                  <AlertTriangle className="w-4 h-4" />
                  Assinar sob Pressão (Período de Provação — 5 Rodadas)
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Assinar Acordo & Começar Temporada!
                </>
              )}
            </button>
          </div>

          {!scene&&<div className="col-span-3 flex flex-col items-center gap-1">
            <Avatar3D
              config={save.managerAvatar}
              clubBrand={clubToBrandInfo(userClub)}
              mood={ruptured ? 'tenso' : mood === 'feliz' ? 'feliz' : 'neutro'}
              animation="listen"
              cameraFocus="bust"
              scenePreset="boardroom"
              facingAngle={-0.28}
              interactive={false}
              use3D={false}
              width={165}
              height={176}
            />
            <div className="text-center">
              <div className="text-xs font-extrabold text-white">{save.managerName}</div>
              <div className="text-[9.5px] text-emerald-400 font-semibold">{power.label}</div>
            </div>
          </div>}
        </div>
      </div>
    </div>
  );
  return scene?<CutsceneStage filmOptions={save.filmOptions} config={scene} coachAvatar={save.managerAvatar} coachName={save.managerName} presidentAvatar={userClub.presidentAvatar} presidentName={userClub.presidentName} brand={clubToBrandInfo(userClub)} soundEnabled={save.soundEnabled??true} onToggleSound={onToggleSound??(()=>{})} onDone={()=>{}} conversation={content} conversationMood={ruptured||mood==='tenso'?'pressured':mood==='feliz'?'confident':'neutral'}/>:content;
};

interface EmergencyMeetingModalProps {
  save: GameSave;
  userClub: Club;
  onAcceptChallenge: (challenge: EmergencyChallenge) => void;
  onResign: () => void;
  scene?: CutsceneStageConfig | null;
  onToggleSound?: () => void;
}

export const EmergencyMeetingModal: React.FC<EmergencyMeetingModalProps> = ({
  save,
  userClub,
  onAcceptChallenge,
  onResign, scene, onToggleSound,
}) => {
  const torcidaAvatar = useMemo(
    () =>
      generateUniqueCharacterDNA({
        role: 'ultras',
        seed: userClub.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 19, 401),
        accentColor: userClub.primaryColor,
        usedDNAs: [save.managerAvatar, userClub.presidentAvatar],
      }),
    [userClub.id, userClub.primaryColor, userClub.presidentAvatar, save.managerAvatar]
  );

  const challenge: EmergencyChallenge = {
    active: true,
    source: crisisSource(save),
    targetPoints: 6,
    matchesTotal: 3,
    matchesPlayed: 0,
    pointsEarned: 0,
    description: 'Fazer no mínimo 6 pontos nos próximos 3 jogos para permanecer no cargo.',
  };

  const content = scene?<div>
    <div className="dialogue-by"><ClubBadge club={userClub} size={24}/><b>{challenge.source}</b><span>{userClub.name}</span></div>
    <p className="dialogue-quote">{commitment(save)} Precisamos de 6 pontos nos próximos 3 jogos. Você assume o compromisso, {save.managerName}?</p>
    <div className="dialogue-pair">
      <button onClick={onResign}>Pedir demissão<small>Encerrar o ciclo e ouvir propostas</small></button>
      <button className="dialogue-confirm" onClick={()=>onAcceptChallenge(challenge)}>Assumir a responsabilidade<small>Se a meta não for cumprida, você perde o cargo</small></button>
    </div>
  </div>:(
    <div className="fixed inset-0 z-50 bg-[#050811]/92 flex items-center justify-center p-3">
      <div className={`w-full max-w-3xl max-h-full overflow-y-auto bg-[#130D14] border-2 border-rose-500/70 rounded-2xl shadow-2xl`}>
        <div className="px-3.5 py-2 bg-rose-950/60 border-b border-rose-500/40 flex items-center justify-between gap-2 flex-wrap">
          <div className="text-xs font-black uppercase text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            {challenge.source==='Torcida Organizada'?'COBRANÇA NO CT — TORCIDA ORGANIZADA':'REUNIÃO DE EMERGÊNCIA — DIRETORIA'}
          </div>
          <span className="text-[11px] font-bold text-rose-200">
            Torcida {save.fanConfidence}% • Diretoria {save.boardConfidence}%
          </span>
        </div>

        <div className="p-4 grid grid-cols-12 gap-4 items-center">
          {!scene&&<div className="col-span-4 flex flex-col items-center gap-1.5">
            <Avatar3D
              config={torcidaAvatar}
              clubBrand={clubToBrandInfo(userClub)}
              mood="tenso"
              animation="talk"
              cameraFocus="bust"
              scenePreset="ultras"
              facingAngle={0.14}
              interactive={true}
              use3D={save.use3DAvatars}
              width={205}
              height={215}
            />
            <div className="text-xs font-extrabold text-rose-300">{challenge.source==='Torcida Organizada'?`Líder da Organizada (${userClub.shortName})`:'Representante da diretoria'}</div>
          </div>}

          <div className="col-span-8 space-y-3">
            <div className="bg-[#090D16] border border-rose-500/40 rounded-xl p-3.5 text-xs text-slate-100 leading-relaxed">
              &ldquo;Mister {save.managerName}, {challenge.source==='Torcida Organizada'?'viemos ao treino cobrar uma reação. A arquibancada perdeu a paciência!':'a diretoria exige uma reação.'} A campanha está muito abaixo do que o{' '}
              <strong>{userClub.name}</strong> merece. {commitment(save)} A meta de recuperação é clara: ou você entrega{' '}
              <strong className="text-amber-300">6 pontos nos próximos 3 jogos</strong>, ou o ciclo acaba aqui. Você
              banca a pressão ou prefere entregar o boné agora?&rdquo;
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onAcceptChallenge(challenge)}
                className="p-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer text-left"
              >
                <div>🔥 Assumo a responsabilidade!</div>
                <div className="text-[10px] font-bold opacity-80 mt-0.5">
                  Meta: 6 pts em 3 jogos (se falhar = demissão)
                </div>
              </button>
              <button
                onClick={onResign}
                className="p-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/60 text-rose-200 text-xs font-extrabold cursor-pointer text-left"
              >
                <div>🚪 Pedir para sair agora</div>
                <div className="text-[10px] font-normal text-rose-300 mt-0.5">
                  Encerra no {userClub.shortName} e abre ofertas de outros clubes
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
  return scene?<CutsceneStage filmOptions={save.filmOptions} config={scene} coachAvatar={save.managerAvatar} coachName={save.managerName} presidentAvatar={challenge.source==='Diretoria'?userClub.presidentAvatar:undefined} presidentName={challenge.source==='Diretoria'?userClub.presidentName:undefined} brand={clubToBrandInfo(userClub)} soundEnabled={save.soundEnabled??true} onToggleSound={onToggleSound??(()=>{})} onDone={()=>{}} conversation={content} conversationMood="pressured"/>:content;
};

interface ClubOffersModalProps {
  save: GameSave;
  offers: ClubOffer[];
  firedFrom: string | null;
  onAcceptOffer: (clubId: string) => void;
  onDismiss?: () => void;
}

export const ClubOffersModal: React.FC<ClubOffersModalProps> = ({
  save,
  offers,
  firedFrom,
  onAcceptOffer,
  onDismiss,
}) => (
  <div className="fixed inset-0 z-50 bg-[#050811]/92 backdrop-blur-sm flex items-center justify-center p-3">
    <div className="w-full max-w-3xl bg-[#0F172A] border border-slate-700 rounded-2xl overflow-hidden shadow-2xl">
      <div className="px-4 py-3 bg-[#090D16] border-b border-slate-800 flex items-center justify-between">
        <div className="text-xs font-black uppercase text-emerald-400 flex items-center gap-2">
          {firedFrom ? <ShieldAlert className="w-4 h-4 text-rose-400" /> : <Briefcase className="w-4 h-4" />}
          {firedFrom
            ? `Fim de Ciclo no ${firedFrom} — Escolha seu Próximo Clube`
            : 'Propostas Oficiais de Outros Clubes!'}
        </div>
        {!firedFrom && onDismiss && (
          <button
            onClick={onDismiss}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Recusar e Ficar
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        <p className="text-xs text-slate-300">
          {firedFrom
            ? `A meta de emergência não foi atingida e sua passagem pelo ${firedFrom} chegou ao fim. Sua carreira continua viva — escolha onde recomeçar:`
            : `Seu grande trabalho chamou atenção na ${save.leagueName}! Você pode aceitar um novo desafio agora ou seguir no clube atual:`}
        </p>

        <div className="grid grid-cols-3 gap-3">
          {offers.map((offer) => {
            const club = save.clubs.find((c) => c.id === offer.clubId);
            if (!club) return null;
            return (
              <div
                key={offer.clubId}
                className="bg-[#0B111E] border border-slate-800 hover:border-emerald-400 rounded-xl p-3 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center gap-2">
                  <ClubBadge club={club} size={34} />
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate">{club.name}</div>
                    <div className="text-[10px] text-amber-400 font-bold flex items-center gap-1">
                      Rep {club.reputation} • R$ {club.budgetMillions}M
                      <Star className="w-2.5 h-2.5 fill-current" />
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">{offer.reason}</p>
                <div className="text-[10px] text-sky-100 space-y-1"><p>Saldo livre · R$ {availableCash(save,club).toFixed(2).replace('.',',')} mi</p>
                <p>Meta · {getDefaultSeasonObjective(club).label}</p><p>Auxiliar · {club.assistant.name} ({club.assistant.stars}★)</p>
                <p>{club.players.filter(p=>p.contract?.until===save.seasonYear).length} contratos no último ano · {save.signedSales?.filter(a=>a.sellerId===club.id||a.buyerId===club.id).length??0} acordos pendentes</p></div>
                <button
                  onClick={() => onAcceptOffer(club.id)}
                  className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                >
                  Assumir {club.shortName} ▶
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  </div>
);
