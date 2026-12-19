import React from 'react';
import { Dices, Info } from 'lucide-react';
import type { DiceLog } from '../engine/playChain';

interface DiceLogPanelProps {
  logs: DiceLog[];
  homeShort: string;
  awayShort: string;
}

export const DiceLogPanel: React.FC<DiceLogPanelProps> = ({ logs, homeShort, awayShort }) => {
  const latest = logs[0] ?? null;

  return (
    <div className="bg-[#090D16] border border-amber-500/40 rounded-lg p-2 space-y-1.5 shrink-0">
      <div className="flex items-start justify-between gap-2 bg-amber-500/10 border border-amber-500/30 rounded px-2 py-1">
        <div className="flex items-start gap-1.5 min-w-0">
          <Info className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
          <div className="text-[9px] text-amber-100 leading-snug">
            <strong className="text-amber-300">Modo Protótipo (Visão do Sócio):</strong> o dado e as % estão visíveis aqui para você acompanhar cada duelo e regra tática.{' '}
            <span className="text-amber-200 font-semibold">Quando for para o ar, vamos ocultar esta caixa.</span>
          </div>
        </div>
        <Dices className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
      </div>

      {latest ? (
        <>
          {/* Barra bicolor % Ataque x % Defesa com marcador da rolagem d100 */}
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[9px] font-bold">
              <span className="text-emerald-300">
                {latest.probabilityLabel??'Atq'} ({latest.teamSide === 'home' ? homeShort : awayShort}) {latest.pAtk}%
              </span>
              <span className="text-amber-300 font-black">Rolou {latest.roll}/100</span>
              <span className="text-sky-300">
                {latest.probabilityLabel?'Complemento':`Def (${latest.teamSide === 'home' ? awayShort : homeShort})`} {100 - latest.pAtk}%
              </span>
            </div>
            <div className="relative h-2 rounded-full overflow-hidden bg-sky-500/45 border border-slate-700">
              <div
                className="h-full bg-emerald-500/75 transition-all duration-300"
                style={{ width: `${latest.pAtk}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-1 bg-amber-300 shadow-[0_0_6px_#FCD34D]"
                style={{ left: `calc(${Math.min(98, Math.max(2, latest.roll))}% - 2px)` }}
              />
            </div>
          </div>

          {/* Tabela compacta da 2ª rolagem (se houve ação de vencedor) */}
          {latest.actionTable && latest.actionTable.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {latest.actionRoll!==undefined&&<span className="text-[9px] text-amber-200">Escolha: dado {latest.actionRoll}/100</span>}
              {latest.actionTable.slice(0, 5).map((row) => {
                const isPicked = row.label === latest.action;
                return (
                  <span
                    key={row.label}
                    className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border ${
                      isPicked
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-900 text-slate-400 border-slate-800'
                    }`}
                  >
                    {row.label} {row.pct}%
                  </span>
                );
              })}
            </div>
          )}

          <div className="space-y-0.5 max-h-[68px] overflow-y-auto pr-0.5">
            {logs.slice(0, 4).map((l) => (
              <div
                key={l.id}
                className={`text-[9.5px] leading-snug px-1.5 py-0.5 rounded truncate ${
                  l.kind === 'shot'
                    ? 'bg-amber-500/15 text-amber-200 font-bold'
                    : l.kind === 'save'
                    ? 'bg-sky-500/15 text-sky-200'
                    : 'bg-slate-900/70 text-slate-200'
                }`}
              >
                <span className="text-slate-500 mr-1">{l.minute}&apos;</span>
                {l.text}
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-[9.5px] text-slate-400 text-center py-1">
          Aguardando o primeiro duelo em campo para rolar os dados...
        </div>
      )}
    </div>
  );
};
