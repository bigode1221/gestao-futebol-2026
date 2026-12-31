import {updateDefaultCoachPlan} from './coachTactics';
import {desk} from './press/model';
import {migrateAttendance} from './press/attendance';
import {schedulePress} from './press/session';
import {careerKey} from './careerKeys';
import {deleteActive,readActive,writeActive} from './careerDb';
import { ensureFootProfile } from './roles';
import { initializeAcademy } from './database';
import { collectMail } from './mail';
import { expireOldPress, getNextUserFixture } from './seasonEngine';
import { ensureAcademyShirtNumbers, ensureClubShirtNumbers } from './shirtNumbers';
import { mergePressAccounts } from './pressBank';
import { extraAttributes } from './phase2Match';
import {fixtureKickoff} from './fixtureTime';
import {pct} from './confidence';
import { contractOf, repairTactics } from './transferMarket';
import { getDefaultSeasonObjective } from './careerEvents';
import {
  createAvatarConfigFromDNA,
  enforceAntiCloneAcrossClubs,
  normalizeAvatarConfig,
} from './characterDNA';
import { createInitialFacilities } from './facilities';
import { DEFAULT_MANAGER_AVATAR, restoreNationalCup } from './seasonEngine';
import { initCareerMemory } from './careerMemory';
import { createInitialWorldState } from './worldDivisions';
import { compactSaveForStorage, compressCareer } from './performance';
import type { CommunityPackData, GameSave } from './types';

import {decodeCareer} from './careerCodec';
import { inflateSync, strFromU8, strToU8 } from 'fflate';
function encode(save:GameSave){
  compactSaveForStorage(save);
  const bytes=compressCareer(strToU8(JSON.stringify(save)));
  let data='';
  for(let i=0;i<bytes.length;i+=16384)data+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return 'c:'+btoa(data);
}
function decode(raw:string):GameSave{
  if(raw.startsWith('c:'))return decodeCareer(Uint8Array.from(atob(raw.slice(2)),c=>c.charCodeAt(0)));
  return JSON.parse(raw.startsWith('z:')?strFromU8(inflateSync(Uint8Array.from(atob(raw.slice(2)),c=>c.charCodeAt(0)))):raw);
}
const LEGACY_KEY='gestao_futebol_save_v1';
const SAVE_KEY = careerKey(LEGACY_KEY);
const previousKeys=SAVE_KEY===LEGACY_KEY?[]:[LEGACY_KEY,LEGACY_KEY+'_previous'];
const PACKS_KEY = 'gestao_futebol_community_packs_v1';

let pendingTimer: number | null = null;
let pendingSave:GameSave|null=null;
const BACKUP_KEY=SAVE_KEY+'_previous';
export type SaveResult = { ok: boolean; message?: string };
export function flushSave(): SaveResult|Promise<SaveResult> {
  if (pendingTimer !== null) { window.clearTimeout(pendingTimer); pendingTimer = null; }
  if (!pendingSave) return { ok: true };
  const save = pendingSave;
  pendingSave=null;
  const finish=(ok:boolean):SaveResult=>{
    const result=ok?{ok}:{ok,message:'Não foi possível gravar o save. Libere espaço e tente novamente.'};
    if(!ok&&!pendingSave&&revision===saveRevision)pendingSave=save;
    window.dispatchEvent(new CustomEvent('gestao-save-status',{detail:result}));
    return result;
  };
  const revision=saveRevision;
  if(typeof indexedDB!=='undefined')return writeActive(save).then(()=>finish(true),()=>finish(false));
  try {
    const data=encode(save),old=localStorage.getItem(SAVE_KEY);
    localStorage.setItem(SAVE_KEY,data);
    if(old && old.length<1_600_000 && old!==data && savedId(old)===save.id){
      try { localStorage.setItem(BACKUP_KEY, old); } catch { /* backup opcional */ }
    }
    return finish(true);
  } catch {return finish(false);}
}
let saveRevision=0;
export function saveGameNow(save:GameSave){
  saveRevision++;
  pendingSave=save;
  return flushSave();
}
export async function restoreGameNow(save:GameSave){
  const previous=pendingSave;
  const result=await saveGameNow(save);
  if(!result.ok&&pendingSave===save)pendingSave=previous;
  return result;
}
export function saveGameAsync(save: GameSave): void {
  saveRevision++;
  pendingSave=save;
  if(pendingTimer!==null)window.clearTimeout(pendingTimer);
  pendingTimer=window.setTimeout(flushSave,250);
}
if(typeof window!=='undefined'){window.addEventListener('pagehide',flushSave);document.addEventListener('visibilitychange',()=>{if(document.hidden)flushSave();});}

/**
 * Migra automaticamente saves criados na v0.1 para a v0.2 sem perder progresso!
 */
export function migrateSave(raw: GameSave): GameSave {
  if(!raw||typeof raw.id!=='string'||!Array.isArray(raw.clubs)||!raw.clubs.length||!Array.isArray(raw.fixtures)||!raw.clubs.some(c=>c.id===raw.userClubId)||raw.clubs.some(c=>!Array.isArray(c.players)||!c.tactic||!c.manager))throw Error('Save inválido');
  const save = structuredClone(raw);
  const oldVersion=save.schemaVersion??1;

  for (const club of save.clubs) {
    ensureClubShirtNumbers(club);
    club.players.forEach(ensureFootProfile);
    club.preparationThrough ??= save.currentDateIso;
    if (club.savedLineups) {
      const entries = (['titular', 'misto', 'reserva'] as const).flatMap(key => {
        const ids = club.savedLineups?.[key];
        return Array.isArray(ids) ? [[key, ids.slice(0, 11).map(id => typeof id === 'string' ? id : null)] as const] : [];
      });
      club.savedLineups = Object.fromEntries(entries);
    }
    if (club.activeLineupPreset && !['titular', 'misto', 'reserva'].includes(club.activeLineupPreset))
      delete club.activeLineupPreset;
    club.facilities={...createInitialFacilities(club.reputation),...club.facilities};
    if (!club.youthSub18 || !club.youthSub20) initializeAcademy(club,save.seasonYear);
    else ensureAcademyShirtNumbers(club);
    club.youthSub18?.forEach(ensureFootProfile);
    club.youthSub20?.forEach(ensureFootProfile);
    if (!club.ticketPrice) club.ticketPrice = Math.round(45 + (club.reputation - 65) * 1.4);
    if (!club.trainingFocus) club.trainingFocus = 'balanceado';
    if (!club.assistant) club.assistant = { name: 'Leandro Silva', stars: 3, specialty: 'Tática' };
    if (!club.rivalClubIds) {
      club.rivalClubIds = save.clubs.filter((o) => o.id !== club.id && o.city === club.city).map((o) => o.id);
    }
    if (!club.presidentName) club.presidentName = 'Roberto Vasconcelos';
    if (!club.presidentAvatar) {
      club.presidentAvatar = { ...DEFAULT_MANAGER_AVATAR, hairColor: '#94A3B8', glasses: 'classico', accentColor: club.primaryColor };
    }
    if (!club.savedTactics || club.savedTactics.length === 0) {
      club.savedTactics = [structuredClone(club.tactic)];
      club.activeTacticIndex = 0;
    }
    if(club.id!==save.userClubId)updateDefaultCoachPlan(club);
    for (const p of club.players) {
      // Only recover origins explicitly encoded in the initial roster or a promotion.
      if(!p.academyClubId&&p.promotedAtClub)p.academyClubId=p.promotedAtClub;
      if(!p.academyClubId&&p.isNewgen&&p.id.startsWith(club.id+'-p-')&&!p.formerClubIds?.length)p.academyClubId=club.id;
      p.attributes={...p.attributes,...extraAttributes(p.attributes)};
      if (!p.contract) p.contract=contractOf(p,save.seasonYear);
      if (typeof p.intimacy !== 'number') p.intimacy = 72;
    }
  }

  save.freeAgents?.forEach(ensureFootProfile);
  for (const fx of save.fixtures) {
    if (!fx.competition) fx.competition = 'league';
  }

  const userClub = save.clubs.find((c) => c.id === save.userClubId) ?? save.clubs[0];

  if (!save.managerLevel) save.managerLevel = 'regional';
  save.managerAvatar = createAvatarConfigFromDNA(
    normalizeAvatarConfig(save.managerAvatar ?? { ...DEFAULT_MANAGER_AVATAR, accentColor: userClub.primaryColor })
  );
  if(oldVersion<10)save.clubs = enforceAntiCloneAcrossClubs(save.clubs, save.userClubId, save.managerAvatar);
  // The saved manager identity remains the only authoritative appearance.
  const activeManagerClub = save.clubs.find(c => c.id === save.userClubId);
  if (activeManagerClub?.manager?.id === 'mgr-user') {
    activeManagerClub.manager.avatar = save.managerAvatar;
  }
  save.schemaVersion=10;
  save.use3DAvatars = false;
  if (typeof save.boardConfidence !== 'number') save.boardConfidence = 72;
  if (typeof save.fanConfidence !== 'number') save.fanConfidence = 70;
  save.boardConfidence=pct(save.boardConfidence);save.fanConfidence=pct(save.fanConfidence);save.confidenceHistory=Array.isArray(save.confidenceHistory)?save.confidenceHistory.slice(0,80):[];
  if (!save.seasonObjective) save.seasonObjective = getDefaultSeasonObjective(userClub);
  if (typeof save.needsBoardMeeting !== 'boolean') save.needsBoardMeeting = false;
  if (typeof save.needsEmergencyMeeting !== 'boolean') save.needsEmergencyMeeting = false;
  if (save.emergencyChallenge === undefined) save.emergencyChallenge = null;
  if (save.firedFromClubName === undefined) save.firedFromClubName = null;
  if (!Array.isArray(save.pendingClubOffers)) save.pendingClubOffers = [];
  if (!Array.isArray(save.playerMessages)) save.playerMessages = [];
  if (!Array.isArray(save.pressConferences)) save.pressConferences = [];
  save.socialAccounts=mergePressAccounts(Array.isArray(save.socialAccounts)?save.socialAccounts:[]);
  save.recentPressQuestionIds=Array.isArray(save.recentPressQuestionIds)?save.recentPressQuestionIds.filter(x=>typeof x==='string').slice(-24):save.pressConferences.slice().reverse().flatMap(p=>p.questionId?[p.questionId]:[]).slice(-24);
  save.autoGoalReplay=save.autoGoalReplay!==false;
  if (!Array.isArray(save.financeHistory)) save.financeHistory = [];
  for(const p of save.freeAgents??[])p.attributes={...p.attributes,...extraAttributes(p.attributes)};
  if (!Array.isArray(save.cupFixtures)) {
    save.cupFixtures = [];
  }

  for(const f of [...save.fixtures,...save.cupFixtures,...(save.continentalFixtures??[])])f.kickoffTime=fixtureKickoff(f);
  expireOldPress(save);
  const through = save.payroll?.through;
  if (!through || !/^\d{4}-\d{2}-\d{2}$/.test(through) || !Number.isFinite(Date.parse(through)))
    save.payroll = { through: save.currentDateIso.slice(0, 10), accrued: {} };
  else save.payroll!.accrued = Object.fromEntries(Object.entries(save.payroll!.accrued ?? {}).filter(([, value]) => Number.isFinite(value) && value >= 0));

  // Migração segura Etapa 4/5 (sem inventar memórias falsas para saves antigos!)
  if (!save.world) {
    save.world = createInitialWorldState({
      activeClubs: save.clubs,
      userDivision: userClub.division ?? 'A',
      seasonYear: save.seasonYear,
      isCustomMod: !save.activePackMeta?.isOfficialDefault,
    });
  }
  for (const c of save.clubs) c.division ??= save.world.userDivision;
  restoreNationalCup(save);
  if (!Array.isArray(save.continentalFixtures)) save.continentalFixtures = [];
  if (!save.careerMemory) initCareerMemory(save);
  // Visitas de versões anteriores devem acompanhar o clube ao trocar de divisão.
  for(const visit of save.ctVisits??[]){
    const club=save.clubs.find(c=>c.id===visit.clubId);
    if(club&&visit.date>=save.currentDateIso)
      (club.trainingGuests??=[]).push({date:visit.date,guest:visit.guest});
  }
  delete save.ctVisits;
  if(!Array.isArray(save.mailbox))save.mailbox=[];
  if(!save.newsroom){desk(save);schedulePress(save,getNextUserFixture(save))}
  migrateAttendance(save);
  collectMail(save,getNextUserFixture(save));
  save.schemaVersion = 11;
  return save;
}

function savedId(raw:string|null){
  try{return raw?decode(raw).id:null;}catch{return null;}
}
export function legacyCareer():GameSave|null{
  for(const key of previousKeys){
    try{const raw=localStorage.getItem(key);if(raw)return migrateSave(decode(raw));}catch{}
  }
  return null;
}
export function loadSavedGame(): GameSave | null {
  for(const key of [SAVE_KEY,BACKUP_KEY,...previousKeys]){try{const raw=localStorage.getItem(key);if(raw)return migrateSave(decode(raw));}catch{}}
  return null;
}
export async function loadActiveCareer():Promise<GameSave|null>{
  if(typeof indexedDB!=='undefined'){
    const data=await readActive();
    if(data===null)return null;
    if(data){
      try{return migrateSave(data);}
      catch(error){
        const backup=await readActive(true);
        if(backup?.id===data.id)return migrateSave(backup);
        throw error;
      }
    }
  }
  return loadSavedGame();
}
export async function clearSavedGame(){
  saveRevision++;
  if(pendingTimer!==null)window.clearTimeout(pendingTimer);pendingTimer=null;pendingSave=null;
  if(typeof indexedDB!=='undefined')await deleteActive();
  try {localStorage.removeItem(SAVE_KEY);localStorage.removeItem(BACKUP_KEY);} catch{}
}
export async function deleteSavedGame(saveId:string){
  saveRevision++;
  if(pendingSave?.id===saveId){
    if(pendingTimer!==null)window.clearTimeout(pendingTimer);
    pendingTimer=null;
    pendingSave=null;
  }
  if(typeof indexedDB!=='undefined')await deleteActive(saveId);
  for(const key of [SAVE_KEY,BACKUP_KEY,...previousKeys]){
    if(savedId(localStorage.getItem(key))===saveId)localStorage.removeItem(key);
  }
}

// Keep the legacy copy until IndexedDB commits successfully.
function packStore(write?: CommunityPackData[]): Promise<CommunityPackData[] | undefined> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('gf-community', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('mods');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('mods', write ? 'readwrite' : 'readonly');
      const store = tx.objectStore('mods');
      const op = write ? store.put(write, PACKS_KEY) : store.get(PACKS_KEY);
      tx.oncomplete = () => { db.close(); resolve(write ?? op.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export async function loadCommunityPacks(): Promise<CommunityPackData[]> {
  if (typeof indexedDB !== 'undefined') {
    try {
      const packs = await packStore();
      if (packs) return packs;
    } catch {
      // Fall back to legacy localStorage if IndexedDB is unavailable in this environment
    }
  }
  try {
    const raw = localStorage.getItem(PACKS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as CommunityPackData[];
  } catch {
    return [];
  }
}

export async function saveCommunityPacks(packs: CommunityPackData[]): Promise<boolean> {
  try {
    if (typeof indexedDB === 'undefined') {
      localStorage.setItem(PACKS_KEY, JSON.stringify(packs));
    } else {
      await packStore(packs);
      try { localStorage.removeItem(PACKS_KEY); } catch { /* already committed in IndexedDB */ }
    }
    return true;
  } catch {
    return false;
  }
}
