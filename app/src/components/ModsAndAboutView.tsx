import { ChangelogView } from './ChangelogView';
import { GAME_VERSION } from '../engine/changelog';
import { BETA_ENGINE_AUDIT_ENABLED } from '../engine/matchAudit';
import React, { useState } from 'react';
import { Image as ImageIcon, Info, ShieldCheck } from 'lucide-react';
import type { CommunityPackData, FaceRegion, GameSave } from '../engine/types';
import { PlayerAvatar, REGION_LABELS } from './PlayerAvatar';
import { CommunityWorkshop } from './CommunityWorkshop';

interface ModsAndAboutViewProps {
  save: GameSave;
  subTab: string;
  communityPacks: CommunityPackData[];
  onImportPack: (pack: CommunityPackData) => void | boolean | Promise<boolean>;
  onToggleFacepack: (enabled: boolean) => void;
  onToggle3DAvatars: (enabled: boolean) => void;
  onFilmChange?:(patch:import('../engine/moments').FilmOptions)=>void;
  onUpdateCutsceneMode?: (mode: 'completas' | 'reduzidas' | 'desligadas') => void;
  onToggleSound?: (enabled: boolean) => void;
  onToggleEngineAudit?: (enabled: boolean) => void;
  onStartSaveWithPack: (pack: CommunityPackData) => void;
}

const REGIONS: FaceRegion[] = ['brasil', 'cone_sul', 'europa_ocidental', 'leste_europeu', 'africa', 'asia'];

export const ModsAndAboutView: React.FC<ModsAndAboutViewProps> = ({
  save,
  subTab,
  communityPacks,
  onImportPack,
  onToggleFacepack,
  onToggle3DAvatars: _onToggle3DAvatars,
  onFilmChange,onUpdateCutsceneMode,
  onToggleSound,
  onToggleEngineAudit,
}) => {
  const [selectedRegion, setSelectedRegion] = useState<FaceRegion>('brasil');

  if (subTab === 'changelog') return <ChangelogView/>;

  // ABA 2: FACEPACK IA POR REGIÃO
  if (subTab === 'facepack') {
    const samples = Array.from({ length: 12 }, (_, idx) => ({
      name: `Newgen ${REGION_LABELS[selectedRegion]} #${idx + 1}`,
      region: selectedRegion,
      faceSeed: (idx + 1) * 733 + selectedRegion.length * 91,
      isNewgen: true,
    }));

    return (
      <div className="h-full grid grid-cols-12 gap-3 overflow-hidden">
        <div className="col-span-4 bg-[#111929] border border-slate-800 rounded-xl p-4 flex flex-col justify-between overflow-y-auto">
          <div className="space-y-3">
            <div className="text-xs font-extrabold uppercase text-pink-400 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4" />
              Facepack IA para Newgens
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Jogadores gerados pela base (<strong>Newgens</strong>) nunca ficam sem foto ou com rostos genéricos:
              cada região recebe retratos coerentes e sem repetição no mesmo elenco.
            </p>
            <label className="flex items-center justify-between p-3 rounded-lg bg-[#090D16] border border-slate-800 cursor-pointer">
              <span className="text-xs font-bold text-white">Ativar Facepack Regional</span>
              <input
                type="checkbox"
                checked={save.facepackEnabled}
                onChange={(e) => onToggleFacepack(e.target.checked)}
                className="accent-emerald-500 w-4 h-4"
              />
            </label>
            <div className="p-3 rounded-lg bg-[#090D16] border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-emerald-300">Cenas Animadas 2D & Áudio</div>
              <a className="block text-xs underline text-emerald-200" href="?cenas=viagem" target="_blank" rel="noreferrer">Assistir às 40 cenas da carreira</a>
              <div className="grid grid-cols-3 gap-1">
                {(['completas', 'reduzidas', 'desligadas'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => onUpdateCutsceneMode?.(m)}
                    className={`py-1 rounded text-[10px] font-bold capitalize cursor-pointer border ${
                      (save.cutsceneMode ?? 'completas') === m
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between text-[11px] text-slate-300 pt-1 cursor-pointer">
                <span>Efeitos sonoros das cenas</span>
                <input
                  type="checkbox"
                  checked={save.soundEnabled ?? true}
                  onChange={(e) => onToggleSound?.(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>
              <label className="flex flex-wrap items-center justify-between text-xs">Volume · {Math.round((save.filmOptions?.volume??1)*100)}%
                <input aria-label="Volume das cenas" className="w-full accent-emerald-400" type="range" min="0" max="100" step="5" value={Math.round((save.filmOptions?.volume??1)*100)} onChange={e=>onFilmChange?.({volume:+e.target.value/100})}/>
              </label>
              {([['captions','Legendas'],['softLight','Reduzir clarões'],['highlights','Evitar cenas repetidas']] as const).map(([key,title])=>
                <label key={key} className="flex justify-between text-xs gap-2">{title}<input type="checkbox" checked={save.filmOptions?.[key]??key==='captions'} onChange={e=>onFilmChange?.({[key]:e.target.checked})}/></label>)}
              <p className="text-[10px] text-slate-400">O diário guarda os bastidores. Decisões de viagem continuam disponíveis em todos os modos.</p>
            </div>
          </div>
          <div className="text-[10px] text-slate-400 bg-[#090D16] border border-slate-800 rounded-lg p-2.5">
            Arquitetura pronta para plugar lotes opcionais de retratos realistas gerados por IA em <code>.webp</code>{' '}
            separados por pasta regional (mantendo o APK base super leve).
          </div>
        </div>

        <div className="col-span-8 bg-[#111929] border border-slate-800 rounded-xl p-4 flex flex-col overflow-hidden">
          <div className="flex items-center gap-1.5 flex-wrap mb-3">
            {REGIONS.map((r) => (
              <button
                key={r}
                onClick={() => setSelectedRegion(r)}
                className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  selectedRegion === r
                    ? 'bg-pink-500 text-slate-950'
                    : 'bg-[#090D16] text-slate-300 border border-slate-800'
                }`}
              >
                {REGION_LABELS[r]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-2.5 overflow-y-auto flex-1">
            {samples.map((s) => (
              <div
                key={s.name}
                className="bg-[#0B111E] border border-slate-800 rounded-xl p-2.5 flex flex-col items-center gap-1.5 text-center"
              >
                <PlayerAvatar player={s} size={56} facepackEnabled={save.facepackEnabled} jerseyColor="#10B981" />
                <div className="text-[10px] font-bold text-slate-200 truncate w-full">{s.name}</div>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-semibold">
                  Base • {REGION_LABELS[selectedRegion]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ABA 3: SOBRE O JOGO & AVISO LEGAL
  if (subTab === 'sobre') {
    return (
      <div className="h-full bg-[#111929] border border-slate-800 rounded-xl p-5 overflow-y-auto">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center font-black text-white text-lg">
              GF
            </div>
            <div>
              <h2 className="text-base font-black text-white">Gestão de Futebol 26 — Mobile Manager</h2>
              <p className="text-xs text-slate-400">
                Simulador independente de gestão esportiva • Versão Beta v{GAME_VERSION} (Retratos 2D DNA + Anti-Clone)
              </p>
            </div>
          </div>

          {BETA_ENGINE_AUDIT_ENABLED && <label className="flex items-center justify-between gap-3 p-3 bg-[#090D16] border border-slate-700 rounded-lg text-xs"><span><b>Auditoria do motor (Beta)</b><span className="block text-slate-400">Registra as próximas partidas para análise do balanceamento.</span></span><input type="checkbox" checked={save.showEngineAuditLog!==false} onChange={e=>onToggleEngineAudit?.(e.target.checked)} /></label>}
          <div className="bg-[#0B111E] border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="text-xs font-extrabold uppercase text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Aviso sobre Dados & Independência do Projeto
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              O <strong>Gestão de Futebol</strong> é um projeto independente voltado exclusivamente ao entretenimento e
              não possui vínculo oficial com clubes, ligas, federações ou atletas. A base de dados oficial distribuída
              com o aplicativo é <strong>100% fictícia</strong>, com clubes, competições, técnicos e atletas originais.
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              O aplicativo oferece suporte técnico aberto para importação de arquivos de banco de dados (<code>.json</code>)
              criados e compartilhados de forma independente pelos usuários. O Workshop recebe publicações independentes, sujeitas à revisão e às regras da comunidade. Pacotes externos importados por link ou arquivo não passam pela moderação do Workshop.
            </p>
          </div>

          <div className="bg-[#0B111E] border border-slate-800 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-extrabold uppercase text-sky-400 flex items-center gap-1.5">
              <Info className="w-4 h-4" />
              Database Ativa neste Save
            </div>
            <div className="text-xs font-bold text-white">{save.activePackMeta.name}</div>
            <div className="text-[11px] text-slate-400">
              Fonte: {save.activePackMeta.sourceLabel} • Autor: {save.activePackMeta.author} • v
              {save.activePackMeta.version}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Workshop is shared by the start screen and the active career. It never rewrites the current save.
  return <CommunityWorkshop communityPacks={communityPacks} onImportPack={onImportPack}/>;
};
