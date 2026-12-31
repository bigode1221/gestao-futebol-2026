import {footScout,trainingNames,nextFootLevel} from '../engine/footwork';
import {OpenTraining} from './OpenTraining';
import {marketClubs,divisionOf} from '../engine/marketClubs';
import {exitBlock,exitCapacity} from '../engine/transferMarket';
import {watchPlayer} from '../engine/phase2Market';
import { IncomingOffers } from './IncomingOffers';
import { ambitious } from '../engine/transferMarket';
import { ClubPreparation } from './ClubPreparation';
import { ensureClubShirtNumbers } from '../engine/shirtNumbers';
import { assignScout, scoutReport, scoutRange, daysBetween, scoutCapacity, contractMonths, renewBatch, scoutProgressPct, buildScoutVerdict, squadWeakestSector } from '../engine/phase2Market';
import { quoteDeal } from '../engine/transferMarket';
import { shirtRank } from '../engine/phase2Finance';
import {getNextUserFixture} from '../engine/seasonEngine';
import {campusMatchContext} from '../engine/fixtureTime';
import { MarketNegotiation } from './MarketNegotiation';
import { availableCash, contractOf, weeklyPayroll, weeklySponsor, windowOpen, type DealKind } from '../engine/transferMarket';
import {togglePinnedStory as trackWork} from '../engine/careerMemory';
import { ClubCampusView } from './ClubCampusView';
import { clubMaintenance, startCampusProject } from '../engine/clubCampus';
import React, { useMemo, useState } from 'react';
import {
  Building2,
  Coins,
  Dumbbell,
  Eye,
  HeartHandshake,
  Lock,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Ticket,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Wrench,
} from 'lucide-react';
import {
  FACILITY_DEFS,
  FACILITY_LIST,
  generateYouthIntakePlayers,
  getWeeklyMaintenanceCostM,
  simulateTicketEconomics,
  STADIUM_CAPACITIES,
} from '../engine/facilities';
import {
  MATCH_PREP_DRILLS,
  buildOpponentDossier,
  scheduleExtraSpecialistTraining,
  type ExtraSpecialistSession,
  type MatchPrepDrill,
} from '../engine/tacticalIntel';
import {
  ACADEMY_FOCUS_INFO,
  activateYouthExcellenceCenter,
  hireRetiredVeteranAsAssistant,
  type AcademyFocus,
} from '../engine/youthEcosystem';
import {
  scoutForeignPlayer,
  signForeignPlayer, foreignAskingPrice,
  type ForeignRegion,
} from '../engine/internationalMarket';
import { resolveContinentalClub } from '../engine/continentalEngine';
import { autoAssignLineup } from '../engine/formations';
import { PERSONALITIES } from '../engine/personalities';
import { getMacroColor, getMacroLabel, ROLE_LIST, ROLES } from '../engine/roles';
import type {
  Club,
  FacilityKey,
  GameSave,
  MacroPosition,
  RoleId,
  TrainingFocus,
} from '../engine/types';
import { ClubBadge } from './ClubBadge';
import { PlayerAvatar } from './PlayerAvatar';

interface ClubViewProps {
  initialQuery?:string;
  save: GameSave;
  userClub: Club;
  subTab: string;
  isNextMatchDerby: boolean;
  onUpdateSave: (nextSave: GameSave) => void;
}

const TRAINING_OPTIONS: Array<{
  id: TrainingFocus;
  title: string;
  desc: string;
  badge: string;
}> = [
  {
    id: 'balanceado',
    title: 'Balanceado (Padrão)',
    desc: 'Equilibra técnica, tática e recuperação física sem sobrecarregar o elenco.',
    badge: 'Versátil',
  },
  {
    id: 'tatico',
    title: 'Tática & Movimentação',
    desc: 'Acelera o ganho semanal de Familiaridade Tática (+1% extra/rodada).',
    badge: '+Familiaridade',
  },
  {
    id: 'tecnico',
    title: 'Técnica & Funções',
    desc: 'Foco em passe, finalização e adaptação às Funções Dinâmicas individuais.',
    badge: '+Atributos',
  },
  {
    id: 'fisico',
    title: 'Físico & Resistência',
    desc: 'Evolui resistência dos jovens e prepara o time para pressão intensa (Gegenpress).',
    badge: '+Fôlego',
  },
  {
    id: 'mental',
    title: 'Mentalidade & Coesão',
    desc: 'Fortalece confiança de grupo, moral após jogos duros e tomada de decisão.',
    badge: '+Mental',
  },
];

export const ClubView: React.FC<ClubViewProps> = ({
  initialQuery='',
  save,
  userClub,
  subTab,
  isNextMatchDerby,
  onUpdateSave,
}) => {
  const [intlRegion, setIntlRegion] = useState<'Todos' | ForeignRegion>('Todos');
  const [extraPlayers, setExtraPlayers] = useState<string[]>([]);
  const [extraFocus, setExtraFocus] = useState<ExtraSpecialistSession['focus']>('faltas');
  const observing=subTab==='observacao';
  const marketMode=subTab==='internacional'?'intl':subTab==='livres'?'free':subTab==='contratos'?'sell':'buy';
  const [country,setCountry]=useState('');
  const [division,setDivision]=useState('');
  const [origin,setOrigin]=useState('');
  const [advanced,setAdvanced]=useState(false);
  const catalogue=useMemo(()=>subTab==='mercado'||observing?marketClubs(save):[],[save,subTab,observing]);
  const matchesOrigin=(c:Club)=>(!country||country===c.country)&&(!division||division===divisionOf(save,c));
  const [marketPage,setMarketPage]=useState(0);
  const [contractFilter,setContractFilter]=useState('Todos');const [selectedContracts,setSelectedContracts]=useState<string[]>([]);const [renewMonths,setRenewMonths]=useState(12);const [contractSort,setContractSort]=useState('Prazo');
  const [footFilter,setFootFilter]=useState('');
  const [roleFilter,setRoleFilter]=useState('');const [statusFilter,setStatusFilter]=useState('Todos');const [ageFilter,setAgeFilter]=useState('Todos');const [minOvr,setMinOvr]=useState(0);const [cashOnly,setCashOnly]=useState(false);const [marketSort,setMarketSort]=useState('OVR');
  const [negotiation,setNegotiation]=useState<{kind:DealKind;clubId:string;player:Club['players'][number]}|null>(null);
  const [reportModal,setReportModal]=useState<{club:Club;player:Club['players'][number];full:boolean}|null>(null);
  const [marketSearch, setMarketSearch] = useState(initialQuery);
  const [marketMacro, setMarketMacro] = useState<'ALL' | MacroPosition>('ALL');
  const [psychPlayerId, setPsychPlayerId] = useState<string>(() => {
    const lowest = [...userClub.players].sort((a, b) => a.morale + a.intimacy - (b.morale + b.intimacy))[0];
    return lowest?.id ?? userClub.players[0]?.id ?? '';
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  const weeklyMaint = clubMaintenance(userClub);
  const psychSessionId = `fin-psych-${userClub.id}-${save.seasonYear}-r${save.currentRound}`;
  const psychDoneThisRound = save.financeHistory.some((f) => f.id === psychSessionId || f.id === `fin-psych-r${save.currentRound}`);
  const probationFrozen = Boolean(save.boardProbation?.active && save.boardProbation.facilitiesFrozen);
  const probationLeft = save.boardProbation
    ? Math.max(1, save.boardProbation.matchesTotal - save.boardProbation.matchesPlayed)
    : 0;

  const handleUpgradeFacility = (key: FacilityKey) => {
    if (probationFrozen) {
      setFeedback(
        `🔒 Obras congeladas pela diretoria durante o Período de Provação! Faltam ${probationLeft} rodadas (ou some ${
          save.boardProbation?.targetPoints ?? 8
        } pts para liberar antes).`
      );
      return;
    }
    const def = FACILITY_DEFS[key];
    const st = userClub.facilities[key];
    if (st.level >= 5 || st.upgradingRoundsLeft > 0) return;
    const cost = def.upgradeCostsM[st.level - 1];
    const rounds = def.buildRounds[st.level - 1];
    if (availableCash(save,userClub) < cost) {
      setFeedback(`Caixa insuficiente! Você precisa de R$ ${cost}M para evoluir ${def.name}.`);
      return;
    }

    const next = structuredClone(save);
    const club = next.clubs.find((c) => c.id === userClub.id)!;
    club.budgetMillions = Number((club.budgetMillions - cost).toFixed(2));
    club.facilities[key].upgradingRoundsLeft = rounds;
    next.financeHistory.unshift({
      id: `fin-obra-${key}-${Date.now()}`,
      round: next.currentRound,
      label: `Obra: ${def.name} → Nível ${st.level + 1}`,
      amountM: -cost,
      category: 'obra',
    });
    next.updatedAt = new Date().toISOString();
    onUpdateSave(next);
    setFeedback(`🚧 Obra iniciada! ${def.name} chegará ao Nível ${st.level + 1} em ${rounds} rodadas.`);
  };

  const handleUpgradeAssistant = () => {
    const cur = userClub.assistant;
    if (cur.stars >= 5) return;
    const cost = Number((cur.stars * 3.5).toFixed(1));
    if (availableCash(save,userClub) < cost) {
      setFeedback(`Caixa insuficiente! Evoluir/contratar Auxiliar ${cur.stars + 1}★ custa R$ ${cost}M.`);
      return;
    }
    const next = structuredClone(save);
    const club = next.clubs.find((c) => c.id === userClub.id)!;
    club.budgetMillions = Number((club.budgetMillions - cost).toFixed(2));
    club.assistant.stars = Math.min(5, club.assistant.stars + 1) as 1 | 2 | 3 | 4 | 5;
    next.financeHistory.unshift({
      id: `fin-asst-${Date.now()}`,
      round: next.currentRound,
      label: `Capacitação/Troca de Auxiliar Técnico (${club.assistant.stars}★)`,
      amountM: -cost,
      category: 'obra',
    });
    onUpdateSave(next);
    setFeedback(`🧭 Auxiliar ${club.assistant.name} agora tem nível ${club.assistant.stars}★ para leituras ao vivo!`);
  };

  const handlePsychSession = () => {
    if (psychDoneThisRound) return;
    const cost = 0.25;
    if (availableCash(save,userClub) < cost) {
      setFeedback('Caixa insuficiente para sessão psicológica (R$ 0,25M).');
      return;
    }
    const next = structuredClone(save);
    const club = next.clubs.find((c) => c.id === userClub.id)!;
    const target = club.players.find((p) => p.id === psychPlayerId) ?? club.players[0];
    if (!target) return;

    const lv = club.facilities.psychology.level;
    const moraleGain = 5 + lv * 2;
    const intimacyGain = 4 + lv;
    target.morale = Math.min(99, target.morale + moraleGain);
    target.intimacy = Math.min(100, (target.intimacy ?? 70) + intimacyGain);
    club.budgetMillions = Number((club.budgetMillions - cost).toFixed(2));
    next.financeHistory.unshift({
      id: psychSessionId,
      round: next.currentRound,
      label: `Sessão Psicológica: ${target.name} (+${moraleGain} moral / +${intimacyGain} intim.)`,
      amountM: -cost,
      category: 'manutencao',
    });
    onUpdateSave(next);
    setFeedback(`🧠 Sessão concluída com ${target.name}! Moral +${moraleGain} e Intimidade +${intimacyGain}.`);
  };

  const handleTicketPriceChange = (price: number) => {
    const clamped = Math.max(20, Math.min(260, price));
    const next = structuredClone(save);
    const club = next.clubs.find((c) => c.id === userClub.id)!;
    club.ticketPrice = clamped;
    onUpdateSave(next);
  };

  const handleScoutPlayer=(clubId:string,playerId:string,kind:'simple'|'full')=>{const r=assignScout(save,clubId,playerId,kind);if(r.save!==save)onUpdateSave(r.save);setFeedback(r.message);};

  const handleSetTrainingFocus = (focus: TrainingFocus) => {
    const next = structuredClone(save);
    const club = next.clubs.find((c) => c.id === userClub.id)!;
    club.trainingFocus = focus;
    onUpdateSave(next);
  };

  const handleSetPlayerFocusRole = (playerId: string, roleId: RoleId) => {
    const next = structuredClone(save);
    const club = next.clubs.find((c) => c.id === userClub.id)!;
    const p = club.players.find((pl) => pl.id === playerId);
    if (p) p.trainingFocusRole = roleId;
    onUpdateSave(next);
  };

  const handlePromoteYouthIntake = () => {
    if (save.youthIntakeDoneSeason === save.seasonYear) return;
    const next = structuredClone(save);
    const club = next.clubs.find((c) => c.id === userClub.id)!;
    const newgens = generateYouthIntakePlayers(club, next.seasonYear);
    if(!newgens.length){setFeedback('Elenco cheio. Libere espaço antes de promover jovens.');return;}
    (club.youthSub18??=[]).push(...newgens);
    ensureClubShirtNumbers(club);
    next.youthIntakeDoneSeason = next.seasonYear;
    next.socialPosts.unshift({
      id: `post-base-${Date.now()}`,
      accountId: 'acc-globobola',
      dateLabel: `Rodada ${next.currentRound}`,
      headline: `JOIAS DA BASE! ${club.name} promove ${newgens.length} novos Newgens ao Sub-18!`,
      body: `Destaques da fornada ${next.seasonYear} (Base Nv.${club.facilities.youthAcademy.level}): ${newgens
        .map((n) => `${n.name} (${n.macroPosition}, POT ${n.potential})`)
        .join(' • ')}.`,
      hashtags: [`#${club.shortName}`, '#CategoriasDeBase', '#Newgens'],
      likes: 2150,
      reposts: 410,
      replies: 175,
    });
    onUpdateSave(next);
    setFeedback(`🌱 Fornada ${next.seasonYear} disponível! Veja os ${newgens.length} atletas em Plantel → Sub-18.`);
  };

  // Lista filtrada do mercado de transferências
  const marketPlayers = useMemo(() => {
    const q = marketSearch.trim().toLowerCase();
    const list: Array<{ club: Club; player: Club['players'][number] }> = [];
    const watched=new Set([...(save.watchlist??[]),...(save.scoutAssignments??[])].map(w=>w.playerId));
    const priority=new Set(save.watchlist?.filter(w=>w.priority).map(w=>w.playerId));
    for (const c of catalogue) {
      if (c.id===userClub.id||!matchesOrigin(c)||origin&&origin!==c.id)continue;
      for (const p of c.players) {
        if(footFilter&&p.preferredFoot!==footFilter)continue;
        if(observing&&!watched.has(p.id))continue;
        if(roleFilter&&p.naturalRole!==roleFilter||cashOnly&&p.marketValue>availableCash(save,userClub)||p.overall<minOvr)continue;
        if(ageFilter==='≤23'&&p.age>23||ageFilter==='24–29'&&(p.age<24||p.age>29)||ageFilter==='30+'&&p.age<30)continue;
        if(statusFilter==='Até 6m'&&contractMonths(p,save)>6||statusFilter==='Venda'&&!p.transferListed||statusFilter==='Empréstimo'&&p.loan)continue;
        if (marketMacro !== 'ALL' && p.macroPosition !== marketMacro) continue;
        if (q && !p.name.toLowerCase().includes(q) && !c.name.toLowerCase().includes(q)) continue;
        list.push({ club: c, player: p });
      }
    }
    if(observing)return list.sort((a,b)=>Number(priority.has(b.player.id))-Number(priority.has(a.player.id))||a.player.name.localeCompare(b.player.name));
    return list.sort((a,b)=>marketSort==='Potencial'?b.player.potential-a.player.potential:marketSort==='Idade'?a.player.age-b.player.age:marketSort==='Valor'?a.player.marketValue-b.player.marketValue:marketSort==='Contrato'?contractMonths(a.player,save)-contractMonths(b.player,save):b.player.overall-a.player.overall);
  }, [save,userClub,catalogue,observing,country,division,origin,marketMacro,marketSearch,footFilter,roleFilter,statusFilter,ageFilter,minOvr,cashOnly,marketSort]);


  if(subTab==='propostas')return <div className="h-full overflow-auto">
    {!save.incomingBids?.length&&!save.signedSales?.length&&<p className="p-3 text-xs text-slate-300">Nenhuma proposta pendente. Em Contratos, escolha um jogador para consultar ofertas de venda ou empréstimo.</p>}
    <IncomingOffers save={save} club={userClub} update={onUpdateSave}/>
  </div>;
  if (['mercado','internacional','observacao','livres','contratos'].includes(subTab)) {
    const scoutLv = userClub.facilities.scoutingLab.level;
    const filterContract=(p:Club['players'][number],f:string)=>f==='Todos'||f==='Vencidos'&&contractMonths(p,save)===0||f==='Até 6m'&&contractMonths(p,save)<=6||f==='Até 1a'&&contractMonths(p,save)<=12||f==='Até 2a'&&contractMonths(p,save)<=24;
    const contracts=userClub.players.filter(p=>filterContract(p,contractFilter)).sort((a,b)=>contractSort==='Força'?b.overall-a.overall:contractSort==='Salário'?b.wageWeekly-a.wageWeekly:contractMonths(a,save)-contractMonths(b,save));
    const page = Math.min(marketPage, Math.max(0, Math.ceil(marketPlayers.length/30)-1));
    return (
      <div className="club-market market-section h-full flex flex-col gap-1.5 overflow-auto">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] shrink-0">
          {marketMode==='buy'&&<>
            <select aria-label="País" value={country} onChange={e=>{setCountry(e.target.value);setDivision('');setOrigin('');setMarketPage(0)}}>
              <option value="">Todos os países</option>
              {Array.from(new Set(catalogue.map(c=>c.country))).sort().map(n=><option key={n}>{n}</option>)}
            </select>
            <select aria-label="Divisão" value={division} onChange={e=>{setDivision(e.target.value);setOrigin('');setMarketPage(0)}}>
              <option value="">Divisões</option>
              {['A','B','C','D'].map(d=><option key={d} value={d}>Série {d}</option>)}
            </select>
            <select aria-label="Clube de origem" value={origin} onChange={e=>{setOrigin(e.target.value);setMarketPage(0)}}>
              <option value="">Todos os clubes</option>
              {catalogue.filter(c=>c.id!==userClub.id&&matchesOrigin(c)).sort((a,b)=>a.name.localeCompare(b.name)).map(c=><option value={c.id} key={c.id}>{c.name}</option>)}
            </select>
            <button className="bg-slate-700 rounded px-2 py-1" aria-expanded={advanced} onClick={()=>setAdvanced(v=>!v)}>Filtros</button>
          </>}
          {marketMode==='sell'&&<>
            <strong className="text-sky-300">Até {exitCapacity(save,userClub).spots} saídas · mínimo de 16 atletas e 2 goleiros próprios</strong>
            <label><input type="checkbox" checked={!!save.excludeRivals} onChange={e=>onUpdateSave({...save,excludeRivals:e.target.checked})}/> Excluir rivais diretos</label>
            <label><input type="checkbox" checked={!!save.excludeLeagueBuyers} onChange={e=>onUpdateSave({...save,excludeLeagueBuyers:e.target.checked})}/> Excluir compradores da minha liga</label>
          </>}
          {marketMode === 'buy' && (
            <div className="flex items-center gap-1">
              {(['ALL', 'GOL', 'DEF', 'MEI', 'ATA'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {setMarketMacro(m);setMarketPage(0);}}
                  className={`px-1.5 py-1 rounded text-[10px] font-bold cursor-pointer ${
                    marketMacro === m
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-[#090D16] text-slate-300 border border-slate-800'
                  }`}
                >
                  {m === 'ALL' ? 'Todos' : m}
                </button>
              ))}
              <div className="relative w-32">
                <Search className="w-3 h-3 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  value={marketSearch}
                  onChange={(e) => {setMarketSearch(e.target.value);setMarketPage(0);}}
                  placeholder="Buscar..."
                  className="w-full bg-[#090D16] border border-slate-700 rounded pl-6 pr-2 py-1 text-white market-search-input"
                />
              </div>
            </div>
          )}

          <div className="text-[11px] font-black text-amber-300 shrink-0 whitespace-nowrap">
            Caixa livre: R$ {availableCash(save,userClub)}M · {windowOpen(save)?'Janela aberta':'Janela fechada'}
          </div>
        </div>

        {feedback && (
          <div className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-[11px] text-emerald-200 font-semibold flex items-center justify-between shrink-0">
            <span>{feedback}</span>
            <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white text-xs cursor-pointer">
              ✕
            </button>
          </div>
        )}

        {marketMode!=='sell'&&<label className="flex items-center gap-2 text-[11px] font-semibold text-emerald-300 shrink-0">
          Pé preferido
          <select aria-label="Filtrar pé preferido" value={footFilter} className="bg-slate-800 text-white p-1 rounded" onChange={e=>{setFootFilter(e.target.value);setMarketPage(0)}}>
            <option value="">Todos</option><option value="Direito">Destro</option><option value="Esquerdo">Canhoto</option><option value="Ambidestro">Ambidestro</option>
          </select>
          {footFilter&&<button onClick={()=>{setMarketPage(0);setFootFilter('')}}>Limpar</button>}
        </label>}
        {marketMode==='buy'&&advanced&&(()=>{const weak=squadWeakestSector(userClub);return <div className="flex flex-wrap gap-1 text-[10px] shrink-0 items-center"><select className="bg-slate-800 rounded p-1" value={roleFilter} onChange={e=>{setRoleFilter(e.target.value);setMarketPage(0);}}><option value="">Todas funções</option>{ROLE_LIST.map(r=><option key={r.id} value={r.id}>{r.shortName}</option>)}</select><select className="bg-slate-800 rounded p-1" value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setMarketPage(0);}}>{['Todos','Até 6m','Venda','Empréstimo'].map(x=><option key={x}>{x}</option>)}</select><select className="bg-slate-800 rounded p-1" value={ageFilter} onChange={e=>{setAgeFilter(e.target.value);setMarketPage(0);}}>{['Todos','≤23','24–29','30+'].map(x=><option key={x}>{x}</option>)}</select><label>OVR ≥ <input type="number" min={0} max={99} className="w-12 bg-slate-800 rounded p-1" value={minOvr} onChange={e=>setMinOvr(Number(e.target.value))}/></label><label><input type="checkbox" checked={cashOnly} onChange={e=>setCashOnly(e.target.checked)}/> Cabe no caixa</label><select className="bg-slate-800 rounded p-1" value={marketSort} onChange={e=>setMarketSort(e.target.value)}>{['OVR','Potencial','Idade','Valor','Contrato'].map(x=><option key={x}>{x}</option>)}</select><button type="button" className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 font-bold" onClick={()=>{setMarketMacro(weak.macro);setCashOnly(true);setMarketSort('OVR');setMarketPage(0);}}>Carência: {weak.macro} (méd {weak.avgOvr})</button><span>Olheiros {(save.scoutAssignments??[]).filter(x=>!x.ready).length}/{scoutCapacity(userClub)}</span></div>;})()}
        {reportModal&&(()=>{const {club:rc,player:rp,full}=reportModal;const v=buildScoutVerdict(rp,userClub,save);return <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-label="Relatório de olheiro"><div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-700 bg-[#111929] p-3 space-y-2 text-xs"><div className="flex items-center justify-between border-b border-slate-800 pb-2"><div className="flex items-center gap-2"><PlayerAvatar player={rp} jerseyColor={rc.primaryColor} size={32} facepackEnabled={save.facepackEnabled}/><div><b className="text-sm text-white">{rp.name}</b>{full&&ambitious(rp)&&<p>Super Ambicioso · Pode pedir saída em caso de salto esportivo.</p>}<p className="text-[10px] text-slate-400">{rc.name} · {rp.macroPosition} ({ROLES[rp.naturalRole].shortName}) · {rp.age} anos · {footScout(rp,full)}</p></div></div><div className="flex items-center gap-2"><span className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-black">Nota {v.grade}</span><button type="button" className="rounded bg-slate-800 px-2 py-1" onClick={()=>setReportModal(null)}>Fechar</button></div></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]"><div className="rounded bg-[#090D16] p-1.5"><span className="text-slate-400 block">OVR / POT</span><b>{full?`${rp.overall} / ${rp.potential}`:`${Math.max(1,rp.overall-3)}–${Math.min(99,rp.overall+3)} / ${scoutRange(rp,scoutLv,false)}`}</b></div><div className="rounded bg-[#090D16] p-1.5"><span className="text-slate-400 block">Risco lesão</span><b className={v.injuryRisk==='Elevado'?'text-rose-300':'text-emerald-300'}>{v.injuryRisk}</b></div><div className="rounded bg-[#090D16] p-1.5"><span className="text-slate-400 block">Contrato</span><b>{v.months} meses</b></div><div className="rounded bg-[#090D16] p-1.5"><span className="text-slate-400 block">Salário est.</span><b>R$ {v.wageMonthlyK}K/mês</b></div></div><div className="rounded bg-[#090D16] p-2"><span className="text-slate-400 text-[10px] block">Pontos fortes identificados</span><b className="text-emerald-300">{v.strengths.join(' · ')}</b>{full&&<p className="text-[10px] text-slate-300 mt-1">Personalidade: <b>{rp.personality}</b> (Profissionalismo {rp.hidden.profissionalismo}/20 · Pressão {rp.hidden.pressao}/20)</p>}</div>{full?<div className="grid grid-cols-3 gap-1 text-[10px]">{Object.entries(rp.attributes).map(([k,val])=><div key={k} className="flex justify-between rounded bg-[#090D16] px-2 py-1"><span className="text-slate-400 capitalize">{k}</span><b className="text-white">{val}</b></div>)}</div>:<p className="text-[11px] text-amber-200">Relatório simples (7 dias). Solicite Observação Completa (30 dias) para revelar todos os atributos exatos e a personalidade.</p>}</div></div>;})()}
        {marketMode==='sell'&&<><div className="flex gap-1 flex-wrap shrink-0 text-xs">{['Vencidos','Até 6m','Até 1a','Até 2a','Todos'].map(f=><button key={f} className={`px-2 py-1 rounded ${f===contractFilter?'bg-emerald-600':'bg-slate-800'}`} onClick={()=>{setContractFilter(f);setSelectedContracts([]);}}>{f} ({userClub.players.filter(p=>filterContract(p,f)).length})</button>)}<label><input type="checkbox" checked={userClub.autoRenew??false} onChange={e=>{const n=structuredClone(save);n.clubs.find(c=>c.id===userClub.id)!.autoRenew=e.target.checked;onUpdateSave(n);}}/> Auto-renovar (custo salarial)</label></div><div className="flex gap-1 items-center text-xs shrink-0"><button className="bg-slate-800 p-1 rounded" onClick={()=>setSelectedContracts(contracts.filter(p=>!p.loan).map(p=>p.id))}>Marcar todos</button><select className="bg-slate-800" value={contractSort} onChange={e=>setContractSort(e.target.value)}>{['Prazo','Força','Salário'].map(x=><option key={x}>{x}</option>)}</select><select className="bg-slate-800" value={renewMonths} onChange={e=>setRenewMonths(Number(e.target.value))}>{[6,12,24,36,48,60].map(x=><option key={x} value={x}>{x} meses</option>)}</select><button disabled={!selectedContracts.length} className="bg-emerald-700 p-1 rounded disabled:opacity-40" onClick={()=>{if(!window.confirm(`Renovar ${selectedContracts.length} contratos?`))return;const r=renewBatch(save,selectedContracts,renewMonths);onUpdateSave(r.save);setFeedback(r.messages.join(' · '));setSelectedContracts([]);}}>Renovar {selectedContracts.length}</button><span>Folha mensal R$ {(weeklyPayroll(userClub,save)*4.33).toFixed(2)} mi</span></div></>}
        {negotiation&&<MarketNegotiation key={negotiation.kind+negotiation.player.id} save={save} {...negotiation} onClose={()=>setNegotiation(null)} onCommit={(next,msg)=>{onUpdateSave(next);setFeedback(msg);setNegotiation(null);}}/>}
        {marketMode==='buy'&&<div className="flex justify-between items-center text-[11px] shrink-0"><button disabled={page===0} onClick={()=>setMarketPage(Math.max(0,page-1))} className="bg-slate-800 rounded px-3 py-1 disabled:opacity-40">Anterior</button><span>{marketPlayers.length} atletas · página {page+1}/{Math.max(1,Math.ceil(marketPlayers.length/30))}</span><button disabled={(page+1)*30>=marketPlayers.length} onClick={()=>setMarketPage(page+1)} className="bg-slate-800 rounded px-3 py-1 disabled:opacity-40">Próxima</button></div>}
        <div className="market-results">
          {marketMode==='buy'&&!marketPlayers.length&&<p className="p-3 text-xs text-slate-300">{observing&&!save.watchlist?.length&&!save.scoutAssignments?.length?'Marque um favorito no Mercado para acompanhar aqui sem custo.':'Nenhum jogador com estes filtros.'}</p>}
          {save.life?.race&&(()=>{const race=save.life.race,owner=save.clubs.find(c=>c.id===race.owner),p=owner?.players.find(x=>x.id===race.player);
            if(!owner||!p||p.loan||[race.owner,race.buyer].includes(userClub.id))return null;
            return <div className="border border-amber-400/30 bg-amber-950/20 p-2 rounded mb-2 text-xs"><b className="text-amber-200">Disputa por {p.name} · {p.macroPosition}</b>
              <p>O {save.clubs.find(c=>c.id===race.buyer)?.name} ofereceu R$ {race.fee} mi ao {owner.name}. Decisão no fim da rodada {race.deadline-1}.</p>
              <button className="text-emerald-200 underline py-1" onClick={()=>setNegotiation({kind:'buy',clubId:owner.id,player:p})}>Abrir negociação</button></div>})()}
          {(save.sellOnClauses??[]).filter(cl=>cl.originalSellerId===userClub.id).length>0&&(
            <div className="mb-2 rounded-lg border border-emerald-500/40 bg-emerald-950/25 p-2 text-[11px] space-y-1">
              <b className="text-emerald-300">💰 Cláusulas de Mais-Valia Ativas (Lucro em Revenda Futura)</b>
              <div className="flex flex-wrap gap-2">
                {(save.sellOnClauses??[]).filter(cl=>cl.originalSellerId===userClub.id).map(cl=>(
                  <span key={cl.id} className="px-2 py-0.5 rounded bg-[#090D16] border border-slate-700 text-slate-200">
                    <b>{cl.playerName}</b> · {cl.pct}% do lucro acima de R$ {cl.originalFeeM}M (até {cl.expiresYear})
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="market-grid-scroll">
          {marketMode==='intl'?(()=>{
            const foreignClubs=save.world?.foreignClubs??[];
            const filteredForeign=foreignClubs.filter(fc=>intlRegion==='Todos'||fc.marketRegion===intlRegion);
            const q=marketSearch.trim().toLowerCase();
            const rows=filteredForeign.flatMap(fc=>fc.players.map(fp=>({fc,fp}))).filter(({fc,fp})=>
              (!footFilter||fp.preferredFoot===footFilter)&&(marketMacro==='ALL'||fp.macroPosition===marketMacro)&&
              (!q||fp.name.toLowerCase().includes(q)||fc.name.toLowerCase().includes(q)||fc.country.toLowerCase().includes(q))
            ).sort((a,b)=>b.fp.overall-a.fp.overall).slice(0,45);
            return <div className="space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 bg-[#090D16] p-2 rounded-lg border border-slate-800">
                {(['Todos','América do Sul','Europa','Mercados Emergentes'] as const).map(reg=>(
                  <button key={reg} onClick={()=>setIntlRegion(reg)} className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${intlRegion===reg?'bg-indigo-500 text-white':'bg-slate-800 text-slate-300'}`}>{reg}</button>
                ))}
                <input value={marketSearch} onChange={e=>setMarketSearch(e.target.value)} placeholder="Filtrar atleta/país..." className="ml-auto bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-white w-40"/>
              </div>
              <table className="market-table">
                <thead>
                  <tr>
                    <th className="text-left py-1.5">Atleta</th>
                    <th className="text-left py-1.5">Clube / País</th>
                    <th className="text-center py-1.5">Pos</th>
                    <th className="text-center py-1.5">Id</th>
                    <th className="text-center py-1.5">OVR / POT</th>
                    <th className="text-right py-1.5">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({fc,fp})=>{
                    const ask=foreignAskingPrice(save,fc.id,fp.id,fp.marketValue);
                    const canAfford=availableCash(save,userClub)>=ask;
                    return <tr key={fp.id} className="border-b border-slate-800/60">
                      <td className="py-1.5 font-bold text-white">{fp.name}<span className="block text-[9px] text-slate-400 font-normal">{ROLES[fp.naturalRole].shortName} · {fp.nationality} · {footScout({...fp,weakFoot:fp.weakFoot??7+Math.abs(fp.faceSeed)%9},!!fp.scouted)}</span></td>
                      <td className="py-1.5 text-slate-300">{fc.name}<span className="block text-[9px] text-slate-500">{fc.country} · Rep {fc.reputation}</span></td>
                      <td className="py-1.5 text-center"><span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold ${getMacroColor(fp.macroPosition)}`}>{fp.macroPosition}</span></td>
                      <td className="py-1.5 text-center text-slate-400">{fp.age}</td>
                      <td className="py-1.5 text-center font-black"><span className="text-emerald-400">{fp.scouted?fp.overall:`${Math.max(55,fp.overall-4)}–${Math.min(95,fp.overall+4)}`}</span> / <span className="text-sky-300">{fp.scouted?fp.potential:'??'}</span></td>
                      <td className="py-1.5 text-right">
                        <div className="flex justify-end gap-1">
                          {!fp.scouted&&<button type="button" className="px-2 py-1 rounded bg-slate-800 text-[10px] text-sky-300" onClick={()=>{const r=scoutForeignPlayer(save,fc.id,fp.id);if(r.ok)onUpdateSave(r.save);setFeedback(r.message);}}>Olheiro 0,12M</button>}
                          <button type="button" disabled={!windowOpen(save)||!canAfford} className="px-2 py-1 rounded bg-emerald-600 text-slate-950 font-black text-[10px] disabled:opacity-40" onClick={()=>{if(!window.confirm(`Contratar ${fp.name} do ${fc.name} (${fc.country}) por R$ ${ask}M?`))return;const r=signForeignPlayer(save,fc.id,fp.id,ask);if(r.ok)onUpdateSave(r.save);setFeedback(r.message);}}>Contratar R$ {ask}M</button>
                        </div>
                      </td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>;
          })():marketMode==='free'?<div className="space-y-1.5">{!(save.freeAgents?.length)&&<p className="text-xs text-slate-400">Nenhum agente livre disponível.</p>}{(save.freeAgents??[]).filter(p=>!footFilter||p.preferredFoot===footFilter).map(player=><div key={player.id} className="flex justify-between items-center p-2 bg-slate-900 rounded text-xs"><span>{player.name} · {footScout(player,!!player.scouted)} · {player.age} anos · {player.overall} OVR</span><button className="bg-emerald-600 rounded px-2 py-1" onClick={()=>setNegotiation({kind:'free',clubId:'',player})}>Negociar</button></div>)}</div>:marketMode === 'buy' ? (
            <table className="market-table">
              <thead>
                <tr>
                  <th className="text-left py-1.5">Atleta</th>
                  <th className="text-left py-1.5">Clube</th>
                  <th className="text-center py-1.5">Setor</th>
                  <th className="text-center py-1.5">Idade</th>
                  <th className="text-center py-1.5">OVR / POT</th>
                  <th className="text-left py-1.5">Olheiro · Nv. {scoutLv}</th>
                  <th className="text-right py-1.5">Ação</th>
                </tr>
              </thead>
              <tbody>
                {marketPlayers.slice(page*30,(page+1)*30).map(({ club, player }) => {
                  const report=scoutReport(save,player.id),job=save.scoutAssignments?.find(j=>j.playerId===player.id&&!j.ready);const revealed=Boolean(player.scouted)||report?.kind==='full';
                  const watched=save.watchlist?.find(w=>w.playerId===player.id);
                  const pInfo = PERSONALITIES[player.personality];
                  const canAfford = availableCash(save,userClub) >= player.marketValue;
                  return (
                    <tr key={player.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="py-1.5 font-bold text-white">
                        <div className="market-player">
                          <PlayerAvatar
                            player={player}
                            jerseyColor={club.primaryColor}
                            size={22}
                            facepackEnabled={save.facepackEnabled}
                          />
                          <div>
                            <div>{player.name}</div><div className="text-emerald-300 text-[10px]">{footScout(player,revealed)}</div>
                            <button className="text-amber-300 text-[10px]" aria-pressed={!!watched} onClick={()=>onUpdateSave(watchPlayer(save,club.id,player.id,'toggle'))}>{watched?'★ Favorito':'☆ Favoritar'}</button>
                            {observing&&<button className="block text-sky-300 text-[10px]" aria-pressed={!!watched?.priority} onClick={()=>onUpdateSave(watchPlayer(save,club.id,player.id,'priority'))}>{watched?.priority?'Prioritário':'Priorizar'}</button>}
                            <div className="text-[9px] text-slate-400">{ROLES[player.naturalRole].shortName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-1.5">
                        <div className="flex items-center gap-1.5">
                          <ClubBadge club={club} size={16} />
                          <span className="text-slate-300">{club.shortName}<small className="block">{club.country} · {divisionOf(save,club)}</small></span>
                        </div>
                      </td>
                      <td className="py-1.5 text-center">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold ${getMacroColor(player.macroPosition)}`}>
                          {player.macroPosition}
                        </span>
                      </td>
                      <td className="py-1.5 text-center text-slate-400">{player.age}</td>
                      <td className="py-1.5 text-center font-black">
                        <span className="text-emerald-400">{revealed?player.overall:report?`${Math.max(1,player.overall-3)}–${Math.min(99,player.overall+3)}`:`${Math.max(1,player.overall-7)}–${Math.min(99,player.overall+7)}`}</span>
                        <span className="text-slate-500"> / </span>
                        <span className="text-sky-300">{report?scoutRange(player,report.level,report.kind==='full'):revealed?player.potential:'??'}</span>
                      </td>
                      <td className="py-1.5">
                        {revealed ? (
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={`text-[10px] font-bold ${
                                pInfo.category === 'positiva'
                                  ? 'text-emerald-300'
                                  : pInfo.category === 'negativa'
                                  ? 'text-rose-400'
                                  : 'text-slate-300'
                              }`}
                            >
                              {player.personality} (Prof {player.hidden.profissionalismo})
                            </span>
                            <button type="button" className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[9px] font-bold" onClick={()=>setReportModal({club,player,full:true})}>Relatório ({buildScoutVerdict(player,userClub,save).grade})</button>
                          </div>
                        ) : (
                          <div className="space-y-1">{job?<div><span className="text-[10px] text-amber-200">Observando · {daysBetween(save.currentDateIso,job.due)}d</span><div className="h-1 w-24 bg-slate-800 rounded overflow-hidden mt-0.5"><div className="h-1 bg-sky-400" style={{width:`${scoutProgressPct(job,save.currentDateIso)}%`}}/></div></div>:<div className="flex flex-wrap gap-1">{!report&&<button type="button" className="bg-slate-800 rounded px-1.5 py-0.5 text-[10px]" onClick={()=>handleScoutPlayer(club.id,player.id,'simple')}>7d · R$ 0,08M</button>}<button type="button" className="bg-slate-800 rounded px-1.5 py-0.5 text-[10px]" onClick={()=>handleScoutPlayer(club.id,player.id,'full')}>30d · R$ 0,3M</button>{report&&<button type="button" className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[9px] font-bold" onClick={()=>setReportModal({club,player,full:false})}>Ver ({buildScoutVerdict(player,userClub,save).grade})</button>}</div>}{report&&<p className="text-[9px] text-slate-400">Contrato: {contractMonths(player,save)}m</p>}</div>
                        )}
                      </td>
                      <td className="py-1.5 text-right">
                        <div className="flex flex-wrap justify-end gap-1">
                          <button
                            onClick={() => setNegotiation({kind:'buy',clubId:club.id,player})}
                            disabled={!!player.loan||save.signedSales?.some(a=>a.playerId===player.id)}
                            className={`px-2 py-1 rounded text-[10px] font-black cursor-pointer whitespace-nowrap ${
                              canAfford
                                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {windowOpen(save)?'Negociar':'Agendar'} R$ {player.marketValue}M
                          </button>
                          <button disabled={!windowOpen(save)||!!player.loan} onClick={()=>setNegotiation({kind:'loan',clubId:club.id,player})} className="px-2 py-1 rounded bg-slate-700 text-[10px] disabled:opacity-40 whitespace-nowrap">Empréstimo</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="market-table">
              <thead>
                <tr>
                  <th className="text-left py-1.5">Seu Atleta</th>
                  <th className="text-center py-1.5">Setor</th>
                  <th className="text-center py-1.5">Idade</th>
                  <th className="text-center py-1.5">OVR / POT</th>
                  <th className="text-center py-1.5">Intimidade</th>
                  <th className="text-right py-1.5">Contrato / propostas</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((p) => {
                    const reason=exitBlock(save,userClub,p);
                    return (
                      <tr key={p.id} className="border-b border-slate-800/50">
                        <td className="py-1.5 font-bold text-white"><div className="flex items-center gap-1"><input type="checkbox" disabled={!!p.loan} checked={selectedContracts.includes(p.id)} onChange={e=>setSelectedContracts(ids=>e.target.checked?[...ids,p.id]:ids.filter(id=>id!==p.id))}/><PlayerAvatar player={p} jerseyColor={userClub.primaryColor} size={24} facepackEnabled={save.facepackEnabled}/><span>{p.name}</span></div><div className="text-[10px] text-slate-400">{p.loan?'Emprestado':`${contractMonths(p,save)} meses`} · Pé {p.preferredFoot} · J {p.stats.jogos} G {p.stats.gols} A {p.stats.assistencias} NM {p.stats.jogos?(p.stats.notaAcumulada/p.stats.jogos).toFixed(1):'—'}</div><div className="text-[10px]"><s className="text-slate-400">R$ {(p.wageWeekly*4.33).toFixed(1)} mil</s> → <b className="text-amber-300">R$ {((quoteDeal(save,'renew',userClub.id,p.id)?.wageMin??p.wageWeekly)*4.33).toFixed(1)} mil/mês</b></div></td>
                        <td className="py-1.5 text-center">
                          <span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold ${getMacroColor(p.macroPosition)}`}>
                            {p.macroPosition}
                          </span>
                        </td>
                        <td className="py-1.5 text-center text-slate-400">{p.age}</td>
                        <td className="py-1.5 text-center font-black text-emerald-400">
                          {p.overall} / {p.potential}
                        </td>
                        <td className="py-1.5 text-center font-bold text-sky-300">{p.intimacy ?? 72}%</td>
                        <td className="py-1.5 text-right">
                          <button
                            disabled={!!reason} onClick={() => {if(shirtRank(userClub,save.fanConfidence).slice(0,3).some(r=>r.id===p.id)&&!window.confirm('Este atleta é um dos maiores vendedores de camisa. A saída reduzirá a procura por dois meses. Continuar?'))return;setNegotiation({kind:'sell',clubId:userClub.id,player:p});}}
                            className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500 hover:text-slate-950 border border-amber-500/50 text-amber-300 text-[10px] font-black cursor-pointer"
                          >
                            {reason||'Vender ou emprestar'}
                          </button>
                          <button disabled={!!p.loan} onClick={()=>setNegotiation({kind:'renew',clubId:userClub.id,player:p})} className="ml-1 rounded bg-slate-700 px-2 py-1 text-[10px] disabled:opacity-40">Renovar</button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}
          </div>
        </div>
      </div>
    );
  }

  // SUB-ABA 4: TREINOS COLETIVOS, INDIVIDUAIS & BASE (NEWGENS)
  if (subTab === 'treinos') {
    const intakeDone = save.youthIntakeDoneSeason === save.seasonYear;
    const baseLv = userClub.facilities.youthAcademy.level;
    const ctLv = userClub.facilities.training.level;
    const nextFx = getNextUserFixture(save);
    const nextOppId = nextFx ? (nextFx.homeClubId === userClub.id ? nextFx.awayClubId : nextFx.homeClubId) : null;
    const nextOpp = nextOppId ? (save.clubs.find(c => c.id === nextOppId) ?? resolveContinentalClub(save, nextOppId)) : null;
    const nextDossier = nextOpp ? buildOpponentDossier(save, userClub, nextOpp, nextFx) : null;
    const myCohorts = (save.academyCohorts ?? []).filter(c => c.clubId === userClub.id);
    const savedVars = userClub.tacticalMemory?.savedVariations ?? [];

    return (
      <div className="h-full grid grid-cols-12 gap-3 overflow-hidden">
        {/* Esquerda (5 cols): Foco Coletivo + Ensaio Pré-Jogo + Luz Acesa no CT + Base */}
        <div className="col-span-5 flex flex-col gap-2.5 overflow-y-auto pr-1">
          <OpenTraining save={save} update={onUpdateSave}/>
          <ClubPreparation club={userClub} fixture={nextFx} onIntensity={weekIntensity => {
            const updated={...userClub,weekIntensity};
            onUpdateSave({...save,clubs:save.clubs.map(c=>c.id===updated.id?updated:c)});
          }} onMedicalPlan={(id, plan) => {
            const next=structuredClone(save), club=next.clubs.find(c=>c.id===userClub.id);
            const p=club?.players.find(player=>player.id===id);
            if(p?.medical){p.medical.plan=plan;onUpdateSave(next);}
          }}/>

          {/* Etapa 4: Ensaio Tático Pré-Jogo com Tradeoff Real */}
          <div className="bg-[#111929] border border-sky-500/40 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-sky-300">🎯 Ensaio Pré-Jogo da Semana</span>
              {nextOpp && <span className="text-[10px] text-slate-400">vs {nextOpp.shortName}</span>}
            </div>
            {nextDossier?.rivalLearnedOurPattern.detected && (
              <p className="text-[10px] text-amber-300 bg-amber-950/40 border border-amber-500/40 rounded p-1.5">
                ⚠️ {nextDossier.rivalLearnedOurPattern.explanation}
              </p>
            )}
            <div className="space-y-1">
              <p className="text-xs text-slate-300">O plano entra em campo depois de um dia de treino. {userClub.lastDrill && 'Última sessão em '+userClub.lastDrill.day+' · '+MATCH_PREP_DRILLS[userClub.lastDrill.kind].shortLabel}</p>
              {(Object.keys(MATCH_PREP_DRILLS) as MatchPrepDrill[]).map((drillKey) => {
                const info = MATCH_PREP_DRILLS[drillKey];
                const active = (userClub.matchPrepDrill ?? 'nenhum') === drillKey;
                const rec = nextDossier?.rivalLearnedOurPattern.recommendedDrill === drillKey;
                return (
                  <button
                    key={drillKey}
                    onClick={() => onUpdateSave({ ...save, clubs: save.clubs.map(c => c.id === userClub.id ? { ...c, matchPrepDrill: drillKey } : c) })}
                    className={`w-full text-left p-2 rounded-lg border cursor-pointer transition ${active ? 'bg-sky-500/15 border-sky-400' : 'bg-[#0B111E] border-slate-800 hover:border-slate-600'}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-extrabold text-white">{info.label}</span>
                      {rec && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold shrink-0">Sugerido</span>}
                    </div>
                    <p className="text-[10px] text-emerald-300 mt-0.5">+ {info.benefit}</p>
                    <p className="text-[10px] text-slate-400">− {info.tradeoff}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Etapa 4: Luz Acesa no CT (Sessão Extra de Especialistas) */}
          <div className="bg-[#111929] border border-amber-500/40 rounded-xl p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-black uppercase text-amber-300">💡 Luz Acesa no CT (Treino Extra)</span>
              <span className="text-[10px] text-slate-400">1–2 atletas · +10 carga · −4 energia</span>
            </div>
            {userClub.extraSpecialistSession && (
              <p className="text-[10px] text-emerald-300">
                ✓ Sessão · {trainingNames[userClub.extraSpecialistSession.focus as keyof typeof trainingNames]??userClub.extraSpecialistSession.focus} ({userClub.extraSpecialistSession.playerIds.map(id => userClub.players.find(p => p.id === id)?.name).filter(Boolean).join(', ')})
              </p>
            )}
            <div className="flex gap-1.5">
              <select className="bg-[#090D16] border border-slate-700 rounded px-2 py-1 text-[11px] text-white" value={extraFocus} onChange={e => setExtraFocus(e.target.value as ExtraSpecialistSession['focus'])}>
                <option value="faltas">Faltas</option>
                <option value="escanteios">Escanteios</option>
                <option value="penaltis">Pênaltis</option>
                <option value="finalizacao">Finalização</option>
                {Object.entries(trainingNames).map(([key,label])=><option key={key} value={key}>{label}</option>)}
              </select>
              <select className="flex-1 bg-[#090D16] border border-slate-700 rounded px-2 py-1 text-[11px] text-white" value="" onChange={e => { const id = e.target.value; if (!id) return; setExtraPlayers(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id].slice(-2)); }}>
                <option value="">Selecionar atleta ({extraPlayers.length}/2)...</option>
                {userClub.players.filter(p => p.injuryDays === 0).map(p => (
                  <option key={p.id} value={p.id}>{extraPlayers.includes(p.id) ? '✓ ' : ''}{p.name} (⚡{Math.round(p.stamina)}%)</option>
                ))}
              </select>
            </div>
            {extraFocus.startsWith('pe_')&&<div className="text-[11px] text-sky-200">Treino do pé secundário · 10 de carga e 4 de energia. A evolução é gradual.
              {userClub.players.filter(p=>extraPlayers.includes(p.id)).map(p=><p key={p.id}>{p.name} · {footScout(p,true)} · {nextFootLevel(p)}</p>)}
            </div>}
            {userClub.players.filter(p=>extraPlayers.includes(p.id) && (p.stamina<72 || (p.trainingLoad??28)>60)).map(p=><p key={p.id} className="text-amber-200">{p.name} está perto do limite físico. O preparador recomenda adiar.</p>)}<button
              type="button"
              disabled={!extraPlayers.length || !nextFx || userClub.extraSpecialistSession?.fixtureId===nextFx.id}
              onClick={() => {
                const res = scheduleExtraSpecialistTraining(save, extraPlayers, extraFocus, nextFx);
                if (res.ok) onUpdateSave(res.save);
                setFeedback(res.warning ? `${res.message} ⚠️ ${res.warning}` : res.message);
                setExtraPlayers([]);
              }}
              className="w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-black text-[11px] disabled:opacity-40 cursor-pointer"
            >
              Autorizar treino extra ({extraPlayers.map(id => userClub.players.find(p => p.id === id)?.name.split(' ')[0]).join(', ') || 'escolha atletas'})
            </button>
          </div>

          {savedVars.length > 0 && (
            <div className="bg-[#111929] border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
              <b className="text-sky-300 uppercase text-[11px]">Variações Táticas Salvas</b>
              {savedVars.map(v => (
                <div key={v.id} className="bg-[#0B111E] rounded p-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <b className="text-white block truncate">{v.name}</b>
                    <span className="text-[10px] text-slate-400">{v.note}</span>
                  </div>
                  <button
                    type="button"
                    className="px-2 py-1 rounded bg-emerald-600 text-slate-950 font-black text-[10px] shrink-0"
                    onClick={() => {
                      const next = structuredClone(save);
                      const c = next.clubs.find(x => x.id === userClub.id)!;
                      c.tactic.inPossession.focusPlay = v.focusPlay;
                      c.tactic.inPossession.switchPlay = v.switchPlay;
                      c.tactic.inPossession.passingDirectness = v.passingDirectness;
                      onUpdateSave(next);
                      setFeedback(`Variação "${v.name}" aplicada à tática base!`);
                    }}
                  >
                    Aplicar
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="bg-[#111929] border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
                <Dumbbell className="w-4 h-4" />
                Foco Semanal de Treino
              </span>
              <span className="text-[10px] text-slate-400">CT Nv.{ctLv}</span>
            </div>
            <div className="space-y-1.5">
              {TRAINING_OPTIONS.map((opt) => {
                const active = userClub.trainingFocus === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSetTrainingFocus(opt.id)}
                    className={`w-full text-left p-2 rounded-lg border cursor-pointer transition ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-400'
                        : 'bg-[#0B111E] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-white">{opt.title}</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 font-bold">
                        {opt.badge}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Categorias de Base + Foco da Escola + Centro de Excelência + Gerações (Etapa 5) */}
          <div className="bg-[#111929] border border-purple-500/40 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-purple-300 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4" />
                Categorias de Base (Nv.{baseLv})
              </span>
              <span className="text-[10px] text-slate-400">Temporada {save.seasonYear}</span>
            </div>
            <label className="block text-[10px] text-slate-300 space-y-1">
              <span className="font-bold text-purple-200">Escola / Perfil da Formação</span>
              <select
                value={userClub.academyFocus ?? 'equilibrado'}
                onChange={e => onUpdateSave({ ...save, clubs: save.clubs.map(c => c.id === userClub.id ? { ...c, academyFocus: e.target.value as AcademyFocus } : c) })}
                className="w-full bg-[#090D16] border border-slate-700 rounded px-2 py-1 text-[11px] text-white"
              >
                {(Object.keys(ACADEMY_FOCUS_INFO) as AcademyFocus[]).map(k => (
                  <option key={k} value={k}>{ACADEMY_FOCUS_INFO[k].label}</option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400">{ACADEMY_FOCUS_INFO[userClub.academyFocus ?? 'equilibrado'].desc}</p>
            </label>
            <button
              type="button"
              disabled={Boolean(userClub.youthExcellenceCenter)}
              onClick={() => {
                const res = activateYouthExcellenceCenter(save);
                if (res.ok) onUpdateSave(res.save);
                setFeedback(res.message);
              }}
              className={`w-full py-1.5 rounded-lg text-[11px] font-black cursor-pointer ${userClub.youthExcellenceCenter ? 'bg-emerald-950/50 border border-emerald-500/40 text-emerald-300' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
            >
              {userClub.youthExcellenceCenter
                ? '⭐ Centro de Excelência Ativo (Manut. R$ 0,16M/sem)'
                : '⭐ Implantar Centro de Excelência (R$ 6M + R$ 0,16M/sem)'}
            </button>
            <button
              onClick={handlePromoteYouthIntake}
              disabled={intakeDone}
              className={`w-full py-2 rounded-lg text-xs font-black cursor-pointer transition ${
                intakeDone
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-purple-500 hover:bg-purple-400 text-white'
              }`}
            >
              {intakeDone
                ? `✅ Fornada ${save.seasonYear} já promovida`
                : `🌱 Promover Fornada ${save.seasonYear} (4 para o Sub-18)`}
            </button>
            {myCohorts.length > 0 && (
              <div className="pt-2 border-t border-slate-800 space-y-1 text-[10px]">
                <b className="text-purple-200">Gerações da Base (Minutos, Gols & Vendas)</b>
                {myCohorts.slice(0, 4).map(coh => (
                  <div key={coh.cohortYear} className="bg-[#090D16] rounded p-1.5 flex items-center justify-between gap-2">
                    <div>
                      <b className="text-white">Turma {coh.cohortYear}</b> · {coh.promotedCount} prof. · {coh.totalMinutes} min · {coh.totalGoals}g
                    </div>
                    <span className="text-emerald-300 font-bold shrink-0">
                      R$ {(coh.salesRevenueM + coh.sellOnRevenueM).toFixed(1)}M
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Direita (7 cols): Treino Individual de Função Dinâmica */}
        <div className="col-span-7 bg-[#111929] border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="text-xs font-black uppercase text-sky-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Treino Individual por Função Dinâmica (Jovens Sub-24 evoluem a cada rodada)
            </div>
          </div>
          {feedback && (
            <div className="mt-2 px-2.5 py-1.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-[11px] text-emerald-200">
              {feedback}
            </div>
          )}
          <div className="flex-1 overflow-y-auto mt-2 space-y-1.5 pr-1">
            {[...userClub.players]
              .sort((a, b) => a.age - b.age || b.potential - a.potential)
              .map((p) => {
                const allowed =
                  p.macroPosition === 'GOL'
                    ? ROLE_LIST.filter((r) => r.macroPosition === 'GOL')
                    : ROLE_LIST.filter((r) => r.macroPosition !== 'GOL');
                return (
                  <div
                    key={p.id}
                    className="bg-[#0B111E] border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <PlayerAvatar
                        player={p}
                        jerseyColor={userClub.primaryColor}
                        size={26}
                        facepackEnabled={save.facepackEnabled}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-white flex items-center gap-1 min-w-0">
                          <span className="truncate">{p.name}</span>
                          {p.age <= 24 && (
                            <span className="text-[8px] px-1 rounded bg-emerald-500/20 text-emerald-300 font-black shrink-0">
                              SUB-24
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {getMacroLabel(p.macroPosition)} • {p.age}a • OVR{' '}
                          <strong className="text-emerald-400">{p.overall}</strong> / POT{' '}
                          <strong className="text-sky-300">{p.potential}</strong>
                        </div>
                      </div>
                    </div>

                    <select
                      value={p.trainingFocusRole ?? p.naturalRole}
                      onChange={(e) => handleSetPlayerFocusRole(p.id, e.target.value as RoleId)}
                      className="bg-[#090D16] border border-slate-700 rounded px-2 py-1 text-[10.5px] font-bold text-slate-200 w-44 shrink-0"
                    >
                      {allowed.map((r) => (
                        <option key={r.id} value={r.id}>
                          Treinar: {r.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    );
  }

  const feedbackBox = feedback && <div className="club-inline-feedback" role="status"><span>{feedback}</span><button aria-label="Dispensar mensagem" onClick={()=>setFeedback(null)}>×</button></div>;
  if (subTab === 'staff') {
    const target=userClub.players.find(p=>p.id===psychPlayerId)??userClub.players[0];
    const lv=userClub.facilities.psychology.level;
    const cost=Number((userClub.assistant.stars*3.5).toFixed(1));
    return <section className="club-staff-screen">
      {feedbackBox}
      <header><h1>Staff e apoio ao elenco</h1><p>Gerencie o auxiliar técnico e o atendimento individual. Caixa livre: R$ {availableCash(save,userClub)}M.</p></header>
      <div className="club-staff-grid">
        <article className="club-staff-card"><h2>Auxiliar técnico</h2><strong>{userClub.assistant.name} · {userClub.assistant.stars}★</strong><p>Especialidade: {userClub.assistant.specialty}. Ajuda na leitura tática e nas sugestões de ajustes durante a partida.</p><button className="campus-primary" disabled={userClub.assistant.stars>=5||availableCash(save,userClub)<cost} onClick={handleUpgradeAssistant}>{userClub.assistant.stars>=5?'Nível máximo':`Capacitar para ${userClub.assistant.stars+1}★ · R$ ${cost}M`}</button></article>
        <article className="club-staff-card"><h2>Psicologia · nível {lv}</h2><p><strong>Benefício coletivo:</strong> reduz a queda de moral após derrotas e ajuda os grupos de mentoria. Evolua o prédio em Infraestrutura.</p><p><strong>Sessão individual:</strong> custa R$ 0,25M e pode ser feita uma vez por rodada de liga. Só o atleta escolhido recebe o bônus de moral (+{5+lv*2}) e relacionamento (+{4+lv}), limitado a 99 de moral e 100 de relacionamento.</p><label htmlFor="psych-player">Escolher atleta</label><select id="psych-player" value={target?.id??''} onChange={e=>setPsychPlayerId(e.target.value)}>{userClub.players.map(p=><option key={p.id} value={p.id}>{p.name} · Moral {p.morale} · Relac. {p.intimacy??72}</option>)}</select><button className="campus-primary" disabled={!target||psychDoneThisRound||availableCash(save,userClub)<.25} onClick={handlePsychSession}>{psychDoneThisRound?'Sessão já realizada nesta rodada':'Realizar sessão · R$ 0,25M'}</button></article>
        <article className="club-staff-card">
          <h2>Ex-Atletas na Comissão Técnica</h2>
          <p>Veteranos aposentados com alta liderança e profissionalismo disputam vagas de auxiliar conforme seu perfil de campo.</p>
          {!(save.staffMarket?.length) ? (
            <p className="text-slate-400 text-xs">Nenhum ex-atleta disponível ainda. Veteranos aposentados ao fim das temporadas aparecerão aqui.</p>
          ) : (
            <div className="space-y-1.5">
              {save.staffMarket.map(cand => (
                <div key={cand.id} className="rounded bg-[#090D16] border border-slate-800 p-2 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <b className="text-white">{cand.name} · {cand.stars}★</b>
                    <span className="block text-[10px] text-slate-400">{cand.specialty} · Ex-{cand.formerClubName} (apos. {cand.retiredYear})</span>
                  </div>
                  <button
                    className="campus-primary"
                    disabled={availableCash(save, userClub) < cand.feeM}
                    onClick={() => {
                      const res = hireRetiredVeteranAsAssistant(save, cand.id);
                      if (res.ok) onUpdateSave(res.save);
                      setFeedback(res.message);
                    }}
                  >
                    Contratar R$ {cand.feeM}M
                  </button>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>
    </section>;
  }
  return <div className="club-infra-screen">
    {probationFrozen&&<div className="club-inline-feedback" role="status">Obras suspensas pela diretoria · faltam {probationLeft} rodadas de provação.</div>}
    {feedbackBox}
    <ClubCampusView save={save} update={onUpdateSave} pins={save.careerMemory?.pinnedStories.filter(t=>t.kind==='obra').map(t=>t.targetId)} onPin={(targetId,title)=>onUpdateSave(trackWork(save,{targetId,title,kind:'obra'}))} key={userClub.id} matchContext={campusMatchContext(getNextUserFixture(save),userClub.id,save.currentRound)} cash={availableCash(save,userClub)} club={userClub} blocked={probationFrozen} onUpgrade={handleUpgradeFacility} onProject={key=>{const result=startCampusProject(save,userClub.id,key);setFeedback(result.message);if(result.ok)onUpdateSave(result.save);}}/>
  </div>;
};
