import type {CareerScene} from '../../careerScenes';
import type {Club} from '../../types';
import type {CutsceneSoundKind} from '../audio';
import {filmShade,type Ctx} from './art';
import {explosions,hotel} from './hotel';
import {farewell} from './player';
import {signing} from './signing';

export function careerFilm(c:Ctx,event:CareerScene,club:Club,other:Club,date:string){
  const fire=event.kind==='fireworks',signed=event.kind==='signed';
  const player=event.player;
  const paint=fire?hotel(c,other):!player?()=>{}:
    signed?signing(c,club,other,player,date):farewell(c,club,player);
  const cues:[number,CutsceneSoundKind][]=fire?
    [[0,'murmur'],...explosions.map((at):[number,CutsceneSoundKind]=>[at,'impact']),[1.85,'cheer']]:
    signed?[[0,'cloth'],[.88,'cloth'],[1.67,'cloth'],[3.94,'handshake'],[4.8,'door']]:
    [[0,'footstep'],[.55,'footstep'],[1.05,'footstep'],[1.7,'cheer'],[3.9,'cheer'],[5.8,'murmur']];
  const duration=fire?7.8:signed?8:7;
  return {
    duration,cues,
    draw(t:number){
      c.save();c.scale(c.canvas.width/960,c.canvas.height/540);
      c.save();paint(t);c.restore();
      filmShade(c,1-Math.min(t,duration-t)*3.4);
      c.restore();
    },
  };
}
