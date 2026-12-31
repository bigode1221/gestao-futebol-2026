import {FootPanel} from './FootPanel';
import {PossessionPanel} from './PossessionPanel';
import {OpportunityPanel} from './OpportunityPanel';
import {pauseAtRestart,visibleEdit} from './pausedEdit';
import {IntervalTalk} from './IntervalTalk';
import {StadiumSound} from './StadiumSound';
import {compactScene,shouldPlay} from '../engine/moments';
import {CareerScenes} from './CareerScenes';
import {pitchDirector,cornerStory} from '../engine/pitchStories';
import type {CareerScene} from '../engine/careerScenes';
import type {GameSave} from '../engine/types';
import { cameraModes, chanceLevel, focusPlay, type MatchView } from '../engine/venue/broadcast';
import { LiveLineup } from './LiveLineup';
import { calculateRoleAffinity, positionLabel, ROLES } from '../engine/roles';
import {actionName,planFor} from '../engine/conditionalPlan';
import {limits} from '../engine/matchRules';
import {cancelChange,requestChange} from '../engine/substitutions';
import {timeLabel,windowCount} from '../engine/matchClock';
import { MatchVenue3D, MatchQualityPicker, type MatchQuality } from './Venue3D';
import { venuePlan } from '../engine/venue/model';
import {LiveDiscipline,cautionsInPlay} from './LiveDiscipline';
import {useCleanPitch} from './useCleanPitch';
import { LiveTacticsHud } from './LiveTacticsHud';
import { matchAttributes, matchReadiness } from '../engine/matchSkills';
import { RatingBadge } from './RatingBadge';
import { GoalReplayArchive } from '../engine/goalReplay';
import { GoalReplayPlayer } from './GoalReplayPlayer';
import { PostMatchSummary } from './PostMatchSummary';
import { benchAvailability, orient, orientTimedOrder, SHOUTS, ORDERS, TIMED_ORDERS } from '../engine/phase2Match';
import { MatchRatingsView } from './MatchRatingsView';
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Compass,
  Eye,
  Flame,
  Pause,
  Play,
  Shield,
  SkipForward,
  Star,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  penaltyGroup, shootoutDecided, shootoutKick,
  stepMatchMinute,
  type LiveMatchState,
  type MatchMicroStep,
} from '../engine/matchEngine';
import {projectState as stadiumProject} from '../engine/clubCampus';
import { CROWD_AUDIO_ENABLED, MatchAudio, savedVolume, type Mix } from '../engine/matchAudio';
import { restartFrameMs, technicalTempo, broadcastCue, saveLabel, MATCH_TIMING, type SpeedMode } from '../engine/matchTiming';
import type { Club, Mentality, Player } from '../engine/types';
import { Avatar3D, clubToBrandInfo } from './Avatar3D';
import { ClubBadge } from './ClubBadge';
import { MatchAuditView } from './MatchAuditView';
import { BETA_ENGINE_AUDIT_ENABLED } from '../engine/matchAudit';
import { DiceLogPanel } from './DiceLogPanel';
import { applyLiveTactic, recordTacticChange, type LiveEdit } from '../engine/spatialMatch';
import { SpatialPitch, type PitchPlayback } from './SpatialPitch';
import { TacticsView } from './TacticsView';
import type { TeamTactic } from '../engine/types';

const estimatedDuration: Record<SpeedMode,string> = {
  real:'28 min', normal:'17 min', tecnico:'11 min', rapido:'9 min', ultra:'41 s',
};

function livePlanStatus(m: LiveMatchState, side:'home'|'away'){
  const options=(side==='home'?m.homeTactic:m.awayTactic).setPieces;
  if(!options.gamePlanProtectLead&&!options.gamePlanChaseGoal)
    return 'Plano base em uso. Marque uma ação abaixo para ativar as condições.';
  const active=planFor(m,side);
  if(active!=='none')return 'Plano ativo · '+actionName[active];
  if(m.minute<(options.planFrom??75))return 'Plano base em uso. As condições passam a valer aos '+(options.planFrom??75)+'′.';
  return 'Plano base em uso. O placar ou o número de jogadores ainda não atende às condições.';
}

const soundControls:readonly (keyof Mix)[]=CROWD_AUDIO_ENABLED?['crowd','rain','whistle']:['rain','whistle'];

interface LiveMatchViewProps {
  save: GameSave;
  initialCamera?:'2d'|'3d';
  initialView?:MatchView;
  initialState: LiveMatchState;
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  onFinishMatch: (finalState: LiveMatchState) => void;
  seasonYear: number;
  soundEnabled?:boolean;
  autoGoalReplay: boolean;
  onAutoGoalReplayChange: (enabled:boolean)=>void;
  onScout?:(s:GameSave)=>void;
  onSaveVariation?: (finalState: LiveMatchState, applyNow: boolean) => void;
}

interface PenaltyAttempt {
  takerName: string;
  scored: boolean;
}

// Preferências da transmissão ficam no aparelho e não alteram a carreira.
function useBroadcastOption(name:'contraste'|'decisao'|'cartao'|'parada'){
  const key='gf26.ao-vivo.'+name;
  const [value,setValue]=useState(()=>{
    try{return localStorage.getItem(key)==='1';}catch{return false;}
  });
  return [value,(enabled:boolean)=>{
    setValue(enabled);
    try{
      if(enabled)localStorage.setItem(key,'1');
      else localStorage.removeItem(key);
    }catch{/* A preferência ainda vale nesta transmissão. */}
  }] as const;
}

export const LiveMatchView: React.FC<LiveMatchViewProps> = ({
  save,initialState,initialCamera='2d',initialView='tv',soundEnabled=true,
  homeClub,
  awayClub,
  userClubId,
  onFinishMatch,seasonYear,autoGoalReplay,onAutoGoalReplayChange,onSaveVariation,onScout,
}) => {
  const [mix,setMix]=useState<Mix>(()=>({rain:soundEnabled?34:0,...savedVolume(soundEnabled)}));
  const [audio]=useState(()=>new MatchAudio(homeClub.id,mix));
  const [showAudio,setShowAudio]=useState(false);
  useEffect(()=>{
    audio.unlock();
    window.addEventListener('pointerdown',audio.unlock);
    window.addEventListener('keydown',audio.unlock);
    document.addEventListener('visibilitychange',audio.silence);
    return ()=>{
      window.removeEventListener('pointerdown',audio.unlock);
      window.removeEventListener('keydown',audio.unlock);
      document.removeEventListener('visibilitychange',audio.silence);
      audio.close();
    };
  },[audio]);
  const [initialCopy]=useState(()=>structuredClone(initialState));
  const matchRef = useRef<LiveMatchState>(initialCopy);
  const [, setTick] = useState(0);
  const pendingRef=useRef<{state:LiveMatchState;cursor:number;edits:LiveEdit[];goals:ReturnType<GoalReplayArchive['preview']>}|null>(null);
  const playback=useRef<PitchPlayback|null>(null);
  const [frame,setFrame]=useState<MatchMicroStep|null>(null);
  const saveTitle=saveLabel(frame?.impact);
  const command=frame?.officiating;
  const shownCard=command?.card??frame?.signal?.card;
  const [fastSetup,setFastSetup]=useState(false);
  useEffect(()=>{if(!command?.controlled||command.phase==='released'||command.phase==='decision')setFastSetup(false);},[command?.phase,command?.controlled]);
  const [tacticOpen,setTacticOpen]=useState(false);
  const [tacticTab,setTacticTab]=useState('campinho');
  const [analysis,setAnalysis]=useState(false);
  const [camera,setCamera]=useState<'2d'|'3d'>(initialCamera);
  const [venueView,setVenueView]=useState<MatchView>(initialView);
  const [quality,setQuality]=useState<MatchQuality>('auto');
  const [cameraFailed,setCameraFailed]=useState(false);
  const [venue]=useState(()=>initialState.venue??venuePlan(homeClub));
  const onCameraFailure=()=>{
    if(quality==='4k')setQuality('auto');
    else if(quality==='auto')setQuality('light');
    else {setCameraFailed(true);setCamera('2d');}
  };
  const [fullPitch,setFullPitch]=useState(true);
  const [drawer,setDrawer]=useState<'stats'|'events'|'subs'|null>(null);
  const [showDice,setShowDice]=useState(false);
  const [auditOpen,setAuditOpen]=useState(false);
  const [orientOpen,setOrientOpen]=useState(false),[ratingsOpen,setRatingsOpen]=useState(false);
  const shownThrows=useRef(0);
  const cue=useRef<{remaining:number; duration:number; queue:{frame:MatchMicroStep;ms:number}[]} | null>(null);
  const [selectedId,setSelectedId]=useState('');
  const [markingSub, setMarkingSub] = useState<{ slot: number; id: string } | null>(null);
  const [subSlot, setSubSlot] = useState<number | null>(null);
  const [replayOpen,setReplayOpen]=useState(false);
  const [goalArchive]=useState(()=>new GoalReplayArchive());
  const celebration=useRef<import('../engine/venue/actors').GoalRun|null>(null);
  const autoSeen=useRef(new Set<string>());
  const [goalReplayIndex,setGoalReplayIndex]=useState<number|null>(null);
  const [automaticGoalReplay,setAutomaticGoalReplay]=useState(false);
  const openGoalReplay=(index:number,automatic=false)=>{setAutomaticGoalReplay(automatic);setGoalReplayIndex(index);};
  const closeGoalReplay=()=>setGoalReplayIndex(null);
  const captureMinute=(state:LiveMatchState)=>{stepMatchMinute(state,userClubId,{skipMicroSteps:false});goalArchive.ingest(state);};
  const markSeen=()=>{for(const g of pendingRef.current?.goals ?? goalArchive.goals)autoSeen.current.add(g.id);};
  useEffect(()=>()=>goalArchive.clear(),[goalArchive]);
  const lastReplay=useRef<MatchMicroStep[]>([]);
  const replayCursor=useRef(0);
  const [replayPlaying,setReplayPlaying]=useState(false);
  const [replayPct,setReplayPct]=useState(0);
  const base=matchRef.current;
  const future=pendingRef.current?.state;
  const visibleEvents = frame && future ? future.events.slice(0, frame.eventCount ?? base.events.length) : base.events;
  const goalReplays=(pendingRef.current?.goals ?? goalArchive.goals).filter(g=>g.eventIndex<visibleEvents.length);
  const sentForTeam = (teamId: string, baseSent: string[]) => [...new Set([...baseSent, ...visibleEvents.filter(e => e.type === 'red' && e.teamId === teamId && e.playerId).map(e => e.playerId!)])];
  const match:LiveMatchState=frame&&future?{...base,weather:base.weather&&frame.ground?{...base.weather,ground:frame.ground}:base.weather,scoreResponses:frame.scoreResponses,homeSubsUsed:visibleEvents.filter(e=>e.type==='sub'&&e.teamId===base.homeClubId).length,awaySubsUsed:visibleEvents.filter(e=>e.type==='sub'&&e.teamId===base.awayClubId).length,homeTactic:frame.homeTactic??base.homeTactic,awayTactic:frame.awayTactic??base.awayTactic,homeSentOff:sentForTeam(base.homeClubId,base.homeSentOff),awaySentOff:sentForTeam(base.awayClubId,base.awaySentOff),liveDisplayedRatings:frame.liveDisplayedRatings??base.liveDisplayedRatings,autoChanges:frame.autoChanges,changesDue:frame.changesDue,timedOrder:frame.timedOrder,bench:frame.bench,clock:frame.clockAtFrame??base.clock,minute:frame.minuteAtFrame??base.minute,homeGoals:frame.homeGoals??base.homeGoals,awayGoals:frame.awayGoals??base.awayGoals,homeStats:frame.homeStats??base.homeStats,awayStats:frame.awayStats??base.awayStats,phaseLabel:frame.phaseLabel,ballX:frame.ballX,ballY:frame.ballY,ballCarrierId:frame.ballCarrierId,ballOwnerTeamId:frame.ownerTeamId??base.ballOwnerTeamId,attackStage:frame.attackStage??base.attackStage,dots:frame.dots,activeBanner:frame.banner??null,activeDuel:frame.activeDuel??null,duelSummary:frame.duelSummary??base.duelSummary,events:visibleEvents,diceLogs:future.diceLogs.filter(v=>v.id<=(frame.logSeq??0)),isHalftime:false}:base;
  const [paused, setPaused] = useState<boolean>(false);
  const tacticsDialog=useRef<HTMLDivElement>(null);
  const adviceDialog=useRef<HTMLDivElement>(null);
  const logDialog=useRef<HTMLDivElement>(null);
  const markerDialog=useRef<HTMLDivElement>(null);
  const [contrast,setContrast]=useBroadcastOption('contraste');
  useEffect(()=>{
    const dialog=markingSub?markerDialog.current:auditOpen?logDialog.current:
      orientOpen?adviceDialog.current:tacticOpen?tacticsDialog.current:null;
    if(!dialog)return;
    const previous=document.activeElement;
    const controls=()=>Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:enabled,select:enabled,input:enabled,textarea:enabled,a[href],summary,[tabindex="0"]'
      )).filter(n=>n.tabIndex>=0&&n.getClientRects().length);
    controls()[0]?.focus({preventScroll:true});
    const handle=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||e.isComposing)return;
      const target=e.target instanceof HTMLElement?e.target:null;
      if(target&&dialog.contains(target)&&target.closest('[role="dialog"]')!==dialog)return;
      if(e.key==='Escape'){
        e.preventDefault();
        if(markingSub)setMarkingSub(null);
        else if(auditOpen)setAuditOpen(false);
        else if(orientOpen)setOrientOpen(false);
        else setTacticOpen(false);
      }
      if(e.key==='Tab'){
        const items=controls();
        if(!dialog.contains(target)||e.shiftKey&&target===items[0]||!e.shiftKey&&target===items.at(-1)){
          e.preventDefault();
          (e.shiftKey?items.at(-1):items[0])?.focus();
        }
      }
    };
    window.addEventListener('keydown',handle);
    return ()=>{
      window.removeEventListener('keydown',handle);
      if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});
    };
  },[tacticOpen,orientOpen,auditOpen,markingSub]);
  useEffect(()=>{
    if(paused||replayOpen||goalReplayIndex!==null||match.finished)audio.silence();
    if(match.finished)audio.whistle('end');
  },[audio,paused,replayOpen,goalReplayIndex,match.finished]);
  const intensity=(paused||match.finished||replayOpen||goalReplayIndex!==null)?0:match.weather?.ground.rain??0;
  useEffect(()=>{
    const start=()=>audio.rain(intensity,stadiumProject(homeClub,'roof').level);
    start();
    document.addEventListener('visibilitychange',start);
    return ()=>document.removeEventListener('visibilitychange',start);
  },[audio,intensity,homeClub,mix]);
  const [speedMode, setSpeedMode] = useState<SpeedMode>('normal');
  const pace=useRef({ms:75,remaining:0});
  const visibleStep=useRef<MatchMicroStep|null>(null);
  const [followOrder,setFollowOrder]=useState(true);
  const [pauseDecision,setPauseDecision]=useBroadcastOption('decisao');
  const [pauseRestart,setPauseRestart]=useBroadcastOption('parada');
  const [pauseYellow,setPauseYellow]=useBroadcastOption('cartao');
  useEffect(()=>{
    const suspend=()=>{if(document.hidden)setPaused(true);};
    document.addEventListener('visibilitychange',suspend);
    return ()=>document.removeEventListener('visibilitychange',suspend);
  },[]);
  const decisionSeen=useRef(0);
  const watchNext=useRef({left:0,carrier:'',until:0});
  const [showSubs, setShowSubs] = useState<boolean>(false);
  const [showBaseGhosts, setShowBaseGhosts] = useState<boolean>(false);

  // Estado interativo da Disputa de Pênaltis (Copa Mata-Mata)
  const [penHomeList, setPenHomeList] = useState<PenaltyAttempt[]>([]);
  const [penAwayList, setPenAwayList] = useState<PenaltyAttempt[]>([]);
  const [selectedTakerIds, setSelectedTakerIds] = useState<string[]>([]);
  const [penLog, setPenLog] = useState<string>('Escolha os 5 cobradores ou clique em Bater Pênalti!');

  const isUserHome = match.homeClubId === userClubId;
  const userClubRef = isUserHome ? homeClub : awayClub;
  const userTactic = isUserHome ? match.homeTactic : match.awayTactic;
  const userSentOff = new Set([
    ...(isUserHome ? match.homeSentOff : match.awaySentOff),
    ...match.events.filter(e => e.type === 'red' && e.teamId === userClubId && e.playerId).map(e => e.playerId!),
  ]);
  const userPlayers = isUserHome ? match.homePlayers : match.awayPlayers;
  const userStamina = isUserHome ? match.homeStamina : match.awayStamina;
  const userSide = isUserHome ? 'home' : 'away';
  const orientation = benchAvailability(match, userSide);
  const playerActions = frame?.individualMetrics?.[selectedId] ?? base.spatial?.telemetry.players[selectedId];
  const selectedDot = match.dots.find(dot => dot.playerId === selectedId);
  const selectedPlayer = selectedDot && (selectedDot.team === 'home' ? match.homePlayers : match.awayPlayers).find(p => p.id === selectedId);
  const queued=(match.changesDue??[]).filter(r=>r.side===userSide);
  const booked=showSubs?cautionsInPlay(match,userSide):[];
  const windows=windowCount(match,userSide);
  const maxSubs=match.rules?.changes??limits.changes;
  const userSubsUsed = match.events.filter(e => e.type === 'sub' && e.teamId === userClubId).length;
  const playerMap = new Map(userPlayers.map((p) => [p.id, p]));
  const removedPlayerIds = new Set(match.spatial?.removed ?? []);
  const activeUserPlayers = userPlayers.filter(p => userTactic.slots.some(s => s.playerId === p.id) && !userSentOff.has(p.id));
  const sentOffUserPlayers = userPlayers.filter(p => userSentOff.has(p.id));
  const liveBenchPlayers = userTactic.benchIds.filter(id=>windows.available&&!queued.some(r=>r.incoming===id))
    .map(id => playerMap.get(id))
    .filter((p): p is Player => Boolean(p && p.injuryDays === 0 && !userSentOff.has(p.id) && !removedPlayerIds.has(p.id) && !userTactic.slots.some(s => s.playerId === p.id)));
  const liveStaminaMap: Record<string, number> = Object.fromEntries(
    userPlayers.map(p => [p.id, match.dots.find(d => d.playerId === p.id)?.stamina ?? Math.round(userStamina[p.id] ?? p.stamina)])
  );
  const canFillEmptyFromBench = activeUserPlayers.length + userSentOff.size < 11;

  useEffect(()=>{if(!paused){setDrawer(null);setShowSubs(false);}},[paused]);
  useEffect(()=>{if(match.isHalftime&&match.assistantTip){setDrawer('events');setShowSubs(false);}},[match.isHalftime]);
  const shownMoments=useRef<CareerScene[]>([]);
  const [director]=useState(()=>pitchDirector(initialState,userClubRef,save));
  const [scene,setScene]=useState<CareerScene>();
  const [radioChoice,setRadioChoice]=useState<string>();
  const [received,setReceived]=useState<{text:string;until:number}>();
  const [filmSound,setFilmSound]=useState(save.soundEnabled);
  useEffect(()=>{
    if(scene||replayOpen||goalReplayIndex!==null||auditOpen||orientOpen||radioChoice||markingSub||
       match.finished||match.needsPenalties||match.isHalftime)return;
    const keyboard=(e:KeyboardEvent)=>{
      if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||e.isComposing)return;
      const el=e.target instanceof HTMLElement?e.target:null;
      if(tacticOpen)return;
      const menu=el?.closest<HTMLDetailsElement>('details.live-more[open]');
      if(e.key==='Escape'&&menu){
        e.preventDefault();menu.open=false;menu.querySelector('summary')?.focus();
        return;
      }
      if(el?.closest('button,select,input,textarea,a,summary,[contenteditable],[role="dialog"]'))return;
      if(e.code==='Space'){e.preventDefault();setPaused(p=>!p);}
    };
    window.addEventListener('keydown',keyboard);
    return ()=>window.removeEventListener('keydown',keyboard);
  },[scene,replayOpen,goalReplayIndex,auditOpen,orientOpen,radioChoice,markingSub,match.finished,match.needsPenalties,match.isHalftime,tacticOpen]);
  const cornerReplay=useRef<number|null>(null);
  const filmsOn=save.cutsceneMode!=='desligadas';
  const recordFilm=(film:CareerScene,index=0)=>{
    const id=match.fixtureId+'/'+film.kind+'/'+index;
    if(!shownMoments.current.some(e=>e.id===id))shownMoments.current.push({...compactScene(film),id});
  };
  const finishFilm=(s:GameSave)=>{
    setFilmSound(s.soundEnabled);
    if(scene)recordFilm(scene,cornerReplay.current??0);
    if(scene?.kind==='radio'){
      setPaused(true);
      setRadioChoice(scene.detail);
    }
    if(cornerReplay.current!==null&&autoGoalReplay)openGoalReplay(cornerReplay.current,true);
    cornerReplay.current=null;
    setScene(undefined);
  };
  useEffect(()=>{
    if(!filmsOn||scene||radioChoice||goalReplayIndex!==null||replayOpen||tacticOpen||orientOpen||frame?.phaseLabel==="VAR EM ANÁLISE"||
      (match.finished&&!match.needsPenalties)||(speedMode==='ultra'&&!match.needsPenalties))return;
    const film=director.next(match,!!frame?.ballRestart);
    if(film){if(shouldPlay(save,film))setScene(film);else recordFilm(film);return;}
    const text=director.reception(match);
    if(text)setReceived({text,until:match.minute+1});
  });
  const speedCfg = MATCH_TIMING[speedMode];
  const flushPending=()=>{cue.current=null;celebration.current=null;if(pendingRef.current){goalArchive.ingest(pendingRef.current.state);matchRef.current=pendingRef.current.state;pendingRef.current=null;}playback.current=null;setFrame(null);};
  const simulateMinute = (start: LiveMatchState, edits: readonly LiveEdit[] = []) => {
    const next: LiveMatchState = structuredClone({ ...start, microSteps: [], auditEntries: undefined });
    if (start.auditEntries) next.auditEntries = start.auditEntries.slice();
    return stepMatchMinute(next, userClubId, { edits });
  };

  const editMatch = (apply: LiveEdit['apply']) => {
    const current = matchRef.current;
    if (current.finished || current.needsPenalties) return;
    const pending = pendingRef.current;
    if (pending) {
      // Reproduce the visible prefix with the same seed and apply each edit at its frame.
      // Only the revised suffix is played, and only the final timeline feeds the replay archive.
      const cursor = Math.min(Math.floor(pending.cursor), pending.state.microSteps.length - 1);
      const edits = [...pending.edits, { frame: Math.max(0, cursor), apply }];
      const state = simulateMinute(current, edits);
      const goals = goalArchive.preview(state);
      pendingRef.current = { state, cursor: Math.max(0, cursor), edits, goals };
      playback.current = { frames: state.microSteps, cursor: Math.max(0, cursor) };
      const revised=state.microSteps[Math.max(0,cursor)];
      if(revised){
        // A pausa de apito ou de defesa não pode congelar a prancheta. O único
        // quadro extra da transmissão é o veredito de uma revisão em andamento.
        if(cue.current?.queue.length){
          cue.current.queue=cue.current.queue.map(item=>({...item,frame:revised}));
        }
        setFrame(visible=>visibleEdit(visible,revised));
      }
    } else {
      matchRef.current = apply(current);
    }
    setTick(t => t + 1);
  };

  const setMatch = (updater: (prev: LiveMatchState) => LiveMatchState) => {
    matchRef.current = updater(matchRef.current);
    setTick((t) => t + 1);
  };

  // Inicializa lista padrão de 5 batedores quando entra nos pênaltis
  useEffect(() => {
    if (match.needsPenalties && selectedTakerIds.length === 0) {
      const starters=penaltyGroup(match,userSide).takers;
      setSelectedTakerIds(starters.slice(0,5).map(p=>p.id));
    }
  }, [match.needsPenalties, selectedTakerIds.length, isUserHome, match.homeSentOff, match.awaySentOff, userTactic.slots, userPlayers]);

  // Simulation and playback are separate. A precomputed minute is committed only after its last frame.
  useEffect(()=>{
    if(scene||paused||tacticOpen||replayOpen||orientOpen||goalReplayIndex!==null)return;let id=0,last=performance.now(),lastUi=0,shown=-1,frameMs=16;
    const tick=(now:number)=>{
      if(document.hidden){last=now;id=requestAnimationFrame(tick);return;}
      // A interpolação do campo continua a cada quadro. Em aparelhos
      // lentos reduza somente a atualização de números sem mudança de lance.
      frameMs=frameMs*.86+Math.min(150,Math.max(0,now-last))*.14;
      const m=matchRef.current;if(m.finished||m.needsPenalties)return;
      const run=celebration.current;
      if(run){
        run.elapsed+=Math.min(100,Math.max(0,now-last))/1000;
        last=now;
        if(camera==='3d'&&speedMode!=='ultra'&&run.elapsed<4.55){
          id=requestAnimationFrame(tick);return;
        }
        celebration.current=null;
        const replay=pendingRef.current?.goals.findIndex(g=>g.id===run.goal.id)??-1;
        if(autoGoalReplay&&speedMode!=='ultra'&&replay>=0){openGoalReplay(replay,true);return;}
      }
      if(!pendingRef.current){
        decisionSeen.current=m.events.length;
        const next = simulateMinute(m);
        const goals = goalArchive.preview(next);
        pendingRef.current = { state: next, cursor: 0, edits: [], goals };
        if (speedMode === 'ultra') markSeen();
        shown=-1;
        if(speedMode!=='ultra'&&next.microSteps.length){playback.current={frames:next.microSteps,cursor:0};setFrame(next.microSteps[0]);}
        else {playback.current=null;setFrame(null);}
      }
      const p=pendingRef.current;
      const frames=p.state.microSteps;
      const count=Math.max(1,frames.length-1);
      const at=frames[Math.floor(p.cursor)];
      if(CROWD_AUDIO_ENABLED)audio.chant(chanceLevel(at));
      // Keep the selected pace on devices rendering below 12 fps. Scanning
      // every crossed step still stops the clock at important contacts.
      let elapsed=Math.min(350,Math.max(0,now-last));
      last=now;
      if (cue.current) {
        const hold=cue.current;
        hold.remaining-=elapsed;
        const presenting=at?.impact||at?.keeperHands||at?.signal||at?.strike;
        const verdict=!at?.banner?.review || hold.queue.length===0;
        if(presenting && playback.current && verdict){
          playback.current.cursor=Math.floor(p.cursor)+Math.min(.98,1-hold.remaining/hold.duration);
        }
        if (hold.remaining>0) { id=requestAnimationFrame(tick); return; }
        const next=hold.queue.shift();
        if (next) {
          hold.remaining=hold.duration=next.ms;
          setFrame(next.frame);
          id=requestAnimationFrame(tick);
          return;
        }
        // Resume after the fraction already drawn while holding the outcome.
        if(presenting&&playback.current&&verdict)p.cursor=Math.min(count,playback.current.cursor);
        // Only carry over the part of this refresh after the pause ended.
        elapsed=-hold.remaining;
        cue.current=null;
      }
      const ultra=speedMode==='ultra';
      const previousIndex=Math.floor(p.cursor);
      if(speedMode==='tecnico'&&at&&visibleStep.current!==at){
        const watch=watchNext.current;
        const following=followOrder&&watch.left>0&&(at.clockAtFrame?.elapsed??at.minuteAtFrame??m.minute)<=watch.until&&at.attackStage===0&&at.ownerTeamId===userClubId;
        if(following&&at.ballCarrierId&&watch.carrier!==at.ballCarrierId){
          watch.carrier=at.ballCarrierId;
          if(at.ownerTeamId===userClubId)watch.left--;
        }
        pace.current=technicalTempo(pace.current,at,at.minuteAtFrame??m.minute,m.homeClubId,(m.priorHome??0)-(m.priorAway??0),following);
        visibleStep.current=at;
      }
      const normalMs=speedMode==='tecnico'?pace.current.ms:speedCfg.msPerMinute/count*(at?.isHighlight&&!ultra?speedCfg.slowMoMultiplier:1);
      const nextFrame=frames[previousIndex+1];
      const windup=camera==='3d'&&!ultra&&(nextFrame?.goalKick || (speedMode!=='tecnico' && nextFrame?.strike));
      const baseDuration=windup?Math.max(normalMs,speedMode==='rapido'?155:235):normalMs;
      const msPerFrame=camera==='3d'?restartFrameMs(at,speedMode,baseDuration,fastSetup):baseDuration;
      p.cursor=Math.min(count,p.cursor+elapsed/msPerFrame);
      const index=Math.floor(p.cursor);
      // Scan every crossed frame, including when Ultra skips most of a minute.
      for(let i=previousIndex+1;i<=index;i++){
        const signal=frames[i]?.signal;
        if(signal)audio.whistle(signal.whistle);
        const moments=broadcastCue(frames,i,speedMode,camera==='3d');
        if(pauseRestart&&frames[i-1]&&frames[i]&&pauseAtRestart(frames[i-1],frames[i])){
          p.cursor=i;
          playback.current={frames,cursor:i};
          decisionSeen.current=frames[i].eventCount??decisionSeen.current;
          setPaused(true);
          setTacticTab('bolas_paradas');
          if(!moments){setFrame(frames[i]);return;}
        }
        if (!moments) continue;
        const [first,...queue]=moments;
        if (first.frame.throwMotion?.phase==='release') shownThrows.current++;
        p.cursor=i;
        playback.current={frames,cursor:i};
        cue.current={remaining:first.ms,duration:first.ms,queue};
        setFrame(first.frame);
        id=requestAnimationFrame(tick);
        return;
      }
      if(ultra) {
        markSeen();
        playback.current=null;
        // Never roll the scoreboard back to the start of the minute after a verdict.
        setFrame(current=>current ? {...frames[index],banner:null} : null);
      }
      else playback.current={frames,cursor:p.cursor};
      if(!ultra&&frames.length&&index!==shown&&(now-lastUi>Math.min(220,Math.max(80,frameMs*3))||frames[index]?.impact||frames[index]?.signal||frames[index]?.officiating?.phase!==frames[shown]?.officiating?.phase||frames[index]?.homeGoals!==frames[shown]?.homeGoals||frames[index]?.awayGoals!==frames[shown]?.awayGoals||frames[index]?.eventCount!==frames[shown]?.eventCount)){shown=index;lastUi=now;setFrame(frames[index]);}
      // O motor pré-calcula o minuto; só apresenta replay quando o gol realmente chegou à HUD.
      if(frames.length&&speedMode!=='ultra'){
        const visibleEvents=frames[index]?.eventCount??0;
        const goalIndex=p.goals.findIndex(g=>{
          if(autoSeen.current.has(g.id)||g.eventIndex>=visibleEvents)return false;
          const first=frames.findIndex(f=>(f.eventCount??0)>g.eventIndex);
          if(first<0)return false;
          // O impacto 3D já foi exibido. Corte para a comemoração antes de mostrar a saída de bola.
          const delay=camera==='3d'&&frames[first].impact?.kind==='net'?1:3;
          return index>=Math.min(count,first+delay);
        });
        if(goalIndex>=0){
          const goal=p.goals[goalIndex];
          autoSeen.current.add(goal.id);
          const corner=cornerStory(p.state.events[goal.eventIndex],userClubRef,save.currentDateIso);
          if(corner){
            const defenders=isUserHome?awayClub:homeClub;
            const defending=isUserHome?frames[index].awayTactic:frames[index].homeTactic;
            const keeper=defending?.slots.find(s=>s.macroHint==='GOL')?.playerId;
            const clip={...corner,keeper:defenders.players.find(p=>p.id===keeper)};
            if(shouldPlay(save,clip)){
              setFrame(frames[index]);
              cornerReplay.current=goalIndex;
              setScene(clip);
              return;
            }
            recordFilm(clip,goalIndex);
          }
          if(camera==='3d'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
            setFrame(frames[index]);
            celebration.current={goal,elapsed:0};
            id=requestAnimationFrame(tick);return;
          }
          if(autoGoalReplay){setFrame(frames[index]);openGoalReplay(goalIndex,true);return;}
        }
      }
      if((pauseDecision||pauseYellow)&&frames[index]){
         const n=frames[index].eventCount??0;
         const fresh=p.state.events.slice(decisionSeen.current,n);
         const urgent=pauseDecision&&fresh.some(e=>
            e.type==='injury'||e.type==='red'||e.type==='ai_tactic'&&e.teamId&&e.teamId!==userClubId);
         const caution=pauseYellow&&fresh.some(e=>e.type==='yellow'&&e.teamId===userClubId);
         decisionSeen.current=n;
         if(urgent||caution){
           setFrame(frames[index]);setPaused(true);
           setDrawer(urgent||fresh.some(e=>e.type==='red')?'events':'stats');
           setFullPitch(true);
           return;
         }
      }else decisionSeen.current=frames[index]?.eventCount??0;
      if(p.cursor>=count){
        if(frames.length&&frames.some(f=>f.isHighlight)){let lastShot=frames.length-1;while(lastShot>0&&!frames[lastShot].isHighlight)lastShot--;lastReplay.current=frames.slice(Math.max(0,lastShot-24),Math.min(frames.length,lastShot+9));}
        goalArchive.ingest(p.state);matchRef.current=p.state;matchRef.current.microSteps=[];pendingRef.current=null;playback.current=null;setFrame(null);setTick(t=>t+1);
        if(p.state.isHalftime||p.state.finished||p.state.needsPenalties){setPaused(true);return;}
      }
      id=requestAnimationFrame(tick);
    };id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id);
  },[fastSetup,scene,filmsOn,pauseDecision,pauseYellow,pauseRestart,followOrder,paused,tacticOpen,replayOpen,orientOpen,speedMode,speedCfg.msPerMinute,speedCfg.slowMoMultiplier,userClubId,goalReplayIndex,autoGoalReplay,camera]);
  useEffect(()=>{if(!replayOpen||!replayPlaying||!lastReplay.current.length)return;let id=0,last=performance.now();const tick=(now:number)=>{if(document.hidden){last=now;id=requestAnimationFrame(tick);return;}replayCursor.current=Math.min(lastReplay.current.length-1,replayCursor.current+Math.min(200,Math.max(0,now-last))/100);last=now;playback.current={frames:lastReplay.current,cursor:replayCursor.current};setReplayPct(replayCursor.current/Math.max(1,lastReplay.current.length-1)*100);if(replayCursor.current>=lastReplay.current.length-1){setReplayPlaying(false);return;}id=requestAnimationFrame(tick);};id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id);},[replayOpen,replayPlaying]);
  const openReplay=()=>{if(!lastReplay.current.length)return;setPaused(true);setReplayOpen(true);replayCursor.current=0;setReplayPct(0);playback.current={frames:lastReplay.current,cursor:0};setReplayPlaying(true);};
  const closeReplay=()=>{setReplayOpen(false);setReplayPlaying(false);const p=pendingRef.current;playback.current=p&&p.state.microSteps.length?{frames:p.state.microSteps,cursor:p.cursor}:null;};

  const handleSkipChunk = () => {
    if (match.finished || match.needsPenalties) return;
    flushPending();markSeen();
    setMatch((prev) => {
      const copy = structuredClone(prev);
      const targetMinute = copy.minute < 45 || (copy.minute===45&&!copy.isHalftime) ? 45 : copy.minute < 75 ? 75 : 90;
      while (!copy.finished && !copy.needsPenalties && (targetMinute===45?!copy.isHalftime:targetMinute===90||copy.minute<75)) {
        captureMinute(copy);
        copy.microSteps=[];
      }
      markSeen();
      copy.microSteps = [];
      if (copy.isHalftime || copy.minute === 75 || copy.needsPenalties) {
        setPaused(true);
      }
      return copy;
    });
  };

  const handleSimulateRest = () => {
    flushPending();markSeen();
    setPaused(true);
    setMatch((prev) => {
      const copy = structuredClone(prev);
      while (!copy.finished && !copy.needsPenalties) {
        captureMinute(copy);
        copy.microSteps=[];
      }
      markSeen();
      copy.microSteps = [];
      return copy;
    });
  };

  const handleLiveTactic = (next: TeamTactic) => editMatch(state => applyLiveTactic(state, userSide, next));

  const handleLiveMentality = (mentality: Mentality) => {
    editMatch((prev) => {
      const copy = structuredClone(prev);
      recordTacticChange(copy,isUserHome?'home':'away');
      if (isUserHome) copy.homeTactic.mentality = mentality;
      else copy.awayTactic.mentality = mentality;
      copy.events.push({
        minute: copy.minute,
        type: 'ai_tactic',
        teamId: userClubId,
        text: `📋 Você mudou a postura do ${isUserHome ? copy.homeShort : copy.awayShort} para "${mentality.replace('_', ' ')}".`,
        zoneX: 50,
        zoneY: 50,
      });
      return copy;
    });
  };

  const handleApplyAssistantTip = () => {
    editMatch((prev) => {
      if (!prev.assistantTip || prev.assistantTip.applied) return prev;
      const copy = structuredClone(prev);
      const tip = copy.assistantTip!;
      const myTactic = isUserHome ? copy.homeTactic : copy.awayTactic;

      if (tip.patch.mentality) myTactic.mentality = tip.patch.mentality;
      if (tip.patch.pressingIntensity) myTactic.outOfPossession.pressingIntensity = tip.patch.pressingIntensity;
      if (tip.patch.defensiveLine) myTactic.outOfPossession.defensiveLine = tip.patch.defensiveLine;
      if (tip.patch.width) myTactic.inPossession.width = tip.patch.width;
      if (tip.patch.tempo) myTactic.inPossession.tempo = tip.patch.tempo;
      if(tip.patch.engagementBlock)myTactic.outOfPossession.engagementBlock=tip.patch.engagementBlock;
      if(tip.patch.passingDirectness)myTactic.inPossession.passingDirectness=tip.patch.passingDirectness;
      if(tip.patch.whenBallLost)myTactic.inTransition.whenBallLost=tip.patch.whenBallLost;

      recordTacticChange(copy,isUserHome?'home':'away');
      tip.applied = true;
      copy.events.push({
        minute: copy.minute,
        type: 'ai_tactic',
        teamId: userClubId,
        text: `🧭 Sugestão do Auxiliar ${tip.assistantName} (${tip.stars}★) aplicada: ${tip.suggestionLabel}!`,
        zoneX: 50,
        zoneY: 50,
      });
      return copy;
    });
  };

  const pendingChanges=queued.map(r=><button key={r.incoming} type="button"
    className="text-xs text-amber-200 bg-amber-950 rounded-lg px-2 py-1.5"
    onClick={()=>editMatch(prev=>{
      const next={...prev};cancelChange(next,userSide,r.incoming);return next;
    })}>Cancelar entrada de {playerMap.get(r.incoming)?.name}</button>);
  const assistantControl=match.userAssistant&&<label className="flex items-center gap-1.5 p-1.5 text-xs text-slate-200">
    <input type="checkbox" checked={match.autoChanges===userSide}
      onChange={e=>{
        const allow=e.target.checked;
        editMatch(prev=>({...prev,autoChanges:allow?userSide:undefined}));
      }}/>
    Delegar trocas por cansaço ou restrição médica a partir dos 55′
  </label>;

  const handleLiveSub = (slotIdx: number, subInId: string, transferOrder?: boolean) => {
    if (!windows.available||userSubsUsed+queued.length>=maxSubs) return;
    const currentId = userTactic.slots[slotIdx]?.playerId;
    if (currentId && userTactic.markingOrders?.[currentId] && transferOrder === undefined) {
      setPaused(true);
      setMarkingSub({ slot: slotIdx, id: subInId });
      return;
    }
    setMarkingSub(null);
    editMatch((prev) => {
      const copy = structuredClone(prev);
      const tactic = isUserHome ? copy.homeTactic : copy.awayTactic;
      const slot = tactic.slots[slotIdx];
      if (!slot) return prev;
      const outId = slot.playerId;
      const sentOff = isUserHome ? copy.homeSentOff : copy.awaySentOff;
      const activeCount = tactic.slots.filter(v => v.playerId && !sentOff.includes(v.playerId)).length;
      const fillingEmpty = !outId && activeCount + sentOff.length < 11;
      if ((!outId && !fillingEmpty) || (outId && sentOff.includes(outId)) || !playerMap.get(subInId) || playerMap.get(subInId)!.injuryDays > 0 || tactic.slots.some(v => v.playerId === subInId) || !tactic.benchIds.includes(subInId) || sentOff.includes(subInId) || copy.spatial?.removed.includes(subInId) || (isUserHome ? copy.homeSubsUsed : copy.awaySubsUsed) >= maxSubs) return prev;
      requestChange(copy,{side:userSide,slot:slotIdx,out:outId,incoming:subInId,transfer:transferOrder});
      return copy;
    });
  };

  // Helpers para Disputa de Pênaltis
  const getOnPitchOrdered = (side:'home'|'away') =>
    penaltyGroup(match,side,(side==='home')===isUserHome?selectedTakerIds:[]);
  const checkPenaltyWinner = (home:PenaltyAttempt[],away:PenaltyAttempt[]) =>
    shootoutDecided(home.length,away.length,home.filter(k=>k.scored).length,away.filter(k=>k.scored).length);

  const finalizePenalties = (hList: PenaltyAttempt[], aList: PenaltyAttempt[]) => {
    const pH = hList.filter((x) => x.scored).length;
    const pA = aList.filter((x) => x.scored).length;
    setMatch((prev) => {
      const copy = structuredClone(prev);
      copy.penaltyHome = pH;
      copy.penaltyAway = pA;
      copy.needsPenalties = false;
      copy.finished = true;
      const winner = pH > pA ? copy.homeName : copy.awayName;
      copy.phaseLabel = `🏆 ${winner} vence nos pênaltis (${pH} x ${pA})!`;
      copy.activeBanner = {
        id: 999,
        kind: 'fulltime',
        title: `PÊNALTIS: ${copy.homeShort} ${pH} x ${pA} ${copy.awayShort}`,
        subtitle: `${winner} vence a disputa!`,
        accentColor: '#10B981',
      };
      copy.events.push({
        minute: 90,
        type: 'fulltime',
        text: `🏆 Fim dos pênaltis! ${copy.homeShort} ${pH} x ${pA} ${copy.awayShort} — ${winner} classificado!`,
        zoneX: 50,
        zoneY: 50,
      });
      return copy;
    });
  };

  const handleKickOnePenaltyRound = () => {
    const homeGroup = getOnPitchOrdered('home');
    const awayGroup = getOnPitchOrdered('away');
    const roundIdx = penHomeList.length;

    const {taker:hTaker,scored:hScored,studied:hStudied}=shootoutKick(match,'home',roundIdx,homeGroup,awayGroup);
    const nextH = [...penHomeList, { takerName: hTaker.name.split(' ').slice(-1)[0], scored: hScored }];

    if (checkPenaltyWinner(nextH, penAwayList)) {
      setPenHomeList(nextH);
      setPenLog(
        `${match.homeShort}: ${hTaker.name} ${hScored ? 'CONVERTEU! ⚽' : 'PERDEU! 🧤'}${hStudied ? ' (goleiro estudou)' : ''} — Disputa encerrada!`
      );
      finalizePenalties(nextH, penAwayList);
      return;
    }

    const {taker:aTaker,scored:aScored,studied:aStudied}=shootoutKick(match,'away',roundIdx,awayGroup,homeGroup);
    const nextA = [...penAwayList, { takerName: aTaker.name.split(' ').slice(-1)[0], scored: aScored }];

    setPenHomeList(nextH);
    setPenAwayList(nextA);
    setPenLog(
      `Rodada ${roundIdx + 1}: ${hTaker.name} (${match.homeShort}) ${hScored ? '⚽ GOL' : '❌ ERROU'}${hStudied ? ' 📋' : ''} • ${aTaker.name} (${match.awayShort}) ${aScored ? '⚽ GOL' : '❌ ERROU'}${aStudied ? ' 📋' : ''}`
    );

    if (checkPenaltyWinner(nextH, nextA)) {
      finalizePenalties(nextH, nextA);
    }
  };

  const handleSimulateAllPenalties = () => {
    const homeGroup = getOnPitchOrdered('home');
    const awayGroup = getOnPitchOrdered('away');
    const nextH = [...penHomeList];
    const nextA = [...penAwayList];
    let guard = 0;

    while (!checkPenaltyWinner(nextH, nextA) && guard < 18) {
      const idx = nextH.length;
      const {taker:hTaker,scored:hScored}=shootoutKick(match,'home',idx,homeGroup,awayGroup);
      nextH.push({ takerName: hTaker.name.split(' ').slice(-1)[0], scored: hScored });
      if (checkPenaltyWinner(nextH, nextA)) break;

      const {taker:aTaker,scored:aScored}=shootoutKick(match,'away',idx,awayGroup,homeGroup);
      nextA.push({ takerName: aTaker.name.split(' ').slice(-1)[0], scored: aScored });
      guard++;
    }

    setPenHomeList(nextH);
    setPenAwayList(nextA);
    if(checkPenaltyWinner(nextH,nextA))finalizePenalties(nextH, nextA);
  };

  const togglePenaltyTaker = (playerId: string) => {
    if (penHomeList.length > 0) return; // travado após iniciar cobranças
    setSelectedTakerIds((prev) => {
      if (prev.includes(playerId)) return prev.filter((id) => id !== playerId);
      if (prev.length >= 5) return [...prev.slice(1), playerId];
      return [...prev, playerId];
    });
  };

  const homePassPct =
    match.homeStats.passesAttempted > 0
      ? Math.round((match.homeStats.passesCompleted / match.homeStats.passesAttempted) * 100)
      : 0;
  const awayPassPct =
    match.awayStats.passesAttempted > 0
      ? Math.round((match.awayStats.passesCompleted / match.awayStats.passesAttempted) * 100)
      : 0;

  const skipLabel = match.minute < 45 || (match.minute===45&&!match.isHalftime) ? "Pular até o intervalo" : match.minute < 75 ? "Pular p/ 75'" : "Pular p/ 90'";

  const goalOverlay=goalReplayIndex!==null&&goalReplays[goalReplayIndex]?<GoalReplayPlayer key={goalReplays[goalReplayIndex].id} goals={automaticGoalReplay?goalReplays.slice(0,goalReplayIndex+1):goalReplays} index={goalReplayIndex} match={future??base} userClubId={userClubId} initialCamera={camera} initialQuality={quality} automatic={automaticGoalReplay} onSelect={i=>openGoalReplay(i)} onClose={closeGoalReplay}/>:null;
  if(match.finished&&!match.needsPenalties){return <div data-contrast={contrast} className="live-broadcast h-full w-full bg-[#090D16] text-slate-100 relative overflow-hidden"><PostMatchSummary clips={[...goalArchive.analysis,...goalArchive.tactical.filter(x=>x.teamSide===(match.homeClubId===userClubId?'home':'away'))]} save={save} onScout={onScout} match={base} home={homeClub} away={awayClub} userClubId={userClubId} seasonYear={seasonYear} goals={goalReplays} onReplay={i=>openGoalReplay(i)} onSaveVariation={onSaveVariation?applyNow=>onSaveVariation(base,applyNow):undefined} onFinish={()=>onFinishMatch({...base,microSteps:[],matchMoments:shownMoments.current})}/>{goalOverlay}</div>;}
  const screen=useCleanPitch(!!(scene||radioChoice||match.isHalftime||match.finished||match.needsPenalties||goalOverlay));
  return (
    <div data-contrast={contrast} className="live-broadcast h-full w-full bg-[#090D16] text-slate-100 flex flex-col overflow-hidden relative">
      {scene&&<CareerScenes key={scene.id} preview club={userClubRef} save={{...save,soundEnabled:filmSound,stories:[scene]}} commit={finishFilm}/>}
      {radioChoice&&<div role="dialog" aria-label="Rádio do banco" className="fixed inset-0 z-[120] grid place-items-center bg-black/70">
        <div className="bg-slate-900 p-5 rounded-xl text-center space-y-4">
          <p>Classificação ao vivo · {radioChoice}</p>
          <button className="p-3 bg-emerald-700 rounded-lg" onClick={()=>{setRadioChoice(undefined);setFullPitch(true);setShowSubs(true);setDrawer('subs')}}>Ver substituições</button>
          <button className="p-3 ml-2" onClick={()=>{setRadioChoice(undefined);setPaused(false)}}>Manter o time</button>
        </div>
      </div>}
      {received&&match.minute<=received.until&&!match.needsPenalties&&<div className="absolute top-16 z-30 self-center bg-slate-950/90 text-amber-200 rounded-lg text-xs px-3 py-2 pointer-events-none">{received.text}</div>}
      {markingSub && <div ref={markerDialog} className="absolute inset-0 z-[100] bg-black/70 grid place-items-center p-3"
        role="dialog" aria-modal="true" aria-label="Marcação do substituto">
        <div className="rounded-xl bg-slate-900 p-4 text-xs max-w-sm border border-slate-600">
          <p className="font-bold">Manter a marcação individual com {playerMap.get(markingSub.id)?.name}?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="rounded bg-emerald-700 px-3 py-2" onClick={() => handleLiveSub(markingSub.slot, markingSub.id, true)}>Manter marcação</button>
            <button className="rounded bg-slate-700 px-3 py-2" onClick={() => handleLiveSub(markingSub.slot, markingSub.id, false)}>Seguir o plano</button>
            <button className="px-2 py-2" onClick={() => setMarkingSub(null)}>Cancelar</button>
          </div>
        </div>
      </div>}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {paused?'Partida pausada. '+match.phaseLabel+'. ':''}{match.homeShort} {match.homeGoals}, {match.awayShort} {match.awayGoals}.
        {visibleEvents.filter(e=>e.type==='yellow'||e.type==='red'||e.type==='sub'||e.type==='goal'||e.type==='injury'||e.type==='ai_tactic'||e.incident).at(-1)?.text}
      </div>
      {/* Placar TV Superior */}
      <header className="live-scoreboard px-3 bg-[#0F172A] border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <ClubBadge club={homeClub} size={30} />
          <div className="min-w-0">
            <div className="text-xs font-black text-white truncate flex items-center gap-1.5">
              <span aria-hidden="true" className="w-3 h-3 rounded-full border border-white/60 shrink-0" style={{backgroundColor:match.homeColor}}/><span className="truncate">{match.homeName}</span>
              {match.homeStats.redCards > 0 && (
                <span className="px-1 py-0.2 rounded bg-rose-600/30 border border-rose-500/70 text-rose-200 text-[9px] font-black shrink-0" title="Cartões vermelhos">
                  🟥 {match.homeStats.redCards}
                </span>
              )}
              {match.isDerby && (
                <span className="px-1.5 py-0.2 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 text-[9px] font-black shrink-0 inline-flex items-center gap-0.5">
                  <Flame className="w-2.5 h-2.5" />
                  CLÁSSICO
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
              <span className="truncate">{match.homeManagerName}</span>
              <span className="text-amber-400 font-bold inline-flex items-center shrink-0">
                {match.homeManagerStars}
                <Star className="w-2.5 h-2.5 fill-current" />
              </span>
              <span className="text-slate-300 shrink-0">• {match.homeTactic.formation}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {match.competition === 'cup' && (
            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-black inline-flex items-center gap-1 whitespace-nowrap">
              <Trophy className="w-3 h-3" />
              COPA • {match.cupStage}{match.cupLeg===1?' · Ida':match.cupLeg===2?' · Volta · Ag. '+(match.homeGoals+(match.priorHome??0))+'–'+(match.awayGoals+(match.priorAway??0)):''}
            </span>
          )}
          <div className="text-xl font-black text-white bg-[#090D16] border border-slate-700 px-3.5 py-0.5 rounded-xl tracking-wider whitespace-nowrap">
            {match.homeGoals} <span className="text-slate-500 text-base">-</span> {match.awayGoals}
            {match.penaltyHome !== undefined && (
              <span className="text-xs text-amber-300 ml-1.5">
                ({match.penaltyHome}-{match.penaltyAway} pên)
              </span>
            )}
          </div>
          <div
            className={`px-2.5 py-1 rounded-lg font-black text-[11px] border whitespace-nowrap ${
              match.finished
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                : match.needsPenalties
                ? 'bg-amber-500/25 border-amber-400 text-amber-300'
                : match.isHalftime
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-rose-500/20 border-rose-500/50 text-rose-300'
            }`}
          >
            {match.finished
              ? 'ENCERRADO'
              : match.needsPenalties
              ? 'PÊNALTIS'
              : match.isHalftime
              ? "INTERVALO 45'"
              : timeLabel(match.minute,match.clock?.extra)}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 flex-1 min-w-0 text-right">
          <div className="min-w-0">
            <div className="text-xs font-black text-white truncate flex items-center justify-end gap-1">
              {match.awayStats.redCards > 0 && (
                <span className="px-1 py-0.2 rounded bg-rose-600/30 border border-rose-500/70 text-rose-200 text-[9px] font-black shrink-0" title="Cartões vermelhos">
                  🟥 {match.awayStats.redCards}
                </span>
              )}
              <span className="inline-block w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0" style={{background:match.awayColor}} />
              <span className="truncate">{match.awayName}</span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center justify-end gap-1 truncate">
              <span className="text-slate-300 shrink-0">{match.awayTactic.formation} •</span>
              <span className="text-amber-400 font-bold inline-flex items-center shrink-0">
                {match.awayManagerStars}
                <Star className="w-2.5 h-2.5 fill-current" />
              </span>
              <span className="truncate">{match.awayManagerName}</span>
            </div>
          </div>
          <ClubBadge club={awayClub} size={30} />
        </div>
      </header>

      {/* Corpo da Partida */}
      <main className="live-main flex-1 grid grid-cols-12 gap-2 p-1 overflow-hidden relative">
        {/* Esquerda (7 cols): Campo 2D Dinâmico ("Botões") + Gráfico de Momento + Stats + Duelos 1v1 */}
        <div className={`${fullPitch?'col-span-12':'col-span-8'} live-pitch-column flex flex-col gap-1 overflow-hidden`}>
          <div ref={screen.field} data-clean={screen.clean} onClick={screen.clean?screen.show:undefined}
            className="live-field flex-1 fm-pitch-horizontal rounded-lg border border-emerald-700/80 relative overflow-hidden">
            {camera==='3d'?<>
              <MatchVenue3D celebration={replayOpen?undefined:celebration} match={match} plan={venue} light={match.venueLight??'day'} playback={playback} view={venueView}
                quality={quality} playing={!goalOverlay&&!scene&&(replayOpen?replayPlaying:!paused)}
                clean={screen.clean} selectedId={selectedId} onSelect={screen.clean?undefined:setSelectedId} onUnavailable={onCameraFailure}/>
              {!focusPlay(frame)&&<div className="live-venue-chip" title={venue.name}>{venue.name} · {venue.capacity.toLocaleString('pt-BR')} lugares</div>}
            </>:<SpatialPitch match={match} playback={playback} homeColor={match.homeColor} awayColor={match.awayColor} userClubId={userClubId} clean={screen.clean} ghosts={!screen.clean&&showBaseGhosts} analysis={!screen.clean&&analysis} selectedId={screen.clean?'':selectedId} onSelect={screen.clean?undefined:setSelectedId}/>}
            {screen.clean&&<>
              {screen.score&&<div className="clean-score">{match.homeShort} {frame?.homeGoals??match.homeGoals} × {frame?.awayGoals??match.awayGoals} {match.awayShort}</div>}
              {screen.controls&&<div className="clean-controls">
                <button onClick={()=>setPaused(p=>!p)}>{paused?'Retomar':'Pausar'}</button>
                <button aria-pressed={screen.score} onClick={()=>screen.setScore(!screen.score)}>{screen.score?'Ocultar placar':'Mostrar placar'}</button>
                <button onClick={e=>{e.stopPropagation();screen.close()}}>Sair da tela cheia</button>
              </div>}
            </>}
            {cameraFailed&&<div role="status" className="venue3d-fallback">3D indisponível neste aparelho · campo 2D ativo</div>}
            {selectedPlayer && selectedDot && <div className="live-player-detail">
              <b>#{selectedDot.shirtNumber} {selectedPlayer.name}</b>
              <span className="text-slate-300">{selectedDot.roleShort} · ⚡ {selectedDot.stamina}%</span>
              <span className="live-player-skill">Passe {selectedPlayer.attributes.passe} · Vel. {selectedPlayer.attributes.velocidade} · Domínio {matchAttributes(selectedPlayer.attributes).primeiroToque} · Prontidão {matchReadiness({...selectedPlayer, stamina:selectedDot.stamina})}%</span>
              <RatingBadge playerId={selectedPlayer.id} ratings={match.liveDisplayedRatings} trend/>
              {playerActions && <span className="live-player-skill">Jogo {playerActions.completed}/{playerActions.passes} passes · {playerActions.interceptions+playerActions.tackles} recuperações · {playerActions.sprints} sprints</span>}
              <button aria-label="Fechar detalhes do atleta" onClick={() => setSelectedId('')}>×</button>
            </div>}
            {/* Botão Formação Base (ver lateral subindo / falso 9 recuando) + Público */}
            <div className="live-field-tools absolute top-1.5 right-2 z-20 flex items-center gap-1.5"
              data-quiet={camera==='3d' && !paused && !showAudio && !replayOpen && focusPlay(frame)}>
              <button aria-expanded={showAudio} className="rounded bg-slate-900 px-2" onClick={()=>setShowAudio(!showAudio)}>Som</button>
              {showAudio&&<section className="absolute right-0 top-full mt-1 w-48 rounded-lg bg-slate-950 p-3 text-xs text-white">
                {soundControls.map(key=><label key={key} className="block">{key==='crowd'?'Torcida da casa':key==='rain'?'Chuva':'Apitos'} · {mix[key]}%
                  <input className="block w-full" type="range" min={0} max={100} value={mix[key]} onChange={e=>{
                    const next={...mix,[key]:Number(e.target.value)};setMix(next);audio.change(next);
                  }}/>
                </label>)}
                <button type="button" className="mt-2 min-h-8 rounded bg-slate-700 px-2" disabled={!mix.whistle}
                  onClick={()=>{audio.unlock();audio.whistle('short');}}>Testar apito</button>
                <button className="mt-1 min-h-8 rounded bg-slate-700 px-2" onClick={()=>{
                  const next={crowd:CROWD_AUDIO_ENABLED?0:mix.crowd,whistle:0,rain:0};
                  setMix(next);audio.change(next);
                }}>Silenciar tudo</button>
              </section>}
              <button
                onClick={() => setShowBaseGhosts((v) => !v)}
                className={`px-2 py-0.5 rounded border text-[9px] font-bold flex items-center gap-1 cursor-pointer transition ${
                  showBaseGhosts
                    ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200'
                    : 'bg-[#090D16]/75 border-slate-700/70 text-slate-400'
                }`}
                title="Mostra fantasmas da posição base para ver o lateral subindo e os movimentos táticos"
              >
                <Eye className="w-2.5 h-2.5" />
                Base
              </button>
              <button onClick={()=>{setFullPitch(v=>!v);setDrawer(null)}} className="px-2 py-0.5 rounded bg-slate-800 text-[9px]">{fullPitch?'Dividir tela':'Campo inteiro'}</button>
              <button type="button" onClick={screen.open} title="Tela cheia sem painéis" className="px-2 rounded bg-emerald-800">⛶ Tela limpa</button>
              {camera==='3d'&&<MatchQualityPicker quality={quality} onChange={setQuality}/>}
              {camera==='3d'&&<select className="venue3d-camera" aria-label="Câmera do Ao Vivo 3D" value={venueView}
                onChange={e=>setVenueView(e.target.value as MatchView)}>
                {Object.entries(cameraModes).map(([id,label])=><option key={id} value={id}>{label}</option>)}
              </select>}
              <button onClick={()=>setAnalysis(v=>!v)} className="px-2 py-0.5 rounded bg-slate-800 text-[9px]">Análise</button>
              <button onClick={openReplay} disabled={!lastReplay.current.length||match.needsPenalties} className="px-2 py-0.5 rounded bg-slate-800 text-[9px] disabled:opacity-40">Replay</button>
              <div className="px-2 py-0.5 rounded bg-[#090D16]/75 border border-slate-700/70 text-[9px] text-slate-300 font-bold flex items-center gap-1">
                <Users className="w-2.5 h-2.5 text-emerald-400" />
                {match.attendance.toLocaleString('pt-BR')}
              </div>
            </div>

            {!replayOpen && (frame?.impact?.kind==='post'||frame?.impact?.kind==='bar') &&
              <div role="status" className="absolute inset-0 z-30 pointer-events-none grid place-items-center">
                <strong className="rounded-lg bg-slate-950/90 px-5 py-2 text-lg text-amber-300">{frame.impact.kind==='post'?'NA TRAVEEE!':'NO TRAVESSÃO!'}</strong>
              </div>}
            {!replayOpen&&shownCard&&<aside role="status" className="absolute z-40 top-3 left-3 max-w-[45%] rounded-xl bg-slate-950/95 px-3 py-2 text-center text-xs text-white pointer-events-none">
              <div className="mb-2 flex justify-center gap-1">
                {shownCard.color!=='red'&&<div className="h-10 w-7 rounded bg-yellow-400"/>}
                {shownCard.color!=='yellow'&&<div className="h-10 w-7 rounded bg-red-600"/>}
              </div>
              <strong>{shownCard.color==='second'?'Segundo amarelo · Expulso':shownCard.color==='red'?'Vermelho direto':'Cartão amarelo'}</strong>
              <div>{shownCard.name} · Nº {shownCard.number??'–'}</div>
            </aside>}
            {frame?.impact?.kind==='out'&&!replayOpen&&<div role="status" className="absolute top-3 left-1/2 -translate-x-1/2 z-30 rounded-lg bg-slate-950/95 border border-slate-400 px-4 py-2 text-xs font-bold">PARA FORA!</div>}
            {match.activeBanner && (match.activeBanner.kind!=='save'||saveTitle) && frame?.impact?.kind!=='out' && match.activeBanner.kind!=='red' && !replayOpen && (
              <div
                role="status" aria-live="polite"
                className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-[#090D16]/95 border-2 shadow-2xl text-center max-w-[94%] w-max"
                style={{ borderColor: match.activeBanner.accentColor }}
              >
                <div className="text-xs font-black tracking-wide" style={{color:match.activeBanner.title.startsWith('VAR')?match.activeBanner.accentColor:'white'}}>{saveTitle??match.activeBanner.title}</div>
                <div className="text-[10px] text-slate-200 truncate">{match.activeBanner.subtitle}</div>
              </div>
            )}

          </div>
            <div className="live-phase flex items-center justify-between gap-2 px-2 py-1 bg-[#101a24] text-[10px]">
              <span className="font-bold text-emerald-300 truncate" role={command?'status':undefined}>
                {!replayOpen&&command&&(command.phase!=='released'||command.kind==='indirect')?command.message:replayOpen?'REPLAY — último chute registrado':match.phaseLabel}{!replayOpen&&(isUserHome?base.spatial?.planHome:base.spatial?.planAway)?` • Plano: ${isUserHome?base.spatial?.planHome:base.spatial?.planAway}`:''}
              </span>
              {camera==='3d'&&!replayOpen&&command?.controlled&&speedMode!=='ultra'&&!['released','run','whistle'].includes(command.phase)&&
                <button type="button" aria-pressed={fastSetup} onClick={()=>setFastSetup(v=>!v)}
                  className="shrink-0 rounded-md border border-amber-300/40 bg-amber-300/10 text-amber-200 px-2 py-1 font-bold">
                  {fastSetup?'Ritmo normal':'Acelerar preparo'}
                </button>}
              <span className="text-slate-400 shrink-0 font-semibold">
                {match.ballOwnerTeamId === match.homeClubId ? match.homeShort : match.awayShort} •{' '}
                {match.attackStage === 0
                  ? 'Saída'
                  : match.attackStage === 1
                  ? 'Meio'
                  : match.attackStage === 2
                  ? 'Terço Final'
                  : 'Área'}
              </span>
            </div>

          {replayOpen&&<div className="flex gap-2 items-center text-xs"><span>Replay {Math.round(replayPct)}%</span><button onClick={()=>{replayCursor.current=0;setReplayPlaying(true)}}>Rever</button><button onClick={closeReplay}>Voltar ao jogo</button></div>}
          {analysis&&base.spatial&&(()=>{const tm=base.spatial.telemetry[isUserHome?'home':'away'];return <div className="text-[10px] px-2 py-1 bg-slate-800 rounded flex gap-2 items-center flex-wrap"><span>Passe médio {tm.passCount?(tm.passMetres/tm.passCount).toFixed(1):'0'} m</span><span>Linha {tm.lineSamples?(tm.lineSum/tm.lineSamples).toFixed(0):'0'}%</span><span>Pressão {Math.round(tm.pressures)} s ativos</span>{(()=>{const side=isUserHome?'home':'away',change=base.spatial?.changes?.[side];if(!change)return null;const delta=tm.passCount-change.baseline.passCount;const before=change.baseline.passCount?change.baseline.passMetres/change.baseline.passCount:0;const n=tm.lineSamples-change.baseline.lineSamples;return <span>Desde {change.minute}&apos;: passe {delta?((tm.passMetres-change.baseline.passMetres)/delta).toFixed(1):'—'} m (antes {before.toFixed(1)} m) • linha {n?((tm.lineSum-change.baseline.lineSum)/n).toFixed(0):'—'}%</span>})()}<select className="bg-slate-950 text-white" value={selectedId} onChange={e=>setSelectedId(e.target.value)}><option value="">Rede de passes</option>{userPlayers.filter(p=>userTactic.slots.some(s=>s.playerId===p.id)).map(p=><option key={p.id} value={p.id}>{p.name} — calor</option>)}</select></div>})()}
          {!fullPitch&&<>
          {/* Gráfico de Momento */}
          <div className="bg-[#111929] border border-slate-800 rounded-lg px-2.5 py-1.5 shrink-0">
            <div className="flex items-center justify-between text-[9px] uppercase font-bold text-slate-400 mb-1">
              <span>Ímpeto da Partida ({match.homeShort} ↑ / {match.awayShort} ↓)</span>
              <span>
                Duelos 1v1 (Lados {match.duelSummary.flankHomeWon}-{match.duelSummary.flankAwayWon} • Meio{' '}
                {match.duelSummary.midHomeWon}-{match.duelSummary.midAwayWon} • Área {match.duelSummary.boxHomeWon}-
                {match.duelSummary.boxAwayWon})
              </span>
            </div>
            <div className="h-6 flex items-center gap-[2px]">
              {match.momentumHistory.map((val, idx) => {
                const heightPct = Math.max(12, Math.min(100, Math.abs(val)));
                const isHomeDom = val >= 0;
                return (
                  <div key={idx} className="flex-1 h-full flex flex-col justify-center">
                    <div className="h-1/2 flex items-end">
                      {isHomeDom && (
                        <div
                          className="w-full rounded-t-sm"
                          style={{ height: `${heightPct}%`, backgroundColor: match.homeColor }}
                        />
                      )}
                    </div>
                    <div className="h-1/2 flex items-start">
                      {!isHomeDom && (
                        <div
                          className="w-full rounded-b-sm"
                          style={{ height: `${heightPct}%`, backgroundColor: match.awayColor }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Estatísticas Ao Vivo + Duelos 1v1 */}
          <div className="bg-[#111929] border border-slate-800 rounded-lg p-1.5 grid grid-cols-6 gap-1 text-center text-[10px] shrink-0">
            {[
              ['Posse', `${match.homeStats.possession}%`, `${match.awayStats.possession}%`],
              ['Chutes', `${match.homeStats.shots}(${match.homeStats.shotsOnTarget})`, `${match.awayStats.shots}(${match.awayStats.shotsOnTarget})`],
              ['xG', match.homeStats.xg.toFixed(2), match.awayStats.xg.toFixed(2)],
              ['Passes', `${homePassPct}%`, `${awayPassPct}%`],
              ['1v1', `${match.homeStats.duelsWon}`, `${match.awayStats.duelsWon}`],
              ['Desarmes', `${match.homeStats.tacklesWon}`, `${match.awayStats.tacklesWon}`],
            ].map(([label, hVal, aVal]) => (
              <div key={label} className="bg-[#090D16] border border-slate-800 rounded px-1 py-1">
                <div className="text-[8px] uppercase text-slate-400 font-bold">{label}</div>
                <div className="flex items-center justify-between font-extrabold mt-0.5 text-[9.5px]">
                  <span className="text-emerald-400">{hVal}</span>
                  <span className="text-sky-400">{aVal}</span>
                </div>
              </div>
            ))}
          </div>
          </>}
        </div>

        {/* Direita (5 cols): Dica do Auxiliar Técnico no Intervalo + Narração + Substituições */}
        {(!fullPitch||drawer)&&<div className={`${fullPitch?'live-drawer flex':'col-span-4 flex'} live-side bg-[#111929] border border-slate-800 rounded-xl p-2.5 flex-col overflow-hidden gap-2`}>
          <div className="live-drawer-head"><strong>{showSubs?'Substituições':drawer==='stats'?'Estatísticas da partida':'Narração e análise'}</strong>{fullPitch&&<button onClick={()=>setDrawer(null)}>Fechar</button>}</div>
          {!showSubs&&drawer==='stats'&&<div className="live-stats-list" data-throws-shown={shownThrows.current}>
            <LiveDiscipline side={userSide} match={match}/>
            <LiveDiscipline side={isUserHome?'away':'home'} match={match}/>
            {[
            ['Posse',`${match.homeStats.possession}%`,`${match.awayStats.possession}%`],['Finalizações',match.homeStats.shots,match.awayStats.shots],['No alvo',match.homeStats.shotsOnTarget,match.awayStats.shotsOnTarget],['xG',match.homeStats.xg.toFixed(2),match.awayStats.xg.toFixed(2)],['Passes certos',`${homePassPct}%`,`${awayPassPct}%`],['Desarmes',match.homeStats.tacklesWon,match.awayStats.tacklesWon],['Faltas',match.homeStats.fouls,match.awayStats.fouls],['Escanteios',match.homeStats.corners,match.awayStats.corners],['Laterais cobrados',match.homeStats.throwIns??0,match.awayStats.throwIns??0],['Amarelos',match.homeStats.yellowCards,match.awayStats.yellowCards],['Vermelhos',match.homeStats.redCards,match.awayStats.redCards]
          ].map(([label,h,a])=><div key={label}><b>{h}</b><span>{label}</span><b>{a}</b></div>)}
            <FootPanel match={base} live userClubId={userClubId}/>
            <OpportunityPanel live counts={frame?frame.finishing:base.spatial?.telemetry.finishing?.counts}
              home={match.homeShort} away={match.awayShort}/>
            <PossessionPanel live counts={frame?frame.possessions:base.spatial?.telemetry.possessions?.counts}
              home={match.homeShort} away={match.awayShort}/>
          </div>}
          {drawer!=='stats'&&!showSubs&&!!match.weather?.alerts.length&&<div className="p-2 rounded text-sky-100 bg-sky-950 text-xs">
            <b>Auxiliar · Gramado</b>
            {match.weather.alerts.slice(-3).map((msg,i)=><p key={i}>{msg}</p>)}
          </div>}
          {/* Painel do Auxiliar Técnico no Intervalo (1★–5★ + Retrato 3D Único!) */}
          {drawer!=='stats' && match.isHalftime && match.assistantTip && (
            <div className="bg-gradient-to-r from-amber-500/15 to-sky-500/10 border border-amber-400/50 rounded-xl p-2.5 shrink-0 space-y-1.5">
              <div className="flex items-start gap-2.5">
                {userClubRef.assistant?.avatar && (
                  <Avatar3D
                    config={userClubRef.assistant.avatar}
                    clubBrand={clubToBrandInfo(userClubRef)}
                    mood="serio"
                    animation="talk"
                    cameraFocus="face"
                    scenePreset="studio"
                    interactive={false}
                    use3D={true}
                    width={64}
                    height={68}
                    className="shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between text-[10px] gap-1">
                    <span className="font-black uppercase text-amber-300 flex items-center gap-1 truncate">
                      <Compass className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        Auxiliar {match.assistantTip.assistantName} ({match.assistantTip.stars}★)
                      </span>
                    </span>
                    <span className="text-slate-400 font-bold shrink-0">Intervalo</span>
                  </div>
                  <p className="text-[10.5px] text-slate-100 leading-snug">{match.assistantTip.diagnosis}</p>
                </div>
              </div>
              <button
                onClick={handleApplyAssistantTip}
                disabled={match.assistantTip.applied}
                className={`w-full py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition ${
                  match.assistantTip.applied
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                }`}
              >
                {match.assistantTip.applied
                  ? '✅ Sugestão Aplicada na Tática!'
                  : `⚡ Aplicar Sugestão: ${match.assistantTip.suggestionLabel}`}
              </button>
            </div>
          )}

          {/* Painel do Dado (Modo Protótipo p/ Sócio) */}
          {BETA_ENGINE_AUDIT_ENABLED && !!base.auditEntries && !showSubs && drawer!=='stats' && showDice && (
            <DiceLogPanel logs={match.diceLogs} homeShort={match.homeShort} awayShort={match.awayShort} />
          )}

          {drawer!=='stats'&&<><div className="flex items-center justify-between pb-1.5 border-b border-slate-800 shrink-0">
            <span className="text-xs font-extrabold uppercase text-emerald-400">
              {showSubs ? `🔄 Substituições (${userSubsUsed}/${maxSubs})` : '🎙️ Lance a Lance & Leitura IA'}
            </span>
            <button
              onClick={() => {setShowSubs((v) => !v);if(fullPitch)setDrawer(showSubs?'events':'subs');setPaused(true);}}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-white flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeftRight className="w-3 h-3 text-emerald-400" />
              {showSubs ? 'Ver Narração' : `Mexer (${userSubsUsed}/${maxSubs})`}
            </button>
          </div>

          {BETA_ENGINE_AUDIT_ENABLED&&!!base.auditEntries&&!showSubs&&<button className="live-small-action" onClick={()=>setShowDice(v=>!v)}>{showDice?'Ocultar registro de dados':'Ver registro de dados'}</button>}
          {showSubs ? (
            <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
              {assistantControl}{pendingChanges}
              {userTactic.slots.map((slot, idx) => {
                const p = slot.playerId ? playerMap.get(slot.playerId) : null;
                const isSentOff = Boolean((slot.playerId && userSentOff.has(slot.playerId)) || (!p && userSentOff.size > 0 && !canFillEmptyFromBench));
                if (isSentOff) {
                  return (
                    <div key={slot.slotIndex} className="bg-rose-950/35 border border-rose-500/50 rounded-lg p-2">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-bold text-rose-200 truncate">
                          🟥 {slot.label} · {p ? `#${p.shirtNumber ?? '—'} ${p.name}` : 'Vaga aberta por expulsão'}
                        </span>
                        <span className="text-[10px] font-black text-rose-300 shrink-0">EXPULSO</span>
                      </div>
                      <div className="text-[10px] text-rose-200/80 mt-0.5">
                        Não pode ser substituído · use a Prancheta (Tática) para reorganizar o time.
                      </div>
                    </div>
                  );
                }
                if (!p) {
                  if (!canFillEmptyFromBench) return null;
                  return (
                    <div key={slot.slotIndex} className="bg-[#0B111E] border border-amber-500/40 rounded-lg p-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-amber-200">{slot.label} · Vaga vazia</span>
                        {windows.available && userSubsUsed+queued.length < maxSubs && !queued.some(r=>r.slot===idx) && (
                          <button className="rounded bg-emerald-700 px-1.5 py-1 text-white" aria-expanded={subSlot === idx}
                            onClick={() => setSubSlot(subSlot === idx ? null : idx)}>Colocar</button>
                        )}
                      </div>
                      {subSlot === idx && windows.available && userSubsUsed+queued.length < maxSubs && !queued.some(r=>r.slot===idx) && liveBenchPlayers.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {[...liveBenchPlayers].sort((a, b) => calculateRoleAffinity(b, slot.roleId, slot.x) - calculateRoleAffinity(a, slot.roleId, slot.x)).map((b) => (
                            <button
                              key={b.id}
                              disabled={replayOpen||match.finished||match.needsPenalties}
                              onClick={() => { handleLiveSub(idx, b.id); setSubSlot(null); }}
                              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-[10px] font-semibold text-slate-200 cursor-pointer"
                            >
                              + #{b.shirtNumber} {b.name.split(' ').slice(-1)[0]} ({positionLabel(b)} · {calculateRoleAffinity(b, slot.roleId, slot.x)}% · ⚡{liveStaminaMap[b.id] ?? Math.round(b.stamina)}%)
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }
                const caution=booked.find(c=>c.player.id===p.id);
                const stam = liveStaminaMap[p.id] ?? Math.round(userStamina[p.id] ?? p.stamina);
                return (
                  <div key={slot.slotIndex} className="bg-[#0B111E] border border-slate-800 rounded-lg p-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">
                        {caution&&<span className="block text-amber-300">Amarelo aos {caution.minute} {caution.reason&&'· '+caution.reason}</span>}
                        {p.medical && p.medical.plan !== 'liberado' && <span className="text-amber-300" title="Retorno gradual">✚ </span>}#{p.shirtNumber ?? '—'} {p.name} · {positionLabel(p)}
                        <span className="block text-[10px] text-emerald-300">{slot.label} · {ROLES[slot.roleId].shortName} · {calculateRoleAffinity(p,slot.roleId,slot.x)}%</span>
                      </span>
                      <span className="flex gap-1.5 items-center">
                        <RatingBadge ratings={match.liveDisplayedRatings} playerId={p.id} trend/>
                        <span className={stam < 65 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>⚡ {stam}%</span>
                        {windows.available && userSubsUsed+queued.length < maxSubs && !queued.some(r=>r.slot===idx) && <button className="rounded bg-slate-800 px-1.5 py-1" aria-expanded={subSlot === idx}
                          onClick={() => setSubSlot(subSlot === idx ? null : idx)}>Trocar</button>}
                      </span>
                    </div>
                    {subSlot === idx && windows.available && userSubsUsed+queued.length < maxSubs && !queued.some(r=>r.slot===idx) && liveBenchPlayers.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {[...liveBenchPlayers].sort((a, b) => calculateRoleAffinity(b, slot.roleId, slot.x) - calculateRoleAffinity(a, slot.roleId, slot.x)).map((b) => (
                          <button
                            key={b.id}
                            disabled={replayOpen||match.finished||match.needsPenalties}
                            onClick={() => { handleLiveSub(idx, b.id); setSubSlot(null); }}
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-[10px] font-semibold text-slate-200 cursor-pointer"
                          >
                            + #{b.shirtNumber} {b.name.split(' ').slice(-1)[0]} ({positionLabel(b)} · {calculateRoleAffinity(b, slot.roleId, slot.x)}% · ⚡{liveStaminaMap[b.id] ?? Math.round(b.stamina)}%)
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
              {[...match.events].reverse().map((evt, idx) => (
                <div
                  key={`${evt.minute}-${idx}`}
                  className={`p-2 rounded-lg border text-[11px] leading-snug ${
                    evt.type === 'goal'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100 font-bold'
                      : evt.type === 'ai_tactic'
                      ? 'bg-purple-500/20 border-purple-400 text-purple-100 font-semibold'
                      : evt.type === 'yellow'
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                      : 'bg-[#0B111E] border-slate-800/80 text-slate-300'
                  }`}
                >
                  <span className="font-black text-white mr-1.5">{timeLabel(evt.minute,evt.extra)}</span>
                  {evt.text}
                </div>
              ))}
            </div>
          )}</>}
        </div>}
      </main>

      {/* OVERLAY INTERATIVO DE DISPUTA DE PÊNALTIS (COPA MATA-MATA) */}
      {match.needsPenalties && (
        <div className="live-penalties absolute inset-0 z-40 bg-[#050811]/92 flex items-center p-2">
          <div className="w-full max-w-3xl bg-[#0F172A] border-2 border-amber-400/70 rounded-2xl p-4 space-y-3 shadow-2xl mx-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="text-sm font-black uppercase text-amber-300 flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                DISPUTA DE PÊNALTIS — COPA NACIONAL ({match.cupStage})
              </div>
              <span className="text-xs font-extrabold text-white">
                {match.homeShort} {penHomeList.filter((x) => x.scored).length} x{' '}
                {penAwayList.filter((x) => x.scored).length} {match.awayShort}
              </span>
            </div>

            {/* Série de cobranças */}
            <div className="grid grid-cols-2 gap-3 bg-[#090D16] border border-slate-800 rounded-xl p-3">
              <div>
                <div className="text-xs font-extrabold text-white mb-1.5">{match.homeName}</div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {Array.from({ length: Math.max(5, penHomeList.length) }).map((_, i) => {
                    const kick = penHomeList[i];
                    return (
                      <div
                        key={i}
                        className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-black ${
                          kick
                            ? kick.scored
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                              : 'bg-rose-500/25 border-rose-400 text-rose-300'
                            : 'bg-slate-900 border-slate-700 text-slate-500'
                        }`}
                        title={kick?.takerName}
                      >
                        {kick ? (kick.scored ? '⚽' : '✕') : i + 1}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="text-xs font-extrabold text-white mb-1.5">{match.awayName}</div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {Array.from({ length: Math.max(5, penAwayList.length) }).map((_, i) => {
                    const kick = penAwayList[i];
                    return (
                      <div
                        key={i}
                        className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-black ${
                          kick
                            ? kick.scored
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                              : 'bg-rose-500/25 border-rose-400 text-rose-300'
                            : 'bg-slate-900 border-slate-700 text-slate-500'
                        }`}
                        title={kick?.takerName}
                      >
                        {kick ? (kick.scored ? '⚽' : '✕') : i + 1}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="text-xs text-center font-bold text-emerald-300 bg-[#0B111E] border border-slate-800 rounded-lg py-2 px-3">
              {penLog}
            </div>

            {/* Seleção dos 5 batedores do usuário (antes da 1ª cobrança) */}
            {penHomeList.length === 0 && (
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400 mb-1.5">
                  Seus 5 Batedores (clique para ajustar a ordem • Fin. / Personalidade / Fôlego):
                </div>
                <div className="grid grid-cols-5 gap-1.5 max-h-28 overflow-y-auto">
                  {userTactic.slots.map((s) => {
                    const p = s.playerId ? playerMap.get(s.playerId) : null;
                    if (!p) return null;
                    const orderIdx = selectedTakerIds.indexOf(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => togglePenaltyTaker(p.id)}
                        className={`p-1.5 rounded-lg border text-left text-[10px] cursor-pointer ${
                          orderIdx >= 0
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-[#090D16] border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="font-extrabold truncate">
                          {orderIdx >= 0 ? `#${orderIdx + 1} ` : ''}
                          {p.name.split(' ').slice(-1)[0]}
                        </div>
                        <div className="text-[9px] text-slate-300">
                          Fin {p.attributes.finalizacao} • {Math.round(userStamina[p.id] ?? p.stamina)}%
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={handleSimulateAllPenalties}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white cursor-pointer"
              >
                ⚡ Simular Pênaltis
              </button>
              <button
                onClick={handleKickOnePenaltyRound}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
              >
                ⚽ Bater Próxima Cobrança ▶
              </button>
            </div>
          </div>
        </div>
      )}

      {tacticOpen&&<div ref={tacticsDialog} role="dialog" aria-modal="true" aria-label="Prancheta ao vivo" className="absolute inset-0 z-50 bg-[#090D16] flex flex-col overflow-hidden p-2 gap-2">
        <div className="flex items-center gap-2 shrink-0 text-xs flex-wrap">
          <strong>PRANCHETA AO VIVO</strong>
          <span className="text-slate-400">Trocas entram na próxima parada.</span>
          <span className={`px-2 py-0.5 rounded font-bold ${userSubsUsed >= maxSubs ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'}`}>
            Trocas {userSubsUsed}/{maxSubs} · Janelas {windows.count}/{match.rules?.windows??limits.windows} {queued.length>0&&`· ${queued.length} na próxima parada`}
          </span>
          {userSentOff.size > 0 && (
            <span className="px-2 py-0.5 rounded bg-rose-600/25 border border-rose-500/60 text-rose-200 font-bold">
              🟥 {userSentOff.size} {userSentOff.size === 1 ? 'expulso' : 'expulsos'} ({activeUserPlayers.length} em campo)
            </span>
          )}
          <button className="ml-auto bg-emerald-800 text-white px-3 py-1 rounded font-bold cursor-pointer" onClick={()=>setTacticOpen(false)}>Voltar ao campo</button>
        </div>
        <div className="flex gap-2 shrink-0 overflow-x-auto">{[['campinho','Formação & Trocas'],['posse','Com posse'],['transicao','Transição'],['sem_posse','Sem posse'],['bolas_paradas','Bolas paradas']].map(([id,label])=><button key={id} aria-pressed={tacticTab===id} className={`px-3 py-1 rounded text-xs whitespace-nowrap ${tacticTab===id?'bg-emerald-800 text-white font-bold':'bg-slate-800'}`} onClick={()=>setTacticTab(id)}>{label}</button>)}</div>
        <div className="flex-1 min-h-0 overflow-auto">
          {tacticTab==='campinho'&&<div className="flex flex-wrap items-center gap-2">{assistantControl}{pendingChanges}</div>}
          {(tacticTab==='campinho'||tacticTab==='sem_posse')&&
            <LiveDiscipline match={match} side={userSide} update={handleLiveTactic}/>}
          <TacticsView
            opponent={{
              fixtureKey: match.fixtureId,
              tactic: isUserHome ? match.awayTactic : match.homeTactic,
              players: isUserHome ? match.awayPlayers : match.homePlayers,
              unavailable: isUserHome ? match.awaySentOff : match.homeSentOff,
            }}
            club={{...userClubRef,tactic:userTactic,savedTactics:[],activeTacticIndex:0,players:activeUserPlayers}}
            competition={match.competition}
            subTab={tacticTab}
            live
            ratings={match.liveDisplayedRatings}
            livePlanStatus={livePlanStatus(match,userSide)}
            liveBench={userSubsUsed+queued.length<maxSubs?liveBenchPlayers:[]}
            liveSentOffIds={userSentOff}
            liveSentOffPlayers={sentOffUserPlayers}
            liveSubsUsed={userSubsUsed}
            liveSubsMax={maxSubs}
            liveStamina={liveStaminaMap}
            canFillEmptyFromBench={canFillEmptyFromBench}
            onLiveSubstitute={handleLiveSub}
            onUpdateTactic={handleLiveTactic}
          />
        </div>
      </div>}
      {auditOpen&&<div ref={logDialog} className="absolute inset-2 z-[70]" role="dialog" aria-modal="true" aria-label="Log de sorteios"><MatchAuditView entries={frame&&future?(future.auditEntries??[]).filter(e=>e.id<=(frame.logSeq??0)):(base.auditEntries??[])} userSide={isUserHome?'home':'away'} title={`${match.homeShort} × ${match.awayShort}`} onClose={()=>setAuditOpen(false)}/></div>}
      {base.isHalftime && paused && !frame && !replayOpen && !scene && !orientOpen && !tacticOpen && <IntervalTalk
        active={activeUserPlayers.filter(p=>userClubRef.players.some(x=>x.id===p.id))}
        bench={userSubsUsed+queued.length<maxSubs?liveBenchPlayers.filter(p=>userClubRef.players.some(x=>x.id===p.id)):[]}
        captain={userTactic.setPieces.captainId??undefined} talks={base.lockerTalks??[]}
        send={talk=>setMatch(prev=>!prev.isHalftime||prev.lockerTalks?.some(x=>(x.scope==='grupo')===(talk.scope==='grupo'))?prev:
          {...prev,lockerTalks:[...prev.lockerTalks??[],talk]})}/>}
      {orientOpen && <div ref={adviceDialog} aria-modal="true" role="dialog" aria-label="Orientações do banco" className="absolute inset-2 z-[65] bg-[#090D16] border border-slate-700 rounded-xl overflow-auto p-3 space-y-2 text-xs">
        <header className="flex justify-between items-center"><b>Orientar · Beira do campo</b><button className="bg-slate-700 rounded px-3 py-1.5" onClick={() => setOrientOpen(false)}>Voltar ao campo</button></header>
        <div className={`flex gap-3 flex-wrap items-center rounded px-2 py-1.5 ${orientation.remaining || orientation.used >= 5 ? 'bg-amber-950 text-amber-200' : 'bg-emerald-950 text-emerald-200'}`}>
          <b>{orientation.used >= 5 ? 'Limite de gritos atingido. Insistir irrita o elenco.' : orientation.remaining
            ? `⏳ Cooldown ativo · aguarde ${orientation.remaining} min de jogo. Gritar agora irrita o elenco.` : '✓ Elenco receptivo a orientação'}</b>
          <span className="ml-auto">Gritos usados {orientation.used}/5</span>
        </div>
        {match.bench?.[userSide]?.feedback && <p role="status" className="rounded bg-slate-900 px-2 py-1 text-amber-200">{match.bench[userSide]!.feedback}</p>}
        <div className="grid grid-cols-3 gap-2">{SHOUTS.map((name, i) =>
          <button key={name} className="bg-[#111929] border border-slate-700 rounded px-2 py-1.5 text-left" onClick={() => editMatch(s => orient(s, userSide, 'shout', name))}>
            <b>{name}</b><span className="block text-slate-400">{[
              'Empate ou desvantagem. Ganha força na reação.',
              'Desvantagem ou empate após 30′.',
              'Clássico ou jogo apertado. Custa energia.',
              'Protege uma vantagem curta ou reage a um gol sofrido.',
              'Vantagem ou empate com domínio.',
              'Segura o ritmo e reduz o risco de faltas.',
            ][i]}</span>
          </button>)}</div>
        <h3 className="font-bold text-slate-300">Ordens táticas</h3>
        <div className="grid grid-cols-2 gap-2">{ORDERS.map((name, i) => {
          const active = match.bench?.[userSide]?.order === name;
          return <button key={name} aria-pressed={active} className={`rounded border border-slate-700 px-2 py-1.5 text-left ${active ? 'bg-emerald-800' : 'bg-[#111929]'}`}
            onClick={() => editMatch(s => orient(s, userSide, 'order', name))}>
            <b>{name}</b><span className="block text-slate-300">{['Recua o bloco e protege a área.', 'Reduz o ritmo. Use com vantagem após 60′.', 'Busca profundidade com lançamentos.', 'Abre o jogo para cruzar mais cedo.'][i]}</span>
          </button>;
        })}</div>
        {!!frame?.tacticalMetrics?.[userSide].traps && <p className="text-amber-200">A pressão fecha o retorno ao goleiro. Inverta se o outro lado estiver livre. Abrir a equipe deixa mais espaço após a perda.</p>}
        <h3 className="font-bold text-sky-300">Ajuste temporário (10 min · comparado no pós-jogo)</h3>
        {match.timedOrder?.[userSide] && (
          <p className="rounded bg-sky-950/60 border border-sky-700 px-2 py-1 text-sky-200">
            Em vigor · <b>{match.timedOrder[userSide]!.label}</b> · até {Math.max(0,10-(match.clock?.elapsed??match.minute)+(match.timedOrder[userSide]!.elapsedStart??match.timedOrder[userSide]!.startedMinute))} min restantes.
          </p>
        )}
        <div className="grid grid-cols-3 gap-2">{TIMED_ORDERS.map(item => {
          const active = match.timedOrder?.[userSide]?.kind === item.kind;
          return <button key={item.kind} aria-pressed={active} className={`rounded border border-slate-700 px-2 py-1.5 text-left ${active ? 'bg-sky-800 border-sky-400' : 'bg-[#111929]'}`}
            onClick={() => {watchNext.current={left:2,carrier:'',until:(match.clock?.elapsed??match.minute)+5};editMatch(s => orientTimedOrder(s, userSide, item.kind))}}>
            <b>{item.label}</b><span className="block text-slate-300">{item.desc}</span>
          </button>;
        })}</div>
      </div>}
      {ratingsOpen&&<MatchRatingsView match={match} onClose={()=>setRatingsOpen(false)}/>}
      {goalOverlay}
      {!match.needsPenalties && <LiveTacticsHud match={match} frame={frame} side={userSide} onOpen={() => {setPaused(true);setDrawer(null);setTacticOpen(true);}}/>}
      <footer className={camera==='2d'&&!match.needsPenalties?'live-controlbar has-lineup':'live-controlbar'}>
        <div className="live-command-group live-primary-commands">
          <button disabled={match.finished||match.needsPenalties||replayOpen} onClick={()=>{setPaused(true);setDrawer(null);setTacticOpen(true)}}><Compass size={13} aria-hidden="true"/>Tática</button>
          <button disabled={match.finished||match.needsPenalties||replayOpen} onClick={()=>{setFullPitch(true);setShowSubs(true);setDrawer('subs');setPaused(true)}}><ArrowLeftRight size={12} aria-hidden="true"/>Trocas {userSubsUsed}/{maxSubs}</button>
          <button aria-pressed={drawer==='stats'} onClick={()=>{setFullPitch(true);setShowSubs(false);setDrawer(d=>d==='stats'?null:'stats')}}>Estatísticas</button>
          {BETA_ENGINE_AUDIT_ENABLED&&!!base.auditEntries&&<button disabled={replayOpen} onClick={()=>{setPaused(true);setAuditOpen(true);}}>Log (%)</button>}
          <button disabled={match.finished||match.needsPenalties||replayOpen} onClick={()=>{setPaused(true);setOrientOpen(true);}}><Users size={12} aria-hidden="true"/>Orientar</button>
          <button aria-pressed={drawer==='events'} onClick={()=>{setFullPitch(true);setShowSubs(false);setDrawer(d=>d==='events'?null:'events')}}>Narração{match.isHalftime&&match.assistantTip&&!match.assistantTip.applied?' •':''}</button>
        </div>
        {camera==='2d'&&!match.needsPenalties&&<LiveLineup match={match} tactic={userTactic} players={playerMap} stamina={liveStaminaMap}
          sent={userSentOff} selected={selectedId} pick={setSelectedId} color={isUserHome?match.homeColor:match.awayColor}/>}
        <div className="live-command-group">
          {!match.finished?<>
            <button className="live-play" aria-keyshortcuts="Space" title="Espaço no campo para pausar ou retomar" disabled={match.needsPenalties||replayOpen} onClick={()=>setPaused(p=>!p)}>{paused?(match.isHalftime?'2º tempo':'Retomar'):'Pausar'}</button>
            <select title={`Cerca de ${estimatedDuration[speedMode]} por jogo sem replays ou pausas. O ritmo só muda a exibição.`} aria-label="Velocidade de reprodução" value={speedMode} onChange={e=>setSpeedMode(e.target.value as SpeedMode)}>{(['tecnico','real','normal','rapido','ultra'] as SpeedMode[]).map(mode=><option key={mode} value={mode}>{MATCH_TIMING[mode].label}</option>)}</select>
            <button type="button" aria-label="Alternar câmera do campo" aria-pressed={camera==='3d'} disabled={cameraFailed} onClick={()=>setCamera(camera==='2d'?'3d':'2d')}>{camera==='2d'?'Ver em 3D':'Voltar ao 2D'}</button>
            <details className="live-more"><summary>Mais</summary><div className="live-more-menu"><p className="text-xs text-slate-300">
              <b className="text-emerald-300">{MATCH_TIMING[speedMode].label} · cerca de {estimatedDuration[speedMode]}</b> por partida sem replays ou pausas.
              {speedMode==='tecnico'&&' A partida desacelera na pressão, na área e no fim de jogos apertados.'}
            </p>
            <label><input type="checkbox" checked={contrast} onChange={e=>setContrast(e.target.checked)}/> Alto contraste nos painéis</label>
            <label><input type="checkbox" checked={pauseRestart} onChange={e=>setPauseRestart(e.target.checked)}/> Pausar em faltas, escanteios e pênaltis</label>
            <small className="text-slate-300">Contraste e pausas ficam salvos neste aparelho.</small>
            {CROWD_AUDIO_ENABLED&&<StadiumSound m={match} muted={!mix.crowd||!filmSound||paused||!!scene||replayOpen||match.isHalftime||match.finished}/>}<label className="flex gap-2 items-center"><input type="checkbox" checked={autoGoalReplay} onChange={e=>onAutoGoalReplayChange(e.target.checked)}/> Replay automático de gols</label><label><input type="checkbox" checked={followOrder} onChange={e=>setFollowOrder(e.target.checked)}/> Acompanhar ajuste · 2 saídas</label><label><input type="checkbox" checked={pauseDecision} onChange={e=>{decisionSeen.current=visibleEvents.length;setPauseDecision(e.target.checked)}}/> Pausar em lesão, expulsão ou ajuste rival</label><label className="flex gap-2 items-center"><input type="checkbox" checked={pauseYellow} onChange={e=>{decisionSeen.current=visibleEvents.length;setPauseYellow(e.target.checked)}}/> Pausar em amarelo do meu time</label><label>Postura<select disabled={match.needsPenalties||replayOpen} value={userTactic.mentality} onChange={e=>handleLiveMentality(e.target.value as Mentality)}>{(['muito_defensiva','defensiva','equilibrada','positiva','ofensiva','muito_ofensiva'] as Mentality[]).map(m=><option key={m} value={m}>{m.replaceAll('_',' ')}</option>)}</select></label><button disabled={match.needsPenalties||replayOpen} onClick={handleSkipChunk}>{skipLabel}</button><button disabled={match.needsPenalties||replayOpen} onClick={()=>{if(window.confirm('Simular o restante da partida sem acompanhar os lances?'))handleSimulateRest()}}>Simular restante</button></div></details>
          </>:<><button onClick={()=>setRatingsOpen(true)}>Notas / MVP</button><button className="live-play" onClick={()=>onFinishMatch({...match,matchMoments:shownMoments.current})}>Concluir partida</button></>}
        </div>
      </footer>
    </div>
  );
};
