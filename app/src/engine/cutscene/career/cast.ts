import type {Club} from '../../types';
import type {CareerScene} from '../../careerScenes';
import type {ClubBrandInfo} from '../../characterTextures';
import {normalizeAvatarConfig} from '../../characterDNA';
import {playerLook} from '../../playerLook';
import {renderSouthParkActorPart} from '../southParkRenderer';
import {drawPaperActor,evaluateClipPose} from '../rig';
import {badge,ease,path,rect,spot,type Ctx} from './art';

type PlayerRef=NonNullable<CareerScene['player']>;
const hairstyles=['degrade_baixo','topete','social_lateral','cacheado'] as const;
export function playerCutout(c:Ctx,team:Club,p:PlayerRef,t:number,x:number,y:number,size:number,
  action:'wave'|'speak'|'tired'|'wait'|'ticket'|'work',target?:{x:number;y:number},left?:{x:number;y:number},kick=0){
  const look=playerLook(p);
  const dna=normalizeAvatarConfig({skinColor:look.skin,hairColor:look.hair,hairStyle3D:hairstyles[look.hairStyle],
    beardStyle3D:look.hasBeard?'curta':'sem',outfitStyle3D:action==='work'?'corta_vento':'agasalho_clube',dnaSeed:look.seed});
  const pose=evaluateClipPose('idle',t);
  pose.kick=kick;
  const tired=action==='tired', waving=action==='wave', speaking=action==='speak'||tired;
  const lift=ease((t-.18)/.65);
  pose.smile=tired?-.28:action==='work'?0:.8;
  pose.torsoLean=-kick*.1+Math.sin(t*3)*.039+(tired?.07:0);
  pose.headNod=.06*Math.sin(t*4.6)+(speaking?.052*Math.sin(t*8):0);
  const hand=target??(waving?{x:x+size*(80+lift*22*Math.sin(t*9)),y:y+size*(143-150*lift+10*Math.sin(t*7))}:
    tired?{x:x+size*44,y:y+size*(115-112*lift+6*Math.sin(10*t))}:undefined);
  drawPaperActor({ctx:c,dna,brand:team,pose,x,y,scale:size,timeSec:t,handTarget:hand,backHandTarget:left,
    gesture:.34+.31*Math.sin(t*5),blink:tired&&t>.9&&t<1.78?true:undefined,
    mouthOpen:speaking||waving?([0,1,2,1,0,2,0,0,1,2,1,0] as const)[Math.floor(t*8)%12]:0});
}

const fans=['cacheado','degrade_alto','social_lateral','careca','raspado','topete','social_lateral','degrade_baixo','cacheado','degrade_baixo','careca','topete'] as const;
const skins=['#b97148','#f4bf89','#7a412e','#d78956','#945136','#f5ce9d'];
const ink='#181528';
const heads=new Map<number,HTMLCanvasElement>();
// Uma folha pequena por expressão, compartilhada por todas as arquibancadas.
function fanFace(i:number,blink:boolean,sing:boolean,team:ClubBrandInfo,quiet=false){
  const key=(quiet?100:0)+i*4+Number(blink)*2+Number(sing);
  const cached=heads.get(key);
  if(cached)return cached;
  const sprite=document.createElement('canvas');sprite.width=180;sprite.height=210;
  const c=sprite.getContext('2d')!;
  c.translate(90,117);
  const dna=normalizeAvatarConfig({gender:'male',dnaSeed:101+i,
    skinColor:skins[i%6],hairColor:['#2b1720','#63351d','#201822','#422c24','#12101c','#ad582a','#27181a'][i%7],
    beardStyle3D:i===3||i===6?'cheia':i===7||i===1?'cavanhaque':i===10||i===4||i===9?'curta':'sem',
    glassesStyle3D:i===2||i===6?'metal_prata':'sem',hairStyle3D:fans[i]});
  for(const part of ['backHair','face'] as const)renderSouthParkActorPart({ctx:c,dna,brand:team,part,
    mood:quiet?'serio':'feliz',hem:152,blink,gaze:i%2?.6:-.6,mouthOpen:sing?2:0});
  heads.set(key,sprite);
  return sprite;
}
export function fan(c:Ctx,team:ClubBrandInfo,i:number,t:number,x:number,y:number,size:number,back:boolean,quiet=false){
  const primary=i%4===1?team.secondaryColor:team.primaryColor;
  const trim=i%4===1?team.primaryColor:team.secondaryColor;
  const skin=skins[i%6],phase=t*(4.6+i%3*.51)+i*2.47;
  const beat=quiet?0:Math.sin(phase),chant=!quiet&&Math.sin(t*7.2+i*1.74)>.03;
  const scarf=i%4===0,cap=i%4===3;
  c.save();c.translate(x,y-size*(Math.max(0,beat)**2*25+5*Math.sin(phase)));
  c.scale(size,size);c.rotate(.078*Math.sin(phase*.57));
  c.lineJoin='round';c.lineCap='round';
  const high=-125-17*beat;
  for(const side of [-1,1]){
    const wave=Math.sin(phase+side*.76);
    const hx=side*(scarf?104:91+17*wave),hy=quiet?109:scarf?high:12-(i%3===1&&side<0?0:52+48*wave);
    const arm='M'+side*41+' 80 Q'+side*103+' '+(92+hy*.42)+' '+hx+' '+hy;
    path(c,arm,ink,34);path(c,arm,primary,27);
    spot(c,hx,hy,19,ink,20);spot(c,hx,hy,15,skin,16);
    spot(c,hx-10*side,hy-8,7,skin);
  }
  const shirt='M-28 47 Q-65 51 -60 100 L-55 159 Q0 173 55 159 L60 100 Q65 51 28 47Z';
  path(c,shirt,primary);path(c,shirt,ink,4);
  if(i%3!==2)path(c,'M-50 90 L53 135',trim,18);
  path(c,'M-47 141 Q2 152 52 141',trim,6);
  if(!back){
    badge(c,team,24,93,32);
  }else{
    rect(c,-24,87,48,7,trim,3);rect(c,-16,99,32,6,trim,2);
  }
  c.save();c.translate(0,3);c.rotate(.08*Math.cos(phase));
  if(back){
    const hair=['#241926','#4b2821','#141321','#612c1e'][i%4];
    spot(c,0,-2,66,ink,63);spot(c,0,-2,62,skin,59);
    path(c,'M-62 9 Q-75 -66 -3 -68 Q70 -69 63 12 L43 41 L31 32 Q-7 51 -46 37Z',hair);
  }else{
    const blink=(t+i*.47)%2.42<.14;
    c.drawImage(fanFace(i,blink,chant,team,quiet),-90,-117);
    for(const side of [-1,1]){
      const sx=side*40;
      path(c,'M'+sx+' 12 l'+side*12+' -4',primary,6);
      path(c,'M'+sx+' 18 l'+side*12+' -4',trim,5);
    }
  }
  if(cap){
    const hat='M-65 -37 Q-57 -94 0 -95 Q58 -92 65 -37Z';
    path(c,hat,primary);path(c,hat,ink,4);rect(c,-70,-52,140,20,trim,6);spot(c,0,-95,13,trim);
  }
  c.restore();
  if(scarf){
    rect(c,-119,high-12,238,33,ink,4);rect(c,-116,high-9,232,27,primary,3);
    for(const u of [-101,-84,78,95])rect(c,u,high-9,7,27,trim);
    rect(c,-59,high-5,118,19,ink,4);
    c.font='900 16px sans-serif';c.textAlign='center';c.fillStyle='#fff';c.fillText(team.shortName,0,high+10,107);
  }else{
    path(c,'M-44 48 Q0 70 44 48',ink,20);
    path(c,'M-44 48 Q0 70 44 48',trim,14);
    path(c,'M-26 58 L-38 95',primary,18);
  }
  c.restore();
}
export function terrace(c:Ctx,team:ClubBrandInfo,t:number,x:number,width:number,y:number,count:number,scale:number,seed=0,back=false){
  for(let j=0;j<count;j++){
    const i=(j*7+seed)%fans.length;
    const center=x+width*(j+.5)/count;
    fan(c,team,i,t,center,y+Math.sin(j*27+seed)*7,scale*(1+.08*Math.cos(i*17)),back);
  }
}
