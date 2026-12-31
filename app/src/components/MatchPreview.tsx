import { useEffect, useState } from 'react';
import { previewPlays } from '../engine/venue/preview';
import { GoalReplayPlayer } from './GoalReplayPlayer';

type Preview=Awaited<ReturnType<typeof previewPlays>>;
let request:Promise<Preview>|undefined;

export default function MatchPreview(){
  const [game,setGame]=useState<Preview>();
  const [index,select]=useState(0);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    request??=previewPlays(new URLSearchParams(location.search).has('movimento'));
    request.then(data=>{if(active)setGame(data);},()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[]);
  if(!game?.clips.length)return <main className="h-full flex flex-col items-center justify-center gap-4 bg-[#090D16] text-slate-200">
    {failed||game?'Nenhum lance disponível':'Preparando os lances em 3D…'}
    <a className="text-emerald-300" href={location.pathname}>Ir para o jogo</a>
  </main>;
  return <GoalReplayPlayer goals={game.clips} index={index} initialCamera="3d" match={game.match}
    userClubId={game.userClubId} automatic={false} onSelect={select} onClose={()=>location.assign(location.pathname)}/>;
}
