import { nationalPacks } from '../engine/nationalLeagues';
import { FolderOpen, History } from 'lucide-react';
import { CheckpointView } from './CheckpointView';
import { ChangelogView } from './ChangelogView';
import { GAME_VERSION } from '../engine/changelog';
import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Search,
  Database,
  Dices,
  Eye,
  Glasses,
  Globe,
  Play,
  Plus,
  Scissors,
  Shield,
  Shirt,
  SlidersHorizontal,
  Star,
  UserCog,
} from 'lucide-react';
import { getBargainingPower } from '../engine/careerEvents';
import {
  BEARD_STYLES,
  createAvatarConfigFromDNA,
  EYE_COLORS,
  EYE_STYLES,
  EYEBROW_STYLES,
  FACE_PRESETS,
  generateUniqueCharacterDNA,
  GLASSES_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  normalizeAvatarConfig,
  OUTFIT_STYLES,
  SHIRT_COLORS,
  SKIN_TONES,
  SUIT_PALETTES,
  type NormalizedCharacterDNA,
} from '../engine/characterDNA';
import {
  buildClubsFromCommunityPack,
  OFFICIAL_DEFAULT_PACK_META,
  packHasDivisions,
} from '../engine/database';
import { calculateStandings, DEFAULT_MANAGER_AVATAR, formatBrDate } from '../engine/seasonEngine';
import { getDivisionPreviewClubs, type DivisionId } from '../engine/worldDivisions';
import type {
  AvatarConfig,
  CommunityPackData,
  FacialMorphs,
  GameSave,
  ManagerExperienceLevel,
  OutfitStyle3D,
} from '../engine/types';
import { Avatar3D, clubToBrandInfo, type AvatarAnimationMode, type AvatarCameraFocus } from './Avatar3D';
import { ClubBadge } from './ClubBadge';
import { CommunityWorkshop } from './CommunityWorkshop';

interface StartScreenProps {
  existingSave: GameSave | null;
  onRestoreSave?: (s:GameSave)=>void;
  communityPacks: CommunityPackData[];
  onContinueSave: () => void;
  onDeleteSave: (s:GameSave) => Promise<void>;
  onStartNewSave: (params: {
    managerName: string;
    managerNationality: string;
    managerLevel: ManagerExperienceLevel;
    managerAvatar: AvatarConfig;
    userClubId: string;
    customPack?: CommunityPackData | null;
    startingDivision?: DivisionId;
  }) => void;
  onImportPack: (pack: CommunityPackData) => void | boolean | Promise<boolean>;
}

type CreatorTab = 'rosto' | 'cabelo' | 'oculos' | 'traje';

export const StartScreen: React.FC<StartScreenProps> = ({
  existingSave,
  onRestoreSave,
  communityPacks,
  onContinueSave,
  onDeleteSave,
  onStartNewSave,
  onImportPack,
}) => {
  const [step, setStep] = useState<'menu' | 'creator' | 'choose_club' | 'mods' | 'changelog' | 'checkpoints'>('menu');
  const [creatorTab, setCreatorTab] = useState<CreatorTab>('rosto');
  const [managerName, setManagerName] = useState('');
  const [nameError, setNameError] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (step === 'creator' && nameError) nameInput.current?.focus(); }, [step, nameError]);
  const validateName = () => {
    if (managerName.trim().length >= 2) { setNameError(false); return true; }
    setNameError(true); setStep('creator'); nameInput.current?.focus(); return false;
  };
  const [managerNationality, setManagerNationality] = useState('Brasil');
  const [managerLevel, setManagerLevel] = useState<ManagerExperienceLevel>('regional');
  const [avatar, setAvatar] = useState<AvatarConfig>(() => createAvatarConfigFromDNA(normalizeAvatarConfig(DEFAULT_MANAGER_AVATAR)));
  const [creatorAnim, setCreatorAnim] = useState<AvatarAnimationMode>('idle');
  const [randSeed, setRandSeed] = useState(42);

  const careerPacks = useMemo(() => [...nationalPacks, ...communityPacks], [communityPacks]);
  const [selectedPackId, setSelectedPackId] = useState<string>(OFFICIAL_DEFAULT_PACK_META.id);
  const [startingDivision, setStartingDivision] = useState<DivisionId>('A');

  const selectedPack = useMemo(
    () => careerPacks.find((p) => p.meta.id === selectedPackId) ?? null,
    [careerPacks, selectedPackId]
  );

  const supportsDivisions = useMemo(
    () => !selectedPack || packHasDivisions(selectedPack),
    [selectedPack]
  );

  const previewClubs = useMemo(
    () => (supportsDivisions ? getDivisionPreviewClubs(startingDivision, selectedPack) : buildClubsFromCommunityPack(selectedPack!)),
    [supportsDivisions, selectedPack, startingDivision]
  );

  const [clubSearch, setClubSearch] = useState('');
  const [selectedClubId, setSelectedClubId] = useState<string>(previewClubs[0]?.id ?? '');
  const activeClub = previewClubs.find((c) => c.id === selectedClubId) ?? previewClubs[0];
  const selectedStarters = activeClub?.players.filter(p => activeClub.tactic.slots.some(slot => slot.playerId === p.id)) ?? [];
  const startingOverall = selectedStarters.length ? Math.round(selectedStarters.reduce((sum,p) => sum + p.overall, 0) / selectedStarters.length) : null;
  const activeBrand = useMemo(() => clubToBrandInfo(activeClub), [activeClub]);
  const filteredClubs = useMemo(() => {
    const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const query = normalize(clubSearch.trim());
    return query ? previewClubs.filter((club) => normalize(`${club.name} ${club.shortName} ${club.city}`).includes(query)) : previewClubs;
  }, [previewClubs, clubSearch]);

  const dna = useMemo(() => normalizeAvatarConfig(avatar), [avatar]);

  // Câmera inteligente: close no rosto para Rosto/Cabelo/Óculos e meio-corpo para Traje & Escudo!
  const studioFocus: AvatarCameraFocus = creatorTab === 'traje' ? 'bust' : 'face';

  const patchDNA = (patch: Partial<NormalizedCharacterDNA>) => {
    setAvatar((prev) => {
      const next = normalizeAvatarConfig({ ...prev, ...patch });
      if (patch.gender === 'female') {
        next.beardStyle3D = 'sem';
        if (!patch.eyeStyle) next.eyeStyle = 'amendoado';
        if (!patch.eyebrowStyle) next.eyebrowStyle = 'arqueada';
        if (['degrade_baixo', 'degrade_alto', 'raspado', 'calvo_entradas', 'calvo_laterais'].includes(next.hairStyle3D)) {
          next.hairStyle3D = 'chanel';
        }
      } else if (patch.gender === 'male') {
        if (!patch.eyeStyle) next.eyeStyle = 'firme';
        if (!patch.eyebrowStyle) next.eyebrowStyle = 'reta';
        if (['chanel', 'longo_liso', 'longo_ondulado', 'rabo_cavalo', 'preso_executivo'].includes(next.hairStyle3D)) {
          next.hairStyle3D = 'topete';
        }
      }
      return createAvatarConfigFromDNA(next);
    });
  };

  const patchMorph = (key: keyof FacialMorphs, value: number) => {
    setAvatar((prev) => {
      const norm = normalizeAvatarConfig(prev);
      return createAvatarConfigFromDNA({
        ...norm,
        faceMorphs: { ...norm.faceMorphs, [key]: value },
      });
    });
  };

  const handleSelectOutfit = (outfitId: OutfitStyle3D) => {
    const isSport = outfitId === 'polo_clube' || outfitId === 'agasalho_clube' || outfitId === 'corta_vento';
    patchDNA({
      outfitStyle3D: outfitId,
      suitPalette: isSport ? 'clube' : dna.suitPalette === 'clube' ? 'marinho' : dna.suitPalette,
    });
    setCreatorAnim('wave');
    window.setTimeout(() => setCreatorAnim('idle'), 900);
  };

  const handleRandomize = () => {
    const nextSeed = randSeed + 17;
    setRandSeed(nextSeed);
    const randomDna = generateUniqueCharacterDNA({
      role: 'manager',
      seed: nextSeed,
      accentColor: activeBrand.primaryColor,
      usedDNAs: [avatar],
      forceGender: dna.gender,
    });
    setAvatar(randomDna);
    setCreatorAnim('wave');
    window.setTimeout(() => setCreatorAnim('idle'), 900);
  };

  const visibleHairs = useMemo(() => {
    if (dna.gender === 'female') {
      return HAIR_STYLES.filter((h) => h.group === 'Fem' || h.group === 'Unissex');
    }
    return HAIR_STYLES.filter((h) => h.group === 'Masc' || h.group === 'Unissex');
  }, [dna.gender]);

  const existingClub = existingSave
    ? existingSave.clubs.find((c) => c.id === existingSave.userClubId) ?? existingSave.clubs[0]
    : null;

  const existingStanding = useMemo(() => {
    if (!existingSave || !existingClub) return null;
    const table = calculateStandings(existingSave.clubs, existingSave.fixtures);
    const rank = table.findIndex((r) => r.clubId === existingClub.id) + 1;
    return { rank, row: table[rank - 1] };
  }, [existingSave, existingClub]);

  const existingNextOpponent = useMemo(() => {
    if (!existingSave || !existingClub) return null;
    const fx = existingSave.fixtures.find(
      (f) =>
        f.round === existingSave.currentRound &&
        !f.played &&
        (f.homeClubId === existingClub.id || f.awayClubId === existingClub.id)
    );
    if (!fx) return null;
    const oppId = fx.homeClubId === existingClub.id ? fx.awayClubId : fx.homeClubId;
    return existingSave.clubs.find((c) => c.id === oppId) ?? null;
  }, [existingSave, existingClub]);

  const powerInfo = getBargainingPower(managerLevel);

  // Dedicated career step: no sidebar competing for space on landscape phones.
  if (step === 'choose_club') {
    return (
      <div className="career-club-screen">
        <header className="career-club-header">
          <button type="button" className="career-back" onClick={() => setStep('creator')}>
            <ArrowLeft size={18} aria-hidden="true" /> <span>Voltar</span>
          </button>
          <div className="career-club-heading">
            <span className="career-eyebrow">NOVA CARREIRA · ETAPA 2 DE 2</span>
            <h1>Escolha seu clube</h1>
          </div>
          <label className="career-database">
            <span>Banco de dados</span>
            <select value={selectedPackId} onChange={(e) => {
              const id = e.target.value;
              const pack = careerPacks.find((p) => p.meta.id === id) ?? null;
              const nextDiv: DivisionId = 'A';
              const clubs = !pack || packHasDivisions(pack)
                ? getDivisionPreviewClubs(nextDiv, pack)
                : buildClubsFromCommunityPack(pack);
              setSelectedPackId(id);
              setStartingDivision(nextDiv);
              setSelectedClubId(clubs[0]?.id ?? '');
              setClubSearch('');
            }}>
              <option value={OFFICIAL_DEFAULT_PACK_META.id}>{OFFICIAL_DEFAULT_PACK_META.name}</option>
              {careerPacks.map((pack) => <option key={pack.meta.id} value={pack.meta.id}>{pack.meta.name}</option>)}
            </select>
          </label>
        </header>
        <div className="career-club-body">
          <section className="career-club-browser" aria-label="Clubes disponíveis">
            <div className="career-list-toolbar">
              <span>{filteredClubs.length} {filteredClubs.length === 1 ? 'clube' : 'clubes'}</span>
              {supportsDivisions && (
                <div className="flex items-center gap-1" role="group" aria-label="Escolher divisão">
                  {(['A', 'B', 'C'] as const).map(div => (
                    <button
                      key={div}
                      type="button"
                      onClick={() => {
                        setStartingDivision(div);
                        const nextList = getDivisionPreviewClubs(div, selectedPack);
                        setSelectedClubId(nextList[0]?.id ?? '');
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-black cursor-pointer ${
                        startingDivision === div
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 border border-slate-700'
                      }`}
                    >
                      Série {div}
                    </button>
                  ))}
                </div>
              )}
              <label className="career-search">
                <Search size={16} aria-hidden="true" />
                <input type="search" aria-label="Buscar clube ou cidade" placeholder="Buscar clube" value={clubSearch} onChange={(e) => setClubSearch(e.target.value)} />
              </label>
            </div>
            <div className="career-club-scroll" role="group" aria-label="Escolha um clube">
              {filteredClubs.map((club) => {
                const selected = club.id === activeClub?.id;
                return (
                  <button type="button" key={club.id} aria-pressed={selected} onClick={() => setSelectedClubId(club.id)} className={`career-club-card${selected ? ' is-selected' : ''}`}>
                    <ClubBadge club={club} size={32} />
                    <span className="career-club-copy">
                      <span className="career-club-name">{club.name}</span>
                      <span className="career-club-city">{club.city}</span>
                    </span>
                    <span className="career-selection-mark" aria-hidden="true">{selected && <Check size={16} strokeWidth={2.5} />}</span>
                  </button>
                );
              })}
              {!filteredClubs.length && <p className="career-empty">Nenhum clube encontrado. Tente outro nome ou cidade.</p>}
            </div>
          </section>
          <section className="career-club-detail" aria-label="Clube selecionado">
            {activeClub ? <>
              <div className="career-detail-content">
                <div className="career-detail-accent" style={{ background: activeClub.primaryColor }} />
                <span className="career-eyebrow">CLUBE SELECIONADO</span>
                <div className="career-detail-identity">
                  <ClubBadge club={activeClub} size={48} />
                  <div><h2>{activeClub.name}</h2><p>{activeClub.city}{startingOverall != null && ` · Titulares ${startingOverall} OVR`}</p></div>
                </div>
                <dl className="career-detail-stats">
                  <div><dt>Reputação</dt><dd>{activeClub.reputation}/100</dd></div>
                  <div><dt>Orçamento</dt><dd>R$ {activeClub.budgetMillions} mi</dd></div>
                  <div><dt>Estádio</dt><dd>Nível {activeClub.facilities.stadium.level}</dd></div>
                  <div><dt>Técnico atual</dt><dd>{activeClub.manager.stars}/5 <Star size={12} fill="currentColor" aria-hidden="true" /></dd></div>
                </dl>
                <p className="career-president">Presidente: {activeClub.presidentName}</p>
              </div>
              <div className="career-detail-footer">
                <button type="button" className="career-confirm" onClick={() => { if (!validateName()) return; onStartNewSave({
                  managerName: managerName.trim(), managerNationality, managerLevel,
                  managerAvatar: { ...avatar, accentColor: activeClub.primaryColor },
                  userClubId: activeClub.id, customPack: selectedPack, startingDivision: supportsDivisions ? startingDivision : 'A',
                }); }}>Assumir clube <ChevronRight size={18} aria-hidden="true" /></button>
                <span>Próximo: reunião com a diretoria</span>
              </div>
            </> : <p className="career-empty">Não há clubes disponíveis neste banco de dados.</p>}
          </section>
        </div>
      </div>
    );
  }


  return (
    <div className="career-safe-shell h-full w-full bg-[#080C15] text-slate-100 flex overflow-hidden relative">
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 75% 25%, rgba(16, 185, 129, 0.28), transparent 48%), radial-gradient(circle at 20% 85%, rgba(14, 165, 233, 0.16), transparent 42%)',
        }}
      />

      {/* SIDEBAR HUD ESQUERDA (Compacta para maximizar o Estúdio 3D em telas landscape!) */}
      <aside className="w-[174px] bg-[#0C1321]/95 border-r border-slate-800/90 flex flex-col justify-between p-2.5 relative z-10 shrink-0">
        <div className="space-y-3.5 min-h-0 overflow-y-auto">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800/90">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center font-black text-sm text-white shadow-lg">
              GF
            </div>
            <div>
              <div className="text-sm font-black tracking-wide text-white leading-none">
                GESTÃO <span className="text-emerald-400">26</span>
              </div>
              <div className="text-[9px] text-slate-400 uppercase tracking-widest mt-0.5">
                v{GAME_VERSION}
              </div>
            </div>
          </div>

          <nav className="space-y-1.5">
            {existingSave && existingClub && (
              <>
              <button
                onClick={onContinueSave}
                className="w-full p-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-left flex items-center justify-between shadow-lg cursor-pointer transition"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-black uppercase leading-none">Continuar</div>
                    <div className="text-[10px] font-bold opacity-80 truncate mt-0.5">
                      {existingClub.shortName} • Rodada {existingSave.currentRound}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
              </>
            )}

            {onRestoreSave&&<button type="button" onClick={()=>setStep('checkpoints')} aria-pressed={step==='checkpoints'}
              className="w-full px-3 py-2 rounded-lg text-left text-xs font-bold flex items-center gap-2 border border-slate-800 bg-[#111929] hover:border-slate-600 aria-pressed:bg-emerald-500/15 aria-pressed:border-emerald-500/50 aria-pressed:text-emerald-300">
              <FolderOpen size={16} className="text-emerald-400"/>Meus saves<ChevronRight size={14} className="ml-auto opacity-60"/>
            </button>}

            <button
              onClick={() => setStep('menu')}
              className={`w-full px-3 py-2 rounded-lg text-left text-xs font-bold flex items-center justify-between border cursor-pointer transition ${
                step === 'menu'
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#111929]/80 border-slate-800 text-slate-200 hover:border-slate-600'
              }`}
            >
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                Início
              </span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setStep('creator')}
              className={`w-full px-3 py-2 rounded-lg text-left text-xs font-bold flex items-center justify-between border cursor-pointer transition ${
                step === 'creator'
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#111929]/80 border-slate-800 text-slate-200 hover:border-slate-600'
              }`}
            >
              <span className="flex items-center gap-2">
                <UserCog className="w-4 h-4 text-sky-400" />
                Nova carreira
              </span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setStep('mods')}
              className={`w-full px-3 py-2 rounded-lg text-left text-xs font-bold flex items-center justify-between border cursor-pointer transition ${
                step === 'mods'
                  ? 'bg-blue-500/20 border-blue-500/50 text-blue-300'
                  : 'bg-[#111929]/80 border-slate-800 text-slate-200 hover:border-slate-600'
              }`}
            >
              <span className="flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-400" />
                Mods e bases
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                {careerPacks.length + 1}
              </span>
            </button>
            <button type="button" onClick={()=>setStep('changelog')} aria-pressed={step==='changelog'} className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-300 hover:bg-slate-800"><History size={16}/>Atualizações</button>
          </nav>
        </div>

      </aside>

      {/* PAINEL DIREITO HUD */}
      <main className="flex-1 min-w-0 p-3 overflow-hidden relative z-10 flex flex-col">
        {step==='checkpoints'&&onRestoreSave&&<div className="flex-1 min-w-0 min-h-0"><CheckpointView onContinue={onContinueSave} onDeleteSave={onDeleteSave} save={existingSave} onRestore={onRestoreSave}/></div>}
        {step === 'changelog' && <ChangelogView/>}
        {step === 'menu' && (
          <div className="h-full grid grid-cols-12 grid-rows-12 gap-3 overflow-hidden">
            {existingSave && existingClub && existingStanding ? (
              <>
                <div className="col-span-7 row-span-8 bg-[#0F172A]/95 border border-slate-800 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: existingClub.primaryColor }} />
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                      CARREIRA EM ANDAMENTO
                    </span>
                    <span className="text-[11px] font-bold text-slate-300">
                      {formatBrDate(existingSave.currentDateIso)} • Rodada {existingSave.currentRound}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5 my-2">
                    <ClubBadge club={existingClub} size={58} />
                    <div className="min-w-0 flex-1">
                      <div className="text-lg font-black text-white truncate">{existingClub.name}</div>
                      <div className="text-xs text-slate-300 mt-0.5">
                        {existingSave.managerName} • {existingSave.leagueName} {existingSave.seasonYear}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[10px]">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black">
                          {existingStanding.rank}º lugar ({existingStanding.row?.points ?? 0} pts)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300 font-bold">
                          Diretoria {existingSave.boardConfidence}%
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-bold">
                          Torcida {existingSave.fanConfidence}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {existingNextOpponent && (
                    <div className="bg-[#090D16] border border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <ClubBadge club={existingNextOpponent} size={22} />
                        <div className="text-[11px] truncate">
                          <span className="text-slate-400">Próximo: </span>
                          <span className="font-bold text-white">{existingNextOpponent.name}</span>
                          <span className="text-amber-400 font-bold ml-1">({existingNextOpponent.manager.stars}★)</span>
                        </div>
                      </div>
                      <button
                        onClick={onContinueSave}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] uppercase cursor-pointer shrink-0"
                      >
                        Carregar ▶
                      </button>
                    </div>
                  )}
                </div>

                <div className="col-span-5 row-span-8 bg-[#0F172A]/95 border border-slate-800 rounded-xl p-3 flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-extrabold uppercase text-sky-400">
                      Prancheta Ativa ({existingClub.tactic.formation})
                    </span>
                    <span className="text-[10px] text-slate-400">Fam. {existingClub.tactic.familiarity}%</span>
                  </div>
                  <div className="flex-1 fm-pitch-vertical rounded-lg border border-emerald-700/60 relative overflow-hidden">
                    <div className="absolute inset-2 border border-white/20 rounded pointer-events-none" />
                    <div className="absolute inset-x-2 top-1/2 h-px bg-white/20 pointer-events-none" />
                    {existingClub.tactic.slots.map((s) => (
                      <div
                        key={s.slotIndex}
                        style={{ left: `${s.x}%`, top: `${s.y}%`, backgroundColor: existingClub.primaryColor }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border border-white shadow"
                      />
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="col-span-12 row-span-8 bg-[#0F172A]/95 border border-slate-800 rounded-xl p-5 flex items-center justify-between gap-5">
                <div className="space-y-3 max-w-lg">
                  <div className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                    TEMPORADA 2026 • VERSÃO 0.10 (MOTOR ESPACIAL + CIDADE 2.5D)
                  </div>
                  <h1 className="text-2xl font-black text-white leading-tight">
                    Crie seu técnico, vista o escudo do clube e domine a prancheta.
                  </h1>
                  <p className="text-xs text-slate-400">
                    Motor espacial com física de bola, 9 cutscenes interativas, complexo esportivo 2.5D com
                    cidade e iluminação por horário, mercado completo e retratos 2D Anti-Clone.
                  </p>
                  <button
                    onClick={() => setStep('creator')}
                    className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Criar Técnico & Nova Carreira
                  </button>
                </div>

                <Avatar3D
                  config={avatar}
                  clubBrand={activeBrand}
                  mood="feliz"
                  animation="idle"
                  cameraFocus="bust"
                  scenePreset="studio"
                  interactive={false}
                  use3D={false}
                  width={205}
                  height={210}
                />
              </div>
            )}

            <div className="col-span-4 row-span-4 bg-[#0F172A]/95 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
              <div className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-blue-400" />
                Database Ativa
              </div>
              <div>
                <div className="text-xs font-bold text-white truncate">
                  {existingSave?.activePackMeta.name ?? OFFICIAL_DEFAULT_PACK_META.name}
                </div>
                <div className="text-[10px] text-slate-400">Série A + Copa Nacional Mata-Mata</div>
              </div>
            </div>

            <div
              onClick={() => setStep('creator')}
              className="col-span-4 row-span-4 bg-[#0F172A]/95 hover:border-emerald-500/50 border border-slate-800 rounded-xl p-3 flex flex-col justify-between cursor-pointer transition"
            >
              <div className="text-[10px] font-extrabold uppercase text-emerald-400 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Estúdio do Técnico
              </div>
              <div>
                <div className="text-xs font-bold text-white">Rosto, Cabelo, Barba, Óculos & Escudo</div>
                <div className="text-[10px] text-slate-400">Anti-Clone em 100% dos 20 clubes!</div>
              </div>
            </div>

            <div
              onClick={() => setStep('mods')}
              className="col-span-4 row-span-4 bg-[#0F172A]/95 hover:border-blue-500/50 border border-slate-800 rounded-xl p-3 flex flex-col justify-between cursor-pointer transition"
            >
              <div className="text-[10px] font-extrabold uppercase text-blue-400 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Comunidade Online
              </div>
              <div>
                <div className="text-xs font-bold text-white">Importar Mods (.json)</div>
                <div className="text-[10px] text-slate-400">Por URL online ou arquivo local</div>
              </div>
            </div>
          </div>
        )}

        {/* PASSO 1 DA NOVA CARREIRA: ESTÚDIO CRIADOR 3D MODULAR COMPLETO (4 ABAS + CÂMERA INTELIGENTE!) */}
        {step === 'creator' && (
          <div className="h-full grid grid-cols-12 gap-2.5 overflow-hidden">
            {/* Esquerda (4 cols): Palco 3D Close-Up + Nome + Barganha */}
            <div className="col-span-4 bg-[#0F172A]/95 border border-slate-800 rounded-xl p-2.5 flex flex-col items-center justify-between gap-1.5 overflow-hidden">
              <div className="w-full flex items-center justify-between gap-1">
                <span className="text-[10px] font-black uppercase text-emerald-400 whitespace-nowrap">
                  Estúdio do Técnico
                </span>
                <button
                  onClick={handleRandomize}
                  title="Gerar técnico único aleatório"
                  className="text-[9.5px] px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/40 text-emerald-300 font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Dices className="w-3 h-3" />
                  Aleatório
                </button>
              </div>

              <Avatar3D
                config={avatar}
                clubBrand={activeBrand}
                mood="feliz"
                animation={creatorAnim}
                cameraFocus={studioFocus}
                scenePreset="studio"
                interactive={false}
                showControls={false}
                use3D={false}
                width={210}
                height={224}
              />

              <div className="w-full space-y-1">
                <input
                  ref={nameInput}
                  aria-label="Nome do treinador" aria-invalid={nameError} aria-describedby={nameError ? "manager-name-error" : undefined}
                  value={managerName}
                  onChange={(e) => { setManagerName(e.target.value); if (e.target.value.trim().length >= 2) setNameError(false); }}
                  className="w-full bg-[#090D16] border border-slate-700 rounded-lg px-2 py-1 text-xs text-white text-center font-bold focus:outline-none focus:border-emerald-400"
                  placeholder="Digite o nome do treinador"
                />
                {nameError && <p id="manager-name-error" role="alert" className="text-[10px] text-rose-300">Informe o nome do treinador (mínimo 2 caracteres).</p>}
                <div className="bg-[#090D16] border border-slate-800 rounded-lg px-2 py-1 flex items-center justify-between text-[9.5px]">
                  <span className="font-black text-amber-300 truncate">{powerInfo.label}</span>
                  <span className="text-slate-400 shrink-0">
                    <strong className="text-emerald-400">{powerInfo.pct}%</strong> • {dna.age}a
                  </span>
                </div>
              </div>
            </div>

            {/* Direita (8 cols): 4 Abas Profissionais de Customização Real sem truncamento! */}
            <div className="col-span-8 bg-[#0F172A]/95 border border-slate-800 rounded-xl p-2.5 flex flex-col justify-between overflow-hidden gap-2">
              {/* Barra de 4 Abas */}
              <div className="grid grid-cols-4 gap-1.5 shrink-0">
                {(
                  [
                    ['rosto', 'Rosto', Eye],
                    ['cabelo', 'Cabelo & Barba', Scissors],
                    ['oculos', 'Óculos', Glasses],
                    ['traje', 'Traje & Nível', Shirt],
                  ] as const
                ).map(([id, label, Icon]) => {
                  const active = creatorTab === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setCreatorTab(id)}
                      className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 border cursor-pointer transition whitespace-nowrap ${
                        active
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow'
                          : 'bg-[#090D16] text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Conteúdo da Aba Selecionada */}
              <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
                {/* ABA 1: ROSTO, GÊNERO, IDADE, PELE, OLHOS & MORPHS 3D */}
                {creatorTab === 'rosto' && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Gênero</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              ['male', 'Masculino'],
                              ['female', 'Feminino'],
                            ] as const
                          ).map(([g, lbl]) => (
                            <button
                              key={g}
                              onClick={() => patchDNA({ gender: g })}
                              className={`py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                                dna.gender === g
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                  : 'bg-[#090D16] border-slate-800 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[10px] uppercase font-bold text-slate-400 mb-1">
                          <span>Idade</span>
                          <span className="text-emerald-400 font-black">{dna.age} anos</span>
                        </div>
                        <input
                          type="range"
                          min={25}
                          max={70}
                          value={dna.age}
                          onChange={(e) => patchDNA({ age: Number(e.target.value) })}
                          className="w-full accent-emerald-400 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Tom de Pele (8 tons)</div>
                      <div className="flex flex-wrap gap-2">
                        {SKIN_TONES.map((st) => {
                          const sel = dna.skinColor.toLowerCase() === st.hex.toLowerCase();
                          return (
                            <button
                              key={st.hex}
                              title={st.label}
                              onClick={() => patchDNA({ skinColor: st.hex })}
                              style={{ backgroundColor: st.hex }}
                              className={`w-7 h-7 rounded-full border-2 cursor-pointer transition ${
                                sel ? 'border-emerald-400 scale-110 ring-2 ring-emerald-400/50' : 'border-slate-600'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                          Formato dos Olhos ({EYE_STYLES.length})
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {EYE_STYLES.map((es) => {
                            const sel = dna.eyeStyle === es.id;
                            return (
                              <button
                                key={es.id}
                                onClick={() => patchDNA({ eyeStyle: es.id })}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border text-left truncate cursor-pointer ${
                                  sel
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                    : 'bg-[#090D16] border-slate-800 text-slate-200 hover:border-slate-600'
                                }`}
                              >
                                {es.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                          Sobrancelha ({EYEBROW_STYLES.length})
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {EYEBROW_STYLES.map((eb) => {
                            const sel = dna.eyebrowStyle === eb.id;
                            return (
                              <button
                                key={eb.id}
                                onClick={() => patchDNA({ eyebrowStyle: eb.id })}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border text-left truncate cursor-pointer ${
                                  sel
                                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                                    : 'bg-[#090D16] border-slate-800 text-slate-200 hover:border-slate-600'
                                }`}
                              >
                                {eb.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Cor dos Olhos</div>
                      <div className="flex flex-wrap gap-1.5">
                        {EYE_COLORS.map((ec) => {
                          const sel = dna.eyeColor === ec.id;
                          return (
                            <button
                              key={ec.id}
                              onClick={() => patchDNA({ eyeColor: ec.id })}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1.5 cursor-pointer ${
                                sel
                                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                  : 'bg-[#090D16] border-slate-800 text-slate-300'
                              }`}
                            >
                              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: ec.inner }} />
                              {ec.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                        Estrutura Facial (Presets + Escultura em Tempo Real)
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 mb-2">
                        {FACE_PRESETS.map((fp) => (
                          <button
                            key={fp.label}
                            onClick={() => patchDNA({ faceMorphs: { ...fp.morphs } })}
                            className="py-1 px-2 rounded bg-[#090D16] hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
                          >
                            {fp.label}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 bg-[#090D16] border border-slate-800 rounded-lg p-2">
                        {(
                          [
                            ['jawWidth', 'Largura do Maxilar'],
                            ['noseWidth', 'Largura do Nariz'],
                            ['browHeavy', 'Arcada Sobrancelha'],
                            ['shoulderBuild', 'Porte dos Ombros'],
                          ] as const
                        ).map(([mKey, mLbl]) => (
                          <div key={mKey}>
                            <div className="flex justify-between text-[9.5px] text-slate-400">
                              <span>{mLbl}</span>
                              <span className="text-emerald-300 font-bold">
                                {Math.round(dna.faceMorphs[mKey] * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={-80}
                              max={90}
                              value={Math.round(dna.faceMorphs[mKey] * 100)}
                              onChange={(e) => patchMorph(mKey, Number(e.target.value) / 100)}
                              className="w-full accent-emerald-400 cursor-pointer h-1.5"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* ABA 2: CABELO (20 ESTILOS) + COR + GRISALHO % + BARBA (10 ESTILOS) */}
                {creatorTab === 'cabelo' && (
                  <>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                        Corte de Cabelo ({visibleHairs.length} opções)
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {visibleHairs.map((h) => {
                          const sel = dna.hairStyle3D === h.id;
                          return (
                            <button
                              key={h.id}
                              onClick={() => patchDNA({ hairStyle3D: h.id })}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border text-left truncate cursor-pointer ${
                                sel
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                  : 'bg-[#090D16] text-slate-200 border-slate-800 hover:border-slate-600'
                              }`}
                            >
                              {h.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2.5 items-center">
                      <div className="col-span-7">
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Cor do Cabelo / Barba</div>
                        <div className="flex flex-wrap gap-1.5">
                          {HAIR_COLORS.map((hc) => {
                            const sel = dna.hairColor.toLowerCase() === hc.hex.toLowerCase();
                            return (
                              <button
                                key={hc.hex}
                                title={hc.label}
                                onClick={() => patchDNA({ hairColor: hc.hex })}
                                style={{ backgroundColor: hc.hex }}
                                className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                                  sel ? 'border-emerald-400 scale-110 ring-2 ring-emerald-400/50' : 'border-slate-600'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>
                      <div className="col-span-5">
                        <div className="flex justify-between text-[10px] uppercase font-bold text-slate-400 mb-1">
                          <span>Fios Grisalhos</span>
                          <span className="text-sky-300 font-black">{dna.greyHairPct}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={dna.greyHairPct}
                          onChange={(e) => patchDNA({ greyHairPct: Number(e.target.value) })}
                          className="w-full accent-sky-400 cursor-pointer"
                        />
                      </div>
                    </div>

                    {dna.gender === 'male' && (
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                          Barba & Bigode (10 estilos)
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {BEARD_STYLES.map((b) => {
                            const sel = dna.beardStyle3D === b.id;
                            return (
                              <button
                                key={b.id}
                                onClick={() => patchDNA({ beardStyle3D: b.id })}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border text-left truncate cursor-pointer ${
                                  sel
                                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                                    : 'bg-[#090D16] text-slate-200 border-slate-800 hover:border-slate-600'
                                }`}
                              >
                                {b.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* ABA 3: ÓCULOS 3D (8 MODELOS ALINHADOS MILIMETRICAMENTE!) */}
                {creatorTab === 'oculos' && (
                  <div className="space-y-3">
                    <div className="text-[10px] uppercase font-bold text-sky-400">
                      Modelos de Óculos ({GLASSES_STYLES.length} opções)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {GLASSES_STYLES.map((g) => {
                        const sel = dna.glassesStyle3D === g.id;
                        return (
                          <button
                            key={g.id}
                            onClick={() => patchDNA({ glassesStyle3D: g.id })}
                            className={`p-2.5 rounded-xl border text-left flex items-center justify-between cursor-pointer transition ${
                              sel
                                ? 'bg-sky-500/20 border-sky-400 text-white shadow'
                                : 'bg-[#090D16] border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <span className="text-xs font-extrabold">{g.label}</span>
                            {sel && <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 font-black">ATIVO</span>}
                          </button>
                        );
                      })}
                    </div>
                    <div className="bg-[#090D16] border border-slate-800 rounded-lg p-2.5 text-[10.5px] text-slate-400">
                      Cada dirigente e técnico adversário também recebe combinações únicas via sistema Anti-Clone.
                    </div>
                  </div>
                )}

                {/* ABA 4: TRAJE (6 MODELOS + ESCUDO REAL) + PALETA + CAMISA + NÍVEL DE CARREIRA */}
                {creatorTab === 'traje' && (
                  <>
                    <div>
                      <div className="flex items-center justify-between text-[10px] uppercase font-bold text-slate-400 mb-1">
                        <span>Traje (c/ Escudo Real do Clube)</span>
                        <span className="text-emerald-400 font-bold">Prévia: {activeBrand.shortName}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {OUTFIT_STYLES.map((o) => {
                          const sel = dna.outfitStyle3D === o.id;
                          return (
                            <button
                              key={o.id}
                              onClick={() => handleSelectOutfit(o.id)}
                              className={`p-1.5 rounded-lg border text-left cursor-pointer transition ${
                                sel
                                  ? 'bg-emerald-500/20 border-emerald-400'
                                  : 'bg-[#090D16] border-slate-800 hover:border-slate-600'
                              }`}
                            >
                              <div className="text-[10.5px] font-black text-white truncate">{o.label}</div>
                              <div className="text-[8.5px] text-slate-400 leading-tight line-clamp-2 mt-0.5">{o.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-7">
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Cor / Paleta do Traje</div>
                        <div className="flex flex-wrap gap-1">
                          {SUIT_PALETTES.map((sp) => {
                            const sel = dna.suitPalette === sp.id;
                            const swatch = sp.main === '__CLUB__' ? activeBrand.primaryColor : sp.main;
                            return (
                              <button
                                key={sp.id}
                                onClick={() => patchDNA({ suitPalette: sp.id })}
                                className={`px-2 py-1 rounded text-[9.5px] font-bold border flex items-center gap-1 cursor-pointer ${
                                  sel
                                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                                    : 'bg-[#090D16] text-slate-200 border-slate-800'
                                }`}
                              >
                                <span className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0" style={{ backgroundColor: swatch }} />
                                {sp.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="col-span-5">
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Camisa Social</div>
                        <div className="grid grid-cols-3 gap-1">
                          {SHIRT_COLORS.map((sc) => {
                            const sel = dna.shirtColor === sc.id;
                            const shortLbl = sc.id === 'azul_clara' ? 'Azul' : sc.label;
                            return (
                              <button
                                key={sc.id}
                                onClick={() => patchDNA({ shirtColor: sc.id })}
                                className={`py-1 px-1 rounded text-[9.5px] font-bold border cursor-pointer text-center ${
                                  sel
                                    ? 'bg-sky-400 text-slate-950 border-sky-300'
                                    : 'bg-[#090D16] text-slate-300 border-slate-800'
                                }`}
                              >
                                {shortLbl}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Nível do Técnico -> Impacta direto na negociação de objetivos! */}
                    <div>
                      <div className="text-[10px] uppercase font-bold text-amber-400 mb-1">
                        Nível do Treinador (Poder de Barganha na Sala da Presidência)
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['amador', 'regional', 'profissional'] as ManagerExperienceLevel[]).map((lvl) => {
                          const info = getBargainingPower(lvl);
                          const sel = managerLevel === lvl;
                          return (
                            <button
                              key={lvl}
                              onClick={() => setManagerLevel(lvl)}
                              className={`p-1.5 rounded-lg border text-left cursor-pointer transition ${
                                sel ? 'bg-emerald-500/15 border-emerald-400' : 'bg-[#090D16] border-slate-800 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-black text-white capitalize">{lvl}</span>
                                <span className="text-[10px] font-black text-amber-300">{info.pct}%</span>
                              </div>
                              <p className="text-[8.5px] text-slate-400 mt-0.5 leading-snug line-clamp-2">{info.desc}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Rodapé do Estúdio: Nacionalidade + Avançar para Escolha do Clube */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800 shrink-0">
                <select
                  value={managerNationality}
                  onChange={(e) => setManagerNationality(e.target.value)}
                  className="bg-[#090D16] border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white"
                >
                  <option>Brasil</option>
                  <option>Argentina</option>
                  <option>Portugal</option>
                  <option>Uruguai</option>
                  <option>Espanha</option>
                </select>
                <button
                  onClick={() => { if (validateName()) { setClubSearch(''); setStep('choose_club'); } }}
                  className="px-5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                >
                  Próximo: Escolher Clube ▶
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 'mods' && (
          <CommunityWorkshop
            communityPacks={communityPacks}
            onImportPack={onImportPack}
            onSelectPack={(pack) => {
              setSelectedPackId(pack.meta.id);
              setSelectedClubId(pack.clubs[0]?.id ?? '');
              setStep('creator');
            }}
          />
        )}
      </main>
    </div>
  );
};
