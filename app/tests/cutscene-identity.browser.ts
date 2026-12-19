import { normalizeAvatarConfig, createAvatarConfigFromDNA, HAIR_STYLES, GLASSES_STYLES, BEARD_STYLES, OUTFIT_STYLES, type NormalizedCharacterDNA } from '../src/engine/characterDNA';
import { renderEditorialPortrait2D } from '../src/engine/portrait2DRenderer';
import { drawPaperActor, evaluateClipPose } from '../src/engine/cutscene/rig';
import { clearCutsceneActorSprites } from '../src/engine/cutscene/actorAppearance';
import { buildCutsceneConfig, DURATIONS, type CutsceneId } from '../src/engine/cutscene/scenes';
import { renderCutsceneFrame } from '../src/components/CutsceneStage';
import { createNewGameSave } from '../src/engine/seasonEngine';
import { loadSavedGame } from '../src/engine/storage';
import type { ClubBrandInfo } from '../src/engine/characterTextures';

const brand: ClubBrandInfo = { shortName: 'GUA', primaryColor: '#bc2238', secondaryColor: '#f4f4f4', badgeStyle: 'stripes' };
const base = normalizeAvatarConfig({ gender: 'male', age: 44, hairStyle3D: 'social_lateral', hairColor: '#2D1E16', greyHairPct: 18, glassesStyle3D: 'executivo_preto', beardStyle3D: 'curta', outfitStyle3D: 'terno_aberto', suitPalette: 'preto', shirtColor: 'azul_clara', eyeColor: 'verde', dnaSeed: 193 });
const ctxFor = (w: number, h: number) => {const c = document.createElement('canvas'); c.width=w; c.height=h; return c.getContext('2d', {willReadFrequently:true})!;};
const ctx=ctxFor(360,420);
function assert(ok: unknown, label: string) {if(!ok)throw Error(label);}
function hash(c:CanvasRenderingContext2D) {let n=2166136261; const pixels=c.getImageData(0,0,c.canvas.width,c.canvas.height).data; for(let i=0;i<pixels.length;i++)n=Math.imul(n^pixels[i],16777619); return n>>>0;}
function render(dna: NormalizedCharacterDNA, dir:1|-1=1, blink=false) {ctx.clearRect(0,0,360,420);drawPaperActor({ctx,dna,brand,x:180,y:128,scale:1,pose:evaluateClipPose('idle',0),timeSec:0,lookDir:dir,blink,gaze:0});return hash(ctx);}
function variants<T>(name:string, items:readonly T[], apply:(v:T)=>Partial<NormalizedCharacterDNA>) {const hashes = new Set(items.map(v=>render({...base,...apply(v)})));assert(hashes.size===items.length,`${name}: ${hashes.size}/${items.length} visual variants`);return `${name}=${hashes.size}`;}
try {
  const results = [variants('hair', HAIR_STYLES, v=>({hairStyle3D:v.id})), variants('glasses', GLASSES_STYLES, v=>({glassesStyle3D:v.id})), variants('beard', BEARD_STYLES, v=>({beardStyle3D:v.id})), variants('outfit', OUTFIT_STYLES, v=>({outfitStyle3D:v.id}))];
  const before=JSON.stringify(base), original=render(base); assert(original===render(base),'cache reproducibility'); assert(original!==render(base,1,true),'blink'); assert(original!==render({...base,greyHairPct:90}),'grey hair'); assert(original!==render({...base,eyeColor:'azul'}),'eye color'); assert(original!==render({...base,shirtColor:'preta'}),'shirt'); assert(original!==render({...base,faceMorphs:{...base.faceMorphs,jawWidth:.9}}),'face morph'); assert(before===JSON.stringify(base),'DNA mutation');
  const portrait=ctxFor(300,340); renderEditorialPortrait2D({ctx:portrait,width:300,height:340,dna:base,brand,mood:'neutro',cameraFocus:'bust',scenePreset:'studio'});
  const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:'gua',managerAvatar:createAvatarConfigFromDNA(base)}); const club=save.clubs.find(c=>c.id===save.userClubId)!; club.manager.avatar=undefined; const key='gestao_futebol_save_v1'; const previous=localStorage.getItem(key);
  try{localStorage.setItem(key,JSON.stringify(save));const restored=loadSavedGame();assert(restored,'load V10');assert(JSON.stringify(normalizeAvatarConfig(restored!.managerAvatar))===JSON.stringify(normalizeAvatarConfig(save.managerAvatar)),'identity preserved');assert(JSON.stringify(restored!.clubs.find(c=>c.id===save.userClubId)!.manager.avatar)===JSON.stringify(restored!.managerAvatar),'club manager sync');}finally{if(previous===null)localStorage.removeItem(key);else localStorage.setItem(key,previous);}
  const frame=ctxFor(960,540),pres=normalizeAvatarConfig({age:62,hairStyle3D:'calvo_laterais',glassesStyle3D:'metal_prata',greyHairPct:90,dnaSeed:45});let frames=0;
  for(const id of Object.keys(DURATIONS) as CutsceneId[])for(const mode of ['completas','reduzidas'] as const){const config=buildCutsceneConfig({id,mode,seenCount:0,seasonYear:2026,round:4,boardConfidence:70,saveId:'test',context:{achievement:'title',crisisReason:'crisis',meetingOutcome:'agreement',supportersLocation:'training',departureReason:'dismissed'}})!;assert(config,'scene config');for(const fraction of [.15,.22,.38,.58,.82,.92]){const at=config.durationMs*fraction,coach=config.getCoachClipAt(at),p=config.getPresidentClipAt(at);renderCutsceneFrame({ctx:frame,w:960,h:540,config,clampedMs:at,coachDNA:base,coachName:'Teste',coachPose:evaluateClipPose(coach.clip,at/1000),coachXNorm:coach.x,coachClip:coach.clip,presDNA:pres,presidentName:'Presidente',presPose:evaluateClipPose(p.clip,at/1000),presXNorm:p.x,presClip:p.clip,brand});frames++;}}
  // Actual rendered comparison, for visual review in browser.
  render(base);const gallery=document.createElement('div');gallery.style.display='flex';gallery.append(portrait.canvas,ctx.canvas);document.body.append(gallery);
  const status=document.createElement('pre');status.id='result';status.textContent=`PASS ${results.join(' ')} frames=${frames} cache/blink/grey/eyes/shirt/morph/save=OK`;document.body.prepend(status);clearCutsceneActorSprites();
}catch(e){document.body.innerText='FAIL '+String(e);console.error(e);}
