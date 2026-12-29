import { createNewGameSave, getNextUserFixture } from '../seasonEngine';
import { createLiveMatch, stepMatchMinute } from '../matchEngine';
import { playSpatialMinute } from '../spatialMatch';
import { GoalReplayArchive, type GoalReplay } from '../goalReplay';

// Uma partida isolada e reproduzível. Não abre nem grava a carreira do usuário.
export async function previewPlays(){
  const save=createNewGameSave({managerName:'Teste 3D',managerNationality:'Brasil',userClubId:''});
  const fixture=getNextUserFixture(save)!;
  const home=save.clubs.find(c=>c.id===fixture.homeClubId)!;
  const away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
  const match=createLiveMatch(fixture,home,away,{userClubId:save.userClubId});
  // A demonstração abre num escanteio. O motor da partida resolve o cruzamento e a conclusão.
  // No motor atual, esta partida reúne a cabeçada e uma saída do goleiro
  // com a mão no início do segundo tempo.
  match.rngSeed=68;
  match.homeTactic.setPieces.cornerRoutine='primeira_trave';
  match.spatial!.ball={x:104.75,y:.25,carrier:null,flight:null,restart:'corner',restartSide:'home',wait:1};
  for(const tactic of [match.homeTactic,match.awayTactic]){
    tactic.inPossession.crossType='flutuados';
    tactic.inTransition.gkDistribution='curto_zagueiros';
  }
  const archive=new GoalReplayArchive();
  let distribution:GoalReplay|undefined;
  const tackles=new Map<string,GoalReplay>();
  for(let n=0;n<60;n++){
    if(n%3===0)await new Promise<void>(resolve=>setTimeout(resolve,0));
    stepMatchMinute(match,save.userClubId);
    archive.ingest(match);
    const frames=match.microSteps;
    collectTackles(match);
    const i=frames.findIndex(f=>f.ballAction?.kind==='throw');
    if(i>3 && i<frames.length-5 && !distribution){
      const playerId=frames[i].ballAction!.playerId;
      const player=frames[i].dots.find(p=>p.playerId===playerId)!;
      distribution={id:'throw',minute:match.minute,eventIndex:-1,teamSide:player.team,
        action:'Reposição com a mão',scorerName:player.shortName,scoreAfter:{home:frames[i].homeGoals!,away:frames[i].awayGoals!},
        frames:frames.slice(Math.max(0,i-12),i+9)};
    }
    if(distribution && archive.goals.some(g=>g.finishType==='cabeça'))break;
  }
  function collectTackles(game:typeof match){
    const frames=game.microSteps;
    for(let j=8;j<frames.length-6&&tackles.size<2;j++){
      const f=frames[j];
      for(const p of f.dots){
        const hit=p.intervention;
        if(!hit||hit.time!==0||!(hit.kind==='slide'||hit.kind==='standing')||
            hit.result==='miss'||hit.result==='foul'||tackles.has(hit.kind))continue;
        tackles.set(hit.kind,{id:hit.kind,minute:game.minute,eventIndex:-1,teamSide:p.team,
          action:hit.kind==='slide'?'Carrinho':'Desarme em pé',scorerId:p.playerId,scorerName:p.shortName,
          scoreAfter:{home:f.homeGoals??0,away:f.awayGoals??0},frames:frames.slice(j-8,j+7)});
      }
    }
  }
  if(!tackles.has('slide')){
    // Exercício separado da carreira. O marcador pede o carrinho ao motor,
    // que calcula deslocamento, resultado da disputa e recuperação.
    const drill=createLiveMatch(fixture,home,away,{userClubId:save.userClubId});
    drill.rngSeed=4;
    drill.minute=1;
    playSpatialMinute(drill,true,[{frame:24,apply:s=>{
      const z=s.spatial!,owner=z.agents.find(a=>a.id===z.ball.carrier);
      if(!owner||z.challenge)return s;
      const defender=z.agents.find(a=>{
        const distance=Math.hypot(a.x-z.ball.x,a.y-z.ball.y);
        return a.side!==owner.side&&distance>1.5&&distance<2.45;
      });
      if(defender)z.challenge={defender:defender.id,carrier:owner.id,slide:true};
      return s;
    }}]);
    collectTackles(drill);
  }
  const goal=archive.goals.find(g=>g.finishType==='cabeça')??archive.goals[0]??archive.tactical[0];
  const clips:GoalReplay[]=[];
  if(goal)clips.push({...goal,frames:goal.frames.slice(-19)});
  if(distribution)clips.push(distribution);
  for(const kind of ['slide','standing']){
    const play=tackles.get(kind);
    if(play)clips.push(play);
  }
  return {match,clips,userClubId:save.userClubId};
}
