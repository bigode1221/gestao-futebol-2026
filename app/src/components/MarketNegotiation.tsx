import {trackWatch} from '../engine/press/events'
import {SpendingPreview} from './BudgetPanel';
import {divisionOf} from '../engine/marketClubs';
import { ambitious, windowOpen, nextSigningDay } from '../engine/transferMarket';
import React, { useState } from 'react';
import type { GameSave, Player } from '../engine/types';
import {
  availableCash,
  contractOf,
  destinations,
  executeDeal,
  quoteDeal,
  weeklyPayroll,
  type Deal,
  type DealKind,
  type SquadStatus,
} from '../engine/transferMarket';
import { calculateRoleAffinity, ROLES } from '../engine/roles';
export function MarketNegotiation({
  save,
  kind,
  clubId,
  player,
  onClose,
  onCommit,
}: {
  save: GameSave;
  kind: DealKind;
  clubId: string;
  player: Player;
  onClose: () => void;
  onCommit: (save: GameSave, message: string) => void;
}) {
  const quote = quoteDeal(save, kind, clubId, player.id);
  const [draft, setDraft] = useState<Deal | null>(() => quote?.deal ?? null),
    [message, setMessage] = useState('');
  const club = save.clubs.find((c) => c.id === save.userClubId)!;
  if (!quote || !draft)
    return (
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center">
        <button onClick={onClose} className="bg-slate-800 p-4 rounded">
          Oferta indisponível · Voltar
        </button>
      </div>
    );
  const set = <K extends keyof Deal>(key: K, value: Deal[K]) => setDraft((v) => (v ? { ...v, [key]: value } : v));
  const fits = club.tactic.slots
    .filter((s) => s.macroHint === player.macroPosition)
    .map((s) => ({ role: s.roleId, fit: calculateRoleAffinity(player, s.roleId, s.x) }))
    .sort((a, b) => b.fit - a.fit);
  const sale=kind==='sell'?destinations(save,club,player,!!draft.loanOut):undefined;
  const buyer=sale?.offers.find(o=>!draft.buyerId||o.club.id===draft.buyerId);
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Negociação"
    >
      <div className="w-full max-w-xl max-h-full overflow-y-auto rounded-xl border border-slate-600 bg-[#111b2a] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] text-sky-300 font-bold uppercase">
              {{ buy: 'Contratação', sell: 'Venda', loan: 'Empréstimo', renew: 'Renovação', free: 'Agente livre' }[kind]}
            </div>
            <div className="text-base font-bold">{player.name}</div>
            {ambitious(player) && (
              <p className="text-xs text-amber-300">
                Super Ambicioso · Pode querer sair por uma oportunidade esportiva melhor.
              </p>
            )}
            <div className="text-[11px] text-slate-400">
              {player.age} anos · {ROLES[player.naturalRole].name} · contrato {contractOf(player, save.seasonYear).until}
            </div>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="rounded bg-slate-700 px-3 py-2">
            ✕
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[11px]">
          {[
            ['Caixa livre', `R$ ${availableCash(save, club)}M`],
            ['Folha atual', `R$ ${weeklyPayroll(club, save)}M/sem`],
            ['Melhor encaixe', fits[0] ? `${ROLES[fits[0].role].shortName} ${fits[0].fit}%` : 'Outro setor'],
          ].map(([l, v]) => (
            <div key={l} className="rounded bg-slate-900 p-2">
              <div className="text-slate-400">{l}</div>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <div className="text-xs text-slate-300">{quote.message}</div>
        {kind === 'sell' ? (
          <div className="space-y-2 text-xs">
            <div className="flex gap-2">
              {['Venda','Empréstimo'].map((label,i)=><button key={label} className={Boolean(draft.loanOut)===!!i?'rounded bg-emerald-700 px-3 py-2':'rounded bg-slate-800 px-3 py-2'}
                onClick={()=>setDraft({...draft,loanOut:!!i,buyerId:undefined})}>{label}</button>)}
            </div>
            {draft.loanOut&&<p>Retorno no fim da temporada. O destino assume 65% do salário.</p>}
            {sale?.blocked&&<p className="text-amber-300">{sale.blocked}</p>}
            {sale?.offers.map(o=><label key={o.club.id} className="flex gap-2 items-center rounded-lg bg-slate-900 px-3 py-2 cursor-pointer">
              <input type="radio" name="buyer" checked={buyer===o} onChange={()=>set('buyerId',o.club.id)}/>
              <span className="flex-1"><strong>{o.club.name}</strong> · {o.club.country} · Série {divisionOf(save,o.club)}
                <small className="block text-slate-300">{o.role} · {o.reason}</small></span>
              <strong className="text-emerald-300">R$ {o.fee} mi · agora</strong>
            </label>)}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 text-xs">
            {(kind === 'buy' || kind === 'loan') && (
              <label className="space-y-1">
                Valor oferecido (R$ M)
                <input
                  type="number"
                  min="0"
                  step=".1"
                  value={draft.fee}
                  onChange={(e) => set('fee', Number(e.target.value))}
                  className="w-full bg-slate-800 rounded p-2"
                />
              </label>
            )}
            {kind === 'loan' ? (
              <label className="space-y-1">
                Salário pago pelo clube (%)
                <select
                  value={draft.loanShare}
                  onChange={(e) => set('loanShare', Number(e.target.value))}
                  className="w-full bg-slate-800 rounded p-2"
                >
                  {[0.5, 0.65, 0.8, 1].map((n) => (
                    <option key={n} value={n}>
                      {n * 100}%
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                <label className="space-y-1">
                  Salário (R$ mil/sem)
                  <input
                    type="number"
                    min="1"
                    value={draft.wage}
                    onChange={(e) => set('wage', Number(e.target.value))}
                    className="w-full bg-slate-800 rounded p-2"
                  />
                </label>
                <label className="space-y-1">
                  Duração
                  <select
                    value={draft.years}
                    onChange={(e) => set('years', Number(e.target.value))}
                    className="w-full bg-slate-800 rounded p-2"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} temporada(s)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  Papel prometido
                  <select
                    value={draft.status}
                    onChange={(e) => set('status', e.target.value as SquadStatus)}
                    className="w-full bg-slate-800 rounded p-2"
                  >
                    <option value="titular">Titular</option>
                    <option value="rotacao">Rotação</option>
                    <option value="promessa">Promessa</option>
                  </select>
                </label>
              </>
            )}
            {kind === 'buy' && (
              <label className="space-y-1">
                Pagamento
                <select
                  value={draft.installments}
                  onChange={(e) => set('installments', Number(e.target.value))}
                  className="w-full bg-slate-800 rounded p-2"
                >
                  <option value="1">À vista</option>
                  <option value="2">2 parcelas</option>
                  <option value="3">3 parcelas</option>
                </select>
              </label>
            )}
          </div>
        )}
        {kind==='buy'&&!windowOpen(save)&&<p className="text-amber-200">Compra agendada para {nextSigningDay(save).split('-').reverse().join('/')}. Pagamento integral na apresentação.</p>}
        {kind!=='sell'&&<SpendingPreview save={save} deal={draft}/>}
        {kind==='buy'&&<div className="grid grid-cols-2 gap-1">
          {(['consulta','oferta'] as const).map(phase=><button key={phase}
            disabled={save.newsroom?.observed.some(v=>!v.closed&&v.target===player.id&&(v.phase===phase||v.phase==='oferta'))}
            className="bg-slate-800 rounded p-2 text-xs disabled:opacity-40" onClick={()=>{
              const next=structuredClone(save);
              trackWatch(next,clubId,player.id,phase,phase==='oferta'?draft.fee:undefined);
              onCommit(next,phase==='consulta'?'Consulta feita ao agente. Nada assinado.':'Oferta preliminar enviada. Volte à negociação para fechar.');
            }}>{phase==='consulta'?'Consultar agente':'Enviar oferta preliminar'}</button>)}
        </div>}
        {message && (
          <div role="status" className="text-xs text-amber-200 bg-amber-950/50 p-2 rounded">
            {message}
          </div>
        )}
        <button
          onClick={() => {
            const result = executeDeal(save, buyer?{...draft,buyerId:buyer.club.id}:draft);
            if (!result.ok) {
              if(kind==='buy'&&draft.fee<quote!.minimum){
                const next=structuredClone(save);
                trackWatch(next,clubId,player.id,'recusa',draft.fee);
                onCommit(next,result.message);return;
              }
              setMessage(result.message);
              return;
            }
            if(kind==='buy')trackWatch(result.save,clubId,player.id,'assinatura',draft.fee);
            onCommit(result.save, result.message);
          }}
          disabled={kind === 'sell' && !buyer}
          className="w-full bg-emerald-500 disabled:opacity-50 text-slate-950 rounded p-2 text-sm font-bold"
        >
          Confirmar proposta
        </button>
      </div>
    </div>
  );
}
