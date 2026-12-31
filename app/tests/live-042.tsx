import '../src/index.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { createNewGameSave, getNextUserFixture } from '../src/engine/seasonEngine';
import { createLiveMatch } from '../src/engine/matchEngine';
import { LiveMatchView } from '../src/components/LiveMatchView';

// Partida descartável para conferir câmera e animação sem tocar na carreira.
const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const fixture=getNextUserFixture(save)!;
const club=(id:string)=>save.clubs.find(c=>c.id===id)!;
const home=club(fixture.homeClubId),away=club(fixture.awayClubId);
const match=createLiveMatch(fixture,home,away,{save,userClubId:save.userClubId});
createRoot(document.getElementById('root')!).render(
 <LiveMatchView save={save} userClubId={save.userClubId} initialState={match} homeClub={home} awayClub={away}
  soundEnabled={false} seasonYear={save.seasonYear} autoGoalReplay={false}
  onAutoGoalReplayChange={()=>{}} onFinishMatch={()=>location.reload()} />
);
