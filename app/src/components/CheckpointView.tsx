import { FolderOpen, History, Download, Upload } from 'lucide-react';
import { CareerList } from './CareerList';
import type { CheckpointInfo } from '../engine/careerDb';
import React, { useEffect, useState, useRef } from 'react';
import type { GameSave } from '../engine/types';
import {
  listCheckpoints,
  writeCheckpoint,
  importSaveJson,
  exportSaveJson,
  checkSlot,
  manualSlots,
  checkImportSize,
  importLimitMB,
  readCheckpoint,
} from '../engine/checkpoints';
import { migrateSave, restoreGameNow } from '../engine/storage';
export function CheckpointView({
  save,
  onRestore,
  onDeleteSave,
  onContinue,
}: {
  onContinue?: () => void;
  onDeleteSave: (s: GameSave) => Promise<void>;
  save: GameSave | null;
  onRestore: (s: GameSave) => void;
}) {
  const [tab, setTab] = useState<'careers' | 'history'>(onContinue ? 'careers' : 'history');
  const [rows, setRows] = useState<CheckpointInfo[]>([]),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [slot, setSlot] = useState(1),
    [name, setName] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const refresh = () =>
    listCheckpoints(save?.id)
      .then(setRows)
      .catch((e) => setError(String(e.message ?? e)));
  useEffect(() => {
    if (tab === 'history') void refresh();
  }, [save?.id, tab]);
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const restore = async (next: GameSave, label: string, migrated = false) => {
    if (!window.confirm(`Restaurar ${label}? O progresso atual será substituído.`)) return;
    await checkSlot(save, next.id);
    if (save) {
      try {
        await writeCheckpoint(save, 'safety', 'Antes da restauração');
      } catch {
        throw new Error(
          'Não foi possível criar a cópia de segurança. Exporte seu save em JSON; a restauração foi cancelada para proteger a carreira atual.',
        );
      }
    }
    const valid = migrated ? next : migrateSave(next);
    const r = await restoreGameNow(valid);
    if (!r.ok) throw new Error(r.message);
    onRestore(valid);
  };
  const download = () => {
    if (!save) return;
    const url = URL.createObjectURL(new Blob([exportSaveJson(save)], { type: 'application/json' })),
      a = document.createElement('a');
    a.href = url;
    a.download = `gestao-${save.seasonYear}-r${save.currentRound}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="h-full flex flex-col min-h-0 text-xs">
      <header className="flex flex-wrap gap-2 items-center pb-2 border-b border-slate-800">
        <div className="flex gap-1 rounded-lg p-1 bg-slate-900">
          <button
            aria-pressed={tab === 'careers'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md text-slate-400 aria-pressed:bg-slate-700 aria-pressed:text-white font-bold"
            onClick={() => setTab('careers')}
          >
            <FolderOpen size={15} />
            Carreiras
          </button>
          <button
            aria-pressed={tab === 'history'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md text-slate-400 aria-pressed:bg-slate-700 aria-pressed:text-white font-bold"
            onClick={() => setTab('history')}
          >
            <History size={15} />
            Salvar e restaurar
          </button>
        </div>
        <div className="ml-auto flex gap-2">
          <button
            className="flex items-center gap-1 text-slate-300 p-2 disabled:opacity-40"
            disabled={!save || busy}
            onClick={download}
          >
            <Download size={14} />
            Exportar
          </button>
          <button
            className="flex items-center gap-1 text-emerald-300 p-2"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            <Upload size={14} />
            Importar
          </button>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file)
                void run(async () => {
                  checkImportSize(file.size);
                  await restore(importSaveJson(await file.text()), file.name, true);
                });
            }}
          />
        </div>
      </header>
      <p className="text-slate-400 pt-2">
        Importe um arquivo JSON de até {importLimitMB} MB. As carreiras ficam neste dispositivo.
      </p>
      {error && (
        <p role="alert" className="text-amber-300">
          {error}
        </p>
      )}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 py-2">
        {tab === 'careers' ? (
          <CareerList save={save} onContinue={onContinue} onRestore={onRestore} onDeleteSave={onDeleteSave} />
        ) : (
          <>
            <h2 className="text-base font-black">Pontos de restauração{save ? ' · ' + save.managerName : ''}</h2>
            {save && (
              <div className="flex flex-wrap gap-1 items-center">
                <select
                  aria-label="Slot manual"
                  className="bg-slate-800 rounded p-2"
                  value={slot}
                  onChange={(e) => setSlot(Number(e.target.value))}
                >
                  {Array.from({ length: manualSlots }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      Slot {n}
                      {rows.some((r) => r.key === `manual:${save.id}:${n}`) ? ' · ocupado' : ' · livre'}
                    </option>
                  ))}
                </select>
                <input
                  className="bg-slate-800 p-2 rounded"
                  maxLength={50}
                  placeholder="Nome do slot"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <button
                  disabled={busy}
                  className="bg-emerald-700 rounded p-2"
                  onClick={() =>
                    void run(async () => {
                      if (
                        rows.some((r) => r.key === `manual:${save.id}:${slot}`) &&
                        !window.confirm('Substituir este slot manual?')
                      )
                        return;
                      await writeCheckpoint(save, 'manual', name.trim() || `Slot ${slot}`, slot);
                      await refresh();
                    })
                  }
                >
                  Gravar slot
                </button>
              </div>
            )}
            {rows.map((row) => (
              <div
                key={row.key}
                className="bg-[#111929] border border-slate-700 rounded p-2 flex justify-between items-center gap-2"
              >
                <div>
                  <b>{row.label}</b>
                  <p>
                    {row.club} · {row.season} · R{row.round}
                    {row.rank ? ` · ${row.rank}º` : ''} · {row.date} · Caixa R$ {row.cash} mi
                  </p>
                  <small className="text-slate-400">
                    {row.kind === 'auto'
                      ? 'Automático'
                      : row.kind === 'manual'
                        ? 'Manual ' + row.key.split(':').at(-1)
                        : 'Segurança'}{' '}
                    · {new Date(row.at).toLocaleString('pt-BR')}
                  </small>
                </div>
                <button
                  disabled={busy}
                  className="bg-slate-700 rounded p-2"
                  onClick={() => void run(async () => restore(await readCheckpoint(row.key), row.label))}
                >
                  Restaurar
                </button>
              </div>
            ))}
            {!rows.length && <p>Nenhum checkpoint disponível.</p>}
          </>
        )}
      </div>
    </div>
  );
}
