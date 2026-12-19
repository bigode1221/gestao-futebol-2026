import { useState } from 'react';
import { LINEUP_PRESETS } from '../engine/lineupPresets';
import type { LineupPreset } from '../engine/types';

export type LineupPresetHandler = (preset: LineupPreset, action: 'apply' | 'save' | 'auto') => string;

export function LineupPresetBar({ active = 'titular', onChange }: { active?: LineupPreset; onChange: LineupPresetHandler }) {
  const [message, setMessage] = useState('');
  const choose = (preset: LineupPreset, action: 'apply' | 'save' | 'auto') => setMessage(onChange(preset, action));
  return <div className="lineup-preset-bar" role="group" aria-label="Escalações salvas">
    {(Object.keys(LINEUP_PRESETS) as LineupPreset[]).map(preset =>
      <button key={preset} type="button" aria-pressed={active === preset} onClick={() => choose(preset, 'apply')}>{LINEUP_PRESETS[preset]}</button>
    )}
    <button type="button" aria-label="Salvar escalação" onClick={() => choose(active, 'save')}>Salvar</button>
    <button type="button" aria-label="Auto-montar escalação" onClick={() => choose(active, 'auto')}>Auto</button>
    <span role="status" className="lineup-preset-feedback">{message}</span>
  </div>;
}
