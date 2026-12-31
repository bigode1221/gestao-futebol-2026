import {userMatchOptions} from './engine/userMatch';
import { Deadline, PresidentNotice, type Guard } from './components/press/Attendance'
import { atRisk } from './engine/press/attendance'
import { addDays } from './engine/clubWeek'
import {pending,schedulePress,skipPress} from './engine/press/session'
import {observePressEvents} from './engine/press/events'
import {collectMail,mailPending} from './engine/mail';
import {promiseStatus} from './engine/diary';
import {MatchForecast} from './components/MatchWeather';
import {beforeLegacyGame} from './engine/legacyStories';
import {observeMarketStories} from './engine/marketStories';
import {observeClubStories} from './engine/clubStories';
import {marketClubs} from './engine/marketClubs';
import {hasRoom} from './engine/transferMarket';
import {FinancePhase2View} from './components/FinancePhase2View';
import {ArrowLeftRight,Wallet} from 'lucide-react';
import { CareerScenes } from './components/CareerScenes';
import { venuePlan } from './engine/venue/model';
import { ClubPreparation } from './components/ClubPreparation';
import { preparedClub, travelLoad, canBeSelected } from './engine/clubWeek';
import { mapTacticLineup } from './engine/formations';
import { LineupPresetBar, type LineupPresetHandler } from './components/LineupPresetBar';
import { updateLineupPreset } from './engine/lineupPresets';
import { ensureClubShirtNumbers, changeShirtNumber } from './engine/shirtNumbers';
import { CheckpointView } from './components/CheckpointView';
import { checkSlot, deleteCheckpoints, writeCheckpoint } from './engine/checkpoints';
import { importantFixture, bonusOptions, trimLedger, commerce } from './engine/phase2Finance';
import { suspended } from './engine/phase2Match';
import {observeAction,checkCrisis,crisisSource} from './engine/confidence';
import { runSeasonTaskWithAudit } from './engine/seasonTaskClient';
import { BETA_ENGINE_AUDIT_ENABLED, deleteMatchAudits, persistMatchAudit } from './engine/matchAudit';
import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Building2,
  Save, Check,
  Database,
  Home,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Play,
  Search,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { ClubBadge } from './components/ClubBadge';


import { DashboardView } from './components/DashboardView';

import { BoardMeetingModal, ClubOffersModal, EmergencyMeetingModal, type BoardMeetingResult } from './components/MeetingModal';
import { CutsceneStage } from './components/CutsceneStage';
import { AmbientVignette } from './components/AmbientVignette';
import { clubToBrandInfo } from './components/Avatar3D';
import {
  buildCutsceneConfig,
  type CutsceneId,
  type CutsceneStageConfig,
  type SceneContext,
} from './engine/cutscene/scenes';



import { StartScreen } from './components/StartScreen';

import {
  generateClubOffers,
  getBargainingPower,
  getDefaultSeasonObjective,
  resolvePressConferenceAnswer,
} from './engine/careerEvents';
import { resolveContinentalClub } from './engine/continentalEngine';
import { recordYouthPromotion, transitionManagerToClub } from './engine/careerMemory';
import { buildOpponentDossier, MATCH_PREP_DRILLS, saveTacticalVariationFromMatch, type MatchPrepDrill } from './engine/tacticalIntel';
import type { DivisionId } from './engine/worldDivisions';
import { markingKey } from './engine/marking';
import { availableLineup, createLiveMatch, simulateFullMatchFast, type LiveMatchState } from './engine/matchEngine';
import {
  calculateStandings,
  commitRoundAndAdvance,
  createNewGameSave,
  formatBrDate,
  getNextUserFixture,
  startNextSeason,
  advanceBreak,
} from './engine/seasonEngine';
import {
  loadCommunityPacks,
  loadActiveCareer,
  restoreGameNow,
  saveCommunityPacks,
  saveGameAsync,
  saveGameNow,
  deleteSavedGame,
} from './engine/storage';
import type {
  AvatarConfig,
  Club,
  CommunityPackData,
  EmergencyChallenge,
  GameSave,
  ManagerExperienceLevel,
  MentoringGroup,
  PlayerInboxMessage,
  PressTone,
  SeasonObjective,
  TeamTactic,
} from './engine/types';

import { ErrorBoundary, lazyWithRetry } from './components/ErrorBoundary';
const ClubView=lazyWithRetry(()=>import('./components/ClubView').then(m=>({default:m.ClubView})));
const CompetitionsView=lazyWithRetry(()=>import('./components/CompetitionsView').then(m=>({default:m.CompetitionsView})));
const LiveMatchView=lazyWithRetry(()=>import('./components/LiveMatchView').then(m=>({default:m.LiveMatchView})));
const ModsAndAboutView=lazyWithRetry(()=>import('./components/ModsAndAboutView').then(m=>({default:m.ModsAndAboutView})));
const LifeView=lazyWithRetry(()=>import('./components/LifeView'));
const SocialInboxView=lazyWithRetry(()=>import('./components/SocialInboxView').then(m=>({default:m.SocialInboxView})));
const SquadView=lazyWithRetry(()=>import('./components/SquadView').then(m=>({default:m.SquadView})));
const TacticsView=lazyWithRetry(()=>import('./components/TacticsView').then(m=>({default:m.TacticsView})));
type SectionId = 'inicio' | 'social' | 'clube' | 'plantel' | 'taticas' | 'competicoes' | 'mods' | 'transferencias' | 'orcamentos';

const NAV_ITEMS: Array<{
  id: SectionId;
  label: string;
  icon: React.FC<{ className?: string }>;
  subTabs: Array<{ id: string; label: string }>;
}> = [
  {
    id: 'inicio',
    label: 'Início',
    icon: Home,
    subTabs: [
      { id: 'visao', label: 'Visão Geral' },
      { id: 'diario', label: 'Diário' },
      { id: 'bastidores', label: 'Bastidores' },
      { id: 'perfil', label: 'Perfil & Diretoria' },
      { id: 'agenda', label: 'Agenda' },
    ],
  },
  {
    id: 'social',
    label: 'Social',
    icon: MessageSquare,
    subTabs: [
      { id: 'feed', label: 'Twitter da Bola' },
      { id: 'mensagens', label: 'Caixa de entrada' },
      { id: 'coletivas', label: 'Coletivas' },
      { id: 'jornal', label: 'Jornal' },
      { id: 'noticias', label: 'Manchetes' },
      { id: 'contas', label: 'Portais & Seguir' },
    ],
  },
  {
    id: 'clube',
    label: 'Clube',
    icon: Building2,
    subTabs: [
      { id: 'estrutura', label: 'Infraestrutura' },
      { id: 'staff', label: 'Staff' },
      { id: 'treinos', label: 'Treinos & Base' },
    ],
  },
  {
    id: 'plantel',
    label: 'Plantel',
    icon: Users,
    subTabs: [
      { id: 'elenco', label: 'Principal' },
      {id:'youthSub20',label:'Sub-20'}, {id:'youthSub18',label:'Sub-18'},
      { id: 'personalidades', label: 'Personalidades & Mentoria' },
      { id: 'medico', label: 'Depto. Médico' },
    ],
  },
  {
    id: 'taticas',
    label: 'Táticas',
    icon: LayoutGrid,
    subTabs: [
      { id: 'campinho', label: 'Prancheta v2 & Funções' },
      { id: 'posse', label: 'Com Posse' },
      { id: 'transicao', label: 'Em Transição' },
      { id: 'sem_posse', label: 'Sem Posse' },
      { id: 'bolas_paradas', label: 'Bolas Paradas & Planos' },
    ],
  },
  {
    id: 'competicoes',
    label: 'Ligas',
    icon: Trophy,
    subTabs: [
      { id: 'tabela', label: 'Classificação' },
      { id: 'copa', label: 'Copa Nacional' },
      { id: 'continental', label: 'Continental' },
      { id: 'rodadas', label: 'Rodadas' },
      ...(BETA_ENGINE_AUDIT_ENABLED ? [{ id: 'auditoria', label: 'Histórico de partidas' }] : []),
      { id: 'artilharia', label: 'Artilharia & Líderes' },
    ],
  },
  {
    id: 'mods',
    label: 'Mods',
    icon: Database,
    subTabs: [
      { id: 'comunidade', label: 'Workshop de Mods' },
      { id: 'facepack', label: 'Facepack & 3D Leve' },
      { id: 'sobre', label: 'Sobre & Aviso Legal' },
      { id: 'changelog', label: 'Atualizações' },
      { id:'checkpoints', label:'Meus saves' },
    ],
  },
  {
    id:'transferencias',label:'Transferências',icon:ArrowLeftRight,
    subTabs:[
      {id:'mercado',label:'Mercado'},{id:'propostas',label:'Propostas'},{id:'internacional',label:'Internacional'},
      {id:'contratos',label:'Contratos'},{id:'livres',label:'Agentes livres'},
      {id:'observacao',label:'Observação'},
    ],
  },
  {id:'orcamentos',label:'Orçamentos',icon:Wallet,subTabs:['Previsão','Bilheteria','Patrocínios','Loja','Sócio-torcedor','Extrato e metas'].map(label=>({id:label,label}))},
];

export default function App() {
  const [saveWarning,setSaveWarning]=useState('');
  const [auditWarning,setAuditWarning]=useState('');
  const [manualSaveStatus, setManualSaveStatus] = useState<'idle'|'ok'|'error'>('idle');
  const manualSaveTimer = useRef<number | null>(null);
  useEffect(() => () => { if (manualSaveTimer.current !== null) window.clearTimeout(manualSaveTimer.current); }, []);
  const manualSave = async (save: GameSave) => {
    if (busy.current) return;
    const result = await saveGameNow(save);
    setManualSaveStatus(result.ok ? 'ok' : 'error');
    if (manualSaveTimer.current !== null) window.clearTimeout(manualSaveTimer.current);
    manualSaveTimer.current = window.setTimeout(() => setManualSaveStatus('idle'), 2000);
  };
  const [advancing,setAdvancing]=useState(false);
  const [processing,setProcessing]=useState(false);const busy=useRef(false);
  useEffect(()=>{const fn=(e:Event)=>{const status=(e as CustomEvent).detail;setSaveWarning(status?.ok?'':status?.message??'Falha ao gravar.');};window.addEventListener('gestao-save-status',fn);return()=>window.removeEventListener('gestao-save-status',fn);},[]);
  const [savedOnDisk, setSavedOnDisk] = useState<GameSave | null>(null);
  const [loadingSave,setLoadingSave]=useState(true);
  const [loadError,setLoadError]=useState('');
  useEffect(()=>{
    let alive=true;
    loadActiveCareer().then(save=>{
      if(alive){setSavedOnDisk(save);setLoadingSave(false);}
    }).catch(e=>{if(alive)setLoadError(e?.message||'Não foi possível abrir a carreira.');});
    return ()=>{alive=false;};
  },[]);
  const [activeSave, setActiveSave] = useState<GameSave | null>(null);
  const [communityPacks, setCommunityPacks] = useState<CommunityPackData[]>([]);
  useEffect(() => {
    let active = true;
    void loadCommunityPacks()
      .then((packs) => { if (active) setCommunityPacks((prev) => (prev.length ? prev : packs)); })
      .catch(() => { if (active) setSaveWarning('Falha ao abrir a biblioteca de mods.'); });
    return () => { active = false; };
  }, []);

  const [section, setSection] = useState<SectionId>('inicio');
  const [subTab, setSubTab] = useState<string>('visao');
  const [marketQuery,setMarketQuery]=useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [warning,setDeadline]=useState<Guard|null>(null);
  const [preMatch,setPreMatch]=useState<'live'|'quick'|null>(null);
  const [liveMatch, setLiveMatch] = useState<LiveMatchState | null>(null);
  const [showOffersModal, setShowOffersModal] = useState(false);
  const [boardCutsceneDoneKey, setBoardCutsceneDoneKey] = useState<string | null>(null);
  const [ultrasCutsceneDoneKey, setUltrasCutsceneDoneKey] = useState<string | null>(null);
  const [activeCutscene, setActiveCutscene] = useState<{
    config: CutsceneStageConfig;
    clubSnapshot: Club;
  } | null>(null);

  const enqueueEventCutscene = (
    saveForCfg: GameSave,
    clubSnap: Club,
    id: CutsceneId,
    context?: SceneContext
  ) => {
    const cfg = buildCutsceneConfig({
      id,
      mode: saveForCfg.cutsceneMode ?? 'completas',
      seenCount: saveForCfg.cutsceneSeen?.[id] ?? 0,
      seasonYear: saveForCfg.seasonYear,
      round: saveForCfg.currentRound,
      boardConfidence: saveForCfg.boardConfidence,
      saveId: saveForCfg.id,
      context,
    });
    if (cfg) {
      setActiveCutscene({ config: cfg, clubSnapshot: clubSnap });
    }
  };

  const commitSave = (next: GameSave) => {
    next={...next,schemaVersion:11,updatedAt:new Date().toISOString(),financeHistory:trimLedger(next)};
    if(activeSave){observePressEvents(activeSave,next);observeClubStories(activeSave,next);observeMarketStories(activeSave,next);next=observeAction(activeSave,next);}
    checkCrisis(next);
    collectMail(next,getNextUserFixture(next));
    setActiveSave(next);
    setSavedOnDisk(next);
    saveGameAsync(next);
  };

  const restoreCareer=(next:GameSave)=>{setActiveSave(next);setSavedOnDisk(next);setLiveMatch(null);setPreMatch(null);setActiveCutscene(null);setSection('inicio');setSubTab('visao');};
  const removeCareer=async(save:GameSave)=>{
    if(busy.current)return;
    const club=save.clubs.find(c=>c.id===save.userClubId);
    if(!window.confirm(`Apagar save de ${save.managerName} · ${club?.name} · ${save.seasonYear}? Os checkpoints e as auditorias também serão apagados permanentemente.`))return;
    busy.current=true;
    try{
      if(typeof indexedDB!=='undefined'){
        await deleteMatchAudits(save.id);
        await deleteCheckpoints(save.id);
      }
      await deleteSavedGame(save.id);
      if(save.id===savedOnDisk?.id){
        setSavedOnDisk(null);setActiveSave(null);setLiveMatch(null);setPreMatch(null);
        setActiveCutscene(null);setShowOffersModal(false);
      }
    }catch{window.alert('Falha ao apagar a carreira. Tente novamente.');}
    finally{busy.current=false;}
  };
  const checkpoint=async(save:GameSave,label:string)=>{try{await writeCheckpoint(save,'auto',label);}catch(e){setSaveWarning(`Checkpoint não gravado: ${e instanceof Error?e.message:String(e)}. Exporte o JSON em Meus saves.`);}};
  const handleImportPack = async (pack: CommunityPackData): Promise<boolean> => {
    // Persist first in IndexedDB (with localStorage fallback): never claim success when storage fails.
    const existing = await loadCommunityPacks();
    const next = [pack, ...existing.filter(p => p.meta.id !== pack.meta.id)];
    if (!(await saveCommunityPacks(next))) return false;
    setCommunityPacks(next);
    return true;
  };

  const handleStartNewSave = async (params: {
    managerName: string;
    managerNationality: string;
    managerLevel?: ManagerExperienceLevel;
    managerAvatar?: AvatarConfig;
    userClubId: string;
    customPack?: CommunityPackData | null;
    startingDivision?: DivisionId;
  }) => {
    if(params.managerName.trim().length<2)return;
    const fresh = createNewGameSave({...params,managerName:params.managerName.trim()});
    const freshClub = fresh.clubs.find((c) => c.id === fresh.userClubId) ?? fresh.clubs[0];
    if(busy.current)return;
    busy.current=true;
    try{
      await checkSlot(savedOnDisk,fresh.id);
      if(savedOnDisk)await writeCheckpoint(savedOnDisk,'safety','Último progresso');
      const result=await restoreGameNow(fresh);
      if(!result.ok)throw Error(result.message);
    }catch(e){window.alert(String(e));return;}
    finally{busy.current=false;}
    setActiveSave(fresh);setSavedOnDisk(fresh);
    setBoardCutsceneDoneKey(null);
    setUltrasCutsceneDoneKey(null);
    enqueueEventCutscene(fresh, freshClub, 'club_presentation', {
      eventId: `present-${freshClub.id}-${fresh.seasonYear}`,
    });
    setShowOffersModal(false);
    setSection('inicio');
    setSubTab('visao');
  };

  const handleNavigate = (nextSec: string, nextSub?: string) => {
    if(nextSec==='clube'&&nextSub==='mercado')nextSec='transferencias';
    if(nextSec==='clube'&&nextSub==='financas'){nextSec='orcamentos';nextSub='Previsão';}
    const nav = NAV_ITEMS.find((n) => n.id === nextSec);
    if (!nav) return;
    setMarketQuery('');
    setSection(nav.id);
    setSubTab(nextSub ?? nav.subTabs[0].id);
  };

  const userClub = useMemo(() => {
    if (!activeSave) return null;
    return activeSave.clubs.find((c) => c.id === activeSave.userClubId) ?? activeSave.clubs[0];
  }, [activeSave]);

  const sceneVenue = useMemo(() => userClub ? venuePlan(userClub) : undefined, [userClub]);
  const nextFixture = useMemo(() => {
    if (!activeSave) return null;
    return getNextUserFixture(activeSave);
  }, [activeSave]);

  const markingOpponent = useMemo(() => {
    if (!activeSave || !nextFixture || !userClub || section !== 'taticas') return;
    const id = nextFixture.homeClubId === userClub.id ? nextFixture.awayClubId : nextFixture.homeClubId;
    const rival = activeSave.clubs.find(c => c.id === id);
    if (!rival) return;
    const prepared = preparedClub(rival, nextFixture.dateIso);
    return { fixtureKey: markingKey(nextFixture), players: prepared.players,
      tactic: availableLineup(prepared, nextFixture.competition) };
  }, [activeSave, nextFixture, userClub, section]);

  const userRank = useMemo(() => {
    if (!activeSave || !userClub) return 1;
    const table = calculateStandings(activeSave.clubs, activeSave.fixtures);
    return table.findIndex((r) => r.clubId === userClub.id) + 1;
  }, [activeSave, userClub]);

  const unreadSocialCount = useMemo(() => {
    if (!activeSave) return 0;
    return activeSave.mailbox?.filter(m=>!m.read||mailPending(activeSave,m)).length??0;
  }, [activeSave]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!activeSave || q.length < 2) return [];
    const results: Array<{ label: string; sub: string; action: () => void }> = [];
    for (const c of marketClubs(activeSave)) {
      if (c.name.toLowerCase().includes(q) || c.shortName.toLowerCase().includes(q)) {
        results.push({
          label: c.name,
          sub: `Clube • Técnico ${c.manager.name} (${c.manager.stars}★)`,
          action: () => {
            if(c.id===activeSave.userClubId)handleNavigate('competicoes','tabela');
            else {handleNavigate('transferencias','mercado');setMarketQuery(c.name);}
            setSearchQuery('');
          },
        });
      }
      for (const p of c.players) {
        if (p.name.toLowerCase().includes(q)) {
          results.push({
            label: p.name,
            sub: `${p.macroPosition} • OVR ${p.overall} • ${c.shortName}`,
            action: () => {
              handleNavigate(c.id === activeSave.userClubId ? 'plantel' : 'transferencias', c.id === activeSave.userClubId ? 'elenco' : 'mercado');
              if(c.id!==activeSave.userClubId)setMarketQuery(p.name);
              setSearchQuery('');
            },
          });
        }
        if (results.length >= 8) break;
      }
      if (results.length >= 8) break;
    }
    return results;
  }, [activeSave, searchQuery]);

  const boardCutsceneConfig = useMemo(() => {
    if (!activeSave || !activeSave.needsBoardMeeting || activeCutscene) return null;
    const key = `${activeSave.seasonYear}:${activeSave.userClubId}`;
    if (boardCutsceneDoneKey === key) return null;
    return buildCutsceneConfig({
      id: 'board_arrival',
      mode: activeSave.cutsceneMode ?? 'completas',
      seenCount: activeSave.cutsceneSeen?.board_arrival ?? 0,
      seasonYear: activeSave.seasonYear,
      round: activeSave.currentRound,
      boardConfidence: activeSave.boardConfidence,
      saveId: activeSave.id,
      context: { eventId: `board-arr-${key}` },
    });
  }, [activeSave, activeCutscene, boardCutsceneDoneKey]);

  const supportersCutsceneConfig = useMemo(() => {
    if (!activeSave || activeSave.needsBoardMeeting || !activeSave.needsEmergencyMeeting || activeCutscene) {
      return null;
    }
    const key = `${activeSave.seasonYear}:${activeSave.currentRound}:${activeSave.userClubId}`;
    if (ultrasCutsceneDoneKey === key) return null;
    return buildCutsceneConfig({
      id: 'supporters_meeting',
      mode: activeSave.cutsceneMode ?? 'completas',
      seenCount: activeSave.cutsceneSeen?.supporters_meeting ?? 0,
      seasonYear: activeSave.seasonYear,
      round: activeSave.currentRound,
      boardConfidence: activeSave.boardConfidence,
      saveId: activeSave.id,
      context: {
        eventId: `ultras-${key}`,
        supportersTone: activeSave.fanConfidence < 35 ? 'firm' : 'dialogue',
        supportersLocation: crisisSource(activeSave)==='Torcida Organizada'?'training':'office',
      },
    });
  }, [activeSave, activeCutscene, ultrasCutsceneDoneKey]);

  if(loadingSave)return <main className="h-full grid place-content-center gap-3 text-slate-200 bg-[#090D16]">
    {loadError?<><p role="alert">{loadError}</p><button onClick={()=>location.reload()}>Tentar de novo</button></>:'Abrindo carreiras…'}
  </main>;

  // Tela inicial (antes de abrir save)
  if (!activeSave || !userClub) {
    return (
      <StartScreen
        existingSave={savedOnDisk}
        onRestoreSave={restoreCareer}
        onDeleteSave={removeCareer}
        communityPacks={communityPacks}
        onContinueSave={() => {
          if (savedOnDisk) {
            setActiveSave(savedOnDisk);
            setSection('inicio');
            setSubTab('visao');
          }
        }}
        onStartNewSave={handleStartNewSave}
        onImportPack={handleImportPack}
      />
    );
  }

  const triggerPostRoundCutscene = (prevSave: GameSave, updated: GameSave, clubSnap: Club) => {
    // Prioridade: demissão precede crise/rebaixamento
    if (!prevSave.firedFromClubName && updated.firedFromClubName) {
      enqueueEventCutscene(updated, clubSnap, 'coach_dismissal', {
        eventId: `dismiss-${updated.seasonYear}-${updated.currentRound}-${clubSnap.id}`,
        departureReason: 'dismissed',
      });
      return;
    }

    const hadNext = Boolean(getNextUserFixture(prevSave));
    const hasNext = Boolean(getNextUserFixture(updated));
    if (hadNext && !hasNext) {
      const table = calculateStandings(updated.clubs, updated.fixtures);
      const rank = table.findIndex((r) => r.clubId === updated.userClubId) + 1;
      const cupFinal = updated.cupFixtures.find(
        (f) => f.competition === 'cup' && f.cupStage === 'Final' && f.played
      );
      const wonCup =
        cupFinal &&
        ((cupFinal.homeClubId === updated.userClubId &&
          ((cupFinal.homeGoals ?? 0) > (cupFinal.awayGoals ?? 0) ||
            (cupFinal.penaltyHome ?? 0) > (cupFinal.penaltyAway ?? 0))) ||
          (cupFinal.awayClubId === updated.userClubId &&
            ((cupFinal.awayGoals ?? 0) > (cupFinal.homeGoals ?? 0) ||
              (cupFinal.penaltyAway ?? 0) > (cupFinal.penaltyHome ?? 0))));

      const promoted=updated.world?.pyramidEnabled&&updated.world.userDivision!=='A'&&rank<=4;
      const continental=updated.careerMemory?.museum.some(m=>m.clubId===updated.userClubId&&m.year===updated.seasonYear&&m.won);
      if(updated.stories?.some(e=>e.kind==='roof'||e.kind==='airport'))return;
      if (rank === 1 || wonCup || continental || promoted) {
        enqueueEventCutscene(updated, clubSnap, 'season_celebration', {
          eventId: `celeb-${updated.seasonYear}-${clubSnap.id}`,
          achievement: rank===1||wonCup||continental?'title':'promotion',
        });
      } else if (updated.world?.pyramidEnabled&&updated.world.userDivision!=='C'&&rank >= updated.clubs.length - 3) {
        enqueueEventCutscene(updated, clubSnap, 'season_crisis', {
          eventId: `releg-${updated.seasonYear}-${clubSnap.id}`,
          crisisReason: 'relegation',
        });
      } else if (updated.boardConfidence < 35) {
        enqueueEventCutscene(updated, clubSnap, 'season_crisis', {
          eventId: `crisis-${updated.seasonYear}-${clubSnap.id}`,
          crisisReason: 'crisis',
        });
      }
    }
  };

  const processRound=async(task:Parameters<typeof runSeasonTaskWithAudit>[0])=>{if(busy.current)return;busy.current=true;setProcessing(true);setAuditWarning('');try{const prevMonth=task.save.currentDateIso.slice(0,7);const {save:updated,audit}=await runSeasonTaskWithAudit(task);commitSave(updated);if(updated.currentDateIso.slice(0,7)>prevMonth){await checkpoint(updated,`Início do mês ${updated.currentDateIso.slice(0,7)}`);}if(audit){try{await persistMatchAudit(audit);}catch{setAuditWarning('Rodada concluída. Não foi possível arquivar o log de sorteios neste dispositivo.');}}setLiveMatch(null);triggerPostRoundCutscene(task.save,updated,userClub);setSection('social');setSubTab(pending(updated).some(p=>p.session?.format==='post')?'coletivas':'feed');}catch(e){setSaveWarning(`Não foi possível concluir a rodada: ${e instanceof Error?e.message:String(e)}`);}finally{busy.current=false;setProcessing(false);}};
  const processingOverlay=processing?<div className="fixed inset-0 z-[100] bg-[#090d16]/95 flex flex-col gap-3 items-center justify-center" role="status"><div className="w-8 h-8 border-2 border-slate-600 border-t-emerald-400 rounded-full animate-spin"/><b>{advancing?'Avançando calendário…':'Processando rodada…'}</b><span className="text-xs text-slate-400">Calculando partidas, finanças e notícias.</span></div>:null;
  const sectionFallback = <div className="h-full w-full flex flex-col gap-2 items-center justify-center bg-[#090D16] text-slate-300 text-xs"><div className="w-6 h-6 border-2 border-slate-600 border-t-emerald-400 rounded-full animate-spin"/>Carregando tela…</div>;
  if (liveMatch) {
    const homeClub = activeSave.clubs.find((c) => c.id === liveMatch.homeClubId) ?? resolveContinentalClub(activeSave, liveMatch.homeClubId);
    const awayClub = activeSave.clubs.find((c) => c.id === liveMatch.awayClubId) ?? resolveContinentalClub(activeSave, liveMatch.awayClubId);
    if (!homeClub || !awayClub) {
      setLiveMatch(null);
      return null;
    }
    return <>
      <ErrorBoundary label="a partida ao vivo" onReset={() => setLiveMatch(null)}>
        <React.Suspense fallback={sectionFallback}>
          <LiveMatchView soundEnabled={activeSave.soundEnabled!==false} onScout={commitSave} save={activeSave} initialState={liveMatch} homeClub={homeClub} awayClub={awayClub} userClubId={userClub.id} seasonYear={activeSave.seasonYear} autoGoalReplay={activeSave.autoGoalReplay??true} onAutoGoalReplayChange={enabled=>commitSave({...activeSave,autoGoalReplay:enabled})} onSaveVariation={(st,applyNow)=>{const res=saveTacticalVariationFromMatch(activeSave,st,applyNow);commitSave(res.save);}} onFinishMatch={finalState=>{void processRound({save:activeSave,match:{...finalState,microSteps:[]}});}}/>
        </React.Suspense>
      </ErrorBoundary>
      {processingOverlay}
      {saveWarning&&<div role="alert" className="fixed bottom-1 right-1 z-[101] bg-rose-950 rounded p-2 text-xs">{saveWarning}</div>}
    </>;
  }

  const startLiveMatch = (source:GameSave) => {
    setPreMatch(null);
    if (!nextFixture) return;
    const home = source.clubs.find((c) => c.id === nextFixture.homeClubId) ?? resolveContinentalClub(source, nextFixture.homeClubId);
    const away = source.clubs.find((c) => c.id === nextFixture.awayClubId) ?? resolveContinentalClub(source, nextFixture.awayClubId);
    if (!home || !away) return;
    try {
      setLiveMatch(
        createLiveMatch(nextFixture,home,away,userMatchOptions(source,nextFixture))
      );
    } catch (e) {
      setSaveWarning(`Não foi possível iniciar a partida: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const advance = async (until: string, mode?: 'live'|'quick',approved?:GameSave) => {
    if (!nextFixture || busy.current) return;
    const source=approved??activeSave
    const items=atRisk(source,until<nextFixture.dateIso?until:nextFixture.dateIso)
    if(!approved&&items.length){
      setDeadline({items,proceed:next=>void advance(until,mode,next)})
      return
    }
    if (nextFixture.dateIso <= source.currentDateIso) {
      if (mode) {
        const prepared=beforeLegacyGame(source,nextFixture);
        if(prepared!==source)commitSave(prepared);
        setPreMatch(mode);
      }
      return;
    }
    busy.current = true;
    setProcessing(true);
    setAdvancing(true);
    try {
      const {save:advanced} = await runSeasonTaskWithAudit({save:source,until});
      const save=mode&&advanced.currentDateIso===nextFixture.dateIso?beforeLegacyGame(advanced,nextFixture):advanced;
      commitSave(save);
      if (save.currentDateIso.slice(0,7) !== source.currentDateIso.slice(0,7)) {
        await checkpoint(save, 'Virada do mês ' + save.currentDateIso.slice(0,7));
      }
      if (save.incomingBids?.some(b => b.expires === save.currentDateIso)) {
        setSection('transferencias');
        setSubTab('propostas');
      } else if (save.pauseForRequests !== false && save.playerMessages.some(m =>
        !m.resolved && !source.playerMessages.some(old => old.id === m.id))) {
        setSection('social');
        setSubTab('mensagens');
      } else if (mode && save.currentDateIso === nextFixture.dateIso && !save.needsEmergencyMeeting) {
        setPreMatch(mode);
      }
    } catch (e) {
      setSaveWarning('Não foi possível avançar o calendário. ' + String(e));
    } finally {
      busy.current = false;
      setProcessing(false);
      setAdvancing(false);
    }
  };
  const handleGoToMatch = () => { if(nextFixture) void advance(nextFixture.dateIso,'live'); };
  const handleQuickSimulateMatch = () => { if(nextFixture) void advance(nextFixture.dateIso,'quick'); };
  const confirmPreMatch = async (approved?:GameSave) => {
    if(!nextFixture||busy.current)return;
    const source=approved??activeSave
    const items=atRisk(source,nextFixture.dateIso,true)
    if(!approved&&items.length){
      setDeadline({items,proceed:next=>void confirmPreMatch(next)})
      return
    }
    const mode=preMatch;
    busy.current=true;
    setPreMatch(null);
    try {
      await Promise.race([
        checkpoint(source,`Antes de ${nextFixture.id}`),
        new Promise<void>(r=>setTimeout(r,2500)),
      ]);
    } catch {
      /* checkpoint opcional: não bloqueia o início da partida */
    } finally {
      busy.current=false;
    }
    if(mode==='live')startLiveMatch(source);
    else if(mode==='quick')void processRound({save:source,fixture:nextFixture});
  };

  const handleUpdateTactic = (tactic: TeamTactic) => {
    const next: GameSave = {
      ...activeSave,
      clubs: activeSave.clubs.map((c) => {
        if (c.id !== userClub.id) return c;
        const idx = c.activeTacticIndex ?? 0;
        const presets = c.savedTactics ? [...c.savedTactics] : [c.tactic];
        presets[idx] = tactic;
        return { ...c, tactic, savedTactics: presets };
      }),
    };
    commitSave(next);
  };

  const handleLineupPreset: LineupPresetHandler = (preset, action) => {
    const { club, message } = updateLineupPreset(userClub, preset, action, nextFixture?.competition ?? 'league');
    commitSave({ ...activeSave, clubs: activeSave.clubs.map(c => c.id === club.id ? club : c) });
    return message;
  };

  const handleShirtNumber = (playerId: string, number: number) => {
    const club = changeShirtNumber(userClub, playerId, number);
    commitSave({ ...activeSave, clubs: activeSave.clubs.map(c => c.id === club.id ? club : c) });
  };

  const handleSwitchTacticPreset = (presetIdx: number) => {
    const presets = userClub.savedTactics;
    const preset = presets?.[presetIdx];
    if (!preset) return;
    const nextTactic = mapTacticLineup(preset, userClub.tactic, userClub.players);
    commitSave({
      ...activeSave,
      clubs: activeSave.clubs.map(c => c.id === userClub.id
        ? { ...c, activeTacticIndex: presetIdx, tactic: nextTactic }
        : c),
    });
  };

  const handleUpdateMentoring = (groups: MentoringGroup[]) => {
    commitSave({ ...activeSave, mentoringGroups: groups });
  };

  const handleToggleFollow = (accountId: string) => {
    commitSave({
      ...activeSave,
      socialAccounts: activeSave.socialAccounts.map((a) =>
        a.id === accountId ? { ...a, following: !a.following } : a
      ),
    });
  };

  const handleCreatePost = (text: string) => {
    const newPost = {
      id: `user-post-${Date.now()}`,
      accountId: 'user-manager',
      dateLabel: 'Agora',
      body: text,
      hashtags: [`#${userClub.shortName}`],
      likes: 124,
      reposts: 18,
      replies: 9,
    };
    commitSave({
      ...activeSave,
      socialPosts: [newPost, ...activeSave.socialPosts],
    });
  };

  const handleRespondPlayerMessage = (
    msgId: string,
    promise: NonNullable<PlayerInboxMessage['chosenPromise']>
  ) => {
    const next = structuredClone(activeSave);
    const msg = next.playerMessages.find((m) => m.id === msgId);
    const club = next.clubs.find((c) => c.id === next.userClubId);
    if (!msg || !club || msg.resolved) return;

    msg.resolved = true;
    msg.chosenPromise = promise;

    const player = club.players.find((p) => p.id === msg.playerId);
    if (player) {
      if (promise === 'refused') {
        player.intimacy = Math.max(5, (player.intimacy ?? 70) - (msg.kind === 'rest_or_leave' ? 8 : 6));
        player.morale = Math.max(25, player.morale - 4);
      } else if (promise === 'list_transfer') {
        player.transferListed=true;
        player.intimacy = Math.max(5, (player.intimacy ?? 70) - 10);
        next.socialPosts.unshift({
          id: `post-list-${Date.now()}`,
          accountId: 'acc-lancetotal',
          dateLabel: `Rodada ${next.currentRound}`,
          headline: `MERCADO: ${player.name} é colocado à disposição para negócio no ${club.shortName}`,
          body: `O jogador está disponível para negociação na aba Clube › Mercado.`,
          hashtags: [`#${club.shortName}`, '#MercadoDaBola'],
          likes: 780,
          reposts: 120,
          replies: 84,
        });
      }
    }

    commitSave(next);
  };

  const handleAnswerPress = (pressId: string, tone: PressTone, rude=false) => {
    const { nextSave, post } = resolvePressConferenceAnswer(activeSave, pressId, tone, rude);
    if(post && activeSave.cutsceneMode!=='desligadas') nextSave.cutsceneSeen={...nextSave.cutsceneSeen,press_arrival:(nextSave.cutsceneSeen?.press_arrival??0)+1};
    commitSave(nextSave);
  };

  const handleCompleteBoardMeeting = (result: BoardMeetingResult) => {
    const next = structuredClone(activeSave);
    const club = next.clubs.find((c) => c.id === next.userClubId)!;
    next.needsBoardMeeting = false;
    if(boardCutsceneConfig) next.cutsceneSeen={...next.cutsceneSeen,board_arrival:(next.cutsceneSeen?.board_arrival??0)+1};

    if (result.firedOnRenewal) {
      next.boardProbation = null;
      next.emergencyChallenge = null;
      next.firedFromClubName = club.name;
      next.pendingClubOffers = generateClubOffers(next, 'rebuild');
      next.socialPosts.unshift({
        id: `post-board-fire-${Date.now()}`,
        accountId: 'acc-globobola',
        dateLabel: `Temporada ${next.seasonYear}`,
        headline: `ROMPIMENTO NA RENOVAÇÃO! ${club.name} demite ${next.managerName} após atrito com ${club.presidentName}!`,
        body: `Sem clima após terminar a temporada anterior em baixa e bater de frente na reunião de metas, o técnico deixou o comando do ${club.shortName} e avalia propostas no mercado.`,
        hashtags: [`#${club.shortName}`, '#Demissão', '#Bastidores'],
        likes: 4320,
        reposts: 1120,
        replies: 640,
        isBreaking: true,
      });
      commitSave(next);
      enqueueEventCutscene(next, club, 'coach_dismissal', {
        eventId: `fire-renew-${next.seasonYear}-${club.id}`,
        departureReason: 'dismissed',
      });
      return;
    }

    next.seasonObjective = result.objective;
    next.boardConfidence = Math.max(20, Math.min(100, next.boardConfidence + result.boardConfidenceDelta));
    next.fanConfidence = Math.max(15, Math.min(100, next.fanConfidence + result.fanConfidenceDelta));

    if (result.moraleDelta !== 0) {
      for (const p of club.players) {
        p.morale = Math.max(25, Math.min(99, p.morale + result.moraleDelta));
      }
    }

    if (result.budgetDeltaM !== 0) {
      club.budgetMillions = Math.max(2, Number((club.budgetMillions + result.budgetDeltaM).toFixed(2)));
      next.financeHistory.unshift({
        id: `fin-board-${Date.now()}`,
        round: next.currentRound,
        label:
          result.budgetDeltaM > 0
            ? 'Aporte extra negociado com a Diretoria'
            : result.ruptureTriggered
            ? 'Corte punitivo no orçamento (Atrito na reunião)'
            : 'Redução de caixa por alívio na meta da liga',
        amountM: result.budgetDeltaM,
        category: result.budgetDeltaM > 0 ? 'premio' : 'manutencao',
      });
    }

    if (result.activateProbation) {
      next.boardProbation = {
        active: true,
        matchesTotal: 5,
        matchesPlayed: 0,
        pointsEarned: 0,
        targetPoints: 8,
        facilitiesFrozen: true,
      };
      next.socialPosts.unshift({
        id: `post-board-rupture-${Date.now()}`,
        accountId: 'acc-lancetotal',
        dateLabel: `Temporada ${next.seasonYear}`,
        headline: `CLIMA TENSO NA POSSE! ${next.managerName} bate de frente com ${club.presidentName} no ${club.shortName}!`,
        body: `Vazamento nos bastidores: após estourar a paciência do presidente na reunião de metas, o clube cortou R$ ${Math.abs(
          result.budgetDeltaM
        )}M do caixa e congelou obras por 5 rodadas (Período de Provação). Torcida desconfiada (-8%) e elenco apreensivo (-4 moral).`,
        hashtags: [`#${club.shortName}`, '#ClimaTenso', '#Bastidores'],
        likes: 3890,
        reposts: 940,
        replies: 525,
        isBreaking: true,
      });
    } else {
      next.boardProbation = null;
      next.socialPosts.unshift({
        id: `post-board-${Date.now()}`,
        accountId: 'acc-globobola',
        dateLabel: `Temporada ${next.seasonYear}`,
        headline: `ACORDO FECHADO: ${next.managerName} e diretoria do ${club.shortName} definem meta "${result.objective.label}"`,
        body: `Após reunião na Sala da Presidência com ${club.presidentName}, o clube entra em campo com R$ ${club.budgetMillions}M em caixa para a temporada.`,
        hashtags: [`#${club.shortName}`, '#Planejamento'],
        likes: 1490,
        reposts: 215,
        replies: 118,
      });
    }
    commitSave(next);
    enqueueEventCutscene(next, club, 'board_departure', {
      eventId: `board-dep-${next.seasonYear}-${club.id}`,
      meetingOutcome: result.activateProbation || result.ruptureTriggered ? 'tension' : 'agreement',
    });
  };

  const handleAcceptEmergencyChallenge = (challenge: EmergencyChallenge) => {
    const next = structuredClone(activeSave);
    next.emergencyChallenge = challenge;
    if(next.newsroom?.attendance?.ultimatum)next.newsroom.attendance.ultimatum.meeting=false;
    next.lastEmergency={clubId:next.userClubId,year:next.seasonYear,round:next.currentRound};
    next.needsEmergencyMeeting = false;
    if(supportersCutsceneConfig) next.cutsceneSeen={...next.cutsceneSeen,supporters_meeting:(next.cutsceneSeen?.supporters_meeting??0)+1};
    next.socialPosts.unshift({
      id: `post-emerg-${Date.now()}`,
      accountId: 'acc-torcida',
      dateLabel: `Rodada ${next.currentRound}`,
      headline: `ULTIMATO NO ${userClub.shortName}! ${next.managerName} aceita meta de 6 pontos em 3 jogos!`,
      body: `Em cobrança ${challenge.source==='Torcida Organizada'?'no centro de treinamento':'da diretoria'}, o treinador assumiu a meta de recuperação! 🔥`,
      hashtags: [`#${userClub.shortName}`, '#Cobrança'],
      likes: 3650,
      reposts: 840,
      replies: 510,
      isBreaking: true,
    });
    commitSave(next);
  };

  const handleResignClub = () => {
    const next = structuredClone(activeSave);
    next.needsEmergencyMeeting = false;
    if(supportersCutsceneConfig) next.cutsceneSeen={...next.cutsceneSeen,supporters_meeting:(next.cutsceneSeen?.supporters_meeting??0)+1};
    next.emergencyChallenge = null;
    next.voluntaryExit=true;
    next.firedFromClubName = userClub.name;
    next.pendingClubOffers = generateClubOffers(next, 'rebuild');
    commitSave(next);
    enqueueEventCutscene(next, userClub, 'coach_dismissal', {
      eventId: `resign-${next.seasonYear}-${next.currentRound}-${userClub.id}`,
      departureReason: 'contract_end',
    });
  };

  const handleAcceptClubOffer = (newClubId: string) => {
    const bringAssistant = window.confirm('Deseja levar seu Auxiliar Técnico atual para o novo clube (há multa de liberação; facilita a adaptação tática)? Clique em Cancelar para manter a comissão local.');
    const { save: transitioned, assistantFeeM } = transitionManagerToClub(activeSave, newClubId, { bringAssistant });
    const next = structuredClone(transitioned);
    const newClub = next.clubs.find((c) => c.id === newClubId);
    if (!newClub) return;

    const power = getBargainingPower(next.managerLevel);
    next.userClubId = newClub.id;
    next.managerAvatar = { ...next.managerAvatar, accentColor: newClub.primaryColor };
    newClub.manager = {
      id: 'mgr-user',
      name: next.managerName,
      nationality: next.managerNationality,
      stars: power.stars,
      style: 'Equilibrado',
      preferredFormation: newClub.tactic.formation,
      adaptability: power.stars * 4,
      avatar: next.managerAvatar,
    };
    next.seasonObjective = getDefaultSeasonObjective(newClub);
    next.boardConfidence = 74;
    next.fanConfidence = 72;
    next.firedFromClubName = null;
    next.pendingClubOffers = [];
    next.emergencyChallenge = null;
    next.boardProbation = null;
    next.needsEmergencyMeeting = false;
    next.needsBoardMeeting = true;
    next.playerMessages = [];
    delete next.pendingPlayerRequest;
    delete next.incomingBids;
    delete next.trip;
    delete next.stories;
    next.socialPosts.unshift({
      id: `post-move-${Date.now()}`,
      accountId: 'acc-globobola',
      dateLabel: `Rodada ${next.currentRound}`,
      headline: `OFICIAL! ${next.managerName} é o novo técnico do ${newClub.name}!`,
      body: `O treinador assumiu o comando imediatamente${assistantFeeM > 0 ? ` trazendo seu auxiliar (custo R$ ${assistantFeeM}M)` : ' mantendo a comissão técnica local'} e já se reúne com ${newClub.presidentName}.`,
      hashtags: [`#${newClub.shortName}`, '#NovoTécnico'],
      likes: 4120,
      reposts: 980,
      replies: 410,
      isBreaking: true,
    });

    setShowOffersModal(false);
    schedulePress(next,getNextUserFixture(next));
    commitSave(next);
    setBoardCutsceneDoneKey(null);
    setUltrasCutsceneDoneKey(null);
    enqueueEventCutscene(next, newClub, 'club_presentation', {
      eventId: `present-${newClub.id}-${next.seasonYear}-${next.currentRound}`,
    });
    setSection('inicio');
    setSubTab('visao');
  };

  const handleBreak = (approved?:GameSave) => {
    const source=approved??activeSave
    const items=atRisk(source,[addDays(source.currentDateIso,7),source.seasonYear+'-12-31'].sort()[0])
    if(!approved&&items.length){
      setDeadline({items,proceed:handleBreak})
      return
    }
    const next=advanceBreak(source)
    commitSave(next)
    if(next.incomingBids?.length)handleNavigate('clube','mercado')
  }

  const handleStartNextSeason = async (approved?:GameSave) => {
    const source=approved??activeSave
    const items=atRisk(source,'',false,true)
    if(!approved&&items.length){
      setDeadline({items,proceed:next=>void handleStartNextSeason(next)})
      return
    }
    if(source.incomingBids?.length&&!window.confirm('Ao virar a temporada, as propostas sem resposta expiram. Continuar?'))return;
    if(busy.current)return;busy.current=true;try{await checkpoint(source,'Antes da nova temporada');}finally{busy.current=false;}
    const next = startNextSeason(source);
    commitSave(next);
    setSection('inicio');
    setSubTab('visao');
  };

  const approveDeadline=(delegate:boolean)=>{
    if(!warning)return
    setDeadline(null)
    const source=delegate?warning.items.reduce((s,p)=>skipPress(s,p.id,true),activeSave):activeSave
    if(delegate){
      commitSave(source)
      if(source.needsEmergencyMeeting){setPreMatch(null);return}
    }
    warning.proceed(source)
  }
  const currentNav = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];

  return (
    <div className="career-safe-shell h-full w-full bg-[#090D16] text-slate-100 flex overflow-hidden">
      {warning&&<Deadline save={activeSave} items={warning.items} onBack={()=>setDeadline(null)}
        onAttend={()=>{setDeadline(null);setPreMatch(null);handleNavigate('social','coletivas')}}
        onSkip={()=>approveDeadline(false)} onDelegate={()=>approveDeadline(true)}/>}
      {activeSave.newsroom?.attendance?.ultimatum?.meeting&&!activeSave.needsEmergencyMeeting&&!activeSave.needsBoardMeeting&&!activeCutscene&&!activeSave.firedFromClubName&&
        <PresidentNotice save={activeSave} onAccept={()=>{
          const copy=structuredClone(activeSave)
          copy.newsroom!.attendance!.ultimatum!.meeting=false
          commitSave(copy)
        }}/>}
      {!activeCutscene && !activeSave.needsBoardMeeting && !activeSave.needsEmergencyMeeting &&
        (activeSave.stories?.length || (activeSave.trip && !activeSave.trip.hotel)) ?
        <CareerScenes key={activeSave.stories?.[0]?.id??'booking'} save={activeSave} club={userClub} commit={commitSave}/> : null}
      {preMatch&&nextFixture&&!activeSave.stories?.length&&!activeCutscene&&!activeSave.needsBoardMeeting&&!activeSave.needsEmergencyMeeting&&(()=>{
        const rivalId = nextFixture.homeClubId===userClub.id?nextFixture.awayClubId:nextFixture.homeClubId;
        const rival=activeSave.clubs.find(c=>c.id===rivalId) ?? resolveContinentalClub(activeSave, rivalId) ?? undefined;
        const host=nextFixture.homeClubId===userClub.id?userClub:rival;
        const dossier = rival ? buildOpponentDossier(activeSave, userClub, rival, nextFixture) : null;
        const prepared = preparedClub(userClub, nextFixture.dateIso);
        const travel = rival && nextFixture.awayClubId === userClub.id ? (userClub.flight===nextFixture.id?1:travelLoad(userClub,rival)) : 0;
        const starters=prepared.tactic.slots.map(slot=>({slot,player:prepared.players.find(p=>p.id===slot.playerId)}));
        const unavailable=starters.filter(({player})=>!player||!canBeSelected(player)||suspended(player,nextFixture.competition));
        const tired=starters.filter(({player})=>player&&player.stamina-travel<65).length;
        return <div className="prematch-overlay" role="dialog" aria-modal="true" aria-label="Preparação da partida"><section className="prematch-card">
          <header><div><small>{nextFixture.competition==='continental'?(nextFixture.continentalTier==='sul_americana'?'SUL-CONTINENTAL':'LIBERTADORES CONTINENTAL'):'PREPARAÇÃO DA PARTIDA'}</small><h2>{userClub.shortName} × {rival?.shortName??'Adversário'}</h2><p>{nextFixture.homeClubId===userClub.id?'Em casa':'Fora de casa'} · {formatBrDate(nextFixture.dateIso)}</p></div><button onClick={()=>setPreMatch(null)}>Fechar</button></header>
          <div className="prematch-scroll">
          {pending(activeSave).some(p=>p.fixtureId===nextFixture.id)&&<button className="text-teal-200 font-bold px-2 py-1.5 border border-teal-800 rounded text-xs" onClick={()=>{setPreMatch(null);handleNavigate('social','coletivas')}}>Coletiva disponível · Ir à sala de imprensa →</button>}
          <div className="prematch-mode"><strong>{preMatch==='live'?'Acompanhar ao vivo':'Simular sem assistir'}</strong><p>{preMatch==='live'?'Você poderá pausar, mudar a tática e fazer substituições durante o jogo.':'A partida será calculada com a tática e escalação atuais, sem acompanhamento ou alterações manuais durante o jogo.'}</p><div className="prematch-mode-options"><button aria-pressed={preMatch==='live'} onClick={()=>setPreMatch('live')}>Ao vivo</button><button aria-pressed={preMatch==='quick'} onClick={()=>setPreMatch('quick')}>Simulação rápida</button></div></div>
          <div className="prematch-summary"><span>Formação <b>{userClub.tactic.formation}</b></span><span>Postura <b>{userClub.tactic.mentality.replaceAll('_',' ')}</b></span><span>Familiaridade <b>{Math.round(userClub.tactic.familiarity)}%</b></span></div>
          {dossier && <div className="rounded border border-slate-700 bg-[#0B111E] p-2 text-xs space-y-1">
            <div className="flex items-center justify-between"><b className="text-sky-300">Dossiê Rival · Confiança {dossier.confidencePct}%</b><span className="text-slate-400">Obs: {dossier.observedMatches}j</span></div>
            {dossier.observed[0] && <p className="text-slate-200">✓ {dossier.observed[0]}</p>}
            {dossier.hypotheses[0] && <p className="text-slate-400">? {dossier.hypotheses[0]}</p>}
            {dossier.rivalLearnedOurPattern.detected && <p className="text-amber-300 font-bold">⚠️ {dossier.rivalLearnedOurPattern.explanation}</p>}
            <label className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800"><span>Ensaio tático da semana</span><select className="bg-slate-900 rounded px-2 py-1 text-white" value={userClub.matchPrepDrill ?? 'nenhum'} onChange={e => commitSave({ ...activeSave, clubs: activeSave.clubs.map(c => c.id === userClub.id ? { ...c, matchPrepDrill: e.target.value as MatchPrepDrill } : c) })}>{(Object.keys(MATCH_PREP_DRILLS) as MatchPrepDrill[]).map(k => <option key={k} value={k}>{MATCH_PREP_DRILLS[k].shortLabel}{k === dossier.rivalLearnedOurPattern.recommendedDrill ? ' ★' : ''}</option>)}</select></label>
          </div>}
          {unavailable.length>0&&<p className="prematch-warning">Indisponíveis — {unavailable.map(({slot,player})=>slot.label+' · '+(player?.name??'Vaga livre')).join(', ')}. A troca vale apenas para esta partida.</p>}{tired>0&&<p className="prematch-warning">{tired} titular(es) com condição abaixo de 65%. Considere poupar esses atletas.</p>}
          {importantFixture(activeSave,nextFixture)&&<div className="rounded border border-amber-700 p-2 text-xs"><b>Mensagem de {userClub.presidentName}: partida importante</b><p>Prometer bônus é opcional. Só será pago se vencer ou avançar.</p><div className="flex flex-wrap gap-1">{bonusOptions(activeSave).map((amount,i)=><button key={i} className={`rounded px-2 py-1 ${((activeSave.bonuses?.[nextFixture.id]??0)===amount)?'bg-emerald-700':'bg-slate-800'}`} onClick={()=>commitSave({...activeSave,bonuses:{...activeSave.bonuses,[nextFixture.id]:amount}})}>{['Sem bônus','Baixo','Médio','Alto'][i]} · R$ {amount} mi</button>)}</div></div>}
          {nextFixture.homeClubId===userClub.id&&commerce(userClub).presets.length>0&&<div className="rounded border border-slate-700 bg-[#0B111E] p-2 text-xs flex flex-wrap items-center gap-1.5"><b className="text-emerald-300">Bilheteria (Preços salvos):</b>{commerce(userClub).presets.map(pr=><button key={pr.name} type="button" className="rounded bg-slate-800 hover:bg-emerald-700 px-2 py-0.5 text-[11px]" onClick={()=>{const next=structuredClone(activeSave);const c=next.clubs.find(x=>x.id===userClub.id)!;c.commerce={...commerce(c),prices:structuredClone(pr.prices)};commitSave(next);}}>{pr.name}</button>)}</div>}
          {rival && <div className="prematch-summary">
            <span>Último esquema conhecido <b>{rival.tactic.formation}</b></span>
            <span>Estilo <b>{rival.manager.style}</b></span>
            <span>Desfalques previstos <b>{preparedClub(rival,nextFixture.dateIso).players.filter(p=>!canBeSelected(p)||suspended(p,nextFixture.competition)).length}</b></span>
          </div>}
          {userClub.delegation?.rotation===nextFixture.id&&userClub.delegation.report?.map((line,i)=><p key={i} className="prematch-warning">Auxiliar · {line}</p>)}
          {userClub.delegation?.rotation===nextFixture.id&&userClub.delegation.report?.some(line=>line.includes('sem substituto'))&&<div className="flex gap-2 flex-wrap text-xs">
            <button className="rounded bg-slate-700 px-2 py-2" onClick={()=>{setPreMatch(null);handleNavigate('taticas','campinho')}}>Improvisar na prancheta</button>
            {(['youthSub20','youthSub18'] as const).map(k=><button key={k} className="rounded bg-slate-700 px-2 py-2" onClick={()=>{setPreMatch(null);handleNavigate('plantel',k)}}>Consultar {k==='youthSub20'?'Sub-20':'Sub-18'}</button>)}
          </div>}
          {userClub.players.filter(p=>p.minutesDeal?.club===userClub.id&&!p.minutesDeal.outcome).map(p=><p className="prematch-warning" key={p.id}>{p.name} · faltam {p.minutesDeal!.target-p.minutesDeal!.earned} min em {p.minutesDeal!.remaining} jogos elegíveis</p>)}
          {host&&<MatchForecast fixture={nextFixture} host={host} active={userClub.rainPlan===nextFixture.id}
            onChange={()=>commitSave({...activeSave,clubs:activeSave.clubs.map(c=>c.id!==userClub.id?c:
              {...c,rainPlan:c.rainPlan===nextFixture.id?undefined:nextFixture.id})})}/>}
          {userClub.sleepLoss?.date===nextFixture.dateIso&&<p className="prematch-warning">Madrugada no hotel · −3 de energia já considerados para {prepared.players.filter(p=>userClub.sleepLoss?.ids.includes(p.id)).map(p=>p.name).join(', ')}.</p>}
          <ClubPreparation club={userClub} fixture={nextFixture} opponent={rival} compact/>
          {activeSave.playerMessages.filter(m=>m.chosenPromise==='play_next'||m.chosenPromise==='rest_next').map(m=>
            <p className="prematch-warning" key={m.id}>Promessa a {m.playerName} · {m.chosenPromise==='play_next'?'começar como titular':'começar no banco'} · {promiseStatus(prepared,nextFixture,m.playerId,m.chosenPromise==='play_next')}.</p>)}
          <h3>Escalação atual</h3><LineupPresetBar active={userClub.activeLineupPreset} onChange={handleLineupPreset}/><div className="prematch-lineup">{starters.map(({slot,player},i)=><div key={i}><small>{slot.label}</small><span>{player ? `#${player.shirtNumber ?? '—'} ${player.name}` : 'Sem atleta'}</span><b>{player?player.injuryDays>0?'Lesionado':!canBeSelected(player)?'Poupado':suspended(player,nextFixture.competition)?'Suspenso':`${Math.round(player.stamina-travel)}%`:'—'}</b></div>)}</div></div>
          <footer><button onClick={()=>{setPreMatch(null);handleNavigate('taticas','campinho');}}>Revisar escalação</button><button className="prematch-primary" onClick={()=>void confirmPreMatch()}>{unavailable.length?'Substituir só neste jogo e iniciar':preMatch==='live'?'Iniciar partida ao vivo':'Confirmar simulação'}</button></footer>
        </section></div>;
      })()}

      {/* CUTSCENE DE EVENTO (Apresentação, Pós-Reunião, Demissão, Título, Crise) */}
      {activeCutscene && (
        <CutsceneStage filmOptions={activeSave.filmOptions} venue={sceneVenue}
          config={activeCutscene.config}
          coachAvatar={activeSave.managerAvatar}
          coachName={activeSave.managerName}
          presidentAvatar={activeCutscene.clubSnapshot.presidentAvatar}
          presidentName={activeCutscene.clubSnapshot.presidentName}
          brand={clubToBrandInfo(activeCutscene.clubSnapshot)}
          soundEnabled={activeSave.soundEnabled ?? true}
          onToggleSound={() => commitSave({ ...activeSave, soundEnabled: !(activeSave.soundEnabled ?? true) })}
          onDone={() => {
            const doneId = activeCutscene.config.id;
            setActiveCutscene(null);
            const seen = activeSave.cutsceneSeen ?? {};
            commitSave({
              ...activeSave,
              cutsceneSeen: { ...seen, [doneId]: (seen[doneId] ?? 0) + 1 },
            });
          }}
        />
      )}

      {!activeCutscene && activeSave.needsBoardMeeting && (
        <BoardMeetingModal key={`${activeSave.seasonYear}:${userClub.id}`} save={activeSave} userClub={userClub} scene={boardCutsceneConfig} onToggleSound={()=>commitSave({...activeSave,soundEnabled:!(activeSave.soundEnabled??true)})} onComplete={handleCompleteBoardMeeting}/>
      )}
      {!activeCutscene && !activeSave.needsBoardMeeting && activeSave.needsEmergencyMeeting && (
        <EmergencyMeetingModal key={`${activeSave.seasonYear}:${activeSave.currentRound}:${userClub.id}`} save={activeSave} userClub={userClub} scene={supportersCutsceneConfig} onToggleSound={()=>commitSave({...activeSave,soundEnabled:!(activeSave.soundEnabled??true)})} onAcceptChallenge={handleAcceptEmergencyChallenge} onResign={handleResignClub}/>
      )}

      {!activeCutscene &&
        !activeSave.needsBoardMeeting &&
        !activeSave.needsEmergencyMeeting &&
        (Boolean(activeSave.firedFromClubName) || showOffersModal) &&
        activeSave.pendingClubOffers.length > 0 && (
          <ClubOffersModal
            save={activeSave}
            offers={activeSave.pendingClubOffers}
            firedFrom={activeSave.firedFromClubName}
            onAcceptOffer={handleAcceptClubOffer}
            onDismiss={activeSave.firedFromClubName ? undefined : () => setShowOffersModal(false)}
          />
        )}

      {/* Navegação da carreira */}
      <aside className="w-[152px] min-h-0 overflow-y-auto bg-[#0D1422] border-r border-slate-800/90 flex flex-col justify-between shrink-0">
        <div>
          <div
            className="p-2 border-b border-slate-800/90 flex flex-col items-center text-center gap-0.5"
            style={{
              background: `linear-gradient(180deg, ${userClub.primaryColor}33 0%, transparent 100%)`,
            }}
          >
            <ClubBadge club={userClub} size={32} />
            <div className="text-[10.5px] font-black text-white leading-tight truncate w-full">
              {userClub.name}
            </div>
            <div className="text-[9.5px] font-bold text-emerald-400 whitespace-nowrap">
              {userRank}º • R$ {userClub.budgetMillions}M
            </div>
          </div>

          <nav className="p-1.5 space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === section;
              const count = item.id === 'social' ? unreadSocialCount : item.id === 'transferencias' ? activeSave.incomingBids?.length : 0;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full px-1.5 py-1.5 rounded-lg text-left text-[11px] font-bold flex items-center justify-between gap-1.5 cursor-pointer transition ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {!!count && (
                    <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black shrink-0">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-1.5 border-t border-slate-800/80 space-y-1.5">
          {/* CENA 8: Micro-vinheta discreta no canto da barra lateral (inatividade >= 15s, sem áudio) */}
          <div className="px-1">
            <AmbientVignette
              avatar={activeSave.managerAvatar}
              brand={clubToBrandInfo(userClub)}
              coachName={activeSave.managerName}
              mode={activeSave.cutsceneMode ?? 'completas'}
              blocked={Boolean(
                liveMatch ||
                  activeCutscene ||
                  boardCutsceneConfig ||
                  supportersCutsceneConfig ||
                  activeSave.needsBoardMeeting ||
                  activeSave.needsEmergencyMeeting ||
                  showOffersModal ||
                  activeSave.firedFromClubName
              )}
              negativeMood={activeSave.boardConfidence < 45 || activeSave.fanConfidence < 45}
            />
          </div>
          <button
            onClick={() => setActiveSave(null)}
            className="w-full px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-slate-400 hover:text-white hover:bg-slate-800/70 flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            Menu Inicial
          </button>
        </div>
      </aside>

      {saveWarning&&<div className="fixed bottom-2 right-2 z-[100] max-w-sm bg-rose-950 border border-rose-500 rounded px-3 py-2 text-xs" role="alert">{saveWarning}</div>}
      {auditWarning&&<div role="alert" className="fixed bottom-12 right-2 z-[99] max-w-sm bg-amber-950 border border-amber-500 rounded p-2 text-xs">{auditWarning} <button className="underline" onClick={()=>setAuditWarning('')}>Fechar</button></div>}
      {processingOverlay}
      {/* ÁREA PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="career-top h-11 px-3 bg-[#0F172A] border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="min-w-0">
              <div className="text-xs font-black uppercase tracking-wide text-white leading-none truncate">
                {currentNav.label}
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                {activeSave.managerName} • {userClub.shortName} ({userRank}º) • Dir {activeSave.boardConfidence}% • Torc{' '}
                {activeSave.fanConfidence}%
              </div>
            </div>
          </div>

          <div className="relative w-28 min-[1000px]:w-44 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar jogador ou clube..."
              className="w-full bg-[#090D16] border border-slate-700/80 rounded-lg pl-8 pr-2.5 py-1 text-[11px] text-white focus:outline-none focus:border-emerald-500"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-[#111929] border border-slate-700 rounded-lg shadow-2xl z-50 overflow-hidden">
                {searchResults.map((res, i) => (
                  <button
                    key={i}
                    onClick={res.action}
                    className="w-full text-left px-3 py-1.5 hover:bg-slate-800 border-b border-slate-800/70 last:border-0 cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-white">{res.label}</div>
                    <div className="text-[9px] text-slate-400">{res.sub}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right leading-tight">
              <div className="text-[10px] font-bold text-slate-400 uppercase">
                {nextFixture?.competition === 'cup' ? `Copa • ${nextFixture.cupStage}` : nextFixture?.competition === 'continental' ? `${nextFixture.continentalTier === 'sul_americana' ? 'Sul-Cont.' : 'Libertadores'} • ${nextFixture.continentalStage}` : `Série ${userClub.division ?? 'A'} • Rod ${activeSave.currentRound}`}
              </div>
              <div className="text-xs font-extrabold text-white">{formatBrDate(activeSave.currentDateIso)}</div>
            </div>
            <button type="button" disabled={processing} onClick={() => manualSave(activeSave)}
              aria-label="Salvar carreira agora" title="Salvar carreira agora"
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 disabled:opacity-40 ${manualSaveStatus === 'ok' ? 'border-emerald-400 text-emerald-300' : manualSaveStatus === 'error' ? 'border-rose-400 text-rose-300' : 'border-slate-600 text-slate-100 bg-slate-800'}`}>
              {manualSaveStatus === 'ok' ? <Check size={14}/> : <Save size={14}/>}
              <span aria-live="polite">{manualSaveStatus === 'ok' ? 'Salvo!' : manualSaveStatus === 'error' ? 'Erro' : 'Salvar'}</span>
            </button>
            <button
              onClick={handleQuickSimulateMatch}
              disabled={!nextFixture}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 border border-amber-500/40 text-amber-300 font-black text-xs uppercase flex items-center gap-1 cursor-pointer transition"
              title="Simular rodada instantaneamente"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              Simular
            </button>
            <button
              onClick={handleGoToMatch}
              disabled={!nextFixture}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs uppercase tracking-wide flex items-center gap-1.5 shadow-md shadow-emerald-950/60 cursor-pointer transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {nextFixture ? (activeSave.currentDateIso < nextFixture.dateIso ? 'Avançar' : 'Preparar jogo') : 'Fim'}
            </button>
          </div>
        </header>

        <div className="h-9 px-3.5 bg-[#0C1321] border-b border-slate-800/90 flex items-center gap-1.5 shrink-0 overflow-x-auto">
          {currentNav.subTabs.map((tab) => {
            const active = tab.id === subTab;
            const badge =
              tab.id === 'propostas' ? activeSave.incomingBids?.length ?? 0 : section === 'social' && tab.id === 'mensagens'
                ? activeSave.mailbox?.filter(m=>!m.read).length ?? 0
                : section === 'social' && tab.id === 'coletivas'
                ? pending(activeSave).length
                : 0;
            return (
              <button
                key={tab.id}
                onClick={() => {setMarketQuery('');setSubTab(tab.id);}}
                className={`px-3 py-1 rounded-md text-[11px] font-bold transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-300 border-b-2 border-emerald-400'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                }`}
              >
                {tab.label}
                {badge > 0 && (
                  <span className="px-1.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <main className="flex-1 min-h-0 min-w-0 p-2.5 overflow-hidden">
          <ErrorBoundary key={`${section}:${subTab}`} label={`a aba ${NAV_ITEMS.find(n => n.id === section)?.label ?? section}`} onReset={() => { setSection('inicio'); setSubTab('painel'); }}>
          <React.Suspense fallback={sectionFallback}>
          {((section==='inicio'&&subTab==='bastidores')||(section==='social'&&subTab==='jornal'))&&<LifeView key={subTab} save={activeSave} update={commitSave} openPaper={subTab==='jornal'}/>}
          {section === 'inicio' && subTab!=='bastidores' && (
            <DashboardView
              save={activeSave}
              userClub={userClub}
              subTab={subTab}
              nextFixture={nextFixture}
              onAdvance={advance} onUpdate={commitSave} onBreak={()=>handleBreak()}
              onGoToMatch={handleGoToMatch}
              onQuickSimulateMatch={handleQuickSimulateMatch}
              onNavigate={handleNavigate}
              onStartNextSeason={()=>void handleStartNextSeason()}
              onOpenClubOffers={() => setShowOffersModal(true)}
            />
          )}
          {section === 'social' && subTab!=='jornal' && (
            <SocialInboxView
              save={activeSave}
              userClub={userClub}
              subTab={subTab}
              onToggleFollow={handleToggleFollow}
              onCreatePost={handleCreatePost}
              onNavigate={handleNavigate}
              onRespondPlayerMessage={handleRespondPlayerMessage}
              onAnswerPress={handleAnswerPress}
              onUpdateSave={commitSave}
            />
          )}
          {section==='orcamentos'&&<FinancePhase2View key={subTab} tab={subTab} save={activeSave} club={userClub} onUpdate={commitSave}/>}
          {(section === 'clube'||section === 'transferencias') && (
            <ClubView key={marketQuery} initialQuery={subTab==='mercado'?marketQuery:''}
              save={activeSave}
              userClub={userClub}
              subTab={subTab}
              isNextMatchDerby={Boolean(nextFixture?.isDerby)}
              onUpdateSave={commitSave}
            />
          )}
          {section === 'plantel' && (
            <SquadView
              save={activeSave}
              club={userClub}
              subTab={subTab}
              onPromote={(id,principal)=>{
                const next=structuredClone(activeSave);
                const c=next.clubs.find(x=>x.id===userClub.id)!;
                const source=subTab==='youthSub18'?c.youthSub18:c.youthSub20;
                const index=source?.findIndex(p=>p.id===id)??-1;
                if(!source || index<0 || (principal && !hasRoom(next,c)))return;
                const [p]=source.splice(index,1);
                if(principal){
                  p.promotedAtClub=c.id;
                  c.players.push(p);
                  ensureClubShirtNumbers(c);
                  recordYouthPromotion(next, p.name);
                  if(p.academyCohortYear){
                    const coh=next.academyCohorts?.find(x=>x.clubId===c.id&&x.cohortYear===p.academyCohortYear);
                    if(coh)coh.promotedCount+=1;
                  }
                }else {
                  (c.youthSub20??=[]).push(p);
                  ensureClubShirtNumbers({players:c.youthSub20});
                }
                commitSave(next);
              }}
              onUpdateMentoring={handleUpdateMentoring}
              onUpdateSave={commitSave}
              onMedicalPlan={(id, plan) => {
                const next = structuredClone(activeSave), club = next.clubs.find(c => c.id === userClub.id);
                const p = club?.players.find(player => player.id === id);
                if (p?.medical) { p.medical.plan = plan; commitSave(next); }
              }}
              onShirtNumber={handleShirtNumber}
            />
          )}
          {section === 'taticas' && (
            <TacticsView
              opponent={markingOpponent}
              club={userClub}
              competition={nextFixture?.competition}
              subTab={subTab}
              onUpdateTactic={handleUpdateTactic}
              onSwitchTacticPreset={handleSwitchTacticPreset}
              onLineupPreset={handleLineupPreset}
            />
          )}
          {section === 'competicoes' && (
            <CompetitionsView save={activeSave} userClub={userClub} subTab={subTab} />
          )}
          {section === 'mods' && subTab==='checkpoints'&&<CheckpointView onDeleteSave={removeCareer} save={activeSave} onRestore={restoreCareer}/>}
          {section === 'mods' && subTab!=='checkpoints'&& (
            <ModsAndAboutView
              save={activeSave}
              subTab={subTab}
              communityPacks={communityPacks}
              onImportPack={handleImportPack}
              onToggleFacepack={(enabled) => commitSave({ ...activeSave, facepackEnabled: enabled })}
              onToggle3DAvatars={(enabled) => commitSave({ ...activeSave, use3DAvatars: enabled })}
              onFilmChange={patch=>commitSave({...activeSave,filmOptions:{...activeSave.filmOptions,...patch}})}
              onUpdateCutsceneMode={(cutsceneMode) => commitSave({ ...activeSave, cutsceneMode })}
              onToggleSound={(soundEnabled) => commitSave({ ...activeSave, soundEnabled })}
              onToggleEngineAudit={(showEngineAuditLog) => commitSave({ ...activeSave, showEngineAuditLog })}
              onStartSaveWithPack={(pack) =>
                handleStartNewSave({
                  managerName: activeSave.managerName,
                  managerNationality: activeSave.managerNationality,
                  managerLevel: activeSave.managerLevel,
                  managerAvatar: activeSave.managerAvatar,
                  userClubId: pack.clubs[0].id,
                  customPack: pack,
                })
              }
            />
          )}
          </React.Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
