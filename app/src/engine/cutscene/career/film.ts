import {lifeFilm,lifeText} from './life';
import {legacyFilm} from './legacy';
import {legacyTitles} from '../../legacyStories';
import {standFilm} from './stands';
import {stadiumTitles} from '../../stadiumStories';
import {pitchFilm} from './pitch';
import {pitchTitles} from '../../pitchStories';
import {CROWD_AUDIO_ENABLED} from '../../matchAudio';
import {marketFilm} from './market';
import {marketTitles} from '../../marketStories';
import {clubFilm} from './club';
import {clubTitles} from '../../clubStories';
import {travelFilm} from './travel';
import type {CareerScene} from '../../careerScenes';
import type {Club} from '../../types';
import type {CutsceneSoundKind} from '../audio';
import {filmShade,type Ctx} from './art';
import {explosions,hotel} from './hotel';
import {farewell} from './player';
import {signing} from './signing';

export function careerFilm(c:Ctx,event:CareerScene,club:Club,other:Club,date:string,soft=false){
  const fire=event.kind==='fireworks',signed=event.kind==='signed';
  const player=event.player;
  const travel=!fire&&!signed&&event.kind!=='farewell';
  const people=event.kind in clubTitles;
  const market=event.kind in marketTitles;
  const special=lifeText(event,false);
  const paint=special?lifeFilm(c,event,club,other,soft):event.kind in legacyTitles?legacyFilm(c,event,club,other,soft):event.kind in stadiumTitles?standFilm(c,event,club):event.kind in pitchTitles?pitchFilm(c,event,club):market?marketFilm(c,event,club,other,soft):people?clubFilm(c,event,club,soft):travel?travelFilm(c,event,club,other):fire?hotel(c,other,club,event.disturbedId,soft,event.player,event.partner):!player?()=>{}:
    signed?signing(c,club,other,player,date):farewell(c,club,player);
  const cues:[number,CutsceneSoundKind][]=special?
    event.kind==='gala'?[[.2,'murmur'],[1.2,'cloth'],[3.2,'cheer'],[4.8,'impact']]:
    event.kind==='boots'?[[.3,'cloth'],[1.89,'footstep'],[3.25,'cheer']]:
    [[0,'footstep'],[.98,'cloth'],[3.25,'murmur'],[4.74,'handshake']]:travel?
    event.kind==='door'?[[.3,'footstep'],[.76,'footstep'],[1.59,'door'],[3.65,'footstep'],[4.28,'footstep'],[5.3,'door']]:
    event.kind==='benches'?[[0,'murmur'],[.9,'handshake'],[1.49,'cloth'],[3.3,'cheer'],[4.19,'cloth']]:
    event.kind==='photo'?[[.45,'murmur'],[1.32,'footstep'],[2.22,'footstep'],[3.31,'cloth'],[5.11,'flash']]:
    event.kind==='generation'?[[.17,'cloth'],[1.39,'handshake'],[3.72,'cloth'],[4.77,'cheer']]:
    event.kind==='roof'?[[0,'cheer'],[.55,'impact'],[1.86,'impact'],[2.43,'impact'],[3.4,'murmur'],[4.82,'cheer'],[5.75,'impact']]:
    event.kind==='opening'?[[.28,'impact'],[.93,'impact'],[2.4,'door'],[3.4,'cheer'],[5.28,'murmur']]:
    event.kind==='gates'?[[.24,'cloth'],[1.14,'footstep'],[2.46,'impact'],[3.6,'murmur'],[4.69,'cloth']]:
    event.kind==='banner'?[[.42,'cloth'],[1.65,'cloth'],[3.45,'cheer'],[4.88,'cloth']]:
    event.kind==='rain'?[[0,'rain'],[1.07,'splash'],[2.25,'rain'],[3.4,'splash'],[4.18,'rain'],[5.35,'splash']]:
    event.kind==='mosaic'?[[.22,'murmur'],[1.07,'cloth'],[2.09,'cloth'],[3.43,'murmur'],[5.29,'door']]:
    event.kind==='note'?[[.2,'footstep'],[1.18,'cloth'],[3.58,'cloth'],[5.4,'murmur']]:
    event.kind==='bottle'?[[0,'murmur'],[.68,'cloth'],[3.49,'impact'],[5.4,'murmur']]:
    event.kind==='routine'?[[.61,'impact'],[1.66,'impact'],[3.8,'impact'],[4.86,'impact'],[5.39,'cheer']]:
    event.kind==='band'?[[.6,'cloth'],[1.7,'handshake'],[3.56,'cloth'],[4.68,'cheer']]:
    event.kind==='radio'?[[.48,'impact'],[1.13,'murmur'],[2.26,'cheer'],[3.5,'cloth']]:
    event.kind==='photographer'?[[.46,'cloth'],[3.32,'footstep'],[4.57,'flash'],[5.57,'flash']]:
    event.kind==='successor'?[[.25,'cloth'],[1.2,'cloth'],[2.36,'impact'],[3.49,'footstep'],[4.52,'cloth']]:
    event.kind==='oldShirt'?[[0,'murmur'],[.52,'cloth'],[3.4,'footstep'],[4.4,event.detail==='good'?'cheer':'murmur']]:
    event.kind==='debut'?[[.5,'cloth'],[1.3,'cloth'],[3.3,'cheer'],[4.74,'flash']]:
    event.kind==='freeKick'?[[.26,'footstep'],[.58,'footstep'],[1.05,'impact'],[2.19,'cloth'],[5.95,'door']]:
    event.kind==='lunch'?[[0,'murmur'],[.5,'chair'],[1.45,'footstep'],[3.6,'impact'],[4.94,'impact']]:
    event.kind==='clearance'?[[.81,'cloth'],[2.09,'cloth'],[3.49,'cheer'],[4,'footstep']]:
    event.kind==='key'?[[0,'door'],[1.76,'cloth'],[2.84,'handshake'],[3.95,'cloth']]:
    event.kind==='bag'?[[0,'cloth'],[1.3,'cloth'],[3.4,'footstep'],[4,'cloth']]:
    event.kind==='partner'?[[0,'footstep'],[1.7,'door'],[3.55,'cloth']]:
    event.kind==='airport'?[[0,'cheer'],[1.8,'cheer'],[3.2,'door']]:
    [[0,'murmur'],[1.4,'footstep'],[3.25,'cheer'],[4.9,'cheer']]:fire?
    [[0,'murmur'],...explosions.map((at):[number,CutsceneSoundKind]=>[at,'impact']),[1.85,'cheer']]:
    signed?[[0,'cloth'],[.88,'cloth'],[1.67,'cloth'],[3.94,'handshake'],[4.8,'door']]:
    [[0,'footstep'],[.55,'footstep'],[1.05,'footstep'],[1.7,'cheer'],[3.9,'cheer'],[5.8,'murmur']];
  const duration=travel?6.6:fire?7.8:signed?8:7;
  return {
    duration,cues:!CROWD_AUDIO_ENABLED && event.kind in pitchTitles
      ? cues.filter(([,kind])=>kind!=='cheer'&&kind!=='murmur') : cues,
    draw(t:number){
      c.save();c.scale(c.canvas.width/960,c.canvas.height/540);
      c.save();paint(t);c.restore();
      filmShade(c,1-Math.min(t,duration-t)*3.4);
      c.restore();
    },
  };
}
