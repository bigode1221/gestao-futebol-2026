import '../src/index.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { createNewGameSave, getNextUserFixture } from '../src/engine/seasonEngine';
import { createLiveMatch } from '../src/engine/matchEngine';
import {forecast,initWeather} from '../src/engine/weather';
import { LiveMatchView } from '../src/components/LiveMatchView';

// Partida descartável para conferir câmera e animação sem tocar na carreira.
const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=getNextUserFixture(save)!;
const club=(id:string)=>save.clubs.find(c=>c.id===id)!;
const home=club(fixture.homeClubId),away=club(fixture.awayClubId);
const match=createLiveMatch(fixture,home,away,{save,userClubId:save.userClubId});
const params=new URLSearchParams(location.search);
const rain=params.get('chuva');
if(rain){
 const peak=rain==='forte'?3:rain==='garoa'?1:rain==='seco'?0:2;
 match.weather=initWeather(fixture,home,away,match.homePitchQuality??0,save.userClubId,
  {...forecast(fixture,home.city),start:-26,end:62,peak,wind:22});
 match.matchConditions!.wet=!!peak;
}
createRoot(document.getElementById('root')!).render(
 <LiveMatchView save={save} userClubId={save.userClubId} initialState={match} homeClub={home} awayClub={away}
  initialView={params.get('vista')==='close'?'close':'tv'} initialCamera={params.get('camera')==='3d'?'3d':'2d'} soundEnabled={true} seasonYear={save.seasonYear} autoGoalReplay={false}
  onAutoGoalReplayChange={()=>{}} onFinishMatch={()=>location.reload()} />
);
